// @clarity-js/charts — charts with depth, as Highcharts 3D draws them: columns and bars as boxes in a
// frame with a back wall and a floor, a pie with thickness, and points and a surface in a cube that
// turns. They are drawn as SVG (or on a canvas) from projected points, so the tooltip, the legend, the
// sentence for a screen reader and the server's string all still work; a drag turns them.
//
//   options.chart3d: { alpha: 15, beta: 15, depth: 50, viewDistance: 25 }   (Highcharts's chart.options3d)
//   new Chart(el, { type: 'column3d', data })        // also bar3d (across), pie3d, doughnut3d, scatter3d, surface

import { bar, bandOf, extentOf, num } from './controllers.js';
import { shade, mix, contrastOn } from './fills.js';
import { formatNumber } from './format.js';
import { niceStep } from './scale.js';
import { PALETTE } from './plugins.js';
import { colorScaleOf } from './types.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
const r1 = (v) => Math.round(v * 10) / 10;
const themeOf = (chart) => chart.resolved.theme ?? {};
const fmtOf = (chart) => (v) => formatNumber(v, { locale: chart.resolved.locale });
const poly = (pts) => 'M' + pts.map((p) => `${r1(p[0])},${r1(p[1])}`).join('L') + 'Z';
const inPoly = (pts, x, y) => { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi) inside = !inside; } return inside; };

/** The view of a chart with depth: its tilt (alpha), turn (beta), depth and distance; a drag changes the first two. */
export function view3d(chart, d = {}) {
  const o = { alpha: 15, beta: 15, depth: 50, viewDistance: 25, ...d, ...(chart.resolved.chart3d ?? {}) };
  return { ...o, alpha: chart._rot?.alpha ?? o.alpha, beta: chart._rot?.beta ?? o.beta };
}

