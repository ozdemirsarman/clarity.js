// Written by scripts/gen-types.mjs from src/gpu-check-hook.js. Do not edit: edit the source and run the script.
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
export function gpuCheckHook(hook?: {
    scene?: string;
    setup?: (run: {
        seed: number;
        backend: "webgl2" | "webgpu";
        frame: number;
    }) => void | Promise<void>;
    ready?: Promise<unknown> | (() => Promise<unknown> | boolean);
    input?: object;
    on?: Record<string, (...data: any[]) => void>;
    sim?: {
        make: Function | object;
        show: (sim: object) => void;
    };
}): boolean;
