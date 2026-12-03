// @clarity-js/charts — the types Highcharts and ApexCharts have beyond Chart.js's eight: ranges
// (areaRange, timeline/xrange/rangeBar, dumbbell, errorBar), statistics (boxplot, violin),
// finance (candlestick, hollow candles, Heikin-Ashi, ohlc, hlc, and the indicators SMA, EMA, WMA,
// Bollinger bands, MACD, RSI, momentum), matrices and trees (heatmap, treemap, sunburst), flows
// (sankey, funnel, pyramid, waterfall), dials (gauge, solidgauge, radialBar), and lollipop,
// bullet, wordcloud, item (a parliament) and streamgraph. Each is a controller as Chart.js's are
// (element, limits, update, initial, draw) with a few more hooks the core reads: parse, scales,
// axes, format, label, lines, legend, describe.

import { lineLike, bar, arcs, drawPoints, pathThrough, runsOf, pointShape, barPath, bandOf, extentOf, num, pct } from './controllers.js';
import { arcPath } from './shape.js';
import { toTime, formatTime } from './axes.js';
import { PALETTE } from './plugins.js';
import { niceStep } from './scale.js';
import { formatNumber } from './format.js';
import { mix, shade, withAlpha, contrastOn, parseColor } from './fills.js';
import * as L from './layouts.js';

const TAU = Math.PI * 2, deg = (d) => (d * Math.PI) / 180;
const r2 = (v) => Math.round(v * 100) / 100;
const at = (v, i) => (Array.isArray(v) ? v[((i % v.length) + v.length) % v.length] : v);
const fmtOf = (chart) => (v) => formatNumber(v, { locale: chart.resolved.locale });
const paletteOf = (chart, meta) => meta?.auto?.palette ?? chart.resolved.plugins?.colors?.palette ?? PALETTE;
const themeOf = (chart) => chart.resolved.theme ?? {};
const looksTime = (v) => v instanceof Date || (typeof v === 'string' && !Number.isFinite(Number(v)) && Number.isFinite(Date.parse(v))) || (typeof v === 'number' && Math.abs(v) > 1e11);
const fontOf = (chart, own) => ({ ...chart.resolved.font, ...(own ?? {}) });
const opt = (chart, meta, name, d, i = 0) => chart.option(meta, name, i, null, d);

/** How the index of a raw value is read on the dataset's index axis. */
function indexReader(chart, meta) {
  const ix = chart.scales[meta.iAxisID], labels = chart.data.labels ?? [];
  return (v, i) => {
    if (!ix) return i;
    if (ix.type === 'category') { if (v == null) return i; const k = typeof v === 'string' ? ix.labels.indexOf(v) : Number(v); return k < 0 || !Number.isFinite(k) ? i : k; }
    if (ix.type.startsWith('time')) return toTime(v ?? labels[i]);
    return num(v ?? labels[i] ?? i);
  };
}
/** A low and a high: [low, high], [x, low, high], { x, low, high }, { x, y: [low, high] }, { yMin, yMax }. */
function rangeOf(raw) {
  if (raw == null) return null;
  if (Array.isArray(raw)) return raw.length >= 3 ? { x: raw[0], low: num(raw[1]), high: num(raw[2]) } : { low: num(raw[0]), high: num(raw[1]) };
  if (typeof raw !== 'object') return { low: num(raw), high: num(raw) };
  if (Array.isArray(raw.y)) return { x: raw.x, low: num(raw.y[0]), high: num(raw.y[1]) };
  if (Array.isArray(raw.x) && raw.y != null) return { x: raw.y, low: num(raw.x[0]), high: num(raw.x[1]) };
  return { x: raw.x ?? raw.name ?? raw.label, low: num(raw.low ?? raw.min ?? raw.yMin ?? raw.xMin ?? raw.start), high: num(raw.high ?? raw.max ?? raw.yMax ?? raw.xMax ?? raw.end), y: raw.y };
}
const parseRanges = (chart, meta) => {
  const read = indexReader(chart, meta), labels = chart.data.labels ?? [];
  return (meta.dataset.data ?? []).map((raw, i) => {
    const r = rangeOf(raw);
    if (!r || !Number.isFinite(r.low) || !Number.isFinite(r.high)) return { index: read(r?.x ?? labels[i], i), value: NaN, low: NaN, high: NaN, raw, i };
    const lo = Math.min(r.low, r.high), hi = Math.max(r.low, r.high);
    return { index: read(r.x ?? labels[i], i), low: lo, high: hi, value: Number.isFinite(num(r.y)) ? num(r.y) : (lo + hi) / 2, raw, i };
  });
};
const rangeLimits = (meta, axis) => (axis.id === meta.iAxisID ? extentOf(meta.parsed.map((p) => p.index)) : extentOf(meta.parsed.flatMap((p) => [p.low, p.high, p.value])));
const nameOf = (chart, meta) => (p) => { const ix = chart.scales[meta.iAxisID]; return ix?.type?.startsWith('time') ? formatTime(p.index, 'MMM d, yyyy') : String(chart.data.labels?.[p.i] ?? ix?.labels?.[p.index] ?? p.i + 1); };
const named = (meta) => (meta.label ? meta.label + ': ' : '');
function rangeDescribe(chart, meta, fmt) {
  const ps = meta.parsed.filter((p) => Number.isFinite(p.low)); if (!ps.length) return `${meta.label || 'Ranges'}: no values`;
  const name = nameOf(chart, meta), lo = ps.reduce((a, b) => (b.low < a.low ? b : a)), hi = ps.reduce((a, b) => (b.high > a.high ? b : a)), r = (p) => `${fmt(p.low)} to ${fmt(p.high)}`;
  return `${named(meta)}from ${r(ps[0])} at ${name(ps[0])} to ${r(ps.at(-1))} at ${name(ps.at(-1))}, lowest ${fmt(lo.low)} at ${name(lo)}, highest ${fmt(hi.high)} at ${name(hi)}`;
}
const rangeFormat = (chart, meta, el, fmt) => (Number.isFinite(el.parsed.low) ? `${fmt(el.parsed.low)} – ${fmt(el.parsed.high)}` : '');
// where (u along the index axis, v along the value axis) is on the page
const place = (horiz) => (horiz ? (u, v) => ({ x: v, y: u }) : (u, v) => ({ x: u, y: v }));
const boxAround = (horiz, u0, u1, v0, v1) => (horiz ? { l: Math.min(v0, v1), r: Math.max(v0, v1), t: Math.min(u0, u1), b: Math.max(u0, u1) } : { l: Math.min(u0, u1), r: Math.max(u0, u1), t: Math.min(v0, v1), b: Math.max(v0, v1) });

// ── areaRange: a band between a low and a high line (Highcharts arearange, ApexCharts rangeArea) ──
const INDEX = { interaction: { mode: 'index', intersect: false } };
const areaRange = {
  element: 'point', name: 'Range area chart', alpha: 0.3, defaults: INDEX,
  datasetDefaults: { pointRadius: 0, pointHoverRadius: 4 },
  parse: parseRanges, limits: rangeLimits, format: rangeFormat, describe: rangeDescribe,
  update(chart, meta) {
    const ix = chart.scales[meta.iAxisID], vx = chart.scales[meta.vAxisID];
    meta.elements = meta.parsed.map((p) => {
      const skip = !Number.isFinite(p.low) || !Number.isFinite(p.index), x = ix.getPixelForValue(p.index, p.i);
      const y = skip ? NaN : vx.getPixelForValue(p.high), y2 = skip ? NaN : vx.getPixelForValue(p.low), mid = Number.isFinite(p.mid) ? vx.getPixelForValue(p.mid) : NaN;
      return { kind: 'point', datasetIndex: meta.index, index: p.i, x, y, y2, mid, radius: chart.option(meta, 'pointRadius', p.i, 'radius'), skip, raw: p.raw, parsed: p, options: chart.pointOptions(meta, p.i), bounds: { l: x - 8, r: x + 8, t: Math.min(y, y2) - 4, b: Math.max(y, y2) + 4 }, tip: { x, y: Math.min(y, y2) }, center: { x, y: (y + y2) / 2 } };
    });
  },
  initial(el) { const m = (el.y + el.y2) / 2; return { ...el, y: m, y2: m, mid: m }; },
  draw(painter, meta, chart) {
    const o = chart.lineOptions(meta), els = meta.elements;
    for (const run of runsOf(els, o.spanGaps, (e) => e.parsed.index)) {
      const top = pathThrough(run, o), low = run.map((e) => ({ x: e.x, y: e.y2 })), back = pathThrough(low.slice().reverse(), o).replace(/^M/, 'L');
      painter.layer('fill');
      painter.path(top + back + 'Z', { fill: o.backgroundColor, clip: chart.clip });
      painter.layer('datasets');
      if (o.borderWidth > 0) { painter.path(top, { stroke: o.borderColor, width: o.borderWidth, dash: o.borderDash, clip: chart.clip }); painter.path(pathThrough(low, o), { stroke: o.borderColor, width: o.borderWidth, dash: o.borderDash, clip: chart.clip }); }
      if (run.some((e) => Number.isFinite(e.mid))) painter.path(pathThrough(run.filter((e) => Number.isFinite(e.mid)).map((e) => ({ x: e.x, y: e.mid })), o), { stroke: meta.dataset.midColor ?? o.borderColor, width: 1, dash: meta.dataset.midDash ?? [4, 3], clip: chart.clip });
    }
    drawPoints(painter, meta, chart);
    for (const e of els) { if (e.skip || !(e.radius > 0)) continue; painter.path(pointShape(e.options.pointStyle, e.x, e.y2, e.radius), { fill: e.options.backgroundColor, stroke: e.options.borderColor, width: e.options.borderWidth }); }
  },
  legendItem(chart, meta) { const o = chart.lineOptions(meta); return { fillStyle: o.backgroundColor, strokeStyle: o.borderColor, lineWidth: 2 }; },
  swatch(chart, meta) { return chart.lineOptions(meta).borderColor; },
};

// ── boxplot ──────────────────────────────────────────────────────────────────────────
// raw numbers (the quartiles are worked out), or a summary: { min, q1, median, q3, max, mean?, outliers? }
// or ApexCharts's { x, y: [min, q1, median, q3, max] }; with summary: true, an array of five is a summary too.
function statsOf(raw, meta) {
  if (raw == null) return null;
  const coef = meta.dataset.coef ?? 1.5;
  if (Array.isArray(raw)) {
    if (meta.dataset.summary && raw.length >= 5) { const k = raw.length - 5; return { x: k ? raw[0] : undefined, min: num(raw[k]), q1: num(raw[k + 1]), median: num(raw[k + 2]), q3: num(raw[k + 3]), max: num(raw[k + 4]), outliers: [] }; }
    return L.boxStats(raw, { coef });
  }
  if (Array.isArray(raw.y)) { const y = raw.y; if (y.length === 5 && !meta.dataset.samples) return { x: raw.x, min: num(y[0]), q1: num(y[1]), median: num(y[2]), q3: num(y[3]), max: num(y[4]), outliers: raw.outliers ?? [] }; return { x: raw.x, ...L.boxStats(y, { coef }) }; }
  if (Array.isArray(raw.values ?? raw.data)) return { x: raw.x ?? raw.label, ...L.boxStats(raw.values ?? raw.data, { coef }) };
  return { x: raw.x ?? raw.label ?? raw.name, min: num(raw.min ?? raw.low), q1: num(raw.q1), median: num(raw.median), q3: num(raw.q3), max: num(raw.max ?? raw.high), mean: num(raw.mean), outliers: raw.outliers ?? [] };
}
const boxplot = {
  element: 'box', name: 'Box plot', alpha: 0.35, defaults: INDEX,
  parse(chart, meta) {
    const read = indexReader(chart, meta), labels = chart.data.labels ?? [];
    return (meta.dataset.data ?? []).map((raw, i) => {
      const s = statsOf(raw, meta);
      if (!s || !Number.isFinite(s.median)) return { index: read(labels[i], i), value: NaN, raw, i };
      return { index: read(s.x ?? labels[i], i), value: s.median, ...s, raw, i };
    });
  },
  scales: () => ({ index: { offset: true } }),
  limits(meta, axis) { return axis.id === meta.iAxisID ? extentOf(meta.parsed.map((p) => p.index)) : extentOf(meta.parsed.flatMap((p) => [p.min, p.max, ...(p.outliers ?? [])])); },
  update(chart, meta) {
    const vx = chart.scales[meta.vAxisID], horiz = meta.indexAxis === 'y', { width, centerOf } = bandOf(chart, meta, { bar: 0.7 });
    meta.horiz = horiz;
    meta.elements = meta.parsed.map((p) => {
      const skip = !Number.isFinite(p.median), u = centerOf(p), V = (v) => (Number.isFinite(v) ? vx.getPixelForValue(v) : NaN);
      const e = { kind: 'box', datasetIndex: meta.index, index: p.i, x: u, width, q1: V(p.q1), q3: V(p.q3), median: V(p.median), wlo: V(p.min), whi: V(p.max), mean: V(p.mean), outliers: (p.outliers ?? []).map(V), horizontal: horiz, skip, raw: p.raw, parsed: p };
      const vs = [e.wlo, e.whi, ...e.outliers].filter(Number.isFinite);
      e.bounds = boxAround(horiz, u - width / 2, u + width / 2, Math.min(...vs), Math.max(...vs));
      const top = place(horiz)(u, horiz ? Math.max(...vs) : Math.min(...vs));
      e.tip = top; e.center = place(horiz)(u, e.median);
      return e;
    });
  },
  initial(el) { return { ...el, q1: el.median, q3: el.median, wlo: el.median, whi: el.median }; },
  draw(painter, meta, chart) {
    const P = place(meta.horiz), line = (u0, v0, u1, v1, st) => { const a = P(u0, v0), b = P(u1, v1); painter.line(a.x, a.y, b.x, b.y, st); };
    for (const e of meta.elements) {
      if (e.skip) continue;
      const i = e.index, active = chart.isActive(meta.index, i), fill = chart.fillOf(meta, i), stroke = chart.strokeOf(meta, i);
      const bw = opt(chart, meta, 'borderWidth', 1.5, i), st = { stroke, width: bw }, u = e.x, hw = e.width / 2, cap = hw * (meta.dataset.whiskerWidth ?? 0.5);
      line(u, e.q3, u, e.whi, st); line(u, e.q1, u, e.wlo, st);
      line(u - cap, e.whi, u + cap, e.whi, st); line(u - cap, e.wlo, u + cap, e.wlo, st);
      const a = P(u - hw, Math.min(e.q1, e.q3)), b = P(u + hw, Math.max(e.q1, e.q3));
      const d = barPath(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y), opt(chart, meta, 'borderRadius', 0, i));
      painter.path(d, { fill: active ? shade(fill, -0.08) : fill, stroke, width: bw });
      line(u - hw, e.median, u + hw, e.median, { stroke: meta.dataset.medianColor ?? stroke, width: bw + 0.5 });
      const mr = opt(chart, meta, 'meanRadius', 0, i);
      if (mr > 0 && Number.isFinite(e.mean)) { const m = P(u, e.mean); painter.path(pointShape('crossRot', m.x, m.y, mr), { stroke, width: 1.5 }); }
      const or = opt(chart, meta, 'outlierRadius', 2.5, i);
      for (const v of e.outliers) if (Number.isFinite(v)) { const q = P(u, v); painter.path(pointShape(meta.dataset.outlierStyle ?? 'circle', q.x, q.y, or), { fill: meta.dataset.outlierColor ?? withAlpha(stroke, 0.5), stroke, width: 1 }); }
    }
  },
  lines(chart, meta, el, fmt) { const p = el.parsed; return [`max ${fmt(p.max)}`, `Q3 ${fmt(p.q3)}`, `median ${fmt(p.median)}`, `Q1 ${fmt(p.q1)}`, `min ${fmt(p.min)}`, ...(Number.isFinite(p.mean) ? [`mean ${fmt(p.mean)}`] : []), ...(p.outliers?.length ? [`${p.outliers.length} outlier${p.outliers.length > 1 ? 's' : ''}`] : [])]; },
  format(chart, meta, el, fmt) { const p = el.parsed; return `median ${fmt(p.median)} (Q1 ${fmt(p.q1)}, Q3 ${fmt(p.q3)})`; },
  swatch(chart, meta, el) { return chart.strokeOf(meta, el.index); },
  describe(chart, meta, fmt) { const name = nameOf(chart, meta); return named(meta) + meta.parsed.filter((p) => Number.isFinite(p.median)).slice(0, 8).map((p) => `${name(p)} median ${fmt(p.median)}, from ${fmt(p.q1)} to ${fmt(p.q3)} in the middle half`).join('; '); },
};

