// @clarity-js/gl — words in the scene: labels, scores, signs, names over heads.
//
//   <Text text={ "Level " + level } size={ 0.6 } color="#ffffff" position={ [0, 2, 0] } billboard />
//   <Text text="GAME OVER" size={ 1.2 } font="Georgia, serif" weight={ 700 } outlineWidth={ 0.06 } outlineColor="#000000" />
//
// Any font the page has, with no file to ship: each letter is drawn once by the browser, turned
// into a field of distances to its outline, and kept in one picture. A shader finds the outline
// again in that field at whatever size the letter is shown, so text stays sharp close up, takes an
// outline, and a whole <Text> is one draw call. Letters are added to the picture as they are first
// used.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, Texture, material } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { node3d, bind, read, appendChildren } from './components.js';

const INF = 1e20;
// one line of a distance transform (Felzenszwalb & Huttenlocher): for every cell, the squared distance to the nearest marked one
function edt1d(grid, offset, stride, n, f, v, z) {
  v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = grid[offset];
  for (let q = 1, k = 0, s = 0; q < n; q++) {
    f[q] = grid[offset + q * stride];
    const q2 = q * q;
    do { const r = v[k]; s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k], d = q - r; grid[offset + q * stride] = f[r] + d * d; }
}
function edt(grid, w, h, f, v, z) { for (let x = 0; x < w; x++) edt1d(grid, x, w, h, f, v, z); for (let y = 0; y < h; y++) edt1d(grid, y * w, 1, w, f, v, z); }

/**
 * How covered each cell is (0 … 255) → how far each cell is from the outline, as bytes:
 * 128 on the outline, more inside, less outside, reaching 0 and 255 at `spread` cells away.
 */
export function distanceField(alpha, w, h, spread) {
  const n = w * h, outer = new Float64Array(n), inner = new Float64Array(n), size = Math.max(w, h);
  const f = new Float64Array(size), v = new Uint16Array(size), z = new Float64Array(size + 1), out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const a = alpha[i] / 255;                           // a half-covered cell is on the outline: say how far in or out, within the cell
    outer[i] = a >= 1 ? 0 : a <= 0 ? INF : Math.pow(Math.max(0, 0.5 - a), 2);
    inner[i] = a >= 1 ? INF : a <= 0 ? 0 : Math.pow(Math.max(0, a - 0.5), 2);
  }
  edt(outer, w, h, f, v, z); edt(inner, w, h, f, v, z);
  for (let i = 0; i < n; i++) out[i] = Math.max(0, Math.min(255, Math.round(255 * (0.5 - (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / (2 * spread)))));
  return out;
}

const fonts = new Map();
const pieces = (text) => (typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment) : Array.from(text));

/**
 * A font for <Text>: the letters of one face, kept as distance fields in one picture.
 * family, weight, style: as in CSS; px: how large a letter is drawn before it is measured (48:
 * more for very large text or fine faces); spread: how far the field reaches, in those pixels
 * (it is also the widest outline). The same options give the same font, so texts share it.
 * → { texture, glyph(ch), kern(a, b), ascent, descent, lineHeight, px, spread, version, onChange(fn) }
 */
