// @clarity-js/engine — the top-down kit: walk four ways through rooms, swing at what chases you, find the key,
// reach the way out.
//
// A level is a map, one string a row:
//   #  wall          .  or space: floor     @  where you start     X  the way out (the goal)
//   E  a chaser      S  a sentry (stands, throws at you when it sees you)
//   k  a key         L  a locked door (a key opens it)            h  a heart       o  a gem
//
// Input is held, as a stick: input(dx, dy, attack) with dx, dy from −1 to 1 and attack true while pressed;
// attack(dx, dy) swings once toward a direction. `level.gems` asks for that many gems before the way out opens.

import { createSim } from '@ozsarman/clarityjs/sim';
import { DT, clamp, round3, dist, settingsFor, readMap, bfs, slide, lookAhead, hooked } from './common.js';

export const kit = {
  name: 'top-down',
  title: 'Top-down',
  describe: 'Walk four ways through rooms, swing at what chases you, find the key and reach the way out.',
  settings: {
    speed: { value: 4.2, min: 1, max: 12, unit: 'tiles/s' },
    hp: { value: 5, min: 1, max: 20 },
    reach: { value: 1.25, min: 0.6, max: 3, unit: 'tiles' },
    cooldown: { value: 0.35, min: 0.1, max: 2, unit: 's' },
    enemySpeed: { value: 2.4, min: 0, max: 10, unit: 'tiles/s' },
    sight: { value: 6, min: 1, max: 20, unit: 'tiles' },
    enemyHp: { value: 2, min: 1, max: 10 },
  },
  level: { map: ['###########', '#@...#...X#', '#.E..L..E.#', '#..k.#....#', '###########'] },
  examples: ['A twin-stick dungeon crawl in neon halls', 'Find the key in a maze of overgrown ruins', 'Clear the haunted cellar room by room'],
  input: ['keys', 'touch', 'pad'],
  continuous: true,
  controls: 'axes',
};

const R = 0.32;                           // the walker's radius, in tiles

function parse(map) {
  const m = readMap(map);
  const walls = new Array(m.w * m.h).fill(0);       // 0 floor, 1 wall, 2 locked door
  const s = { w: m.w, h: m.h, enemies: [], keys: [], gems: [], hearts: [], exit: null, start: null };
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const c = m.at(x, y), i = y * m.w + x, at = { x: x + 0.5, y: y + 0.5 };
    if (c === '#') walls[i] = 1;
    else if (c === 'L') walls[i] = 2;
    else if (c === '@') s.start = at;
    else if (c === 'X') s.exit = at;
    else if (c === 'E' || c === 'S') s.enemies.push({ ...at, kind: c === 'E' ? 'chaser' : 'sentry', hp: 0, alive: true, cool: 0, vx: 0, vy: 0, home: { ...at }, seen: false });
    else if (c === 'k') s.keys.push({ ...at, got: false });
    else if (c === 'o') s.gems.push({ ...at, got: false });
    else if (c === 'h') s.hearts.push({ ...at, got: false });
  }
  if (!s.start) throw new Error('a top-down level needs a start: @ in its map');
  if (!s.exit) throw new Error('a top-down level needs a way out: X in its map');
  return { ...s, walls };
}

const wallAt = (s, x, y) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? 1 : s.walls[y * s.w + x]);
const solid = (s) => (x, y) => wallAt(s, x, y) !== 0;

/** Can a straight line from a to b pass without a wall? (for sight and throws) */
function clear(s, ax, ay, bx, by) {
  const n = Math.ceil(dist(ax, ay, bx, by) * 3);
  for (let i = 1; i < n; i++) { const t = i / n; if (wallAt(s, Math.floor(ax + (bx - ax) * t), Math.floor(ay + (by - ay) * t))) return false; }
  return true;
}

function setup(level, cfg, rng) {
  const m = parse(level.map);
  for (const e of m.enemies) { e.hp = e.kind === 'sentry' ? Math.max(1, cfg.enemyHp - 1) : cfg.enemyHp; e.phase = rng() * 6.283; e.cool = rng() * 1.2; }
  return {
    ...m, cfg, x: m.start.x, y: m.start.y, fx: 0, fy: 1, ix: 0, iy: 0, attackHeld: false,
    hp: cfg.hp, hurt: 0, cool: 0, swing: 0, carrying: 0, gemsGot: 0, needGems: Number(level.gems ?? 0) || 0,
    shots: [], deaths: [], score: 0, won: false, lost: false, t: 0, time: Number(level.time ?? 0) || 0, best: 0,
  };
}

