/**
 * Draco meshes, opened (packages/clarity-gl/src/draco.js). The files read here are written here,
 * by an encoder kept for the tests (tests/runtime/draco-fixture.js) that works forwards over a
 * mesh while the decoder works backwards over the file, so the two agree only where both follow
 * the format. Every triangle that comes out must be a triangle that went in, wound the same way,
 * with every number at every corner the number that was packed.
 * (While it was written the decoder was held to files Draco's own encoder had made: its sample
 * files against the OBJ they came from, and thirteen of Khronos's sample models, seventy-seven
 * meshes, against the same models unpacked. Those files are not in the repository.)
 */

import { assert, assertEqual } from './harness.js';
import { decodeDraco } from '../../packages/clarity-gl/src/draco.js';
import { encodeDraco, sheet, both, placeOf, normalOf, bounds } from './draco-fixture.js';
import { encodeCloudKD, kept } from './draco-kd-fixture.js';
import fs from 'node:fs';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// what each kind of attribute gives back for what was put in
t('DR5: a cloud of points told in order (a Draco file with no triangles): every kind of attribute comes out as it went in, point for point and in the file\'s order, in both versions its encoders write; and one cut short is refused in words', async () => {
  const m = sheet(9, 6, flat), n = m.pos.length;
  for (const [minor, packed, none] of [[2, true, false], [3, false, true], [3, true, false]]) {
    const attributes = [
      { type: 0, id: 0, kind: 'quantized', bits: 14, values: m.pos, guess: 0 },
      { type: 2, id: 1, kind: 'integer', dataType: 2, values: m.pos.map((p, i) => [(i * 37) % 256, (i * 11) % 256, 255 - (i % 256)]), guess: none ? -2 : 0, packed, bytes: 2 },
      { type: 1, id: 2, kind: 'normal', bits: 10, values: m.dir.map((d) => placeOf(d, 10)), guess: none ? -2 : 0 },
      { type: 4, id: 5, kind: 'plain', dataType: 3, values: m.pos.map((p, i) => [i * 3 - 40]) },
    ];
    const { bytes } = encodeDraco({ faces: [], attributes }, { cloud: true, minor }), got = decodeDraco(bytes);
    assertEqual(`${bytes[6]} ${bytes[7]} ${bytes[8]}`, `${minor} 0 0`, 'the file says: a point cloud, told in order');
    assertEqual(`${got.points} ${got.faces.length} ${got.attributes.map((a) => `${a.type} ${a.components} ${a.data.constructor.name}`).join(', ')}`, `${n} 0 position 3 Float32Array, color 3 Uint8Array, normal 3 Float32Array, generic 1 Int16Array`);
    attributes.forEach((att, k) => { const want = expected(att), d = got.attributes[k]; for (let p = 0; p < n; p++) for (let j = 0; j < d.components; j++) assert(Math.abs(d.data[p * d.components + j] - want.values[p][j]) <= (want.step ? want.step * 1e-3 + 1e-6 : 0), `version 2.${minor}: attribute ${att.id} of point ${p}: ${d.data[p * d.components + j]} where ${want.values[p][j]} went in`); });
    const said = (b) => { try { decodeDraco(b); return ''; } catch (e) { if (!/^\[clarity\/gl\] decodeDraco: /.test(e.message)) throw e; return e.message; } };
    for (const cut of [12, 16, bytes.length >> 1, bytes.length - 2]) assert(said(bytes.subarray(0, cut)) !== '', `cut short at ${cut}: refused`);
    const later = bytes.slice(); later[6] = 4;
    assert(/version 2\.4: only 2\.2 is read, and 2\.3 for a point cloud/.test(said(later)), 'a version that is not known: ' + said(later));
    const many = bytes.slice(); many[11] = many[12] = many[13] = 255; many[14] = 127;
    assert(said(many) !== '', 'a cloud that says it has more points than its bytes could hold is refused: ' + said(many));
  }
});
function expected(a) {
  if (a.kind === 'quantized') { const { min, range } = bounds(a.values), top = (1 << a.bits) - 1; return { step: range / top, min, values: a.values.map((v) => v.map((x, k) => min[k] + Math.floor(((x - min[k]) / range) * top + 0.5) * (range / top))) }; }
  if (a.kind === 'normal') return { step: 1e-4, values: a.values.map(([s, u]) => normalOf(s, u, a.bits)) };
  return { step: 0, values: a.values.map((v) => (Array.isArray(v) ? v : [v])) };
}
// decode, and hold every triangle and every number against the mesh that was packed
function roundTrip(mesh, how) {
  const { bytes, used } = encodeDraco(mesh, how), got = decodeDraco(bytes), want = mesh.attributes.map(expected), P = want[0];
  assertEqual(got.faces.length, mesh.faces.length * 3, 'as many triangles as went in');
  assertEqual(got.attributes.length, mesh.attributes.length, 'as many attributes as went in');
  const where = (v) => v.map((x, k) => Math.round((x - P.min[k]) / P.step)).join(), key = (a, b, c) => (a <= b && a <= c ? [a, b, c, 0] : b <= a && b <= c ? [b, c, a, 1] : [c, a, b, 2]);
  const posOf = mesh.attributes[0].values.map((_, p) => where(P.values[p])), sides = new Map();
  mesh.faces.forEach((f) => { const [a, b, c, turn] = key(posOf[f[0]], posOf[f[1]], posOf[f[2]]), k = `${a}|${b}|${c}`; assert(!sides.has(k), 'the test mesh has no two triangles in one place'); sides.set(k, [f[turn], f[(turn + 1) % 3], f[(turn + 2) % 3]]); });
  const data = mesh.attributes.map((a) => got.attributes.find((x) => x.id === a.id)), GP = data[0];
  for (let f = 0; f < got.faces.length; f += 3) {
    const pts = [got.faces[f], got.faces[f + 1], got.faces[f + 2]], [a, b, c, turn] = key(...pts.map((p) => where(Array.from(GP.data.subarray(p * 3, p * 3 + 3))))), k = `${a}|${b}|${c}`, src = sides.get(k);
    assert(src, `triangle ${f / 3} that came out is one that went in, wound the same way`);
    sides.delete(k);
    for (let i = 0; i < 3; i++) mesh.attributes.forEach((att, n) => { const d = data[n], p = pts[(turn + i) % 3], w = want[n].values[src[i]]; for (let j = 0; j < w.length; j++) assert(Math.abs(d.data[p * d.components + j] - w[j]) <= (want[n].step ? want[n].step * 1e-3 + 1e-6 : Math.abs(w[j]) * 1e-6), `attribute ${att.id} (${att.kind}) at a corner of triangle ${f / 3}: ${d.data[p * d.components + j]} came out, ${w[j]} went in`); });
  }
  assertEqual(sides.size, 0, 'every triangle that went in came out');
  return { got, used, bytes };
}
const ball = (u, v) => { const a = u * Math.PI * 2, b = (0.08 + v * 0.84) * Math.PI; return [Math.sin(b) * Math.cos(a) * 1.5, Math.cos(b) * 1.1, Math.sin(b) * Math.sin(a) * 0.9]; };
const ring = (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, r = 1 + 0.35 * Math.cos(b); return [r * Math.cos(a), 0.35 * Math.sin(b), r * Math.sin(a) * 1.2]; };
const flat = (u, v) => [u * 2 - 1, Math.sin(u * 5) * 0.2 + v * v * 0.3, v * 1.5];
const attributesOf = (m, o = {}) => [
  { type: 0, id: 0, kind: 'quantized', bits: o.bits || 12, values: m.pos, guess: o.guess ?? 1, tagged: o.tagged },
  { type: 3, id: 1, kind: 'quantized', bits: 10, values: m.uv, guess: o.uv ?? 1, perCorner: true },
  { type: 1, id: 2, kind: 'normal', bits: 9, values: m.dir.map((d) => placeOf(d, 9)), guess: o.normal ?? 0 },
];
const MESHES = () => ({
  'a tube open at both ends': sheet(9, 5, ball, { wrapU: true }),
  'a ring, closed on itself both ways': sheet(8, 6, ring, { wrapU: true, wrapV: true }),
  'a sheet': sheet(6, 4, flat),
  'a sheet with a hole in it': sheet(7, 6, flat, { skip: (i, j) => i >= 3 && i <= 4 && j >= 2 && j <= 3 }),
  'two meshes in one': both(sheet(3, 3, flat), sheet(5, 4, ring, { wrapU: true, wrapV: true })),
});

