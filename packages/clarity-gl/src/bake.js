// @clarity-js/gl — baked light. The light of a scene that does not move, worked out once and kept in a
// picture on each surface (a lightmap): soft shadows of the sun and the lamps, the sky through the
// windows, and the light that bounces from one surface onto the next. Drawing it then costs one
// texture read.
//
//   const baked = await bakeLighting(root, { lights, texels: 12, samples: 64, bounces: 2 });
//   baked.apply();                           // every baked mesh now draws with its lightmap
//   const file = baked.save();               // bytes: keep them with the page
//   …
//   loadBake(file, root, lights);            // next time: no baking, the same light
//
// What is baked: every mesh under `root` with a lit material (standard, textured) whose node does not
// say `bake = false`; its shape, where it is and its colour. The lights are the set's as they are at that
// moment: the sky and the ground, the sun, and the lamps. Things that move (a node that says
// `bake = false`, or one outside `root`) are not in the picture and cast nothing on it.
//
// mode 'all' (the default): the lightmap holds all the light, and the lights no longer shade baked
// surfaces as they draw (move them, and the baked surfaces do not follow). mode 'indirect': it holds
// the sky and the light that bounced; the sun and the lamps still shade as they draw, with their shadows
// and highlights.
//
// The work is done in plain JavaScript, a little at a time (the page goes on drawing), and it is the
// same on every machine for the same scene: no clock, no GPU, a seeded sequence of directions. It runs
// in Node as well, so a build step can bake.

import { Geometry, Texture, material } from './gl.js';

// ── a texel's worth of light, kept as half floats ───────────────────────────
const f32 = /* @__PURE__ */ new Float32Array(1), u32 = /* @__PURE__ */ new Uint32Array(f32.buffer);
function half(v) {
  f32[0] = v; const x = u32[0], sign = (x >>> 16) & 0x8000, e = ((x >>> 23) & 0xff) - 112;
  let m = x & 0x7fffff;
  if (e <= 0) { if (e < -10) return sign; m = (m | 0x800000) >>> (1 - e); return sign | ((m + 0x1000) >>> 13); }       // small: as a subnormal
  if (e >= 31) return sign | 0x7bff;                                    // too large for a half: the largest there is
  return Math.min(sign | 0x7bff, (sign | (e << 10) | (m >>> 13)) + ((m >>> 12) & 1));      // rounded: a carry goes into the exponent, as it should
}
function unhalf(h) {
  const s = h & 0x8000 ? -1 : 1, e = (h >>> 10) & 0x1f, m = h & 0x3ff;
  return e === 0 ? s * m * 5.960464477539063e-8 : s * (1 + m / 1024) * 2 ** (e - 15);
}

// ── where each corner of a surface lies on its lightmap ─────────────────────
const AXES = [[0, 1, 2], [0, 1, 2], [1, 2, 0], [1, 2, 0], [2, 0, 1], [2, 0, 1]];      // the axis a facing is along, and the two the picture runs along
function facing(nx, ny, nz) { const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); return ax >= ay && ax >= az ? (nx >= 0 ? 0 : 1) : ay >= az ? (ny >= 0 ? 2 : 3) : (nz >= 0 ? 4 : 5); }
const transform = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const turn = (m, x, y, z) => { const a = m[0] * x + m[4] * y + m[8] * z, b = m[1] * x + m[5] * y + m[9] * z, c = m[2] * x + m[6] * y + m[10] * z, l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };

/**
 * A copy of `geometry` with no index and a second set of picture coordinates, `uv2`, that lays every
 * triangle on a lightmap without overlap: triangles that touch and face the same way of the six stay
 * together (a wall is one piece), each piece is laid flat as seen along that way, and the pieces are
 * packed with `padding` texels round each. `world` (the node's matrix) sizes the pieces as they are in
 * the scene; `texels` is how many to a unit of length. → { geometry, width, height, texels } (the
 * texels to a unit it could keep: fewer, where the lightmap would have been wider than `most`).
 */
