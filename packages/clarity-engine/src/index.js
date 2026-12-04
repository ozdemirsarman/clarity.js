// @clarity-js/engine — a game engine for AI agents: one sentence → a game that is played and measured before it
// is handed over. A game is game.json (plain data: the kit, the look, the levels, the checks) and rules.js (the
// kit's hooks, changed where the game differs). Kits: puzzle-grid, platformer, top-down, shmup, racing, card-board,
// explore-3d and physics-toy; "blank" for rules of your own.
//
//   import { newGame, loadGame, play, fit } from '@clarity-js/engine'
//   const { game, rules } = newGame({ pitch: 'A calm marbling puzzle for one finger' })
//   const report = play(loadGame(game))          // bots play every level: finish rate, time, deaths, the checks
//   const better = fit(game)                      // play, change what fails (moves, a level), play again

import * as grid from './grid.js';
import * as platformer from './platformer.js';
import * as topdown from './topdown.js';
import * as shmup from './shmup.js';
import * as racing from './racing.js';
import * as cardboard from './cardboard.js';
import * as explore from './explore.js';
import * as physicstoy from './physicstoy.js';
import { runBot, BOTS } from './bots.js';
import { validateGame, parseFinish } from './validate.js';
import { createSim } from '@ozsarman/clarityjs/sim';

export { validateGame, jsonPlaces, KITS, STYLES } from './validate.js';
export { createArt, checkArt, ART_ROLES } from './art.js';
export { newGame, readPitch, titleOf, levelsFor, platformerLevel, pushLevel, pushLevelWith, tuneRace, tuneShed, LOOKS, lookOf } from './make.js';
export { topdownLevel } from './topdown.js';
export { shmupLevel } from './shmup.js';
export { trackPoints, buildTrack, bestLap } from './racing.js';
export { exploreLevel } from './explore.js';
export { toppleLevel, stackLevel } from './physicstoy.js';
export { compose, createSound, renderMusic, moodOf, MOODS, EFFECTS, EVENT_SOUNDS } from './sound.js';
export { runBot, BOTS } from './bots.js';
export { solveLights, search } from './grid.js';

const blank = {
  kit: { name: 'blank', title: 'Rules of your own', describe: 'No kit: setup, step, actions and won/lost are all in rules.js.', settings: {}, examples: [], input: [], continuous: false },
  create({ level, seed, hooks }) {
    const sim = createSim({ seed, setup: (ctx) => ({ won: false, lost: false, score: 0, ...(hooks.setup?.({}, ctx, level) ?? {}) }), step: (s, dt, ctx) => { hooks.step?.(s, dt, ctx); if (!s.won && hooks.won?.(s)) s.won = true; if (!s.lost && hooks.lost?.(s)) s.lost = true; }, actions: hooks.actions ?? {}, report: hooks.report });
    sim.kit = blank.kit; sim.legal = () => hooks.legal?.(sim.state) ?? []; sim.value = () => hooks.value?.(sim.state) ?? (sim.state.score ?? 0);
    return sim;
  },
};

const KIT_MODULES = { 'puzzle-grid': grid, platformer, 'top-down': topdown, shmup, racing, 'card-board': cardboard, 'explore-3d': explore, 'physics-toy': physicstoy, blank };

/** The kits, as cards: name, what it gives, its settings and goals, example pitches. */
export function kits() {
  return Object.values(KIT_MODULES).map((m) => ({ name: m.kit.name, title: m.kit.title, describe: m.kit.describe, settings: m.kit.settings, goals: m.kit.goals, level: m.kit.level, examples: m.kit.examples, input: m.kit.input }));
}

/**
 * A game ready to play: its kit, and make(levelIndex, seed) → a simulation.
 * @param {object|string} game   game.json (an object, or its text)
 * @param {object} [rules]       what rules.js exports by default (its hooks)
 */
export function loadGame(game, rules = {}) {
  const v = validateGame(game);
  if (!v.ok) { const e = new Error('game.json: ' + v.errors.map((x) => `${x.path || '(top)'}${x.line ? ` (line ${x.line})` : ''}: ${x.message}${x.fix ? ` — ${x.fix}` : ''}`).join('; ')); e.errors = v.errors; throw e; }
  const g = v.game, mod = KIT_MODULES[g.kit];
  const levels = g.levels?.length ? g.levels : [{}];
  return {
    game: g, kit: mod.kit, rules, levels,
    make: (level = 0, seed = 1) => mod.create({ game: g, level: levels[level], seed, hooks: rules }),
  };
}

