// Written by scripts/gen-types.mjs from src/game-loop.js. Do not edit: edit the source and run the script.
/**
 * Create a game loop.
 * @param {object} opts
 * @param {(dt:number)=>void} [opts.update]  per-step callback, dt in seconds
 * @param {()=>void}          [opts.render]  called once after the update(s) each frame
 * @param {number}            [opts.fps=0]   fixed timestep target; 0 = uncapped
 * @param {number}            [opts.maxStepsPerFrame=5]  clamp to avoid spiral-of-death
 * @returns {{ start, stop, toggle, isRunning }}
 */
export function createGameLoop(opts?: {
    update?: (dt: number) => void;
    render?: () => void;
    fps?: number;
    maxStepsPerFrame?: number;
}): {
    start: any;
    stop: any;
    toggle: any;
    isRunning: any;
};
/**
 * Run a callback every animation frame, auto-stopping when the surrounding
 * component unmounts. Returns the loop so you can stop/toggle it manually too.
 *
 * @param {(dt:number)=>void} fn  per-frame callback, dt in seconds
 * @param {object} [opts]         same options as createGameLoop (minus update)
 * @returns {{ start, stop, toggle, isRunning }}
 */
export function useRaf(fn: (dt: number) => void, opts?: object): {
    start: any;
    stop: any;
    toggle: any;
    isRunning: any;
};
/**
 * Run `fn(dt, elapsed)` on every frame of the shared clock (dt in seconds,
 * clamped to 0.1 s and scaled by clock.timeScale). Inside a component the
 * callback stops when the component unmounts. Returns a function that stops it.
 *
 * @param {(dt:number, elapsed:number)=>void} fn
 * @param {{ priority?: number, own?: boolean }} [opts]  priority: lower runs first (default 0) · own: false — not stopped with the component; the caller stops it
 */
export function frame(fn: (dt: number, elapsed: number) => void, opts?: {
    priority?: number;
    own?: boolean;
}): () => void;
/** @internal — renderer hook used by @clarity-js/gl. Returns an unregister fn. */
export function _addRenderer(r: any): () => void;
/** @internal — tests: reset the shared clock to a clean state. */
export function _resetClock(): void;
export namespace clock {
    const paused: any;
    function pause(): void;
    function resume(): void;
    function toggle(): void;
    let timeScale: number;
    let elapsed: number;
    const running: boolean;
    const callbacks: number;
    function step(dt?: number): void;
    function advance(seconds: any, dt?: number): number;
    function request(): void;
    /**
     * Take frames from another source: `source(callback)` must call `callback(now)` once, with a
     * time in milliseconds, when its next frame comes (an XRSession's requestAnimationFrame does).
     * `clock.drive(null)` goes back to the window. Frame callbacks, renderers, pause and
     * timeScale work as before; only the beat is someone else's.
     */
    function drive(source: any): void;
    const driven: boolean;
}
