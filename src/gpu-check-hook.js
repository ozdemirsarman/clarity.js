/**
 * Clarity.js — gpu-check: what a page may tell the check
 *
 * `clarity gpu-check <url>` opens your page twice, once drawing with WebGL2 and once with WebGPU,
 * takes it to the same moment and compares the two pictures. A page with one scene and nothing
 * to load needs to say nothing. A page that has more to it says it here:
 *
 *   import { gpuCheckHook } from '@ozsarman/clarityjs/gpu-check-hook'
 *
 *   gpuCheckHook({
 *     scene: 'main',                                  // which <Scene name="…">, when the page has several
 *     setup: ({ seed }) => game.reset(seed),          // the state every run starts from
 *     ready: () => assets.loaded,                     // a promise (or a function that gives one, or true): take no picture before
 *     input,                                          // the input the game reads: a page tape is played into it
 *     on: { start: () => game.start() },              // what to do with your own notes on a page tape (recordPage().note)
 *     sim: { make: createSim, show: (sim) => game.use(sim) },      // a simulation tape: how to build one, and how it reaches the screen
 *   })
 *
 * Call it once, when the page starts. It does nothing at all unless a check is driving the page,
 * so it can stay in the code; in a page nobody checks it costs the import of the replay module.
 *
 * While a check runs, time is its own: the shared clock is paused from the start and moves only
 * when the check steps it, Math.random() comes from the run's seed, and a quality dial does not
 * step down by itself.
 */

import { replayPage, replaySim } from './replay.js';

/**
 * @param {object} hook
 * @param {string} [hook.scene]      the scene to look at: its name, or a CSS selector (the command's --scene wins)
 * @param {(run: { seed: number, backend: 'webgl2' | 'webgpu', frame: number }) => void | Promise<void>} [hook.setup]
 *        put the page in the state every run starts from; called once, before anything is waited for
 * @param {Promise<unknown> | (() => Promise<unknown> | boolean)} [hook.ready]
 *        when the picture may be taken: models and textures are in. A function that answers true or false is asked again every frame.
 * @param {object} [hook.input]      from createInput(): a page tape is played into it
 * @param {Record<string, (...data: any[]) => void>} [hook.on]   your own notes on a page tape
 * @param {{ make: Function | object, show: (sim: object) => void }} [hook.sim]
 *        for a simulation tape: `make` as replaySim() takes it, and `show` to put the simulation it gives on the screen
 * @returns {boolean} whether a check is driving this page
 */
export function gpuCheckHook(hook = {}) {
  const check = globalThis.__clarityCheck;
  if (!check || typeof check.hook !== 'function') return false;
  const { input = null, on = {}, sim = null } = hook;
  check.hook({
    scene: hook.scene, setup: hook.setup, ready: hook.ready,
    input: !!input, handles: Object.keys(on),
    // the real replays, with what the page gave: all at once, and the check is told after every frame
    page: (tape, options) => replayPage(tape, { input, on, speed: Infinity, ...options }),
    sim: sim && sim.make && typeof sim.show === 'function' ? async (tape, options) => { const s = replaySim(sim.make, tape, options); await sim.show(s); return s; } : null,
  });
  return true;
}