// ── violin: how the values spread, mirrored ───────────────────────────────────────────
const violin = {
  element: 'box', name: 'Violin plot', alpha: 0.35, defaults: INDEX,
  parse(chart, meta) {
    const read = indexReader(chart, meta), labels = chart.data.labels ?? [];
    return (meta.dataset.data ?? []).map((raw, i) => {
      const values = Array.isArray(raw) ? raw : raw?.values ?? raw?.data ?? (Array.isArray(raw?.y) ? raw.y : null);
      if (!values?.length) return { index: read(labels[i], i), value: NaN, raw, i };
      const s = L.boxStats(values, { coef: 0 }), k = L.density(values, { points: meta.dataset.points ?? 48, bandwidth: meta.dataset.bandwidth });
      return { index: read(raw?.x ?? labels[i], i), value: s.median, ...s, kde: k, raw, i };
    });
  },
  scales: () => ({ index: { offset: true } }),
  limits(meta, axis) { return axis.id === meta.iAxisID ? extentOf(meta.parsed.map((p) => p.index)) : extentOf(meta.parsed.flatMap((p) => [p.min, p.max])); },
  update(chart, meta) {
    const vx = chart.scales[meta.vAxisID], horiz = meta.indexAxis === 'y', { width, centerOf } = bandOf(chart, meta, { bar: 0.9 });
    const peak = Math.max(1e-12, ...meta.parsed.map((p) => p.kde?.max ?? 0));
    meta.horiz = horiz;
    meta.elements = meta.parsed.map((p) => {
      const skip = !Number.isFinite(p.median), u = centerOf(p), V = (v) => vx.getPixelForValue(v);
      const scale = meta.dataset.scaleEach ? p.kde?.max || 1 : peak;
      const coords = skip ? [] : p.kde.coords.map((c) => ({ v: V(c.v), d: (c.d / scale) * (width / 2) }));
      const e = { kind: 'box', datasetIndex: meta.index, index: p.i, x: u, width, coords, median: skip ? NaN : V(p.median), q1: skip ? NaN : V(p.q1), q3: skip ? NaN : V(p.q3), grow: 1, skip, raw: p.raw, parsed: p };
      e.bounds = skip ? null : boxAround(horiz, u - width / 2, u + width / 2, V(p.min), V(p.max));
      e.tip = skip ? { x: u, y: 0 } : place(horiz)(u, horiz ? V(p.max) : Math.min(V(p.max), V(p.min)));
      e.center = place(horiz)(u, e.median);
      return e;
    });
  },
  initial(el) { return { ...el, grow: 0 }; },
  draw(painter, meta, chart) {
    const P = place(meta.horiz);
    for (const e of meta.elements) {
      if (e.skip || !e.coords.length) continue;
      const g = e.grow ?? 1, i = e.index, fill = chart.fillOf(meta, i), stroke = chart.strokeOf(meta, i), active = chart.isActive(meta.index, i);
      const side = (sgn) => e.coords.map((c) => P(e.x + sgn * c.d * g, c.v));
      const right = side(1), left = side(-1).reverse();
      const d = 'M' + [...right, ...left].map((q) => `${r2(q.x)},${r2(q.y)}`).join('L') + 'Z';
      painter.path(d, { fill: active ? shade(fill, -0.08) : fill, stroke, width: opt(chart, meta, 'borderWidth', 1.5, i) });
      const a = P(e.x, e.q1), b = P(e.x, e.q3);
      painter.line(a.x, a.y, b.x, b.y, { stroke, width: 4, cap: 'round' });
      const m = P(e.x, e.median);
      painter.circle(m.x, m.y, 3, { fill: themeOf(chart).bg ?? '#fff', stroke, width: 1.5 });
    }
  },
  lines(chart, meta, el, fmt) { const p = el.parsed; return [`median ${fmt(p.median)}`, `Q1 ${fmt(p.q1)} · Q3 ${fmt(p.q3)}`, `${fmt(p.min)} – ${fmt(p.max)}`, `${p.n} values`]; },
  describe(chart, meta, fmt) { return boxplot.describe(chart, meta, fmt); },
  format(chart, meta, el, fmt) { return `median ${fmt(el.parsed.median)}`; },
  swatch(chart, meta, el) { return chart.strokeOf(meta, el.index); },
};

// ── finance: candlestick (hollow, Heikin-Ashi), ohlc, hlc ─────────────────────────────────
function ohlcOf(raw, hlc) {
  if (raw == null) return null;
  if (Array.isArray(raw)) {
    if (hlc) return raw.length >= 4 ? { x: raw[0], high: num(raw[1]), low: num(raw[2]), close: num(raw[3]) } : { high: num(raw[0]), low: num(raw[1]), close: num(raw[2]) };
    return raw.length >= 5 ? { x: raw[0], open: num(raw[1]), high: num(raw[2]), low: num(raw[3]), close: num(raw[4]) } : { open: num(raw[0]), high: num(raw[1]), low: num(raw[2]), close: num(raw[3]) };
  }
  if (typeof raw !== 'object') return { close: num(raw), open: num(raw), high: num(raw), low: num(raw) };
  if (Array.isArray(raw.y)) { const y = raw.y; return hlc && y.length === 3 ? { x: raw.x, high: num(y[0]), low: num(y[1]), close: num(y[2]) } : { x: raw.x, open: num(y[0]), high: num(y[1]), low: num(y[2]), close: num(y[3]) }; }
  return { x: raw.x ?? raw.t ?? raw.date ?? raw.time, open: num(raw.open ?? raw.o), high: num(raw.high ?? raw.h), low: num(raw.low ?? raw.l), close: num(raw.close ?? raw.c), volume: num(raw.volume ?? raw.v) };
}
const FIN = { up: '#26a69a', down: '#ef5350', unchanged: '#8a94a0' };
function finColors(chart, meta, i, dir) {
  const ds = meta.dataset, pick = (k) => chart.option(meta, k, i);
  const bg = ds.backgroundColors ?? ds.color ?? {}, bc = ds.borderColors ?? {};
  const fill = dir > 0 ? pick('upColor') ?? bg.up ?? FIN.up : dir < 0 ? pick('downColor') ?? bg.down ?? FIN.down : pick('unchangedColor') ?? bg.unchanged ?? FIN.unchanged;
  const line = dir > 0 ? pick('upLineColor') ?? bc.up : dir < 0 ? pick('downLineColor') ?? pick('lineColor') ?? bc.down : bc.unchanged;
  return { fill, line: line ?? fill };
}
function financial(kind) {
  const hlc = kind === 'hlc';
  return {
    element: 'candle', name: { candlestick: 'Candlestick chart', hollow: 'Hollow candlestick chart', heikinashi: 'Heikin-Ashi chart', hlc: 'HLC chart', ohlc: 'OHLC chart' }[kind], colors: 'none',
    defaults: { interaction: { mode: 'index', intersect: false } },
    parse(chart, meta) {
      const read = indexReader(chart, meta), labels = chart.data.labels ?? [];
      let rows = (meta.dataset.data ?? []).map((raw, i) => { const o = ohlcOf(raw, hlc); return o ? { ...o, raw, i } : { raw, i, close: NaN }; });
      if (kind === 'heikinashi' || meta.dataset.heikinAshi) rows = L.heikinAshi(rows);
      return rows.map((o, i) => ({ index: read(o.x ?? labels[i], i), value: o.close, open: o.open, high: o.high, low: o.low, close: o.close, volume: o.volume, prevClose: rows[i - 1]?.close, raw: o.raw, i }));
    },
    scales(meta, chart) {
      const rows = (meta.dataset.data ?? []).map((r) => ohlcOf(r, hlc)).filter(Boolean), withX = rows.filter((r) => r.x != null);
      if (withX.length && looksTime(withX[0].x)) return { index: { type: 'timeseries', offset: true } };
      if (withX.length && !(chart.data.labels ?? []).length && typeof withX[0].x === 'string') return { index: { type: 'category', offset: true, labels: rows.map((r) => r.x) } };
      return { index: { offset: true } };
    },
    limits(meta, axis) { return axis.id === meta.iAxisID ? extentOf(meta.parsed.map((p) => p.index)) : extentOf(meta.parsed.flatMap((p) => [p.low, p.high])); },
    update(chart, meta) {
      const vx = chart.scales[meta.vAxisID], { width, centerOf } = bandOf(chart, meta, { cat: 0.85, bar: 0.8 });
      meta.elements = meta.parsed.map((p) => {
        const skip = !Number.isFinite(p.close) || !Number.isFinite(p.index), x = centerOf(p), V = (v) => (Number.isFinite(v) ? vx.getPixelForValue(v) : NaN);
        const e = { kind: 'candle', datasetIndex: meta.index, index: p.i, x, width, open: V(p.open), high: V(p.high), low: V(p.low), close: V(p.close), skip, raw: p.raw, parsed: p };
        const top = Math.min(e.high, e.low, e.open, e.close), bot = Math.max(e.high, e.low, e.open, e.close);
        e.bounds = { l: x - Math.max(3, width / 2), r: x + Math.max(3, width / 2), t: Number.isFinite(top) ? top : e.close, b: Number.isFinite(bot) ? bot : e.close };
        e.tip = { x, y: e.bounds.t };
        return e;
      });
    },
    initial(el) { const m = Number.isFinite(el.open) ? (el.open + el.close) / 2 : el.close; return { ...el, open: m, close: m, high: m, low: m }; },
    draw(painter, meta, chart) {
      const hollow = !!opt(chart, meta, 'hollow', false) || kind === 'hollow';
      for (const e of meta.elements) {
        if (e.skip) continue;
        const p = e.parsed, i = e.index, active = chart.isActive(meta.index, i);
        const ref = hollow || hlc || !Number.isFinite(p.open) ? p.prevClose ?? p.open : p.open;
        const dir = Number.isFinite(ref) ? Math.sign(p.close - ref) : 1, c = finColors(chart, meta, i, dir);
        const bw = opt(chart, meta, 'borderWidth', kind === 'candlestick' || kind === 'heikinashi' || kind === 'hollow' ? 1 : Math.max(1, Math.min(3, e.width / 6)), i);
        const line = active ? shade(c.line, -0.15) : c.line;
        if (kind === 'ohlc' || hlc) {
          painter.line(e.x, e.high, e.x, e.low, { stroke: line, width: bw });
          if (!hlc && Number.isFinite(e.open)) painter.line(e.x - e.width / 2, e.open, e.x, e.open, { stroke: line, width: bw });
          painter.line(e.x, e.close, e.x + e.width / 2, e.close, { stroke: line, width: bw });
          continue;
        }
        const t = Math.min(e.open, e.close), h = Math.max(1, Math.abs(e.close - e.open));
        painter.line(e.x, e.high, e.x, t, { stroke: line, width: bw });
        painter.line(e.x, t + h, e.x, e.low, { stroke: line, width: bw });
        const filled = !hollow || p.close < p.open;
        painter.rect(e.x - e.width / 2, t, e.width, h, { fill: filled ? (active ? shade(c.fill, -0.12) : c.fill) : themeOf(chart).bg ?? '#fff', stroke: line, width: bw });
      }
    },
    lines(chart, meta, el, fmt) { const p = el.parsed; return [...(Number.isFinite(p.open) ? [`Open ${fmt(p.open)}`] : []), `High ${fmt(p.high)}`, `Low ${fmt(p.low)}`, `Close ${fmt(p.close)}`, ...(Number.isFinite(p.volume) ? [`Volume ${fmt(p.volume)}`] : [])]; },
    format(chart, meta, el, fmt) { const p = el.parsed; return `${Number.isFinite(p.open) ? `O ${fmt(p.open)} ` : ''}H ${fmt(p.high)} L ${fmt(p.low)} C ${fmt(p.close)}`; },
    swatch(chart, meta, el) { const p = el.parsed; return finColors(chart, meta, el.index, Math.sign(p.close - (p.open ?? p.prevClose ?? p.close)) || 1).fill; },
    legendItem(chart, meta) { const c = finColors(chart, meta, 0, 1); return { fillStyle: c.fill, strokeStyle: finColors(chart, meta, 0, -1).fill, lineWidth: 2 }; },
    describe(chart, meta, fmt) {
      const ps = meta.parsed.filter((p) => Number.isFinite(p.close)); if (!ps.length) return `${meta.label || 'Prices'}: no values`;
      const hi = ps.reduce((a, b) => (b.high > a.high ? b : a)), lo = ps.reduce((a, b) => (b.low < a.low ? b : a)), ix = chart.scales[meta.iAxisID];
      const name = (p) => (ix?.type?.startsWith('time') ? formatTime(p.index, 'MMM d, yyyy') : String(chart.data.labels?.[p.i] ?? p.i + 1));
      return `${meta.label ? meta.label + ': ' : ''}opened at ${fmt(ps[0].open ?? ps[0].close)}, closed at ${fmt(ps.at(-1).close)}, highest ${fmt(hi.high)} on ${name(hi)}, lowest ${fmt(lo.low)} on ${name(lo)}`;
    },
  };
}

