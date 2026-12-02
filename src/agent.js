/**
 * Clarity.js — a door for agents outside the page
 *
 * A page that calls connectAgent() can be read and played by any AI agent that speaks MCP
 * (Claude Code, Claude Desktop, Cursor …), through `clarity mcp`:
 *
 *   import { connectAgent } from '@ozsarman/clarityjs/agent'
 *   connectAgent()                       // does nothing until the page is opened with ?agent in its address
 *
 *   $ npx clarity mcp --open http://localhost:5173
 *
 * The agent gets exactly what the page's `ai:` contracts allow, and nothing else: what
 * `ai:readable` lists it may read, what `ai:actionable` lists it may do. It can also hold the
 * clock and step it frame by frame, ask what is on the page, and look at a picture of the scene.
 *
 * The page talks to a server on this same computer only (127.0.0.1), and only when asked to.
 *
 * Author: Özdemir Şarman
 */

import { aiDiscover } from './runtime.js';
import { clock } from './game-loop.js';

const ROLES = { A: 'link', BUTTON: 'button', SELECT: 'combobox', TEXTAREA: 'textbox', IMG: 'img', CANVAS: 'img', H1: 'heading', H2: 'heading', H3: 'heading', H4: 'heading', H5: 'heading', H6: 'heading' };
const INPUTS = { checkbox: 'checkbox', radio: 'radio', range: 'slider', button: 'button', submit: 'button', reset: 'button', number: 'spinbutton', search: 'searchbox' };
const squeeze = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

/**
 * What is on the page, in words: for an agent that reads instead of looking. It lists what a
 * person could use or would be told (headings, buttons, links, fields with their values,
 * pictures and scenes with their labels, what a screen reader was last told) and the text
 * that is showing. Elements that are not shown are left out. Meshes of a `<Scene a11y>` are in
 * it too: to the page they are buttons and pictures like any other.
 * → { title, url, controls: [{ role, name, value?, state? }], text, lines }  (`lines`: all of it, to read)
 */
