// @clarity-js/engine — the racing kit: a closed track, a car that grips and slides, laps, and rivals to beat.
//
// A level is plain data: the track's control points (a closed curve through them), its width, the laps, the rivals
// and how fast they go (a share of the fastest they could lap), and the place to finish in.
//
//   { "id": "l1", "track": [[0, -40], [38, -12], [24, 34], [-26, 30], [-40, -10]], "width": 9, "laps": 2,
//     "rivals": 3, "rivalPace": 0.82, "place": 1 }
//
// Input is held: input(steer, throttle), each from −1 to 1 (a throttle below 0 brakes). Off the track the grass
// slows the car. Rivals keep to the racing line; they do not crash into you.

import { createSim } from '@ozsarman/clarityjs/sim';
import { DT, clamp, round3, settingsFor, hooked } from './common.js';

export const kit = {
  name: 'racing',
  title: 'Racing',
  describe: 'A closed track, a car that grips and slides, laps, and rivals to finish ahead of.',
  settings: {
    top: { value: 30, min: 8, max: 80, unit: 'units/s' },
    accel: { value: 16, min: 4, max: 60, unit: 'units/s²' },
    brake: { value: 30, min: 4, max: 90, unit: 'units/s²' },
    turn: { value: 2.3, min: 0.5, max: 6, unit: 'rad/s' },
    grip: { value: 6, min: 0.5, max: 20 },
    grass: { value: 0.45, min: 0.05, max: 1, unit: 'of top speed' },
  },
  level: { track: [[0, -40], [38, -12], [24, 34], [-26, 30], [-40, -10]], width: 9, laps: 2, rivals: 3, rivalPace: 0.8, place: 1 },
  examples: ['A night race along the coast road', 'Toy cars round a kitchen table track', 'Drift through a neon city circuit'],
  input: ['keys', 'touch', 'pad'],
  continuous: true,
  controls: 'axes',
};

/** The centre line, sampled evenly: points, headings, the length so far, and how sharply it bends. */
export function buildTrack(points, samples = 240) {
  const p = points.map(([x, y]) => ({ x, y })), n = p.length;
  const at = (i) => p[((i % n) + n) % n];
  const raw = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const t2 = t * t, t3 = t2 * t;
    raw.push({ x: 0.5 * (2 * b.x + (-a.x + c.x) * t + (2 * a.x - 5 * b.x + 4 * c.x - d.x) * t2 + (-a.x + 3 * b.x - 3 * c.x + d.x) * t3), y: 0.5 * (2 * b.y + (-a.y + c.y) * t + (2 * a.y - 5 * b.y + 4 * c.y - d.y) * t2 + (-a.y + 3 * b.y - 3 * c.y + d.y) * t3) });
  }
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i % raw.length].x - raw[i - 1].x, raw[i % raw.length].y - raw[i - 1].y));
  const total = cum[raw.length], out = [];
  let j = 0;
  for (let k = 0; k < samples; k++) {
    const s = (k / samples) * total;
    while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1), a = raw[j], b = raw[(j + 1) % raw.length];
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, s });
  }
  for (let k = 0; k < samples; k++) { const a = out[(k - 1 + samples) % samples], b = out[(k + 1) % samples]; out[k].h = Math.atan2(b.y - a.y, b.x - a.x); }
  for (let k = 0; k < samples; k++) { let d = out[(k + 1) % samples].h - out[(k - 1 + samples) % samples].h; d = Math.atan2(Math.sin(d), Math.cos(d)); out[k].bend = Math.abs(d) / ((total / samples) * 2); }
  return { pts: out, total, n: samples };
}

/** The nearest sample to (x, y), searched near a guess. → { i, off } (off: how far from the centre line, signed) */
function nearest(track, x, y, guess) {
  const n = track.n;
  let bi = guess, bd = Infinity;
  const span = guess == null ? n : 30;
  for (let k = -span; k <= span; k++) {
    const i = guess == null ? (k + span) % n : ((guess + k) % n + n) % n, p = track.pts[i], d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; bi = i; }
  }
  const p = track.pts[bi], side = Math.sign(Math.cos(p.h) * (y - p.y) - Math.sin(p.h) * (x - p.x)) || 1;
  return { i: bi, off: side * Math.sqrt(bd) };
}

