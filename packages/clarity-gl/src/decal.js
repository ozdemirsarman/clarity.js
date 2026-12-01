// @clarity-js/gl — decals: a picture pressed onto the surface of a mesh, a sticker, a poster on an uneven
// wall, a scorch mark, a footprint, a bullet hole. It follows the surface's shape and moves with it.
//
//   const mark = createDecal(lights, wall, { at: hit.point, normal: hit.normal, size: [0.6, 0.6], map: splat })
//   <Decal of={ wall } at={ [0, 1.5, -3] } normal={ [0, 0, 1] } size={ [1.2, 0.8] } map={ poster } />
//
// The decal is a box laid against the surface: `at` is its middle, `normal` the way it looks out of
// the surface, `size` its width and height across the surface and how deep it reaches into it, `spin`
// its turn about the normal (radians). The triangles of the mesh inside the box are cut to it and
// given the picture's coordinates; the decal is a child of the mesh, so it goes where the mesh goes.
// It is made once: move it and it is made again (decal.set({ at })).

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node } from './gl.js';
import { mat4, quat } from './math.js';
import { textured } from './lit.js';
import { node3d, bind, read } from './components.js';

const apply = (m, v, w = 1) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * w, m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * w, m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * w];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/**
 * The triangles of `geometry` (placed by `world`) inside a decal's box, cut to it, in the geometry's own
 * space. → { positions, normals, uvs } (Float32Arrays), or null when the box meets no triangle.
 * at, normal, size [w, h, depth], spin: as for createDecal. lift: how far it stands off the surface
 * (along each vertex's normal), so it does not fight with it.
 */
export function decalTriangles(geometry, world, { at = [0, 0, 0], normal = [0, 0, 1], size = [1, 1], spin = 0, lift = 0.002 } = {}) {
  const P = geometry.attributes.position, N = geometry.attributes.normal;
  if (!P) return null;
  const w = size[0], h = size[1] ?? size[0], d = size[2] ?? Math.max(w, h);
  // the box's frame: +z out of the surface, turned by spin about it
  const q = quat.look(quat.create(), unit(normal), Math.abs(unit(normal)[1]) > 0.99 ? [0, 0, -1] : [0, 1, 0]);
  if (spin) quat.multiply(q, q, quat.fromAxisAngle(quat.create(), [0, 0, 1], spin));
  const box = mat4.compose(mat4.create(), at, q, [1, 1, 1]), toBox = mat4.invert(mat4.create(), box);
  const intoBox = mat4.multiply(mat4.create(), toBox, world), back = mat4.invert(mat4.create(), intoBox);
  const pos = P.data, nor = N?.data, idx = geometry.index?.data, count = idx ? idx.length : pos.length / 3;
  const outP = [], outN = [], outU = [];
  const vert = (i, face) => {
    const p = apply(intoBox, [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]);
    const n = nor ? [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]] : face;          // no normals given: the face's own
    return { p, n };
  };
  const faceNormal = (ids) => {
    const a = ids.map((i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]), u = [0, 1, 2].map((k) => a[1][k] - a[0][k]), v = [0, 1, 2].map((k) => a[2][k] - a[0][k]);
    return unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  };
  const planes = [[0, 1, w / 2], [0, -1, w / 2], [1, 1, h / 2], [1, -1, h / 2], [2, 1, d / 2], [2, -1, d / 2]];
  const lerp = (a, b, t) => ({ p: [0, 1, 2].map((k) => a.p[k] + (b.p[k] - a.p[k]) * t), n: a.n && b.n ? [0, 1, 2].map((k) => a.n[k] + (b.n[k] - a.n[k]) * t) : a.n });
  for (let f = 0; f + 2 < count; f += 3) {
    const ids = [0, 1, 2].map((k) => (idx ? idx[f + k] : f + k)), face = nor ? null : faceNormal(ids);
    let poly = ids.map((i) => vert(i, face));
    // a face that turns its back to the box's way out is not drawn on
    const e1 = [0, 1, 2].map((k) => poly[1].p[k] - poly[0].p[k]), e2 = [0, 1, 2].map((k) => poly[2].p[k] - poly[0].p[k]);
    if (e1[0] * e2[1] - e1[1] * e2[0] <= 0) continue;
    for (const [axis, sign, limit] of planes) {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], da = limit - sign * a.p[axis], db = limit - sign * b.p[axis];
        if (da >= 0) out.push(a);
        if ((da >= 0) !== (db >= 0)) out.push(lerp(a, b, da / (da - db)));
      }
      poly = out;
      if (poly.length < 3) break;
    }
    if (poly.length < 3) continue;
    for (let i = 1; i + 1 < poly.length; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) {
      const local = apply(back, v.p), n = v.n ? unit(v.n) : [0, 0, 1];
      outP.push(local[0] + n[0] * lift, local[1] + n[1] * lift, local[2] + n[2] * lift);
      outN.push(n[0], n[1], n[2]);
      outU.push(v.p[0] / w + 0.5, 0.5 - v.p[1] / h);
    }
  }
  if (!outP.length) return null;
  return { positions: new Float32Array(outP), normals: new Float32Array(outN), uvs: new Float32Array(outU) };
}

