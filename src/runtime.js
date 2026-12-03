/**
 * Clarity.js Runtime — Signal-based Reactivity Core
 *
 * Designed for AI and humans alike.
 * Three concepts only: signal, effect, computed.
 * No magic. No implicit behaviour. Everything is explicit.
 *
 * Author: Özdemir Şarman
 */

import { VERSION } from './version.js';

// ─── Reactive Context ────────────────────────────────────────────────────────
//
// Two pieces of ambient state drive everything:
//   _listener — the computation (effect or computed) currently reading signals;
//               reads subscribe it.
//   _owner    — the owner scope currently creating things; effects, child
//               owners, cleanups and onMount callbacks register with it so the
//               whole subtree is disposed together (branch removed, row
//               deleted, component unmounted).
//
// Updates are two-phase and glitch-free: a write first MARKS every dependent
// computed dirty and queues every dependent effect, then the queue is FLUSHED
// in creation order. Effects therefore never observe a stale computed and run
// at most once per flush, even through diamond-shaped dependency graphs.
let _listener = null;
let _owner = null;
let _batchDepth = 0;
let _flushing = false;
let _nextId = 1;
const _queue = new Set();
let _hiddenScopes = 0;          // how many <activity> scopes are hidden now (0: nothing to look up)
let _trace = null;              // set by tracePerformance(): what Clarity does, on the browser's performance timeline
function _hiddenAncestor(o) { for (let p = o.parent; p; p = p.parent) if (p.activity && p.activity.hidden) return p; return null; }

/** @internal — an owner scope. Effects are owners too. */
class Owner {
  constructor(parent = _owner) {
    this.id = _nextId++;
    this.parent = parent;
    this.children = null;  // Set<Owner>
    this.disposers = null; // Array<fn>
    this.mounts = null;    // Array<fn>
    this.mounted = false;
    this.disposed = false;
    this.ctx = parent ? parent.ctx : null;
    this.onError = null;
    if (parent) (parent.children ??= new Set()).add(this);
  }
  /** Dispose everything owned (children first, then own cleanups). */
  disposeChildren() {
    if (this.children) {
      const kids = [...this.children];
      this.children = null;
      for (let i = kids.length - 1; i >= 0; i--) kids[i].dispose();
    }
    if (this.disposers) {
      const ds = this.disposers;
      this.disposers = null;
      for (let i = ds.length - 1; i >= 0; i--) {
        try { ds[i](); } catch (e) { console.error('[Clarity cleanup]', e); }
      }
    }
    this.mounts = null;
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.disposeChildren();
    if (this.parent?.children) this.parent.children.delete(this);
  }
}

function _runWith(owner, listener, fn) {
  const prevOwner = _owner, prevListener = _listener;
  _owner = owner; _listener = listener;
  try { return fn(); } finally { _owner = prevOwner; _listener = prevListener; }
}

/** Route an error to the nearest owner with an error handler (<catch>), else rethrow. */
function _handleError(err, owner) {
  for (let o = owner; o; o = o.parent) {
    if (typeof o.onError === 'function') { o.onError(err); return; }
  }
  throw err;
}

function _track(source) {
  if (_listener && !_listener.disposed) {
    source._subscribers.add(_listener);
    _listener._deps.add(source);
  }
}

function _markSubscribers(source) {
  for (const sub of [...source._subscribers]) sub._mark();
}

function _flush() {
  if (_batchDepth > 0 || _flushing) return;
  _flushing = true;
  let firstError = null;
  let guard = 0;
  const t0 = _trace && performance.now();
  try {
    while (_queue.size > 0) {
      if (++guard > 100000) {
        _queue.clear();
        throw new Error('[Clarity] Possible infinite update loop: an effect keeps re-triggering itself.');
      }
      // Creation order ≈ topological order: parents run before children, and a
      // child disposed by its parent's re-run is skipped.
      const batch = [..._queue].sort((a, b) => a.id - b.id);
      _queue.clear();
      for (const eff of batch) {
        if (eff.disposed) continue;
        try { eff._run(); } catch (e) { firstError ??= e; }
      }
    }
  } finally {
    _flushing = false;
    if (_trace) _trace(0, t0);
  }
  if (firstError) throw firstError;
}

function _unsubscribe(comp) {
  for (const dep of comp._deps) dep._subscribers.delete(comp);
  comp._deps.clear();
}

// ─── Signal ──────────────────────────────────────────────────────────────────
/**
 * Creates a reactive value.
 *
 * Usage:
 *   const count = signal(0)
 *   count.get()               // read (tracked inside effects/computeds)
 *   count.set(n + 1)          // write — returns the new value
 *   count.update(n => n + 1)  // update with function
 *   count.peek()              // read without tracking
 */
export function signal(initialValue) {
  let _value = initialValue;
  const _subscribers = new Set();
  const _notify = () => {
    if (_subscribers.size) {
      _markSubscribers(sig);
      _flush();
    }
  };

  const sig = {
    get() {
      _track(sig);
      return _value;
    },
    set(newValue) {
      if (Object.is(_value, newValue)) return newValue; // no-op if same value
      _value = newValue;
      _notify();
      return newValue;
    },
    /**
     * Tell subscribers the value changed in place (an object field was set,
     * an array was pushed to …). The compiler calls this for you after
     * `user.name = x` or `items.push(x)` on a state; call it yourself after
     * mutating through another reference.
     */
    notify() {
      _mutationEpoch++;
      _notify();
    },
    _notifyQuiet: _notify,
    update(fn) {
      return sig.set(fn(_value));
    },
    peek() {
      return _value;
    },
    /** Subscribe outside the reactive graph: fn(value) runs on every change. Returns unsubscribe. */
    subscribe(fn) {
      let first = true;
      return effect(() => {
        const v = sig.get();
        if (first) { first = false; return; }
        untrack(() => fn(v));
      });
    },
    _type: 'signal',
    _subscribers,
  };

  return sig;
}

// ─── Effect ──────────────────────────────────────────────────────────────────
/**
 * Runs a function reactively — re-runs whenever its signal dependencies change.
 * The function may return a cleanup, called before the next run and on dispose.
 * Effects created inside another effect / component / branch are owned by it
 * and disposed with it. Returns a dispose function.
 */
export function effect(fn) {
  const eff = new Owner(_owner);
  eff._type = 'effect';
  eff._fn = fn;
  eff._deps = new Set();
  eff._cleanup = null;
  eff._mark = () => {
    if (eff.disposed) return;
    const hidden = _hiddenScopes > 0 ? _hiddenAncestor(eff) : null;   // inside a hidden <activity>: later, when it shows
    if (hidden) hidden.activity.deferred.add(eff);
    else if (_lane && !eff._urgent && !_queue.has(eff)) _slow.mark(eff);   // marked inside a transition: drawn after what is urgent
    else { _slow?.queue.delete(eff); _queue.add(eff); }
  };
  eff._run = () => {
    if (eff.disposed) return;
    // Dispose things created by the previous run, then its cleanup.
    eff.disposeChildren();
    if (eff._cleanup) {
      const c = eff._cleanup; eff._cleanup = null;
      try { c(); } catch (e) { console.error('[Clarity effect cleanup]', e); }
    }
    _unsubscribe(eff);
    try {
      const cleanup = _runWith(eff, eff, fn);
      if (typeof cleanup === 'function') eff._cleanup = cleanup;
    } catch (e) {
      _handleError(e, eff.parent);
    }
  };
  // Effects are disposers of their own subscriptions.
  const baseDispose = eff.dispose.bind(eff);
  eff.dispose = () => {
    if (eff.disposed) return;
    baseDispose();
    _queue.delete(eff);
    _slow?.queue.delete(eff);
    _unsubscribe(eff);
    if (eff._cleanup) {
      const c = eff._cleanup; eff._cleanup = null;
      try { c(); } catch (e) { console.error('[Clarity effect cleanup]', e); }
    }
  };

  eff._run(); // Run immediately

  const dispose = () => eff.dispose();
  dispose._effect = eff;
  return dispose;
}

// ─── Computed ────────────────────────────────────────────────────────────────
/**
 * A derived signal — computes a value from other signals.
 * Lazy: only recomputes when read and a dependency has changed.
 */
export function computed(fn) {
  let _value;
  const _subscribers = new Set();

  const comp = {
    _type: 'computed',
    _subscribers,
    _deps: new Set(),
    _dirty: true,
    disposed: false,
    _mark() {
      if (comp._dirty) return;
      comp._dirty = true;
      _markSubscribers(comp);
    },
    get() {
      _track(comp);
      if (comp._dirty) {
        _unsubscribe(comp);
        _value = _runWith(_owner, comp, fn);
        comp._dirty = false;
      }
      return _value;
    },
    peek() {
      if (comp._dirty) {
        _unsubscribe(comp);
        _value = _runWith(_owner, comp, fn);
        comp._dirty = false;
      }
      return _value;
    },
  };

  return comp;
}

// ─── Batch / untrack ─────────────────────────────────────────────────────────
/**
 * Batch multiple signal writes — dependent effects run once after all updates.
 * Returns fn's return value.
 */
export function batch(fn) {
  _batchDepth++;
  try {
    return fn();
  } finally {
    _batchDepth--;
    if (_batchDepth === 0) _flush();
  }
}

/** Run fn without tracking signal reads (no subscriptions are created). */
export function untrack(fn) {
  const prev = _listener;
  _listener = null;
  try { return fn(); } finally { _listener = prev; }
}
export { untrack as untracked };

// ─── Priority: urgent updates and transitions ───────────────────────────────
//
// A write is urgent unless it is made inside startTransition(): then the effects it
// marks wait in a second queue, which is drawn after everything urgent, in
// slices of a few milliseconds with the browser let in between. Typing, clicks
// and animation go first; a heavy list follows when there is time. A list whose
// rows are made inside a transition makes them a slice at a time, off the page,
// and puts them in all at once; if the list is changed again meanwhile, it starts
// over with the rows already made. deferred(fn) is a computed that lags: when
// what it reads changes, it takes the new value in a transition, so what reads
// it is drawn after what is urgent, and its `pending` says it is behind.
// The second queue is made by the first startTransition() or deferred(): an app
// that uses neither carries none of it.
let _lane = 0;                  // 1: marks queue into the slow lane (inside startTransition(), a deferred, a slow flush)
let _slow = null;               // the slow lane, once made
/** How long one slice of transition work may run before the browser is let in (milliseconds). */
export const transitionSlice = { ms: 5 };
function _urgent(fn) { const prev = _lane; _lane = 0; try { return fn(); } finally { _lane = prev; } }
function _slowLane() {
  if (_slow) return _slow;
  const queue = new Set(), waiters = [], busy = signal(false);
  let scheduled = false, work = 0, poster = null;
  const now = () => (globalThis.performance && typeof performance.now === 'function' ? performance.now() : Date.now());
  const post = (fn) => {
    if (!poster) {
      const g = globalThis;
      if (g.scheduler && typeof g.scheduler.postTask === 'function') poster = (f) => { g.scheduler.postTask(f, { priority: 'user-visible' }).catch((e) => { setTimeout(() => { throw e; }); }); };
      else if (typeof window !== 'undefined' && typeof window.MessageChannel === 'function') {
        const ch = new window.MessageChannel(), q = [];
        ch.port1.onmessage = () => { const f = q.shift(); if (f) f(); };
        poster = (f) => { q.push(f); ch.port2.postMessage(0); };
      } else poster = (f) => setTimeout(f, 0);
    }
    poster(fn);
  };
  const schedule = () => { if (!scheduled) { scheduled = true; post(flush); } };
  const setBusy = (on) => { if (busy.peek() !== on) _urgent(() => busy.set(on)); };
  const idle = () => {
    if (queue.size || scheduled || work > 0) return;
    setBusy(false);
    for (const w of waiters.splice(0)) { try { w(); } catch (e) { console.error('[Clarity transition]', e); } }
  };
  function flush() {
    scheduled = false;
    const until = now() + transitionSlice.ms;
    const prevLane = _lane;
    _lane = 1; S.running = true;
    let firstError = null, out = false;
    try {
      while (queue.size && !out) {
        const pass = [...queue].sort((a, b) => a.id - b.id);
        for (const eff of pass) {
          if (!queue.has(eff)) continue;
          queue.delete(eff);
          if (!eff.disposed) { try { eff._run(); } catch (e) { firstError ??= e; } }
          if (now() >= until) { out = true; break; }
        }
      }
    } finally { _lane = prevLane; S.running = false; if (_trace) _trace(2, until - transitionSlice.ms); }
    if (queue.size) schedule();
    idle();
    if (firstError) throw firstError;
  }
  const S = _slow = {
    queue, busy, now, post, running: false,
    mark(eff) { queue.add(eff); schedule(); },
    add(task) { task.id = _nextId++; queue.add(task); schedule(); },
    whenIdle(fn) { waiters.push(fn); idle(); },
    /** a list is making rows a slice at a time (+1) or is done (-1) */
    work(n) { work += n; if (n > 0) setBusy(true); else idle(); },
    pending() { return queue.size > 0 || work > 0; },
    setBusy,
  };
  return S;
}

/**
 * Change state at low priority. The writes happen now; what they make the page
 * draw is drawn after everything urgent (typing, clicks, animation), a few
 * milliseconds at a time. Resolves once all of it is on the page.
 *
 *   on:input={ query = e.target.value; startTransition(() => results = search(query)) }
 */
export function startTransition(fn) {
  const S = _slowLane();
  const prev = _lane;
  _lane = 1;
  try { batch(fn); } finally { _lane = prev; }
  if (S.pending()) S.setBusy(true);
  return new Promise((resolve) => S.whenIdle(resolve));
}

/** True while what startTransition() (and deferred values) changed is still being drawn. `transitionPending.get()` */
export const transitionPending = {
  _type: 'computed',
  get: () => _slowLane().busy.get(),
  peek: () => _slowLane().busy.peek(),
  get _subscribers() { return _slowLane().busy._subscribers; },
};

