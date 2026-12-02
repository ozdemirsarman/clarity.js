// @clarity-js/charts — charts in markup. <Chart type data options /> takes Chart.js's
// configuration as state: change it and the chart moves to the new values. The shorter components
// (<LineChart>, <BarChart> …) take rows and the names of their fields and make that configuration.
//
//   <Chart type="line" data={ { labels, datasets: [{ label: 'Sales', data: sales }] } } options={ { plugins: { title: { display: true, text: 'Sales' } } } } />
//   <LineChart data={ months } x="month" y={ ["sales", "costs"] } title="Sales and costs" />

import { _component, effect, untrack, isReactive, onDispose } from '@ozsarman/clarityjs/runtime';
import { Chart as Core, merge } from './core.js';
import { bins as binsOf } from './shape.js';
import { formatNumber } from './format.js';

const read = (v) => (isReactive(v) ? v.get() : typeof v === 'function' && v.length === 0 ? v() : v);
const callback = (v) => { if (isReactive(v)) v = v.peek(); return typeof v === 'function' ? v : null; };
const field = (f) => (typeof f === 'function' ? f : (row) => (row == null ? undefined : row[f]));

/** <Chart type="bar" data={ … } options={ … } plugins={ [ … ] } height={ 320 } renderer="svg | canvas" onCreated={ (chart) => … } /> */
export function ChartView(props = {}) {
  return _component(() => {
    const host = document.createElement('div');
    host.className = 'clarity-chart' + (props.class ? ' ' + read(props.class) : '');
    host.style.position = 'relative'; host.style.width = '100%';
    let chart = null;
    effect(() => {
      const height = read(props.height), width = read(props.width);
      const cfg = { type: read(props.type) ?? 'bar', data: read(props.data) ?? { datasets: [] }, options: read(props.options) ?? {}, plugins: read(props.plugins) ?? [] };
      untrack(() => {
        if (height) host.style.height = typeof height === 'number' ? height + 'px' : height;
        if (width) host.style.width = typeof width === 'number' ? width + 'px' : width;
        const options = height ? merge(cfg.options, { maintainAspectRatio: false }) : cfg.options;
        const renderer = read(props.renderer);
        if (renderer) options.renderer = renderer;
        if (!chart || chart.type !== cfg.type || (renderer && (renderer === 'canvas') !== !!chart.canvas)) {
          chart?.destroy();
          chart = new Core(host, { ...cfg, options });
          callback(props.onCreated)?.(chart);
          if (props.ref && typeof props.ref === 'object' && 'current' in props.ref) props.ref.current = chart;
          else if (typeof props.ref === 'function') props.ref(chart);
        } else { chart.data = cfg.data; chart.options = options; chart.update(read(props.updateMode)); }
      });
    });
    onDispose(() => chart?.destroy());
    return host;
  }, 'Chart');
}

// ── the short ones ─────────────────────────────────────────────────────────────
const keysOf = (y) => (Array.isArray(y) ? y : [y ?? 'y']);
function common(props, extra = {}) {
  const title = read(props.title), yFormat = callback(props.yFormat), xFormat = callback(props.xFormat), onSelect = callback(props.onSelect);
  return merge({
    plugins: { title: { display: !!title, text: title ?? '' }, tooltip: yFormat ? { callbacks: { label: (c) => `${c.dataset.label ? c.dataset.label + ': ' : ''}${yFormat(c.parsed.y)}` } } : {} },
    scales: { y: yFormat ? { ticks: { callback: (v) => yFormat(v) } } : {}, x: xFormat ? { ticks: { callback(v, i) { return xFormat(this.type === 'category' ? (this.labels[v] ?? v) : v, i); } } } : {} },
    onClick: onSelect ? (e, els) => { if (els[0]) { const rows = read(props.data) ?? []; onSelect(rows[els[0].index], els[0].index); } } : undefined,
  }, extra, read(props.options) ?? {});
}
function series(props, make) {
  const rows = read(props.data) ?? [], labels = read(props.labels) ?? {}, colors = read(props.colors);
  return keysOf(read(props.y)).map((k, i) => ({ label: labels[k] ?? (typeof k === 'string' ? k : `Series ${i + 1}`), data: rows.map((r) => field(k)(r)), ...(colors ? { borderColor: colors[i % colors.length], backgroundColor: colors[i % colors.length] } : {}), ...make(k, i) }));
}
function short(type, props, build) {
  return ChartView({
    ...props,
    type: () => (typeof type === 'function' ? type() : type),
    data: () => build.data(),
    options: () => build.options(),
  });
}
const curveOf = (c) => (c === 'monotone' ? { cubicInterpolationMode: 'monotone' } : c === 'step' ? { stepped: 'middle' } : c === 'smooth' ? { tension: 0.35 } : {});

