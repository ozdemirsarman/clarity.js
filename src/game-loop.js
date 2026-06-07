/**
 * Clarity.js — game / animation loop helper
 *
 * A small, honest requestAnimationFrame loop. Clarity is a DOM/UI framework,
 * not a WebGL engine — but DOM games and animations are perfectly doable, and
 * this gives them a clean fixed/variable timestep loop that integrates with the
 * component lifecycle.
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
 * Author: Claude (Anthropic) + Özdemir Şarman
 */

import { onCleanup } from './runtime.js';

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
