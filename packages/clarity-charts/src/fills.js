// @clarity-js/charts — fills that are more than a colour: gradients and patterns, given wherever a
// colour is (backgroundColor, borderColor, a slice, a cell). Written the native way, Highcharts's
// way or as a pattern's name:
//
//   { type: 'linear', angle: 90, stops: [[0, '#3d7dd8'], [1, 'rgba(61,125,216,0)']] }   // top to bottom
//   { colors: ['#3d7dd8', '#2a9d8f'] }                                                 // left to right
//   { linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, '#fff'], [1, '#000']] } // Highcharts
//   { radialGradient: { cx: 0.5, cy: 0.5, r: 0.5 }, stops: [...] }
//   { pattern: 'diagonal' | 'dots' | 'cross' | 'horizontal' | 'vertical' | 'grid', color, background, size }
//   { pattern: { path: 'M 0 0 L 10 10', color, width: 10, height: 10, backgroundColor } }   // Highcharts
//
// The box a gradient spans is the mark's own (objectBoundingBox): one spec fits every bar.

export const isPaint = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && !!(v.stops || v.colors || v.linearGradient || v.radialGradient || v.pattern);

/** A paint spec in one shape: { kind: 'linear' | 'radial' | 'pattern', x1, y1, x2, y2 | cx, cy, r, stops: [[offset, colour]], … } */
export function normalizePaint(v) {
  if (v.pattern) {
    const p = typeof v.pattern === 'string' ? { name: v.pattern } : v.pattern;
    return { kind: 'pattern', name: p.name ?? (p.path ? null : 'diagonal'), path: typeof p.path === 'string' ? p.path : p.path?.d ?? null, color: p.color ?? v.color ?? '#3d7dd8', background: p.backgroundColor ?? p.background ?? v.background ?? 'transparent', size: p.size ?? v.size ?? p.width ?? 8, width: p.width ?? p.size ?? v.size ?? 8, height: p.height ?? p.size ?? v.size ?? 8, lineWidth: p.lineWidth ?? v.lineWidth ?? (p.path?.strokeWidth ?? 1.5) };
  }
  const stops = (v.stops ?? (v.colors ?? []).map((c, i, a) => [a.length > 1 ? i / (a.length - 1) : 0, c])).map((s) => (Array.isArray(s) ? [Number(s[0]), s[1]] : [Number(s.offset ?? 0), s.color]));
  if (v.radialGradient || v.type === 'radial') {
    const r = v.radialGradient ?? v;
    return { kind: 'radial', cx: r.cx ?? 0.5, cy: r.cy ?? 0.5, r: r.r ?? 0.5, stops };
  }
  let g = v.linearGradient;
  if (Array.isArray(g)) g = { x1: g[0], y1: g[1], x2: g[2], y2: g[3] };
  if (!g) {
    // an angle in degrees: 0 left → right, 90 top → bottom (as CSS's 90deg turned to read top-down)
    const dir = { left: 0, right: 180, top: 90, bottom: 270, vertical: 90, horizontal: 0 }[v.from ?? v.direction];
    const a = ((v.angle ?? dir ?? 0) * Math.PI) / 180, c = Math.cos(a) / 2, s = Math.sin(a) / 2;
    g = { x1: 0.5 - c, y1: 0.5 - s, x2: 0.5 + c, y2: 0.5 + s };
  }
  return { kind: 'linear', x1: g.x1 ?? 0, y1: g.y1 ?? 0, x2: g.x2 ?? 1, y2: g.y2 ?? 0, stops };
}

const PATTERNS = {
  diagonal: (s) => `M0,${s}L${s},0M${-s / 4},${s / 4}L${s / 4},${-s / 4}M${s - s / 4},${s + s / 4}L${s + s / 4},${s - s / 4}`,
  diagonalBack: (s) => `M0,0L${s},${s}M${-s / 4},${s - s / 4}L${s / 4},${s + s / 4}M${s - s / 4},${-s / 4}L${s + s / 4},${s / 4}`,
  horizontal: (s) => `M0,${s / 2}H${s}`,
  vertical: (s) => `M${s / 2},0V${s}`,
  cross: (s) => `M0,${s / 2}H${s}M${s / 2},0V${s}`,
  grid: (s) => `M0,0H${s}M0,0V${s}`,
  zigzag: (s) => `M0,${s * 0.75}L${s / 2},${s / 4}L${s},${s * 0.75}`,
};
/** The tile of a pattern: its path, and whether the path is filled (dots) or stroked (lines). */
export function patternTile(p) {
  const s = p.size;
  if (p.path) return { d: p.path, stroke: true, w: p.width, h: p.height };
  if (p.name === 'dots') return { d: `M${s / 2 - s / 6},${s / 2}a${s / 6},${s / 6} 0 1,0 ${s / 3},0a${s / 6},${s / 6} 0 1,0 ${-s / 3},0Z`, stroke: false, w: s, h: s };
  return { d: (PATTERNS[p.name] ?? PATTERNS.diagonal)(s), stroke: true, w: s, h: s };
}

