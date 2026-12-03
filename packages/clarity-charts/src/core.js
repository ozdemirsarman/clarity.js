// @clarity-js/charts — the Chart: Chart.js's configuration and API, drawn by Clarity.
//
//   const chart = new Chart(el, {
//     type: 'bar',
//     data: { labels: ['Mon', 'Tue', 'Wed'], datasets: [{ label: 'Visits', data: [12, 19, 3] }] },
//     options: { plugins: { title: { display: true, text: 'This week' } }, scales: { y: { beginAtZero: true } } },
//   })
//   chart.data.datasets[0].data.push(7); chart.update()
//
// `el` is a container (the chart draws as SVG in it: accessible, drawn on a server too, allowed by a
// strict Content-Security-Policy) or a <canvas> (drawn on it, and `chart.ctx` is there for plugins
// that draw). Animations run on Clarity's shared clock, so `clock.pause()` / `clock.step()` hold and
// step them in tests.

import { frame } from '@ozsarman/clarityjs/game-loop';
import { reducedMotion } from '@ozsarman/clarityjs/motion';
import { svgPainter, canvasPainter, stringPainter, measureText } from './painter.js';
import { Axis, RadialAxis, toTime, formatTime, TIME_FORMATS } from './axes.js';
import { CONTROLLERS, parse, inRange, inAxisRange, centerOf, tipPoint, extentOf } from './controllers.js';
import { formatNumber } from './format.js';
import { BUILT_IN_PLUGINS, colorize } from './plugins.js';
import { resolveTheme, themeOptions, registerTheme, THEMES, PALETTES } from './themes.js';

export const VERSION = '1.1.0';
const RADIAL = new Set(['radar', 'polarArea']), ROUND = new Set(['pie', 'doughnut', 'polarArea']);

/** Easing by Chart.js's names. */
export const EASING = {
  linear: (t) => t, easeInQuad: (t) => t * t, easeOutQuad: (t) => t * (2 - t), easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInCubic: (t) => t ** 3, easeOutCubic: (t) => 1 - (1 - t) ** 3, easeInOutCubic: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  easeInQuart: (t) => t ** 4, easeOutQuart: (t) => 1 - (1 - t) ** 4, easeInOutQuart: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
  easeInQuint: (t) => t ** 5, easeOutQuint: (t) => 1 - (1 - t) ** 5, easeInOutQuint: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2),
  easeInSine: (t) => 1 - Math.cos((t * Math.PI) / 2), easeOutSine: (t) => Math.sin((t * Math.PI) / 2), easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  easeInExpo: (t) => (t === 0 ? 0 : 2 ** (10 * t - 10)), easeOutExpo: (t) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)), easeInOutExpo: (t) => (t === 0 || t === 1 ? t : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2),
  easeInCirc: (t) => 1 - Math.sqrt(1 - t * t), easeOutCirc: (t) => Math.sqrt(1 - (t - 1) ** 2), easeInOutCirc: (t) => (t < 0.5 ? (1 - Math.sqrt(1 - (2 * t) ** 2)) / 2 : (Math.sqrt(1 - (-2 * t + 2) ** 2) + 1) / 2),
  easeInBack: (t) => 2.70158 * t ** 3 - 1.70158 * t * t, easeOutBack: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2, easeInOutBack: (t) => { const c = 2.5949095; return t < 0.5 ? ((2 * t) ** 2 * ((c + 1) * 2 * t - c)) / 2 : ((2 * t - 2) ** 2 * ((c + 1) * (t * 2 - 2) + c) + 2) / 2; },
  easeInElastic: (t) => (t === 0 || t === 1 ? t : -(2 ** (10 * t - 10)) * Math.sin((t * 10 - 10.75) * ((2 * Math.PI) / 3))), easeOutElastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  easeInOutElastic: (t) => (t === 0 || t === 1 ? t : t < 0.5 ? -(2 ** (20 * t - 10) * Math.sin((20 * t - 11.125) * ((2 * Math.PI) / 4.5))) / 2 : (2 ** (-20 * t + 10) * Math.sin((20 * t - 11.125) * ((2 * Math.PI) / 4.5))) / 2 + 1),
  easeOutBounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
EASING.easeInBounce = (t) => 1 - EASING.easeOutBounce(1 - t);
EASING.easeInOutBounce = (t) => (t < 0.5 ? (1 - EASING.easeOutBounce(1 - 2 * t)) / 2 : (1 + EASING.easeOutBounce(2 * t - 1)) / 2);

/** Every chart starts from these (change them for all charts: Chart.defaults.font.size = 13). */
export const defaults = {
  responsive: true, maintainAspectRatio: true, aspectRatio: 2, resizeDelay: 0, devicePixelRatio: undefined, locale: undefined, renderer: 'svg',
  color: 'var(--clarity-chart-text, #5b6573)', borderColor: 'rgba(0,0,0,0.1)', backgroundColor: 'rgba(0,0,0,0.1)',
  font: { family: 'system-ui, -apple-system, "Segoe UI", sans-serif', size: 12, style: 'normal', weight: 'normal', lineHeight: 1.2 },
  layout: { padding: 0, autoPadding: true },
  animation: { duration: 1000, easing: 'easeOutQuart', delay: 0, loop: false, animateRotate: true, animateScale: false },
  interaction: { mode: 'nearest', intersect: true, axis: 'x', includeInvisible: false },
  hover: {},
  events: ['mousemove', 'mouseout', 'click', 'touchstart', 'touchmove'],
  elements: {
    point: { radius: 3, pointStyle: 'circle', borderWidth: 1, hitRadius: 1, hoverRadius: 4, hoverBorderWidth: 1, rotation: 0 },
    line: { tension: 0, borderWidth: 3, borderCapStyle: 'butt', borderDash: [], borderDashOffset: 0, borderJoinStyle: 'miter', cubicInterpolationMode: 'default', fill: false, stepped: false, spanGaps: false, showLine: true },
    bar: { borderWidth: 0, borderRadius: 0, borderSkipped: 'start', minBarLength: 0 },
    arc: { borderWidth: 2, borderColor: 'var(--clarity-chart-bg, #fff)', borderAlign: 'center', offset: 0, hoverOffset: 4, spacing: 0, borderJoinStyle: 'round' },
  },
  datasets: {
    bar: { categoryPercentage: 0.8, barPercentage: 0.9, grouped: true },
    scatter: { showLine: false },
    radar: { tension: 0 },
  },
  scales: {},
  plugins: {},
};
// what each type changes in the defaults
const OVERRIDES = {
  bar: { interaction: { mode: 'index', intersect: false } },
  line: { interaction: { mode: 'index', intersect: false } },
  pie: { aspectRatio: 1, interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: true } } },
  doughnut: { aspectRatio: 1, interaction: { mode: 'nearest', intersect: true } },
  polarArea: { aspectRatio: 1, interaction: { mode: 'nearest', intersect: true } },
  radar: { aspectRatio: 1, interaction: { mode: 'nearest', intersect: true } },
  scatter: { interaction: { mode: 'nearest', intersect: true } },
  bubble: { interaction: { mode: 'nearest', intersect: true } },
};
// the types and plugins beyond Chart.js, and the functions behind zoom, drilldown, CSV, saved views and sound, come
// from full.js (what '@clarity-js/charts' loads); '@clarity-js/charts/lite' is Chart.js's own and leaves them out
const registry = { plugins: [...BUILT_IN_PLUGINS], controllers: { ...CONTROLLERS }, scales: {}, extras: {} };
const need = (name) => registry.extras[name] ?? (() => { throw new Error(`[clarity-charts] chart.${name.replace(/By$/, '')}() is in the full package: import from '@clarity-js/charts', not '@clarity-js/charts/lite'`); });
// sparkline: the line alone, as small as a word (ApexCharts's chart.sparkline)
const SPARKLINE = { layout: { padding: 2 }, plugins: { legend: { display: false }, title: { display: false }, subtitle: { display: false } }, elements: { point: { radius: 0, hoverRadius: 3 } }, interaction: { mode: 'index', intersect: false } };
const sparkOn = (v) => v === true || !!v?.enabled;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && !(typeof Node !== 'undefined' && v instanceof Node);
export function merge(...objs) {
  const out = {};
  for (const o of objs) if (isObj(o)) for (const k in o) { if (o[k] === undefined) continue; out[k] = isObj(o[k]) && isObj(out[k]) ? merge(out[k], o[k]) : isObj(o[k]) ? merge(o[k]) : o[k]; }
  return out;
}
// a meta as Chart.js code reads it: meta.data (its elements as drawn), meta.hidden (null: as the dataset says)
function withAliases(meta) {
  Object.defineProperty(meta, 'data', { get: () => meta.drawn ?? meta.elements, enumerable: false });
  Object.defineProperty(meta, 'hidden', { get: () => meta.hiddenOverride, set: (v) => { meta.hiddenOverride = v == null ? null : !!v; }, enumerable: false });
  return meta;
}
const at = (v, i) => (Array.isArray(v) ? v[((i % v.length) + v.length) % v.length] : v);
let nextId = 0;