function hit(s, ctx, why, dmg = 1) {
  if (s.hurt > 0 || s.won || s.lost) return;
  s.hp -= dmg; s.hurt = 1;
  s.deaths.push({ x: round3(s.x), y: round3(s.y), why, t: round3(s.t) });
  ctx.emit({ type: 'hurt', why, hp: s.hp });
  if (s.hp <= 0) { s.lost = true; ctx.emit({ type: 'lost', why }); }
}

function swing(s, ctx, dx, dy) {
  if (s.cool > 0) return false;
  const l = Math.hypot(dx, dy);
  if (l > 0.01) { s.fx = dx / l; s.fy = dy / l; }
  s.cool = s.cfg.cooldown; s.swing = 0.15;
  ctx.emit({ type: 'swing', x: s.x, y: s.y, fx: s.fx, fy: s.fy });
  for (const e of s.enemies) {
    if (!e.alive) continue;
    const ex = e.x - s.x, ey = e.y - s.y, d = Math.hypot(ex, ey);
    if (d > s.cfg.reach + 0.3 || (d > 0.4 && (ex * s.fx + ey * s.fy) / d < 0.2)) continue;
    e.hp--; e.vx = ex / (d || 1) * 6; e.vy = ey / (d || 1) * 6; e.cool = Math.max(e.cool, 0.4);
    ctx.emit({ type: 'strike', x: e.x, y: e.y });
    if (e.hp <= 0) { e.alive = false; s.score += 50; ctx.emit({ type: 'defeat', x: e.x, y: e.y }); }
  }
  return true;
}

function step(s, dt, ctx) {
  if (s.won || s.lost) return;
  const cfg = s.cfg;
  s.t += dt; s.hurt = Math.max(0, s.hurt - dt); s.cool = Math.max(0, s.cool - dt); s.swing = Math.max(0, s.swing - dt);
  // the walker
  let ix = s.ix, iy = s.iy; const l = Math.hypot(ix, iy);
  if (l > 1) { ix /= l; iy /= l; }
  if (l > 0.1) { const fl = Math.hypot(ix, iy); s.fx = ix / fl; s.fy = iy / fl; }
  const moved = slide(s.x, s.y, ix * cfg.speed * dt, iy * cfg.speed * dt, R, solid(s));
  s.x = moved.x; s.y = moved.y;
  if (s.attackHeld) swing(s, ctx, s.fx, s.fy);
  // a locked door touched with a key in hand opens
  if (s.carrying > 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const cx = Math.floor(s.x + dx * (R + 0.15)), cy = Math.floor(s.y + dy * (R + 0.15));
    if (wallAt(s, cx, cy) === 2) { s.walls[cy * s.w + cx] = 0; s.carrying--; ctx.emit({ type: 'unlock', x: cx, y: cy }); break; }
  }
  for (const k of s.keys) if (!k.got && dist(k.x, k.y, s.x, s.y) < 0.6) { k.got = true; s.carrying++; ctx.emit({ type: 'key' }); }
  for (const g of s.gems) if (!g.got && dist(g.x, g.y, s.x, s.y) < 0.6) { g.got = true; s.gemsGot++; s.score += 10; ctx.emit({ type: 'gem' }); }
  for (const h of s.hearts) if (!h.got && s.hp < cfg.hp && dist(h.x, h.y, s.x, s.y) < 0.6) { h.got = true; s.hp++; ctx.emit({ type: 'heal' }); }
  // what is against you
  for (const e of s.enemies) {
    if (!e.alive) continue;
    e.cool = Math.max(0, e.cool - dt);
    const d = dist(e.x, e.y, s.x, s.y);
    const sees = d < cfg.sight && clear(s, e.x, e.y, s.x, s.y);
    if (sees) e.seen = true;
    let vx = e.vx * Math.max(0, 1 - dt * 8), vy = e.vy * Math.max(0, 1 - dt * 8);          // a knock fades
    if (e.kind === 'chaser') {
      const tx = e.seen ? s.x : e.home.x + Math.sin(s.t * 0.7 + e.phase) * 1.2, ty = e.seen ? s.y : e.home.y + Math.cos(s.t * 0.6 + e.phase) * 1.2;
      const ex = tx - e.x, ey = ty - e.y, el = Math.hypot(ex, ey) || 1;
      if (e.cool <= 0.2) { vx += ex / el * cfg.enemySpeed * (e.seen ? 1 : 0.4); vy += ey / el * cfg.enemySpeed * (e.seen ? 1 : 0.4); }
      if (e.seen && d > cfg.sight * 1.6) e.seen = false;
      if (d < R + 0.36 && e.cool <= 0) { hit(s, ctx, 'chaser'); e.cool = 0.8; }
    } else if (sees && e.cool <= 0) {
      const ex = s.x - e.x, ey = s.y - e.y, el = Math.hypot(ex, ey) || 1;
      s.shots.push({ x: e.x, y: e.y, vx: ex / el * 5, vy: ey / el * 5, life: 3 });
      e.cool = 1.6; ctx.emit({ type: 'throw', x: e.x, y: e.y });
    }
    const em = slide(e.x, e.y, vx * dt, vy * dt, 0.3, solid(s));
    e.x = em.x; e.y = em.y; if (e.kind === 'chaser' && e.cool > 0.2) { e.vx = vx; e.vy = vy; } else { e.vx *= 0.9; e.vy *= 0.9; }
  }
  for (const sh of s.shots) {
    sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.life -= dt;
    if (wallAt(s, Math.floor(sh.x), Math.floor(sh.y))) sh.life = 0;
    else if (dist(sh.x, sh.y, s.x, s.y) < R + 0.12) { sh.life = 0; hit(s, ctx, 'throw'); }
  }
  s.shots = s.shots.filter((sh) => sh.life > 0);
  // the way out
  if (s.gemsGot >= s.needGems && dist(s.x, s.y, s.exit.x, s.exit.y) < 0.6) { s.won = true; s.score += Math.max(0, 300 - Math.round(s.t * 2)) + s.hp * 20; ctx.emit({ type: 'won' }); }
  if (s.time && s.t >= s.time && !s.won) { s.lost = true; ctx.emit({ type: 'lost', why: 'time' }); }
}

