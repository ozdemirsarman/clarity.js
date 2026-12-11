/**
 * 1.17 in @clarity-js/gl: more for Gaussian splats. The change of a splat's colour with the angle (the
 * terms a capture keeps beyond the base colour), packed files (the packed .ply of PlayCanvas and
 * SuperSplat, Niantic's .spz in its versions 2, 3 and 4), and shadows: thrown on the scene's meshes and
 * taken from the sun. The files are written here, to the layouts their makers publish, and read back.
 * No GPU is needed for any of it; the same on a real GPU is in tests/e2e.
 */

import zlib from 'node:zlib';
import { assert, assertEqual, withNodeZstd } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;
const said = (fn) => { try { fn(); } catch (e) { return e.message; } return ''; };
const SH0 = 0.28209479177387814;
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// splats of chance: where, how large, turned how, what colour, and the terms of the colour's change with the angle
function someSplats(count, seed, terms = 15) {
  const rnd = dice(seed), out = [];
  for (let i = 0; i < count; i++) {
    const q = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], l = Math.hypot(...q);
    out.push({
      p: [rnd() * 20 - 10, rnd() * 8 - 2, rnd() * 20 - 10], s: [0.05 + rnd() * 0.5, 0.05 + rnd() * 0.5, 0.05 + rnd() * 0.5], q: q.map((v) => v / l),      // w, x, y, z
      c: [0.1 + rnd() * 0.8, 0.1 + rnd() * 0.8, 0.1 + rnd() * 0.8, 0.05 + rnd() * 0.9],
      sh: Array.from({ length: terms }, () => [rnd() * 1.6 - 0.8, rnd() * 1.6 - 0.8, rnd() * 1.6 - 0.8]),
    });
  }
  return out;
}
const covOf = (d, i) => [d._b[i * 4], d._b[i * 4 + 1], d._b[i * 4 + 2], d._b[i * 4 + 3], d._c[i * 4], d._a[i * 4 + 3]];      // xx xy xz yy yz zz
const colourOf = (d, i) => { const g = Math.floor(d._c[i * 4 + 1] / 256), a = Math.floor(d._c[i * 4 + 2] / 256); return [d._c[i * 4 + 1] - g * 256, g, d._c[i * 4 + 2] - a * 256, a]; };
const termOf = (d, i, k) => { const at = (k * d._width * d._height + i) * 4; return [0, 1, 2].map((c) => (d._sh[at + c] - 128) / 127 * d._reach); };
// the shape a splat's sizes and turn make, worked out the long way: R · S · S · Rᵀ
function shapeOf(sp) {
  const [w, x, y, z] = sp.q, R = [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  const cov = (r, k) => R[r][0] * R[k][0] * sp.s[0] ** 2 + R[r][1] * R[k][1] * sp.s[1] ** 2 + R[r][2] * R[k][2] * sp.s[2] ** 2;
  return [cov(0, 0), cov(0, 1), cov(0, 2), cov(1, 1), cov(1, 2), cov(2, 2)];
}
const text = (s) => Uint8Array.from(s, (ch) => ch.charCodeAt(0));
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };

// a plain .ply as 3D Gaussian Splatting writes it, with the terms for the angle: all of red's, then green's, then blue's
function plainPLY(list, terms) {
  const props = ['x', 'y', 'z', 'f_dc_0', 'f_dc_1', 'f_dc_2', ...Array.from({ length: terms * 3 }, (_, k) => 'f_rest_' + k), 'opacity', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3'];
  const head = text('ply\nformat binary_little_endian 1.0\nelement vertex ' + list.length + '\n' + props.map((p) => 'property float ' + p + '\n').join('') + 'end_header\n');
  const body = new Uint8Array(list.length * props.length * 4), v = new DataView(body.buffer);
  list.forEach((sp, i) => {
    const row = { x: sp.p[0], y: sp.p[1], z: sp.p[2], f_dc_0: (sp.c[0] - 0.5) / SH0, f_dc_1: (sp.c[1] - 0.5) / SH0, f_dc_2: (sp.c[2] - 0.5) / SH0, opacity: Math.log(sp.c[3] / (1 - sp.c[3])), scale_0: Math.log(sp.s[0]), scale_1: Math.log(sp.s[1]), scale_2: Math.log(sp.s[2]), rot_0: sp.q[0], rot_1: sp.q[1], rot_2: sp.q[2], rot_3: sp.q[3] };
    for (let ch = 0; ch < 3; ch++) for (let k = 0; k < terms; k++) row['f_rest_' + (ch * terms + k)] = sp.sh[k][ch];
    props.forEach((p, k) => v.setFloat32((i * props.length + k) * 4, row[p], true));
  });
  return join(head, body);
}
// a packed .ply, as PlayCanvas writes it: runs of 256 splats, each number as a few bits between the least and the most of its run
function packedPLY(list, { terms = 0, tinted = true } = {}) {
  const chunks = Math.ceil(list.length / 256), cprops = ['min_x', 'min_y', 'min_z', 'max_x', 'max_y', 'max_z', 'min_scale_x', 'min_scale_y', 'min_scale_z', 'max_scale_x', 'max_scale_y', 'max_scale_z', ...(tinted ? ['min_r', 'min_g', 'min_b', 'max_r', 'max_g', 'max_b'] : [])];
  const head = text('ply\nformat binary_little_endian 1.0\nelement chunk ' + chunks + '\n' + cprops.map((p) => 'property float ' + p + '\n').join('') + 'element vertex ' + list.length + '\nproperty uint packed_position\nproperty uint packed_rotation\nproperty uint packed_scale\nproperty uint packed_color\n'
    + (terms ? 'element sh ' + list.length + '\n' + Array.from({ length: terms * 3 }, (_, k) => 'property uchar f_rest_' + k + '\n').join('') : '') + 'end_header\n');
  const cb = new Uint8Array(chunks * cprops.length * 4), cv = new DataView(cb.buffer), vb = new Uint8Array(list.length * 16), vv = new DataView(vb.buffer), sb = new Uint8Array(terms ? list.length * terms * 3 : 0);
  const unit = (v, lo, hi, bits) => Math.round((hi > lo ? (v - lo) / (hi - lo) : 0) * ((1 << bits) - 1));
  for (let c = 0; c < chunks; c++) {
    const run = list.slice(c * 256, c * 256 + 256), lo = (f) => Math.min(...run.map(f)), hi = (f) => Math.max(...run.map(f));
    const range = [0, 1, 2].map((k) => [lo((s) => s.p[k]), hi((s) => s.p[k])]), sizes = [0, 1, 2].map((k) => [lo((s) => Math.log(s.s[k])), hi((s) => Math.log(s.s[k]))]), tint = [0, 1, 2].map((k) => [lo((s) => s.c[k]), hi((s) => s.c[k])]);
    const row = [...range.map((r) => r[0]), ...range.map((r) => r[1]), ...sizes.map((r) => r[0]), ...sizes.map((r) => r[1]), ...(tinted ? [...tint.map((r) => r[0]), ...tint.map((r) => r[1])] : [])];
    row.forEach((v, k) => cv.setFloat32((c * cprops.length + k) * 4, v, true));
    run.forEach((sp, j) => {
      const i = c * 256 + j;
      vv.setUint32(i * 16, ((unit(sp.p[0], ...range[0], 11) << 21) | (unit(sp.p[1], ...range[1], 10) << 11) | unit(sp.p[2], ...range[2], 11)) >>> 0, true);
      // the turn as x, y, z, w with the largest left out: 0 means w was, 1 x, 2 y, 3 z
      let [w, x, y, z] = sp.q; const four = [w, x, y, z], big = four.reduce((b, v, k) => (Math.abs(v) > Math.abs(four[b]) ? k : b), 0);
      if (four[big] < 0) { w = -w; x = -x; y = -y; z = -z; }
      const rest = big === 0 ? [x, y, z] : big === 1 ? [w, y, z] : big === 2 ? [w, x, z] : [w, x, y], ten = (v) => Math.round((v / Math.SQRT2 + 0.5) * 1023);
      vv.setUint32(i * 16 + 4, ((big << 30) | (ten(rest[0]) << 20) | (ten(rest[1]) << 10) | ten(rest[2])) >>> 0, true);
      vv.setUint32(i * 16 + 8, ((unit(Math.log(sp.s[0]), ...sizes[0], 11) << 21) | (unit(Math.log(sp.s[1]), ...sizes[1], 10) << 11) | unit(Math.log(sp.s[2]), ...sizes[2], 11)) >>> 0, true);
      const col = tinted ? [0, 1, 2].map((k) => unit(sp.c[k], ...tint[k], 8)) : [0, 1, 2].map((k) => Math.round(sp.c[k] * 255));
      vv.setUint32(i * 16 + 12, ((col[0] << 24) | (col[1] << 16) | (col[2] << 8) | Math.round(sp.c[3] * 255)) >>> 0, true);
      for (let ch = 0; ch < 3; ch++) for (let k = 0; k < terms; k++) sb[i * terms * 3 + ch * terms + k] = Math.round((sp.sh[k][ch] + 4) * 255 / 8);
    });
  }
  return join(head, cb, vb, sb);
}
// an .spz file: every number of a splat in a byte or three. Versions 2 and 3 are one gzip stream; 4 is a plain head and zstd streams
function spz(list, { version = 3, degree = 0 } = {}) {
  const n = list.length, terms = [0, 3, 8, 15][degree], pos = new Uint8Array(n * 9), alpha = new Uint8Array(n), col = new Uint8Array(n * 3), scl = new Uint8Array(n * 3), rot = new Uint8Array(n * (version >= 3 ? 4 : 3)), sh = new Uint8Array(n * terms * 3);
  list.forEach((sp, i) => {
    for (let k = 0; k < 3; k++) { const f = Math.round(sp.p[k] * 4096) & 0xffffff; pos[i * 9 + k * 3] = f & 255; pos[i * 9 + k * 3 + 1] = (f >> 8) & 255; pos[i * 9 + k * 3 + 2] = (f >> 16) & 255; }
    alpha[i] = Math.round(sp.c[3] * 255);
    for (let k = 0; k < 3; k++) { col[i * 3 + k] = Math.max(0, Math.min(255, Math.round((sp.c[k] - 0.5) / SH0 * 0.15 * 255 + 127.5))); scl[i * 3 + k] = Math.round((Math.log(sp.s[k]) + 10) * 16); }
    let [w, x, y, z] = sp.q;
    if (version < 3) { if (w < 0) { x = -x; y = -y; z = -z; } rot[i * 3] = Math.round(x * 127.5 + 127.5); rot[i * 3 + 1] = Math.round(y * 127.5 + 127.5); rot[i * 3 + 2] = Math.round(z * 127.5 + 127.5); }
    else {
      const q = [x, y, z, w], big = q.reduce((b, v, k) => (Math.abs(v) > Math.abs(q[b]) ? k : b), 0), negate = q[big] < 0;
      let comp = big;
      for (let k = 0; k < 4; k++) if (k !== big) comp = (comp * 1024) + ((((q[k] < 0) !== negate) ? 512 : 0) | Math.round(511 * Math.abs(q[k]) / Math.SQRT1_2));
      rot[i * 4] = comp & 255; rot[i * 4 + 1] = (comp >>> 8) & 255; rot[i * 4 + 2] = (comp >>> 16) & 255; rot[i * 4 + 3] = (comp >>> 24) & 255;
    }
    for (let k = 0; k < terms; k++) for (let ch = 0; ch < 3; ch++) sh[(i * terms + k) * 3 + ch] = Math.max(0, Math.min(255, Math.round(sp.sh[k][ch] * 128) + 128));
  });
  if (version < 4) {
    const head = new Uint8Array(16), v = new DataView(head.buffer);
    v.setUint32(0, 0x5053474e, true); v.setUint32(4, version, true); v.setUint32(8, n, true); head[12] = degree; head[13] = 12;
    return new Uint8Array(zlib.gzipSync(join(head, pos, alpha, col, scl, rot, sh)));
  }
  const streams = [pos, alpha, col, scl, rot, ...(terms ? [sh] : [])], packed = streams.map((s) => new Uint8Array(zlib.zstdCompressSync(s)));
  const head = new Uint8Array(32 + streams.length * 16), v = new DataView(head.buffer);
  v.setUint32(0, 0x5053474e, true); v.setUint32(4, 4, true); v.setUint32(8, n, true); head[12] = degree; head[13] = 12; head[15] = streams.length; v.setUint32(16, 32, true);
  streams.forEach((s, i) => { v.setBigUint64(32 + i * 16, BigInt(packed[i].length), true); v.setBigUint64(32 + i * 16 + 8, BigInt(s.length), true); });
  return join(head, ...packed);
}
// are these the splats that were written? each number within what its packing can keep
function same(d, list, { place = 1e-3, shape = 0.03, colour = 2, term = 0, terms = 0, what = '' } = {}) {
  assertEqual(d.count, list.length, what + ': how many');
  let worst = { place: 0, shape: 0, colour: 0, term: 0 };
  list.forEach((sp, i) => {
    for (let k = 0; k < 3; k++) worst.place = Math.max(worst.place, Math.abs(d.centers[i * 3 + k] - sp.p[k]));
    const got = covOf(d, i), want = shapeOf(sp), size = Math.max(...sp.s) ** 2;
    for (let k = 0; k < 6; k++) worst.shape = Math.max(worst.shape, Math.abs(got[k] - want[k]) / size);
    const c = colourOf(d, i);
    for (let k = 0; k < 4; k++) worst.colour = Math.max(worst.colour, Math.abs(c[k] - sp.c[k] * 255));
    for (let k = 0; k < terms; k++) { const tk = termOf(d, i, k); for (let ch = 0; ch < 3; ch++) worst.term = Math.max(worst.term, Math.abs(tk[ch] - sp.sh[k][ch])); }
  });
  assert(worst.place <= place, what + ': places, to ' + worst.place.toFixed(5));
  assert(worst.shape <= shape, what + ': shapes (sizes and turn), to ' + worst.shape.toFixed(4) + ' of the largest size squared');
  assert(worst.colour <= colour, what + ': colour and opacity, to ' + worst.colour.toFixed(2) + ' of 255');
  if (terms) assert(worst.term <= term, what + ': the terms for the angle, to ' + worst.term.toFixed(4));
}

t('SPL3: a .ply with the terms for the angle: three, eight or fifteen a splat are kept as bytes, a layer of a texture each; `sh` keeps fewer, or none', async () => {
  const { G } = await glForTests();
  const list = someSplats(40, 7);
  for (const [terms, degree] of [[15, 3], [8, 2], [3, 1]]) {
    const d = G.parseSplats(plainPLY(list, terms));
    assertEqual([d.degree, d._terms, d._reach, d._sh.length].join(), [degree, terms, 4, 1024 * 1 * terms * 4].join(), terms + ' terms: degree ' + degree);
    same(d, list, { terms, term: 4 / 127 / 2 + 1e-6, colour: 1, shape: 1e-3, what: 'a .ply of degree ' + degree });
  }
  const full = G.parseSplats(plainPLY(list, 15));
  // a term is a byte: 128 is nothing; the first term of the first splat is in the first layer, the last term in the last
  const t0 = termOf(full, 0, 0), t14 = termOf(full, 39, 14);
  assert(near(t0[0], list[0].sh[0][0], 0.02) && near(t14[2], list[39].sh[14][2], 0.02));
  assertEqual(full._sh[(14 * 1024 + 500) * 4], 0, 'beyond the splats there are no terms');
  // keep fewer: the first three only; or none
  const one = G.parseSplats(plainPLY(list, 15), { sh: 1 }), none = G.parseSplats(plainPLY(list, 15), { sh: 0 });
  assertEqual([one.degree, one._terms, one._sh.length, none.degree, none._sh].join(), '1,3,' + 1024 * 3 * 4 + ',0,');
  assert(near(termOf(one, 5, 2)[1], list[5].sh[2][1], 0.02), 'the three that are kept are the first three');
  same(none, list, { colour: 1, shape: 1e-3, what: 'without the terms the splats are the same' });
  assertEqual(G.parseSplats(plainPLY(list, 0)).degree, 0, 'a file with none has none');
  // a term too large to keep is cut at the range, not wrapped round
  const wild = G.makeSplats({ count: 1, position: () => [0, 0, 0], scale: () => [1, 1, 1], color: () => [0.5, 0.5, 0.5, 1], degree: 1, sh: (i, k) => [k === 0 ? 99 : 0, -99, 0.5], shRange: 2 });
  assertEqual(termOf(wild, 0, 0).map((v) => +v.toFixed(3)).join(), '2,-2,0.504');
  // from numbers: no terms unless asked
  assertEqual(G.makeSplats({ count: 2, position: () => [0, 0, 0], scale: () => [1, 1, 1], color: () => [1, 1, 1, 1] }).degree, 0);
});

t('SPL4: a packed .ply (PlayCanvas, SuperSplat) gives the splats that were packed: places, sizes and turns from their runs\' least and most, colours with and without a range of their own, the terms for the angle', async () => {
  const { G } = await glForTests();
  const list = someSplats(600, 11);                    // three runs of 256, the last not full
  const packed = packedPLY(list, { terms: 15 }), plain = plainPLY(list, 15);
  assert(packed.length < plain.length * 0.3, 'packed: ' + packed.length + ' bytes for ' + plain.length);
  const d = G.parseSplats(packed);
  assertEqual([d.degree, d._terms, d._reach].join(), '3,15,4');
  // 11 bits of a run's range for a place (20 wide: a hundredth), 8 bits for a colour, a byte in ±4 for a term
  same(d, list, { place: 20 / 1023, shape: 0.02, colour: 1.5, terms: 15, term: 8 / 255 / 2 + 4 / 127 / 2 + 1e-6, what: 'a packed .ply' });
  assert(near(d.centers[300 * 3], list[300].p[0], 0.02) && near(d.centers[599 * 3 + 2], list[599].p[2], 0.02), 'splats of the second and the third run are measured by their own run');
  // the four turns of a splat whose largest part is w, x, y or z all come back
  const turns = [[0.9, 0.1, 0.3, 0.3], [0.1, -0.9, 0.3, 0.3], [0.2, 0.2, 0.9, -0.3], [-0.2, 0.3, 0.1, 0.9]].map((q) => { const l = Math.hypot(...q); return { ...list[0], q: q.map((v) => v / l), s: [1, 0.3, 0.1] }; });
  same(G.parseSplats(packedPLY(turns)), turns, { place: 1e-3, shape: 0.01, colour: 1.5, what: 'each of the four ways a turn is packed' });
  // an older file with no range for colours: they are the bytes as they are; fewer terms; `sh` and `max`
  same(G.parseSplats(packedPLY(list, { tinted: false })), list, { place: 20 / 1023, shape: 0.02, colour: 1, what: 'colours without a range' });
  const two = G.parseSplats(packedPLY(list, { terms: 8 }));
  assertEqual(two.degree + ',' + two._terms, '2,8'); assert(near(termOf(two, 7, 7)[2], list[7].sh[7][2], 0.035));
  assertEqual(G.parseSplats(packed, { sh: 1 })._terms, 3); assertEqual(G.parseSplats(packed, { sh: 0 }).degree, 0);
  assertEqual(G.parseSplats(packed, { max: 100 }).count, 100);
  assertEqual(G.parseSplats(packedPLY(list)).degree, 0, 'a packed file with no terms has none');
});

t('SPL5: an .spz file gives the splats that were packed: version 2 (three bytes a turn), version 3 (the largest part of the turn left out), version 4 (zstd streams, with the reader handed in)', withNodeZstd(async () => {
  const { G } = await glForTests();
  const list = someSplats(300, 23).map((sp) => ({ ...sp, s: sp.s.map((v) => Math.exp(Math.round((Math.log(v) + 10) * 16) / 16 - 10)) }));      // sizes an .spz can keep exactly
  const plain = plainPLY(list, 15);
  for (const version of [2, 3, 4]) {
    const file = spz(list, { version, degree: 3 });
    assert(file.length < plain.length * 0.4, 'version ' + version + ': ' + file.length + ' bytes for ' + plain.length);
    const d = G.parseSplats(file, { unzstd: G.unzstd });
    assertEqual([d.degree, d._terms, d._reach].join(), '3,15,1', 'version ' + version);
    // a place to 1/4096; a colour to a byte of ±3.3 times its range; a term to 1/128. Version 2 keeps three parts of a turn in a
    // byte each and finds the fourth from them, which is coarse when the fourth is small; version 3 on keeps ten bits of each
    same(d, list, { place: 1 / 4096, shape: version === 2 ? 0.15 : 0.012, colour: 3, terms: 15, term: 1 / 256 + 1 / 127 / 2 + 1e-6, what: '.spz version ' + version });
  }
  // fewer terms, or none, in the file or by asking
  const v3 = spz(list, { version: 3, degree: 1 });
  assertEqual(G.parseSplats(v3)._terms, 3); assertEqual(G.parseSplats(v3, { sh: 0 }).degree, 0);
  assertEqual(G.parseSplats(spz(list, { version: 3 })).degree, 0);
  assertEqual(G.parseSplats(spz(list, { version: 4 }), { unzstd: G.unzstd, max: 10 }).count, 10);
  // the colour of a splat is its base; its opacity is kept as it is seen (not as the trainer's number)
  const one = G.parseSplats(spz([{ p: [1, 2, 3], s: [1, 1, 1], q: [1, 0, 0, 0], c: [0.5, 0.25, 0.75, 0.4], sh: [] }]));
  assertEqual(colourOf(one, 0).map((v, k) => Math.abs(v - [128, 64, 191, 102][k]) <= 2).join(), 'true,true,true,true', 'colour and opacity: ' + colourOf(one, 0));
  assertEqual(Array.from(one.centers).join(), '1,2,3');
  // what is wrong is said
  assert(/version 4 \(zstd\): hand the reader in/.test(said(() => G.parseSplats(spz(list, { version: 4 })))), 'version 4 without the reader');
  const bad = new Uint8Array(zlib.gzipSync(new Uint8Array(32)));
  assert(/not an \.spz file/.test(said(() => G.parseSplats(bad))));
  const old = new Uint8Array(16); new DataView(old.buffer).setUint32(0, 0x5053474e, true); new DataView(old.buffer).setUint32(4, 1, true);
  assert(/version 1 is not read/.test(said(() => G.parseSplats(new Uint8Array(zlib.gzipSync(old))))));
  const cut = new Uint8Array(16); new DataView(cut.buffer).setUint32(0, 0x5053474e, true); new DataView(cut.buffer).setUint32(4, 3, true); new DataView(cut.buffer).setUint32(8, 50, true);
  assert(/cut short/.test(said(() => G.parseSplats(new Uint8Array(zlib.gzipSync(cut))))));
}));

t('SPL6: <Splats> with the terms for the angle and with shadows: the terms are a texture of layers and the eye is given in the splats\' own space; castShadow puts them in the shadow pass with a material of their own; receiveShadow gives them the scene\'s lights', async () => {
  const kit = await glForTests(), G = kit.G;
  const list = someSplats(30, 3);
  globalThis.__splats = G.parseSplats(plainPLY(list, 8));
  globalThis.__flat = G.parseSplats(plainPLY(list, 0));
  const m = await kit.mountWith(`
    component App() {
      render {
        <div style="width:200px;height:200px">
          <Scene shadows camera={ { position: [0, 3, 12], lookAt: [0, 0, 0], fov: 40 } } onCreated={ globalThis.__created }>
            <DirectionalLight position={ [4, 10, 6] } castShadow />
            <Splats name="angled" data={ globalThis.__splats } rotation={ [0, Math.PI / 2, 0] } position={ [1, 0, 0] } castShadow shadowCut={ 0.5 } />
            <Splats name="lit" data={ globalThis.__flat } receiveShadow shadow={ 0.8 } />
          </Scene>
        </div>
      }
    }`, {}, 'Splats');
  try {
    m.step();
    const angled = kit.find(m.scene, 'angled'), lit = kit.find(m.scene, 'lit'), u = angled.material.uniforms;
    assert(u.tSH.value.depth === 8 && u.tSH.value.width === 1024 && u.tSH.value.format === 'rgba8' && u.tSH.value.data === globalThis.__splats._sh, 'the terms: a texture of eight layers');
    assertEqual(u.uSH.value.slice(0, 2).join(), '8,4', 'how many terms, how large one can be');
    assert(angled.material.vertex.includes('vColor = vec4(seen(') && angled.material.vertex.includes('uniform sampler3D tSH'), 'the colour is worked out for the eye');
    // the eye in the splats' own space: the camera at (0, 3, 12), the splats moved 1 along x and turned a quarter round y
    const eye = u.uEye();
    assert(near(eye[0], -12, 1e-4) && near(eye[1], 3, 1e-4) && near(eye[2], -1, 1e-4), 'the eye as the splats see it: ' + Array.from(eye).map((v) => v.toFixed(3)));
    // shadows thrown: in the shadow pass's layer, with a material that draws only depth
    assertEqual([angled.layers, lit.layers].join(), '3,1');
    const cast = angled.material.cast;
    assert(cast && cast.depthOnly && cast.uniforms.tA === u.tA && cast.uniforms.uCut.value === 0.5 && cast.fragment.includes('< uCut) discard'), 'a splat stops the light where it is solid enough');
    assert(!angled.material.fragment.includes('sunShadow') && !('uSunDir' in u), 'and takes no shadow unless asked');
    // shadows taken: the scene's lights, and how dark
    const lu = lit.material.uniforms;
    assert(lit.material.fragment.includes('sunShadow(vCentre, uSunDir)') && lu.uSunDir === m.api().lights.uniforms.uSunDir && near(lu.uShade.value[0], 0.8), 'the sun\'s shadow falls on them');
    assertEqual(lu.uSH.value[0] + ',' + lu.tSH.value.depth, '0,1', 'splats with no terms read a texture of one grey texel');
    assertEqual(angled.geometry.instances + ',' + lit.geometry.instances, '30,30');
    // all three shaders as WGSL: nothing WebGPU refuses (a select() of matrices was, in the shadow shader), and the long
    // side's direction is written the way that has a length for a shape lying along the screen's axes
    for (const [name, mat] of [['seen', angled.material], ['lit', lit.material], ['cast', cast]]) {
      const w = translate({ vertex: mat.vertex, fragment: mat.fragment });
      assert(w.vertex.length > 400 && !/select\(mat/.test(w.vertex + w.fragment), name + ': no select() of matrices');
      assert(mat.vertex.includes('normalize(xx > yy ? vec2(big - yy, xy) : vec2(xy, big - xx))'), name + ': the direction that cannot be nothing');
    }
  } finally { m.unmount(); delete globalThis.__splats; delete globalThis.__flat; }
});
