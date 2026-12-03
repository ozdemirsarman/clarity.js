// @clarity-js/charts — Highcharts's and ApexCharts's configuration, read as they write it and drawn
// by these charts. The common options of each are translated; what has no match here is left out.
//
//   import { Highcharts, ApexCharts } from '@clarity-js/charts'
//   Highcharts.chart('el', { chart: { type: 'column' }, xAxis: { categories }, series: [{ name: 'Sales', data }] })
//   new ApexCharts(el, { chart: { type: 'area' }, series: [{ name: 'Visits', data }], xaxis: { type: 'datetime' } }).render()
//
// fromHighcharts(options) and fromApex(options) give the configuration itself, to read or change.

import { Chart, merge } from './core.js';
import { withAlpha, parseColor } from './fills.js';
import { PALETTE } from './plugins.js';

const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const pctOf = (v) => (typeof v === 'string' && v.trim().endsWith('%') ? parseFloat(v) / 100 : typeof v === 'number' ? v : null);
const dash = (s) => ({ Solid: [], Dash: [8, 6], ShortDash: [6, 2], Dot: [1, 3], ShortDot: [2, 2], DashDot: [8, 3, 1, 3], ShortDashDot: [6, 2, 1, 2], LongDash: [16, 6], LongDashDot: [16, 6, 1, 6] })[s];
const fill = (c, a) => (typeof c === 'string' && parseColor(c) ? withAlpha(c, a) : c);
const sizeOf = (el, h) => { if (h == null || h === 'auto' || !el?.style) return false; el.style.height = typeof h === 'number' || /^\d+$/.test(String(h)) ? `${h}px` : String(h); return true; };
const target = (el) => (typeof el === 'string' ? globalThis.document?.getElementById(el) ?? globalThis.document?.querySelector(el) : el);

// "{point.y:.2f} {series.name}" — the parts of Highcharts's format strings that are used most
function hcFormat(tpl, ctx, locale) {
  return String(tpl).replace(/\{([\w.]+)(?::([^}]*))?\}/g, (_, path, spec) => {
    let v = path.split('.').reduce((o, k) => o?.[k], ctx);
    if (spec && typeof v === 'number') { const m = /^,?\.(\d+)f$/.exec(spec); if (m) v = v.toLocaleString(locale, { minimumFractionDigits: +m[1], maximumFractionDigits: +m[1], useGrouping: spec.startsWith(',') }); }
    return v == null ? '' : String(v);
  }).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
}