const ACTIONS = {
  /** Hold a direction (dx, dy from −1 to 1) and the attack button. */
  input(s, ctx, dx = 0, dy = 0, attack = false) { s.ix = clamp(Number(dx) || 0, -1, 1); s.iy = clamp(Number(dy) || 0, -1, 1); s.attackHeld = !!attack; },
  /** Swing once, toward a direction (the way you face when none is given). */
  attack(s, ctx, dx, dy) { return swing(s, ctx, dx ?? s.fx, dy ?? s.fy); },
  stop(s) { s.ix = 0; s.iy = 0; s.attackHeld = false; },
};

/** The cell to go to next: a key while a locked door is between, gems still asked for, else the way out. */
function target(s) {
  const open = (x, y) => wallAt(s, x, y) === 0;
  const openKey = (x, y) => wallAt(s, x, y) === 0 || (s.carrying > 0 && wallAt(s, x, y) === 2);
  const toExit = bfs(s.w, s.h, s.x, s.y, openKey, (x, y) => x === Math.floor(s.exit.x) && y === Math.floor(s.exit.y));
  if (s.gemsGot < s.needGems) {
    const g = bfs(s.w, s.h, s.x, s.y, openKey, (x, y) => s.gems.some((k) => !k.got && Math.floor(k.x) === x && Math.floor(k.y) === y));
    if (g) return g;
  }
  if (toExit) return toExit;
  const key = bfs(s.w, s.h, s.x, s.y, open, (x, y) => s.keys.some((k) => !k.got && Math.floor(k.x) === x && Math.floor(k.y) === y));
  if (key) return key;
  return bfs(s.w, s.h, s.x, s.y, (x, y) => wallAt(s, x, y) !== 1, (x, y) => wallAt(s, x, y) === 2);
}

function value(s) {
  if (s.won) return 1e6 + s.hp * 1000 - s.t;
  if (s.lost) return -1e6;
  const way = target(s);
  return -(way ? way.length : 50) * 10 + s.hp * 40 + s.carrying * 30 + s.gemsGot * 30 - s.enemies.filter((e) => e.alive).length * 3;
}

