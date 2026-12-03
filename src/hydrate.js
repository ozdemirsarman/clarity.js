/**
 * Clarity.js — Client-Side Hydration
 *
 * hydrateRoot() attaches reactivity to server-rendered HTML without a
 * visible content shift. The server serialises signal state into
 * window.__CLARITY_DATA__; the client reads it back and re-mounts the
 * component with the same initial values — so the rendered DOM is
 * byte-for-byte identical to what the server produced.
 *
 * Usage (client entry point):
 *
 *   import { hydrateRoot }  from '@ozsarman/clarityjs/hydrate';
 *   import { MyComponent }  from './MyComponent.js';
 *
 *   hydrateRoot(
 *     document.getElementById('app'),
 *     MyComponent,
 *     { /* optional props *\/ }
 *   );
 *
 * Server side (Node.js / Express):
 *
 *   import { renderToDocument } from '@ozsarman/clarityjs/ssr';
 *   const html = renderToDocument(MyComponent, { props: { ... }, clientScript: '/app.js' });
 *   res.send(html);
 *
 * Author: Özdemir Şarman
 */

// ─── How hydration works (0.12) ───────────────────────────────────────────────
//
// Compiled components build their DOM bottom-up (children before parents), so
// intercepting document.createElement in document order cannot line client
// nodes up with server nodes. hydrateRoot() therefore:
//
//   1. renders the component on the client into a detached tree (same props,
//      same window.__CLARITY_DATA__),
//   2. compares that tree with the server HTML — tags, attributes, text and
//      child counts; comment markers and whitespace-only text are ignored —
//      and reports every difference with a CSS-like path,
//   3. carries over what the user did before the JS arrived: values typed into
//      inputs/textareas, checkbox/radio state, <select> choices (followed by an
//      input/change event so bound state updates), and keyboard focus,
//   4. swaps the server nodes for the client nodes in one replaceChildren()
//      call and runs onMount hooks — now that the nodes are in the document.
//
// When server and client agree the swap is invisible: the same markup replaces
// the same markup in a single synchronous step, before the next paint.

import {
  createRoot, getOwner, _flushMounts, _runMountHooks, _runCleanupHooks, _aiRegistryAdd, _idScoped,
} from './runtime.js';
import { applyFills } from './ppr.js';

/** The page's data: `window.__CLARITY_DATA__`, or the JSON in `<script type="application/json" id="__CLARITY_DATA__">`. */
function _pageData() {
  if (typeof window === 'undefined') return {};
  if (window.__CLARITY_DATA__) return window.__CLARITY_DATA__;
  const el = typeof document !== 'undefined' ? document.getElementById?.('__CLARITY_DATA__') : null;
  if (el && el.type === 'application/json') {
    try { window.__CLARITY_DATA__ = JSON.parse(el.textContent || '{}'); return window.__CLARITY_DATA__; } catch { /* not JSON */ }
  }
  return {};
}

const IGNORED_ATTRS = new Set(['data-clarity-hydrated']);
const normText = (s) => s.replace(/\s+/g, ' ').trim();

/** Element children and merged, non-blank text runs (comments are ignored). */
function _tokens(node) {
  const out = [];
  let txt = null;
  for (const n of node.childNodes) {
    if (n.nodeType === 3) txt = (txt ?? '') + n.nodeValue;
    else if (n.nodeType === 1) {
      if (txt !== null && txt.trim()) out.push({ text: normText(txt) });
      txt = null;
      out.push(n);
    }
  }
  if (txt !== null && txt.trim()) out.push({ text: normText(txt) });
  return out;
}

function _label(el) {
  let s = el.tagName.toLowerCase();
  if (el.id) s += '#' + el.id;
  else if (el.getAttribute('class')) s += '.' + el.getAttribute('class').trim().split(/\s+/).join('.');
  return s;
}

/** The attributes of a form control that stand for what it holds (compared as a property, not as text). */
function _heldBy(el) {
  const tag = el.tagName;
  if (tag === 'TEXTAREA') return ['value'];
  if (tag === 'OPTION') return ['selected'];
  if (tag !== 'INPUT') return [];
  const type = (el.getAttribute('type') || 'text').toLowerCase();
  if (type === 'checkbox' || type === 'radio') return ['checked'];
  // these keep their value in the attribute itself
  return ['hidden', 'submit', 'button', 'reset', 'image', 'file'].includes(type) ? [] : ['value'];
}

