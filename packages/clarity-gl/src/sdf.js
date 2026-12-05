// @clarity-js/gl — shapes from formulas: drawn without triangles, by walking a ray until it meets them.
//
//   const blob = sdf.union(
//     sdf.sphere(1).at([0, 1, 0]).color('#e24a4a'),
//     sdf.box([2.4, 0.4, 2.4]).round(0.1).color('#8a8f98'),
//     sdf.torus(1.4, 0.2).at(() => [0, 1 + Math.sin(t), 0]),        // a function: it may move every frame
//   ).smooth(0.5)                                                   // they melt into one another
//   <SDF shape={ blob } bounds={ [6, 5, 6] } receiveShadow />
//
// A shape is a formula that says, for any point, how far it is from the surface (below zero: inside):
// a signed distance. Shapes are joined, cut from one another and crossed, sharply or with a soft
// seam; moved, turned, rounded, hollowed, repeated. The picture is made in the fragment shader: for
// each pixel a ray steps forward by the distance the formula gives until it is at the surface. It
// is lit by the scene's lights like any mesh, stands in front of and behind meshes rightly (it
// writes its own depth), and shades itself.
//
// The same formula runs in JavaScript: shape.distance(x, y, z) for a ball that must not sink in,
// shape.raycast(origin, direction) for a click, shape.mesh() for triangles (marching cubes: for
// physics, for printing), and a smooth field takes a shape as its ground (smooth.js).

