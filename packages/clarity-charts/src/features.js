// @clarity-js/charts — what Highcharts and ApexCharts add around a chart, as plugins with Chart.js's
// hooks: annotations and plot bands/lines, data labels, zoom, pan and a measuring ruler, a
// crosshair, charts that follow one another (a group), a navigator and range selector (as
// Highcharts Stock), a brush (as ApexCharts), a toolbar with export, drilldown, data grouping and
// a colour-axis legend. And the functions behind chart.sonify(), chart.toCSV(), saveView().

import { frame } from '@ozsarman/clarityjs/game-loop';
import { toTime, formatTime } from './axes.js';
import { formatNumber } from './format.js';
import { contrastOn, cssPaint, solidOf, withAlpha } from './fills.js';
import { centerOf, tipPoint } from './controllers.js';
import { colorScaleOf } from './types.js';
import { niceStep } from './scale.js';
import { groupPoints } from './layouts.js';
import { zoomMap, panMap } from './maps.js';
const geoOnly = (chart) => chart.metas.some((m) => m.controller.geo) && !Object.values(chart.scales).some((s) => s.axis !== 'r');

const themeOf = (chart) => chart.resolved?.theme ?? {};
const fontOf = (chart, own) => ({ ...chart.resolved.font, ...(own ?? {}) });
const lineOf = (f) => (f?.size ?? 12) * (f?.lineHeight ?? 1.2);
const fmt = (chart, v) => formatNumber(v, { locale: chart.resolved.locale });
const isDom = (chart) => typeof chart.surface?.addEventListener === 'function' && typeof document !== 'undefined';
const resolveFn = (v, ctx) => (typeof v === 'function' ? v(ctx) : v);
const horizontals = (chart) => Object.values(chart.scales).filter((s) => s.axis !== 'r' && s.isHorizontal());
const verticals = (chart) => Object.values(chart.scales).filter((s) => s.axis !== 'r' && !s.isHorizontal());
const scalesFor = (chart, mode) => [...(String(mode).includes('x') ? horizontals(chart) : []), ...(String(mode).includes('y') ? verticals(chart) : [])];
/** A value as an axis reads it (a label on a category axis, a date on a time axis). */
export function valueOn(ax, v) {
  if (v == null || !ax) return NaN;
  if (ax.type === 'category') return typeof v === 'string' ? ax.labels.indexOf(v) : Number(v);
  if (ax.type?.startsWith('time')) return toTime(v);
  return Number(v);
}
const pixel = (ax, v) => ax.getPixelForValue(valueOn(ax, v));
/** How a value on an axis is written (a tick's way). */
function valueText(ax, v) {
  if (!ax || !Number.isFinite(v)) return '';
  if (ax.type === 'category') return String(ax.labels[Math.round(v)] ?? '');
  if (ax.type?.startsWith('time')) return formatTime(v, ax.options.time?.tooltipFormat ?? (ax.max - ax.min < 2 * 864e5 ? 'MMM d, HH:mm' : 'MMM d, yyyy'));
  return formatNumber(v, { locale: ax.chart.resolved.locale, decimals: Math.abs(ax.max - ax.min) < 10 ? 2 : Math.abs(ax.max - ax.min) < 1000 ? 1 : 0 });
}
// a word or two on a box (labels of annotations, crosshair values, data labels)
function tag(p, lines, x, y, { fill = '#666', bg = null, font, padding = 4, align = 'center', baseline = 'middle', radius = 3, border = null, opacity = 1 } = {}) {
  const ls = [].concat(lines).map(String), lh = lineOf(font), w = Math.max(...ls.map((l) => p.measure(l, font))) + padding * 2, h = ls.length * lh + padding * 2;
  const x0 = align === 'left' || align === 'start' ? x : align === 'right' || align === 'end' ? x - w : x - w / 2, y0 = baseline === 'top' ? y : baseline === 'bottom' ? y - h : y - h / 2;
  if (bg) p.rect(x0, y0, w, h, { fill: bg, radius, stroke: border, width: border ? 1 : 0, opacity });
  ls.forEach((l, k) => p.text(l, x0 + w / 2, y0 + padding + lh * (k + 0.5), { fill, font, align: 'center', baseline: 'middle', opacity }));
  return { l: x0, r: x0 + w, t: y0, b: y0 + h };
}
function controls(chart) {
  if (!isDom(chart)) return null;
  if (chart._controls?.isConnected || (chart._controls && chart._controls.parentNode === chart.container)) return chart._controls;
  const el = document.createElement('div');
  el.className = 'clarity-chart-controls';
  Object.assign(el.style, { position: 'absolute', top: '4px', right: '4px', display: 'flex', gap: '4px', zIndex: '2', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' });
  chart.container.appendChild(el);
  chart._controls = el;
  return el;
}
function button(chart, text, label, onClick, { pressed } = {}) {
  const c = themeOf(chart).control ?? {}, b = document.createElement('button');
  b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', label); b.title = label;
  if (pressed != null) b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  Object.assign(b.style, { font: `12px/1 ${chart.resolved.font.family}`, minWidth: '26px', height: '24px', padding: '0 6px', borderRadius: '5px', border: `1px solid ${c.border ?? 'rgba(0,0,0,0.15)'}`, background: pressed ? c.active ?? '#3d7dd8' : c.background ?? '#fff', color: pressed ? '#fff' : c.color ?? '#1b2430', cursor: 'pointer' });
  b.addEventListener('click', (e) => { e.stopPropagation(); onClick(e); });
  return b;
}

// ── annotations, plot bands and plot lines ─────────────────────────────────────────────────
function annotationsOf(chart, o) {
  const list = Array.isArray(o.annotations) ? o.annotations.map((a, k) => ({ id: a.id ?? String(k), ...a })) : Object.entries(o.annotations ?? {}).map(([id, a]) => ({ id, ...a }));
  // Highcharts's plotBands and plotLines, written on an axis
  for (const ax of Object.values(chart.scales)) {
    if (ax.axis === 'r') continue;
    const h = ax.isHorizontal(), min = h ? 'xMin' : 'yMin', max = h ? 'xMax' : 'yMax', sid = h ? 'xScaleID' : 'yScaleID';
    for (const b of ax.options.plotBands ?? []) list.push({ type: 'box', drawTime: 'beforeDatasetsDraw', [min]: b.from, [max]: b.to, [sid]: ax.id, backgroundColor: b.color ?? withAlpha('#3d7dd8', 0.08), borderWidth: b.borderWidth ?? 0, borderColor: b.borderColor, label: b.label ? { display: true, content: b.label.text ?? b.label.content, position: b.label.align === 'right' ? 'end' : b.label.align === 'center' ? 'center' : 'start', color: b.label.style?.color ?? b.label.color, backgroundColor: null } : undefined });
    for (const l of ax.options.plotLines ?? []) list.push({ type: 'line', drawTime: 'afterDatasetsDraw', scaleID: ax.id, value: l.value, borderColor: l.color ?? themeOf(chart).axis, borderWidth: l.width ?? 1, borderDash: l.dash ?? dashOf(l.dashStyle), label: l.label ? { display: true, content: l.label.text ?? l.label.content, position: l.label.align === 'right' ? 'end' : l.label.align === 'center' ? 'center' : 'start', color: l.label.style?.color ?? l.label.color } : undefined });
  }
  return list.filter((a) => resolveFn(a.display, { chart }) !== false);
}
const dashOf = (s) => ({ Dash: [8, 6], ShortDash: [6, 2], Dot: [1, 3], ShortDot: [2, 2], DashDot: [8, 3, 1, 3], LongDash: [16, 6] })[s] ?? [];
function drawAnnotation(chart, a) {
  const p = chart.painter, area = chart.chartArea, th = themeOf(chart), xs = chart.scales[a.xScaleID ?? 'x'], ys = chart.scales[a.yScaleID ?? 'y'];
  const st = { stroke: a.borderColor ?? th.axis, width: a.borderWidth ?? (a.type === 'box' ? 0 : 1.5), dash: a.borderDash, clip: a.clip === false ? null : chart.clip };
  const f = fontOf(chart, a.label?.font), lab = a.label;
  const say = (x, y, align, baseline) => { if (lab && lab.display !== false && (lab.content ?? lab.text) != null) return tag(p, lab.content ?? lab.text, x + (lab.xAdjust ?? 0), y + (lab.yAdjust ?? 0), { fill: lab.color ?? (lab.backgroundColor === null ? th.ink : '#fff'), bg: lab.backgroundColor === null ? null : lab.backgroundColor ?? solidOf(a.borderColor) ?? 'rgba(20,32,43,0.8)', font: f, padding: lab.padding ?? 4, align, baseline, radius: lab.borderRadius ?? 3 }); return null; };
  let box = null;
  if (a.type === 'line') {
    let x0, y0, x1, y1;
    const sc = a.scaleID ? chart.scales[a.scaleID] : null;
    if (sc) { const v0 = pixel(sc, a.value), v1 = a.endValue != null ? pixel(sc, a.endValue) : v0; if (sc.isHorizontal()) { x0 = v0; x1 = v1; y0 = area.bottom; y1 = area.top; } else { y0 = v0; y1 = v1; x0 = area.left; x1 = area.right; } }
    else { x0 = a.xMin != null ? pixel(xs, a.xMin) : area.left; x1 = a.xMax != null ? pixel(xs, a.xMax) : area.right; y0 = a.yMin != null ? pixel(ys, a.yMin) : area.bottom; y1 = a.yMax != null ? pixel(ys, a.yMax) : area.top; }
    if (![x0, y0, x1, y1].every(Number.isFinite)) return null;
    p.line(x0, y0, x1, y1, st);
    const pos = lab?.position ?? 'center', t = pos === 'start' ? 0.06 : pos === 'end' ? 0.94 : 0.5;
    const vertical = Math.abs(x1 - x0) < 1;
    say(x0 + (x1 - x0) * (vertical ? 0 : t), y0 + (y1 - y0) * (vertical ? 1 - t : 0) + (vertical ? 0 : -2), vertical ? 'center' : pos === 'start' ? 'left' : pos === 'end' ? 'right' : 'center', vertical ? 'middle' : 'bottom');
    box = { l: Math.min(x0, x1) - 3, r: Math.max(x0, x1) + 3, t: Math.min(y0, y1) - 3, b: Math.max(y0, y1) + 3 };
  } else if (a.type === 'box' || a.type === 'ellipse') {
    const l = a.xMin != null ? pixel(xs, a.xMin) - (xs?.type === 'category' && xs.offset ? xs.bandSize / 2 : 0) : area.left, r = a.xMax != null ? pixel(xs, a.xMax) + (xs?.type === 'category' && xs.offset ? xs.bandSize / 2 : 0) : area.right;
    const t = a.yMax != null ? pixel(ys, a.yMax) : area.top, b = a.yMin != null ? pixel(ys, a.yMin) : area.bottom;
    if (![l, r, t, b].every(Number.isFinite)) return null;
    const x = Math.max(area.left, Math.min(l, r)), w = Math.min(area.right, Math.max(l, r)) - x, y = Math.max(area.top, Math.min(t, b)), h = Math.min(area.bottom, Math.max(t, b)) - y;
    const sty = { fill: a.backgroundColor ?? withAlpha('#3d7dd8', 0.1), stroke: (a.borderWidth ?? 0) > 0 ? a.borderColor ?? th.axis : null, width: a.borderWidth ?? 0, dash: a.borderDash };
    if (a.type === 'ellipse') p.path(`M${x},${y + h / 2}a${w / 2},${h / 2} 0 1,0 ${w},0a${w / 2},${h / 2} 0 1,0 ${-w},0Z`, sty);
    else p.rect(x, y, w, h, { ...sty, radius: a.borderRadius ?? 0 });
    const pos = lab?.position ?? 'start';
    say(pos === 'end' ? x + w - 4 : pos === 'center' ? x + w / 2 : x + 4, y + 4, pos === 'end' ? 'right' : pos === 'center' ? 'center' : 'left', 'top');
    box = { l: x, r: x + w, t: y, b: y + h };
  } else if (a.type === 'point' || a.type === 'label' || a.type === 'polygon') {
    const x = a.xValue != null ? pixel(xs, a.xValue) : (area.left + area.right) / 2, y = a.yValue != null ? pixel(ys, a.yValue) : (area.top + area.bottom) / 2;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (a.type === 'label') {
      return tag(p, a.content ?? a.text ?? '', x + (a.xAdjust ?? 0), y + (a.yAdjust ?? 0), { fill: a.color ?? th.ink, bg: a.backgroundColor ?? null, font: fontOf(chart, a.font), padding: a.padding ?? 4, align: a.textAlign ?? 'center', baseline: a.position === 'top' ? 'bottom' : a.position === 'bottom' ? 'top' : 'middle', border: a.borderColor });
    }
    const r = a.radius ?? 5, sides = a.type === 'polygon' ? a.sides ?? 3 : 0;
    if (sides) { const rot = ((a.rotation ?? 0) * Math.PI) / 180; p.path('M' + Array.from({ length: sides }, (_, k) => { const ang = rot + (k * 2 * Math.PI) / sides; return `${(x + Math.sin(ang) * r).toFixed(2)},${(y - Math.cos(ang) * r).toFixed(2)}`; }).join('L') + 'Z', { fill: a.backgroundColor ?? '#3d7dd8', stroke: a.borderColor ?? th.bg, width: a.borderWidth ?? 1 }); }
    else p.circle(x, y, r, { fill: a.backgroundColor ?? '#3d7dd8', stroke: a.borderColor ?? th.bg, width: a.borderWidth ?? 1.5 });
    say(x, y - r - 4, 'center', 'bottom');
    box = { l: x - r, r: x + r, t: y - r, b: y + r };
  }
  return box;
}
const annotation = {
  id: 'annotation',
  defaults: { annotations: {}, drawTime: 'afterDatasetsDraw' },
  _draw(chart, o, when) {
    const list = annotationsOf(chart, o).filter((a) => (a.drawTime ?? o.drawTime) === when);
    if (!list.length) return;
    chart.painter.layer(when === 'beforeDatasetsDraw' ? 'fill' : when === 'beforeDraw' ? 'background' : when === 'afterDraw' ? 'over' : 'datasets');
    if (!chart.clip && when === 'beforeDraw') { const a = chart.chartArea; chart.clip = chart.painter.clipRect(a.left, a.top, a.right - a.left, a.bottom - a.top); }
    for (const a of list) { const b = drawAnnotation(chart, a); if (b) (chart._annotationHits ??= []).push({ a, b }); }
  },
  beforeDraw(chart, _a, o) { chart._annotationHits = []; this._draw(chart, o, 'beforeDraw'); },
  beforeDatasetsDraw(chart, _a, o) { this._draw(chart, o, 'beforeDatasetsDraw'); },
  afterDatasetsDraw(chart, _a, o) { this._draw(chart, o, 'afterDatasetsDraw'); },
  afterDraw(chart, _a, o) { this._draw(chart, o, 'afterDraw'); },
  afterEvent(chart, { event }) {
    if (event.type !== 'click' && event.type !== 'mousemove') return;
    for (const { a, b } of chart._annotationHits ?? []) if (event.x >= b.l && event.x <= b.r && event.y >= b.t && event.y <= b.b) { if (event.type === 'click') a.click?.({ chart, element: a }, event); else a.enter?.({ chart, element: a }, event); }
  },
};

// ── data labels (as chartjs-plugin-datalabels, Highcharts's and ApexCharts's dataLabels) ────────
const OWN_LABELS = new Set(['treemap', 'sunburst', 'funnel', 'pyramid', 'sankey', 'wordcloud', 'gauge', 'solidgauge', 'radialBar', 'item', 'parliament']);
function anchorOf(e, anchor) {
  if (e.kind === 'bar' && e.base != null) {
    const end = { x: e.x, y: e.y }, start = e.horizontal ? { x: e.base, y: e.y } : { x: e.x, y: e.base };
    return anchor === 'end' ? end : anchor === 'start' ? start : { x: (end.x + start.x) / 2, y: (end.y + start.y) / 2 };
  }
  if (e.kind === 'arc') { const mid = (e.startAngle + e.endAngle) / 2, rr = anchor === 'end' ? e.outerRadius : anchor === 'start' ? e.innerRadius : (e.innerRadius + e.outerRadius) / 2; return { x: e.cx + Math.sin(mid) * rr, y: e.cy - Math.cos(mid) * rr, angle: mid }; }
  if (e.bounds && e.kind !== 'point') { const b = e.bounds; return anchor === 'end' ? { x: (b.l + b.r) / 2, y: b.t } : anchor === 'start' ? { x: (b.l + b.r) / 2, y: b.b } : centerOf(e); }
  return { x: e.x, y: e.y };
}
function alignVector(e, align, a) {
  if (typeof align === 'number') { const r = (align * Math.PI) / 180; return [Math.cos(r), Math.sin(r)]; }
  if (align === 'top') return [0, -1]; if (align === 'bottom') return [0, 1]; if (align === 'left') return [-1, 0]; if (align === 'right') return [1, 0];
  if (align === 'center') return [0, 0];
  if (e.kind === 'arc' && a.angle != null) { const s = align === 'start' ? -1 : 1; return [Math.sin(a.angle) * s, -Math.cos(a.angle) * s]; }
  if (e.kind === 'bar' && e.base != null) { const dir = e.horizontal ? Math.sign(e.x - e.base) || 1 : Math.sign(e.y - e.base) || -1, s = align === 'start' ? -1 : 1; return e.horizontal ? [dir * s, 0] : [0, dir * s]; }
  return align === 'start' ? [0, 1] : [0, -1];
}
const datalabels = {
  id: 'datalabels',
  defaults: { display: false, anchor: 'center', align: 'center', offset: 4, color: 'auto', font: {}, formatter: null, backgroundColor: null, borderRadius: 3, padding: 2, rotation: 0, opacity: 1, clamp: false },
  afterDatasetsDraw(chart, _a, base) {
    const p = chart.painter, kept = [];
    p.layer('datasets');
    for (const m of chart.getSortedVisibleDatasetMetas()) {
      if (OWN_LABELS.has(m.type)) continue;
      const o = { ...base, ...(m.dataset.datalabels ?? {}) };
      if (!o.display && !m.dataset.datalabels?.display) continue;
      const f = fontOf(chart, { size: 11, weight: '600', ...o.font });
      for (const e of m.drawn ?? m.elements) {
        if (e.skip) continue;
        const ctx = { chart, dataset: m.dataset, datasetIndex: m.index, dataIndex: e.index, active: chart.isActive(m.index, e.index), percent: m.shares?.[e.index] ?? (e.share != null ? e.share * 100 : undefined), raw: e.raw, parsed: e.parsed };
        const show = resolveFn(o.display, ctx);
        if (show === false) continue;
        const value = e.parsed?.value;
        let text = typeof o.formatter === 'function' ? o.formatter(value, ctx) : m.controller.text ? m.controller.text(chart, m, e, (v) => fmt(chart, v)) : m.shares ? `${Math.round(m.shares[e.index])}%` : e.kind === 'arc' && e.share != null && o.percent ? `${Math.round(e.share * 100)}%` : Number.isFinite(value) ? fmt(chart, value) : '';
        if (text == null || text === '' || (Array.isArray(text) && !text.length)) continue;
        const anchor = resolveFn(o.anchor, ctx), align = resolveFn(o.align, ctx), a = anchorOf(e, anchor), [vx, vy] = alignVector(e, align, a), off = align === 'center' ? 0 : resolveFn(o.offset, ctx) ?? 4;
        const lines = [].concat(text).map(String), w = Math.max(...lines.map((l) => p.measure(l, f))) + o.padding * 2, h = lines.length * lineOf(f) + o.padding * 2;
        let x = a.x + vx * (off + w / 2), y = a.y + vy * (off + h / 2);
        if (o.clamp) { const ar = chart.chartArea; x = Math.max(ar.left + w / 2, Math.min(ar.right - w / 2, x)); y = Math.max(ar.top + h / 2, Math.min(ar.bottom - h / 2, y)); }
        const box = { l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 };
        if (show === 'auto' && kept.some((k) => box.l < k.r && box.r > k.l && box.t < k.b && box.b > k.t)) continue;
        kept.push(box);
        const inside = align === 'center' && e.kind !== 'point', fillUnder = e.kind === 'arc' ? e.options?.backgroundColor : e.kind === 'bar' ? e.options?.backgroundColor : e.color;
        const colour = resolveFn(o.color, ctx);
        const fill = colour && colour !== 'auto' ? colour : o.backgroundColor ? contrastOn(resolveFn(o.backgroundColor, ctx)) : inside && fillUnder ? contrastOn(fillUnder) : themeOf(chart).ink;
        tag(p, lines, x, y, { fill, bg: resolveFn(o.backgroundColor, ctx), font: f, padding: o.padding, radius: o.borderRadius, opacity: o.opacity });
      }
    }
  },
};

// ── zoom, pan and the measuring ruler ─────────────────────────────────────────────────────────
function limitOf(chart, ax) { const l = chart.resolved.plugins?.zoom?.limits ?? {}; return l[ax.id] ?? l[ax.axis] ?? {}; }
function clampView(chart, ax, min, max) {
  const lim = limitOf(chart, ax), lo = lim.min === 'original' ? ax.dataMin : lim.min, hi = lim.max === 'original' ? ax.dataMax : lim.max;
  let span = max - min;
  if (lim.minRange && span < lim.minRange) { const c = (min + max) / 2; min = c - lim.minRange / 2; max = c + lim.minRange / 2; span = lim.minRange; }
  if (lo != null && min < lo) { min = lo; max = Math.max(max, lo + span); }
  if (hi != null && max > hi) { max = hi; min = Math.min(min, hi - span); if (lo != null) min = Math.max(lo, min); }
  if (ax.type === 'category') { min = Math.max(0, Math.round(min)); max = Math.min(ax.labels.length - 1, Math.round(max)); if (max <= min) max = Math.min(ax.labels.length - 1, min + 1); }
  return [min, max];
}
function applyView(chart, views, how = 'zoom') {
  chart._view ??= {};
  for (const [id, [min, max]] of views) chart._view[id] = { min, max };
  chart.update('none');
  chart.notify('viewChanged', { how });
  const o = chart.resolved.plugins?.zoom ?? {};
  (how === 'pan' ? o.pan?.onPan : o.zoom?.onZoom)?.({ chart });
  // charts in the same group follow along the x axis
  const g = groupOf(chart);
  if (g && o.sync !== false && !chart._following) for (const c of others(chart, g)) {
    const x = views.find(([id]) => chart.scales[id]?.isHorizontal());
    if (!x || !c.scales.x) continue;
    c._following = true; try { c._view = { ...(c._view ?? {}), x: { min: x[1][0], max: x[1][1] } }; c.update('none'); c.notify('viewChanged', { how }); } finally { c._following = false; }
  }
}
/** chart.zoom(): a number (> 1 nearer) for the axes of `mode`, { x: 1.5, y: 1 }, or { x: [min, max] }; about `focal` (pixels) or the middle. */
export function zoomBy(chart, amount, mode, focal) {
  if (geoOnly(chart)) { const k = typeof amount === 'number' ? amount : Number(amount?.k ?? amount?.x ?? 1); if (k > 0) { zoomMap(chart, k, focal); chart.notify('viewChanged', { how: 'zoom' }); } return; }
  const o = chart.resolved?.plugins?.zoom ?? {};
  mode = mode ?? o.zoom?.mode ?? 'xy';
  const views = [];
  for (const ax of scalesFor(chart, mode)) {
    let want = typeof amount === 'number' ? amount : amount?.[ax.id] ?? amount?.[ax.axis];
    if (want == null) continue;
    if (Array.isArray(want)) { views.push([ax.id, clampView(chart, ax, valueOn(ax, want[0]), valueOn(ax, want[1]))]); continue; }
    want = Number(want); if (!(want > 0)) continue;
    const h = ax.isHorizontal(), fp = focal ? (h ? focal.x : focal.y) : (h ? (ax.left + ax.right) / 2 : (ax.top + ax.bottom) / 2);
    const c = ax.getValueForPixel(fp), min = ax.min, max = ax.max;
    views.push([ax.id, clampView(chart, ax, c - (c - min) / want, c + (max - c) / want)]);
  }
  if (views.length) applyView(chart, views, 'zoom');
}
/** chart.pan(): move the view by pixels, { x: -40, y: 0 }. */
export function panBy(chart, delta, mode) {
  if (geoOnly(chart)) { const d = typeof delta === 'number' ? { x: delta, y: delta } : delta ?? {}; panMap(chart, d.x ?? 0, d.y ?? 0); chart.notify('viewChanged', { how: 'pan' }); return; }
  const o = chart.resolved?.plugins?.zoom ?? {};
  mode = mode ?? o.pan?.mode ?? 'xy';
  const d = typeof delta === 'number' ? { x: delta, y: delta } : delta ?? {}, views = [];
  for (const ax of scalesFor(chart, mode)) {
    const px = ax.isHorizontal() ? d.x ?? 0 : d.y ?? 0;
    if (!px) continue;
    const p0 = ax.isHorizontal() ? ax.left : ax.bottom;
    let dv = ax.getValueForPixel(p0) - ax.getValueForPixel(p0 + px);
    if (ax.type === 'category') { chart._panRest = (chart._panRest ?? 0) + (dv = (px / -(ax.bandSize || 1)) * (ax.isHorizontal() ? 1 : -1)); dv = Math.trunc(chart._panRest); chart._panRest -= dv; if (!dv) continue; }
    const span = ax.max - ax.min, [a] = clampView(chart, ax, ax.min + dv, ax.max + dv);
    views.push([ax.id, ax.type === 'category' ? clampView(chart, ax, a, a + span) : [a, a + span]]);
  }
  if (views.length) applyView(chart, views, 'pan');
}
const modOk = (e, key) => !key || !!e[key + 'Key'];
const zoom = {
  id: 'zoom',
  defaults: { zoom: { wheel: { enabled: false, speed: 0.1, modifierKey: null }, drag: { enabled: false, borderWidth: 1, threshold: 4, modifierKey: null }, pinch: { enabled: false }, mode: 'x' }, pan: { enabled: false, mode: 'x', modifierKey: null, threshold: 4 }, limits: {}, sync: true },
  afterInit(chart) {
    if (!isDom(chart)) return;
    const s = chart.surface, o = () => chart.resolved?.plugins?.zoom ?? {}, me = () => chart.resolved?.plugins?.measure ?? {};
    const touches = new Map();
    let drag = null;
    const pos = (e) => chart._pos(e);
    s.addEventListener('wheel', (e) => {
      const w = o().zoom?.wheel; if (!w?.enabled || !modOk(e, w.modifierKey)) return;
      const p = pos(e); if (!chart.isPointInArea(p)) return;
      e.preventDefault();
      zoomBy(chart, e.deltaY < 0 ? 1 + (w.speed ?? 0.1) : 1 / (1 + (w.speed ?? 0.1)), o().zoom?.mode, p);
      o().zoom?.onZoomComplete?.({ chart });
    }, { passive: false });
    s.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button !== 0) return;
      const p = pos(e); if (!chart.isPointInArea(p)) return;
      touches.set(e.pointerId, p);
      if (touches.size === 2 && o().zoom?.pinch?.enabled) { const [a, b] = [...touches.values()]; drag = { kind: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
      const pan = o().pan ?? {}, dz = o().zoom?.drag ?? {}, m = me();
      if (m.enabled && modOk(e, m.modifierKey ?? 'shift')) drag = { kind: 'measure', x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      else if (pan.enabled && modOk(e, pan.modifierKey) && (chart._toolMode === 'pan' || !dz.enabled || pan.modifierKey)) drag = { kind: 'pan', last: p, moved: 0 };
      else if (dz.enabled && modOk(e, dz.modifierKey) && chart._toolMode !== 'pan') drag = { kind: 'zoom', x0: p.x, y0: p.y, x1: p.x, y1: p.y };
      if (drag) s.setPointerCapture?.(e.pointerId);
    });
    s.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = pos(e);
      if (touches.has(e.pointerId)) touches.set(e.pointerId, p);
      if (drag.kind === 'pinch' && touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (drag.dist && Math.abs(d / drag.dist - 1) > 0.04) { zoomBy(chart, d / drag.dist, o().zoom?.mode, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); drag.dist = d; } return; }
      if (drag.kind === 'pan') { const dx = p.x - drag.last.x, dy = p.y - drag.last.y; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved < (o().pan?.threshold ?? 4)) return; panBy(chart, { x: dx, y: dy }, o().pan?.mode); drag.last = p; return; }
      drag.x1 = p.x; drag.y1 = p.y; chart._drag = drag; chart.render();
    });
    const end = (e) => {
      touches.delete(e.pointerId);
      if (!drag) return;
      const d = drag; drag = null; chart._drag = null;
      if (d.kind === 'zoom') {
        const mode = o().zoom?.mode ?? 'x', th = o().zoom?.drag?.threshold ?? 4, views = [];
        if (Math.abs(d.x1 - d.x0) >= th && mode.includes('x')) for (const ax of horizontals(chart)) views.push([ax.id, clampView(chart, ax, ...[ax.getValueForPixel(Math.min(d.x0, d.x1)), ax.getValueForPixel(Math.max(d.x0, d.x1))].sort((a, b) => a - b))]);
        if (Math.abs(d.y1 - d.y0) >= th && mode.includes('y')) for (const ax of verticals(chart)) views.push([ax.id, clampView(chart, ax, ...[ax.getValueForPixel(Math.min(d.y0, d.y1)), ax.getValueForPixel(Math.max(d.y0, d.y1))].sort((a, b) => a - b))]);
        if (views.length) { applyView(chart, views, 'zoom'); o().zoom?.onZoomComplete?.({ chart }); } else chart.render();
        chart._justDragged = views.length > 0;
      } else if (d.kind === 'pan') { if (d.moved >= (o().pan?.threshold ?? 4)) { o().pan?.onPanComplete?.({ chart }); chart._justDragged = true; } }
      else if (d.kind === 'measure') { chart._ruler = null; chart.render(); }
    };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
  },
  afterDraw(chart) {
    const d = chart._drag; if (!d) return;
    const p = chart.painter, th = themeOf(chart), a = chart.chartArea, mode = chart.resolved.plugins?.zoom?.zoom?.mode ?? 'x';
    p.layer('over');
    if (d.kind === 'zoom') {
      const x0 = mode.includes('x') ? Math.min(d.x0, d.x1) : a.left, x1 = mode.includes('x') ? Math.max(d.x0, d.x1) : a.right, y0 = mode.includes('y') ? Math.min(d.y0, d.y1) : a.top, y1 = mode.includes('y') ? Math.max(d.y0, d.y1) : a.bottom;
      const dz = chart.resolved.plugins.zoom.zoom.drag;
      p.rect(x0, y0, x1 - x0, y1 - y0, { fill: dz.backgroundColor ?? th.mask, stroke: dz.borderColor ?? th.control?.active, width: dz.borderWidth ?? 1 });
    }
    if (d.kind === 'measure') drawRuler(chart, d);
  },
};
function drawRuler(chart, d) {
  const p = chart.painter, th = themeOf(chart), xs = horizontals(chart)[0], ys = verticals(chart)[0], f = fontOf(chart, { size: 11 });
  const c = chart.resolved.plugins?.measure?.color ?? th.control?.active ?? '#3d7dd8';
  p.line(d.x0, d.y0, d.x1, d.y1, { stroke: c, width: 1.5, dash: [5, 3] });
  p.circle(d.x0, d.y0, 3, { fill: c }); p.circle(d.x1, d.y1, 3, { fill: c });
  const v0 = ys ? ys.getValueForPixel(d.y0) : NaN, v1 = ys ? ys.getValueForPixel(d.y1) : NaN, u0 = xs ? xs.getValueForPixel(d.x0) : NaN, u1 = xs ? xs.getValueForPixel(d.x1) : NaN;
  const dy = v1 - v0, pct = v0 ? (dy / Math.abs(v0)) * 100 : NaN, lines = [];
  if (xs) lines.push(xs.type?.startsWith('time') ? duration(Math.abs(u1 - u0)) : xs.type === 'category' ? `${Math.abs(Math.round(u1) - Math.round(u0))} steps` : `Δx ${fmt(chart, u1 - u0)}`);
  if (ys) lines.push(`${dy >= 0 ? '+' : ''}${fmt(chart, +dy.toPrecision(4))}${Number.isFinite(pct) ? ` (${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%)` : ''}`);
  chart._ruler = { dx: u1 - u0, dy, percent: pct, text: lines };
  tag(p, lines, d.x1 + 8, d.y1 - 8, { fill: '#fff', bg: c, font: f, padding: 4, align: 'left', baseline: 'bottom' });
}
const duration = (ms) => { const d = ms / 864e5; return d >= 365 ? `${(d / 365.25).toFixed(1)} years` : d >= 60 ? `${(d / 30.44).toFixed(1)} months` : d >= 2 ? `${Math.round(d)} days` : ms >= 36e5 ? `${(ms / 36e5).toFixed(1)} hours` : `${Math.round(ms / 6e4)} minutes`; };
const measure = { id: 'measure', defaults: { enabled: false, modifierKey: 'shift', color: null } };
/** The ruler between two points (pixels), as the measure plugin would draw it: { dx, dy, percent, text }. */
export function measureBetween(chart, x0, y0, x1, y1) { const keep = chart.painter; chart.painter = { line() {}, circle() {}, rect() {}, text() {}, measure: keep.measure }; try { drawRuler(chart, { x0, y0, x1, y1 }); } finally { chart.painter = keep; } return chart._ruler; }

// ── a crosshair, and charts that follow one another ────────────────────────────────────────────
const groupOf = (chart) => chart.resolved?.group ?? chart.resolved?.plugins?.crosshair?.group ?? null;
const others = (chart, g) => Object.values(chart.constructor.instances ?? {}).filter((c) => c !== chart && !c._destroyed && groupOf(c) === g);
const crosshair = {
  id: 'crosshair',
  defaults: { enabled: false, mode: 'x', snap: true, color: null, width: 1, dash: [4, 3], labels: true, group: null },
  afterEvent(chart, { event }, o) {
    const g = groupOf(chart);
    if (!o.enabled && !g) return;
    if (event.type !== 'mousemove' && event.type !== 'mouseout' && event.type !== 'touchmove') return;
    const inside = event.type !== 'mouseout' && chart.isPointInArea(event);
    const xs = horizontals(chart)[0];
    chart._cross = inside ? { x: event.x, y: event.y } : null;
    if (o.enabled) chart.render();
    if (!g || chart._following) return;
    const value = inside && xs ? xs.getValueForPixel(event.x) : null;
    for (const c of others(chart, g)) {
      c._following = true;
      try {
        const cx = c.scales.x;
        if (value == null || !cx) { c._cross = null; c.setActiveElements([]); c.tooltip?.setActiveElements([]); continue; }
        const px = cx.getPixelForValue(value);
        c._cross = { x: px, y: null };
        const els = c.getElementsAtEventForMode({ x: px, y: (c.chartArea.top + c.chartArea.bottom) / 2 }, 'index', { intersect: false, axis: 'x' });
        c.setActiveElements(els);
        c.tooltip?.setActiveElements(els);
        if (!els.length) c.render();
      } finally { c._following = false; }
    }
  },
  afterDraw(chart, _a, o) {
    const at = chart._cross;
    if (!o.enabled || !at) return;
    const p = chart.painter, a = chart.chartArea, th = themeOf(chart), st = { stroke: o.color ?? th.axis, width: o.width, dash: o.dash };
    let x = at.x, y = at.y;
    if (o.snap) { const act = chart.getActiveElements()[0]?.element; if (act) { const t = tipPoint(act); x = t.x; if (y != null) y = act.kind === 'point' ? t.y : y; } }
    p.layer('over');
    if (o.mode.includes('x') && Number.isFinite(x) && x >= a.left && x <= a.right) p.line(x, a.top, x, a.bottom, st);
    if (o.mode.includes('y') && Number.isFinite(y) && y != null && y >= a.top && y <= a.bottom) p.line(a.left, y, a.right, y, st);
    if (!o.labels) return;
    const f = fontOf(chart, { size: 11 }), bg = th.tooltip?.backgroundColor ?? 'rgba(20,32,43,0.9)', fg = th.tooltip?.color ?? '#fff';
    const xs = horizontals(chart)[0], ys = verticals(chart)[0];
    if (o.mode.includes('x') && xs && Number.isFinite(x)) tag(p, valueText(xs, xs.getValueForPixel(x)), x, a.bottom + 2, { fill: fg, bg, font: f, baseline: 'top' });
    if (o.mode.includes('y') && ys && Number.isFinite(y) && y != null) tag(p, valueText(ys, ys.getValueForPixel(y)), a.left - 2, y, { fill: fg, bg, font: f, align: 'right' });
  },
};

// ── a window on the whole range: the navigator (in the chart) and the brush (another chart) ──────
function windowControl(chart, area, axisOf, target) {
  const H = 6;
  return {
    hitAt(x, y) {
      const ar = area(); if (!ar || x < ar.left - H || x > ar.right + H || y < ar.top || y > ar.bottom) return null;
      const ax = axisOf(), t = target(), v = t.getView('x'); if (!ax || !v) return null;
      const w0 = ax.getPixelForValue(v.min), w1 = ax.getPixelForValue(v.max);
      if (Math.abs(x - w0) <= H) return { part: 'min', w0, w1 };
      if (Math.abs(x - w1) <= H) return { part: 'max', w0, w1 };
      if (x > w0 && x < w1) return { part: 'move', w0, w1, grab: x };
      return { part: 'jump', w0, w1 };
    },
    drag(hit, x) {
      const ax = axisOf(), t = target(), tx = t.scales.x; if (!ax || !tx) return;
      const ar = area(), val = (px) => ax.getValueForPixel(Math.max(ar.left, Math.min(ar.right, px)));
      let a = hit.w0, b = hit.w1;
      if (hit.part === 'min') a = Math.min(x, b - 4); else if (hit.part === 'max') b = Math.max(x, a + 4);
      else { const w = b - a, c = hit.part === 'jump' ? x : x - (hit.grab - (a + b) / 2); a = Math.max(ar.left, Math.min(ar.right - w, c - w / 2)); b = a + w; }
      let lo = val(a), hi = val(b);
      if (tx.type === 'category') { lo = Math.round(lo); hi = Math.round(hi); if (hi <= lo) hi = lo + 1; }
      const full = Math.abs(a - ar.left) < 1 && Math.abs(b - ar.right) < 1;
      t._view = { ...(t._view ?? {}) }; if (full) delete t._view.x; else t._view.x = { min: lo, max: hi };
      t.update('none'); t.notify('viewChanged', { how: 'navigator' });
      if (t !== chart) chart.render();
    },
  };
}
function bindWindow(chart, key, control) {
  if (!isDom(chart) || chart['_' + key + 'Bound']) return;
  chart['_' + key + 'Bound'] = true;
  let hit = null;
  chart.surface.addEventListener('pointerdown', (e) => {
    const p = chart._pos(e), h = control().hitAt(p.x, p.y);
    if (!h) return;
    hit = h; e.stopPropagation(); chart.surface.setPointerCapture?.(e.pointerId);
    if (h.part === 'jump') { control().drag(h, p.x); hit = { ...control().hitAt(p.x, p.y) ?? h, part: 'move', grab: p.x }; }
  });
  chart.surface.addEventListener('pointermove', (e) => { if (!hit) return; control().drag(hit, chart._pos(e).x); });
  const end = () => { if (hit) chart._justDragged = true; hit = null; };
  chart.surface.addEventListener('pointerup', end); chart.surface.addEventListener('pointercancel', end);
}
function drawWindow(p, chart, ar, w0, w1, th) {
  const mask = th.mask ?? 'rgba(61,125,216,0.12)', line = th.axis ?? 'rgba(0,0,0,0.25)';
  p.rect(ar.left, ar.top, Math.max(0, w0 - ar.left), ar.bottom - ar.top, { fill: withAlpha(solidOf(th.bg) ?? '#ffffff', 0.55) });
  p.rect(w1, ar.top, Math.max(0, ar.right - w1), ar.bottom - ar.top, { fill: withAlpha(solidOf(th.bg) ?? '#ffffff', 0.55) });
  p.rect(w0, ar.top, Math.max(0, w1 - w0), ar.bottom - ar.top, { fill: mask, stroke: line, width: 1 });
  const hh = Math.min(16, (ar.bottom - ar.top) * 0.6), hy = (ar.top + ar.bottom) / 2 - hh / 2;
  for (const x of [w0, w1]) { p.rect(x - 3.5, hy, 7, hh, { fill: th.control?.background ?? '#fff', stroke: line, width: 1, radius: 2 }); p.line(x - 1, hy + 4, x - 1, hy + hh - 4, { stroke: line, width: 1 }); p.line(x + 1, hy + 4, x + 1, hy + hh - 4, { stroke: line, width: 1 }); }
}
const navigator = {
  id: 'navigator',
  defaults: { enabled: false, height: 44, margin: 10, datasetIndex: null },
  beforeLayout(chart, _a, o) {
    if (!o.enabled || !chart.scales.x) return;
    chart.addBox({ id: 'navigator', weight: 10, position: 'bottom', size: () => o.height + o.margin, draw(p, r) { chart._navRect = { left: chart.chartArea.left, right: chart.chartArea.right, top: r.top + o.margin, bottom: r.bottom }; drawNavigator(chart, p, o); } });
    bindWindow(chart, 'nav', () => windowControl(chart, () => chart._navRect, () => navAxis(chart), () => chart));
  },
};
// the navigator's own axis: the whole range of the data, along the chart's width
function navAxis(chart) {
  const ax = chart.scales.x, r = chart._navRect; if (!ax || !r) return null;
  const lo = ax.type === 'category' ? 0 : ax.dataMin, hi = ax.type === 'category' ? Math.max(1, ax.labels.length - 1) : ax.dataMax, span = (hi - lo) || 1;
  return { getPixelForValue: (v) => r.left + ((valueOn(ax, v) - lo) / span) * (r.right - r.left), getValueForPixel: (px) => lo + ((px - r.left) / ((r.right - r.left) || 1)) * span };
}
function drawNavigator(chart, p, o) {
  const r = chart._navRect, th = themeOf(chart), ax = navAxis(chart);
  if (!ax) return;
  p.rect(r.left, r.top, r.right - r.left, r.bottom - r.top, { fill: 'none', stroke: th.grid, width: 1 });
  const m = o.datasetIndex != null ? chart.metas[o.datasetIndex] : chart.metas.find((q) => q.iAxisID === 'x' && !q.controller.derived);
  const pts = (m?.ungrouped ?? m?.parsed ?? []).map((q) => ({ i: q.index, v: Number.isFinite(q.close) ? q.close : q.value })).filter((q) => Number.isFinite(q.i) && Number.isFinite(q.v));
  if (pts.length) {
    const lo = Math.min(...pts.map((q) => q.v)), hi = Math.max(...pts.map((q) => q.v)), Y = (v) => r.bottom - 3 - ((v - lo) / ((hi - lo) || 1)) * (r.bottom - r.top - 6);
    const step = Math.max(1, Math.floor(pts.length / Math.max(50, r.right - r.left)));
    const line = pts.filter((_, k) => k % step === 0).map((q, k) => `${k ? 'L' : 'M'}${ax.getPixelForValue(q.i).toFixed(1)},${Y(q.v).toFixed(1)}`).join('');
    const colour = m.controller.element === 'candle' ? chart.resolved.plugins?.colors?.palette?.[0] ?? '#3d7dd8' : m.type === 'bar' ? solidOf(chart.fillOf(m, 0)) : chart.lineOptions(m).borderColor;
    p.path(line + `L${ax.getPixelForValue(pts.at(-1).i).toFixed(1)},${r.bottom}L${ax.getPixelForValue(pts[0].i).toFixed(1)},${r.bottom}Z`, { fill: withAlpha(solidOf(colour), 0.15) });
    p.path(line, { stroke: colour, width: 1 });
  }
  const v = chart.getView('x');
  drawWindow(p, chart, r, ax.getPixelForValue(v.min), ax.getPixelForValue(v.max), th);
}
const brush = {
  id: 'brush',
  defaults: { enabled: false, target: null },
  _target(chart, o) { const t = o.target; if (!t) return null; if (typeof t === 'object' && typeof t.setView === 'function') return t; const C = chart.constructor; return Object.values(C.instances ?? {}).find((c) => c !== chart && (c.resolved?.id === t || c.config?.options?.id === t)) ?? C.getChart?.(t) ?? null; },
  afterInit(chart) { bindWindow(chart, 'brush', () => { const o = chart.resolved?.plugins?.brush ?? {}; const t = brush._target(chart, o); return windowControl(chart, () => (o.enabled && t ? chart.chartArea : null), () => chart.scales.x, () => t); }); },
  afterDraw(chart, _a, o) {
    if (!o.enabled) return;
    const t = this._target(chart, o), ax = chart.scales.x; if (!t || !ax || !t.scales.x) return;
    if (o.selection && !chart._brushStarted) { chart._brushStarted = true; t._view = { ...(t._view ?? {}), x: { min: valueOn(t.scales.x, o.selection.min), max: valueOn(t.scales.x, o.selection.max) } }; t.update('none'); }
    const v = t.getView('x'), p = chart.painter; p.layer('over');
    drawWindow(p, chart, chart.chartArea, Math.max(chart.chartArea.left, ax.getPixelForValue(v.min)), Math.min(chart.chartArea.right, ax.getPixelForValue(v.max)), themeOf(chart));
  },
  viewChanged(chart) { for (const c of Object.values(chart.constructor.instances ?? {})) if (c !== chart && c.resolved?.plugins?.brush?.enabled && brush._target(c, c.resolved.plugins.brush) === chart) c.render(); },
};

// ── range selector buttons (1m, 3m, 6m, YTD, 1y, All) ─────────────────────────────────────────
const UNIT_MS = { millisecond: 1, second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5 };
/** The x range a range-selector button stands for, ending at the end of the data. */
export function rangeOf(chart, btn) {
  const ax = chart.scales.x; if (!ax) return null;
  const end = ax.dataMax, count = btn.count ?? 1;
  if (btn.type === 'all') return null;
  if (!ax.type?.startsWith('time')) return [Math.max(ax.dataMin, end - count * (btn.size ?? 1)), end];
  const d = new Date(end);
  let start;
  if (btn.type === 'ytd') start = Date.UTC(d.getUTCFullYear(), 0, 1);
  else if (btn.type === 'month') start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - count, d.getUTCDate(), d.getUTCHours());
  else if (btn.type === 'year') start = Date.UTC(d.getUTCFullYear() - count, d.getUTCMonth(), d.getUTCDate(), d.getUTCHours());
  else start = end - count * (UNIT_MS[btn.type] ?? 864e5);
  return [Math.max(ax.dataMin, start), end];
}
const rangeSelector = {
  id: 'rangeSelector',
  defaults: { enabled: false, buttons: [{ type: 'month', count: 1, text: '1m' }, { type: 'month', count: 3, text: '3m' }, { type: 'month', count: 6, text: '6m' }, { type: 'ytd', text: 'YTD' }, { type: 'year', count: 1, text: '1y' }, { type: 'all', text: 'All' }], selected: null, position: 'top', align: 'left' },
  select(chart, k) {
    const o = chart.resolved.plugins.rangeSelector, btn = o.buttons[k]; if (!btn) return;
    chart._rangeSelected = k;
    const r = rangeOf(chart, btn);
    chart._view = { ...(chart._view ?? {}) };
    if (r) chart._view.x = { min: r[0], max: r[1] }; else delete chart._view.x;
    chart.update('none'); chart.notify('viewChanged', { how: 'range' });
  },
  afterInit(chart) { chart.selectRange = (k) => rangeSelector.select(chart, typeof k === 'number' ? k : (chart.resolved.plugins.rangeSelector.buttons ?? []).findIndex((b) => b.text === k)); },
  afterUpdate(chart, _a, o) { if (o.enabled && o.selected != null && chart._rangeSelected == null) { chart._rangeSelected = o.selected; queueMicrotask?.(() => rangeSelector.select(chart, o.selected)); } },
  beforeLayout(chart, _a, o) {
    if (!o.enabled || !chart.scales.x) return;
    const f = fontOf(chart, { size: 11 }), pad = 7, h = lineOf(f) + 10;
    let hits = [];
    chart.addBox({
      id: 'rangeSelector', weight: 1200, position: o.position ?? 'top', size: () => h + 8,
      draw(p, r) {
        hits = [];
        const th = themeOf(chart), c = th.control ?? {};
        let x = o.align === 'right' ? r.right - o.buttons.reduce((s, b) => s + p.measure(b.text, f) + pad * 2 + 4, 0) : chart.chartArea.left;
        p.text('Zoom', x, r.top + h / 2 + 2, { fill: chart.resolved.color, font: f, baseline: 'middle' });
        x += p.measure('Zoom', f) + 8;
        o.buttons.forEach((b, k) => {
          const w = p.measure(b.text, f) + pad * 2, on = chart._rangeSelected === k;
          p.rect(x, r.top + 2, w, h, { fill: on ? c.active ?? '#3d7dd8' : th.grid, radius: 4 });
          p.text(b.text, x + w / 2, r.top + 2 + h / 2, { fill: on ? '#fff' : th.ink, font: f, align: 'center', baseline: 'middle' });
          hits.push({ l: x, r: x + w, t: r.top + 2, b: r.top + 2 + h, k });
          x += w + 4;
        });
      },
      handle(event) { const hit = hits.find((q) => event.x >= q.l && event.x <= q.r && event.y >= q.t && event.y <= q.b); if (!hit) return false; if (event.type === 'click') rangeSelector.select(chart, hit.k); return true; },
    });
  },
  afterDraw(chart, _a, o) {
    if (!o.enabled || !chart._a11yEl) return;
    let wrap = chart._a11yEl.querySelector?.('.clarity-chart-ranges');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'clarity-chart-ranges'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', 'Range'); chart._a11yEl.prepend(wrap); }
    const key = o.buttons.map((b) => b.text).join('|') + chart._rangeSelected;
    if (wrap.dataset.key === key) return;
    wrap.dataset.key = key; wrap.replaceChildren();
    o.buttons.forEach((b, k) => { const el = document.createElement('button'); el.type = 'button'; el.textContent = b.text; el.setAttribute('aria-pressed', chart._rangeSelected === k ? 'true' : 'false'); el.addEventListener('click', () => rangeSelector.select(chart, k)); wrap.appendChild(el); });
  },
};

