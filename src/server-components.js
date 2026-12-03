/**
 * Clarity.js — server components (1.14)
 *
 *   import Counter from './Counter.clarity'
 *
 *   server component Posts(tag) {
 *     const posts = await db.posts(tag)          // runs on the server, may wait
 *     render {
 *       <ul><list items={ posts } key="id"><li>{ item.title }</li></list></ul>
 *       <Counter start={ posts.length } />      // an island: alive in the browser
 *     }
 *   }
 *
 * On the server a server component is a loader and a view: the loader waits for what it needs, the view
 * draws from it at once. The page is rendered in passes — each pass starts the loaders it meets and the
 * next pass draws what they brought — until nothing is left waiting (resolveServerComponents()).
 *
 * The browser gets the HTML and none of the code. A component the view imports comes alive there as an
 * island: the server marks where it is (`<!--ci:3-->…<!--/ci:3-->`) and what it was given (the page's
 * `__CLARITY_DATA__.__islands`); the browser loads that component alone and puts it in place, with the
 * children the server drew for it. Where a server component is needed again in the browser (a client
 * component shows it later, or its props change), the browser asks the server for it:
 * `GET /_clarity/server?c=<id>&p=<props as JSON>` (createHandler() of @clarity-js/ssr answers it).
 *
 * Markers are comments, so a server component or an island may stand anywhere an element may — in a
 * table row, in a list — without a wrapper element.
 */

import {
  _component, _read, _onMount, getOwner, runWithOwner, createRoot, onDispose, effect, untrack,
  _flushMounts, _runMountHooks,
} from './runtime.js';

// ─── Shared ──────────────────────────────────────────────────────────────────

/** A string hash (FNV-1a, 32 bits, two rounds → 12 hex digits). */
function hash(s) {
  let a = 0x811c9dc5, b = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b ^ c ^ (a >>> 7), 2246822519) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0').slice(0, 4);
}

/** JSON with the keys of every object in order, so the same props make the same string. */
function stable(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return '[' + v.map((x) => (x === undefined || typeof x === 'function' ? 'null' : stable(x))).join(',') + ']';
  if (typeof v.toJSON === 'function') return stable(v.toJSON());
  const keys = Object.keys(v).filter((k) => v[k] !== undefined && typeof v[k] !== 'function').sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
}

/** A server component's props as data: values read (signals and computeds too), children and functions left out. */
function propsData(props, name, strict) {
  const out = {};
  for (const k of Object.keys(props ?? {})) {
    if (k === 'children' || k === '__ssr') continue;
    const v = _read(props[k]);
    if (v === undefined) continue;
    if (typeof v === 'function') {
      if (strict) throw new TypeError(`[Clarity] ${name}: the prop \`${k}\` is a function. What crosses between the server and the browser is data (JSON): pass a value, and do the work in the component that has the function.`);
      continue;
    }
    out[k] = v;
  }
  return out;
}

const keyOf = (id, data) => id + ':' + hash(stable(data));
const isServerDoc = () => typeof document !== 'undefined' && !!document.__clarity_ssr__;

function marked(label, node, endLabel) {
  const frag = document.createDocumentFragment();
  frag.appendChild(document.createComment(label));
  if (node) frag.appendChild(node);
  frag.appendChild(document.createComment(endLabel));
  return frag;
}

// ─── Server ──────────────────────────────────────────────────────────────────

const _registry = new Map();          // `${fileId}:${name}` → server component
let _render = null;                   // the render pass in progress (one at a time: a pass is synchronous)
let _ctx = null;                      // the request, while a loader runs up to its first `await`

/**
 * @internal — compiled `server component X`. On the server it waits for its loader (in the passes of
 * resolveServerComponents()); in a browser that got the full code (no server in front of it) it loads
 * and then draws, as an async component.
 */
export function _serverComponent(name, fileId, load) {
  const id = `${fileId}:${name}`;
  const C = function (props = {}) {
    const r = _render;
    if (!r) {
      if (isServerDoc()) {
        throw new Error(`[Clarity] ${name} is a server component: it waits for data, so render the page with renderPage() or createHandler() of @clarity-js/ssr (or renderServer() of @ozsarman/clarityjs/ssr), which wait for it.`);
      }
      return _inBrowser(name, load, props);
    }
    const key = keyOf(id, propsData(props, name, false));
    let entry = r.cache.get(key);
    if (!entry) {
      entry = { state: 'loading' };
      r.cache.set(key, entry);
      let p;
      _ctx = r.ctx;
      try { p = Promise.resolve(load(props, r.ctx)); } catch (e) { p = Promise.reject(e); } finally { _ctx = null; }
      r.pending.push(p.then((view) => { entry.state = 'ready'; entry.view = view; }, (err) => { entry.state = 'error'; entry.error = err; }));
    }
    if (entry.state === 'loading') return marked('cs:' + key, null, '/cs');
    if (entry.state === 'error') throw entry.error;
    return marked('cs:' + key, entry.view(), '/cs');
  };
  C.__clarity_server_component__ = { name, fileId, id };
  _registry.set(id, C);
  return C;
}

