// Written by scripts/gen-types.mjs from src/replay.js. Do not edit: edit the source and run the script.
/** A short sum of anything JSON can hold: two runs that end the same have the same one. */
export function checksum(value: any): string;
/**
 * Record a simulation from now: every step it takes and every action taken on it.
 * The simulation needs step(dt) and act(name, …args), as createSim() makes them.
 * @returns {{ frames: number, stop(): object }} stop() ends the recording and gives the tape
 */
export function recordSim(sim: any): {
    frames: number;
    stop(): object;
};
/**
 * Take a simulation through a recorded run.
 * @param {(opts: { seed }) => sim | object} make   how to make the simulation (it gets the tape's seed), or a fresh one
 * @param {object} tape
 * @param {object} [options]
 * @param {number} [options.frames]    stop after this many frames (to look at the middle of a run)
 * @param {boolean} [options.verify=true]   at the end, compare the report with the recording's and throw if they differ
 * @param {(sim, frame: number) => void} [options.onFrame]
 * @returns the simulation, where the recording left it
 */
export function replaySim(make: (opts: {
    seed: any;
}) => any | object, tape: object, { frames, verify, onFrame }?: {
    frames?: number;
    verify?: boolean;
    onFrame?: (sim: any, frame: number) => void;
}): any;
/**
 * Record the page from now: the length of every frame of the shared clock, and every change of
 * `input` (from createInput). Start it before time moves if the replay is to begin on a fresh page.
 * @param {object} [options]
 * @param {object} [options.input]
 * @param {number|string} [options.seed]   kept on the tape for you: the seed the game was started with
 * @returns {{ frames: number, note(kind, …data): void, stop(): object }}
 *   note(): put something of your own on the tape (a button that started the game); replayPage hands it back to `on[kind]`
 */
export function recordPage({ input, seed }?: {
    input?: object;
    seed?: number | string;
}): {
    frames: number;
    note(kind: any): any;
};
/**
 * Play a page tape: the clock is paused and stepped frame by frame with the recorded lengths,
 * and `input` is fed the recorded changes (the real devices are not heard meanwhile).
 * The page has to be in the state the recording began in: usually a fresh load.
 * @param {object} tape
 * @param {object} [options]
 * @param {object} [options.input]
 * @param {number} [options.speed=1]     frames of the tape for each frame of the screen (0 or Infinity: all at once)
 * @param {number} [options.frames]      stop after this many
 * @param {Record<string, (...data) => void>} [options.on]   what to do with your own notes: { start: () => game.start() }
 * @param {(frame: number) => void} [options.onFrame]
 * @returns {Promise<number>} how many frames were played. The clock is left paused: clock.resume() hands the game back.
 */
export function replayPage(tape: object, { input, speed, frames, on, onFrame }?: {
    input?: object;
    speed?: number;
    frames?: number;
    on?: Record<string, (...data: any) => void>;
    onFrame?: (frame: number) => void;
}): Promise<number>;
