/**
 * Clarity.js — animation on the shared clock
 *
 * Values that move to where they are sent, elements that move with them, steps put in order,
 * a list that slides into its new order, and things dragged with the pointer. Everything runs
 * on the frame clock of `game-loop`, so `clock.pause()` holds every animation and
 * `clock.step(1 / 60)` moves them one frame: a test, a replay and an agent see the same frames.
 * While the reader asks for less motion (`motion.js`), values go where they are sent at once.
 *
 *   import { tweened, spring, animate, timeline, flip, draggable, stagger, ease } from '@ozsarman/clarityjs/animate'
 *
 *   const width = tweened(0, { duration: 0.6, ease: ease.outCubic })
 *   width.set(80)                          // moves there over 0.6 s; width() reads it (reactive)
 *   const pos = spring([0, 0], { stiffness: 170, damping: 22 })
 *   pos.set([120, 40])                     // overshoots a little and settles; keeps its speed when sent again
 *
 *   animate(card, { x: 0, opacity: 1 }, { duration: 0.3, delay: stagger(0.05)(i) })
 *   timeline().add(width, 100, { duration: 0.4 }).add(pos, [0, 80], { at: '<' }).play()
 *   flip(list, () => { items = shuffle(items) })      // the rows slide from where they were
 *   draggable(handle, { bounds: box, inertia: true, onEnd: ({ x, y }) => … })
 *
 * What can move: numbers, arrays and objects of numbers, colours ('#e07a5f', 'rgb(…)'), and
 * strings whose numbers change and nothing else ('12px', 'rotate(30deg)').
 *
 * Author: Özdemir Şarman
 */

import { signal, getOwner, onDispose } from './runtime.js';
import { frame } from './game-loop.js';
import { reducedMotion } from './motion.js';

// ── easing ──────────────────────────────────────────────────────────────────────
const PI = Math.PI;
const bounceOut = (t) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};
/** A CSS cubic-bezier(x1, y1, x2, y2) as a function of t (0 … 1). */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-7) break; if (Math.abs(d) < 1e-6) break; t -= e / d; }
    if (Math.abs(X(t) - x) > 1e-5) { let lo = 0, hi = 1; t = x; for (let i = 0; i < 40; i++) { if (X(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
    return Y(t);
  };
}
/** Ways for a value to cover its distance, t (0 … 1) → how far along (0 … 1, a little beyond for back and elastic). */
export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t, outQuad: (t) => t * (2 - t), inOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  inCubic: (t) => t * t * t, outCubic: (t) => 1 - (1 - t) ** 3, inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  inQuart: (t) => t ** 4, outQuart: (t) => 1 - (1 - t) ** 4, inOutQuart: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
  inExpo: (t) => (t === 0 ? 0 : 2 ** (10 * t - 10)), outExpo: (t) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)),
  inSine: (t) => 1 - Math.cos((t * PI) / 2), outSine: (t) => Math.sin((t * PI) / 2), inOutSine: (t) => -(Math.cos(PI * t) - 1) / 2,
  inBack: (t) => 2.70158 * t * t * t - 1.70158 * t * t, outBack: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  outElastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * PI) / 3)) + 1),
  outBounce: bounceOut, inBounce: (t) => 1 - bounceOut(1 - t),
  /** The browser's own `ease`. */
  css: cubicBezier(0.25, 0.1, 0.25, 1),
  cubicBezier,
};
const easeOf = (e) => (typeof e === 'function' ? e : (typeof e === 'string' && typeof ease[e] === 'function' && e !== 'cubicBezier' ? ease[e] : ease.outCubic));