/** A paint as CSS (a tooltip's swatch, an HTML legend): a gradient as linear-gradient(), a pattern as its colour. */
export function cssPaint(v) {
  if (!isPaint(v)) return v;
  const p = normalizePaint(v);
  if (p.kind === 'pattern') return p.color;
  const stops = p.stops.map(([o, c]) => `${c} ${Math.round(o * 100)}%`).join(', ');
  if (p.kind === 'radial') return `radial-gradient(circle at ${p.cx * 100}% ${p.cy * 100}%, ${stops})`;
  const deg = Math.round((Math.atan2(p.x2 - p.x1, -(p.y2 - p.y1)) * 180) / Math.PI);
  return `linear-gradient(${deg}deg, ${stops})`;
}
/** One colour that stands for a paint (to choose a label's contrast, or for a legend that wants one). */
export const solidOf = (v) => (!isPaint(v) ? v : (() => { const p = normalizePaint(v); return p.kind === 'pattern' ? p.color : p.stops[Math.floor(p.stops.length / 2)]?.[1] ?? p.stops[0]?.[1]; })());

/** A paint as a small tree of SVG elements ({ tag, attrs, children }): a gradient or a pattern with this id. */
export function paintTree(v, id) {
  const p = normalizePaint(v);
  const stops = (p.stops ?? []).map(([o, c]) => ({ tag: 'stop', attrs: { offset: o, 'stop-color': c } }));
  if (p.kind === 'linear') return { tag: 'linearGradient', attrs: { id, x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2 }, children: stops };
  if (p.kind === 'radial') return { tag: 'radialGradient', attrs: { id, cx: p.cx, cy: p.cy, r: p.r }, children: stops };
  const t = patternTile(p), kids = [];
  if (p.background && p.background !== 'transparent') kids.push({ tag: 'rect', attrs: { width: t.w, height: t.h, fill: p.background } });
  kids.push({ tag: 'path', attrs: t.stroke ? { d: t.d, fill: 'none', stroke: p.color, 'stroke-width': p.lineWidth } : { d: t.d, fill: p.color } });
  return { tag: 'pattern', attrs: { id, patternUnits: 'userSpaceOnUse', width: t.w, height: t.h }, children: kids };
}
const escAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** A tree of paintTree() as markup. */
export const treeMarkup = (n) => `<${n.tag}${Object.entries(n.attrs).map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('')}>${(n.children ?? []).map(treeMarkup).join('')}</${n.tag}>`;

/** Paints for an SVG: each spec becomes one element in <defs>, made once per drawing. */
export function svgPaints(addDef) {
  const made = new Map(); let n = 0;
  return {
    url(v) {
      if (!isPaint(v)) return v;
      const k = JSON.stringify(v);
      if (!made.has(k)) { const id = `cg${++n}-${Math.random().toString(36).slice(2, 6)}`; addDef(paintTree(v, id)); made.set(k, `url(#${id})`); }
      return made.get(k);
    },
    clear() { made.clear(); },
  };
}

/** The box a path covers (absolute and relative commands): what a canvas gradient spans. */
export function pathBox(d) {
  let x = 0, y = 0, sx = 0, sy = 0, l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  const add = (px, py) => { if (px < l) l = px; if (px > r) r = px; if (py < t) t = py; if (py > b) b = py; };
  const re = /([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g;
  let m;
  while ((m = re.exec(d))) {
    const c = m[1], v = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number), rel = c === c.toLowerCase(), C = c.toUpperCase();
    const step = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 }[C];
    if (!step) { x = sx; y = sy; continue; }
    for (let i = 0; i + step <= v.length; i += step) {
      const q = v.slice(i, i + step);
      if (C === 'H') { x = rel ? x + q[0] : q[0]; add(x, y); continue; }
      if (C === 'V') { y = rel ? y + q[0] : q[0]; add(x, y); continue; }
      if (C === 'A') { const nx = rel ? x + q[5] : q[5], ny = rel ? y + q[6] : q[6], mx = (x + nx) / 2, my = (y + ny) / 2; add(x, y); add(nx, ny); add(mx - q[0], my - q[1]); add(mx + q[0], my + q[1]); x = nx; y = ny; continue; }
      for (let k = 0; k < step; k += 2) add(rel ? x + q[k] : q[k], rel ? y + q[k + 1] : q[k + 1]);
      x = rel ? x + q[step - 2] : q[step - 2]; y = rel ? y + q[step - 1] : q[step - 1];
      if (C === 'M' && i === 0) { sx = x; sy = y; }
    }
  }
  return Number.isFinite(l) ? { x: l, y: t, w: r - l, h: b - t } : { x: 0, y: 0, w: 1, h: 1 };
}

