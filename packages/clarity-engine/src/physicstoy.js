// @clarity-js/engine — the physics toy kit: throw to topple, or stack to build — on Clarity's own physics.
//
// Two goals (a level's `goal`), side on (x across, y up; everything stays in one plane):
//   topple  blocks stand on the ground with targets among them; throw a ball (`shots` of them) to knock every
//           target off its place. throw(angle, power): angle in degrees above the ground, power 0 … 1.
//   stack   pieces come one at a time; drop each above the platform (drop(x)); reach `height` with the stack
//           standing. A piece that falls off the platform ends the game.
//
//   { "id": "l1", "goal": "topple", "blocks": [[x, y, w, h], …], "targets": [[x, y, size], …], "shots": 3 }
//   { "id": "l1", "goal": "stack", "platform": 4, "pieces": [[w, h], …], "height": 4 }

import { createSim } from '@ozsarman/clarityjs/sim';
import { createPhysics } from '@ozsarman/clarityjs/physics';
import { DT, clamp, round3, settingsFor, hooked } from './common.js';

export const kit = {
  name: 'physics-toy',
  title: 'Physics toy',
  describe: 'Throw to topple a tower of blocks and targets, or stack pieces into a tower that stands — on Clarity\'s own physics.',
  goals: ['topple', 'stack'],
  settings: {
    gravity: { value: 9.81, min: 2, max: 30, unit: 'm/s²' },
    launch: { value: 16, min: 4, max: 40, unit: 'm/s at full power' },
    ball: { value: 0.35, min: 0.1, max: 1.2, unit: 'm' },
    friction: { value: 0.6, min: 0, max: 1.5 },
  },
  level: {
    topple: { blocks: [[10, 0.5, 0.5, 1], [11.5, 0.5, 0.5, 1], [10.75, 1.15, 2.2, 0.3]], targets: [[10.75, 1.65, 0.6]], shots: 3 },
    stack: { platform: 3, pieces: [[2, 0.5], [1.6, 0.5], [1.4, 0.6], [1, 0.6], [0.8, 0.8]], height: 2.4 },
  },
  examples: ['Knock down the tea-glass tower with a few throws', 'Stack the parcels high without letting one fall', 'Topple the paper lanterns off the market stall'],
  input: ['drag', 'tap', 'keys'],
  continuous: true,
  maxSeeds: 3,          // the physics has no chance in it: more seeds play the same throws again
};

const LAUNCH = { x: 1.5, y: 1.2 };
const DEPTH = 1;

/** The world of a level: the bodies (made again on restore), and where each target stood. */
function build(s) {
  const cfg = s.cfg, world = createPhysics({ gravity: [0, -cfg.gravity, 0], iterations: 8 });
  world.body({ shape: 'box', size: [200, 2, 20], position: [0, -1, 0], friction: cfg.friction, name: 'ground' });
  const bodies = [];
  if (s.goal === 'topple') {
    for (const [x, y, w, h] of s.blocks) bodies.push(world.body({ shape: 'box', size: [w, h, DEPTH], position: [x, y, 0], mass: w * h * 6, friction: cfg.friction, restitution: 0.05, name: 'block' }));
    for (const [x, y, size] of s.targets) bodies.push(world.body({ shape: 'box', size: [size, size, DEPTH], position: [x, y, 0], mass: size * size * 4, friction: cfg.friction, restitution: 0.1, name: 'target' }));
  } else {
    world.body({ shape: 'box', size: [s.platform, 1, 4], position: [s.px, 0.5, 0], friction: 0.9, name: 'platform' });
  }
  return { world, bodies };
}

function setup(level, cfg) {
  const goal = level.goal ?? 'topple';
  const base = { ...kit.level[goal], ...level };
  const s = { goal, cfg, won: false, lost: false, t: 0, used: 0, score: 0, deaths: [], settle: 0, busy: false, best: 0 };
  if (goal === 'topple') Object.assign(s, { blocks: base.blocks, targets: base.targets, shots: clamp(Math.round(base.shots ?? 3), 1, 12), down: 0, balls: [] });
  else Object.assign(s, { platform: clamp(base.platform ?? 3, 0.5, 12), px: 8, pieces: base.pieces, next: 0, height: clamp(base.height ?? 2, 0.3, 20), top: 1, placed: [], stood: 0 });
  return s;
}

/** Each target is down when it has moved off its place (fallen a third of its size, or left by more than its size). */
function countDown(s, phys) {
  let down = 0;
  s.targets.forEach(([x, y, size], i) => { const b = phys.bodies[s.blocks.length + i]; if (b && (b.position[1] < y - size * 0.33 || Math.abs(b.position[0] - x) > size * 1.2 || b.position[1] < 0)) down++; });
  return down;
}

