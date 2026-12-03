// @clarity-js/charts — the arithmetic behind the newer types, with no drawing: quartiles and
// densities (box plots, violins), Heikin-Ashi candles, technical indicators (SMA, EMA, WMA,
// Bollinger bands, MACD, RSI, momentum), a squarified treemap, a Sankey diagram, a word cloud,
// the seats of a parliament, and points gathered into groups. Each is a plain function.

// ── statistics ────────────────────────────────────────────────────────────────────
/** The p-quantile (0 … 1) of sorted numbers, between neighbours (the usual "type 7"). */
export function quantile(sorted, p) {
  if (!sorted.length) return NaN;
  const h = (sorted.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (h - lo);
}
/**
 * What a box plot draws for numbers: the quartiles, whiskers to the furthest values within
 * coef × IQR of the box (Tukey's 1.5), the values beyond as outliers, and the mean.
 */
export function boxStats(values, { coef = 1.5 } = {}) {
  const v = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const q1 = quantile(v, 0.25), median = quantile(v, 0.5), q3 = quantile(v, 0.75), iqr = q3 - q1;
  const lo = coef > 0 ? q1 - coef * iqr : -Infinity, hi = coef > 0 ? q3 + coef * iqr : Infinity;
  const inside = v.filter((x) => x >= lo && x <= hi);
  return { min: inside[0] ?? v[0], q1, median, q3, max: inside.at(-1) ?? v.at(-1), mean: v.reduce((a, b) => a + b, 0) / v.length, outliers: v.filter((x) => x < lo || x > hi), n: v.length, sorted: v };
}
/** A smooth estimate of how numbers are spread (Gaussian kernels, Silverman's bandwidth): [{ v, d }]. */
export function density(values, { points = 48, bandwidth } = {}) {
  const v = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return { coords: [], max: 0, min: NaN, maxV: NaN };
  const n = v.length, mean = v.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  const iqr = quantile(v, 0.75) - quantile(v, 0.25);
  const h = bandwidth ?? (1.06 * Math.min(sd || 1, iqr / 1.34 || sd || 1) * n ** -0.2 || 1);
  const lo = v[0], hi = v.at(-1), coords = [];
  for (let i = 0; i < points; i++) {
    const x = lo + ((hi - lo) * i) / Math.max(1, points - 1);
    let d = 0; for (const s of v) d += Math.exp(-0.5 * ((x - s) / h) ** 2);
    coords.push({ v: x, d: d / (n * h * Math.sqrt(2 * Math.PI)) });
  }
  return { coords, max: Math.max(...coords.map((c) => c.d)), min: lo, maxV: hi };
}

// ── finance ───────────────────────────────────────────────────────────────────────
/** Heikin-Ashi candles from plain ones: [{ open, high, low, close }] → the same, smoothed. */
export function heikinAshi(candles) {
  const out = [];
  let po = NaN, pc = NaN;
  for (const c of candles) {
    if (!c || !Number.isFinite(c.close)) { out.push(c); continue; }
    const close = (c.open + c.high + c.low + c.close) / 4, open = Number.isFinite(po) ? (po + pc) / 2 : (c.open + c.close) / 2;
    out.push({ ...c, open, close, high: Math.max(c.high, open, close), low: Math.min(c.low, open, close) });
    po = open; pc = close;
  }
  return out;
}
/** Simple moving average over `period` values (NaN until there are enough). */
export function sma(values, period = 14) {
  const out = []; let sum = 0, k = 0;
  const q = [];
  for (const v of values) {
    if (!Number.isFinite(v)) { out.push(NaN); continue; }
    q.push(v); sum += v; k++;
    if (q.length > period) sum -= q.shift();
    out.push(q.length === period ? sum / period : NaN);
  }
  void k;
  return out;
}
/** Exponential moving average (starting from the simple average of the first `period`). */
export function ema(values, period = 14) {
  const out = [], a = 2 / (period + 1);
  let prev = NaN, seed = [];
  for (const v of values) {
    if (!Number.isFinite(v)) { out.push(NaN); continue; }
    if (!Number.isFinite(prev)) { seed.push(v); if (seed.length === period) { prev = seed.reduce((s, x) => s + x, 0) / period; out.push(prev); } else out.push(NaN); continue; }
    prev = v * a + prev * (1 - a); out.push(prev);
  }
  return out;
}
/** Weighted moving average: the latest value counts `period` times, the oldest once. */
export function wma(values, period = 14) {
  const out = [], q = [], w = (period * (period + 1)) / 2;
  for (const v of values) {
    if (!Number.isFinite(v)) { out.push(NaN); continue; }
    q.push(v); if (q.length > period) q.shift();
    out.push(q.length === period ? q.reduce((s, x, i) => s + x * (i + 1), 0) / w : NaN);
  }
  return out;
}
/** Bollinger bands: the simple average and `k` standard deviations either side. */
export function bollinger(values, period = 20, k = 2) {
  const mid = sma(values, period), q = [];
  return values.map((v, i) => {
    if (Number.isFinite(v)) { q.push(v); if (q.length > period) q.shift(); }
    if (!Number.isFinite(mid[i])) return { mid: NaN, low: NaN, high: NaN };
    const sd = Math.sqrt(q.reduce((s, x) => s + (x - mid[i]) ** 2, 0) / q.length);
    return { mid: mid[i], low: mid[i] - k * sd, high: mid[i] + k * sd };
  });
}
/** MACD: the short EMA less the long, its signal line (an EMA of it) and the difference. */
export function macd(values, short = 12, long = 26, signal = 9) {
  const a = ema(values, short), b = ema(values, long), line = a.map((x, i) => x - b[i]);
  const sig = new Array(line.length).fill(NaN), firstValid = line.findIndex(Number.isFinite);
  if (firstValid >= 0) { const s = ema(line.slice(firstValid), signal); s.forEach((x, i) => { sig[firstValid + i] = x; }); }
  return line.map((m, i) => ({ macd: m, signal: sig[i], histogram: m - sig[i] }));
}
/** Relative strength index (Wilder's smoothing), 0 … 100. */
export function rsi(values, period = 14) {
  const out = [NaN]; let gain = 0, loss = 0;
  for (let i = 1; i < values.length; i++) {
    const d = values[i] - values[i - 1], g = Math.max(0, d), l = Math.max(0, -d);
    if (i <= period) { gain += g; loss += l; if (i < period) { out.push(NaN); continue; } gain /= period; loss /= period; }
    else { gain = (gain * (period - 1) + g) / period; loss = (loss * (period - 1) + l) / period; }
    out.push(loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));
  }
  return out;
}
/** Momentum: each value less the one `period` before it. */
export const momentum = (values, period = 10) => values.map((v, i) => (i >= period ? v - values[i - period] : NaN));