/**
 * A computed that lags: it follows `fn`, but takes each new value in a
 * transition, so what reads it is drawn after what is urgent. While it is
 * behind, `pending.get()` is true. In a component: `deferred shown = filter(rows, query)`
 * and `shown.pending` in the markup.
 */
export function deferred(fn) {
  const S = _slowLane();
  const source = computed(fn);
  const pend = signal(false);
  let value, latest, queued = false, first = true;
  const out = {
    _type: 'computed',
    _subscribers: new Set(),
    _deps: new Set(),
    disposed: false,
    _mark() {},
    get() { _track(out); return value; },
    peek() { return value; },
    pending: { _type: 'computed', get: () => pend.get(), peek: () => pend.peek(), get _subscribers() { return pend._subscribers; } },
  };
  const settle = () => { if (Object.is(value, latest) && !queued) _urgent(() => pend.set(false)); };
  const apply = {
    id: 0,
    disposed: false,
    _run() {
      queued = false;
      if (!Object.is(value, latest)) { value = latest; _markSubscribers(out); }
      S.whenIdle(settle);
    },
  };
  const watch = effect(() => {
    const v = source.get();
    if (first) { first = false; value = latest = v; return; }
    latest = v;
    if (!queued && Object.is(v, value)) { S.whenIdle(settle); return; }
    untrack(() => {
      _urgent(() => pend.set(true));
      S.setBusy(true);
      if (!queued) { queued = true; S.add(apply); }
    });
  });
  watch._effect._urgent = true;
  if (_owner) onDispose(() => { apply.disposed = true; S.queue.delete(apply); out.disposed = true; });
  return out;
}
/**
 * Write what Clarity does to the browser's performance timeline, so the Performance panel of Chrome's
 * DevTools shows it in tracks of its own under "Clarity": Components (each component made, nested),
 * Updates (each round of effects), Transitions (each slice of low-priority work) and Lists (rows made and
 * gone). Off by default; the Vite plugin turns it on while developing. tracePerformance(false) stops it.
 * Uses console.timeStamp (cheap when nothing records), or performance.measure where that is missing.
 */
export function tracePerformance(on = true) {
  if (!on || typeof performance === 'undefined' || typeof performance.now !== 'function') { _trace = null; return false; }
  const stamp = typeof console !== 'undefined' && typeof console.timeStamp === 'function';
  // what each kind of entry is called, on which track, in which colour
  const KINDS = [['update', 'Updates', 'primary'], [null, 'Components', 'primary-light'], ['transition', 'Transitions', 'secondary'], ['rows made off the page', 'Transitions', 'secondary-light'], ['list: ', 'Lists', 'tertiary']];
  _trace = (kind, start, text) => {
    const [label, track, color] = KINDS[kind], end = performance.now();
    const name = kind === 1 ? (text || 'component') : kind === 4 ? label + text : label;
    if (stamp) console.timeStamp(name, start, end, track, 'Clarity', color);
    else if (typeof performance.measure === 'function') {
      try { performance.measure(name, { start, end, detail: { devtools: { dataType: 'track-entry', track, trackGroup: 'Clarity', color } } }); } catch { /* an old browser: nothing */ }
    }
  };
  return true;
}

/** @internal — `deferred x = …` in a component */
export { deferred as _deferred };

/** True for signals and computeds (anything with a reactive .get()). */
export function isReactive(v) {
  return v !== null && typeof v === 'object' && (v._type === 'signal' || v._type === 'computed');
}

/**
 * @internal — read a prop that may be a signal, a computed or a plain value. `orElse` makes the
 * parameter's default (`component Badge(tone = "warm")`): it stands in while the value is undefined.
 */
export function _read(v, orElse) {
  const x = isReactive(v) ? v.get() : v;
  return x === undefined && orElse ? orElse() : x;
}
export { isReactive as _isReactive };

// ─── In-place mutation ───────────────────────────────────────────────────────
// `user.name = x`, `items.push(x)`, `delete cfg.k`, `pos.x++` on a state compile to
//   _mutated(user, _mutRoot(user).name = x)
// The root is read without tracking (so an effect that mutates a state does not
// subscribe to it and loop); inside a computed it is still tracked and no
// notification is sent (computeds must stay pure).
let _mutationEpoch = 0;
const _inComputed = () => !!(_listener && _listener._type === 'computed');

/** @internal — the value behind a state/prop about to be mutated in place. */
export function _mutRoot(v) {
  if (!isReactive(v)) return v;
  return _inComputed() ? v.get() : v.peek();
}

/** @internal — notify after an in-place mutation; returns the expression's value. */
export function _mutated(target, result) {
  if (_inComputed() || !target || target._type !== 'signal') return result;
  const src = target._source;
  if (src && src._type === 'signal' && src !== target) batch(() => { target.notify(); src.notify(); });
  else target.notify();
  return result;
}

// ─── Owner scopes ────────────────────────────────────────────────────────────
/**
 * Create a root owner scope. Everything created inside `fn` (effects, nested
 * roots, components) is disposed when the `dispose` passed to fn is called.
 * The root inherits context (<Provider>) from the current owner but is not
 * disposed by it.
 */
export function createRoot(fn) {
  const root = new Owner(null);
  root.ctx = _owner ? _owner.ctx : null;
  return _runWith(root, null, () => fn(() => root.dispose()));
}

/** The current owner scope (or null). */
export function getOwner() { return _owner; }

/** Run fn with `owner` as the current owner (e.g. from an async callback). */
export function runWithOwner(owner, fn) { return _runWith(owner, _listener, fn); }

/** Register a cleanup on the current owner scope. */
export function onDispose(fn) {
  if (_owner) (_owner.disposers ??= []).push(fn);
  return fn;
}

/** @internal — compiled `onCleanup { }` */
export function _onDispose(fn) { return onDispose(fn); }

/** @internal — compiled `onMount { }`: runs once the owner's DOM is in the document. */
export function _onMount(fn) {
  if (_owner) (_owner.mounts ??= []).push(fn);
}

/** @internal — run pending onMount callbacks of an owner subtree (children first). */
export function _flushMounts(owner) {
  if (!owner || owner.disposed) return;
  if (owner.children) for (const c of [...owner.children]) _flushMounts(c);
  if (owner.mounted) return;
  owner.mounted = true;
  const ms = owner.mounts;
  owner.mounts = null;
  if (!ms) return;
  for (const fn of ms) {
    try {
      const r = _runWith(owner, null, fn);
      if (typeof r === 'function') (owner.disposers ??= []).push(r);
    } catch (e) { console.error('[Clarity onMount]', e); }
  }
}

// ─── DOM Helpers ─────────────────────────────────────────────────────────────
// ─── AI Registry ─────────────────────────────────────────────────────────────
/**
 * Global registry of all mounted Clarity components.
 * AI agents can call aiDiscover() to enumerate all live components
 * and their declared permissions.
 */
const _aiRegistry = new Set();

/**
 * Query the AI contract for a DOM element (or its nearest Clarity ancestor).
 *
 * Usage (by an AI agent):
 *   const contract = aiQuery(document.getElementById('card'));
 *   contract.snapshot()          // { name: 'Ada', email: '...' }
 *   contract.act('follow')       // triggers declared action
 *   contract.forbidden           // ['balance', 'token']
 */
export function aiQuery(element) {
  let el = element;
  while (el) {
    if (el.__clarity_ai__) return el.__clarity_ai__;
    el = el.parentElement;
  }
  return null;
}

/**
 * Discover all mounted Clarity components with AI contracts.
 *
 * Usage:
 *   aiDiscover().forEach(c => console.log(c.component, c.snapshot()))
 */
export function aiDiscover() {
  return [..._aiRegistry].filter(el => el.isConnected && el.__clarity_ai__)
    .map(el => el.__clarity_ai__);
}

/** Shallow-equality of two prop objects (one level deep). */
function _shallowEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (!Object.is(a[k], b[k])) return false;
  return true;
}

/**
 * Memoize a component: reuse the previously-rendered DOM node when props are
 * shallow-equal to the last render, skipping the rebuild. Because Clarity is
 * fine-grained, signal-driven updates inside the node still flow through — memo
 * only avoids re-constructing the subtree when the *inputs* are unchanged
 * (e.g. a row in a large list whose props didn't move).
 *
 *   const Row = memo(({ item }) => h('li', {}, [text(() => item.label)]));
 *
 * @param {(props: object) => Node} ComponentFn
 * @param {(prev: object, next: object) => boolean} [areEqual] custom comparator
 * @returns {(props: object) => Node}
 */
export function memo(ComponentFn, areEqual = _shallowEqual) {
  let lastProps;
  let lastNode;
  const Memoized = (props = {}) => {
    if (lastNode !== undefined && areEqual(lastProps, props)) return lastNode;
    lastProps = props;
    lastNode = ComponentFn(props);
    return lastNode;
  };
  Memoized.__clarity_memo__ = true;
  return Memoized;
}

/**
 * Mount a Clarity component into a DOM element.
 *
 * - Calls component.__clarity_mount__() after DOM insertion (onMount hook)
 * - Returns an unmount() function that calls __clarity_cleanup__() and removes the node
 *
 * Usage:
 *   const unmount = mount(Counter, document.getElementById('app'))
 *   unmount() // later: removes component, disposes all effects
 */
// ─── Content-Security-Policy and Trusted Types (1.15) ───────────────────────────
// The runtime writes no HTML strings and no style attributes: styles go through the CSSOM (allowed by a
// `style-src` without 'unsafe-inline'), emptying an element is replaceChildren() (no string reaches a
// Trusted Types sink), and component styles are constructed style sheets — or, where a browser has none,
// a <style> with the page's nonce.

/** @internal — empty an element without an HTML string. */
export function _clear(el) {
  if (!el) return;
  if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
  while (el.firstChild) el.removeChild(el.firstChild);
  if (Array.isArray(el.children)) el.children.length = 0;
}

let _cspNonce = null;
const _sheets = new Map();          // id → { css, sheet | element }

/**
 * What a strict Content-Security-Policy needs from the runtime: the nonce for the <style> elements it
 * makes where a browser cannot construct style sheets (read from `<meta property="csp-nonce">` or the
 * page's scripts when not given).
 * @param {{ nonce?: string | null }} [options]
 */
export function configureCSP({ nonce } = {}) {
  if (nonce !== undefined) _cspNonce = nonce;
}

function _pageNonce() {
  if (_cspNonce) return _cspNonce;
  if (typeof document === 'undefined' || !document.querySelector) return null;
  const meta = document.querySelector('meta[property="csp-nonce"], meta[name="csp-nonce"]');
  if (meta) return meta.nonce || meta.getAttribute('content') || null;
  const s = document.querySelector('script[nonce]');
  return (s && (s.nonce || s.getAttribute('nonce'))) || null;
}

/** @internal — a component's scoped styles, once per id (a new text for the same id replaces it: hot reload). */
export function _css(id, css) {
  if (typeof document === 'undefined') return;
  const had = _sheets.get(id);
  if (had && had.css === css && (had.sheet || had.el?.isConnected)) return;
  if (!had && !document.__clarity_ssr__ && document.getElementById?.(id)) return;   // put there by the server or by hand
  if (document.__clarity_ssr__) {
    if (document.getElementById(id)) return;
    const el = document.createElement('style');      // csp-ok: the server's own fake document
    el.id = id; el.textContent = css;
    document.head.appendChild(el);
    return;
  }
  const canAdopt = typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in document && typeof CSSStyleSheet.prototype.replaceSync === 'function';
  if (had?.sheet) { had.sheet.replaceSync(css); had.css = css; return; }
  if (canAdopt) {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      _sheets.set(id, { css, sheet });
      return;
    } catch { /* fall through to an element */ }
  }
  let el = had?.el;
  if (!el || !el.isConnected) {
    el = document.createElement('style');            // csp-ok: with the page's nonce
    el.id = id;
    const nonce = _pageNonce();
    if (nonce) el.nonce = nonce;
    document.head.appendChild(el);
  }
  el.textContent = css;
  _sheets.set(id, { css, el });
}

let _ttPolicy;
/**
 * @internal — HTML from this application's own server (a server component, a fill) as what an
 * `innerHTML` takes where the page enforces Trusted Types: through the policy named `clarity` (allow it:
 * `trusted-types clarity`).
 */
export function _trustedHTML(html) {
  if (_ttPolicy === undefined) {
    _ttPolicy = null;
    const tt = globalThis.trustedTypes;
    if (tt && typeof tt.createPolicy === 'function') {
      try { _ttPolicy = tt.createPolicy('clarity', { createHTML: (s) => s }); } catch (e) {
        console.warn('[Clarity] the page enforces Trusted Types and does not allow the policy "clarity" (add `trusted-types clarity` to the Content-Security-Policy):', e?.message ?? e);
      }
    }
  }
  return _ttPolicy ? _ttPolicy.createHTML(html) : html;
}

export function mount(ComponentFn, container, props = {}) {
  if (!container) throw new Error(`[Clarity] mount: container element not found`);
  _clear(container);
  const root = new Owner(null);
  let el;
  try {
    el = _runWith(root, null, () => ComponentFn(props));
  } catch (e) {
    root.dispose();
    throw e;
  }

  if (!_isNode(el)) {
    root.dispose();
    console.error('[Clarity] mount: component must return a DOM Node');
    return () => {};
  }

  // A fragment root empties on insertion — remember its top-level nodes.
  const topNodes = el.nodeType === 11 ? [...el.childNodes] : [el];
  container.appendChild(el);

  for (const n of topNodes) if (n.__clarity_ai__) _aiRegistry.add(n);

  // onMount: compiled components (owner tree, children first), then any
  // hand-written components that use _withComponent hooks.
  _flushMounts(root);
  for (const n of topNodes) _runMountHooks(n);

  let unmounted = false;
  const unmount = () => {
    if (unmounted) return;
    unmounted = true;
    root.dispose();
    for (const n of topNodes) {
      _aiRegistry.delete(n);
      _runCleanupHooks(n);
      if (n.parentNode) n.parentNode.removeChild(n);
    }
  };
  // development: the Vite plugin keeps track of what is mounted, to swap an edited component in place
  globalThis.__clarity_hmr__?.roots.add({ ComponentFn, container, props, unmount });
  return unmount;
}