export function createFont({ family = 'system-ui, -apple-system, "Segoe UI", sans-serif', weight = 600, style = 'normal', px = 48, spread = 6 } = {}) {
  const css = `${style} ${weight} ${px}px ${family}`, key = css + '|' + spread;
  if (fonts.has(key)) return fonts.get(key);
  const W = 1024;
  let H = 512, data = new Uint8Array(W * H), ctx = null, canvas = null, penX = 1, penY = 1, row = 0, warned = false;
  const glyphs = new Map(), kerns = new Map(), listeners = new Set();
  const box = { value: new Texture({ width: W, height: H, data, format: 'r8', filter: 'linear', wrap: 'clamp' }) }, size = { value: [W, H] };
  const paper = () => {
    if (ctx || typeof document === 'undefined') return ctx;
    canvas = document.createElement('canvas'); canvas.width = px * 3; canvas.height = px * 2 + spread * 2;
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) { ctx.font = css; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#000'; }
    return ctx;
  };
  const font = {
    family, weight, style, px, spread, css,
    /** The picture the letters are in (it is replaced by a taller one when it fills up). */
    get texture() { return box.value; },
    /** @internal — boxes that every text of this font shares. */
    _box: box, _size: size,
    version: 1, ascent: px * 0.8, descent: px * 0.2, lineHeight: px * 1.2,
    /** A letter: where it is in the picture (in its pixels), how large, where it sits on the line, how far the next one is. */
    glyph(ch) {
      let g = glyphs.get(ch);
      if (g) return g;
      const c = paper();
      if (!c) { g = { x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance: px * 0.5 }; glyphs.set(ch, g); return g; }
      const m = c.measureText(ch), advance = m.width;
      const left = Math.ceil(m.actualBoundingBoxLeft ?? 0), right = Math.ceil(m.actualBoundingBoxRight ?? advance), up = Math.ceil(m.actualBoundingBoxAscent ?? px * 0.8), down = Math.ceil(m.actualBoundingBoxDescent ?? px * 0.2);
      const gw = Math.max(0, left + right), gh = Math.max(0, up + down);
      if (gw === 0 || gh === 0) { g = { x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance }; glyphs.set(ch, g); return g; }      // a space: it moves the pen and shows nothing
      const w = gw + spread * 2, h = gh + spread * 2;
      if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h); c.font = css; c.textBaseline = 'alphabetic'; c.fillStyle = '#000'; }
      c.clearRect(0, 0, w, h); c.fillText(ch, spread + left, spread + up);
      const img = c.getImageData(0, 0, w, h).data, alpha = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) alpha[i] = img[i * 4 + 3];
      const field = distanceField(alpha, w, h, spread);
      // its place in the picture: along a shelf, a new shelf when one is full, a taller picture when all are
      if (penX + w + 1 > W) { penX = 1; penY += row + 1; row = 0; }
      while (penY + h + 1 > H) {
        if (H >= 4096) { if (!warned) { warned = true; console.warn(`[clarity-gl] the font "${family}" has no room for more letters (${glyphs.size} are kept)`); } g = { x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance }; glyphs.set(ch, g); return g; }
        const taller = new Uint8Array(W * H * 2); taller.set(data); data = taller; H *= 2;
        box.value.dispose(); box.value = new Texture({ width: W, height: H, data, format: 'r8', filter: 'linear', wrap: 'clamp' }); size.value = [W, H];
      }
      for (let y = 0; y < h; y++) data.set(field.subarray(y * w, y * w + w), (penY + y) * W + penX);
      g = { x: penX, y: penY, w, h, left: -left - spread, top: up + spread, advance };
      penX += w + 1; row = Math.max(row, h);
      box.value.touch(); glyphs.set(ch, g);
      return g;
    },
    /** How much closer (or farther) the second of two letters sits because of the first. */
    kern(a, b) {
      const k = a + b; let v = kerns.get(k);
      if (v !== undefined) return v;
      const c = paper();
      v = c ? c.measureText(k).width - c.measureText(a).width - c.measureText(b).width : 0;
      if (!(Math.abs(v) > 0.01 && Math.abs(v) < px)) v = 0;
      kerns.set(k, v);
      return v;
    },
    /** Hear when the letters must be laid out again (a web font arrived after text was shown in a stand-in). */
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    _reset() { glyphs.clear(); kerns.clear(); data.fill(0); penX = penY = 1; row = 0; measure(); box.value.touch(); font.version++; for (const fn of listeners) fn(font); },
  };
  const measure = () => {
    const c = paper(); if (!c) return;
    const m = c.measureText('Hg');
    font.ascent = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent ?? px * 0.8; font.descent = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent ?? px * 0.2;
    font.lineHeight = (font.ascent + font.descent) * 1.15;
  };
  measure();
  // a web font that has not arrived yet: the browser draws a stand-in. When the real one comes, start again
  const set = typeof document !== 'undefined' ? document.fonts : null;
  if (set && set.check && set.load) { let had = true; try { had = set.check(css); } catch { had = true; } if (!had) set.load(css).then(() => font._reset(), () => {}); }
  fonts.set(key, font);
  return font;
}

/**
 * Lay words out: where each letter's square goes. size: the height of the letters in the scene
 * (1 em); maxWidth: break lines to fit (0: only at "\n"); align: 'left' | 'center' | 'right';
 * anchorX: 'left' | 'center' | 'right', anchorY: 'top' | 'middle' | 'baseline' | 'bottom': which
 * point of the block is at the origin; lineHeight: × the font's own; letterSpacing: in ems.
 * → { position, uv, count (vertices), width, height, lines }
 */