import { _component, effect, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { mat4, quat } from './math.js';
import { node3d, read, callback, bind, EVENT } from './components.js';
import { box as boxShape } from './shapes.js';
import { marchCubes } from './smooth.js';

const num = (v) => { const s = String(Number(v)); return /[.e]/.test(s) ? s : s + '.0'; };
const vec = (v) => `vec3(${num(v[0])}, ${num(v[1])}, ${num(v[2])})`;
const dyn = (v) => typeof v === 'function';
const val = (v) => (typeof v === 'function' ? v() : v);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const mix = (a, b, t) => a + (b - a) * t;
const len2 = (x, y) => Math.hypot(x, y), len3 = (x, y, z) => Math.hypot(x, y, z);

const GLSL = /* glsl */`
float sdBox(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdTorus(vec3 p, float R, float r) { return length(vec2(length(p.xz) - R, p.y)) - r; }
float sdCapsule(vec3 p, float h, float r) { p.y -= clamp(p.y, -h, h); return length(p) - r; }
float sdCylinder(vec3 p, float r, float h) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
float sdCone(vec3 p, float r, float h) {
  vec2 q = vec2(length(p.xz), p.y), k1 = vec2(0.0, h), k2 = vec2(-r, 2.0 * h);
  vec2 ca = vec2(q.x - min(q.x, q.y < 0.0 ? r : 0.0), abs(q.y) - h), cb = q - k1 + k2 * clamp(dot(k1 - q, k2) / dot(k2, k2), 0.0, 1.0);
  return (cb.x < 0.0 && ca.y < 0.0 ? -1.0 : 1.0) * sqrt(min(dot(ca, ca), dot(cb, cb)));
}
float sdEllipsoid(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k1 > 1e-6 ? k0 * (k0 - 1.0) / k1 : -min(r.x, min(r.y, r.z)); }
float sdOctahedron(vec3 p, float s) { p = abs(p); return (p.x + p.y + p.z - s) * 0.57735027; }
// two shapes as one, one cut from the other, what two share: rgb is the colour, a the distance; k is how soft the seam is
vec4 opJoin(vec4 a, vec4 b, float k) { float h = clamp(0.5 + 0.5 * (b.a - a.a) / max(k, 1e-5), 0.0, 1.0); return vec4(mix(b.rgb, a.rgb, h), mix(b.a, a.a, h) - k * h * (1.0 - h)); }
vec4 opCut(vec4 a, vec4 b, float k) { float h = clamp(0.5 - 0.5 * (a.a + b.a) / max(k, 1e-5), 0.0, 1.0); return vec4(mix(a.rgb, b.rgb, h), mix(a.a, -b.a, h) + k * h * (1.0 - h)); }
vec4 opCross(vec4 a, vec4 b, float k) { float h = clamp(0.5 - 0.5 * (b.a - a.a) / max(k, 1e-5), 0.0, 1.0); return vec4(mix(b.rgb, a.rgb, h), mix(b.a, a.a, h) + k * h * (1.0 - h)); }
`;
// the same in JavaScript: a result is [r, g, b, distance]
const J = {
  box: (x, y, z, b) => { const qx = Math.abs(x) - b[0], qy = Math.abs(y) - b[1], qz = Math.abs(z) - b[2]; return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0); },
  torus: (x, y, z, R, r) => len2(len2(x, z) - R, y) - r,
  capsule: (x, y, z, h, r) => len3(x, y - clamp(y, -h, h), z) - r,
  cylinder: (x, y, z, r, h) => { const dx = Math.abs(len2(x, z)) - r, dy = Math.abs(y) - h; return Math.min(Math.max(dx, dy), 0) + len2(Math.max(dx, 0), Math.max(dy, 0)); },
  cone: (x, y, z, r, h) => {
    const qx = len2(x, z), qy = y, k2x = -r, k2y = 2 * h, cax = qx - Math.min(qx, qy < 0 ? r : 0), cay = Math.abs(qy) - h;
    const t = clamp(((0 - qx) * k2x + (h - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1), cbx = qx - 0 + k2x * t, cby = qy - h + k2y * t;
    return (cbx < 0 && cay < 0 ? -1 : 1) * Math.sqrt(Math.min(cax * cax + cay * cay, cbx * cbx + cby * cby));
  },
  ellipsoid: (x, y, z, r) => { const k0 = len3(x / r[0], y / r[1], z / r[2]), k1 = len3(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -Math.min(r[0], r[1], r[2]); },
  octahedron: (x, y, z, s) => (Math.abs(x) + Math.abs(y) + Math.abs(z) - s) * 0.57735027,
  join: (a, b, k) => { const h = clamp(0.5 + 0.5 * (b[3] - a[3]) / Math.max(k, 1e-5), 0, 1); return [mix(b[0], a[0], h), mix(b[1], a[1], h), mix(b[2], a[2], h), mix(b[3], a[3], h) - k * h * (1 - h)]; },
  cut: (a, b, k) => { const h = clamp(0.5 - 0.5 * (a[3] + b[3]) / Math.max(k, 1e-5), 0, 1); return [mix(a[0], b[0], h), mix(a[1], b[1], h), mix(a[2], b[2], h), mix(a[3], -b[3], h) + k * h * (1 - h)]; },
  cross: (a, b, k) => { const h = clamp(0.5 - 0.5 * (b[3] - a[3]) / Math.max(k, 1e-5), 0, 1); return [mix(b[0], a[0], h), mix(b[1], a[1], h), mix(b[2], a[2], h), mix(b[3], a[3], h) + k * h * (1 - h)]; },
};
// a turn by three angles (round x, then y, then z, as a mesh's rotation), as the nine numbers that take a point back into the shape's own space
const turnBack = (r) => {
  const m = mat4.create(); mat4.compose(m, [0, 0, 0], quat.fromEulerYXZ([0, 0, 0, 1], r[0], r[1], r[2]), [1, 1, 1]);      // as a Node turns
  return [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]];                // the transpose of the turn: its inverse (as columns)
};

let ids = 0;
/**
 * One shape. Every shape has these, and each gives a new shape (the one it is called on is not changed):
 *   at([x, y, z])       moved          turn([rx, ry, rz])  turned (radians, as a mesh's rotation)      scale(s)   larger or smaller
 *   round(r)            its edges rounded (it grows by r)   shell(t)   only a skin, t thick             color(c)   its colour
 *   repeat([px, py, pz], count)   again and again, every px, py, pz (0: not along that axis); count: how many each way from the middle
 *   mirror('x' | 'xz' …)          the half on the far side of those axes is the near half's mirror image
 *   twist(k)            wrung round the y axis, k radians a unit
 *   smooth(k)           (a join, a cut or a crossing) with a soft seam, k wide
 *   keep()              (a cut) the wall of the cut keeps the colour of what was cut, not the colour of what cut it
 * A number given as a function (at(() => [x, y, z]), sphere(() => r)) is asked again for every picture: the shape moves
 * without being made again.
 *   distance(x, y, z)   how far a point is from the surface (below 0: inside)     colorAt(x, y, z) → [r, g, b] (linear light)
 *   raycast(origin, direction, far) → { point, normal, distance } or null          normalAt(x, y, z)
 *   bounds(reach)       a box that holds it: { min, max } (looked for within `reach` (16) of the origin)
 *   extent()            a box that holds it, from the formula itself: exact for plain shapes, never too small for the rest
 *   mesh({ bounds, cell, color })   its surface as triangles: { position, normal, index, color? }
 */
class Shape {
  constructor(kind, args = {}, kids = []) { this.kind = kind; this.args = args; this.kids = kids; this.id = ++ids; }
  _with(kind, args) { return new Shape(kind, args, [this]); }
  at(p) { return this._with('at', { p }); }
  turn(r) { return this._with('turn', { r }); }
  scale(s) { return this._with('scale', { s }); }
  round(r) { return this._with('round', { r }); }
  shell(t) { return this._with('shell', { t }); }
  color(c) { return this._with('color', { c }); }
  repeat(period, count = null) { return this._with('repeat', { period, count }); }
  mirror(axes = 'x') { return this._with('mirror', { axes: String(axes) }); }
  twist(k) { return this._with('twist', { k }); }
  smooth(k) {
    if (this.kind !== 'join' && this.kind !== 'cut' && this.kind !== 'cross') throw new Error('[clarity-gl] sdf: smooth() softens the seam of a union, a subtract or an intersect, not a ' + this.kind);
    return new Shape(this.kind, { ...this.args, k }, this.kids);
  }
  keep() {
    if (this.kind !== 'cut' && this.kind !== 'cross') throw new Error('[clarity-gl] sdf: keep() is for a subtract or an intersect (the wall of a cut keeps the colour of what was cut), not a ' + this.kind);
    return new Shape(this.kind, { ...this.args, keep: true }, this.kids);
  }

  /** [r, g, b, distance] at a point. deep: the colour is that of the stuff there, not of the surface nearest (what a cut left is the colour of what was cut, all through). */
  sample(x, y, z, deep = false) {
    const a = this.args, k = this.kids;
    switch (this.kind) {
      case 'sphere': return [1, 1, 1, len3(x, y, z) - val(a.r)];
      case 'box': { const s = val(a.size); return [1, 1, 1, J.box(x, y, z, [s[0] / 2, s[1] / 2, s[2] / 2])]; }
      case 'torus': return [1, 1, 1, J.torus(x, y, z, val(a.R), val(a.r))];
      case 'capsule': return [1, 1, 1, J.capsule(x, y, z, val(a.length) / 2, val(a.r))];
      case 'cylinder': return [1, 1, 1, J.cylinder(x, y, z, val(a.r), val(a.height) / 2)];
      case 'cone': return [1, 1, 1, J.cone(x, y, z, val(a.r), val(a.height) / 2)];
      case 'ellipsoid': return [1, 1, 1, J.ellipsoid(x, y, z, val(a.radii))];
      case 'octahedron': return [1, 1, 1, J.octahedron(x, y, z, val(a.r))];
      case 'plane': return [1, 1, 1, y - val(a.height)];
      case 'at': { const p = val(a.p); return k[0].sample(x - p[0], y - p[1], z - p[2], deep); }
      case 'turn': { const m = turnBack(val(a.r)); return k[0].sample(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z, deep); }
      case 'scale': { const s = val(a.s), r = k[0].sample(x / s, y / s, z / s, deep); r[3] *= s; return r; }
      case 'round': { const r = k[0].sample(x, y, z, deep); r[3] -= val(a.r); return r; }
      case 'shell': { const r = k[0].sample(x, y, z, deep); r[3] = Math.abs(r[3]) - val(a.t) / 2; return r; }
      case 'color': { const r = k[0].sample(x, y, z, deep), c = linear(val(a.c)); return [c[0], c[1], c[2], r[3]]; }
      case 'repeat': {
        const p = val(a.period), n = a.count == null ? null : Array.isArray(a.count) ? a.count : [a.count, a.count, a.count], q = [x, y, z];
        for (let i = 0; i < 3; i++) if (p[i] > 0) { let c = Math.round(q[i] / p[i]); if (n) c = clamp(c, -n[i], n[i]); q[i] -= p[i] * c; }
        return k[0].sample(q[0], q[1], q[2], deep);
      }
      case 'mirror': return k[0].sample(a.axes.includes('x') ? Math.abs(x) : x, a.axes.includes('y') ? Math.abs(y) : y, a.axes.includes('z') ? Math.abs(z) : z, deep);
      case 'twist': { const t = val(a.k) * y, c = Math.cos(t), s = Math.sin(t), r = k[0].sample(c * x - s * z, y, s * x + c * z, deep); r[3] *= 0.6; return r; }
      case 'join': case 'cut': case 'cross': {
        let r = k[0].sample(x, y, z, deep);
        const soft = val(a.k) || 0, r0 = r[0], g0 = r[1], b0 = r[2];
        for (let i = 1; i < k.length; i++) r = J[this.kind](r, k[i].sample(x, y, z, deep), soft);
        if (a.keep || (deep && this.kind === 'cut')) { r[0] = r0; r[1] = g0; r[2] = b0; }                              // the wall of a cut in the colour of what was cut
        return r;
      }
      default: throw new Error('[clarity-gl] sdf: no such shape as ' + this.kind);
    }
  }
  distance(x, y, z) { return this.sample(x, y, z)[3]; }
  colorAt(x, y, z) { const r = this.sample(x, y, z); return [r[0], r[1], r[2]]; }
  normalAt(x, y, z, into = [0, 0, 0]) {
    const e = 1e-3, d = (a, b, c) => this.distance(x + a, y + b, z + c);
    into[0] = d(e, 0, 0) - d(-e, 0, 0); into[1] = d(0, e, 0) - d(0, -e, 0); into[2] = d(0, 0, e) - d(0, 0, -e);
    const l = Math.hypot(into[0], into[1], into[2]) || 1;
    into[0] /= l; into[1] /= l; into[2] /= l;
    return into;
  }
  raycast(origin, direction, far = 100) {
    const l = Math.hypot(direction[0], direction[1], direction[2]) || 1, d = [direction[0] / l, direction[1] / l, direction[2] / l];
    let t = 0;
    for (let i = 0; i < 256 && t < far; i++) {
      const p = [origin[0] + d[0] * t, origin[1] + d[1] * t, origin[2] + d[2] * t], dist = this.distance(p[0], p[1], p[2]);
      if (dist < 1e-4 * Math.max(1, t)) return { point: p, normal: this.normalAt(p[0], p[1], p[2]), distance: t };
      t += dist;
    }
    return null;
  }
  bounds(reach = 16) {
    const n = 32, cell = (reach * 2) / n, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k <= n; k++) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const p = [-reach + i * cell, -reach + j * cell, -reach + k * cell];
      if (this.distance(p[0], p[1], p[2]) > cell * 0.87) continue;                 // no surface within this sample's cell
      for (let a = 0; a < 3; a++) { if (p[a] - cell < min[a]) min[a] = p[a] - cell; if (p[a] + cell > max[a]) max[a] = p[a] + cell; }
    }
    return min[0] === Infinity ? { min: [-1, -1, -1], max: [1, 1, 1] } : { min, max };
  }
  /**
   * A box that holds it, worked out from the formula itself (nothing is tried): { min, max }. Exact for the plain
   * shapes, moved, scaled, rounded, mirrored, repeated and joined; never too small for the rest (a turned shape's box is
   * its own box turned, a cut is no larger than what it was cut from). A shape with no end (a plane, a repeat with no
   * count) has Infinity in it.
   */
  extent() {
    const a = this.args, k = this.kids, B = (x, y, z) => ({ min: [-x, -y, -z], max: [x, y, z] });
    const grown = (b, g) => ({ min: b.min.map((v) => v - g), max: b.max.map((v) => v + g) });
    switch (this.kind) {
      case 'sphere': { const r = val(a.r); return B(r, r, r); }
      case 'box': { const s = val(a.size); return B(s[0] / 2, s[1] / 2, s[2] / 2); }
      case 'torus': { const R = val(a.R), r = val(a.r); return B(R + r, r, R + r); }
      case 'capsule': { const r = val(a.r); return B(r, val(a.length) / 2 + r, r); }
      case 'cylinder': case 'cone': { const r = val(a.r); return B(r, val(a.height) / 2, r); }
      case 'ellipsoid': { const r = val(a.radii); return B(r[0], r[1], r[2]); }
      case 'octahedron': { const r = val(a.r); return B(r, r, r); }
      case 'plane': return { min: [-Infinity, -Infinity, -Infinity], max: [Infinity, val(a.height), Infinity] };
      case 'at': { const b = k[0].extent(), p = val(a.p); return { min: b.min.map((v, i) => v + p[i]), max: b.max.map((v, i) => v + p[i]) }; }
      case 'turn': {
        const b = k[0].extent(), m = turnBack(val(a.r)), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        if (!b.min.concat(b.max).every(Number.isFinite)) return { min: [-Infinity, -Infinity, -Infinity], max: [Infinity, Infinity, Infinity] };
        for (let c = 0; c < 8; c++) {
          const x = c & 1 ? b.max[0] : b.min[0], y = c & 2 ? b.max[1] : b.min[1], z = c & 4 ? b.max[2] : b.min[2];
          const q = [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];      // the turn itself: the way back, the other way round
          for (let i = 0; i < 3; i++) { if (q[i] < min[i]) min[i] = q[i]; if (q[i] > max[i]) max[i] = q[i]; }
        }
        return { min, max };
      }
      case 'scale': { const b = k[0].extent(), s = val(a.s); return { min: b.min.map((v) => v * s), max: b.max.map((v) => v * s) }; }
      case 'round': return grown(k[0].extent(), val(a.r));
      case 'shell': return grown(k[0].extent(), val(a.t) / 2);
      case 'color': return k[0].extent();
      case 'repeat': {
        const b = k[0].extent(), p = val(a.period), n = a.count == null ? null : Array.isArray(a.count) ? a.count : [a.count, a.count, a.count], min = b.min.slice(), max = b.max.slice();
        for (let i = 0; i < 3; i++) if (p[i] > 0) { const reach = n ? p[i] * n[i] : Infinity; min[i] = Math.max(min[i], -p[i] / 2) - reach; max[i] = Math.min(max[i], p[i] / 2) + reach; }
        return { min, max };
      }
      case 'mirror': { const b = k[0].extent(), min = b.min.slice(), max = b.max.slice(); for (let i = 0; i < 3; i++) if (a.axes.includes('xyz'[i])) { max[i] = Math.max(max[i], 0); min[i] = -max[i]; } return { min, max }; }
      case 'twist': { const b = k[0].extent(), r = Math.hypot(Math.max(Math.abs(b.min[0]), Math.abs(b.max[0])), Math.max(Math.abs(b.min[2]), Math.abs(b.max[2]))); return { min: [-r, b.min[1], -r], max: [r, b.max[1], r] }; }
      case 'join': { const bs = k.map((s) => s.extent()), soft = (val(a.k) || 0) / 4; return grown({ min: [0, 1, 2].map((i) => Math.min(...bs.map((b) => b.min[i]))), max: [0, 1, 2].map((i) => Math.max(...bs.map((b) => b.max[i]))) }, soft); }
      case 'cut': return k[0].extent();
      case 'cross': { const bs = k.map((s) => s.extent()); return { min: [0, 1, 2].map((i) => Math.max(...bs.map((b) => b.min[i]))), max: [0, 1, 2].map((i) => Math.min(...bs.map((b) => b.max[i]))) }; }
      default: throw new Error('[clarity-gl] sdf: no such shape as ' + this.kind);
    }
  }
  mesh({ bounds = null, cell = null, color = false } = {}) {
    const b = bounds ? (Array.isArray(bounds) ? { min: bounds.map((v) => -v / 2), max: bounds.map((v) => v / 2) } : bounds) : this.bounds();
    const size = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]], c = cell ?? Math.max(...size) / 48, n = size.map((s) => Math.max(1, Math.ceil(s / c)));
    const hex = (v) => '#' + v.map((q) => Math.round(Math.sqrt(clamp(q, 0, 1)) * 255).toString(16).padStart(2, '0')).join('');
    const made = marchCubes(n, (x, y, z) => -this.distance(b.min[0] + x * c, b.min[1] + y * c, b.min[2] + z * c) / c, color ? { color: (x, y, z) => hex(this.colorAt(b.min[0] + x * c, b.min[1] + y * c, b.min[2] + z * c)) } : {});
    if (!made) return null;
    for (let i = 0; i < made.position.length; i += 3) for (let a = 0; a < 3; a++) made.position[i + a] = b.min[a] + made.position[i + a] * c;
    return made;
  }

  // ── the formula as GLSL: statements that leave a vec4 (colour, distance) in a variable. → its name ──
  _emit(ctx, p) {
    const a = this.args, k = this.kids, out = 'r' + (ctx.n++), say = (expr) => { ctx.lines.push(`  vec4 ${out} = ${expr};`); return out; };
    const f = (v, type = 'float') => ctx.value(v, type), point = (expr) => { const q = 'p' + (ctx.n++); ctx.lines.push(`  vec3 ${q} = ${expr};`); return q; };
    switch (this.kind) {
      case 'sphere': return say(`vec4(1.0, 1.0, 1.0, length(${p}) - ${f(a.r)})`);
      case 'box': return say(`vec4(1.0, 1.0, 1.0, sdBox(${p}, ${ctx.value(a.size, 'vec3', (s) => [s[0] / 2, s[1] / 2, s[2] / 2])}))`);
      case 'torus': return say(`vec4(1.0, 1.0, 1.0, sdTorus(${p}, ${f(a.R)}, ${f(a.r)}))`);
      case 'capsule': return say(`vec4(1.0, 1.0, 1.0, sdCapsule(${p}, ${ctx.value(a.length, 'float', (l) => l / 2)}, ${f(a.r)}))`);
      case 'cylinder': return say(`vec4(1.0, 1.0, 1.0, sdCylinder(${p}, ${f(a.r)}, ${ctx.value(a.height, 'float', (h) => h / 2)}))`);
      case 'cone': return say(`vec4(1.0, 1.0, 1.0, sdCone(${p}, ${f(a.r)}, ${ctx.value(a.height, 'float', (h) => h / 2)}))`);
      case 'ellipsoid': return say(`vec4(1.0, 1.0, 1.0, sdEllipsoid(${p}, ${f(a.radii, 'vec3')}))`);
      case 'octahedron': return say(`vec4(1.0, 1.0, 1.0, sdOctahedron(${p}, ${f(a.r)}))`);
      case 'plane': return say(`vec4(1.0, 1.0, 1.0, ${p}.y - ${f(a.height)})`);
      case 'at': return k[0]._emit(ctx, point(`${p} - ${f(a.p, 'vec3')}`));
      case 'turn': return k[0]._emit(ctx, point(`${ctx.value(a.r, 'mat3', turnBack)} * ${p}`));
      case 'scale': { const s = f(a.s), r = k[0]._emit(ctx, point(`${p} / ${s}`)); return say(`vec4(${r}.rgb, ${r}.a * ${s})`); }
      case 'round': { const r = k[0]._emit(ctx, p); return say(`vec4(${r}.rgb, ${r}.a - ${f(a.r)})`); }
      case 'shell': { const r = k[0]._emit(ctx, p); return say(`vec4(${r}.rgb, abs(${r}.a) - ${ctx.value(a.t, 'float', (t) => t / 2)})`); }
      case 'color': { const r = k[0]._emit(ctx, p); return say(`vec4(${ctx.value(a.c, 'vec3', (c) => linear(c))}, ${r}.a)`); }
      case 'repeat': {
        const per = val(a.period), n = a.count == null ? null : Array.isArray(a.count) ? a.count : [a.count, a.count, a.count], q = point(p);
        for (let i = 0; i < 3; i++) if (per[i] > 0) { const c = 'xyz'[i], cell = `round(${q}.${c} / ${num(per[i])})`; ctx.lines.push(`  ${q}.${c} -= ${num(per[i])} * ${n ? `clamp(${cell}, ${num(-n[i])}, ${num(n[i])})` : cell};`); }
        return k[0]._emit(ctx, q);
      }
      case 'mirror': { const q = point(p); for (const c of 'xyz') if (a.axes.includes(c)) ctx.lines.push(`  ${q}.${c} = abs(${q}.${c});`); return k[0]._emit(ctx, q); }
      case 'twist': {
        const t = 't' + (ctx.n++); ctx.lines.push(`  float ${t} = ${f(a.k)} * ${p}.y;`);
        const r = k[0]._emit(ctx, point(`vec3(cos(${t}) * ${p}.x - sin(${t}) * ${p}.z, ${p}.y, sin(${t}) * ${p}.x + cos(${t}) * ${p}.z)`));
        return say(`vec4(${r}.rgb, ${r}.a * 0.6)`);                              // wringing stretches space: shorter steps, so that the ray does not go through
      }
      case 'join': case 'cut': case 'cross': {
        const op = { join: 'opJoin', cut: 'opCut', cross: 'opCross' }[this.kind], soft = a.k == null ? '0.0' : f(a.k);
        let r = k[0]._emit(ctx, p);
        const first = r;
        for (let i = 1; i < k.length; i++) { const b = k[i]._emit(ctx, p), next = 'r' + (ctx.n++); ctx.lines.push(`  vec4 ${next} = ${op}(${r}, ${b}, ${soft});`); r = next; }
        if (a.keep) { const kept = 'r' + (ctx.n++); ctx.lines.push(`  vec4 ${kept} = vec4(${first}.rgb, ${r}.a);`); r = kept; }
        return r;
      }
      default: throw new Error('[clarity-gl] sdf: no such shape as ' + this.kind);
    }
  }
  /** The GLSL of this shape: { code: `vec4 sdMap(vec3 p)` and what it needs, uniforms: { name: () => value } for the numbers that move }. */
  glsl() {
    const uniforms = {}, decl = [], ctx = {
      n: 0, lines: [],
      // a number that stays is written into the formula; one that is a function becomes a uniform, asked for at every picture
      value(v, type, through = (x) => x) {
        if (!dyn(v)) { const x = through(v); return type === 'float' ? num(x) : type === 'vec3' ? vec(x) : `mat3(${x.map(num).join(', ')})`; }
        const name = 'uSdf' + Object.keys(uniforms).length;
        uniforms[name] = () => through(v()); decl.push(`uniform ${type} ${name};`);
        return name;
      },
    };
    const out = this._emit(ctx, 'p');
    return { code: `${decl.join('\n')}\n${GLSL}\nvec4 sdMap(vec3 p) {\n${ctx.lines.join('\n')}\n  return ${out};\n}`, uniforms, moving: Object.values(uniforms) };
  }
}