// ── the toolbar: zoom in and out, pan, reset, download ─────────────────────────────────────────
const toolbar = {
  id: 'toolbar',
  defaults: { display: false, buttons: ['zoomIn', 'zoomOut', 'pan', 'reset', 'download'], download: ['png', 'svg', 'csv'], filename: 'chart' },
  afterUpdate(chart, _a, o) {
    const box = controls(chart); if (!box) return;
    let bar = box.querySelector('.clarity-chart-toolbar');
    if (!o.display) { bar?.remove(); return; }
    const key = o.buttons.join() + (chart._toolMode ?? '') + (chart.isZoomedOrPanned() ? 'z' : '') + o.download.join() + (themeOf(chart).mode ?? '');
    if (bar && bar.dataset.key === key) return;
    if (!bar) { bar = document.createElement('div'); bar.className = 'clarity-chart-toolbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Chart tools'); Object.assign(bar.style, { display: 'flex', gap: '3px', position: 'relative' }); box.appendChild(bar); }
    bar.dataset.key = key; bar.replaceChildren();
    const mode = () => chart.resolved.plugins?.zoom?.zoom?.mode ?? 'x';
    const make = {
      zoomIn: () => button(chart, '+', 'Zoom in', () => chart.zoom(1.5, mode())),
      zoomOut: () => button(chart, '−', 'Zoom out', () => chart.zoom(1 / 1.5, mode())),
      pan: () => button(chart, '✥', 'Pan', () => { chart._toolMode = chart._toolMode === 'pan' ? null : 'pan'; toolbar.afterUpdate(chart, {}, o); }, { pressed: chart._toolMode === 'pan' }),
      reset: () => button(chart, '⟲', 'Reset zoom', () => chart.resetZoom()),
      download: () => {
        const b = button(chart, '⤓', 'Download', () => { menu.style.display = menu.style.display === 'none' ? 'flex' : 'none'; });
        const menu = document.createElement('div');
        Object.assign(menu.style, { display: 'none', position: 'absolute', right: '0', top: '28px', flexDirection: 'column', gap: '2px', background: themeOf(chart).control?.background ?? '#fff', border: `1px solid ${themeOf(chart).control?.border ?? 'rgba(0,0,0,0.15)'}`, borderRadius: '6px', padding: '3px', zIndex: '4' });
        for (const fmtName of o.download) menu.appendChild(button(chart, fmtName.toUpperCase(), `Download ${fmtName.toUpperCase()}`, () => { menu.style.display = 'none'; chart.download(fmtName, o.filename); }));
        const wrap = document.createElement('span'); Object.assign(wrap.style, { position: 'relative', display: 'inline-flex' }); wrap.append(b, menu);
        return wrap;
      },
    };
    for (const name of o.buttons) if (make[name]) bar.appendChild(make[name]());
  },
};