export function lightmapUVs(geometry, { world = null, texels = 16, padding = 2, most = 1024 } = {}) {
  const pos = geometry.attributes.position, idx = geometry.index && geometry.index.data;
  const n = idx ? idx.length : geometry.count, m = world || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], k = pos.size;
  const corner = (i) => (idx ? idx[i] : i);
  // the triangles in the world, and the way each faces
  const W = new Float64Array(n * 3), face = new Uint8Array(n / 3);
  for (let i = 0; i < n; i++) { const v = corner(i) * k, p = transform(m, pos.data[v], pos.data[v + 1], pos.data[v + 2]); W[i * 3] = p[0]; W[i * 3 + 1] = p[1]; W[i * 3 + 2] = p[2]; }
  for (let t = 0; t < n / 3; t++) {
    const a = t * 9, ux = W[a + 3] - W[a], uy = W[a + 4] - W[a + 1], uz = W[a + 5] - W[a + 2], vx = W[a + 6] - W[a], vy = W[a + 7] - W[a + 1], vz = W[a + 8] - W[a + 2];
    face[t] = facing(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
  }
  // pieces: triangles that share a corner (by where it is) and face the same way
  const parent = Int32Array.from({ length: n / 3 }, (_, i) => i), root = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const seen = new Map(), key = (i) => `${Math.round(W[i * 3] * 1e4)},${Math.round(W[i * 3 + 1] * 1e4)},${Math.round(W[i * 3 + 2] * 1e4)}`;
  for (let i = 0; i < n; i++) {
    const t = (i / 3) | 0, s = key(i) + '/' + face[t], o = seen.get(s);
    if (o === undefined) seen.set(s, t); else { const a = root(o), b = root(t); if (a !== b) parent[a] = b; }
  }
  const pieces = new Map();
  for (let t = 0; t < n / 3; t++) { const r = root(t); if (!pieces.has(r)) pieces.set(r, []); pieces.get(r).push(t); }
  const list = [...pieces.values()].map((tris) => {
    const [u, v] = AXES[face[tris[0]]].slice(1);
    let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
    for (const t of tris) for (let c = 0; c < 3; c++) { const i = (t * 3 + c) * 3, a = W[i + u], b = W[i + v]; if (a < u0) u0 = a; if (a > u1) u1 = a; if (b < v0) v0 = b; if (b > v1) v1 = b; }
    return { tris, u, v, u0, v0, du: u1 - u0, dv: v1 - v0 };
  }).sort((a, b) => b.dv - a.dv || b.du - a.du);
  // shelves, as square as can be; fewer texels to a unit until it fits
  let scale = texels, size = 0, placed = null;
  for (let tries = 0; tries < 24; tries++) {
    const area = list.reduce((s, p) => s + (Math.ceil(p.du * scale) + 1 + padding * 2) * (Math.ceil(p.dv * scale) + 1 + padding * 2), 0);
    let width = Math.max(8, Math.ceil(Math.sqrt(area * 1.15)));
    let x = 0, y = 0, row = 0, wide = 0; placed = [];
    for (const p of list) {
      const w = Math.ceil(p.du * scale) + 1 + padding * 2, h = Math.ceil(p.dv * scale) + 1 + padding * 2;
      if (w > width) width = w;
      if (x + w > width) { x = 0; y += row; row = 0; }
      placed.push([x + padding, y + padding]); x += w; row = Math.max(row, h); wide = Math.max(wide, x);
    }
    size = Math.max(wide, y + row);
    if (size <= most) break;
    scale *= Math.max(0.5, Math.sqrt(most / size) * 0.97);
  }
  const width = Math.max(4, size), height = width;
  // the copy: every attribute without the index, and uv2 in 0 … 1 (texel centres line up with the piece's corners)
  const attributes = {};
  for (const [name, a] of Object.entries(geometry.attributes)) {
    if (a.instanced) { attributes[name] = a; continue; }
    const out = new a.data.constructor(n * a.size);
    for (let i = 0; i < n; i++) for (let c = 0; c < a.size; c++) out[i * a.size + c] = a.data[corner(i) * a.size + c];
    attributes[name] = { size: a.size, data: out };
  }
  const uv2 = new Float32Array(n * 2);
  list.forEach((p, j) => {
    const [ox, oy] = placed[j];
    for (const t of p.tris) for (let c = 0; c < 3; c++) {
      const i = t * 3 + c;
      uv2[i * 2] = (ox + 0.5 + (W[i * 3 + p.u] - p.u0) * scale) / width;
      uv2[i * 2 + 1] = (oy + 0.5 + (W[i * 3 + p.v] - p.v0) * scale) / height;
    }
  });
  attributes.uv2 = { size: 2, data: uv2 };
  const out = new Geometry({ attributes, mode: geometry.mode });
  if (geometry._given) out.bounds = geometry._given;
  return { geometry: out, width, height, texels: scale };
}

