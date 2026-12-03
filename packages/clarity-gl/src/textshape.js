// @clarity-js/gl — letters as solids: words in any font the browser has, pushed out into 3D, for a
// sign over a door, a title that turns, a name cut out of a wall.
//
//   <Mesh geometry={ textShape("TICKETS", { size: 0.4, depth: 0.08 }) } crease={ 30 } color="#f2c14e" metalness={ 0.6 } />
//
// The words are drawn on a canvas in the font, their edges are traced (marching squares, at the
// half-way grey of each edge, so curves stay round), the outlines are thinned to the points that
// matter, holes are found by what lies inside what, and each letter is extruded with its holes.
// <Text> draws words flat and sharp at any size; textShape makes them solid.

import { extrude } from './shapes.js';

/**
 * Closed outlines round what is solid in a picture of greys (0 … 1, `width` × `height`, rows top
 * first): [{ outline, holes }] in the picture's pixels (y down). tolerance: how far (pixels) a thinned
 * outline may stray from the traced one.
 */
export function outlinesOf(grey, width, height, { tolerance = 0.35 } = {}) {
  const at = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : grey[y * width + x]);
  const points = new Map(), links = new Map();
  // a point on the edge between two samples, where the grey crosses one half
  const edge = (x0, y0, x1, y1) => {
    const key = x0 < x1 || y0 < y1 ? `${x0},${y0},${x1},${y1}` : `${x1},${y1},${x0},${y0}`;
    if (!points.has(key)) { const a = at(x0, y0), b = at(x1, y1), t = a === b ? 0.5 : (0.5 - a) / (b - a); points.set(key, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); }
    return key;
  };
  const link = (a, b) => { (links.get(a) || links.set(a, []).get(a)).push(b); (links.get(b) || links.set(b, []).get(b)).push(a); };
  for (let y = -1; y < height; y++) for (let x = -1; x < width; x++) {
    const tl = at(x, y) > 0.5, tr = at(x + 1, y) > 0.5, br = at(x + 1, y + 1) > 0.5, bl = at(x, y + 1) > 0.5;
    const c = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
    if (c === 0 || c === 15) continue;
    const T = () => edge(x, y, x + 1, y), R = () => edge(x + 1, y, x + 1, y + 1), B = () => edge(x, y + 1, x + 1, y + 1), L = () => edge(x, y, x, y + 1);
    switch (c) {
      case 1: case 14: link(L(), B()); break;
      case 2: case 13: link(B(), R()); break;
      case 3: case 12: link(L(), R()); break;
      case 4: case 11: link(T(), R()); break;
      case 6: case 9: link(T(), B()); break;
      case 7: case 8: link(L(), T()); break;
      case 5: case 10: {
        // two corners across from each other: joined through the middle if the middle is solid
        const mid = (at(x, y) + at(x + 1, y) + at(x + 1, y + 1) + at(x, y + 1)) / 4 > 0.5;
        if ((c === 5) === mid) { link(L(), T()); link(B(), R()); } else { link(L(), B()); link(T(), R()); }
        break;
      }
    }
  }
  // walk each loop
  const seen = new Set(), loops = [];
  for (const start of links.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let prev = null, cur = start;
    while (cur && !seen.has(cur)) { seen.add(cur); loop.push(points.get(cur)); const next = links.get(cur).find((k) => k !== prev && !seen.has(k)); prev = cur; cur = next; }
    if (loop.length >= 3) loops.push(thin(loop, tolerance));
  }
  // what is inside how many others: an even count is a solid outline, an odd one a hole in the one round it
  const area = (l) => { let s = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const shapes = loops.filter((l) => l.length >= 3 && Math.abs(area(l)) > 0.5).map((l) => ({ l, a: Math.abs(area(l)), depth: 0, holes: [] }));
  for (const s of shapes) for (const o of shapes) if (o !== s && o.a > s.a && inside(s.l[0], o.l)) s.depth++;
  const outers = shapes.filter((s) => s.depth % 2 === 0);
  for (const s of shapes) {
    if (s.depth % 2 === 0) continue;
    let home = null;
    for (const o of outers) if (o.depth === s.depth - 1 && inside(s.l[0], o.l) && (!home || o.a < home.a)) home = o;
    home?.holes.push(s.l);
  }
  return outers.map((o) => ({ outline: o.l, holes: o.holes }));
}

// fewer points, none more than `tol` from the line it was on (Douglas–Peucker, round a closed loop)
function thin(loop, tol) {
  if (loop.length < 8) return loop;
  let far = 0, best = 0;
  for (let i = 1; i < loop.length; i++) { const d = (loop[i][0] - loop[0][0]) ** 2 + (loop[i][1] - loop[0][1]) ** 2; if (d > best) { best = d; far = i; } }
  const keep = new Uint8Array(loop.length); keep[0] = keep[far] = 1;
  const run = (a, b) => {
    const n = b - a; if (n < 2) return;
    const p = loop[a], q = loop[b % loop.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
    let worst = 0, at = -1;
    for (let i = a + 1; i < b; i++) { const r = loop[i % loop.length], d = Math.abs((r[0] - p[0]) * dy - (r[1] - p[1]) * dx) / l; if (d > worst) { worst = d; at = i; } }
    if (worst > tol) { keep[at % loop.length] = 1; run(a, at); run(at, b); }
  };
  run(0, far); run(far, loop.length);
  return loop.filter((_, i) => keep[i]);
}

/**
 * Words as a solid: triangles for a <Mesh geometry>. size: the height of a capital (about), depth: how
 * thick; font, weight, style: as CSS; align: 'center' | 'left' | 'right' about x = 0; the baseline is at
 * y = 0 and the letters face +z. px: how large they are drawn to be traced (160; more is rounder).
 * bevel: how far the letters' edges are cut back (0; keep it small beside the thinnest stroke), bevelSegments:
 * 1 cuts them off straight, more round them (see extrude()).
 * Without a page (a test, a server) it gives no triangles.
 */
export function textShape(text, { size = 1, depth = 0.2, font = 'system-ui, -apple-system, "Segoe UI", sans-serif', weight = 800, style = 'normal', align = 'center', px = 160, tolerance = 0.35, bevel = 0, bevelSegments = 1 } = {}) {
  if (typeof document === 'undefined' || !text) return new Float32Array(0);
  const css = `${style} ${weight} ${px}px ${font}`, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return new Float32Array(0);
  g.font = css;
  const width = Math.ceil(g.measureText(text).width) + 8, height = Math.ceil(px * 1.45) + 8, base = Math.ceil(px * 1.1) + 4;
  c.width = width; c.height = height;
  g.font = css; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(text, 4, base);
  const rgba = g.getImageData(0, 0, width, height).data, grey = new Float32Array(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = rgba[i * 4 + 3] / 255;
  const k = size / (px * 0.72), shift = align === 'left' ? -4 : align === 'right' ? -(width - 4) : -width / 2;
  const toWorld = (p) => [(p[0] + shift) * k, (base - p[1]) * k];
  const out = [];
  for (const { outline, holes } of outlinesOf(grey, width, height, { tolerance })) {
    for (const v of extrude(outline.map(toWorld), depth, { holes: holes.map((h) => h.map(toWorld)), bevel, bevelSegments })) out.push(v);
  }
  return new Float32Array(out);
}