// ── heatmap: a grid of cells coloured by their values ────────────────────────────────────
// { x, y, v } (as chartjs-chart-matrix), [x, y, v] (Highcharts), or a dataset a row (ApexCharts: { x, y } with the row's name the label)
function cellsOf(chart, meta) {
  const labels = chart.data.labels ?? [];
  return (meta.dataset.data ?? []).map((raw, i) => {
    if (raw == null) return { x: labels[i] ?? i, y: meta.label, v: NaN, raw, i };
    if (typeof raw === 'number' || typeof raw === 'string') return { x: labels[i] ?? i, y: meta.dataset.label ?? meta.index, v: num(raw), raw, i };
    if (Array.isArray(raw)) return { x: raw[0], y: raw[1], v: num(raw[2]), raw, i };
    if (raw.v != null || raw.value != null) return { x: raw.x, y: raw.y, v: num(raw.v ?? raw.value), raw, i };
    return { x: raw.x, y: meta.dataset.label ?? meta.index, v: num(raw.y), raw, i };
  });
}
const keysOf = (cells, key, given) => { if (given?.length) return given; const out = []; for (const c of cells) { const k = c[key]; if (!out.includes(k)) out.push(k); } return out; };
/** The colour of a value on a chart's colour axis (colorAxis, or a dataset's own): stops, min/max colours, or classes. */
export function colorScaleOf(chart, meta) {
  const metas = chart.metas.filter((m) => m.controller.colorAxis && chart.isDatasetVisible(m.index));
  const ca = { ...(chart.resolved.colorAxis ?? {}), ...(meta?.dataset.colorAxis ?? {}) };
  const vals = (meta?.dataset.colorAxis ? [meta] : metas).flatMap((m) => (m.parsed ?? []).map((p) => p.color ?? p.value)).filter(Number.isFinite);
  const min = ca.min ?? (vals.length ? Math.min(...vals) : 0), max = ca.max ?? (vals.length ? Math.max(...vals) : 1);
  const base = paletteOf(chart, meta ?? metas[0])[0], bg = themeOf(chart).mode === 'dark' ? '#1d2530' : '#ffffff';
  if (ca.dataClasses?.length) {
    const pal = paletteOf(chart, meta);
    const classes = ca.dataClasses.map((c, k) => ({ ...c, color: c.color ?? mix(bg, base, (k + 1) / ca.dataClasses.length) ?? pal[k % pal.length] }));
    return { min, max, classes, hasValues: vals.length > 0, colorOf: (v) => (!Number.isFinite(v) ? ca.nullColor ?? 'rgba(128,128,128,0.25)' : classes.find((c) => (c.from == null || v >= c.from) && (c.to == null || v <= c.to))?.color ?? ca.nullColor ?? 'rgba(128,128,128,0.25)') };
  }
  const stops = (ca.stops ?? [[0, ca.minColor ?? mix(bg, base, 0.1)], [1, ca.maxColor ?? base]]).map((s) => (Array.isArray(s) ? s : [s.offset, s.color]));
  const log = ca.type === 'logarithmic', f = (v) => (log ? Math.log10(Math.max(1e-12, v)) : v);
  const tOf = (v) => { let t = (f(v) - f(min)) / ((f(max) - f(min)) || 1); t = Math.max(0, Math.min(1, t)); return ca.reversed ? 1 - t : t; };
  const colorAt = (t) => { if (t <= stops[0][0]) return stops[0][1]; for (let k = 1; k < stops.length; k++) if (t <= stops[k][0]) { const [a, ca1] = stops[k - 1], [b, cb] = stops[k]; return mix(ca1, cb, (t - a) / ((b - a) || 1)); } return stops.at(-1)[1]; };
  return { min, max, stops, log, hasValues: vals.length > 0, colorOf: (v) => (Number.isFinite(v) ? colorAt(tOf(v)) : ca.nullColor ?? 'rgba(128,128,128,0.25)') };
}
const heatmap = {
  element: 'cell', name: 'Heatmap', colorAxis: true, legend: 'none', colors: 'none',
  defaults: { interaction: { mode: 'nearest', intersect: true } },
  scales(meta, chart) {
    const all = chart.metas.filter((m) => m.type === meta.type).flatMap((m) => cellsOf(chart, m));
    const given = chart.data.labels ?? [], o = chart.resolved.scales ?? {};
    const xs = keysOf(all, 'x', given.length ? given : o[meta.iAxisID]?.labels), xNumeric = !given.length && xs.every((k) => typeof k === 'number');
    const ys = keysOf(all, 'y', o[meta.vAxisID]?.labels);
    return { index: { type: 'category', offset: true, labels: xNumeric ? xs.slice().sort((a, b) => a - b).map(String) : xs.map(String), grid: { display: false } }, value: { type: 'category', offset: true, labels: ys.map(String), grid: { display: false }, reverse: true } };
  },
  parse(chart, meta) {
    const ix = chart.scales[meta.iAxisID], vy = chart.scales[meta.vAxisID];
    const find = (labels, k) => { const j = labels.indexOf(String(k)); return j >= 0 ? j : typeof k === 'number' && k < labels.length && Number.isInteger(k) && !labels.includes(String(k)) ? k : -1; };
    return cellsOf(chart, meta).map((c) => ({ index: find(ix.labels.map(String), c.x), y: find(vy.labels.map(String), c.y), value: c.v, name: `${c.x}, ${c.y}`, xKey: c.x, yKey: c.y, raw: c.raw, i: c.i }));
  },
  limits(meta, axis) { return axis.id === meta.iAxisID ? extentOf(meta.parsed.map((p) => p.index)) : extentOf(meta.parsed.map((p) => p.y)); },
  update(chart, meta) {
    const ix = chart.scales[meta.iAxisID], vy = chart.scales[meta.vAxisID], scale = colorScaleOf(chart, meta);
    const w = ix.bandSize, h = vy.bandSize, gap = opt(chart, meta, 'spacing', w > 8 && h > 8 ? 1 : 0);
    meta.elements = meta.parsed.map((p) => {
      const skip = p.index < 0 || p.y < 0, cx = ix.getPixelForValue(p.index), cy = vy.getPixelForValue(p.y);
      const own = chart.option(meta, 'backgroundColor', p.i);
      const color = own ?? scale.colorOf(p.value);
      const x = cx - w / 2 + gap / 2, y = cy - h / 2 + gap / 2, cw = Math.max(0, w - gap), ch = Math.max(0, h - gap);
      return { kind: 'cell', datasetIndex: meta.index, index: p.i, x, y, width: cw, height: ch, color, skip, raw: p.raw, parsed: p, bounds: { l: x, r: x + cw, t: y, b: y + ch }, center: { x: cx, y: cy }, tip: { x: cx, y } };
    });
  },
  initial(el) { return { ...el, x: el.x + el.width / 2, y: el.y + el.height / 2, width: 0, height: 0 }; },
  draw(painter, meta, chart) {
    const rad = opt(chart, meta, 'borderRadius', 0), bw = opt(chart, meta, 'borderWidth', 0), bc = chart.option(meta, 'borderColor', 0) ?? themeOf(chart).bg;
    for (const e of meta.elements) {
      if (e.skip) continue;
      const active = chart.isActive(meta.index, e.index);
      painter.rect(e.x, e.y, e.width, e.height, { fill: active ? shade(e.color, -0.15) : e.color, radius: rad, stroke: bw > 0 || active ? (active ? themeOf(chart).ink : bc) : null, width: active ? 1.5 : bw });
    }
  },
  label(chart, meta, el) { return `${el.parsed.xKey} · ${el.parsed.yKey}`; },
  format(chart, meta, el, fmt) { return Number.isFinite(el.parsed.value) ? fmt(el.parsed.value) : '–'; },
  swatch(chart, meta, el) { return el.color; },
  text(chart, meta, el, fmt) { return Number.isFinite(el.parsed.value) ? fmt(el.parsed.value) : ''; },
  describe(chart, meta, fmt) {
    const ps = meta.parsed.filter((p) => Number.isFinite(p.value)); if (!ps.length) return 'no values';
    const hi = ps.reduce((a, b) => (b.value > a.value ? b : a)), lo = ps.reduce((a, b) => (b.value < a.value ? b : a));
    return `${meta.label ? meta.label + ': ' : ''}${ps.length} cells, highest ${fmt(hi.value)} at ${hi.name}, lowest ${fmt(lo.value)} at ${lo.name}`;
  },
};

// ── treemap and sunburst: a tree drawn as nested rectangles or rings ────────────────────────
function treeRows(chart, meta) {
  const labels = chart.data.labels ?? [];
  const rows = (meta.dataset.data ?? []).map((raw, i) => (raw != null && typeof raw === 'object' && !Array.isArray(raw) ? raw : Array.isArray(raw) ? { name: raw[0], value: raw[1] } : { name: labels[i] ?? String(i + 1), value: raw }));
  return L.treeOf(rows, { id: meta.dataset.idKey ?? 'id', parent: meta.dataset.parentKey ?? 'parent', value: meta.dataset.key ?? 'value', name: meta.dataset.nameKey ?? 'name' });
}
const pathName = (n) => { const out = []; for (let q = n; q; q = q.parent) out.unshift(q.name); return out.join(' › '); };
const treeParse = (chart, meta) => { const t = treeRows(chart, meta); meta.tree = t; return t.nodes.map((n) => ({ index: n.i, value: n.value, name: n.name, path: pathName(n), depth: n.depth, leaf: !n.children.length, node: n, raw: n.row, i: n.i })); };
// the first level with more than one node takes the palette; below it, lighter shades of its colour
export function topsOf(tree) { let t = tree.roots; while (t.length === 1 && t[0].children.length) t = t[0].children; return t; }
function nodeColors(chart, meta, tree) {
  const pal = paletteOf(chart, meta), scale = meta.dataset.colorBy === 'value' || chart.resolved.colorAxis ? colorScaleOf(chart, meta) : null, out = new Map(), tops = topsOf(tree);
  const above = themeOf(chart).mode === 'dark' ? '#3a4552' : '#d5dbe2';
  const visit = (n, base, k, below) => {
    const own = n.row?.color ?? chart.option(meta, 'backgroundColor', n.i), top = tops.indexOf(n);
    const c = own ?? (scale ? scale.colorOf(n.value) : top >= 0 ? pal[top % pal.length] : below ? shade(base, Math.min(0.45, 0.14 * below) * (k % 2 ? 1 : 0.7)) : above);
    out.set(n.i, c);
    n.children.forEach((ch, j) => visit(ch, top >= 0 || own ? c : base, j, top >= 0 || below ? (below ?? 0) + 1 : 0));
  };
  tree.roots.forEach((r, k) => visit(r, pal[k % pal.length], k, 0));
  return out;
}
const treemap = {
  element: 'rect', name: 'Treemap', axes: 'none', legend: 'points', colorAxis: false, colors: 'none',
  defaults: { aspectRatio: 1.6, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
  parse: treeParse,
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a = chart.chartArea, tree = meta.tree, colors = nodeColors(chart, meta, tree), f = fontOf(chart, meta.dataset.labels?.font);
    const pad = opt(chart, meta, 'spacing', 1), head = f.size * 1.6, maxDepth = meta.dataset.maxDepth ?? Infinity, els = [], groups = [];
    const lay = (nodes, box, depth) => {
      const vis = nodes.filter((n) => depth > 0 || chart.getDataVisibility(n.i)).sort((p, q) => q.value - p.value);
      const rects = L.squarify(vis.map((n) => n.value), box);
      vis.forEach((n, k) => {
        const r = rects[k], c = colors.get(n.i);
        if (!(r.w > 0 && r.h > 0)) return;
        if (n.children.length && depth < maxDepth && r.w > pad * 4 && r.h > head + pad * 4) {
          const showHead = meta.dataset.groupLabels !== false && r.h > head * 2.2;
          groups.push({ node: n, x: r.x, y: r.y, w: r.w, h: r.h, color: c, head: showHead ? head : 0 });
          lay(n.children, { x: r.x + pad, y: r.y + (showHead ? head : pad), w: r.w - pad * 2, h: r.h - (showHead ? head : pad) - pad }, depth + 1);
          return;
        }
        const x = r.x + pad / 2, y = r.y + pad / 2, w = Math.max(0, r.w - pad), h = Math.max(0, r.h - pad);
        els.push({ kind: 'rect', datasetIndex: meta.index, index: n.i, x, y, width: w, height: h, color: c, node: n, skip: false, raw: n.row, parsed: meta.parsed[n.i], bounds: { l: x, r: x + w, t: y, b: y + h }, center: { x: x + w / 2, y: y + h / 2 }, tip: { x: x + w / 2, y } });
      });
    };
    lay(tree.roots, { x: a.left, y: a.top, w: a.right - a.left, h: a.bottom - a.top }, 0);
    meta.groups = groups; meta.elements = els;
  },
  initial(el) { return { ...el, x: el.x + el.width / 2, y: el.y + el.height / 2, width: 0, height: 0 }; },
  draw(painter, meta, chart) {
    const lab = meta.dataset.labels ?? {}, f = fontOf(chart, lab.font), fmt = fmtOf(chart), rad = opt(chart, meta, 'borderRadius', 2);
    for (const g of meta.groups ?? []) {
      painter.rect(g.x, g.y, g.w, g.h, { fill: shade(g.color, -0.18), radius: rad });
      if (g.head) painter.text(clip(painter, g.node.name, g.w - 8, { ...f, weight: 'bold' }), g.x + 5, g.y + g.head * 0.68, { fill: contrastOn(shade(g.color, -0.18)), font: { ...f, weight: 'bold' } });
    }
    for (const e of meta.elements) {
      const active = chart.isActive(meta.index, e.index);
      painter.rect(e.x, e.y, e.width, e.height, { fill: active ? shade(e.color, -0.12) : e.color, radius: rad });
      if (lab.display === false || e.width < 24 || e.height < f.size * 1.3) continue;
      const name = typeof lab.formatter === 'function' ? lab.formatter(e.node.value, { chart, node: e.node, name: e.node.name }) : e.node.name;
      const lines = [].concat(name).map(String);
      if (lab.value !== false && typeof lab.formatter !== 'function' && e.height > f.size * 2.9) lines.push(fmt(e.node.value));
      const color = lab.color && lab.color !== 'auto' ? lab.color : contrastOn(e.color);
      lines.forEach((t, k) => painter.text(clip(painter, t, e.width - 8, k ? f : { ...f, weight: '600' }), e.x + 5, e.y + 5 + f.size * (k * 1.3 + 0.95), { fill: color, font: k ? f : { ...f, weight: '600' }, opacity: k ? 0.85 : 1 }));
    }
  },
  label(chart, meta, el) { return el.parsed?.path ?? ''; },
  format(chart, meta, el, fmt) { return fmt(el.node?.value ?? el.parsed?.value); },
  swatch(chart, meta, el) { return el.color; },
  legendItems(chart, meta) { const pal = paletteOf(chart, meta); return (meta.tree?.roots ?? []).map((r, k) => ({ text: r.name, fillStyle: r.row?.color ?? pal[k % pal.length], strokeStyle: 'transparent', lineWidth: 0, hidden: !chart.getDataVisibility(r.i), index: r.i, pointStyle: 'rect' })); },
  describe(chart, meta, fmt) { const r = (meta.tree ? topsOf(meta.tree) : []).slice().sort((a, b) => b.value - a.value), tot = r.reduce((s, n) => s + n.value, 0) || 1; return `${meta.label ? meta.label + ': ' : ''}${r.map((n) => `${n.name} ${Math.round((n.value / tot) * 100)}%`).join(', ')}`; },
};
const clip = (painter, text, w, f) => { const s = String(text); if (painter.measure(s, f) <= w) return s; let k = s.length; while (k > 1 && painter.measure(s.slice(0, k) + '…', f) > w) k--; return k > 1 ? s.slice(0, k) + '…' : ''; };