export function layoutText(font, text, { size = 1, maxWidth = 0, align = null, anchorX = 'center', anchorY = 'middle', lineHeight = 1, letterSpacing = 0 } = {}, into = null) {
  const k = size / font.px, limit = maxWidth > 0 ? maxWidth / k : Infinity, gap = letterSpacing * font.px;
  const lines = [];
  for (const para of String(text ?? '').split('\n')) {
    // words, each with its letters and its width; a line takes words until one does not fit
    let line = { glyphs: [], width: 0 }, word = [], wordW = 0, space = 0, prev = null;
    const flush = () => {
      if (!word.length) return;
      if (line.glyphs.length && line.width + space + wordW > limit) { lines.push(line); line = { glyphs: [], width: 0 }; space = 0; }
      for (const g of word) line.glyphs.push({ g: g.g, x: line.width + space + g.x });
      line.width += space + wordW; word = []; wordW = 0; space = 0;
    };
    for (const ch of pieces(para)) {
      if (ch === ' ' || ch === '\t') { flush(); space += font.glyph(' ').advance * (ch === '\t' ? 4 : 1) + gap; prev = null; continue; }
      const g = font.glyph(ch), kern = prev ? font.kern(prev, ch) : 0;
      word.push({ g, x: wordW + kern }); wordW += kern + g.advance + gap; prev = ch;
    }
    flush(); lines.push(line);
  }
  const step = font.lineHeight * lineHeight, width = lines.reduce((m, l) => Math.max(m, l.width), 0), height = step * (lines.length - 1) + font.ascent + font.descent;
  const ax = anchorX === 'left' ? 0 : anchorX === 'right' ? -width : -width / 2;
  const top = anchorY === 'top' ? 0 : anchorY === 'bottom' ? height : anchorY === 'baseline' ? font.ascent : height / 2;
  let n = 0; for (const l of lines) for (const e of l.glyphs) if (e.g.w) n++;
  const position = into && into.position.length >= n * 18 ? into.position : new Float32Array(Math.max(n, 8) * 18 * (into ? 2 : 1));
  const uv = into && into.uv.length >= n * 12 ? into.uv : new Float32Array((position.length / 18) * 12);
  const how = align ?? anchorX;
  let o = 0, t = 0;
  lines.forEach((l, row) => {
    const lx = ax + (how === 'left' ? 0 : how === 'right' ? width - l.width : (width - l.width) / 2), base = top - font.ascent - row * step;
    for (const e of l.glyphs) {
      const g = e.g; if (!g.w) continue;
      const x0 = (lx + e.x + g.left) * k, x1 = x0 + g.w * k, y1 = (base + g.top) * k, y0 = y1 - g.h * k;
      const u0 = g.x, u1 = g.x + g.w, v0 = g.y + g.h, v1 = g.y;        // v0: the bottom of the letter (the picture's rows run downwards)
      position.set([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0], o); o += 18;
      uv.set([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], t); t += 12;
    }
  });
  position.fill(0, o);                                   // what an earlier, longer text left behind
  return { position, uv, count: n * 6, width: width * k, height: height * k, lines: lines.length };
}

const TEXT_V = /* glsl */`
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec2 uGlyphSize;
out vec2 vUv; out float vDepth;
void main() {
#ifdef BILLBOARD
  // it turns to face the camera: placed where the node is, sized by the node's scale, laid out in the camera's own plane
  vec4 e = viewMatrix * vec4(modelMatrix[3].xyz, 1.0);
  e.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
#else
  vec4 e = viewMatrix * modelMatrix * vec4(position, 1.0);
#endif
  vUv = uv / uGlyphSize; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}`;