function _attrs(el) {
  const m = new Map();
  for (const a of el.attributes ?? []) if (!IGNORED_ATTRS.has(a.name)) m.set(a.name, a.value);
  return m;
}

/**
 * Compare two DOM trees. Returns a list of differences:
 *   { path, type: 'tag' | 'attribute' | 'text' | 'children', server, client, name? }
 * @param {Node} server
 * @param {Node} client
 */
let _cssProbe = null;
function _cssWords(text) {
  const doc = globalThis.document;
  if (!doc?.createElement) return String(text).replace(/\s+/g, '').replace(/;$/, '');
  _cssProbe ??= doc.createElement('div');
  _cssProbe.style.cssText = text;
  return _cssProbe.style.cssText;
}

export function diffDOM(server, client, path = '', out = []) {
  if (server.nodeType === 1 && client.nodeType === 1) {
    if (server.tagName !== client.tagName) {
      out.push({ path: path || _label(server), type: 'tag', server: server.tagName.toLowerCase(), client: client.tagName.toLowerCase() });
      return out;
    }
    const here = path || _label(server);
    const sa = _attrs(server), ca = _attrs(client);
    const held = _heldBy(server);
    for (const name of new Set([...sa.keys(), ...ca.keys()])) {
      if (held.includes(name)) continue;
      let sv = sa.get(name), cv = ca.get(name);
      // the client sets style through the CSSOM, which writes the attribute in its own words ("margin:0" → "margin: 0px;")
      if (name === 'style' && sv !== cv && sv != null && cv != null) { const a = _cssWords(sv); if (a === _cssWords(cv)) continue; }
      if (sv !== cv) out.push({ path: here, type: 'attribute', name, server: sv ?? null, client: cv ?? null });
    }
    // What a form control holds is written into the server's HTML (value="…", checked, selected, a
    // textarea's text) and set as a property by the client (`el.value = …`): the two are the same thing,
    // so compare what the server's HTML says with what the client's control holds. (`default…` is what
    // the HTML said, whatever was typed since: that is carried over further down.)
    const tag = server.tagName;
    const differs = (name, sv, cv) => { if (sv !== cv) out.push({ path: here, type: 'attribute', name, server: sv, client: cv }); };
    if (held.includes('checked')) differs('checked', !!server.defaultChecked, !!client.checked);
    if (held.includes('value')) differs('value', server.defaultValue ?? '', client.value ?? '');
    if (tag === 'SELECT' && server.options && client.options) {
      const chosen = (el, by) => { const on = [...el.options].map((o, i) => (o[by] ? i : -1)).filter((i) => i >= 0); return (on.length || el.multiple ? on : [[...el.options].findIndex((o) => !o.disabled)].filter((i) => i >= 0)).join(); };
      differs('selected', chosen(server, 'defaultSelected'), chosen(client, 'selected'));
    }
    if (tag !== 'TEXTAREA') _diffChildren(server, client, here, out);
    return out;
  }
  _diffChildren(server, client, path, out);
  return out;
}

function _diffChildren(server, client, here, out) {
  out ??= [];
  const st = _tokens(server), ct = _tokens(client);
  if (st.length !== ct.length) {
    out.push({ path: here || '(root)', type: 'children', server: st.length, client: ct.length });
  }
  const n = Math.min(st.length, ct.length);
  let elIndex = 0;
  for (let i = 0; i < n; i++) {
    const a = st[i], b = ct[i];
    const aText = !a.nodeType, bText = !b.nodeType;
    if (aText || bText) {
      if (aText && bText) {
        if (a.text !== b.text) out.push({ path: here || '(root)', type: 'text', server: a.text, client: b.text });
      } else {
        out.push({ path: here || '(root)', type: 'children', server: aText ? `text "${a.text}"` : `<${a.tagName.toLowerCase()}>`, client: bText ? `text "${b.text}"` : `<${b.tagName.toLowerCase()}>` });
      }
      continue;
    }
    elIndex++;
    const childPath = (here ? here + ' > ' : '') + _label(a) + (here ? `:nth-child(${elIndex})` : '');
    diffDOM(a, b, childPath, out);
  }
  return out;
}