// ── Highcharts ────────────────────────────────────────────────────────────────────────────────
const HC_TYPES = {
  line: 'line', spline: 'line', area: 'line', areaspline: 'line', column: 'bar', bar: 'bar', pie: 'pie', variablepie: 'pie', scatter: 'scatter', bubble: 'bubble',
  arearange: 'areaRange', areasplinerange: 'areasplinerange', columnrange: 'bar', boxplot: 'boxplot', errorbar: 'errorBar', candlestick: 'candlestick', ohlc: 'ohlc', hlc: 'hlc',
  heikinashi: 'heikinashi', hollowcandlestick: 'hollowcandlestick', heatmap: 'heatmap', treemap: 'treemap', sunburst: 'sunburst', funnel: 'funnel', pyramid: 'pyramid',
  gauge: 'gauge', solidgauge: 'solidgauge', waterfall: 'waterfall', sankey: 'sankey', xrange: 'xrange', dumbbell: 'dumbbell', lollipop: 'lollipop', bullet: 'bullet',
  wordcloud: 'wordcloud', item: 'item', streamgraph: 'streamgraph', networkgraph: 'network', organization: 'organization', treegraph: 'treegraph', venn: 'venn',
  gantt: 'gantt', map: 'map', mapbubble: 'mapbubble', mappoint: 'mappoint', scatter3d: 'scatter3d', sma: 'sma', ema: 'ema', wma: 'wma', bb: 'bollinger', macd: 'macd', rsi: 'rsi', momentum: 'momentum',
};
let hcDefaults = {};
const hcCallback = (fn) => (typeof fn === 'function' ? function (v) { return fn.call({ value: this.type === 'category' ? this.labels[v] ?? v : v, axis: this, isFirst: false, isLast: false }); } : undefined);
function hcAxis(a, id, horizontal, out, extra = {}) {
  if (!a) return;
  const o = {};
  if (a.type === 'datetime') o.type = 'time'; else if (a.type === 'logarithmic') o.type = 'logarithmic'; else if (a.type === 'category' || a.categories) o.type = 'category';
  if (a.title?.text) o.title = { display: true, text: a.title.text };
  if (a.min != null) o.min = a.min; if (a.max != null) o.max = a.max;
  if (a.softMin != null) o.suggestedMin = a.softMin; if (a.softMax != null) o.suggestedMax = a.softMax;
  if (a.reversed) o.reverse = true;
  if (a.opposite) o.position = horizontal ? 'top' : 'right';
  if (a.visible === false) o.display = false;
  if (a.gridLineWidth === 0) o.grid = { display: false }; else if (a.gridLineWidth) o.grid = { lineWidth: a.gridLineWidth, color: a.gridLineColor };
  if (a.labels?.enabled === false) o.ticks = { display: false };
  else if (a.labels?.formatter) o.ticks = { callback: hcCallback(a.labels.formatter) };
  else if (a.labels?.format) o.ticks = { callback(v) { return hcFormat(a.labels.format, { value: this.type === 'category' ? this.labels[v] : v }); } };
  if (a.tickInterval) o.ticks = { ...(o.ticks ?? {}), stepSize: a.tickInterval };
  if (a.plotBands) o.plotBands = a.plotBands;
  if (a.plotLines) o.plotLines = a.plotLines;
  if (a.categories) o.labels = a.categories;
  // stock panes: yAxis [{ height: '60%' }, { top: '65%', height: '35%' }] → axes in a stack
  if (!horizontal && a.height != null && pctOf(a.height) != null) { o.stack = 'panes'; o.stackWeight = pctOf(a.height) * 100; }
  out[id] = merge(out[id] ?? {}, o, extra);
}
function hcSeriesType(s, chartType, polar, hc) {
  const t = (s.type ?? chartType ?? 'line').toLowerCase();
  if (polar && (t === 'line' || t === 'area' || t === 'column')) return 'radar';
  // chart.options3d turns columns, bars, pies and scatters solid; chart.parallelCoordinates lines into parallel axes
  if (hc?.chart?.options3d?.enabled) { const d3 = { column: 'column3d', bar: 'bar3d', scatter: 'scatter3d' }[t]; if (d3) return d3; if (t === 'pie') return (s.innerSize ?? hc.plotOptions?.pie?.innerSize) ? 'doughnut3d' : 'pie3d'; }
  if (hc?.chart?.parallelCoordinates && (t === 'line' || t === 'spline')) return 'parallel';
  return HC_TYPES[t] ?? t;
}
/** Highcharts options → this package's configuration. */
export function fromHighcharts(input = {}) {
  const hc = merge(hcDefaults, input), ch = hc.chart ?? {}, chartType = (ch.type ?? 'line').toLowerCase(), polar = !!ch.polar;
  const po = hc.plotOptions ?? {}, sAll = po.series ?? {}, scales = {}, options = { plugins: {} }, labelsFromNames = [];
  const xAxes = arr(hc.xAxis), yAxes = arr(hc.yAxis), inverted = !!ch.inverted || chartType === 'bar';
  // Highcharts's xAxis is the axis of the categories: across a bar chart, it stands up
  const catId = (k) => (inverted ? (k ? `y${k}` : 'y') : k ? `x${k}` : 'x'), valId = (k) => (inverted ? (k ? `x${k}` : 'x') : k ? `y${k}` : 'y');
  xAxes.forEach((a, k) => hcAxis(a, catId(k), !inverted, scales));
  yAxes.forEach((a, k) => hcAxis(a, valId(k), inverted, scales));
  const labels = xAxes[0]?.categories ? [...xAxes[0].categories] : undefined;
  const stacking = sAll.stacking ?? po[chartType]?.stacking ?? po.column?.stacking ?? po.area?.stacking;
  const series = arr(hc.series);
  const datasets = series.map((s, k) => {
    const raw = (s.type ?? chartType).toLowerCase(), type = hcSeriesType(s, chartType, polar, hc), opt = { ...sAll, ...(po[raw] ?? {}), ...s };
    const ds = { label: s.name ?? (['sma', 'ema', 'wma', 'bollinger', 'macd', 'rsi', 'momentum'].includes(type) ? undefined : `Series ${k + 1}`) };
    if (s.id != null) ds.id = s.id;
    if (type !== hcSeriesType({}, chartType, polar, hc)) ds.type = type;
    let data = arr(s.data);
    // { name, y, drilldown } points with no categories: the names are the labels
    if (!labels && ['bar', 'line', 'pie', 'funnel', 'pyramid', 'item', 'radialBar'].includes(type) && data.length && data.every((d) => isObj(d) && d.name != null || (Array.isArray(d) && typeof d[0] === 'string'))) {
      data.forEach((d, i) => { labelsFromNames[i] = labelsFromNames[i] ?? String(Array.isArray(d) ? d[0] : d.name); });
      if (data.some((d) => isObj(d) && d.drilldown)) ds.drilldown = data.map((d) => (isObj(d) ? d.drilldown ?? null : null));
      if (data.some((d) => isObj(d) && d.color)) ds.backgroundColor = data.map((d) => (isObj(d) ? d.color : undefined) ?? null).map((c, i, a) => c ?? undefined);
      data = data.map((d) => (Array.isArray(d) ? d[1] : d.y));
    }
    if (raw === 'boxplot') ds.summary = true;
    if (raw === 'columnrange') data = data.map((d) => (Array.isArray(d) ? d.slice(-2) : isObj(d) ? [d.low, d.high] : d));
    if (raw === 'sankey') data = data.map((d) => (Array.isArray(d) ? { from: d[0], to: d[1], flow: d[2] } : d));
    if (raw === 'treemap' || raw === 'sunburst') data = data.map((d) => (isObj(d) ? { ...d, parent: d.parent, id: d.id, name: d.name, value: d.value } : d));
    if (raw === 'bubble') data = data.map((d) => (Array.isArray(d) ? { x: d[0], y: d[1], r: Math.sqrt(d[2] ?? 1) * 3 } : isObj(d) ? { x: d.x, y: d.y, r: Math.sqrt(d.z ?? 1) * 3 } : d));
    if (type === 'parallel') { const ys = yAxes; data = [data.map((v, d) => (ys[d]?.categories && typeof v === 'number' ? ys[d].categories[v] : v))]; }
    if (raw === 'networkgraph' || raw === 'organization') { const keys = opt.keys ?? ['from', 'to']; data = data.map((d) => (Array.isArray(d) ? Object.fromEntries(keys.map((k2, j) => [k2, d[j]])) : d)); if (s.nodes) ds.nodes = s.nodes; }
    if (raw === 'organization' && (opt.hangingIndent != null || ch.inverted)) ds.inverted = !!ch.inverted;
    if (raw === 'map' || raw === 'mapbubble' || raw === 'mappoint') {
      const jb = opt.joinBy, mapKey = Array.isArray(jb) ? jb[0] : jb, dataKey = Array.isArray(jb) ? jb[1] ?? jb[0] : jb;
      ds.map = s.mapData ?? ch.map; if (mapKey) ds.joinBy = mapKey;
      if (dataKey) data = data.map((d) => (isObj(d) && d[dataKey] != null ? { ...d, [mapKey]: d[dataKey], id: d.id ?? d[dataKey], value: d.value ?? d.z ?? d.y } : d));
      if (raw === 'mapbubble') { if (opt.minSize != null) ds.minSize = opt.minSize; if (opt.maxSize != null) ds.maxSize = opt.maxSize; }
      if (opt.nullColor) ds.nullColor = opt.nullColor;
      if (opt.dataLabels?.enabled) ds.labels = { display: true, ...(opt.dataLabels.format ? { formatter: (f) => hcFormat(opt.dataLabels.format, { point: { name: f.name, value: f.value } }) } : {}) };
    }
    ds.data = data;
    if (s.color) { ds.borderColor = s.color; ds.backgroundColor = ['line', 'radar'].includes(type) ? fill(s.color, raw.startsWith('area') ? 0.35 : 1) : s.color; }
    if (raw === 'area' || raw === 'areaspline') ds.fill = stacking ? (k ? '-1' : 'origin') : 'origin';
    if (raw === 'spline' || raw === 'areaspline') ds.tension = 0.4;
    if (s.step) ds.stepped = s.step === 'center' ? 'middle' : s.step === 'right' ? 'after' : 'before';
    if (opt.dashStyle && dash(opt.dashStyle)) ds.borderDash = dash(opt.dashStyle);
    if (opt.lineWidth != null) ds.borderWidth = opt.lineWidth;
    if (opt.marker?.enabled === false) ds.pointRadius = 0; else if (opt.marker?.radius != null) ds.pointRadius = opt.marker.radius;
    if (opt.marker?.symbol) ds.pointStyle = { circle: 'circle', square: 'rect', diamond: 'rectRot', triangle: 'triangle', 'triangle-down': 'triangle' }[opt.marker.symbol] ?? 'circle';
    if (s.visible === false) ds.hidden = true;
    if (s.yAxis != null) ds[inverted ? 'xAxisID' : 'yAxisID'] = typeof s.yAxis === 'number' ? valId(s.yAxis) : s.yAxis;
    if (s.xAxis != null) ds[inverted ? 'yAxisID' : 'xAxisID'] = typeof s.xAxis === 'number' ? catId(s.xAxis) : s.xAxis;
    if (s.stack != null) ds.stack = String(s.stack);
    if (opt.dataLabels?.enabled) ds.datalabels = { display: true, ...(opt.dataLabels.format ? { formatter: (v, c) => hcFormat(opt.dataLabels.format, { y: v, point: { y: v, name: c.chart.data.labels?.[c.dataIndex] }, percentage: c.percent }) } : {}), ...(opt.dataLabels.color ? { color: opt.dataLabels.color } : {}) };
    if (opt.colorByPoint && ['bar'].includes(type) && !s.color) { ds.backgroundColor = hc.colors ?? PALETTE; ds.colorByPoint = true; }
    if (type === 'pie') {
      const inner = pctOf(opt.innerSize); if (inner) ds.cutout = `${inner * 100}%`;
      if (opt.startAngle != null) ds.rotation = opt.startAngle;
      if (opt.startAngle != null && opt.endAngle != null) ds.circumference = opt.endAngle - opt.startAngle;
    }
    if (raw === 'gauge' || raw === 'solidgauge') {
      const pane = isObj(hc.pane) ? hc.pane : arr(hc.pane)[0] ?? {}, ya = yAxes[s.yAxis ?? 0] ?? {};
      Object.assign(ds, { min: ya.min ?? 0, max: ya.max ?? 100, startAngle: pane.startAngle ?? (raw === 'solidgauge' ? -90 : -150), endAngle: pane.endAngle ?? (raw === 'solidgauge' ? 90 : 150), bands: ya.plotBands, stops: ya.stops, ...(s.tooltip?.valueSuffix ? { unit: s.tooltip.valueSuffix } : {}) });
    }
    if (raw === 'waterfall') { ds.upColor = s.upColor ?? opt.upColor; ds.downColor = s.color ?? opt.color; }
    if (raw === 'candlestick' || raw === 'ohlc' || raw === 'hlc' || raw === 'heikinashi' || raw === 'hollowcandlestick') { if (opt.upColor) ds.upColor = opt.upColor; if (s.color) { ds.downColor = s.color; delete ds.backgroundColor; delete ds.borderColor; } if (opt.upLineColor) ds.upLineColor = opt.upLineColor; if (opt.lineColor) ds.lineColor = opt.lineColor; }
    if (raw === 'xrange') { ds.colorByPoint = opt.colorByPoint !== false && !s.color; }
    if (s.linkedTo != null) ds.linkedTo = s.linkedTo;
    if (s.params) ds.params = s.params;
    if (raw === 'item') { if (opt.startAngle != null) ds.startAngle = opt.startAngle; if (opt.endAngle != null) ds.endAngle = opt.endAngle; if (opt.rows) ds.rows = opt.rows; if (opt.startAngle == null && opt.endAngle == null) ds.layout = 'grid'; }
    if (raw === 'wordcloud' && opt.rotation) ds.rotation = opt.rotation;
    return ds;
  });
  const type = hcSeriesType({}, chartType, polar, hc);
  const o3 = ch.options3d;
  if (o3?.enabled) {
    const za = hc.zAxis ? arr(hc.zAxis)[0] : null, ax = (a) => (a ? { min: a.min ?? undefined, max: a.max ?? undefined, title: a.title?.text } : undefined);
    options.chart3d = { alpha: o3.alpha, beta: o3.beta, depth: po.pie?.depth ?? o3.depth, viewDistance: o3.viewDistance, ...(type === 'scatter3d' ? { axes: { x: ax(xAxes[0]), y: ax(yAxes[0]), z: ax(za) } } : {}) };
    if (po.column?.grouping === false || sAll.grouping === false) options.grouped = false;
  }
  if (type === 'gantt') options.scales = { ...(options.scales ?? {}), x: { ...(options.scales?.x ?? {}), type: options.scales?.x?.type ?? 'time' } };
  if (type === 'parallel') options.parallelAxes = yAxes.map((a) => ({ min: a.min ?? undefined, max: a.max ?? undefined, reversed: !!a.reversed }));
  const ownAxes = ['pie', 'heatmap', 'treemap', 'sunburst', 'funnel', 'pyramid', 'sankey', 'gauge', 'solidgauge', 'wordcloud', 'item', 'xrange', 'gantt', 'organization', 'treegraph', 'network', 'venn', 'map', 'pie3d', 'doughnut3d', 'column3d', 'bar3d', 'scatter3d', 'parallel'];
  if (inverted && !ownAxes.includes(type) && !(datasets.length && datasets.every((d) => ownAxes.includes(d.type ?? type)))) options.indexAxis = 'y';
  if (stacking) {
    const how = stacking === 'percent' ? 'percent' : true;
    const idx = inverted ? 'y' : 'x', val = idx === 'x' ? 'y' : 'x';
    scales[idx] = merge(scales[idx] ?? {}, { stacked: true });
    scales[val] = merge(scales[val] ?? {}, { stacked: how });
    for (const id of Object.keys(scales)) if (id !== idx && id.startsWith(val)) scales[id].stacked = how;
  }
  if (Object.keys(scales).length) options.scales = scales;
  // title, subtitle, legend, tooltip
  if (hc.title?.text) options.plugins.title = { display: true, text: hc.title.text, align: hc.title.align === 'left' ? 'start' : hc.title.align === 'right' ? 'end' : 'center' };
  if (hc.subtitle?.text) options.plugins.subtitle = { display: true, text: hc.subtitle.text };
  if (hc.legend) options.plugins.legend = { display: hc.legend.enabled !== false, ...(hc.legend.layout === 'vertical' ? { position: hc.legend.align === 'left' ? 'left' : 'right' } : hc.legend.verticalAlign === 'top' ? { position: 'top' } : { position: 'bottom' }) };
  else options.plugins.legend = { position: 'bottom', display: !['pie', 'treemap', 'sunburst', 'gauge', 'solidgauge', 'heatmap', 'funnel', 'pyramid', 'sankey', 'wordcloud', 'network', 'organization', 'treegraph', 'venn', 'map', 'gantt', 'surface'].includes(type) || type === 'item' };
  const tt = hc.tooltip ?? {};
  if (tt.enabled === false) options.plugins.tooltip = { enabled: false };
  else {
    const t = {};
    if (tt.shared) options.interaction = { mode: 'index', intersect: false }; else if (tt.shared === false) options.interaction = { mode: 'nearest', intersect: true };
    const pre = tt.valuePrefix ?? '', suf = tt.valueSuffix ?? '', dec = tt.valueDecimals;
    if (tt.pointFormat || pre || suf || dec != null) t.callbacks = { label: (c) => (tt.pointFormat ? hcFormat(tt.pointFormat, { point: { y: c.parsed.y, x: c.parsed.x, name: c.label, key: c.label, percentage: c.chart.getDatasetMeta(c.datasetIndex).shares?.[c.dataIndex] }, series: { name: c.dataset.label } }).trim() : `${c.dataset.label ? c.dataset.label + ': ' : ''}${pre}${dec != null && Number.isFinite(c.parsed.y) ? c.parsed.y.toFixed(dec) : c.formattedValue}${suf}`) };
    if (tt.formatter) t.callbacks = { ...(t.callbacks ?? {}), label: (c) => String(tt.formatter.call({ x: c.label, y: c.parsed.y, point: { name: c.label, y: c.parsed.y }, series: { name: c.dataset.label } }) ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '') };
    if (Object.keys(t).length) options.plugins.tooltip = t;
  }
  if (hc.colors) options.plugins.colors = { palette: hc.colors };
  if (ch.backgroundColor) options.background = ch.backgroundColor;
  if (ch.plotBackgroundColor) options.chartArea = { backgroundColor: ch.plotBackgroundColor };
  if (ch.style?.fontFamily) options.font = { family: ch.style.fontFamily };
  const zt = ch.zooming?.type ?? ch.zoomType;
  if (zt) options.plugins.zoom = { zoom: { drag: { enabled: true }, mode: zt }, pan: { enabled: !!(ch.panning?.enabled ?? ch.panning), mode: ch.panning?.type ?? zt, modifierKey: ch.panKey ?? 'shift' } };
  if (hc.exporting?.enabled !== false && (hc.exporting || input.exporting)) options.plugins.toolbar = { display: hc.exporting?.enabled !== false, buttons: zt ? ['zoomIn', 'zoomOut', 'reset', 'download'] : ['download'] };
  if (hc.navigator?.enabled) options.plugins.navigator = { enabled: true, height: hc.navigator.height ?? 40 };
  if (hc.rangeSelector?.enabled !== false && hc.rangeSelector) options.plugins.rangeSelector = { enabled: true, ...(hc.rangeSelector.buttons ? { buttons: hc.rangeSelector.buttons.map((b) => ({ type: b.type, count: b.count, text: b.text })) } : {}), ...(hc.rangeSelector.selected != null ? { selected: hc.rangeSelector.selected } : {}) };
  if (hc.drilldown?.series) options.drilldown = { series: hc.drilldown.series.map((s) => ({ ...s, type: s.type ? hcSeriesType(s, chartType, polar, hc) : undefined })) };
  if (hc.colorAxis) { const ca = arr(hc.colorAxis)[0]; options.colorAxis = { min: ca.min, max: ca.max, stops: ca.stops, minColor: ca.minColor, maxColor: ca.maxColor, dataClasses: ca.dataClasses, type: ca.type, reversed: ca.reversed }; }
  if (hc.annotations) {
    const list = [];
    for (const a of arr(hc.annotations)) {
      for (const l of a.labels ?? []) list.push({ type: 'label', xValue: l.point?.x, yValue: l.point?.y, content: l.text, backgroundColor: a.labelOptions?.backgroundColor ?? 'rgba(255,255,255,0.85)', borderColor: a.labelOptions?.borderColor ?? '#999', position: 'top', yAdjust: -6 });
      for (const sh of a.shapes ?? []) if (sh.type === 'circle' && sh.point) list.push({ type: 'point', xValue: sh.point.x, yValue: sh.point.y, radius: sh.r ?? 6, backgroundColor: sh.fill ?? 'transparent', borderColor: sh.stroke ?? '#e0793a', borderWidth: sh.strokeWidth ?? 2 });
    }
    options.plugins.annotation = { annotations: list };
  }
  if (hc.responsive?.rules) options.responsive = { rules: hc.responsive.rules.map((r) => ({ condition: r.condition, chartOptions: fromHighcharts({ ...r.chartOptions, chart: { type: chartType, ...(r.chartOptions?.chart ?? {}) } }).options })) };
  if (ch.animation === false || sAll.animation === false) options.animation = false;
  if (sAll.point?.events?.click || sAll.events?.click) { const f = sAll.point?.events?.click ?? sAll.events?.click; options.onClick = (e, els, chart) => { if (els[0]) f.call({ x: els[0].index, y: chart.getDatasetMeta(els[0].datasetIndex).parsed[els[0].index]?.value, category: chart.data.labels?.[els[0].index], series: { name: chart.data.datasets[els[0].datasetIndex].label } }, e); }; }
  if (labelsFromNames.length && !labels) { if (options.scales?.x) options.scales.x.type = options.scales.x.type ?? 'category'; }
  const data = { datasets };
  if (labels) data.labels = labels; else if (labelsFromNames.length) data.labels = labelsFromNames;
  // a heatmap's rows go up from the bottom unless reversed (the opposite of how this package writes it)
  if (type === 'heatmap') { if (labels) data.labels = labels; options.scales = { ...(options.scales ?? {}), y: { ...(options.scales?.y ?? {}), ...(yAxes[0]?.categories ? { labels: yAxes[0].categories } : {}), reverse: !yAxes[0]?.reversed } }; }
  return { type, data, options };
}

