// @clarity-js/charts — axes as Chart.js has them: 'category', 'linear', 'logarithmic', 'time',
// 'timeseries' and 'radialLinear', with its options (min, max, suggestedMin/Max, beginAtZero, grace,
// reverse, stacked, offset, position, grid, border, ticks, title). An axis finds its range from the
// data, chooses its ticks, says how much room it needs, and turns values into pixels.

import { niceStep } from './scale.js';
import { formatNumber } from './format.js';

const DAY = 864e5;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const toTime = (v) => (v instanceof Date ? v.getTime() : typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
const pad = (n, k = 2) => String(n).padStart(k, '0');

/** A time written by a pattern: yyyy/YYYY, MMM, MM, M, dd/DD, d/D, HH, H, hh, h, mm, ss, a — in UTC. */
export function formatTime(ms, pattern = 'MMM d, yyyy') {
  const t = new Date(ms);
  if (!Number.isFinite(t.getTime())) return '';
  const H = t.getUTCHours(), map = {
    yyyy: t.getUTCFullYear(), YYYY: t.getUTCFullYear(), yy: pad(t.getUTCFullYear() % 100), MMMM: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][t.getUTCMonth()],
    MMM: MONTHS[t.getUTCMonth()], MM: pad(t.getUTCMonth() + 1), M: t.getUTCMonth() + 1, dd: pad(t.getUTCDate()), DD: pad(t.getUTCDate()), d: t.getUTCDate(), D: t.getUTCDate(),
    HH: pad(H), H, hh: pad(H % 12 || 12), h: H % 12 || 12, mm: pad(t.getUTCMinutes()), ss: pad(t.getUTCSeconds()), a: H < 12 ? 'am' : 'pm', SSS: pad(t.getUTCMilliseconds(), 3),
  };
  return pattern.replace(/yyyy|YYYY|yy|MMMM|MMM|MM|M|dd|DD|d|D|HH|H|hh|h|mm|ss|SSS|a|\[[^\]]*\]/g, (k) => (k[0] === '[' ? k.slice(1, -1) : String(map[k])));
}
export const TIME_FORMATS = { millisecond: 'HH:mm:ss.SSS', second: 'HH:mm:ss', minute: 'HH:mm', hour: 'HH:mm', day: 'MMM d', week: 'MMM d', month: 'MMM yyyy', quarter: 'MMM yyyy', year: 'yyyy' };
const UNITS = [
  ['millisecond', 1, [1, 2, 5, 10, 20, 50, 100, 200, 500]], ['second', 1e3, [1, 2, 5, 10, 15, 30]], ['minute', 6e4, [1, 2, 5, 10, 15, 30]], ['hour', 36e5, [1, 2, 3, 6, 12]],
  ['day', DAY, [1, 2, 5]], ['week', 7 * DAY, [1, 2, 4]], ['month', 30.44 * DAY, [1, 2, 3]], ['quarter', 91.3 * DAY, [1, 2]], ['year', 365.25 * DAY, [1, 2, 5, 10, 20, 50, 100]],
];
function timeTicks(min, max, count, unit = null, stepOpt = null, weeks = false) {
  const span = max - min || DAY, want = span / Math.max(1, count);
  let best = null;
  for (const [u, ms, steps] of UNITS) {
    if (unit ? u !== unit : (u === 'week' && !weeks) || u === 'quarter') continue;      // as Chart.js: weeks and quarters only when asked for
    for (const k of stepOpt ? [stepOpt] : steps) { const size = ms * k; if (!best || (size >= want * 0.75 && (best.size < want * 0.75 || size < best.size))) best = { u, k, size }; }
  }
  const { u, k } = best, out = [];
  if (u === 'month' || u === 'quarter' || u === 'year') {
    const step = u === 'year' ? 12 * k : u === 'quarter' ? 3 * k : k, a = new Date(min);
    let y = a.getUTCFullYear(), mo = u === 'year' ? 0 : a.getUTCMonth() - (a.getUTCMonth() % step);
    if (u === 'year') y -= y % k;
    for (let i = 0; i < 2000; i++) { const t = Date.UTC(y, mo, 1); if (t > max) break; if (t >= min) out.push(t); mo += step; y += Math.floor(mo / 12); mo %= 12; }
  } else if (u === 'week') {
    const a = new Date(min), monday = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate() - ((a.getUTCDay() + 6) % 7));
    for (let t = monday; t <= max && out.length < 2000; t += 7 * DAY * k) if (t >= min) out.push(t);
  } else { const size = best.size; for (let t = Math.ceil(min / size) * size; t <= max && out.length < 2000; t += size) out.push(t); }
  return { ticks: out, unit: u };
}

