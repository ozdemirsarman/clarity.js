/**
 * Clarity.js — WebMCP: the page's AI contracts as the browser's own agent tools.
 *
 * WebMCP lets a page give an agent in the browser tools: a name, a description, a JSON Schema for the
 * input and a function (document.modelContext.registerTool). A Clarity component already says what an
 * agent may do (ai:actionable), what it may read (ai:readable) and what it must never touch
 * (ai:forbidden). This module turns the first two into WebMCP tools, and adds what the standard leaves to
 * each page:
 *
 *   - the forbidden part: every tool acts through the component's contract, so an action that would
 *     change an ai:forbidden field is refused by the runtime, and the tool says so; forbidden fields are
 *     never in what a tool reads, and each action's description names what it may not change;
 *   - the record: every call is written to the AI audit log (type 'agent_call', via 'webmcp') before it
 *     runs, and what it read, did or was refused follows as the runtime records it — the same log
 *     clarity mcp, the devtools and @clarity-js/ai's signed chain read.
 *
 * It starts by itself in an app built with Clarity's Vite plugin: index.html gets one line that loads this
 * module when the browser has WebMCP (document.modelContext, or navigator.modelContext in the earlier
 * drafts), and nothing otherwise. Elsewhere, call connectWebMCP() (or autoWebMCP()) from your entry.
 * Tools follow the components: they are registered when a component with a contract appears and taken
 * back when it goes. To keep a page out: <meta name="clarity-webmcp" content="off">, or
 * globalThis.CLARITY_WEBMCP = false, or clarity({ webmcp: false }) in vite.config.
 *
 *   import { connectWebMCP, webmcpTools } from '@ozsarman/clarityjs/webmcp'
 *   connectWebMCP({ describe: { 'Cart.checkout': 'Pay for what is in the cart' }, consequential: ['Cart.checkout'] })
 *
 * A comment written just above an action in the component is its description.
 */

import { aiDiscover, _aiAuditRecord } from './runtime.js';

/** The page's model context, where there is one: the standard's current place, then the earlier drafts'. */
export function modelContext() {
  if (typeof document !== 'undefined' && document.modelContext) return document.modelContext;
  if (typeof navigator !== 'undefined' && navigator.modelContext) return navigator.modelContext;
  return null;
}

/** Whether this page asked to be left out. */
export function webmcpRefused() {
  if (globalThis.CLARITY_WEBMCP === false) return true;
  try { return !!(typeof document !== 'undefined' && document.querySelector('meta[name="clarity-webmcp"][content="off" i]')); } catch { return false; }
}

const snake = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
const toolName = (...parts) => parts.map(snake).filter(Boolean).join('_').slice(0, 64);
const plain = (v) => { try { return JSON.parse(JSON.stringify(v ?? null)); } catch { return String(v); } };

/** One parameter as written in the component ('by = 1', '...rest', '{ a, b }') → its name, whether it may be left out, whether it gathers the rest. */
function param(text, i) {
  const rest = text.startsWith('...');
  const bare = text.replace(/^\.\.\./, '');
  const optional = rest || /=/.test(bare);
  const name = /^[A-Za-z_$][\w$]*/.exec(bare)?.[0] ?? `arg${i + 1}`;
  return { name, optional, rest, text };
}

/**
 * The tools for the components on the page now, as WebMCP takes them. Pure: no browser needed (a test, or
 * another bridge, can use it).
 * @param {{ describe?: Record<string, string>, consequential?: string[], prefix?: string }} [options]
 *   describe: 'Component.action' → what it does (instead of the comment above it);
 *   consequential: 'Component.action' that change something the person would want to approve (a payment, a send);
 *   prefix: put before every tool name ('shop' → shop_cart_add_item).
 * @returns {{ name: string, description: string, inputSchema: object, annotations: object, execute: Function, component: string, action: string | null }[]}
 */