// ── a tree of boxes round the triangles, to follow rays through them ────────
function buildTree(tri) {
  const count = tri.length / 9, order = Uint32Array.from({ length: count }, (_, i) => i), cx = new Float32Array(count * 3);
  for (let t = 0; t < count; t++) for (let a = 0; a < 3; a++) cx[t * 3 + a] = (tri[t * 9 + a] + tri[t * 9 + 3 + a] + tri[t * 9 + 6 + a]) / 3;
  const box = [], kids = [];                              // per node: min xyz, max xyz; [first, count] for a leaf, [left, right, -1] for a branch
  function make(lo, hi) {
    const id = kids.length; kids.push(null);
    let b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = lo; i < hi; i++) { const t = order[i]; for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) { const v = tri[t * 9 + c * 3 + a]; if (v < b[a]) b[a] = v; if (v > b[3 + a]) b[3 + a] = v; } }
    box[id] = b;
    if (hi - lo <= 4) { kids[id] = [lo, hi - lo]; return id; }
    let c0 = [Infinity, Infinity, Infinity], c1 = [-Infinity, -Infinity, -Infinity];
    for (let i = lo; i < hi; i++) for (let a = 0; a < 3; a++) { const v = cx[order[i] * 3 + a]; if (v < c0[a]) c0[a] = v; if (v > c1[a]) c1[a] = v; }
    const axis = c1[0] - c0[0] >= c1[1] - c0[1] && c1[0] - c0[0] >= c1[2] - c0[2] ? 0 : c1[1] - c0[1] >= c1[2] - c0[2] ? 1 : 2;
    const part = Array.from(order.subarray(lo, hi)).sort((p, q) => cx[p * 3 + axis] - cx[q * 3 + axis] || p - q);
    order.set(part, lo);
    const mid = (lo + hi) >> 1;
    const l = make(lo, mid), r = make(mid, hi);
    kids[id] = [l, r, -1];
    return id;
  }
  if (count) make(0, count);
  const boxes = new Float64Array(box.length * 6); box.forEach((b, i) => boxes.set(b, i * 6));
  return { boxes, kids, order, tri };
}
// the nearest triangle a ray meets before `far` (any = true: whether it meets one at all)
function trace(tree, ox, oy, oz, dx, dy, dz, far, any, hit) {
  const { boxes, kids, order, tri } = tree;
  if (!kids.length) return false;
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, stack = [0];
  let best = far, found = -1, bu = 0, bv = 0;
  while (stack.length) {
    const id = stack.pop(), b = id * 6;
    let t0 = (boxes[b] - ox) * ix, t1 = (boxes[b + 3] - ox) * ix; if (t0 > t1) { const s = t0; t0 = t1; t1 = s; }
    let s0 = (boxes[b + 1] - oy) * iy, s1 = (boxes[b + 4] - oy) * iy; if (s0 > s1) { const s = s0; s0 = s1; s1 = s; }
    if (s0 > t0) t0 = s0; if (s1 < t1) t1 = s1;
    let r0 = (boxes[b + 2] - oz) * iz, r1 = (boxes[b + 5] - oz) * iz; if (r0 > r1) { const s = r0; r0 = r1; r1 = s; }
    if (r0 > t0) t0 = r0; if (r1 < t1) t1 = r1;
    if (!(t1 >= t0 && t1 >= 0 && t0 <= best)) continue;
    const k = kids[id];
    if (k[2] === -1) { stack.push(k[0], k[1]); continue; }
    for (let i = k[0]; i < k[0] + k[1]; i++) {
      const t = order[i], a = t * 9;
      const e1x = tri[a + 3] - tri[a], e1y = tri[a + 4] - tri[a + 1], e1z = tri[a + 5] - tri[a + 2], e2x = tri[a + 6] - tri[a], e2y = tri[a + 7] - tri[a + 1], e2z = tri[a + 8] - tri[a + 2];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (det > -1e-12 && det < 1e-12) continue;
      const inv = 1 / det, sx = ox - tri[a], sy = oy - tri[a + 1], sz = oz - tri[a + 2], u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const d = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (d > 1e-9 && d < best) { if (any) return true; best = d; found = t; bu = u; bv = v; }
    }
  }
  if (found < 0) return false;
  hit.t = best; hit.tri = found; hit.u = bu; hit.v = bv;
  return true;
}

// ── directions, the same on every machine ───────────────────────────────────
function seeded(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const radical = (i) => { let b = i; b = ((b << 16) | (b >>> 16)) >>> 0; b = (((b & 0x55555555) << 1) | ((b & 0xaaaaaaaa) >>> 1)) >>> 0; b = (((b & 0x33333333) << 2) | ((b & 0xcccccccc) >>> 2)) >>> 0; b = (((b & 0x0f0f0f0f) << 4) | ((b & 0xf0f0f0f0) >>> 4)) >>> 0; b = (((b & 0x00ff00ff) << 8) | ((b & 0xff00ff00) >>> 8)) >>> 0; return b / 4294967296; };
// two directions square to N and to each other
function basis(N) {
  const [nx, ny, nz] = N, a = Math.abs(nx) > 0.9 ? [0, 1, 0] : [1, 0, 0];
  let tx = a[1] * nz - a[2] * ny, ty = a[2] * nx - a[0] * nz, tz = a[0] * ny - a[1] * nx; const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
  return [[tx, ty, tz], [ny * tz - nz * ty, nz * tx - nx * tz, nx * ty - ny * tx]];
}
// a direction round N, more of them near N than at its side (as the light a matte surface takes in)
function around(N, a, b, out) {
  const r = Math.sqrt(a), phi = 2 * Math.PI * b, x = r * Math.cos(phi), y = r * Math.sin(phi), z = Math.sqrt(Math.max(0, 1 - a)), [T, B] = basis(N);
  for (let q = 0; q < 3; q++) out[q] = T[q] * x + B[q] * y + N[q] * z;
  return out;
}

// the texels round the pieces filled in from their neighbours, `rounds` deep, so a picture read between texels has no dark rim
function dilate(v, piece, W, H, rounds) {
  const filled = Uint8Array.from(piece, (t) => (t >= 0 ? 1 : 0));
  for (let round = 0; round < rounds; round++) {
    const add = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (filled[k]) continue;
      let r = 0, g = 0, b = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if ((!dx && !dy) || X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (!filled[q]) continue; r += v[q * 3]; g += v[q * 3 + 1]; b += v[q * 3 + 2]; c++; }
      if (c) add.push(k, r / c, g / c, b / c);
    }
    for (let i = 0; i < add.length; i += 4) { const k = add[i]; v[k * 3] = add[i + 1]; v[k * 3 + 1] = add[i + 2]; v[k * 3 + 2] = add[i + 3]; filled[k] = 1; }
  }
}

