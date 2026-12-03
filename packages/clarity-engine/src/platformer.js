// @clarity-js/engine — the platformer kit: run, jump, collect, reach the door.
//
// A level is a map, one string a row, top first:
//   #  solid ground      -  a ledge you can jump up through      @  where you start
//   o  a coin            E  a walker (stomp it, or keep away)     ^  spikes
//   D  the door (the goal; with `coins` set, only after that many) C  a checkpoint
//
// The rules step at a fixed rate (1/60 s) with coyote time (a jump just after leaving a ledge still
// counts), a jump buffer (a press just before landing still jumps) and a jump that is cut short when the
// button is let go. Input is held state, as a pad's is: input(dir, jump), dir −1, 0 or 1.

import { createSim } from '@ozsarman/clarityjs/sim';

export const kit = {
  name: 'platformer',
  title: 'Platformer',
  describe: 'Run and jump through a level of ledges, coins, walkers and spikes to the door.',
  settings: {
    gravity: { value: 42, min: 10, max: 120, unit: 'tiles/s²' },
    jump: { value: 3.2, min: 1, max: 8, unit: 'tiles high' },
    speed: { value: 7, min: 2, max: 20, unit: 'tiles/s' },
    accel: { value: 70, min: 10, max: 300, unit: 'tiles/s²' },
    coyote: { value: 0.1, min: 0, max: 0.3, unit: 's' },
    buffer: { value: 0.12, min: 0, max: 0.3, unit: 's' },
    lives: { value: 3, min: 1, max: 99 },
    enemySpeed: { value: 2, min: 0, max: 10, unit: 'tiles/s' },
  },
  level: { map: ['                    ', '                  D ', '      o   o    #####', '   ####  ###        ', '@                   ', '####################'] },
  examples: ['A short platformer through a windy orchard', 'Hop across rooftops collecting lanterns', 'A night run over the market stalls'],
  input: ['keys', 'touch', 'pad'],
  continuous: true,
};

const W = 0.7, H = 0.9;                   // the runner's box, in tiles

export function settingsOf(game) {
  const out = {};
  for (const [k, d] of Object.entries(kit.settings)) {
    const v = Number(game?.settings?.[k]);
    out[k] = Number.isFinite(v) ? Math.min(d.max, Math.max(d.min, v)) : d.value;
  }
  return out;
}

function parse(map) {
  const rows = map.map(String);
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const tiles = new Array(w * h).fill(0);       // 0 air, 1 solid, 2 ledge, 3 spikes
  const coins = [], enemies = [], checkpoints = [];
  let start = null, door = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rows[y][x] ?? ' ';
    if (c === '#') tiles[y * w + x] = 1;
    else if (c === '-') tiles[y * w + x] = 2;
    else if (c === '^') tiles[y * w + x] = 3;
    else if (c === 'o') coins.push({ x: x + 0.5, y: y + 0.5, got: false });
    else if (c === 'E') enemies.push({ x: x + 0.5, y: y + 1 - 0.45, vx: -1, alive: true, home: x });
    else if (c === '@') start = { x: x + 0.5, y: y + 1 - H / 2 };
    else if (c === 'D') door = { x: x + 0.5, y: y + 0.5 };
    else if (c === 'C') checkpoints.push({ x: x + 0.5, y: y + 1 - H / 2, on: false });
  }
  if (!start) throw new Error('a platformer level needs a start: @ in its map');
  if (!door) throw new Error('a platformer level needs a door: D in its map');
  return { w, h, tiles, coins, enemies, checkpoints, start, door };
}

const tile = (s, x, y) => (x < 0 || x >= s.w ? 1 : y < 0 ? 0 : y >= s.h ? 0 : s.tiles[y * s.w + x]);

function setup(level, cfg) {
  const m = parse(level.map);
  const s = {
    ...m, cfg,
    x: m.start.x, y: m.start.y, vx: 0, vy: 0, onGround: false, facing: 1,
    coyote: 0, buffered: 0, cut: false, dir: 0, jumpHeld: false, jumpWas: false,
    respawn: { ...m.start }, lives: cfg.lives, deaths: [], coinsGot: 0, need: Number(level.coins ?? 0) || 0,
    score: 0, won: false, lost: false, t: 0, time: Number(level.time ?? 0) || 0, best: 0, far: 0,
  };
  s.dist0 = Math.hypot(m.door.x - m.start.x, m.door.y - m.start.y) || 1;
  return s;
}

