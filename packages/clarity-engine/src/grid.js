// @clarity-js/engine — the puzzle-grid kit: a board of cells, one move at a time, and four kinds of goal.
//
//   match   swap two neighbours to line up three or more of a colour; reach `target` points in `moves`
//   push    walk a keeper who pushes crates onto marks (a map: # wall, . mark, $ crate, * crate on a mark, @ keeper)
//   lights  pressing a cell flips it and its four neighbours; turn every light off
//   slide   slide the tiles into order, the gap last
//
// Every game is a simulation of the sim kit (createSim): the same seed plays the same board, a bot can
// try a move and take it back (snapshot/restore), and the page only draws what report() says.

import { createSim, createRng } from '@ozsarman/clarityjs/sim';

const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const DIR_NAMES = Object.keys(DIRS);

export const kit = {
  name: 'puzzle-grid',
  title: 'Puzzle on a grid',
  describe: 'A board of cells and one move at a time: match colours, push crates onto marks, switch lights off, or slide tiles into order.',
  goals: ['match', 'push', 'lights', 'slide'],
  settings: {},
  level: {
    match: { size: [7, 7], colors: 5, moves: 20, target: 600 },
    push: { map: ['#######', '#     #', '# $.  #', '#  @  #', '#######'], moves: 40 },
    lights: { size: [5, 5], presses: 6, moves: 30 },
    slide: { size: [3, 3], shuffle: 24, moves: 60 },
  },
  examples: ['A calm marbling puzzle: comb the ink to match the pattern', 'Push the tea glasses onto the tray marks', 'Switch off every lantern in the night market', 'Slide the tiles of a broken mosaic into place'],
  input: ['tap', 'drag', 'arrows'],
  continuous: false,
};

// ─── the board ───────────────────────────────────────────────────────────────

const at = (s, x, y) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? null : s.cells[y * s.w + x]);
const put = (s, x, y, v) => { s.cells[y * s.w + x] = v; };

function parseMap(map) {
  const rows = map.map((r) => String(r));
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const walls = [], marks = [], boxes = [];
  let player = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rows[y][x] ?? ' ';
    walls.push(c === '#');
    marks.push(c === '.' || c === '*' || c === '+');
    if (c === '$' || c === '*') boxes.push(y * w + x);
    if (c === '@' || c === '+') player = y * w + x;
  }
  return { w, h, walls, marks, boxes, player };
}

// match: runs of three or more, in rows and in columns
function runs(s) {
  const hit = new Set();
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const v = at(s, x, y);
    if (v == null || v < 0) continue;
    if (x <= s.w - 3 && at(s, x + 1, y) === v && at(s, x + 2, y) === v) { let k = x; while (at(s, k, y) === v) hit.add(y * s.w + k++); }
    if (y <= s.h - 3 && at(s, x, y + 1) === v && at(s, x, y + 2) === v) { let k = y; while (at(s, x, k) === v) hit.add(k++ * s.w + x); }
  }
  return hit;
}

function fillNoRuns(s, rng) {
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    let v, tries = 0;
    do { v = rng.int(s.colors); tries++; }
    while (tries < 20 && ((x >= 2 && at(s, x - 1, y) === v && at(s, x - 2, y) === v) || (y >= 2 && at(s, x, y - 1) === v && at(s, x, y - 2) === v)));
    put(s, x, y, v);
  }
}

function swapMakesRun(s, x, y, x2, y2) {
  const a = at(s, x, y), b = at(s, x2, y2);
  if (a == null || b == null || a === b) return false;
  put(s, x, y, b); put(s, x2, y2, a);
  const ok = runs(s).size > 0;
  put(s, x, y, a); put(s, x2, y2, b);
  return ok;
}

function matchMoves(s) {
  const out = [];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    if (x < s.w - 1 && swapMakesRun(s, x, y, x + 1, y)) out.push({ act: 'swap', args: [x, y, 'right'] });
    if (y < s.h - 1 && swapMakesRun(s, x, y, x, y + 1)) out.push({ act: 'swap', args: [x, y, 'down'] });
  }
  return out;
}

