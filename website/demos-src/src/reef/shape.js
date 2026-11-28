// reef/shape.js — how the reef's shapes are put together. A "part" is a triangle list with a
// normal and a colour at every corner: { p, n, c }. Parts are bent, painted and joined here,
// then become one Geometry — one draw call per kind of coral, however many branches it has.

import { Geometry, normals, linear, mat4, quat } from '@clarity-js/gl';

const TAU = Math.PI * 2;

/** Triangles → a part. crease as in normals(): 0 facets, 180 everything rounded. */
export const part = (p, crease = 180) => ({ p, n: normals(p, crease), c: null });

const tints = new Map();
/** '#rrggbb' → linear [r, g, b] (remembered: the same few colours are asked for thousands of times). */
export function tint(c) {
  if (typeof c !== 'string') return c;
  let v = tints.get(c);
  if (!v) tints.set(c, (v = linear(c)));
  return v;
}

/** Colour every corner: fn(x, y, z) → '#rrggbb' or a linear [r, g, b] (values over 1 are fine: bright tips). */
export function paint(pt, fn) {
  const p = pt.p, c = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) { const v = tint(fn(p[i], p[i + 1], p[i + 2])); c[i] = v[0]; c[i + 1] = v[1]; c[i + 2] = v[2]; }
  pt.c = c;
  return pt;
}

/** Join parts into one Geometry (position, normal, color). `extra` adds more attributes. */
export function merge(parts, extra = {}) {
  let n = 0;
  for (const pt of parts) n += pt.p.length;
  const position = new Float32Array(n), normal = new Float32Array(n), color = new Float32Array(n);
  let o = 0;
  for (const pt of parts) {
    position.set(pt.p, o); normal.set(pt.n, o);
    if (pt.c) color.set(pt.c, o); else color.fill(1, o, o + pt.p.length);
    o += pt.p.length;
  }
  return new Geometry({ attributes: { position: { data: position }, normal: { data: normal }, color: { data: color }, ...extra } });
}

/** One part, as a Geometry. */
export const solid = (pt, extra) => merge([pt], extra);

/**
 * A tapered tube standing on y = 0: radius r0 at the bottom, r1 at the top, `rows` bands of
 * faces up its height (a tube that sways needs a few). cap: 'top' | 'both' | false.
 * Its normals are exact, so even a three-sided tentacle shades round.
 */
export function tube(r0, r1, h, sides = 6, rows = 1, cap = false) {
  const p = [], n = [], slope = (r0 - r1) / h, nl = Math.hypot(1, slope);
  const at = (k, s) => { const a = (s / sides) * TAU, r = r0 + (r1 - r0) * k; return [Math.sin(a) * r, k * h, Math.cos(a) * r, Math.sin(a) / nl, slope / nl, Math.cos(a) / nl]; };
  const tri = (a, b, c) => { p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); n.push(a[3], a[4], a[5], b[3], b[4], b[5], c[3], c[4], c[5]); };
  for (let i = 0; i < rows; i++) for (let s = 0; s < sides; s++) {
    const a = at(i / rows, s), b = at(i / rows, s + 1), c = at((i + 1) / rows, s + 1), d = at((i + 1) / rows, s);
    tri(a, b, c); tri(a, c, d);
  }
  if (cap) for (let s = 0; s < sides; s++) {
    const a = at(1, s), b = at(1, s + 1);
    tri([0, h, 0, 0, 1, 0], [a[0], h, a[2], 0, 1, 0], [b[0], h, b[2], 0, 1, 0]);
    if (cap === 'both') { const c = at(0, s), d = at(0, s + 1); tri([0, 0, 0, 0, -1, 0], [d[0], 0, d[2], 0, -1, 0], [c[0], 0, c[2], 0, -1, 0]); }
  }
  return { p, n, c: null };
}

