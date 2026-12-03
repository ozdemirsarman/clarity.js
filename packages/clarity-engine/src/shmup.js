// @clarity-js/engine — the shoot-'em-up kit: a ship that fires by itself, waves that come down the screen, a
// boss at the end.
//
// The field is `width` units across and 16 high, its top the far end; the ship stays in the bottom part. A level
// is plain data: how long it is, its waves and its boss.
//
//   { "id": "l1", "length": 40, "waves": [{ "t": 2, "kind": "line", "n": 5, "x": 0.5, "hp": 1, "fire": 0 }],
//     "boss": { "hp": 60, "pattern": "ring" } }
//
// Wave kinds: line (across, straight down), vee, sine (weaving down), dive (aim at the ship), column. `fire` is
// how often each enemy shoots at the ship (shots a second). Boss patterns: ring, spiral, fan. Power-ups (P) widen
// the shot. Input is held: input(dx, dy, focus) — focus moves slowly, for threading between shots.

import { createSim } from '@ozsarman/clarityjs/sim';
import { DT, clamp, round3, dist, settingsFor, lookAhead, hooked } from './common.js';

export const kit = {
  name: 'shmup',
  title: 'Shoot-\'em-up',
  describe: 'A ship that fires by itself, waves of enemies down the screen, shots to weave between, and a boss at the end.',
  settings: {
    width: { value: 9, min: 5, max: 16, unit: 'units' },
    speed: { value: 7.5, min: 2, max: 16, unit: 'units/s' },
    fireRate: { value: 7, min: 1, max: 20, unit: 'shots/s' },
    lives: { value: 3, min: 1, max: 9 },
    bulletSpeed: { value: 5, min: 1, max: 14, unit: 'units/s' },
    hitbox: { value: 0.16, min: 0.05, max: 0.6, unit: 'units' },
  },
  level: { length: 30, waves: [{ t: 1, kind: 'line', n: 5, x: 0.5, hp: 1, fire: 0 }, { t: 6, kind: 'vee', n: 5, x: 0.5, hp: 2, fire: 0.3 }], boss: { hp: 40, pattern: 'ring' } },
  examples: ['A vertical shoot-\'em-up of pastry ships over a candy sea', 'Dodge glowing shots in a neon nebula', 'Paper planes against a storm of ink'],
  input: ['keys', 'touch', 'pad'],
  continuous: true,
  controls: 'axes',
};

const H = 16, SHIP_Y = 14;

function setup(level, cfg, rng) {
  const waves = (level.waves ?? []).map((w, i) => ({ id: i, t: Number(w.t) || 0, kind: w.kind ?? 'line', n: clamp(Math.round(w.n ?? 5), 1, 14), x: clamp(w.x ?? 0.5, 0, 1), hp: Math.max(1, w.hp ?? 1), fire: Math.max(0, w.fire ?? 0), done: false })).sort((a, b) => a.t - b.t);
  const boss = level.boss ? { hp: Math.max(1, level.boss.hp ?? 50), max: Math.max(1, level.boss.hp ?? 50), pattern: level.boss.pattern ?? 'ring', x: cfg.width / 2, y: -3, on: false, phase: 0, cool: 1.5 } : null;
  return {
    cfg, W: cfg.width, x: cfg.width / 2, y: SHIP_Y, ix: 0, iy: 0, focus: false,
    lives: cfg.lives, hurt: 1.5, cool: 0, power: 1, shots: [], foes: [], bullets: [], items: [],
    waves, boss, length: Math.max(5, Number(level.length) || 30), t: 0, scroll: 0, killed: 0, total: waves.reduce((n, w) => n + w.n, 0),
    deaths: [], score: 0, won: false, lost: false, seed: rng.int(1e6),
  };
}