/** A Highcharts chart's handle: its series and axes, update(), redraw(), destroy() and the rest, on a Chart. */
class HighchartsChart {
  constructor(el, options, cb) {
    const host = target(el);
    if (!host) throw new Error('[clarity-charts] Highcharts.chart(el, options): no such element');
    const cfg = fromHighcharts(options);
    if (sizeOf(host, options.chart?.height)) cfg.options.maintainAspectRatio = false;
    this.container = host; this.options = options;
    this.chart = new Chart(host, cfg);
    cb?.call(this, this);
  }
  get series() {
    const c = this.chart;
    return c.data.datasets.map((ds, i) => ({
      name: ds.label, index: i, get visible() { return c.isDatasetVisible(i); }, get data() { return ds.data; },
      setData: (data, redraw = true) => { ds.data = data; if (redraw) c.update(); },
      addPoint: (point, redraw = true, shift = false) => { if (redraw) c.addPoint(i, point, { shift }); else { ds.data.push(point); if (shift) ds.data.shift(); } },
      setVisible: (v = !c.isDatasetVisible(i)) => { c.setDatasetVisibility(i, v); c.update(); }, hide: () => c.hide(i), show: () => c.show(i),
      update: (o) => { Object.assign(ds, fromHighcharts({ ...this.options, series: [{ ...this.options.series?.[i], ...o }] }).data.datasets[0]); c.update(); },
      remove: () => { c.data.datasets.splice(i, 1); c.update(); },
    }));
  }
  axis(id) { const c = this.chart; return { setExtremes: (min, max) => (min == null && max == null ? c.resetView() : c.setView(id, min, max)), getExtremes: () => { const v = c.getView(id); return v && { min: v.min, max: v.max, dataMin: v.dataMin, dataMax: v.dataMax }; } }; }
  get xAxis() { return Object.keys(this.chart.scales).filter((k) => k.startsWith('x')).map((k) => this.axis(k)); }
  get yAxis() { return Object.keys(this.chart.scales).filter((k) => k.startsWith('y')).map((k) => this.axis(k)); }
  addSeries(s, redraw = true) { const ds = fromHighcharts({ ...this.options, series: [s] }).data.datasets[0]; this.chart.data.datasets.push(ds); if (redraw) this.chart.update(); }
  update(o, redraw = true) { this.options = merge(this.options, o); const cfg = fromHighcharts(this.options); this.chart.config.type = cfg.type; this.chart.data = cfg.data; this.chart.options = cfg.options; if (redraw) this.chart.update(); }
  setTitle(title, subtitle) { this.update({ ...(title ? { title } : {}), ...(subtitle ? { subtitle } : {}) }); }
  redraw() { this.chart.update(); }
  reflow() { this.chart.resize(); }
  setSize(w, h) { this.chart.resize(w, h); }
  getCSV() { return this.chart.toCSV(); }
  getSVG() { return this.chart.toSVG(); }
  exportChart({ type = 'image/png', filename = 'chart' } = {}) { return this.chart.download(type.includes('svg') ? 'svg' : type.includes('jpeg') ? 'jpeg' : 'png', filename); }
  sonify(o) { return this.chart.sonify(o); }
  destroy() { this.chart.destroy(); }
}
/** Highcharts's way in: Highcharts.chart(el, options), .stockChart(), .setOptions(), .getOptions(). */
export const Highcharts = {
  chart: (el, options, cb) => new HighchartsChart(el, options, cb),
  ganttChart: (el, options, cb) => new HighchartsChart(el, merge({ chart: { type: 'gantt' }, legend: { enabled: false } }, options), cb),
  mapChart: (el, options, cb) => new HighchartsChart(el, merge({ chart: { type: 'map' } }, options), cb),
  stockChart: (el, options, cb) => new HighchartsChart(el, merge({ navigator: { enabled: true }, rangeSelector: { enabled: true, selected: 1 }, xAxis: { type: 'datetime' }, tooltip: { shared: true } }, options), cb),
  setOptions(o) { hcDefaults = merge(hcDefaults, o); return hcDefaults; },
  getOptions: () => hcDefaults,
  dateFormat: (pattern, t) => new Date(t).toISOString(),
  charts: [],
};