t('DR1: a mesh told in order: triangles listed plain or packed, and every kind of attribute (floats kept as whole numbers, normals on the octahedron, whole numbers, plain numbers), packed or not, come out as they went in', async () => {
  const m = sheet(5, 4, flat), n = m.pos.length;
  const atts = (o) => [
    { type: 0, id: 3, kind: 'quantized', bits: 14, values: m.pos, guess: 0, tagged: o.tagged },
    { type: 1, id: 0, kind: 'normal', bits: 10, values: m.dir.map((d) => placeOf(d, 10)), guess: o.none ? -2 : 0 },
    { type: 3, id: 7, kind: 'plain', values: m.uv },
    { type: 2, id: 1, kind: 'integer', dataType: 2, normalized: true, values: m.pos.map((p, i) => [(i * 37) % 256, (i * 11) % 256, 255 - (i % 256), 255]), guess: o.none ? -2 : 0, packed: o.packed, bytes: 2 },
    { type: 4, id: 9, kind: 'integer', dataType: 4, values: m.pos.map((p, i) => [(i * 911) % 5000, i % 3]), guess: 0 },
    { type: 4, id: 12, kind: 'plain', dataType: 3, values: m.pos.map((p, i) => [i * 100 - 1500]) },
  ];
  for (const o of [{}, { packedFaces: true, tagged: true }, { none: true, packed: false, notes: true }]) {
    const r = roundTrip({ faces: m.faces, attributes: atts(o) }, { walk: 'sequential', packedFaces: o.packedFaces, notes: o.notes });
    assertEqual(r.got.points, n, 'told in order, a mesh keeps its points as they were');
    const by = (id) => r.got.attributes.find((a) => a.id === id);
    assertEqual([by(3), by(0), by(7), by(1), by(9), by(12)].map((a) => `${a.type} ${a.components} ${a.data.constructor.name}${a.normalized ? ' normalized' : ''}`).join(', '), 'position 3 Float32Array, normal 3 Float32Array, uv 2 Float32Array, color 4 Uint8Array normalized, generic 2 Uint16Array, generic 1 Int16Array');
    for (let p = 0; p < n; p++) assert(by(12).data[p] === p * 100 - 1500 && r.got.faces[p] === m.faces.flat()[p], 'and in the same order, point for point');
  }
  // more points than a byte can name, then more than two bytes can
  for (const [nx, ny] of [[20, 15], [300, 220]]) {
    const big = sheet(nx, ny, flat), r = roundTrip({ faces: big.faces, attributes: [{ type: 0, id: 0, kind: 'quantized', bits: 16, values: big.pos, guess: 0, tagged: true }] }, { walk: 'sequential' });
    assertEqual(r.got.points, (nx + 1) * (ny + 1));
  }
});

