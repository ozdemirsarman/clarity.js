/**
 * Clarity.js — recording and replay
 *
 * A run of a game is where it started and what was done to it, in order. Kept as plain data (a
 * tape: it goes through JSON unharmed), it plays back to the same state every time, on any
 * machine: for a bug report, a test, a ghost to race, or an agent's game looked at afterwards.
 *
 *   import { recordSim, replaySim, recordPage, replayPage } from '@ozsarman/clarityjs/replay'
 *
 * The rules, when the game keeps them in a simulation (createSim): its seed, every step and
 * every action. This is exact whatever the page does.
 *
 *   const rec = recordSim(sim)
 *   …the game is played…
 *   const tape = rec.stop()
 *   const again = replaySim(createGarden, tape)      // a new simulation, taken through the same run
 *   again.report()                                   // what the first one reported, to the last digit
 *
 * The page, when the game reads input in frame callbacks: every frame of the shared clock and
 * every change of input.
 *
 *   clock.pause()                                    // record from a known start: time has not moved yet
 *   const rec = recordPage({ input })
 *   clock.resume()
 *   …
 *   const tape = rec.stop()
 *   await replayPage(tape, { input })                // on a page in the same state: the tape steps the clock
 *
 * A replay is exact when the game takes its time from the clock and its chance from a seed
 * (createRng). Math.random(), Date.now() and anything fetched while it runs are not on the tape.
 *
 * A tape: { v: 1, kind: 'sim' | 'page', seed, start, frames, events, end }
 *   frames  [dt, count, dt, count, …]: the length of every frame, runs of the same length together
 *   events  [frame, kind, …data]: what happened before that frame (0 is the first) was played
 *   end     { frames, t, check }: check is a sum of the simulation's last report
 */

import { frame, clock } from './game-loop.js';

const clone = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
const add = (frames, dt) => { const n = frames.length; if (n && frames[n - 2] === dt) frames[n - 1]++; else frames.push(dt, 1); };
const count = (frames) => { let n = 0; for (let i = 1; i < frames.length; i += 2) n += frames[i]; return n; };

