// @clarity-js/engine — bots that play a game by its rules (never by its page): thousands of moves a second.
//
//   random   any legal move (or any input): the game must not break, whatever is pressed
//   greedy   the move that does best right now: is the game easy?
//   planner  looks ahead (search, or tries each input and plays on): can the game be finished?

import { createRng } from '@ozsarman/clarityjs/sim';
import { search } from './grid.js';

const DT = 1 / 60;

function tryMove(sim, m) {
  const snap = sim.snapshot(), n = sim.log.length;
  sim.act(m.act, ...m.args);
  const v = sim.value();
  sim.restore(snap); sim.log.length = n;
  return v;
}

// ─── turn by turn (puzzle-grid) ──────────────────────────────────────────────

const turnBots = {
  random(sim, rng) { const l = sim.legal(); return l.length ? rng.pick(l) : null; },
  greedy(sim, rng) {
    const l = sim.legal();
    if (!l.length) return null;
    let best = -Infinity, pick = [];
    for (const m of l) { const v = tryMove(sim, m); if (v > best + 1e-9) { best = v; pick = [m]; } else if (Math.abs(v - best) <= 1e-9) pick.push(m); }
    return rng.pick(pick);
  },
  planner(sim, rng, memo) {
    const s = sim.state;
    if (s.goal === 'push' || s.goal === 'slide' || s.goal === 'lights') {
      if (!memo.failed && (!memo.plan || memo.at !== sim.log.length)) {
        const found = search(sim, { budget: memo.budget ?? 40000 });
        if (!found) memo.failed = true;
        memo.plan = found ?? []; memo.at = sim.log.length;
      }
      const m = memo.plan.shift();
      if (m) { memo.at = sim.log.length + 1; return m; }
      return turnBots.greedy(sim, rng);
    }
    // match: two moves ahead, by the points they make
    const l = sim.legal();
    if (!l.length) return null;
    let best = -Infinity, pick = l[0];
    for (const m of l) {
      const snap = sim.snapshot(), n = sim.log.length;
      sim.act(m.act, ...m.args);
      let v = sim.value();
      if (!sim.state.won && !sim.state.lost) { const l2 = sim.legal(); let b2 = -Infinity; for (const m2 of l2.slice(0, 40)) b2 = Math.max(b2, tryMove(sim, m2)); if (Number.isFinite(b2)) v = v * 0.4 + b2 * 0.6; }
      sim.restore(snap); sim.log.length = n;
      if (v > best) { best = v; pick = m; }
    }
    return pick;
  },
};

// ─── in real time (platformer) ───────────────────────────────────────────────

function reflex(sim, memo) {
  const k = sim.sense();
  const jump = k.wall || k.gap || k.spikes || k.walker || k.doorAbove;
  if (jump && k.onGround) memo.hold = 0.32;
  memo.hold = Math.max(0, (memo.hold ?? 0) - 0.1);
  return { dir: k.dir, jump: memo.hold > 0 };
}

function holdFor(sim, dir, jump, seconds) {
  sim.act('input', dir, jump);
  for (let t = 0; t < seconds && !sim.state.won && !sim.state.lost; t += DT) sim.step(DT);
}