const yieldNow = () => new Promise((r) => (typeof setTimeout === 'function' ? setTimeout(r, 0) : r()));
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function litMeshes(root) {
  const out = [];
  const walk = (n) => { if (n.visible === false) return; if (n.geometry && n.material && n.bake !== false && bakeable(n.material) && n.geometry.mode !== 'lines' && n.geometry.mode !== 'points' && n.geometry.instances === undefined) out.push(n); for (const c of n.children) walk(c); };
  walk(root);
  return out;
}

/**
 * Bake the light of the meshes under `root`. options:
 *   lights      the set the scene is lit with (createLights(); <Scene> gives its own to onCreated as `lights`)
 *   texels      texels to a unit of length (8); most: the widest a lightmap may be (512)
 *   samples     directions looked along from each texel for the sky and what bounces (64)
 *   bounces     how many times light bounces after it first lands (1)
 *   sunSize     how wide the sun is, in degrees: soft shadow edges (0.5); lampSize: how wide a lamp is, in units (0.1)
 *   shadowSamples  rays towards each light from a texel (4)
 *   mode        'all' | 'indirect' (see the top of this file)
 *   denoise     smooth what the sampling left speckled, within each piece (true)
 *   seed        another seed, another (equally right) speckle (1)
 *   onProgress(share)  0 … 1, as it goes
 * → a promise of { meshes: [{ node, geometry, texture, width, height }], apply(), save(), dispose(), stats }.
 * Nothing in the scene changes until apply().
 */
