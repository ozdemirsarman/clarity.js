// Written by scripts/gen-types.mjs from src/gpu-check-page.js. Do not edit: edit the source and run the script.
/**
 * Clarity.js — gpu-check: the part that runs in the page
 *
 * `clarity gpu-check` puts this function into the developer's page before any of the page's own
 * scripts run (it is sent as text; no application ever bundles it). It leaves one object on the
 * page, `globalThis.__clarityCheck`, which is the whole agreement between the check and the
 * packages:
 *
 *   backend                'webgl2' or 'webgpu': what <Scene> is to draw with, whatever the page prefers
 *   seed                   the seed of this run
 *   scene(api, more)       every <Scene> says that it exists, and hands over the shared clock
 *   shader(info)           the WebGPU renderer says what the GPU refused later (a shader, a pipeline)
 *   pending(promise)       … and what it is still waiting to hear, so that the check waits too
 *   hook(hook)             the page's own gpuCheckHook(): ready, setup, replays
 *   prepare(options)       called by the command: wait until the page is ready, pick the scene, look for refused shaders
 *   shoot()                … then: step to the frame and read the picture of it
 *
 * The shared clock is born paused when this object is there (game-loop.js), so no frame of the
 * screen moves the game before the check steps it.
 */
export function driver(config: any): void;