// ── columns and bars as boxes ─────────────────────────────────────────────────────────────────
// an oblique view: a point at depth z is moved by z·(sin β, −sin α)
const oblique = (chart) => { const v = view3d(chart); return { ...v, kx: Math.sin(v.beta * RAD), ky: -Math.sin(v.alpha * RAD) }; };
const column3d = {
  ...bar, name: '3D column chart', three: 'oblique', stack: true,
  defaults: { interaction: { mode: 'index', intersect: false } },
  scales: () => ({ index: { offset: true, grid: { drawOnChartArea: false } }, value: { beginAtZero: true, grid: { drawOnChartArea: false } } }),
  reserve(chart) { const v = oblique(chart); return { right: Math.max(0, v.depth * v.kx), left: Math.max(0, -v.depth * v.kx), top: Math.max(0, -v.depth * v.ky), bottom: Math.max(0, v.depth * v.ky) }; },
  update(chart, meta, mode) {
    bar.update(chart, meta, mode);
    const v = oblique(chart), metas = chart.metas.filter((m) => m.type === meta.type), k = Math.max(0, metas.indexOf(meta));
    // datasets side by side share the depth; with grouped: false each stands in a row of its own, one behind the other
    const rows = meta.dataset.grouped === false || chart.resolved.datasets?.[meta.type]?.grouped === false || chart.resolved.grouped === false ? metas.length : 1, row = rows > 1 ? k : 0, dz = v.depth / rows;
    meta.z = [dz * row + dz * 0.12, dz * row + dz * 0.88];
    meta.depth3 = v;
    if (rows > 1) {
      // in rows, each column has its category's whole width rather than a share of it
      const ix = chart.scales[meta.iAxisID], { slot } = bandOf(chart, meta), w = slot * chart.option(meta, 'categoryPercentage', 0, null, 0.8) * chart.option(meta, 'barPercentage', 0, null, 0.9);
      for (const e of meta.elements) { const c = ix.getPixelForValue(e.parsed.index, e.parsed.i); if (e.horizontal) e.y = c; else e.x = c; e.width = w; }
    }
    for (const e of meta.elements) {
      const box = e.horizontal ? { l: Math.min(e.base, e.x), r: Math.max(e.base, e.x), t: e.y - e.width / 2, b: e.y + e.width / 2 } : { l: e.x - e.width / 2, r: e.x + e.width / 2, t: Math.min(e.base, e.y), b: Math.max(e.base, e.y) };
      const z1 = meta.z[1];
      e.bounds = { l: Math.min(box.l, box.l + z1 * v.kx), r: Math.max(box.r, box.r + z1 * v.kx), t: Math.min(box.t, box.t + z1 * v.ky), b: Math.max(box.b, box.b + z1 * v.ky) };
      e.tip = { x: (box.l + box.r) / 2 + (z1 * v.kx) / 2, y: box.t + (z1 * v.ky) / 2 };
    }
  },
  draw(painter, meta, chart) {
    const v = meta.depth3, first = chart.metas.find((m) => m.controller.three === 'oblique' && chart.isDatasetVisible(m.index));
    if (first === meta) drawFrame(painter, chart, v);
    painter.layer('datasets');
    const P = (x, y, z) => [x + z * v.kx, y + z * v.ky], [z0, z1] = meta.z;
    const els = meta.elements.filter((e) => !e.skip).slice();
    // the further side first: with the right sides seen, from the left
    els.sort((a, b) => (v.kx >= 0 ? a.x - b.x : b.x - a.x) || (v.ky <= 0 ? b.y - a.y : a.y - b.y));
    for (const e of els) {
      const o = e.options, active = chart.isActive(meta.index, e.index), c = active ? o.hoverBackgroundColor : o.backgroundColor, base = typeof c === 'string' ? c : PALETTE[0];
      const l = e.horizontal ? Math.min(e.base, e.x) : e.x - e.width / 2, r = e.horizontal ? Math.max(e.base, e.x) : e.x + e.width / 2;
      const t = e.horizontal ? e.y - e.width / 2 : Math.min(e.base, e.y), b = e.horizontal ? e.y + e.width / 2 : Math.max(e.base, e.y);
      const edge = o.borderWidth > 0 ? o.borderColor : shade(base, -0.25), st = (fill) => ({ fill, stroke: edge, width: 0.5, join: 'round', clip: null });
      const side = v.kx >= 0 ? r : l;
      painter.path(poly([P(side, t, z0), P(side, t, z1), P(side, b, z1), P(side, b, z0)]), st(shade(base, -0.22)));
      const cap = v.ky <= 0 ? t : b;
      painter.path(poly([P(l, cap, z0), P(r, cap, z0), P(r, cap, z1), P(l, cap, z1)]), st(shade(base, 0.18)));
      painter.path(poly([P(l, t, z0), P(r, t, z0), P(r, b, z0), P(l, b, z0)]), st(c));
    }
  },
};
// the back wall and floor of the frame, with the value axis's grid on them
function drawFrame(painter, chart, v) {
  const a = chart.chartArea, th = themeOf(chart), d = v.depth, P = (x, y, z) => [x + z * v.kx, y + z * v.ky];
  const wall = th.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(20,32,43,0.025)', grid = th.grid ?? 'rgba(0,0,0,0.1)';
  painter.layer('grid');
  const back = [P(a.left, a.top, d), P(a.right, a.top, d), P(a.right, a.bottom, d), P(a.left, a.bottom, d)];
  painter.path(poly(back), { fill: wall, stroke: grid, width: 1 });
  painter.path(poly([P(a.left, a.bottom, 0), P(a.right, a.bottom, 0), P(a.right, a.bottom, d), P(a.left, a.bottom, d)]), { fill: wall, stroke: grid, width: 1 });
  const sx = v.kx >= 0 ? a.left : a.right;
  painter.path(poly([P(sx, a.top, 0), P(sx, a.top, d), P(sx, a.bottom, d), P(sx, a.bottom, 0)]), { fill: wall, stroke: grid, width: 1 });
  for (const ax of Object.values(chart.scales)) {
    if (ax.axis === 'r' || ax.options.display === false) continue;
    for (const tk of ax.ticks) {
      const p = ax.getPixelForValue(tk.value);
      if (!ax.isHorizontal() && p >= a.top - 0.5 && p <= a.bottom + 0.5) { painter.line(...P(a.left, p, d), ...P(a.right, p, d), { stroke: grid, width: 1 }); painter.line(...P(sx, p, 0), ...P(sx, p, d), { stroke: grid, width: 1 }); }
      if (ax.isHorizontal() && ax.type !== 'category' && p >= a.left && p <= a.right) { painter.line(...P(p, a.top, d), ...P(p, a.bottom, d), { stroke: grid, width: 1 }); painter.line(...P(p, a.bottom, 0), ...P(p, a.bottom, d), { stroke: grid, width: 1 }); }
    }
  }
}