/**
 * A decal on `target` (a Node with a geometry, or a group: every mesh under it). options: at, normal,
 * size, spin, lift, and the look: map (a picture; colours as written, format 'srgb8'), color, opacity,
 * roughness, metalness, normalMap, alphaTest (pixels of the map no more solid than this are left out).
 * → { node, set(changes), dispose() }. The node is added under the target's meshes for you.
 */
export function createDecal(lights, target, options = {}) {
  const p = { at: [0, 0, 0], normal: [0, 0, 1], size: [1, 1], spin: 0, lift: 0.002, map: null, color: '#ffffff', opacity: 1, roughness: 0.8, metalness: 0, normalMap: null, alphaTest: 0.02, ...options };
  const mat = textured(lights, { map: p.map, color: p.color, opacity: p.opacity, roughness: p.roughness, metalness: p.metalness, normalMap: p.normalMap, alphaTest: p.alphaTest, transparent: true });
  mat.polygonOffset = [-1, -4];
  const made = [];
  const meshes = (n, out = []) => { if (n.geometry && !n._decal) out.push(n); for (const c of n.children) meshes(c, out); return out; };
  function build() {
    for (const m of made) { m.parent?.remove(m); m.geometry.dispose(); }
    made.length = 0;
    let top = target; while (top.parent) top = top.parent;
    top.updateWorld();                                   // where everything is now, even before the first picture
    for (const mesh of meshes(target)) {
      const t = decalTriangles(mesh.geometry, mesh.world, p);
      if (!t) continue;
      const node = new Node(new Geometry({ attributes: { position: { data: t.positions }, normal: { data: t.normals }, uv: { data: t.uvs, size: 2 } } }), mat);
      node._decal = true; node.order = 2; node.pickable = false;
      mesh.add(node); made.push(node);
    }
  }
  build();
  return {
    /** The nodes it is drawn with: one under each mesh it touches. */
    get nodes() { return made; },
    material: mat,
    /** Change it: place or size (made again), or look. */
    set(next = {}) {
      Object.assign(p, next);
      mat.set({ map: p.map, color: p.color, opacity: p.opacity, roughness: p.roughness, metalness: p.metalness, normalMap: p.normalMap, alphaTest: p.alphaTest, transparent: true });
      if ('at' in next || 'normal' in next || 'size' in next || 'spin' in next || 'lift' in next) build();
    },
    dispose() { for (const m of made) { m.parent?.remove(m); m.geometry.dispose(); } made.length = 0; },
  };
}

/**
 * <Decal of={ node } at normal size spin map color opacity />: a decal on a mesh you hold (a ref of a
 * <Mesh>, a model's node). It is made when the scene is first drawn, and again when a place prop changes.
 */
export function Decal(props = {}) {
  return _component(() => {
    const holder = new Node();
    const el = node3d('decal', holder, { name: props.name });
    let made = null, ctx = null, stop = null;
    const look = () => ({ at: read(props.at) ?? [0, 0, 0], normal: read(props.normal) ?? [0, 0, 1], size: read(props.size) ?? [1, 1], spin: read(props.spin) ?? 0, lift: read(props.lift) ?? 0.002,
      map: read(props.map) ?? null, color: read(props.color) ?? '#ffffff', opacity: read(props.opacity) ?? 1, roughness: read(props.roughness) ?? 0.8, metalness: read(props.metalness) ?? 0, alphaTest: read(props.alphaTest) ?? 0.02 });
    const make = () => {
      const target = read(props.of);
      if (!ctx || !target) return;
      if (made) made.set(look()); else made = createDecal(ctx.lights, target, look());
      ctx.invalidate(el, 'a decal');
    };
    el.__glonAttach = (c) => { ctx = c; stop?.(); let once = true; stop = c.beforeRender(() => { if (once) { once = false; make(); } }); };
    for (const k of ['of', 'at', 'normal', 'size', 'spin', 'map', 'color', 'opacity']) bind(el, props[k], () => { if (made) make(); });
    onDispose(() => { stop?.(); made?.dispose(); });
    return el;
  }, 'Decal');
}