/**
 * @internal — invoke __clarity_mount__ on a node and every descendant, once each.
 * mount() and the pages router call this so nested components' onMount runs.
 */
export function _runMountHooks(root) {
  if (!root) return;
  const nodes = (typeof root.querySelectorAll === 'function')
    ? [root, ...root.querySelectorAll('*')]
    : [root];
  for (const n of nodes) {
    // Register any node that exposes an AI contract for aiDiscover(), even if it
    // has no onMount hook (a component can declare ai:readable/forbidden without one).
    if (n.__clarity_ai__) _aiRegistry.add(n);
    if (typeof n.__clarity_mount__ === 'function' && !n.__clarity_mounted__) {
      n.__clarity_mounted__ = true;
      try { n.__clarity_mount__(); } catch (e) { console.error('[Clarity onMount]', e); }
    }
  }
}

/**
 * @internal — invoke __clarity_cleanup__ on a node and every descendant, once each.
 */
export function _runCleanupHooks(root) {
  if (!root) return;
  const nodes = (typeof root.querySelectorAll === 'function')
    ? [root, ...root.querySelectorAll('*')]
    : [root];
  for (const n of nodes) {
    if (typeof n.__clarity_cleanup__ === 'function' && !n.__clarity_cleaned__) {
      n.__clarity_cleaned__ = true;
      _aiRegistry.delete(n);
      try { n.__clarity_cleanup__(); } catch (e) { console.error('[Clarity onCleanup]', e); }
    }
  }
}

// ─── Inline XSS guard for URL attributes ────────────────────────────────────
// Kept tiny and dependency-free so the runtime size budget (<15KB) is unaffected.
// The richer toolkit (CSP/CSRF/sanitizeHTML/audit) lives in ./security.js and is
// opt-in. This guard neutralises the most common DOM-XSS vector: a `javascript:`
// (or vbscript:/data:) URL reaching an href/src-style attribute.
const _URL_ATTRS = new Set([
  'href', 'src', 'action', 'formaction', 'poster', 'background',
  'cite', 'longdesc', 'usemap', 'xlink:href', 'ping',
]);
const _DANGEROUS_URL = /^(javascript|vbscript|data):/i;
const _SAFE_DATA_IMG = /^data:image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;

/** @internal — return a safe attribute value, blanking dangerous URLs. */
export function _safeAttrValue(key, value) {
  if (value == null || typeof value === 'boolean') return value;
  if (!_URL_ATTRS.has(String(key).toLowerCase())) return value;
  const stripped = String(value).replace(/[\u0000-\u0020]+/g, '');
  if (_DANGEROUS_URL.test(stripped) && !_SAFE_DATA_IMG.test(stripped)) {
    if (typeof console !== 'undefined') {
      console.warn(`[Clarity security] blocked dangerous URL in "${key}" attribute`);
    }
    return '';
  }
  return value;
}

/**
 * Create a DOM element with reactive bindings.
 * This is what the code generator produces — never write it manually.
 *
 * Usage (generated code):
 *   const el = h('div', { class: 'card' }, [child1, child2])
 */
export function h(tag, props = {}, children = []) {
  const el = document.createElement(tag);

  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on:')) {
      // Event binding: on:click, on:input, on:change, etc.
      const eventName = key.slice(3);
      el.addEventListener(eventName, typeof value === 'function' ? value : () => value);
    } else if (key === 'class') {
      // Reactive class
      if (typeof value === 'function') {
        effect(() => { el.className = value(); });
      } else {
        el.className = value;
      }
    } else if (key === 'style' && typeof value === 'object') {
      // Style object
      Object.assign(el.style, value);
    } else if (key.startsWith('bind:')) {
      // Two-way binding: bind:value, bind:checked
      const attr = key.slice(5);
      const sig = value;
      // Read: update element when signal changes
      effect(() => { el[attr] = sig.get(); });
      // Write: update signal when element changes
      const eventName = attr === 'checked' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        sig.set(attr === 'checked' ? el.checked : el.value);
      });
    } else if (key === 'ref') {
      // Ref: expose the DOM node
      if (typeof value === 'function') value(el);
      else if (value && value._type === 'signal') value.set(el);
      else if (value && typeof value === 'object' && 'current' in value) value.current = el;
    } else {
      // Static or reactive attribute
      if (typeof value === 'function') {
        effect(() => {
          const v = value();
          if (v === false || v === null || v === undefined) {
            el.removeAttribute(key);
          } else if (v === true) {
            el.setAttribute(key, '');
          } else {
            el.setAttribute(key, _safeAttrValue(key, v));
          }
        });
      } else {
        el.setAttribute(key, _safeAttrValue(key, value));
      }
    }
  }

  for (const child of children) {
    appendChild(el, child);
  }

  return el;
}

/**
 * Append a child to an element — handles text, signals, nodes, and arrays.
 */
export function appendChild(parent, child) {
  if (child === null || child === undefined || child === false) return;

  if (Array.isArray(child)) {
    child.forEach(c => appendChild(parent, c));
    return;
  }

  if (child instanceof Node) {
    parent.appendChild(child);
    return;
  }

  if (isReactive(child)) {
    // Reactive text node
    const textNode = document.createTextNode(String(child.get()));
    effect(() => { textNode.textContent = String(child.get()); });
    parent.appendChild(textNode);
    return;
  }

  if (typeof child === 'function') {
    // Reactive content — could return different nodes
    const anchor = document.createComment('clarity:reactive');
    parent.appendChild(anchor);
    let currentNodes = [];
    effect(() => {
      const result = child();
      // Remove old nodes
      currentNodes.forEach(n => n.parentNode?.removeChild(n));
      currentNodes = [];
      // Add new
      if (result instanceof Node) {
        anchor.parentNode.insertBefore(result, anchor.nextSibling);
        currentNodes = [result];
      } else if (result !== null && result !== undefined && result !== false) {
        const textNode = document.createTextNode(String(result));
        anchor.parentNode.insertBefore(textNode, anchor.nextSibling);
        currentNodes = [textNode];
      }
    });
    return;
  }

  // Static text
  parent.appendChild(document.createTextNode(String(child)));
}

/**
 * Conditional rendering — like a ternary but for DOM nodes.
 *
 * Usage:
 *   when(() => isLoggedIn.get(), () => h('div', {}, ['Welcome!']), () => h('div', {}, ['Please log in']))
 */
export function when(conditionFn, thenFn, elseFn = null) {
  const anchor = document.createComment('clarity:when');

  // We need a container; return a function that resolves post-mount
  // In practice, the code generator wraps this in appendChild
  return () => {
    const parent = anchor.parentNode;
    if (!parent) return anchor;

    let currentNode = null;
    effect(() => {
      if (currentNode) {
        parent.removeChild(currentNode);
        currentNode = null;
      }
      if (conditionFn()) {
        currentNode = thenFn();
        parent.insertBefore(currentNode, anchor.nextSibling);
      } else if (elseFn) {
        currentNode = elseFn();
        parent.insertBefore(currentNode, anchor.nextSibling);
      }
    });

    return anchor;
  };
}

/**
 * Reactive list rendering.
 *
 * Usage:
 *   list(items, item => h('li', {}, [item.name.get()]))
 */
export function list(itemsSignal, renderFn, keyFn = (item, i) => i) {
  const anchor = document.createComment('clarity:list');
  const nodeMap = new Map();

  return () => {
    const parent = anchor.parentNode;
    if (!parent) return anchor;

    effect(() => {
      const items = itemsSignal.get();
      const newKeys = items.map(keyFn);

      // Remove nodes no longer in list
      for (const [key, node] of nodeMap) {
        if (!newKeys.includes(key)) {
          parent.removeChild(node);
          nodeMap.delete(key);
        }
      }

      // Insert/reorder nodes
      let refNode = anchor.nextSibling;
      for (let i = 0; i < items.length; i++) {
        const key = keyFn(items[i], i);
        let node = nodeMap.get(key);

        if (!node) {
          node = renderFn(items[i], i);
          nodeMap.set(key, node);
        }

        if (node !== refNode) {
          parent.insertBefore(node, refNode);
        } else {
          refNode = refNode.nextSibling;
        }
      }
    });

    return anchor;
  };
}

// ─── Lifecycle Cleanup Helper ────────────────────────────────────────────────
/**
 * Recursively calls __clarity_cleanup__ on a node and its children.
 *
 * Used by <when> and <list> to dispose effect subscriptions when nodes
 * are removed from the DOM.  Without this, effects keep running even after
 * the component is gone — a silent memory / CPU leak.
 *
 * Handles DocumentFragment by iterating its childNodes before removal,
 * since fragment.childNodes is live and empties once the fragment is inserted.
 */
export function _callCleanup(node) {
  if (!node) return;
  if (typeof node.__clarity_cleanup__ === 'function') {
    node.__clarity_cleanup__();
  }
  // DocumentFragment: iterate children (they're moved to DOM on appendChild/insertBefore,
  // so we check childNodes while they still belong to the fragment)
  if (node.nodeType === 11 /* DOCUMENT_FRAGMENT_NODE */) {
    const kids = [...node.childNodes]; // snapshot — live collection mutates on insert
    kids.forEach(child => _callCleanup(child));
  }
}

// ─── Lazy / Suspense ──────────────────────────────────────────────────────────
//
// Suspense context stack — the innermost <Suspense> component pushes a context
// object here.  lazy() components check the top of the stack and register their
// load-promises with it so <Suspense> knows when all children are loaded.
const _suspenseStack = [];

/** @internal — used by generated <Suspense> code */
export function _pushSuspense(ctx) { _suspenseStack.push(ctx); }
/** @internal */
export function _popSuspense()     { _suspenseStack.pop(); }
/** @internal — called by lazy() when inside a <Suspense> boundary */
export function _registerLazy(promise) {
  if (_suspenseStack.length > 0) {
    _suspenseStack[_suspenseStack.length - 1]._pending.push(promise);
  }
}

/**
 * Lazily loads a component from a dynamic import.
 *
 * Usage:
 *   import { lazy } from './clarity-runtime.js'
 *   const HeavyChart = lazy(() => import('./HeavyChart.clarity'))
 *
 *   // In a component render:
 *   <Suspense fallback="Loading chart…">
 *     <HeavyChart data={myData} />
 *   </Suspense>
 *
 *   // Or without Suspense (self-managed):
 *   <HeavyChart data={myData} />   // shows a comment while loading, then swaps in
 *
 * The return value is a component function — it can be passed to
 * <Component is={...} /> for dynamic dispatch too.
 */
export function lazy(importFn) {
  const _loaded  = signal(null);   // null while loading; component fn when ready
  let   _errored = false;

  // Start loading immediately
  const _promise = importFn().then(mod => {
    const comp = mod.default ?? Object.values(mod)[0];
    // Delay one tick so DOM is settled before any reactive swaps fire
    setTimeout(() => _loaded.set(comp), 0);
  }).catch(err => {
    console.error('[Clarity lazy] Failed to load component:', err);
    _errored = true;
    setTimeout(() => _loaded.set(() => {
      const el = document.createElement('span');
      el.style.cssText = 'color:#f87171;font-size:0.8em;padding:4px 8px;';
      el.textContent = `[lazy load failed: ${err.message}]`;
      return el;
    }), 0);
  });

  const LazyWrapper = function LazyComponent(props = {}) {
    // Already loaded — render immediately, no overhead
    const comp = _loaded.peek();
    if (comp) return comp(props);

    // Register with nearest Suspense boundary (if any)
    const insideSuspense = _suspenseStack.length > 0;
    if (insideSuspense) _registerLazy(_promise);

    // Return a comment placeholder; swap it with the real component when loaded
    const placeholder = document.createComment('clarity:lazy');

    // Self-managed swap: fires after setTimeout inside _promise .then
    _promise.then(() => {
      // Extra setTimeout so we're always one tick after the _loaded.set() call above
      setTimeout(() => {
        if (placeholder.parentNode) {
          const c = _loaded.peek();
          if (c) {
            const el = c(props);
            placeholder.parentNode.insertBefore(el, placeholder);
            placeholder.parentNode.removeChild(placeholder);
          }
        }
      }, 0);
    });

    return placeholder;
  };

  LazyWrapper._clarityLazy  = true;
  LazyWrapper._loaded       = _loaded;
  LazyWrapper._promise      = _promise;
  return LazyWrapper;
}

// ─── Context API ─────────────────────────────────────────────────────────────
/**
 * Context API — provides a way to pass data through the component tree
 * without passing props manually at every level (equivalent to React Context
 * or Vue provide/inject).
 *
 * Usage:
 *   // 1. Create a context (usually in its own file)
 *   export const ThemeCtx = createContext('light')
 *
 *   // 2. Provide a value with <Provider ctx={ThemeCtx} value={theme}> in .clarity
 *   //    The codegen emits _pushContext / _popContext around the children.
 *
 *   // 3. Consume in any descendant component
 *   const theme = useContext(ThemeCtx)  // 'light' | 'dark' | or a Signal
 *
 * If `value` passed to Provider is a Signal, useContext returns that signal's
 * current value AND subscribes the calling effect to future changes.
 *
 * Dynamic scoping: context is pushed/popped during the synchronous initial
 * render. Subsequent reactive reads go through the signal returned by the
 * Provider and stay reactive automatically.
 */