// ── drilldown: a point opens its own series, and Back returns ────────────────────────────────────
function seriesData(series) {
  const raw = series.data ?? [], labels = series.labels ? [...series.labels] : [];
  const values = raw.map((d, i) => { if (Array.isArray(d)) { labels[i] = labels[i] ?? String(d[0]); return d[1]; } if (d && typeof d === 'object') { labels[i] = labels[i] ?? String(d.name ?? d.label ?? d.x ?? i + 1); return d.y ?? d.value ?? d.v; } return d; });
  const drill = raw.map((d) => (d && typeof d === 'object' && !Array.isArray(d) ? d.drilldown ?? null : null));
  return { labels, values, drill };
}
export function drillDown(chart, d, i) {
  const o = chart.resolved?.drilldown ?? chart.config.options?.drilldown;
  const meta = chart.metas[d], id = meta?.dataset.drilldown?.[i] ?? meta?.dataset.data?.[i]?.drilldown;
  const series = (o?.series ?? []).find((s) => s.id === id);
  if (!series) return false;
  (chart._drill ??= []).push({ data: chart.config.data, type: chart.config.type, name: String(chart.data.labels?.[i] ?? meta.label ?? ''), at: [d, i], view: chart._view });
  const s = seriesData(series), parent = meta.dataset;
  chart.config.data = series.datasets ? { labels: series.labels ?? s.labels, datasets: series.datasets } : { labels: s.labels, datasets: [{ ...(series.dataset ?? {}), label: series.name ?? series.label ?? String(chart.data.labels?.[i] ?? id), data: s.values, drilldown: s.drill.some(Boolean) ? s.drill : undefined, ...(parent.backgroundColor && !series.backgroundColor ? {} : {}), ...(series.backgroundColor ? { backgroundColor: series.backgroundColor } : {}) }] };
  if (series.type) chart.config.type = series.type;
  chart._view = null; chart._hiddenIndices.clear();
  chart.update();
  return true;
}
export function drillUp(chart) {
  const top = chart._drill?.pop();
  if (!top) return false;
  chart.config.data = top.data; chart.config.type = top.type; chart._view = top.view ?? null; chart._hiddenIndices.clear();
  chart.update();
  return true;
}
const drilldown = {
  id: 'drilldown',
  afterEvent(chart, { event }) {
    if (event.type !== 'click' || chart._justDragged) { chart._justDragged = false; return; }
    const o = chart.resolved.drilldown; if (!o?.series?.length) return;
    const hit = chart.getElementsAtEventForMode(event, 'nearest', { intersect: true, axis: 'xy' })[0];
    if (hit) drillDown(chart, hit.datasetIndex, hit.index);
  },
  afterUpdate(chart) {
    const box = controls(chart); if (!box) return;
    let back = box.querySelector('.clarity-chart-back');
    const top = chart._drill?.at(-1);
    if (!top) { back?.remove(); return; }
    const text = `◂ Back to ${top.name || 'previous'}`;
    if (back && back.textContent === text) return;
    back?.remove();
    back = button(chart, text, text.slice(2), () => chart.drillUp());
    back.className = 'clarity-chart-back';
    box.prepend(back);
  },
  afterDatasetsUpdate(chart) {
    // a point with a drilldown says so to a pointer
    if (chart.resolved.drilldown?.series?.length && chart.surface?.style) chart._drillable = true;
  },
};

