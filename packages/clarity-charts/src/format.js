// @clarity-js/charts — how numbers and dates are written on axes and in tooltips.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * A number for people to read: 1234 → "1,234", with compact: 1.2k, 3.4M; decimals as asked, or
 * as many as the step between ticks needs. locale: any the browser knows ('tr-TR' → "1.234").
 */
export function formatNumber(v, { compact = false, decimals, step, locale = 'en-US', prefix = '', suffix = '' } = {}) {
  if (!Number.isFinite(v)) return '';
  const d = decimals ?? (step ? Math.max(0, Math.min(6, -Math.floor(Math.log10(Math.abs(step)) + 1e-9))) : Math.abs(v) >= 100 ? 0 : 2);
  let text;
  if (compact && Math.abs(v) >= 1000) {
    const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'k']], [k, u] = units.find(([k]) => Math.abs(v) >= k);
    const n = v / k;
    text = new Intl.NumberFormat(locale, { maximumFractionDigits: Math.abs(n) >= 100 ? 0 : 1 }).format(n) + u;
  } else text = new Intl.NumberFormat(locale, { minimumFractionDigits: decimals ?? 0, maximumFractionDigits: d }).format(v);
  return prefix + text + suffix;
}

const pad = (n) => String(n).padStart(2, '0');
/** A time (ms) written for a tick of the given unit ('s', 'm', 'h', 'd', 'w', 'mo', 'y'), in UTC. */
export function formatDate(ms, unit = 'd') {
  const t = new Date(ms);
  if (!Number.isFinite(t.getTime())) return '';
  const y = t.getUTCFullYear(), mo = MONTHS[t.getUTCMonth()], d = t.getUTCDate();
  switch (unit) {
    case 'y': return String(y);
    case 'mo': return t.getUTCMonth() === 0 ? `${mo} ${y}` : mo;
    case 'w': case 'd': return `${mo} ${d}`;
    case 'h': return t.getUTCHours() === 0 ? `${mo} ${d}` : `${pad(t.getUTCHours())}:00`;
    case 'm': return `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`;
    default: return `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
  }
}
/** A time written in full, for a tooltip: "Mar 4, 2026" or "Mar 4, 2026 14:05". */
export function formatFull(ms) {
  const t = new Date(ms);
  if (!Number.isFinite(t.getTime())) return '';
  const day = `${MONTHS[t.getUTCMonth()]} ${t.getUTCDate()}, ${t.getUTCFullYear()}`;
  return t.getUTCHours() || t.getUTCMinutes() ? `${day} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}` : day;
}