function stackTop(s, phys) {
  let top = 1;
  for (const b of phys.bodies) if (b.position[1] > 0.6 && Math.abs(b.position[0] - s.px) < s.platform * 0.5 + 1) top = Math.max(top, b.position[1] + b.shape.half[1]);
  return top;
}

// at rest: every block, target and piece still; a ball only counts while it is near the toys and moving fast
const still = (phys) => phys.world.bodies.every((b) => !b.invMass || b.sleeping || (b.name === 'ball' ? Math.hypot(...b.velocity) < 1.5 : Math.hypot(...b.velocity) < 0.08 && Math.hypot(...b.angularVelocity) < 0.15));

function step(s, dt, ctx, phys) {
  if (s.won || s.lost) return;
  s.t += dt;
  phys.world.step(dt);
  // the plane: nothing drifts out of it, nothing turns but about the axis toward the eye
  for (const b of phys.world.bodies) if (b.invMass) { b.position[2] = 0; b.velocity[2] = 0; b.angularVelocity[0] = 0; b.angularVelocity[1] = 0; const q = b.quaternion, l = Math.hypot(q[2], q[3]) || 1; b.quaternion = [0, 0, q[2] / l, q[3] / l]; }
  if (!s.busy) return;
  s.settle += dt;
  if (s.settle < 0.6 || (!still(phys) && s.settle < 6)) return;
  s.busy = false; s.settle = 0;
  if (s.goal === 'topple') {
    s.down = countDown(s, phys);
    ctx.emit({ type: 'settled', down: s.down });
    if (s.down >= s.targets.length) { s.won = true; s.score = 200 * s.shots + 100; ctx.emit({ type: 'won', shotsLeft: s.shots }); }
    else if (s.shots <= 0) { s.lost = true; ctx.emit({ type: 'lost', why: 'shots' }); }
  } else {
    const fell = phys.bodies.some((b) => b.position[1] < 0.5);
    s.top = round3(stackTop(s, phys));
    s.best = Math.max(s.best, s.top - 1);
    ctx.emit({ type: 'settled', top: s.top });
    if (fell) { s.lost = true; s.deaths.push({ x: s.px, y: 0, why: 'fell', t: round3(s.t) }); ctx.emit({ type: 'lost', why: 'fell' }); }
    else if (s.top - 1 >= s.height) { s.won = true; s.score = 300 + (s.pieces.length - s.next) * 100; ctx.emit({ type: 'won' }); }
    else if (s.next >= s.pieces.length) { s.lost = true; ctx.emit({ type: 'lost', why: 'pieces' }); }
  }
}

function makeActions(phys) {
  return {
    /** topple: throw the ball at an angle (degrees above the ground) with a power from 0 to 1. */
    throw(s, ctx, angle = 45, power = 0.8) {
      if (s.goal !== 'topple' || s.busy || s.won || s.lost || s.shots <= 0) return false;
      const a = clamp(Number(angle) || 45, 0, 89) * Math.PI / 180, v = clamp(Number(power) || 0, 0.05, 1) * s.cfg.launch;
      phys.balls.push(phys.world.body({ shape: 'sphere', radius: s.cfg.ball, position: [LAUNCH.x, LAUNCH.y, 0], velocity: [Math.cos(a) * v, Math.sin(a) * v, 0], mass: 2, restitution: 0.3, friction: 0.4, name: 'ball' }));
      s.shots--; s.used++; s.busy = true; s.settle = 0;
      ctx.emit({ type: 'throw', angle: round3(a * 180 / Math.PI), power: round3(v / s.cfg.launch) });
      return true;
    },
    /** stack: drop the next piece with its middle at x (the platform's middle is x 8). */
    drop(s, ctx, x = 8) {
      if (s.goal !== 'stack' || s.busy || s.won || s.lost || s.next >= s.pieces.length) return false;
      const [w, h] = s.pieces[s.next];
      const top = stackTop(s, phys);
      phys.bodies.push(phys.world.body({ shape: 'box', size: [w, h, DEPTH], position: [clamp(Number(x) || 8, s.px - 6, s.px + 6), top + h / 2 + 0.4, 0], mass: w * h * 2, friction: s.cfg.friction + 0.2, restitution: 0.02, name: 'piece' }));
      s.next++; s.used++; s.busy = true; s.settle = 0;
      ctx.emit({ type: 'drop', x: round3(x) });
      return true;
    },
  };
}

function value(s) {
  if (s.won) return 1e6 + (s.shots ?? 0) * 1000 - s.used;
  if (s.lost) return -1e6;
  return s.goal === 'topple' ? s.down * 100 + s.shots * 10 : (s.top - 1) * 100 + (s.pieces.length - s.next) * 5;
}