const sunburst = {
  element: 'arc', name: 'Sunburst chart', axes: 'none', legend: 'points', colors: 'none',
  defaults: { aspectRatio: 1, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
  parse: treeParse,
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a = chart.chartArea, tree = meta.tree, colors = nodeColors(chart, meta, tree), cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
    const R = Math.max(0, Math.min(a.right - a.left, a.bottom - a.top) / 2), inner = pct(chart.option(meta, 'cutout', 0, null, 0), R);
    const depth = Math.max(0, ...tree.nodes.map((n) => n.depth)) + 1, band = (R - inner) / Math.max(1, depth), bg = themeOf(chart).bg;
    const els = [], start = deg(opt(chart, meta, 'rotation', 0)), sweep = deg(opt(chart, meta, 'circumference', 360));
    const lay = (nodes, a0, a1) => {
      const vis = nodes.filter((n) => n.depth > 0 || chart.getDataVisibility(n.i)), tot = vis.reduce((s, n) => s + n.value, 0) || 1;
      let t = a0;
      for (const n of vis) {
        const span = ((a1 - a0) * n.value) / tot, c = colors.get(n.i);
        els.push({ kind: 'arc', datasetIndex: meta.index, index: n.i, cx, cy, startAngle: t, endAngle: t + span, innerRadius: inner + band * n.depth, outerRadius: inner + band * (n.depth + 1), node: n, skip: false, raw: n.row, parsed: meta.parsed[n.i], options: { backgroundColor: c, hoverBackgroundColor: shade(c, -0.12), borderColor: bg, hoverBorderColor: bg, borderWidth: 1, hoverBorderWidth: 1, offset: 0, hoverOffset: 0, spacing: 0 } });
        if (n.children.length) lay(n.children, t, t + span);
        t += span;
      }
    };
    lay(tree.roots, start, start + sweep);
    meta.elements = els;
  },
  initial(el) { return { ...el, outerRadius: el.innerRadius }; },
  draw(painter, meta, chart) {
    arcs.draw(painter, meta, chart);
    const lab = meta.dataset.labels ?? {}, f = fontOf(chart, { size: 11, ...(lab.font ?? {}) });
    if (lab.display === false) return;
    for (const e of meta.elements) {
      const span = e.endAngle - e.startAngle, mid = (e.startAngle + e.endAngle) / 2, rr = (e.innerRadius + e.outerRadius) / 2, thick = e.outerRadius - e.innerRadius;
      // a level label at the arc's middle: across it lies the ring's thickness where the arc runs up and down, its length where it runs across
      const c = Math.abs(Math.cos(mid)), s = Math.abs(Math.sin(mid)), along = Math.min(span * rr, thick * 3);
      const room = e.innerRadius === 0 && span > 6 ? thick * 1.6 : c * along + s * thick, high = e.innerRadius === 0 && span > 6 ? thick : s * Math.min(span * rr, thick * 3) + c * thick;
      const text = clip(painter, e.node.name, room - 6, f);
      if (!text || high < f.size * 1.2) continue;
      const x = e.innerRadius === 0 && span > 6 ? e.cx : e.cx + Math.sin(mid) * rr, y = e.innerRadius === 0 && span > 6 ? e.cy : e.cy - Math.cos(mid) * rr;
      painter.text(text, x, y, { fill: contrastOn(e.options.backgroundColor), font: f, align: 'center', baseline: 'middle' });
    }
  },
  label(chart, meta, el) { return el.parsed?.path ?? ''; },
  format(chart, meta, el, fmt) { return fmt(el.node?.value ?? el.parsed?.value); },
  swatch(chart, meta, el) { return el.options?.backgroundColor; },
  legendItems: treemap.legendItems,
  describe: treemap.describe,
};