// ── ApexCharts ──────────────────────────────────────────────────────────────────────────────────
const APEX_TYPES = { line: 'line', area: 'line', bar: 'bar', pie: 'pie', donut: 'doughnut', radialBar: 'radialBar', polarArea: 'polarArea', radar: 'radar', scatter: 'scatter', bubble: 'bubble', heatmap: 'heatmap', treemap: 'treemap', candlestick: 'candlestick', boxPlot: 'boxplot', rangeBar: 'timeline', rangeArea: 'areaRange' };
const APEX_PATTERNS = { verticalLines: 'vertical', horizontalLines: 'horizontal', slantedLines: 'diagonal', squares: 'grid', circles: 'dots' };
const apexCallback = (fn) => (typeof fn === 'function' ? function (v) { return fn(this.type === 'category' ? this.labels[v] ?? v : v); } : undefined);
function apexAxis(a, horizontal) {
  if (!a) return {};
  const o = {};
  if (a.type === 'datetime') o.type = 'time'; else if (a.type === 'numeric') o.type = 'linear'; else if (a.logarithmic) o.type = 'logarithmic';
  if (a.title?.text) o.title = { display: true, text: a.title.text };
  if (a.min != null) o.min = a.min; if (a.max != null) o.max = a.max;
  if (a.reversed) o.reverse = true;
  if (a.opposite) o.position = horizontal ? 'top' : 'right';
  if (a.show === false) o.display = false;
  if (a.labels?.show === false) o.ticks = { display: false }; else if (a.labels?.formatter) o.ticks = { callback: apexCallback(a.labels.formatter) };
  if (a.tickAmount) o.ticks = { ...(o.ticks ?? {}), count: a.tickAmount + 1 };
  if (a.decimalsInFloat != null) o.ticks = { ...(o.ticks ?? {}), precision: a.decimalsInFloat };
  return o;
}
function apexType(t, o) { if (t === 'bar' && o.plotOptions?.bar?.isFunnel) return 'funnel'; return APEX_TYPES[t] ?? t; }
/** ApexCharts options → this package's configuration. */
export function fromApex(ax = {}) {
  const ch = ax.chart ?? {}, t0 = ch.type ?? 'line', type = apexType(t0, ax), po = ax.plotOptions ?? {}, options = { plugins: {} }, scales = {};
  const round = ['pie', 'doughnut', 'radialBar', 'polarArea'].includes(type);
  const horizontal = !!po.bar?.horizontal;
  let data;
  const strokeW = (k) => (Array.isArray(ax.stroke?.width) ? ax.stroke.width[k] : ax.stroke?.width);
  const curve = (k) => (Array.isArray(ax.stroke?.curve) ? ax.stroke.curve[k] : ax.stroke?.curve);
  if (round || type === 'funnel') {
    const values = type === 'funnel' ? arr(ax.series[0]?.data) : arr(ax.series);
    data = { labels: ax.labels ?? ax.xaxis?.categories ?? (type === 'funnel' ? values.map((d, i) => (isObj(d) ? d.x : ax.xaxis?.categories?.[i])) : undefined), datasets: [{ data: values.map((d) => (isObj(d) ? d.y : d)), ...(ax.colors ? { backgroundColor: ax.colors } : {}), ...(type === 'funnel' ? { shape: 'bars', label: ax.series[0]?.name } : {}) }] };
    if (type === 'doughnut' && po.pie?.donut?.size) data.datasets[0].cutout = po.pie.donut.size;
    if (po.pie?.startAngle != null) { data.datasets[0].rotation = po.pie.startAngle; if (po.pie.endAngle != null) data.datasets[0].circumference = po.pie.endAngle - po.pie.startAngle; }
    if (type === 'radialBar') { const r = po.radialBar ?? {}; Object.assign(data.datasets[0], { startAngle: r.startAngle ?? 0, endAngle: r.endAngle ?? 360, ...(r.hollow?.size ? { hollow: r.hollow.size } : {}), ...(r.track?.background ? { track: { background: r.track.background } } : {}), ...(r.dataLabels?.total?.show ? { total: { label: r.dataLabels.total.label ?? 'Total' } } : {}) }); }
  } else {
    const cats = ax.xaxis?.categories ?? ax.labels;
    const datasets = arr(ax.series).map((s, k) => {
      const st = s.type ? apexType(s.type, ax) : type, ds = { label: s.name ?? `Series ${k + 1}` };
      if (st !== type) ds.type = st;
      let d = arr(s.data);
      if (st === 'bubble') d = d.map((p) => (Array.isArray(p) ? { x: p[0], y: p[1], r: p[2] } : isObj(p) ? { x: p.x, y: p.y, r: p.z } : p));
      if (st === 'treemap') d = d.map((p) => (isObj(p) ? { name: p.x, value: p.y, ...(p.fillColor ? { color: p.fillColor } : {}) } : p));
      if (st === 'timeline' && !horizontal && t0 === 'rangeBar') { ds.type = 'bar'; data = data ?? { labels: d.map((p) => (isObj(p) ? p.x : undefined)) }; d = d.map((p) => (isObj(p) && Array.isArray(p.y) ? [p.y[0], p.y[1]] : p)); }
      if (['line', 'bar', 'scatter'].includes(st) && d.length && isObj(d[0]) && typeof d[0].x === 'string' && !cats && ax.xaxis?.type !== 'datetime') { data = data ?? { labels: d.map((p) => p.x) }; d = d.map((p) => p.y); }
      ds.data = d;
      const c = s.color ?? ax.colors?.[k];
      if (c && !po.bar?.distributed) { ds.borderColor = c; ds.backgroundColor = st === 'line' && (s.type ?? t0) === 'area' ? fill(c, ax.fill?.opacity ?? 0.35) : st === 'line' ? c : fill(c, ax.fill?.opacity ?? 1); }
      if ((s.type ?? t0) === 'area') ds.fill = ch.stacked ? (k ? '-1' : 'origin') : 'origin';
      const cv = curve(k);
      if (cv === 'smooth') ds.tension = 0.4; else if (cv === 'stepline') ds.stepped = true; else if (cv === 'monotoneCubic') ds.cubicInterpolationMode = 'monotone';
      if (strokeW(k) != null) ds.borderWidth = strokeW(k);
      const da = Array.isArray(ax.stroke?.dashArray) ? ax.stroke.dashArray[k] : ax.stroke?.dashArray;
      if (da) ds.borderDash = [da, da];
      if (ax.markers?.size != null) ds.pointRadius = Array.isArray(ax.markers.size) ? ax.markers.size[k] : ax.markers.size; else if (st === 'line') ds.pointRadius = 0;
      if (ax.fill?.type === 'gradient' || (Array.isArray(ax.fill?.type) && ax.fill.type[k] === 'gradient')) { const base = c ?? ['#3d7dd8', '#e0793a', '#2a9d8f', '#c94f7c'][k % 4], g = ax.fill.gradient ?? {}; ds.backgroundColor = { type: 'linear', angle: g.type === 'horizontal' ? 0 : 90, stops: [[0, fill(base, g.opacityFrom ?? 0.6)], [1, fill(base, g.opacityTo ?? 0.05)]] }; }
      if (ax.fill?.type === 'pattern') ds.backgroundColor = { pattern: APEX_PATTERNS[arr(ax.fill.pattern?.style)[k % Math.max(1, arr(ax.fill.pattern?.style).length)]] ?? 'diagonal', color: c ?? '#3d7dd8' };
      if (s.group) ds.stack = s.group;
      if (st === 'candlestick' && po.candlestick?.colors) { ds.upColor = po.candlestick.colors.upward; ds.downColor = po.candlestick.colors.downward; delete ds.backgroundColor; delete ds.borderColor; }
      if (st === 'boxplot' && po.boxPlot?.colors) { ds.backgroundColor = po.boxPlot.colors.upper; }
      if (st === 'heatmap') ds.spacing = 2;
      if (st === 'timeline' && po.bar?.distributed) ds.distributed = true;
      if (po.bar?.distributed && st === 'bar') ds.backgroundColor = ax.colors ?? undefined;
      if (po.bar?.borderRadius) ds.borderRadius = po.bar.borderRadius;
      if (po.bar?.columnWidth && pctOf(po.bar.columnWidth)) { ds.barPercentage = 1; ds.categoryPercentage = pctOf(po.bar.columnWidth); }
      if (po.bar?.barHeight && pctOf(po.bar.barHeight)) { ds.barPercentage = 1; ds.categoryPercentage = pctOf(po.bar.barHeight); }
      return ds;
    });
    data = { ...(data ?? {}), datasets };
    if (cats && !data.labels) data.labels = cats;
  }
  if (horizontal && type !== 'timeline') options.indexAxis = 'y';
  // axes
  const xa = apexAxis(ax.xaxis, !horizontal), ya = arr(ax.yaxis);
  if (Object.keys(xa).length) scales[horizontal ? 'y' : 'x'] = xa;
  ya.forEach((y, k) => { const o = apexAxis(y, !!horizontal); if (!Object.keys(o).length) return; scales[k ? `y${k}` : horizontal ? 'x' : 'y'] = o; });
  if (ya.length > 1) ya.forEach((y, k) => { if (y.seriesName) { const ds = data.datasets.find((d) => d.label === y.seriesName); if (ds && k) ds.yAxisID = `y${k}`; } else if (k && data.datasets[k]) data.datasets[k].yAxisID = `y${k}`; });
  if (ch.stacked) { const i = horizontal ? 'y' : 'x', v = horizontal ? 'x' : 'y'; scales[i] = { ...(scales[i] ?? {}), stacked: true }; scales[v] = { ...(scales[v] ?? {}), stacked: ch.stackType === '100%' ? 'percent' : true }; }
  if (ax.grid?.show === false) for (const k of ['x', 'y']) scales[k] = { ...(scales[k] ?? {}), grid: { display: false } };
  else if (ax.grid?.borderColor) for (const k of ['x', 'y']) scales[k] = { ...(scales[k] ?? {}), grid: { color: ax.grid.borderColor } };
  if (ax.grid?.xaxis?.lines?.show === false) scales.x = { ...(scales.x ?? {}), grid: { display: false } };
  if (Object.keys(scales).length && !round && !['treemap'].includes(type)) options.scales = scales;
  // the rest
  if (ax.title?.text) options.plugins.title = { display: true, text: ax.title.text, align: ax.title.align === 'left' ? 'start' : ax.title.align === 'right' ? 'end' : 'center' };
  if (ax.subtitle?.text) options.plugins.subtitle = { display: true, text: ax.subtitle.text };
  options.plugins.legend = { display: ax.legend?.show ?? (round || data.datasets.length > 1), position: ax.legend?.position ?? (round ? 'right' : 'bottom'), align: ax.legend?.horizontalAlign === 'left' ? 'start' : ax.legend?.horizontalAlign === 'right' ? 'end' : 'center' };
  if (ax.colors) options.plugins.colors = { palette: ax.colors };
  // as ApexCharts: labels on bars, cells and slices unless turned off; on lines only when asked for
  if (ax.dataLabels?.enabled ?? ['bar', 'heatmap', 'pie', 'doughnut', 'polarArea', 'funnel'].includes(type)) options.plugins.datalabels = { display: true, ...(round ? { percent: true } : {}), ...(ax.dataLabels?.formatter ? { formatter: (v, c) => ax.dataLabels.formatter(v, { seriesIndex: c.datasetIndex, dataPointIndex: c.dataIndex, w: { config: ax } }) } : {}), ...(ax.dataLabels?.style?.colors ? { color: ax.dataLabels.style.colors[0] } : {}) };
  if (ax.tooltip?.enabled === false) options.plugins.tooltip = { enabled: false };
  else {
    if (ax.tooltip?.shared !== false && ['line', 'area', 'bar'].includes(t0) && !horizontal) options.interaction = { mode: 'index', intersect: false };
    const yf = ax.tooltip?.y?.formatter;
    if (yf) options.plugins.tooltip = { callbacks: { label: (c) => `${c.dataset.label ? c.dataset.label + ': ' : ''}${yf(c.parsed.y, { seriesIndex: c.datasetIndex, dataPointIndex: c.dataIndex })}` } };
    if (ax.tooltip?.x?.format && options.scales?.x?.type === 'time') options.scales.x.time = { tooltipFormat: ax.tooltip.x.format.replace(/yy\b/g, 'yyyy').replace(/dd MMM/, 'd MMM') };
  }
  if (ax.theme) options.theme = { mode: ax.theme.mode ?? 'light', ...(ax.theme.palette ? { palette: ax.theme.palette } : {}), ...(ax.theme.monochrome ? { monochrome: ax.theme.monochrome } : {}) };
  if (ch.background && ch.background !== 'transparent') options.background = ch.background;
  if (ch.foreColor) options.color = ch.foreColor;
  if (ch.fontFamily) options.font = { family: ch.fontFamily };
  if (ch.animations?.enabled === false) options.animation = false;
  if (ch.sparkline?.enabled) options.sparkline = true;
  if (ch.group) options.group = ch.group;
  if (ch.id) options.id = ch.id;
  const timeX = ax.xaxis?.type === 'datetime' || ax.xaxis?.type === 'numeric';
  const zoomOn = ch.zoom?.enabled ?? (timeX && ['line', 'area', 'bar', 'candlestick', 'scatter', 'bubble', 'rangeArea'].includes(t0));
  if (zoomOn && !ch.brush?.enabled) options.plugins.zoom = { zoom: { drag: { enabled: true }, wheel: { enabled: !!ch.zoom?.allowMouseWheelZoom }, mode: ch.zoom?.type ?? 'x' }, pan: { enabled: true, mode: ch.zoom?.type ?? 'x' } };
  const showTools = ch.toolbar?.show ?? (!round && !ch.sparkline?.enabled && !ch.brush?.enabled);
  if (showTools) options.plugins.toolbar = { display: true, buttons: zoomOn ? ['zoomIn', 'zoomOut', 'pan', 'reset', 'download'] : ['download'] };
  if (ch.brush?.enabled) options.plugins.brush = { enabled: true, target: ch.brush.target, ...(ch.selection?.xaxis ? { selection: { min: ch.selection.xaxis.min, max: ch.selection.xaxis.max } } : {}) };
  if (type === 'heatmap' && po.heatmap?.colorScale) { const cs = po.heatmap.colorScale; options.colorAxis = { ...(cs.ranges?.length ? { dataClasses: cs.ranges.map((r) => ({ from: r.from, to: r.to, color: r.color, name: r.name })) } : {}), ...(cs.min != null ? { min: cs.min } : {}), ...(cs.max != null ? { max: cs.max } : {}), ...(cs.inverse ? { reversed: true } : {}) }; }
  if (ax.annotations) {
    const list = [], A = ax.annotations;
    for (const y of A.yaxis ?? []) list.push(y.y2 != null ? { type: 'box', yMin: y.y, yMax: y.y2, backgroundColor: fill(y.fillColor ?? '#3d7dd8', y.opacity ?? 0.15), label: y.label?.text ? { display: true, content: y.label.text, color: y.label.style?.color, backgroundColor: y.label.style?.background } : undefined } : { type: 'line', scaleID: horizontal ? 'x' : 'y', value: y.y, borderColor: y.borderColor ?? '#e0793a', borderDash: y.strokeDashArray ? [y.strokeDashArray, y.strokeDashArray] : undefined, label: y.label?.text ? { display: true, content: y.label.text, position: 'end', color: y.label.style?.color ?? '#fff', backgroundColor: y.label.style?.background ?? y.borderColor ?? '#e0793a' } : undefined });
    for (const x of A.xaxis ?? []) list.push(x.x2 != null ? { type: 'box', xMin: x.x, xMax: x.x2, backgroundColor: fill(x.fillColor ?? '#3d7dd8', x.opacity ?? 0.15), label: x.label?.text ? { display: true, content: x.label.text } : undefined } : { type: 'line', scaleID: horizontal ? 'y' : 'x', value: x.x, borderColor: x.borderColor ?? '#e0793a', label: x.label?.text ? { display: true, content: x.label.text, position: 'end', backgroundColor: x.label.style?.background ?? x.borderColor ?? '#e0793a' } : undefined });
    for (const p of A.points ?? []) list.push({ type: 'point', xValue: p.x, yValue: p.y, radius: p.marker?.size ?? 5, backgroundColor: p.marker?.fillColor ?? '#e0793a', borderColor: p.marker?.strokeColor ?? '#fff', label: p.label?.text ? { display: true, content: p.label.text, backgroundColor: p.label.style?.background ?? '#e0793a' } : undefined });
    options.plugins.annotation = { annotations: list };
  }
  if (ax.responsive) options.responsive = ax.responsive.map((r) => ({ breakpoint: r.breakpoint, options: fromApex({ ...ax, ...r.options, chart: { ...ch, ...(r.options?.chart ?? {}) }, responsive: undefined }).options }));
  if (ch.events?.dataPointSelection || ch.events?.click) { const f = ch.events.dataPointSelection ?? ch.events.click; options.onClick = (e, els) => { if (els[0]) f(e, null, { seriesIndex: els[0].datasetIndex, dataPointIndex: els[0].index, w: { config: ax } }); }; }
  if (ch.events?.zoomed) options.plugins.zoom = merge(options.plugins.zoom ?? {}, { zoom: { onZoomComplete: ({ chart }) => { const v = chart.getView('x'); ch.events.zoomed(null, { xaxis: { min: v.min, max: v.max } }); } } });
  return { type, data, options };
}