/** A paint as a canvas fill style, over the box of what it fills. */
export function canvasPaint(ctx, v, box, colour = (c) => c) {
  const p = normalizePaint(v);
  if (p.kind === 'pattern') {
    const t = patternTile(p), doc = globalThis.document;
    const tile = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(t.w, t.h) : doc?.createElement('canvas');
    if (!tile) return colour(p.color);
    tile.width = t.w; tile.height = t.h;
    const g = tile.getContext('2d');
    if (p.background && p.background !== 'transparent') { g.fillStyle = colour(p.background); g.fillRect(0, 0, t.w, t.h); }
    const path = new Path2D(t.d);
    if (t.stroke) { g.strokeStyle = colour(p.color); g.lineWidth = p.lineWidth; g.stroke(path); } else { g.fillStyle = colour(p.color); g.fill(path); }
    return ctx.createPattern(tile, 'repeat') ?? colour(p.color);
  }
  const w = Math.max(1, box.w), h = Math.max(1, box.h);
  const grad = p.kind === 'radial'
    ? ctx.createRadialGradient(box.x + p.cx * w, box.y + p.cy * h, 0, box.x + p.cx * w, box.y + p.cy * h, p.r * Math.max(w, h))
    : ctx.createLinearGradient(box.x + p.x1 * w, box.y + p.y1 * h, box.x + p.x2 * w, box.y + p.y2 * h);
  for (const [o, c] of p.stops) grad.addColorStop(Math.min(1, Math.max(0, o)), colour(c));
  return grad;
}

// ── colours as numbers: to mix them (a colour axis) and to choose a label's contrast ──────────
/** A CSS colour (#rgb, #rrggbb, #rrggbbaa, rgb(), rgba(), hsl()) → [r, g, b, a], or null. */
export function parseColor(c) {
  if (typeof c !== 'string') return null;
  const s = c.trim();
  let m = /^#([0-9a-f]{3,8})$/i.exec(s);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map((x) => x + x).join('');
    const n = parseInt(h.slice(0, 6), 16);
    return [n >> 16, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1];
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s);
  if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]];
  m = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s);
  if (m) {
    const h = +m[1] / 360, sat = +m[2] / 100, l = +m[3] / 100;
    const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p = 2 * l - q;
    const f = (t) => { t = (t + 1) % 1; return Math.round(255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p)); };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3), m[4] == null ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]];
  }
  m = /^var\(\s*--[\w-]+\s*,\s*(.+)\)$/.exec(s);
  if (m) return parseColor(m[1]);
  return null;
}
export const toCss = ([r, g, b, a = 1]) => (a >= 1 ? `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}` : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${+a.toFixed(3)})`);
/** Two colours mixed: t = 0 the first, 1 the second. */
export function mix(a, b, t) {
  const p = parseColor(a), q = parseColor(b);
  if (!p || !q) return t < 0.5 ? a : b;
  return toCss(p.map((v, i) => v + (q[i] - v) * t));
}
/** A colour with its opacity changed. */
export function withAlpha(c, a) { const p = parseColor(c); return p ? toCss([p[0], p[1], p[2], a]) : c; }
/** A colour lighter (k > 0, towards white) or darker (k < 0, towards black). */
export function shade(c, k) { return k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k); }
/** How light a colour looks (0 black … 1 white), as WCAG reads it. */
export function luminance(c) {
  const p = parseColor(solidOf(c));
  if (!p) return 1;
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]);
  return p[3] < 1 ? L * p[3] + (1 - p[3]) : L;
}
/** The text colour to read on a fill: near black on light, white on dark. */
export const contrastOn = (fill) => (luminance(fill) > 0.42 ? '#1b2430' : '#ffffff');