/**
 * Bots play every level, a few seeds each, and the game's checks are said to pass or fail, each with why and,
 * where it can be found, the change that would make it pass.
 * @param {ReturnType<typeof loadGame>} loaded
 * @param {{ seeds?: number, bots?: string[], seconds?: number, turns?: number, fixes?: boolean }} [options]
 */
export function play(loaded, { seeds = 6, bots, seconds = 120, turns = 400, fixes = true } = {}) {
  const g = loaded.game;
  const use = bots ?? g.checks?.bots ?? BOTS;
  const want = parseFinish(g.checks?.finish ?? '>= 0.7') ?? 0.7;
  seeds = Math.min(seeds, loaded.kit.maxSeeds ?? seeds);
  const levels = loaded.levels.map((lv, i) => {
    const out = { id: lv.id ?? `l${i + 1}`, bots: {}, deaths: [] };
    for (const bot of use) {
      const runs = [];
      for (let s = 1; s <= seeds; s++) runs.push(runBot((seed) => loaded.make(i, seed), { bot, seed: s, seconds, turns }));
      const won = runs.filter((r) => r.won);
      out.bots[bot] = {
        rate: round(won.length / runs.length), games: runs.length,
        time: won.length && loaded.kit.continuous ? round(median(won.map((r) => r.t))) : null,
        moves: won.length ? Math.round(median(won.map((r) => r.moves))) : null,
        score: round(median(runs.map((r) => r.score ?? 0))),
        errors: [...new Set(runs.filter((r) => r.error).map((r) => r.error))],
      };
      if (bot === 'planner' || bot === use[use.length - 1]) out.deaths.push(...runs.flatMap((r) => r.deaths ?? []));
    }
    return out;
  });
  const checks = [];
  const plannerOf = (l) => l.bots.planner ?? l.bots[use[use.length - 1]];
  const errorsAll = levels.flatMap((l) => Object.values(l.bots).flatMap((b) => b.errors.map((e) => `${l.id}: ${e}`)));
  checks.push({ name: 'starts and does not break', pass: !errorsAll.length, value: errorsAll.length, why: errorsAll.length ? errorsAll.slice(0, 5).join('; ') : 'every bot played every level to its end' });
  for (const l of levels) {
    const p = plannerOf(l);
    const c = { name: `${l.id} can be finished`, pass: p.rate >= want, value: p.rate, want, why: `the planner finished ${Math.round(p.rate * 100)}% of ${p.games} games` };
    if (!c.pass && fixes) c.fix = suggest(loaded, loaded.levels.findIndex((x, i) => (x.id ?? `l${i + 1}`) === l.id), want, { seeds, seconds, turns });
    checks.push(c);
  }
  if (levels.length > 1) {
    const rates = levels.map((l) => plannerOf(l).rate), times = levels.map((l) => plannerOf(l).time ?? plannerOf(l).moves ?? 0);
    const harder = times.every((t, i) => i === 0 || t >= times[i - 1] * 0.8) || rates.every((r, i) => i === 0 || r <= rates[i - 1] + 0.01);
    checks.push({ name: 'gets harder', pass: harder, value: times, why: harder ? 'later levels take as long or longer' : 'a later level is much quicker than the one before it: reorder them', soft: true });
  }
  const r0 = levels[0]?.bots.random;
  if (r0) checks.push({ name: 'not finished by chance', pass: r0.rate <= 0.9, value: r0.rate, why: r0.rate <= 0.9 ? 'random moves rarely finish the first level' : 'random moves finish the first level: there is nothing to think about', soft: true });
  const ok = checks.every((c) => c.pass || c.soft);
  return { title: g.title, kit: g.kit, ok, checks, levels };
}

const round = (v) => (v == null ? null : Math.round(v * 100) / 100);
const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[(s.length >> 1) - 1] + s[s.length >> 1]) / 2) : 0; };

function rateWith(loaded, i, level, { seeds, seconds, turns }) {
  const levels = loaded.levels.map((l, k) => (k === i ? level : l));
  const tmp = { ...loaded, levels, make: (lv = 0, seed = 1) => KIT_MODULES[loaded.game.kit].create({ game: loaded.game, level: levels[lv], seed, hooks: loaded.rules }) };
  let won = 0;
  for (let s = 1; s <= seeds; s++) if (runBot((seed) => tmp.make(i, seed), { bot: 'planner', seed: s, seconds, turns }).won) won++;
  return won / seeds;
}