/** The fastest a car can take the bend at sample i, by the grip. */
const cornerSpeed = (cfg, bend) => Math.min(cfg.top, Math.sqrt((cfg.grip * 2.2) / Math.max(bend, 1e-4)));

function setup(level, cfg, rng) {
  const track = buildTrack(level.track ?? kit.level.track);
  const p0 = track.pts[0], laps = clamp(Math.round(level.laps ?? 2), 1, 9);
  const rivals = [];
  const pace = clamp(level.rivalPace ?? 0.8, 0.3, 1.1);
  for (let r = 0; r < clamp(Math.round(level.rivals ?? 3), 0, 7); r++) rivals.push({ d: -(r + 1) * 6, pace: pace * (0.96 + rng() * 0.08), done: false, at: 0, wob: rng() * 6.28 });
  return {
    cfg, track: { pts: track.pts.map((p) => ({ x: round3(p.x), y: round3(p.y), h: round3(p.h), bend: round3(p.bend) })), total: track.total, n: track.n },
    width: clamp(level.width ?? 9, 3, 30), laps, place: clamp(Math.round(level.place ?? 1), 1, rivals.length + 1),
    x: p0.x - Math.cos(p0.h) * 3, y: p0.y - Math.sin(p0.h) * 3, h: p0.h, vx: 0, vy: 0, steer: 0, throttle: 0,
    i: track.n - Math.max(1, Math.round(3 / (track.total / track.n))), d: -3, lap: 0, rivals, t: 0, off: 0, grassT: 0, finished: null, deaths: [], score: 0, won: false, lost: false,
    time: Number(level.time ?? 0) || laps * (track.total / (cfg.top * 0.45)) + 20,
  };
}