// ── what can move: a value ↔ a list of numbers ─────────────────────────────────────
const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB = /^rgba?\(\s*([^)]+)\)$/i;
function colour(s) {
  let m = HEX.exec(s);
  if (m) {
    let h = m[1]; if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1);
  }
  m = RGB.exec(s);
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); if (p.length >= 3 && p.every(Number.isFinite)) return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
  return null;
}
const hex2 = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
/** A value as numbers, and how to make one of its kind from numbers again. */
function shapeOf(v) {
  if (typeof v === 'number') return { n: 1, read: (x) => [x], make: (a) => a[0] };
  if (Array.isArray(v)) {
    if (v.every((x) => typeof x === 'number')) return { n: v.length, read: (x) => x, make: (a) => a.slice() };
    const parts = v.map(shapeOf), n = parts.reduce((k, p) => k + p.n, 0);
    return { n, read: (x) => x.flatMap((e, i) => parts[i].read(e)), make: (a) => { let k = 0; return parts.map((p) => { const out = p.make(a.slice(k, k + p.n)); k += p.n; return out; }); } };
  }
  if (typeof v === 'string') {
    const c = colour(v.trim());
    if (c) { const hex = v.trim().startsWith('#'); return { n: 4, read: (x) => colour(String(x).trim()) ?? c, make: (a) => (hex && a[3] >= 0.999 ? '#' + hex2(a[0]) + hex2(a[1]) + hex2(a[2]) : `rgba(${Math.round(a[0])}, ${Math.round(a[1])}, ${Math.round(a[2])}, ${Math.round(a[3] * 1000) / 1000})`) }; }
    const gaps = v.split(NUM), nums = (v.match(NUM) || []).length;
    return { n: nums, read: (x) => (String(x).match(NUM) || []).map(Number), make: (a) => gaps.reduce((s, g, i) => s + g + (i < a.length ? String(Math.round(a[i] * 1e4) / 1e4) : ''), '') };
  }
  if (v && typeof v === 'object') {
    const keys = Object.keys(v).sort(), parts = keys.map((k) => shapeOf(v[k])), n = parts.reduce((k, p) => k + p.n, 0);
    return { n, read: (x) => keys.flatMap((k, i) => parts[i].read(x[k])), make: (a) => { let i = 0; const o = {}; keys.forEach((k, j) => { o[k] = parts[j].make(a.slice(i, i + parts[j].n)); i += parts[j].n; }); return o; } };
  }
  throw new TypeError('[clarity animate] cannot move a value of this kind: ' + String(v));
}
/** Where a value is when it is t of the way from a to b (t may go beyond 0 … 1, for back and elastic). */
export function mix(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  const s = shapeOf(b), A = s.read(a), B = s.read(b);
  if (A.length !== B.length) return t < 1 ? a : b;
  return s.make(B.map((v, i) => A[i] + (v - A[i]) * t));
}

// ── a value that moves ──────────────────────────────────────────────────────────
/**
 * A reactive value read by calling it.
 * @template T
 * @typedef {(() => T) & { get(): T, peek(): T, subscribe(fn: (value: T) => void): () => void }} Readable
 */
/**
 * A value that moves when it is sent somewhere.
 * @template T
 * @typedef {Readable<T> & { set(target: T, options?: object): Promise<boolean>, snap(value: T): void, readonly target: T, readonly moving: boolean }} Moving
 */
const number = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
/** A reactive value read by calling it: value() in markup, value.get(), value.peek(). */
function readable(sig, extra) {
  const r = () => sig.get();
  r.get = () => sig.get(); r.peek = () => sig.peek(); r.subscribe = (fn) => sig.subscribe(fn); r._type = 'computed';
  return Object.defineProperties(r, Object.getOwnPropertyDescriptors(extra));     // getters stay getters
}
// runs `step(dt)` every frame until it says it is done; stopped with the component that made the value
function mover(owner) {
  let stop = null, alive = true;
  if (owner) onDispose(() => { alive = false; stop?.(); stop = null; });
  return {
    run(step) { if (!alive) return; if (!stop) stop = frame((dt) => { if (step(dt) === false) { stop?.(); stop = null; } }, { own: false }); },
    halt() { stop?.(); stop = null; },
    get running() { return !!stop; },
  };
}

/**
 * A value that moves to where it is sent, over a time and along an ease.
 * → value() (reactive), value.set(target, { duration, ease, delay }) → a promise kept when it
 * gets there (false when it was sent elsewhere first), value.snap(v) (there at once),
 * value.target, value.moving.
 *
 * @param {*} initial
 * @param {{ duration?: number, ease?: string | ((t: number) => number), delay?: number, always?: boolean }} [options]
 *   duration in seconds (0.4) · always: move even when the reader asks for less motion
 * @returns {Moving<any>}
 */
