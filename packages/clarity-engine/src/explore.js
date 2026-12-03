// @clarity-js/engine — the explore kit: walk a small world in 3D, find what was lost, ask the one who knows,
// bring it all back.
//
// A level is a height map and what is on it, plain data:
//   { "id": "l1", "size": [36, 36], "heights": "…" (one character a cell, a–z low to high; ~ water),
//     "things": [{ "kind": "item", "x": 12, "y": 30 }, { "kind": "npc", "x": 5, "y": 6, "says": "…" }],
//     "goal": { "x": 4, "y": 4 }, "start": { "x": 5, "y": 5 }, "fog": 7 }
//
// Water and slopes too steep to climb stop you; trees (kind "tree") and rocks ("rock") are in the way. You see
// what is within `fog` cells. An npc, talked to (talk), tells where the nearest item still lost is. Bring every
// item to the goal. Input is held: input(dx, dy, talk), world directions (dy −1 is north).

import { createSim } from '@ozsarman/clarityjs/sim';
import { clamp, round3, dist, settingsFor, bfs, slide, hooked } from './common.js';

export const kit = {
  name: 'explore-3d',
  title: 'Explore in 3D',
  describe: 'Walk a small world drawn in 3D, find what was lost, ask the one who knows, and bring it all back.',
  settings: {
    speed: { value: 3.6, min: 1, max: 10, unit: 'cells/s' },
    climb: { value: 1.6, min: 0.5, max: 6, unit: 'height a cell' },
    fog: { value: 7, min: 2, max: 30, unit: 'cells' },
  },
  level: { size: [20, 20], things: [{ kind: 'item', x: 15, y: 15 }], goal: { x: 3, y: 3 }, start: { x: 4, y: 4 } },
  examples: ['Find the lost lighthouse lamp on a foggy island', 'Gather the scattered pages in a quiet forest', 'Bring the stray lanterns back to the harbour'],
  input: ['keys', 'touch', 'pad'],
  continuous: true,
  controls: 'axes',
};

const R = 0.3;

function parse(level, cfg) {
  const [w, h] = level.size ?? kit.level.size;
  const hs = String(level.heights ?? '');
  const height = new Array(w * h).fill(4), water = new Array(w * h).fill(0), block = new Array(w * h).fill(0);
  for (let i = 0; i < w * h; i++) { const c = hs[i]; if (c === '~') { water[i] = 1; height[i] = 0; } else if (c) height[i] = (c.charCodeAt(0) - 97) * 0.5; }
  const items = [], npcs = [], props = [];
  for (const t of level.things ?? []) {
    const x = clamp(Math.floor(t.x), 0, w - 1), y = clamp(Math.floor(t.y), 0, h - 1);
    if (t.kind === 'item') items.push({ x: x + 0.5, y: y + 0.5, got: false, seen: false, name: t.name ?? 'item' });
    else if (t.kind === 'npc') { npcs.push({ x: x + 0.5, y: y + 0.5, says: t.says ?? 'Something glints to the {dir}.', told: false, seen: false }); block[y * w + x] = 1; }
    else { props.push({ kind: t.kind ?? 'tree', x: x + 0.5, y: y + 0.5, s: t.s ?? 1 }); block[y * w + x] = 1; }
  }
  const goal = level.goal ?? kit.level.goal, start = level.start ?? kit.level.start;
  return { w, h, height, water, block, items, npcs, props, goal: { x: Math.floor(goal.x) + 0.5, y: Math.floor(goal.y) + 0.5 }, start: { x: Math.floor(start.x) + 0.5, y: Math.floor(start.y) + 0.5 }, fog: clamp(level.fog ?? cfg.fog, 2, 30) };
}