const _ctxRegistry = new Map(); // Symbol → any[]

/**
 * Creates a context token with an optional default value.
 * @param {*} defaultValue   — returned by useContext() when no Provider wraps the caller
 * @returns {{ id: symbol, _type: 'context', _default: * }}
 */
export function createContext(defaultValue) {
  const id = Symbol('clarity:context');
  _ctxRegistry.set(id, []);
  return { id, _type: 'context', _default: defaultValue };
}

/** @internal — emitted by <Provider ctx={} value={}> codegen */
export function _pushContext(ctx, value) {
  const stack = _ctxRegistry.get(ctx.id);
  if (stack) stack.push(value);
}

/** @internal — emitted by <Provider> codegen after children render */
export function _popContext(ctx) {
  const stack = _ctxRegistry.get(ctx.id);
  if (stack && stack.length > 0) stack.pop();
}

/**
 * Reads the nearest provided context value.
 *
 * If the value on the stack is a Signal, its .get() is called so the
 * current effect subscribes to future changes.
 *
 * @param {{ id: symbol, _default: * }} ctx  — context token from createContext()
 * @returns {*} current context value
 */
export function useContext(ctx) {
  let raw;
  if (_owner && _owner.ctx && ctx.id in _owner.ctx) {
    raw = _owner.ctx[ctx.id];         // <Provider> on the owner chain (survives re-renders)
  } else {
    const stack = _ctxRegistry.get(ctx.id);
    raw = (stack && stack.length > 0) ? stack[stack.length - 1] : ctx._default;
  }
  // Unwrap signal — subscriber will re-run when the signal changes
  if (isReactive(raw)) return raw.get();
  return raw;
}

// ─── useId() ─────────────────────────────────────────────────────────────────
let _idScope = null;    // while the server renders, or the client renders again to hydrate: { prefix, n }
let _idNext = 0;

/**
 * An id that no other element of the page has: to tie a `<label>` to its field, a tab to its panel,
 * a tooltip to the thing it describes. Call it once, in a `const` of the component:
 *
 *   const id = useId()            // 'c-1', 'c-2', …
 *   const id = useId('field')     // 'field-1', …
 *   render { <label for={ id }>Name</label> <input id={ id } /> }
 *
 * The server and the client that hydrates its HTML count the same way, so both arrive at the same ids
 * (they carry an `s`: 'c-s1'); what is drawn later on the page counts on from the page's own numbers.
 * With several roots rendered on the server for one page, give each a different `idPrefix`
 * (`renderToString(App, props, { idPrefix: 'a-' })`, `hydrateRoot(el, App, props, { idPrefix: 'a-' })`).
 *
 * @param {string} [name]  what the id starts with (default 'c')
 * @returns {string}
 */
export function useId(name = 'c') {
  if (_idScope) return `${_idScope.prefix}${name}-s${(++_idScope.n).toString(36)}`;
  return `${name}-${(++_idNext).toString(36)}`;
}

/** @internal — one server render, or the client render of one hydration: ids count from one inside it. */
export function _idScoped(prefix, fn) {
  const before = _idScope;
  _idScope = { prefix: prefix == null ? '' : String(prefix), n: 0 };
  try { return fn(); } finally { _idScope = before; }
}

// ─── reactive() ──────────────────────────────────────────────────────────────
/**
 * Creates a reactive proxy around a plain object.
 * Every own enumerable key is backed by a signal so reading a property
 * inside an effect creates a subscription and writing triggers re-renders.
 *
 * Equivalent to Vue 3's reactive().
 *
 * Usage:
 *   const state = reactive({ count: 0, name: 'Clarity' })
 *   effect(() => console.log(state.count))   // logs 0
 *   state.count++                            // logs 1
 *
 * Notes:
 *   • Deep nesting is NOT tracked — nested objects require their own reactive()
 *   • Adding new keys after creation creates a new signal for that key
 *   • Symbol keys are passed through to the target without signal wrapping
 *
 * @param {object} obj  — plain object to make reactive
 * @returns {Proxy}
 */
export function reactive(obj) {
  if (obj === null || typeof obj !== 'object') {
    throw new Error('[Clarity reactive] argument must be a plain object');
  }

  const _signals = {};
  // Seed signals from initial keys
  for (const key of Object.keys(obj)) {
    _signals[key] = signal(obj[key]);
  }

  // Pending signals for keys read before they were set — keeps ownKeys clean
  const _pending = {};

  return new Proxy(obj, {
    get(target, key, receiver) {
      // Expose _signals for tooling (DevTools, spySignal)
      if (key === '__clarity_signals__') return _signals;
      if (typeof key === 'string') {
        if (key in _signals) return _signals[key].get(); // tracked read
        // Track reads of unknown keys via a pending signal so effects re-run
        // when the key is later written via set().
        if (!(key in _pending)) _pending[key] = signal(undefined);
        return _pending[key].get();
      }
      return Reflect.get(target, key, receiver);
    },
    set(target, key, value) {
      if (typeof key === 'string') {
        if (key in _signals) {
          _signals[key].set(value);
        } else if (key in _pending) {
          // Promote pending → real signal and notify subscribed effects
          _pending[key].set(value);
          _signals[key] = _pending[key];
          delete _pending[key];
        } else {
          // Brand-new key with no prior reads
          _signals[key] = signal(value);
        }
        return true;
      }
      return Reflect.set(target, key, value);
    },
    has(target, key) {
      return (typeof key === 'string' && key in _signals) || key in target;
    },
    ownKeys() {
      return Object.keys(_signals);
    },
    getOwnPropertyDescriptor(target, key) {
      if (typeof key === 'string' && key in _signals) {
        return { enumerable: true, configurable: true, writable: true, value: _signals[key].get() };
      }
      return Reflect.getOwnPropertyDescriptor(target, key);
    },
  });
}

// ─── Component lifecycle tracking ────────────────────────────────────────────
/**
 * Internal: tracks the component currently being constructed so onMount /
 * onCleanup registrations are attached to the right node.
 *
 * The codegen wraps each component body in _withComponent(() => { ... }) so
 * that onMount() / onCleanup() calls inside the function body are captured.
 */
let _currentComponent = null;

/** @internal */
export function _withComponent(renderFn) {
  const comp = { _befores: [], _mounts: [], _cleanups: [], _updates: [] };
  const prev = _currentComponent;
  _currentComponent = comp;
  let node;
  try {
    node = renderFn();
  } finally {
    _currentComponent = prev;
  }

  // beforeMount: run synchronously now — the node has been rendered but is not
  // yet inserted into the DOM (Vue's onBeforeMount semantics).
  if (comp._befores.length) {
    comp._befores.forEach(f => {
      try { f(); } catch (e) { console.error('[Clarity beforeMount]', e); }
    });
  }

  // Use duck-typing so this works in both browser and Node.js test environments.
  // Any object with a numeric nodeType (real DOM node or test mock) is accepted.
  const isNodeLike = node !== null && typeof node === 'object' && typeof node.nodeType === 'number';
  if (isNodeLike) {
    if (comp._mounts.length) {
      const prevMount = node.__clarity_mount__;
      node.__clarity_mount__ = () => {
        if (typeof prevMount === 'function') prevMount();
        comp._mounts.forEach(f => f());
      };
    }
    if (comp._cleanups.length) {
      const prevClean = node.__clarity_cleanup__;
      node.__clarity_cleanup__ = () => {
        if (typeof prevClean === 'function') prevClean();
        comp._cleanups.forEach(f => f());
      };
    }
    // onUpdate: schedule callbacks after every reactive update (not on first mount)
    if (comp._updates.length) {
      let _mounted = false;
      const prevMount = node.__clarity_mount__;
      node.__clarity_mount__ = () => {
        if (typeof prevMount === 'function') prevMount();
        // Mark as mounted — effects running after this point trigger onUpdate
        Promise.resolve().then(() => { _mounted = true; });
      };
      // Attach update runner to node for the effect scheduler to call
      node.__clarity_update__ = () => {
        if (_mounted) comp._updates.forEach(f => { try { f(); } catch (e) { console.error('[Clarity onUpdate]', e); } });
      };
    }
  }
  return node;
}

// ─── createRef ────────────────────────────────────────────────────────────────

/**
 * Create an imperative ref — a mutable container for a DOM node or any value.
 *
 * Unlike signals, refs do NOT trigger reactivity. They are used for:
 *   • Storing a reference to a DOM element (for focus, animations, measurements)
 *   • Holding mutable instance values that don't affect rendering
 *
 * Usage in a component:
 *   const inputRef = createRef();
 *
 *   // In JSX:
 *   <input ref={inputRef} />
 *
 *   // In onMount or an effect:
 *   onMount(() => inputRef.current?.focus());
 *
 * Usage as a callback ref:
 *   const inputRef = createRef();
 *   <input ref={(el) => inputRef.current = el} />
 *
 * @template T
 * @param {T} [initialValue=null]  — initial value (default: null)
 * @returns {{ current: T | null, readonly __isRef: true }}
 */
export function createRef(initialValue = null) {
  return {
    current:  initialValue,
    __isRef:  true,
  };
}

/** Alias — same as createRef() */
export const useRef = createRef;

// ─── onUpdate ─────────────────────────────────────────────────────────────────

/**
 * Register a callback to run after EACH reactive update of the component
 * (but NOT on the initial mount — use onMount for that).
 *
 * Equivalent to React's useEffect with deps, or Vue's onUpdated hook.
 *
 * Must be called at the top level of a component function.
 *
 * @param {() => void} fn
 */
export function onUpdate(fn) {
  if (_currentComponent) {
    _currentComponent._updates = _currentComponent._updates ?? [];
    _currentComponent._updates.push(fn);
  } else if (typeof console !== 'undefined') {
    console.warn('[Clarity onUpdate] called outside of a component render. Did you forget _withComponent()?');
  }
}

/**
 * Register a callback to run AFTER the component has rendered but BEFORE its
 * root node is inserted into the DOM (equivalent to Vue's onBeforeMount).
 *
 * Runs synchronously: state is initialised and the DOM subtree exists, but it
 * is not yet attached to the document — so measurements that require layout
 * are not available (use onMount for those). Good for last-moment state setup,
 * reading initial props, or kicking off data loads before paint.
 *
 * Must be called at the top level of a component function.
 *
 * @param {() => void} fn
 */
export function beforeMount(fn) {
  if (_currentComponent) {
    _currentComponent._befores = _currentComponent._befores ?? [];
    _currentComponent._befores.push(fn);
  } else if (typeof console !== 'undefined') {
    console.warn('[Clarity beforeMount] called outside of a component render. Did you forget _withComponent()?');
  }
}

/**
 * Register a callback to run after the component's root node is inserted
 * into the DOM (equivalent to React useEffect(fn, []) or Vue onMounted).
 *
 * Must be called at the top level of a component function, NOT inside an
 * effect or async callback.
 *
 * @param {() => void} fn
 */
export function onMount(fn) {
  if (_currentComponent) {
    _currentComponent._mounts.push(fn);
  } else if (_owner) {
    _onMount(fn);
  } else if (typeof console !== 'undefined') {
    console.warn('[Clarity onMount] called outside of a component render. Did you forget _withComponent()?');
  }
}

/**
 * Register a callback to run when the component is removed from the DOM
 * (equivalent to the cleanup return from useEffect, or Vue onUnmounted).
 *
 * Must be called at the top level of a component function.
 *
 * @param {() => void} fn
 */
export function onCleanup(fn) {
  if (_currentComponent) {
    _currentComponent._cleanups.push(fn);
  } else if (_owner) {
    onDispose(fn);
  } else if (typeof console !== 'undefined') {
    console.warn('[Clarity onCleanup] called outside of a component render. Did you forget _withComponent()?');
  }
}

// ─── AI Audit Log ────────────────────────────────────────────────────────────
/**
 * Append-only audit trail for every AI ↔ component interaction.
 * Each entry is an immutable record; listeners are notified synchronously.
 *
 * Entry shape:
 *   { type: 'read'|'act'|'forbidden_write', component, field|action, args?, value?, timestamp }
 */

const _aiAuditLog  = [];        // all-time log (grows until clearAIAuditLog())
const _aiListeners = new Set(); // onAIAction subscribers
let   _inAIAction  = false;     // true while act() is executing → guards forbidden writes

/**
 * @internal — what an AI read returns: a detached copy of the value, so an agent
 * can never change state by mutating what it read (writes go through actions).
 * Values that cannot be cloned (functions, DOM nodes) are returned frozen.
 */
export function _aiCopy(v) {
  if (v === null || typeof v !== 'object') return v;
  try { return structuredClone(v); } catch { /* not cloneable */ }
  try {
    return Object.freeze(Array.isArray(v) ? v.map(_aiCopySafe) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, _aiCopySafe(x)])));
  } catch { return Object.freeze(v); }
}
function _aiCopySafe(x) {
  if (x === null || typeof x !== 'object') return typeof x === 'function' ? undefined : x;
  try { return structuredClone(x); } catch { return undefined; }
}

/**
 * @internal — an agent called an `action` that is not listed in ai:actionable. Since 0.13 that
 * is refused: the call is recorded and nothing runs. (Code compiled by 0.12 calls this too, so
 * a page built before the upgrade follows the same rule the moment the runtime is updated.)
 */
export function _aiUnlisted(component, action) {
  _aiAuditRecord({ type: 'unknown_action', component, action, reason: 'not in ai:actionable' });
  throw new Error(`[Clarity AI] '${action}' on ${component} is not in ai:actionable, so agents may not call it. ` +
    `Add it to ai:actionable if they should.`);
}

/** @internal — called by generated AI contract code on every read / act */
export function _aiAuditRecord(entry) {
  const rec = Object.freeze({ ...entry, timestamp: Date.now() });
  _aiAuditLog.push(rec);
  _aiListeners.forEach(fn => { try { fn(rec); } catch { /* never throw from listener */ } });
  return rec;
}