const TEXT_F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vUv; in float vDepth; out vec4 o;
uniform sampler2D tGlyphs;
uniform vec4 uColor; uniform vec4 uOutline;     // red green blue · opacity; red green blue · how far out the outline reaches, in the field's own measure
${LIGHTS}
void main() {
  float d = texture(tGlyphs, vUv).r, w = clamp(fwidth(d) * 0.75, 0.002, 0.25);
  float fill = smoothstep(0.5 - w, 0.5 + w, d), all = uOutline.a > 0.0 ? smoothstep(0.5 - uOutline.a - w, 0.5 - uOutline.a + w, d) : fill;
  float a = all * uColor.a;
  if (a < 0.004) discard;
  o = vec4(finish(mix(uOutline.rgb, uColor.rgb, uOutline.a > 0.0 ? fill : 1.0), vDepth), a);
}`)();

const LAYOUT = ['text', 'size', 'maxWidth', 'align', 'anchorX', 'anchorY', 'lineHeight', 'letterSpacing', 'font', 'weight', 'style'];

/**
 * Words as something to draw. Options: text, size (the height of the letters, 1), color, opacity,
 * font (a CSS family, or a font from createFont()), weight, style, maxWidth, align, anchorX,
 * anchorY, lineHeight, letterSpacing, outlineWidth (in ems, up to an eighth), outlineColor,
 * billboard (it always faces the camera), depthTest (false: it shows through what is in front).
 * → { node, width, height, lines, font, set(options), dispose() }
 */
export function createText(lights, options = {}) {
  const p = { text: '', size: 1, color: '#ffffff', opacity: 1, outlineWidth: 0, outlineColor: '#000000', ...options };
  let font = null, stop = null, held = null;
  const geo = new Geometry({ attributes: { position: { data: new Float32Array(8 * 18), size: 3, dynamic: true }, uv: { data: new Float32Array(8 * 12), size: 2, dynamic: true } }, count: 0 });
  const u = { ...lights.uniforms, tGlyphs: { value: null }, uGlyphSize: { value: [1, 1] }, uColor: { value: [1, 1, 1, 1] }, uOutline: { value: [0, 0, 0, 0] } };
  const mat = material({ vertex: TEXT_V, fragment: TEXT_F, uniforms: u, defines: p.billboard ? { BILLBOARD: 1 } : {}, blend: 'alpha', depthWrite: false, depthTest: p.depthTest !== false, cull: 'none' });
  const node = new Node(geo, mat);
  node.order = 5; if (p.billboard) node.pickable = false;       // a billboard is placed by the shader: a ray cannot find it
  const lay = () => {
    const next = p.font && typeof p.font === 'object' ? p.font : createFont({ family: p.font || undefined, weight: p.weight ?? undefined, style: p.style ?? undefined });
    if (next !== font) { stop?.(); font = next; stop = font.onChange(lay); u.tGlyphs = font._box; u.uGlyphSize = font._size; }
    held = layoutText(font, p.text, p, held);
    const a = geo.attributes;
    if (a.position.data !== held.position) { a.position.data = held.position; a.uv.data = held.uv; }
    geo.count = held.count; geo.touch('position').touch('uv');
    api.width = held.width; api.height = held.height; api.lines = held.lines;
  };
  const paint = () => {
    const c = linear(p.color), oc = linear(p.outlineColor), f = font || { px: 48, spread: 6 };
    u.uColor.value = [c[0], c[1], c[2], Number(p.opacity)];
    u.uOutline.value = [oc[0], oc[1], oc[2], Math.min(0.49, Math.max(0, Number(p.outlineWidth)) * f.px / (2 * f.spread))];
  };
  const api = {
    node, material: mat, width: 0, height: 0, lines: 0,
    get font() { return font; },
    set(next = {}) {
      Object.assign(p, next);
      if (LAYOUT.some((k) => k in next)) lay();
      paint();
      if (next.depthTest !== undefined) mat.depthTest = next.depthTest !== false;
      return api;
    },
    dispose() { stop?.(); geo.dispose(); },
  };
  lay(); paint();
  return api;
}

const PROPS = ['text', 'size', 'color', 'opacity', 'font', 'weight', 'style', 'maxWidth', 'align', 'anchorX', 'anchorY', 'lineHeight', 'letterSpacing', 'outlineWidth', 'outlineColor', 'depthTest'];

/**
 * <Text text size color opacity font weight maxWidth align anchorX anchorY lineHeight
 *       letterSpacing outlineWidth outlineColor billboard depthTest />
 *
 * Everything but `billboard` may be state; the words may also be the element's own content:
 * <Text size={ 0.5 }>{ "Score " + score }</Text>. It takes position, rotation, scale and, when it
 * is not a billboard, on:click and the other pointer events (on its letters).
 */
export function Text(props = {}) {
  return _component(() => {
    const holder = new Node();
    const el = node3d('text', holder, props);
    const now = { text: '' };
    let txt = null, ctx = null, watch = null;
    if (props.label === undefined) holder.a11y = { label: () => now.text, role: 'text' };      // read out as its own words, unless it is given a label
    const say = (v) => { now.text = v == null ? '' : String(v); txt?.set({ text: now.text }); ctx?.invalidate('text', 'its words'); };
    if (props.text !== undefined) bind(el, props.text, (v) => { say(v); el.textContent = now.text; });      // the words are in the page too, for whatever reads it
    else if (props.children != null) {
      // the element's own content: it lives in the (hidden) element as ordinary text, and is read again whenever it changes
      appendChildren(el, props.children);
      say(el.textContent);
      if (typeof MutationObserver !== 'undefined') { watch = new MutationObserver(() => say(el.textContent)); watch.observe(el, { characterData: true, childList: true, subtree: true }); }
    }
    for (const k of PROPS) if (k !== 'text' && props[k] !== undefined) bind(el, props[k], (v) => { now[k] = v; txt?.set({ [k]: v }); });
    el.__glonAttach = (c) => {
      ctx = c;
      if (txt) return;
      txt = createText(c.lights, { ...now, billboard: !!read(props.billboard) });
      txt.node.name = holder.name;
      holder.add(txt.node);                               // under the element's node: its place, and its events as they rise
      txt.font.onChange(() => c.invalidate('text', 'its font arrived'));
      c.invalidate('text');
    };
    onDispose(() => { watch?.disconnect(); txt?.dispose(); });
    return el;
  }, 'Text');
}
