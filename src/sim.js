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

// ─── chance ───────────────────────────────────────────────────────────────────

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
export function createRng(seed = 1) {
  let a = hashSeed(seed);
  const rng = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.seed = seed;
  rng.range = (min, max) => min + (max - min) * rng();
  rng.int = (min, max) => (max === undefined ? Math.floor(rng() * min) : min + Math.floor(rng() * (max - min + 1)));
  rng.chance = (p = 0.5) => rng() < p;
  rng.sign = () => (rng() < 0.5 ? -1 : 1);
  rng.pick = (list) => list[Math.floor(rng() * list.length)];
  rng.shuffle = (list) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = list[i]; list[i] = list[j]; list[j] = t; } return list; };
  rng.fork = (label = '') => createRng(hashSeed(String(seed) + '/' + label));
  Object.defineProperty(rng, 'state', { get: () => a, set: (v) => { a = v | 0; }, enumerable: true });
  return rng;
}

/** Any number or text → 32 bits that are well mixed (so seeds 1, 2, 3 are not three similar games). */
function hashSeed(seed) {
  const s = String(seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return h | 0;
}

// ─── a simulation ─────────────────────────────────────────────────────────────

const RESERVED = new Set(['seed', 'rng', 'state', 't', 'steps', 'events', 'log', 'step', 'act', 'report', 'on', 'snapshot', 'restore', 'actions']);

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
export function createSim({ seed = 1, setup = () => ({}), step = () => {}, actions = {}, report = null } = {}) {
  const rng = createRng(seed);
  const listeners = new Set();
  const sim = {
    seed, rng,
    /** Seconds simulated so far. */
    t: 0,
    steps: 0,
    /** What happened since you last emptied it: `for (const e of sim.events.splice(0)) …` */
    events: [],
    /** Every action taken, with the time it was taken: enough, with the seed, to play the game again. */
    log: [],
    state: null,
    actions: Object.keys(actions),
    step(dt) {
      if (!(dt > 0)) return;
      step(sim.state, dt, ctx);
      sim.t += dt; sim.steps++; ctx.t = sim.t;
    },
    act(name, ...args) {
      if (!Object.prototype.hasOwnProperty.call(actions, name)) throw new Error(`[clarity sim] unknown action '${name}'. Actions: ${sim.actions.join(', ') || '(none)'}`);
      sim.log.push({ t: sim.t, act: name, args });
      return actions[name](sim.state, ctx, ...args);
    },
    report() { return report ? report(sim.state, ctx) : clone(sim.state); },
    /** Hear events as they happen. Returns the way to stop. */
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /** Everything needed to come back to this moment. */
    snapshot() { return { state: clone(sim.state), rng: rng.state, t: sim.t, steps: sim.steps, log: sim.log.length }; },
    restore(snap) { sim.state = clone(snap.state); rng.state = snap.rng; sim.t = ctx.t = snap.t; sim.steps = snap.steps; sim.log.length = Math.min(sim.log.length, snap.log); sim.events.length = 0; return sim; },
  };
  const ctx = { rng, seed, t: 0, emit(event) { sim.events.push(event); for (const f of listeners) f(event); } };
  for (const name of sim.actions) {
    if (RESERVED.has(name)) throw new Error(`[clarity sim] an action cannot be called '${name}': the simulation has that name already`);
    sim[name] = (...args) => sim.act(name, ...args);
  }
  sim.state = setup(ctx) ?? {};
  return sim;
}

const clone = (x) => (typeof structuredClone === 'function' ? structuredClone(x) : JSON.parse(JSON.stringify(x)));

// ─── playing it without a screen ──────────────────────────────────────────────

/** What a policy may return → a list of [name, args]. `{ act: 'feed', x: 1, z: 2 }` means feed(1, 2): everything but `act` and `why`, in the order written; or give `args: […]`. */
function moves(decision) {
  if (!decision) return [];
  const list = Array.isArray(decision) ? decision : [decision];
  return list.filter(Boolean).map((d) => (typeof d === 'string' ? [d, []] : [d.act, Array.isArray(d.args) ? d.args : Object.entries(d).filter(([k]) => k !== 'act' && k !== 'why' && k !== 'args').map(([, v]) => v)]));
}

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
export function runSim(make, { seed = 1, seconds = 60, dt = 1 / 60, policy = null, every = 0.25, until = null } = {}) {
  const sim = make({ seed });
  if (!sim || typeof sim.step !== 'function' || typeof sim.report !== 'function') throw new Error('[clarity sim] a simulation needs step(dt) and report()');
  let t = 0, steps = 0, acts = 0, next = 0, done = false, report = sim.report();
  const total = Math.round(seconds / dt);
  for (let i = 0; i < total && !done; i++) {
    if (policy && t >= next) {
      next = t + every;
      for (const [name, args] of moves(policy(report, t, sim))) {
        if (typeof sim[name] !== 'function') throw new Error(`[clarity sim] the policy asked for '${name}', which the simulation does not have`);
        sim[name](...args); acts++;
      }
    }
    sim.step(dt); t += dt; steps++;
    report = sim.report();
    if (until && until(report, sim)) done = true;
  }
  return { seed, t: Math.round(t * 1000) / 1000, steps, done, acts, report };
}

const stats = (list) => {
  if (!list.length) return null;
  const s = [...list].sort((a, b) => a - b), mid = s.length >> 1;
  const r = (v) => Math.round(v * 100) / 100;
  return { min: r(s[0]), median: r(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2), max: r(s[s.length - 1]), mean: r(s.reduce((a, b) => a + b, 0) / s.length) };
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
export function balance(make, { seeds = 24, measure = null, ...options } = {}) {
  const list = Array.isArray(seeds) ? seeds : Array.from({ length: seeds }, (_, i) => i + 1);
  const runs = list.map((seed) => {
    const run = runSim(make, { ...options, seed });
    const numbers = measure ? measure(run.report) : Object.fromEntries(Object.entries(run.report ?? {}).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)));
    return { ...run, numbers };
  });
  const finished = runs.filter((r) => r.done);
  const names = [...new Set(runs.flatMap((r) => Object.keys(r.numbers)))];
  return {
    runs,
    summary: {
      games: runs.length,
      done: finished.length,
      rate: runs.length ? Math.round((finished.length / runs.length) * 1000) / 1000 : 0,
      /** Simulated seconds to the end, over the games that got there. */
      time: stats(finished.map((r) => r.t)),
      measures: Object.fromEntries(names.map((n) => [n, stats(runs.map((r) => r.numbers[n]).filter((v) => typeof v === 'number'))])),
    },
  };
}

/** `"came >= 7"` → (report) => report.came >= 7. For `clarity balance --until`. Keys may be dotted: `"lagoon.fish > 100"`. */
export function untilFromText(text) {
  const m = /^\s*([\w.]+)\s*(>=|<=|==|!=|>|<)\s*(-?\d+(?:\.\d+)?|true|false)\s*$/.exec(String(text));
  if (!m) throw new Error(`[clarity sim] cannot read the condition "${text}". Write it as: key >= number (for example "score >= 10")`);
  const [, key, op, raw] = m, want = raw === 'true' ? true : raw === 'false' ? false : Number(raw);
  const get = (report) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), report);
  const test = { '>=': (a) => a >= want, '<=': (a) => a <= want, '>': (a) => a > want, '<': (a) => a < want, '==': (a) => a === want, '!=': (a) => a !== want }[op];
  return (report) => test(get(report));
}