export class Chart {
  static defaults = defaults;
  static overrides = OVERRIDES;
  static instances = {};
  static version = VERSION;
  static registry = registry;
  static themes = THEMES;
  static palettes = PALETTES;
  /** Add a theme by name: Chart.registerTheme('ocean', { extends: 'dark', palette: [...], grid: '…' }). */
  static registerTheme(name, theme) { return registerTheme(name, theme); }
  /** Add plugins, controllers ({ id, controller }) or axis types ({ id, axis: class }) for every chart. */
  static register(...items) {
    for (const it of items.flat()) {
      if (!it) continue;
      if (it.controller) registry.controllers[it.id] = it.controller;
      else if (it.axis) registry.scales[it.id] = it.axis;
      else if (it.id && !registry.plugins.some((p) => p.id === it.id)) registry.plugins.push(it);
    }
  }
  static unregister(...items) { for (const it of items.flat()) { registry.plugins = registry.plugins.filter((p) => p !== it && p.id !== it?.id); if (it?.controller) delete registry.controllers[it.id]; } }
  /** The chart drawn in an element, a canvas, or by its id. */
  static getChart(key) {
    const el = typeof key === 'string' ? (Chart.instances[key] ? null : globalThis.document?.getElementById(key)) : key;
    if (typeof key === 'string' && Chart.instances[key]) return Chart.instances[key];
    if (!el) return null;
    return Object.values(Chart.instances).find((c) => (c.canvas && (c.canvas === el || c.canvas === el.canvas)) || (c.container === el && !c.canvas) || c.svg === el) ?? null;
  }