// ─── Carrying user state across the swap ─────────────────────────────────────

function _elementPath(root, el) {
  const p = [];
  for (let n = el; n && n !== root; n = n.parentElement) {
    const parent = n.parentElement;
    if (!parent) return null;
    p.unshift(Array.prototype.indexOf.call(parent.children, n));
  }
  return p;
}

function _follow(roots, path) {
  // roots: the top-level element list (container.children of server / client side)
  let n = { children: roots };
  for (const i of path) {
    n = n.children[i];
    if (!n) return null;
  }
  return n;
}

const FORM_SEL = 'input, textarea, select';

function _userChanged(el) {
  const tag = el.tagName;
  if (tag === 'TEXTAREA') return el.value !== el.defaultValue;
  if (tag === 'SELECT') return [...el.options].some((o) => o.selected !== o.defaultSelected);
  const type = (el.getAttribute('type') || 'text').toLowerCase();
  if (type === 'checkbox' || type === 'radio') return el.checked !== el.defaultChecked;
  if (type === 'file' || type === 'password') return false;
  return el.value !== el.defaultValue;
}

function _carryOver(container, serverRoots, clientRoots) {
  const moves = [];
  for (const el of container.querySelectorAll(FORM_SEL)) {
    if (!_userChanged(el)) continue;
    const path = _elementPath(container, el);
    const twin = path && _follow(clientRoots, path);
    if (!twin || twin.tagName !== el.tagName) continue;
    moves.push({ from: el, to: twin });
  }
  let focus = null;
  const active = container.ownerDocument?.activeElement;
  if (active && active !== container && container.contains(active)) {
    const path = _elementPath(container, active);
    const twin = path && _follow(clientRoots, path);
    if (twin && twin.tagName === active.tagName) {
      focus = { to: twin, start: active.selectionStart ?? null, end: active.selectionEnd ?? null };
    }
  }
  void serverRoots;
  return () => {
    for (const { from, to } of moves) {
      const type = (to.getAttribute('type') || '').toLowerCase();
      if (to.tagName === 'SELECT') {
        [...to.options].forEach((o, i) => { o.selected = !!from.options[i]?.selected; });
        to.dispatchEvent(new (to.ownerDocument?.defaultView ?? globalThis).Event('change', { bubbles: true }));
      } else if (type === 'checkbox' || type === 'radio') {
        to.checked = from.checked;
        to.dispatchEvent(new (to.ownerDocument?.defaultView ?? globalThis).Event('change', { bubbles: true }));
      } else {
        to.value = from.value;
        to.dispatchEvent(new (to.ownerDocument?.defaultView ?? globalThis).Event('input', { bubbles: true }));
      }
    }
    if (focus) {
      try {
        focus.to.focus();
        if (focus.start != null && typeof focus.to.setSelectionRange === 'function') focus.to.setSelectionRange(focus.start, focus.end);
      } catch { /* not focusable */ }
    }
    return moves.length;
  };
}

// ─── hydrateRoot ─────────────────────────────────────────────────────────────

/**
 * Attach client-side reactivity to server-rendered HTML.
 *
 * @param {Element}  container    DOM element that wraps the server HTML (e.g. #app)
 * @param {Function} ComponentFn  Compiled Clarity component function
 * @param {object}   [props={}]   Props to pass to the component
 * @param {object}   [options]
 * @param {(m: object[]) => void} [options.onMismatch]  called with the differences (if any)
 * @param {boolean}  [options.warn=true]  log differences with console.warn
 * @param {string}   [options.idPrefix]   what useId() ids start with: the one the server render of this root was given
 * @returns {{ unmount: () => void, mismatches: object[], restored: number }}
 */