// ── funnel and pyramid ─────────────────────────────────────────────────────────────────
const pointsOf = (chart, meta) => {
  const labels = chart.data.labels ?? [];
  return (meta.dataset.data ?? []).map((raw, i) => {
    const o = raw != null && typeof raw === 'object' && !Array.isArray(raw) ? raw : Array.isArray(raw) ? { name: raw[0], y: raw[1] } : { y: raw };
    return { index: i, value: num(o.y ?? o.value ?? o.v), name: String(o.name ?? o.label ?? o.x ?? labels[i] ?? i + 1), raw, i };
  });
};
const inPoly = (pts, x, y) => { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi) inside = !inside; } return inside; };
function polyElement(meta, p, pts, color) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return { kind: 'poly', datasetIndex: meta.index, index: p.i, pts, cx: cx, grow: 1, color, skip: false, raw: p.raw, parsed: p, hit: (x, y) => inPoly(pts, x, y), bounds: { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) }, center: { x: cx, y: cy }, tip: { x: cx, y: Math.min(...ys) } };
}
function funnelLike(kind) {
  return {
    element: 'poly', name: kind === 'pyramid' ? 'Pyramid chart' : 'Funnel chart', axes: 'none', legend: 'points', colors: 'points',
    defaults: { aspectRatio: 1.4, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
    parse: pointsOf,
    limits: () => [Infinity, -Infinity],
    update(chart, meta) {
      const a = chart.chartArea, W = pct(opt(chart, meta, 'width', '90%'), a.right - a.left), H = a.bottom - a.top, cx = (a.left + a.right) / 2;
      const vis = meta.parsed.filter((p) => chart.getDataVisibility(p.i) && p.value > 0), tot = vis.reduce((s, p) => s + p.value, 0) || 1, max = Math.max(1e-12, ...vis.map((p) => p.value));
      const gap = opt(chart, meta, 'spacing', 2), shape = meta.dataset.shape ?? (kind === 'pyramid' ? 'pyramid' : 'funnel');
      const neckW = pct(opt(chart, meta, 'neckWidth', '30%'), W), neckH = pct(opt(chart, meta, 'neckHeight', '25%'), H);
      // the outline's half width at a height from the top
      const half = (y) => (shape === 'pyramid' ? (W / 2) * (y / H) : y >= H - neckH ? neckW / 2 : W / 2 - ((W - neckW) / 2) * (y / Math.max(1e-9, H - neckH)));
      let y = 0;
      meta.elements = meta.parsed.map((p) => {
        if (!vis.includes(p)) return { kind: 'poly', datasetIndex: meta.index, index: p.i, pts: [], skip: true, raw: p.raw, parsed: p };
        const k = vis.indexOf(p), color = chart.fillOf(meta, p.i);
        let pts;
        if (shape === 'bars') { const h = (H - gap * (vis.length - 1)) / vis.length, w = (W * p.value) / max, top = a.top + k * (h + gap); pts = [[cx - w / 2, top], [cx + w / 2, top], [cx + w / 2, top + h], [cx - w / 2, top + h]]; }
        else {
          const h = (H * p.value) / tot, y0 = y, y1 = y + h; y = y1;
          const t = a.top + y0 + (k ? gap / 2 : 0), b = a.top + y1 - (k < vis.length - 1 ? gap / 2 : 0), mid = H - neckH;
          pts = [[cx - half(y0), t], [cx + half(y0), t]];
          if (shape === 'funnel' && y0 < mid && y1 > mid) pts.push([cx + half(mid), a.top + mid], [cx + half(y1), b], [cx - half(y1), b], [cx - half(mid), a.top + mid]);
          else pts.push([cx + half(y1), b], [cx - half(y1), b]);
        }
        return polyElement(meta, p, pts, color);
      });
    },
    initial(el) { return { ...el, grow: 0 }; },
    draw(painter, meta, chart) {
      const fmt = fmtOf(chart), lab = meta.dataset.labels ?? {}, f = fontOf(chart, lab.font);
      let lastOut = -Infinity;
      for (const e of meta.elements) {
        if (e.skip || !e.pts.length) continue;
        const g = e.grow ?? 1, pts = e.pts.map(([x, y]) => [e.cx + (x - e.cx) * g, y]), active = chart.isActive(meta.index, e.index);
        painter.path('M' + pts.map((q) => `${r2(q[0])},${r2(q[1])}`).join('L') + 'Z', { fill: active ? shade(e.color, -0.12) : e.color, stroke: opt(chart, meta, 'borderWidth', 0) > 0 ? chart.strokeOf(meta, e.index) : null, width: opt(chart, meta, 'borderWidth', 0) });
        if (lab.display === false) continue;
        const text = typeof lab.formatter === 'function' ? String(lab.formatter(e.parsed.value, { chart, name: e.parsed.name, index: e.index })) : `${e.parsed.name}: ${fmt(e.parsed.value)}`;
        const w = e.bounds.r - e.bounds.l, h = e.bounds.b - e.bounds.t;
        const inside = h >= f.size * 1.1 && painter.measure(text, f) < w * 0.8;
        if (!inside) { if (e.center.y - lastOut < f.size * 1.15) continue; lastOut = e.center.y; }
        painter.text(inside ? text : clip(painter, text, (chart.chartArea.right - e.bounds.r) - 8, f), inside ? e.center.x : e.bounds.r + 6, e.center.y, { fill: inside ? (lab.color && lab.color !== 'auto' ? lab.color : contrastOn(e.color)) : chart.resolved.color, font: f, align: inside ? 'center' : 'left', baseline: 'middle', opacity: g });
      }
    },
    label(chart, meta, el) { return el.parsed?.name ?? ''; },
    format(chart, meta, el, fmt) { const tot = meta.parsed.reduce((s, p) => s + (chart.getDataVisibility(p.i) && p.value > 0 ? p.value : 0), 0) || 1, first = meta.parsed.find((p) => chart.getDataVisibility(p.i))?.value || tot; return `${fmt(el.parsed.value)} (${Math.round((el.parsed.value / (kind === 'funnel' ? first : tot)) * 100)}%)`; },
    swatch(chart, meta, el) { return el.color; },
  };
}

// ── waterfall: each value moves a running total; sums show where it stands ─────────────────
const WATER = { up: '#2a9d8f', down: '#d1495b', sum: '#3d7dd8' };
const waterfall = {
  ...bar, name: 'Waterfall chart', colors: 'none', stack: false, defaults: INDEX,
  parse(chart, meta) {
    const read = indexReader(chart, meta), labels = chart.data.labels ?? [];
    let run = 0, lastSum = 0;
    return (meta.dataset.data ?? []).map((raw, i) => {
      const o = raw != null && typeof raw === 'object' && !Array.isArray(raw) ? raw : { y: raw };
      const isSum = o.isSum || o.sum === true || raw === 'sum' || raw === 'total' || o.total === true, isMid = o.isIntermediateSum || o.intermediate === true || raw === 'subtotal';
      if (isSum) return { index: read(o.x ?? labels[i], i), low: 0, value: run, delta: run, kind: 'sum', raw, i };
      if (isMid) { const p = { index: read(o.x ?? labels[i], i), low: lastSum, value: run, delta: run - lastSum, kind: 'sum', raw, i }; lastSum = run; return p; }
      const d = num(o.y ?? o.value);
      if (!Number.isFinite(d)) return { index: read(o.x ?? labels[i], i), value: NaN, raw, i };
      const p = { index: read(o.x ?? labels[i], i), low: run, value: run + d, delta: d, kind: d >= 0 ? 'up' : 'down', raw, i };
      run += d;
      return p;
    });
  },
  scales: () => ({ index: { offset: true }, value: { beginAtZero: true } }),
  update(chart, meta, mode) {
    bar.update(chart, meta, mode);
    const own = meta.dataset.backgroundColor;
    for (const e of meta.elements) {
      const k = e.parsed.kind, c = own != null ? chart.fillOf(meta, e.index) : chart.option(meta, k + 'Color', e.index) ?? (k === 'sum' ? paletteOf(chart, meta)[0] ?? WATER.sum : WATER[k] ?? WATER.up);
      e.options = { ...e.options, backgroundColor: c, hoverBackgroundColor: shade(c, -0.12), borderColor: e.options.borderColor };
    }
  },
  draw(painter, meta, chart) {
    const els = meta.elements, con = meta.dataset.connector ?? {};
    if (meta.dataset.showConnector !== false) for (let k = 1; k < els.length; k++) {
      const a = els[k - 1], b = els[k];
      if (a.skip || b.skip) continue;
      const level = chart.scales[meta.vAxisID].getPixelForValue(a.parsed.value);
      if (a.horizontal) painter.line(level, a.y + a.width / 2, level, b.y - b.width / 2, { stroke: con.color ?? themeOf(chart).axis, width: con.width ?? 1, dash: con.dash ?? [3, 3] });
      else painter.line(a.x + a.width / 2, level, b.x - b.width / 2, level, { stroke: con.color ?? themeOf(chart).axis, width: con.width ?? 1, dash: con.dash ?? [3, 3] });
    }
    bar.draw(painter, meta, chart);
  },
  format(chart, meta, el, fmt) { const p = el.parsed; return p.kind === 'sum' ? fmt(p.value) : `${p.delta >= 0 ? '+' : ''}${fmt(p.delta)} (${fmt(p.value)})`; },
  describe(chart, meta, fmt) {
    const ps = meta.parsed.filter((p) => Number.isFinite(p.value)), moves = ps.filter((p, k) => p.kind !== 'sum' && k > 0), name = nameOf(chart, meta);
    if (!ps.length) return `${meta.label || 'Waterfall'}: no values`;
    const up = moves.reduce((a, b) => (b.delta > (a?.delta ?? -Infinity) ? b : a), null), down = moves.reduce((a, b) => (b.delta < (a?.delta ?? Infinity) ? b : a), null);
    return `${named(meta)}starts at ${fmt(ps[0].kind === 'sum' ? ps[0].value : ps[0].delta)} and ends at ${fmt(ps.at(-1).value)}${up && up.delta > 0 ? `, the largest rise ${fmt(up.delta)} at ${name(up)}` : ''}${down && down.delta < 0 ? `, the largest fall ${fmt(-down.delta)} at ${name(down)}` : ''}`;
  },
  swatch(chart, meta, el) { return el.options?.backgroundColor; },
  legendItem() { return { fillStyle: WATER.up, strokeStyle: WATER.down, lineWidth: 2 }; },
};

// ── timeline: bars from a start to an end on rows (Highcharts xrange, ApexCharts rangeBar) ─────
function spansOf(chart, meta) {
  return (meta.dataset.data ?? []).map((raw, i) => {
    const s = spanOf(chart, raw, i);
    // Gantt: an id, the tasks this one waits for, and a milestone (a moment, drawn as a diamond)
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      s.id = raw.id; s.deps = depsOf(raw.dependency ?? raw.dependencies ?? raw.dependsOn); s.milestone = !!raw.milestone;
      if (s.milestone && (s.end == null || s.end === '')) s.end = s.start;
    }
    return s;
  });
}
function spanOf(chart, raw, i) {
  if (raw == null) return { cat: null, start: NaN, end: NaN, raw, i };
  if (raw.x2 != null || (raw.milestone && raw.x != null && !Array.isArray(raw.x))) return { cat: raw.y ?? raw.name, start: raw.x, end: raw.x2, raw, i, done: raw.partialFill?.amount ?? raw.partialFill ?? raw.completed };
  if (Array.isArray(raw.y)) return { cat: raw.x, start: raw.y[0], end: raw.y[1], raw, i, done: raw.completed };
  if (Array.isArray(raw.x)) return { cat: raw.y, start: raw.x[0], end: raw.x[1], raw, i, done: raw.completed };
  if (Array.isArray(raw)) return raw.length >= 3 ? { cat: raw[0], start: raw[1], end: raw[2], raw, i } : { cat: (chart.data.labels ?? [])[i], start: raw[0], end: raw[1], raw, i };
  return { cat: raw.task ?? raw.name ?? raw.label ?? raw.category, start: raw.start ?? raw.from, end: raw.end ?? raw.to, raw, i, done: raw.completed?.amount ?? raw.completed };
}
const depsOf = (d) => (d == null || d === '' ? [] : (Array.isArray(d) ? d : [d]).map((x) => (x && typeof x === 'object' ? String(x.to ?? x.id) : String(x))));
// Gantt dependencies: an elbowed arrow from the end of each task a task waits for to its start
function drawLinks(painter, meta, chart) {
  const mine = meta.elements.filter((e) => !e.skip && e.parsed.deps?.length);
  if (!mine.length || meta.dataset.dependencies === false) return;
  const all = new Map();
  for (const m of chart.metas) if (m.controller === meta.controller && chart.isDatasetVisible(m.index)) for (const e of m.elements) if (!e.skip && e.parsed.id != null) all.set(e.parsed.id, e);
  const th = themeOf(chart), c = meta.dataset.dependencyColor ?? chart.resolved.plugins?.gantt?.dependencyColor ?? th.axis, act = (e) => chart.isActive(meta.index, e.index);
  const ends = (e) => (e.parsed.milestone ? { l: e.x - e.width * 0.42, r: e.x + e.width * 0.42 } : { l: Math.min(e.base, e.x), r: Math.max(e.base, e.x) });
  for (const to of mine) for (const id of to.parsed.deps) {
    const from = all.get(id); if (!from) continue;
    const x1 = ends(from).r, y1 = from.y, x2 = ends(to).l, y2 = to.y, hot = act(to) || chart.metas.some((m) => m.elements.includes(from) && chart.isActive(m.index, from.index));
    const st = { stroke: hot ? th.ink : c, width: hot ? 2 : 1.25, clip: chart.clip, join: 'round' };
    const d = x2 - x1 >= 14 ? `M${x1},${y1}H${(x1 + x2) / 2}V${y2}H${x2 - 5}` : `M${x1},${y1}H${x1 + 7}V${(y1 + y2) / 2}H${x2 - 12}V${y2}H${x2 - 5}`;
    painter.path(d, st);
    painter.path(`M${x2 - 6},${y2 - 4}L${x2},${y2}L${x2 - 6},${y2 + 4}Z`, { fill: st.stroke, clip: chart.clip });
  }
}
const timeline = {
  ...bar, name: 'Timeline chart', indexAxis: 'y', stack: false, solid: true, defaults: { interaction: { mode: 'nearest', intersect: true, axis: 'xy' } },
  // room for a milestone's diamond at either end
  limits(meta, axis) {
    const r = bar.limits(meta, axis);
    if (axis.id !== meta.vAxisID || !meta.parsed.some((p) => p.milestone) || !(r[1] > r[0])) return r;
    const pad = (r[1] - r[0]) * 0.03; return [r[0] - pad, r[1] + pad];
  },
  scales(meta, chart) {
    const spans = chart.metas.filter((m) => m.type === meta.type).flatMap((m) => spansOf(chart, m));
    const timey = spans.some((s) => looksTime(s.start) || looksTime(s.end)), given = chart.data.labels ?? [];
    const cats = given.length ? null : keysOf(spans.filter((s) => s.cat != null), 'cat');
    return { index: { type: 'category', offset: true, ...(cats ? { labels: cats.map(String) } : {}), grid: { offset: true } }, value: { type: timey ? 'time' : 'linear', beginAtZero: false } };
  },
  parse(chart, meta) {
    const ix = chart.scales[meta.iAxisID], vx = chart.scales[meta.vAxisID], time = vx?.type?.startsWith('time');
    const v = (x) => (time ? toTime(x) : num(x));
    return spansOf(chart, meta).map((s) => {
      const k = s.cat == null ? s.i : typeof s.cat === 'number' && !ix.labels.includes(String(s.cat)) ? s.cat : ix.labels.map(String).indexOf(String(s.cat));
      const a = v(s.start), b = v(s.end);
      return { index: k < 0 ? s.i : k, low: Math.min(a, b), value: Math.max(a, b), done: num(s.done), cat: s.cat, raw: s.raw, i: s.i, id: s.id == null ? null : String(s.id), deps: s.deps ?? [], milestone: !!s.milestone };
    });
  },
  update(chart, meta, mode) {
    bar.update(chart, meta, mode);
    const pal = paletteOf(chart, meta), byCat = meta.dataset.colorByPoint ?? meta.dataset.distributed;
    if (byCat && meta.dataset.backgroundColor == null) for (const e of meta.elements) { const c = pal[e.parsed.index % pal.length]; e.options = { ...e.options, backgroundColor: c, hoverBackgroundColor: shade(c, -0.12) }; }
    for (const e of meta.elements) if (opt(chart, meta, 'borderRadius', null, e.index) == null) e.options = { ...e.options, borderRadius: Math.min(4, e.width / 4) };
    // a milestone is a diamond as tall as the bar would be, at its moment
    for (const e of meta.elements) if (e.parsed?.milestone && !e.skip) { const r = e.width * 0.42; e.bounds = { l: e.x - r - 2, r: e.x + r + 2, t: e.y - r - 2, b: e.y + r + 2 }; e.tip = { x: e.x, y: e.y - r }; }
  },
  draw(painter, meta, chart) {
    drawLinks(painter, meta, chart);
    for (const e of meta.elements) {
      if (e.skip) continue;
      if (e.parsed.milestone) { const r = e.width * 0.42 * (e.grow ?? 1), c = e.options.backgroundColor, act = chart.isActive(meta.index, e.index); painter.path(`M${e.x},${e.y - r}L${e.x + r},${e.y}L${e.x},${e.y + r}L${e.x - r},${e.y}Z`, { fill: act ? e.options.hoverBackgroundColor : c, stroke: themeOf(chart).bg, width: 1, clip: chart.clip }); continue; }
      const o = e.options, active = chart.isActive(meta.index, e.index), l = Math.min(e.base, e.x), w = Math.abs(e.x - e.base), t = e.y - e.width / 2;
      painter.path(barPath(l, t, w, e.width, o.borderRadius), { fill: active ? o.hoverBackgroundColor : o.backgroundColor, clip: chart.clip });
      const done = e.parsed.done;
      if (Number.isFinite(done) && done > 0) painter.path(barPath(l, t, w * Math.min(1, done), e.width, o.borderRadius), { fill: shade(typeof o.backgroundColor === 'string' ? o.backgroundColor : '#3d7dd8', -0.25), clip: chart.clip, opacity: 0.85 });
    }
  },
  label(chart, meta, el) { return String(chart.scales[meta.iAxisID].labels[el.parsed.index] ?? el.parsed.cat ?? ''); },
  describe(chart, meta, fmt) {
    const vx = chart.scales[meta.vAxisID], f = (v) => (vx.type.startsWith('time') ? formatTime(v, 'MMM d, yyyy') : fmt(v)), ix = chart.scales[meta.iAxisID];
    return named(meta) + meta.parsed.filter((p) => Number.isFinite(p.value)).slice(0, 10).map((p) => `${ix.labels[p.index] ?? p.cat} from ${f(p.low)} to ${f(p.value)}`).join('; ');
  },
  format(chart, meta, el, fmt) {
    const vx = chart.scales[meta.vAxisID], p = el.parsed, f = (v) => (vx.type.startsWith('time') ? formatTime(v, vx.options.time?.tooltipFormat ?? 'MMM d, yyyy') : fmt(v));
    if (p.milestone) return `milestone ${f(p.value)}`;
    return `${f(p.low)} – ${f(p.value)}${Number.isFinite(p.done) ? ` (${Math.round(p.done * 100)}% done)` : ''}${p.deps?.length ? `, after ${p.deps.join(', ')}` : ''}`;
  },
  swatch(chart, meta, el) { return el.options?.backgroundColor; },
};

// ── errorBar, dumbbell, lollipop, bullet ─────────────────────────────────────────────────
const errorBar = {
  element: 'whisker', name: 'Error bars', colors: 'none', legend: 'none', parse: parseRanges, limits: rangeLimits, format: rangeFormat, describe: (c, m, f) => `error bars ${rangeDescribe(c, m, f)}`,
  update(chart, meta) {
    const vx = chart.scales[meta.vAxisID], ix = chart.scales[meta.iAxisID], horiz = meta.indexAxis === 'y', ds = meta.dataset;
    const link = ds.linkedTo != null ? chart.metas.find((m) => m !== meta && (m.index === ds.linkedTo || (m.dataset.id != null && m.dataset.id === ds.linkedTo))) : null;
    const slot = ix.type === 'category' || ix.type === 'timeseries' ? ix.bandSize : 24;
    meta.horiz = horiz;
    meta.elements = meta.parsed.map((p) => {
      const linked = link?.elements?.find((e) => e.index === p.i);
      const u = linked ? (horiz ? linked.y : linked.x) : ix.getPixelForValue(p.index, p.i), w = (linked?.width ?? slot * 0.5) * (ds.whiskerWidth ?? 0.4);
      const skip = !Number.isFinite(p.low), lo = skip ? NaN : vx.getPixelForValue(p.low), hi = skip ? NaN : vx.getPixelForValue(p.high);
      return { kind: 'whisker', datasetIndex: meta.index, index: p.i, x: u, width: w, low: lo, high: hi, skip, raw: p.raw, parsed: p, bounds: boxAround(horiz, u - w / 2 - 2, u + w / 2 + 2, lo, hi), tip: place(horiz)(u, horiz ? Math.max(lo, hi) : Math.min(lo, hi)) };
    });
  },
  initial(el) { const m = (el.low + el.high) / 2; return { ...el, low: m, high: m }; },
  draw(painter, meta, chart) {
    const P = place(meta.horiz);
    for (const e of meta.elements) {
      if (e.skip) continue;
      const c = chart.option(meta, 'borderColor', e.index) ?? chart.option(meta, 'color', e.index) ?? themeOf(chart).ink, w = opt(chart, meta, 'borderWidth', 1.5, e.index), st = { stroke: chart.isActive(meta.index, e.index) ? shade(c, 0.2) : c, width: w };
      const seg = (u0, v0, u1, v1) => { const a = P(u0, v0), b = P(u1, v1); painter.line(a.x, a.y, b.x, b.y, st); };
      seg(e.x, e.low, e.x, e.high); seg(e.x - e.width / 2, e.low, e.x + e.width / 2, e.low); seg(e.x - e.width / 2, e.high, e.x + e.width / 2, e.high);
    }
  },
  swatch(chart, meta) { return chart.option(meta, 'borderColor', 0) ?? themeOf(chart).ink; },
};
const dumbbell = {
  element: 'point', name: 'Dumbbell chart', solid: true, defaults: INDEX, parse: parseRanges, limits: rangeLimits, format: rangeFormat, describe: rangeDescribe,
  scales: () => ({ index: { offset: true } }),
  update(chart, meta) {
    const vx = chart.scales[meta.vAxisID], ix = chart.scales[meta.iAxisID], horiz = meta.indexAxis === 'y', r = opt(chart, meta, 'radius', 5);
    meta.horiz = horiz;
    meta.elements = meta.parsed.map((p) => {
      const skip = !Number.isFinite(p.low), u = ix.getPixelForValue(p.index, p.i), lo = skip ? NaN : vx.getPixelForValue(p.low), hi = skip ? NaN : vx.getPixelForValue(p.high);
      return { kind: 'point', datasetIndex: meta.index, index: p.i, u, low: lo, high: hi, x: place(horiz)(u, hi).x, y: place(horiz)(u, hi).y, radius: r, skip, raw: p.raw, parsed: p, bounds: boxAround(horiz, u - r - 2, u + r + 2, Math.min(lo, hi) - r, Math.max(lo, hi) + r), tip: place(horiz)(u, horiz ? Math.max(lo, hi) : Math.min(lo, hi)), center: place(horiz)(u, (lo + hi) / 2) };
    });
  },
  initial(el) { const m = (el.low + el.high) / 2; return { ...el, low: m, high: m }; },
  draw(painter, meta, chart) {
    const P = place(meta.horiz);
    for (const e of meta.elements) {
      if (e.skip) continue;
      const i = e.index, active = chart.isActive(meta.index, i), hiC = chart.fillOf(meta, i), loC = chart.option(meta, 'lowColor', i) ?? shade(hiC, 0.45);
      const a = P(e.u, e.low), b = P(e.u, e.high), r = active ? e.radius + 1.5 : e.radius;
      painter.line(a.x, a.y, b.x, b.y, { stroke: chart.option(meta, 'connectorColor', i) ?? themeOf(chart).axis, width: opt(chart, meta, 'connectorWidth', 2, i) });
      painter.circle(a.x, a.y, r, { fill: loC, stroke: themeOf(chart).bg, width: 1 });
      painter.circle(b.x, b.y, r, { fill: hiC, stroke: themeOf(chart).bg, width: 1 });
    }
  },
  swatch(chart, meta, el) { return chart.fillOf(meta, el.index); },
};
const lollipop = {
  element: 'point', name: 'Lollipop chart', solid: true, defaults: INDEX,
  scales: () => ({ index: { offset: true }, value: { beginAtZero: true } }),
  limits(meta, axis) { return axis.id === meta.iAxisID ? extentOf(meta.parsed.map((p) => p.index)) : extentOf(meta.parsed.map((p) => p.value).concat(0)); },
  update(chart, meta) {
    const vx = chart.scales[meta.vAxisID], ix = chart.scales[meta.iAxisID], horiz = meta.indexAxis === 'y', r = opt(chart, meta, 'radius', 6), base = vx.getBasePixel();
    meta.horiz = horiz;
    meta.elements = meta.parsed.map((p) => {
      const skip = !Number.isFinite(p.value), u = ix.getPixelForValue(p.index, p.i), v = skip ? base : vx.getPixelForValue(p.value), pos = place(horiz)(u, v);
      return { kind: 'point', datasetIndex: meta.index, index: p.i, x: pos.x, y: pos.y, u, base, radius: r, skip, raw: p.raw, parsed: p, options: chart.pointOptions(meta, p.i), bounds: boxAround(horiz, u - r - 2, u + r + 2, base, v + (v < base ? -r : r)), tip: pos, center: pos };
    });
  },
  initial(el, meta) { return meta.horiz ? { ...el, x: el.base } : { ...el, y: el.base }; },
  draw(painter, meta, chart) {
    for (const e of meta.elements) {
      if (e.skip) continue;
      const c = chart.fillOf(meta, e.index), b = place(meta.horiz)(e.u, e.base), active = chart.isActive(meta.index, e.index);
      painter.line(b.x, b.y, e.x, e.y, { stroke: chart.option(meta, 'connectorColor', e.index) ?? c, width: opt(chart, meta, 'connectorWidth', 2, e.index) });
      painter.circle(e.x, e.y, active ? e.radius + 1.5 : e.radius, { fill: c, stroke: themeOf(chart).bg, width: 1.5 });
    }
  },
  swatch(chart, meta, el) { return chart.fillOf(meta, el.index); },
};