export function tweened(initial, options = {}) {
  const sig = signal(initial), m = mover(getOwner());
  let from = initial, to = initial, t = 1, dur = 0, wait = 0, curve = easeOf(options.ease), done = null;
  const settle = (ok) => { const d = done; done = null; d?.(ok); };
  const step = (dt) => {
    if (wait > 0) { wait -= dt; if (wait > 0) return true; dt = -wait; wait = 0; }
    t = dur > 0 ? Math.min(1, t + dt / dur) : 1;
    sig.set(t >= 1 ? to : mix(from, to, curve(t)));
    if (t >= 1) { settle(true); return false; }
    return true;
  };
  const api = {
    set(target, opts = {}) {
      const o = { ...options, ...opts };
      settle(false);
      to = target; from = sig.peek(); curve = easeOf(o.ease);
      dur = reducedMotion.peek() && !o.always ? 0 : Math.max(0, number(o.duration, 0.4));
      wait = dur > 0 ? Math.max(0, number(o.delay, 0)) : 0;
      if (dur === 0) { m.halt(); t = 1; sig.set(target); return Promise.resolve(true); }
      t = 0;
      const p = new Promise((r) => { done = r; });
      m.run(step);
      return p;
    },
    snap(v) { settle(false); m.halt(); t = 1; from = to = v; sig.set(v); },
    get target() { return to; },
    get moving() { return m.running; },
  };
  return readable(sig, api);
}

/**
 * A value that moves like a weight on a spring: it keeps its speed when sent somewhere new, may
 * swing past and settles. Stepped in fixed slices of a 240th of a second, so it moves the same
 * at any frame rate. → value(), value.set(target) → a promise kept when it settles, value.snap(v),
 * value.velocity, value.target, value.moving.
 *
 * @param {*} initial
 * @param {{ stiffness?: number, damping?: number, mass?: number, precision?: number, always?: boolean }} [options]
 *   stiffness (170) pulls, damping (26) slows: below 2·√(stiffness·mass) it swings past
 * @returns {Moving<any> & { readonly velocity: number | number[] }}
 */
export function spring(initial, options = {}) {
  const sig = signal(initial), m = mover(getOwner()), shape = shapeOf(initial);
  let k = number(options.stiffness, 170), c = number(options.damping, 26), mass = Math.max(1e-3, number(options.mass, 1)), eps = number(options.precision, 0.001);
  let x = shape.read(initial).slice(), v = x.map(() => 0), goal = x.slice(), to = initial, done = null, carry = 0;
  const H = 1 / 240;
  const settle = (ok) => { const d = done; done = null; d?.(ok); };
  const step = (dt) => {
    carry += Math.min(dt, 0.1);
    while (carry >= H) {
      carry -= H;
      for (let i = 0; i < x.length; i++) { const a = (-k * (x[i] - goal[i]) - c * v[i]) / mass; v[i] += a * H; x[i] += v[i] * H; }
    }
    const still = x.every((xi, i) => Math.abs(xi - goal[i]) < eps && Math.abs(v[i]) < eps * 10);
    if (still) { x = goal.slice(); v = v.map(() => 0); carry = 0; sig.set(to); settle(true); return false; }
    sig.set(shape.make(x));
    return true;
  };
  const api = {
    set(target, opts = {}) {
      if (opts.stiffness != null) k = number(opts.stiffness, k);
      if (opts.damping != null) c = number(opts.damping, c);
      settle(false);
      to = target; goal = shape.read(target).slice();
      if (reducedMotion.peek() && !(opts.always ?? options.always)) { api.snap(target); return Promise.resolve(true); }
      const p = new Promise((r) => { done = r; });
      m.run(step);
      return p;
    },
    snap(val) { settle(false); m.halt(); to = val; x = shape.read(val).slice(); goal = x.slice(); v = x.map(() => 0); carry = 0; sig.set(val); },
    get velocity() { return x.length === 1 ? v[0] : v.slice(); },
    get target() { return to; },
    get moving() { return m.running; },
  };
  return readable(sig, api);
}

/** Delays for a row of things: stagger(0.05)(i) → i × 0.05; from 'center' or 'end' counts from there (give n). */
export function stagger(each = 0.05, { from = 'start', start = 0 } = {}) {
  return (i, n = 0) => {
    const at = from === 'end' ? n - 1 : from === 'center' ? (n - 1) / 2 : typeof from === 'number' ? from : 0;
    return start + Math.abs(i - at) * each;
  };
}