// ── a pie with thickness ─────────────────────────────────────────────────────────────────────────
// a point on the rim at angle a (0 at the top, clockwise), tilted: the top of the pie is squashed by cos(alpha)
const pie3d = (donut) => ({
  element: 'arc', name: donut ? '3D doughnut chart' : '3D pie chart', three: 'pie', axes: 'none', legend: 'points', colors: 'points',
  defaults: { aspectRatio: 1.6, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: true, position: 'right' } } },
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a = chart.chartArea, v = view3d(chart, { alpha: 50, depth: 40 }), tilt = Math.max(5, Math.min(85, v.alpha)) * RAD, thick = v.depth * Math.sin(tilt);
    const out = Math.max(0, ...meta.parsed.map((p) => num(chart.option(meta, 'offset', p.i, null, 0)) || (p.raw?.sliced ? 14 : 0)));
    const W = a.right - a.left - out * 2, H = a.bottom - a.top - out * 2, R = Math.max(0, Math.min(W / 2, (H - thick) / (2 * Math.cos(tilt)))) * 0.94;
    const cx = (a.left + a.right) / 2, cy = a.top + (H - thick) / 2, ky = Math.cos(tilt), inner = donut ? pct(chart.option(meta, 'cutout', 0, null, '50%'), R) : 0;
    const vis = meta.parsed.map((p) => chart.getDataVisibility(p.i) && p.value > 0), tot = meta.parsed.reduce((s, p, i) => s + (vis[i] ? p.value : 0), 0) || 1;
    let t = (chart.option(meta, 'rotation', 0, null, 0) + (v.beta ?? 0)) * RAD;
    meta.pie = { cx, cy, R, ky, thick, inner };
    meta.elements = meta.parsed.map((p, i) => {
      const span = vis[i] ? (p.value / tot) * TAU : 0, a0 = t; t += span;
      const c = chart.fillOf(meta, p.i);
      const hit = (x, y) => { const dx = x - cx, dy = (y - cy) / ky, d = Math.hypot(dx, dy); if (d > R || d < inner) return false; let ang = Math.atan2(dx, -dy); while (ang < a0) ang += TAU; while (ang >= a0 + TAU) ang -= TAU; return ang <= a0 + span; };
      const mid = a0 + span / 2;
      return { kind: 'arc', datasetIndex: meta.index, index: p.i, cx, cy, startAngle: a0, endAngle: a0 + span, innerRadius: inner, outerRadius: R, share: p.value / tot, color: c, skip: !vis[i], raw: p.raw, parsed: p, hit, center: { x: cx + Math.sin(mid) * (R + inner) / 2, y: cy - Math.cos(mid) * ky * (R + inner) / 2 }, tip: { x: cx + Math.sin(mid) * R * 0.7, y: cy - Math.cos(mid) * ky * R * 0.7 }, options: { backgroundColor: c } };
    });
  },
  initial(el) { return { ...el, endAngle: el.startAngle }; },
  draw(painter, meta, chart) {
    const { cx, cy, ky, thick } = meta.pie, th = themeOf(chart), off = chart.option(meta, 'hoverOffset', 0, null, 10);
    const rim = (e, r, a, dx, dy, down = 0) => [cx + dx + Math.sin(a) * r, cy + dy - Math.cos(a) * r * ky + down];
    const arcPts = (e, r, a0, a1, dx, dy, down = 0) => { const n = Math.max(2, Math.ceil(((a1 - a0) / TAU) * 72)); return Array.from({ length: n + 1 }, (_, k) => rim(e, r, a0 + ((a1 - a0) * k) / n, dx, dy, down)); };
    const els = meta.elements.filter((e) => !e.skip && e.endAngle - e.startAngle > 1e-4).map((e) => {
      // a slice pulled out: Chart.js's offset, Highcharts's sliced (and a little more under the pointer)
      const m = (e.startAngle + e.endAngle) / 2, o = (num(chart.option(meta, 'offset', e.index, null, 0)) || (e.raw?.sliced ? 14 : 0)) + (chart.isActive(meta.index, e.index) ? off : 0);
      return { e, dx: Math.sin(m) * o, dy: -Math.cos(m) * o * ky, m };
    });
    const edge = th.bg ?? '#fff';
    // the walls: the inner one on the far side, then the outer one on the near side, nearest last
    const walls = [];
    for (const s of els) {
      const { e, dx, dy } = s, side = shade(e.color, -0.22);
      for (const [lo, hi] of nearSpans(e.startAngle, e.endAngle, true)) walls.push({ y: Math.max(...arcPts(e, e.outerRadius, lo, hi, dx, dy).map((p) => p[1])), d: poly([...arcPts(e, e.outerRadius, lo, hi, dx, dy), ...arcPts(e, e.outerRadius, lo, hi, dx, dy, thick).reverse()]), fill: side });
      if (e.innerRadius > 0) for (const [lo, hi] of nearSpans(e.startAngle, e.endAngle, false)) walls.push({ y: -1e9, d: poly([...arcPts(e, e.innerRadius, lo, hi, dx, dy), ...arcPts(e, e.innerRadius, lo, hi, dx, dy, thick).reverse()]), fill: shade(e.color, -0.35) });
      if (dx || dy) for (const a of [e.startAngle, e.endAngle]) walls.push({ y: Math.max(rim(e, e.outerRadius, a, dx, dy)[1], cy + dy), d: poly([rim(e, e.innerRadius, a, dx, dy), rim(e, e.outerRadius, a, dx, dy), rim(e, e.outerRadius, a, dx, dy, thick), rim(e, e.innerRadius, a, dx, dy, thick)]), fill: shade(e.color, -0.3) });
    }
    walls.sort((p, q) => p.y - q.y);
    for (const w of walls) painter.path(w.d, { fill: w.fill, stroke: edge, width: 0.6, join: 'round' });
    for (const { e, dx, dy } of els) {
      const top = e.innerRadius > 0 ? [...arcPts(e, e.outerRadius, e.startAngle, e.endAngle, dx, dy), ...arcPts(e, e.innerRadius, e.startAngle, e.endAngle, dx, dy).reverse()] : [[cx + dx, cy + dy], ...arcPts(e, e.outerRadius, e.startAngle, e.endAngle, dx, dy)];
      painter.path(poly(top), { fill: chart.isActive(meta.index, e.index) ? shade(e.color, -0.06) : e.color, stroke: edge, width: 1, join: 'round' });
    }
  },
  label(chart, meta, el) { return String(chart.data.labels?.[el.index] ?? el.index + 1); },
  format(chart, meta, el, fmt) { return `${fmt(el.parsed.value)} (${Math.round(el.share * 100)}%)`; },
  swatch(chart, meta, el) { return el.color; },
});
const pct = (v, of) => (typeof v === 'string' && v.trim().endsWith('%') ? (parseFloat(v) / 100) * of : Number(v) || 0);
// the parts of [a0, a1] on the near half of the rim (π/2 … 3π/2) or the far half
function nearSpans(a0, a1, near) {
  const out = [], base = Math.floor(a0 / TAU) * TAU;
  for (let k = -1; k <= 2; k++) {
    const lo = base + k * TAU + (near ? Math.PI / 2 : -Math.PI / 2), hi = lo + Math.PI;
    const s = Math.max(a0, lo), e = Math.min(a1, hi);
    if (e - s > 1e-6) out.push([s, e]);
  }
  return out;
}

