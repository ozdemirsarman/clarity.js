// @clarity-js/gl — Gaussian splats: a captured scene drawn as soft, flat-looking blobs.
//
//   const garden = await loadSplats('/garden.ply')          // a 3D Gaussian Splatting .ply (plain or packed), a .splat or an .spz file
//
//   <Scene>
//     <Splats data={ garden } rotation={ [0, 0, Math.PI] } />      // captures often hang upside down: turn them
//     <Mesh geometry="sphere" position={ [0, 1, 0] } />            // meshes stand in the same space, in front of and behind splats
//   </Scene>
//
// A splat is a centre, three sizes, a turn and a colour with an opacity. Each is drawn as one
// rectangle, shaped by where its ellipsoid lands on the screen, and they are laid over one another
// from the farthest to the nearest. The order depends on where the camera stands, so it is worked
// out again (off the main thread, where the browser allows) whenever the view has changed; until
// the new order arrives the old one is drawn.
//
// A capture's colours change with the angle they are seen from (a shine on a leaf, the sky in a
// window): the terms a file carries for that (spherical harmonics, up to the third degree) are kept
// and used, each splat's colour worked out for where the eye is. `castShadow` lets the splats throw
// a shadow on the scene's meshes, `receiveShadow` lets the sun's shadow fall on them.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, Texture, material } from './gl.js';
import { LIGHTS } from './lit.js';
import { mat4 } from './math.js';
import { node3d, bind, read, callback } from './components.js';
import { inflate } from './vdb.js';

const WIDTH = 1024, SH0 = 0.28209479177387814, SH_ROWS = 2048;
// how many terms a colour has beyond its base, for each degree of detail in its change with the angle
const TERMS = [0, 3, 8, 15];

/**
 * Splats from numbers. count, and for splat i:
 *   position(i) → [x, y, z]   scale(i) → [sx, sy, sz]   rotation(i) → [w, x, y, z]   color(i) → [r, g, b, a] (0…1, as written)
 *   degree (1, 2 or 3) and sh(i, k) → [r, g, b]: how the colour changes with the angle, term k of 3, 8 or 15 (spherical
 *   harmonics beyond the base, as 3D Gaussian Splatting keeps them). None: the colour is the same from everywhere.
 *   shRange = 4: the largest a term can be (they are kept as bytes: a smaller range keeps them finer)
 * → what <Splats data> takes: { count, centers, bounds, degree, … }
 */
export function makeSplats({ count, position, scale, rotation = () => [1, 0, 0, 0], color, degree = 0, sh = null, shRange = 4 }) {
  const height = Math.max(1, Math.ceil(count / WIDTH)), n = WIDTH * height * 4;
  // the terms as bytes, one texel a term, a layer for each term: only when there are some (and the set is not too tall for a texture)
  let deg = sh ? Math.max(0, Math.min(3, Math.floor(degree))) : 0;
  if (deg && height > SH_ROWS) deg = 0;
  // a byte a number: 128 is nothing, 1 and 255 the largest there is
  const terms = TERMS[deg], layer = WIDTH * height, bytes = terms ? new Uint8Array(layer * terms * 4) : null, toByte = 127 / shRange;
  const a = new Float32Array(n), b = new Float32Array(n), c = new Float32Array(n), centers = new Float32Array(count * 3);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let i = 0; i < count; i++) {
    const p = position(i), s = scale(i), q = rotation(i), col = color(i), o = i * 4;
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1, w = q[0] / l, x = q[1] / l, y = q[2] / l, z = q[3] / l;
    // the turn as a matrix, each column stretched by one size: M = R · S, and the shape is M · Mᵀ
    const m = [
      (1 - 2 * (y * y + z * z)) * s[0], (2 * (x * y + w * z)) * s[0], (2 * (x * z - w * y)) * s[0],
      (2 * (x * y - w * z)) * s[1], (1 - 2 * (x * x + z * z)) * s[1], (2 * (y * z + w * x)) * s[1],
      (2 * (x * z + w * y)) * s[2], (2 * (y * z - w * x)) * s[2], (1 - 2 * (x * x + y * y)) * s[2],
    ];
    const cov = (r, k) => m[r] * m[k] + m[3 + r] * m[3 + k] + m[6 + r] * m[6 + k];
    centers[i * 3] = p[0]; centers[i * 3 + 1] = p[1]; centers[i * 3 + 2] = p[2];
    a[o] = p[0]; a[o + 1] = p[1]; a[o + 2] = p[2]; a[o + 3] = cov(2, 2);
    b[o] = cov(0, 0); b[o + 1] = cov(0, 1); b[o + 2] = cov(0, 2); b[o + 3] = cov(1, 1);
    c[o] = cov(1, 2); c[o + 1] = byte(col[0]) + byte(col[1]) * 256; c[o + 2] = byte(col[2]) + byte(col[3] ?? 1) * 256;
    for (let k = 0; k < 3; k++) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k]; }
    for (let k = 0; k < terms; k++) {
      const t = sh(i, k), to = (k * layer + i) * 4;
      bytes[to] = Math.max(1, Math.min(255, Math.round(t[0] * toByte) + 128)); bytes[to + 1] = Math.max(1, Math.min(255, Math.round(t[1] * toByte) + 128)); bytes[to + 2] = Math.max(1, Math.min(255, Math.round(t[2] * toByte) + 128)); bytes[to + 3] = 255;
    }
  }
  const out = { count, centers, bounds: count ? { min, max } : { min: [0, 0, 0], max: [0, 0, 0] }, degree: deg, _width: WIDTH, _height: height, _a: a, _b: b, _c: c };
  if (terms) { out._sh = bytes; out._terms = terms; out._reach = shRange; }
  return out;
}