// ── elements ──────────────────────────────────────────────────────────────────
// where an element has been moved to by these functions: transforms are kept as parts and written as one
const PLACED = new WeakMap();
const TRANSFORM = ['x', 'y', 'z', 'scale', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY', 'skewX', 'skewY'];
const placeOf = (el) => { let p = PLACED.get(el); if (!p) { p = { x: 0, y: 0, z: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, rotateX: 0, rotateY: 0, skewX: 0, skewY: 0 }; PLACED.set(el, p); } return p; };
const r3 = (v) => Math.round(v * 1000) / 1000;
function writeTransform(el, q) {
  const p = {}; for (const k in q) p[k] = r3(q[k]);
  const parts = [];
  if (p.x || p.y || p.z) parts.push(p.z ? `translate3d(${p.x}px, ${p.y}px, ${p.z}px)` : `translate(${p.x}px, ${p.y}px)`);
  if (p.rotate) parts.push(`rotate(${p.rotate}deg)`);
  if (p.rotateX) parts.push(`rotateX(${p.rotateX}deg)`);
  if (p.rotateY) parts.push(`rotateY(${p.rotateY}deg)`);
  if (p.skewX) parts.push(`skewX(${p.skewX}deg)`);
  if (p.skewY) parts.push(`skewY(${p.skewY}deg)`);
  if (p.scale !== 1) parts.push(`scale(${p.scale})`);
  if (p.scaleX !== 1 || p.scaleY !== 1) parts.push(`scale(${p.scaleX}, ${p.scaleY})`);
  el.style.transform = parts.join(' ');                    // a CSSOM write: allowed under a strict Content-Security-Policy
}
const UNITLESS = /^(opacity|zIndex|fontWeight|lineHeight|flexGrow|flexShrink|order|scale)$/;
const cssName = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
function currentStyle(el, k) {
  const own = el.style.getPropertyValue(cssName(k));
  if (own) return own;
  const cs = globalThis.getComputedStyle?.(el);
  return cs?.getPropertyValue(cssName(k)) || '';
}

/**
 * Move an element's look to `to` on the shared clock: x, y, z (px), scale, scaleX, scaleY, rotate,
 * rotateX, rotateY, skewX, skewY (deg), and any CSS property that holds numbers or a colour
 * (opacity, width: '240px', backgroundColor: '#e07a5f'). A property given as [from, to] starts from `from`.
 * → { finished: Promise<boolean>, stop() }
 *
 * @param {Element} el
 * @param {Record<string, *>} to
 * @param {{ duration?: number, ease?: *, delay?: number, spring?: { stiffness?: number, damping?: number }, always?: boolean }} [options]
 */
export function animate(el, to, options = {}) {
  const place = placeOf(el), keys = Object.keys(to), start = {}, end = {};
  for (const k of keys) {
    const v = to[k], pair = Array.isArray(v) && v.length === 2 && typeof v[0] === typeof v[1];
    end[k] = pair ? v[1] : v;
    start[k] = pair ? v[0] : TRANSFORM.includes(k) ? place[k] : (currentStyle(el, k) || (typeof end[k] === 'number' ? (k === 'opacity' ? 1 : 0) : end[k]));
    if (typeof end[k] === 'number' && typeof start[k] === 'string') start[k] = number(parseFloat(start[k]), 0);
  }
  const write = (o) => {
    let moved = false;
    for (const k of keys) {
      if (TRANSFORM.includes(k)) { place[k] = o[k]; moved = true; }
      else el.style.setProperty(cssName(k), typeof o[k] === 'number' ? r3(o[k]) + (UNITLESS.test(k) ? '' : 'px') : String(o[k]));
    }
    if (moved) writeTransform(el, place);
  };
  write(start);
  const value = options.spring ? spring(start, { ...options.spring, always: options.always }) : tweened(start, options);
  const stop = value.subscribe((o) => write(o));
  const finished = value.set(end, options).then((ok) => { stop(); if (ok) write(end); return ok; });
  return { finished, stop: () => { value.snap(value.peek()); stop(); } };
}

/**
 * The FLIP move: where each element of `target` (a container's children, or a list of elements)
 * is now is noted, `change()` runs (it may change the order, add and remove), and every element
 * that was there before slides from its old place to its new one; new ones fade in.
 * → a promise kept when they have all arrived.
 *
 * @param {Element | Element[]} target
 * @param {() => (void | Promise<void>)} change
 * @param {{ duration?: number, ease?: *, fadeIn?: boolean }} [options]
 */
export async function flip(target, change, options = {}) {
  const list = () => (Array.isArray(target) ? target : [...(target?.children ?? [])]);
  const before = new Map(list().map((el) => [el, el.getBoundingClientRect()]));
  await change?.();
  await Promise.resolve();                                  // the page has taken the change
  const moves = [];
  for (const el of list()) {
    const was = before.get(el), now = el.getBoundingClientRect();
    if (!was) { if (options.fadeIn !== false) moves.push(animate(el, { opacity: [0, 1] }, { duration: options.duration ?? 0.3, ease: options.ease }).finished); continue; }
    const dx = was.left - now.left, dy = was.top - now.top, sx = now.width ? was.width / now.width : 1, sy = now.height ? was.height / now.height : 1;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) continue;
    el.style.transformOrigin = '0 0';
    moves.push(animate(el, { x: [dx, 0], y: [dy, 0], scaleX: [sx, 1], scaleY: [sy, 1] }, { duration: options.duration ?? 0.35, ease: options.ease ?? 'outCubic' }).finished);
  }
  await Promise.all(moves);
  return true;
}

