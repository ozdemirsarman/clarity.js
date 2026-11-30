/**
 * 0.16 in @clarity-js/gl: the asset step of the build. Models packed and opened again (how much
 * smaller, how far any number has moved), pictures read from PNG and packed the two ways GPUs
 * keep them (decoded again here and compared), the names written for TypeScript, and the plugin
 * as a bundler calls it. That a real GPU reads the packed pictures, and that a real Vite build
 * emits the files, is in tests/e2e.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { makeGLB } from './glb-fixture.js';
import assets, { packModel, readGLB, writeGLB, gatherGLTF, describe, modelTypes, packTexture, encodeBlocks, resize, decodePNG, encodePNG, decodeJPEG, jpegSize } from '../../packages/clarity-gl/assets/index.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// a knot of tube: positions, normals, texture coordinates, 16-bit indices, as a .glb
export function knot(P = 180, Q = 16) {
  const position = [], normal = [], uv = [], index = [];
  const at = (u) => { const a = u * Math.PI * 2; return [(2 + Math.cos(3 * a)) * Math.cos(2 * a), (2 + Math.cos(3 * a)) * Math.sin(2 * a), Math.sin(3 * a)]; };
  for (let i = 0; i <= P; i++) {
    const u = i / P, c = at(u), d = at(u + 1e-3).map((v, k) => v - c[k]), l = Math.hypot(...d), tx = d.map((v) => v / l);
    let n = [tx[1], -tx[0], 0]; const nl = Math.hypot(...n) || 1; n = n.map((v) => v / nl);
    const b = [tx[1] * n[2] - tx[2] * n[1], tx[2] * n[0] - tx[0] * n[2], tx[0] * n[1] - tx[1] * n[0]];
    for (let j = 0; j <= Q; j++) { const a = (j / Q) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), nn = [0, 1, 2].map((k) => n[k] * x + b[k] * y); position.push(c[0] + nn[0] * 0.4, c[1] + nn[1] * 0.4, c[2] + nn[2] * 0.4); normal.push(...nn); uv.push(u * 8, j / Q); }
  }
  for (let i = 0; i < P; i++) for (let j = 0; j < Q; j++) { const a = i * (Q + 1) + j, b = a + Q + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  // the triangles in an order no tool would leave them in: every other one from the far end
  const tris = []; for (let i = 0; i < index.length; i += 3) tris.push(index.slice(i, i + 3));
  const mixed = []; for (let i = 0; i < tris.length; i++) mixed.push(...tris[i % 2 ? tris.length - 1 - (i >> 1) : i >> 1]);
  const f = (a) => new Float32Array(a), parts = [f(position), f(normal), f(uv), new Uint16Array(mixed)];
  let length = 0; const views = parts.map((p) => { const v = { buffer: 0, byteOffset: length, byteLength: p.byteLength }; length += Math.ceil(p.byteLength / 4) * 4; return v; });
  const bin = new Uint8Array(length); parts.forEach((p, i) => bin.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), views[i].byteOffset));
  const mm = (a, n) => [0, 1, 2].slice(0, n).map((c) => [Math.min, Math.max].map((fn) => { let m = a[c]; for (let i = c; i < a.length; i += n) m = fn(m, a[i]); return m; }));
  const pm = mm(position, 3);
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'Knot', mesh: 0 }], meshes: [{ name: 'Tube', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }], materials: [{ name: 'Rubber' }],
    buffers: [{ byteLength: length }], bufferViews: views,
    accessors: [{ bufferView: 0, componentType: 5126, type: 'VEC3', count: position.length / 3, min: pm.map((x) => x[0]), max: pm.map((x) => x[1]) }, { bufferView: 1, componentType: 5126, type: 'VEC3', count: normal.length / 3 }, { bufferView: 2, componentType: 5126, type: 'VEC2', count: uv.length / 2 }, { bufferView: 3, componentType: 5123, type: 'SCALAR', count: mixed.length }] };
  return { glb: writeGLB({ json, bin }), position: f(position), normal: f(normal), uv: f(uv), index: mixed };
}
const read = ({ json, bin }, i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], A = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array, 5121: Uint8Array }[a.componentType], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type]; return new A(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + n * A.BYTES_PER_ELEMENT)); };

t('assets: a model is packed to a fraction of its size and opened again as plain glTF, every number within what a screen shows', async () => {
  const { G } = await glForTests(), k = knot(), { bytes, info } = packModel(k.glb);
  assertEqual(String.fromCharCode(...bytes.subarray(0, 4)), 'CLM1');
  const gz = zlib.gzipSync(k.glb, { level: 9 }).length;
  assert(bytes.length < k.glb.length * 0.2 && bytes.length < gz * 0.5, `a fifth of the file or less, and half of what gzip alone makes of it: ${k.glb.length} → ${bytes.length} (gzip: ${gz})`);
  assertEqual(JSON.stringify({ ...info, bytes: 0 }), JSON.stringify({ nodes: ['Knot'], meshes: ['Tube'], materials: ['Rubber'], clips: [], triangles: k.index.length / 3, vertices: k.position.length / 3, bounds: info.bounds, bytes: 0 }));
  const m = await G.unpackModel(bytes), pos = read(m, 0), nor = read(m, 1), uv = read(m, 2), idx = read(m, 3);
  assertEqual(m.json.extras, undefined, 'what is opened is plain glTF: nothing of the packing is left in it');
  assertEqual(idx.length, k.index.length);
  // the corners were put in another order: every triangle still joins the same three places
  let far = 0, turned = 0, slid = 0;
  for (let i = 0; i < idx.length; i++) {
    const a = idx[i], b = k.index[i];
    far = Math.max(far, Math.hypot(pos[a * 3] - k.position[b * 3], pos[a * 3 + 1] - k.position[b * 3 + 1], pos[a * 3 + 2] - k.position[b * 3 + 2]));
    turned = Math.max(turned, Math.acos(Math.min(1, nor[a * 3] * k.normal[b * 3] + nor[a * 3 + 1] * k.normal[b * 3 + 1] + nor[a * 3 + 2] * k.normal[b * 3 + 2])) * 180 / Math.PI);
    slid = Math.max(slid, Math.abs(uv[a * 2] - k.uv[b * 2]), Math.abs(uv[a * 2 + 1] - k.uv[b * 2 + 1]));
  }
  const size = Math.max(...[0, 1, 2].map((c) => info.bounds.max[c] - info.bounds.min[c]));
  assert(far <= size / 16383 && far > 0, `positions within one step of a 14-bit grid: ${far} of ${size}`);
  assert(turned < 1.5, `normals within a degree and a half: ${turned}`);
  assert(slid <= 8 / 4095, `texture coordinates within one step of a 12-bit grid: ${slid}`);
  let first = 0; for (let i = 0, next = 0; i < idx.length; i++) { if (idx[i] === next) { next++; first++; } else assert(idx[i] < next, 'a corner is named only after the ones before it'); }
  assertEqual(first, k.position.length / 3, 'corners are numbered in the order the triangles first name them');
  // finer grids when asked for; the same file read by the loader as if it were any model
  const fine = await G.unpackModel(packModel(k.glb, { positionBits: 16, uvBits: 16 }).bytes), fp = read(fine, 0), fi = read(fine, 3);
  let finer = 0; for (let i = 0; i < fi.length; i++) finer = Math.max(finer, Math.abs(fp[fi[i] * 3] - k.position[k.index[i] * 3]));
  assert(finer < far / 2, `16 bits are finer than 14: ${finer} < ${far}`);
  const model = await G.loadGLTF(bytes), plain = await G.loadGLTF(k.glb);
  assertEqual(model.scene.children.length, plain.scene.children.length);
  const mesh = (x) => { let found = null; (function walk(n) { if (n.geometry) found = n; n.children.forEach(walk); })(x.scene); return found; };
  assertEqual(mesh(model).geometry.count, mesh(plain).geometry.count, 'loadGLTF() takes the packed bytes as they are');
});

t('assets: a model with bones, clips, a picture inside and every way of storing numbers survives packing: names, turns, weights, the picture byte for byte', async () => {
  const { G } = await glForTests(), fx = makeGLB({ png: encodePNG({ width: 2, height: 2, data: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 128]) }) });
  const { bytes, info } = packModel(fx.glb), m = await G.unpackModel(bytes), src = readGLB(fx.glb);
  assertEqual(info.clips.join(), 'Bend,Hop,Sway'); assertEqual(info.nodes.join(), 'Rig,Bar,Root,Tip,Flag'); assertEqual(info.materials.join(), 'Cloth,Net');
  const picture = (g) => { const v = g.json.bufferViews[g.json.images[0].bufferView]; return Buffer.from(g.bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)).toString('hex'); };
  assertEqual(picture(m), picture(src), 'the picture inside is carried as it is');
  const decodeImage = async () => ({ width: 2, height: 2, data: new Uint8Array(16) });
  const a = await G.loadGLTF(bytes, { decodeImage }), b = await G.loadGLTF(fx.glb, { decodeImage });
  assertEqual(a.clips.map((c) => c.name).join(), b.clips.map((c) => c.name).join());
  const anim = (x) => { const an = G.createAnimator(x); an.play('Bend'); an.update(0.4); x.scene.updateWorld(null); return x.find('Tip').world; };
  const wa = anim(a), wb = anim(b);
  for (let i = 0; i < 16; i++) assert(Math.abs(wa[i] - wb[i]) < 2e-3, `a bone half way through a clip stands where it stood: ${i}: ${wa[i]} / ${wb[i]}`);
  const skinned = (x) => { let g = null; (function walk(n) { if (n.skin) g = n; n.children.forEach(walk); })(x.scene); return g.geometry.attributes; };
  const sa = skinned(a), sb = skinned(b);
  assertEqual([...sa.skinIndex.data].join(), [...sb.skinIndex.data].join(), 'which bones move a corner');
  for (let i = 0; i < sb.skinWeight.data.length; i += 4) { const sum = sa.skinWeight.data[i] + sa.skinWeight.data[i + 1] + sa.skinWeight.data[i + 2] + sa.skinWeight.data[i + 3]; assert(Math.abs(sum - 1) < 1e-6 && Math.abs(sa.skinWeight.data[i] - sb.skinWeight.data[i]) < 0.004, 'weights still add up to one, and are what they were'); }
  let threw = '';
  try { packModel({ json: { asset: {}, extensionsRequired: ['KHR_draco_mesh_compression'] }, bin: new Uint8Array(0) }); } catch (e) { threw = e.message; }
  assert(threw.includes('already compressed with KHR_draco_mesh_compression'), 'a model packed by something else is refused by name: ' + threw);
});

t('assets: the names in a model are written for TypeScript and for the page: a clip that is not in the file does not compile', () => {
  const info = describe(readGLB(makeGLB({}).glb).json, 100, 50), types = modelTypes({ ...info, nodes: [...info.nodes, 'Left Wing'] }, 'ship.glb');
  assert(types.includes("readonly clips: { readonly Bend: \"Bend\"; readonly Hop: \"Hop\"; readonly Sway: \"Sway\" };"), types);
  assert(types.includes('readonly "Left Wing": "Left Wing"') && types.includes('readonly url: string;') && types.includes('export default model;'), 'a name that is not a word is quoted');
  assert(types.startsWith('// Written by @clarity-js/gl/assets from ship.glb.'));
});

// ── pictures ──
export function picture(W, H, alpha) {
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, edge = Math.hypot(x - W / 2, y - H / 2) - W * 0.38;
    data[o] = 128 + 100 * Math.sin(x * 0.09); data[o + 1] = 128 + 100 * Math.cos(y * 0.07 + x * 0.03); data[o + 2] = (x >> 4 ^ y >> 4) & 1 ? 190 : 70;
    data[o + 3] = alpha ? Math.max(0, Math.min(255, 255 - edge * 9)) : 255;
  }
  return { width: W, height: H, data };
}
const STEPS = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]];
const EAC = [[-3, -6, -9, -15, 2, 5, 8, 14], [-3, -7, -10, -13, 2, 6, 9, 12], [-2, -5, -8, -13, 1, 4, 7, 12], [-2, -4, -6, -13, 1, 3, 5, 12], [-3, -6, -8, -12, 2, 5, 7, 11], [-3, -7, -9, -11, 2, 6, 8, 10], [-4, -7, -8, -11, 3, 6, 7, 10], [-3, -5, -8, -11, 2, 4, 7, 10], [-2, -6, -8, -10, 1, 5, 7, 9], [-2, -5, -8, -10, 1, 4, 7, 9], [-2, -4, -8, -10, 1, 3, 7, 9], [-2, -5, -7, -10, 1, 4, 6, 9], [-3, -4, -7, -10, 2, 3, 6, 9], [-1, -2, -3, -10, 0, 1, 2, 9], [-4, -6, -8, -9, 3, 5, 7, 8], [-3, -5, -7, -9, 2, 4, 6, 8]];
const sat = (v) => Math.max(0, Math.min(255, v));
// the blocks read back, by the published layouts, as a GPU reads them
export function decode(bytes, W, H, format) {
  const out = new Uint8Array(W * H * 4).fill(255), size = format === 'bc1' || format === 'etc2' ? 8 : 16, bw = Math.ceil(W / 4);
  const put = (bx, by, x, y, c, v) => { const X = bx * 4 + x, Y = by * 4 + y; if (X < W && Y < H) out[(Y * W + X) * 4 + c] = v; };
  for (let b = 0; b * size < bytes.length; b++) {
    const bx = b % bw, by = Math.floor(b / bw), o = b * size, col = size === 16 ? o + 8 : o;
    if (format.startsWith('bc')) {
      const c0 = bytes[col] | (bytes[col + 1] << 8), c1 = bytes[col + 2] | (bytes[col + 3] << 8), rgb = (c) => [((c >> 11) << 3) | (c >> 13), (((c >> 5) & 63) << 2) | ((c >> 9) & 3), ((c & 31) << 3) | ((c & 31) >> 2)], p0 = rgb(c0), p1 = rgb(c1);
      const pal = [p0, p1, p0.map((v, i) => (2 * v + p1[i] + 1) / 3 | 0), p0.map((v, i) => (v + 2 * p1[i] + 1) / 3 | 0)];
      if (format === 'bc1' && c0 <= c1) { pal[2] = p0.map((v, i) => (v + p1[i]) >> 1); pal[3] = [0, 0, 0]; }
      const bits = (bytes[col + 4] | (bytes[col + 5] << 8) | (bytes[col + 6] << 16) | (bytes[col + 7] << 24)) >>> 0;
      for (let p = 0; p < 16; p++) for (let c = 0; c < 3; c++) put(bx, by, p % 4, p >> 2, c, pal[(bits >>> (p * 2)) & 3][c]);
      if (format === 'bc3') { const a0 = bytes[o], a1 = bytes[o + 1], lo = bytes[o + 2] | (bytes[o + 3] << 8) | (bytes[o + 4] << 16), hi = bytes[o + 5] | (bytes[o + 6] << 8) | (bytes[o + 7] << 16); for (let p = 0; p < 16; p++) { const k = ((p < 8 ? lo >> (p * 3) : hi >> ((p - 8) * 3)) & 7); put(bx, by, p % 4, p >> 2, 3, k === 0 ? a0 : k === 1 ? a1 : a0 > a1 ? ((8 - k) * a0 + (k - 1) * a1) / 7 | 0 : k < 6 ? ((6 - k) * a0 + (k - 1) * a1) / 5 | 0 : k === 6 ? 0 : 255); } }
    } else {
      const hi = ((bytes[col] << 24) | (bytes[col + 1] << 16) | (bytes[col + 2] << 8) | bytes[col + 3]) >>> 0, lo = ((bytes[col + 4] << 24) | (bytes[col + 5] << 16) | (bytes[col + 6] << 8) | bytes[col + 7]) >>> 0;
      const diff = (hi >> 1) & 1, flip = hi & 1, tb = [(hi >> 5) & 7, (hi >> 2) & 7], base = [[], []];
      for (let c = 0; c < 3; c++) {
        const shift = 24 - c * 8;
        if (diff) { const v = (hi >>> (shift + 3)) & 31, d = ((hi >>> shift) & 7) << 29 >> 29, w = v + d; base[0].push((v << 3) | (v >> 2)); base[1].push((w << 3) | (w >> 2)); }
        else { const a = (hi >>> (shift + 4)) & 15, b2 = (hi >>> shift) & 15; base[0].push((a << 4) | a); base[1].push((b2 << 4) | b2); }
      }
      for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const p = x * 4 + y, k = (((lo >>> (16 + p)) & 1) << 1) | ((lo >>> p) & 1), h = (flip ? y : x) >> 1, s = STEPS[tb[h]], m = k === 0 ? s[0] : k === 1 ? s[1] : k === 2 ? -s[0] : -s[1]; for (let c = 0; c < 3; c++) put(bx, by, x, y, c, sat(base[h][c] + m)); }
      if (format === 'etc2a') { const base8 = bytes[o], mult = bytes[o + 1] >> 4, T = EAC[bytes[o + 1] & 15], a = (bytes[o + 2] << 16) | (bytes[o + 3] << 8) | bytes[o + 4], b2 = (bytes[o + 5] << 16) | (bytes[o + 6] << 8) | bytes[o + 7]; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const p = x * 4 + y, k = (p < 8 ? a >> (21 - p * 3) : b2 >> (21 - (p - 8) * 3)) & 7; put(bx, by, x, y, 3, sat(base8 + T[k] * mult)); } }
    }
  }
  return out;
}
const psnr = (a, b, channels = [0, 1, 2]) => { let e = 0, n = 0; for (let i = 0; i < a.length; i += 4) for (const c of channels) { const d = a[i + c] - b[i + c]; e += d * d; n++; } return e ? 10 * Math.log10((255 * 255) / (e / n)) : 99; };

t('assets: a PNG of any kind is read: colours with alpha, a palette with see-through entries, grey, rows saved with every filter', () => {
  const p = picture(40, 24, true), back = decodePNG(encodePNG(p));
  assertEqual(back.width + 'x' + back.height + ' ' + back.alpha, '40x24 true'); assertEqual(Buffer.compare(Buffer.from(back.data), Buffer.from(p.data)), 0, 'RGBA comes back byte for byte');
  // by hand: a file of another kind, each row with the next filter
  const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, body) => { const o = Buffer.alloc(12 + body.length); o.writeUInt32BE(body.length, 0); o.write(type, 4, 'latin1'); Buffer.from(body).copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + body.length)), 8 + body.length); return o; };
  const file = (w, h, depth, kind, rows, extra = []) => { const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = depth; head[9] = kind; return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), ...extra, chunk('IDAT', zlib.deflateSync(Buffer.from(rows.flat()))), chunk('IEND', [])]); };
  // RGB, 3×5, rows filtered None, Sub, Up, Average, Paeth
  const W = 3, rgb = Array.from({ length: 5 }, (_, y) => Array.from({ length: W * 3 }, (_, i) => (y * 37 + i * 53 + 11) & 255)), rows = rgb.map((row, y) => {
    const up = y ? rgb[y - 1] : new Array(W * 3).fill(0), f = y;
    return [f, ...row.map((v, x) => { const a = x >= 3 ? row[x - 3] : 0, b = up[x], c = x >= 3 ? up[x - 3] : 0, pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c), pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c; return (v - pred) & 255; })];
  });
  const got = decodePNG(file(W, 5, 8, 2, rows));
  assertEqual(got.alpha, false); for (let y = 0; y < 5; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) assertEqual(got.data[(y * W + x) * 4 + c], rgb[y][x * 3 + c], `filter ${y}, pixel ${x}`);
  // four colours in two bits a pixel, the second see-through
  const pal = decodePNG(file(4, 1, 2, 3, [[0, 0b00011011]], [chunk('PLTE', [255, 0, 0, 0, 255, 0, 0, 0, 255, 9, 9, 9]), chunk('tRNS', [255, 0])]));
  assertEqual([...pal.data].join(), '255,0,0,255,0,255,0,0,0,0,255,255,9,9,9,255'); assertEqual(pal.alpha, true);
  const grey = decodePNG(file(2, 1, 16, 4, [[0, 200, 7, 64, 0, 10, 0, 255, 255]]));
  assertEqual([...grey.data].join(), '200,200,200,64,10,10,10,255', 'sixteen bits are brought to eight');
  let threw = ''; try { decodePNG(Buffer.from('not a picture at all, not even close to one')); } catch (e) { threw = e.message; }
  assert(threw.includes('not a PNG file'));
});

t('assets: a picture is packed the two ways GPUs keep pictures, smaller copies included, and reads back close to what it was', async () => {
  const { G } = await glForTests(), plain = picture(128, 64, false), clear = picture(64, 64, true);
  for (const [format, img, least] of [['bc1', plain, 33], ['etc2', plain, 30], ['bc3', clear, 33], ['etc2a', clear, 30]]) {
    const got = decode(encodeBlocks(img, format), img.width, img.height, format), colour = psnr(got, img.data);
    assert(colour > least, `${format}: colours come back within ${least} dB: ${colour.toFixed(1)}`);
    if (format === 'bc3' || format === 'etc2a') { const a = psnr(got, img.data, [3]); assert(a > 36, `${format}: alpha within 36 dB: ${a.toFixed(1)}`); }
    // a block of one colour is exact (to what the format can hold), and one of one alpha is exact
    const flat = { width: 4, height: 4, data: new Uint8Array(64).map((_, i) => [248, 128, 64, 77][i % 4]) }, f = decode(encodeBlocks(flat, format), 4, 4, format);
    assert(Math.abs(f[0] - 248) <= 4 && Math.abs(f[1] - 128) <= 4 && Math.abs(f[2] - 64) <= 8, `${format}: a flat block keeps its colour: ${f.slice(0, 4)}`);
    if (format === 'bc3' || format === 'etc2a') assertEqual(f[3], 77, `${format}: and its alpha exactly`);
  }
  const p = packTexture(encodePNG(clear)), q = packTexture(encodePNG(plain), { mipmaps: false });
  assertEqual(JSON.stringify({ ...p.info, bytes: 0 }), '{"width":64,"height":64,"alpha":true,"srgb":true,"levels":7,"bytes":0}');
  assertEqual(p.info.bytes.onGPU * 3 < p.info.bytes.plainOnGPU, true, 'a quarter of the memory on the GPU with alpha');
  assertEqual(q.info.bytes.onGPU * 8, q.info.bytes.plainOnGPU, 'an eighth without');
  const bc = await G.unpackTexture(p.bc), etc = await G.unpackTexture(p.etc), one = await G.unpackTexture(q.bc);
  assertEqual([bc.format, etc.format, one.format, bc.srgb, bc.levels.length, one.levels.length].join(), 'bc3,etc2a,bc1,true,7,1');
  assertEqual(bc.levels.map((l) => l.length).join(), '4096,1024,256,64,16,16,16', 'each smaller copy is whole blocks, down to one');
  assert(psnr(decode(bc.levels[0], 64, 64, 'bc3'), clear.data) > 33 && psnr(decode(etc.levels[1], 32, 32, 'etc2a'), resize(clear, 32, 32).data) > 28, 'what is in the file is the picture, and its half-size copy');
  // a side that is not a whole number of blocks is brought to the next one; a large picture is brought down
  const odd = packTexture({ width: 30, height: 18, data: new Uint8Array(30 * 18 * 4).map((_, i) => (i % 4 === 3 ? 255 : 200)) });
  assertEqual(odd.info.width + 'x' + odd.info.height + ' ' + odd.info.alpha, '32x20 false');
  assertEqual(packTexture(picture(128, 64, false), { maxSize: 32 }).info.width, 32);
  // numbers (a normal map) are averaged as numbers, colours as light
  const two = { width: 2, height: 1, data: Uint8Array.from([0, 0, 0, 255, 255, 255, 255, 255]) };
  assertEqual(resize(two, 1, 1, false).data[0], 128); assertEqual(resize(two, 1, 1, true).data[0], 188);
});

// JPEGs of every kind, each with what libjpeg makes of it (made by tests/runtime/jpeg-fixture.json's own script: Pillow)
const JPEGS = JSON.parse(fs.readFileSync(new URL('./jpeg-fixture.json', import.meta.url), 'utf8'));
const jpegBytes = (name) => new Uint8Array(Buffer.from(JPEGS.pictures[name].jpeg, 'base64'));
// the same file with a note from its camera saying which way up it is (an EXIF block with the one tag)
const turnedJPEG = (bytes, way) => {
  const tiff = Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, way, 0, 0, 0, 0, 0, 0]), body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const head = Buffer.from([0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 255]);
  return new Uint8Array(Buffer.concat([Buffer.from(bytes.subarray(0, 2)), head, body, Buffer.from(bytes.subarray(2))]));
};

t('assets: a JPEG of any kind is read: baseline and progressive, colour kept whole or halved, grey, restart markers, its own tables, and turned the way its camera says', () => {
  for (const [name, f] of Object.entries(JPEGS.pictures)) {
    const bytes = jpegBytes(name), want = zlib.inflateSync(Buffer.from(f.rgb, 'base64')), img = decodeJPEG(bytes), size = jpegSize(bytes);
    assertEqual(img.width + 'x' + img.height + ' ' + size.width + 'x' + size.height + ' ' + img.alpha + ' ' + img.data.length, `${f.width}x${f.height} ${f.width}x${f.height} false ${f.width * f.height * 4}`, name);
    let worst = 0, sum = 0;
    for (let i = 0, j = 0; i < want.length; i += 3, j += 4) for (let k = 0; k < 3; k++) { const e = Math.abs(want[i + k] - img.data[j + k]); if (e > worst) worst = e; sum += e; }
    assert(worst <= 4 && sum / want.length < 0.6 && img.data[3] === 255, `${name}: within a hair of what libjpeg reads (worst ${worst}, mean ${(sum / want.length).toFixed(3)})`);
  }
  // the eight ways a camera can say a picture lies: its size as shown, and its four corners
  const plain = jpegBytes('baseline 4:4:4');
  for (let way = 1; way <= 8; way++) {
    const want = JPEGS.turned[way], bytes = turnedJPEG(plain, way), img = decodeJPEG(bytes), size = jpegSize(bytes);
    assertEqual(img.width + 'x' + img.height + ' ' + size.width + 'x' + size.height, `${want.width}x${want.height} ${want.width}x${want.height}`, 'turned ' + way);
    const at = (x, y) => Array.from(img.data.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 3));
    const corners = [at(2, 2), at(img.width - 3, 2), at(2, img.height - 3), at(img.width - 3, img.height - 3)];
    for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) assert(Math.abs(corners[c][k] - want.corners[c][k]) <= 4, `turned ${way}: corner ${c} is ${corners[c]}, a browser shows ${want.corners[c]}`);
  }
  // what is not a JPEG, or is cut short, says so
  for (const [bad, words] of [[new Uint8Array([1, 2, 3, 4]), /not a JPEG file/], [plain.subarray(0, 700), /ends in the middle|marker/], [new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), /no picture/]]) {
    let said = ''; try { decodeJPEG(bad); } catch (e) { said = e.message; }
    assert(words.test(said), 'a file that cannot be read says why: ' + said);
  }
  // and the packer takes a JPEG as it takes a PNG
  const packed = packTexture(jpegBytes('baseline 4:2:0'));
  assertEqual(packed.info.width + 'x' + packed.info.height + ' ' + packed.info.alpha, '40x24 false');
  assert(packed.bc.length > 100 && packed.etc.length > 100);
});

t('assets: a .gltf with its numbers and its pictures in other files is gathered into one buffer and packs as the .glb does; the plugin reads .gltf and .jpg', async () => {
  const skin = encodePNG(picture(8, 8, false)), glb = makeGLB({ png: skin }).glb, whole = readGLB(glb);
  // the same model as three files: the JSON, the numbers, the picture; and a second picture written into the JSON itself
  const j = JSON.parse(JSON.stringify(whole.json)), imgView = j.bufferViews[j.images[0].bufferView];
  j.buffers = [{ uri: 'ship%20numbers.bin', byteLength: whole.bin.length }];
  j.images = [{ uri: 'skin.png' }, { uri: 'data:image/png;base64,' + Buffer.from(skin).toString('base64') }];
  const text = JSON.stringify(j), read = (uri) => (uri === 'ship numbers.bin' ? whole.bin : uri === 'skin.png' ? skin : null);
  const g = gatherGLTF(text, read);
  assertEqual(g.files.join(), 'ship numbers.bin,skin.png', 'the files it read, by their names (a data: address is not a file)');
  assertEqual(g.json.buffers.length + ' ' + ('uri' in g.json.buffers[0]) + ' ' + g.json.buffers[0].byteLength, '1 false ' + g.bin.length);
  for (const img of g.json.images) {
    const v = g.json.bufferViews[img.bufferView];
    assert(!img.uri && img.mimeType === 'image/png' && Buffer.compare(Buffer.from(g.bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)), Buffer.from(skin)) === 0, 'a picture is carried byte for byte and says what it is');
  }
  assertEqual(Buffer.compare(Buffer.from(g.bin.subarray(0, whole.bin.length)), Buffer.from(whole.bin)), 0, 'the numbers are where they were');
  const a = packModel(g).info, b = packModel(glb).info;
  assertEqual([a.triangles, a.vertices, Object.keys(a.nodes).join(), Object.keys(a.clips).join()].join(' | '), [b.triangles, b.vertices, Object.keys(b.nodes).join(), Object.keys(b.clips).join()].join(' | '), 'packed, it is the model the .glb is');
  let said = ''; try { gatherGLTF(text); } catch (e) { said = e.message; }
  assert(/names other files/.test(said), 'with no way to read the other files it says so: ' + said);

  // the plugin
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-assets-')), gltf = path.join(dir, 'ship.gltf'), jpg = path.join(dir, 'wall.jpg');
  fs.writeFileSync(gltf, text); fs.writeFileSync(path.join(dir, 'ship numbers.bin'), whole.bin); fs.writeFileSync(path.join(dir, 'skin.png'), skin); fs.writeFileSync(jpg, jpegBytes('progressive 4:2:0'));
  try {
    const emitted = [], watched = [], ctx = { emitFile: (f) => { emitted.push(f); return 'ref' + emitted.length; }, addWatchFile: (f) => watched.push(path.basename(f)) };
    const build = assets({ cache: path.join(dir, 'cache') });
    build.configResolved({ command: 'build', root: dir, base: '/', build: { assetsDir: 'assets' } });
    const m = build.load.call(ctx, gltf);
    assert(/^import \{ openPicture \} from '@clarity-js\/gl';\nexport default \{ url: "\/assets\/ship-[0-9a-f]{8}\.clm", packed: true, nodes: \{"Rig":"Rig"/.test(m.code), m.code.slice(0, 160));
    assertEqual(String.fromCharCode(...emitted[0].source.subarray(0, 4)), 'CLM1');
    assert(watched.includes('ship numbers.bin') && watched.includes('skin.png'), 'the files beside it are watched too: ' + watched.join());
    assert(fs.readFileSync(path.join(dir, 'ship.d.gltf.ts'), 'utf8').includes('readonly Hop: "Hop"'), 'its names are written beside it, for a .gltf');
    const tx = build.load.call(ctx, jpg + '?texture');
    assert(/src: "\/assets\/wall-[0-9a-f]{8}\.jpg", bc: "\/assets\/wall\.bc-[0-9a-f]{8}\.ctex", etc: "\/assets\/wall\.etc-[0-9a-f]{8}\.ctex", width: 40, height: 24, alpha: false, srgb: true/.test(tx.code), tx.code);
    const dev = assets({});
    dev.configResolved({ command: 'serve', root: dir, base: '/', build: { assetsDir: 'assets' } });
    assert(dev.load.call(ctx, gltf).code.startsWith('export default { url: "/ship.gltf", packed: false, nodes: {"Rig":"Rig"'), 'while developing the .gltf is fetched as it is, with its files');
    assertEqual(dev.load.call(ctx, jpg + '?texture').code, 'export default {"kind":"texture","src":"/wall.jpg","width":40,"height":24,"alpha":false,"srgb":true};\n');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('assets: the pictures inside a model are taken out and packed for the GPU: colours as colours, numbers as numbers; the page fetches the kind its GPU reads, or the picture itself', async () => {
  const { G } = await glForTests();
  const skin = encodePNG(picture(16, 16, false)), glb = makeGLB({ png: skin }).glb;
  // as it was: the picture stays inside
  const kept = packModel(glb);
  assertEqual(kept.pictures.length, 0);
  // taken out: the file is smaller by about the picture, and says what the picture is
  const out = packModel(glb, { pictures: true });
  assertEqual(out.pictures.map((p) => [p.index, p.mime, p.srgb, Buffer.compare(Buffer.from(p.bytes), Buffer.from(skin))].join()).join(' | '), '0,image/png,true,0', 'the material reads it as colours');
  assert(out.bytes.length < kept.bytes.length, 'the model no longer carries it: ' + out.bytes.length + ' against ' + kept.bytes.length);
  const opened = await G.unpackModel(out.bytes);
  assert(opened.json.images[0].bufferView === undefined && opened.json.images[0].mimeType === 'image/png', 'the place it had is kept, empty');
  // a picture read as numbers (a normal map) is packed as numbers; one read both ways stays inside
  const whole = readGLB(glb);
  const normals = JSON.parse(JSON.stringify(whole.json)); normals.materials[0].normalTexture = normals.materials[0].pbrMetallicRoughness.baseColorTexture; delete normals.materials[0].pbrMetallicRoughness.baseColorTexture;
  assertEqual(packModel({ json: normals, bin: whole.bin }, { pictures: true }).pictures.map((p) => p.srgb).join(), 'false');
  const both = JSON.parse(JSON.stringify(whole.json)); both.materials[0].normalTexture = both.materials[0].pbrMetallicRoughness.baseColorTexture;
  assertEqual(packModel({ json: both, bin: whole.bin }, { pictures: true }).pictures.length, 0, 'colours to one material and numbers to another: it stays as it is');

  // the plugin writes the picture three times beside the model and says where
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-assets-')), file = path.join(dir, 'ship.glb');
  fs.writeFileSync(file, glb);
  try {
    const emitted = [], ctx = { emitFile: (f) => { emitted.push(f); return 'ref' + emitted.length; } };
    const build = assets({ cache: path.join(dir, 'cache'), types: false });
    build.configResolved({ command: 'build', root: dir, base: '/', build: { assetsDir: 'assets' } });
    const code = build.load.call(ctx, file).code;
    assert(/pictures: \[\{ src: "\/assets\/ship\.[\w-]+-[0-9a-f]{8}\.png", bc: "\/assets\/ship\.[\w-]+\.bc-[0-9a-f]{8}\.ctex", etc: "\/assets\/ship\.[\w-]+\.etc-[0-9a-f]{8}\.ctex", width: 16, height: 16, alpha: false, srgb: true \}\], openPicture \};\n$/.test(code) && code.startsWith("import { openPicture } from '@clarity-js/gl';\n"), 'the module says where the kinds are, and brings what opens them: ' + code.slice(-260));
    assertEqual(emitted.map((f) => f.fileName.replace(/-[0-9a-f]{8}/, '').replace(/^assets\/ship\.?/, '').replace(/^[\w-]+\./, '')).sort().join(), 'bc.ctex,clm,etc.ctex,png');
    const alone = assets({ cache: path.join(dir, 'cache'), types: false, textures: false });
    alone.configResolved({ command: 'build', root: dir, base: '/', build: { assetsDir: 'assets' } });
    assert(!alone.load.call(ctx, file).code.includes('pictures:'), 'with textures off the picture stays in the model');

    // the page: what the module gives goes to loadGLTF, which fetches the model and, of its picture, one kind
    const files = Object.fromEntries(emitted.map((f) => ['/' + f.fileName, f.source])), asset = new Function('openPicture', 'return ' + code.replace(/^import[^\n]*\n/, '').replace(/^export default /, '').replace(/;\n$/, ''))(G.openPicture);
    const fetched = [], get = async (url) => { fetched.push(url.replace(/-[0-9a-f]{8}/, '').replace(/^\/assets\/ship\.?/, '').replace(/^[\w-]+\./, '')); const b = files[url]; return { ok: !!b, status: b ? 200 : 404, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), blob: async () => ({ size: b.length }) }; };
    const map = (model) => { let t = null; (function walk(n) { const u = n.material && n.material.uniforms; if (u && u.tMap && u.tMap.value) t = u.tMap.value; for (const c of n.children) walk(c); })(model.scene); return t; };
    const decodeImage = async () => ({ width: 16, height: 16, data: new Uint8Array(16 * 16 * 4).fill(200) });
    const onBC = await G.loadGLTF(asset, { fetch: get, decodeImage, renderer: { compressed: { bc: true, etc: true } } });
    assertEqual(fetched.join(), 'clm,bc.ctex', 'a GPU that reads BC is sent that kind, and nothing else of the picture');
    const t1 = map(onBC);
    assert(t1 && t1.width === 16 && Array.isArray(t1.data) && t1.data.length > 1 && /^bc/.test(t1.format) && t1.srgb === true, 'the material has the packed picture, with its smaller copies: ' + (t1 && t1.format));
    fetched.length = 0;
    const onETC = await G.loadGLTF(asset, { fetch: get, decodeImage, renderer: { compressed: { bc: false, etc: true } } });
    assertEqual(fetched.join() + ' ' + /^etc/.test(map(onETC).format), 'clm,etc.ctex true');
    fetched.length = 0;
    const plain = await G.loadGLTF(asset, { fetch: get, decodeImage, renderer: { compressed: { bc: false, etc: false } } });
    assertEqual(fetched.join() + ' ' + map(plain).format, 'clm,png srgb8', 'a GPU that reads neither is sent the picture itself');
    // an object that says where the pictures are and brings nothing to open them: the picture itself, whatever the GPU reads
    fetched.length = 0;
    const bare = await G.loadGLTF({ ...asset, openPicture: undefined }, { fetch: get, decodeImage, renderer: { compressed: { bc: true, etc: true } } });
    assertEqual(fetched.join() + ' ' + map(bare).format, 'clm,png srgb8');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

t('assets: the build plugin: packed files and names in a build, the files as they are while developing, the kept copy the second time', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-assets-')), glb = path.join(dir, 'ship.glb'), png = path.join(dir, 'wall.png');
  fs.writeFileSync(glb, makeGLB({}).glb); fs.writeFileSync(png, encodePNG(picture(16, 16, false)));
  try {
    const emitted = [], ctx = { emitFile: (f) => { emitted.push(f); return 'ref' + emitted.length; }, addWatchFile() {} };
    // a build under Vite: files with their own names in the assets folder, addresses from the base
    const build = assets({ cache: path.join(dir, 'cache') });
    build.configResolved({ command: 'build', root: dir, base: '/app/', build: { assetsDir: 'assets' } });
    const m = build.load.call(ctx, glb);
    assert(/^export default \{ url: "\/app\/assets\/ship-[0-9a-f]{8}\.clm", packed: true, nodes: \{"Rig":"Rig"/.test(m.code), m.code.slice(0, 120));
    assert(m.code.includes('clips: {"Bend":"Bend","Hop":"Hop","Sway":"Sway"}'));
    assertEqual(emitted.length, 1); assertEqual(String.fromCharCode(...emitted[0].source.subarray(0, 4)), 'CLM1'); assert(emitted[0].fileName.startsWith('assets/ship-'));
    assert(fs.readFileSync(path.join(dir, 'ship.d.glb.ts'), 'utf8').includes('readonly Hop: "Hop"'), 'the names are written beside the model');
    const tx = build.load.call(ctx, png + '?texture');
    assert(/src: "\/app\/assets\/wall-[0-9a-f]{8}\.png", bc: "\/app\/assets\/wall\.bc-[0-9a-f]{8}\.ctex", etc: "\/app\/assets\/wall\.etc-[0-9a-f]{8}\.ctex", width: 16, height: 16, alpha: false, srgb: true/.test(tx.code), tx.code);
    assertEqual(emitted.length, 4);
    assertEqual(build.load.call(ctx, png), null, 'a picture imported plainly is left to the bundler'); assertEqual(build.load.call(ctx, glb + '?url'), null, 'and so is a model asked for as an address');
    assert(build.load.call(ctx, png + '?texture&linear').code.includes('srgb: false'));
    assertEqual(fs.readdirSync(path.join(dir, 'cache')).length, 6, 'packed pictures are kept: two files and their facts, for each way of packing');
    const again = build.load.call(ctx, png + '?texture'); assertEqual(again.code, tx.code, 'and the kept copy gives the same module');
    // while developing: nothing packed, the same names
    const dev = assets({});
    dev.configResolved({ command: 'serve', root: dir, base: '/', build: { assetsDir: 'assets' } });
    const before = emitted.length, d = dev.load.call(ctx, glb), dt = dev.load.call(ctx, png + '?texture');
    assert(d.code.startsWith('export default { url: "/ship.glb", packed: false, nodes: {"Rig":"Rig"'), d.code.slice(0, 80)); assertEqual(emitted.length, before);
    assertEqual(dt.code, 'export default {"kind":"texture","src":"/wall.png","width":16,"height":16,"alpha":false,"srgb":true};\n');
    // under Rollup alone: the bundler says where the file went
    const roll = assets({ cache: path.join(dir, 'cache') }), r = roll.load.call(ctx, glb);
    assert(/^export default \{ url: import\.meta\.ROLLUP_FILE_URL_ref\d+, packed: true/.test(r.code), r.code.slice(0, 80));
    assertEqual(emitted[emitted.length - 1].name, 'ship.clm');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
