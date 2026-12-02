/**
 * Clarity.js — game / animation loop helpers
 *
 * Two layers:
 *
 * 1. The shared frame clock (0.12): one requestAnimationFrame loop for the whole
 *    page. `frame(fn)` runs fn(dt, elapsed) every frame until the surrounding
 *    component unmounts; 3D scenes (@clarity-js/gl) render right after the
 *    frame callbacks, in the same tick. The clock can be paused, slowed down and
 *    stepped by hand — which makes games deterministic for tests and for AI agents.
 *
 *   import { frame, clock } from '@ozsarman/clarityjs/game-loop';
 *
 *   frame((dt) => { x += speed * dt; });   // inside a component: auto-stops on unmount
 *   clock.pause();  clock.step(1 / 60);  clock.resume();  clock.timeScale = 0.5;
 *
 * 2. createGameLoop / useRaf: a private loop with an optional fixed timestep.
 *
 *   import { createGameLoop, useRaf } from '@ozsarman/clarityjs/game-loop';
 *
 *   const loop = createGameLoop({
 *     fps: 60,                       // fixed timestep (0 = uncapped, native rAF)
 *     update: (dt) => { ... },       // dt in seconds
 *     render: () => { ... },         // optional, after each update batch
 *   });
 *   loop.start();  loop.stop();  loop.toggle();
 *
 *   // Inside a component — auto-stops on unmount:
 *   useRaf((dt) => { x += speed * dt; });
 *
 * Author: Özdemir Şarman
 */

import { onCleanup, onDispose, getOwner, signal, batch } from './runtime.js';

const _raf = (cb) =>
  (typeof globalThis.requestAnimationFrame === 'function')
    ? globalThis.requestAnimationFrame(cb)
    : setTimeout(() => cb(Date.now()), 16);

const _caf = (id) =>
  (typeof globalThis.cancelAnimationFrame === 'function')
    ? globalThis.cancelAnimationFrame(id)
    : clearTimeout(id);

/**
 * Create a game loop.
 * @param {object} opts
 * @param {(dt:number)=>void} [opts.update]  per-step callback, dt in seconds
 * @param {()=>void}          [opts.render]  called once after the update(s) each frame
 * @param {number}            [opts.fps=0]   fixed timestep target; 0 = uncapped
 * @param {number}            [opts.maxStepsPerFrame=5]  clamp to avoid spiral-of-death
 * @returns {{ start, stop, toggle, isRunning }}
 */
export function createGameLoop(opts = {}) {
  const { update, render, fps = 0, maxStepsPerFrame = 5 } = opts;
  const step = fps > 0 ? 1 / fps : 0; // seconds per fixed step
  let rafId = null;
  let last = 0;
  let acc = 0;
  let running = false;

  function frame(now) {
    if (!running) return;
    const dt = last ? (now - last) / 1000 : 0;
    last = now;

    if (step > 0) {
      acc += dt;
      let steps = 0;
      while (acc >= step && steps < maxStepsPerFrame) {
        if (update) update(step);
        acc -= step;
        steps++;
      }
      if (steps === maxStepsPerFrame) acc = 0; // dropped frames — resync
    } else if (update) {
      update(dt);
    }

    if (render) render();
    rafId = _raf(frame);
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = 0;
      acc = 0;
      rafId = _raf(frame);
    },
    stop() {
      running = false;
      if (rafId != null) _caf(rafId);
      rafId = null;
    },
    toggle() { this.isRunning() ? this.stop() : this.start(); },
    isRunning() { return running; },
  };
}

/**
 * Run a callback every animation frame, auto-stopping when the surrounding
 * component unmounts. Returns the loop so you can stop/toggle it manually too.
 *
 * @param {(dt:number)=>void} fn  per-frame callback, dt in seconds
 * @param {object} [opts]         same options as createGameLoop (minus update)
 * @returns {{ start, stop, toggle, isRunning }}
 */
export function useRaf(fn, opts = {}) {
  const loop = createGameLoop({ ...opts, update: fn });
  loop.start();
  try { onCleanup(() => loop.stop()); } catch { /* outside a component — caller owns lifecycle */ }
  return loop;
}


// ─── Shared frame clock ──────────────────────────────────────────────────────
// One rAF loop for the page. Each tick: frame callbacks (by priority, inside one
// batch so signal writes coalesce) → renderers (3D scenes). The loop only runs
// while something needs it: an active frame callback, a renderer that asks for
// a frame (dirty scene), or an explicit clock.request().

const MAX_DT = 0.1;                 // clamp: a backgrounded tab must not teleport the game
const _subs = [];                   // { fn, priority, dead }
const _renderers = new Set();       // { render(dt, animating), needsFrame() }
// `clarity gpu-check` drives the page: time stands still until it steps the clock, so that no frame of the screen moves the game first
const _pausedSig = signal(!!globalThis.__clarityCheck);
let _rafId = null;
let _last = 0;
let _elapsed = 0;
let _timeScale = 1;
let _requested = false;
let _drive = null;                  // another source of frames (a headset's own beat) in place of the window's
let _turn = 0;                      // a frame asked of a source that has been changed since is not run

function _runSubs(dt) {
  if (!_subs.length) return;
  const list = _subs.slice();
  batch(() => {
    for (const s of list) {
      if (s.dead) continue;
      try { s.fn(dt, _elapsed); } catch (e) { console.error('[Clarity frame]', e); }
    }
  });
}

function _runRenderers(dt, animating) {
  for (const r of [..._renderers]) {
    try { r.render(dt, animating); } catch (e) { console.error('[Clarity renderer]', e); }
  }
}