/** ApexCharts's way in: new ApexCharts(el, options).render(), and its methods. */
export class ApexCharts {
  static instances = new Map();
  static getChartByID(id) { return ApexCharts.instances.get(id) ?? null; }
  static exec(id, fn, ...args) { const c = ApexCharts.getChartByID(id); return c?.[fn]?.(...args); }
  constructor(el, options = {}) { this.el = target(el); this.opts = options; this.chart = null; }
  async render() {
    if (!this.el) throw new Error('[clarity-charts] new ApexCharts(el, options): no such element');
    const cfg = fromApex(this.opts);
    if (sizeOf(this.el, this.opts.chart?.height)) cfg.options.maintainAspectRatio = false;
    this.chart = new Chart(this.el, cfg);
    if (this.opts.chart?.id) ApexCharts.instances.set(this.opts.chart.id, this);
    this.opts.chart?.events?.mounted?.(this, { config: this.opts });
    return this;
  }
  _apply(redraw = true) { const cfg = fromApex(this.opts); this.chart.config.type = cfg.type; this.chart.data = cfg.data; this.chart.options = cfg.options; if (redraw) this.chart.update(); }
  async updateOptions(o, redraw = true) { this.opts = merge(this.opts, o); if (o.series) this.opts.series = o.series; this._apply(redraw); return this; }
  async updateSeries(series) { this.opts.series = series; this._apply(); return this; }
  async appendSeries(s) { this.opts.series = [...arr(this.opts.series), s]; this._apply(); return this; }
  async appendData(newData) { arr(newData).forEach((d, k) => { const s = this.opts.series?.[k]; if (s) s.data = [...arr(s.data), ...arr(d.data)]; }); this._apply(); return this; }
  _index(name) { return this.chart.data.datasets.findIndex((d) => d.label === name); }
  toggleSeries(name) { const i = this._index(name); if (i < 0) return; this.chart.setDatasetVisibility(i, !this.chart.isDatasetVisible(i)); this.chart.update(); return this.chart.isDatasetVisible(i); }
  showSeries(name) { const i = this._index(name); if (i >= 0) this.chart.show(i); }
  hideSeries(name) { const i = this._index(name); if (i >= 0) this.chart.hide(i); }
  resetSeries() { this.chart.metas.forEach((m) => { m.hiddenOverride = null; }); this.chart.resetView(); }
  zoomX(min, max) { this.chart.zoom({ x: [min, max] }, 'x'); }
  addXaxisAnnotation(a) { this.opts.annotations = { ...(this.opts.annotations ?? {}), xaxis: [...(this.opts.annotations?.xaxis ?? []), a] }; this._apply(); }
  addYaxisAnnotation(a) { this.opts.annotations = { ...(this.opts.annotations ?? {}), yaxis: [...(this.opts.annotations?.yaxis ?? []), a] }; this._apply(); }
  addPointAnnotation(a) { this.opts.annotations = { ...(this.opts.annotations ?? {}), points: [...(this.opts.annotations?.points ?? []), a] }; this._apply(); }
  clearAnnotations() { this.opts.annotations = {}; this._apply(); }
  async dataURI({ scale = 2 } = {}) { return { imgURI: await this.chart.toImage('image/png', 1, scale) }; }
  exportToCSV({ filename = 'chart' } = {}) { return this.chart.download('csv', filename); }
  destroy() { this.chart?.destroy(); if (this.opts.chart?.id) ApexCharts.instances.delete(this.opts.chart.id); }
}