// what a zipped stream held (gzip: its ten-byte head, perhaps a name, then deflate; its last four bytes say how long it was)
function gunzip(u) {
  let p = 10; const flags = u[3];
  if (flags & 4) p += 2 + (u[p] | (u[p + 1] << 8));
  if (flags & 8) { while (u[p++]); }
  if (flags & 16) { while (u[p++]); }
  if (flags & 2) p += 2;
  const size = (u[u.length - 4] | (u[u.length - 3] << 8) | (u[u.length - 2] << 16) | (u[u.length - 1] << 24)) >>> 0;
  return inflate(u.subarray(p - 2), size);                                      // inflate() steps over two bytes of head: give it the two before the stream
}
// an .spz file (Niantic): every number of a splat in a byte or three, zipped. Versions 2 and 3 are gzip; 4 is zstd streams
// behind a plain head, and needs `unzstd` handed in.
function parseSPZ(u, { max, sh, unzstd }) {
  let head, streams = null;
  if (u[0] === 0x1f && u[1] === 0x8b) head = gunzip(u);
  else {
    if (!unzstd) throw new Error('[clarity-gl] this .spz file is version 4 (zstd): hand the reader in, loadSplats(url, { unzstd }) with `import { unzstd } from \'@clarity-js/gl\'`');
    head = u;
  }
  const v = new DataView(head.buffer, head.byteOffset, head.byteLength);
  if (v.getUint32(0, true) !== 0x5053474e) throw new Error('[clarity-gl] not an .spz file');
  const version = v.getUint32(4, true), points = v.getUint32(8, true), shDegree = head[12], fractional = head[13];
  if (version < 2 || version > 4) throw new Error(`[clarity-gl] .spz version ${version} is not read (2, 3 and 4 are)`);
  const dims = [0, 3, 8, 15, 24][shDegree] ?? 0, rotBytes = version >= 3 ? 4 : 3;
  let pos, alpha, col, scl, rot, shs;
  if (version === 4) {
    const n = head[15], toc = v.getUint32(16, true);
    let at = toc + n * 16;
    streams = [];
    for (let i = 0; i < n; i++) { const packed = Number(v.getBigUint64(toc + i * 16, true)), size = Number(v.getBigUint64(toc + i * 16 + 8, true)); streams.push(size ? unzstd(head.subarray(at, at + packed)) : new Uint8Array(0)); at += packed; }
    [pos, alpha, col, scl, rot, shs] = streams;
  } else {
    let at = 16;
    const take = (bytes) => { const part = head.subarray(at, at + bytes); at += bytes; return part; };
    pos = take(points * 9); alpha = take(points); col = take(points * 3); scl = take(points * 3); rot = take(points * rotBytes); shs = take(points * dims * 3);
  }
  if (!pos || pos.length < points * 9 || rot.length < points * rotBytes) throw new Error('[clarity-gl] this .spz file is cut short');
  const fixed = 1 / (1 << fractional), q = [0, 0, 0, 0], degree = Math.min(sh, shDegree, 3), terms = TERMS[degree];
  const p24 = (i) => { const b = pos[i] | (pos[i + 1] << 8) | (pos[i + 2] << 16); return (b & 0x800000 ? b - 0x1000000 : b) * fixed; };
  return makeSplats({
    count: Math.min(max, points),
    position: (i) => [p24(i * 9), p24(i * 9 + 3), p24(i * 9 + 6)],
    scale: (i) => [Math.exp(scl[i * 3] / 16 - 10), Math.exp(scl[i * 3 + 1] / 16 - 10), Math.exp(scl[i * 3 + 2] / 16 - 10)],
    // kept as x, y, z, w. Version 2: three bytes, w from the rest. Version 3 on: the largest of the four is left out and found again from the other three
    rotation: (i) => {
      if (rotBytes === 3) { const x = rot[i * 3] / 127.5 - 1, y = rot[i * 3 + 1] / 127.5 - 1, z = rot[i * 3 + 2] / 127.5 - 1; return [Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)), x, y, z]; }
      let comp = (rot[i * 4] | (rot[i * 4 + 1] << 8) | (rot[i * 4 + 2] << 16) | (rot[i * 4 + 3] << 24)) >>> 0, sum = 0;
      const largest = comp >>> 30;
      for (let k = 3; k >= 0; k--) { if (k === largest) continue; const mag = comp & 511, neg = (comp >>> 9) & 1; comp >>>= 10; q[k] = Math.SQRT1_2 * mag / 511 * (neg ? -1 : 1); sum += q[k] * q[k]; }
      q[largest] = Math.sqrt(Math.max(0, 1 - sum));
      return [q[3], q[0], q[1], q[2]];
    },
    color: (i) => [0.5 + SH0 * (col[i * 3] / 255 - 0.5) / 0.15, 0.5 + SH0 * (col[i * 3 + 1] / 255 - 0.5) / 0.15, 0.5 + SH0 * (col[i * 3 + 2] / 255 - 0.5) / 0.15, alpha[i] / 255],
    degree, shRange: 1,
    sh: terms && shs && shs.length >= points * dims * 3 ? (i, k) => { const at = (i * dims + k) * 3; return [(shs[at] - 128) / 128, (shs[at + 1] - 128) / 128, (shs[at + 2] - 128) / 128]; } : null,
  });
}
// a packed .ply (PlayCanvas, SuperSplat): splats in runs of 256, each number of a splat as a few bits between the least and
// the most of its run
function parsePackedPLY(view, head, end, { max, sh }) {
  const SIZE = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 };
  const elements = [];
  for (const line of head.split('\n')) {
    const e = /^element (\w+) (\d+)/.exec(line.trim()), p = /^property (\w+) (\w+)/.exec(line.trim());
    if (e) elements.push({ name: e[1], count: +e[2], props: {}, stride: 0, at: 0 });
    else if (p && elements.length) { const el = elements[elements.length - 1]; el.props[p[2]] = el.stride; el.stride += SIZE[p[1]] ?? 4; }
  }
  let at = end;
  for (const el of elements) { el.at = at; at += el.count * el.stride; }
  const chunk = elements.find((e) => e.name === 'chunk'), vertex = elements.find((e) => e.name === 'vertex'), extra = elements.find((e) => e.name === 'sh');
  for (const need of ['packed_position', 'packed_rotation', 'packed_scale', 'packed_color']) if (!vertex || vertex.props[need] === undefined) throw new Error(`[clarity-gl] this packed .ply file has no ${need}`);
  const cf = (c, name) => view.getFloat32(chunk.at + c * chunk.stride + chunk.props[name], true), vu = (i, name) => view.getUint32(vertex.at + i * vertex.stride + vertex.props[name], true);
  const tinted = chunk.props.min_r !== undefined, mixed = (a, b, t) => a * (1 - t) + b * t;
  const three = (i, name, lo, hi) => { const v = vu(i, name), c = i >> 8; return [mixed(cf(c, lo + '_x'), cf(c, hi + '_x'), (v >>> 21) / 2047), mixed(cf(c, lo + '_y'), cf(c, hi + '_y'), ((v >>> 11) & 1023) / 1023), mixed(cf(c, lo + '_z'), cf(c, hi + '_z'), (v & 2047) / 2047)]; };
  const per = extra ? Object.keys(extra.props).length / 3 : 0, degree = Math.min(sh, per >= 15 ? 3 : per >= 8 ? 2 : per >= 3 ? 1 : 0);
  return makeSplats({
    count: Math.min(max, vertex.count),
    position: (i) => three(i, 'packed_position', 'min', 'max'),
    scale: (i) => three(i, 'packed_scale', 'min_scale', 'max_scale').map(Math.exp),
    // the largest of the four is left out (which one: the top two bits) and found again from the other three
    rotation: (i) => {
      const v = vu(i, 'packed_rotation'), a = (((v >>> 20) & 1023) / 1023 - 0.5) * Math.SQRT2, b = (((v >>> 10) & 1023) / 1023 - 0.5) * Math.SQRT2, c = ((v & 1023) / 1023 - 0.5) * Math.SQRT2, m = Math.sqrt(Math.max(0, 1 - (a * a + b * b + c * c)));
      const which = v >>> 30;                                                    // as x, y, z, w: w, x, y or z is the one left out
      const [x, y, z, w] = which === 0 ? [a, b, c, m] : which === 1 ? [m, b, c, a] : which === 2 ? [b, m, c, a] : [b, c, m, a];
      return [w, x, y, z];
    },
    color: (i) => {
      const v = vu(i, 'packed_color'), c = i >> 8, r = (v >>> 24) / 255, g = ((v >>> 16) & 255) / 255, b = ((v >>> 8) & 255) / 255;
      return tinted ? [mixed(cf(c, 'min_r'), cf(c, 'max_r'), r), mixed(cf(c, 'min_g'), cf(c, 'max_g'), g), mixed(cf(c, 'min_b'), cf(c, 'max_b'), b), (v & 255) / 255] : [r, g, b, (v & 255) / 255];
    },
    degree,
    sh: degree ? (i, k) => { const base = extra.at + i * extra.stride; return [view.getUint8(base + k) * (8 / 255) - 4, view.getUint8(base + per + k) * (8 / 255) - 4, view.getUint8(base + 2 * per + k) * (8 / 255) - 4]; } : null,
  });
}