/** @internal — set/clear the AI-action execution context */
export function _setAIActionContext(val) { _inAIAction = Boolean(val); }

/**
 * @internal — run an agent action. The forbidden-state guard is active only
 * for the synchronous call frame of the action; effects triggered by its
 * writes are batched and flushed AFTER the guard is lifted, so the app's own
 * render effects never trip over the guard. (Async continuations of an
 * action are guarded by the compiled `$ai` action variant instead.)
 */
export function _aiCall(fn) {
  return batch(() => {
    const prev = _inAIAction;
    _inAIAction = true;
    try { return fn(); } finally { _inAIAction = prev; }
  });
}
/** @internal — read the AI-action context flag */
export function _isInAIAction()         { return _inAIAction; }

/**
 * Returns a copy of the full audit log.
 * @returns {ReadonlyArray<object>}
 */
export function getAIAuditLog()  { return [..._aiAuditLog]; }

/**
 * Clears the in-memory audit log (does not affect future entries).
 */
export function clearAIAuditLog() { _aiAuditLog.length = 0; }

/**
 * Subscribe to real-time AI action events.
 * The listener is called synchronously for every read, act, or forbidden attempt.
 * @param {(entry: object) => void} fn
 * @returns {() => void}  unsubscribe function
 */
export function onAIAction(fn) {
  _aiListeners.add(fn);
  return () => _aiListeners.delete(fn);
}

/**
 * Distinct error thrown when an AI agent (any code running inside an `act()`
 * call, or a contract read of a non-readable field) touches `ai:forbidden`
 * state. Catchable by type so hosts can handle agent violations specifically.
 */
export class ClarityAIForbiddenError extends Error {
  constructor(message, info = {}) {
    super(message);
    this.name      = 'ClarityAIForbiddenError';
    this.component = info.component;
    this.field     = info.field;
    this.kind      = info.kind;       // 'read' | 'write' | 'access'
  }
}

/**
 * @internal — record a forbidden-access violation in the audit log and throw.
 * Used by `_protectedSignal` (runtime guard) and by the generated contract
 * `read()` method. Never returns.
 */
export function _aiThrowForbidden(componentName, fieldName, kind = 'access') {
  _aiAuditRecord({ type: 'forbidden_' + kind, component: componentName, field: fieldName });
  throw new ClarityAIForbiddenError(
    `[Clarity AI] Forbidden: an agent attempted to ${kind} '${fieldName}' on ${componentName}. ` +
    `This field is declared ai:forbidden. Declare it ai:readable / ai:actionable, or do not access it.`,
    { component: componentName, field: fieldName, kind }
  );
}

/**
 * Wraps a signal declared `ai:forbidden` so that BOTH reads and writes are
 * blocked while inside an AI `act()` call (i.e. while _inAIAction === true).
 *
 * Normal component, user, and effect code is completely unaffected — the guard
 * only fires in AI-action context. Together with the contract (which never
 * exposes forbidden fields through `readable`/`snapshot`/`read`), this makes
 * `ai:forbidden` a real, enforced boundary rather than a declaration.
 *
 * @param {object} sig           — original signal created by signal()
 * @param {string} componentName — component name for error / audit messages
 * @param {string} fieldName     — signal name for error / audit messages
 */
export function _protectedSignal(sig, componentName, fieldName) {
  return {
    get:    ()   => { if (_inAIAction) _aiThrowForbidden(componentName, fieldName, 'read');  return sig.get(); },
    peek:   ()   => { if (_inAIAction) _aiThrowForbidden(componentName, fieldName, 'read');  return sig.peek(); },
    set:    (v)  => { if (_inAIAction) _aiThrowForbidden(componentName, fieldName, 'write'); return sig.set(v); },
    subscribe: (fn) => sig.subscribe(fn),
    get _subscribers() { return sig._subscribers; },
    update: (fn) => { if (_inAIAction) _aiThrowForbidden(componentName, fieldName, 'write'); return sig.update(fn); },
    _type: 'signal',
    _forbidden: true,
    _component: componentName,
    _field: fieldName,
  };
}

// ─── Shared duck-typing helper ────────────────────────────────────────────────
// Avoids `instanceof Node` which is only available in browser environments.
// Used by ErrorBoundary and (via hydrate.js) by hydrateRoot.
function _isNodeLike(val) {
  return val !== null && typeof val === 'object' && typeof val.nodeType === 'number';
}

// ─── AI Registry helper (used by hydrate.js) ─────────────────────────────────
/** @internal — allows hydrate.js to register adopted elements without circular import */
export function _aiRegistryAdd(el) { _aiRegistry.add(el); }

// ─── Error Boundary ───────────────────────────────────────────────────────────
/**
 * ErrorBoundary — catches errors thrown during child component rendering and
 * displays a fallback UI instead of crashing the whole application.
 *
 * Equivalent to React's class-based componentDidCatch / getDerivedStateFromError,
 * but implemented as a plain Clarity component function.
 *
 * Usage:
 *
 *   mount(
 *     () => ErrorBoundary({
 *       children: () => MyComponent({ data }),
 *       fallback: (err) => h('div', { class: 'error-box' }, [err.message]),
 *       onError:  (err) => console.error('[App] render error:', err),
 *     }),
 *     document.getElementById('app')
 *   );
 *
 * In .clarity files (once the compiler supports it):
 *
 *   <ErrorBoundary fallback={<p>Something went wrong.</p>}>
 *     <MyComponent />
 *   </ErrorBoundary>
 *
 * @param {object}   options
 * @param {Function|Node} options.children  - Component factory or pre-rendered node
 * @param {Function|Node} [options.fallback] - Fallback: function(Error)→Node, or static Node
 * @param {Function}     [options.onError]  - Called with the Error when one is caught
 * @returns {Element}
 */
export function ErrorBoundary({ children, fallback, onError } = {}) {
  const _error   = signal(null);
  const _wrapper = document.createElement('div');
  _wrapper.setAttribute('data-clarity-boundary', '');

  // ── Helper: clear wrapper children safely (works in browser + test env) ──────
  function _clearWrapper() { _clear(_wrapper); }

  // ── Helper: render the fallback UI ──────────────────────────────────────────
  function _showFallback(err) {
    _clearWrapper();
    let fallbackNode;

    if (typeof fallback === 'function') {
      try {
        fallbackNode = fallback(err);
      } catch (fallbackErr) {
        // Fallback itself threw — show a minimal default
        console.error('[Clarity ErrorBoundary] fallback threw:', fallbackErr);
        fallbackNode = _defaultErrorUI(err);
      }
    } else if (_isNodeLike(fallback)) {
      fallbackNode = fallback;
    } else {
      fallbackNode = _defaultErrorUI(err);
    }

    if (_isNodeLike(fallbackNode)) {
      _wrapper.appendChild(fallbackNode);
    }
  }

  // ── Helper: render the child content ────────────────────────────────────────
  function _showContent() {
    _clearWrapper();
    try {
      let content;
      if (typeof children === 'function') {
        content = children();
      } else {
        content = children;
      }
      if (_isNodeLike(content)) {
        _wrapper.appendChild(content);
      } else if (content != null) {
        _wrapper.appendChild(document.createTextNode(String(content)));
      }
    } catch (err) {
      // Report the error
      if (typeof onError === 'function') {
        try { onError(err); } catch { /* never let onError crash the boundary */ }
      }
      _error.set(err);
      _showFallback(err);
    }
  }

  // ── Initial render ───────────────────────────────────────────────────────────
  _showContent();

  // ── reset() — allows parent code to retry rendering after fixing the error ──
  _wrapper.reset = function () {
    _error.set(null);
    _showContent();
  };

  // ── Expose current error (null when healthy) ─────────────────────────────────
  _wrapper.getError = function () { return _error.peek(); };

  return _wrapper;
}

/**
 * @internal — default error UI shown when no fallback is provided
 */
function _defaultErrorUI(err) {
  const box = document.createElement('div');
  box.setAttribute('role', 'alert');
  box.setAttribute('data-clarity-default-error', '');
  box.style.cssText = [
    'padding:12px 16px',
    'background:#fef2f2',
    'border:1.5px solid #fecaca',
    'border-radius:6px',
    'color:#991b1b',
    'font-family:ui-monospace,monospace',
    'font-size:13px',
    'line-height:1.5',
  ].join(';');

  const title = document.createElement('strong');
  title.textContent = '⚠ Component Error';
  title.style.cssText = 'display:block;margin-bottom:4px';

  const msg = document.createElement('span');
  msg.textContent = err instanceof Error ? err.message : String(err);

  // Stack trace (only in development)
  const isDev = typeof process !== 'undefined'
    ? (process.env?.NODE_ENV !== 'production')
    : (typeof location !== 'undefined' && location.hostname === 'localhost');

  if (isDev && err instanceof Error && err.stack) {
    const pre = document.createElement('pre');
    pre.style.cssText = 'margin-top:8px;font-size:11px;overflow:auto;white-space:pre-wrap;opacity:0.7';
    pre.textContent = err.stack;
    box.appendChild(title);
    box.appendChild(msg);
    box.appendChild(pre);
  } else {
    box.appendChild(title);
    box.appendChild(msg);
  }

  return box;
}

// ─── Portal ───────────────────────────────────────────────────────────────────
/**
 * Renders `children` into a DOM node that exists outside the component's
 * own DOM hierarchy — equivalent to React's `createPortal`.
 *
 * Primary use-cases: modals, drawers, tooltips, toasts, dropdowns.
 *
 * Usage in .clarity files:
 *
 *   import { createPortal } from '@ozsarman/clarityjs/runtime';
 *
 *   component Modal(open: Boolean) {
 *     render {
 *       <when cond={open}>
 *         { createPortal(
 *             <div class="modal-backdrop">...</div>,
 *             document.body
 *           )
 *         }
 *       </when>
 *     }
 *   }
 *
 * Or use the <Portal to="body"> JSX directive (compiler sugar):
 *
 *   <Portal to="body">
 *     <div class="modal">Hello</div>
 *   </Portal>
 *
 * Returns an anchor comment node that acts as a placeholder in the original
 * tree. Cleanup removes the portal children from the target element.
 *
 * @param {Node | Node[] | Function} children - Node(s) or factory function
 * @param {Element | string}  [target]  - Target element or CSS selector (default: document.body)
 * @returns {Comment}  - Anchor comment in the original tree (for unmount tracking)
 */
export function createPortal(children, target) {
  // Resolve target
  const resolveTarget = () => {
    if (!target) return document.body;
    if (typeof target === 'string') {
      return document.querySelector(target) ?? document.body;
    }
    return target;
  };

  const anchor = document.createComment('clarity:portal');

  // Collect portal nodes
  let portalNodes = [];

  function _mount() {
    const dest = resolveTarget();

    // Resolve children
    let nodes = [];
    if (Array.isArray(children)) {
      nodes = children.flat();
    } else if (typeof children === 'function') {
      const result = children();
      nodes = Array.isArray(result) ? result.flat() : [result];
    } else if (children instanceof Node) {
      nodes = [children];
    } else if (children != null) {
      nodes = [document.createTextNode(String(children))];
    }

    for (const node of nodes) {
      if (node instanceof Node) {
        dest.appendChild(node);
        portalNodes.push(node);
      }
    }
  }

  function _unmount() {
    for (const node of portalNodes) {
      node.parentNode?.removeChild(node);
    }
    portalNodes = [];
  }

  // Attach cleanup to the anchor so the parent component's onCleanup fires it
  anchor.__clarity_cleanup__ = _unmount;

  // Schedule mount after the current render cycle (so the anchor is in the DOM)
  queueMicrotask(_mount);

  return anchor;
}

// ─── Suspense ─────────────────────────────────────────────────────────────────
/**
 * Suspense boundary — wraps lazy-loaded children and shows a fallback while
 * they are loading.
 *
 * Usage (component function):
 *
 *   import { Suspense, lazy } from '@ozsarman/clarityjs/runtime';
 *   const HeavyChart = lazy(() => import('./HeavyChart.clarity'));
 *
 *   render {
 *     <Suspense fallback={ <Spinner /> }>
 *       <HeavyChart data={data} />
 *     </Suspense>
 *   }
 *
 * @param {object} options
 * @param {Function | Node} options.children  - Component factory or node
 * @param {Function | Node} [options.fallback] - Shown while loading
 * @returns {Element}
 */
export function Suspense({ children, fallback } = {}) {
  const wrapper  = document.createElement('div');
  wrapper.setAttribute('data-clarity-suspense', '');
  const _pending = [];

  const ctx = { _pending };
  _pushSuspense(ctx);

  try {
    // Render children (lazy() calls inside register their promises)
    let content;
    if (typeof children === 'function') {
      content = children();
    } else {
      content = children;
    }

    if (_isNodeLike(content)) {
      wrapper.appendChild(content);
    }
  } catch (err) {
    console.error('[Clarity Suspense] child threw during render', err);
  } finally {
    _popSuspense();
  }

  // If any lazy children registered pending promises, show fallback first
  if (_pending.length > 0) {
    // Show fallback
    _clear(wrapper);
    let fallbackNode;
    if (typeof fallback === 'function') {
      try { fallbackNode = fallback(); } catch {}
    } else if (_isNodeLike(fallback)) {
      fallbackNode = fallback;
    } else if (fallback != null) {
      fallbackNode = document.createTextNode(String(fallback));
    }

    if (fallbackNode) wrapper.appendChild(fallbackNode);

    // When all promises resolve, swap in the real content
    Promise.all(_pending).then(() => {
      _clear(wrapper);
      let content;
      if (typeof children === 'function') {
        try { content = children(); } catch {}
      } else {
        content = children;
      }
      if (_isNodeLike(content)) wrapper.appendChild(content);
    }).catch(err => {
      console.error('[Clarity Suspense] lazy load failed', err);
    });
  }

  return wrapper;
}