const q = quat.create(), m = mat4.create(), ONE = [1, 1, 1], UP = [0, 1, 0];
/** Turn a part (its normals too) so that its own +y points along `dir`, then move it to `at`. */
export function aim(pt, at, dir) {
  // +y → dir: the turn about the axis that is square to both
  const l = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = [dir[0] / l, dir[1] / l, dir[2] / l];
  const ax = [UP[1] * d[2] - UP[2] * d[1], UP[2] * d[0] - UP[0] * d[2], UP[0] * d[1] - UP[1] * d[0]], s = Math.hypot(ax[0], ax[1], ax[2]);
  if (s < 1e-7) { q[0] = d[1] < 0 ? 1 : 0; q[1] = 0; q[2] = 0; q[3] = d[1] < 0 ? 0 : 1; }
  else quat.fromAxisAngle(q, [ax[0] / s, ax[1] / s, ax[2] / s], Math.atan2(s, d[1]));
  mat4.compose(m, at, q, ONE);
  const p = pt.p, n = pt.n;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2], a = n[i], b = n[i + 1], c = n[i + 2];
    p[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; p[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; p[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    n[i] = m[0] * a + m[4] * b + m[8] * c; n[i + 1] = m[1] * a + m[5] * b + m[9] * c; n[i + 2] = m[2] * a + m[6] * b + m[10] * c;
  }
  return pt;
}

/** A tapered branch from a to b (radius ra → rb). cap: close the far end. */
export function limb(a, b, ra, rb, sides = 6, cap = false) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return aim(tube(ra, rb, Math.hypot(d[0], d[1], d[2]), sides, 1, cap ? 'top' : false), a, d);
}

/** A sheet: fn(u, v) → [x, y, z] for u, v in 0 … 1, as nx × ny squares. Faces +z when x grows with u and y with v. */
export function sheet(nx, ny, fn) {
  const p = [], at = (i, j) => fn(i / nx, j / ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    p.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return p;
}

/** A flat outline ([x, y] points, any order of winding) given thickness along z: fins and tails. Triangles, to be turned and placed. */
export function slab(points, thick) {
  let area = 0;
  for (let i = 0; i < points.length; i++) { const a = points[i], b = points[(i + 1) % points.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const pts = area < 0 ? [points[0], ...points.slice(1).reverse()] : points, z = thick / 2, p = [];    // the fan below starts at the first point: keep it first
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[0], b = pts[i], c = pts[i + 1];
    p.push(a[0], a[1], z, b[0], b[1], z, c[0], c[1], z, a[0], a[1], -z, c[0], c[1], -z, b[0], b[1], -z);
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    p.push(a[0], a[1], -z, b[0], b[1], -z, b[0], b[1], z, a[0], a[1], -z, b[0], b[1], z, a[0], a[1], z);
  }
  return p;
}

/** Part of a ball, turned on a lathe: from the angle `from` (0 = the top) down to `to` (radians), `rows` bands, `sides` round. */
export function dome(radius, sides, rows, to = Math.PI / 2, from = 0) {
  const profile = [];
  for (let i = 0; i <= rows; i++) { const t = to + (from - to) * (i / rows); profile.push([Math.max(0, Math.sin(t)) * radius, Math.cos(t) * radius]); }
  if (from === 0) profile[rows][0] = 0;
  const out = [];
  for (let s = 0; s < sides; s++) {
    const a = (s / sides) * TAU, b = ((s + 1) / sides) * TAU, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
    for (let i = 0; i < rows; i++) {
      const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
      if (r0 > 0) out.push(sa * r0, y0, ca * r0, sb * r0, y0, cb * r0, sb * r1, y1, cb * r1);
      if (r1 > 0) out.push(sa * r0, y0, ca * r0, sb * r1, y1, cb * r1, sa * r1, y1, ca * r1);
    }
  }
  return out;
}

/** Part of a ring lying flat (round the y axis), `angle` radians of it. */
export function arc(radius, tubeR, segments, sides, angle) {
  const out = [], at = (i, j) => {
    const a = (i / segments) * angle, b = (j / sides) * TAU, r = radius + Math.cos(b) * tubeR;
    return [Math.sin(a) * r, Math.sin(b) * tubeR, Math.cos(a) * r];
  };
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}

/** Many copies of one geometry: matrices (and a colour each) that the caller fills. Returns the geometry and a way to write copy i. */
export function copies(geo, count, { colors = true, dynamic = false } = {}) {
  const matrices = new Float32Array(count * 16), tints = colors ? new Float32Array(count * 3).fill(1) : null;
  for (let i = 0; i < count; i++) matrices[i * 16] = matrices[i * 16 + 5] = matrices[i * 16 + 10] = matrices[i * 16 + 15] = 1;
  const attributes = { ...geo.attributes, instanceMatrix: { data: matrices, size: 16, instanced: true, dynamic } };
  if (tints) attributes.instanceColor = { data: tints, size: 3, instanced: true };
  const g = new Geometry({ attributes, instances: count });
  g.count = geo.count;
  return { geometry: g, matrices, tints };
}