function spawn(s, w, rng) {
  const W = s.W;
  for (let i = 0; i < w.n; i++) {
    const f = { x: 0, y: -1, vx: 0, vy: 2.2, hp: w.hp, max: w.hp, kind: w.kind, fire: w.fire, cool: 0.6 + rng() * (w.fire ? 1 / w.fire : 1), t: 0, i, alive: true, wave: w.id, x0: 0, drops: rng.chance(0.08) };
    if (w.kind === 'line') { f.x = clamp(W * w.x + (i - (w.n - 1) / 2) * 1.1, 0.5, W - 0.5); f.y = -1; }
    else if (w.kind === 'vee') { f.x = clamp(W * w.x + (i - (w.n - 1) / 2) * 0.9, 0.5, W - 0.5); f.y = -1 - Math.abs(i - (w.n - 1) / 2) * 0.8; }
    else if (w.kind === 'sine') { f.x = W * w.x; f.y = -1 - i * 1.0; f.vy = 2.6; }
    else if (w.kind === 'dive') { f.x = clamp(W * (0.15 + 0.7 * ((i + 0.5) / w.n)), 0.5, W - 0.5); f.y = -1 - i * 0.6; f.vy = 1.5; }
    else { f.x = clamp(W * w.x, 0.5, W - 0.5); f.y = -1 - i * 1.1; f.vy = 2.8; }       // column
    f.x0 = f.x;
    s.foes.push(f);
  }
}

function hurt(s, ctx, why) {
  if (s.hurt > 0 || s.won || s.lost) return;
  s.lives--; s.hurt = 2; s.power = Math.max(1, s.power - 1);
  s.deaths.push({ x: round3(s.x), y: round3(s.y), why, t: round3(s.t) });
  s.bullets = s.bullets.filter((b) => dist(b.x, b.y, s.x, s.y) > 3);          // a moment to breathe
  ctx.emit({ type: 'hurt', why, lives: s.lives });
  if (s.lives <= 0) { s.lost = true; ctx.emit({ type: 'lost', why }); }
}

function aim(s, f, speed, spread = 0) {
  const dx = s.x - f.x, dy = s.y - f.y, l = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx) + spread;
  void l;
  return { x: f.x, y: f.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 0.14 };
}