/** <LineChart data x y={ key | [keys] } curve="linear | smooth | monotone | step" area dots stacked title yFormat xFormat onSelect /> */
export const LineChart = (props = {}) => short('line', props, {
  data: () => { const rows = read(props.data) ?? [], many = rows.length > 40, area = !!read(props.area), stacked = !!read(props.stacked), dots = read(props.dots);
    return { labels: rows.map(field(read(props.x) ?? 'x')), datasets: series(props, (k, i) => ({ ...curveOf(read(props.curve)), fill: area ? (stacked && i ? '-1' : 'origin') : false, pointRadius: dots === false || (dots == null && many) ? 0 : 3, borderWidth: 2 })) }; },
  options: () => common(props, { scales: { y: { stacked: !!read(props.stacked), beginAtZero: !!read(props.zero) } }, plugins: { legend: { display: keysOf(read(props.y)).length > 1 } } }),
});
/** <AreaChart data x y stacked /> */
export const AreaChart = (props = {}) => LineChart({ ...props, area: true });
/** <BarChart data x y={ key | [keys] } stacked horizontal /> */
export const BarChart = (props = {}) => short('bar', props, {
  data: () => { const rows = read(props.data) ?? []; return { labels: rows.map(field(read(props.x) ?? 'x')), datasets: series(props, () => ({ borderRadius: 3 })) }; },
  options: () => { const h = !!read(props.horizontal), st = !!read(props.stacked), yf = callback(props.yFormat);
    return common(props, { indexAxis: h ? 'y' : 'x', scales: { x: { stacked: st, ...(h && yf ? { ticks: { callback: (v) => yf(v) } } : {}) }, y: { stacked: st, ...(h ? { ticks: {} } : {}) } }, plugins: { legend: { display: keysOf(read(props.y)).length > 1 } } }); },
});
/** <ScatterChart data x y size /> — size: a field that sets each dot's radius (a bubble chart). */
export const ScatterChart = (props = {}) => short(() => (read(props.size) ? 'bubble' : 'scatter'), props, {
  data: () => { const rows = read(props.data) ?? [], fx = field(read(props.x) ?? 'x'), size = read(props.size), max = size ? Math.max(1, ...rows.map((r) => Number(field(size)(r)) || 0)) : 1;
    return { datasets: keysOf(read(props.y)).map((k, i) => ({ label: (read(props.labels) ?? {})[k] ?? k, data: rows.map((r) => ({ x: Number(fx(r)), y: Number(field(k)(r)), ...(size ? { r: 3 + 12 * Math.sqrt((Number(field(size)(r)) || 0) / max) } : {}) })), ...(read(props.colors) ? { backgroundColor: read(props.colors)[i] } : {}) })) }; },
  options: () => common(props, { plugins: { legend: { display: keysOf(read(props.y)).length > 1 } } }),
});
/** <PieChart data label value donut={ 0 … 0.9 } half /> */
export const PieChart = (props = {}) => short(() => (Number(read(props.donut)) > 0 ? 'doughnut' : 'pie'), props, {
  data: () => { const rows = read(props.data) ?? []; return { labels: rows.map(field(read(props.label) ?? 'label')), datasets: [{ data: rows.map((r) => Number(field(read(props.value) ?? 'value')(r)) || 0), ...(read(props.colors) ? { backgroundColor: read(props.colors) } : {}) }] }; },
  options: () => { const d = Number(read(props.donut)) || 0, half = !!read(props.half);
    return common(props, { ...(d > 0 ? { cutout: Math.round(d * 100) + '%' } : {}), ...(half ? { circumference: 180, rotation: -90, aspectRatio: 2 } : {}), scales: undefined }); },
});
/** <Histogram values={ numbers } bins={ 12 } /> — how many values fall in each of a row of equal ranges. */
export const Histogram = (props = {}) => short('bar', props, {
  data: () => { const b = binsOf((read(props.values) ?? []).map(Number), Number(read(props.bins)) || 12);
    return { labels: b.map((x) => `${formatNumber(x.x0)}–${formatNumber(x.x1)}`), datasets: [{ label: read(props.label) ?? 'Count', data: b.map((x) => x.count), barPercentage: 1, categoryPercentage: 1, borderWidth: 1, borderColor: 'var(--clarity-chart-bg, #fff)' }] }; },
  options: () => common(props, { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }),
});
/** <Sparkline values={ numbers } width={ 120 } height={ 32 } /> — a small line beside a number: no axes, no legend. */
export const Sparkline = (props = {}) => {
  const node = short('line', { ...props, height: () => read(props.height) ?? 32, width: () => read(props.width) ?? 120 }, {
    data: () => { const v = (read(props.values) ?? []).map(Number); return { labels: v.map((_, i) => i), datasets: [{ data: v, borderWidth: 1.5, pointRadius: v.map((_, i) => (i === v.length - 1 ? 2.5 : 0)), cubicInterpolationMode: 'monotone', ...(read(props.color) ? { borderColor: read(props.color), backgroundColor: read(props.color) } : {}) }] }; },
    options: () => merge({ animation: { duration: 400 }, layout: { padding: 3 }, scales: { x: { display: false }, y: { display: false } }, plugins: { legend: { display: false }, tooltip: { enabled: false }, title: { display: false } }, events: [] }, read(props.options) ?? {}),
  });
  node.style.display = 'inline-block'; node.style.verticalAlign = 'middle';
  return node;
};