function step(s, dt, ctx) {
  if (s.won || s.lost) return;
  const cfg = s.cfg, tr = s.track;
  s.t += dt;
  // the car: speed along its heading, a slide across it that grip takes away
  const fwd = Math.cos(s.h) * s.vx + Math.sin(s.h) * s.vy, side = -Math.sin(s.h) * s.vx + Math.cos(s.h) * s.vy;
  const near = nearest(tr, s.x, s.y, s.i), onGrass = Math.abs(near.off) > s.width / 2;
  const top = cfg.top * (onGrass ? cfg.grass : 1);
  let f = fwd;
  if (s.throttle >= 0) f += s.throttle * cfg.accel * dt * (1 - Math.max(0, f) / top); else f += s.throttle * cfg.brake * dt;
  if (f > top) f -= (f - top) * Math.min(1, dt * 3);
  f = clamp(f, -6, cfg.top * 1.05);
  f *= 1 - dt * 0.15;
  const grip = cfg.grip * (onGrass ? 0.5 : 1);
  const sd = side * Math.max(0, 1 - grip * dt);
  // the wheel turns the car no faster than the grip holds it: a bend taken too fast runs wide
  const aMax = cfg.grip * 2.2 * (onGrass ? 0.6 : 1);
  s.h += s.steer * Math.min(cfg.turn, aMax / Math.max(Math.abs(f), 1)) * dt * clamp(Math.abs(f) / 6, 0, 1) * Math.sign(f || 1);
  s.vx = Math.cos(s.h) * f - Math.sin(s.h) * sd; s.vy = Math.sin(s.h) * f + Math.cos(s.h) * sd;
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (onGrass) s.grassT += dt;
  // a wall far off the track (twice its width) stops the car
  const n2 = nearest(tr, s.x, s.y, near.i);
  if (Math.abs(n2.off) > s.width * 1.6) { const p = tr.pts[n2.i]; s.x = p.x - Math.sin(p.h) * Math.sign(n2.off) * s.width * 1.5 * -1; s.y = p.y + Math.cos(p.h) * Math.sign(n2.off) * s.width * 1.5; s.vx *= 0.2; s.vy *= 0.2; s.deaths.push({ x: round3(s.x), y: round3(s.y), why: 'wall', t: round3(s.t) }); ctx.emit({ type: 'crash' }); }
  // how far round: the distance along the line, laps counted as it wraps
  const prev = s.i; s.i = n2.i; s.off = n2.off;
  let step_ = s.i - prev; if (step_ > tr.n / 2) step_ -= tr.n; if (step_ < -tr.n / 2) step_ += tr.n;
  s.d += step_ * (tr.total / tr.n);
  const lap = Math.floor(Math.max(0, s.d) / tr.total);
  if (lap > s.lap) { s.lap = lap; ctx.emit({ type: 'lap', lap }); }
  // rivals along the line, at the speed the bends allow times their pace
  for (const r of s.rivals) {
    if (r.done) continue;
    const k = ((Math.floor(((r.d % tr.total) + tr.total) % tr.total / tr.total * tr.n)) + tr.n) % tr.n;
    let slow = cfg.top;
    for (let a = 0; a < 14; a++) slow = Math.min(slow, cornerSpeed(cfg, tr.pts[(k + a) % tr.n].bend));
    r.v = (r.v ?? 0) + clamp(slow * r.pace - (r.v ?? 0), -cfg.brake * dt, cfg.accel * dt * 0.9);
    r.d += r.v * dt;
    if (r.d >= s.laps * tr.total) { r.done = true; r.at = s.t; ctx.emit({ type: 'rival-finished' }); }
  }
  if (s.d >= s.laps * tr.total) {
    const ahead = s.rivals.filter((r) => r.done).length;
    s.finished = ahead + 1;
    if (s.finished <= s.place) { s.won = true; s.score = Math.max(0, Math.round(1000 - s.t * 5)) + (s.place - s.finished) * 200; ctx.emit({ type: 'won', place: s.finished }); }
    else { s.lost = true; ctx.emit({ type: 'lost', why: 'place', place: s.finished }); }
  }
  if (!s.won && !s.lost && s.t >= s.time) { s.lost = true; ctx.emit({ type: 'lost', why: 'time' }); }
}

const ACTIONS = {
  /** Hold the wheel (steer −1 left … 1 right) and the pedals (throttle 1, brake −1). */
  input(s, ctx, steer = 0, throttle = 0) { s.steer = clamp(Number(steer) || 0, -1, 1); s.throttle = clamp(Number(throttle) || 0, -1, 1); },
  stop(s) { s.steer = 0; s.throttle = 0; },
};

const placeNow = (s) => 1 + s.rivals.filter((r) => r.d > s.d).length;

function value(s) {
  if (s.won) return 1e6 - s.t;
  if (s.lost) return -1e6;
  return s.d * 3 - placeNow(s) * 20 - Math.max(0, Math.abs(s.off) - s.width / 2) * 6;
}

/** Steer to a point on the line ahead (further at speed) and drive at the speed the bends ahead allow. */
function drive(s, { look = 1, careful = true } = {}) {
  const tr = s.track, speed = Math.hypot(s.vx, s.vy);
  const ahead = Math.round((6 + speed * 0.45 * look) / (tr.total / tr.n));
  const p = tr.pts[(s.i + ahead) % tr.n];
  let want = Math.atan2(p.y - s.y, p.x - s.x) - s.h; want = Math.atan2(Math.sin(want), Math.cos(want));
  const steer = clamp(want * 2.2, -1, 1);
  if (!careful) return [steer, 1];
  let limit = s.cfg.top;
  const span = Math.round((speed * speed / (2 * s.cfg.brake) + 8) / (tr.total / tr.n));
  for (let a = 0; a <= span; a++) {
    const v = cornerSpeed(s.cfg, tr.pts[(s.i + a) % tr.n].bend), d = a * (tr.total / tr.n);
    limit = Math.min(limit, Math.sqrt(v * v + 2 * s.cfg.brake * 0.85 * d));
  }
  return [steer, speed < limit - 0.5 ? 1 : speed > limit + 1 ? -1 : 0.2];
}