export async function bakeLighting(root, { lights, texels = 8, most = 512, samples = 64, bounces = 1, sunSize = 0.5, lampSize = 0.1, shadowSamples = 4, mode = 'all', denoise = true, seed = 1, padding = 2, onProgress = null } = {}) {
  if (!lights || !lights.uniforms) throw new Error('[clarity-gl] bakeLighting needs the lights: bakeLighting(root, { lights })');
  const started = now(), U = lights.uniforms;
  root.updateWorld(null);
  const meshes = litMeshes(root).map((node) => {
    const laid = lightmapUVs(node.geometry, { world: node.world, texels, padding, most });
    const c = node.material.uniforms.uColor.value, e = node.material.uniforms.uEmissive ? node.material.uniforms.uEmissive.value : [0, 0, 0];
    return { node, ...laid, albedo: [c[0], c[1], c[2]], emissive: [e[0], e[1], e[2]] };
  });
  // every triangle in the world, with whose it is and where its corners are on its lightmap
  let total = 0; for (const m of meshes) total += m.geometry.count / 3;
  const tri = new Float64Array(total * 9), owner = new Uint32Array(total), uvs = new Float32Array(total * 6);
  let at = 0;
  meshes.forEach((m, j) => {
    const p = m.geometry.attributes.position, uv2 = m.geometry.attributes.uv2.data, w = m.node.world;
    for (let t = 0; t < m.geometry.count / 3; t++, at++) {
      for (let c = 0; c < 3; c++) { const i = (t * 3 + c) * p.size, q = transform(w, p.data[i], p.data[i + 1], p.data[i + 2]); tri.set(q, at * 9 + c * 3); uvs[at * 6 + c * 2] = uv2[(t * 3 + c) * 2]; uvs[at * 6 + c * 2 + 1] = uv2[(t * 3 + c) * 2 + 1]; }
      owner[at] = j;
    }
  });
  const tree = buildTree(tri);
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < tri.length; i += 3) for (let a = 0; a < 3; a++) { if (tri[i + a] < lo[a]) lo[a] = tri[i + a]; if (tri[i + a] > hi[a]) hi[a] = tri[i + a]; }
  const span = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, eps = span * 2e-5;
  // the lights as they are now
  const sky = [...U.uSkyLight.value], ground = [...U.uGroundLight.value], sunLight = [...U.uSunLight.value], sd = U.uSunDir.value, sl = Math.hypot(sd[0], sd[1], sd[2]) || 1, sunDir = [sd[0] / sl, sd[1] / sl, sd[2] / sl], sunBasis = basis(sunDir);
  const lamps = [];
  for (let i = 0; i < U.uPointLight.value.length / 4; i++) {
    const L = U.uPointLight.value, P = U.uPointPos.value, D = U.uPointDir.value, C = U.uPointCone.value;
    if (L[i * 4] + L[i * 4 + 1] + L[i * 4 + 2] <= 0) continue;
    lamps.push({ pos: [P[i * 4], P[i * 4 + 1], P[i * 4 + 2]], reach: P[i * 4 + 3], light: [L[i * 4], L[i * 4 + 1], L[i * 4 + 2]], decay: L[i * 4 + 3], dir: [D[i * 4], D[i * 4 + 1], D[i * 4 + 2]], edge: D[i * 4 + 3], full: C[i * 4] });
  }
  // the texels: which triangle covers each, where it is and which way it faces
  const work = meshes.map((m) => {
    const W = m.width, H = m.height, n = W * H, P = new Float32Array(n * 3), N = new Float32Array(n * 3), piece = new Int32Array(n).fill(-1);
    const p = m.geometry.attributes.position, nrm = m.geometry.attributes.normal, uv2 = m.geometry.attributes.uv2.data, w = m.node.world;
    for (let t = 0; t < m.geometry.count / 3; t++) {
      const c = [0, 1, 2].map((k) => { const i = t * 3 + k; return { x: uv2[i * 2] * W - 0.5, y: uv2[i * 2 + 1] * H - 0.5, p: transform(w, p.data[i * p.size], p.data[i * p.size + 1], p.data[i * p.size + 2]), n: nrm ? turn(w, nrm.data[i * 3], nrm.data[i * 3 + 1], nrm.data[i * 3 + 2]) : null }; });
      const fx = (c[1].p[1] - c[0].p[1]) * (c[2].p[2] - c[0].p[2]) - (c[1].p[2] - c[0].p[2]) * (c[2].p[1] - c[0].p[1]), fy = (c[1].p[2] - c[0].p[2]) * (c[2].p[0] - c[0].p[0]) - (c[1].p[0] - c[0].p[0]) * (c[2].p[2] - c[0].p[2]), fz = (c[1].p[0] - c[0].p[0]) * (c[2].p[1] - c[0].p[1]) - (c[1].p[1] - c[0].p[1]) * (c[2].p[0] - c[0].p[0]);
      const fl = Math.hypot(fx, fy, fz); if (fl === 0) continue;
      const flat = [fx / fl, fy / fl, fz / fl];
      const den = (c[1].y - c[2].y) * (c[0].x - c[2].x) + (c[2].x - c[1].x) * (c[0].y - c[2].y); if (Math.abs(den) < 1e-12) continue;
      const x0 = Math.max(0, Math.floor(Math.min(c[0].x, c[1].x, c[2].x) - 1)), x1 = Math.min(W - 1, Math.ceil(Math.max(c[0].x, c[1].x, c[2].x) + 1)), y0 = Math.max(0, Math.floor(Math.min(c[0].y, c[1].y, c[2].y) - 1)), y1 = Math.min(H - 1, Math.ceil(Math.max(c[0].y, c[1].y, c[2].y) + 1));
      // how far a texel's middle is inside each edge, in texels: one up to half a texel outside still belongs (the edge of a piece is drawn by it)
      const len = [0, 1, 2].map((e) => Math.hypot(c[(e + 2) % 3].x - c[(e + 1) % 3].x, c[(e + 2) % 3].y - c[(e + 1) % 3].y) || 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const a = ((c[1].y - c[2].y) * (x - c[2].x) + (c[2].x - c[1].x) * (y - c[2].y)) / den, b = ((c[2].y - c[0].y) * (x - c[2].x) + (c[0].x - c[2].x) * (y - c[2].y)) / den, g = 1 - a - b;
        const area = Math.abs(den);
        if (a * area / len[0] < -0.5 || b * area / len[1] < -0.5 || g * area / len[2] < -0.5) continue;
        const k = y * W + x, inside = a >= 0 && b >= 0 && g >= 0;
        if (piece[k] >= 0 && !inside) continue;                            // a texel a triangle really covers wins over one at its edge
        const A = Math.max(0, a), B = Math.max(0, b), G = Math.max(0, g), s = A + B + G;
        for (let q = 0; q < 3; q++) P[k * 3 + q] = (c[0].p[q] * A + c[1].p[q] * B + c[2].p[q] * G) / s;
        let nx = flat[0], ny = flat[1], nz = flat[2];
        if (c[0].n) { nx = (c[0].n[0] * A + c[1].n[0] * B + c[2].n[0] * G); ny = (c[0].n[1] * A + c[1].n[1] * B + c[2].n[1] * G); nz = (c[0].n[2] * A + c[1].n[2] * B + c[2].n[2] * G); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (nx * flat[0] + ny * flat[1] + nz * flat[2] < 0) { nx = -nx; ny = -ny; nz = -nz; } }
        N[k * 3] = nx; N[k * 3 + 1] = ny; N[k * 3 + 2] = nz; piece[k] = t;
      }
    }
    return { P, N, piece, full: new Float32Array(n * 3), keep: new Float32Array(n * 3), last: new Float32Array(n * 3) };
  });
  const texelsTotal = work.reduce((s, w) => s + w.piece.reduce((c, v) => c + (v >= 0 ? 1 : 0), 0), 0);
  const steps = texelsTotal * (bounces + 1);
  let done = 0, lastYield = now();
  const hit = { t: 0, tri: 0, u: 0, v: 0 }, dir = [0, 0, 0];
  // light leaving the point a ray met, as the lightmaps stand (what bounces): its colour × the light on it, and its glow
  const leaving = (out) => {
    const t = hit.tri, j = owner[t], m = meshes[j], ww = work[j], a = 1 - hit.u - hit.v, b = hit.u, c = hit.v;
    const x = (uvs[t * 6] * a + uvs[t * 6 + 2] * b + uvs[t * 6 + 4] * c) * m.width - 0.5, y = (uvs[t * 6 + 1] * a + uvs[t * 6 + 3] * b + uvs[t * 6 + 5] * c) * m.height - 0.5;
    const X = Math.min(m.width - 1, Math.max(0, Math.round(x))), Y = Math.min(m.height - 1, Math.max(0, Math.round(y))), k = (Y * m.width + X) * 3;
    for (let q = 0; q < 3; q++) out[q] = m.albedo[q] * ww.last[k + q] + m.emissive[q];
  };
  const seen = [0, 0, 0];
  for (let pass = 0; pass <= bounces; pass++) {
    for (let j = 0; j < meshes.length; j++) {
      const m = meshes[j], w = work[j], n = m.width * m.height;
      for (let k = 0; k < n; k++) {
        const t = w.piece[k];
        if (t < 0) continue;
        const px = w.P[k * 3], py = w.P[k * 3 + 1], pz = w.P[k * 3 + 2], N = [w.N[k * 3], w.N[k * 3 + 1], w.N[k * 3 + 2]];
        const ox = px + N[0] * eps * 4, oy = py + N[1] * eps * 4, oz = pz + N[2] * eps * 4;
        const rnd = seeded((seed * 0x9e3779b1) ^ (j * 0x85ebca6b) ^ (k * 0xc2b2ae35) ^ pass);
        // direct light: worked out once, on the first pass
        let dr = 0, dg = 0, db = 0;
        if (pass === 0) {
          const ndl = N[0] * sunDir[0] + N[1] * sunDir[1] + N[2] * sunDir[2];
          if (ndl > 0 && sunLight[0] + sunLight[1] + sunLight[2] > 0) {
            const spread = Math.tan((sunSize * Math.PI) / 360);
            let open = 0;
            for (let s = 0; s < shadowSamples; s++) {                       // towards points spread over the face of the sun
              const r = spread * Math.sqrt((s + rnd()) / shadowSamples), ang = 2 * Math.PI * rnd(), c = r * Math.cos(ang), d = r * Math.sin(ang);
              const ex = sunDir[0] + c * sunBasis[0][0] + d * sunBasis[1][0], ey = sunDir[1] + c * sunBasis[0][1] + d * sunBasis[1][1], ez = sunDir[2] + c * sunBasis[0][2] + d * sunBasis[1][2], el = Math.hypot(ex, ey, ez);
              if (!trace(tree, ox, oy, oz, ex / el, ey / el, ez / el, Infinity, true, hit)) open++;
            }
            const f = (ndl * open) / shadowSamples / Math.PI;
            dr += sunLight[0] * f; dg += sunLight[1] * f; db += sunLight[2] * f;
          }
          for (const L of lamps) {
            let lx = L.pos[0] - px, ly = L.pos[1] - py, lz = L.pos[2] - pz;
            const d = Math.hypot(lx, ly, lz); if (d < 1e-6) continue;
            lx /= d; ly /= d; lz /= d;
            const ndl = N[0] * lx + N[1] * ly + N[2] * lz; if (ndl <= 0) continue;
            let fade = 1 / Math.max(Math.pow(d, L.decay), 0.01);
            if (L.reach > 0) { const q = Math.min(1, Math.max(0, 1 - Math.pow(d / L.reach, 4))); fade *= q * q; }
            if (L.edge > -1.5) { const inside = -(lx * L.dir[0] + ly * L.dir[1] + lz * L.dir[2]); if (inside <= L.edge) continue; const s = Math.min(1, Math.max(0, (inside - L.edge) / Math.max(L.full - L.edge, 1e-6))); fade *= s * s * (3 - 2 * s); }
            if (fade <= 0) continue;
            let open = 0;
            for (let s = 0; s < shadowSamples; s++) {
              const tx = L.pos[0] + (rnd() - 0.5) * lampSize, ty = L.pos[1] + (rnd() - 0.5) * lampSize, tz = L.pos[2] + (rnd() - 0.5) * lampSize;
              let rx = tx - ox, ry = ty - oy, rz = tz - oz; const rl = Math.hypot(rx, ry, rz);
              if (!trace(tree, ox, oy, oz, rx / rl, ry / rl, rz / rl, rl - eps * 4, true, hit)) open++;
            }
            const f = (ndl * fade * open) / shadowSamples / Math.PI;
            dr += L.light[0] * f; dg += L.light[1] * f; db += L.light[2] * f;
          }
        }
        // the sky, and what bounces: directions round the surface, each a share of the light it takes in
        let ir = 0, ig = 0, ib = 0;
        const turnA = rnd(), turnB = rnd();
        for (let s = 0; s < samples; s++) {
          around(N, ((s + 0.5) / samples + turnA) % 1, (radical(s) + turnB) % 1, dir);
          if (trace(tree, ox, oy, oz, dir[0], dir[1], dir[2], Infinity, false, hit)) {
            const a = hit.tri * 9, e1x = tri[a + 3] - tri[a], e1y = tri[a + 4] - tri[a + 1], e1z = tri[a + 5] - tri[a + 2], e2x = tri[a + 6] - tri[a], e2y = tri[a + 7] - tri[a + 1], e2z = tri[a + 8] - tri[a + 2];
            const fx = e1y * e2z - e1z * e2y, fy = e1z * e2x - e1x * e2z, fz = e1x * e2y - e1y * e2x;
            if (fx * dir[0] + fy * dir[1] + fz * dir[2] > 0) continue;        // the inside of something: no light there
            if (pass > 0) { leaving(seen); ir += seen[0]; ig += seen[1]; ib += seen[2]; }
            else { const g = meshes[owner[hit.tri]].emissive; ir += g[0]; ig += g[1]; ib += g[2]; }
          } else {
            const from = dir[1] >= 0 ? sky : ground;                          // the sky above, the ground below: a floor in the open takes the whole sky, as the lit materials have it
            ir += from[0] / Math.PI; ig += from[1] / Math.PI; ib += from[2] / Math.PI;
          }
        }
        ir /= samples; ig /= samples; ib /= samples;
        if (pass === 0) { w.full[k * 3] = dr + ir; w.full[k * 3 + 1] = dg + ig; w.full[k * 3 + 2] = db + ib; w.keep.set(mode === 'indirect' ? [ir, ig, ib] : [dr + ir, dg + ig, db + ib], k * 3); w.direct ??= new Float32Array(n * 3); w.direct.set([dr, dg, db], k * 3); }
        else { const d = w.direct; w.full[k * 3] = d[k * 3] + ir; w.full[k * 3 + 1] = d[k * 3 + 1] + ig; w.full[k * 3 + 2] = d[k * 3 + 2] + ib; w.keep.set(mode === 'indirect' ? [ir, ig, ib] : [d[k * 3] + ir, d[k * 3 + 1] + ig, d[k * 3 + 2] + ib], k * 3); }
        done++;
        if (now() - lastYield > 24) { onProgress?.(done / steps); await yieldNow(); lastYield = now(); }
      }
    }
    meshes.forEach((m, j) => { const w = work[j]; w.last.set(w.full); dilate(w.last, w.piece, m.width, m.height, 2); });      // what the next bounce sees (a ray that lands at the edge of a piece reads the texels round it)
  }
  // smoothing within each piece, and the texels round the pieces filled in from their neighbours
  meshes.forEach((m, j) => {
    const w = work[j], W = m.width, H = m.height, src = w.keep;
    let out = src;
    if (denoise && samples < 512) {
      out = new Float32Array(src.length);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = y * W + x; if (w.piece[k] < 0) continue;
        let sr = 0, sg = 0, sb = 0, sw = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const q = Y * W + X; if (w.piece[q] < 0) continue;
          const nd = w.N[k * 3] * w.N[q * 3] + w.N[k * 3 + 1] * w.N[q * 3 + 1] + w.N[k * 3 + 2] * w.N[q * 3 + 2]; if (nd < 0.9) continue;
          const pd = Math.hypot(w.P[k * 3] - w.P[q * 3], w.P[k * 3 + 1] - w.P[q * 3 + 1], w.P[k * 3 + 2] - w.P[q * 3 + 2]); if (pd > 3 / Math.max(m.texels, 1e-6)) continue;
          const g = Math.exp(-(dx * dx + dy * dy) / 4.5);
          sr += src[q * 3] * g; sg += src[q * 3 + 1] * g; sb += src[q * 3 + 2] * g; sw += g;
        }
        out[k * 3] = sr / sw; out[k * 3 + 1] = sg / sw; out[k * 3 + 2] = sb / sw;
      }
    }
    dilate(out, w.piece, W, H, padding + 1);
    const data = new Uint16Array(W * H * 4);
    for (let k = 0; k < W * H; k++) { data[k * 4] = half(out[k * 3]); data[k * 4 + 1] = half(out[k * 3 + 1]); data[k * 4 + 2] = half(out[k * 3 + 2]); data[k * 4 + 3] = 0x3c00; }
    m.data = data;
  });
  onProgress?.(1);
  const result = finishBake(meshes.map((m) => ({ node: m.node, geometry: m.geometry, width: m.width, height: m.height, data: m.data })), lights, mode);
  result.stats = { meshes: meshes.length, texels: texelsTotal, triangles: total, ms: Math.round(now() - started) };
  return result;
}