// ── points and a surface in a cube that turns ────────────────────────────────────────────────────
function cubeOf(chart, metas) {
  const v = view3d(chart, { alpha: 20, beta: 30 }), a = chart.chartArea, ax3 = chart.resolved.chart3d?.axes ?? {};
  const pts = metas.flatMap((m) => m.parsed.filter((p) => Number.isFinite(p.value)));
  const range = (key, lo, hi, own) => {
    let mn = own?.min ?? lo, mx = own?.max ?? hi; if (!(mx > mn)) { mn -= 1; mx += 1; }
    const step = niceStep(mx - mn, 4); if (own?.min == null) mn = Math.floor(mn / step) * step; if (own?.max == null) mx = Math.ceil(mx / step) * step;
    const ticks = []; for (let t = mn, k = 0; t <= mx + step * 1e-9 && k < 20; t += step, k++) ticks.push(+t.toPrecision(12));
    return { min: mn, max: mx, ticks, title: own?.title };
  };
  const [xl, xh] = extentOf(pts.map((p) => p.x3)), [yl, yh] = extentOf(pts.map((p) => p.value)), [zl, zh] = extentOf(pts.map((p) => p.z3));
  const X = range('x', xl, xh, ax3.x), Y = range('y', yl, yh, ax3.y), Z = range('z', zl, zh, ax3.z);
  const ca = Math.cos(v.alpha * RAD), sa = Math.sin(v.alpha * RAD), cb = Math.cos(v.beta * RAD), sb = Math.sin(v.beta * RAD), D = Math.max(2, v.viewDistance / 6);
  // as large as fits whichever way it is turned around its upright (a corner reaches √2 across), and as tall as it is
  // seen now, with its middle in the middle
  const unit = (px, py, pz) => { const x1 = px * cb + pz * sb, z1 = -px * sb + pz * cb, y2 = py * ca + z1 * sa, z2 = -py * sa + z1 * ca, s = D / (D + z2); return [x1 * s, -y2 * s]; };
  const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => unit(x, y, z)))), ys = corners.map((p) => p[1]), top = Math.min(...ys), bot = Math.max(...ys);
  const wide = Math.max(Math.SQRT2 * D / (D - Math.SQRT2), ...corners.map((p) => Math.abs(p[0])));
  const R = Math.max(10, Math.min((a.right - a.left - 72) / (2 * wide), (a.bottom - a.top - 44) / (bot - top))), cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2 - ((top + bot) / 2) * R;
  const norm = (val, r) => ((val - r.min) / ((r.max - r.min) || 1)) * 2 - 1;
  // a point of the cube (each of -1 … 1) → the screen, and how far it is (larger: further); seen from above when alpha > 0,
  // so the far side of the floor is higher up the screen and the top of the cube is nearer
  const at = (px, py, pz) => { const x1 = px * cb + pz * sb, z1 = -px * sb + pz * cb, y2 = py * ca + z1 * sa, z2 = -py * sa + z1 * ca, s = D / (D + z2); return [cx + x1 * R * s, cy - y2 * R * s, z2, s]; };
  return { v, X, Y, Z, at, toScreen: (x, y, z) => at(norm(x, X), norm(y, Y), norm(z, Z)), R, cx, cy, norm };
}
function drawCube(painter, chart, cube) {
  const th = themeOf(chart), grid = th.grid ?? 'rgba(0,0,0,0.1)', wall = th.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(20,32,43,0.03)', f = { ...chart.resolved.font, size: 10 }, at = cube.at, fmt = fmtOf(chart);
  const P = (x, y, z) => at(x, y, z).slice(0, 2);
  // the walls further away: one of x = ±1, one of z = ±1, the floor (or the ceiling seen from below)
  const xw = at(1, 0, 0)[2] > at(-1, 0, 0)[2] ? 1 : -1, zw = at(0, 0, 1)[2] > at(0, 0, -1)[2] ? 1 : -1, yw = cube.v.alpha >= 0 ? -1 : 1;
  painter.layer('grid');
  const face = (pts) => painter.path(poly(pts.map((p) => P(...p))), { fill: wall, stroke: grid, width: 1 });
  face([[xw, -1, -1], [xw, 1, -1], [xw, 1, 1], [xw, -1, 1]]); face([[-1, -1, zw], [1, -1, zw], [1, 1, zw], [-1, 1, zw]]); face([[-1, yw, -1], [1, yw, -1], [1, yw, 1], [-1, yw, 1]]);
  const n = (val, r) => cube.norm(val, r);
  for (const t of cube.Y.ticks) { const y = n(t, cube.Y); painter.line(...P(xw, y, -1), ...P(xw, y, 1), { stroke: grid, width: 1 }); painter.line(...P(-1, y, zw), ...P(1, y, zw), { stroke: grid, width: 1 }); }
  for (const t of cube.X.ticks) { const x = n(t, cube.X); painter.line(...P(x, yw, -1), ...P(x, yw, 1), { stroke: grid, width: 1 }); painter.line(...P(x, -1, zw), ...P(x, 1, zw), { stroke: grid, width: 1 }); }
  for (const t of cube.Z.ticks) { const z = n(t, cube.Z); painter.line(...P(-1, yw, z), ...P(1, yw, z), { stroke: grid, width: 1 }); painter.line(...P(xw, -1, z), ...P(xw, 1, z), { stroke: grid, width: 1 }); }
  painter.layer('axes');
  const ink = chart.resolved.color;
  // the numbers along the near edges of the floor, and up the near corner of the back walls: each pushed out from
  // the middle of its face, and left out where it would cover one already written (at the corners the axes meet)
  const placed = [], put = (text, p, from, gap, opts = {}) => {
    const dx = p[0] - from[0], dy = p[1] - from[1], d = Math.hypot(dx, dy) || 1, w = painter.measure(text, f), x = p[0] + (dx / d) * gap, y = p[1] + (dy / d) * gap;
    const align = Math.abs(dx / d) < 0.35 ? 'center' : dx > 0 ? 'left' : 'right', l = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w, box = { l: l - 2, r: l + w + 2, t: y - f.size / 2 - 1, b: y + f.size / 2 + 1 };
    if (placed.some((q) => box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t)) return;
    placed.push(box); painter.text(text, x, y, { fill: ink, font: opts.font ?? f, align, baseline: 'middle' });
  };
  for (const t of cube.Y.ticks) put(fmt(t), P(xw, n(t, cube.Y), -zw), P(-xw, n(t, cube.Y), -zw), 6);
  for (const t of cube.X.ticks) put(fmt(t), P(n(t, cube.X), yw, -zw), P(n(t, cube.X), yw, zw), 9);
  for (const t of cube.Z.ticks) put(fmt(t), P(-xw, yw, n(t, cube.Z)), P(xw, yw, n(t, cube.Z)), 9);
  const titles = [[cube.X.title, P(0, yw, -zw), P(0, yw, zw), 26], [cube.Z.title, P(-xw, yw, 0), P(xw, yw, 0), 30], [cube.Y.title, P(xw, 1, -zw), P(xw, -1, -zw), 14]];
  for (const [text, p, from, gap] of titles) if (text) put(String(text), p, from, gap, { font: { ...f, size: 11, weight: '600' } });
}
const xyz = (chart, meta) => (meta.dataset.data ?? []).map((raw, i) => {
  const o = Array.isArray(raw) ? { x: raw[0], y: raw[1], z: raw[2] } : raw ?? {};
  return { index: i, x3: num(o.x), value: num(o.y), z3: num(o.z ?? 0), raw, i };
});
const scatter3d = {
  element: 'point', name: '3D scatter chart', three: 'cube', axes: 'none', solid: true,
  defaults: { aspectRatio: 1.3, interaction: { mode: 'nearest', intersect: true } },
  parse: xyz,
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const metas = chart.metas.filter((m) => m.controller.three === 'cube' && chart.isDatasetVisible(m.index)), cube = cubeOf(chart, metas);
    chart._cube = cube;
    meta.elements = meta.parsed.map((p) => {
      const q = cube.toScreen(p.x3, p.value, p.z3), r = chart.option(meta, 'pointRadius', p.i, 'radius', 4) * q[3];
      return { kind: 'point', datasetIndex: meta.index, index: p.i, x: q[0], y: q[1], depth: q[2], radius: r, skip: !Number.isFinite(q[0]) || !Number.isFinite(p.value), raw: p.raw, parsed: p, options: chart.pointOptions(meta, p.i) };
    });
  },
  initial(el) { return { ...el, radius: 0 }; },
  draw(painter, meta, chart) {
    const first = chart.metas.find((m) => m.controller.three === 'cube' && chart.isDatasetVisible(m.index));
    if (first === meta) drawCube(painter, chart, chart._cube);
    painter.layer('datasets');
    const c = chart.option(meta, 'backgroundColor', 0) ?? meta.auto?.borderColor ?? PALETTE[0], th = themeOf(chart), far = th.mode === 'dark' ? '#161b22' : '#ffffff';
    for (const e of meta.elements.filter((x) => !x.skip).sort((a, b) => b.depth - a.depth)) {
      const own = chart.option(meta, 'backgroundColor', e.index) ?? c, fill = mix(typeof own === 'string' ? own : PALETTE[0], far, Math.max(0, Math.min(0.45, e.depth * 0.22)));
      painter.circle(e.x, e.y, chart.isActive(meta.index, e.index) ? e.radius + 2 : e.radius, { fill, stroke: chart.isActive(meta.index, e.index) ? th.ink : shade(fill, -0.2), width: 1 });
    }
  },
  label() { return ''; },
  format(chart, meta, el, fmt) { const p = el.parsed; return `x ${fmt(p.x3)}, y ${fmt(p.value)}, z ${fmt(p.z3)}`; },
  swatch(chart, meta) { return chart.option(meta, 'backgroundColor', 0) ?? meta.auto?.borderColor; },
};
// a surface: a grid of heights, as rows of numbers (x along a row, z down the rows) or { x, y, z } points on a grid
const surface = {
  ...scatter3d, element: 'quad', name: 'Surface chart', colorAxis: true, colors: 'none', legend: 'none',
  parse(chart, meta) {
    const d = meta.dataset.data ?? [];
    if (Array.isArray(d[0])) { const xs = meta.dataset.x ?? d[0].map((_, j) => j), zs = meta.dataset.z ?? d.map((_, k) => k); meta.grid = { cols: d[0].length, rows: d.length }; return d.flatMap((row, k) => row.map((v, j) => ({ index: k * row.length + j, x3: num(xs[j]), z3: num(zs[k]), value: num(v), raw: v, i: k * row.length + j }))); }
    const pts = xyz(chart, meta), xs = [...new Set(pts.map((p) => p.x3))].sort((a, b) => a - b), zs = [...new Set(pts.map((p) => p.z3))].sort((a, b) => a - b);
    meta.grid = { cols: xs.length, rows: zs.length };
    const at = new Map(pts.map((p) => [p.x3 + '|' + p.z3, p]));
    return zs.flatMap((z, k) => xs.map((x, j) => ({ ...(at.get(x + '|' + z) ?? { x3: x, z3: z, value: NaN, raw: null }), index: k * xs.length + j, i: k * xs.length + j })));
  },
  update(chart, meta) {
    const metas = chart.metas.filter((m) => m.controller.three === 'cube' && chart.isDatasetVisible(m.index)), cube = cubeOf(chart, metas), scale = colorScaleOf(chart, meta);
    chart._cube = cube;
    const { cols, rows } = meta.grid, P = meta.parsed.map((p) => cube.toScreen(p.x3, p.value, p.z3));
    const els = [];
    for (let k = 0; k + 1 < rows; k++) for (let j = 0; j + 1 < cols; j++) {
      const ids = [k * cols + j, k * cols + j + 1, (k + 1) * cols + j + 1, (k + 1) * cols + j], ps = ids.map((i) => meta.parsed[i]);
      if (ps.some((p) => !Number.isFinite(p?.value))) continue;
      const pts = ids.map((i) => P[i]), mean = ps.reduce((s, p) => s + p.value, 0) / 4;
      els.push({ kind: 'quad', datasetIndex: meta.index, index: ids[0], pts: pts.map((q) => [q[0], q[1]]), depth: pts.reduce((s, q) => s + q[2], 0) / 4, color: scale.colorOf(mean), mean, skip: false, raw: ps[0].raw, parsed: { ...ps[0], value: mean, corners: ps }, hit: (x, y) => inPoly(pts, x, y), center: { x: pts.reduce((s, q) => s + q[0], 0) / 4, y: pts.reduce((s, q) => s + q[1], 0) / 4 } });
    }
    meta.elements = els;
  },
  initial(el) { return el; },
  draw(painter, meta, chart) {
    const first = chart.metas.find((m) => m.controller.three === 'cube' && chart.isDatasetVisible(m.index));
    if (first === meta) drawCube(painter, chart, chart._cube);
    painter.layer('datasets');
    const wire = meta.dataset.wireframe !== false;
    for (const e of meta.elements.slice().sort((a, b) => b.depth - a.depth)) {
      const active = chart.isActive(meta.index, e.index);
      painter.path(poly(e.pts), { fill: active ? shade(e.color, -0.2) : e.color, stroke: wire ? shade(e.color, -0.18) : e.color, width: wire ? 0.6 : 0.3, join: 'round' });
    }
  },
  format(chart, meta, el, fmt) { const c = el.parsed.corners?.[0] ?? el.parsed; return `x ${fmt(c.x3)}, z ${fmt(c.z3)}: ${fmt(el.mean)}`; },
  swatch(chart, meta, el) { return el.color; },
  describe(chart, meta, fmt) { const ps = meta.parsed.filter((p) => Number.isFinite(p.value)); if (!ps.length) return 'no values'; const hi = ps.reduce((a, b) => (b.value > a.value ? b : a)), lo = ps.reduce((a, b) => (b.value < a.value ? b : a)); return `${meta.label ? meta.label + ': ' : ''}a surface of ${meta.grid.cols} by ${meta.grid.rows}, highest ${fmt(hi.value)} at x ${fmt(hi.x3)}, z ${fmt(hi.z3)}, lowest ${fmt(lo.value)} at x ${fmt(lo.x3)}, z ${fmt(lo.z3)}`; },
};