function _wantsFrame() {
  if (_requested) return true;
  if (_subs.length && !_pausedSig.peek()) return true;
  for (const r of _renderers) if (r.needsFrame && r.needsFrame()) return true;
  return false;
}

function _schedule() {
  if (_rafId != null) return;
  if (!_drive) { _rafId = _raf(_onRaf); return; }
  const turn = _turn;
  _rafId = -1;
  _drive((now) => { if (turn === _turn) _onRaf(now); });
}

function _onRaf(now) {
  _rafId = null;
  const raw = _last ? Math.max(0, (now - _last) / 1000) : 0;
  _last = now;
  _requested = false;
  const paused = _pausedSig.peek();
  const dt = paused ? 0 : Math.min(raw, MAX_DT) * _timeScale;
  if (!paused) {
    _elapsed += dt;
    _runSubs(dt);
  }
  _runRenderers(dt, !paused && _subs.length > 0);
  if (_wantsFrame()) _schedule();
  else _last = 0; // idle — the next start begins with dt = 0
}

/**
 * Run `fn(dt, elapsed)` on every frame of the shared clock (dt in seconds,
 * clamped to 0.1 s and scaled by clock.timeScale). Inside a component the
 * callback stops when the component unmounts. Returns a function that stops it.
 *
 * @param {(dt:number, elapsed:number)=>void} fn
 * @param {{ priority?: number, own?: boolean }} [opts]  priority: lower runs first (default 0) · own: false — not stopped with the component; the caller stops it
 */
export function frame(fn, opts = {}) {
  if (typeof fn !== 'function') throw new TypeError('frame(fn): fn must be a function');
  const sub = { fn, priority: Number(opts.priority) || 0, dead: false };
  let i = _subs.findIndex((s) => s.priority > sub.priority);
  if (i < 0) i = _subs.length;
  _subs.splice(i, 0, sub);
  const stop = () => {
    if (sub.dead) return;
    sub.dead = true;
    const k = _subs.indexOf(sub);
    if (k >= 0) _subs.splice(k, 1);
  };
  if (opts.own !== false && getOwner()) onDispose(stop);      // own: false — the caller stops it (an animation outlives the handler that started it)
  _schedule();
  return stop;
}

/**
 * The shared clock.
 *   clock.pause() / clock.resume() / clock.paused (reactive)
 *   clock.timeScale = 0.5        slow motion (0 freezes time, frames still render)
 *   clock.step(dt = 1/60)        advance one frame by hand (works while paused)
 *   clock.advance(seconds, dt)   fast-forward: run the frame callbacks in fixed dt steps and
 *                                render once at the end (for tests and agents)
 *   clock.request()              ask for one frame (renderers use this when dirty)
 *   clock.drive(source)          take frames from `source(callback)` instead of the window (a headset
 *                                has its own beat, and the window's stops while it is worn); null: the window again
 *   clock.elapsed                seconds of game time so far (it can be set: a replay starts where its recording did)
 */
export const clock = {
  get paused() { return _pausedSig.get(); },
  pause() { _pausedSig.set(true); },
  resume() {
    if (!_pausedSig.peek()) return;
    _pausedSig.set(false);
    _last = 0;
    _schedule();
  },
  toggle() { _pausedSig.peek() ? clock.resume() : clock.pause(); },
  get timeScale() { return _timeScale; },
  set timeScale(v) {
    const n = Number(v);
    _timeScale = Number.isFinite(n) && n >= 0 ? n : 1;
  },
  get elapsed() { return _elapsed; },
  /** Set the game time (a replay starts where its recording did; a test starts from zero). */
  set elapsed(t) { const n = Number(t); if (Number.isFinite(n) && n >= 0) _elapsed = n; },
  get running() { return _rafId != null; },
  get callbacks() { return _subs.length; },
  step(dt = 1 / 60) {
    const d = Math.max(0, Number(dt) || 0);
    _elapsed += d;
    _runSubs(d);
    _runRenderers(d, _subs.length > 0);
  },
  advance(seconds, dt = 1 / 60) {
    const d = Math.max(1e-4, Number(dt) || 1 / 60);
    let left = Math.max(0, Number(seconds) || 0);
    let steps = 0;
    while (left > 1e-9 && steps < 1e6) {
      const k = Math.min(d, left);
      _elapsed += k;
      _runSubs(k);
      left -= k;
      steps++;
    }
    _runRenderers(0, _subs.length > 0);
    return steps;
  },
  request() {
    _requested = true;
    _schedule();
  },
  /**
   * Take frames from another source: `source(callback)` must call `callback(now)` once, with a
   * time in milliseconds, when its next frame comes (an XRSession's requestAnimationFrame does).
   * `clock.drive(null)` goes back to the window. Frame callbacks, renderers, pause and
   * timeScale work as before; only the beat is someone else's.
   */
  drive(source) {
    if (_rafId != null && !_drive) _caf(_rafId);
    _turn++; _rafId = null; _last = 0;
    _drive = typeof source === 'function' ? source : null;
    if (_wantsFrame()) _schedule();
  },
  /** Whether frames come from somewhere other than the window. */
  get driven() { return _drive != null; },
};

/** @internal — renderer hook used by @clarity-js/gl. Returns an unregister fn. */
export function _addRenderer(r) {
  _renderers.add(r);
  _schedule();
  return () => { _renderers.delete(r); };
}

/** @internal — tests: reset the shared clock to a clean state. */
export function _resetClock() {
  for (const s of _subs) s.dead = true;
  _subs.length = 0;
  _renderers.clear();
  if (_rafId != null && !_drive) _caf(_rafId);
  _drive = null; _turn++;
  _rafId = null;
  _last = 0;
  _elapsed = 0;
  _timeScale = 1;
  _requested = false;
  _pausedSig.set(false);
}