// ─── TypeScript Types ─────────────────────────────────────────────────────────
// These are exported so the TypeGenerator can reference them in .d.ts files.
// They mirror the shape of signal() and computed() return values.

/**
 * @template T
 * @typedef {{ get(): T, set(v: T): void, update(fn: (v:T)=>T): void, peek(): T }} Signal
 */

/**
 * @template T
 * @typedef {{ get(): T, peek(): T }} Computed
 */

// ─── Dev Tools ───────────────────────────────────────────────────────────────
/**
 * Expose internals to developer tools and AI assistants.
 * LLM-friendly: structured, inspectable, auditable.
 */
export const __dev__ = {
  version: VERSION,
  inspect(sig) {
    if (sig._type === 'signal') {
      return {
        type: 'signal',
        value: sig.peek(),
        subscriberCount: sig._subscribers.size,
      };
    }
    if (sig._type === 'computed') {
      return {
        type: 'computed',
        value: sig.peek(),
        subscriberCount: sig._subscribers.size,
      };
    }
    return { type: 'unknown' };
  },
};

// ─── Compiled-code helpers (control flow, attributes, children) ──────────────
//
// Everything below is emitted by the compiler; it is exported but not part of
// the hand-written API. Control-flow helpers return a DocumentFragment holding
// [start-anchor, …content, end-anchor] so content exists synchronously (before
// onMount) and later updates are confined to the anchor range.

const _SVG_NS = 'http://www.w3.org/2000/svg';
const _XLINK_NS = 'http://www.w3.org/1999/xlink';

function _isNode(v) {
  return v !== null && typeof v === 'object' && typeof v.nodeType === 'number';
}

/** @internal — normalise a render result into a single Node (or null). */
export function _toNode(v) {
  if (v === null || v === undefined || v === false || v === true) return null;
  if (_isNode(v)) return v;
  if (Array.isArray(v)) {
    const frag = document.createDocumentFragment();
    for (const x of v.flat(Infinity)) {
      const n = _toNode(x);
      if (n) frag.appendChild(n);
    }
    return frag;
  }
  return document.createTextNode(String(v));
}

// ─── <defer>: partial prerendering (1.14) ─────────────────────────────────────
// A page's shell is made once (at build): each <defer> is a hole that shows its fallback. At request time
// the server sends that shell at once and renders the page again for the holes, which follow in the same
// response and take their places. Without a server doing that, <defer> is its content.
let _ppr = null;      // { mode: 'shell' | 'fill', seen: Map }

/** @internal — what the server's render pass is making: a shell (holes show their fallback) or the fills. */
export function _setPPR(state) { const was = _ppr; _ppr = state ? { mode: state.mode ?? state, seen: new Map() } : null; return was; }

/** @internal — compiled `<defer>`: `sid` is where it is written, so a hole has the same id in the shell and the fill. */
export function _defer(render, fallback, sid) {
  const p = _ppr;
  if (!p) return _toNode(render());
  const n = p.seen.get(sid) ?? 0;
  p.seen.set(sid, n + 1);
  const id = n ? `${sid}.${n}` : sid;
  const frag = document.createDocumentFragment();
  frag.appendChild(document.createComment('ppr:' + id));
  const inner = p.mode === 'shell' ? (fallback ? _toNode(fallback()) : null) : _toNode(render());
  if (inner) frag.appendChild(inner);
  frag.appendChild(document.createComment('/ppr:' + id));
  return frag;
}

/** @internal — combine branch nodes into one node. */
export function _nodes(...ns) {
  if (ns.length === 1) return ns[0] ?? null;
  const frag = document.createDocumentFragment();
  for (const n of ns) if (n) frag.appendChild(n);
  return frag;
}

function _range(label) {
  const start = document.createComment(label);
  const end = document.createComment('/' + label);
  const frag = document.createDocumentFragment();
  frag.appendChild(start);
  frag.appendChild(end);
  return { start, end, frag };
}

function _clearRange(start, end) {
  const parent = end.parentNode;
  if (!parent) return;
  let n = start.nextSibling;
  while (n && n !== end) {
    const next = n.nextSibling;
    parent.removeChild(n);
    n = next;
  }
}

function _insertBefore(node, end) {
  if (node && end.parentNode) end.parentNode.insertBefore(node, end);
}

function _isConnected(n) {
  return !!(n && n.isConnected);
}

/** @internal — component wrapper: owner scope + untracked setup + lifecycle hooks. */
export function _component(fn, name) {
  const owner = new Owner(_owner);
  owner.name = name;
  const t0 = _trace && performance.now();
  const node = _runWith(owner, null, fn);
  if (_trace) _trace(1, t0, name);
  if (node && typeof node === 'object' && node.nodeType === 1) {
    node.__clarity_owner__ = owner;
    node.__clarity_cleanup__ = () => owner.dispose();
    node.__clarity_mount__ = () => _flushMounts(owner);
    if (node.__clarity_ai__) {
      (owner.mounts ??= []).unshift(() => { _aiRegistry.add(node); });
      (owner.disposers ??= []).push(() => { _aiRegistry.delete(node); });
    }
  }
  return node;
}

/**
 * @internal — keyed conditional block: re-renders `render(key)` only when
 * `keyFn()` changes (Object.is). The previous branch's owner is disposed.
 */
export function _keyed(keyFn, render, label = 'clarity:block') {
  const { start, end, frag } = _range(label);
  const host = _owner;
  let branch = null;
  let current;
  let first = true;
  effect(() => {
    const k = keyFn();
    if (!first && Object.is(k, current)) return;
    first = false;
    current = k;
    untrack(() => {
      if (branch) { branch.dispose(); branch = null; }
      _clearRange(start, end);
      branch = new Owner(host);
      const node = _toNode(_runWith(branch, null, () => render(k)));
      _insertBefore(node, end);
      if (_isConnected(end)) _flushMounts(branch);
    });
  });
  return frag;
}

/**
 * @internal — <fragment ref={ group }> … </fragment>: the children with no element round them, and one handle
 * to the elements at its top level (see _fragmentInstance).
 */
export function _fragment(render, ref) {
  const { start, end, frag } = _range('clarity:fragment');
  const node = _toNode(render());
  if (node) frag.insertBefore(node, end);
  if (ref) {
    const inst = _fragmentInstance(start, end);
    _ref(ref, inst);
    onDispose(() => { inst._stop(); _ref(ref, null); });
  }
  return frag;
}
const _FOCUSABLE = 'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),iframe,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]:not([tabindex="-1"])';
/**
 * A fragment's handle (as React's FragmentInstance): what is done to it is done to every element at the
 * fragment's top level, and to those that arrive there later.
 *   children · addEventListener / removeEventListener · dispatchEvent (from the parent) · focus() / focusLast()
 *   (the first or last thing inside that takes the focus) · blur() · observeUsing(observer) /
 *   unobserveUsing(observer) (IntersectionObserver, ResizeObserver…) · getClientRects() · getRootNode() ·
 *   compareDocumentPosition(node) · scrollIntoView(options)
 */
function _fragmentInstance(start, end) {
  const listeners = [], observers = new Set();
  let seen = new WeakSet(), watching = null;
  const kids = () => { const out = []; for (let n = start.nextSibling; n && n !== end; n = n.nextSibling) if (n.nodeType === 1) out.push(n); return out; };
  const capture = (o) => !!(o === true || (o && o.capture));
  const adopt = () => {
    for (const el of kids()) if (!seen.has(el)) {
      seen.add(el);
      for (const [t, f, o] of listeners) el.addEventListener(t, f, o);
      for (const ob of observers) ob.observe(el);
    }
  };
  const watch = () => {
    if (watching || typeof MutationObserver !== 'function' || !start.parentNode) return;
    watching = new MutationObserver(adopt);
    watching.observe(start.parentNode, { childList: true });
  };
  const inside = (el, last) => {
    const all = [...(el.matches(_FOCUSABLE) ? [el] : []), ...el.querySelectorAll(_FOCUSABLE)].filter((x) => !x.closest('[inert]') && !x.hidden);
    return last ? all[all.length - 1] : all[0];
  };
  const focusOn = (last, options) => {
    const list = last ? kids().reverse() : kids();
    for (const el of list) { const f = inside(el, last); if (f) { f.focus(options); return true; } }
    return false;
  };
  return {
    get children() { return kids(); },
    addEventListener(type, fn, options) {
      listeners.push([type, fn, options]);
      for (const el of kids()) { el.addEventListener(type, fn, options); seen.add(el); }
      watch();
    },
    removeEventListener(type, fn, options) {
      const i = listeners.findIndex(([t, f, o]) => t === type && f === fn && capture(o) === capture(options));
      if (i >= 0) listeners.splice(i, 1);
      for (const el of kids()) el.removeEventListener(type, fn, options);
    },
    dispatchEvent(event) { const p = start.parentNode; return p ? p.dispatchEvent(event) : false; },
    focus(options) { return focusOn(false, options); },
    focusLast(options) { return focusOn(true, options); },
    blur() { const a = typeof document !== 'undefined' && document.activeElement; if (a && kids().some((el) => el.contains(a))) a.blur(); },
    observeUsing(observer) { observers.add(observer); for (const el of kids()) { observer.observe(el); seen.add(el); } watch(); },
    unobserveUsing(observer) { observers.delete(observer); for (const el of kids()) observer.unobserve(el); },
    getClientRects() { return kids().flatMap((el) => [...el.getClientRects()]); },
    getRootNode(options) { return start.getRootNode(options); },
    compareDocumentPosition(node) {
      const k = kids();
      if (k.some((el) => el === node || el.contains(node))) return 16 | 4;      // contained by, following
      return start.compareDocumentPosition(node);
    },
    scrollIntoView(options) { const first = kids()[0]; if (first) first.scrollIntoView(options); },
    _stop() {
      if (watching) { watching.disconnect(); watching = null; }
      for (const ob of observers) for (const el of kids()) { try { ob.unobserve(el); } catch { /* gone */ } }
      for (const [t, f, o] of listeners) for (const el of kids()) el.removeEventListener(t, f, o);
      listeners.length = 0; observers.clear(); seen = new WeakSet();
    },
  };
}

/** @internal — <when test={…}> … <else> … </else> </when> */
export function _when(condFn, thenFn, elseFn) {
  return _keyed(() => !!condFn(), (ok) => (ok ? thenFn() : (elseFn ? elseFn() : null)), 'clarity:when');
}

/**
 * @internal — <list items={…} key="…">: keyed reconciliation.
 *
 * Rows are identified by key (default: the item itself). Existing rows are
 * reused and moved (minimal moves via longest increasing subsequence), new
 * rows are created in place, removed rows are disposed. Each row receives its
 * item and index as signals, so a row whose key is unchanged but whose item
 * object was replaced updates in place.
 */
