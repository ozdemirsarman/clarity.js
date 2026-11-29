// Written by scripts/gen-types.mjs from src/sim.js. Do not edit: edit the source and run the script.
/**
 * Clarity.js — the simulation kit
 *
 * The rules of a game, kept apart from the page that shows it: plain numbers, a seeded source
 * of chance, no DOM and no clock of their own. Rules written this way run the same in a
 * browser, in a Node test and under `clarity balance`, and the same seed always plays the same
 * game.
 *
 *   import { createSim, createRng, runSim, balance } from '@ozsarman/clarityjs/sim'
 *
 *   export const createGarden = ({ seed = 1 } = {}) => createSim({
 *     seed,
 *     setup: ({ rng }) => ({ water: 3, plants: [], rain: rng.range(4, 9) }),
 *     step(s, dt, { rng, emit }) {
 *       s.rain -= dt
 *       if (s.rain <= 0) { s.water++; s.rain = rng.range(4, 9); emit({ type: 'rain' }) }
 *       for (const p of s.plants) p.size = Math.min(1, p.size + dt * 0.05)
 *     },
 *     actions: {
 *       plant(s, { emit }, x) { if (s.water > 0) { s.water--; s.plants.push({ x, size: 0 }); emit({ type: 'planted', x }) } },
 *     },
 *     report: (s) => ({ water: s.water, plants: s.plants.length, grown: s.plants.filter((p) => p.size >= 1).length }),
 *   })
 *
 *   const garden = createGarden({ seed: 7 })
 *   garden.plant(2)          // an action: also garden.act('plant', 2)
 *   garden.step(1 / 60)      // from frame((dt) => …) in the page, or a loop in a test
 *   garden.report()          // what the page shows and what an agent reads
 *
 * A simulation, to this kit, is anything with `step(dt)` and `report()`, whose other methods are
 * its actions. `createSim` builds one; a hand-written one (a class, a closure) works as well.
 */
/**
 * A seeded random number generator (mulberry32). The same seed gives the same numbers on every
 * machine and in every engine, which Math.random() never does.
 *
 *   const rng = createRng(42)
 *   rng()               // 0 ≤ n < 1
 *   rng.range(2, 5)     // 2 ≤ n < 5
 *   rng.int(6)          // 0 … 5        rng.int(1, 6): 1 … 6
 *   rng.chance(0.25)    // true one time in four
 *   rng.pick(list)      // one of them        rng.shuffle(list): the same array, in place
 *   rng.sign()          // −1 or 1
 *   rng.fork('weather') // a stream of its own: drawing from it does not move this one
 *   rng.state           // a number: read it to save, set it to go back
 *
 * @param {number|string} [seed=1]
 */
export function createRng(seed?: number | string): {
    (): number;
    seed: string | number;
    range(min: any, max: any): any;
    int(min: any, max: any): any;
    chance(p?: number): boolean;
    sign(): 1 | -1;
    pick(list: any): any;
    shuffle(list: any): any;
    fork(label?: string): /*elided*/ any;
    state: number;
};
/**
 * Build a simulation from its rules.
 *
 * @param {object}   rules
 * @param {number|string} [rules.seed=1]
 * @param {(ctx: { rng, seed }) => object} [rules.setup]   the state at the start (plain data)
 * @param {(state, dt: number, ctx) => void} [rules.step]  move the world on by dt seconds
 * @param {Record<string, (state, ctx, ...args) => any>} [rules.actions]  what a player or an agent may do: `sim.plant(2)` calls `plant(state, ctx, 2)`
 *        (ctx, everywhere: `{ rng, seed, t, emit(event) }`)
 * @param {(state, ctx) => object} [rules.report]          what is shown and read (default: a copy of the state)
 * @returns the simulation: step(dt), report(), act(name, …args), one method per action, and
 *          seed, rng, state, t, steps, events, log, on(fn), snapshot(), restore(snap)
 */
