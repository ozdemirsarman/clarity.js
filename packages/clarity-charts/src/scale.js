// @clarity-js/charts — scales: a value of the data → a place on the picture, and the ticks
// worth printing along an axis. Plain functions, no DOM: they run on the server too.

/** A round step that cuts `span` into about `count` parts: 1, 2 or 5 times a power of ten. */
export function niceStep(span, count = 5) {
  const raw = Math.abs(span) / Math.max(1, count);
  if (!Number.isFinite(raw) || raw === 0) return 1;
  const p = 10 ** Math.floor(Math.log10(raw)), e = raw / p;
  return (e >= 7.07 ? 10 : e >= 3.16 ? 5 : e >= 1.41 ? 2 : 1) * p;
}
const fix = (v, step) => { const d = Math.max(0, -Math.floor(Math.log10(step)) + 1); return Number(v.toFixed(Math.min(12, d))); };

/**
 * A straight scale: domain [d0, d1] → range [r0, r1].
 * s(v) · s.invert(px) · s.ticks(count) · s.nice(count) → a scale whose ends are on round ticks
 */
export function linear(domain = [0, 1], range = [0, 1]) {
  const [d0, d1] = domain, [r0, r1] = range, span = d1 - d0 || 1;
  const s = (v) => r0 + ((v - d0) / span) * (r1 - r0);
  s.invert = (p) => d0 + ((p - r0) / ((r1 - r0) || 1)) * span;
  s.domain = [d0, d1]; s.range = [r0, r1]; s.kind = 'linear';
  s.ticks = (count = 5) => {
    const lo = Math.min(d0, d1), hi = Math.max(d0, d1), step = niceStep(hi - lo, count), out = [];
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(fix(v, step));
    s.step = step;
    return out;
  };
  s.nice = (count = 5) => {
    const lo = Math.min(d0, d1), hi = Math.max(d0, d1);
    if (lo === hi) return linear(lo === 0 ? [0, 1] : [Math.min(0, lo), Math.max(0, hi)], range);
    const step = niceStep(hi - lo, count), a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
    return linear(d0 <= d1 ? [fix(a, step), fix(b, step)] : [fix(b, step), fix(a, step)], range);
  };
  return s;
}

/** A logarithmic scale (base 10): for values from 1 to a million on one axis. Values ≤ 0 are not on it. */
export function log(domain = [1, 10], range = [0, 1]) {
  const l = (v) => Math.log10(Math.max(1e-12, v)), inner = linear([l(domain[0]), l(domain[1])], range);
  const s = (v) => inner(l(v));
  s.invert = (p) => 10 ** inner.invert(p);
  s.domain = domain; s.range = range; s.kind = 'log';
  s.ticks = () => { const out = []; for (let e = Math.floor(l(Math.min(...domain))); e <= Math.ceil(l(Math.max(...domain))); e++) out.push(10 ** e); return out.filter((v) => v >= Math.min(...domain) * 0.999 && v <= Math.max(...domain) * 1.001); };
  s.nice = () => log([10 ** Math.floor(l(domain[0])), 10 ** Math.ceil(l(domain[1]))], range);
  return s;
}

/**
 * Bands: one slot per name (a bar chart's categories). s(name) → where its slot starts ·
 * s.bandwidth · s.step · s.center(name)
 */
export function band(domain = [], range = [0, 1], { padding = 0.2, outer = padding / 2 } = {}) {
  const n = domain.length, [r0, r1] = range, step = (r1 - r0) / Math.max(1, n - padding + 2 * outer), bw = step * (1 - padding);
  const index = new Map(domain.map((d, i) => [d, i]));
  const s = (v) => r0 + step * (outer + (index.get(v) ?? 0));
  s.bandwidth = Math.max(0, bw); s.step = step; s.domain = domain; s.range = range; s.kind = 'band';
  s.center = (v) => s(v) + bw / 2;
  s.ticks = () => domain;
  s.invert = (p) => domain[Math.max(0, Math.min(n - 1, Math.floor((p - r0) / step - outer + padding / 2)))];
  return s;
}

// ── time ────────────────────────────────────────────────────────────────────
const SECOND = 1000, MINUTE = 60 * SECOND, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const STEPS = [
  [SECOND, 's', 1], [5 * SECOND, 's', 5], [15 * SECOND, 's', 15], [30 * SECOND, 's', 30],
  [MINUTE, 'm', 1], [5 * MINUTE, 'm', 5], [15 * MINUTE, 'm', 15], [30 * MINUTE, 'm', 30],
  [HOUR, 'h', 1], [3 * HOUR, 'h', 3], [6 * HOUR, 'h', 6], [12 * HOUR, 'h', 12],
  [DAY, 'd', 1], [2 * DAY, 'd', 2], [7 * DAY, 'w', 1], [30 * DAY, 'mo', 1], [91 * DAY, 'mo', 3], [182 * DAY, 'mo', 6], [365 * DAY, 'y', 1],
];
/**
 * Time (milliseconds, or Dates, or ISO strings) → a place. Ticks fall on whole seconds, minutes,
 * hours, days, Mondays, months or years, in UTC. s.unit says which, for the labels.
 */
export function time(domain = [0, DAY], range = [0, 1]) {
  const ms = (v) => (v instanceof Date ? v.getTime() : typeof v === 'string' ? Date.parse(v) : Number(v));
  const d0 = ms(domain[0]), d1 = ms(domain[1]), inner = linear([d0, d1], range);
  const s = (v) => inner(ms(v));
  s.invert = (p) => inner.invert(p);
  s.domain = [d0, d1]; s.range = range; s.kind = 'time';
  s.ticks = (count = 6) => {
    const span = Math.abs(d1 - d0) || DAY, want = span / Math.max(1, count);
    let best = STEPS[0];
    for (const st of STEPS) if (Math.abs(Math.log(st[0] / want)) < Math.abs(Math.log(best[0] / want))) best = st;
    if (want > 365 * DAY) best = [365 * DAY * niceStep(want / (365 * DAY), 1), 'y', niceStep(want / (365 * DAY), 1)];
    s.unit = best[1];
    const [, unit, k] = best, lo = Math.min(d0, d1), hi = Math.max(d0, d1), out = [];
    if (unit === 'mo' || unit === 'y') {
      const a = new Date(lo); let y = a.getUTCFullYear(), m = unit === 'y' ? 0 : a.getUTCMonth();
      if (unit === 'y') y = Math.floor(y / k) * k; else m = Math.floor(m / k) * k;
      for (let i = 0; i < 400; i++) {
        const t = Date.UTC(y, m, 1);
        if (t > hi) break;
        if (t >= lo) out.push(t);
        if (unit === 'y') y += k; else { m += k; if (m >= 12) { y += Math.floor(m / 12); m %= 12; } }
      }
    } else if (unit === 'w') {
      const a = new Date(lo), day = a.getUTCDay(), monday = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate() - ((day + 6) % 7));
      for (let t = monday; t <= hi && out.length < 400; t += 7 * DAY) if (t >= lo) out.push(t);
    } else {
      const step = best[0];
      for (let t = Math.ceil(lo / step) * step; t <= hi && out.length < 400; t += step) out.push(t);
    }
    return out;
  };
  s.nice = () => s;
  return s;
}