const bullet = {
  element: 'bar', name: 'Bullet chart', solid: true, defaults: INDEX,
  parse(chart, meta) {
    const read = indexReader(chart, meta), labels = chart.data.labels ?? [], targets = meta.dataset.targets ?? [];
    return (meta.dataset.data ?? []).map((raw, i) => {
      const o = raw != null && typeof raw === 'object' && !Array.isArray(raw) ? raw : { y: raw };
      return { index: read(o.x ?? labels[i], i), value: num(o.y ?? o.value), target: num(o.target ?? at(targets, i)), ranges: o.ranges ?? o.bands ?? null, raw, i };
    });
  },
  scales: () => ({ index: { offset: true }, value: { beginAtZero: true } }),
  limits(meta, axis) {
    if (axis.id === meta.iAxisID) return extentOf(meta.parsed.map((p) => p.index));
    const bands = (p) => (p.ranges ?? meta.dataset.ranges ?? meta.dataset.bands ?? []).flatMap((b) => (typeof b === 'number' ? [b] : [b.from, b.to]));
    return extentOf(meta.parsed.flatMap((p) => [p.value, p.target, 0, ...bands(p)]));
  },
  update(chart, meta) {
    const vx = chart.scales[meta.vAxisID], horiz = meta.indexAxis === 'y', { width, centerOf } = bandOf(chart, meta, { bar: 0.9 }), base = vx.getBasePixel();
    meta.horiz = horiz;
    meta.elements = meta.parsed.map((p) => {
      const skip = !Number.isFinite(p.value), u = centerOf(p), v = skip ? base : vx.getPixelForValue(p.value), t = Number.isFinite(p.target) ? vx.getPixelForValue(p.target) : NaN;
      const bands = (p.ranges ?? meta.dataset.ranges ?? meta.dataset.bands ?? []).map((b, k, all) => (typeof b === 'number' ? { from: k ? all[k - 1] : vx.getBaseValue(), to: b } : b)).map((b) => ({ ...b, a: vx.getPixelForValue(b.from ?? vx.getBaseValue()), b: vx.getPixelForValue(b.to) }));
      const pos = place(horiz)(u, v), vs = [base, v, t, ...bands.flatMap((b) => [b.a, b.b])].filter(Number.isFinite);
      return { kind: 'bar', datasetIndex: meta.index, index: p.i, x: pos.x, y: pos.y, u, base, width, target: t, bands, horizontal: horiz, skip, raw: p.raw, parsed: p, bounds: boxAround(horiz, u - width / 2, u + width / 2, Math.min(...vs), Math.max(...vs)), tip: place(horiz)(u, horiz ? Math.max(v, Number.isFinite(t) ? t : v) : Math.min(v, Number.isFinite(t) ? t : v)), center: place(horiz)(u, v) };
    });
  },
  initial(el) { return el.horizontal ? { ...el, x: el.base } : { ...el, y: el.base }; },
  draw(painter, meta, chart) {
    const P = place(meta.horiz), grey = themeOf(chart).mode === 'dark' ? ['#3a4552', '#2e3742', '#252c35'] : ['#cfd5dc', '#e0e4e9', '#eef1f4'];
    const rect = (u0, u1, v0, v1, st) => { const a = P(u0, v0), b = P(u1, v1); painter.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y), st); };
    for (const e of meta.elements) {
      if (e.skip) continue;
      const hw = e.width / 2, c = chart.fillOf(meta, e.index), active = chart.isActive(meta.index, e.index);
      e.bands.forEach((b, k) => rect(e.u - hw, e.u + hw, b.a, b.b, { fill: b.color ?? grey[k % grey.length] }));
      const v = meta.horiz ? e.x : e.y;
      rect(e.u - hw * 0.4, e.u + hw * 0.4, e.base, v, { fill: active ? shade(c, -0.12) : c });
      if (Number.isFinite(e.target)) { const a = P(e.u - hw * 0.75, e.target), b = P(e.u + hw * 0.75, e.target); painter.line(a.x, a.y, b.x, b.y, { stroke: chart.option(meta, 'targetColor', e.index) ?? themeOf(chart).ink, width: opt(chart, meta, 'targetWidth', 3, e.index) }); }
    }
  },
  format(chart, meta, el, fmt) { const p = el.parsed; return `${fmt(p.value)}${Number.isFinite(p.target) ? ` (target ${fmt(p.target)})` : ''}`; },
  describe(chart, meta, fmt) { const name = nameOf(chart, meta); return named(meta) + meta.parsed.filter((p) => Number.isFinite(p.value)).map((p) => `${name(p)} ${fmt(p.value)}${Number.isFinite(p.target) ? ` against a target of ${fmt(p.target)}` : ''}`).join('; '); },
  swatch(chart, meta, el) { return chart.fillOf(meta, el.index); },
};