export function webmcpTools({ describe = {}, consequential = [], prefix = '' } = {}) {
  const contracts = aiDiscover();
  const count = new Map(), seen = new Map();
  for (const c of contracts) count.set(c.component, (count.get(c.component) || 0) + 1);
  const tools = [];
  for (const c of contracts) {
    const n = (seen.get(c.component) || 0) + 1; seen.set(c.component, n);
    const which = count.get(c.component) > 1 ? String(n) : '';             // two carts on a page: cart_1_…, cart_2_…
    const who = `${c.component}${which ? ' #' + which : ''}`;
    const forbidden = (c.forbidden || []).filter(Boolean);
    const cannot = forbidden.length ? ` It cannot change ${forbidden.join(', ')}: those are kept from agents, and an action that tries is refused.` : '';
    const readable = Object.keys(c.readable || {});
    if (readable.length) {
      tools.push({
        component: c.component, action: null,
        name: toolName(prefix, c.component, which, 'read'),
        description: `Read the state of ${who} that agents may see: ${readable.join(', ')}. Returns it as JSON.`,
        inputSchema: { type: 'object', properties: { keys: { type: 'array', items: { type: 'string', enum: readable }, description: 'Only these (left out: all of them).' } }, additionalProperties: false },
        annotations: { readOnlyHint: true },
        execute(input = {}) {
          const keys = Array.isArray(input.keys) ? input.keys : null;
          _aiAuditRecord({ type: 'agent_call', via: 'webmcp', component: c.component, action: 'read', args: keys ? [keys] : [] });
          const value = keys ? Object.fromEntries(keys.map((k) => [k, c.read(k)])) : c.snapshot();
          return JSON.stringify(plain(value));
        },
      });
    }
    for (const action of Object.keys(c.actionable || {})) {
      const params = ((c.params && c.params[action]) || []).map(param);
      const said = describe[`${c.component}.${action}`] ?? (c.docs && c.docs[action]);
      const properties = {}, required = [];
      for (const p of params) {
        properties[p.name] = p.rest ? { type: 'array', description: `The rest of what ${action} takes (${p.text}).` } : { description: p.optional ? `Optional (${p.text}).` : `${p.name}` };
        if (!p.optional) required.push(p.name);
      }
      tools.push({
        component: c.component, action,
        name: toolName(prefix, c.component, which, action),
        description: `${said ? said.replace(/\.?$/, '.') : `${action} on ${who}.`} Returns what it gave back and the readable state afterwards.${cannot}`,
        inputSchema: { type: 'object', properties, required, additionalProperties: false },
        annotations: { readOnlyHint: false, ...(consequential.includes(`${c.component}.${action}`) ? { consequentialHint: true } : {}) },
        async execute(input = {}) {
          const args = [];
          for (const p of params) { const v = input[p.name]; if (p.rest) args.push(...(Array.isArray(v) ? v : v === undefined ? [] : [v])); else args.push(v); }
          while (args.length && args[args.length - 1] === undefined && params[args.length - 1] && params[args.length - 1].optional) args.pop();
          _aiAuditRecord({ type: 'agent_call', via: 'webmcp', component: c.component, action, args: plain(args) });
          let result;
          try { result = await c.act(action, ...args); } catch (e) { throw new Error(`Refused: ${e && e.message ? e.message : e}`); }
          await Promise.resolve();
          return JSON.stringify(plain({ result, state: readable.length ? c.snapshot() : {} }));
        },
      });
    }
  }
  return tools;
}

let _running = null;

/** connectWebMCP(), unless the page asked to be left out (what the Vite plugin's line in index.html calls). */
export function autoWebMCP(options) {
  if (webmcpRefused()) return { supported: !!modelContext(), refused: true, tools: () => [], refresh() {}, stop() {} };
  return connectWebMCP(options);
}

/**
 * Register the page's tools with the browser and keep them in step with the components that are on it.
 * → { supported, tools(): string[], refresh(), stop() }. Without WebMCP in this browser it does nothing.
 */
export function connectWebMCP(options = {}) {
  if (_running) return _running;
  const mc = modelContext();
  if (!mc || typeof mc.registerTool !== 'function') return { supported: false, tools: () => [], refresh() {}, stop() {} };
  const live = new Map();                                              // name → { take(): takes it back }
  const take = (name) => { const t = live.get(name); live.delete(name); try { t && t.take(); } catch { /* already gone */ } };
  function refresh() {
    const now = webmcpTools(options), names = new Set(now.map((t) => t.name));
    for (const name of [...live.keys()]) if (!names.has(name)) take(name);
    for (const tool of now) {
      if (live.has(tool.name)) continue;
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const { component: _c, action: _a, ...def } = tool;
      let handle = null;
      const entry = { take() { controller && controller.abort(); if (handle && typeof handle.unregister === 'function') handle.unregister(); else if (typeof mc.unregisterTool === 'function') mc.unregisterTool(tool.name); } };
      live.set(tool.name, entry);
      try {
        const r = mc.registerTool(def, controller ? { signal: controller.signal } : undefined);
        if (r && typeof r.then === 'function') r.then((h) => { handle = h; }, (e) => { live.delete(tool.name); console.warn(`[Clarity WebMCP] ${tool.name} was not registered: ${e && e.message ? e.message : e}`); });
        else handle = r;
      } catch (e) { live.delete(tool.name); console.warn(`[Clarity WebMCP] ${tool.name} was not registered: ${e && e.message ? e.message : e}`); }
    }
  }
  // components come and go with the page's DOM; a page that changes it every frame is looked at five times a second
  let queued = null;
  const later = () => { if (!queued) queued = setTimeout(() => { queued = null; refresh(); }, 200); };
  refresh();
  const observer = typeof MutationObserver === 'function' && typeof document !== 'undefined' ? new MutationObserver(later) : null;
  if (observer) observer.observe(document.documentElement, { childList: true, subtree: true });
  if (typeof mc.waitForToolsUntil === 'function') { try { mc.waitForToolsUntil(Promise.resolve()); } catch { /* an older draft */ } }
  _running = {
    supported: true,
    tools: () => [...live.keys()],
    refresh,
    stop() { if (observer) observer.disconnect(); clearTimeout(queued); for (const name of [...live.keys()]) take(name); _running = null; },
  };
  return _running;
}