export const bots = {
  random(sim, rng, memo) {
    if (!memo.in || rng.chance(0.2)) memo.in = [rng.pick([-1, 0, 1]), rng.pick([-1, 0, 1]), rng.chance(0.3)];
    return { act: 'input', args: memo.in, for: 0.1 };
  },
  greedy(sim) {
    // straight for what it wants, swinging at what is close: no way round walls
    const s = sim.state, goal = s.gemsGot < s.needGems ? s.gems.find((g) => !g.got) : s.keys.find((k) => !k.got) && s.walls.includes(2) && !s.carrying ? s.keys.find((k) => !k.got) : s.exit;
    const near = s.enemies.find((e) => e.alive && dist(e.x, e.y, s.x, s.y) < s.cfg.reach + 0.2);
    const dx = (goal?.x ?? s.x) - s.x, dy = (goal?.y ?? s.y) - s.y, l = Math.hypot(dx, dy) || 1;
    return { act: 'input', args: [dx / l, dy / l, !!near], for: 0.1 };
  },
  planner(sim, rng, memo) {
    const s = sim.state;
    // a chaser close by: face it and swing; one at a distance that sees us: wait for it with the sword out
    const foes = s.enemies.filter((e) => e.alive && dist(e.x, e.y, s.x, s.y) < 2.2 && clear(s, s.x, s.y, e.x, e.y)).sort((a, b) => dist(a.x, a.y, s.x, s.y) - dist(b.x, b.y, s.x, s.y));
    if (foes.length) {
      const e = foes[0], dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy) || 1;
      if (d < s.cfg.reach + 0.2 && s.cool <= 0) return { act: 'attack', args: [dx / d, dy / d], for: 0.05 };
      // keep the distance of a swing: step back when hurt, else close in
      const k = s.hurt > 0.5 ? -0.6 : d > s.cfg.reach ? 1 : 0;
      return { act: 'input', args: [dx / d * k, dy / d * k, false], for: 0.05 };
    }
    // a sentry that sees us and is reachable: go and strike it; else the way
    const way = target(s);
    memo.seen ??= { x: s.x, y: s.y, t: s.t };
    if (dist(s.x, s.y, memo.seen.x, memo.seen.y) > 1) memo.seen = { x: s.x, y: s.y, t: s.t };
    if (!way || !way.length) return { act: 'input', args: [rng.range(-1, 1), rng.range(-1, 1), false], for: 0.2 };
    const next = way[Math.min(1, way.length - 1)], tx = next.x + 0.5, ty = next.y + 0.5;
    let dx = tx - s.x, dy = ty - s.y;
    // dodge a throw coming at us
    for (const sh of s.shots) {
      const rx = s.x - sh.x, ry = s.y - sh.y, ahead = (rx * sh.vx + ry * sh.vy) / 25;
      if (ahead > 0 && ahead < 0.6) { const px = -sh.vy, py = sh.vx; const side = Math.sign(rx * px + ry * py) || 1; dx += px * side * 0.4; dy += py * side * 0.4; }
    }
    const l = Math.hypot(dx, dy) || 1;
    const stuck = s.t - memo.seen.t > 2;
    return { act: 'input', args: stuck ? [rng.range(-1, 1), rng.range(-1, 1), false] : [dx / l, dy / l, false], for: stuck ? 0.3 : 0.1 };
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
      won: s.won, lost: s.lost, x: round3(s.x), y: round3(s.y), hp: s.hp, keys: s.carrying, gems: s.gemsGot, needGems: s.needGems,
      enemies: s.enemies.filter((e) => e.alive).length, exit: { x: s.exit.x, y: s.exit.y }, t: round3(s.t), w: s.w, h: s.h,
      score: hooks.score ? hooks.score(s) : s.score, deaths: s.deaths.length,
    }),
  });
  sim.kit = kit; sim.bots = bots;
  sim.value = () => (hooks.value ? hooks.value(sim.state) : value(sim.state));
  return sim;
}

// ─── levels ──────────────────────────────────────────────────────────────────

/**
 * Rooms joined by corridors, walked from the start to the way out; a locked door on the way with its key in a
 * room before it; chasers, sentries, gems and a heart in the rooms. → the map
 */