// ── gauge, solidgauge, radialBar ─────────────────────────────────────────────────────────
// the largest circle whose arc from a0 to a1 (0 at the top, clockwise) fits a box, and its centre
function fitArc(area, a0, a1, innerShare = 0) {
  const pts = [[0, 0]]; for (let a = a0; a <= a1 + 1e-9; a += (a1 - a0) / 48) pts.push([Math.sin(a), -Math.cos(a)]);
  for (const q of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, -Math.PI / 2, -Math.PI]) if (q >= a0 && q <= a1) pts.push([Math.sin(q), -Math.cos(q)]);
  void innerShare;
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  const R = Math.max(0, Math.min((area.right - area.left) / (w || 1), (area.bottom - area.top) / (h || 1)));
  return { R, cx: (area.left + area.right) / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * R, cy: (area.top + area.bottom) / 2 - ((Math.max(...ys) + Math.min(...ys)) / 2) * R };
}
const gaugeOpts = (chart, meta) => ({ min: opt(chart, meta, 'min', 0), max: opt(chart, meta, 'max', 100), a0: deg(opt(chart, meta, 'startAngle', -120)), a1: deg(opt(chart, meta, 'endAngle', 120)) });
function gaugeLike(solid) {
  return {
    element: 'arc', name: solid ? 'Solid gauge' : 'Gauge', axes: 'none', legend: 'none', colors: 'none',
    defaults: { aspectRatio: 1.6, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
    limits: () => [Infinity, -Infinity],
    update(chart, meta) {
      const g = gaugeOpts(chart, meta), first = chart.metas.find((m) => m.type === meta.type), fit = fitArc(chart.chartArea, g.a0, g.a1);
      const R = fit.R * 0.92, inner = pct(opt(chart, meta, 'innerRadius', solid ? '62%' : '0%'), R), t = (v) => Math.max(0, Math.min(1, (v - g.min) / ((g.max - g.min) || 1)));
      meta.gauge = { ...g, ...fit, R, inner, primary: first === meta };
      meta.elements = meta.parsed.slice(0, 1).map((p) => {
        const angle = g.a0 + (g.a1 - g.a0) * t(p.value), skip = !Number.isFinite(p.value);
        const color = chart.option(meta, 'backgroundColor', p.i) ?? (solid ? stopColor(meta.dataset.stops ?? chart.resolved.colorAxis?.stops, t(p.value), paletteOf(chart, meta)[0]) : themeOf(chart).ink);
        return { kind: 'arc', datasetIndex: meta.index, index: p.i, cx: fit.cx, cy: fit.cy, startAngle: g.a0, endAngle: solid ? angle : angle + 0.0001, innerRadius: solid ? inner : 0, outerRadius: R, angle, color, skip, raw: p.raw, parsed: p, options: { backgroundColor: color }, ...(solid ? {} : { hit: (x, y) => Math.hypot(x - fit.cx, y - fit.cy) < R * 0.95 }), center: { x: fit.cx, y: fit.cy }, tip: { x: fit.cx, y: fit.cy - R * 0.4 } };
      });
    },
    initial(el) { return { ...el, angle: el.startAngle, endAngle: el.startAngle + 0.0001 }; },
    draw(painter, meta, chart) {
      const G = meta.gauge, th = themeOf(chart), f = fontOf(chart), fmt = fmtOf(chart), ds = meta.dataset;
      if (G.primary) {
        const track = ds.track ?? {}, bands = ds.bands ?? ds.plotBands ?? [];
        if (solid || track.display !== false) painter.path(arcPath(G.cx, G.cy, solid ? G.inner : G.R * 0.96, G.R, G.a0, G.a1), { fill: track.backgroundColor ?? (solid ? th.grid : 'transparent'), stroke: solid ? null : th.axis, width: 1 });
        for (const b of bands) { const t = (v) => G.a0 + (G.a1 - G.a0) * Math.max(0, Math.min(1, (v - G.min) / ((G.max - G.min) || 1))); const th2 = pct(b.thickness ?? '12%', G.R); painter.path(arcPath(G.cx, G.cy, G.R - th2, G.R, t(b.from ?? G.min), t(b.to ?? G.max)), { fill: b.color ?? th.grid }); }
        if (!solid && ds.ticks !== false) {
          const step = ds.tickInterval ?? niceStep(G.max - G.min, 5), small = { ...f, size: Math.max(9, f.size - 1) };
          for (let v = G.min, k = 0; v <= G.max + 1e-9 && k < 100; v += step, k++) {
            const a = G.a0 + ((G.a1 - G.a0) * (v - G.min)) / ((G.max - G.min) || 1), s = Math.sin(a), c = -Math.cos(a);
            painter.line(G.cx + s * G.R * 0.86, G.cy + c * G.R * 0.86, G.cx + s * G.R * 0.96, G.cy + c * G.R * 0.96, { stroke: th.axis, width: 1.5 });
            painter.text(fmt(v), G.cx + s * G.R * 0.74, G.cy + c * G.R * 0.74, { fill: chart.resolved.color, font: small, align: 'center', baseline: 'middle' });
          }
        }
        if (solid) { const small = { ...f, size: Math.max(9, f.size - 1) }; const lo = { x: G.cx + Math.sin(G.a0) * (G.inner + G.R) / 2, y: G.cy - Math.cos(G.a0) * (G.inner + G.R) / 2 }, hi = { x: G.cx + Math.sin(G.a1) * (G.inner + G.R) / 2, y: G.cy - Math.cos(G.a1) * (G.inner + G.R) / 2 }; painter.text(fmt(G.min), lo.x, lo.y + f.size * 1.2, { fill: chart.resolved.color, font: small, align: 'center' }); painter.text(fmt(G.max), hi.x, hi.y + f.size * 1.2, { fill: chart.resolved.color, font: small, align: 'center' }); }
      }
      for (const e of meta.elements) {
        if (e.skip) continue;
        const active = chart.isActive(meta.index, e.index);
        if (solid) painter.path(arcPath(e.cx, e.cy, e.innerRadius, e.outerRadius, e.startAngle, Math.max(e.startAngle + 1e-4, e.endAngle)), { fill: active ? shade(e.color, -0.1) : e.color });
        else {
          const n = ds.needle ?? {}, len = pct(n.length ?? '88%', G.R), base = n.width ?? Math.max(3, G.R * 0.04), a = e.angle, s = Math.sin(a), c = -Math.cos(a);
          const tip = [e.cx + s * len, e.cy + c * len], l = [e.cx + c * base, e.cy - s * base], r = [e.cx - c * base, e.cy + s * base], tail = [e.cx - s * base * 2, e.cy - c * base * 2];
          painter.path(`M${r2(l[0])},${r2(l[1])}L${r2(tip[0])},${r2(tip[1])}L${r2(r[0])},${r2(r[1])}L${r2(tail[0])},${r2(tail[1])}Z`, { fill: n.color ?? e.color, stroke: n.color ?? e.color, width: 1, join: 'round' });
          painter.circle(e.cx, e.cy, base * 1.4, { fill: n.color ?? e.color });
        }
        if (G.primary && ds.valueLabel !== false) {
          const big = { ...f, size: Math.max(14, Math.round(G.R * (solid ? 0.28 : 0.18))), weight: '600' }, text = typeof ds.formatter === 'function' ? String(ds.formatter(e.parsed.value)) : fmt(e.parsed.value) + (ds.unit ?? '');
          painter.text(text, e.cx, solid ? e.cy - big.size * 0.1 : e.cy + G.R * 0.42, { fill: th.ink, font: big, align: 'center', baseline: 'middle' });
          if (ds.label) painter.text(String(ds.label), e.cx, (solid ? e.cy : e.cy + G.R * 0.42) + big.size * 0.85, { fill: chart.resolved.color, font: f, align: 'center', baseline: 'middle' });
        }
      }
    },
    format(chart, meta, el, fmt) { return fmt(el.parsed.value) + (meta.dataset.unit ?? ''); },
    swatch(chart, meta, el) { return el.color; },
    describe(chart, meta, fmt) { const g = gaugeOpts(chart, meta), v = meta.parsed[0]?.value; return `${meta.label ? meta.label + ': ' : ''}${Number.isFinite(v) ? fmt(v) : 'no value'}${meta.dataset.unit ?? ''} on a scale from ${fmt(g.min)} to ${fmt(g.max)}`; },
  };
}
function stopColor(stops, t, fallback) {
  if (!stops?.length) return fallback;
  const s = stops.map((q) => (Array.isArray(q) ? q : [q.offset, q.color]));
  if (t <= s[0][0]) return s[0][1];
  for (let k = 1; k < s.length; k++) if (t <= s[k][0]) return mix(s[k - 1][1], s[k][1], (t - s[k - 1][0]) / ((s[k][0] - s[k - 1][0]) || 1));
  return s.at(-1)[1];
}
const radialBar = {
  element: 'arc', name: 'Radial bar chart', axes: 'none', legend: 'points', colors: 'points',
  defaults: { aspectRatio: 1, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
  parse: pointsOf,
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a0 = deg(opt(chart, meta, 'startAngle', 0)), a1 = deg(opt(chart, meta, 'endAngle', 360)), max = opt(chart, meta, 'max', 100);
    const fit = fitArc(chart.chartArea, a0, Math.min(a1, a0 + TAU)), R = fit.R * 0.96, hollow = pct(opt(chart, meta, 'hollow', '35%'), R);
    const vis = meta.parsed.filter((p) => chart.getDataVisibility(p.i)), n = Math.max(1, vis.length), band = (R - hollow) / n, thick = band * opt(chart, meta, 'barWidth', 0.72);
    meta.radial = { a0, a1, R, hollow, cx: fit.cx, cy: fit.cy, max };
    meta.elements = meta.parsed.map((p) => {
      const k = vis.indexOf(p), skip = k < 0 || !Number.isFinite(p.value), rMid = R - band * (k + 0.5), t = Math.max(0, Math.min(1, p.value / (max || 1)));
      const c = chart.fillOf(meta, p.i);
      return { kind: 'arc', datasetIndex: meta.index, index: p.i, cx: fit.cx, cy: fit.cy, startAngle: a0, endAngle: a0 + (a1 - a0) * t, innerRadius: rMid - thick / 2, outerRadius: rMid + thick / 2, thick, color: c, skip, raw: p.raw, parsed: p, options: { backgroundColor: c } };
    });
  },
  initial(el) { return { ...el, endAngle: el.startAngle }; },
  draw(painter, meta, chart) {
    const G = meta.radial, th = themeOf(chart), cap = meta.dataset.lineCap ?? 'round', track = meta.dataset.track ?? {};
    for (const e of meta.elements) {
      if (e.skip) continue;
      const rMid = (e.innerRadius + e.outerRadius) / 2, active = chart.isActive(meta.index, e.index);
      if (track.display !== false) painter.path(arcLine(e.cx, e.cy, rMid, G.a0, G.a1), { stroke: track.background ?? th.grid, width: e.thick, cap: 'butt' });
      if (e.endAngle - e.startAngle > 1e-4) painter.path(arcLine(e.cx, e.cy, rMid, e.startAngle, e.endAngle), { stroke: active ? shade(e.color, -0.12) : e.color, width: e.thick, cap });
    }
    const vis = meta.elements.filter((e) => !e.skip), f = fontOf(chart), fmt = fmtOf(chart), act = vis.find((e) => chart.isActive(meta.index, e.index));
    const show = act ?? (vis.length === 1 ? vis[0] : null), total = meta.dataset.total;
    if (show || total) {
      const big = { ...f, size: Math.max(14, Math.round(G.hollow * 0.42)), weight: '600' };
      const value = show ? show.parsed.value : vis.reduce((s, e) => s + e.parsed.value, 0) / (vis.length || 1);
      const text = typeof meta.dataset.formatter === 'function' ? String(meta.dataset.formatter(value, { chart, index: show?.index })) : `${fmt(Math.round(value * 10) / 10)}${G.max === 100 ? '%' : ''}`;
      painter.text(text, G.cx, G.cy, { fill: th.ink, font: big, align: 'center', baseline: 'middle' });
      painter.text(show ? show.parsed.name : total?.label ?? 'Average', G.cx, G.cy + big.size * 0.9, { fill: chart.resolved.color, font: f, align: 'center', baseline: 'middle' });
    }
  },
  label(chart, meta, el) { return el.parsed?.name ?? ''; },
  format(chart, meta, el, fmt) { return `${fmt(el.parsed.value)}${opt(chart, meta, 'max', 100) === 100 ? '%' : ''}`; },
  swatch(chart, meta, el) { return el.color; },
};
// a circular arc as a line (stroked, so its ends can be round)
function arcLine(cx, cy, r, a0, a1) {
  const full = a1 - a0 >= TAU - 1e-6; if (full) a1 = a0 + TAU - 1e-3;
  const P = (a) => `${r2(cx + r * Math.sin(a))},${r2(cy - r * Math.cos(a))}`;
  return `M${P(a0)}A${r2(r)},${r2(r)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${P(a1)}`;
}

// ── sankey ───────────────────────────────────────────────────────────────────────────────
const sankey = {
  element: 'flow', name: 'Sankey diagram', axes: 'none', legend: 'none', colors: 'none',
  defaults: { aspectRatio: 1.8, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
  parse(chart, meta) { return (meta.dataset.data ?? []).map((raw, i) => { const o = Array.isArray(raw) ? { from: raw[0], to: raw[1], flow: raw[2] } : raw ?? {}; return { index: i, value: num(o.flow ?? o.weight ?? o.value), from: o.from, to: o.to, name: `${o.from} → ${o.to}`, raw, i }; }); },
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a = chart.chartArea, f = fontOf(chart), ds = meta.dataset, labelsOf = ds.labels ?? {};
    const widest = Math.max(0, ...meta.parsed.flatMap((p) => [p.from, p.to]).map((n) => chart.painter.measure(String(labelsOf[n] ?? n), f)));
    const L0 = a.left, W = Math.max(10, a.right - a.left - widest - 8);
    const lay = L.sankeyLayout(meta.parsed.map((p) => ({ from: p.from, to: p.to, flow: p.value })), { x: L0, y: a.top, w: W, h: a.bottom - a.top, nodeWidth: ds.nodeWidth ?? 12, nodePadding: ds.nodePadding ?? 10, order: ds.nodes });
    const pal = paletteOf(chart, meta), colors = ds.colors ?? {};
    const colorOf = (n) => colors[n.name] ?? (typeof ds.colorFrom === 'function' ? ds.colorFrom(n) : pal[n.k % pal.length]);
    meta.nodes = lay.nodes.map((n) => ({ ...n, color: colorOf(n), label: String(labelsOf[n.name] ?? n.name) }));
    const n0 = meta.parsed.length;
    const links = lay.links.map((l) => {
      const p = meta.parsed[l.i], c = meta.nodes[l.s].color, mx = (l.x0 + l.x1) / 2;
      const d = `M${r2(l.x0)},${r2(l.y0 - l.width / 2)}C${r2(mx)},${r2(l.y0 - l.width / 2)} ${r2(mx)},${r2(l.y1 - l.width / 2)} ${r2(l.x1)},${r2(l.y1 - l.width / 2)}L${r2(l.x1)},${r2(l.y1 + l.width / 2)}C${r2(mx)},${r2(l.y1 + l.width / 2)} ${r2(mx)},${r2(l.y0 + l.width / 2)} ${r2(l.x0)},${r2(l.y0 + l.width / 2)}Z`;
      // inside the band: at x the band's middle is on the curve (a cubic in t, with x(t) close to linear)
      const hit = (x, y) => { if (x < l.x0 || x > l.x1) return false; const t = (x - l.x0) / ((l.x1 - l.x0) || 1), s = t * t * (3 - 2 * t), yc = l.y0 + (l.y1 - l.y0) * s; return Math.abs(y - yc) <= Math.max(2, l.width / 2); };
      return { kind: 'flow', datasetIndex: meta.index, index: l.i, d, color: c, link: l, grow: 1, skip: false, raw: p.raw, parsed: p, hit, center: { x: mx, y: (l.y0 + l.y1) / 2 }, tip: { x: mx, y: (l.y0 + l.y1) / 2 - l.width / 2 } };
    });
    const nodes = meta.nodes.map((n, k) => ({ kind: 'node', datasetIndex: meta.index, index: n0 + k, node: n, color: n.color, grow: 1, skip: false, parsed: { index: n0 + k, value: n.value, name: n.label }, bounds: { l: n.x0, r: n.x1, t: n.y0, b: n.y1 }, center: { x: (n.x0 + n.x1) / 2, y: (n.y0 + n.y1) / 2 }, tip: { x: (n.x0 + n.x1) / 2, y: n.y0 } }));
    meta.elements = [...links, ...nodes];
  },
  initial(el) { return { ...el, grow: 0 }; },
  draw(painter, meta, chart) {
    const f = fontOf(chart), ds = meta.dataset, a = chart.chartArea;
    for (const e of meta.elements) {
      if (e.kind !== 'flow') continue;
      const active = chart.isActive(meta.index, e.index);
      painter.path(e.d, { fill: ds.colorMode === 'to' ? meta.nodes[e.link.t].color : e.color, opacity: (active ? 0.75 : ds.flowOpacity ?? 0.4) * (e.grow ?? 1) });
    }
    for (const e of meta.elements) {
      if (e.kind !== 'node') continue;
      const n = e.node, active = chart.isActive(meta.index, e.index), h = (n.y1 - n.y0) * (e.grow ?? 1);
      painter.rect(n.x0, n.y0 + (n.y1 - n.y0 - h) / 2, n.x1 - n.x0, Math.max(1, h), { fill: active ? shade(n.color, -0.15) : n.color, radius: 1 });
      const right = n.x1 + 6 + painter.measure(n.label, f) < a.right + 1;
      painter.text(n.label, right ? n.x1 + 6 : n.x0 - 6, (n.y0 + n.y1) / 2, { fill: chart.resolved.theme?.ink ?? chart.resolved.color, font: f, align: right ? 'left' : 'right', baseline: 'middle' });
    }
  },
  label(chart, meta, el) { return el.kind === 'node' ? el.node.label : `${meta.dataset.labels?.[el.parsed.from] ?? el.parsed.from} → ${meta.dataset.labels?.[el.parsed.to] ?? el.parsed.to}`; },
  format(chart, meta, el, fmt) { return fmt(el.kind === 'node' ? el.node.value : el.parsed.value); },
  swatch(chart, meta, el) { return el.color; },
  describe(chart, meta, fmt) {
    const ps = meta.parsed.filter((p) => Number.isFinite(p.value)).sort((a, b) => b.value - a.value);
    return `${meta.label ? meta.label + ': ' : ''}${ps.length} flows between ${meta.nodes?.length ?? 0} nodes; the largest ${ps.slice(0, 3).map((p) => `${p.from} to ${p.to} ${fmt(p.value)}`).join(', ')}`;
  },
};

// ── wordcloud ─────────────────────────────────────────────────────────────────────────────
const wordcloud = {
  element: 'word', name: 'Word cloud', axes: 'none', legend: 'none', colors: 'points',
  defaults: { aspectRatio: 1.8, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false } } },
  parse(chart, meta) {
    const labels = chart.data.labels ?? [];
    return (meta.dataset.data ?? []).map((raw, i) => { const o = raw != null && typeof raw === 'object' && !Array.isArray(raw) ? raw : Array.isArray(raw) ? { name: raw[0], weight: raw[1] } : { weight: raw }; return { index: i, value: num(o.weight ?? o.value ?? o.y ?? 1), name: String(o.text ?? o.name ?? o.word ?? o.label ?? o.x ?? labels[i] ?? ''), raw, i }; });
  },
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a = chart.chartArea, ds = meta.dataset, W = a.right - a.left, H = a.bottom - a.top, f = fontOf(chart, ds.font);
    const ps = meta.parsed.filter((p) => p.name && Number.isFinite(p.value) && chart.getDataVisibility(p.i)).sort((p, q) => q.value - p.value);
    const lo = Math.min(...ps.map((p) => p.value)), hi = Math.max(...ps.map((p) => p.value));
    const minS = ds.minFontSize ?? 10, rot = ds.rotations ?? (ds.rotation ? spread(ds.rotation) : [0]);
    let maxS = ds.maxFontSize ?? Math.max(minS + 4, Math.min(72, H / 4.5)), sized, placed;
    // smaller words until (nearly) all of them find room, unless the largest size was given
    for (let tries = 0; tries < 8; tries++) {
      sized = ps.map((p, k) => {
        const t = hi > lo ? (p.value - lo) / (hi - lo) : 1, size = minS + (maxS - minS) * (ds.scale === 'linear' ? t : Math.sqrt(t));
        const angle = rot[(p.i * 7 + k) % rot.length] ?? 0, tw = chart.painter.measure(p.name, { ...f, size, weight: ds.fontWeight ?? '600' }), th = size * 1.05;
        const vertical = Math.abs(angle) === 90;
        return { p, size, angle, w: vertical ? th : tw, h: vertical ? tw : th };
      });
      placed = L.cloudLayout(sized, { w: W, h: H, padding: ds.padding ?? 2, spiral: ds.spiral });
      if (ds.maxFontSize != null || placed.filter((b) => b.placed).length >= Math.ceil(ps.length * 0.95) || maxS <= minS + 2) break;
      maxS = Math.max(minS + 2, maxS * 0.82);
    }
    const pal = paletteOf(chart, meta);
    meta.elements = meta.parsed.map((p) => {
      const k = sized.findIndex((s) => s.p === p), s = sized[k], b = placed[k];
      if (!s || !b?.placed) return { kind: 'word', datasetIndex: meta.index, index: p.i, skip: true, raw: p.raw, parsed: p };
      const x = a.left + b.x, y = a.top + b.y, color = chart.option(meta, 'backgroundColor', p.i) ?? chart.option(meta, 'color', p.i) ?? pal[k % pal.length];
      return { kind: 'word', datasetIndex: meta.index, index: p.i, text: p.name, size: s.size, angle: s.angle, color, grow: 1, skip: false, raw: p.raw, parsed: p, bounds: { l: x, r: x + b.w, t: y, b: y + b.h }, center: { x: x + b.w / 2, y: y + b.h / 2 }, tip: { x: x + b.w / 2, y } };
    });
  },
  initial(el) { return { ...el, grow: 0 }; },
  draw(painter, meta, chart) {
    const f = fontOf(chart, meta.dataset.font);
    for (const e of meta.elements) {
      if (e.skip) continue;
      const active = chart.isActive(meta.index, e.index);
      painter.text(e.text, e.center.x, e.center.y, { fill: active ? shade(e.color, -0.25) : e.color, font: { ...f, size: e.size, weight: meta.dataset.fontWeight ?? '600' }, align: 'center', baseline: 'middle', rotate: e.angle || 0, opacity: e.grow ?? 1 });
    }
  },
  label(chart, meta, el) { return el.parsed?.name ?? ''; },
  format(chart, meta, el, fmt) { return fmt(el.parsed.value); },
  swatch(chart, meta, el) { return el.color; },
  describe(chart, meta) { return `${meta.label ? meta.label + ': ' : ''}the largest words ${meta.parsed.slice().sort((a, b) => b.value - a.value).slice(0, 5).map((p) => p.name).join(', ')}`; },
};
const spread = (r) => { const n = Math.max(1, r.orientations ?? 2), a = r.from ?? 0, b = r.to ?? 90; return Array.from({ length: n }, (_, k) => (n === 1 ? a : a + ((b - a) * k) / (n - 1))); };