/** A server component the browser runs itself (compiled with the full code): it draws once its loader is done. */
function _inBrowser(name, load, props) {
  return _component(() => {
    const frag = marked('cs-local', null, '/cs-local');
    const end = frag.lastChild;
    const owner = getOwner();
    let dispose = null, gone = false;
    onDispose(() => { gone = true; dispose?.(); });
    Promise.resolve().then(() => load(props, null)).then((view) => {
      if (gone) return;
      let root = null;
      const node = runWithOwner(owner, () => createRoot((d) => { dispose = d; root = getOwner(); return view(); }));
      if (!end.parentNode) return;
      end.parentNode.insertBefore(node, end);
      if (end.isConnected) _flushMounts(root);
    }, (err) => console.error(`[Clarity] ${name}:`, err));
    return frag;
  }, name);
}

/**
 * The request, inside a server component: `const req = serverContext()` — url, params, query, cookies,
 * setStatus(), setHeader(), locals. Read it before the component's first `await` (after an await the
 * server may be busy with another request), or while its view is drawn.
 */
export function serverContext() {
  const c = _ctx ?? _render?.ctx;
  if (c) return c;
  throw new Error('[Clarity] serverContext() is read outside a server component\'s first steps: call it before the first `await` (`const req = serverContext()` at the top) — after an await the server may be serving another request.');
}

/**
 * @internal — compiled use of an imported component inside a server component's view. On the server it
 * is drawn there and marked as an island; a server component from another file is simply drawn.
 */
export function _island(C, props, name, fileId) {
  if (typeof C !== 'function') throw new TypeError(`[Clarity] <${name}> is not a component (got ${C === null ? 'null' : typeof C}).`);
  if (C.__clarity_server_component__) return C(props);
  const r = _render;
  if (!r) return C(props);
  const data = propsData(props, `<${name}>`, true);
  try { JSON.stringify(data); } catch (e) { throw new TypeError(`[Clarity] <${name}>: its props are not data the browser can be handed (${e.message}).`); }
  const id = r.ns + (r.islandN++);
  let given = props;
  if (props && props.children && typeof props.children === 'object' && !Array.isArray(props.children)) {
    const children = {};
    for (const [slot, nodes] of Object.entries(props.children)) {
      const list = Array.isArray(nodes) ? nodes : [nodes];
      children[slot] = [document.createComment('cslot:' + slot), ...list, document.createComment('/cslot')];
    }
    given = { ...props, children };
  }
  const node = C(given);
  r.islands[id] = { c: `${fileId}:${name}`, p: data };
  return marked('ci:' + id, node, '/ci:' + id);
}

/** The server component with this id (`fileId:Name`), if its module was imported on this server. */
export function serverComponentById(id) {
  return _registry.get(String(id)) ?? null;
}

/**
 * Render with server components: run `pass` (one synchronous render, e.g. `() => renderToString(App)`)
 * until no loader is left waiting. Loaders met in one pass all run at the same time.
 * @param {() => any} pass
 * @param {{ ctx?: object, ns?: string, maxPasses?: number, cache?: Map }} [options]  `cache`: what was loaded, kept
 *   between calls (a second render of the same request loads nothing again)
 * @returns {Promise<{ result: any, islands: Record<string, { c: string, p: object }>, passes: number }>}
 */
export async function resolveServerComponents(pass, { ctx = null, ns = '', maxPasses = 25, cache = new Map() } = {}) {
  for (let n = 1; n <= maxPasses; n++) {
    const r = { cache, pending: [], ctx, ns, islands: {}, islandN: 0 };
    const outer = _render;
    _render = r;
    let result;
    try { result = pass(); } finally { _render = outer; }
    if (!r.pending.length) return { result, islands: r.islands, passes: n };
    await Promise.all(r.pending);
  }
  throw new Error(`[Clarity] server components nested more than ${maxPasses} deep (or one that keeps asking for new data on every pass).`);
}

// ─── Browser ─────────────────────────────────────────────────────────────────

const _loaders = new Map();           // `${fileId}:${name}` → () => Promise<component>
let _islandData = null;               // id → { c, p }
let _fetchN = 0;
let _endpoint = '/_clarity/server';
let _policy;

/** @internal — compiled into the browser's module of a server-component file: how to load its islands. */
export function _islands(fileId, map) {
  for (const [name, load] of Object.entries(map)) _loaders.set(`${fileId}:${name}`, load);
}

/** Where the browser asks for server components (default `/_clarity/server`). */
export function configureServerComponents({ endpoint } = {}) {
  if (endpoint) _endpoint = String(endpoint);
}