export function topdownLevel(rng, { rooms = 4, chasers = 2, sentries = 0, gems = 3, locked = true, room = [7, 5] } = {}) {
  const gw = Math.max(2, Math.ceil(Math.sqrt(rooms + 1))), gh = gw;
  const [rw, rh] = room, cw = rw + 3, ch = rh + 3;
  // a walk over a grid of rooms
  const cells = [{ x: 0, y: rng.int(0, gh - 1) }], seen = new Set([`${cells[0].x},${cells[0].y}`]);
  while (cells.length < rooms) {
    const last = cells[cells.length - 1];
    const next = rng.shuffle([[1, 0], [0, 1], [0, -1], [-1, 0], [1, 0]]).map(([dx, dy]) => ({ x: last.x + dx, y: last.y + dy })).find((c) => c.x >= 0 && c.y >= 0 && c.x < gw && c.y < gh && !seen.has(`${c.x},${c.y}`));
    if (!next) break;
    seen.add(`${next.x},${next.y}`); cells.push(next);
  }
  const W = gw * cw + 1, H = gh * ch + 1;
  const g = Array.from({ length: H }, () => new Array(W).fill('#'));
  const origin = (c) => ({ x: c.x * cw + 2, y: c.y * ch + 2 });
  for (const c of cells) { const o = origin(c); for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) g[o.y + y][o.x + x] = '.'; }
  const doorAt = [];
  for (let i = 1; i < cells.length; i++) {
    const a = origin(cells[i - 1]), b = origin(cells[i]);
    const ax = a.x + (rw >> 1), ay = a.y + (rh >> 1), bx = b.x + (rw >> 1), by = b.y + (rh >> 1);
    let x = ax, y = ay;
    const cells_ = [];
    while (x !== bx) { x += Math.sign(bx - x); if (g[y][x] === '#') { g[y][x] = '.'; cells_.push({ x, y }); } }
    while (y !== by) { y += Math.sign(by - y); if (g[y][x] === '#') { g[y][x] = '.'; cells_.push({ x, y }); } }
    doorAt.push(cells_[Math.floor(cells_.length / 2)] ?? null);
  }
  const free = (c) => { const o = origin(c), out = []; for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) if (g[o.y + y][o.x + x] === '.') out.push({ x: o.x + x, y: o.y + y }); return rng.shuffle(out); };
  const put = (c, ch_) => { const f = free(c).find((p) => g[p.y][p.x] === '.'); if (f) g[f.y][f.x] = ch_; return f; };
  const first = cells[0], last = cells[cells.length - 1];
  const s0 = origin(first); g[s0.y + (rh >> 1)][s0.x + 1] = '@';
  const e0 = origin(last); g[e0.y + (rh >> 1)][e0.x + rw - 2] = 'X';
  // a locked door on the last corridor, its key in a room before it (not the first, when there are three or more)
  if (locked && cells.length >= 2 && doorAt[doorAt.length - 1]) {
    const d = doorAt[doorAt.length - 1]; g[d.y][d.x] = 'L';
    const keyRoom = cells[cells.length >= 3 ? rng.int(1, cells.length - 2) : 0];
    put(keyRoom, 'k');
  }
  const middle = cells.slice(1);
  for (let i = 0; i < chasers; i++) put(middle.length ? middle[i % middle.length] : last, 'E');
  for (let i = 0; i < sentries; i++) put(middle.length ? middle[(i + 1) % middle.length] : last, 'S');
  for (let i = 0; i < gems; i++) put(cells[i % cells.length], 'o');
  if (cells.length >= 3) put(cells[Math.floor(cells.length / 2)], 'h');
  // trim the empty edge
  const rows = g.map((r) => r.join(''));
  const used = rows.map((r) => /[^#]/.test(r));
  const top = Math.max(0, used.indexOf(true) - 1), bottom = Math.min(rows.length, used.lastIndexOf(true) + 2);
  const sliced = rows.slice(top, bottom);
  let left = Infinity, right = 0;
  for (const r of sliced) { const m = /[^#]/.exec(r); if (m) { left = Math.min(left, m.index); right = Math.max(right, r.search(/[^#]#*$/) + 1); } }
  return sliced.map((r) => r.slice(Math.max(0, left - 1), right + 1));
}

/** Easier versions of a level, the smallest change first (for play()'s fixes). */
export function easier(lv) {
  const map = lv.map ?? [], out = [];
  let once = false;
  const fewer = map.map((r) => r.replace(/E/, (m) => (once ? m : ((once = true), '.'))));
  if (once) out.push({ change: { map: fewer }, say: 'one chaser fewer' });
  if (/[ES]/.test(map.join(''))) out.push({ change: { map: map.map((r) => r.replace(/[ES]/g, '.')) }, say: 'without its chasers and sentries' });
  if (lv.time) out.push({ change: { time: Math.round(lv.time * 1.5) }, say: `time ${lv.time} → ${Math.round(lv.time * 1.5)} s` });
  if (lv.gems) out.push({ change: { gems: Math.max(0, lv.gems - 1) }, say: `gems asked ${lv.gems} → ${lv.gems - 1}` });
  return out;
}
export function harder(lv) {
  const map = (lv.map ?? []).map(String), out = [];
  const floor = []; map.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') floor.push({ x, y }); }));
  const s = map.findIndex((r) => r.includes('@')), sx = s >= 0 ? map[s].indexOf('@') : 0;
  const far = floor.filter((p) => Math.abs(p.x - sx) + Math.abs(p.y - s) > 6);
  if (far.length) { const p = far[Math.floor(far.length / 2)]; const m = [...map]; m[p.y] = m[p.y].slice(0, p.x) + 'E' + m[p.y].slice(p.x + 1); out.push({ change: { map: m }, say: 'a chaser more' }); }
  if (lv.time) out.push({ change: { time: Math.max(10, Math.round(lv.time * 0.8)) }, say: `time ${lv.time} → ${Math.max(10, Math.round(lv.time * 0.8))} s` });
  return out;
}