// ── item: a count as that many dots, in rows of a half ring (a parliament) or a grid ─────────────
const item = {
  element: 'item', name: 'Item chart', axes: 'none', legend: 'points', colors: 'points',
  defaults: { aspectRatio: 1.8, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: true, position: 'bottom' } } },
  parse: pointsOf,
  limits: () => [Infinity, -Infinity],
  update(chart, meta) {
    const a = chart.chartArea, ds = meta.dataset, vis = meta.parsed.filter((p) => chart.getDataVisibility(p.i)), counts = vis.map((p) => Math.max(0, Math.round(p.value) || 0)), n = counts.reduce((s, c) => s + c, 0);
    const W = a.right - a.left, H = a.bottom - a.top, seats = [];
    let r;
    if ((ds.layout ?? 'parliament') === 'grid') {
      const cols = Math.max(1, Math.ceil(Math.sqrt((n * W) / Math.max(1, H)))), rows = Math.ceil(n / cols), cell = Math.min(W / cols, H / Math.max(1, rows));
      r = cell * 0.4;
      for (let k = 0; k < n; k++) seats.push({ x: a.left + (W - cell * cols) / 2 + cell * ((k % cols) + 0.5), y: a.top + (H - cell * rows) / 2 + cell * (Math.floor(k / cols) + 0.5) });
    } else {
      const s0 = opt(chart, meta, 'startAngle', -90), s1 = opt(chart, meta, 'endAngle', 90), lay = L.parliamentSeats(n, { rows: ds.rows, startAngle: s0, endAngle: s1, inner: ds.innerSize != null ? pct(ds.innerSize, 1) : 0.4 });
      // the seats on the straight edge stand out by their radius: keep them inside the box
      const fit = fitArc(a, deg(s0), deg(s1)), R = (fit.R * 0.98) / (1 + lay.r), cy = fit.cy - lay.r * R;
      r = lay.r * R;
      meta.seatCenter = { x: fit.cx, y: cy, R };
      for (const s of lay.seats) seats.push({ x: fit.cx + s.x * R, y: cy + s.y * R });
    }
    let k = 0;
    meta.elements = meta.parsed.map((p) => {
      const j = vis.indexOf(p), c = j < 0 ? 0 : counts[j], mine = seats.slice(k, k + c);
      k += c;
      if (!mine.length) return { kind: 'item', datasetIndex: meta.index, index: p.i, seats: [], skip: true, raw: p.raw, parsed: p };
      const xs = mine.map((s) => s.x), ys = mine.map((s) => s.y);
      return { kind: 'item', datasetIndex: meta.index, index: p.i, seats: mine, r, color: chart.fillOf(meta, p.i), grow: 1, skip: false, raw: p.raw, parsed: p, hit: (x, y) => mine.some((s) => Math.hypot(s.x - x, s.y - y) <= r + 1), bounds: { l: Math.min(...xs) - r, r: Math.max(...xs) + r, t: Math.min(...ys) - r, b: Math.max(...ys) + r }, center: { x: xs.reduce((s, v) => s + v, 0) / xs.length, y: ys.reduce((s, v) => s + v, 0) / ys.length }, tip: { x: xs.reduce((s, v) => s + v, 0) / xs.length, y: Math.min(...ys) - r } };
    });
  },
  initial(el) { return { ...el, grow: 0 }; },
  draw(painter, meta, chart) {
    for (const e of meta.elements) {
      if (e.skip) continue;
      const active = chart.isActive(meta.index, e.index), rr = e.r * (e.grow ?? 1) * (active ? 1.12 : 1), style = meta.dataset.marker ?? 'circle';
      for (const s of e.seats) painter.path(pointShape(style, s.x, s.y, rr), { fill: active ? shade(e.color, -0.12) : e.color });
    }
    const total = meta.parsed.reduce((s, p) => s + (chart.getDataVisibility(p.i) ? Math.round(p.value) || 0 : 0), 0);
    if ((meta.dataset.layout ?? 'parliament') !== 'grid' && meta.dataset.total !== false && total) {
      const first = meta.elements.find((e) => !e.skip), f = fontOf(chart), big = { ...f, size: Math.max(14, Math.round((first?.r ?? 6) * 3)), weight: '600' };
      const c = meta.seatCenter ?? { x: 0, y: 0, R: 0 }, inner = meta.dataset.innerSize != null ? pct(meta.dataset.innerSize, 1) : 0.4;
      painter.text(fmtOf(chart)(total), c.x, c.y - Math.min(big.size * 0.6, c.R * inner * 0.45), { fill: themeOf(chart).ink, font: big, align: 'center', baseline: 'middle' });
    }
  },
  label(chart, meta, el) { return el.parsed?.name ?? ''; },
  format(chart, meta, el, fmt) { return fmt(el.parsed.value); },
  swatch(chart, meta, el) { return el.color; },
};

// ── streamgraph: layers around a middle line ──────────────────────────────────────────────
const streamgraph = { ...lineLike, name: 'Streamgraph', alpha: 0.85, filled: true, scales: () => ({ value: { stacked: 'stream', display: false } }), datasetDefaults: { fill: 'stack', tension: 0.35, pointRadius: 0, pointHoverRadius: 3, borderWidth: 0.5 } };

// ── technical indicators: read the dataset they are linked to ───────────────────────────────────
// { type: 'sma', linkedTo: 0 | 'prices', period: 14 } (Highcharts: linkedTo and params: { period })
function sourceOf(chart, meta) {
  const ds = meta.dataset, to = ds.linkedTo;
  if (to != null) return chart.metas.find((m) => m !== meta && (m.index === to || (m.dataset.id != null && m.dataset.id === to) || (typeof to === 'string' && m.dataset.label === to)));
  for (let k = meta.index - 1; k >= 0; k--) if (!chart.metas[k].controller.derived) return chart.metas[k];
  return null;
}
const param = (meta, k, d) => meta.dataset.params?.[k] ?? meta.dataset[k] ?? d;
function indicator(id, compute, label) {
  return {
    ...lineLike, name: `${id.toUpperCase()} line`, derived: true, stack: false,
    datasetDefaults: { pointRadius: 0, pointHoverRadius: 3, borderWidth: 1.5, fill: false },
    parse(chart, meta) {
      const src = sourceOf(chart, meta);
      if (!meta.label) meta.label = label(meta);
      if (!src?.parsed) return [];
      const xs = src.parsed.map((p) => (Number.isFinite(p.close) ? p.close : p.value));
      const out = compute(xs, meta);
      return src.parsed.map((p, i) => ({ index: p.index, value: out[i], raw: { x: p.raw?.x, y: out[i] }, i }));
    },
  };
}
const smaT = indicator('sma', (x, m) => L.sma(x, param(m, 'period', 14)), (m) => `SMA (${param(m, 'period', 14)})`);
const emaT = indicator('ema', (x, m) => L.ema(x, param(m, 'period', 14)), (m) => `EMA (${param(m, 'period', 14)})`);
const wmaT = indicator('wma', (x, m) => L.wma(x, param(m, 'period', 14)), (m) => `WMA (${param(m, 'period', 14)})`);
const momentumT = indicator('momentum', (x, m) => L.momentum(x, param(m, 'period', 10)), (m) => `Momentum (${param(m, 'period', 10)})`);
const rsiT = {
  ...indicator('rsi', (x, m) => L.rsi(x, param(m, 'period', 14)), (m) => `RSI (${param(m, 'period', 14)})`),
  scales: () => ({ value: { min: 0, max: 100 } }),
  draw(painter, meta, chart) {
    const vx = chart.scales[meta.vAxisID], a = chart.chartArea, levels = meta.dataset.levels ?? [30, 70];
    if (levels) for (const v of levels) { const y = vx.getPixelForValue(v); painter.line(a.left, y, a.right, y, { stroke: themeOf(chart).axis, width: 1, dash: [4, 4] }); }
    lineLike.draw(painter, meta, chart);
  },
};
const bollingerT = {
  ...areaRange, name: 'Bollinger bands', derived: true, alpha: 0.15,
  parse(chart, meta) {
    const src = sourceOf(chart, meta), n = param(meta, 'period', 20), k = param(meta, 'standardDeviation', param(meta, 'k', 2));
    if (!meta.label) meta.label = `Bollinger (${n}, ${k})`;
    if (!src?.parsed) return [];
    const b = L.bollinger(src.parsed.map((p) => (Number.isFinite(p.close) ? p.close : p.value)), n, k);
    return src.parsed.map((p, i) => ({ index: p.index, low: b[i].low, high: b[i].high, mid: b[i].mid, value: b[i].mid, raw: { x: p.raw?.x }, i }));
  },
  lines(chart, meta, el, fmt) { const p = el.parsed; return [`upper ${fmt(p.high)}`, `middle ${fmt(p.mid)}`, `lower ${fmt(p.low)}`]; },
};
const macdT = {
  element: 'point', name: 'MACD', derived: true, stack: false, defaults: INDEX,
  datasetDefaults: { pointRadius: 0, pointHoverRadius: 3, borderWidth: 1.5 },
  parse(chart, meta) {
    const src = sourceOf(chart, meta), s = param(meta, 'shortPeriod', 12), l = param(meta, 'longPeriod', 26), g = param(meta, 'signalPeriod', 9);
    if (!meta.label) meta.label = `MACD (${s}, ${l}, ${g})`;
    if (!src?.parsed) return [];
    const m = L.macd(src.parsed.map((p) => (Number.isFinite(p.close) ? p.close : p.value)), s, l, g);
    return src.parsed.map((p, i) => ({ index: p.index, value: m[i].macd, signal: m[i].signal, histogram: m[i].histogram, raw: { x: p.raw?.x }, i }));
  },
  limits(meta, axis) { return axis.id === meta.iAxisID ? extentOf(meta.parsed.map((p) => p.index)) : extentOf(meta.parsed.flatMap((p) => [p.value, p.signal, p.histogram, 0])); },
  update(chart, meta) {
    const ix = chart.scales[meta.iAxisID], vx = chart.scales[meta.vAxisID], { width } = ix.type === 'category' || ix.type === 'timeseries' ? { width: ix.bandSize * 0.6 } : { width: 3 };
    meta.zero = vx.getPixelForValue(0);
    meta.elements = meta.parsed.map((p) => {
      const skip = !Number.isFinite(p.value), x = ix.getPixelForValue(p.index, p.i), V = (v) => (Number.isFinite(v) ? vx.getPixelForValue(v) : NaN);
      return { kind: 'point', datasetIndex: meta.index, index: p.i, x, y: V(p.value), sig: V(p.signal), hist: V(p.histogram), width, radius: chart.option(meta, 'pointRadius', p.i, 'radius'), skip, raw: p.raw, parsed: p, options: chart.pointOptions(meta, p.i) };
    });
  },
  initial(el, meta) { return { ...el, y: meta.zero, sig: meta.zero, hist: meta.zero }; },
  draw(painter, meta, chart) {
    const o = chart.lineOptions(meta), z = meta.zero, up = meta.dataset.upColor ?? FIN.up, down = meta.dataset.downColor ?? FIN.down;
    for (const e of meta.elements) if (Number.isFinite(e.hist)) painter.rect(e.x - e.width / 2, Math.min(z, e.hist), e.width, Math.abs(e.hist - z), { fill: withAlpha(e.hist <= z ? up : down, 0.55), clip: chart.clip });
    const pts = meta.elements.filter((e) => !e.skip);
    if (pts.length) painter.path(pathThrough(pts, o), { stroke: o.borderColor, width: o.borderWidth, clip: chart.clip });
    const sg = meta.elements.filter((e) => Number.isFinite(e.sig)).map((e) => ({ x: e.x, y: e.sig }));
    if (sg.length) painter.path(pathThrough(sg, o), { stroke: meta.dataset.signalColor ?? '#e0793a', width: o.borderWidth, clip: chart.clip });
    drawPoints(painter, meta, chart);
  },
  lines(chart, meta, el, fmt) { const p = el.parsed; return [`MACD ${fmt(p.value)}`, `signal ${fmt(p.signal)}`, `histogram ${fmt(p.histogram)}`]; },
  swatch(chart, meta) { return chart.lineOptions(meta).borderColor; },
};

/** The types added to Chart.js's eight (each also under the names Highcharts and ApexCharts give it). */
export const MORE_TYPES = {
  areaRange, arearange: areaRange, rangeArea: areaRange, areasplinerange: { ...areaRange, datasetDefaults: { ...areaRange.datasetDefaults, tension: 0.4 } },
  boxplot, boxPlot: boxplot, violin,
  candlestick: financial('candlestick'), hollowcandlestick: financial('hollow'), hollowCandlestick: financial('hollow'), heikinashi: financial('heikinashi'), ohlc: financial('ohlc'), hlc: financial('hlc'),
  heatmap, matrix: heatmap,
  treemap, sunburst,
  funnel: funnelLike('funnel'), pyramid: funnelLike('pyramid'),
  waterfall,
  timeline, xrange: timeline, rangeBar: timeline, gantt: timeline,
  errorBar, errorbar: errorBar, dumbbell, lollipop, bullet,
  gauge: gaugeLike(false), solidgauge: gaugeLike(true), radialBar,
  sankey, wordcloud, item, parliament: item, streamgraph,
  sma: smaT, ema: emaT, wma: wmaT, momentum: momentumT, rsi: rsiT, bollinger: bollingerT, bb: bollingerT, macd: macdT,
};
void parseColor;