function settle(s, ctx) {
  let chain = 0, cleared = 0;
  for (;;) {
    const hit = runs(s);
    if (!hit.size) break;
    chain++;
    cleared += hit.size;
    s.score += hit.size * 10 * chain;
    for (const i of hit) s.cells[i] = -1;
    ctx.emit({ type: 'clear', cells: [...hit], chain });
    for (let x = 0; x < s.w; x++) {          // gravity, then new pieces from above
      let write = s.h - 1;
      for (let y = s.h - 1; y >= 0; y--) { const v = at(s, x, y); if (v >= 0) { put(s, x, write, v); if (write !== y) put(s, x, y, -1); write--; } }
      for (let y = write; y >= 0; y--) put(s, x, y, ctx.rng.int(s.colors));
    }
  }
  if (!matchMoves(s).length) {             // no move left: shuffle (by the seed) until there is one
    let guard = 0;
    do { ctx.rng.shuffle(s.cells); guard++; } while ((runs(s).size || !matchMoves(s).length) && guard < 200);
    ctx.emit({ type: 'shuffle' });
  }
  return cleared;
}

// lights: press flips a cross
function flip(s, x, y) { for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = at(s, x + dx, y + dy); if (v != null) put(s, x + dx, y + dy, v ? 0 : 1); } }

// ─── the goals ───────────────────────────────────────────────────────────────

function setupGoal(level, ctx) {
  const goal = level.goal ?? 'match';
  const base = { ...kit.level[goal], ...level };
  const s = { goal, moves: Number(base.moves ?? 0) || 0, used: 0, score: 0, won: false, lost: false, target: Number(base.target ?? 0) || 0 };
  if (goal === 'match') {
    [s.w, s.h] = base.size ?? [7, 7];
    s.colors = Math.max(3, Math.min(8, base.colors ?? 5));
    s.cells = new Array(s.w * s.h).fill(0);
    fillNoRuns(s, ctx.rng);
    if (!matchMoves(s).length) settle(s, ctx);
  } else if (goal === 'push') {
    const m = parseMap(base.map);
    Object.assign(s, { w: m.w, h: m.h, walls: m.walls, marks: m.marks, boxes: m.boxes, player: m.player });
    if (s.player == null) throw new Error('a push level needs a keeper: @ in its map');
    if (!s.boxes.length || s.boxes.length > s.marks.filter(Boolean).length) throw new Error('a push level needs crates ($) and at least as many marks (.)');
    s.cells = s.walls.map((w) => (w ? 1 : 0));
  } else if (goal === 'lights') {
    [s.w, s.h] = base.size ?? [5, 5];
    s.cells = new Array(s.w * s.h).fill(0);
    const presses = Math.max(1, base.presses ?? Math.round((s.w * s.h) / 4));
    for (let i = 0; i < presses; i++) flip(s, ctx.rng.int(s.w), ctx.rng.int(s.h));
    if (s.cells.every((v) => !v)) flip(s, 0, 0);
  } else if (goal === 'slide') {
    [s.w, s.h] = base.size ?? [3, 3];
    s.cells = Array.from({ length: s.w * s.h }, (_, i) => (i + 1) % (s.w * s.h));
    s.gap = s.w * s.h - 1;
    let last = null;
    for (let i = 0, n = Math.max(2, base.shuffle ?? 24); i < n; i++) {
      const opts = DIR_NAMES.filter((d) => d !== last && slideOk(s, d));
      const d = ctx.rng.pick(opts);
      slideGap(s, d);
      last = { left: 'right', right: 'left', up: 'down', down: 'up' }[d];
    }
    if (solved(s)) { slideGap(s, slideOk(s, 'left') ? 'left' : 'up'); }
  } else throw new Error(`no goal "${goal}" in the puzzle-grid kit (it has ${kit.goals.join(', ')})`);
  return s;
}

function slideOk(s, d) { const [dx, dy] = DIRS[d]; const x = (s.gap % s.w) + dx, y = Math.floor(s.gap / s.w) + dy; return x >= 0 && y >= 0 && x < s.w && y < s.h; }
function slideGap(s, d) { const [dx, dy] = DIRS[d]; const to = s.gap + dx + dy * s.w; s.cells[s.gap] = s.cells[to]; s.cells[to] = 0; s.gap = to; }