const resolve = (v, ctx) => (typeof v === 'function' ? v(ctx) : v);
const themeOf = (chart) => chart.resolved?.theme ?? {};
const lineOf = (f) => (f?.size ?? 12) * (f?.lineHeight ?? 1.2);
const textW = (painter, s, f) => Math.max(...String(s).split('\n').map((l) => painter.measure(l, f)), 0);

export class Axis {
  constructor(id, options, chart) {
    this.id = id; this.options = options; this.chart = chart; this.type = options.type;
    this.axis = options.axis ?? (id[0] === 'r' ? 'r' : id[0] === 'y' ? 'y' : 'x');
    this.position = options.position ?? (this.axis === 'y' ? 'left' : 'bottom');
    this.ticks = []; this.min = 0; this.max = 1; this.left = this.top = this.right = this.bottom = this.width = this.height = 0;
  }
  isHorizontal() { return this.position === 'top' || this.position === 'bottom'; }
  get labels() { return this.options.labels ?? this.chart.data.labels ?? []; }
  /** The values on this axis, from every shown dataset that uses it (stacked: the sums). */
  determineDataLimits(metas) {
    const o = this.options;
    let lo = Infinity, hi = -Infinity;
    for (const meta of metas) {
      const [a, b] = meta.controller.limits(meta, this);
      if (a < lo) lo = a; if (b > hi) hi = b;
    }
    if (this.type === 'category') { lo = 0; hi = Math.max(0, this.labels.length - 1); if (!this.labels.length && Number.isFinite(lo)) hi = Math.max(hi, 0); }
    if (!Number.isFinite(lo)) { lo = 0; hi = this.type === 'logarithmic' ? 10 : 1; }
    if (this.type === 'linear' || this.type === 'radialLinear') {
      if (o.beginAtZero) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
      if (o.suggestedMin != null) lo = Math.min(lo, o.suggestedMin);
      if (o.suggestedMax != null) hi = Math.max(hi, o.suggestedMax);
      if (lo === hi) { lo -= 1; hi += 1; if (o.beginAtZero && lo < 0 && hi >= 0) lo = 0; }
      const grace = o.grace;
      if (grace) { const g = typeof grace === 'string' && grace.endsWith('%') ? (parseFloat(grace) / 100) * (hi - lo) : Number(grace) || 0; if (lo !== 0 || !o.beginAtZero) lo -= g; hi += g; }
    }
    const index = (v) => (typeof v === 'string' ? this.labels.indexOf(v) : v);
    this.dataMin = lo; this.dataMax = hi;
    this.min = o.min != null ? (this.type === 'category' ? index(o.min) : this.type.startsWith('time') ? toTime(o.min) : o.min) : lo;
    this.max = o.max != null ? (this.type === 'category' ? index(o.max) : this.type.startsWith('time') ? toTime(o.max) : o.max) : hi;
    this._userMin = o.min != null; this._userMax = o.max != null;
  }
  buildTicks(length) {
    const o = this.options, t = o.ticks ?? {}, horizontal = this.isHorizontal() || this.axis === 'r';
    const fit = Math.max(2, Math.floor(length / (horizontal && this.axis !== 'r' ? 64 : this.axis === 'r' ? 36 : 28)) + 1);
    const limit = Math.min(t.maxTicksLimit ?? 11, fit, t.count ?? Infinity);
    let values = [];
    if (this.type === 'category') { for (let i = Math.max(0, this.min); i <= this.max; i++) values.push(i); }
    else if (this.type === 'logarithmic') {
      const a = Math.max(1e-12, this.min > 0 ? this.min : 1), b = Math.max(a * 10, this.max), e0 = Math.floor(Math.log10(a)), e1 = Math.ceil(Math.log10(b));
      if (!this._userMin) this.min = 10 ** e0; if (!this._userMax) this.max = 10 ** e1;
      const few = e1 - e0 <= 3;
      for (let e = e0; e <= e1; e++) for (const k of few ? [1, 2, 5] : [1]) { const v = k * 10 ** e; if (v >= this.min * 0.9999 && v <= this.max * 1.0001) values.push(+v.toPrecision(12)); }
    } else if (this.type === 'time' || this.type === 'timeseries') {
      const r = timeTicks(this.min, this.max, limit, o.time?.unit, o.time?.stepSize ?? t.stepSize, this.type === 'timeseries');
      this.unit = r.unit; values = r.ticks;
      // a time series (days with gaps, as markets have): a tick at the first point on or after each round time
      if (this.type === 'timeseries' && this._series?.length) {
        const s = this._series, out = [];
        let k = 0;
        for (const tv of values) { while (k < s.length && s[k] < tv) k++; if (k < s.length && s[k] >= this.min && s[k] <= this.max && out.at(-1) !== s[k]) out.push(s[k]); }
        values = out.length ? out : s.filter((v) => v >= this.min && v <= this.max).slice(0, 1);
      }
    } else {
      const step = t.stepSize ?? niceStep(this.max - this.min, Math.max(1, (t.count ?? limit) - 1));
      if (!this._userMin) this.min = Math.floor(this.min / step + 1e-9) * step;
      if (!this._userMax) this.max = Math.ceil(this.max / step - 1e-9) * step;
      const digits = t.precision ?? Math.max(0, Math.min(10, -Math.floor(Math.log10(step) + 1e-9)));
      for (let v = Math.ceil(this.min / step - 1e-9) * step, i = 0; v <= this.max + step * 1e-9 && i < 1000; v += step, i++) values.push(Number(v.toFixed(Math.min(20, digits + 2))));
      if (this._userMin && values[0] !== this.min) values.unshift(this.min);
      if (this._userMax && values.at(-1) !== this.max) values.push(this.max);
      this.step = step;
    }
    this.ticks = values.map((value, i) => ({ value, label: this.label(value, i, values) }));
    return this.ticks;
  }
  /** What a tick says: ticks.callback(value, index, ticks) when given, else the axis's own words. */
  label(value, i, values) {
    const o = this.options, cb = o.ticks?.callback;
    const own = this.type === 'category' ? (this.labels[value] ?? value) : this.type.startsWith('time') ? formatTime(value, o.time?.displayFormats?.[this.unit] ?? TIME_FORMATS[this.unit ?? 'day']) : formatNumber(value, { step: this.step, locale: this.chart.resolved.locale, compact: Math.abs(value) >= 1e5, ...(o.ticks?.format ?? {}) });
    if (typeof cb === 'function') return cb.call(this, this.type === 'category' ? value : value, i, values.map((v) => ({ value: v })));
    if (o.stacked === 'percent' || o.stacked === '100%') return own + '%';
    return Array.isArray(own) ? own.join('\n') : String(own);
  }
  /** How much room the axis needs across itself (width if it stands up, height if it lies down). */
  fit(painter, length) {
    const o = this.options;
    if (o.display === false || this.axis === 'r') { this.size = 0; return 0; }
    this.buildTicks(length);
    const f = this.font(), tl = o.grid?.drawTicks === false ? 0 : o.grid?.tickLength ?? 8, pad = o.ticks?.padding ?? 3;
    const titleH = o.title?.display ? lineOf(o.title.font ?? f) + 4 : 0;
    const shown = o.ticks?.display === false ? [] : this.ticks.filter((t) => t.label != null && t.label !== '');
    if (this.isHorizontal()) {
      const widest = Math.max(0, ...shown.map((t) => textW(painter, t.label, f)));
      const room = length / Math.max(1, shown.length);
      this.rotation = 0; this.skip = 1;
      if (widest + 6 > room) {
        if (o.ticks?.autoSkip !== false) this.skip = Math.ceil((widest + 6) / Math.max(1, room));
        else this.rotation = Math.min(o.ticks?.maxRotation ?? 50, 90);
      }
      const labelH = this.rotation ? Math.sin((this.rotation * Math.PI) / 180) * widest + lineOf(f) : lineOf(f) * Math.max(1, ...shown.map((t) => String(t.label).split('\n').length));
      this.size = (o.ticks?.display === false ? 0 : labelH + pad) + tl * 0.6 + titleH;
    } else {
      this.skip = Math.max(1, Math.ceil(shown.length * lineOf(f) * 1.4 / Math.max(1, length)));
      this.size = (o.ticks?.display === false ? 0 : Math.max(0, ...shown.map((t) => textW(painter, t.label, f))) + pad) + tl * 0.6 + titleH;
    }
    return this.size;
  }
  font() { return { ...this.chart.resolved.font, ...(this.options.ticks?.font ?? {}) }; }
  setBox(left, top, right, bottom) { Object.assign(this, { left, top, right, bottom, width: right - left, height: bottom - top }); }
  // a category axis standing up reads from the top down, as in Chart.js: the first label at the top
  get flipped() { return !!this.options.reverse !== (this.type === 'category' && this.axis !== 'r' && !this.isHorizontal()); }
  get start() { return this.isHorizontal() ? this.left : this.bottom; }
  get end() { return this.isHorizontal() ? this.right : this.top; }
  /** A value of the data → a pixel along the axis. */
  getPixelForValue(v, index) {
    const o = this.options;
    let a = this.start, b = this.end;
    if (this.flipped) [a, b] = [b, a];
    if (this.type === 'category') {
      const n = Math.max(1, this.max - this.min + (this.offset ? 1 : 0)), i = (typeof v === 'string' ? this.labels.indexOf(v) : v ?? index) - this.min;
      return a + ((i + (this.offset ? 0.5 : 0)) / (this.offset ? n : Math.max(1, n))) * (b - a);
    }
    if (this.type === 'logarithmic') { const l = (x) => Math.log10(Math.max(1e-12, x)); return a + ((l(v) - l(this.min)) / ((l(this.max) - l(this.min)) || 1)) * (b - a); }
    if (this.type === 'timeseries' && this._series) {
      const k = this._series.indexOf(toTime(v)), n = this._series.length;
      if (k >= 0) return a + ((k + (this.offset ? 0.5 : 0)) / Math.max(1, this.offset ? n : n - 1)) * (b - a);
    }
    const x = this.type.startsWith('time') ? toTime(v) : v;
    return a + ((x - this.min) / ((this.max - this.min) || 1)) * (b - a);
  }
  getValueForPixel(p) {
    let a = this.start, b = this.end;
    if (this.flipped) [a, b] = [b, a];
    const t = (p - a) / ((b - a) || 1);
    if (this.type === 'category') { const n = this.max - this.min + (this.offset ? 1 : 0); return Math.round(this.min + t * (this.offset ? n : n) - (this.offset ? 0.5 : 0)); }
    if (this.type === 'logarithmic') { const l = (x) => Math.log10(Math.max(1e-12, x)); return 10 ** (l(this.min) + t * (l(this.max) - l(this.min))); }
    return this.min + t * (this.max - this.min);
  }
  /** The value bars and filled lines grow from: 0 when it is in range, else the nearer end. */
  getBaseValue() { return this.type === 'logarithmic' ? this.min : this.min > 0 ? this.min : this.max < 0 ? this.max : 0; }
  getBasePixel() { return this.getPixelForValue(this.getBaseValue()); }
  /** The size of one category's slot (bars), in pixels. */
  get bandSize() { const n = this.type === 'category' ? Math.max(1, this.max - this.min + 1) : Math.max(1, this._series?.length ?? 1); return Math.abs(this.end - this.start) / n; }