function finishBake(list, lights, mode) {
  const meshes = list.map((m) => ({ ...m, texture: new Texture({ width: m.width, height: m.height, data: m.data, format: 'rgba16f', filter: 'linear' }) }));
  let applied = false;
  return {
    meshes, mode,
    /** Draw every baked mesh with its lightmap (its geometry becomes the copy with uv2). */
    apply(intensity = 1) { if (applied) return this; applied = true; const used = new Set(); for (const m of meshes) { m.node.geometry = m.geometry; m.node.material = lightMapped(m.node.material, lights, m.texture, { mode, intensity, shared: used.has(m.node.material) }); used.add(m.node.material); } return this; },
    /** The bake as bytes, for loadBake() later. */
    save() { return saveBake(meshes, mode); },
    dispose() { for (const m of meshes) m.texture.dispose(); },
  };
}

const TEXTURED_SHADE = 'vec3 c = shade(base.rgb, N, vW, V, rough, metal, sunlit, open);', STANDARD_SHADE = 'vec3 c = shade(uColor * vColor, N, vW, normalize(cameraPosition - vW), uSurface.x, uSurface.y, uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0) + uEmissive;';
/** Whether a material can take a lightmap: standard(), textured() and physical() can. */
export const bakeable = (mat) => !!(mat && mat.uniforms && mat.uniforms.uColor && mat.uniforms.uSkyLight && typeof mat.fragment === 'string' && typeof mat.vertex === 'string' && mat.vertex.includes('vUv = uv;') && (mat._lightMapped || mat.fragment.includes(TEXTURED_SHADE) || mat.fragment.includes(STANDARD_SHADE)));
const LM_V = (vertex) => vertex.replace('in vec2 uv;', 'in vec2 uv; in vec2 uv2; out vec2 vUv2;').replace('vUv = uv;', 'vUv = uv; vUv2 = uv2;');
const LM_F = (fragment) => {
  const decl = 'in vec2 vUv2; uniform sampler2D tLightMap; uniform float uLightMap;\n';
  const f = fragment.replace(/(^|\n)(in vec3 vW;)/, `$1${decl}$2`);
  return f.includes(TEXTURED_SHADE) ? f.replace(TEXTURED_SHADE, TEXTURED_SHADE + ' c += base.rgb * (1.0 - metal) * open * texture(tLightMap, vUv2).rgb * uLightMap;')
    : f.replace(STANDARD_SHADE, STANDARD_SHADE + ' c += uColor * vColor * (1.0 - uSurface.y) * texture(tLightMap, vUv2).rgb * uLightMap;');
};
/**
 * A lit material (standard, textured) that also takes its light from a lightmap: the mesh's geometry
 * needs `uv2` (lightmapUVs gives it). mode 'all': the lights no longer shade it as it draws (they are in
 * the lightmap); 'indirect': the lightmap stands for the sky, and the sun and the lamps still shade it.
 * The material is changed in place (so what drives it, a <Mesh>'s colour, still does); shared: true makes a
 * copy instead, for a material another baked mesh already wears with its own lightmap.
 */