// ── data grouping: many points become fewer, one group to a few pixels ──────────────────────────
const TIME_GROUPS = [1e3, 6e4, 3e5, 9e5, 18e5, 36e5, 72e5, 216e5, 432e5, 864e5, 6048e5, 2629746e3, 31556952e3];
const dataGrouping = {
  id: 'dataGrouping',
  defaults: { enabled: false, groupPixelWidth: 4, approximation: null, forced: false },
  afterParse(chart, _a, base) {
    const width = Math.max(50, chart.chartArea?.width || chart.width * 0.85);
    for (const m of chart.metas) {
      const o = { ...base, ...(m.dataset.dataGrouping ?? {}) };
      m.ungrouped = null; m.grouping = null;
      if (!o.enabled || m.controller.derived) continue;
      const ix = chart.scales[m.iAxisID];
      if (!ix || ix.type === 'category' || !['line', 'bar', 'candlestick', 'ohlc', 'hlc', 'heikinashi', 'hollowcandlestick', 'areaRange', 'arearange', 'rangeArea'].includes(m.type)) continue;
      const pts = m.parsed.filter((p) => Number.isFinite(p.index)); if (pts.length < 3) continue;
      const v = chart._view?.[ix.id] ?? {}, lo = v.min != null ? valueOn(ix, v.min) : pts[0].index, hi = v.max != null ? valueOn(ix, v.max) : pts.at(-1).index;
      const inView = pts.filter((p) => p.index >= lo && p.index <= hi).length, slots = width / o.groupPixelWidth;
      if (!o.forced && inView <= slots) continue;
      let size = (hi - lo) / slots;
      size = ix.type.startsWith('time') ? TIME_GROUPS.find((g) => g >= size) ?? size : niceStep(size * 2, 2);
      const approx = o.approximation ?? (Number.isFinite(pts[0].close) ? 'ohlc' : m.type === 'bar' ? 'sum' : 'average');
      m.ungrouped = m.parsed; m.grouping = { size, approximation: approx };
      m.parsed = groupPoints(pts, size, approx);
    }
  },
};

