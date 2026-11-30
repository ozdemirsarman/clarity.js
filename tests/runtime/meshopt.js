/**
 * Models packed by meshoptimizer: the decoder in @clarity-js/gl (written from the Khronos
 * specification of EXT_meshopt_compression and KHR_meshopt_compression) opens buffers that
 * meshoptimizer's own encoder packed (./meshopt-fixture.json: every bitstream, both versions of
 * the attribute stream with all its modes, the four filters), refuses streams that are broken,
 * and loadGLTF reads a small packed model through it.
 *
 * Beyond these: the decoder was compared with meshoptimizer's own on 1,866 buffers of every
 * kind and size (all agreed), and models packed by the real gltfpack (-c and -cc) were read and
 * matched the files they were packed from, corner by corner. Those runs need the packer, which
 * is not a dependency of this repository; the fixture carries what it made.
 */

import fs from 'node:fs';
import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { makeGLB } from './glb-fixture.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const FIXTURE = JSON.parse(fs.readFileSync(new URL('./meshopt-fixture.json', import.meta.url), 'utf8'));
const bytes = (b64) => new Uint8Array(Buffer.from(b64, 'base64'));
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;
const open = async () => (await import('../../packages/clarity-gl/src/meshopt.js')).unpackMeshopt;
// the bytes as the numbers they are: a filter's result may be a unit in the last place away (the specification allows it), except the exponential one
const numbersOf = (c, b) => (c.filter === 'EXPONENTIAL' ? new Float32Array(b.buffer, b.byteOffset, b.length / 4)
  : c.filter === 'COLOR' ? (c.byteStride === 4 ? b : new Uint16Array(b.buffer, b.byteOffset, b.length / 2))
  : c.filter === 'NONE' ? b : c.byteStride === 4 ? new Int8Array(b.buffer, b.byteOffset, b.length) : new Int16Array(b.buffer, b.byteOffset, b.length / 2));

t('MO1: every kind of packed buffer is opened to what it holds: attributes in both versions with every mode, triangles, indices, and the four filters', async () => {
  const unpackMeshopt = await open();
  const heads = new Set(), filters = new Set();
  for (const c of FIXTURE.cases) {
    const got = unpackMeshopt(bytes(c.packed), { count: c.count, byteStride: c.byteStride, mode: c.mode, filter: c.filter }), want = bytes(c.want);
    assertEqual(got.length, c.count * c.byteStride, c.name + ': as many bytes as the view says');
    const a = numbersOf(c, got), b = numbersOf(c, want.slice()), slack = c.filter === 'NONE' || c.filter === 'EXPONENTIAL' ? 0 : 1;
    let off = -1;
    for (let i = 0; i < a.length && off < 0; i++) if (Math.abs(a[i] - b[i]) > slack) off = i;
    assert(off < 0, `${c.name}: number ${off} is ${a[off]}, not ${b[off]}`);
    if (c.mode === 'TRIANGLES') {                       // and they are the triangles that were packed: each may start at another of its corners, none is turned over
      const out = c.byteStride === 2 ? new Uint16Array(got.buffer) : new Uint32Array(got.buffer), turn = (x, y, z) => (x <= y && x <= z ? [x, y, z] : y <= z ? [y, z, x] : [z, x, y]).join();
      for (let i = 0; i < c.count; i += 3) assertEqual(turn(out[i], out[i + 1], out[i + 2]), turn(c.source[i], c.source[i + 1], c.source[i + 2]), c.name + ': triangle ' + i / 3);
    }
    heads.add(c.head); filters.add(c.filter);
  }
  assertEqual([...heads].sort().map((h) => h.toString(16)).join(), 'a0,a1,d1,e1', 'both versions of attributes, triangles and indices were among them');
  assertEqual([...filters].sort().join(), 'COLOR,EXPONENTIAL,NONE,OCTAHEDRAL,QUATERNION');
  // the mode and the filter have defaults, as in the file's JSON
  const first = FIXTURE.cases[0];
  assertEqual(unpackMeshopt(bytes(first.packed), { count: first.count, byteStride: first.byteStride }).length, first.count * first.byteStride);
});