function die(s, ctx, why) {
  s.deaths.push({ x: Math.round(s.x * 10) / 10, y: Math.round(s.y * 10) / 10, why, t: Math.round(s.t * 100) / 100 });
  s.lives--;
  ctx.emit({ type: 'death', why, x: s.x, y: s.y });
  if (s.lives <= 0) { s.lost = true; ctx.emit({ type: 'lost', why }); return; }
  s.x = s.respawn.x; s.y = s.respawn.y; s.vx = 0; s.vy = 0; s.buffered = 0; s.coyote = 0;
}

function collideX(s) {
  const top = Math.floor(s.y - H / 2 + 0.01), bot = Math.floor(s.y + H / 2 - 0.01);
  if (s.vx > 0) {
    const edge = Math.floor(s.x + W / 2);
    for (let y = top; y <= bot; y++) if (tile(s, edge, y) === 1) { s.x = edge - W / 2 - 0.0001; s.vx = 0; return; }
  } else if (s.vx < 0) {
    const edge = Math.floor(s.x - W / 2);
    for (let y = top; y <= bot; y++) if (tile(s, edge, y) === 1) { s.x = edge + 1 + W / 2 + 0.0001; s.vx = 0; return; }
  }
}

function collideY(s, prevBottom) {
  const left = Math.floor(s.x - W / 2 + 0.01), right = Math.floor(s.x + W / 2 - 0.01);
  s.onGround = false;
  if (s.vy > 0) {
    const edge = Math.floor(s.y + H / 2);
    for (let x = left; x <= right; x++) {
      const t = tile(s, x, edge);
      if (t === 1 || (t === 2 && prevBottom <= edge + 0.001)) { s.y = edge - H / 2 - 0.0001; s.vy = 0; s.onGround = true; return; }
    }
  } else if (s.vy < 0) {
    const edge = Math.floor(s.y - H / 2);
    for (let x = left; x <= right; x++) if (tile(s, x, edge) === 1) { s.y = edge + 1 + H / 2 + 0.0001; s.vy = 0; return; }
  }
}

function touches(s, kind) {
  const left = Math.floor(s.x - W / 2 + 0.05), right = Math.floor(s.x + W / 2 - 0.05);
  const top = Math.floor(s.y - H / 2 + 0.05), bot = Math.floor(s.y + H / 2 - 0.05);
  for (let y = top; y <= bot; y++) for (let x = left; x <= right; x++) if (tile(s, x, y) === kind) return true;
  return false;
}