/** The smallest change to a level that lets the planner finish it often enough: more moves, a lower target, more time. */
function suggest(loaded, i, want, opts) {
  const lv = loaded.levels[i];
  if (loaded.game.kit === 'puzzle-grid') {
    if (lv.goal === 'match' || lv.goal == null) {
      for (const f of [0.8, 0.65, 0.5]) { const target = Math.round(((lv.target ?? 600) * f) / 10) * 10; const r = rateWith(loaded, i, { ...lv, target }, opts); if (r >= want) return { change: { target }, rate: round(r), say: `target ${lv.target} → ${target} gives ${Math.round(r * 100)}%` }; }
    }
    if (lv.moves) for (const f of [1.25, 1.5, 2, 3]) { const moves = Math.ceil(lv.moves * f); const r = rateWith(loaded, i, { ...lv, moves }, opts); if (r >= want) return { change: { moves }, rate: round(r), say: `moves ${lv.moves} → ${moves} gives ${Math.round(r * 100)}%` }; }
    if (lv.shuffle) for (const f of [0.75, 0.5]) { const shuffle = Math.max(4, Math.round(lv.shuffle * f)); const r = rateWith(loaded, i, { ...lv, shuffle }, opts); if (r >= want) return { change: { shuffle }, rate: round(r), say: `shuffle ${lv.shuffle} → ${shuffle} gives ${Math.round(r * 100)}%` }; }
    if (lv.presses) { const presses = Math.max(1, Math.round(lv.presses / 2)); const r = rateWith(loaded, i, { ...lv, presses }, opts); if (r >= want) return { change: { presses }, rate: round(r), say: `presses ${lv.presses} → ${presses} gives ${Math.round(r * 100)}%` }; }
  }
  if (loaded.game.kit === 'platformer') {
    if (lv.time) { const time = Math.round(lv.time * 1.5); const r = rateWith(loaded, i, { ...lv, time }, opts); if (r >= want) return { change: { time }, rate: round(r), say: `time ${lv.time} → ${time} s gives ${Math.round(r * 100)}%` }; }
    const map = lv.map.map((row) => row.replace(/E/g, ' ').replace(/\^/g, ' '));
    const r = rateWith(loaded, i, { ...lv, map }, opts);
    if (r >= want) return { change: { map }, rate: round(r), say: `without its walkers and spikes it gives ${Math.round(r * 100)}%` };
  }
  for (const c of KIT_MODULES[loaded.game.kit].easier?.(lv) ?? []) {
    const r = rateWith(loaded, i, { ...lv, ...c.change }, opts);
    if (r >= want) return { change: c.change, rate: round(r), say: `${c.say} gives ${Math.round(r * 100)}%` };
  }
  return { say: 'no small change found: make the level again (newGame with another pitch, or levelsFor)' };
}

/** The changes that make a level easier or harder, smallest first, for its kit: [{ change, say }]. */
export function levelChanges(game, level, way = 'easier') {
  const mod = KIT_MODULES[typeof game === 'string' ? game : game.kit];
  return (way === 'harder' ? mod?.harder : mod?.easier)?.(level) ?? [];
}

/**
 * Play the game and apply the fixes play() finds, round after round, until every check passes (or `rounds` are
 * spent). → { game, report, rounds: [{ fixed: [...] }] }
 */
export function fit(game, rules = {}, { rounds = 4, ...options } = {}) {
  let g = JSON.parse(JSON.stringify(typeof game === 'string' ? JSON.parse(game) : game));
  const log = [];
  for (let n = 0; n < rounds; n++) {
    const report = play(loadGame(g, rules), options);
    const fixes = report.checks.filter((c) => !c.pass && c.fix?.change);
    if (report.ok || !fixes.length) return { game: g, report, rounds: log };
    for (const c of fixes) {
      const id = c.name.replace(/ can be finished$/, '');
      const i = g.levels.findIndex((l, k) => (l.id ?? `l${k + 1}`) === id);
      if (i >= 0) g.levels[i] = { ...g.levels[i], ...c.fix.change };
    }
    log.push({ fixed: fixes.map((c) => `${c.name.replace(/ can be finished$/, '')}: ${c.fix.say}`) });
  }
  return { game: g, report: play(loadGame(g, rules), options), rounds: log };
}