/** Ballistics: the power for a throw at `deg` to pass through (x, y), or null. */
function powerFor(s, deg, x, y) {
  const a = deg * Math.PI / 180, dx = x - LAUNCH.x, dy = y - LAUNCH.y, g = s.cfg.gravity;
  const den = 2 * Math.cos(a) ** 2 * (dx * Math.tan(a) - dy);
  if (den <= 0) return null;
  const v = Math.sqrt(g * dx * dx / den) / s.cfg.launch;
  return v <= 1 ? v : null;
}

/** Try a move, play until it settles, see how it went; then put the world back. */
function trial(sim, act, args) {
  const snap = sim.snapshot(), n = sim.log.length;
  sim.act(act, ...args);
  const want = sim.state.goal === 'topple' ? sim.state.targets.length : 0;
  for (let t = 0; t < 3 && sim.state.busy; t += DT) {
    sim.step(DT);
    if (want && (t * 60 | 0) % 15 === 0 && countDown(sim.state, sim.world) >= want) break;        // everything down: no need to wait
  }
  if (sim.state.goal === 'topple' && sim.state.busy) sim.state.down = countDown(sim.state, sim.world);
  const v = sim.value(), s = sim.state;
  const extra = s.goal === 'topple' ? 0 : -(s.placed?.length ?? 0);
  sim.restore(snap); sim.log.length = n;
  return v + extra;
}

export const bots = {
  random(sim, rng) {
    const s = sim.state;
    if (s.busy) return { act: null, for: 0.2 };
    return s.goal === 'topple' ? { act: 'throw', args: [rng.range(10, 70), rng.range(0.3, 1)], for: 0.2 } : { act: 'drop', args: [s.px + rng.range(-1.5, 1.5)], for: 0.2 };
  },
  greedy(sim) {
    // straight at the nearest target still standing (a 35° throw), or each piece in the middle
    const s = sim.state;
    if (s.busy) return { act: null, for: 0.2 };
    if (s.goal === 'stack') return { act: 'drop', args: [s.px], for: 0.2 };
    const t = s.targets[0];
    const p = powerFor(s, 35, t[0], t[1]) ?? 1;
    return { act: 'throw', args: [35, p], for: 0.2 };
  },
  planner(sim, rng) {
    // throws (or drops) tried on a copy of the world; the best end chosen
    const s = sim.state;
    if (s.busy) return { act: null, for: 0.2 };
    let best = -Infinity, pick = null;
    if (s.goal === 'topple') {
      // for each tower still holding a target: a flat hard throw at its foot, one at the target, a lob onto it
      const cands = [], standing = s.targets.filter((t, i) => { const b = sim.world.bodies[s.blocks.length + i]; return b && b.position[1] > t[1] - t[2] * 0.33 && Math.abs(b.position[0] - t[0]) < t[2] * 1.2; });
      const towers = [...new Map(standing.map((t) => [Math.round(t[0] / 3), t])).values()].slice(0, 2);
      for (const [x, y, size] of towers) {
        const foot = s.blocks.filter((b) => Math.abs(b[0] - x) < 2).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
        const fp = foot && powerFor(s, 12, foot[0] - 0.2, foot[1] + foot[3] * 0.25); if (fp) cands.push([12, Math.min(1, fp * 1.08)]);
        const tp = powerFor(s, 30, x - size * 0.4, y); if (tp) cands.push([30, Math.min(1, tp * 1.05)]);
        const lp = powerFor(s, 55, x, y + size * 0.2); if (lp) cands.push([55, Math.min(1, lp * 1.02)]);
      }
      cands.push([rng.range(15, 55), rng.range(0.75, 1)]);
      for (const c of cands) { const v = trial(sim, 'throw', c); if (v > best) { best = v; pick = c; } }
      return { act: 'throw', args: pick ?? [40, 0.9], for: 0.2 };
    }
    const piece = s.pieces[s.next], cands = [0, -0.15, 0.15, -0.35, 0.35].map((d) => s.px + d * (s.platform - (piece?.[0] ?? 1)));
    for (const x of cands) { const v = trial(sim, 'drop', [x]) - Math.abs(x - s.px) * 0.5; if (v > best) { best = v; pick = [x]; } }
    return { act: 'drop', args: pick ?? [s.px], for: 0.2 };
  },
};