function step(s, dt, ctx) {
  if (s.won || s.lost) return;
  const cfg = s.cfg, rng = ctx.rng;
  s.t += dt; s.scroll += dt * 2; s.hurt = Math.max(0, s.hurt - dt); s.cool -= dt;
  // the ship
  const sp = cfg.speed * (s.focus ? 0.45 : 1);
  let ix = s.ix, iy = s.iy; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  s.x = clamp(s.x + ix * sp * dt, 0.4, s.W - 0.4); s.y = clamp(s.y + iy * sp * dt, H * 0.45, H - 0.6);
  if (s.cool <= 0) {
    s.cool = 1 / cfg.fireRate;
    const n = s.power >= 3 ? 3 : s.power === 2 ? 2 : 1;
    for (let k = 0; k < n; k++) { const off = n === 1 ? 0 : (k - (n - 1) / 2) * 0.32; s.shots.push({ x: s.x + off, y: s.y - 0.5, vx: off * 2.5, vy: -18 }); }
  }
  // waves as their time comes; the boss when the level's length is reached and the screen is clear enough
  for (const w of s.waves) if (!w.done && s.t >= w.t) { w.done = true; spawn(s, w, rng); ctx.emit({ type: 'wave', id: w.id }); }
  const b = s.boss;
  if (b && !b.on && s.t >= s.length && s.foes.filter((f) => f.alive).length <= 2) { b.on = true; ctx.emit({ type: 'boss' }); }
  // enemies
  for (const f of s.foes) {
    if (!f.alive) continue;
    f.t += dt;
    if (f.kind === 'sine') f.x = clamp(f.x0 + Math.sin(f.t * 2.2 + f.i) * 2.2, 0.5, s.W - 0.5);
    if (f.kind === 'dive' && f.t > 1.4 && f.t < 1.5) { const d = aim(s, f, 4.5); f.vx = d.vx; f.vy = Math.max(2.5, d.vy); }
    f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.fire && f.y > 0 && f.y < H * 0.6) { f.cool -= dt; if (f.cool <= 0) { f.cool = 1 / f.fire; s.bullets.push(aim(s, f, cfg.bulletSpeed)); } }
    if (f.y > H + 1 || f.x < -2 || f.x > s.W + 2) f.alive = false;
    if (dist(f.x, f.y, s.x, s.y) < 0.45 + cfg.hitbox) { hurt(s, ctx, 'ram'); f.alive = false; }
  }
  if (b && b.on && b.hp > 0) {
    b.y = Math.min(3, b.y + dt * 2); b.x = s.W / 2 + Math.sin(s.t * 0.6) * (s.W / 2 - 1.6); b.phase += dt; b.cool -= dt;
    if (b.cool <= 0 && b.y >= 2.9) {
      const enraged = b.hp < b.max / 2;
      if (b.pattern === 'ring') { const n = enraged ? 14 : 10; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + b.phase; s.bullets.push({ x: b.x, y: b.y + 0.8, vx: Math.cos(a) * cfg.bulletSpeed * 0.8, vy: Math.sin(a) * cfg.bulletSpeed * 0.8, r: 0.16 }); } b.cool = enraged ? 1.1 : 1.5; }
      else if (b.pattern === 'spiral') { for (let k = 0; k < 2; k++) { const a = b.phase * 3 + k * Math.PI; s.bullets.push({ x: b.x, y: b.y + 0.8, vx: Math.cos(a) * cfg.bulletSpeed * 0.7, vy: Math.abs(Math.sin(a)) * cfg.bulletSpeed * 0.7 + 0.8, r: 0.15 }); } b.cool = enraged ? 0.12 : 0.18; }
      else { const n = enraged ? 7 : 5; for (let k = 0; k < n; k++) s.bullets.push(aim(s, { x: b.x, y: b.y + 0.8 }, cfg.bulletSpeed, (k - (n - 1) / 2) * 0.2)); b.cool = enraged ? 0.9 : 1.3; }
    }
  }
  // shots against enemies and the boss
  for (const sh of s.shots) {
    sh.x += sh.vx * dt; sh.y += sh.vy * dt;
    for (const f of s.foes) if (f.alive && Math.abs(f.x - sh.x) < 0.5 && Math.abs(f.y - sh.y) < 0.5) {
      sh.y = -9; f.hp--; ctx.emit({ type: 'strike', x: f.x, y: f.y });
      if (f.hp <= 0) { f.alive = false; s.killed++; s.score += 10 * f.max; ctx.emit({ type: 'defeat', x: f.x, y: f.y }); if (f.drops) s.items.push({ x: f.x, y: f.y, kind: 'P' }); }
      break;
    }
    if (b && b.on && b.hp > 0 && Math.abs(b.x - sh.x) < 1.5 && Math.abs(b.y - sh.y) < 1) {
      sh.y = -9; b.hp--; if (b.hp <= 0) { s.score += 500; ctx.emit({ type: 'defeat', boss: true, x: b.x, y: b.y }); s.won = true; s.score += s.lives * 100; ctx.emit({ type: 'won' }); }
    }
  }
  s.shots = s.shots.filter((sh) => sh.y > -1);
  for (const bl of s.bullets) { bl.x += bl.vx * dt; bl.y += bl.vy * dt; if (dist(bl.x, bl.y, s.x, s.y) < bl.r + cfg.hitbox) { bl.y = 99; hurt(s, ctx, 'shot'); } }
  s.bullets = s.bullets.filter((bl) => bl.y < H + 1 && bl.y > -2 && bl.x > -1 && bl.x < s.W + 1);
  for (const it of s.items) { it.y += dt * 2; if (dist(it.x, it.y, s.x, s.y) < 0.7) { it.y = 99; s.power = Math.min(3, s.power + 1); ctx.emit({ type: 'power', power: s.power }); } }
  s.items = s.items.filter((it) => it.y < H + 1);
  s.foes = s.foes.filter((f) => f.alive);
  // no boss: the level is won when its length has passed and the last wave is gone
  if (!b && s.t >= s.length && s.waves.every((w) => w.done) && !s.foes.length) { s.won = true; s.score += s.lives * 100; ctx.emit({ type: 'won' }); }
}