const idx = (s, x, y) => y * s.w + x;
const inside = (s, x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h;
/** Can one walk from cell a into cell b? (no water, no block, a slope the walker climbs) */
function passable(s, ax, ay, bx, by) {
  if (!inside(s, bx, by)) return false;
  const j = idx(s, bx, by);
  if (s.water[j] || s.block[j]) return false;
  return !inside(s, ax, ay) || Math.abs(s.height[j] - s.height[idx(s, ax, ay)]) <= s.cfg.climb;
}

function setup(level, cfg) {
  const m = parse(level, cfg);
  const s = { ...m, cfg, x: m.start.x, y: m.start.y, fx: 0, fy: 1, ix: 0, iy: 0, talkHeld: false, carrying: 0, delivered: 0, hint: null, said: null, seen: new Array(m.w * m.h).fill(0), t: 0, time: Number(level.time ?? 0) || 0, deaths: [], score: 0, won: false, lost: false, steps: 0 };
  look(s);
  return s;
}

/** What the walker sees from where it stands: every cell (and what is on it) within the fog. */
function look(s) {
  const r = s.fog, cx = Math.floor(s.x), cy = Math.floor(s.y);
  for (let y = Math.max(0, cy - r); y <= Math.min(s.h - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(s.w - 1, cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) s.seen[idx(s, x, y)] = 1;
  for (const it of s.items) if (!it.seen && dist(it.x, it.y, s.x, s.y) <= r) it.seen = true;
  for (const n of s.npcs) if (!n.seen && dist(n.x, n.y, s.x, s.y) <= r) n.seen = true;
}

const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];

function talk(s, ctx) {
  const n = s.npcs.find((k) => dist(k.x, k.y, s.x, s.y) < 1.6);
  if (!n) return false;
  const lost = s.items.filter((it) => !it.got).sort((a, b) => dist(a.x, a.y, n.x, n.y) - dist(b.x, b.y, n.x, n.y))[0];
  if (lost) { lost.seen = true; s.hint = { x: lost.x, y: lost.y }; }
  const a = lost ? Math.atan2(lost.y - n.y, lost.x - n.x) : 0, dir = DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
  s.said = lost ? n.says.replace('{dir}', dir) : 'You have found everything. Take it home.';
  n.told = true;
  ctx.emit({ type: 'talk', says: s.said });
  return true;
}

function step(s, dt, ctx) {
  if (s.won || s.lost) return;
  s.t += dt;
  let ix = s.ix, iy = s.iy; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  if (l > 0.1) { const fl = Math.hypot(ix, iy); s.fx = ix / fl; s.fy = iy / fl; }
  const cx = Math.floor(s.x), cy = Math.floor(s.y);
  const moved = slide(s.x, s.y, ix * s.cfg.speed * dt, iy * s.cfg.speed * dt, R, (x, y) => !(x === cx && y === cy) && !passable(s, cx, cy, x, y));
  if (Math.floor(moved.x) !== cx || Math.floor(moved.y) !== cy) { s.steps++; look(s); }
  s.x = moved.x; s.y = moved.y;
  if (s.talkHeld) { talk(s, ctx); s.talkHeld = false; }
  for (const it of s.items) if (!it.got && dist(it.x, it.y, s.x, s.y) < 0.7) { it.got = true; s.carrying++; s.score += 50; ctx.emit({ type: 'found', name: it.name }); if (s.hint && s.hint.x === it.x && s.hint.y === it.y) s.hint = null; }
  if (s.carrying && dist(s.goal.x, s.goal.y, s.x, s.y) < 1) { s.delivered += s.carrying; s.carrying = 0; ctx.emit({ type: 'delivered', count: s.delivered }); }
  if (s.delivered >= s.items.length) { s.won = true; s.score += Math.max(0, 500 - Math.round(s.t)); ctx.emit({ type: 'won' }); }
  if (s.time && s.t >= s.time && !s.won) { s.lost = true; ctx.emit({ type: 'lost', why: 'time' }); }
}

const ACTIONS = {
  /** Hold a direction (dx east, dy south, each −1 … 1) and talk (to whoever is next to you). */
  input(s, ctx, dx = 0, dy = 0, talking = false) { s.ix = clamp(Number(dx) || 0, -1, 1); s.iy = clamp(Number(dy) || 0, -1, 1); if (talking) s.talkHeld = true; },
  talk(s, ctx) { return talk(s, ctx); },
  stop(s) { s.ix = 0; s.iy = 0; },
};

/** The way to the cell that matters now: an item seen, the goal with what is carried, someone to ask, the unknown. */
function plan(s, { ask = true } = {}) {
  const open = (x, y) => !s.water[idx(s, x, y)] && !s.block[idx(s, x, y)];
  const at = (list) => (x, y) => list.some((o) => Math.floor(o.x) === x && Math.floor(o.y) === y);
  const known = s.items.filter((it) => !it.got && it.seen);
  const climbOpen = (fromOpen) => fromOpen;
  void climbOpen;
  const walk = (goal) => bfsClimb(s, goal);
  if (known.length) { const p = walk(at(known)); if (p) return p; }
  if (s.carrying && (s.carrying + s.delivered >= s.items.length || !known.length)) { const p = walk((x, y) => x === Math.floor(s.goal.x) && y === Math.floor(s.goal.y)); if (p) return p; }
  if (ask) { const n = s.npcs.filter((k) => k.seen && !k.told); if (n.length) { const p = walk((x, y) => n.some((k) => dist(k.x, k.y, x + 0.5, y + 0.5) < 1.5)); if (p) return p; } }
  // the nearest cell not yet seen that can be walked to
  return walk((x, y) => open(x, y) && !s.seen[idx(s, x, y)]) ?? walk((x, y) => open(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside(s, x + dx, y + dy) && !s.seen[idx(s, x + dx, y + dy)]));
}

/** A breadth-first way that respects slopes. */
function bfsClimb(s, goal) {
  const w = s.w, h = s.h, sx = Math.floor(s.x), sy = Math.floor(s.y);
  const from = new Int32Array(w * h).fill(-1), start = sy * w + sx; from[start] = start;
  const q = [start];
  for (let qi = 0; qi < q.length; qi++) {
    const i = q[qi], x = i % w, y = (i / w) | 0;
    if (i !== start && goal(x, y)) { const path = []; for (let k = i; k !== start; k = from[k]) path.push({ x: k % w, y: (k / w) | 0 }); return path.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * w + nx;
      if (!inside(s, nx, ny) || from[n] >= 0) continue;
      if (!passable(s, x, y, nx, ny)) { if (goal(nx, ny) && s.block[n]) { from[n] = i; q.push(n); } continue; }
      from[n] = i; q.push(n);
    }
  }
  return null;
}

function value(s) {
  if (s.won) return 1e6 - s.t;
  if (s.lost) return -1e6;
  return s.delivered * 300 + s.carrying * 200 + s.seen.reduce((a, b) => a + b, 0) * 0.5;
}

export const bots = {
  random(sim, rng, memo) {
    if (!memo.in || rng.chance(0.15)) memo.in = [rng.pick([-1, 0, 1]), rng.pick([-1, 0, 1]), rng.chance(0.1)];
    return { act: 'input', args: memo.in, for: 0.1 };
  },
  greedy(sim, rng, memo) {
    // straight for an item it sees, or home with what it carries; else wander
    const s = sim.state;
    const t = s.items.filter((it) => !it.got && it.seen).sort((a, b) => dist(a.x, a.y, s.x, s.y) - dist(b.x, b.y, s.x, s.y))[0] ?? (s.carrying ? s.goal : null);
    if (!t) { if (!memo.in || rng.chance(0.08)) memo.in = [rng.range(-1, 1), rng.range(-1, 1), true]; return { act: 'input', args: memo.in, for: 0.1 }; }
    const dx = t.x - s.x, dy = t.y - s.y, l = Math.hypot(dx, dy) || 1;
    return { act: 'input', args: [dx / l, dy / l, true], for: 0.1 };
  },
  planner(sim, rng, memo) {
    const s = sim.state;
    if (s.npcs.some((n) => !n.told && dist(n.x, n.y, s.x, s.y) < 1.6) && s.items.some((it) => !it.got && !it.seen)) return { act: 'talk', args: [], for: 0.05 };
    const way = plan(s);
    if (!way || !way.length) return { act: 'input', args: [rng.range(-1, 1), rng.range(-1, 1), false], for: 0.3 };
    const next = way[0], dx = next.x + 0.5 - s.x, dy = next.y + 0.5 - s.y, l = Math.hypot(dx, dy) || 1;
    memo.seen ??= { x: s.x, y: s.y, t: s.t };
    if (dist(s.x, s.y, memo.seen.x, memo.seen.y) > 0.8) memo.seen = { x: s.x, y: s.y, t: s.t };
    if (s.t - memo.seen.t > 1.5) { memo.seen.t = s.t; return { act: 'input', args: [rng.range(-1, 1), rng.range(-1, 1), false], for: 0.25 }; }
    return { act: 'input', args: [dx / l, dy / l, false], for: 0.1 };
  },
};

export function create({ game, level, seed = 1, hooks = {} }) {
  const cfg = settingsFor(kit.settings, game), h = hooked(hooks, ACTIONS);
  const sim = createSim({
    seed,
    setup: (ctx) => { const s = setup(level, cfg); hooks.setup?.(s, ctx, level); return s; },
    step: (s, dt, ctx) => { step(s, dt, ctx); hooks.step?.(s, dt, ctx); h.end(s, ctx); },
    actions: h.actions,
    report: (s) => ({
      won: s.won, lost: s.lost, x: round3(s.x), y: round3(s.y), height: s.height[idx(s, Math.floor(s.x), Math.floor(s.y))], carrying: s.carrying, delivered: s.delivered, items: s.items.length,
      seenItems: s.items.filter((it) => it.seen && !it.got).map((it) => ({ x: it.x, y: it.y })), goal: { ...s.goal }, said: s.said, hint: s.hint, t: round3(s.t), w: s.w, h: s.h,
      score: hooks.score ? hooks.score(s) : s.score, deaths: 0,
    }),
  });
  sim.kit = kit; sim.bots = bots;
  sim.value = () => (hooks.value ? hooks.value(sim.state) : value(sim.state));
  void bfs;
  return sim;
}

// ─── worlds ──────────────────────────────────────────────────────────────────

/** An island: smooth hills from value noise, water round it, trees and rocks, items far from home, one who knows. */
export function exploreLevel(rng, { size = 32, items = 3, trees = 40, rocks = 12, npcs = 1, fog = 7, says } = {}) {
  const w = size, h = size, n = (Math.ceil(size / 6) + 2);
  const grid = Array.from({ length: n * n }, () => rng());
  const noise = (x, y) => { const gx = (x / w) * (n - 3) + 1, gy = (y / h) * (n - 3) + 1, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy; const sm = (t) => t * t * (3 - 2 * t); const g = (a, b) => grid[clamp(b, 0, n - 1) * n + clamp(a, 0, n - 1)]; return (g(ix, iy) * (1 - sm(fx)) + g(ix + 1, iy) * sm(fx)) * (1 - sm(fy)) + (g(ix, iy + 1) * (1 - sm(fx)) + g(ix + 1, iy + 1) * sm(fx)) * sm(fy); };
  const cells = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const wob = 1 + (noise(y * 0.7, x * 0.7) - 0.5) * 0.35;
    const edge = (1 - Math.hypot(x - (w - 1) / 2, y - (h - 1) / 2) / (size * 0.47 * wob)) / 0.32;
    const v = noise(x, y) * Math.min(1, edge) * 1.15 - (edge < 1 ? (1 - edge) * 0.4 : 0);
    cells.push(v < 0.12 ? '~' : String.fromCharCode(97 + clamp(Math.round(v * 9), 0, 25)));
  }
  const land = (x, y) => cells[y * w + x] !== '~';
  // home on the lowest open land near a corner; the walkable part from there
  let start = null;
  for (let r = 3; r < size && !start; r++) for (let y = r; y < size - r && !start; y++) for (let x = r; x < size - r && !start; x++) if (land(x, y) && land(x + 1, y) && Math.min(x, y) <= r + 2) start = { x, y };
  start ??= { x: w >> 1, y: h >> 1 };
  const climb = (a, b) => Math.abs((cells[a].charCodeAt(0) - 97) * 0.5 - (cells[b].charCodeAt(0) - 97) * 0.5) <= 1.6;
  const reach = new Map(), q = [start.y * w + start.x]; reach.set(q[0], 0);
  for (let qi = 0; qi < q.length; qi++) { const i = q[qi], x = i % w, y = (i / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * w + nx; if (nx < 0 || ny < 0 || nx >= w || ny >= h || reach.has(j) || !land(nx, ny) || !climb(i, j)) continue; reach.set(j, reach.get(i) + 1); q.push(j); } }
  const far = [...reach.entries()].sort((a, b) => b[1] - a[1]).map(([i]) => ({ x: i % w, y: (i / w) | 0 }));
  const things = [], taken = new Set([`${start.x},${start.y}`, `${start.x + 1},${start.y}`]);
  const take = (p) => { const k = `${p.x},${p.y}`; if (taken.has(k)) return false; taken.add(k); return true; };
  // items: far away and apart from each other
  for (const p of far) { if (things.filter((t) => t.kind === 'item').length >= items) break; if (things.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < size / 4)) continue; if (take(p)) things.push({ kind: 'item', x: p.x, y: p.y }); }
  const mid = far.slice(Math.floor(far.length * 0.55), Math.floor(far.length * 0.75));
  for (let i = 0; i < npcs && mid.length; i++) { const p = rng.pick(mid); if (take(p)) things.push({ kind: 'npc', x: p.x, y: p.y, says: says ?? 'I saw something shine to the {dir}.' }); }
  // trees and rocks only where every item and the one who knows can still be walked to from home
  const blocked = new Set(things.filter((t) => t.kind === 'npc').map((t) => t.y * w + t.x));
  const wanted = things.map((t) => t.y * w + t.x);
  const connected = () => {
    const seen = new Set([start.y * w + start.x]), q2 = [start.y * w + start.x];
    for (let qi = 0; qi < q2.length; qi++) { const i = q2[qi], x = i % w, y = (i / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * w + nx; if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen.has(j) || !land(nx, ny) || !climb(i, j)) continue; seen.add(j); if (!blocked.has(j)) q2.push(j); } }
    return wanted.every((j) => seen.has(j));
  };
  const spots = rng.shuffle([...reach.keys()].map((i) => ({ x: i % w, y: (i / w) | 0 })));
  let tr = 0, ro = 0;
  for (const p of spots) {
    if (tr >= trees && ro >= rocks) break;
    const k = `${p.x},${p.y}`; if (taken.has(k) || Math.hypot(p.x - start.x, p.y - start.y) < 2.5) continue;
    blocked.add(p.y * w + p.x);
    if (!connected()) { blocked.delete(p.y * w + p.x); continue; }
    if (tr < trees) { things.push({ kind: 'tree', x: p.x, y: p.y, s: Math.round(rng.range(0.8, 1.3) * 10) / 10 }); tr++; } else { things.push({ kind: 'rock', x: p.x, y: p.y, s: Math.round(rng.range(0.6, 1.1) * 10) / 10 }); ro++; }
    taken.add(k);
  }
  return { size: [w, h], heights: cells.join(''), things, goal: { x: start.x, y: start.y }, start: { x: start.x + 1, y: start.y }, fog };
}

/** Easier versions of a level, the smallest change first (for play()'s fixes). */
export function easier(lv) {
  const fog = lv.fog ?? 7, out = [{ change: { fog: fog + 3 }, say: `sight ${fog} → ${fog + 3} cells` }];
  if (lv.time) out.push({ change: { time: Math.round(lv.time * 1.6) }, say: `time ${lv.time} → ${Math.round(lv.time * 1.6)} s` });
  out.push({ change: { fog: fog + 8, ...(lv.time ? { time: Math.round(lv.time * 2) } : {}) }, say: `sight ${fog} → ${fog + 8} cells` });
  return out;
}
export function harder(lv) {
  const fog = lv.fog ?? 7, out = [];
  if (fog > 3) out.push({ change: { fog: fog - 2 }, say: `sight ${fog} → ${fog - 2} cells` });
  out.push({ change: { time: lv.time ? Math.round(lv.time * 0.8) : 240 }, say: lv.time ? `time ${lv.time} → ${Math.round(lv.time * 0.8)} s` : 'a time limit of 240 s' });
  return out;
}
