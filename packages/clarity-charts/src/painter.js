// @clarity-js/charts — the two surfaces a chart draws on, behind one small set of calls. SVG (the
// default) keeps every mark as an element: a screen reader finds the chart, the server can draw
// it, and a strict Content-Security-Policy lets it through. Canvas draws a million points and lets
// a plugin draw with `chart.ctx`, as Chart.js plugins do. A path is an SVG path string on both
// (Path2D reads the same string on a canvas).

import { isPaint, svgPaints, treeMarkup, canvasPaint, pathBox } from './fills.js';

const SVG = 'http://www.w3.org/2000/svg';

/** The width of a line of text in a font, in pixels (a canvas measures it; without one, a close guess). */
let measurer = null;
export function measureText(text, font) {
  const s = String(text ?? '');
  if (measurer === null) {
    try { const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1) : globalThis.document?.createElement('canvas'); measurer = c?.getContext?.('2d') ?? false; } catch { measurer = false; }
  }
  if (measurer) { measurer.font = fontString(font); return measurer.measureText(s).width; }
  // no canvas (a server): each letter's width as a share of the size, near a sans-serif's
  let w = 0;
  for (const ch of s) w += /[il.,:;'|!]/.test(ch) ? 0.28 : /[ftjrI()[\]\-]/.test(ch) ? 0.36 : /[mwMW@]/.test(ch) ? 0.86 : /[A-Z]/.test(ch) ? 0.68 : /[0-9]/.test(ch) ? 0.57 : ch === ' ' ? 0.28 : /[a-z]/.test(ch) ? 0.53 : 0.6;
  const bold = font?.weight === 'bold' || Number(font?.weight) >= 600;
  return w * (font?.size ?? 12) * (bold ? 1.06 : 1);
}
export const fontString = (f = {}) => `${f.style ?? 'normal'} ${f.weight ?? 'normal'} ${f.size ?? 12}px ${f.family ?? 'system-ui, sans-serif'}`;

