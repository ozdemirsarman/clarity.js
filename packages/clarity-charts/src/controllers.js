// @clarity-js/charts — controllers: for each type of dataset, how its data is read, how far its
// values reach on each axis, where its marks go (elements) and how they are drawn. The types of
// Chart.js: line, bar, bubble, scatter, pie, doughnut, polarArea, radar — mixed freely in one chart.

import { arcPath } from './shape.js';
import { toTime } from './axes.js';

const TAU = Math.PI * 2;
export const num = (v) => (v == null || v === '' ? NaN : Number(v));
const r2 = (v) => Math.round(v * 100) / 100;

// ── paths ─────────────────────────────────────────────────────────────────────
/** Chart.js's line through points: straight, tension (its spline), monotone, or stepped. */
export function pathThrough(pts, { tension = 0, stepped = false, cubicInterpolationMode = 'default', closed = false } = {}) {
  const p = closed && pts.length > 2 ? [...pts] : pts;
  if (!p.length) return '';
  let d = `M${r2(p[0].x)},${r2(p[0].y)}`;
  if (p.length === 1) return d + 'h0';
  if (stepped) {
    const mode = stepped === true ? 'before' : stepped;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i];
      if (mode === 'middle') { const mx = (a.x + b.x) / 2; d += `H${r2(mx)}V${r2(b.y)}H${r2(b.x)}`; }
      else if (mode === 'after') d += `V${r2(b.y)}H${r2(b.x)}`;
      else d += `H${r2(b.x)}V${r2(b.y)}`;
    }
    return d + (closed ? 'Z' : '');
  }
  if (cubicInterpolationMode === 'monotone' && p.length > 2 && !closed) {
    const n = p.length, dx = [], m = [], t = [];
    for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1].x - p[i].x; m[i] = dx[i] ? (p[i + 1].y - p[i].y) / dx[i] : 0; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
    for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${r2(p[i].x + h)},${r2(p[i].y + h * t[i])} ${r2(p[i + 1].x - h)},${r2(p[i + 1].y - h * t[i + 1])} ${r2(p[i + 1].x)},${r2(p[i + 1].y)}`; }
    return d;
  }
  if (tension > 0 && p.length > 2) {
    // Chart.js's splineCurve: each point's two control points lie along its neighbours' line
    const n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
    const ctrl = (i) => {
      const a = at(i - 1), b = at(i), c = at(i + 1);
      const d01 = Math.hypot(b.x - a.x, b.y - a.y), d12 = Math.hypot(c.x - b.x, c.y - b.y), s = d01 + d12 || 1;
      const fa = (tension * d01) / s, fb = (tension * d12) / s;
      return [{ x: b.x - fa * (c.x - a.x), y: b.y - fa * (c.y - a.y) }, { x: b.x + fb * (c.x - a.x), y: b.y + fb * (c.y - a.y) }];
    };
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) { const c1 = ctrl(i)[1], c2 = ctrl(i + 1)[0], q = at(i + 1); d += `C${r2(c1.x)},${r2(c1.y)} ${r2(c2.x)},${r2(c2.y)} ${r2(q.x)},${r2(q.y)}`; }
    return d + (closed ? 'Z' : '');
  }
  for (let i = 1; i < p.length; i++) d += `L${r2(p[i].x)},${r2(p[i].y)}`;
  return d + (closed ? 'Z' : '');
}
/** The runs of a line between gaps (a point with no value); spanGaps joins them (a number: gaps no wider than it). */
export function runsOf(points, spanGaps, indexOf = (p) => p.x) {
  const out = []; let cur = [], prev = null;
  for (const pt of points) {
    if (pt.skip) { if (!spanGaps) { if (cur.length) out.push(cur); cur = []; } continue; }
    if (cur.length && typeof spanGaps === 'number' && prev && Math.abs(indexOf(pt) - indexOf(prev)) > spanGaps) { out.push(cur); cur = []; }
    cur.push(pt); prev = pt;
  }
  if (cur.length) out.push(cur);
  return out;
}

/** The shapes points can take (Chart.js's pointStyle). */
export function pointShape(style, x, y, r, rotation = 0) {
  if (!style || r <= 0) return '';
  const rot = (rotation * Math.PI) / 180, P = (a, d) => `${r2(x + Math.sin(a + rot) * d)},${r2(y - Math.cos(a + rot) * d)}`;
  switch (style) {
    case 'circle': return `M${r2(x - r)},${r2(y)}a${r2(r)},${r2(r)} 0 1,0 ${r2(r * 2)},0a${r2(r)},${r2(r)} 0 1,0 ${r2(-r * 2)},0Z`;
    case 'triangle': return `M${P(0, r * 1.15)}L${P(TAU / 3, r * 1.15)}L${P((2 * TAU) / 3, r * 1.15)}Z`;
    case 'rect': return `M${P(TAU / 8, r * 1.2)}L${P((3 * TAU) / 8, r * 1.2)}L${P((5 * TAU) / 8, r * 1.2)}L${P((7 * TAU) / 8, r * 1.2)}Z`;
    case 'rectRounded': { const s = r * 0.85, k = r * 0.35; return `M${r2(x - s + k)},${r2(y - s)}H${r2(x + s - k)}Q${r2(x + s)},${r2(y - s)} ${r2(x + s)},${r2(y - s + k)}V${r2(y + s - k)}Q${r2(x + s)},${r2(y + s)} ${r2(x + s - k)},${r2(y + s)}H${r2(x - s + k)}Q${r2(x - s)},${r2(y + s)} ${r2(x - s)},${r2(y + s - k)}V${r2(y - s + k)}Q${r2(x - s)},${r2(y - s)} ${r2(x - s + k)},${r2(y - s)}Z`; }
    case 'rectRot': return `M${P(0, r * 1.2)}L${P(TAU / 4, r * 1.2)}L${P(TAU / 2, r * 1.2)}L${P((3 * TAU) / 4, r * 1.2)}Z`;
    case 'cross': return `M${P(0, r)}L${P(TAU / 2, r)}M${P(TAU / 4, r)}L${P((3 * TAU) / 4, r)}`;
    case 'crossRot': return `M${P(TAU / 8, r)}L${P((5 * TAU) / 8, r)}M${P((3 * TAU) / 8, r)}L${P((7 * TAU) / 8, r)}`;
    case 'star': return `M${P(0, r)}L${P(TAU / 2, r)}M${P(TAU / 4, r)}L${P((3 * TAU) / 4, r)}M${P(TAU / 8, r)}L${P((5 * TAU) / 8, r)}M${P((3 * TAU) / 8, r)}L${P((7 * TAU) / 8, r)}`;
    case 'dash': return `M${P(0, 0)}L${P(TAU / 4, r)}`;
    case 'line': return `M${P((3 * TAU) / 4, r)}L${P(TAU / 4, r)}`;
    default: return pointShape('circle', x, y, r, rotation);
  }
}
export const OPEN = new Set(['cross', 'crossRot', 'star', 'dash', 'line']);

/** A bar's outline: rounded at the corners asked for (Chart.js's borderRadius: a number or { topLeft, topRight, bottomLeft, bottomRight }). */
export function barPath(x, y, w, h, radius) {
  if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
  const lim = Math.min(w, h) / 2, c = typeof radius === 'number' ? { topLeft: radius, topRight: radius, bottomLeft: radius, bottomRight: radius } : { topLeft: 0, topRight: 0, bottomLeft: 0, bottomRight: 0, ...(radius ?? {}) };
  const tl = Math.min(lim, c.topLeft), tr = Math.min(lim, c.topRight), br = Math.min(lim, c.bottomRight), bl = Math.min(lim, c.bottomLeft);
  return `M${r2(x + tl)},${r2(y)}H${r2(x + w - tr)}${tr ? `Q${r2(x + w)},${r2(y)} ${r2(x + w)},${r2(y + tr)}` : ''}V${r2(y + h - br)}${br ? `Q${r2(x + w)},${r2(y + h)} ${r2(x + w - br)},${r2(y + h)}` : ''}H${r2(x + bl)}${bl ? `Q${r2(x)},${r2(y + h)} ${r2(x)},${r2(y + h - bl)}` : ''}V${r2(y + tl)}${tl ? `Q${r2(x)},${r2(y)} ${r2(x + tl)},${r2(y)}` : ''}Z`;
}

// ── reading data ───────────────────────────────────────────────────────────────
/** The data of a dataset read the way Chart.js reads it: numbers, { x, y }, [low, high], { x, y, r }, or objects through `parsing`. */
export function parse(chart, meta) {
  const ds = meta.dataset, labels = chart.data.labels ?? [], parsing = ds.parsing ?? chart.resolved.parsing;
  const keys = { x: 'x', y: 'y', r: 'r', ...(typeof parsing === 'object' && parsing ? { x: parsing.xAxisKey ?? 'x', y: parsing.yAxisKey ?? 'y', key: parsing.key } : {}) };
  const iScale = chart.scales[meta.iAxisID], indexKey = meta.indexAxis === 'y' ? keys.y : keys.x, valueKey = meta.indexAxis === 'y' ? keys.x : keys.y;
  const readIndex = (v, i) => {
    if (!iScale) return i;
    if (iScale.type === 'category') { if (v == null) return i; const k = typeof v === 'string' ? iScale.labels.indexOf(v) : Number(v); return k < 0 ? i : k; }
    if (iScale.type.startsWith('time')) return toTime(v ?? labels[i]);
    return num(v ?? labels[i]);
  };
  return (ds.data ?? []).map((raw, i) => {
    if (raw == null) return { index: readIndex(labels[i], i), value: NaN, raw, i };
    if (typeof raw === 'number' || typeof raw === 'string') return { index: readIndex(iScale?.type === 'category' ? i : labels[i], i), value: num(raw), raw, i };
    if (Array.isArray(raw)) {
      if (raw.length === 2 && meta.type === 'bar') return { index: readIndex(iScale?.type === 'category' ? i : labels[i], i), value: num(raw[1]), low: num(raw[0]), raw, i };
      return { index: readIndex(raw[0], i), value: num(raw[1]), raw, i };
    }
    if (keys.key) return { index: i, value: num(String(keys.key).split('.').reduce((o, k) => o?.[k], raw)), raw, i };
    const iv = raw[indexKey], vv = raw[valueKey];
    return { index: readIndex(iv === undefined && iScale?.type === 'category' ? i : iv, i), value: num(vv), r: num(raw[keys.r]), raw, i };
  });
}

// ── controllers ────────────────────────────────────────────────────────────────
const lineLike = {
  element: 'point', stack: true,
  limits(meta, axis) {
    if (axis.id === meta.iAxisID) return extentOf(meta.parsed.filter((p) => Number.isFinite(p.value) || meta.spanAll).map((p) => p.index));
    return extentOf(meta.parsed.flatMap((p, i) => (meta.stack ? (meta.stackMode === 'stream' ? meta.stack[i] ?? [] : [meta.stack[i]?.[1]]) : [p.value])));
  },
  update(chart, meta, mode) {
    const ix = chart.scales[meta.iAxisID], vx = chart.scales[meta.vAxisID], horiz = meta.indexAxis === 'y';
    const pts = meta.decimated ?? meta.parsed;
    meta.elements = pts.map((p) => {
      const i = p.i, v = meta.stack ? meta.stack[i]?.[1] : p.value, skip = !Number.isFinite(v) || !Number.isFinite(p.index);
      const a = ix.getPixelForValue(p.index, i), b = skip ? NaN : vx.getPixelForValue(v);
      return { kind: 'point', datasetIndex: meta.index, index: i, x: horiz ? b : a, y: horiz ? a : b, radius: chart.option(meta, 'pointRadius', i, 'radius'), skip, raw: p.raw, parsed: p, options: chart.pointOptions(meta, i) };
    });
    meta.base = vx.getBasePixel();
    meta.horiz = horiz;
  },
  initial(el, meta, chart) { const vx = chart.scales[meta.vAxisID]; return meta.horiz ? { ...el, x: vx.getBasePixel() } : { ...el, y: vx.getBasePixel() }; },
  draw(painter, meta, chart) {
    const o = chart.lineOptions(meta), els = meta.elements;
    if (o.showLine !== false) {
      const runs = runsOf(els, o.spanGaps, (e) => e.parsed.index);
      const segment = meta.dataset.segment;
      for (const run of runs) {
        if (segment && (segment.borderColor || segment.borderDash || segment.borderWidth)) {
          for (let k = 1; k < run.length; k++) {
            const ctx = { type: 'segment', p0: run[k - 1], p1: run[k], p0DataIndex: run[k - 1].index, p1DataIndex: run[k].index, datasetIndex: meta.index, chart };
            const pick = (key, d) => (typeof segment[key] === 'function' ? segment[key](ctx) ?? d : d);
            painter.path(pathThrough([run[k - 1], run[k]], o), { stroke: pick('borderColor', o.borderColor), width: pick('borderWidth', o.borderWidth), dash: pick('borderDash', o.borderDash), cap: o.borderCapStyle, join: o.borderJoinStyle, clip: chart.clip });
          }
        } else painter.path(pathThrough(run, o), { stroke: o.borderColor, width: o.borderWidth, dash: o.borderDash, dashOffset: o.borderDashOffset, cap: o.borderCapStyle, join: o.borderJoinStyle, clip: chart.clip });
      }
    }
    drawPoints(painter, meta, chart);
  },
};
export function drawPoints(painter, meta, chart) {
  for (const e of meta.elements) {
    if (e.skip) continue;
    const active = chart.isActive(meta.index, e.index), po = e.options, r = active ? po.hoverRadius : e.radius;
    if (!(r > 0) || po.pointStyle === false) continue;
    const d = pointShape(po.pointStyle, e.x, e.y, r, po.rotation);
    painter.path(d, OPEN.has(po.pointStyle) ? { stroke: active ? po.hoverBorderColor : po.borderColor, width: Math.max(1, po.borderWidth) } : { fill: active ? po.hoverBackgroundColor : po.backgroundColor, stroke: active ? po.hoverBorderColor : po.borderColor, width: active ? po.hoverBorderWidth : po.borderWidth });
  }
}

/**
 * Where a dataset's marks stand along a category (or time) axis, as Chart.js places bars: each
 * dataset of the same type a slot of the category, categoryPercentage and barPercentage of it.
 * → { width, slot, centerOf(parsed) }
 */
export function bandOf(chart, meta, { cat: catD = 0.8, bar: barD = 0.9 } = {}) {
  const ix = chart.scales[meta.iAxisID];
  const groups = chart.barGroups(meta), cat = chart.option(meta, 'categoryPercentage', 0, null, catD), barP = chart.option(meta, 'barPercentage', 0, null, barD);
  const slot = ix.type === 'category' || ix.type === 'timeseries' ? ix.bandSize : minGap(meta.parsed.map((p) => ix.getPixelForValue(p.index)));
  const thickness = chart.option(meta, 'barThickness', 0), maxT = chart.option(meta, 'maxBarThickness', 0, null, Infinity);
  const groupW = (slot * cat) / groups.count, width = Math.min(maxT, typeof thickness === 'number' ? thickness : groupW * barP);
  return { width, slot, groupW, centerOf: (p) => ix.getPixelForValue(p.index, p.i) - (slot * cat) / 2 + groupW * (groups.at + 0.5) };
}

const bar = {
  element: 'bar', stack: true,
  limits(meta, axis) {
    if (axis.id === meta.iAxisID) return extentOf(meta.parsed.map((p) => p.index));
    return extentOf(meta.parsed.flatMap((p, i) => (meta.stack ? meta.stack[i] ?? [] : Number.isFinite(p.low) ? [p.low, p.value] : [p.value])));
  },
  update(chart, meta) {
    const vx = chart.scales[meta.vAxisID], horiz = meta.indexAxis === 'y';
    const { width, centerOf } = bandOf(chart, meta), minLen = chart.option(meta, 'minBarLength', 0, null, 0);
    meta.elements = meta.parsed.map((p) => {
      const i = p.i, center = centerOf(p);
      const lo = meta.stack ? meta.stack[i]?.[0] : Number.isFinite(p.low) ? p.low : chart.option(meta, 'base', i) ?? vx.getBaseValue();
      const hi = meta.stack ? meta.stack[i]?.[1] : p.value, skip = !Number.isFinite(hi);
      let base = vx.getPixelForValue(lo), end = skip ? base : vx.getPixelForValue(hi);
      if (minLen && Math.abs(end - base) < minLen) end = base + Math.sign(end - base || -1) * minLen;
      return { kind: 'bar', datasetIndex: meta.index, index: i, x: horiz ? end : center, y: horiz ? center : end, base, width, horizontal: horiz, skip, raw: p.raw, parsed: p, options: chart.barOptions(meta, i) };
    });
  },
  initial(el) { return el.horizontal ? { ...el, x: el.base } : { ...el, y: el.base }; },
  draw(painter, meta, chart) {
    for (const e of meta.elements) {
      if (e.skip) continue;
      const o = e.options, active = chart.isActive(meta.index, e.index);
      const [x, y, w, h] = e.horizontal ? [Math.min(e.base, e.x), e.y - e.width / 2, Math.abs(e.x - e.base), e.width] : [e.x - e.width / 2, Math.min(e.base, e.y), e.width, Math.abs(e.base - e.y)];
      const up = e.horizontal ? e.x >= e.base : e.y <= e.base, rad = o.borderRadius;
      // the corners at the base stay square unless asked (Chart.js rounds the far end)
      const radius = typeof rad === 'number' ? (e.horizontal ? (up ? { topRight: rad, bottomRight: rad } : { topLeft: rad, bottomLeft: rad }) : up ? { topLeft: rad, topRight: rad } : { bottomLeft: rad, bottomRight: rad }) : rad;
      const d = barPath(x, y, w, h, radius);
      painter.path(d, { fill: active ? o.hoverBackgroundColor : o.backgroundColor, clip: chart.clip });
      const bw = active ? o.hoverBorderWidth : o.borderWidth;
      if (bw > 0) painter.path(d, { stroke: active ? o.hoverBorderColor : o.borderColor, width: bw, clip: chart.clip });
    }
  },
};

const bubble = {
  element: 'point',
  limits: lineLike.limits,
  update(chart, meta) {
    const xs = chart.scales[meta.iAxisID], ys = chart.scales[meta.vAxisID];
    meta.elements = meta.parsed.map((p) => ({ kind: 'point', datasetIndex: meta.index, index: p.i, x: xs.getPixelForValue(p.index, p.i), y: ys.getPixelForValue(p.value), radius: Number.isFinite(p.r) ? p.r : chart.option(meta, 'radius', p.i, 'radius'), skip: !Number.isFinite(p.value), raw: p.raw, parsed: p, options: chart.pointOptions(meta, p.i) }));
  },
  initial(el) { return { ...el, radius: 0 }; },
  draw(painter, meta, chart) { drawPoints(painter, meta, chart); },
};

const arcs = {
  element: 'arc',
  limits(meta, axis) { return axis.axis === 'r' ? extentOf(meta.parsed.filter((_, i) => meta.chart.getDataVisibility(i)).map((p) => p.value).concat(0)) : [Infinity, -Infinity]; },
  update(chart, meta) {
    const area = chart.chartArea, polar = meta.type === 'polarArea', ring = chart.ringOf(meta);
    const rotation = ((chart.option(meta, 'rotation', 0, null, 0)) * Math.PI) / 180, sweep = ((chart.option(meta, 'circumference', 0, null, 360)) * Math.PI) / 180;
    const vis = meta.parsed.map((_, i) => chart.getDataVisibility(i));
    let cx = (area.left + area.right) / 2, cy = (area.top + area.bottom) / 2, outerMax = Math.max(0, Math.min(area.right - area.left, area.bottom - area.top) / 2);
    if (polar) { const r = chart.scales.r; cx = r.cx; cy = r.cy; outerMax = r.radius; }
    // a half ring (circumference 180) is drawn larger: it is as wide as it is tall twice over
    if (!polar && sweep <= Math.PI + 1e-6) { const k = Math.min(2, (area.right - area.left) / Math.max(1, area.bottom - area.top)); outerMax = Math.min((area.right - area.left) / 2, (area.bottom - area.top) * Math.min(1, k / 1)); cy = area.bottom - (area.bottom - area.top - outerMax) / 2; }
    const radiusOpt = chart.option(meta, 'radius', 0, null, '100%'), outer = pct(radiusOpt, outerMax);
    const cutOpt = chart.option(meta, 'cutout', 0, null, meta.type === 'doughnut' ? '50%' : 0), cut = pct(cutOpt, outer);
    const band = (outer - cut) / ring.total, rIn = cut + band * ring.before, rOut = rIn + band * ring.weight;
    const total = meta.parsed.reduce((a, p, i) => a + (vis[i] && p.value > 0 ? p.value : 0), 0) || 1;
    const nVis = vis.filter(Boolean).length || 1;
    let a = rotation;
    meta.elements = meta.parsed.map((p, i) => {
      const value = vis[i] && Number.isFinite(p.value) ? Math.max(0, p.value) : 0;
      const span = polar ? (vis[i] ? sweep / nVis : 0) : (value / total) * sweep, a0 = a;
      a += span;
      const outerR = polar ? chart.scales.r.getDistanceFromCenterForValue(value) : rOut;
      return { kind: 'arc', datasetIndex: meta.index, index: i, cx, cy, startAngle: a0, endAngle: a0 + span, innerRadius: polar ? 0 : rIn, outerRadius: outerR, skip: !vis[i], raw: p.raw, parsed: p, value, share: value / total, options: chart.arcOptions(meta, i) };
    });
  },
  initial(el, meta, chart) { const rot = ((chart.option(meta, 'rotation', 0, null, 0)) * Math.PI) / 180; return meta.type === 'polarArea' ? { ...el, outerRadius: 0 } : chart.resolved.animation?.animateRotate === false ? { ...el, outerRadius: chart.resolved.animation?.animateScale ? 0 : el.outerRadius } : { ...el, startAngle: rot, endAngle: rot }; },
  draw(painter, meta, chart) {
    for (const e of meta.elements) {
      if (e.endAngle - e.startAngle <= 1e-6) continue;
      const o = e.options, active = chart.isActive(meta.index, e.index), off = (active ? o.hoverOffset : 0) + (o.offset || 0), mid = (e.startAngle + e.endAngle) / 2;
      const cx = e.cx + Math.sin(mid) * off, cy = e.cy - Math.cos(mid) * off, gap = (o.spacing || 0) / Math.max(1, e.outerRadius);
      const d = arcPath(cx, cy, e.innerRadius, e.outerRadius, e.startAngle + gap / 2, e.endAngle - gap / 2);
      painter.path(d, { fill: active ? o.hoverBackgroundColor : o.backgroundColor, stroke: (active ? o.hoverBorderWidth : o.borderWidth) > 0 ? (active ? o.hoverBorderColor : o.borderColor) : null, width: active ? o.hoverBorderWidth : o.borderWidth, join: o.borderJoinStyle ?? 'round' });
    }
  },
};

const radar = {
  element: 'point',
  limits(meta, axis) { return extentOf(meta.parsed.map((p) => p.value)); },
  update(chart, meta) {
    const r = chart.scales.r;
    meta.elements = meta.parsed.map((p, i) => { const pos = Number.isFinite(p.value) ? r.getPointPositionForValue(i, p.value) : { x: NaN, y: NaN }; return { kind: 'point', datasetIndex: meta.index, index: i, x: pos.x, y: pos.y, radius: chart.option(meta, 'pointRadius', i, 'radius'), skip: !Number.isFinite(p.value), raw: p.raw, parsed: p, options: chart.pointOptions(meta, i) }; });
  },
  initial(el, meta, chart) { return { ...el, x: chart.scales.r.cx, y: chart.scales.r.cy }; },
  draw(painter, meta, chart) {
    const o = chart.lineOptions(meta), pts = meta.elements.filter((e) => !e.skip);
    if (o.showLine !== false && pts.length) painter.path(pathThrough(pts, { ...o, closed: true }), { stroke: o.borderColor, width: o.borderWidth, dash: o.borderDash, join: o.borderJoinStyle ?? 'round' });
    drawPoints(painter, meta, chart);
  },
};

export { lineLike, bar, bubble, arcs, radar };
/** The controllers by type (register your own with Chart.register({ id: 'mine', controller })). */
export const CONTROLLERS = { line: lineLike, scatter: lineLike, bar, bubble, pie: arcs, doughnut: arcs, polarArea: arcs, radar };

// ── what elements answer when the pointer is near ─────────────────────────────────
export function inRange(e, x, y, hit = 0) {
  if (e.skip) return false;
  if (typeof e.hit === 'function') return e.hit(x, y, hit);
  if (e.bounds) { const b = e.bounds; return x >= b.l - hit && x <= b.r + hit && y >= b.t - hit && y <= b.b + hit; }
  if (e.kind === 'point') return Math.hypot(e.x - x, e.y - y) <= Math.max(e.radius ?? 3, 1) + (e.options?.hitRadius ?? 1) + hit;
  if (e.kind === 'bar') { const b = barBox(e); return x >= b.l - hit && x <= b.r + hit && y >= b.t - hit && y <= b.b + hit; }
  if (e.kind === 'arc') {
    const dx = x - e.cx, dy = y - e.cy, d = Math.hypot(dx, dy);
    if (d < e.innerRadius || d > e.outerRadius + hit) return false;
    let a = Math.atan2(dx, -dy); while (a < e.startAngle) a += TAU; while (a >= e.startAngle + TAU) a -= TAU;
    return a <= e.endAngle;
  }
  return false;
}
export function inAxisRange(e, axis, v) {
  if (e.skip) return false;
  if (e.bounds) { const b = e.bounds; return axis === 'x' ? v >= b.l && v <= b.r : v >= b.t && v <= b.b; }
  if (e.kind === 'bar') { const b = barBox(e); return axis === 'x' ? v >= b.l && v <= b.r : v >= b.t && v <= b.b; }
  const c = centerOf(e), r = (e.radius ?? 3) + (e.options?.hitRadius ?? 1);
  return Math.abs((axis === 'x' ? c.x : c.y) - v) <= r;
}
export const barBox = (e) => (e.horizontal ? { l: Math.min(e.base, e.x), r: Math.max(e.base, e.x), t: e.y - e.width / 2, b: e.y + e.width / 2 } : { l: e.x - e.width / 2, r: e.x + e.width / 2, t: Math.min(e.base, e.y), b: Math.max(e.base, e.y) });
export function centerOf(e) {
  if (e.center) return e.center;
  if (e.bounds && e.kind !== 'bar') return { x: (e.bounds.l + e.bounds.r) / 2, y: (e.bounds.t + e.bounds.b) / 2 };
  if (e.kind === 'arc') { const mid = (e.startAngle + e.endAngle) / 2, rr = (e.innerRadius + e.outerRadius) / 2; return { x: e.cx + Math.sin(mid) * rr, y: e.cy - Math.cos(mid) * rr }; }
  if (e.kind === 'bar') return e.horizontal ? { x: (e.x + e.base) / 2, y: e.y } : { x: e.x, y: (e.y + e.base) / 2 };
  return { x: e.x, y: e.y };
}
/** Where a tooltip points: the top of a bar, a point itself, the middle of a slice. */
export function tipPoint(e) { if (e.tip) return e.tip; if (e.bounds && e.kind !== 'bar') return { x: (e.bounds.l + e.bounds.r) / 2, y: e.bounds.t }; if (e.kind === 'bar') return e.horizontal ? { x: e.x, y: e.y } : { x: e.x, y: Math.min(e.y, e.base) }; return centerOf(e); }

// ── helpers ───────────────────────────────────────────────────────────────────
export function extentOf(values) {
  let lo = Infinity, hi = -Infinity;
  for (const v of values) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return [lo, hi];
}
export const pct = (v, of) => (typeof v === 'string' && v.trim().endsWith('%') ? (parseFloat(v) / 100) * of : Number(v) || 0);
export function minGap(px) { const s = px.filter(Number.isFinite).sort((a, b) => a - b); let g = Infinity; for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > 0) g = Math.min(g, s[i] - s[i - 1]); return Number.isFinite(g) ? g : 40; }