  constructor(item, config = {}) {
    let target = typeof item === 'string' ? globalThis.document?.getElementById(item) : item;
    if (target && typeof target.getContext === 'function' && target.canvas) target = target.canvas;
    if (!target) throw new Error('[clarity-charts] new Chart(el, config): el is not an element, a canvas or the id of one');
    if (Chart.getChart(target)) throw new Error('[clarity-charts] this element already has a chart: destroy() it first');
    this.id = String(nextId++);
    this.config = { type: config.type ?? 'bar', data: config.data ?? { datasets: [] }, options: config.options ?? {}, plugins: config.plugins ?? [] };
    const isCanvas = typeof target.getContext === 'function';
    const renderer = isCanvas ? 'canvas' : this.config.options.renderer ?? defaults.renderer;
    if (isCanvas) { this.canvas = target; this.container = target.parentElement ?? target; }
    else {
      this.container = target;
      if (renderer === 'canvas') { this.canvas = document.createElement('canvas'); target.appendChild(this.canvas); }
      else { this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); target.appendChild(this.svg); }
    }
    const surface = this.canvas ?? this.svg;
    surface.style.display = 'block'; surface.style.touchAction = 'pan-y';
    if (this.container !== surface && globalThis.getComputedStyle?.(this.container).position === 'static') this.container.style.position = 'relative';
    this.painter = this.canvas ? canvasPainter(this.canvas, { pixelRatio: this.config.options.devicePixelRatio }) : svgPainter(this.svg);
    this.ctx = this.painter.ctx ?? null;
    this.surface = surface;
    this.metas = []; this.scales = {}; this.boxes = []; this._active = []; this._hiddenIndices = new Set(); this._shown = new Map(); this.chartArea = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    this.width = 0; this.height = 0; this.attached = !!this.container.isConnected;
    Chart.instances[this.id] = this;
    this._plugins = [...registry.plugins, ...this.config.plugins];
    this.notify('install'); this.notify('beforeInit');
    this._listen();
    this._a11y();
    this.notify('afterInit');
    this.update();
  }

  get type() { return this.config.type; }
  get data() { return this.config.data; }
  set data(v) { this.config.data = v ?? { datasets: [] }; }
  /** The options as given (change them and call update()); the resolved ones are chart.resolved. */
  get options() { return this.config.options; }
  set options(v) { this.config.options = v ?? {}; }

  // ── options ───────────────────────────────────────────────────────────────
  _resolve(extra) {
    const type = this.type, user = this.config.options, ctl = registry.controllers[type];
    const theme = resolveTheme(extra?.theme ?? user.theme);
    const spark = sparkOn(extra?.sparkline ?? user.sparkline);
    const o = merge(defaults, OVERRIDES[type] ?? ctl?.defaults ?? {}, themeOptions(theme), spark ? SPARKLINE : {}, user, extra ?? {});
    o.theme = theme; o.sparkline = spark;
    // what each type in use sets for its datasets (a streamgraph's fill, a candlestick's colours …)
    for (const ds of this.data?.datasets ?? []) { const t = ds?.type ?? type, c = registry.controllers[t]; if (c?.datasetDefaults) o.datasets[t] = merge(c.datasetDefaults, o.datasets?.[t] ?? {}); }
    for (const p of this._plugins) if (p.defaults) o.plugins[p.id] = merge(p.defaults, o.plugins[p.id] ?? {});
    if (o.plugins.tooltip && !user.plugins?.tooltip?.mode) { o.plugins.tooltip.mode = o.interaction.mode; if (user.plugins?.tooltip?.intersect == null) o.plugins.tooltip.intersect = o.interaction.intersect; }
    o.locale = o.locale ?? (globalThis.navigator?.language || 'en-US');
    this.resolved = o;
    return o;
  }
  /** A dataset's option for a data point: the dataset's own, then options.datasets[type], then options.elements; a function is given the context, an array is read at the point's index. */
  option(meta, name, index, elementKey = null, fallback) {
    const o = this.resolved, ds = meta.dataset;
    let v = ds[name];
    if (v === undefined) v = o.datasets?.[meta.type]?.[name];
    if (v === undefined) v = o[meta.type]?.[name];
    if (v === undefined) v = this.config.options?.[name];        // Chart.js reads dataset options at the root of options too (cutout, rotation …)
    if (v === undefined && elementKey) v = o.elements?.[CONTROLLERS[meta.type]?.element ?? meta.controller.element]?.[elementKey];
    if (v === undefined && elementKey && meta.controller.element === 'point') v = o.elements?.line?.[elementKey];
    if (v === undefined) return fallback;
    if (typeof v === 'function' && !/^on|callback$/.test(name)) v = v(this._ctx(meta, index));
    return at(v, index);
  }
  _ctx(meta, index) { const p = meta.parsed?.[index]; return { chart: this, type: 'data', dataset: meta.dataset, datasetIndex: meta.index, dataIndex: index, index, raw: p?.raw, parsed: p ? { x: p.index, y: p.value, r: p.r } : undefined, active: this.isActive(meta.index, index), mode: this._mode }; }
  _colour(meta, name, index, fallbackIndex) { return this.option(meta, name, index, name) ?? meta.colors?.[name]?.[at(fallbackIndex, index)] ?? at(meta.colors?.[name], index); }
  pointOptions(meta, i) {
    const pick = (n, el, d) => this.option(meta, n, i, el, d);
    const bg = pick('pointBackgroundColor', null) ?? this.option(meta, 'backgroundColor', i, 'backgroundColor') ?? meta.auto?.backgroundColor ?? this.resolved.backgroundColor;
    const bc = pick('pointBorderColor', null) ?? this.option(meta, 'borderColor', i, 'borderColor') ?? meta.auto?.borderColor ?? this.resolved.borderColor;
    const isLine = meta.type === 'line' || meta.type === 'radar';
    return {
      pointStyle: pick('pointStyle', 'pointStyle', 'circle'), rotation: pick('pointRotation', 'rotation', 0),
      backgroundColor: bg, borderColor: bc, borderWidth: pick('pointBorderWidth', null) ?? (isLine ? this.option(meta, 'borderWidth', i, null) ?? 1 : this.option(meta, 'borderWidth', i, 'borderWidth', 1)),
      hoverRadius: pick('pointHoverRadius', null) ?? pick('hoverRadius', 'hoverRadius', 4), hitRadius: pick('pointHitRadius', null) ?? pick('hitRadius', 'hitRadius', 1),
      hoverBackgroundColor: pick('pointHoverBackgroundColor', null) ?? pick('hoverBackgroundColor', null) ?? bg, hoverBorderColor: pick('pointHoverBorderColor', null) ?? pick('hoverBorderColor', null) ?? bc,
      hoverBorderWidth: pick('pointHoverBorderWidth', null) ?? pick('hoverBorderWidth', 'hoverBorderWidth', 1),
    };
  }
  lineOptions(meta) {
    const pick = (n, d) => this.option(meta, n, 0, n, d);
    return {
      borderColor: this.option(meta, 'borderColor', 0, 'borderColor') ?? meta.auto?.borderColor ?? this.resolved.borderColor, backgroundColor: this.option(meta, 'backgroundColor', 0, 'backgroundColor') ?? meta.auto?.backgroundColor ?? this.resolved.backgroundColor,
      borderWidth: pick('borderWidth', 3), borderDash: pick('borderDash', []), borderDashOffset: pick('borderDashOffset', 0), borderCapStyle: pick('borderCapStyle', 'butt'), borderJoinStyle: pick('borderJoinStyle', 'miter'),
      tension: meta.dataset.lineTension ?? pick('tension', 0), stepped: pick('stepped', false), cubicInterpolationMode: pick('cubicInterpolationMode', 'default'), fill: pick('fill', false),
      spanGaps: meta.dataset.spanGaps ?? this.resolved.spanGaps ?? pick('spanGaps', false), showLine: meta.dataset.showLine ?? this.resolved.datasets?.[meta.type]?.showLine ?? this.resolved.showLine ?? true,
    };
  }
  barOptions(meta, i) {
    const pick = (n, d) => this.option(meta, n, i, n, d);
    const bg = this.option(meta, 'backgroundColor', i, 'backgroundColor') ?? at(meta.auto?.backgroundColor, i) ?? this.resolved.backgroundColor, bc = this.option(meta, 'borderColor', i, 'borderColor') ?? at(meta.auto?.borderColor, i) ?? this.resolved.borderColor;
    return { backgroundColor: bg, borderColor: bc, borderWidth: pick('borderWidth', 0), borderRadius: pick('borderRadius', 0), borderSkipped: pick('borderSkipped', 'start'), hoverBackgroundColor: pick('hoverBackgroundColor') ?? bg, hoverBorderColor: pick('hoverBorderColor') ?? bc, hoverBorderWidth: pick('hoverBorderWidth') ?? pick('borderWidth', 0) };
  }
  arcOptions(meta, i) {
    const pick = (n, d) => this.option(meta, n, i, n, d);
    const bg = this.option(meta, 'backgroundColor', i, 'backgroundColor') ?? at(meta.auto?.backgroundColor, i) ?? this.resolved.backgroundColor, bc = pick('borderColor', '#fff');
    return { backgroundColor: bg, borderColor: bc, borderWidth: pick('borderWidth', 2), hoverBackgroundColor: pick('hoverBackgroundColor') ?? bg, hoverBorderColor: pick('hoverBorderColor') ?? bc, hoverBorderWidth: pick('hoverBorderWidth') ?? pick('borderWidth', 2), offset: pick('offset', 0), hoverOffset: pick('hoverOffset', 4), spacing: pick('spacing', 0), borderJoinStyle: pick('borderJoinStyle', 'round') };
  }

  /** A data point's fill and outline, for any type: the dataset's own, else the colour it was given. */
  fillOf(meta, i) { return this.option(meta, 'backgroundColor', i, 'backgroundColor') ?? at(meta.auto?.backgroundColor, i) ?? this.resolved.backgroundColor; }
  strokeOf(meta, i) { return this.option(meta, 'borderColor', i, 'borderColor') ?? at(meta.auto?.borderColor, i) ?? this.resolved.borderColor; }

  // ── data → metas ─────────────────────────────────────────────────────────────
  _buildMetas() {
    const o = this.resolved, old = this.metas;
    this.metas = (this.data.datasets ?? []).map((ds, index) => {
      const type = ds.type ?? this.type, controller = registry.controllers[type] ?? CONTROLLERS[type];
      if (!controller) throw new Error(`[clarity-charts] no controller for type "${type}"${registry.extras.zoomBy ? '' : ' (the types beyond Chart.js\'s eight are in \'@clarity-js/charts\', not \'/lite\')'}: register one with Chart.register({ id, controller })`);
      const prev = old[index]?.dataset === ds ? old[index] : old[index];
      const indexAxis = controller.indexAxis ?? ds.indexAxis ?? o.datasets?.[type]?.indexAxis ?? o.indexAxis ?? 'x';
      const kind = controller.axes ?? (RADIAL.has(type) ? 'radial' : type === 'pie' || type === 'doughnut' ? 'none' : 'cartesian');
      const radial = kind === 'radial', round = kind === 'none';
      const xId = ds.xAxisID ?? 'x', yId = ds.yAxisID ?? 'y';
      return withAliases({
        index, dataset: ds, type, controller, chart: this, order: ds.order ?? controller.order ?? 0, stackName: ds.stack ?? '__default',
        indexAxis, iAxisID: radial ? 'r' : round ? null : indexAxis === 'y' ? yId : xId, vAxisID: radial ? 'r' : round ? null : indexAxis === 'y' ? xId : yId,
        hiddenOverride: prev?.hiddenOverride ?? null, elements: [], label: ds.label ?? '',
      });
    });
  }
  isDatasetVisible(i) { const m = this.metas[i]; if (!m) return false; return m.hiddenOverride != null ? !m.hiddenOverride : !m.dataset.hidden; }
  setDatasetVisibility(i, visible) { const m = this.metas[i]; if (m) m.hiddenOverride = !visible; }
  getDatasetMeta(i) { return this.metas[i]; }
  getVisibleDatasetCount() { return this.metas.filter((m, i) => this.isDatasetVisible(i)).length; }
  getSortedVisibleDatasetMetas() { return this.metas.filter((m) => this.isDatasetVisible(m.index)).sort((a, b) => a.order - b.order || a.index - b.index); }
  /** Hide or show one point of the data (a slice of a pie: what its legend toggles). */
  toggleDataVisibility(index) { if (this._hiddenIndices.has(index)) this._hiddenIndices.delete(index); else this._hiddenIndices.add(index); }
  getDataVisibility(index) { return !this._hiddenIndices.has(index); }
  hide(datasetIndex, dataIndex) { if (dataIndex != null) this._hiddenIndices.add(dataIndex); else this.setDatasetVisibility(datasetIndex, false); this.update('hide'); }
  show(datasetIndex, dataIndex) { if (dataIndex != null) this._hiddenIndices.delete(dataIndex); else this.setDatasetVisibility(datasetIndex, true); this.update('show'); }

  barGroups(meta) {
    const vx = this.scales[meta.vAxisID], stacked = !!vx?.options.stacked;
    const bars = this.getSortedVisibleDatasetMetas().filter((m) => m.type === meta.type && m.iAxisID === meta.iAxisID);
    if (meta.dataset.grouped === false || this.resolved.datasets?.bar?.grouped === false) return { count: 1, at: 0 };
    const keys = [];
    for (const m of bars) { const k = stacked ? m.vAxisID + '|' + m.stackName : m.index; if (!keys.includes(k)) keys.push(k); }
    const k = stacked ? meta.vAxisID + '|' + meta.stackName : meta.index;
    return { count: Math.max(1, keys.length), at: Math.max(0, keys.indexOf(k)) };
  }
  ringOf(meta) {
    const rings = this.getSortedVisibleDatasetMetas().filter((m) => m.type === meta.type).sort((a, b) => a.index - b.index);
    let before = 0, total = 0;
    for (const m of rings) { const w = m.dataset.weight ?? 1; if (m.index < meta.index) before += w; total += w; }
    return { before, weight: meta.dataset.weight ?? 1, total: total || 1 };
  }
  _stack() {
    for (const m of this.metas) { m.stack = null; m.stackMode = null; m.shares = null; }
    const groups = new Map();
    for (const m of this.getSortedVisibleDatasetMetas()) {
      if (ROUND.has(m.type) || m.type === 'radar' || m.type === 'bubble' || m.type === 'scatter' || !m.controller.stack) continue;
      const vx = this.scales[m.vAxisID];
      if (!vx?.options.stacked) continue;
      const key = m.vAxisID + '|' + m.iAxisID + '|' + (m.controller.element === 'point' ? '__line' + (m.dataset.stack ?? '') : m.stackName);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    }
    for (const [, list] of groups) {
      const how = this.scales[list[0].vAxisID].options.stacked;
      // percent (Highcharts's stacking: 'percent', ApexCharts's stackType: '100%'), expand (0 … 1),
      // and stream: a streamgraph's layers around a middle line
      if (how === 'percent' || how === '100%' || how === 'expand' || how === 'stream') {
        const totals = new Map(), at = new Map();
        for (const m of list) for (const p of m.parsed) if (Number.isFinite(p.value)) totals.set(p.index, (totals.get(p.index) ?? 0) + Math.abs(p.value));
        for (const m of list.sort((a, b) => a.order - b.order || a.index - b.index)) {
          m.stackMode = how;
          m.shares = m.parsed.map((p) => (Number.isFinite(p.value) ? (Math.abs(p.value) / (totals.get(p.index) || 1)) * 100 : NaN));
          m.stack = m.parsed.map((p, i) => {
            if (!Number.isFinite(p.value)) return null;
            const tot = totals.get(p.index) || 1, a = at.has(p.index) ? at.get(p.index) : how === 'stream' ? -tot / 2 : 0;
            const v = how === 'stream' ? Math.abs(p.value) : how === 'expand' ? m.shares[i] / 100 : m.shares[i];
            at.set(p.index, a + v);
            return [a, a + v];
          });
        }
        continue;
      }
      const up = new Map(), down = new Map(), single = list.some((m) => this.scales[m.vAxisID].options.stacked === 'single');
      for (const m of list.sort((a, b) => a.order - b.order || a.index - b.index)) {
        m.stack = m.parsed.map((p) => {
          if (!Number.isFinite(p.value)) return null;
          const map = single || p.value >= 0 ? up : down, a = map.get(p.index) ?? 0, b = a + p.value;
          map.set(p.index, b);
          return [a, b];
        });
      }
    }
  }

  // ── scales ────────────────────────────────────────────────────────────────────
  _buildScales() {
    const o = this.resolved, want = new Map();
    const labels = this.data.labels ?? [];
    for (const m of this.metas) {
      if (m.iAxisID == null) continue;
      if (m.iAxisID === 'r') { want.set('r', { type: 'radialLinear', axis: 'r' }); continue; }
      const indexType = m.type === 'scatter' || m.type === 'bubble' ? 'linear' : labels.length || (m.dataset.data ?? []).some((v) => typeof v === 'number' || v == null) ? 'category' : 'linear';
      const ia = m.indexAxis, va = ia === 'y' ? 'x' : 'y', extra = m.controller.scales?.(m, this) ?? {};
      if (!want.has(m.iAxisID)) want.set(m.iAxisID, { type: indexType, axis: ia, offset: m.type === 'bar' || undefined, ...extra.index });
      else { if (m.type === 'bar') want.get(m.iAxisID).offset = true; if (extra.index) Object.assign(want.get(m.iAxisID), extra.index); }
      if (!want.has(m.vAxisID)) want.set(m.vAxisID, { type: 'linear', axis: va, ...(m.type === 'bar' ? { beginAtZero: true } : {}), ...extra.value });
      else if (extra.value) Object.assign(want.get(m.vAxisID), extra.value);
    }
    for (const id in o.scales ?? {}) if (!want.has(id) && o.scales[id]?.display !== undefined || (!want.has(id) && o.scales[id]?.type)) want.set(id, { type: o.scales[id].type ?? 'linear', axis: o.scales[id].axis ?? (id[0] === 'y' ? 'y' : id[0] === 'r' ? 'r' : 'x') });
    const old = this.scales;
    this.scales = {};
    for (const [id, base] of want) {
      const opts = merge({ ticks: {}, grid: {}, border: {}, title: {} }, base, o.scales?.[id] ?? {});
      if (o.sparkline && o.scales?.[id]?.display == null) opts.display = false;
      // a zoomed or panned range (zoom, pan, the navigator, a range selector, a brush)
      const v = this._view?.[id];
      if (v) { if (v.min != null) opts.min = v.min; if (v.max != null) opts.max = v.max; }
      if (opts.type === 'time' || opts.type === 'timeseries') opts.offset = opts.offset ?? base.offset ?? false;
      if (opts.type === 'category') opts.offset = opts.offset ?? !!base.offset;
      const Cls = registry.scales[opts.type] ?? (opts.type === 'radialLinear' ? RadialAxis : Axis);
      const ax = old[id]?.constructor === Cls && old[id].type === opts.type ? Object.assign(old[id], { options: opts, type: opts.type, axis: opts.axis ?? old[id].axis, position: opts.position ?? old[id].position }) : new Cls(id, opts, this);
      if (opts.position) ax.position = opts.position;
      ax.offset = !!opts.offset;
      this.scales[id] = ax;
    }
  }

  // ── layout ────────────────────────────────────────────────────────────────────
  _size() {
    const o = this.resolved;
    const cw = this.container.clientWidth || this._lastWidth || 0;
    let w = this._fixedWidth ?? (o.responsive === false && this.canvas?.getAttribute('width') ? Number(this.canvas.getAttribute('width')) : cw) ?? 0;
    if (!w) w = Number(this.container.getAttribute?.('width')) || 640;
    let h = this._fixedHeight ?? (o.maintainAspectRatio === false ? this.container.clientHeight || 0 : 0);
    if (!h) h = Math.round(w / (o.aspectRatio || 2));
    return [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
  }
  addBox(box) { this.boxes.push(box); }
  // the largest point drawn (a bubble's radius, a line's point and its hover size), to keep inside the picture
  _pointEdge() {
    let r = 0;
    for (const m of this.getSortedVisibleDatasetMetas()) {
      if (m.controller.element !== 'point' || m.type === 'radar') continue;
      if (m.type === 'bubble') { for (const p of m.parsed) if (Number.isFinite(p.r)) r = Math.max(r, p.r); continue; }
      const pr = this.option(m, 'pointRadius', 0, 'radius', 3), hr = this.option(m, 'pointHoverRadius', 0, 'hoverRadius', 4);
      r = Math.max(r, Number(pr) || 0, Number(hr) || 0);
    }
    return r ? r + 2 : 0;
  }
  _layout() {
    const o = this.resolved, p = o.layout?.padding ?? 0, pad = typeof p === 'number' ? { left: p, top: p, right: p, bottom: p } : { left: 0, top: 0, right: 0, bottom: 0, ...p };
    // room a type asks for beyond its plot (the depth of 3D columns)
    const room = {};
    for (const m of this.metas) { const r = m.controller.reserve?.(this, m); if (r) for (const k in r) room[k] = Math.max(room[k] ?? 0, r[k] ?? 0); }
    for (const k in room) pad[k] += room[k];
    const area = { left: pad.left, top: pad.top, right: this.width - pad.right, bottom: this.height - pad.bottom };
    // title, subtitle and legend take their room from the edges, heaviest outermost
    for (const b of this.boxes.sort((a, c) => (c.weight ?? 0) - (a.weight ?? 0))) {
      if (b.position === 'chartArea') continue;
      const horizontal = b.position === 'top' || b.position === 'bottom';
      const size = b.size(horizontal ? area.right - area.left : area.bottom - area.top, horizontal);
      if (!size) { b.rect = null; continue; }
      if (b.position === 'top') { b.rect = { left: area.left, top: area.top, right: area.right, bottom: area.top + size }; area.top += size; }
      else if (b.position === 'bottom') { b.rect = { left: area.left, top: area.bottom - size, right: area.right, bottom: area.bottom }; area.bottom -= size; }
      else if (b.position === 'left') { b.rect = { left: area.left, top: area.top, right: area.left + size, bottom: area.bottom }; area.left += size; }
      else { b.rect = { left: area.right - size, top: area.top, right: area.right, bottom: area.bottom }; area.right -= size; }
    }
    const axes = Object.values(this.scales).filter((s) => s.axis !== 'r');
    // the axes: twice, since how high the x axis is changes how wide the y axis must be
    // autoPadding: room for the first and last tick labels and for the biggest point, so nothing is cut at the edge
    const edge = o.layout?.autoPadding === false ? 0 : this._pointEdge();
    for (let pass = 0; pass < 2; pass++) {
      const inner = { ...area };
      let leftAxes = 0, rightAxes = 0;
      // axes in a stack (options.stack, stackWeight) share one slot at their side, each a share of the height
      const stackW = new Map(), weightOf = (key) => axes.filter((a) => !a.isHorizontal() && a.position + '|' + a.options.stack === key).reduce((t, a) => t + (a.options.stackWeight ?? 1), 0);
      for (const ax of axes) if (!ax.isHorizontal()) {
        const key = ax.options.stack != null ? ax.position + '|' + ax.options.stack : null, len = (inner.bottom - inner.top) || 100;
        const s = ax.fit(this.painter, key ? (len * (ax.options.stackWeight ?? 1)) / weightOf(key) : len);
        let add = s;
        if (key) { const had = stackW.get(key) ?? 0; add = Math.max(0, s - had); stackW.set(key, Math.max(had, s)); }
        if (ax.position === 'left') { inner.left += add; leftAxes += add; } else { inner.right -= add; rightAxes += add; }
      }
      for (const ax of axes) if (ax.isHorizontal()) { const s = ax.fit(this.painter, (inner.right - inner.left) || 100); if (ax.position === 'top') inner.top += s; else inner.bottom -= s; }
      if (o.layout?.autoPadding !== false && axes.length) {
        let needL = edge, needR = edge, needT = edge, needB = edge;
        for (const ax of axes) {
          if (ax.options.display === false || ax.options.ticks?.display === false || !ax.ticks.length) continue;
          const f = ax.font();
          if (ax.isHorizontal() && !ax.offset && !ax.rotation) { needR = Math.max(needR, this.painter.measure(ax.ticks.at(-1).label, f) / 2 - rightAxes); needL = Math.max(needL, this.painter.measure(ax.ticks[0].label, f) / 2 - leftAxes); }
          if (!ax.isHorizontal() && !ax.offset) { needT = Math.max(needT, f.size * 0.6); needB = Math.max(needB, ax.position === 'left' || ax.position === 'right' ? f.size * 0.6 - (area.bottom - inner.bottom) : 0); }
        }
        inner.left += Math.max(0, needL); inner.right -= Math.max(0, needR); inner.top += Math.max(0, needT); inner.bottom -= Math.max(0, needB);
      }
      this.chartArea = { ...inner, width: inner.right - inner.left, height: inner.bottom - inner.top };
    }
    // place them, outward from the chart area
    const c = this.chartArea; let l = c.left, r = c.right, t = c.top, bt = c.bottom;
    const stacks = new Map();
    for (const ax of axes) {
      if (!ax.isHorizontal() && ax.options.stack != null) {
        const key = ax.position + '|' + ax.options.stack;
        let g = stacks.get(key);
        if (!g) {
          const members = axes.filter((a) => !a.isHorizontal() && a.position + '|' + a.options.stack === key), size = Math.max(...members.map((a) => a.size ?? 0));
          g = { x: ax.position === 'left' ? l - size : r, size, total: members.reduce((s, a) => s + (a.options.stackWeight ?? 1), 0), placed: c.top };
          if (ax.position === 'left') l -= size; else r += size;
          stacks.set(key, g);
        }
        const gap = ax.options.stackGap ?? Math.max(12, (ax.font().size ?? 12) * 1.2 + 4), n = axes.filter((a) => !a.isHorizontal() && a.position + '|' + a.options.stack === key).length;
        const hgt = ((c.height - gap * (n - 1)) * (ax.options.stackWeight ?? 1)) / g.total;
        ax.setBox(g.x, g.placed, g.x + g.size, g.placed + hgt); g.placed += hgt + gap;
        ax.buildTicks(hgt);
        continue;
      }
      if (ax.position === 'left') { ax.setBox(l - ax.size, c.top, l, c.bottom); l -= ax.size; }
      else if (ax.position === 'right') { ax.setBox(r, c.top, r + ax.size, c.bottom); r += ax.size; }
      else if (ax.position === 'top') { ax.setBox(c.left, t - ax.size, c.right, t); t -= ax.size; }
      else { ax.setBox(c.left, bt, c.right, bt + ax.size); bt += ax.size; }
      ax.buildTicks(ax.isHorizontal() ? c.width : c.height);
    }
    if (this.scales.r) this.scales.r.setCenter(this.chartArea, Math.max(this.data.labels?.length ?? 0, ...this.metas.map((m) => m.parsed?.length ?? 0)));
  }

  // ── update and draw ─────────────────────────────────────────────────────────
  /**
   * Read data and options again and draw. mode: 'none' (no animation), 'active', 'resize',
   * 'reset' (from the starting state), 'show', 'hide', or nothing (animate).
   */
  update(mode) {
    if (this._destroyed) return;
    this._mode = mode; this._updates = (this._updates ?? 0) + 1;
    let o = this._resolve();
    if (this.notify('beforeUpdate', { mode, cancelable: true }) === false) return;
    let [w, h] = this._size();
    // responsive rules: Highcharts's { rules: [{ condition: { maxWidth }, chartOptions }] } or ApexCharts's [{ breakpoint, options }]
    const rule = responsiveRule(o.responsive, w, h, this);
    if (rule) { o = this._resolve(rule); [w, h] = this._size(); }
    this.activeRule = rule;
    if (w !== this.width || h !== this.height) { this.width = w; this.height = h; this.painter.size(w, h); }
    this._buildMetas();
    this._buildScales();
    colorize(this);
    // a type may read its own data (candles, boxes, cells, flows …); indicators read another dataset's, so come last
    const read = (m) => { m.parsed = m.controller.parse ? m.controller.parse(this, m, parse) : parse(this, m); m.decimated = null; };
    for (const m of this.metas) if (!m.controller.derived) read(m);
    for (const m of this.metas) if (m.controller.derived) read(m);
    this.notify('afterParse');
    this._timeseries();
    this._stack();
    const visible = this.getSortedVisibleDatasetMetas();
    for (const ax of Object.values(this.scales)) ax.determineDataLimits(visible.filter((m) => m.iAxisID === ax.id || m.vAxisID === ax.id));
    this.boxes = [];
    this.notify('beforeLayout');
    this._layout();
    this.notify('afterLayout');
    this.notify('beforeDatasetsUpdate', { mode });
    for (const m of this.metas) {
      this.notify('beforeDatasetUpdate', { meta: m, index: m.index, mode });
      m.controller.update(this, m, mode);
      if (!this.isDatasetVisible(m.index)) for (const e of m.elements) e.skip = e.hidden = true;
      this.notify('afterDatasetUpdate', { meta: m, index: m.index, mode });
    }
    this.notify('afterDatasetsUpdate', { mode });
    this.notify('afterUpdate', { mode });
    this._animate(mode);
    this._a11yUpdate();
  }
  _timeseries() {
    for (const ax of Object.values(this.scales)) if (ax.type === 'timeseries') {
      const all = new Set(); for (const m of this.metas) if (m.iAxisID === ax.id) for (const p of m.parsed) if (Number.isFinite(p.index)) all.add(p.index);
      ax._series = [...all].sort((a, b) => a - b);
    }
  }
  _animate(mode) {
    const o = this.resolved, anim = o.animation;
    const off = anim === false || mode === 'none' || mode === 'active' || mode === 'resize' || !anim || anim.duration === 0 || reducedMotion.peek();
    const keys = ['x', 'y', 'base', 'width', 'height', 'radius', 'startAngle', 'endAngle', 'innerRadius', 'outerRadius', 'cx', 'cy', 'x2', 'y2', 'open', 'high', 'low', 'close', 'q1', 'q3', 'median', 'wlo', 'whi', 'grow', 'angle'];
    const plan = [];
    for (const m of this.metas) for (const target of m.elements) {
      const id = m.index + ':' + target.index, was = this._shown.get(id);
      const from = mode === 'reset' || !was ? m.controller.initial?.(target, m, this) ?? target : was;
      plan.push({ m, target, from, id });
    }
    this._stopAnim?.();
    const commit = (t) => {
      for (const { m, target, from, id } of plan) {
        const e = { ...target };
        if (t < 1) for (const k of keys) if (Number.isFinite(from[k]) && Number.isFinite(target[k])) e[k] = from[k] + (target[k] - from[k]) * t;
        this._shown.set(id, e);
        const list = m._current ?? (m._current = []);
        list.length = m.elements.length;
        list[m.elements.indexOf(target)] = e;
      }
      for (const m of this.metas) { m.drawn = m._current ?? m.elements; m._current = null; }
    };
    if (off) { commit(1); this.draw(); anim?.onComplete?.call(this, { chart: this, initial: !this._drawnOnce, numSteps: 0, currentStep: 0 }); this._drawnOnce = true; return; }
    const duration = Math.max(1, anim.duration ?? 1000) / 1000, ease = typeof anim.easing === 'function' ? anim.easing : EASING[anim.easing] ?? EASING.easeOutQuart;
    const delay = anim.delay ?? 0;
    let elapsed = 0;
    const step = (dt) => {
      elapsed += dt;
      const per = (p) => { const d = (typeof delay === 'function' ? delay({ chart: this, type: 'data', dataIndex: p.target.index, datasetIndex: p.m.index }) : delay) / 1000; return Math.min(1, Math.max(0, (elapsed - d) / duration)); };
      const longest = Math.max(...plan.map((p) => (typeof delay === 'function' ? delay({ chart: this, type: 'data', dataIndex: p.target.index, datasetIndex: p.m.index }) : delay) / 1000), 0) + duration;
      for (const p of plan) p.t = ease(per(p));
      for (const { m, target, from, id, t } of plan) {
        const e = { ...target };
        if (t < 1) for (const k of keys) if (Number.isFinite(from[k]) && Number.isFinite(target[k])) e[k] = from[k] + (target[k] - from[k]) * t;
        this._shown.set(id, e);
        (m._current ?? (m._current = new Array(m.elements.length)))[m.elements.indexOf(target)] = e;
      }
      for (const m of this.metas) { m.drawn = m._current ?? m.elements; m._current = null; }
      this.draw();
      anim.onProgress?.call(this, { chart: this, initial: !this._drawnOnce, currentStep: elapsed, numSteps: longest });
      if (elapsed >= longest) {
        if (anim.loop) { elapsed = 0; return true; }
        this._stopAnim = null; anim.onComplete?.call(this, { chart: this, initial: !this._drawnOnce, numSteps: longest, currentStep: elapsed }); this._drawnOnce = true;
        return false;
      }
      return true;
    };
    step(0);
    const stop = frame((dt) => { if (step(dt) === false) stop(); }, { own: false });
    this._stopAnim = () => { stop(); this._stopAnim = null; };
  }
  /** Stop a running animation where it is. */
  stop() { this._stopAnim?.(); return this; }
  /** Draw again as things stand, without reading data and options. */
  render() { this.draw(); }
  /** Back to the starting state of the animations (bars at their base), then update() grows them again. */
  reset() { this._shown.clear(); this.update('reset'); }
  draw() {
    if (this._destroyed) return;
    const p = this.painter, area = this.chartArea;
    p.clear(); p.size(this.width, this.height);
    if (this.notify('beforeDraw', { cancelable: true }) === false) return;
    for (const name of ['background', 'grid', 'fill', 'datasets', 'axes', 'boxes', 'over']) p.layer(name);
    p.layer('background');
    const bg = this.resolved.background ?? this.resolved.theme?.background;
    if (bg) p.rect(0, 0, this.width, this.height, { fill: bg });
    const plotBg = this.resolved.chartArea?.backgroundColor;
    if (plotBg && area.right > area.left) p.rect(area.left, area.top, area.right - area.left, area.bottom - area.top, { fill: plotBg });
    p.layer('grid');
    for (const ax of Object.values(this.scales)) ax.draw(p, area);
    const margin = 2;
    p.layer('datasets');
    this.clip = this.resolved.clip === false ? null : p.clipRect(area.left - margin, area.top - margin, area.right - area.left + margin * 2, area.bottom - area.top + margin * 2);
    p.layer('fill');
    if (this.notify('beforeDatasetsDraw', { cancelable: true }) !== false) {
      p.layer('datasets');
      // lower `order` is drawn last, on top
      for (const m of this.getSortedVisibleDatasetMetas().slice().reverse()) {
        if (this.notify('beforeDatasetDraw', { meta: m, index: m.index, cancelable: true }) === false) continue;
        const keep = m.elements; m.elements = m.drawn ?? m.elements;
        p.layer('datasets');
        m.controller.draw(p, m, this);
        m.elements = keep;
        this.notify('afterDatasetDraw', { meta: m, index: m.index });
      }
      this.notify('afterDatasetsDraw');
    }
    p.layer('boxes');
    for (const b of this.boxes) if (b.rect || b.position === 'chartArea') b.draw(p, b.rect ?? area);
    p.layer('over');
    this.notify('afterDraw');
    this._shownElements = this.metas.map((m) => m.drawn ?? m.elements);
  }
  /** Change the size by hand (a responsive chart follows its container by itself). */
  resize(width, height) {
    this._fixedWidth = width ?? undefined; this._fixedHeight = height ?? undefined;
    const before = [this.width, this.height];
    this.update('resize');
    if (before[0] !== this.width || before[1] !== this.height) { this.notify('resize', { size: { width: this.width, height: this.height } }); this.resolved.onResize?.(this, { width: this.width, height: this.height }); }
  }
  clear() { this.painter.clear(); return this; }
  destroy() {
    if (this._destroyed) return;
    this.notify('beforeDestroy');
    this._stopAnim?.(); this._ro?.disconnect();
    for (const [t, f] of this._listeners ?? []) this.surface.removeEventListener(t, f);
    this._tipEl?.remove(); this._a11yEl?.remove();
    if (this.svg) this.svg.remove(); else if (this.canvas && this.canvas.parentElement === this.container && this._madeCanvas) this.canvas.remove(); else this.painter.clear();
    delete Chart.instances[this.id];
    this._destroyed = true;
    this.notify('afterDestroy'); this.notify('uninstall');
  }

  // ── plugins ───────────────────────────────────────────────────────────────────
  /** Call a hook on every plugin; a plugin that returns false from a cancelable hook stops it. */
  notify(hook, args = {}) {
    const off = this.config.options?.plugins ?? {};
    let ok = true;
    for (const p of this._plugins ?? []) {
      if (typeof p[hook] !== 'function') continue;
      if (off[p.id] === false) continue;
      const r = p[hook](this, args, this.resolved?.plugins?.[p.id] ?? {});
      if (r === false && args.cancelable) ok = false;
    }
    return ok;
  }

  // ── interaction ─────────────────────────────────────────────────────────────
  isActive(d, i) { return this._active.some((a) => a.datasetIndex === d && a.index === i); }
  getActiveElements() { return this._active.map((a) => ({ ...a, element: this._elementAt(a.datasetIndex, a.index) })); }
  setActiveElements(list) { this._active = (list ?? []).map((a) => ({ datasetIndex: a.datasetIndex, index: a.index })); this.draw(); this._tip?.(); }
  _elementAt(d, i) { const els = this._shownElements?.[d] ?? this.metas[d]?.elements ?? []; return els.find((e) => e.index === i) ?? null; }
  isPointInArea(p) { const a = this.chartArea; return p.x >= a.left - 0.5 && p.x <= a.right + 0.5 && p.y >= a.top - 0.5 && p.y <= a.bottom + 0.5; }
  /**
   * The elements an event points at, by Chart.js's modes: 'point', 'nearest', 'index', 'dataset',
   * 'x', 'y'. options: { intersect, axis: 'x' | 'y' | 'xy' | 'r', includeInvisible }.
   * → [{ element, datasetIndex, index }]
   */
  getElementsAtEventForMode(e, mode = 'nearest', options = {}, useFinal = false) {
    const pos = e && 'x' in e && !('clientX' in e && !('native' in e)) ? { x: e.x, y: e.y } : this._pos(e);
    const intersect = options.intersect ?? true, axis = options.axis ?? 'xy';
    const all = [];
    this.metas.forEach((m, d) => { if (!this.isDatasetVisible(d) && !options.includeInvisible) return; for (const el of (useFinal ? m.elements : this._shownElements?.[d] ?? m.elements)) if (!el.skip) all.push({ element: el, datasetIndex: d, index: el.index }); });
    const dist = (el) => { const c = centerOf(el); return axis === 'x' ? Math.abs(c.x - pos.x) : axis === 'y' ? Math.abs(c.y - pos.y) : Math.hypot(c.x - pos.x, c.y - pos.y); };
    const hits = all.filter((h) => inRange(h.element, pos.x, pos.y));
    if (mode === 'point') return hits;
    if (mode === 'x' || mode === 'y') return all.filter((h) => inAxisRange(h.element, mode, mode === 'x' ? pos.x : pos.y));
    let pool = intersect ? hits : all.filter((h) => this.isPointInArea(pos) || h.element.kind === 'arc');
    if (!pool.length) return [];
    if (mode === 'nearest') { const best = Math.min(...pool.map((h) => dist(h.element))); return pool.filter((h) => Math.abs(dist(h.element) - best) < 1e-6).slice(0, axis === 'xy' ? 1 : undefined); }
    const nearest = pool.reduce((a, b) => (dist(b.element) < dist(a.element) ? b : a));
    if (mode === 'dataset') return all.filter((h) => h.datasetIndex === nearest.datasetIndex);
    if (mode === 'index') return all.filter((h) => h.index === nearest.index);
    return [nearest];
  }
  _pos(e) {
    const b = this.surface.getBoundingClientRect?.() ?? { left: 0, top: 0, width: this.width, height: this.height };
    const sx = b.width ? this.width / b.width : 1, sy = b.height ? this.height / b.height : 1;
    return { x: (e.clientX - b.left) * sx, y: (e.clientY - b.top) * sy };
  }
  _listen() {
    const s = this.surface, o = () => this.resolved ?? defaults;
    const handle = (native, type) => {
      if (!(o().events ?? defaults.events).includes(type) && type !== 'keyboard') return;
      const { x, y } = this._pos(native), event = { type, x, y, native, chart: this };
      if (this.notify('beforeEvent', { event, cancelable: true, inChartArea: this.isPointInArea(event) }) === false) return;
      const box = this.boxes.find((b) => b.rect && b.handle && x >= b.rect.left && x <= b.rect.right && y >= b.rect.top && y <= b.rect.bottom);
      if (box?.handle(event)) { this.notify('afterEvent', { event }); return; }
      const hov = o().hover ?? {}, inter = o().interaction ?? {};
      const els = type === 'mouseout' ? [] : this.getElementsAtEventForMode(event, hov.mode ?? inter.mode, { intersect: hov.intersect ?? inter.intersect, axis: hov.axis ?? inter.axis });
      const changed = els.length !== this._active.length || els.some((a, k) => a.datasetIndex !== this._active[k]?.datasetIndex || a.index !== this._active[k]?.index);
      if (changed) { this._active = els.map((a) => ({ datasetIndex: a.datasetIndex, index: a.index })); this._mode = 'active'; this.draw(); }
      this.notify('tooltipEvent', { event, elements: els });
      if (type === 'mousemove') o().onHover?.call(this, event, els, this);
      if (type === 'click') o().onClick?.call(this, event, els, this);
      s.style.cursor = (o().onClick && els.length) || box ? 'pointer' : '';
      this.notify('afterEvent', { event, changed });
    };
    const on = (t, f) => { s.addEventListener(t, f); (this._listeners ??= []).push([t, f]); };
    on('pointermove', (e) => handle(e, e.pointerType === 'touch' ? 'touchmove' : 'mousemove'));
    on('pointerdown', (e) => { if (e.pointerType === 'touch') handle(e, 'touchstart'); });
    on('pointerleave', (e) => handle(e, 'mouseout'));
    on('click', (e) => handle(e, 'click'));
    // the keyboard: arrows go along the points, Enter is a click
    on('keydown', (e) => {
      const flat = this._keyOrder();
      if (!flat.length) return;
      let k = this._key ?? -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') k = Math.min(flat.length - 1, k + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') k = k < 0 ? flat.length - 1 : Math.max(0, k - 1);
      else if (e.key === 'Home') k = 0; else if (e.key === 'End') k = flat.length - 1;
      else if (e.key === 'Escape') { this._key = -1; this.setActiveElements([]); return; }
      else if (e.key === 'Enter' && k >= 0) { const els = this.getActiveElements(); o().onClick?.call(this, { type: 'click', native: e, chart: this, x: 0, y: 0 }, els, this); return; }
      else return;
      e.preventDefault();
      this._key = k;
      const mode = o().interaction?.mode;
      const pick = flat[k];
      this.setActiveElements(mode === 'index' ? this.metas.filter((m, d) => this.isDatasetVisible(d)).map((m) => ({ datasetIndex: m.index, index: pick.index })).filter((a) => this._elementAt(a.datasetIndex, a.index) && !this._elementAt(a.datasetIndex, a.index).skip) : [pick]);
    });
    on('blur', () => { this._key = -1; if (this._active.length) this.setActiveElements([]); });
    if (typeof ResizeObserver === 'function' && (this.config.options.responsive ?? true)) {
      let t = 0;
      this._ro = new ResizeObserver((entries) => {
        const w = Math.round(entries[0].contentRect.width);
        if (!w || w === this._lastWidth) return;
        this._lastWidth = w;
        const delay = this.resolved?.resizeDelay ?? 0, go = () => this.resize();
        if (delay) { clearTimeout(t); t = setTimeout(go, delay); } else go();
      });
      this._ro.observe(this.container);
    }
  }
  _keyOrder() {
    const mode = this.resolved?.interaction?.mode;
    const metas = this.getSortedVisibleDatasetMetas();
    if (mode === 'index' && metas.length) { const first = metas[0]; return (this._shownElements?.[first.index] ?? first.elements).filter((e) => !e.skip).map((e) => ({ datasetIndex: first.index, index: e.index })); }
    return metas.flatMap((m) => (this._shownElements?.[m.index] ?? m.elements).filter((e) => !e.skip).map((e) => ({ datasetIndex: m.index, index: e.index })));
  }

  // ── for screen readers: a sentence on the picture, the numbers as a table ────────
  _a11y() {
    const s = this.surface;
    s.setAttribute('role', 'img'); s.setAttribute('tabindex', '0');
    if (this.canvas && !this.canvas.textContent) this.canvas.textContent = '';
    const box = document.createElement('div');
    const hide = { position: 'absolute', width: '1px', height: '1px', padding: '0', margin: '-1px', overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: '0' };
    for (const k in hide) box.style[k] = hide[k];
    box.className = 'clarity-chart-a11y';
    this.container.appendChild(box);
    this._a11yEl = box;
  }
  _a11yUpdate() {
    if (!this._a11yEl) return;
    const title = [this.resolved.plugins?.title?.text].flat().filter(Boolean).join(' ');
    this.surface.setAttribute('aria-label', describe(this, title));
    const t = document.createElement('table'), cap = document.createElement('caption');
    cap.textContent = title || 'Chart data'; t.appendChild(cap);
    const head = document.createElement('tr'), labels = this.data.labels ?? [];
    const cell = (tag, text, row) => { const c = document.createElement(tag); c.textContent = text; row.appendChild(c); };
    cell('th', '', head);
    for (const m of this.metas) cell('th', m.label || `Dataset ${m.index + 1}`, head);
    t.appendChild(head);
    const n = Math.min(500, Math.max(labels.length, ...this.metas.map((m) => m.parsed.length)));
    for (let i = 0; i < n; i++) {
      const row = document.createElement('tr');
      cell('th', String(labels[i] ?? this.metas[0]?.parsed[i]?.name ?? this.metas[0]?.parsed[i]?.raw?.x ?? i + 1), row);
      for (const m of this.metas) { const p = m.parsed[i]; cell('td', p && Number.isFinite(p.value) ? formatNumber(p.value, { locale: this.resolved.locale }) : '', row); }
      t.appendChild(row);
    }
    let holder = this._a11yEl.querySelector('.clarity-chart-table');
    if (!holder) { holder = document.createElement('div'); holder.className = 'clarity-chart-table'; this._a11yEl.appendChild(holder); }
    holder.replaceChildren(t);
  }

  // ── views: zoom, pan, the navigator, a range selector and a brush all set these ─────
  /** Show part of an axis: setView('x', min, max), values as the axis reads them (null leaves that end free). */
  setView(id, min, max, { mode = 'none', silent = false } = {}) {
    (this._view ??= {})[id] = { min: min ?? null, max: max ?? null };
    this.update(mode);
    if (!silent) this.notify('viewChanged', { id });
    return this;
  }
  /** What an axis shows ({ min, max }) and the whole range of its data ({ dataMin, dataMax }). */
  getView(id) { const ax = this.scales[id]; return ax ? { min: ax.min, max: ax.max, dataMin: ax.dataMin, dataMax: ax.dataMax } : null; }
  /** Every axis back to its whole range. */
  resetView(mode = 'none') { this._view = null; this._mapView = null; this._mapRotate = null; this.update(mode); this.notify('viewChanged', {}); return this; }
  isZoomedOrPanned() { return (!!this._view && Object.keys(this._view).length > 0) || !!this._mapView; }
  /** Zoom in (> 1) or out (< 1) about the middle, or to { x: [min, max], y: [min, max] }; mode 'x' | 'y' | 'xy'. */
  zoom(amount, mode) { need('zoomBy')(this, amount, mode); return this; }
  /** Move the view by pixels: pan({ x: -40 }). */
  pan(delta, mode) { need('panBy')(this, delta, mode); return this; }
  resetZoom(mode) { return this.resetView(mode); }
  zoomScale(id, range, mode) { return this.setView(id, range?.min, range?.max, { mode: mode ?? 'none' }); }
  /** How far in the view is: the whole range over what is shown (1 when not zoomed). */
  getZoomLevel() { let z = 1; for (const ax of Object.values(this.scales)) if (Number.isFinite(ax.dataMin) && ax.max > ax.min && ax.dataMax > ax.dataMin) z = Math.max(z, (ax.dataMax - ax.dataMin) / (ax.max - ax.min)); return z; }

  // ── data that keeps coming ───────────────────────────────────────────────────────
  /**
   * Add a point to a dataset, as Highcharts's addPoint: shift drops the first (the marks slide
   * along), maxPoints keeps no more than that many; label adds a label for a category axis.
   */
  addPoint(datasetIndex, point, { label, shift = false, maxPoints, mode } = {}) {
    const ds = this.data.datasets?.[datasetIndex];
    if (!ds) return this;
    (ds.data ??= []).push(point);
    const labels = this.data.labels, withLabel = label !== undefined && Array.isArray(labels);
    if (withLabel) labels.push(label);
    const max = maxPoints ?? ds.maxPoints;
    if (shift || (max && ds.data.length > max)) { ds.data.shift(); if (withLabel) labels.shift(); this._slide(withLabel ? null : datasetIndex); }
    this.update(mode);
    return this;
  }
  /** New data at the end of each dataset, as ApexCharts's appendData: [{ data: [...] }, …] by position. */
  appendData(list, { labels, maxPoints, mode } = {}) {
    let slid = 0;
    (list ?? []).forEach((item, d) => {
      const ds = this.data.datasets?.[d]; if (!ds) return;
      (ds.data ??= []).push(...(item?.data ?? item ?? []));
      const max = maxPoints ?? ds.maxPoints;
      if (max && ds.data.length > max) { const k = ds.data.length - max; ds.data.splice(0, k); slid = Math.max(slid, k); if (!labels) for (let j = 0; j < k; j++) this._slide(d); }
    });
    if (labels && Array.isArray(this.data.labels)) { this.data.labels.push(...labels); const max = maxPoints; if (max && this.data.labels.length > max) { const k = this.data.labels.length - max; this.data.labels.splice(0, k); for (let j = 0; j < k; j++) this._slide(null); } }
    this.update(mode);
    return this;
  }
  // the marks shown move down one place, so they slide along rather than jump
  _slide(d) {
    const next = new Map();
    for (const [id, e] of this._shown) { const [di, i] = id.split(':').map(Number); if (d == null || di === d) { if (i > 0) next.set(di + ':' + (i - 1), e); } else next.set(id, e); }
    this._shown = next;
  }

  // ── a view to come back to, the data as a file, the data as sound ─────────────────
  /** The view as a short token (zoom, hidden datasets and points, drilldown): put it in a URL. */
  saveView() { return need('viewToken')(this); }
  /** Back to a view saveView() gave. */
  restoreView(token, mode = 'none') { need('applyViewToken')(this, token); this.update(mode); return this; }
  /** The data as CSV: a row per label (or x), a column per dataset. */
  toCSV(options) { return need('toCSV')(this, options); }
  /** The picture as an SVG string, from either kind of chart. */
  toSVG() { return this.svg ? serialize(this) : renderToSVG(this.config, { width: this.width, height: this.height }); }
  /** Save the picture or the data as a file: 'png', 'jpeg', 'svg' or 'csv'. */
  async download(format = 'png', filename = 'chart') {
    const f = String(format).toLowerCase();
    const url = f === 'svg' ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(this.toSVG()) : f === 'csv' ? 'data:text/csv;charset=utf-8,' + encodeURIComponent(this.toCSV()) : await this.toImage(f === 'jpg' || f === 'jpeg' ? 'image/jpeg' : 'image/png');
    const a = document.createElement('a'); a.href = url; a.download = `${filename}.${f === 'jpeg' ? 'jpg' : f}`; document.body.appendChild(a); a.click(); a.remove();
    return url;
  }
  /**
   * Hear the data: each dataset in turn as rising and falling notes (higher for larger values,
   * left to right across the stereo field), each point shown as it sounds.
   * → { notes, stop(), done }
   */
  sonify(options) { return need('sonify')(this, options); }
  /** Into a point's drilldown series (as a click on it does), and back out. */
  drillDown(datasetIndex, index) { return need('drillDown')(this, datasetIndex, index); }
  drillUp() { return need('drillUp')(this); }

  // ── pictures ──────────────────────────────────────────────────────────────────
  /** The picture as a data URL: a PNG (or `type`) from a canvas; an SVG from an SVG chart (use toImage() for a PNG). */
  toBase64Image(type = 'image/png', quality = 1) {
    if (this.canvas) return this.canvas.toDataURL(type, quality);
    const text = serialize(this);
    return 'data:image/svg+xml;base64,' + (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(text))) : Buffer.from(text).toString('base64'));
  }
  /** The picture as a PNG (or JPEG, WebP) data URL, from either kind of chart. */
  async toImage(type = 'image/png', quality = 1, scale = 2) {
    if (this.canvas) return this.canvas.toDataURL(type, quality);
    const img = new Image(); img.src = this.toBase64Image();
    await img.decode();
    const c = document.createElement('canvas'); c.width = this.width * scale; c.height = this.height * scale;
    const g = c.getContext('2d'); g.scale(scale, scale); g.drawImage(img, 0, 0);
    return c.toDataURL(type, quality);
  }
}