/** An SVG surface. */
export function svgPainter(svg) {
  let parent = svg, clipId = 0, defs = null;
  const groups = new Map();
  const attr = (e, a) => { for (const k in a) if (a[k] != null && a[k] !== '') e.setAttribute(k, a[k]); return e; };
  const make = (tag, a) => { const e = attr(document.createElementNS(SVG, tag), a); parent.appendChild(e); return e; };
  const build = (n) => { const e = attr(document.createElementNS(SVG, n.tag), n.attrs); for (const c of n.children ?? []) e.appendChild(build(c)); return e; };
  const paints = svgPaints((tree) => { if (!defs) { defs = document.createElementNS(SVG, 'defs'); svg.insertBefore(defs, svg.firstChild); } defs.appendChild(build(tree)); });
  const stroke = (st) => ({
    fill: paints.url(st.fill) ?? 'none', stroke: paints.url(st.stroke) ?? 'none', 'stroke-width': st.stroke ? st.width ?? 1 : null,
    'stroke-dasharray': st.dash?.length ? st.dash.join(' ') : null, 'stroke-dashoffset': st.dashOffset || null, opacity: st.opacity != null && st.opacity < 1 ? st.opacity : null,
    'stroke-linecap': st.cap ?? null, 'stroke-linejoin': st.join ?? null, 'clip-path': st.clip ?? null,
  });
  return {
    kind: 'svg', element: svg,
    // the picture fills its container's width and keeps its shape: it never pushes the container wider
    size(w, h) { attr(svg, { width: w, height: h, viewBox: `0 0 ${w} ${h}` }); svg.style.width = '100%'; svg.style.height = 'auto'; svg.style.maxWidth = '100%'; },
    clear() { svg.replaceChildren(); groups.clear(); parent = svg; defs = null; paints.clear(); },
    paint: (v) => paints.url(v),
    /** Draw into a named layer from here on (layers keep the order they were first asked for). */
    layer(name) { let g = groups.get(name); if (!g) { g = document.createElementNS(SVG, 'g'); g.setAttribute('data-layer', name); svg.appendChild(g); groups.set(name, g); } parent = g; return g; },
    path(d, st = {}) { if (d) return make('path', { d, ...stroke(st) }); return null; },
    rect(x, y, w, h, st = {}) { return make('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), rx: st.radius || null, ...stroke(st) }); },
    circle(cx, cy, r, st = {}) { return make('circle', { cx, cy, r: Math.max(0, r), ...stroke(st) }); },
    line(x1, y1, x2, y2, st = {}) { return make('line', { x1, y1, x2, y2, ...stroke({ ...st, fill: null }) }); },
    text(str, x, y, st = {}) {
      const f = st.font ?? {}, e = make('text', {
        x, y, fill: paints.url(st.fill) ?? '#666', 'font-size': f.size ?? 12, 'font-family': f.family ?? null, 'font-weight': f.weight ?? null, 'font-style': f.style ?? null,
        'text-anchor': { left: 'start', center: 'middle', right: 'end', start: 'start', end: 'end' }[st.align ?? 'left'],
        'dominant-baseline': { top: 'hanging', middle: 'central', bottom: 'text-after-edge', alphabetic: null }[st.baseline ?? 'alphabetic'],
        transform: st.rotate ? `rotate(${st.rotate} ${x} ${y})` : null, opacity: st.opacity != null && st.opacity < 1 ? st.opacity : null,
      });
      e.textContent = String(str);
      return e;
    },
    /** A clipping rectangle: the id to give marks as st.clip. */
    clipRect(x, y, w, h) { const id = `cc${++clipId}-${Math.random().toString(36).slice(2, 7)}`; const defs = make('defs', {}); const cp = attr(document.createElementNS(SVG, 'clipPath'), { id }); defs.appendChild(cp); cp.appendChild(attr(document.createElementNS(SVG, 'rect'), { x, y, width: Math.max(0, w), height: Math.max(0, h) })); return `url(#${id})`; },
    /** A clipping path (any SVG path): the id to give marks as st.clip. */
    clipPath(d) { const id = `cp${++clipId}-${Math.random().toString(36).slice(2, 7)}`; const defs = make('defs', {}); const cp = attr(document.createElementNS(SVG, 'clipPath'), { id }); defs.appendChild(cp); cp.appendChild(attr(document.createElementNS(SVG, 'path'), { d })); return `url(#${id})`; },
    measure: measureText,
  };
}

// a colour a canvas can take: a CSS variable is looked up on the element
function resolver(canvas) {
  const cache = new Map();
  return (c) => {
    if (typeof c !== 'string' || !c.includes('var(')) return c;
    if (cache.has(c)) return cache.get(c);
    const m = /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/.exec(c);
    let v = m ? globalThis.getComputedStyle?.(canvas).getPropertyValue(m[1]).trim() : '';
    if (!v) v = m?.[2]?.trim() ?? '#666';
    cache.set(c, v);
    return v;
  };
}

/** A canvas surface (drawn at the screen's pixel ratio). */
export function canvasPainter(canvas, { pixelRatio } = {}) {
  const ctx = canvas.getContext('2d');
  const colour = resolver(canvas);
  let w = 0, h = 0, clipBox = null;
  const ratio = () => pixelRatio ?? globalThis.devicePixelRatio ?? 1;
  const apply = (st) => {
    ctx.globalAlpha = st.opacity ?? 1;
    ctx.setLineDash(st.dash ?? []); ctx.lineDashOffset = st.dashOffset ?? 0;
    ctx.lineCap = st.cap ?? 'butt'; ctx.lineJoin = st.join ?? 'miter'; ctx.lineWidth = st.width ?? 1;
  };
  const clips = new Map();
  const style = (v, box) => (isPaint(v) ? canvasPaint(ctx, v, box(), colour) : colour(v));
  const finish = (p, st, box = () => ({ x: 0, y: 0, w, h })) => {
    ctx.save();
    if (st.clip && clips.has(st.clip)) ctx.clip(clips.get(st.clip));
    else if (st.clip && clipBox) { ctx.beginPath(); ctx.rect(...clipBox); ctx.clip(); }
    apply(st);
    if (st.fill && st.fill !== 'none') { ctx.fillStyle = style(st.fill, box); ctx.fill(p); }
    if (st.stroke && st.stroke !== 'none' && (st.width ?? 1) > 0) { ctx.strokeStyle = style(st.stroke, box); ctx.stroke(p); }
    ctx.restore();
  };
  return {
    kind: 'canvas', element: canvas, ctx,
    size(cw, ch) {
      w = cw; h = ch; const r = ratio();
      canvas.width = Math.round(cw * r); canvas.height = Math.round(ch * r);
      canvas.style.width = '100%'; canvas.style.maxWidth = cw + 'px'; canvas.style.height = 'auto';
      ctx.setTransform(r, 0, 0, r, 0, 0);
    },
    clear() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore(); clips.clear(); clipBox = null; },
    layer() { return null; },
    path(d, st = {}) { if (d) finish(new Path2D(d), st, () => pathBox(d)); },
    rect(x, y, rw, rh, st = {}) { const p = new Path2D(); if (st.radius && p.roundRect) p.roundRect(x, y, Math.max(0, rw), Math.max(0, rh), st.radius); else p.rect(x, y, Math.max(0, rw), Math.max(0, rh)); finish(p, st, () => ({ x, y, w: rw, h: rh })); },
    circle(cx, cy, r, st = {}) { const p = new Path2D(); p.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2); finish(p, st, () => ({ x: cx - r, y: cy - r, w: 2 * r, h: 2 * r })); },
    paint: (v) => v,
    line(x1, y1, x2, y2, st = {}) { const p = new Path2D(); p.moveTo(x1, y1); p.lineTo(x2, y2); finish(p, { ...st, fill: null }); },
    text(str, x, y, st = {}) {
      ctx.save();
      ctx.globalAlpha = st.opacity ?? 1; ctx.fillStyle = colour(st.fill ?? '#666'); ctx.font = fontString(st.font);
      ctx.textAlign = st.align === 'center' ? 'center' : st.align === 'right' || st.align === 'end' ? 'right' : 'left';
      ctx.textBaseline = st.baseline ?? 'alphabetic';
      if (st.rotate) { ctx.translate(x, y); ctx.rotate((st.rotate * Math.PI) / 180); ctx.fillText(String(str), 0, 0); } else ctx.fillText(String(str), x, y);
      ctx.restore();
    },
    clipRect(x, y, cw, ch) { clipBox = [x, y, cw, ch]; return 'area'; },
    clipPath(d) { const id = 'p' + clips.size; clips.set(id, new Path2D(d)); return id; },
    measure: measureText,
    get width() { return w; }, get height() { return h; },
  };
}

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** An SVG drawn as a string (for a server, an e-mail or a file): the same calls, no DOM. */
let strings = 0;
export function stringPainter() {
  // ids are unique across the SVGs of one page (several charts drawn on a server into one HTML)
  const layers = new Map(), order = [], rid = (++strings).toString(36); let cur = null, w = 0, h = 0, clipId = 0; const defs = [];
  const paints = svgPaints((tree) => defs.push(treeMarkup(tree)));
  const put = (s) => { if (!cur) { cur = []; layers.set('_', cur); order.push('_'); } cur.push(s); };
  const a = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
  const st = (s) => ({ fill: paints.url(s.fill) ?? 'none', stroke: paints.url(s.stroke) ?? 'none', 'stroke-width': s.stroke ? s.width ?? 1 : null, 'stroke-dasharray': s.dash?.length ? s.dash.join(' ') : null, opacity: s.opacity != null && s.opacity < 1 ? s.opacity : null, 'stroke-linecap': s.cap ?? null, 'stroke-linejoin': s.join ?? null, 'clip-path': s.clip ?? null });
  return {
    kind: 'string',
    size(cw, ch) { w = cw; h = ch; },
    clear() { layers.clear(); order.length = 0; cur = null; defs.length = 0; paints.clear(); },
    paint: (v) => paints.url(v),
    layer(name) { if (!layers.has(name)) { layers.set(name, []); order.push(name); } cur = layers.get(name); return null; },
    path(d, s = {}) { if (d) put(`<path${a({ d, ...st(s) })}/>`); },
    rect(x, y, rw, rh, s = {}) { put(`<rect${a({ x, y, width: Math.max(0, rw), height: Math.max(0, rh), rx: s.radius || null, ...st(s) })}/>`); },
    circle(cx, cy, r, s = {}) { put(`<circle${a({ cx, cy, r: Math.max(0, r), ...st(s) })}/>`); },
    line(x1, y1, x2, y2, s = {}) { put(`<line${a({ x1, y1, x2, y2, ...st({ ...s, fill: null }) })}/>`); },
    text(str, x, y, s = {}) { const f = s.font ?? {}; put(`<text${a({ x, y, fill: paints.url(s.fill) ?? '#666', 'font-size': f.size ?? 12, 'font-family': f.family ?? null, 'font-weight': f.weight ?? null, 'text-anchor': { left: 'start', center: 'middle', right: 'end', start: 'start', end: 'end' }[s.align ?? 'left'], 'dominant-baseline': { top: 'hanging', middle: 'central', bottom: 'text-after-edge', alphabetic: null }[s.baseline ?? 'alphabetic'], transform: s.rotate ? `rotate(${s.rotate} ${x} ${y})` : null })}>${esc(str)}</text>`); },
    clipRect(x, y, cw, ch) { const id = `sc${rid}-${++clipId}`; defs.push(`<clipPath id="${id}"><rect${a({ x, y, width: Math.max(0, cw), height: Math.max(0, ch) })}/></clipPath>`); return `url(#${id})`; },
    clipPath(d) { const id = `sp${rid}-${++clipId}`; defs.push(`<clipPath id="${id}"><path${a({ d })}/></clipPath>`); return `url(#${id})`; },
    measure: measureText,
    toString(label = '') { return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"${label ? ` aria-label="${esc(label)}"` : ''}><defs>${defs.join('')}</defs>${order.map((n) => `<g data-layer="${esc(n)}">${layers.get(n).join('')}</g>`).join('')}</svg>`; },
  };
}