// ── the colour axis's legend: a gradient (or classes) with its values ──────────────────────────
const colorAxisLegend = {
  id: 'colorAxis',
  beforeLayout(chart) {
    const ca = chart.resolved.colorAxis ?? {}, metas = chart.getSortedVisibleDatasetMetas().filter((m) => m.controller.colorAxis || (m.dataset.colorBy === 'value' && chart.resolved.colorAxis));
    const lg = { display: true, position: 'bottom', ...(ca.legend ?? {}) };
    if (!metas.length || lg.display === false || ca.showInLegend === false || !colorScaleOf(chart, metas[0]).hasValues) return;
    const f = fontOf(chart, { size: 11 }), thick = lg.thickness ?? 10, horiz = lg.position === 'top' || lg.position === 'bottom';
    chart.addBox({
      id: 'colorAxis', weight: 900, position: lg.position,
      size: (len, h) => (h ? thick + lineOf(f) + 16 : thick + 50),
      draw(p, r) {
        const scale = colorScaleOf(chart, metas[0]), ink = chart.resolved.color;
        if (!scale.hasValues) return;
        if (scale.classes) {
          let x = horiz ? (r.left + r.right) / 2 - scale.classes.reduce((s, c) => s + p.measure(c.name ?? `${c.from ?? ''}–${c.to ?? ''}`, f) + 22, 0) / 2 : r.left + 8, y = horiz ? r.top + 8 : r.top + 8;
          for (const c of scale.classes) { const name = c.name ?? `${c.from != null ? fmt(chart, c.from) : '…'} – ${c.to != null ? fmt(chart, c.to) : '…'}`; p.rect(x, y, 12, 12, { fill: c.color, radius: 2 }); p.text(name, x + 16, y + 6, { fill: ink, font: f, baseline: 'middle' }); if (horiz) x += p.measure(name, f) + 26; else y += 18; }
          return;
        }
        const len = horiz ? Math.min(360, (r.right - r.left) * 0.6) : Math.min(260, (r.bottom - r.top) * 0.8);
        const x0 = horiz ? (r.left + r.right) / 2 - len / 2 : r.left + 10, y0 = horiz ? r.top + 6 : (r.top + r.bottom) / 2 - len / 2;
        const stops = scale.stops.map(([o, c]) => [horiz ? o : 1 - o, c]).sort((a, b) => a[0] - b[0]);
        p.rect(x0, y0, horiz ? len : thick, horiz ? thick : len, { fill: { linearGradient: horiz ? { x1: 0, y1: 0, x2: 1, y2: 0 } : { x1: 0, y1: 0, x2: 0, y2: 1 }, stops }, radius: 2 });
        const log = scale.log, L = (v) => (log ? Math.log10(Math.max(1e-12, v)) : v), step = niceStep(scale.max - scale.min, 4);
        const ticks = log ? [1, 2, 5].flatMap((m) => Array.from({ length: 12 }, (_, e) => m * 10 ** (e - 4))).filter((v) => v >= scale.min * 0.999 && v <= scale.max * 1.001).sort((a, b) => a - b) : [];
        if (!log) for (let v = Math.ceil(scale.min / step) * step, k = 0; v <= scale.max + step * 1e-9 && k < 12; v += step, k++) ticks.push(v);
        for (const v of ticks) {
          const t = (L(v) - L(scale.min)) / ((L(scale.max) - L(scale.min)) || 1);
          if (horiz) p.text(fmt(chart, +v.toPrecision(10)), x0 + t * len, y0 + thick + lineOf(f) * 0.9 + 2, { fill: ink, font: f, align: 'center' });
          else p.text(fmt(chart, +v.toPrecision(10)), x0 + thick + 6, y0 + (1 - t) * len, { fill: ink, font: f, baseline: 'middle' });
        }
      },
    });
  },
};