export const bots = {
  random(sim, rng, memo) {
    if (!memo.in || rng.chance(0.2)) memo.in = [rng.range(-1, 1), rng.pick([1, 1, 0.5, -1])];
    return { act: 'input', args: memo.in, for: 0.1 };
  },
  greedy(sim) { return { act: 'input', args: drive(sim.state, { look: 0.6, careful: false }), for: 0.1 }; },
  planner(sim) { return { act: 'input', args: drive(sim.state, { look: 1, careful: true }), for: 0.1 }; },
};

export function create({ game, level, seed = 1, hooks = {} }) {
  const cfg = settingsFor(kit.settings, game), h = hooked(hooks, ACTIONS);
  const sim = createSim({
    seed,
    setup: (ctx) => { const s = setup(level, cfg, ctx.rng); hooks.setup?.(s, ctx, level); return s; },
    step: (s, dt, ctx) => { step(s, dt, ctx); hooks.step?.(s, dt, ctx); h.end(s, ctx); },
    actions: h.actions,
    report: (s) => ({
      won: s.won, lost: s.lost, x: round3(s.x), y: round3(s.y), heading: round3(s.h), speed: round3(Math.hypot(s.vx, s.vy)),
      lap: Math.min(s.lap + 1, s.laps), laps: s.laps, place: s.finished ?? placeNow(s), of: s.rivals.length + 1, want: s.place,
      progress: round3(Math.max(0, s.d) / (s.laps * s.track.total)), offTrack: Math.abs(s.off) > s.width / 2, t: round3(s.t),
      score: hooks.score ? hooks.score(s) : s.score, deaths: s.deaths.length,
    }),
  });
  sim.kit = kit; sim.bots = bots;
  sim.value = () => (hooks.value ? hooks.value(sim.state) : value(sim.state));
  return sim;
}

// ─── levels ──────────────────────────────────────────────────────────────────

/** A closed track round a middle: points at even angles, each at a radius with some chance in it. */
export function trackPoints(rng, { points = 9, radius = 55, wobble = 0.35 } = {}) {
  const out = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2 + rng.range(-0.12, 0.12), r = radius * (1 - wobble / 2 + rng() * wobble);
    out.push([Math.round(Math.cos(a) * r * 10) / 10, Math.round(Math.sin(a) * r * 0.8 * 10) / 10]);
  }
  return out;
}

/** The fastest lap a careful driver makes on a track (the planner, alone): for setting the rivals' pace. */
export function bestLap(level, game = {}) {
  const sim = create({ game, level: { ...level, rivals: 0, laps: 1, place: 1 }, seed: 1 });
  for (let t = 0; t < 300 && !sim.state.won && !sim.state.lost; t += 0.1) { sim.act('input', ...drive(sim.state)); for (let k = 0; k < 6; k++) sim.step(DT); }
  return sim.state.won ? sim.state.t : null;
}

/** Easier versions of a level, the smallest change first (for play()'s fixes). */
export function easier(lv) {
  const pace = lv.rivalPace ?? 0.8, out = [];
  for (const d of [0.05, 0.1, 0.2]) out.push({ change: { rivalPace: Math.round((pace - d) * 100) / 100 }, say: `rivals' pace ${pace} → ${Math.round((pace - d) * 100) / 100}` });
  if ((lv.place ?? 1) <= (lv.rivals ?? 3)) out.push({ change: { place: (lv.place ?? 1) + 1 }, say: `finish in the first ${(lv.place ?? 1) + 1}` });
  return out;
}
export function harder(lv) {
  const pace = lv.rivalPace ?? 0.8, out = [{ change: { rivalPace: Math.min(1.1, Math.round((pace + 0.04) * 100) / 100) }, say: `rivals' pace ${pace} → ${Math.min(1.1, Math.round((pace + 0.04) * 100) / 100)}` }];
  if ((lv.place ?? 1) > 1) out.push({ change: { place: lv.place - 1 }, say: `finish in the first ${lv.place - 1}` });
  return out;
}