function solved(s) {
  if (s.goal === 'match') return s.target > 0 && s.score >= s.target;
  if (s.goal === 'push') return s.boxes.every((b) => s.marks[b]);
  if (s.goal === 'lights') return s.cells.every((v) => !v);
  if (s.goal === 'slide') return s.cells.every((v, i) => v === (i + 1) % (s.w * s.h));
  return false;
}

function legal(s) {
  if (s.won || s.lost) return [];
  if (s.goal === 'match') return matchMoves(s);
  if (s.goal === 'push') return DIR_NAMES.filter((d) => pushOk(s, d)).map((d) => ({ act: 'move', args: [d] }));
  if (s.goal === 'lights') { const out = []; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) out.push({ act: 'press', args: [x, y] }); return out; }
  if (s.goal === 'slide') return DIR_NAMES.filter((d) => slideOk(s, d)).map((d) => ({ act: 'move', args: [d] }));
  return [];
}

function pushOk(s, d) {
  const [dx, dy] = DIRS[d], px = s.player % s.w, py = Math.floor(s.player / s.w);
  const nx = px + dx, ny = py + dy;
  if (nx < 0 || ny < 0 || nx >= s.w || ny >= s.h || s.walls[ny * s.w + nx]) return false;
  const n = ny * s.w + nx;
  if (!s.boxes.includes(n)) return true;
  const bx = nx + dx, by = ny + dy;
  if (bx < 0 || by < 0 || bx >= s.w || by >= s.h) return false;
  const b = by * s.w + bx;
  return !s.walls[b] && !s.boxes.includes(b);
}

function spend(s, ctx) {
  s.used++;
  if (solved(s)) { s.won = true; ctx.emit({ type: 'won', moves: s.used }); }
  else if (s.moves && s.used >= s.moves) { s.lost = true; ctx.emit({ type: 'lost', why: 'moves' }); }
}

const ACTIONS = {
  /** Swap a cell with its neighbour (match). dir: left, right, up, down. A swap that lines nothing up is refused. */
  swap(s, ctx, x, y, dir) {
    if (s.goal !== 'match' || s.won || s.lost) return false;
    const [dx, dy] = DIRS[dir] ?? [0, 0];
    if (!swapMakesRun(s, x, y, x + dx, y + dy)) { ctx.emit({ type: 'refused', x, y, dir }); return false; }
    const a = at(s, x, y); put(s, x, y, at(s, x + dx, y + dy)); put(s, x + dx, y + dy, a);
    ctx.emit({ type: 'swap', x, y, dir });
    settle(s, ctx);
    spend(s, ctx);
    return true;
  },
  /** Move: the keeper (push) or the gap (slide). dir: left, right, up, down. */
  move(s, ctx, dir) {
    if (s.won || s.lost || !DIRS[dir]) return false;
    if (s.goal === 'push') {
      if (!pushOk(s, dir)) return false;
      const [dx, dy] = DIRS[dir], n = s.player + dx + dy * s.w, i = s.boxes.indexOf(n);
      if (i >= 0) { s.boxes[i] = n + dx + dy * s.w; ctx.emit({ type: 'push', from: n, to: s.boxes[i] }); }
      s.player = n;
    } else if (s.goal === 'slide') {
      if (!slideOk(s, dir)) return false;
      slideGap(s, dir);
    } else return false;
    spend(s, ctx);
    return true;
  },
  /** Press a cell (lights): it and its four neighbours flip. */
  press(s, ctx, x, y) {
    if (s.goal !== 'lights' || s.won || s.lost || at(s, x, y) == null) return false;
    flip(s, x, y);
    ctx.emit({ type: 'press', x, y });
    spend(s, ctx);
    return true;
  },
};

// ─── a game of this kit ──────────────────────────────────────────────────────

/**
 * @param {{ game: object, level: object, seed?: any, hooks?: object }} options
 *   hooks: the game's rules.js — setup(state, ctx), step(state, dt, ctx), actions { name(state, ctx, …) },
 *   won(state), lost(state), score(state): each takes the kit's place where it is given.
 */