t('DR2: a mesh told as a walk (Edgebreaker), its letters one after another or kept by how many faces meet at a point: tubes, rings, sheets, a sheet with a hole, two meshes in one; every letter the format has, walks that begin inside and at an edge, and walks that split and meet again', async () => {
  for (const walk of ['standard', 'valence']) {
    const seen = { C: 0, S: 0, L: 0, R: 0, E: 0, splits: 0, interior: 0, edge: 0, seams: 0 };
    for (const [name, m] of Object.entries(MESHES())) {
      let r;
      try { r = roundTrip({ faces: m.faces, attributes: attributesOf(m) }, { walk }); } catch (e) { throw new Error(`${name}, ${walk}: ${e.message}`); }
      for (const k in seen) seen[k] += r.used[k];
      assert(r.got.points >= new Set(m.faces.flat().map((i) => m.pos[i].join() + '|' + m.uv[i].join())).size && r.got.points <= m.faces.length * 3, `${name}: a point for every place a position and its texture coordinate differ: ${r.got.points}`);
    }
    assert(Object.values(seen).every((n) => n > 0), `${walk}: every way the format has of telling a walk was met: ${JSON.stringify(seen)}`);
  }
});

t('DR3: every guess the format has: across one edge and across several (with creases), in the order of the walk and in the order that knows most neighbours first; texture coordinates from the shape of the triangle, in sums of sixty-four bits where they need them; normals from the faces round a point', async () => {
  const seen = { creases: 0, turns: 0, flips: 0, wide: 0, seams: 0 };
  for (const [name, m] of Object.entries(MESHES())) for (const o of [{ guess: 4, uv: 5, normal: 6 }, { guess: 4, uv: 5, normal: 6, bits: 20, tagged: true, byDegree: true }, { guess: 0, uv: 0, normal: 6, byDegree: true }, { guess: -2, uv: 1, normal: -2 }]) {
    let r;
    try { r = roundTrip({ faces: m.faces, attributes: attributesOf(m, o) }, { walk: o.bits ? 'valence' : 'standard', byDegree: o.byDegree }); } catch (e) { throw new Error(`${name}, ${JSON.stringify(o)}: ${e.message}`); }
    for (const k in seen) seen[k] += r.used[k];
  }
  assert(Object.values(seen).every((n) => n > 0), 'creases, turns to either side, normals turned over, and sums wider than a JavaScript number keeps exactly were all met: ' + JSON.stringify(seen));
  // a normal that changes across edges, and whole numbers that go with the points of the surface
  const m = sheet(6, 5, ring, { wrapU: true, wrapV: true }), faceted = { faces: [], pos: [], uv: [], dir: [] };
  m.faces.forEach((f, i) => f.forEach((p) => { faceted.pos.push(m.pos[p]); faceted.uv.push(m.uv[p]); faceted.dir.push(m.dir[m.faces[i - (i % 2)][0]]); }));
  faceted.faces = m.faces.map((_, i) => [i * 3, i * 3 + 1, i * 3 + 2]);
  const ids = new Map(), group = faceted.pos.map((p) => { const k = p.join(); if (!ids.has(k)) ids.set(k, ids.size); return [ids.get(k) * 3, ids.get(k) % 7]; });
  const r = roundTrip({ faces: faceted.faces, attributes: [{ type: 0, id: 0, kind: 'quantized', bits: 13, values: faceted.pos, guess: 1 }, { type: 1, id: 1, kind: 'normal', bits: 8, values: faceted.dir.map((d) => placeOf(d, 8)), guess: 6, perCorner: true }, { type: 4, id: 2, kind: 'integer', dataType: 4, values: group, guess: 1 }] }, { walk: 'valence' });
  assert(r.got.points < faceted.pos.length && r.got.points > ids.size, `corners that share a position and a normal are one point again: ${r.got.points} points from ${faceted.pos.length} corners at ${ids.size} places`);
});