export function lightMapped(mat, lights, texture, { mode = 'all', intensity = 1, shared = false } = {}) {
  const m = shared ? { ...material({ vertex: mat.vertex, fragment: mat.fragment, uniforms: { ...mat.uniforms }, defines: { ...mat.defines }, blend: mat.blend, depthTest: mat.depthTest, depthWrite: mat.depthWrite, cull: mat.cull, polygonOffset: mat.polygonOffset, colorWrite: mat.colorWrite }), still: mat.still, set: mat.set } : mat;
  if (!m._lightMapped) { m.vertex = LM_V(m.vertex); m.fragment = LM_F(m.fragment); m._lightMapped = true; }
  const u = m.uniforms, zero = () => ({ value: [0, 0, 0] });
  u.tLightMap = { value: texture }; u.uLightMap = { value: intensity };
  u.uSkyLight = zero(); u.uGroundLight = zero();
  if (mode === 'all') { u.uSunLight = zero(); u.uPointLight = { value: new Float32Array(lights.uniforms.uPointLight.value.length) }; }
  else { u.uSunLight = lights.uniforms.uSunLight; u.uPointLight = lights.uniforms.uPointLight; }
  m._key = null;
  return m;
}

// ── keeping a bake ───────────────────────────────────────────────────────────
// 'CLBK', a version, the length of a JSON head, the head, then for each mesh its uv2 (floats) and its lightmap (half floats)
function saveBake(meshes, mode) {
  const head = { mode, meshes: meshes.map((m) => ({ name: m.node.name || '', width: m.width, height: m.height, corners: m.geometry.count })) };
  const json = new TextEncoder().encode(JSON.stringify(head));
  let size = 12 + json.length; size += (4 - (size % 4)) % 4;
  const start = size;
  for (const m of meshes) size += m.geometry.count * 8 + m.width * m.height * 8;
  const out = new Uint8Array(size), view = new DataView(out.buffer);
  out.set([67, 76, 66, 75]); view.setUint32(4, 1, true); view.setUint32(8, json.length, true); out.set(json, 12);
  let at = start;
  for (const m of meshes) {
    out.set(new Uint8Array(m.geometry.attributes.uv2.data.buffer.slice(0)), at); at += m.geometry.count * 8;
    out.set(new Uint8Array(m.data.buffer, m.data.byteOffset, m.data.byteLength), at); at += m.width * m.height * 8;
  }
  return out;
}