export function create({ level, seed = 1, hooks = {} }) {
  const userActions = hooks.actions ?? {};
  const wrap = Object.fromEntries(Object.entries(userActions).map(([k, f]) => [k, (s, ctx, ...a) => { const r = f(s, ctx, ...a); check(s, ctx); return r; }]));
  const check = (s, ctx) => {
    if (s.won || s.lost) return;
    if (hooks.won?.(s)) { s.won = true; ctx.emit({ type: 'won', moves: s.used }); }
    else if (hooks.lost?.(s)) { s.lost = true; ctx.emit({ type: 'lost', why: 'rules' }); }
  };
  const kitActions = Object.fromEntries(Object.entries(ACTIONS).map(([k, f]) => [k, (s, ctx, ...a) => { const r = f(s, ctx, ...a); check(s, ctx); return r; }]));
  const sim = createSim({
    seed,
    setup: (ctx) => { const s = setupGoal(level, ctx); hooks.setup?.(s, ctx, level); return s; },
    step: (s, dt, ctx) => { hooks.step?.(s, dt, ctx); check(s, ctx); },
    actions: { ...kitActions, ...wrap },
    report: (s) => report(s, hooks),
  });
  sim.legal = () => legal(sim.state);
  sim.value = () => value(sim.state, hooks);
  sim.kit = kit;
  return sim;
}

function report(s, hooks) {
  const r = {
    goal: s.goal, w: s.w, h: s.h, cells: [...s.cells], won: s.won, lost: s.lost,
    moves: s.moves, used: s.used, left: s.moves ? s.moves - s.used : null,
    score: hooks.score ? hooks.score(s) : s.score, target: s.target || null,
  };
  if (s.goal === 'push') Object.assign(r, { player: s.player, boxes: [...s.boxes], marks: s.marks.map((m, i) => (m ? i : -1)).filter((i) => i >= 0), onMarks: s.boxes.filter((b) => s.marks[b]).length });
  if (s.goal === 'lights') r.lit = s.cells.filter(Boolean).length;
  if (s.goal === 'slide') r.inPlace = s.cells.filter((v, i) => v && v === i + 1).length;
  if (s.goal === 'match') r.colors = s.colors;
  return r;
}

/** How near the goal (higher is nearer): what a greedy bot climbs. */
function value(s, hooks) {
  if (s.won) return 1e9 - s.used;
  if (s.lost) return -1e9;
  if (hooks.value) return hooks.value(s);
  if (s.goal === 'match') return s.score;
  if (s.goal === 'lights') return -s.cells.filter(Boolean).length;
  if (s.goal === 'slide') { let d = 0; s.cells.forEach((v, i) => { if (!v) return; const t = v - 1; d += Math.abs((t % s.w) - (i % s.w)) + Math.abs(Math.floor(t / s.w) - Math.floor(i / s.w)); }); return -d; }
  if (s.goal === 'push') {
    const marks = s.marks.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
    let d = 0;
    for (const b of s.boxes) d += Math.min(...marks.map((m) => Math.abs((m % s.w) - (b % s.w)) + Math.abs(Math.floor(m / s.w) - Math.floor(b / s.w))));
    const px = s.player % s.w, py = Math.floor(s.player / s.w);
    const loose = s.boxes.filter((b) => !s.marks[b]).map((b) => Math.abs((b % s.w) - px) + Math.abs(Math.floor(b / s.w) - py));
    return -d * 10 - (loose.length ? Math.min(...loose) : 0);
  }
  return 0;
}

// ─── solving: what the planner bot uses ──────────────────────────────────────

/** Lights out by algebra (each press is its own inverse): the presses that switch everything off, or null. */
export function solveLights(cells, w, h) {
  const n = w * h, rows = [];
  for (let i = 0; i < n; i++) {
    const row = new Uint8Array(n + 1), x = i % w, y = Math.floor(i / w);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) row[yy * w + xx] = 1; }
    row[n] = cells[i] ? 1 : 0;
    rows.push(row);
  }
  let r = 0; const pivots = [];
  for (let c = 0; c < n && r < n; c++) {
    let p = r; while (p < n && !rows[p][c]) p++;
    if (p === n) continue;
    [rows[r], rows[p]] = [rows[p], rows[r]];
    for (let k = 0; k < n; k++) if (k !== r && rows[k][c]) for (let j = c; j <= n; j++) rows[k][j] ^= rows[r][j];
    pivots.push(c); r++;
  }
  for (let k = r; k < n; k++) if (rows[k][n]) return null;
  const press = new Uint8Array(n);
  pivots.forEach((c, i) => { press[c] = rows[i][n]; });
  return [...press].map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
}

