// @clarity-js/engine — what the kits share: settings clamped to their range, maps of strings, ways through a
// grid, small arithmetic. No DOM; plain data in, plain data out.

export const DT = 1 / 60;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const round3 = (v) => Math.round(v * 1000) / 1000;
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[(s.length >> 1) - 1] + s[s.length >> 1]) / 2) : 0; };

/** The game's settings for a kit, each within its range, the kit's value where the game has none. */
export function settingsFor(kitSettings, game) {
  const out = {};
  for (const [k, d] of Object.entries(kitSettings)) {
    const v = Number(game?.settings?.[k]);
    out[k] = Number.isFinite(v) ? clamp(v, d.min ?? -Infinity, d.max ?? Infinity) : d.value;
  }
  return out;
}

/** A map of strings → { w, h, at(x, y) → char, find(char) → [{ x, y }] }. */
export function readMap(map) {
  const rows = (map ?? []).map(String);
  const h = rows.length, w = Math.max(0, ...rows.map((r) => r.length));
  return {
    w, h, rows,
    at: (x, y) => (y < 0 || y >= h || x < 0 || x >= w ? '#' : rows[y][x] ?? ' '),
    find: (c) => { const out = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[y][x] === c) out.push({ x, y }); return out; },
  };
}

/**
 * The shortest way through a grid of cells, four ways, from (sx, sy) to the nearest cell `goal(x, y)` says
 * yes to. `open(x, y)` says whether a cell can be walked. → [{ x, y }, …] (the cells after the start) or null.
 */
export function bfs(w, h, sx, sy, open, goal, limit = 1e5) {
  sx = Math.floor(sx); sy = Math.floor(sy);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;
  const from = new Int32Array(w * h).fill(-1), start = sy * w + sx;
  from[start] = start;
  const queue = [start];
  for (let qi = 0; qi < queue.length && qi < limit; qi++) {
    const i = queue[qi], x = i % w, y = (i / w) | 0;
    if (i !== start && goal(x, y)) {
      const path = [];
      for (let k = i; k !== start; k = from[k]) path.push({ x: k % w, y: (k / w) | 0 });
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || from[n] >= 0 || !open(nx, ny)) continue;
      from[n] = i; queue.push(n);
    }
  }
  return null;
}

/** Cells a circle of radius r at (x, y) overlaps → is any of them solid? */
export function circleHits(x, y, r, solid) {
  for (let cy = Math.floor(y - r); cy <= Math.floor(y + r); cy++) for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
    if (!solid(cx, cy)) continue;
    const nx = clamp(x, cx, cx + 1), ny = clamp(y, cy, cy + 1);
    if ((nx - x) ** 2 + (ny - y) ** 2 < r * r) return true;
  }
  return false;
}

/** Move a circle by (dx, dy) through a grid, one axis at a time, stopping at solid cells. → { x, y, hitX, hitY } */
export function slide(x, y, dx, dy, r, solid) {
  let hitX = false, hitY = false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (r * 0.5)));
  for (let i = 0; i < steps; i++) {
    const nx = x + dx / steps;
    if (!circleHits(nx, y, r, solid)) x = nx; else hitX = true;
    const ny = y + dy / steps;
    if (!circleHits(x, ny, r, solid)) y = ny; else hitY = true;
  }
  return { x, y, hitX, hitY };
}

/** Try a decision on a copy of the game and play `seconds` on: what sim.value() says then. The game is put back. */
export function lookAhead(sim, decide, seconds, after) {
  const snap = sim.snapshot(), n = sim.log.length;
  decide();
  for (let t = 0; t < seconds && !sim.state.won && !sim.state.lost; t += DT) { after?.(t); sim.step(DT); }
  const v = sim.value();
  sim.restore(snap); sim.log.length = n;
  return v;
}

/** Keep the hooks a game gives on top of a kit: setup after the kit's, step after the kit's, won/lost as extra ends. */
export function hooked(hooks, kitActions) {
  return {
    actions: { ...kitActions, ...(hooks.actions ?? {}) },
    end(s, ctx) {
      if (s.won || s.lost) return;
      if (hooks.won?.(s)) { s.won = true; ctx.emit({ type: 'won' }); }
      else if (hooks.lost?.(s)) { s.lost = true; ctx.emit({ type: 'lost', why: 'rules' }); }
    },
  };
}