export function describePage(root = (typeof document !== 'undefined' ? document.body : null), { limit = 80, text = 1500 } = {}) {
  if (!root) return { title: '', url: '', controls: [], text: '', lines: '' };
  const doc = root.ownerDocument || root, view = doc.defaultView;
  // an element that is not shown (the walk stops there, so what is inside it is never looked at)
  const hidden = (e) => { if (e.hidden || e.getAttribute('aria-hidden') === 'true' || e.tagName === 'SCRIPT' || e.tagName === 'STYLE') return true; const s = view && view.getComputedStyle ? view.getComputedStyle(e) : null; return !!s && (s.display === 'none' || s.visibility === 'hidden'); };
  const controls = [], words = [];
  const walk = (el) => {
    if (el.nodeType === 3) { const t = squeeze(el.nodeValue); if (t) words.push(t); return; }
    if (el.nodeType !== 1 || hidden(el)) return;
    if (controls.length >= limit) { for (const child of el.childNodes) walk(child); return; }
    const tag = el.tagName, type = (el.getAttribute('type') || '').toLowerCase();
    const role = el.getAttribute('role') || (tag === 'INPUT' ? INPUTS[type] || 'textbox' : ROLES[tag]) || null;
    const labelled = el.getAttribute('aria-label') || (el.id && doc.querySelector(`label[for="${el.id}"]`)?.textContent) || el.getAttribute('alt') || el.getAttribute('title') || el.getAttribute('placeholder');
    if (role && role !== 'presentation' && role !== 'none' && (role !== 'img' || labelled)) {
      const c = { role, name: squeeze(labelled || (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' ? el.name : el.textContent)).slice(0, 120) };
      if (role === 'heading') c.level = Number(el.getAttribute('aria-level') || tag[1]) || 2;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { if (type === 'checkbox' || type === 'radio') c.state = el.checked ? 'checked' : 'not checked'; else if (type !== 'password') c.value = String(el.value ?? ''); }
      const now = el.getAttribute('aria-valuenow'); if (now != null) c.value = now;
      for (const k of ['pressed', 'checked', 'expanded', 'selected']) { const v = el.getAttribute('aria-' + k); if (v != null) c.state = (v === 'true' ? '' : 'not ') + k; }
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') c.state = 'disabled';
      if (c.name || c.value !== undefined) controls.push(c);
    }
    for (const child of el.childNodes) walk(child);
  };
  walk(root);
  const said = [...root.querySelectorAll('[aria-live]')].map((e) => squeeze(e.textContent)).filter(Boolean);
  const body = words.join(' ').slice(0, text);
  const line = (c) => `- ${c.role}${c.level ? ' ' + c.level : ''} "${c.name}"${c.value !== undefined ? ` = ${c.value}` : ''}${c.state ? ` (${c.state})` : ''}`;
  const out = { title: squeeze(doc.title), url: view ? String(view.location?.href ?? '') : '', controls, text: body };
  out.lines = [`Page "${out.title}" at ${out.url}`, controls.length ? 'On it:' : 'Nothing on it has a role or a name.', ...controls.map(line), ...(said.length ? ['Last announced: ' + said.join(' / ')] : []), ...(body ? ['Text showing: ' + body] : [])].join('\n');
  return out;
}

const plain = (v) => { try { return v === undefined ? null : JSON.parse(JSON.stringify(v)); } catch { return String(v); } };
const contracts = () => aiDiscover();
function find(name, index = 0) {
  const all = contracts().filter((c) => c.component === name);
  if (!all.length) throw new Error(`No component called "${name}" has an ai: contract on this page. There ${contracts().length === 1 ? 'is' : 'are'}: ${contracts().map((c) => c.component).join(', ') || 'none'}`);
  return all[Math.min(index, all.length - 1)];
}
const TESTS = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '>': (a, b) => a > b, '>=': (a, b) => a >= b, '<': (a, b) => a < b, '<=': (a, b) => a <= b };

/**
 * What an agent can ask of the page, by name. connectAgent() answers these for `clarity mcp`;
 * a test, or a bridge of your own, can call them directly.
 */
export function agentCommands({ view = null, logs = null } = {}) {
  return {
    /** What the page wrote to its console since connectAgent(): { level, since, limit } → { entries, next, dropped }. */
    logs(args = {}) {
      if (!logs) throw new Error('This page keeps no log: it is kept from connectAgent() on.');
      return logs.read(args);
    },
    /** Every component with a contract: what may be read and done. */
    games: () => ({
      title: typeof document !== 'undefined' ? document.title : '', url: typeof location !== 'undefined' ? location.href : '',
      components: contracts().map((c) => ({ component: c.component, readable: Object.keys(c.readable || {}), actions: Object.keys(c.actionable || {}).map((a) => `${a}(${(c.params && c.params[a] ? c.params[a] : ['…']).join(', ')})`) })).filter((c) => c.readable.length || c.actions.length),
      clock: { paused: clock.paused, elapsed: Math.round(clock.elapsed * 1000) / 1000 },
    }),
    read: ({ component, keys, index }) => { const c = find(component, index); return plain(keys && keys.length ? Object.fromEntries(keys.map((k) => [k, c.read(k)])) : c.snapshot()); },
    async act({ component, action, args = [], index }) {
      const c = find(component, index), result = await c.act(action, ...(Array.isArray(args) ? args : [args]));
      await Promise.resolve();
      return { result: plain(result), state: plain(c.snapshot()) };
    },
    /** Hold time, let it go, or move it on by hand: { do: 'pause' | 'resume' | 'step' | 'status', frames, dt }. */
    clock({ do: what = 'status', frames = 1, dt = 1 / 60 } = {}) {
      if (what === 'pause') clock.pause();
      else if (what === 'resume') clock.resume();
      else if (what === 'step') { clock.pause(); const n = Math.max(1, Math.min(6000, Math.floor(frames))); for (let i = 0; i < n; i++) clock.step(dt); }
      return { paused: clock.paused, elapsed: Math.round(clock.elapsed * 1000) / 1000 };
    },
    /** Wait until something that may be read meets a condition, or time runs out: { component, key, is: '>=', value, timeout }. */
    wait({ component, key, is = '==', value, timeout = 5000, index }) {
      const c = find(component, index), test = TESTS[is];
      if (!test) throw new Error(`"is" must be one of ${Object.keys(TESTS).join(' ')}`);
      const start = Date.now();
      return new Promise((done) => {
        const look = () => { const v = c.read(key), met = test(v, value), waited = Date.now() - start; if (met || waited >= Math.min(timeout, 60000)) done({ met, value: plain(v), waited }); else setTimeout(look, 50); };
        look();
      });
    },
    /** What is on the page, and in its scenes, in words. */
    view() { const page = describePage(); let scenes = []; if (view) { const v = view(); scenes = (Array.isArray(v) ? v : [v]).filter(Boolean); } return { page: { title: page.title, url: page.url, controls: page.controls }, scenes: scenes.map((s) => plain({ size: s.size, camera: s.camera, things: s.things })), text: [page.lines, ...scenes.map((s) => s.text)].join('\n\n') }; },
    /** A picture of a scene (or of the first canvas): { mimeType, data } with the data in base64. */
    screenshot({ index = 0, quality = 0.8 } = {}) {
      const scenes = [...document.querySelectorAll('.clarity-scene')].filter((e) => e.__glscene), canvases = [...document.querySelectorAll('canvas')];
      const url = scenes[index] ? scenes[index].__glscene.screenshot('image/jpeg', quality) : canvases[index] ? canvases[index].toDataURL('image/jpeg', quality) : null;
      if (!url) throw new Error('There is no canvas on this page to take a picture of. Use clarity_view for what is on it in words.');
      const cut = url.indexOf(',');
      return { mimeType: url.slice(5, url.indexOf(';')), data: url.slice(cut + 1) };
    },
  };
}

const LEVELS = ['debug', 'log', 'info', 'warn', 'error'];
const text = (x) => {
  if (typeof x === 'string') return x;
  if (x instanceof Error) return x.stack || `${x.name}: ${x.message}`;
  try { return JSON.stringify(x, (k, v) => (typeof v === 'bigint' ? String(v) : typeof Node !== 'undefined' && v instanceof Node ? `<${v.nodeName.toLowerCase()}>` : v)); } catch { return String(x); }
};
/**
 * Keep what the page writes to its console, its uncaught errors and rejected promises, and the build errors the
 * dev server shows in the error overlay: the last `most` entries, each with a number that only grows.
 * → { read({ level, since, limit }), stop() }
 */
export function keepLogs({ most = 500 } = {}) {
  const entries = [];
  let seq = 0, dropped = 0;
  const add = (level, parts, at) => {
    entries.push({ seq: ++seq, level, time: Math.round(performance.now()), text: parts.map(text).join(' ').slice(0, 4000), ...(at ? { at } : {}) });
    if (entries.length > most) { entries.shift(); dropped++; }
  };
  const was = {};
  for (const level of LEVELS) {
    if (typeof console[level] !== 'function') continue;
    was[level] = console[level];
    console[level] = function (...parts) { try { add(level, parts); } catch { /* the log never breaks the page */ } return was[level].apply(this, parts); };
  }
  const onError = (e) => add('error', [e.error || e.message || 'Error'], e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : undefined);
  const onRejection = (e) => add('error', ['Unhandled rejection:', e.reason]);
  const onBuild = (e) => { const d = e.detail || {}; add('error', [`${d.type === 'compiler' ? 'Build error' : 'Error'}: ${d.message}`], d.file ? `${d.file}${d.line ? ':' + d.line + (d.col ? ':' + d.col : '') : ''}` : undefined); };
  const w = typeof window !== 'undefined' ? window : null;
  w?.addEventListener('error', onError);
  w?.addEventListener('unhandledrejection', onRejection);
  w?.addEventListener('clarity:overlay-error', onBuild);
  return {
    read({ level = 'log', since = 0, limit = 100 } = {}) {
      const min = Math.max(0, LEVELS.indexOf(level));
      const out = entries.filter((e) => e.seq > since && LEVELS.indexOf(e.level) >= min).slice(-Math.max(1, Math.min(500, limit)));
      return { entries: out, next: seq, dropped: since < (entries[0]?.seq ?? 1) - 1 ? dropped : 0 };
    },
    stop() {
      for (const level of Object.keys(was)) console[level] = was[level];
      w?.removeEventListener('error', onError); w?.removeEventListener('unhandledrejection', onRejection); w?.removeEventListener('clarity:overlay-error', onBuild);
    },
  };
}

let pageLogs = null;

/**
 * Let an agent in. Options:
 *   when: 'asked' (the default: only when the page's address has ?agent or ?agent=<port>) | 'always';
 *   port (7332) and host ('127.0.0.1'): where `clarity mcp` listens;
 *   view: () => describeView(scene) from @clarity-js/gl, so the agent can be told what is in a 3D scene.
 * → { connected, stop() }. Nothing is sent anywhere until a `clarity mcp` on this computer answers.
 */
export function connectAgent({ when = 'asked', port = 7332, host = '127.0.0.1', view = null } = {}) {
  const off = { connected: false, stop() {} };
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') return off;
  const asked = /[?&]agent(?:=(\d+))?(?:&|$)/.exec(location.search);
  if (when !== 'always' && !asked) return off;
  if (asked && asked[1]) port = Number(asked[1]);
  const logs = (pageLogs ??= keepLogs());                 // one log for the page, however often it connects
  const base = `http://${host}:${port}`, id = Math.random().toString(36).slice(2, 10), commands = agentCommands({ view, logs });
  const source = new EventSource(`${base}/events?page=${id}&title=${encodeURIComponent(document.title)}&url=${encodeURIComponent(location.href)}`);
  const api = { connected: false, stop() { source.close(); api.connected = false; } };
  const answer = (body) => fetch(`${base}/result`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ page: id, ...body }) }).catch(() => {});
  source.onopen = () => { api.connected = true; };
  source.onerror = () => { api.connected = false; };
  source.onmessage = async (event) => {
    let msg; try { msg = JSON.parse(event.data); } catch { return; }
    try {
      const fn = commands[msg.op];
      if (!fn) throw new Error(`The page does not know "${msg.op}"`);
      answer({ id: msg.id, ok: true, value: await fn(msg.args || {}) });
    } catch (e) { answer({ id: msg.id, ok: false, error: String(e && e.message ? e.message : e) }); }
  };
  return api;
}