function step(s, dt, ctx) {
  if (s.won || s.lost) return;
  const c = s.cfg;
  s.t += dt;
  if (s.time && s.t > s.time) { s.lost = true; ctx.emit({ type: 'lost', why: 'time' }); return; }
  // input → speed
  const want = s.dir * c.speed;
  const rate = s.dir ? c.accel : c.accel * 0.8;
  s.vx += Math.max(-rate * dt, Math.min(rate * dt, want - s.vx));
  if (s.dir) s.facing = s.dir;
  // jump: buffered press, coyote time, cut when let go
  if (s.jumpHeld && !s.jumpWas) s.buffered = c.buffer || dt;
  s.jumpWas = s.jumpHeld;
  s.coyote = s.onGround ? c.coyote : Math.max(0, s.coyote - dt);
  if (s.buffered > 0 && (s.onGround || s.coyote > 0)) {
    s.vy = -Math.sqrt(2 * c.gravity * c.jump);
    s.buffered = 0; s.coyote = 0; s.onGround = false; s.cut = false;
    ctx.emit({ type: 'jump' });
  }
  s.buffered = Math.max(0, s.buffered - dt);
  if (!s.jumpHeld && s.vy < 0 && !s.cut) { s.vy *= 0.5; s.cut = true; }
  s.vy = Math.min(26, s.vy + c.gravity * dt);
  // move and collide
  const prevBottom = s.y + H / 2;
  s.x += s.vx * dt; collideX(s);
  s.y += s.vy * dt; collideY(s, prevBottom);
  if (s.y - H / 2 > s.h + 2) { die(s, ctx, 'fell'); return; }
  if (touches(s, 3)) { die(s, ctx, 'spikes'); return; }
  // walkers
  for (const e of s.enemies) {
    if (!e.alive) continue;
    const nx = e.x + e.vx * c.enemySpeed * dt;
    const ahead = Math.floor(nx + Math.sign(e.vx) * 0.45), row = Math.floor(e.y), below = Math.floor(e.y + 0.5);
    if (tile(s, ahead, row) === 1 || (tile(s, ahead, below) !== 1 && tile(s, ahead, below) !== 2)) e.vx = -e.vx; else e.x = nx;
    if (Math.abs(e.x - s.x) < (W + 0.8) / 2 && Math.abs(e.y - s.y) < (H + 0.9) / 2) {
      if (s.vy > 0 && s.y < e.y - 0.25) { e.alive = false; s.vy = -Math.sqrt(2 * c.gravity * c.jump) * 0.6; s.score += 50; ctx.emit({ type: 'stomp', x: e.x, y: e.y }); }
      else { die(s, ctx, 'walker'); return; }
    }
  }
  // coins, checkpoints, the door
  for (const k of s.coins) if (!k.got && Math.abs(k.x - s.x) < 0.6 && Math.abs(k.y - s.y) < 0.7) { k.got = true; s.coinsGot++; s.score += 10; ctx.emit({ type: 'coin', x: k.x, y: k.y }); }
  for (const cp of s.checkpoints) if (!cp.on && Math.abs(cp.x - s.x) < 0.6 && Math.abs(cp.y - s.y) < 0.8) { cp.on = true; s.respawn = { x: cp.x, y: cp.y }; ctx.emit({ type: 'checkpoint' }); }
  if (Math.abs(s.door.x - s.x) < 0.6 && Math.abs(s.door.y - s.y) < 0.8 && s.coinsGot >= s.need) {
    s.won = true; s.score += 100 + Math.round(s.lives * 20); ctx.emit({ type: 'won', t: s.t });
  }
  const d = Math.hypot(s.door.x - s.x, s.door.y - s.y);
  s.best = Math.max(s.best, 1 - d / s.dist0);
  s.far = Math.max(s.far, s.x);
}

const ACTIONS = {
  /** Hold a direction (−1 or "left", 0 or "none", 1 or "right") and the jump button (true while held). */
  input(s, ctx, dir = 0, jump = false) { const d = dir === 'left' ? -1 : dir === 'right' ? 1 : Number(dir) || 0; s.dir = Math.max(-1, Math.min(1, Math.round(d))); s.jumpHeld = !!jump; },
  left(s) { s.dir = -1; },
  right(s) { s.dir = 1; },
  stop(s) { s.dir = 0; },
  /** Press jump (held until release). */
  jump(s) { s.jumpHeld = true; },
  release(s) { s.jumpHeld = false; },
};

export function create({ game, level, seed = 1, hooks = {} }) {
  const cfg = settingsOf(game);
  const sim = createSim({
    seed,
    setup: (ctx) => { const s = setup(level, cfg); hooks.setup?.(s, ctx, level); return s; },
    step: (s, dt, ctx) => {
      step(s, dt, ctx);
      hooks.step?.(s, dt, ctx);
      if (!s.won && !s.lost) { if (hooks.won?.(s)) { s.won = true; ctx.emit({ type: 'won' }); } else if (hooks.lost?.(s)) { s.lost = true; ctx.emit({ type: 'lost', why: 'rules' }); } }
    },
    actions: { ...ACTIONS, ...(hooks.actions ?? {}) },
    report: (s) => ({
      won: s.won, lost: s.lost, x: round(s.x), y: round(s.y), vx: round(s.vx), vy: round(s.vy), onGround: s.onGround, facing: s.facing,
      coins: s.coinsGot, coinsTotal: s.coins.length, need: s.need, lives: s.lives, deaths: s.deaths.length, t: round(s.t),
      progress: round(s.best), score: hooks.score ? hooks.score(s) : s.score, w: s.w, h: s.h,
    }),
  });
  sim.kit = kit;
  sim.value = () => value(sim.state);
  sim.sense = () => sense(sim.state);
  return sim;
}