/**
 * A timeline: steps that set values over time, put in order. `add(target, to, { duration, ease, at })`
 * — target: a tweened or spring value, a signal, or a function given each value; at: seconds from
 * the start, '<' with the step before, '>' right after the step before, '+=0.2' after the end of
 * the timeline and a gap, '-=0.1' overlapping its end (the default: at its end). → { add, play(), pause(), seek(seconds), reverse(), progress (reactive
 * 0 … 1), duration, finished }
 */
export function timeline({ loop = false, onComplete = null } = {}) {
  const steps = [], prog = signal(0), m = mover(getOwner());
  let time = 0, dir = 1, last = null, resolveDone = null, finished = new Promise((r) => { resolveDone = r; });
  const total = () => steps.reduce((a, s) => Math.max(a, s.at + s.duration), 0);
  const setTarget = (target, v) => {
    if (typeof target?.snap === 'function') target.snap(v);
    else if (typeof target?.set === 'function') target.set(v);
    else if (typeof target === 'function') target(v);
  };
  const render = () => {
    for (const s of steps) {
      if (time < s.at && s.from === undefined) continue;
      if (s.from === undefined) s.from = typeof s.target?.peek === 'function' ? s.target.peek() : s.initial;
      const local = s.duration > 0 ? Math.min(1, Math.max(0, (time - s.at) / s.duration)) : time >= s.at ? 1 : 0;
      setTarget(s.target, local >= 1 ? s.to : mix(s.from, s.to, easeOf(s.ease)(local)));
    }
    const d = total(); prog.set(d > 0 ? time / d : 1);
  };
  const tick = (dt) => {
    time += dt * dir;
    const d = total();
    if (dir > 0 && time >= d) { if (loop) { time = 0; for (const s of steps) setTarget(s.target, s.from); } else { time = d; render(); resolveDone(true); onComplete?.(); return false; } }
    if (dir < 0 && time <= 0) { time = 0; render(); resolveDone(true); return false; }
    render();
    return true;
  };
  const api = {
    add(target, to, { duration = 0.4, ease: e = 'outCubic', at, from } = {}) {
      const end = total();
      let start = end;
      if (typeof at === 'number') start = at;
      else if (at === '<') start = last ? last.at : 0;
      else if (at === '>') start = last ? last.at + last.duration : 0;
      else if (typeof at === 'string' && /^[+-]=/.test(at)) start = end + (at[0] === '-' ? -1 : 1) * number(at.slice(2), 0);
      const s = { target, to, duration: reducedMotion.peek() ? 0 : Math.max(0, number(duration, 0.4)), ease: e, at: Math.max(0, start), from, initial: from };
      steps.push(s); last = s;
      return api;
    },
    play() { dir = 1; if (time >= total()) { time = 0; finished = new Promise((r) => { resolveDone = r; }); } m.run(tick); return api; },
    pause() { m.halt(); return api; },
    reverse() { dir = -1; m.run(tick); return api; },
    seek(t) { time = Math.min(total(), Math.max(0, number(t, 0))); render(); return api; },
    get progress() { return readable(prog, {}); },
    get duration() { return total(); },
    get finished() { return finished; },
    get playing() { return m.running; },
  };
  return api;
}

/**
 * Let an element be dragged with the pointer (mouse, pen or finger). It moves by its transform,
 * stays inside `bounds` (an element or { left, right, top, bottom } in px from where it started),
 * goes on a little when let go fast (`inertia`), and lands on a grid (`snap`, px).
 * → { x(), y() (reactive), moveTo(x, y), stop() }
 *
 * @param {HTMLElement} el
 * @param {{ axis?: 'x' | 'y', bounds?: Element | { left?: number, right?: number, top?: number, bottom?: number }, inertia?: boolean, snap?: number, onStart?: Function, onMove?: Function, onEnd?: Function }} [options]
 * @returns {{ x: Readable<number>, y: Readable<number>, moveTo(x: number, y: number): void, stop(): void }}
 */