const liveBots = {
  random(sim, rng, memo) { if (!memo.in || rng.chance(0.3)) memo.in = { dir: rng.pick([-1, 0, 1, 1]), jump: rng.chance(0.3) }; return memo.in; },
  greedy(sim, rng, memo) { return reflex(sim, memo); },
  planner(sim, rng, memo) {
    // each input held for a moment (a short hop, a full jump, none), then played on by reflex: the best end wins
    const st = sim.state;
    memo.seen ??= { x: st.x, t: st.t };
    const stuck = st.t - memo.seen.t > 3;
    if (Math.abs(st.x - memo.seen.x) > 1.5) memo.seen = { x: st.x, t: st.t };
    let best = -Infinity, pick = null;
    for (const dir of [1, -1, 0]) for (const hop of [0, 0.08, 0.3]) {
      const snap = sim.snapshot(), n = sim.log.length, m = { hold: 0 };
      if (hop) { holdFor(sim, dir, true, hop); holdFor(sim, dir, false, 0.3 - hop); } else holdFor(sim, dir, false, 0.3);
      for (let i = 0; i < 12 && !sim.state.won && !sim.state.lost; i++) { const r = reflex(sim, m); holdFor(sim, r.dir, r.jump, 0.1); }
      let v = sim.value();
      if (stuck) v += rng() * 200;                // round and round in one place: try something else
      sim.restore(snap); sim.log.length = n;
      if (v > best) { best = v; pick = { dir, hop }; }
    }
    memo.queue = pick.hop ? [{ dir: pick.dir, jump: true }, ...(pick.hop > 0.1 ? [{ dir: pick.dir, jump: true }, { dir: pick.dir, jump: true }] : [])] : [];
    return memo.queue.shift() ?? { dir: pick.dir, jump: false };
  },
};

export const BOTS = ['random', 'greedy', 'planner'];

/**
 * Play one game with a bot. → { bot, seed, won, lost, t, moves, score, deaths, error }
 * @param {() => object} make   makes the game's simulation (create() of its kit, at this seed)
 * @param {{ bot: string, seed?: any, seconds?: number, turns?: number, budget?: number }} options
 */
export function runBot(make, { bot = 'planner', seed = 1, seconds = 120, turns = 400, budget } = {}) {
  const rng = createRng('bot/' + bot + '/' + seed);
  let sim;
  try { sim = make(seed); } catch (e) { return { bot, seed, won: false, lost: false, error: 'it does not start: ' + e.message }; }
  const memo = { budget };
  const out = (extra = {}) => {
    const r = sim.report();
    return { bot, seed, won: !!r.won, lost: !!r.lost, t: Math.round((sim.state.t ?? sim.t) * 100) / 100, moves: sim.log.length, score: r.score ?? 0, deaths: sim.state.deaths ? sim.state.deaths.map((d) => ({ x: d.x, y: d.y, why: d.why })) : [], progress: r.progress, ...extra };
  };
  try {
    const own = sim.bots?.[bot];
    if (sim.bots && !own) throw new Error(`no bot "${bot}" (${Object.keys(sim.bots).join(', ')})`);
    if (own && sim.kit.continuous) {
      // the kit's own bot: a decision ({ act, args, for: seconds }) and the game played on for that long
      for (let t = 0; t < seconds && !sim.state.won && !sim.state.lost;) {
        const d = memo.queue?.length ? memo.queue.shift() : own(sim, rng, memo);
        if (d?.act) sim.act(d.act, ...(d.args ?? []));
        const f = d?.for ?? 0.1;
        for (let k = 0; k < f - 1e-9 && !sim.state.won && !sim.state.lost; k += DT) sim.step(DT);
        t += f;
      }
    } else if (own) {
      for (let i = 0; i < turns && !sim.state.won && !sim.state.lost; i++) {
        const d = own(sim, rng, memo);
        if (!d) break;
        sim.act(d.act, ...(d.args ?? []));
        sim.step(DT);
      }
    } else if (sim.kit.continuous) {
      const pick = liveBots[bot];
      if (!pick) throw new Error(`no bot "${bot}" (${BOTS.join(', ')})`);
      for (let t = 0; t < seconds && !sim.state.won && !sim.state.lost; t += 0.1) {
        const d = memo.queue?.length ? memo.queue.shift() : pick(sim, rng, memo);
        holdFor(sim, d.dir, d.jump, 0.1);
      }
    } else {
      const pick = turnBots[bot];
      if (!pick) throw new Error(`no bot "${bot}" (${BOTS.join(', ')})`);
      for (let i = 0; i < turns && !sim.state.won && !sim.state.lost; i++) {
        const m = pick(sim, rng, memo);
        if (!m) break;
        sim.act(m.act, ...m.args);
        sim.step(DT);
      }
    }
    return out();
  } catch (e) {
    return out({ error: String(e?.message ?? e) });
  }
}
