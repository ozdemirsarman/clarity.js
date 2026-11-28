// build.js — putting a model together from shapes, with no model file.
//
//   const profile = curve([[0.2, 0], [0.32, 0.2], [0.24, 0.6], [0.31, 1]])     // a smooth line through a few points
//   const vase = solid(lathe([[0, 0], ...profile], 64), 50)                    // turned on a lathe → a Geometry
//   const tree = solid(join(trunk, translate(crown, 0, 2, 0)), 40, { color: paint(…) })
//   const forest = copies(tree, 500); forest.set(i, { position, heading, scale }); forest.commit()
//
// A shape in @clarity-js/gl is a plain list of triangles (x, y, z, x, y, z, …), so a model is
// made by moving lists (translate, scale, rotateX/Y/Z), bending them (change the numbers), and
// joining them. One joined model is one draw call, however many parts it has.

import { Geometry, normals, linear, mat4, quat } from '@clarity-js/gl';

/**
 * A smooth line through a few points (Catmull-Rom), `per` pieces between each pair. Points are
 * [radius, y] for a lathe profile, or [x, y, z] for a path: any length, the same in and out.
 */
export function curve(points, per = 6) {
  const out = [], at = (i) => points[Math.max(0, Math.min(points.length - 1, i))], dims = points[0].length;
  for (let i = 0; i < points.length - 1; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t, p = new Array(dims);
      for (let j = 0; j < dims; j++) p[j] = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push(p);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Several triangle lists → one. Move each part into place first (translate and friends change a list in place and return it). */
export function join(...parts) {
  let n = 0;
  for (const p of parts) n += p.length;
  const out = new Array(n);
  let o = 0;
  for (const p of parts) for (let i = 0; i < p.length; i++) out[o++] = p[i];
  return out;
}

/**
 * A colour for every corner of a triangle list: fn(x, y, z, corner) → '#rrggbb' or linear [r, g, b]
 * (over 1 is fine: a tip that glows). Pass the result as `color` to solid(); standard() multiplies by it.
 */
export function paint(triangles, fn) {
  const out = new Float32Array(triangles.length), seen = new Map();
  for (let i = 0; i < triangles.length; i += 3) {
    let c = fn(triangles[i], triangles[i + 1], triangles[i + 2], i / 3);
    if (typeof c === 'string') { let v = seen.get(c); if (!v) seen.set(c, (v = linear(c))); c = v; }
    out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2];
  }
  return out;
}

/**
 * Triangles → a Geometry with normals. crease (degrees): 0 keeps every triangle flat (crystals,
 * low-poly), 30 … 60 rounds what should be round and keeps real edges sharp, 180 rounds everything.
 * extra: more attributes ({ color: paint(…) }, or your own, as data or as { data, size }).
 */
export function solid(triangles, crease = 40, extra = {}) {
  const attributes = { position: { data: triangles instanceof Float32Array ? triangles : new Float32Array(triangles) }, normal: { data: normals(triangles, crease) } };
  for (const [name, a] of Object.entries(extra)) attributes[name] = a && a.data ? a : { data: a };
  return new Geometry({ attributes });
}

/**
 * A flat disc in xz, radius 1, as a grid of rings: a surface to move in the vertex shader (water
 * in a glass, a pond, a portal). ease < 1 puts more rings near the rim, > 1 near the middle.
 */
export function disc(rings = 24, segments = 64, ease = 1) {
  const out = [], at = (i, j) => { const r = Math.pow(i / rings, ease), a = (j / segments) * Math.PI * 2; return [Math.sin(a) * r, 0, Math.cos(a) * r]; };
  for (let i = 0; i < rings; i++) for (let j = 0; j < segments; j++) {
    const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j);
    if (i > 0) out.push(...a, ...b, ...c);
    out.push(...a, ...c, ...d);
  }
  return out;
}

/**
 * An open tube round the y axis, radius 1, from y = 0 to y = 1, in `rows` bands: a column to bend,
 * twist and taper in the vertex shader (a waterspout, a beam, a tentacle, a trail).
 */
export function tube(rows = 24, segments = 16) {
  const out = [], at = (i, j) => { const a = (j / segments) * Math.PI * 2; return [Math.cos(a), i / rows, Math.sin(a)]; };
  for (let i = 0; i < rows; i++) for (let j = 0; j < segments; j++) out.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
  return out;
}

/**
 * Many copies of one geometry in one draw call. standard() and basic() read `instanceMatrix` and
 * `instanceColor` already; in your own vertex shader declare `in mat4 instanceMatrix;` and use
 * `modelMatrix * instanceMatrix`.
 *   set(i, { position, heading | quaternion, scale, color })   then commit() once after a batch
 * `count`: how many are drawn (set it lower to hide the rest).
 */
export function copies(geometry, max, { colors = false } = {}) {
  const matrices = new Float32Array(max * 16), tint = colors ? new Float32Array(max * 3).fill(1) : null;
  for (let i = 0; i < max; i++) matrices[i * 16] = matrices[i * 16 + 5] = matrices[i * 16 + 10] = matrices[i * 16 + 15] = 1;
  const attributes = { ...geometry.attributes, instanceMatrix: { data: matrices, size: 16, instanced: true, dynamic: true } };
  if (tint) attributes.instanceColor = { data: tint, size: 3, instanced: true, dynamic: true };
  const many = new Geometry({ attributes, instances: max });
  const m = mat4.create(), q = quat.create(), s = [1, 1, 1];
  return {
    geometry: many, matrices, max,
    get count() { return many.instances; },
    set count(n) { many.instances = Math.max(0, Math.min(max, n)); },
    set(i, { position = [0, 0, 0], heading = 0, quaternion = null, scale = 1, color = null } = {}) {
      if (typeof scale === 'number') { s[0] = s[1] = s[2] = scale; } else { s[0] = scale[0]; s[1] = scale[1]; s[2] = scale[2]; }
      mat4.compose(m, position, quaternion || quat.fromAxisAngle(q, [0, 1, 0], heading), s);
      matrices.set(m, i * 16);
      if (tint && color) { const c = typeof color === 'string' ? linear(color) : color; tint[i * 3] = c[0]; tint[i * 3 + 1] = c[1]; tint[i * 3 + 2] = c[2]; }
    },
    /** Send what set() changed to the GPU. */
    commit() { many.touch('instanceMatrix'); if (tint) many.touch('instanceColor'); },
    dispose() { many.dispose(); },
  };
}