const many = (kind, shapes) => { const list = shapes.flat(); if (!list.length || list.some((s) => !(s instanceof Shape))) throw new Error(`[clarity-gl] sdf.${kind === 'join' ? 'union' : kind === 'cut' ? 'subtract' : 'intersect'}(): shapes made with sdf.sphere(), sdf.box() …`); return list.length === 1 ? list[0] : new Shape(kind, {}, list); };
/**
 * Shapes from formulas. Each is centred on the origin, standing on the y axis where it has an axis:
 *   sphere(radius)   box([width, height, depth])   torus(ring, tube)   capsule(length, radius)   cylinder(radius, height)
 *   cone(radius, height)   ellipsoid([rx, ry, rz])   octahedron(radius)   plane(height = 0): everything below that height
 *   union(a, b, …)   subtract(a, b, …): a with the others cut out   intersect(a, b, …): what all share
 */
export const sdf = {
  sphere: (r = 1) => new Shape('sphere', { r }),
  box: (size = [1, 1, 1]) => new Shape('box', { size: typeof size === 'number' ? [size, size, size] : size }),
  torus: (R = 1, r = 0.25) => new Shape('torus', { R, r }),
  capsule: (length = 1, r = 0.25) => new Shape('capsule', { length, r }),
  cylinder: (r = 0.5, height = 1) => new Shape('cylinder', { r, height }),
  cone: (r = 0.5, height = 1) => new Shape('cone', { r, height }),
  ellipsoid: (radii = [1, 0.5, 1]) => new Shape('ellipsoid', { radii }),
  octahedron: (r = 1) => new Shape('octahedron', { r }),
  plane: (height = 0) => new Shape('plane', { height }),
  union: (...shapes) => many('join', shapes),
  subtract: (...shapes) => many('cut', shapes),
  intersect: (...shapes) => many('cross', shapes),
  /** Is this a shape made here? */
  is: (v) => v instanceof Shape,
};