/**
 * A file of splats → what <Splats data> takes. These are read:
 *   .ply    as 3D Gaussian Splatting writes it (binary, little-endian: x y z, f_dc_0…2, opacity, scale_0…2, rot_0…3,
 *           and f_rest_… for the change of colour with the angle)
 *   .ply    packed, as PlayCanvas and SuperSplat write it (`element chunk`, packed_position …): a quarter of the size
 *   .spz    Niantic's: a tenth of the size. Versions 2 and 3 as they are; version 4 with { unzstd } handed in
 *   .splat  32 bytes a splat: position, sizes, colour, turn
 * max: read at most this many (the first ones in the file). sh: how much of the change of colour with the angle to
 * keep, as a degree 0 … 3 (default 3: all the file has; 0: none, which takes less memory).
 * An .spz stands the right way up; a .ply from the trainer usually hangs upside down (turn it: rotation={ [Math.PI, 0, 0] }).
 */
export function parseSplats(bytes, { max = Infinity, sh = 3, unzstd = null } = {}) {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), view = new DataView(u.buffer, u.byteOffset, u.byteLength);
  if ((u[0] === 0x1f && u[1] === 0x8b) || (u[0] === 0x4e && u[1] === 0x47 && u[2] === 0x53 && u[3] === 0x50)) return parseSPZ(u, { max, sh, unzstd });
  if (u[0] === 0x70 && u[1] === 0x6c && u[2] === 0x79) {                // "ply"
    let end = -1;
    for (let i = 0; i < Math.min(u.length - 10, 65536); i++) if (u[i] === 0x65 && String.fromCharCode(...u.subarray(i, i + 11)) === 'end_header\n') { end = i + 11; break; }
    if (end < 0) throw new Error('[clarity-gl] this .ply file has no header');
    const head = String.fromCharCode(...u.subarray(0, end));
    if (!/format binary_little_endian/.test(head)) throw new Error('[clarity-gl] only binary little-endian .ply files are read');
    if (/element chunk \d+/.test(head) && /packed_position/.test(head)) return parsePackedPLY(view, head, end, { max, sh });
    const count = Math.min(max, +(/element vertex (\d+)/.exec(head) || [])[1] || 0), SIZE = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 };
    const at = {}; let stride = 0;
    for (const line of head.split('\n')) {
      const m = /^property (\w+) (\w+)/.exec(line.trim());
      if (!m) continue;
      at[m[2]] = [stride, m[1]]; stride += SIZE[m[1]] ?? 4;
    }
    for (const need of ['x', 'y', 'z', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3', 'opacity', 'f_dc_0', 'f_dc_1', 'f_dc_2']) if (!at[need]) throw new Error(`[clarity-gl] this .ply file is not a set of Gaussian splats: it has no "${need}"`);
    const f = (i, name) => { const [off, type] = at[name], p = end + i * stride + off; return type === 'double' || type === 'float64' ? view.getFloat64(p, true) : view.getFloat32(p, true); };
    // f_rest_…: all of red's terms, then green's, then blue's
    let rest = 0; while (at['f_rest_' + rest]) rest++;
    const per = rest / 3, degree = Math.min(sh, per >= 15 ? 3 : per >= 8 ? 2 : per >= 3 ? 1 : 0);
    return makeSplats({
      count, degree,
      sh: degree ? (i, k) => [f(i, 'f_rest_' + k), f(i, 'f_rest_' + (per + k)), f(i, 'f_rest_' + (2 * per + k))] : null,
      position: (i) => [f(i, 'x'), f(i, 'y'), f(i, 'z')],
      scale: (i) => [Math.exp(f(i, 'scale_0')), Math.exp(f(i, 'scale_1')), Math.exp(f(i, 'scale_2'))],
      rotation: (i) => [f(i, 'rot_0'), f(i, 'rot_1'), f(i, 'rot_2'), f(i, 'rot_3')],
      color: (i) => [0.5 + SH0 * f(i, 'f_dc_0'), 0.5 + SH0 * f(i, 'f_dc_1'), 0.5 + SH0 * f(i, 'f_dc_2'), 1 / (1 + Math.exp(-f(i, 'opacity')))],
    });
  }
  if (u.length < 32 || u.length % 32) throw new Error('[clarity-gl] not a file of splats: neither a .ply nor a .splat (32 bytes a splat)');
  return makeSplats({
    count: Math.min(max, u.length / 32),
    position: (i) => [view.getFloat32(i * 32, true), view.getFloat32(i * 32 + 4, true), view.getFloat32(i * 32 + 8, true)],
    scale: (i) => [view.getFloat32(i * 32 + 12, true), view.getFloat32(i * 32 + 16, true), view.getFloat32(i * 32 + 20, true)],
    color: (i) => [u[i * 32 + 24] / 255, u[i * 32 + 25] / 255, u[i * 32 + 26] / 255, u[i * 32 + 27] / 255],
    rotation: (i) => [(u[i * 32 + 28] - 128) / 128, (u[i * 32 + 29] - 128) / 128, (u[i * 32 + 30] - 128) / 128, (u[i * 32 + 31] - 128) / 128],
  });
}
/** Fetch a file of splats (.ply, plain or packed; .spz; .splat) and read it. options: as parseSplats takes. */
export async function loadSplats(url, options) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`[clarity-gl] ${url}: ${res.status}`);
  return parseSplats(await res.arrayBuffer(), options);
}