const ACTIONS = {
  /** Hold a direction (dx, dy from −1 to 1) and focus (slow, for threading between shots). */
  input(s, ctx, dx = 0, dy = 0, focus = false) { s.ix = clamp(Number(dx) || 0, -1, 1); s.iy = clamp(Number(dy) || 0, -1, 1); s.focus = !!focus; },
  stop(s) { s.ix = 0; s.iy = 0; },
};

function value(s) {
  if (s.won) return 1e6 + s.lives * 1000 - s.t;
  if (s.lost) return -1e6;
  const b = s.boss, bossPart = b ? (b.on ? (b.max - b.hp) / b.max : 0) : 0;
  return s.lives * 500 - (s.hurt > 1.9 ? 400 : 0) + s.killed * 4 + bossPart * 600 + s.t * 2;
}

/** Where the ship should line up: under the nearest enemy (the lowest that is still above), or the boss. */
function lineUp(s) {
  const b = s.boss;
  if (b && b.on && b.hp > 0) return b.x;
  const up = s.foes.filter((f) => f.y < s.y - 1 && f.y > -0.5).sort((a, c) => (c.y - a.y) || (Math.abs(a.x - s.x) - Math.abs(c.x - s.x)));
  return up.length ? up[0].x : s.W / 2;
}

function danger(s, x, y, seconds) {
  let d = 0;
  for (const bl of [...s.bullets, ...s.foes.map((f) => ({ x: f.x, y: f.y, vx: f.vx, vy: f.vy, r: 0.45 }))]) {
    for (let t = 0; t <= seconds; t += 0.1) { const e = dist(bl.x + bl.vx * t, bl.y + bl.vy * t, x, y); if (e < bl.r + s.cfg.hitbox + 0.35) { d += (seconds - t + 0.1) * 10; break; } }
  }
  return d;
}

export const bots = {
  random(sim, rng, memo) {
    if (!memo.in || rng.chance(0.25)) memo.in = [rng.pick([-1, 0, 1]), rng.pick([-1, 0, 1, 0]), false];
    return { act: 'input', args: memo.in, for: 0.1 };
  },
  greedy(sim) {
    // line up under what is above; step aside from the nearest thing coming at the ship
    const s = sim.state, tx = lineUp(s);
    let dx = clamp((tx - s.x) * 2, -1, 1), dy = 0;
    const near = s.bullets.filter((b) => b.vy > 0 && b.y < s.y && s.y - b.y < 2.5 && Math.abs(b.x - s.x) < 0.7).sort((a, b) => b.y - a.y)[0];
    if (near) dx = s.x > near.x ? 1 : -1;
    return { act: 'input', args: [dx, dy, false], for: 0.1 };
  },
  planner(sim) {
    // each of nine ways held for a moment: the one with the least coming at it, lined up for firing, wins
    const s = sim.state, tx = lineUp(s);
    let best = -Infinity, pick = [0, 0, false];
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      const v = lookAhead(sim, () => sim.act('input', dx, dy, false), 0.3);
      const st = sim.state;
      const nx = clamp(st.x + dx * st.cfg.speed * 0.3, 0.4, st.W - 0.4), ny = clamp(st.y + dy * st.cfg.speed * 0.3, H * 0.45, H - 0.6);
      const score = v - danger(st, nx, ny, 0.8) * 8 - Math.abs(nx - tx) * 6 - Math.abs(ny - (H - 2.2)) * 2;
      if (score > best) { best = score; pick = [dx, dy, false]; }
    }
    return { act: 'input', args: pick, for: 0.1 };
  },
};