t('DR4: what is not a Draco mesh of the version glTF uses, or is cut short or spoiled, is refused in words, and never hangs', async () => {
  const m = sheet(6, 5, ring, { wrapU: true }), { bytes } = encodeDraco({ faces: m.faces, attributes: attributesOf(m, { guess: 4, uv: 5, normal: 6 }) }, { walk: 'valence' });
  const said = (b) => { try { decodeDraco(b); return ''; } catch (e) { if (!/^\[clarity\/gl\] decodeDraco: /.test(e.message)) throw e; return e.message; } };
  const with_ = (at, v) => { const b = bytes.slice(); b[at] = v; return b; };
  assert(/not a Draco file/.test(said(new Uint8Array(40))) && /not a Draco file/.test(said(bytes.subarray(0, 8))), 'not Draco');
  assert(/version 2\.1: only 2\.2 is read/.test(said(with_(6, 1))) && /version 1\.2/.test(said(with_(6, 2).fill(1, 5, 6))), 'an older file says its version: ' + said(with_(6, 1)));
  assert(/a point cloud packed as a k-d tree by an encoder older than version 2\.3/.test(said(with_(7, 0))) && /neither a mesh nor a point cloud/.test(said(with_(7, 2))), 'a point cloud packed as a k-d tree in the older layout, and a file that is neither: ' + said(with_(7, 0)));
  assert(/predictive way, which is not read/.test(said(with_(11, 1))), 'the walk no tool writes any more: ' + said(with_(11, 1)));
  for (const cut of [12, 30, bytes.length >> 1, bytes.length - 3]) assert(said(bytes.subarray(0, cut)) !== '', `cut short at ${cut}: refused`);
  // spoiled files: whatever happens, it happens soon, and is either a mesh or a refusal in words
  let x = 12345, refused = 0; const rnd = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }, t0 = performance.now();
  for (let i = 0; i < 300; i++) { const b = bytes.slice(); for (let k = 1 + rnd(3); k > 0; k--) b[11 + rnd(b.length - 11)] = rnd(256); if (said(b)) refused++; }
  assert(refused > 100 && performance.now() - t0 < 20000, `three hundred spoiled files: ${refused} refused in words, none hung (${Math.round(performance.now() - t0)} ms)`);
});