export function create({ game, level, seed = 1, hooks = {} }) {
  const cfg = settingsFor(kit.settings, game);
  const phys = { world: null, bodies: [], balls: [] };
  const h = hooked(hooks, makeActions(phys));
  const sim = createSim({
    seed,
    setup: (ctx) => { const s = setup(level, cfg); const b = build(s); phys.world = b.world; phys.bodies = b.bodies; phys.balls = []; hooks.setup?.(s, ctx, level); return s; },
    step: (s, dt, ctx) => { step(s, dt, ctx, phys); hooks.step?.(s, dt, ctx); h.end(s, ctx); },
    actions: h.actions,
    report: (s) => ({
      goal: s.goal, won: s.won, lost: s.lost, busy: s.busy, used: s.used, t: round3(s.t),
      ...(s.goal === 'topple' ? { shots: s.shots, down: s.down, targets: s.targets.length } : { next: s.next, pieces: s.pieces.length, top: s.top, height: s.height }),
      bodies: phys.world.bodies.filter((b) => b.invMass).map((b) => ({ name: b.name, x: round3(b.position[0]), y: round3(b.position[1]), angle: round3(2 * Math.atan2(b.quaternion[2], b.quaternion[3])), w: b.shape.half ? round3(b.shape.half[0] * 2) : round3(b.shape.radius * 2), h: b.shape.half ? round3(b.shape.half[1] * 2) : round3(b.shape.radius * 2) })),
      score: hooks.score ? hooks.score(s) : s.score,
    }),
  });
  // the world is not plain data: a snapshot keeps it beside the rules' state, the bodies (balls, pieces) too
  const snap = sim.snapshot.bind(sim), restore = sim.restore.bind(sim);
  sim.snapshot = () => ({ rules: snap(), world: phys.world.snapshot(), count: phys.world.bodies.length, balls: phys.balls.length, bodies: phys.bodies.length });
  sim.restore = (k) => {
    restore(k.rules);
    while (phys.world.bodies.length > k.count) { const b = phys.world.bodies[phys.world.bodies.length - 1]; phys.world.remove(b); }
    phys.balls.length = k.balls; phys.bodies.length = k.bodies;
    phys.world.restore(k.world);
    return sim;
  };
  sim.kit = kit; sim.bots = bots; sim.world = phys;
  sim.legal = () => [];
  sim.value = () => (hooks.value ? hooks.value(sim.state) : value(sim.state));
  return sim;
}

// ─── levels ──────────────────────────────────────────────────────────────────

/** A tower to topple: posts and planks in floors, a target on each floor, at a distance. */
export function toppleLevel(rng, { floors = 2, towers = 1, shots = 3, distance = 10 } = {}) {
  const blocks = [], targets = [];
  for (let k = 0; k < towers; k++) {
    const x0 = distance + k * 4 + rng.range(-0.5, 0.5), span = rng.range(1.6, 2.4);
    let y = 0;
    for (let f = 0; f < floors; f++) {
      const post = 0.9 + rng.range(0, 0.4), w = Math.max(1, span - f * 0.3);
      blocks.push([round3(x0 - w / 2 + 0.2), round3(y + post / 2), 0.3, round3(post)], [round3(x0 + w / 2 - 0.2), round3(y + post / 2), 0.3, round3(post)]);
      y += post;
      blocks.push([round3(x0), round3(y + 0.12), round3(w + 0.2), 0.24]);
      y += 0.24;
      if (f === floors - 1 || rng.chance(0.4)) targets.push([round3(x0), round3(y + 0.25), 0.5]);
    }
  }
  return { goal: 'topple', blocks, targets, shots };
}

/** Pieces to stack: wide first, then narrower and taller, to a height they can reach. */
export function stackLevel(rng, { pieces = 6, platform = 3, height } = {}) {
  const list = [];
  let total = 0;
  for (let i = 0; i < pieces; i++) { const w = round3(Math.max(0.6, platform * (0.75 - i * 0.07) + rng.range(-0.15, 0.15))), hh = round3(rng.range(0.4, 0.7)); list.push([w, hh]); total += hh; }
  return { goal: 'stack', platform, pieces: list, height: round3(height ?? total * 0.85) };
}

/** Easier versions of a level, the smallest change first (for play()'s fixes). */
export function easier(lv) {
  if ((lv.goal ?? 'topple') === 'stack') return [0.85, 0.7, 0.55].map((f) => ({ change: { height: round3((lv.height ?? 2) * f) }, say: `height ${lv.height} → ${round3((lv.height ?? 2) * f)}` }));
  return [1, 2, 4].map((n) => ({ change: { shots: (lv.shots ?? 3) + n }, say: `shots ${lv.shots ?? 3} → ${(lv.shots ?? 3) + n}` }));
}
export function harder(lv) {
  if ((lv.goal ?? 'topple') === 'stack') return [{ change: { height: round3((lv.height ?? 2) * 1.15) }, say: `height ${lv.height} → ${round3((lv.height ?? 2) * 1.15)}` }];
  return (lv.shots ?? 3) > 1 ? [{ change: { shots: (lv.shots ?? 3) - 1 }, say: `shots ${lv.shots ?? 3} → ${(lv.shots ?? 3) - 1}` }] : [];
}