export function create({ game, level, seed = 1, hooks = {} }) {
  const cfg = settingsFor(kit.settings, game), h = hooked(hooks, ACTIONS);
  const sim = createSim({
    seed,
    setup: (ctx) => { const s = setup(level, cfg, ctx.rng); hooks.setup?.(s, ctx, level); return s; },
    step: (s, dt, ctx) => { step(s, dt, ctx); hooks.step?.(s, dt, ctx); h.end(s, ctx); },
    actions: h.actions,
    report: (s) => ({
      won: s.won, lost: s.lost, x: round3(s.x), y: round3(s.y), lives: s.lives, power: s.power, killed: s.killed, total: s.total,
      boss: s.boss ? { on: s.boss.on, hp: s.boss.hp, max: s.boss.max } : null, bullets: s.bullets.length, foes: s.foes.length,
      t: round3(s.t), length: s.length, w: s.W, h: H, score: hooks.score ? hooks.score(s) : s.score, deaths: s.deaths.length,
    }),
  });
  sim.kit = kit; sim.bots = bots;
  sim.value = () => (hooks.value ? hooks.value(sim.state) : value(sim.state));
  return sim;
}

// ─── levels ──────────────────────────────────────────────────────────────────

/** Waves over `length` seconds, thicker and firing more as `hard` rises, and a boss. → a level (without id) */
export function shmupLevel(rng, { length = 30, density = 1, fire = 0.3, bossHp = 50, pattern } = {}) {
  const kinds = ['line', 'vee', 'sine', 'dive', 'column'];
  const waves = [];
  for (let t = 1; t < length - 2; t += rng.range(3.2, 5) / density) {
    const kind = waves.length < 2 ? (waves.length ? 'vee' : 'line') : rng.pick(kinds);
    const late = t / length;
    waves.push({ t: Math.round(t * 10) / 10, kind, n: Math.round(clamp(4 + late * 3 * density + rng.int(0, 2), 3, 9)), x: Math.round(rng.range(0.25, 0.75) * 100) / 100, hp: late > 0.6 && rng.chance(0.4) ? 2 : 1, fire: waves.length < 2 ? 0 : Math.round(fire * (0.5 + late) * 100) / 100 });
  }
  return { length, waves, boss: { hp: bossHp, pattern: pattern ?? rng.pick(['ring', 'fan', 'spiral']) } };
}

/** Easier versions of a level, the smallest change first (for play()'s fixes). */
export function easier(lv) {
  const out = [];
  if (lv.boss) out.push({ change: { boss: { ...lv.boss, hp: Math.max(10, Math.round(lv.boss.hp * 0.7)) } }, say: `boss ${lv.boss.hp} → ${Math.max(10, Math.round(lv.boss.hp * 0.7))} hits` });
  if (lv.waves?.some((w) => w.fire)) out.push({ change: { waves: lv.waves.map((w) => ({ ...w, fire: Math.round((w.fire ?? 0) * 50) / 100 })) }, say: 'enemies firing half as often' });
  if (lv.waves?.length) out.push({ change: { waves: lv.waves.map((w) => ({ ...w, fire: 0 })), ...(lv.boss ? { boss: { ...lv.boss, hp: Math.max(10, Math.round(lv.boss.hp * 0.5)) } } : {}) }, say: 'enemies that do not fire and a boss of half the hits' });
  return out;
}
export function harder(lv) {
  const out = [];
  if (lv.waves?.length) out.push({ change: { waves: lv.waves.map((w, i) => ({ ...w, fire: Math.round(((w.fire ?? 0) * 1.5 + (i > 1 ? 0.1 : 0)) * 100) / 100 })) }, say: 'enemies firing more' });
  if (lv.boss) out.push({ change: { boss: { ...lv.boss, hp: Math.round(lv.boss.hp * 1.3) } }, say: `boss ${lv.boss.hp} → ${Math.round(lv.boss.hp * 1.3)} hits` });
  return out;
}