// an SVG standing on its own: CSS variables replaced by what they are on the page
function serialize(chart) {
  const svg = chart.svg.cloneNode(true), cs = (globalThis.getComputedStyle ?? chart.svg.ownerDocument?.defaultView?.getComputedStyle)?.(chart.container);
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const fix = (v) => v?.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g, (_, name, fb) => cs?.getPropertyValue(name).trim() || fb || '#666');
  for (const el of svg.querySelectorAll('*')) for (const a of ['fill', 'stroke', 'stop-color']) if (el.getAttribute(a)?.includes('var(')) el.setAttribute(a, fix(el.getAttribute(a)));
  const XS = globalThis.XMLSerializer ?? chart.svg.ownerDocument?.defaultView?.XMLSerializer;
  return new XS().serializeToString(svg);
}

/** A sentence on what a chart shows: its type, its datasets, and for each where it starts, ends, peaks and dips. */
export function describe(chart, title = '') {
  const names = { line: 'Line chart', bar: 'Bar chart', pie: 'Pie chart', doughnut: 'Doughnut chart', polarArea: 'Polar area chart', radar: 'Radar chart', scatter: 'Scatter chart', bubble: 'Bubble chart' };
  const labels = chart.data.labels ?? [], fmt = (v) => formatNumber(v, { locale: chart.resolved?.locale });
  const parts = chart.metas.filter((m) => chart.isDatasetVisible(m.index)).map((m) => {
    if (m.controller.describe) return m.controller.describe(chart, m, fmt);
    const vals = m.parsed.map((p, i) => [p.value, i]).filter((q) => Number.isFinite(q[0]));
    if (!vals.length) return `${m.label || 'Dataset ' + (m.index + 1)}: no values`;
    const ix = chart.scales[m.iAxisID], timeAxis = ix?.type?.startsWith('time');
    const hi = vals.reduce((a, b) => (b[0] > a[0] ? b : a)), lo = vals.reduce((a, b) => (b[0] < a[0] ? b : a)), name = (i) => String(m.parsed[i]?.name ?? labels[i] ?? (timeAxis && Number.isFinite(m.parsed[i]?.index) ? formatTime(m.parsed[i].index, 'MMM d, yyyy') : m.parsed[i]?.raw?.x) ?? i + 1);
    if (ROUND.has(m.type) || m.controller.legend === 'points') { const sum = vals.reduce((a, q) => a + q[0], 0) || 1; return `${m.label ? m.label + ': ' : ''}${vals.map((q) => `${name(q[1])} ${Math.round((q[0] / sum) * 100)}%`).join(', ')}`; }
    return `${m.label ? m.label + ': ' : ''}from ${fmt(vals[0][0])} to ${fmt(vals.at(-1)[0])}, highest ${fmt(hi[0])} at ${name(hi[1])}, lowest ${fmt(lo[0])} at ${name(lo[1])}`;
  });
  return `${title ? title + '. ' : ''}${names[chart.type] ?? registry.controllers[chart.type]?.name ?? 'Chart'}. ${parts.join('. ')}.`;
}