  draw(painter, area) {
    const o = this.options;
    if (o.display === false || this.axis === 'r') return;
    const f = this.font(), grid = o.grid ?? {}, border = o.border ?? {}, horizontal = this.isHorizontal(), tl = grid.drawTicks === false ? 0 : grid.tickLength ?? 8;
    const colour = (key, ctx, d) => resolve(key, ctx) ?? d;
    painter.layer('grid');
    if (grid.display !== false) {
      this.ticks.forEach((tick, i) => {
        const ctx = { chart: this.chart, scale: this, tick, index: i, type: 'tick' };
        let p = this.getPixelForValue(tick.value, i);
        if (grid.offset && this.type === 'category') p -= (this.bandSize / 2) * (Math.sign(this.getPixelForValue(1) - this.getPixelForValue(0)) || 1);
        const st = { stroke: colour(grid.color, ctx, themeOf(this.chart).grid ?? 'var(--clarity-chart-grid, rgba(0,0,0,0.1))'), width: resolve(grid.lineWidth, ctx) ?? 1, dash: resolve(grid.borderDash ?? grid.dash, ctx) };
        if (grid.drawOnChartArea !== false) horizontal ? painter.line(p, area.top, p, area.bottom, st) : painter.line(area.left, p, area.right, p, st);
        if (tl) horizontal ? painter.line(p, this.position === 'bottom' ? this.top : this.bottom, p, this.position === 'bottom' ? this.top + tl * 0.6 : this.bottom - tl * 0.6, st) : painter.line(this.position === 'left' ? this.right : this.left, p, this.position === 'left' ? this.right - tl * 0.6 : this.left + tl * 0.6, p, st);
      });
    }
    painter.layer('axes');
    if (border.display !== false) {
      const st = { stroke: border.color ?? themeOf(this.chart).axis ?? 'var(--clarity-chart-axis, rgba(0,0,0,0.25))', width: border.width ?? 1, dash: border.dash };
      if (horizontal) { const y = this.position === 'bottom' ? this.top : this.bottom; painter.line(this.left, y, this.right, y, st); }
      else { const x = this.position === 'left' ? this.right : this.left; painter.line(x, this.top, x, this.bottom, st); }
    }
    if (o.ticks?.display !== false) {
      const colourT = o.ticks?.color, pad = o.ticks?.padding ?? 3;
      this.ticks.forEach((tick, i) => {
        if (tick.label == null || tick.label === '' || (this.skip > 1 && i % this.skip)) return;
        const p = this.getPixelForValue(tick.value, i), fill = resolve(colourT, { tick, index: i }) ?? this.chart.resolved.color;
        const lines = String(tick.label).split('\n');
        lines.forEach((line, k) => {
          if (horizontal) {
            const y = this.position === 'bottom' ? this.top + tl * 0.6 + pad + lineOf(f) * (k + 0.8) : this.bottom - tl * 0.6 - pad - lineOf(f) * (lines.length - k - 1);
            painter.text(line, p, y, { fill, font: f, align: this.rotation ? 'right' : 'center', baseline: this.position === 'bottom' ? 'alphabetic' : 'bottom', rotate: this.rotation ? -this.rotation : 0 });
          } else {
            const x = this.position === 'left' ? this.right - tl * 0.6 - pad : this.left + tl * 0.6 + pad;
            painter.text(line, x, p + (k - (lines.length - 1) / 2) * lineOf(f), { fill, font: f, align: this.position === 'left' ? 'right' : 'left', baseline: 'middle' });
          }
        });
      });
    }
    if (o.title?.display) {
      const tf = { ...f, ...(o.title.font ?? {}) }, text = String(o.title.text ?? ''), fill = o.title.color ?? this.chart.resolved.color;
      if (horizontal) painter.text(text, (this.left + this.right) / 2, this.position === 'bottom' ? this.bottom - 2 : this.top + lineOf(tf) - 2, { fill, font: tf, align: 'center' });
      else { const x = this.position === 'left' ? this.left + lineOf(tf) * 0.8 : this.right - 4; painter.text(text, x, (this.top + this.bottom) / 2, { fill, font: tf, align: 'center', rotate: this.position === 'left' ? -90 : 90 }); }
    }
  }
}