// ── turning them: a drag changes alpha and beta ─────────────────────────────────────────────────────
export const rotate3d = {
  id: 'rotate3d',
  defaults: { enabled: true, speed: 0.4 },
  afterInit(chart) {
    if (typeof chart.surface?.addEventListener !== 'function') return;
    let drag = null;
    chart.surface.addEventListener('pointerdown', (e) => {
      const o = chart.resolved?.plugins?.rotate3d ?? {}, kind = chart.metas.find((m) => m.controller.three)?.controller.three;
      if (!kind || o.enabled === false || chart.resolved?.plugins?.zoom?.zoom?.drag?.enabled) return;
      const p = chart._pos(e); if (!chart.isPointInArea(p)) return;
      const v = view3d(chart, kind === 'pie' ? { alpha: 50, beta: 0 } : kind === 'cube' ? { alpha: 20, beta: 30 } : {});
      drag = { x: p.x, y: p.y, alpha: v.alpha, beta: v.beta, kind, moved: 0 };
      chart.surface.setPointerCapture?.(e.pointerId);
    });
    chart.surface.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = chart._pos(e), s = chart.resolved?.plugins?.rotate3d?.speed ?? 0.4, dx = p.x - drag.x, dy = p.y - drag.y;
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
      if (drag.moved < 3) return;
      const lim = drag.kind === 'oblique' ? 45 : drag.kind === 'pie' ? 85 : 89;
      chart._rot = { alpha: Math.max(drag.kind === 'pie' ? 10 : -lim, Math.min(lim, drag.alpha + dy * s)), beta: drag.kind === 'oblique' ? Math.max(-lim, Math.min(lim, drag.beta + dx * s)) : drag.beta + dx * s };
      chart.update('none');
    });
    const end = () => { if (drag?.moved >= 3) chart._justDragged = true; drag = null; };
    chart.surface.addEventListener('pointerup', end); chart.surface.addEventListener('pointercancel', end);
  },
};

export const DEPTH_TYPES = { column3d, bar3d: { ...column3d, name: '3D bar chart', indexAxis: 'y' }, pie3d: pie3d(false), doughnut3d: pie3d(true), scatter3d, surface };
void contrastOn;