export function createSim({ seed, setup, step, actions, report }?: {
    seed?: number | string;
    setup?: (ctx: {
        rng: any;
        seed: any;
    }) => object;
    step?: (state: any, dt: number, ctx: any) => void;
    actions?: Record<string, (state: any, ctx: any, ...args: any) => any>;
    report?: (state: any, ctx: any) => object;
}): {
    seed: string | number;
    rng: {
        (): number;
        seed: string | number;
        range(min: any, max: any): any;
        int(min: any, max: any): any;
        chance(p?: number): boolean;
        sign(): 1 | -1;
        pick(list: any): any;
        shuffle(list: any): any;
        fork(label?: string): /*elided*/ any;
        state: number;
    };
    /** Seconds simulated so far. */
    t: number;
    steps: number;
    /** What happened since you last emptied it: `for (const e of sim.events.splice(0)) …` */
    events: any[];
    /** Every action taken, with the time it was taken: enough, with the seed, to play the game again. */
    log: any[];
    state: any;
    actions: string[];
    step(dt: any): void;
    act(name: any, ...args: any[]): any;
    report(): any;
    /** Hear events as they happen. Returns the way to stop. */
    on(fn: any): () => boolean;
    /** Everything needed to come back to this moment. */
    snapshot(): {
        state: any;
        rng: number;
        t: number;
        steps: number;
        log: number;
    };
    restore(snap: any): /*elided*/ any;
};
/**
 * Play one game with no page: step the simulation, and every `every` seconds let a policy look
 * at the report and act.
 *
 * @param {(opts: { seed: any }) => object} make       how to make the simulation (its createSim)
 * @param {object} [options]
 * @param {number|string} [options.seed=1]
 * @param {number} [options.seconds=60]        give up after this much simulated time
 * @param {number} [options.dt=1/60]
 * @param {(report, t: number, sim) => null | { act: string, args?: any[] } | Array} [options.policy]
 * @param {number} [options.every=0.25]        seconds between two decisions
 * @param {(report, sim) => boolean} [options.until]   the game is over (won, lost, settled)
 * @returns {{ seed, t: number, steps: number, done: boolean, acts: number, report: object }}
 */
export function runSim(make: (opts: {
    seed: any;
}) => object, { seed, seconds, dt, policy, every, until }?: {
    seed?: number | string;
    seconds?: number;
    dt?: number;
    policy?: (report: any, t: number, sim: any) => null | {
        act: string;
        args?: any[];
    } | any[];
    every?: number;
    until?: (report: any, sim: any) => boolean;
}): {
    seed: any;
    t: number;
    steps: number;
    done: boolean;
    acts: number;
    report: object;
};
/**
 * Play many games, one a seed, and say how they went: how many reached the end, how long that
 * took, and how the numbers in the final report spread. This is what tells you that a game is
 * fair on every seed and not only on the one you happened to try.
 *
 * @param {(opts: { seed: any }) => object} make
 * @param {object} [options]             everything runSim takes, and:
 * @param {number|Array} [options.seeds=24]   how many seeds (1 … n), or the seeds themselves
 * @param {(report, sim?) => Record<string, number>} [options.measure]   numbers to gather from each final report (default: its top-level numbers)
 * @returns {{ runs: object[], summary: { games: number, done: number, rate: number, time: object|null, measures: Record<string, object> } }}
 */
export function balance(make: (opts: {
    seed: any;
}) => object, { seeds, measure, ...options }?: {
    seeds?: number | any[];
    measure?: (report: any, sim?: any) => Record<string, number>;
}): {
    runs: object[];
    summary: {
        games: number;
        done: number;
        rate: number;
        time: object | null;
        measures: Record<string, object>;
    };
};
/** `"came >= 7"` → (report) => report.came >= 7. For `clarity balance --until`. Keys may be dotted: `"lagoon.fish > 100"`. */
export function untilFromText(text: any): (report: any) => any;