const round = (v) => Math.round(v * 1000) / 1000;

function value(s) {
  if (s.won) return 1e6 + s.lives * 1000 - s.t;
  if (s.lost) return -1e6;
  const d = Math.hypot(s.door.x - s.x, s.door.y - s.y);
  const missing = Math.max(0, s.need - s.coinsGot);
  let coinPull = 0;
  if (missing) { const left = s.coins.filter((k) => !k.got); if (left.length) coinPull = Math.min(...left.map((k) => Math.hypot(k.x - s.x, k.y - s.y))); }
  return -(missing ? coinPull + missing * 30 : d) * 10 - s.deaths.length * 60 + s.coinsGot * 5 + (s.onGround ? 2 : 0);
}

/** What is ahead of the runner, for a bot that reacts: a wall, a gap, spikes, a walker, the door's side. */
function sense(s) {
  const dir = s.need > s.coinsGot && s.coins.some((k) => !k.got)
    ? Math.sign(s.coins.filter((k) => !k.got).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0].x - s.x) || 1
    : Math.sign(s.door.x - s.x) || 1;
  // look as far ahead as the runner goes in a quarter of a second (at least a tile and a half)
  const reach = Math.max(1.5, Math.abs(s.vx) * 0.25 + 0.6), row = Math.floor(s.y), feet = Math.floor(s.y + H / 2 + 0.1);
  const cols = []; for (let d = W / 2 + 0.2; d <= W / 2 + reach; d += 0.5) cols.push(Math.floor(s.x + dir * d));
  const near = [...new Set(cols)];
  const wall = near.slice(0, 2).some((c) => tile(s, c, row) === 1 || tile(s, c, row - 1) === 1);
  const gap = near.some((c) => { for (let k = 0; k < 4; k++) { const t = tile(s, c, feet + k); if (t === 1 || t === 2) return false; if (t === 3) return true; } return true; });
  const spikes = near.some((c) => tile(s, c, row) === 3 || tile(s, c, feet) === 3);
  const walker = s.enemies.some((e) => e.alive && Math.sign(e.x - s.x) === dir && Math.abs(e.x - s.x) < 2.4 && Math.abs(e.y - s.y) < 1.2);
  const doorAbove = Math.abs(s.door.x - s.x) < 2 && s.door.y < s.y - 1;
  return { dir, wall, gap, spikes, walker, doorAbove, onGround: s.onGround };
}

/** Easier and harder versions of a level, the smallest change first (play()'s fixes, the editor's buttons). */
export function easier(lv) {
  const out = [];
  if (lv.time) out.push({ change: { time: Math.round(lv.time * 1.5) }, say: `time ${lv.time} → ${Math.round(lv.time * 1.5)} s` });
  const map = lv.map ?? [];
  if (/[E^]/.test(map.join(''))) out.push({ change: { map: map.map((r) => r.replace(/[E^]/g, ' ')) }, say: 'without its walkers and spikes' });
  if (lv.coins) out.push({ change: { coins: Math.max(0, lv.coins - 2) }, say: `coins asked ${lv.coins} → ${Math.max(0, lv.coins - 2)}` });
  return out;
}
export function harder(lv) {
  const map = (lv.map ?? []).map(String), out = [];
  // a walker on the ground where there is room, away from the start and the door
  const ground = map.length - 1, row = map[ground - 1] ?? '';
  const spots = [...row].map((c, x) => (c === ' ' && map[ground][x] === '#' && x > 4 && x < row.length - 4 ? x : -1)).filter((x) => x >= 0);
  if (spots.length) { const x = spots[Math.floor(spots.length / 2)]; const m = [...map]; m[ground - 1] = row.slice(0, x) + 'E' + row.slice(x + 1); out.push({ change: { map: m }, say: 'a walker more' }); }
  if (lv.time) out.push({ change: { time: Math.round(lv.time * 0.8) }, say: `time ${lv.time} → ${Math.round(lv.time * 0.8)} s` });
  return out;
}
