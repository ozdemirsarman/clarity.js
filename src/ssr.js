/**
 * Clarity.js — Server-Side Rendering
 *
 * Provides renderToString() and renderToStaticHTML() for server environments.
 * Components run inside a lightweight fake DOM; effects flush synchronously.
 * The result is an HTML string plus serialised signal state for client hydration.
 *
 * Quick start:
 *
 *   import { compile }         from '@ozsarman/clarityjs';
 *   import { renderToString }  from '@ozsarman/clarityjs/ssr';
 *
 *   // 1. Compile the .clarity source with runtimePath pointing to ssr-runtime.js
 *   const { code } = compile(src, { runtimePath: './ssr-runtime.js' });
 *
 *   // 2. Import the compiled component (or pass the function directly)
 *   const { MyComponent } = await import('./MyComponent.server.js');
 *
 *   // 3. Render
 *   const { html, state } = renderToString(MyComponent, { title: 'Hello' });
 *
 * Author: Özdemir Şarman
 */

// ─── HTML helpers ─────────────────────────────────────────────────────────────

import { sanitizeURL, isURLAttr } from './security.js';
import { createRoot, _idScoped } from './runtime.js';
import { resolveServerComponents } from './server-components.js';

const _ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHTML(s)  { return String(s ?? '').replace(/[&<>"']/g, c => _ESC[c]); }
export function escapeAttr(s)  { return String(s ?? '').replace(/[&<>"']/g, c => _ESC[c]); }

// Serialise state for an inline <script>. Plain JSON.stringify is unsafe here:
// a value containing `</script>` (or U+2028/U+2029) breaks out of the tag. We
// escape the lexer-significant characters while keeping valid JSON.
export function safeJSONForScript(value) {
  return JSON.stringify(value ?? null)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const VOID_ELEMENTS = new Set([
  'area','base','br','col','embed','hr','img','input',
  'link','meta','param','source','track','wbr',
]);
const BOOLEAN_ATTRS = new Set([
  'checked','disabled','readonly','required','multiple',
  'selected','autofocus','autoplay','controls','hidden',
  'loop','muted','open','defer','async',
]);

// ─── SSR Style proxy ──────────────────────────────────────────────────────────
// Mirrors the browser CSSStyleDeclaration enough for generated code.

class SSRStyle {
  #props = {};
  #owner;
  constructor(owner) { this.#owner = owner; }
  get cssText() {
    return Object.entries(this.#props).map(([k, v]) => `${k}:${v}`).join(';');
  }
  set cssText(v) {
    this.#props = {};
    if (!v) return;
    for (const part of String(v).split(';')) {
      const idx = part.indexOf(':');
      if (idx < 0) continue;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key) this.#props[key] = val;
    }
    this.#owner._syncStyle();
  }
  setProperty(k, v) { this.#props[k] = v; this.#owner._syncStyle(); }
  removeProperty(k) { delete this.#props[k]; this.#owner._syncStyle(); }
}

// ─── SSR Node classes ─────────────────────────────────────────────────────────

class SSRTextNode {
  nodeType = 3;
  _parent  = null;
  #text;
  constructor(text) { this.#text = String(text ?? ''); }
  get parentNode()     { return this._parent; }
  get nextSibling()     { const l = this._parent?._childList?.(); if (!l) return null; const i = l.indexOf(this); return i >= 0 ? (l[i + 1] ?? null) : null; }
  get previousSibling() { const l = this._parent?._childList?.(); if (!l) return null; const i = l.indexOf(this); return i > 0 ? l[i - 1] : null; }
  get isConnected()     { return false; }
  get textContent()    { return this.#text; }
  set textContent(v)   { this.#text = String(v ?? ''); }
  get data()           { return this.#text; }
  set data(v)          { this.#text = String(v ?? ''); }
  toHTML()             { return escapeHTML(this.#text); }
}

class SSRComment {
  nodeType  = 8;
  _parent   = null;
  #text;
  constructor(text) { this.#text = String(text ?? ''); }
  get parentNode()  { return this._parent; }
  get nextSibling()     { const l = this._parent?._childList?.(); if (!l) return null; const i = l.indexOf(this); return i >= 0 ? (l[i + 1] ?? null) : null; }
  get previousSibling() { const l = this._parent?._childList?.(); if (!l) return null; const i = l.indexOf(this); return i > 0 ? l[i - 1] : null; }
  get isConnected()     { return false; }
  get textContent() { return ''; }
  toHTML()          { return `<!--${this.#text}-->`; }
}

class SSRFragment {
  nodeType  = 11;
  _parent   = null;
  _children = [];
  _childList()     { return this._children; }
  get childNodes() { return [...this._children]; }
  get firstChild() { return this._children[0] ?? null; }
  get lastChild()  { return this._children[this._children.length - 1] ?? null; }
  get parentNode() { return null; }

  appendChild(child) {
    if (!child) return child;
    if (child instanceof SSRFragment) {
      for (const c of [...child._children]) this.appendChild(c);
      return child;
    }
    if (child._parent && child._parent !== this) child._parent.removeChild?.(child);
    else if (child._parent === this) { const j = this._children.indexOf(child); if (j >= 0) this._children.splice(j, 1); }
    child._parent = this;
    this._children.push(child);
    return child;
  }
  insertBefore(newNode, refNode) {
    if (!refNode) return this.appendChild(newNode);
    if (newNode instanceof SSRFragment) {
      for (const c of [...newNode._children]) this.insertBefore(c, refNode);
      return newNode;
    }
    if (newNode._parent) newNode._parent.removeChild?.(newNode);
    const idx = this._children.indexOf(refNode);
    if (idx >= 0) {
      newNode._parent = this;
      this._children.splice(idx, 0, newNode);
    } else {
      this.appendChild(newNode);
    }
    return newNode;
  }
  removeChild(child) {
    const idx = this._children.indexOf(child);
    if (idx >= 0) { this._children.splice(idx, 1); child._parent = null; }
    return child;
  }
  get textContent() { return this._children.map(c => c.textContent ?? '').join(''); }
  toHTML() { return this._children.map(c => c.toHTML?.() ?? '').join(''); }
}

export class SSRElement {
  nodeType = 1;
  _parent  = null;
  #tag;
  #attrs   = new Map();
  #children = [];
  #style;
  // Storage for AI contract — collected during renderToString
  __clarity_ai__      = null;
  __clarity_cleanup__ = null;
  __clarity_mount__   = null;

  constructor(tag) {
    this.#tag   = String(tag).toLowerCase();
    this.#style = new SSRStyle(this);
  }

  // ── Hierarchy ──────────────────────────────────────────────────────────────

  get tagName()  { return this.#tag.toUpperCase(); }
  get parentNode() { return this._parent; }
  _childList()     { return this.#children; }
  get nextSibling()     { const l = this._parent?._childList?.(); if (!l) return null; const i = l.indexOf(this); return i >= 0 ? (l[i + 1] ?? null) : null; }
  get previousSibling() { const l = this._parent?._childList?.(); if (!l) return null; const i = l.indexOf(this); return i > 0 ? l[i - 1] : null; }
  get isConnected()     { return false; }

  get firstChild() { return this.#children[0] ?? null; }
  get lastChild()  { return this.#children[this.#children.length - 1] ?? null; }
  get childNodes() { return [...this.#children]; }
  // Getter for children (non-comment non-text)
  get children() { return this.#children.filter(c => c.nodeType === 1); }

  appendChild(child) {
    if (!child) return child;
    if (child instanceof SSRFragment) {
      for (const c of [...child._children]) this.appendChild(c);
      return child;
    }
    if (child._parent) child._parent.removeChild(child);
    child._parent = this;
    this.#children.push(child);
    return child;
  }

  insertBefore(newNode, refNode) {
    if (!refNode) return this.appendChild(newNode);
    if (newNode instanceof SSRFragment) {
      for (const c of [...newNode._children]) this.insertBefore(c, refNode);
      return newNode;
    }
    if (newNode._parent) newNode._parent.removeChild(newNode);
    const idx = this.#children.indexOf(refNode);
    if (idx >= 0) {
      newNode._parent = this;
      this.#children.splice(idx, 0, newNode);
    } else {
      this.appendChild(newNode);
    }
    return newNode;
  }

  removeChild(child) {
    const idx = this.#children.indexOf(child);
    if (idx >= 0) { this.#children.splice(idx, 1); child._parent = null; }
    return child;
  }

  append(...nodes) {
    for (const n of nodes) this.appendChild(typeof n === 'string' ? new SSRTextNode(n) : n);
  }

  replaceChildren(...nodes) {
    for (const c of [...this.#children]) this.removeChild(c);
    this.append(...nodes);
  }

  replaceChild(newChild, oldChild) {
    const idx = this.#children.indexOf(oldChild);
    if (idx >= 0) {
      if (newChild._parent) newChild._parent.removeChild(newChild);
      newChild._parent   = this;
      oldChild._parent   = null;
      this.#children[idx] = newChild;
    }
    return oldChild;
  }

  contains(node) {
    let n = node;
    while (n) { if (n === this) return true; n = n._parent; }
    return false;
  }

  // ── Attributes ─────────────────────────────────────────────────────────────

  setAttribute(k, v)   { this.#attrs.set(String(k), v); }
  removeAttribute(k)   { this.#attrs.delete(String(k)); }
  hasAttribute(k)      { return this.#attrs.has(String(k)); }
  getAttribute(k)      { return this.#attrs.get(String(k)) ?? null; }

  /** DOMTokenList-like view of the class attribute (add/remove/toggle/contains). */
  get classList() {
    const el = this;
    const list = () => String(el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
    const write = (arr) => { if (arr.length) el.setAttribute('class', arr.join(' ')); else el.removeAttribute('class'); };
    return {
      add(...c) { const a = list(); for (const x of c) if (!a.includes(x)) a.push(x); write(a); },
      remove(...c) { write(list().filter((x) => !c.includes(x))); },
      contains(c) { return list().includes(c); },
      toggle(c, force) {
        const has = list().includes(c);
        const on = force === undefined ? !has : !!force;
        if (on && !has) this.add(c);
        else if (!on && has) this.remove(c);
        return on;
      },
      get length() { return list().length; },
      toString() { return list().join(' '); },
    };
  }

  // Common property shortcuts generated by Clarity codegen
  get className()  { return this.getAttribute('class') ?? ''; }
  set className(v) { this.setAttribute('class', v ?? ''); }
  get id()         { return this.getAttribute('id') ?? ''; }
  set id(v)        { this.setAttribute('id', String(v)); }
  get href()       { return this.getAttribute('href') ?? ''; }
  set href(v)      { this.setAttribute('href', String(v)); }
  get src()        { return this.getAttribute('src') ?? ''; }
  set src(v)       { this.setAttribute('src', String(v)); }
  get value()      { return this.getAttribute('value') ?? ''; }
  set value(v)     { this.setAttribute('value', String(v ?? '')); }
  get checked()    { return this.hasAttribute('checked'); }
  set checked(v)   { v ? this.setAttribute('checked', '') : this.removeAttribute('checked'); }
  get selected()   { return this.hasAttribute('selected'); }      // an <option> chosen by a property is chosen in the HTML
  set selected(v)  { v ? this.setAttribute('selected', '') : this.removeAttribute('selected'); }
  get disabled()   { return this.hasAttribute('disabled'); }
  set disabled(v)  { v ? this.setAttribute('disabled', '') : this.removeAttribute('disabled'); }

  // ── Style ──────────────────────────────────────────────────────────────────

  get style() { return this.#style; }
  _syncStyle() {
    const css = this.#style.cssText;
    if (css) this.#attrs.set('style', css);
    else this.#attrs.delete('style');
  }

  // ── Text content ───────────────────────────────────────────────────────────

  get textContent() { return this.#children.map(c => c.textContent ?? '').join(''); }
  set textContent(v) {
    this.#children = [];
    const s = String(v ?? '');
    if (s !== '') {
      const t = new SSRTextNode(s);
      t._parent = this;
      this.#children.push(t);
    }
  }

  get innerHTML() { return this.#children.map(c => c.toHTML?.() ?? '').join(''); }
  set innerHTML(v) {
    // Very naive — just treat as raw HTML text in an SSR text node
    this.#children = [];
    if (v) {
      // Wrap in a raw node that doesn't escape
      const raw = { nodeType: 3, textContent: v, _parent: this, toHTML: () => String(v) };
      this.#children.push(raw);
    }
  }

  // ── Events (no-ops in SSR) ─────────────────────────────────────────────────

  addEventListener()    {}
  removeEventListener() {}
  dispatchEvent()       { return true; }

  // ── querySelector (used by some runtime helpers) ───────────────────────────

  querySelector()    { return null; }
  querySelectorAll() { return []; }

  // ── Serialisation ──────────────────────────────────────────────────────────

  toHTML() {
    const parts = [];
    // What a <textarea> holds is its text, not an attribute: `el.value = …` is written between the tags.
    const text = this.#tag === 'textarea' && this.#children.length === 0 ? this.#attrs.get('value') : undefined;
    // And what a <select> holds is which of its options is chosen: `el.value = …` marks that option.
    const pick = this.#tag === 'select' && this.#attrs.has('value') ? String(this.#attrs.get('value') ?? '') : undefined;
    if (pick !== undefined) {
      const options = [];
      const walk = (el) => { for (const c of el.#children) if (c instanceof SSRElement) { if (c.#tag === 'option') options.push(c); else walk(c); } };
      walk(this);
      if (!options.some((o) => o.hasAttribute('selected'))) {
        const hit = options.find((o) => String(o.getAttribute('value') ?? o.textContent) === pick);
        if (hit) hit.setAttribute('selected', '');
      }
    }
    for (const [k, v] of this.#attrs) {
      if ((text !== undefined || pick !== undefined) && k === 'value') continue;
      if (v === false || v === null || v === undefined) continue;
      if (v === true || (typeof v === 'string' && v === '' && BOOLEAN_ATTRS.has(k))) {
        parts.push(k);
      } else if (BOOLEAN_ATTRS.has(k) && v && !(k === 'hidden' && v === 'until-found')) {
        parts.push(k);
      } else {
        const safe = isURLAttr(k) ? sanitizeURL(v, { attr: k }) : v;
        parts.push(`${k}="${escapeAttr(safe)}"`);
      }
    }
    const attrStr = parts.length ? ' ' + parts.join(' ') : '';
    if (VOID_ELEMENTS.has(this.#tag)) return `<${this.#tag}${attrStr}>`;
    if (text !== undefined && text !== null && text !== false) return `<textarea${attrStr}>${escapeHTML(String(text))}</textarea>`;
    const inner = this.#children.map(c => c.toHTML?.() ?? escapeHTML(String(c))).join('');
    return `<${this.#tag}${attrStr}>${inner}</${this.#tag}>`;
  }
}

// ─── SSR document factory ─────────────────────────────────────────────────────

function createSSRDocument() {
  const body = new SSRElement('body');
  const head = new SSRElement('head');
  return {
    body,
    head,
    createElement:           (tag)  => new SSRElement(tag),
    createElementNS:         (_ns, tag) => new SSRElement(tag),
    createTextNode:          (text) => new SSRTextNode(text),
    createComment:           (text) => new SSRComment(text),
    createDocumentFragment:  ()     => new SSRFragment(),
    getElementById:          ()     => null,
    querySelector:           ()     => null,
    querySelectorAll:        ()     => [],
    addEventListener:        ()     => {},
    removeEventListener:     ()     => {},
    // For portal support — return body so portals render inline
    _portals: [],
    // Lets runtime code tell the server render apart from a browser document.
    __clarity_ssr__: true,
  };
}

// ─── renderToString ───────────────────────────────────────────────────────────

/**
 * Renders a Clarity component to an HTML string on the server.
 *
 * The component function is called inside a sandboxed environment where:
 *   • `document` is replaced with a lightweight SSR fake DOM
 *   • `queueMicrotask` is stubbed to run tasks synchronously after the
 *     component returns (ensures <when> and <list> effects flush correctly)
 *   • `window` is stubbed to avoid ReferenceErrors
 *
 * @param {Function} componentFn  Compiled Clarity component function
 * @param {object}   [props={}]   Props to pass to the component
 * @param {object}   [options]
 * @param {string}   [options.idPrefix]  what useId() ids start with; give each root of one page its own
 * @returns {{ html: string, state: object, aiContracts: object[] }}
 */
export function renderToString(componentFn, props = {}, options = {}) {
  // ── Save globals ────────────────────────────────────────────────────────────
  const _globals = _saveGlobals();

  // ── Set up SSR environment ──────────────────────────────────────────────────
  const ssrDoc      = createSSRDocument();
  const taskQueue   = [];
  const aiContracts = [];

  globalThis.document       = ssrDoc;
  globalThis.window         = globalThis.window ?? {};
  globalThis.queueMicrotask = (fn) => taskQueue.push(fn);

  // Minimal CSS.supports stub (used by some style helpers)
  if (!globalThis.CSS) globalThis.CSS = { supports: () => false };

  let rootNode;
  // Everything the render creates (effects subscribed to router/store signals …)
  // lives in this root and is disposed once the HTML is serialised — otherwise
  // every request would leave live effects behind that re-run on later requests.
  let disposeRender = () => {};
  try {
    // ── Run the component ────────────────────────────────────────────────────
    // (ids from useId() count from one inside this render, so the hydrating client arrives at the same)
    let safety = 0;
    _idScoped(options?.idPrefix, () => {
      rootNode = createRoot((dispose) => { disposeRender = dispose; return componentFn(props); });

      // ── Flush deferred microtasks (when / list effects) ────────────────────
      // Tasks can enqueue further tasks (nested when / list), so we loop until empty.
      while (taskQueue.length > 0 && safety++ < 10_000) {
        taskQueue.shift()();
      }
    });
    if (safety >= 10_000) {
      console.warn('[Clarity SSR] Possible infinite loop in queueMicrotask tasks — bailed out.');
    }

    // ── Collect AI contracts ─────────────────────────────────────────────────
    _collectAIContracts(rootNode, aiContracts);
    // Also collect from portals
    for (const p of ssrDoc._portals) _collectAIContracts(p, aiContracts);

    // ── Serialize ────────────────────────────────────────────────────────────
    let html;
    if (rootNode instanceof SSRElement || rootNode instanceof SSRFragment) {
      html = rootNode.toHTML();
    } else if (rootNode == null) {
      html = '';
    } else {
      html = String(rootNode);
    }

    // Portals append after root
    const portalHTML = ssrDoc._portals.map(p => p.toHTML?.() ?? '').join('');

    // ── Snapshot state via AI contracts ──────────────────────────────────────
    const state = {};
    for (const contract of aiContracts) {
      try {
        state[contract.component] = contract.snapshot();
      } catch {
        // snapshot might fail if component has no readable fields
      }
    }

    return {
      html: html + portalHTML,
      state,
      aiContracts,
    };

  } finally {
    try { disposeRender(); } catch (e) { console.error('[Clarity SSR] dispose failed:', e); }
    _restoreGlobals(_globals);
  }
}

/**
 * Async variant of renderToString for components that have a `server { }` block.
 *
 * Calls `componentFn.__clarity_server__(props, ctx)` to fetch data, then passes
 * the result as `__ssr` into the component so signals are seeded with server data.
 *
 * @param {Function} componentFn  Compiled Clarity component function (with __clarity_server__)
 * @param {object}   [props={}]   Props to pass to the component
 * @param {object}   [ctx={}]     Server context (request, auth, etc.) forwarded to the loader
 * @returns {Promise<{ html: string, state: object, aiContracts: object[] }>}
 */
export async function renderToStringAsync(componentFn, props = {}, ctx = {}) {
  let ssrData = {};
  if (typeof componentFn.__clarity_server__ === 'function') {
    ssrData = await componentFn.__clarity_server__(props, ctx);
  }
  // Merge __ssr into props so the component's destructuring picks it up
  return renderToString(componentFn, { ...props, __ssr: ssrData });
}

/**
 * renderToString for a tree with server components (1.14): renders in passes until every server
 * component's loader is done, and says which islands the page has (put them in the page's data as
 * `__islands`; renderPage() of @clarity-js/ssr does).
 *
 * @param {Function} componentFn
 * @param {object}   [props={}]
 * @param {object}   [options]
 * @param {object}   [options.ctx]       what serverContext() gives the server components
 * @param {string}   [options.ns]        what island ids start with
 * @param {string}   [options.idPrefix]
 * @returns {Promise<{ html: string, state: object, aiContracts: object[], islands: object, passes: number }>}
 */
export async function renderServer(componentFn, props = {}, options = {}) {
  const { result, islands, passes } = await resolveServerComponents(
    () => renderToString(componentFn, props, options.idPrefix ? { idPrefix: options.idPrefix } : {}),
    { ctx: options.ctx ?? null, ns: options.ns ?? '' });
  return { ...result, islands, passes };
}

/**
 * Like renderToString but wraps the output in a full HTML document shell.
 *
 * @param {Function} componentFn
 * @param {object}   [options={}]
 * @param {object}   [options.props={}]     Props for the component
 * @param {string}   [options.title='']     <title> tag content
 * @param {string}   [options.lang='en']    <html lang> attribute
 * @param {string}   [options.clientScript] Path to client-side JS bundle
 * @param {string}   [options.styles]       Inline CSS to inject
 * @returns {string}  Complete HTML document
 */
export function renderToDocument(componentFn, {
  props       = {},
  title       = '',
  lang        = 'en',
  clientScript = null,
  styles      = null,
} = {}) {
  const { html, state } = renderToString(componentFn, props);
  const stateScript = Object.keys(state).length > 0
    ? `<script>window.__CLARITY_DATA__=${safeJSONForScript(state)};</script>`
    : '';
  const clientTag = clientScript
    ? `<script type="module" src="${escapeAttr(clientScript)}"></script>`
    : '';
  const styleTag = styles
    ? `<style>${styles}</style>`
    : '';
  return [
    `<!DOCTYPE html>`,
    `<html lang="${escapeAttr(lang)}">`,
    `<head>`,
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width,initial-scale=1">`,
    title ? `<title>${escapeHTML(title)}</title>` : '',
    styleTag,
    `</head>`,
    `<body>`,
    `<div id="app">${html}</div>`,
    stateScript,
    clientTag,
    `</body>`,
    `</html>`,
  ].filter(Boolean).join('\n');
}

// ─── renderToStream ───────────────────────────────────────────────────────────

/**
 * Streams a full HTML document to a Node.js Writable (or Web ReadableStream).
 *
 * The shell (head + opening body) is flushed immediately so the browser can
 * start downloading assets.  The component HTML follows as a second chunk,
 * then the closing tags.  This gives the "streaming SSR" behaviour of
 * Next.js App Router / React 18 without a virtual DOM.
 *
 * Node.js usage (Express):
 *
 *   import { renderToStream } from '@ozsarman/clarityjs/ssr';
 *   app.get('/', async (req, res) => {
 *     res.setHeader('Content-Type', 'text/html; charset=utf-8');
 *     res.setHeader('Transfer-Encoding', 'chunked');
 *     const stream = renderToStream(App, { props: { user: req.user }, title: 'Home' });
 *     stream.pipe(res);
 *   });
 *
 * Web Streams usage (Cloudflare Workers / Deno / Bun):
 *
 *   const stream = renderToStream(App, { webStream: true });
 *   return new Response(stream, { headers: { 'Content-Type': 'text/html' } });
 *
 * @param {Function} componentFn
 * @param {object}   [options={}]
 * @param {object}   [options.props={}]         Props for the component
 * @param {string}   [options.title='']         <title> tag
 * @param {string}   [options.lang='en']        <html lang>
 * @param {string}   [options.clientScript]     Path to client bundle
 * @param {string}   [options.styles]           Inline CSS
 * @param {boolean}  [options.webStream=false]  Return a Web ReadableStream
 * @returns {import('node:stream').Readable | ReadableStream}
 */
export function renderToStream(componentFn, {
  props        = {},
  title        = '',
  lang         = 'en',
  clientScript = null,
  styles       = null,
  webStream    = false,
} = {}) {
  // Build shell synchronously — send immediately so browser fetches assets
  const styleTag  = styles       ? `<style>${styles}</style>` : '';
  const clientTag = clientScript
    ? `<script type="module" src="${escapeAttr(clientScript)}"></script>`
    : '';

  const shell = [
    `<!DOCTYPE html>`,
    `<html lang="${escapeAttr(lang)}">`,
    `<head>`,
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width,initial-scale=1">`,
    title ? `<title>${escapeHTML(title)}</title>` : '',
    styleTag,
    `</head>`,
    `<body>`,
    `<div id="app">`,
  ].filter(Boolean).join('\n');

  // Render component — synchronous (effects flushed inside renderToString)
  const { html, state } = renderToString(componentFn, props);

  const stateScript = Object.keys(state).length > 0
    ? `<script>window.__CLARITY_DATA__=${safeJSONForScript(state)};</script>`
    : '';

  const tail = [
    `</div>`,
    stateScript,
    clientTag,
    `</body>`,
    `</html>`,
  ].filter(Boolean).join('\n');

  if (webStream) {
    // Web Streams API (Workers, Deno, Bun)
    return new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        controller.enqueue(enc.encode(shell));
        controller.enqueue(enc.encode(html));
        controller.enqueue(enc.encode(tail));
        controller.close();
      },
    });
  }

  // Node.js Readable stream — works with .pipe(res). node:stream is taken from process.getBuiltinModule
  // (Node 20.16+, 22.3+) so the module stays importable in browsers; older Nodes get a small pipe-able object.
  const chunks = [shell, html, tail];
  const stream = globalThis.process?.getBuiltinModule?.('node:stream');
  if (stream?.Readable) return stream.Readable.from(chunks, { objectMode: false });
  return {
    pipe(dest) { for (const c of chunks) dest.write(c); dest.end?.(); return dest; },
    async *[Symbol.asyncIterator]() { yield* chunks; },
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function _collectAIContracts(node, out) {
  if (!node) return;
  if (node.__clarity_ai__) out.push(node.__clarity_ai__);
  const children = node._children ?? node.childNodes ?? [];
  for (const child of children) {
    if (child && typeof child === 'object') _collectAIContracts(child, out);
  }
}

const _GLOBAL_KEYS = ['document', 'window', 'queueMicrotask', 'CSS'];

function _saveGlobals() {
  const saved = {};
  for (const k of _GLOBAL_KEYS) saved[k] = globalThis[k];
  return saved;
}

function _restoreGlobals(saved) {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete globalThis[k];
    else globalThis[k] = v;
  }
}