/**
 * The order to draw splats in, farthest first, for a view. `row` is the row of the model-view
 * matrix that gives depth: [m2, m6, m10]. → order (indices into the splats), written into `out`.
 * (Kept free of everything outside itself: it is also run in a worker, from its own text.)
 */
export function sortSplats(centers, count, row, out) {
  out = out || new Uint32Array(count);
  if (!count) return out;
  const depth = new Float32Array(count);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < count; i++) { const d = row[0] * centers[i * 3] + row[1] * centers[i * 3 + 1] + row[2] * centers[i * 3 + 2]; depth[i] = d; if (d < lo) lo = d; if (d > hi) hi = d; }
  const B = 65536, k = hi > lo ? (B - 1) / (hi - lo) : 0, counts = new Uint32Array(B + 1);
  for (let i = 0; i < count; i++) counts[((depth[i] - lo) * k | 0) + 1]++;
  for (let i = 1; i <= B; i++) counts[i] += counts[i - 1];
  for (let i = 0; i < count; i++) out[counts[(depth[i] - lo) * k | 0]++] = i;      // what is deepest into the screen (most negative) comes first
  return out;
}

// what a splat's colour is from where the eye stands: its base and, when the capture kept them, the terms for the angle
const SEEN = /* glsl */`
uniform sampler3D tSH; uniform vec4 uSH;             // the terms (a layer each); how many there are, the largest one can be
uniform vec3 uEye;                                   // the eye, in the splats' own space
vec3 shTerm(ivec2 at, int k) { return (texelFetch(tSH, ivec3(at, k), 0).rgb * 255.0 - 128.0) * (uSH.y / 127.0); }
vec3 seen(vec3 base, vec3 centre, ivec2 at) {
  vec3 c = base;
  if (uSH.x > 2.5) {
    vec3 d = normalize(centre - uEye);
    float x = d.x, y = d.y, z = d.z;
    c += 0.4886025119029199 * (-y * shTerm(at, 0) + z * shTerm(at, 1) - x * shTerm(at, 2));
    if (uSH.x > 7.5) {
      float xx = x * x, yy = y * y, zz = z * z, xy = x * y, yz = y * z, xz = x * z;
      c += 1.0925484305920792 * xy * shTerm(at, 3) - 1.0925484305920792 * yz * shTerm(at, 4) + 0.31539156525252005 * (2.0 * zz - xx - yy) * shTerm(at, 5)
         - 1.0925484305920792 * xz * shTerm(at, 6) + 0.5462742152960396 * (xx - yy) * shTerm(at, 7);
      if (uSH.x > 14.5) {
        c += -0.5900435899266435 * y * (3.0 * xx - yy) * shTerm(at, 8) + 2.890611442640554 * xy * z * shTerm(at, 9) - 0.4570457994644658 * y * (4.0 * zz - xx - yy) * shTerm(at, 10)
           + 0.3731763325901154 * z * (2.0 * zz - 3.0 * xx - 3.0 * yy) * shTerm(at, 11) - 0.4570457994644658 * x * (4.0 * zz - xx - yy) * shTerm(at, 12)
           + 1.445305721320277 * z * (xx - yy) * shTerm(at, 13) - 0.5900435899266435 * x * (xx - 3.0 * yy) * shTerm(at, 14);
      }
    }
  }
  return max(c, vec3(0.0));
}`;
const VERT = /* glsl */`
in vec2 position; in float splatIndex;
uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tC;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec2 uViewport; uniform float uSize;
${SEEN}
out vec4 vColor; out vec2 vP; out vec3 vCentre;
void main() {
  int i = int(splatIndex + 0.5); ivec2 at = ivec2(i % ${WIDTH}, i / ${WIDTH});
  vec4 a = texelFetch(tA, at, 0), b = texelFetch(tB, at, 0), c = texelFetch(tC, at, 0);
  mat4 mv = viewMatrix * modelMatrix;
  vec4 eye = mv * vec4(a.xyz, 1.0), clip = projectionMatrix * eye;
  float edge = 1.3 * clip.w;
  vColor = vec4(0.0); vP = vec2(0.0); vCentre = vec3(0.0);
  if (clip.w <= 0.0 || clip.z < -clip.w || abs(clip.x) > edge || abs(clip.y) > edge) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  // the ellipsoid in the camera's space, then flattened onto the screen (in pixels)
  mat3 shape = mat3(b.x, b.y, b.z, b.y, b.w, c.x, b.z, c.x, a.w), w = mat3(mv);
  vec2 focal = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * uViewport * 0.5;
  float z = -eye.z;
  mat3 j = mat3(focal.x / z, 0.0, 0.0, 0.0, focal.y / z, 0.0, focal.x * eye.x / (z * z), focal.y * eye.y / (z * z), 0.0);
  mat3 t = j * w, seenAs = t * shape * transpose(t);
  float xx = seenAs[0][0] + 0.3, xy = seenAs[0][1], yy = seenAs[1][1] + 0.3;
  float mid = 0.5 * (xx + yy), spread = length(vec2(0.5 * (xx - yy), xy));
  float big = mid + spread, small = max(mid - spread, 0.1);
  // which way the long side lies. Of the two ways to write it, the one that cannot come out as nothing: a shape that lies
  // exactly along the screen's axes has no slant (xy is 0), and the other way then has no length to it
  vec2 dir = spread < 1e-6 ? vec2(1.0, 0.0) : normalize(xx > yy ? vec2(big - yy, xy) : vec2(xy, big - xx));
  vec2 major = min(sqrt(2.0 * big), 1024.0) * dir, minor = min(sqrt(2.0 * small), 1024.0) * vec2(dir.y, -dir.x);
  float g = floor(c.y / 256.0), al = floor(c.z / 256.0);
  vColor = vec4(seen(vec3(c.y - g * 256.0, g, c.z - al * 256.0) / 255.0, a.xyz, at), al / 255.0);
  vP = position;
  vCentre = (modelMatrix * vec4(a.xyz, 1.0)).xyz;
  vec2 centre = clip.xy / clip.w;
  gl_Position = vec4(centre + (position.x * major + position.y * minor) * uSize * 2.0 / uViewport, clip.z / clip.w, 1.0);
}`;
const FRAG = (shadowed) => /* glsl */`
in vec4 vColor; in vec2 vP; in vec3 vCentre; out vec4 o;
uniform float uOpacity; uniform vec2 uShade;
${shadowed ? LIGHTS : 'uniform float uScreen;'}
void main() {
  float d = -dot(vP, vP);
  if (d < -4.0) discard;
  float a = exp(d) * vColor.a * uOpacity;
  vec3 c = vColor.rgb;
${shadowed ? '  c *= mix(1.0, sunShadow(vCentre, uSunDir), uShade.x);          // the sun\'s shadow, as dark as `shadow` says: the capture has its own light already' : ''}
  if (uScreen < 0.5) c = pow(c, vec3(2.2));            // a lens wants linear light; straight to the screen the colours go as captured
  o = vec4(c, a);
}`;
// what a shadow pass draws the splats with: each one's shape as the light sees it, where it is solid enough to stop light
const CAST_VERT = /* glsl */`
in vec2 position; in float splatIndex;
uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tC;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uSize;
out float vAlpha; out vec2 vP;
void main() {
  int i = int(splatIndex + 0.5); ivec2 at = ivec2(i % ${WIDTH}, i / ${WIDTH});
  vec4 a = texelFetch(tA, at, 0), b = texelFetch(tB, at, 0), c = texelFetch(tC, at, 0);
  mat4 mv = viewMatrix * modelMatrix;
  vec4 eye = mv * vec4(a.xyz, 1.0), clip = projectionMatrix * eye;
  vAlpha = floor(c.z / 256.0) / 255.0; vP = position;
  if (clip.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  // the ellipsoid as the light sees it, measured in the picture's own halves (no pixels: a shadow map's size is not known here)
  mat3 shape = mat3(b.x, b.y, b.z, b.y, b.w, c.x, b.z, c.x, a.w), w = mat3(mv);
  vec2 f = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  float z = -eye.z, level = step(0.5, projectionMatrix[3][3]);          // a sun sees with no vanishing point, a lamp with one
  mat3 j = level > 0.5 ? mat3(f.x, 0.0, 0.0, 0.0, f.y, 0.0, 0.0, 0.0, 0.0) : mat3(f.x / z, 0.0, 0.0, 0.0, f.y / z, 0.0, f.x * eye.x / (z * z), f.y * eye.y / (z * z), 0.0);
  mat3 t = j * w, seenAs = t * shape * transpose(t);
  float xx = seenAs[0][0], xy = seenAs[0][1], yy = seenAs[1][1];
  float mid = 0.5 * (xx + yy), spread = length(vec2(0.5 * (xx - yy), xy));
  float big = mid + spread, small = max(mid - spread, 1e-9);
  vec2 dir = spread < 1e-12 ? vec2(1.0, 0.0) : normalize(xx > yy ? vec2(big - yy, xy) : vec2(xy, big - xx));
  vec2 major = sqrt(2.0 * big) * dir, minor = sqrt(2.0 * small) * vec2(dir.y, -dir.x);
  gl_Position = vec4(clip.xy / clip.w + (position.x * major + position.y * minor) * uSize, clip.z / clip.w, 1.0);
}`;
const CAST_FRAG = /* glsl */`
in float vAlpha; in vec2 vP; out vec4 o;
uniform float uCut;
void main() { if (exp(-dot(vP, vP)) * vAlpha < uCut) discard; o = vec4(0.0); }`;

