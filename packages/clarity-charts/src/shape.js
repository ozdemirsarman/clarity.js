// @clarity-js/charts — shapes: the paths of lines, areas and slices, stacked series, the bins of a
// histogram, and a line of a million points cut down to what the picture can show. No DOM.

const r = (v) => Math.round(v * 100) / 100;

/**
 * Points [[x, y], …] → an SVG path. curve: 'linear' · 'monotone' (smooth, and never above or below
 * the points it passes: no false peaks) · 'step' (level, then a jump at each point's middle).
 * A point with a y that is not a number breaks the line there.
 */
export function linePath(points, curve = 'linear') {
  let d = '';
  for (const run of runs(points)) d += (d ? ' ' : '') + segment(run, curve);
  return d;
}
function runs(points) {
  const out = []; let cur = [];
  for (const p of points) { if (Number.isFinite(p[0]) && Number.isFinite(p[1])) cur.push(p); else if (cur.length) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur);
  return out;
}
function segment(p, curve) {
  if (p.length === 1) return `M${r(p[0][0])},${r(p[0][1])}h0`;
  if (curve === 'step') {
    let d = `M${r(p[0][0])},${r(p[0][1])}`;
    for (let i = 1; i < p.length; i++) { const mx = (p[i - 1][0] + p[i][0]) / 2; d += `H${r(mx)}V${r(p[i][1])}`; }
    return d + `H${r(p.at(-1)[0])}`;
  }
  if (curve !== 'monotone' || p.length < 3) return 'M' + p.map((q) => `${r(q[0])},${r(q[1])}`).join('L');
  // Fritsch–Carlson: slopes that keep each piece between its two points
  const n = p.length, dx = [], m = [], t = new Array(n);
  for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = dx[i] ? (p[i + 1][1] - p[i][1]) / dx[i] : 0; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${r(p[0][0])},${r(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${r(p[i][0] + h)},${r(p[i][1] + h * t[i])} ${r(p[i + 1][0] - h)},${r(p[i + 1][1] - h * t[i + 1])} ${r(p[i + 1][0])},${r(p[i + 1][1])}`;
  }
  return d;
}

/** The area between a line and a base: points [[x, y], …] and the base's y (a number, or a y per point). */
export function areaPath(points, base, curve = 'linear') {
  let d = '';
  for (const run of runs(points.map((p, i) => [...p, i]))) {
    const top = segment(run.map((q) => [q[0], q[1]]), curve);
    const back = run.slice().reverse().map((q) => [q[0], Array.isArray(base) ? base[q[2]] : base]);
    const bottom = curve === 'monotone' && Array.isArray(base) ? segment(back, curve).replace(/^M/, 'L') : 'L' + back.map((q) => `${r(q[0])},${r(q[1])}`).join('L');
    d += (d ? ' ' : '') + top + bottom + 'Z';
  }
  return d;
}

/**
 * A slice of a ring: centre, inner and outer radius, from angle a0 to a1 (radians, from twelve
 * o'clock, clockwise). Inner radius 0: a slice of a pie.
 */
export function arcPath(cx, cy, r0, r1, a0, a1) {
  const at = (rad, a) => [cx + rad * Math.sin(a), cy - rad * Math.cos(a)];
  const full = a1 - a0 >= Math.PI * 2 - 1e-6;
  // a whole circle: two half arcs (one arc from a point back to itself draws nothing)
  if (full) {
    let d = `M${r(cx)},${r(cy - r1)}A${r(r1)},${r(r1)} 0 1 1 ${r(cx)},${r(cy + r1)}A${r(r1)},${r(r1)} 0 1 1 ${r(cx)},${r(cy - r1)}Z`;
    if (r0 > 0) d += `M${r(cx)},${r(cy - r0)}A${r(r0)},${r(r0)} 0 1 0 ${r(cx)},${r(cy + r0)}A${r(r0)},${r(r0)} 0 1 0 ${r(cx)},${r(cy - r0)}Z`;
    return d;
  }
  const big = a1 - a0 > Math.PI ? 1 : 0, [x0, y0] = at(r1, a0), [x1, y1] = at(r1, a1);
  let d = `M${r(x0)},${r(y0)}A${r(r1)},${r(r1)} 0 ${big} 1 ${r(x1)},${r(y1)}`;
  if (r0 > 0) { const [x2, y2] = at(r0, a1), [x3, y3] = at(r0, a0); d += `L${r(x2)},${r(y2)}A${r(r0)},${r(r0)} 0 ${big} 0 ${r(x3)},${r(y3)}Z`; }
  else d += `L${r(cx)},${r(cy)}Z`;
  return d;
}

/** Series stacked one on another: rows and the keys to stack → for each key, [[y0, y1], …] per row. Negative values stack down. */
export function stack(rows, keys, value = (row, key) => Number(row[key]) || 0) {
  const up = rows.map(() => 0), down = rows.map(() => 0);
  return keys.map((k) => rows.map((row, i) => { const v = value(row, k); if (v >= 0) { const a = up[i]; up[i] += v; return [a, up[i]]; } const a = down[i]; down[i] += v; return [down[i], a]; }));
}

/** The smallest and largest finite number of a list ([0, 0] for none). */
export function extent(values) {
  let lo = Infinity, hi = -Infinity;
  for (const v of values) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return lo <= hi ? [lo, hi] : [0, 0];
}

/** Numbers sorted into bins of equal width with round edges: → [{ x0, x1, count }, …]. */
export function bins(values, count = 10) {
  const nums = values.filter(Number.isFinite);
  if (!nums.length) return [];
  let [lo, hi] = extent(nums);
  if (lo === hi) { lo -= 0.5; hi += 0.5; }
  const raw = (hi - lo) / Math.max(1, count), p = 10 ** Math.floor(Math.log10(raw)), e = raw / p;
  const w = (e >= 7.07 ? 10 : e >= 3.16 ? 5 : e >= 1.41 ? 2 : 1) * p, start = Math.floor(lo / w) * w, n = Math.max(1, Math.ceil((hi - start) / w + 1e-9));
  const out = Array.from({ length: n }, (_, i) => ({ x0: +(start + i * w).toPrecision(12), x1: +(start + (i + 1) * w).toPrecision(12), count: 0 }));
  for (const v of nums) out[Math.min(n - 1, Math.floor((v - start) / w))].count++;
  return out;
}

/**
 * A long line cut down to what a picture `width` pixels wide can show: for each pixel's column
 * the first, lowest, highest and last point, so no peak is lost. Points must be in order of x.
 * → [[x, y], …], at most about 4 × width points.
 */
export function decimate(points, width, x0 = points[0]?.[0], x1 = points.at(-1)?.[0]) {
  if (points.length <= width * 4) return points;
  const out = [], span = (x1 - x0) || 1;
  let col = -1, first, lo, hi, last;
  const flush = () => { if (!first) return; const seen = new Set(); for (const q of [first, lo, hi, last].sort((a, b) => a[0] - b[0])) if (!seen.has(q)) { seen.add(q); out.push(q); } };
  for (const p of points) {
    if (!Number.isFinite(p[1])) continue;
    const c = Math.floor(((p[0] - x0) / span) * width);
    if (c !== col) { flush(); col = c; first = lo = hi = last = p; continue; }
    if (p[1] < lo[1]) lo = p; if (p[1] > hi[1]) hi = p; last = p;
  }
  flush();
  return out;
}