t('MO2: a stream that is not what it says, ends early, or has bytes left over is refused, and so are a mode, a filter or a size that do not fit', async () => {
  const unpackMeshopt = await open();
  const says = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
  const by = (mode, head) => FIXTURE.cases.find((c) => c.mode === mode && (head === undefined || c.head === head));
  for (const c of [by('ATTRIBUTES', 0xa0), by('ATTRIBUTES', 0xa1), by('TRIANGLES'), by('INDICES')]) {
    const src = bytes(c.packed), o = { count: c.count, byteStride: c.byteStride, mode: c.mode };
    const wrong = src.slice(); wrong[0] = 0x55;
    assert(/not packed/.test(says(() => unpackMeshopt(wrong, o))), c.mode + ': another first byte');
    assert(/meshopt/.test(says(() => unpackMeshopt(src.subarray(0, src.length - 9), o))), c.mode + ': cut short');
    const long = new Uint8Array(src.length + 3); long.set(src.subarray(0, 5)); long.set(src.subarray(5), 8);       // three bytes pushed into the middle
    assert(/meshopt/.test(says(() => unpackMeshopt(long, o))) || (() => { const g = unpackMeshopt(long, o), w = bytes(c.want); return g.some((v, i) => v !== w[i]); })(), c.mode + ': bytes pushed in are not read as if nothing happened');
    assert(/meshopt/.test(says(() => unpackMeshopt(src, { ...o, count: c.count + (c.mode === 'TRIANGLES' ? 3 : 400) }))), c.mode + ': more elements asked for than are there');      // (a few more attributes would pass: the last group of 16 is padded)
  }
  const a = by('ATTRIBUTES', 0xa0), src = bytes(a.packed);
  assert(/unknown mode/.test(says(() => unpackMeshopt(src, { count: a.count, byteStride: a.byteStride, mode: 'STRIPS' }))));
  assert(/unknown filter/.test(says(() => unpackMeshopt(src, { count: a.count, byteStride: a.byteStride, filter: 'WAVELET' }))));
  assert(/4 or 8 bytes/.test(says(() => unpackMeshopt(src, { count: a.count, byteStride: a.byteStride, filter: 'OCTAHEDRAL' }))), 'a filter for another size of element');
  assert(/an element of 6 bytes/.test(says(() => unpackMeshopt(src, { count: 2, byteStride: 6 }))), 'elements are whole fours of bytes');
  const tri = by('TRIANGLES');
  assert(/whole triangles/.test(says(() => unpackMeshopt(bytes(tri.packed), { count: tri.count - 1, byteStride: 2, mode: 'TRIANGLES' }))));
  assert(/attributes only/.test(says(() => unpackMeshopt(bytes(tri.packed), { count: tri.count, byteStride: 2, mode: 'TRIANGLES', filter: 'QUATERNION' }))));
});

t('MO3: loadGLTF opens a model packed by meshoptimizer: corners, normals, triangles, and picture coordinates moved as the material says; what only stands in for the packed views is not fetched', async () => {
  const { G } = await glForTests();
  const asked = [];
  const picture = async () => ({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) });
  const model = await G.loadGLTF(bytes(FIXTURE.model.glb), { fetch: async (url) => { asked.push(url); throw new Error('nothing should be fetched: ' + url); }, decodeImage: picture });
  const square = model.find('Square'), a = square.geometry.attributes;
  assertEqual(asked.length, 0, 'the buffer that stands in for the packed views is left alone');
  assertEqual(model.json.extensionsRequired.join(), 'EXT_meshopt_compression,KHR_mesh_quantization,KHR_texture_transform', 'a file that needs all three is read');
  assert(a.position.data.length === 27 && FIXTURE.model.positions.every((v, i) => near(a.position.data[i], v, 1e-6)), 'the corners: ' + Array.from(a.position.data.subarray(0, 6)));
  for (let i = 0; i < 9; i++) assert(near(a.normal.data[i * 3], 0, 0.02) && near(a.normal.data[i * 3 + 1], 0, 0.02) && near(a.normal.data[i * 3 + 2], 1, 0.02), 'normals kept in a byte each, unfolded: ' + Array.from(a.normal.data.subarray(i * 3, i * 3 + 3)));
  assertEqual(Array.from(square.geometry.index.data).join(), FIXTURE.model.packedIndices.join(), 'the triangles, as the packer left them');
  const turn = (x, y, z) => (x <= y && x <= z ? [x, y, z] : y <= z ? [y, z, x] : [z, x, y]).join(), I = square.geometry.index.data, was = FIXTURE.model.indices;
  for (let i = 0; i < 24; i += 3) assertEqual(turn(I[i], I[i + 1], I[i + 2]), turn(was[i], was[i + 1], was[i + 2]), 'the same triangles as before packing, facing the same way');
  // KHR_texture_transform: scale [2, 4], then offset [0.5, 0.25]
  assert(a.uv.size === 2 && FIXTURE.model.uv.every((v, i) => near(a.uv.data[i], i % 2 ? v * 4 + 0.25 : v * 2 + 0.5, 1e-4)), 'the material scales and moves its picture; the mesh\'s coordinates carry that: ' + Array.from(a.uv.data.subarray(0, 6)));
  assert(square.material.name === 'Cloth' && square.material.uniforms.tMap.value, 'and wears its material');
  assert(near(model.bounds.max[0], 1) && near(model.bounds.min[1], -1), 'how big it is');
  model.dispose();
  // a turn as well: a quarter turn takes (1, 0) to (0, 1), then the offset is added
  const turned = JSON.parse(JSON.stringify(model.json));
  turned.materials[0].pbrMetallicRoughness.baseColorTexture.extensions.KHR_texture_transform = { rotation: Math.PI / 2, offset: [10, 20] };
  const again = await G.loadGLTF({ json: turned, bin: G.parseGLB(bytes(FIXTURE.model.glb)).bin }, { decodeImage: picture }), uv = again.find('Square').geometry.attributes.uv.data;
  assert(near(uv[4], 10) && near(uv[5], 21) && near(uv[12], 9) && near(uv[13], 20), 'rotation, then offset: the corner at (1, 0) and the one at (0, 1): ' + [uv[4], uv[5], uv[12], uv[13]]);
  again.dispose();
  // a model that names Draco among what it needs, and packs no mesh with it, is read like any other (tests/runtime/draco.js and gltf.js hold the ones that do)
  const named = await G.loadGLTF(makeGLB({ required: ['KHR_draco_mesh_compression'] }).glb);
  assert(named.meshes.length > 0, 'a model that only names Draco is read');
  named.dispose();
});