/**
 * The shortest moves to the goal from where the game is, by search (push and slide), or null when it is
 * not found within `budget` positions.
 */
export function search(sim, { budget = 60000 } = {}) {
  const s0 = sim.state;
  if (s0.goal === 'lights') { const p = solveLights(s0.cells, s0.w, s0.h); return p && p.map((i) => ({ act: 'press', args: [i % s0.w, Math.floor(i / s0.w)] })); }
  if (s0.goal !== 'push' && s0.goal !== 'slide') return null;
  const key = (s) => (s.goal === 'push' ? s.player + '|' + [...s.boxes].sort((a, b) => a - b).join(',') : s.cells.join(','));
  const h = (s) => -value(s, {});
  const start = sim.snapshot();
  const seen = new Map([[key(s0), null]]);
  // best-first on (moves so far + estimate): A* for slide, greedy-weighted for push
  const open = [{ snap: start, path: [], f: h(s0) }];
  let n = 0;
  while (open.length && n < budget) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    n++;
    sim.restore(cur.snap);
    for (const m of legal(sim.state)) {
      sim.restore(cur.snap);
      const saveLog = sim.log.length;
      sim.act(m.act, ...m.args);
      sim.log.length = saveLog;
      const s = sim.state;
      if (s.won) { sim.restore(start); return [...cur.path, m]; }
      if (s.lost) continue;
      const k = key(s);
      if (seen.has(k)) continue;
      seen.set(k, null);
      const path = [...cur.path, m];
      open.push({ snap: sim.snapshot(), path, f: path.length * (s.goal === 'push' ? 0.5 : 1) + h(s) / (s.goal === 'push' ? 10 : 1) });
    }
  }
  sim.restore(start);
  return null;
}

/** Easier and harder versions of a level, the smallest change first (play()'s fixes, the editor's buttons). */
export function easier(lv) {
  const goal = lv.goal ?? 'match', out = [];
  if (goal === 'match' && lv.target) out.push({ change: { target: Math.round(lv.target * 0.8 / 10) * 10 }, say: `target ${lv.target} → ${Math.round(lv.target * 0.8 / 10) * 10}` });
  if (lv.moves) out.push({ change: { moves: Math.ceil(lv.moves * 1.25) }, say: `moves ${lv.moves} → ${Math.ceil(lv.moves * 1.25)}` });
  if (goal === 'slide' && lv.shuffle) out.push({ change: { shuffle: Math.max(4, Math.round(lv.shuffle * 0.75)) }, say: `shuffle ${lv.shuffle} → ${Math.max(4, Math.round(lv.shuffle * 0.75))}` });
  if (goal === 'lights' && lv.presses > 1) out.push({ change: { presses: lv.presses - 1 }, say: `presses ${lv.presses} → ${lv.presses - 1}` });
  return out;
}
export function harder(lv) {
  const goal = lv.goal ?? 'match', out = [];
  if (goal === 'match') out.push({ change: { target: Math.round(((lv.target ?? 600) * 1.2) / 10) * 10 }, say: `target ${lv.target ?? 600} → ${Math.round(((lv.target ?? 600) * 1.2) / 10) * 10}` });
  if (goal === 'lights') out.push({ change: { presses: (lv.presses ?? 6) + 2 }, say: `presses ${lv.presses ?? 6} → ${(lv.presses ?? 6) + 2}` });
  if (goal === 'slide') out.push({ change: { shuffle: (lv.shuffle ?? 24) + 8 }, say: `shuffle ${lv.shuffle ?? 24} → ${(lv.shuffle ?? 24) + 8}` });
  if (lv.moves) out.push({ change: { moves: Math.max(1, Math.floor(lv.moves * 0.8)) }, say: `moves ${lv.moves} → ${Math.max(1, Math.floor(lv.moves * 0.8))}` });
  return out;
}