/**
 * A saved bake back on the same scene: the meshes `bakeLighting(root)` would bake, in the same order, get
 * their uv2 and their lightmap, and are drawn with them. → the same as bakeLighting gives (already applied).
 */
export function loadBake(bytes, root, lights, { intensity = 1 } = {}) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] !== 67 || b[1] !== 76 || b[2] !== 66 || b[3] !== 75) throw new Error('[clarity-gl] loadBake: these bytes are not a saved bake');
  const head = JSON.parse(new TextDecoder().decode(b.subarray(12, 12 + view.getUint32(8, true))));
  root.updateWorld(null);
  const nodes = litMeshes(root);
  if (nodes.length !== head.meshes.length) throw new Error(`[clarity-gl] loadBake: the bake has ${head.meshes.length} meshes and the scene ${nodes.length}: it was baked from another scene`);
  let at = 12 + view.getUint32(8, true); at += (4 - (at % 4)) % 4;
  const list = nodes.map((node, i) => {
    const h = head.meshes[i];
    const laid = lightmapUVs(node.geometry, { world: node.world, texels: 1, padding: 0, most: 4 });      // the copy without its index; the layout comes from the file
    if (laid.geometry.count !== h.corners) throw new Error(`[clarity-gl] loadBake: mesh ${i}${node.name ? ` (${node.name})` : ''} has another shape than when it was baked`);
    const uv2 = new Float32Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + h.corners * 8)); at += h.corners * 8;
    const data = new Uint16Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + h.width * h.height * 8)); at += h.width * h.height * 8;
    laid.geometry.attributes.uv2 = { size: 2, instanced: false, dynamic: false, version: 1, data: uv2 };
    return { node, geometry: laid.geometry, width: h.width, height: h.height, data };
  });
  return finishBake(list, lights, head.mode).apply(intensity);
}

/** @internal — for tests: a half float's value. */
export const _unhalf = unhalf;