export function draggable(el, options = {}) {
  const place = placeOf(el), X = signal(place.x), Y = signal(place.y), m = mover(getOwner());
  let held = null, vx = 0, vy = 0;
  const limits = () => {
    const b = options.bounds;
    if (!b) return { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity };
    if (typeof b.getBoundingClientRect === 'function') {
      const r = el.getBoundingClientRect(), o = b.getBoundingClientRect();
      return { left: place.x + (o.left - r.left), right: place.x + (o.right - r.right), top: place.y + (o.top - r.top), bottom: place.y + (o.bottom - r.bottom) };
    }
    return { left: b.left ?? -Infinity, right: b.right ?? Infinity, top: b.top ?? -Infinity, bottom: b.bottom ?? Infinity };
  };
  const put = (x, y, lim = limits()) => {
    if (options.axis !== 'y') place.x = Math.min(lim.right, Math.max(lim.left, x));
    if (options.axis !== 'x') place.y = Math.min(lim.bottom, Math.max(lim.top, y));
    writeTransform(el, place); X.set(place.x); Y.set(place.y);
    options.onMove?.({ x: place.x, y: place.y });
  };
  const land = () => {
    const g = options.snap > 0 ? options.snap : 0;
    if (g) { const tx = Math.round(place.x / g) * g, ty = Math.round(place.y / g) * g; const go = tweened({ x: place.x, y: place.y }, { duration: 0.18 }); const off = go.subscribe((o) => put(o.x, o.y)); go.set({ x: tx, y: ty }).then(() => { off(); options.onEnd?.({ x: place.x, y: place.y }); }); }
    else options.onEnd?.({ x: place.x, y: place.y });
  };
  const down = (e) => {
    if (e.button > 0) return;
    m.halt();
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, px: place.x, py: place.y, t: performance.now(), lim: limits() };
    vx = vy = 0;
    el.setPointerCapture?.(e.pointerId);
    options.onStart?.({ x: place.x, y: place.y });
  };
  const move = (e) => {
    if (!held || e.pointerId !== held.id) return;
    const now = performance.now(), dt = Math.max(1, now - held.t) / 1000, nx = held.px + (e.clientX - held.x), ny = held.py + (e.clientY - held.y);
    vx = 0.8 * ((nx - place.x) / dt) + 0.2 * vx; vy = 0.8 * ((ny - place.y) / dt) + 0.2 * vy; held.t = now;
    put(nx, ny, held.lim);
  };
  const up = (e) => {
    if (!held || e.pointerId !== held.id) return;
    const lim = held.lim; held = null;
    if (options.inertia !== false && Math.hypot(vx, vy) > 60 && !reducedMotion.peek()) {
      m.run((dt) => { const f = Math.exp(-4.5 * dt); vx *= f; vy *= f; put(place.x + vx * dt, place.y + vy * dt, lim); if (Math.hypot(vx, vy) < 20) { land(); return false; } return true; });
    } else land();
  };
  el.style.touchAction = options.axis === 'x' ? 'pan-y' : options.axis === 'y' ? 'pan-x' : 'none';
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  const stop = () => { m.halt(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  if (getOwner()) onDispose(stop);
  return { x: readable(X, {}), y: readable(Y, {}), moveTo: (x, y) => put(x, y), stop };
}

/**
 * How far the page (or `el` through the window) has been scrolled, 0 … 1, as a reactive value:
 * for an element, 0 when its top meets the bottom of the window and 1 when its bottom leaves the top.
 * → progress() — stopped with the component.
 * @returns {Readable<number>}
 */
export function scrollProgress(el = null) {
  const p = signal(0);
  const read = () => {
    const h = globalThis.innerHeight || 1;
    if (!el) { const d = document.documentElement, max = d.scrollHeight - h; p.set(max > 0 ? Math.min(1, Math.max(0, (globalThis.scrollY || d.scrollTop) / max)) : 0); return; }
    const r = el.getBoundingClientRect(), span = r.height + h;
    p.set(Math.min(1, Math.max(0, (h - r.top) / span)));
  };
  read();
  globalThis.addEventListener?.('scroll', read, { passive: true }); globalThis.addEventListener?.('resize', read);
  if (getOwner()) onDispose(() => { globalThis.removeEventListener?.('scroll', read); globalThis.removeEventListener?.('resize', read); });
  return readable(p, {});
}