// ── a treemap: Bruls, Huizing and van Wijk's squarified layout ─────────────────────────
/**
 * Rectangles for values inside a rectangle, each as near square as the rest allow, in the order
 * given (sorted largest first gives the squarest). → [{ x, y, w, h, i }]
 */
export function squarify(values, { x = 0, y = 0, w = 1, h = 1 } = {}) {
  const items = values.map((v, i) => ({ v: Math.max(0, Number(v) || 0), i })).filter((d) => d.v > 0);
  const total = items.reduce((s, d) => s + d.v, 0), out = [];
  if (!total || w <= 0 || h <= 0) return values.map((_, i) => ({ x, y, w: 0, h: 0, i }));
  const scale = (w * h) / total;
  let rect = { x, y, w, h }, row = [], rest = items.map((d) => ({ ...d, a: d.v * scale }));
  const worst = (r, side) => { const s = r.reduce((t, d) => t + d.a, 0), mx = Math.max(...r.map((d) => d.a)), mn = Math.min(...r.map((d) => d.a)); return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn)); };
  const layRow = (r) => {
    const s = r.reduce((t, d) => t + d.a, 0), wide = rect.w >= rect.h;
    if (wide) { const cw = s / rect.h; let cy = rect.y; for (const d of r) { const ch = d.a / cw; out.push({ x: rect.x, y: cy, w: cw, h: ch, i: d.i }); cy += ch; } rect = { x: rect.x + cw, y: rect.y, w: rect.w - cw, h: rect.h }; }
    else { const ch = s / rect.w; let cx = rect.x; for (const d of r) { const cw = d.a / ch; out.push({ x: cx, y: rect.y, w: cw, h: ch, i: d.i }); cx += cw; } rect = { x: rect.x, y: rect.y + ch, w: rect.w, h: rect.h - ch }; }
  };
  while (rest.length) {
    const side = Math.min(rect.w, rect.h), d = rest[0];
    if (!row.length || worst([...row, d], side) <= worst(row, side)) { row.push(d); rest.shift(); }
    else { layRow(row); row = []; }
  }
  if (row.length) layRow(row);
  const byI = new Map(out.map((r) => [r.i, r]));
  return values.map((_, i) => byI.get(i) ?? { x, y, w: 0, h: 0, i });
}