/** The round scale of radar and polar-area charts: rings for values, a spoke and a name per label. */
export class RadialAxis extends Axis {
  constructor(id, options, chart) { super(id, { ...options, type: 'radialLinear' }, chart); this.axis = 'r'; }
  isHorizontal() { return false; }
  setCenter(area, labelCount) {
    const o = this.options, f = { ...this.chart.resolved.font, ...(o.pointLabels?.font ?? {}) };
    const labels = o.pointLabels?.display === false || this.chart.config.type === 'polarArea' && o.pointLabels?.display !== true ? [] : this.labels;
    const room = labels.length ? Math.max(...labels.map((l) => this.chart.painter.measure(String(l), f))) + 10 : 4;
    this.cx = (area.left + area.right) / 2; this.cy = (area.top + area.bottom) / 2;
    this.radius = Math.max(4, Math.min(area.right - area.left - room * 2, area.bottom - area.top - (labels.length ? lineOf(f) * 2 + 10 : 8)) / 2);
    this.count = labelCount; this.pointLabelFont = f; this.showLabels = labels.length > 0;
    this.buildTicks(this.radius);
  }
  get startAngle() { return ((this.options.startAngle ?? 0) * Math.PI) / 180; }
  angleOf(i) { return this.startAngle + (Math.PI * 2 * i) / Math.max(1, this.count); }
  getDistanceFromCenterForValue(v) { const t = (v - this.min) / ((this.max - this.min) || 1); return (this.options.reverse ? 1 - t : t) * this.radius; }
  getPointPosition(i, distance) { const a = this.angleOf(i); return { x: this.cx + Math.sin(a) * distance, y: this.cy - Math.cos(a) * distance, angle: a }; }
  getPointPositionForValue(i, v) { return this.getPointPosition(i, this.getDistanceFromCenterForValue(v)); }
  getBasePixel() { return this.cy; }
  draw(painter) {
    const o = this.options;
    if (o.display === false) return;
    const grid = o.grid ?? {}, f = this.font(), polygon = !grid.circular && this.chart.config.type === 'radar';
    painter.layer('grid');
    if (grid.display !== false) this.ticks.forEach((tick, i) => {
      const d = this.getDistanceFromCenterForValue(tick.value); if (d <= 0) return;
      const st = { stroke: resolve(grid.color, { tick, index: i }) ?? themeOf(this.chart).grid ?? 'var(--clarity-chart-grid, rgba(0,0,0,0.1))', width: grid.lineWidth ?? 1, fill: 'none' };
      if (polygon && this.count > 2) painter.path(Array.from({ length: this.count }, (_, k) => { const p = this.getPointPosition(k, d); return `${k ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`; }).join('') + 'Z', st);
      else painter.circle(this.cx, this.cy, d, st);
    });
    if (o.angleLines?.display !== false && this.chart.config.type === 'radar') for (let k = 0; k < this.count; k++) { const p = this.getPointPosition(k, this.radius); painter.line(this.cx, this.cy, p.x, p.y, { stroke: o.angleLines?.color ?? themeOf(this.chart).grid ?? 'var(--clarity-chart-grid, rgba(0,0,0,0.1))', width: o.angleLines?.lineWidth ?? 1 }); }
    painter.layer('axes');
    if (this.showLabels) this.labels.forEach((label, k) => {
      const p = this.getPointPosition(k, this.radius + 8), s = Math.sin(p.angle), c = Math.cos(p.angle);
      painter.text(String(label), p.x, p.y, { fill: o.pointLabels?.color ?? this.chart.resolved.color, font: this.pointLabelFont, align: Math.abs(s) < 0.1 ? 'center' : s > 0 ? 'left' : 'right', baseline: Math.abs(c) < 0.1 ? 'middle' : c > 0 ? 'bottom' : 'top' });
    });
    if (o.ticks?.display !== false) this.ticks.forEach((tick, i) => {
      if (tick.value === this.min && i === 0) return;
      const d = this.getDistanceFromCenterForValue(tick.value);
      if (o.ticks?.showLabelBackdrop !== false) { const w = painter.measure(tick.label, f) + 6; painter.rect(this.cx - w / 2, this.cy - d - lineOf(f) / 2, w, lineOf(f), { fill: o.ticks?.backdropColor ?? themeOf(this.chart).bg ?? 'var(--clarity-chart-bg, rgba(255,255,255,0.75))', opacity: 0.8 }); }
      painter.text(tick.label, this.cx, this.cy - d, { fill: o.ticks?.color ?? this.chart.resolved.color, font: f, align: 'center', baseline: 'middle' });
    });
  }
}