export const MORE_PLUGINS = [dataGrouping, annotation, datalabels, zoom, measure, crosshair, navigator, rangeSelector, brush, toolbar, drilldown, colorAxisLegend];
export { annotation as Annotation, datalabels as DataLabels, zoom as Zoom, measure as Measure, crosshair as Crosshair, navigator as Navigator, rangeSelector as RangeSelector, brush as Brush, toolbar as Toolbar, drilldown as Drilldown, dataGrouping as DataGrouping, colorAxisLegend as ColorAxisLegend };

// ── the data as sound ───────────────────────────────────────────────────────────────────────
/**
 * Each shown dataset in turn as notes from `low` to `high` Hz (larger values higher), panned
 * from left to right with their place on the x axis; each point is shown as it sounds.
 * Without Web Audio (a server, a test) the notes are worked out and shown, silently.
 */
export function sonify(chart, { duration = 3000, low = 220, high = 880, datasetIndex, type = 'sine', volume = 0.2, gap = 300, highlight = true } = {}) {
  const metas = (datasetIndex != null ? [chart.metas[datasetIndex]] : chart.getSortedVisibleDatasetMetas()).filter(Boolean);
  const vals = metas.flatMap((m) => m.parsed.map((p) => (Number.isFinite(p.close) ? p.close : p.value))).filter(Number.isFinite);
  const lo = Math.min(...vals), hi = Math.max(...vals), a = chart.chartArea, notes = [];
  const count = metas.reduce((s, m) => s + m.parsed.length, 0) || 1, per = (duration - gap * Math.max(0, metas.length - 1)) / count;
  let t = 0;
  for (const m of metas) {
    for (const p of m.parsed) {
      const v = Number.isFinite(p.close) ? p.close : p.value, el = m.elements.find((e) => e.index === p.i);
      if (Number.isFinite(v)) {
        const k = hi > lo ? (v - lo) / (hi - lo) : 0.5, x = el ? centerOf(el).x : a.left;
        notes.push({ time: t, duration: per * 0.9, frequency: low * (high / low) ** k, pan: Math.max(-1, Math.min(1, ((x - a.left) / ((a.right - a.left) || 1)) * 2 - 1)), value: v, datasetIndex: m.index, index: p.i });
      }
      t += per;
    }
    t += gap;
  }
  let ctx = null, stopFrame = null, stopped = false, resolveDone;
  const done = new Promise((r) => { resolveDone = r; });
  const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (AC) {
    try {
      ctx = new AC();
      const t0 = ctx.currentTime + 0.05;
      for (const n of notes) {
        const osc = ctx.createOscillator(), g = ctx.createGain(), pan = ctx.createStereoPanner?.();
        osc.type = type; osc.frequency.value = n.frequency;
        g.gain.setValueAtTime(0, t0 + n.time / 1000); g.gain.linearRampToValueAtTime(volume, t0 + n.time / 1000 + 0.01); g.gain.linearRampToValueAtTime(0, t0 + (n.time + n.duration) / 1000);
        if (pan) { pan.pan.value = n.pan; osc.connect(g).connect(pan).connect(ctx.destination); } else osc.connect(g).connect(ctx.destination);
        osc.start(t0 + n.time / 1000); osc.stop(t0 + (n.time + n.duration) / 1000 + 0.02);
      }
    } catch { ctx = null; }
  }
  let elapsed = 0, shown = -1;
  const finish = () => { if (stopped) return; stopped = true; stopFrame?.(); try { ctx?.close?.(); } catch { /* closed */ } if (highlight) { chart.setActiveElements([]); chart.tooltip?.setActiveElements([]); } resolveDone(notes); };
  stopFrame = frame((dt) => {
    elapsed += dt * 1000;
    if (highlight) {
      let k = shown; while (k + 1 < notes.length && notes[k + 1].time <= elapsed) k++;
      if (k !== shown && k >= 0) { shown = k; const n = notes[k]; chart.setActiveElements([{ datasetIndex: n.datasetIndex, index: n.index }]); chart.tooltip?.setActiveElements([{ datasetIndex: n.datasetIndex, index: n.index }]); }
    }
    if (elapsed >= t) finish();
  }, { own: false });
  return { notes, stop: finish, done, get playing() { return !stopped; } };
}