// the options of the first responsive rule that fits the size (later rules add to it)
function responsiveRule(spec, w, h, chart) {
  const rules = Array.isArray(spec) ? spec.slice().sort((a, b) => (b.breakpoint ?? 0) - (a.breakpoint ?? 0)).map((r) => ({ condition: { maxWidth: r.breakpoint }, chartOptions: r.options })) : spec && typeof spec === 'object' ? spec.rules ?? [] : [];
  let out = null;
  for (const r of rules) {
    const c = r.condition ?? {};
    const ok = (c.maxWidth == null || w <= c.maxWidth) && (c.minWidth == null || w >= c.minWidth) && (c.maxHeight == null || h <= c.maxHeight) && (c.minHeight == null || h >= c.minHeight) && (typeof c.callback !== 'function' || c.callback.call(chart, { width: w, height: h }));
    if (ok) out = merge(out ?? {}, r.chartOptions ?? r.options ?? {});
  }
  return out;
}

/**
 * A chart drawn as an SVG string, with no page (a server, an e-mail, a file): the same config.
 * renderToSVG(config, { width: 640, height: 320 }) → '<svg …>…</svg>'
 */
export function renderToSVG(config, { width = 640, height } = {}) {
  const painter = stringPainter();
  const chart = Object.create(Chart.prototype);
  Object.assign(chart, {
    id: 'ssr', config: { type: config.type ?? 'bar', data: config.data ?? { datasets: [] }, options: { ...(config.options ?? {}), animation: false }, plugins: config.plugins ?? [] },
    painter, metas: [], scales: {}, boxes: [], _active: [], _hiddenIndices: new Set(), _shown: new Map(), _plugins: [...registry.plugins, ...(config.plugins ?? [])],
    container: { clientWidth: width, clientHeight: height ?? 0, getAttribute: () => null }, surface: { style: {}, setAttribute() {} },
    _fixedWidth: width, _fixedHeight: height,
  });
  chart.update('none');
  const title = [chart.resolved.plugins?.title?.text].flat().filter(Boolean).join(' ');
  return painter.toString(describe(chart, title));
}