/** A tree from flat rows with ids and parents (Highcharts's way), or rows with children. → { roots, nodes } */
export function treeOf(rows, { id = 'id', parent = 'parent', value = 'value', name = 'name' } = {}) {
  const nodes = rows.map((r, i) => ({ row: r, i, id: r?.[id] ?? r?.name ?? r?.label ?? r?.x ?? String(i), name: String(r?.[name] ?? r?.label ?? r?.x ?? r?.[id] ?? i), own: Number(r?.[value] ?? r?.y ?? r?.v), children: [], depth: 0, parent: null }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const roots = [];
  for (const n of nodes) { const p = n.row?.[parent]; const pn = p != null && p !== '' ? byId.get(p) : null; if (pn && pn !== n) { n.parent = pn; pn.children.push(n); } else roots.push(n); }
  const sum = (n, d) => { n.depth = d; const kids = n.children.reduce((s, c) => s + sum(c, d + 1), 0); n.value = n.children.length ? (Number.isFinite(n.own) && n.own > kids ? n.own : kids) : Math.max(0, Number.isFinite(n.own) ? n.own : 0); return n.value; };
  for (const r of roots) sum(r, 0);
  return { roots, nodes };
}

// ── a Sankey diagram ─────────────────────────────────────────────────────────────────
/**
 * Columns of nodes and the bands between them, for flows [{ from, to, flow }]. Nodes go in the
 * column after their furthest source; each is as tall as the larger of what flows in and out.
 * → { nodes: [{ name, x0, x1, y0, y1, value, column }], links: [{ from, to, flow, y0, y1, width, i }] }
 */
export function sankeyLayout(flows, { x = 0, y = 0, w = 1, h = 1, nodeWidth = 12, nodePadding = 10, order } = {}) {
  const names = [], idx = new Map();
  const node = (n) => { const k = String(n); if (!idx.has(k)) { idx.set(k, names.length); names.push(k); } return idx.get(k); };
  if (order) for (const n of order) node(n);
  const links = flows.map((f, i) => ({ s: node(f.from), t: node(f.to), flow: Math.max(0, Number(f.flow ?? f.weight ?? f.value) || 0), i })).filter((l) => l.s !== l.t);
  const N = names.length, ins = Array.from({ length: N }, () => 0), outs = Array.from({ length: N }, () => 0);
  for (const l of links) { outs[l.s] += l.flow; ins[l.t] += l.flow; }
  // the column: the longest way in (a cycle stops where it started)
  const col = new Array(N).fill(0);
  for (let pass = 0; pass < N; pass++) { let moved = false; for (const l of links) if (col[l.t] < col[l.s] + 1 && col[l.s] + 1 < N) { col[l.t] = col[l.s] + 1; moved = true; } if (!moved) break; }
  // nodes with nothing going out stand in the last column
  const last = Math.max(0, ...col);
  for (let k = 0; k < N; k++) if (!outs[k] && ins[k]) col[k] = last;
  const value = names.map((_, k) => Math.max(ins[k], outs[k]));
  const columns = Array.from({ length: last + 1 }, () => []);
  for (let k = 0; k < N; k++) columns[col[k]].push(k);
  const ky = Math.min(...columns.map((c) => (h - nodePadding * Math.max(0, c.length - 1)) / Math.max(1e-9, c.reduce((s, k) => s + value[k], 0))).filter(Number.isFinite));
  const step = last ? (w - nodeWidth) / last : 0;
  const nodes = names.map((name, k) => ({ name, value: value[k], column: col[k], x0: x + col[k] * step, x1: x + col[k] * step + nodeWidth, y0: 0, y1: 0, k }));
  for (const c of columns) {
    const used = c.reduce((s, k) => s + value[k] * ky, 0) + nodePadding * Math.max(0, c.length - 1);
    let cy = y + (h - used) / 2;
    for (const k of c) { nodes[k].y0 = cy; nodes[k].y1 = cy + value[k] * ky; cy = nodes[k].y1 + nodePadding; }
  }
  // the bands leave and arrive in the order of the nodes at their other end, so they do not cross at a node
  const outBy = Array.from({ length: N }, () => []), inBy = Array.from({ length: N }, () => []);
  for (const l of links) { outBy[l.s].push(l); inBy[l.t].push(l); }
  const placed = links.map((l) => ({ from: names[l.s], to: names[l.t], s: l.s, t: l.t, flow: l.flow, i: l.i, width: l.flow * ky, y0: 0, y1: 0 }));
  const byI = new Map(placed.map((p) => [p.i, p]));
  for (let k = 0; k < N; k++) {
    let a = nodes[k].y0;
    for (const l of outBy[k].sort((p, q) => nodes[p.t].y0 - nodes[q.t].y0)) { const p = byI.get(l.i); p.y0 = a + p.width / 2; a += p.width; }
    let b = nodes[k].y0;
    for (const l of inBy[k].sort((p, q) => nodes[p.s].y0 - nodes[q.s].y0)) { const p = byI.get(l.i); p.y1 = b + p.width / 2; b += p.width; }
  }
  for (const p of placed) { p.x0 = nodes[p.s].x1; p.x1 = nodes[p.t].x0; }
  return { nodes, links: placed, ky };
}

// ── a word cloud ──────────────────────────────────────────────────────────────────────
/**
 * Places for words of given sizes ([{ w, h }], largest first) on an Archimedean spiral from the
 * middle, none overlapping; a word that finds no room is left out (placed: false).
 */
export function cloudLayout(words, { w = 600, h = 300, padding = 2, spiral = 'archimedean' } = {}) {
  const boxes = [], cx = w / 2, cy = h / 2, ratio = w / Math.max(1, h);
  const hits = (b) => b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h || boxes.some((o) => b.x < o.x + o.w + padding && b.x + b.w + padding > o.x && b.y < o.y + o.h + padding && b.y + b.h + padding > o.y);
  return words.map((wd) => {
    for (let t = 0; t < 2400; t++) {
      const a = t * 0.11, r = spiral === 'rectangular' ? Math.floor(Math.sqrt(t)) * 3 : 1.6 * a;
      const px = cx + r * Math.cos(a) * ratio - wd.w / 2, py = cy + r * Math.sin(a) - wd.h / 2;
      const b = { x: px, y: py, w: wd.w, h: wd.h };
      if (!hits(b)) { boxes.push(b); return { ...b, placed: true }; }
    }
    return { x: 0, y: 0, w: wd.w, h: wd.h, placed: false };
  });
}

// ── the seats of a parliament ───────────────────────────────────────────────────────────
/**
 * Places for n seats in rows of a half ring (or from startAngle to endAngle, in degrees, 0 at the
 * top), filled from the left across every row, as Highcharts's item chart does.
 * → { seats: [{ x, y }], r } in a box of 1 × 1 centred at (0.5, 1) … scaled by the caller.
 */
export function parliamentSeats(n, { rows: rowsOpt, startAngle = -90, endAngle = 90, inner = 0.4 } = {}) {
  if (n <= 0) return { seats: [], r: 0 };
  const a0 = (startAngle * Math.PI) / 180, a1 = (endAngle * Math.PI) / 180, sweep = a1 - a0;
  let rows = rowsOpt ?? 1;
  if (!rowsOpt) for (rows = 1; rows < 60; rows++) { const cap = capacity(rows); if (cap >= n) break; }
  function capacity(k) { let c = 0; const band = (1 - inner) / k; for (let j = 0; j < k; j++) { const rr = inner + band * (j + 0.5); c += Math.max(1, Math.floor((Math.abs(sweep) * rr) / band)); } return c; }
  const band = (1 - inner) / rows, ring = [];
  for (let j = 0; j < rows; j++) { const rr = inner + band * (j + 0.5); ring.push({ rr, cap: Math.max(1, Math.floor((Math.abs(sweep) * rr) / band)) }); }
  const total = ring.reduce((s, q) => s + q.cap, 0);
  // share the seats among the rows by their room
  let left = n;
  ring.forEach((q, j) => { q.n = j === ring.length - 1 ? left : Math.min(left, Math.round((n * q.cap) / total)); left -= q.n; });
  const seats = [];
  for (const q of ring) for (let k = 0; k < q.n; k++) { const a = a0 + (q.n === 1 ? sweep / 2 : (sweep * k) / (q.n - 1)); seats.push({ x: Math.sin(a) * q.rr, y: -Math.cos(a) * q.rr, a }); }
  seats.sort((p, q) => p.a - q.a || q.y - p.y);
  return { seats, r: band * 0.42 };
}

// ── points gathered into groups (data grouping) ─────────────────────────────────────────
/**
 * Points [{ index, value, open?, high?, low?, close? }] gathered into groups `size` wide along
 * the index; approximation: 'average' | 'sum' | 'open' | 'high' | 'low' | 'close' | 'ohlc'.
 */
export function groupPoints(points, size, approximation = 'average') {
  if (!(size > 0)) return points;
  const groups = new Map();
  for (const p of points) {
    if (!Number.isFinite(p.index)) continue;
    const k = Math.floor(p.index / size) * size;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([k, list], gi) => {
    const vals = list.map((p) => p.value).filter(Number.isFinite);
    const first = list[0], lastP = list.at(-1);
    const base = { index: first.index, i: gi, raw: first.raw, group: list.length, groupStart: k, groupEnd: k + size };
    if (approximation === 'ohlc' || Number.isFinite(first.open)) {
      const open = first.open ?? first.value, close = lastP.close ?? lastP.value;
      const high = Math.max(...list.map((p) => p.high ?? p.value)), low = Math.min(...list.map((p) => p.low ?? p.value));
      return { ...base, open, high, low, close, value: close };
    }
    const sum = vals.reduce((a, b) => a + b, 0);
    const value = !vals.length ? NaN : approximation === 'sum' ? sum : approximation === 'open' ? vals[0] : approximation === 'close' ? vals.at(-1) : approximation === 'high' ? Math.max(...vals) : approximation === 'low' ? Math.min(...vals) : sum / vals.length;
    return { ...base, value };
  });
}