function pageData() {
  if (typeof window === 'undefined') return {};
  if (window.__CLARITY_DATA__) return window.__CLARITY_DATA__;
  const el = typeof document !== 'undefined' && document.getElementById?.('__CLARITY_DATA__');
  if (el && el.type === 'application/json') { try { return (window.__CLARITY_DATA__ = JSON.parse(el.textContent || '{}')); } catch { /* not JSON */ } }
  return {};
}

function islandData(id) {
  if (!_islandData) _islandData = { ...(pageData().__islands ?? {}) };
  return _islandData[id];
}

const _claimed = new WeakSet();

/** The first unclaimed server boundary with this key, at the top level of the document (not inside another). */
function findBoundary(key, root) {
  if (typeof document === 'undefined' || !document.createTreeWalker) return null;
  const walker = document.createTreeWalker(root ?? document.body ?? document, 128 /* SHOW_COMMENT */);
  let depth = 0;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.data;
    if (t.startsWith('cs:')) {
      if (depth === 0 && t === 'cs:' + key && !_claimed.has(n)) {
        const end = matchingEnd(n);
        if (end) return { start: n, end };
      }
      depth++;
    } else if (t === '/cs') depth = Math.max(0, depth - 1);
  }
  return null;
}

/** The `/cs` that closes this `cs:` (a sibling; nested boundaries counted). */
function matchingEnd(start) {
  let d = 0;
  for (let n = start.nextSibling; n; n = n.nextSibling) {
    if (n.nodeType !== 8) continue;
    if (n.data.startsWith('cs:')) d++;
    else if (n.data === '/cs') { if (d === 0) return n; d--; }
  }
  return null;
}

function between(start, end) {
  const out = [];
  for (let n = start.nextSibling; n && n !== end; n = n.nextSibling) out.push(n);
  return out;
}

/**
 * @internal — compiled into the browser's module: a server component there. When the page was rendered
 * on the server it takes the HTML the server drew (and brings its islands to life); otherwise, and when
 * its props change, it asks the server for it.
 */
export function _serverStub(name, fileId) {
  const id = `${fileId}:${name}`;
  const S = function (props = {}) {
    return _component(() => {
      const owner = getOwner();
      let data = propsData(props, name, false);
      let key = keyOf(id, data);
      const found = findBoundary(key);
      let start, end, frag;
      if (found) {
        _claimed.add(found.start);
        frag = document.createDocumentFragment();
        for (let n = found.start; n; n = n.nextSibling) { frag.appendChild(n.cloneNode(true)); if (n === found.end) break; }
        start = frag.firstChild; end = frag.lastChild;
      } else {
        frag = marked('cs:' + key, null, '/cs');
        start = frag.firstChild; end = frag.lastChild;
      }
      let islands = [];
      const stopIslands = () => { for (const d of islands) d(); islands = []; };
      onDispose(stopIslands);
      let ticket = 0;
      const fill = (d, k) => {
        const mine = ++ticket;
        fetchServer(id, d).then((got) => {
          if (mine !== ticket || !end.parentNode) return;
          stopIslands();
          for (const n of between(start, end)) n.parentNode.removeChild(n);
          start.data = 'cs:' + k;
          end.parentNode.insertBefore(got, end);
          islands = hydrateIslandsBetween(start, end, owner);
        }, (err) => console.error(`[Clarity] ${name}:`, err));
      };
      _onMount(() => {
        if (found) islands = hydrateIslandsBetween(start, end, owner);
        else fill(data, key);
      });
      // Props that change ask the server again
      let first = true;
      effect(() => {
        const d = propsData(props, name, false);
        const k = keyOf(id, d);
        if (first) { first = false; return; }
        if (k === key) return;
        key = k; data = d;
        untrack(() => fill(d, k));
      });
      return frag;
    }, name);
  };
  S.__clarity_server_component__ = { name, fileId, id, stub: true };
  return S;
}

async function fetchServer(id, data) {
  const ns = 'f' + (++_fetchN) + '-';
  const url = `${_endpoint}?c=${encodeURIComponent(id)}&p=${encodeURIComponent(stable(data))}&ns=${encodeURIComponent(ns)}`;
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`the server answered ${res.status} for ${url} — is the page served by createHandler() of @clarity-js/ssr (it answers ${_endpoint})?`);
  const got = await res.json();
  if (!_islandData) islandData('');
  Object.assign(_islandData, got.islands ?? {});
  const frag = parseHTML(String(got.html ?? ''));
  // the boundary the server drew around it is the one this stub already has
  if (frag.firstChild?.nodeType === 8 && frag.firstChild.data.startsWith('cs:') && frag.lastChild?.nodeType === 8 && frag.lastChild.data === '/cs') {
    frag.removeChild(frag.firstChild); frag.removeChild(frag.lastChild);
  }
  return frag;
}