/**
 * <Splats data={ garden } position rotation scale opacity={ 1 } size={ 1 } castShadow receiveShadow />
 *
 * data: from loadSplats(), parseSplats() or makeSplats(); may be state (a scene that loads later).
 * opacity fades all of them; size makes every splat larger or smaller on the screen.
 * castShadow: the splats throw a shadow on the scene's meshes (a splat stops the light where it is at least `shadowCut`
 * (0.35) solid). receiveShadow: the sun's shadow falls on them, as dark as `shadow` (0.6) says; a capture has its own
 * light and shade already, so this is for things of the scene that stand in it.
 * Everything a <Group> takes works here too. onSort={ (ms) => … } hears how long each ordering took.
 */
export function Splats(props = {}) {
  return _component(() => {
    const quad = new Float32Array([-2, -2, 2, -2, 2, 2, -2, -2, 2, 2, -2, 2]);
    const geo = new Geometry({ attributes: { position: { data: quad, size: 2 }, splatIndex: { data: new Float32Array(1), size: 1, instanced: true, dynamic: true } }, instances: 0 });
    const mesh = new Node(geo, null);
    mesh.order = 3; mesh.pickable = false;
    const el = node3d('splats', mesh, props);
    const u = { tA: { value: null }, tB: { value: null }, tC: { value: null }, tSH: { value: null }, uSH: { value: [0, 1, 0, 0] }, uOpacity: { value: 1 }, uSize: { value: 1 }, uScreen: { value: 1 }, uShade: { value: [0.6, 0] }, uViewport: () => [1, 1] };
    const cu = { tA: u.tA, tB: u.tB, tC: u.tC, uSize: u.uSize, uCut: { value: 0.35 } };
    let data = null, tex = [], ctx = null, worker = null, busy = false, again = false, started = 0, none = null;
    // the eye in the splats' own space: where the colours that change with the angle are worked out from
    const inverse = mat4.create(), eyeAt = [0, 0, 0];
    u.uEye = () => { if (ctx) { mat4.invert(inverse, mesh.world); mat4.transformPoint(eyeAt, inverse, ctx.camera.position); } return eyeAt; };
    const sorted = [NaN, NaN, NaN], row = [0, 0, 0], mv = mat4.create();
    const take = (order) => {
      if (!data || order.length !== data.count) return;
      const idx = geo.attributes.splatIndex.data;
      for (let i = 0; i < order.length; i++) idx[i] = order[i];
      geo.touch('splatIndex');
      callback(props.onSort)?.(performance.now() - started);
      ctx?.invalidate('splats');
    };
    const sort = () => {
      if (!data || !data.count) return;
      if (busy) { again = true; return; }
      started = performance.now();
      if (worker) { busy = true; worker.postMessage({ row: row.slice() }); }
      else take(sortSplats(data.centers, data.count, row));
    };
    // asked for every time the splats are drawn: the moment to see whether the view has changed since they were put in order
    const look = () => {
      if (!ctx || !data) return;
      mat4.multiply(mv, ctx.camera.view, mesh.world);
      row[0] = mv[2]; row[1] = mv[6]; row[2] = mv[10];
      if (Math.abs(row[0] - sorted[0]) + Math.abs(row[1] - sorted[1]) + Math.abs(row[2] - sorted[2]) > 0.01 || Number.isNaN(sorted[0])) { sorted[0] = row[0]; sorted[1] = row[1]; sorted[2] = row[2]; sort(); }
    };
    u.uViewport = () => { look(); return [ctx ? ctx.canvas.width : 1, ctx ? ctx.canvas.height : 1]; };
    const show = (next) => {
      for (const t of tex) t.dispose();
      tex = []; data = next || null; sorted[0] = NaN;
      worker?.terminate(); worker = null; busy = false;
      none ??= new Texture({ width: 1, height: 1, depth: 1, data: new Uint8Array([128, 128, 128, 255]), format: 'rgba8', filter: 'nearest', wrap: 'clamp' });
      u.tSH.value = none; u.uSH.value = [0, 1, 0, 0];
      if (!data) { geo.instances = 0; u.tA.value = u.tB.value = u.tC.value = null; return; }
      const make = (d) => { const t = new Texture({ width: data._width, height: data._height, data: d, format: 'rgba32f', filter: 'nearest' }); tex.push(t); return t; };
      u.tA.value = make(data._a); u.tB.value = make(data._b); u.tC.value = make(data._c);
      if (data._sh) { const t = new Texture({ width: data._width, height: data._height, depth: data._terms, data: data._sh, format: 'rgba8', filter: 'nearest', wrap: 'clamp' }); tex.push(t); u.tSH.value = t; u.uSH.value = [data._terms, data._reach, 0, 0]; }
      const idx = new Float32Array(Math.max(1, data.count));
      for (let i = 0; i < data.count; i++) idx[i] = i;
      geo.attributes.splatIndex.data = idx; geo.touch('splatIndex'); geo.instances = data.count;
      // a worker of its own for big sets, made from the text of sortSplats (no second file to serve)
      if (data.count > 20000 && typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        try {
          const src = `const sortSplats = ${sortSplats.toString()}; let centers = null, count = 0; onmessage = (e) => { if (e.data.centers) { centers = e.data.centers; count = e.data.count; return; } const order = sortSplats(centers, count, e.data.row); postMessage({ order }, [order.buffer]); };`;
          worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
          worker.onmessage = (e) => { busy = false; take(e.data.order); if (again) { again = false; sort(); } };
          worker.onerror = () => { worker?.terminate(); worker = null; busy = false; sort(); };
          worker.postMessage({ centers: data.centers.slice(), count: data.count });
        } catch { worker = null; }
      }
    };
    bind(el, props.data, (v) => show(v));
    bind(el, props.opacity, (v) => { u.uOpacity.value = Number(v ?? 1); });
    bind(el, props.size, (v) => { u.uSize.value = Number(v ?? 1); });
    bind(el, props.shadow, (v) => { u.uShade.value = [Math.max(0, Math.min(1, Number(v ?? 0.6))), 0]; });
    bind(el, props.shadowCut, (v) => { cu.uCut.value = Number(v ?? 0.35); });
    bind(el, props.castShadow, (v) => { mesh.layers = v ? 3 : 1; });
    el.__glonAttach = (c) => {
      ctx = c;
      const shadowed = !!read(props.receiveShadow);
      // with the sun's shadow on them the splats need the scene's lights; without, only to know whether a lens follows
      if (shadowed) Object.assign(u, { ...c.lights.uniforms, ...u, uScreen: c.lights.uniforms.uScreen }); else u.uScreen = c.lights.uniforms.uScreen;
      mesh.material = material({ vertex: VERT, fragment: FRAG(shadowed), uniforms: u, blend: 'alpha', depthWrite: false, cull: 'none' });
      mesh.material.cast = material({ vertex: CAST_VERT, fragment: CAST_FRAG, uniforms: cu, cull: 'none' });
      mesh.material.cast.depthOnly = true;
    };
    onDispose(() => { for (const t of tex) t.dispose(); none?.dispose(); worker?.terminate(); geo.dispose(); });
    return el;
  }, 'Splats');
}
