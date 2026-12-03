// @clarity-js/charts — themes and palettes. A theme is the colours a chart takes when it names none:
// its words, its grid, its axes, the gap between slices, the tooltip, and the palette datasets take
// their colours from. options.theme: 'light' (the default), 'dark', 'auto' (follows the system), the
// name of one you registered, or an object ({ mode: 'dark', palette: 'vivid', background: '#10161d' }).
//
//   Chart.registerTheme('ocean', { extends: 'dark', palette: ['#5ec8f2', '#7be0b5', '#f2c94c'], grid: 'rgba(94,200,242,0.15)' })
//
// Every colour is a CSS variable with the theme's value as its fallback, so a page's own
// --clarity-chart-text, --clarity-chart-grid, --clarity-chart-axis, --clarity-chart-ink and
// --clarity-chart-bg still win.

export const PALETTES = {
  default: ['#3d7dd8', '#e0793a', '#2a9d8f', '#c94f7c', '#8a6fd1', '#c99a1e', '#5b8c3a', '#6f7d8c'],
  vivid: ['#2f6fed', '#ff6b35', '#00a878', '#e2336b', '#7b4dff', '#f5b700', '#00a6d6', '#8f5a3c'],
  pastel: ['#8fb8ed', '#f4b183', '#9fd8cb', '#eaa4c0', '#bfaee9', '#efd48a', '#b5d39a', '#b9c3cc'],
  // Okabe and Ito's eight: told apart by people who see red and green alike
  colorblind: ['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#56b4e9', '#d55e00', '#f0e442', '#555555'],
  mono: ['#1f4e8c', '#2f6db3', '#4a8bd1', '#6fa7e0', '#97c1ea', '#bcd8f2', '#174075', '#0e2b52'],
  warm: ['#c0392b', '#e67e22', '#f1c40f', '#d35400', '#e84393', '#a0522d', '#ff7f50', '#b8860b'],
  cool: ['#1abc9c', '#3498db', '#9b59b6', '#16a085', '#2980b9', '#8e44ad', '#48c9b0', '#5dade2'],
  // bright enough to stand on a dark background
  night: ['#6aa6ff', '#ff9f5a', '#4fd1c0', '#ff7aa8', '#b49cff', '#f2c94c', '#8fd16a', '#a9b4c2'],
};
// ApexCharts's palette names, mapped onto these
const APEX = { palette1: 'default', palette2: 'vivid', palette3: 'cool', palette4: 'warm', palette5: 'pastel', palette6: 'colorblind', palette7: 'night', palette8: 'mono', palette9: 'vivid', palette10: 'default' };

const LIGHT = {
  mode: 'light', palette: null,
  text: 'var(--clarity-chart-text, #5b6573)', ink: 'var(--clarity-chart-ink, #1b2430)',
  grid: 'var(--clarity-chart-grid, rgba(0,0,0,0.1))', axis: 'var(--clarity-chart-axis, rgba(0,0,0,0.25))',
  bg: 'var(--clarity-chart-bg, #fff)', background: null,
  tooltip: { backgroundColor: 'rgba(20, 32, 43, 0.92)', color: '#fff' },
  control: { background: 'rgba(255,255,255,0.92)', color: '#1b2430', border: 'rgba(0,0,0,0.15)', active: '#3d7dd8' },
  mask: 'rgba(61,125,216,0.12)',
};
const DARK = {
  mode: 'dark', palette: PALETTES.night,
  text: 'var(--clarity-chart-text, #b7c0cc)', ink: 'var(--clarity-chart-ink, #eef2f6)',
  grid: 'var(--clarity-chart-grid, rgba(255,255,255,0.12))', axis: 'var(--clarity-chart-axis, rgba(255,255,255,0.3))',
  bg: 'var(--clarity-chart-bg, #161b22)', background: null,
  tooltip: { backgroundColor: 'rgba(240, 244, 248, 0.96)', color: '#14202b' },
  control: { background: 'rgba(30,37,46,0.92)', color: '#eef2f6', border: 'rgba(255,255,255,0.18)', active: '#6aa6ff' },
  mask: 'rgba(106,166,255,0.16)',
};
export const THEMES = { light: LIGHT, dark: DARK };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const deep = (a, b) => { const o = { ...a }; for (const k in b) if (b[k] !== undefined) o[k] = isObj(b[k]) && isObj(a?.[k]) ? deep(a[k], b[k]) : b[k]; return o; };

/** Add a theme by name: { extends: 'light' | 'dark' | another theme, …the colours it changes }. */
export function registerTheme(name, theme) { THEMES[name] = resolveTheme({ ...theme, mode: theme.mode ?? THEMES[theme.extends]?.mode }); return THEMES[name]; }
export const paletteOf = (p) => (Array.isArray(p) ? p : typeof p === 'string' ? PALETTES[p] ?? PALETTES[APEX[p]] ?? null : null);
const systemDark = () => { try { return !!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches; } catch { return false; } };

/** A theme as given (a name, 'auto', an object) → its colours. */
export function resolveTheme(spec) {
  if (spec == null || spec === false) return LIGHT;
  if (typeof spec === 'string') return spec === 'auto' ? (systemDark() ? DARK : LIGHT) : THEMES[spec] ?? LIGHT;
  const base = spec.extends ? resolveTheme(spec.extends) : spec.mode === 'auto' ? (systemDark() ? DARK : LIGHT) : spec.mode === 'dark' ? DARK : LIGHT;
  const t = deep(base, { ...spec, extends: undefined });
  t.mode = base.mode;
  if (spec.palette !== undefined) t.palette = paletteOf(spec.palette) ?? base.palette;
  // ApexCharts writes a monochrome palette as { monochrome: { enabled, color } }
  if (spec.monochrome?.enabled) t.palette = monochrome(spec.monochrome.color ?? '#3d7dd8');
  return t;
}
/** Eight shades of one colour, darkest first. */
export function monochrome(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return PALETTES.mono;
  const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return Array.from({ length: 8 }, (_, i) => { const k = -0.35 + i * 0.12; return '#' + c.map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0')).join(''); });
}
/** What a theme changes in a chart's options (the rest is read from chart.resolved.theme). */
export function themeOptions(t) {
  const o = { color: t.text, elements: { arc: { borderColor: t.bg } }, plugins: { tooltip: { backgroundColor: t.tooltip.backgroundColor, titleColor: t.tooltip.color, bodyColor: t.tooltip.color, footerColor: t.tooltip.color } } };
  if (t.palette) o.plugins.colors = { palette: t.palette };
  if (t.font) o.font = t.font;
  return o;
}