const VERT = /* glsl */`
in vec3 position;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
// the walk along the ray, shared by the picture and by the shadow the shape throws
const MARCH = (steps) => /* glsl */`
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform mat4 uBack;              // the scene's space → the shape's own
uniform vec3 uHalf;              // half the box the shape is looked for in
uniform vec4 uWalk;              // how near counts as there · the longest step's share of the distance · unused · unused
in vec3 vW;
// the eye and the way it looks through this pixel, from the view itself (so that the same walk serves a lamp's eye)
void sdRay(out vec3 ro, out vec3 rd) {
  mat3 turn = transpose(mat3(viewMatrix));
  vec3 eye = -(turn * viewMatrix[3].xyz), ahead = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float level = step(0.5, projectionMatrix[3][3]);                // a view with no vanishing point: every ray runs the same way
  rd = normalize(mix(vW - eye, ahead, level));
  ro = mix(eye, vW - rd * dot(vW - eye, rd), level);
}
// → how far along the ray the surface is (in the shape's own space), or −1
float sdWalk(vec3 lo, vec3 ld) {
  vec3 inv = 1.0 / (abs(ld) + 1e-9) * sign(ld + 1e-12), a = (-uHalf - lo) * inv, b = (uHalf - lo) * inv, lo3 = min(a, b), hi3 = max(a, b);
  float t = max(max(lo3.x, max(lo3.y, lo3.z)), 0.0), end = min(hi3.x, min(hi3.y, hi3.z)), found = -1.0;
  for (int i = 0; i < ${steps}; i++) {
    if (t > end) break;
    float d = sdMap(lo + ld * t).a;
    if (d < uWalk.x * max(1.0, t)) { found = t; break; }
    t += d * uWalk.y;
  }
  return found;
}
float sdDepth(vec3 P) { vec4 c = projectionMatrix * viewMatrix * vec4(P, 1.0); float z = c.z / c.w; return projectionMatrix[2][2] >= 0.0 ? z : z * 0.5 + 0.5; }
`;
const FRAG = (map, steps, own) => /* glsl */`
out vec4 o;
uniform vec4 uSurface;           // roughness, metalness, 1: the scene's shadows fall on it, how strong its own shade is
uniform vec3 uTint;
${LIGHTS}
${map}
${MARCH(steps)}
void main() {
  vec3 ro, rd; sdRay(ro, rd);
  vec3 lo = (uBack * vec4(ro, 1.0)).xyz, ld = (uBack * vec4(rd, 0.0)).xyz;
  ld /= length(ld);
  float t = sdWalk(lo, ld);
  if (t < 0.0) discard;
  vec3 q = lo + ld * t;
  vec4 here = sdMap(q);
  // which way the surface faces: the formula at four points round the one that was met
  vec2 e = vec2(1.0, -1.0) * 0.0015 * max(1.0, t);
  vec3 n = normalize(e.xyy * sdMap(q + e.xyy).a + e.yyx * sdMap(q + e.yyx).a + e.yxy * sdMap(q + e.yxy).a + e.xxx * sdMap(q + e.xxx).a);
  vec3 P = (modelMatrix * vec4(q, 1.0)).xyz, N = normalize(transpose(mat3(uBack)) * n);
  float lit = uSurface.z > 0.5 ? sunShadow(P, N) : 1.0, open = 1.0;
${own ? `  // its own shade: towards the sun, how near the ray passes to the shape; and how closed in the point is
  vec3 sun = normalize((uBack * vec4(uSunDir, 0.0)).xyz);
  float shade1 = 1.0, st = 0.04;
  for (int i = 0; i < 24; i++) { float d = sdMap(q + n * 0.02 + sun * st).a; shade1 = min(shade1, 10.0 * d / st); st += clamp(d, 0.03, 0.6); if (shade1 < 0.02) break; }
  lit *= mix(1.0, clamp(shade1, 0.0, 1.0), uSurface.w);
  float occ = 0.0, weight = 1.0;
  for (int i = 1; i <= 4; i++) { float h = 0.06 * float(i); occ += (h - sdMap(q + n * h).a) * weight; weight *= 0.6; }
  open = mix(1.0, clamp(1.0 - 2.5 * occ, 0.0, 1.0), uSurface.w);` : ''}
  vec3 c = shade(here.rgb * uTint, N, P, -rd, uSurface.x, uSurface.y, lit, open);
  o = vec4(finish(c, -(viewMatrix * vec4(P, 1.0)).z), 1.0);
  gl_FragDepth = sdDepth(P);
}
`;
// what a shadow pass draws it with: the same walk from the light's eye, and only the depth of what it meets
const CAST = (map, steps) => /* glsl */`
out vec4 o;
${map}
${MARCH(steps)}
void main() {
  vec3 ro, rd; sdRay(ro, rd);
  vec3 lo = (uBack * vec4(ro, 1.0)).xyz, ld = (uBack * vec4(rd, 0.0)).xyz;
  ld /= length(ld);
  float t = sdWalk(lo, ld);
  if (t < 0.0) discard;
  vec3 P = (modelMatrix * vec4(lo + ld * (t + 0.03), 1.0)).xyz;      // a little further from the light: the shape does not shade itself by its own depth
  o = vec4(0.0);
  gl_FragDepth = sdDepth(P);
}
`;

/**
 * A shape, drawn. shape: from sdf.*; bounds: the box it is looked for in, in its own space ([width, height, depth] or
 * { min, max }; none: found by trying the formula, which takes a moment and cannot follow a shape that moves).
 *   color = '#ffffff' (tints the shape's own colours), roughness = 0.6, metalness = 0
 *   steps = 96      how many steps a ray may take; precision = 0.001: how near the surface counts as there
 *   shade = 1       how strong the shape's own shade is (the shadow one part throws on another, dark in its folds); 0: none
 *   castShadow, receiveShadow     as for a mesh
 * → { node, material, shape, set({ … }), dispose() }
 */
export function createSDF(lights, { shape, bounds = null, color = '#ffffff', roughness = 0.6, metalness = 0, steps = 96, precision = 0.001, shade: own = 1, castShadow = false, receiveShadow = false } = {}) {
  if (!(shape instanceof Shape)) throw new Error('[clarity-gl] createSDF: shape: made with sdf.sphere(), sdf.union() …');
  const b = bounds == null ? shape.bounds() : Array.isArray(bounds) ? { min: bounds.map((v) => -v / 2), max: bounds.map((v) => v / 2) } : typeof bounds === 'number' ? { min: [-bounds / 2, -bounds / 2, -bounds / 2], max: [bounds / 2, bounds / 2, bounds / 2] } : bounds;
  const half = [(b.max[0] - b.min[0]) / 2, (b.max[1] - b.min[1]) / 2, (b.max[2] - b.min[2]) / 2], mid = [(b.max[0] + b.min[0]) / 2, (b.max[1] + b.min[1]) / 2, (b.max[2] + b.min[2]) / 2];
  // the box is drawn where the bounds are; the walk is done in a space whose origin is the box's middle, so the shape is moved the other way
  const inner = mid.some((v) => v !== 0) ? shape.at(mid.map((v) => -v)) : shape, made = inner.glsl();
  const tris = boxShape(half[0] * 2, half[1] * 2, half[2] * 2);
  for (let i = 0; i < tris.length; i += 3) { tris[i] += mid[0]; tris[i + 1] += mid[1]; tris[i + 2] += mid[2]; }
  const node = new Node(new Geometry({ attributes: { position: { data: tris } } }), null), back = mat4.create(), shift = mat4.create();
  mat4.compose(shift, mid, [0, 0, 0, 1], [1, 1, 1]);
  const p = { color, roughness, metalness, shade: own, receiveShadow };
  const u = { ...lights.uniforms, uBack: { value: back }, uHalf: { value: half }, uWalk: { value: [precision, 0.9, 0, 0] }, uSurface: { value: [0.6, 0, 0, 1] }, uTint: { value: [1, 1, 1] } };
  for (const [name, fn] of Object.entries(made.uniforms)) u[name] = fn;
  // the scene's space → the shape's own, worked out when the picture asks for it (the node may have moved since the last one)
  const inverse = mat4.create(), world = mat4.create();
  u.uBack = () => { mat4.multiply(world, node.world, shift); mat4.invert(inverse, world); return inverse; };
  const mat = material({ vertex: VERT, fragment: FRAG(made.code, Math.floor(steps), own > 0), uniforms: u, cull: 'front' });
  const cu = { uBack: u.uBack, uHalf: u.uHalf, uWalk: u.uWalk };
  for (const [name, fn] of Object.entries(made.uniforms)) cu[name] = fn;
  mat.cast = material({ vertex: VERT, fragment: CAST(made.code, Math.floor(steps)), uniforms: cu, cull: 'front' });
  mat.cast.depthOnly = true;
  node.material = mat; node.cull = false;                // its corners are the box's, but the eye may be inside the box: never left out
  node.layers = castShadow ? 3 : 1;
  const apply = (next = {}) => {
    Object.assign(p, next);
    u.uTint.value = linear(p.color); u.uSurface.value = [Number(p.roughness), Number(p.metalness), p.receiveShadow ? 1 : 0, Number(p.shade)];
  };
  apply();
  lights._lit?.push(new WeakRef(mat)); lights._env?.(mat);
  return {
    node, material: mat, shape, bounds: b, moving: made.moving,
    set(next) { apply(next); return this; },
    dispose() { node.geometry.dispose(); },
  };
}

/**
 * <SDF shape={ blob } bounds={ [6, 5, 6] } color="#ffffff" roughness={ 0.6 } castShadow receiveShadow on:click={ … } />
 *
 * shape: from sdf.* (not state: a shape that changes moves by its numbers being functions). The rest as createSDF takes.
 * Pointer events are for the shape itself, not its box: e.point and e.normal are on its surface (a click through a
 * hole in it is not a click on it), and e.local is the point in the shape's own space.
 * Everything a <Group> takes (position, rotation, scale, visible, name, ref) works here too.
 */
export function SDF(props = {}) {
  return _component(() => {
    const shape = read(props.shape), holder = new Node(), mine = { ...props };
    for (const k of ['shape', 'bounds', 'color', 'roughness', 'metalness', 'steps', 'precision', 'shade', 'castShadow', 'receiveShadow']) delete mine[k];
    let made = null, ctx = null;
    for (const k of Object.keys(props)) {
      const fn = EVENT.test(k) && callback(props[k]);
      if (fn) mine[k] = (e) => {
        if (!made || !ctx || !e.point) return fn(e);
        // the click met the box: walk the ray on through it, by the formula
        const inv = mat4.invert(mat4.create(), holder.world), eye = ctx.camera.position, o = mat4.transformPoint([0, 0, 0], inv, eye), t = mat4.transformPoint([0, 0, 0], inv, e.point);
        const hit = shape.raycast(o, [t[0] - o[0], t[1] - o[1], t[2] - o[2]], 1e4);
        if (!hit) return;
        const tip = mat4.transformPoint([0, 0, 0], holder.world, [hit.point[0] + hit.normal[0], hit.point[1] + hit.normal[1], hit.point[2] + hit.normal[2]]);
        e.local = hit.point; e.point = mat4.transformPoint([0, 0, 0], holder.world, hit.point);
        const n = [tip[0] - e.point[0], tip[1] - e.point[1], tip[2] - e.point[2]], l = Math.hypot(n[0], n[1], n[2]) || 1;
        e.normal = [n[0] / l, n[1] / l, n[2] / l]; e.distance = Math.hypot(e.point[0] - eye[0], e.point[1] - eye[1], e.point[2] - eye[2]);
        fn(e);
      };
    }
    const el = node3d('sdf', holder, mine);
    let stop = null;
    el.__glonAttach = (c) => {
      ctx = c;
      if (!made) {
        made = createSDF(c.lights, { shape, bounds: read(props.bounds) ?? null, color: read(props.color) ?? '#ffffff', roughness: read(props.roughness) ?? 0.6, metalness: read(props.metalness) ?? 0, steps: read(props.steps) ?? 96, precision: read(props.precision) ?? 0.001, shade: read(props.shade) ?? 1, castShadow: !!read(props.castShadow), receiveShadow: !!read(props.receiveShadow) });
        holder.add(made.node);
        // numbers that are functions may read state: when it changes, the picture is drawn again
        if (made.moving.length) stop = effect(() => { for (const fn of made.moving) fn(); c.invalidate(el, 'a shape moved'); });
      }
    };
    bind(el, () => [read(props.color), read(props.roughness), read(props.metalness), read(props.shade), read(props.receiveShadow)], ([color, roughness, metalness, shade, receiveShadow]) => { made?.set({ ...(color != null ? { color } : {}), ...(roughness != null ? { roughness } : {}), ...(metalness != null ? { metalness } : {}), ...(shade != null ? { shade } : {}), receiveShadow: !!receiveShadow }); }, 'its look');
    onDispose(() => { stop?.(); made?.dispose(); });
    return el;
  }, 'SDF');
}