t('DR6: a cloud of points packed as a k-d tree: at every level the format has (its numbers written plain, with one coin, with a coin for each place; the way of each cut taken in turn, or chosen and named) every point comes out with every number it carries: floats as the whole numbers they were kept as, colours, whole numbers below zero, large ones; points that are the same point; a cloud of one point and of none; and one cut short or spoiled is refused in words', async () => {
  // 300 points on a curled sheet, some of them the same point several times over
  let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const cloudOf = (n) => { const pos = [], colour = [], shift = [], id = []; for (let i = 0; i < n; i++) { const same = i % 17 === 5 ? i - 1 : i % 29 === 7 ? i - 2 : i, u = (same * 37 % n) / n, v = (same * 91 % n) / n; pos.push([Math.cos(u * 6) * (1 + v), v * 3 - 1, Math.sin(u * 6) * (1 + v)]); colour.push([same * 7 % 256, 255 - (same * 3 % 256), same % 2 ? 0 : 255]); shift.push([(same * 13 % 400) - 200, -(same % 90)]); id.push([same * 2654435 % 100000]); } return { pos, colour, shift, id }; };
  const sorted = (rows) => rows.map((r) => r.join()).sort();
  for (const level of [0, 1, 2, 3, 4, 5, 6]) for (const n of level === 6 ? [300, 2, 1, 70] : [300]) {
    const c = cloudOf(n);
    const bytes = encodeCloudKD({ level, attributes: [{ type: 0, id: 0, dataType: 9, components: 3, values: c.pos, bits: 11 }, { type: 2, id: 1, dataType: 2, components: 3, values: c.colour }, { type: 4, id: 2, dataType: 3, components: 2, values: c.shift }, { type: 4, id: 3, dataType: 6, components: 1, values: c.id }] });
    const out = decodeDraco(bytes), [P, C, S, I] = out.attributes;
    assertEqual(`${out.points} ${out.faces.length} ${out.attributes.map((a) => `${a.type}:${a.id}:${a.components}:${a.data.constructor.name}`).join(' ')}`, `${n} 0 position:0:3:Float32Array color:1:3:Uint8Array generic:2:2:Int16Array generic:3:1:Uint32Array`, `level ${level}, ${n} points: what the cloud says it holds`);
    // each point whole: its place, colour, shifted numbers and id together, whatever order the tree told them in
    const min = [0, 1, 2].map((k) => Math.min(...c.pos.map((v) => v[k]))), range = Math.max(...[0, 1, 2].map((k) => Math.max(...c.pos.map((v) => v[k])) - min[k]));
    const want = sorted(c.pos.map((v, i) => [...v.map((x, k) => kept(x, min[k], range, 11)), ...c.colour[i], ...c.shift[i], ...c.id[i]]));
    const got = sorted(Array.from({ length: n }, (_, i) => [P.data[i * 3], P.data[i * 3 + 1], P.data[i * 3 + 2], C.data[i * 3], C.data[i * 3 + 1], C.data[i * 3 + 2], S.data[i * 2], S.data[i * 2 + 1], I.data[i]]));
    assert(got.length === want.length && got.every((r, i) => r === want[i]), `level ${level}, ${n} points: every point comes out with everything it carries: ${got.findIndex((r, i) => r !== want[i])} is the first that does not`);
    if (level === 6 && n === 300) {
      for (const cut of [bytes.length - 1, bytes.length - 40, 60, 30, 14]) { let said = ''; try { decodeDraco(bytes.subarray(0, cut)); } catch (e) { said = e.message; } assert(/decodeDraco: /.test(said), `cut short at byte ${cut}: refused in words: ${said}`); }
      const spoiled = bytes.slice(); spoiled[38] = 40;       // a tree that says its points have forty bits
      let said = ''; try { decodeDraco(spoiled); } catch (e) { said = e.message; }
      assert(/decodeDraco: /.test(said), 'spoiled: refused in words: ' + said);
    }
  }
  assertEqual(decodeDraco(encodeCloudKD({ level: 6, attributes: [{ type: 0, id: 0, dataType: 9, components: 3, values: [], bits: 11 }] })).points, 0, 'a cloud of no points');
  let old = ''; try { decodeDraco(encodeCloudKD({ level: 6, minor: 2, attributes: [{ type: 0, id: 0, dataType: 6, components: 3, values: [[1, 2, 3]] }] })); } catch (e) { old = e.message; }
  assert(/k-d tree by an encoder older than version 2.3/.test(old), 'the older layout is refused by name: ' + old);
  // Draco's own cloud, where it is at hand (CLARITY_DRACO_SAMPLES names the folder of its testdata): packed as a k-d tree at its hardest level,
  // and the same cloud told in order: the same points, each with its colour
  const dir = process.env.CLARITY_DRACO_SAMPLES;
  if (dir && fs.existsSync(dir + '/pc_kd_color.drc') && fs.existsSync(dir + '/pc_color.drc')) {
    const tree = decodeDraco(new Uint8Array(fs.readFileSync(dir + '/pc_kd_color.drc'))), told = decodeDraco(new Uint8Array(fs.readFileSync(dir + '/pc_color.drc')));
    const rows = (d) => sorted(Array.from({ length: d.points }, (_, i) => [...d.attributes[0].data.subarray(i * 3, i * 3 + 3), ...d.attributes[1].data.subarray(i * 3, i * 3 + 3)]));
    const a = rows(tree), b = rows(told);
    assert(tree.points === 7733 && a.length === b.length && a.every((r, i) => r === b[i]), 'Draco\'s own cloud of 7733 points, packed as a k-d tree, is the cloud it tells in order, point for point and colour for colour');
  }
});