/** A short sum of anything JSON can hold: two runs that end the same have the same one. */
export function checksum(value) {
  const s = JSON.stringify(value) ?? '';
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Play a tape's frames in order: before(i, kindAndData) for each event due, then each(dt, i).
 * each may return false to stop. → how many frames were played.
 */
function run(tape, upTo, event, each) {
  const { frames, events } = tape;
  let i = 0, e = 0;
  const due = () => { while (e < events.length && events[e][0] <= i) { const [, kind, ...data] = events[e++]; event(kind, data); } };
  for (let k = 0; k < frames.length && i < upTo; k += 2) {
    for (let n = 0; n < frames[k + 1] && i < upTo; n++) { due(); if (each(frames[k], i) === false) return i + 1; i++; }
  }
  if (i >= count(frames)) due();                       // what was done after the last frame
  return i;
}

// ─── the rules ────────────────────────────────────────────────────────────────

/**
 * Record a simulation from now: every step it takes and every action taken on it.
 * The simulation needs step(dt) and act(name, …args), as createSim() makes them.
 * @returns {{ frames: number, stop(): object }} stop() ends the recording and gives the tape
 */
export function recordSim(sim) {
  if (!sim || typeof sim.step !== 'function' || typeof sim.act !== 'function') throw new Error('[clarity replay] recordSim needs a simulation with step(dt) and act(name, …args): one from createSim()');
  const frames = [], events = [], step = sim.step, act = sim.act;
  // begun part-way through a game: keep the moment, so a replay can start from it
  const from = sim.steps > 0 && typeof sim.snapshot === 'function' ? sim.snapshot() : null;
  let n = 0, on = true;
  sim.step = (dt) => { if (dt > 0) { add(frames, dt); n++; } return step.call(sim, dt); };
  sim.act = (name, ...args) => { events.push([n, 'act', name, clone(args)]); return act.call(sim, name, ...args); };
  return {
    get frames() { return n; },
    stop() {
      if (on) { on = false; sim.step = step; sim.act = act; }
      return { v: 1, kind: 'sim', seed: sim.seed, from, start: 0, frames, events, end: { frames: n, t: sim.t, check: checksum(sim.report()) } };
    },
  };
}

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
export function replaySim(make, tape, { frames = Infinity, verify = true, onFrame = null } = {}) {
  if (!tape || tape.kind !== 'sim') throw new Error('[clarity replay] replaySim needs a tape from recordSim()');
  const sim = typeof make === 'function' ? make({ seed: tape.seed }) : make;
  if (tape.from) sim.restore(tape.from);
  const played = run(tape, frames, (kind, [name, args]) => { if (kind === 'act') sim.act(name, ...clone(args)); }, (dt, i) => { sim.step(dt); onFrame?.(sim, i); });
  if (verify && played >= tape.end.frames && checksum(sim.report()) !== tape.end.check) {
    throw new Error('[clarity replay] the replay did not end where the recording did. The rules are not the same every time: look for Math.random(), Date.now(), or state kept outside the simulation');
  }
  return sim;
}

// ─── the page ─────────────────────────────────────────────────────────────────

/**
 * Record the page from now: the length of every frame of the shared clock, and every change of
 * `input` (from createInput). Start it before time moves if the replay is to begin on a fresh page.
 * @param {object} [options]
 * @param {object} [options.input]
 * @param {number|string} [options.seed]   kept on the tape for you: the seed the game was started with
 * @returns {{ frames: number, note(kind, …data): void, stop(): object }}
 *   note(): put something of your own on the tape (a button that started the game); replayPage hands it back to `on[kind]`
 */
export function recordPage({ input = null, seed } = {}) {
  const frames = [], events = [], start = clock.elapsed;
  let n = 0, on = true;
  // last in every frame: a change made while frame n runs (a gamepad read) belongs before frame n
  const stopFrames = frame((dt) => { add(frames, dt); n++; }, { priority: 1e9 });
  const stopInput = input ? input.listen((kind, ...data) => events.push([n, kind, ...clone(data)])) : null;
  return {
    get frames() { return n; },
    note(kind, ...data) { events.push([n, String(kind), ...clone(data)]); },
    stop() {
      if (on) { on = false; stopFrames(); stopInput?.(); }
      return { v: 1, kind: 'page', seed, start, frames, events, end: { frames: n, t: clock.elapsed } };
    },
  };
}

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
export function replayPage(tape, { input = null, speed = 1, frames = Infinity, on = {}, onFrame = null } = {}) {
  if (!tape || tape.kind !== 'page') throw new Error('[clarity replay] replayPage needs a tape from recordPage()');
  clock.pause(); clock.elapsed = tape.start;
  input?.mute(true);
  const event = (kind, data) => { if (on[kind]) on[kind](...data); else input?.feed(kind, ...data); };
  const done = (n) => { input?.mute(false); return n; };
  if (!(speed > 0) || speed === Infinity || typeof requestAnimationFrame !== 'function') {
    return Promise.resolve(done(run(tape, frames, event, (dt, i) => { clock.step(dt); onFrame?.(i); })));
  }
  // at the speed of the screen: a few of the tape's frames for each of its own
  const list = [];
  for (let k = 0; k < tape.frames.length; k += 2) for (let n = 0; n < tape.frames[k + 1]; n++) list.push(tape.frames[k]);
  const total = Math.min(list.length, frames);
  let i = 0, e = 0, owed = 0;
  const due = () => { while (e < tape.events.length && tape.events[e][0] <= i) { const [, kind, ...data] = tape.events[e++]; event(kind, data); } };
  return new Promise((resolve) => {
    const tick = () => {
      for (owed += speed; owed >= 1 && i < total; owed--) { due(); clock.step(list[i]); onFrame?.(i); i++; }
      if (i < total) requestAnimationFrame(tick);
      else { if (i >= list.length) due(); resolve(done(i)); }
    };
    requestAnimationFrame(tick);
  });
}