// ── the data as CSV ───────────────────────────────────────────────────────────────────────────
const csvCell = (v, d) => { const s = v == null || (typeof v === 'number' && !Number.isFinite(v)) ? '' : String(v); return /["\n\r]/.test(s) || s.includes(d) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCSV(chart, { delimiter = ',', lineEnd = '\n' } = {}) {
  const labels = chart.data.labels ?? [], metas = chart.metas, xs = chart.scales.x;
  const cols = metas.map((m) => {
    const p = m.parsed.find((q) => q && Number.isFinite(q.value)) ?? m.parsed[0] ?? {}, name = m.label || `Dataset ${m.index + 1}`;
    if ('close' in p) return { names: ['Open', 'High', 'Low', 'Close'].map((n) => `${name} ${n}`), get: (q) => [q?.open, q?.high, q?.low, q?.close] };
    if ('q1' in p) return { names: ['Min', 'Q1', 'Median', 'Q3', 'Max'].map((n) => `${name} ${n}`), get: (q) => [q?.min, q?.q1, q?.median, q?.q3, q?.max] };
    if (Number.isFinite(p.low) && 'high' in p) return { names: [`${name} Low`, `${name} High`], get: (q) => [q?.low, q?.high] };
    if (Number.isFinite(p.low)) return { names: [`${name} Start`, `${name} End`], get: (q) => [q?.low, q?.value] };
    return { names: [name], get: (q) => [q?.value] };
  });
  const head = [xs?.options?.title?.text || 'Label', ...cols.flatMap((c) => c.names)];
  const n = Math.max(labels.length, ...metas.map((m) => m.ungrouped?.length ?? m.parsed.length));
  const rows = [head];
  for (let i = 0; i < n; i++) {
    const first = metas[0] ? (metas[0].ungrouped ?? metas[0].parsed)[i] : null;
    const label = labels[i] ?? first?.name ?? (xs?.type?.startsWith('time') && Number.isFinite(first?.index) ? new Date(first.index).toISOString() : first?.raw?.x ?? i + 1);
    rows.push([label, ...metas.flatMap((m, k) => cols[k].get((m.ungrouped ?? m.parsed)[i]))]);
  }
  return rows.map((r) => r.map((v) => csvCell(v, delimiter)).join(delimiter)).join(lineEnd);
}

// ── a view as a token ───────────────────────────────────────────────────────────────────────────
const b64 = { enc: (s) => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s).toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec: (s) => { const t = s.replace(/-/g, '+').replace(/_/g, '/'); return typeof atob === 'function' ? decodeURIComponent(escape(atob(t))) : Buffer.from(t, 'base64').toString(); } };
export function viewToken(chart) {
  return b64.enc(JSON.stringify({ v: 1, view: chart._view ?? null, hidden: chart.metas.map((m) => m.hiddenOverride), points: [...chart._hiddenIndices], drill: (chart._drill ?? []).map((d) => d.at), range: chart._rangeSelected ?? null }));
}
export function applyViewToken(chart, token) {
  let s; try { s = JSON.parse(b64.dec(String(token))); } catch { throw new Error('[clarity-charts] restoreView(token): not a token from saveView()'); }
  while (chart._drill?.length) drillUp(chart);
  for (const [d, i] of s.drill ?? []) drillDown(chart, d, i);
  chart._view = s.view ?? null;
  chart._hiddenIndices = new Set(s.points ?? []);
  chart._rangeSelected = s.range ?? undefined;
  (s.hidden ?? []).forEach((h, k) => { if (chart.metas[k]) chart.metas[k].hiddenOverride = h; });
}
void cssPaint;