export function _list(itemsFn, keyFn, renderRow, source, opts) {
  const { start, end, frag } = _range('clarity:list');
  const listOwner = new Owner(_owner);
  let tail = end;                   // rows go before this: the end of the range, or the lower spacer of a virtual list
  const v = opts && typeof opts.virtual === 'function' ? opts.virtual(opts) : null;   // (the compiler hands it _virtualState)
  let rows = [];              // current rows in DOM order
  let byKey = new Map();      // key → row[] (duplicates allowed)
  let epoch = _mutationEpoch; // in-place mutations seen at the last reconcile

  const rowFirst = (row) => row.start ?? row.node;
  const moveRow = (row, before) => {
    const parent = tail.parentNode;
    if (!parent) return;
    if (!row.start) { parent.insertBefore(row.node, before); return; }
    let n = row.start;
    while (n) {
      const next = n.nextSibling;
      parent.insertBefore(n, before);
      if (n === row.end) break;
      n = next;
    }
  };
  const removeRow = (row) => {
    row.owner.dispose();
    const parent = end.parentNode;
    if (!row.start) { row.node?.parentNode?.removeChild(row.node); return; }
    let n = row.start;
    while (n) {
      const next = n.nextSibling;
      n.parentNode?.removeChild(n);
      if (n === row.end) break;
      n = next;
    }
    void parent;
  };
  const createRow = (item, index, key) => {
    const row = { key, item: signal(item), index: signal(index), owner: new Owner(listOwner), pos: -1 };
    // `item.done = true` inside the row also tells the list's source state.
    if (source && source._type === 'signal') row.item._source = source;
    let node = _toNode(_runWith(row.owner, null, () => renderRow(row.item, row.index)));
    if (!node) node = document.createTextNode('');
    if (node.nodeType === 11) {
      row.start = document.createComment('row');
      row.end = document.createComment('/row');
      const f = document.createDocumentFragment();
      f.appendChild(row.start);
      f.appendChild(node);
      f.appendChild(row.end);
      row.frag = f;
    } else {
      row.node = node;
    }
    return row;
  };

  // Rows made a slice at a time inside a transition wait here, off the page, by key,
  // until the list is put together; a list changed again meanwhile reuses them.
  const spare = new Map();          // key → row[]
  let build = null;                 // the slice-by-slice making now running, or null
  let generation = 0;
  const takeSpare = (key) => { const b = spare.get(key); if (!b || !b.length) return null; const r = b.shift(); if (!b.length) spare.delete(key); return r; };
  // Rows taken off the page by a change made in place wait here, off the page, until the end of
  // this task: a key that comes back meanwhile gets its own row back, nodes and all. So
  // `rows[1] = rows[998]; rows[998] = a` (a moment with two rows of one key) moves two rows and
  // makes none. What is still here when the task ends is disposed.
  const parked = new Map();         // key → row[]
  let parkedFlush = false;
  const takeParked = (key) => { const b = parked.get(key); if (!b || !b.length) return null; const r = b.shift(); if (!b.length) parked.delete(key); return r; };
  const disposeParked = () => { for (const b of parked.values()) for (const r of b) { r.owner.dispose(); r.frag = null; } parked.clear(); };
  const park = (row) => {
    const f = document.createDocumentFragment();
    if (!row.start) { if (row.node) f.appendChild(row.node); }
    else { let n = row.start; while (n) { const next = n.nextSibling; f.appendChild(n); if (n === row.end) break; n = next; } }
    row.frag = f; row.pos = -1;
    const b = parked.get(row.key); if (b) b.push(row); else parked.set(row.key, [row]);
    if (!parkedFlush) { parkedFlush = true; queueMicrotask(() => { parkedFlush = false; disposeParked(); }); }
  };
  (listOwner.disposers ??= []).push(disposeParked);
  const dropSpares = () => { for (const b of spare.values()) for (const r of b) r.owner.dispose(); spare.clear(); };
  const endBuild = () => { if (build) { build = null; _slow.work(-1); } };
  (listOwner.disposers ??= []).push(() => { generation++; endBuild(); spare.clear(); });
  const keysOf = (items, offset = 0) => items.map((item, i) => (keyFn ? keyFn(item, offset + i) : item));
  // How many rows of `items` neither the page nor the spare ones have.
  const missing = (keys) => {
    const have = new Map();
    for (const [k, b] of byKey) have.set(k, b.length);
    for (const [k, b] of spare) have.set(k, (have.get(k) || 0) + b.length);
    let n = 0;
    for (const k of keys) { const c = have.get(k) || 0; if (c > 0) have.set(k, c - 1); else n++; }
    return n;
  };
  const startBuild = (items, keys, gen, offset, total) => {
    const S = _slow;
    if (!build) S.work(1);
    const b = build = { gen, i: 0 };
    const have = new Map();
    for (const [k, rs] of byKey) have.set(k, rs.length);
    for (const [k, rs] of spare) have.set(k, (have.get(k) || 0) + rs.length);
    const step = () => {
      if (build !== b || listOwner.disposed) return;
      const until = S.now() + transitionSlice.ms;
      while (b.i < items.length) {
        const k = keys[b.i];
        const c = have.get(k) || 0;
        if (c > 0) have.set(k, c - 1);
        else {
          const row = createRow(items[b.i], offset + b.i, k);
          const sb = spare.get(k); if (sb) sb.push(row); else spare.set(k, [row]);
        }
        b.i++;
        if (S.now() >= until) break;
      }
      if (_trace) _trace(3, until - transitionSlice.ms);
      if (b.i < items.length) { S.post(step); return; }
      // Everything is made: put the list together now, as one change of the page.
      build = null;
      try { _urgent(() => batch(() => reconcile(items, keys, offset, total))); }
      finally { S.work(-1); }
    };
    S.post(step);
  };

  const reconcile = (items, keys, offset = 0, total = items.length) => {
    const t0 = _trace && performance.now(), had = rows.length;
    {
      rows.forEach((r, i) => { r.pos = i; });
      // Something was mutated in place since the last pass: a reused row whose
      // item is the same object must still refresh its bindings.
      const mutated = epoch !== _mutationEpoch;
      const next = new Array(items.length);
      const created = [], revived = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const key = keys[i];
        const bucket = byKey.get(key);
        let row = bucket && bucket.length ? bucket.shift() : null;
        if (row) {
          if (mutated && Object.is(row.item.peek(), item)) row.item._notifyQuiet();
          else row.item.set(item);
          row.index.set(offset + i);
        } else if ((row = takeSpare(key))) {
          if (!Object.is(row.item.peek(), item)) row.item.set(item); else if (mutated) row.item._notifyQuiet();
          row.index.set(offset + i);
          created.push(row);
        } else if ((row = takeParked(key))) {
          if (!Object.is(row.item.peek(), item)) row.item.set(item); else if (mutated) row.item._notifyQuiet();
          row.index.set(offset + i);
          revived.push(row);
        } else {
          row = createRow(item, offset + i, key);
          created.push(row);
        }
        next[i] = row;
      }
      // Remove rows that are gone (after a change in place: park them till the task ends), and spare ones this list did not need
      for (const bucket of byKey.values()) for (const row of bucket) { if (mutated) park(row); else removeRow(row); }
      dropSpares();

      // Reorder with minimal moves: rows on the LIS of old positions stay put.
      // (A row made in this pass, or taken from the spare ones, has no old position.)
      const oldPos = next.map(r => (r.pos >= 0 ? r.pos : -1));
      const keep = _lisFlags(oldPos);
      let before = tail;
      for (let i = next.length - 1; i >= 0; i--) {
        const row = next[i];
        if (row.frag) { tail.parentNode?.insertBefore(row.frag, before); row.frag = null; }
        else if (!keep[i]) moveRow(row, before);
        before = rowFirst(row);
      }
      if (v) v.placed(next, offset, total);

      rows = next;
      for (const r of created) r.pos = 0;   // on the page now (the next pass numbers them)
      for (const r of revived) r.pos = 0;
      epoch = _mutationEpoch;
      byKey = new Map();
      for (const row of rows) {
        const b = byKey.get(row.key);
        if (b) b.push(row); else byKey.set(row.key, [row]);
      }
      if (created.length && _isConnected(end)) for (const r of created) _flushMounts(r.owner);
      if (_trace && (created.length || had + created.length !== rows.length)) _trace(4, t0, created.length + ' made, ' + (had + created.length - rows.length) + ' gone');
    }
  };

  effect(() => {
    let items = itemsFn();
    if (items == null) items = [];
    else if (!Array.isArray(items)) items = typeof items[Symbol.iterator] === 'function' ? Array.from(items) : [];
    // A virtual list draws only the rows in view (and a few either side): the window it is told.
    const total = items.length;
    let offset = 0;
    let keys = null;
    if (v) {
      if (v.items !== items) { v.items = items; v.keys = untrack(() => keysOf(items)); }
      const [a, b] = v.window(total);
      offset = a;
      keys = v.keys.slice(a, b);
      items = items.slice(a, b);
    }
    untrack(() => {
      const gen = ++generation;
      if (!keys) keys = keysOf(items, offset);
      // Inside a transition, a list that has many rows to make makes them a slice at a time.
      if (_slow && _slow.running && missing(keys) >= _LIST_SLICE_MIN) { startBuild(items, keys, gen, offset, total); return; }
      endBuild();
      reconcile(items, keys, offset, total);
    });
  });
  if (v) {
    v.owner = listOwner;
    v.rows = () => rows;
    v.start = start; v.end = end;
    v.setTail = (t) => { tail = t; };
    start.__clarityVirtual = v;
    _onMount(() => v.mount());
  }
  return frag;
}
/** A list changed inside a transition makes its rows a slice at a time once it has at least this many to make. */
const _LIST_SLICE_MIN = 16;

// ─── Virtual lists ───────────────────────────────────────────────────────────
// <list items={…} virtual> draws only the rows in view and a few either side
// (overscan); a spacer above and one below stand for the rest, so the scroll
// bar is the whole list's. Rows of one height can say it (rowHeight); otherwise
// each drawn row is measured and the rest are guessed at the average. The view
// is the nearest scrolling ancestor (overflow auto or scroll), else the window.
// A row with the focus in it is kept while it is near. Each row's element is
// told its place in the whole list (aria-setsize, aria-posinset).
/** @internal — the compiler hands this to _list for <list virtual> */
export function _virtualState(opts) {
  const fixed = Number(opts.rowHeight) > 0 ? Number(opts.rowHeight) : 0;
  const overscan = Number.isFinite(Number(opts.overscan)) ? Math.max(0, Number(opts.overscan)) : 6;
  const first = Math.max(1, Math.ceil(Number(opts.initial) || (fixed ? 800 / fixed : 30)));
  const range = signal([0, first]);
  const heights = new Map();
  const st = { items: null, keys: [], owner: null, rows: null, start: null, end: null, setTail: null };
  let est = fixed || 32, measuredSum = 0, measuredN = 0;
  let top = null, bottom = null, view = null, raf = 0, focusKey, off = null, mounted = false;
  const now = () => range.peek();
  st.window = (total) => {
    let [a, b] = range.get();
    const span = Math.max(1, b - a);
    if (a >= total) { a = Math.max(0, total - span); b = total; }
    return [Math.max(0, a), Math.min(total, Math.max(b, a))];
  };
  const rootOf = (row) => {
    if (row.node) return row.node.nodeType === 1 ? row.node : null;
    for (let n = row.start && row.start.nextSibling; n && n !== row.end; n = n.nextSibling) if (n.nodeType === 1) return n;
    return null;
  };
  const heightOf = (row) => {
    if (row.node) return row.node.nodeType === 1 ? row.node.getBoundingClientRect().height : 0;
    let h = 0;
    for (let n = row.start && row.start.nextSibling; n && n !== row.end; n = n.nextSibling) if (n.nodeType === 1) h += n.getBoundingClientRect().height;
    return h;
  };
  const offsets = () => {
    const keys = st.keys, n = keys.length;
    if (!off || off.length !== n + 1) off = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) off[i + 1] = off[i] + (fixed || (heights.has(keys[i]) ? heights.get(keys[i]) : est));
    return off;
  };
  const at = (o, y) => { let lo = 0, hi = o.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (o[mid] <= y) lo = mid; else hi = mid - 1; } return lo; };
  const spacers = (a, b) => {
    if (!top) return;
    const o = offsets(), n = st.keys.length;
    const set = (el, px) => { const t = el.firstChild && el.firstChild.nodeType === 1 ? el.firstChild : el; t.style.height = Math.max(0, px) + 'px'; };
    set(top, o[Math.min(a, n)]);
    set(bottom, o[n] - o[Math.min(b, n)]);
  };
  const update = () => {
    raf = 0;
    if (!top || !top.isConnected || (st.owner && st.owner.disposed)) return;
    if (!fixed) for (const row of st.rows()) {
      const h = heightOf(row);
      if (h > 0) { const old = heights.get(row.key); if (old !== h) { if (old === undefined) { measuredSum += h; measuredN++; } else measuredSum += h - old; heights.set(row.key, h); } }
    }
    if (!fixed && measuredN) est = measuredSum / measuredN;
    const o = offsets(), n = st.keys.length;
    const tr = top.getBoundingClientRect();
    let viewTop, viewH;
    if (view) { const r = view.getBoundingClientRect(); viewTop = r.top - tr.top; viewH = view.clientHeight || r.height; }
    else { viewTop = -tr.top; viewH = window.innerHeight || document.documentElement.clientHeight || 0; }
    if (!(viewH > 0)) viewH = est * first;
    let a = Math.max(0, at(o, Math.max(0, viewTop)) - overscan);
    let b = Math.min(n, at(o, Math.max(0, viewTop + viewH)) + 1 + overscan);
    if (focusKey !== undefined) {
      const fi = st.keys.indexOf(focusKey);
      if (fi >= 0 && fi < a && a - fi <= 64) a = fi;
      else if (fi >= b && fi - b < 64) b = fi + 1;
    }
    const [pa, pb] = now();
    if (a !== pa || b !== pb) _urgent(() => range.set([a, b]));
    else spacers(a, b);
  };
  const later = () => { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(update); };
  st.placed = (next, offset, total) => {
    for (let i = 0; i < next.length; i++) {
      const el = rootOf(next[i]);
      if (el) { el.setAttribute('aria-setsize', String(total)); el.setAttribute('aria-posinset', String(offset + i + 1)); }
    }
    if (mounted) { spacers(offset, offset + next.length); later(); }
  };
  st.mount = () => {
    const parent = st.start && st.start.parentNode;
    if (mounted || !parent || parent.nodeType !== 1) return;
    mounted = true;
    const tag = /^(UL|OL)$/.test(parent.tagName) ? 'li' : /^(TBODY|THEAD|TFOOT|TABLE)$/.test(parent.tagName) ? 'tr' : 'div';
    const spacer = () => {
      const el = document.createElement(tag);
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('data-clarity-spacer', '');
      el.style.cssText = tag === 'tr' ? 'border:0;padding:0' : 'display:block;margin:0;padding:0;border:0;list-style:none;overflow-anchor:none';
      if (tag === 'tr') { const td = document.createElement('td'); td.colSpan = 1000; td.style.cssText = 'padding:0;border:0'; el.appendChild(td); }
      return el;
    };
    top = spacer(); bottom = spacer();
    parent.insertBefore(top, st.start.nextSibling);
    parent.insertBefore(bottom, st.end);
    st.setTail(bottom);
    for (let p = parent; p && p.nodeType === 1 && p !== document.body && p !== document.documentElement; p = p.parentNode) {
      const cs = typeof getComputedStyle === 'function' ? getComputedStyle(p) : null;
      if (cs && /(auto|scroll|overlay)/.test(cs.overflowY || cs.overflow || '')) { view = p; break; }
    }
    const target = view || window;
    const onScroll = () => later();
    const onFocus = (e) => {
      const rows = st.rows();
      for (const row of rows) { const el = rootOf(row); if (el && el.contains(e.target)) { focusKey = row.key; return; } }
    };
    const onBlur = (e) => { if (!e.relatedTarget || !parent.contains(e.relatedTarget)) focusKey = undefined; };
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    parent.addEventListener('focusin', onFocus);
    parent.addEventListener('focusout', onBlur);
    let ro = null;
    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(onScroll); ro.observe(view || document.documentElement); }
    (st.owner.disposers ??= []).push(() => {
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      parent.removeEventListener('focusin', onFocus);
      parent.removeEventListener('focusout', onBlur);
      if (ro) ro.disconnect();
      if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      top?.remove(); bottom?.remove();
    });
    const [a, b] = now();
    spacers(a, b);
    update();
  };
  /** @internal — for tests and devtools: measure and pick the window now. */
  st.update = () => update();
  return st;
}