export function hydrateRoot(container, ComponentFn, props = {}, options = {}) {
  if (!container) {
    throw new Error('[Clarity] hydrateRoot: container element not found');
  }
  // Holes of a partially prerendered page whose content has arrived take it first (1.14)
  const doc0 = container.ownerDocument ?? globalThis.document;
  if (doc0?.querySelector?.('template[data-clarity-fill]')) applyFills(doc0, true);
  const ssrData = _pageData();
  const allProps = { ...props, __ssr: ssrData };

  // 1. Client render into a detached tree (no onMount yet).
  let owner = null;
  let dispose = () => {};
  let rendered;
  try {
    rendered = _idScoped(options.idPrefix, () => createRoot((d) => {
      dispose = d;
      owner = getOwner();
      return ComponentFn(allProps);
    }));
  } catch (err) {
    dispose();
    throw err;
  }
  if (!_isNodeLike(rendered)) {
    dispose();
    console.error('[Clarity] hydrateRoot: component must return a DOM Node');
    return { unmount() {}, mismatches: [], restored: 0 };
  }
  const doc = container.ownerDocument ?? globalThis.document;
  const topNodes = rendered.nodeType === 11 ? [...rendered.childNodes] : [rendered];
  const hasServerHTML = !!(container.childNodes?.length) && String(container.innerHTML ?? '').trim() !== '';
  let holder = null;
  if (hasServerHTML) {
    holder = doc.createElement('div');
    holder.appendChild(rendered);
  }

  // 2. Compare with the server HTML.
  const mismatches = hasServerHTML ? _diffChildren(container, holder, '', []) : [];
  if (mismatches.length) {
    if (options.warn !== false) {
      const shown = mismatches.slice(0, 5).map((m) =>
        `  ${m.path}: ${m.type}${m.name ? ` "${m.name}"` : ''} — server ${JSON.stringify(m.server)}, client ${JSON.stringify(m.client)}`).join('\n');
      console.warn(
        `[Clarity] hydrateRoot: ${mismatches.length} difference(s) between the server HTML and the client render ` +
        `(the client version is used). Render the same component with the same props and data on both sides.\n${shown}` +
        (mismatches.length > 5 ? `\n  … and ${mismatches.length - 5} more` : ''));
    }
    if (typeof options.onMismatch === 'function') {
      try { options.onMismatch(mismatches); } catch (e) { console.error(e); }
    }
  }

  // 3. Carry over form input and focus, 4. swap, run onMount.
  const restore = hasServerHTML ? _carryOver(container, [...container.children], [...holder.children]) : () => 0;
  if (typeof container.replaceChildren === 'function') container.replaceChildren(...topNodes);
  else {
    while (container.firstChild) container.removeChild(container.firstChild);
    for (const n of topNodes) container.appendChild(n);
  }
  const restored = restore();
  _flushMounts(owner);
  for (const n of topNodes) {
    if (n.nodeType !== 1) continue;
    if (n.__clarity_ai__) _aiRegistryAdd(n);
    if (typeof n.__clarity_mount__ === 'function' && !n.__clarity_mounted__ && typeof n.querySelectorAll !== 'function') {
      n.__clarity_mounted__ = true;
      n.__clarity_mount__();
    } else _runMountHooks(n);
  }
  container.setAttribute('data-clarity-hydrated', 'true');

  let done = false;
  return {
    mismatches,
    restored,
    unmount() {
      if (done) return;
      done = true;
      dispose();
      for (const n of topNodes) {
        if (n.nodeType === 1) _runCleanupHooks(n);
        if (n.parentNode) n.parentNode.removeChild(n);
      }
      container.removeAttribute('data-clarity-hydrated');
    },
  };
}

// ─── Duck-typing helper (avoids `instanceof Node` which is browser-only) ─────
function _isNodeLike(val) {
  return val !== null && typeof val === 'object' && typeof val.nodeType === 'number';
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * isHydrated — check if a container has been hydrated by Clarity.
 *
 * @param {Element} container
 * @returns {boolean}
 */
export function isHydrated(container) {
  return container?.getAttribute('data-clarity-hydrated') === 'true';
}

/**
 * getSSRData — read the server-serialised state object.
 * Returns an empty object if not available (e.g. no SSR).
 *
 * @returns {Record<string, unknown>}
 */
export function getSSRData() {
  return _pageData();
}