/** HTML from this site's server → nodes. Through a Trusted Types policy where the page enforces them. */
function parseHTML(html) {
  const tpl = document.createElement('template');
  if (_policy === undefined) {
    _policy = null;
    const tt = globalThis.trustedTypes;
    if (tt?.createPolicy) {
      try { _policy = tt.createPolicy('clarity-server', { createHTML: (s) => s }); } catch { _policy = null; }
    }
  }
  tpl.innerHTML = _policy ? _policy.createHTML(html) : html;
  return tpl.content;
}

/**
 * Bring to life every island between two markers (each once). Returns the disposers.
 * @returns {Array<() => void>}
 */
function hydrateIslandsBetween(start, end, owner) {
  const found = [];
  const visit = (n) => {
    if (n.nodeType === 8) { if (n.data.startsWith('ci:')) found.push(n); return; }
    if (n.childNodes) for (const c of [...n.childNodes]) visit(c);
  };
  for (const n of between(start, end)) visit(n);
  const stops = [];
  for (const s of found) {
    let stop = null, gone = false;
    stops.push(() => { gone = true; stop?.(); });
    hydrateIsland(s).then((d) => { if (gone) d?.(); else stop = d; }, (err) => console.error('[Clarity] island:', err));
  }
  return stops;
}

const _alive = new WeakSet();

async function hydrateIsland(start) {
  if (_alive.has(start)) return null;
  _alive.add(start);
  const id = start.data.slice(3);
  const info = islandData(id);
  if (!info) throw new Error(`no data for island ${id} (the page's __CLARITY_DATA__.__islands)`);
  const load = _loaders.get(info.c);
  if (!load) throw new Error(`no component for island ${info.c}: is the server component's module imported in the browser?`);
  const Comp = await load();
  if (typeof Comp !== 'function') throw new Error(`island ${info.c} did not load a component`);
  let end = null;
  for (let n = start.nextSibling; n; n = n.nextSibling) if (n.nodeType === 8 && n.data === '/ci:' + id) { end = n; break; }
  if (!end || !start.parentNode) return null;
  return hydrateRange(start, end, Comp, info.p);
}

/** The children the server drew for an island: each `<!--cslot:name-->…<!--/cslot-->` that is its own. */
function slotsOf(start, end) {
  const slots = {};
  let any = false;
  const visit = (n, depth) => {
    for (let c = n; c; c = c.nextSibling) {
      if (c === end) return;
      if (c.nodeType === 8) {
        if (c.data.startsWith('ci:')) depth++;
        else if (c.data.startsWith('/ci:')) depth--;
        else if (depth === 0 && c.data.startsWith('cslot:')) {
          const nodes = [];
          let close = null;
          for (let x = c.nextSibling; x; x = x.nextSibling) { if (x.nodeType === 8 && x.data === '/cslot') { close = x; break; } nodes.push(x); }
          slots[c.data.slice(6)] = nodes;
          any = true;
          if (close) c = close;
          continue;
        }
      } else if (depth === 0 && c.firstChild) visit(c.firstChild, 0);
    }
  };
  visit(start.nextSibling, 0);
  return any ? slots : null;
}

function hydrateRange(start, end, Comp, props) {
  const parent = end.parentNode;
  const children = slotsOf(start, end);
  let owner = null, dispose = () => {};
  const node = createRoot((d) => { dispose = d; owner = getOwner(); return Comp(children ? { ...props, children } : { ...props }); });
  for (const n of between(start, end)) if (n.parentNode === parent) parent.removeChild(n);
  const tops = node?.nodeType === 11 ? [...node.childNodes] : [node];
  if (node) parent.insertBefore(node, end);
  _flushMounts(owner);
  for (const n of tops) if (n?.nodeType === 1) _runMountHooks(n);
  return dispose;
}

/**
 * Bring every island of a server-rendered page to life without rendering the page again in the browser
 * (a page whose root is a server component, or a page with no client entry of its own): import the
 * modules of its server components (they say where the islands' code is), then call this.
 * @param {Node} [root=document.body]
 * @returns {() => void} stops them
 */
export function hydrateIslands(root) {
  const host = root ?? document.body;
  const starts = [], ends = [];
  const walker = document.createTreeWalker(host, 128);
  let depth = 0;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.data.startsWith('cs:')) { if (depth === 0 && !_claimed.has(n)) starts.push(n); depth++; }
    else if (n.data === '/cs') depth = Math.max(0, depth - 1);
  }
  const stops = [];
  for (const s of starts) {
    const e = matchingEnd(s);
    if (!e) continue;
    _claimed.add(s);
    stops.push(...hydrateIslandsBetween(s, e, null));
  }
  return () => { for (const d of stops) d(); };
}