/** Longest increasing subsequence over non-negative entries → membership flags. */
function _lisFlags(arr) {
  const n = arr.length;
  const flags = new Array(n).fill(false);
  const tails = [];   // indices into arr
  const prev = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const v = arr[i];
    if (v < 0) continue;
    let lo = 0, hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[tails[mid]] < v) lo = mid + 1; else hi = mid;
    }
    if (lo > 0) prev[i] = tails[lo - 1];
    tails[lo] = i;
  }
  let k = tails.length ? tails[tails.length - 1] : -1;
  while (k >= 0) { flags[k] = true; k = prev[k]; }
  return flags;
}

/**
 * @internal — dynamic child `{ expr }`. Strings/numbers render as a text node
 * (updated in place); Nodes and arrays are inserted; null/undefined render
 * nothing.
 */
export function _child(valueOrFn) {
  if (typeof valueOrFn !== 'function') return _toNode(valueOrFn) ?? document.createTextNode('');
  let text = null;   // our own text node while the value is primitive
  let nodes = null;  // nodes currently rendered (never empty — '' text as placeholder)
  const swap = (next) => {
    if (!nodes) { nodes = next; return; }
    const anchor = nodes[0];
    const parent = anchor.parentNode;
    if (parent) {
      const keep = new Set(next);
      for (const n of next) parent.insertBefore(n, anchor);
      for (const n of nodes) if (!keep.has(n) && n.parentNode === parent) parent.removeChild(n);
    }
    nodes = next;
  };
  effect(() => {
    const v = valueOrFn();
    if (v === null || v === undefined || typeof v !== 'object') {
      const s = v === null || v === undefined ? '' : String(v);
      if (text && nodes && nodes.length === 1 && nodes[0] === text) {
        if (text.data !== s) text.data = s;
        return;
      }
      text = document.createTextNode(s);
      swap([text]);
      return;
    }
    const n = _toNode(v);
    let next = n ? (n.nodeType === 11 ? [...n.childNodes] : [n]) : [];
    if (next.length === 0) next = [document.createTextNode('')];
    text = null;
    swap(next);
  });
  if (nodes.length === 1) return nodes[0];
  const frag = document.createDocumentFragment();
  for (const n of nodes) frag.appendChild(n);
  return frag;
}

/** @internal — <catch fallback={…}>: error boundary for render + reactive updates. */
export function _catch(render, fallback) {
  const { start, end, frag } = _range('clarity:catch');
  const host = _owner;
  let branch = null;
  let failed = false;
  const showFallback = (err) => {
    if (failed) return;
    failed = true;
    if (typeof console !== 'undefined') console.error('[Clarity] <catch> boundary caught:', err);
    if (branch) { branch.dispose(); branch = null; }
    _clearRange(start, end);
    const fbOwner = new Owner(host);
    let node;
    try { node = _toNode(_runWith(fbOwner, null, () => fallback(err))); }
    catch (e) { node = document.createTextNode('[render error]'); void e; }
    if (node) {
      if (end.parentNode) _insertBefore(node, end);
      else frag.insertBefore(node, end);
    }
  };
  branch = new Owner(host);
  branch.onError = showFallback;
  try {
    const node = _toNode(_runWith(branch, null, render));
    if (!failed && node) frag.insertBefore(node, end);
  } catch (err) {
    showFallback(err);
  }
  return frag;
}

/** @internal — <Provider ctx={C} value={v}>: context visible to the whole subtree, including later re-renders. */
export function _provide(ctx, value, render) {
  const owner = new Owner(_owner);
  owner.ctx = Object.create(owner.ctx ?? null);
  if (ctx && ctx.id) owner.ctx[ctx.id] = value;
  return _toNode(_runWith(owner, null, render)) ?? document.createTextNode('');
}

/** @internal — <portal target="…">: render children into another element. */
export function _portal(target, render) {
  const anchor = document.createComment('clarity:portal');
  const owner = new Owner(_owner);
  const node = _toNode(_runWith(owner, null, render));
  const nodes = node ? (node.nodeType === 11 ? [...node.childNodes] : [node]) : [];
  const dest = typeof target === 'string'
    ? (document.querySelector?.(target) ?? document.body)
    : (target ?? document.body);
  for (const n of nodes) dest?.appendChild(n);
  (owner.disposers ??= []).push(() => { for (const n of nodes) n.parentNode?.removeChild(n); });
  return anchor;
}

/** @internal — <Suspense>: show fallback while lazy() children load. */
/**
 * @internal — <activity mode={ … }>: its children are made once and kept, with their state. Hidden
 * (mode 'hidden', or false), they are not shown (display: none, inert, focus moved out) and their
 * updates wait: what changes meanwhile is drawn once, when they are shown again. (1.11)
 */
export function _activity(modeFn, render) {
  const host = document.createElement('div');
  host.setAttribute('data-clarity-activity', '');
  host.style.display = 'contents';
  const owner = new Owner(_owner);
  owner.activity = { hidden: false, deferred: new Set(), listeners: new Set() };
  const content = _toNode(_runWith(owner, null, render));
  if (content) host.appendChild(content);
  owner.disposers = owner.disposers || [];
  owner.disposers.push(() => { if (owner.activity.hidden) _hiddenScopes--; owner.activity.hidden = false; owner.activity.deferred.clear(); });
  effect(() => {
    const m = modeFn();
    const hidden = m === 'hidden' || m === false;
    const a = owner.activity;
    if (hidden === a.hidden) return;
    a.hidden = hidden;
    _hiddenScopes += hidden ? 1 : -1;
    host.style.display = hidden ? 'none' : 'contents';
    if (hidden) {
      host.setAttribute('inert', '');
      host.setAttribute('aria-hidden', 'true');
      const focused = typeof document !== 'undefined' ? document.activeElement : null;
      if (focused && host.contains(focused) && typeof focused.blur === 'function') focused.blur();
    } else {
      host.removeAttribute('inert');
      host.removeAttribute('aria-hidden');
      const waiting = [...a.deferred];
      a.deferred.clear();
      for (const eff of waiting) {
        if (eff.disposed) continue;
        const still = _hiddenAncestor(eff);
        if (still) still.activity.deferred.add(eff); else _queue.add(eff);
      }
    }
    for (const fn of [...a.listeners]) { try { untrack(() => fn(!hidden)); } catch (e) { console.error('[Clarity onActivity]', e); } }
  });
  return host;
}

/**
 * Be told when the <activity> this component is in is shown or hidden: fn(true) when it shows, fn(false)
 * when it hides (and at the start, when it starts hidden) — at once, not when updates resume. For what updates do not cover: a video to pause, a
 * game loop to hold. Outside any <activity> it is never called. Returns a function that stops it.
 */
export function onActivity(fn) {
  let o = _owner;
  while (o && !o.activity) o = o.parent;
  if (!o) return () => {};
  const scope = o.activity;
  scope.listeners.add(fn);
  const stop = () => scope.listeners.delete(fn);
  if (_owner) (_owner.disposers ??= []).push(stop);
  return stop;
}

export function _suspense(render, fallback) {
  const { start, end, frag } = _range('clarity:suspense');
  const ctx = { _pending: [] };
  const owner = new Owner(_owner);
  _pushSuspense(ctx);
  let content;
  try { content = _toNode(_runWith(owner, null, render)); }
  finally { _popSuspense(); }
  if (ctx._pending.length === 0) {
    if (content) frag.insertBefore(content, end);
    return frag;
  }
  // Hold content in a hidden wrapper (lazy placeholders need a parent to swap in).
  const wrap = document.createElement('div');
  wrap.style.display = 'none';
  if (content) wrap.appendChild(content);
  frag.insertBefore(wrap, end);
  const fbNode = _toNode(_runWith(new Owner(owner), null, fallback));
  if (fbNode) frag.insertBefore(fbNode, wrap);
  const fbNodes = fbNode ? (fbNode.nodeType === 11 ? [...fbNode.childNodes] : [fbNode]) : [];
  Promise.all(ctx._pending).then(() => setTimeout(() => {
    if (owner.disposed) return;
    for (const n of fbNodes) n.parentNode?.removeChild(n);
    const parent = wrap.parentNode;
    if (parent) {
      while (wrap.firstChild) parent.insertBefore(wrap.firstChild, wrap);
      parent.removeChild(wrap);
    }
  }, 0));
  void start;
  return frag;
}

/** @internal — ref={target}: signal → set, function → call, { current } → assign. */
export function _ref(target, el) {
  if (typeof target === 'function') target(el);
  else if (target && typeof target.set === 'function' && (target._type === 'signal')) target.set(el);
  else if (target && typeof target === 'object' && 'current' in target) target.current = el;
}

/**
 * @internal — set/remove an attribute from a dynamic value.
 * `true` writes the attribute and `false` takes it away, except where the attribute itself says
 * "true" or "false": an ARIA state (`aria-pressed={ on }` is aria-pressed="true" or ="false"; an
 * empty or missing one means something else to a screen reader), `draggable`, `spellcheck` and
 * `contenteditable`. `null` and `undefined` take any attribute away.
 */
export function _attr(el, name, value) {
  if (typeof value === 'boolean' && (name.startsWith('aria-') || name === 'draggable' || name === 'spellcheck' || name === 'contenteditable')) value = String(value);
  if (value === null || value === undefined || value === false) {
    if (name.startsWith('xlink:')) el.removeAttributeNS?.(_XLINK_NS, name.slice(6));
    else el.removeAttribute(name);
    return;
  }
  const v = value === true ? '' : _safeAttrValue(name, String(value));
  if (name.startsWith('xlink:') && el.setAttributeNS) el.setAttributeNS(_XLINK_NS, name, v);
  else el.setAttribute(name, v);
}

/** @internal — DOM property (value / checked / selected / …). */
export function _prop(el, name, value) {
  if (name === 'value') {
    const v = value === null || value === undefined ? '' : String(value);
    if (el.value !== v) el.value = v;
  } else {
    el[name] = !!value;
  }
}

/** Normalise a class value: string | array | { name: bool }. */
function _classString(v) {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(_classString).filter(Boolean).join(' ');
  if (typeof v === 'object') return Object.keys(v).filter(k => v[k]).join(' ');
  return String(v);
}

/** @internal — class={…} (keeps the scoped-CSS class when given). */
export function _class(el, value, extra) {
  const cls = [_classString(value), extra].filter(Boolean).join(' ');
  if (el.namespaceURI === _SVG_NS || typeof el.className !== 'string') el.setAttribute('class', cls);
  else if (el.className !== cls) el.className = cls;
}

/** @internal — style={…}: string or object ({ color: 'red', fontSize: '2px', '--x': 1 }). */
export function _style(el, value) {
  if (value === null || value === undefined || value === false) { el.removeAttribute('style'); return; }
  if (typeof value === 'string') { if (el.style && 'cssText' in el.style) el.style.cssText = value; else el.setAttribute('style', value); return; }   // csp-ok: the CSSOM (an attribute only where there is none)
  if (typeof value === 'object') {
    el.style.cssText = '';
    for (const [k, v] of Object.entries(value)) {
      if (v === null || v === undefined || v === false) continue;
      const prop = k.startsWith('--') ? k : k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
      if (typeof el.style.setProperty === 'function') el.style.setProperty(prop, String(v));
      else el.style[k] = v;
    }
  }
}

/**
 * @internal — {...obj} on an element (several: an array, the later wins). A value that is a signal is read
 * here, inside the caller's effect, so it stays live. `own`: the element's own class and style, which are
 * merged with the spread's, not replaced by them, and `keep`, the attributes the element writes after the
 * spread (those win over it). `onClick`-style functions become listeners; `ref` is bound.
 */
export function _spread(el, obj, own) {
  const classes = [], styles = [], given = {}, keep = own?.keep;
  if (own && 'class' in own) classes.push(own.class);
  if (own && 'style' in own) styles.push(own.style);
  for (const o of Array.isArray(obj) ? obj : [obj]) {
    if (!o || typeof o !== 'object') continue;
    for (const k of Object.keys(o)) {
      if (k === 'children') continue;
      if (k === 'class' || k === 'className') classes.push(_read(o[k]));
      else if (k === 'style') styles.push(_read(o[k]));
      else if (!keep || !keep.includes(k)) given[k] = o[k];
    }
  }
  let on = null;
  for (const k of Object.keys(given)) {
    const raw = given[k];
    if (k === 'ref') { _ref(raw, el); continue; }
    if (typeof raw === 'function' && !isReactive(raw)) { if (/^on[A-Z]/.test(k)) (on ??= new Map()).set(k.slice(2).toLowerCase(), raw); continue; }
    const v = _read(raw);
    if (_SPREAD_PROPS.has(k)) _prop(el, k, v);
    else _attr(el, k, v);
  }
  // Listeners: this runs again whenever a live value changes, so one that is already on stays as it is
  // and one that was replaced is taken off.
  const had = _spreadOn.get(el);
  if (had) for (const [type, fn] of had) if (on?.get(type) !== fn) el.removeEventListener?.(type, fn);
  if (on) for (const [type, fn] of on) if (had?.get(type) !== fn) el.addEventListener(type, fn);
  if (on) _spreadOn.set(el, on); else if (had) _spreadOn.delete(el);
  if (classes.length) _class(el, classes);
  if (styles.length === 1) _style(el, styles[0]);
  else if (styles.length) _style(el, styles.map(_styleText).filter(Boolean).join(';'));
}
const _SPREAD_PROPS = new Set(['value', 'checked', 'selected', 'indeterminate', 'muted']);
const _spreadOn = new WeakMap();
/** A style value (a string, or an object as style={…} takes) as CSS text. */
function _styleText(v) {
  if (v === null || v === undefined || v === false) return '';
  if (typeof v === 'string') return v.trim().replace(/;$/, '');
  return Object.entries(v).filter(([, x]) => x !== null && x !== undefined && x !== false).map(([k, x]) => `${k.startsWith('--') ? k : k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}:${x}`).join(';');
}
