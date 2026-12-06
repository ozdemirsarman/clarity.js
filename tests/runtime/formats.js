/**
 * OBJ, MTL, STL and PLY (packages/clarity-gl/src/formats.js): the readers, which need no GPU.
 * Every file read here is made here, so every number that comes out is known: the corners, the
 * normals worked out where a file gives none, uv turned the way the pictures here run, colours
 * made linear, faces cut into triangles. And the same shape written in every kind a format
 * has comes out the same. That what they give is drawn rightly is tested on a real GPU:
 * tests/e2e/formats-bench.js.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, by = 1e-6) => a.length === b.length && Array.from(a).every((v, k) => Math.abs(v - b[k]) <= by), lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const said = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };

// a square of two triangles standing on x and y, with uv, and a triangle beside it
const OBJ = `# a test
mtllib things.mtl
o plate
v 0 0 0
v 1 0 0
v 1 1 0
v 0 1 0
vt 0 0
vt 1 0
vt 1 1
vt 0 1
vn 0 0 1
usemtl red
f 1/1/1 2/2/1 3/3/1 4/4/1
o fin
v 2 0 0 1 0.5 0
v 3 0 0 1 0.5 0
v 2 0 -1 1 0.5 0
usemtl blue
f -3 -2 -1
usemtl red
s 1
f 5 7 \\
  6
`;
const MTL = `newmtl red
Kd 1 0 0
Ns 250
Ke 0.5 0.5 0.5
map_Kd -s 2 2 1 -o 0.5 0 -clamp on wood grain.png
map_Bump -bm 0.4 bumps.png
norm C:\\art\\normals.png
newmtl blue
Kd 0 0 1
Pr 0.3
Ns 900
Pm 1
Tr 0.25
`;

t('FMT1: parseOBJ: corners, uv turned the way pictures run here, the file\'s normals or ones worked out (flat, or rounded in a smoothing group), a face of four corners as two triangles, corners counted from the end, one mesh for each object and material', async () => {
  const { G } = await glForTests(), obj = G.parseOBJ(OBJ);
  assertEqual(obj.libraries.join(), 'things.mtl');
  assertEqual(obj.meshes.map((m) => `${m.name}/${m.material}/${m.position.length / 9}`).join(' '), 'plate/red/2 fin/blue/1 fin/red/1', 'one mesh an object and a material, in triangles');
  const [plate, fin, back] = obj.meshes;
  assert(near(plate.position, [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]), 'the square as a fan of two triangles: ' + Array.from(plate.position));
  assert(near(plate.uv, [0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]), 'uv: the file counts v up from the bottom, pictures here run down: ' + Array.from(plate.uv));
  assert(near(plate.normal, new Array(6).fill([0, 0, 1]).flat()), 'the file\'s normals');
  // the fin: corners counted from the end, no normal given: worked out, right-handed (up)
  assert(near(fin.position, [2, 0, 0, 3, 0, 0, 2, 0, -1]) && near(fin.normal, [0, 1, 0, 0, 1, 0, 0, 1, 0]) && fin.uv === null, 'no normals, no uv: flat, by the right hand: ' + Array.from(fin.normal));
  // the same triangle the other way round in a smoothing group: rounded only over what is in the group (itself): down
  assert(near(back.position, [2, 0, 0, 2, 0, -1, 3, 0, 0]) && near(back.normal, [0, -1, 0, 0, -1, 0, 0, -1, 0]), 'a line carried on with a backslash; in a smoothing group: ' + Array.from(back.normal));
  // colours written after a corner are kept (and made linear); corners without are white
  assert(near(fin.color, [1, lin(0.5), 0, 1, lin(0.5), 0, 1, lin(0.5), 0]) && near(plate.color.slice(0, 3), [1, 1, 1]), 'corners\' colours: ' + Array.from(fin.color));
  // a smoothing group rounds an edge: two triangles folded along x, sharing two corners
  const fold = G.parseOBJ('v 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\ns 1\nf 1 2 3\nf 2 1 4\n').meshes[0], k = Math.SQRT1_2;
  assert(near(fold.normal.slice(0, 6), [0, k, k, 0, k, k]) && near(fold.normal.slice(6, 9), [0, 0, 1]) && near(fold.normal.slice(15, 18), [0, 1, 0]), 'the shared corners face between the two, the others each their own way: ' + Array.from(fold.normal).map((v) => +v.toFixed(3)));
  const flat = G.parseOBJ('v 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\ns off\nf 1 2 3\nf 2 1 4\n').meshes[0];
  assert(near(flat.normal.slice(0, 3), [0, 0, 1]) && near(flat.normal.slice(9, 12), [0, 1, 0]) && flat.color === null, 'with smoothing off: every triangle flat');
  // what is wrong is said, with its line
  assert(/line 4: a face names corner 9, and there are 3/.test(said(() => G.parseOBJ('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 9\n'))), said(() => G.parseOBJ('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 9\n')));
  assert(/line 1: a face of 2 corners/.test(said(() => G.parseOBJ('f 1 2\n'))), 'a face of two corners');
  assertEqual(G.parseOBJ('v 0 0 0\nv 1 0 0\nl 1 2\np 1\n').meshes.length, 0, 'a line and a point make no mesh');
});

t('FMT1b: parseOBJ: a line through corners as stretches; free curves cut into stretches: a Bézier through its ends and its known middle, a weighted one that is a true quarter circle, a B-spline over the file\'s own knots, a cardinal curve through its inner corners; one set of lines for each object and material; a curve that cannot be drawn is named with its line; loadOBJ gives them as thin lines in the material\'s colour, counted in the bounds', async () => {
  const { G } = await glForTests(), lights = G.createLights();
  const close = (a, b, e = 1e-6) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < e);
  const poly = G.parseOBJ('v 0 0 0\nv 1 0 0\nv 1 1 0\no wire\nusemtl ink\nl 1 2 3\nl -1 -3\n');
  assertEqual(poly.lines.length, 1); assertEqual(poly.lines[0].name + ':' + poly.lines[0].material, 'wire:ink');
  assert(close([...poly.lines[0].position], [0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0]), 'three stretches, corner to corner: ' + [...poly.lines[0].position]);
  const square = 'v 0 0 0\nv 0 1 0\nv 1 1 0\nv 1 0 0\n';
  const bez = G.parseOBJ(square + 'cstype bezier\ndeg 3\ncurv 0 1 1 2 3 4\nparm u 0 1\nend\n', { curveSteps: 8 }).lines[0].position;
  assertEqual(bez.length, 8 * 6, 'eight stretches');
  assert(close([...bez.slice(0, 3)], [0, 0, 0]) && close([...bez.slice(-3)], [1, 0, 0]) && close([...bez.slice(4 * 6, 4 * 6 + 3)], [0.5, 0.75, 0]), 'its ends and its middle: ' + [...bez.slice(4 * 6, 4 * 6 + 3)]);
  const arc = G.parseOBJ(`v 1 0 0 1\nv 1 1 0 ${Math.SQRT1_2}\nv 0 1 0 1\ncstype rat bezier\ndeg 2\ncurv 0 1 1 2 3\nparm u 0 1\nend\n`).lines[0].position;
  let off = 0; for (let i = 0; i < arc.length; i += 3) off = Math.max(off, Math.abs(Math.hypot(arc[i], arc[i + 1]) - 1));
  assert(off < 1e-6, 'a weighted Bézier is a true arc of a circle: off by ' + off);
  const spline = G.parseOBJ(square + 'cstype bspline\ndeg 3\ncurv 0 1 1 2 3 4\nparm u 0 0 0 0 1 1 1 1\nend\n', { curveSteps: 8 }).lines[0].position;
  assert(close([...spline], [...bez], 1e-5), 'a B-spline with its knots piled at both ends is that Bézier');
  const two = G.parseOBJ('v 0 0 0\nv 1 0 0\nv 2 1 0\nv 3 1 0\nv 4 0 0\ncstype bspline\ndeg 2\ncurv 0 3 1 2 3 4 5\nparm u 0 0 0 1 2 3 3 3\nend\n', { curveSteps: 4 }).lines[0].position;
  assert(two.length === 3 * 4 * 6 && close([...two.slice(0, 3)], [0, 0, 0]) && close([...two.slice(-3)], [4, 0, 0]) && close([...two.slice(4 * 6, 4 * 6 + 3)], [1.5, 0.5, 0]), 'three spans of degree two, meeting halfway between the inner corners: ' + [...two.slice(4 * 6, 4 * 6 + 3)]);
  const card = G.parseOBJ('v -1 0 0\nv 0 0 0\nv 1 1 0\nv 2 0 0\nv 3 0 0\ncstype cardinal\ndeg 3\ncurv 0 2 1 2 3 4 5\nend\n', { curveSteps: 4 }).lines[0].position;
  assert(close([...card.slice(0, 3)], [0, 0, 0]) && close([...card.slice(4 * 6, 4 * 6 + 3)], [1, 1, 0]) && close([...card.slice(-3)], [2, 0, 0]), 'a cardinal curve goes through its inner corners');
  assert(/line 4: a bspline curve of degree 3 with 2 corners and 0 knots cannot be drawn/.test(said(() => G.parseOBJ('v 0 0 0\nv 1 0 0\ncstype bspline\ncurv 0 1 1 2\nend\n'))), said(() => G.parseOBJ('v 0 0 0\nv 1 0 0\ncstype bspline\ncurv 0 1 1 2\nend\n')));
  const model = await G.loadOBJ('v 0 0 0\nv 0 0 2\nv 3 0 0\nusemtl ink\nl 1 2\nl 1 3\n', { lights, mtl: 'newmtl ink\nKd 0 1 0\n' });
  assertEqual(model.meshes.length, 0); assertEqual(model.lines.length, 1);
  const line = model.lines[0];
  assert(model.scene.children.includes(line) && line.geometry.mode === 'lines' && line.geometry.count === 4 && close(line.material.uniforms.uColor.value.slice(0, 3), [0, 1, 0]), 'two stretches in the scene, green: ' + line.geometry.mode + ' ' + line.geometry.count);
  assert(close(model.bounds.min, [0, 0, 0]) && close(model.bounds.max, [3, 0, 2]) && close(model.bounds.center, [1.5, 0, 1]), 'the lines count in the bounds: ' + JSON.stringify(model.bounds));
  const stood = await G.loadOBJ('v 0 0 0\nv 0 0 2\nl 1 2\n', { lights, mtl: false, up: 'z' });
  assert(close(stood.bounds.max, [0, 2, 0]), 'z up: the line stands');
  model.dispose(); stood.dispose();
});

t('FMT2: parseMTL: colours made linear, a shininess as roughness, Pr over Ns, Tr as what d is not, pictures with their options passed over and a path from another machine kept as written', async () => {
  const { G } = await glForTests(), m = G.parseMTL(MTL);
  assertEqual(Object.keys(m).join(), 'red,blue');
  assert(near(m.red.color, [1, 0, 0]) && Math.abs(m.red.roughness - 0.5) < 1e-9 && near(m.red.emissive, [lin(0.5), lin(0.5), lin(0.5)]) && m.red.metalness === 0 && m.red.opacity === 1, 'red: Ns 250 is roughness 0.5: ' + JSON.stringify(m.red));
  assertEqual(JSON.stringify([m.red.map, m.red.clamp, m.red.bump, m.red.normalMap]), '["wood grain.png",true,"bumps.png","C:\\\\art\\\\normals.png"]', 'pictures: options passed over, a name with a space kept whole');
  assert(m.blue.roughness === 0.3 && m.blue.metalness === 1 && Math.abs(m.blue.opacity - 0.75) < 1e-9 && m.blue.map === null, 'blue: Pr counts, not the Ns after it; Tr 0.25 is three quarters there: ' + JSON.stringify(m.blue));
  assertEqual(JSON.stringify(G.parseMTL('Kd 1 0 0\n# nothing named\n')), '{}', 'numbers before any name belong to nothing');
});

// a tetrahedron: four triangles, each facing out
const TETRA = [[0, 0, 0, 0, 1, 0, 1, 0, 0], [0, 0, 0, 1, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1]];
function binarySTL(tris, { head = 'made in a test', bits = () => 0 } = {}) {
  const bytes = new Uint8Array(84 + tris.length * 50), view = new DataView(bytes.buffer);
  for (let i = 0; i < head.length; i++) bytes[i] = typeof head === 'string' ? head.charCodeAt(i) : head[i];
  view.setUint32(80, tris.length, true);
  tris.forEach((tri, n) => { const o = 84 + n * 50; for (let k = 0; k < 9; k++) view.setFloat32(o + 12 + k * 4, tri[k], true); view.setUint16(o + 48, bits(n), true); });
  return bytes;
}
const writtenSTL = (tris, name = 'tetra') => `solid ${name}\n` + tris.map((p) => ` facet normal 0 0 0\n  outer loop\n   vertex ${p[0]} ${p[1]} ${p[2]}\n   vertex ${p[3]} ${p[4]} ${p[5]}\n   vertex ${p[6]} ${p[7].toExponential()} ${p[8]}\n  endloop\n endfacet\n`).join('') + `endsolid ${name}\n`;

t('FMT3: parseSTL: the binary kind and the written kind give the same triangles; each normal is worked out from its corners; a binary file that begins with "solid" is still binary; Magics colours; what is not an STL is refused', async () => {
  const { G } = await glForTests(), bin = G.parseSTL(binarySTL(TETRA)), txt = G.parseSTL(writtenSTL(TETRA));
  assertEqual(bin.triangles, 4); assertEqual(txt.triangles, 4); assertEqual(txt.name, 'tetra'); assertEqual(bin.name, 'made in a test');
  assert(near(bin.position, TETRA.flat()) && near(txt.position, TETRA.flat()), 'the same corners from both');
  const k = 1 / Math.sqrt(3);
  assert(near(bin.normal.slice(0, 3), [0, 0, -1]) && near(bin.normal.slice(9, 12), [0, -1, 0]) && near(bin.normal.slice(18, 21), [-1, 0, 0]) && near(bin.normal.slice(27, 30), [k, k, k]) && near(txt.normal, bin.normal), 'every side faces out, though the files gave no normals: ' + Array.from(bin.normal.slice(27, 30)));
  assert(bin.color === null, 'no colours');
  assertEqual(G.parseSTL(binarySTL(TETRA, { head: 'solid but binary all the same' })).triangles, 4, 'a binary file may begin with "solid"');
  assertEqual(G.parseSTL(new TextEncoder().encode(writtenSTL(TETRA)).buffer).triangles, 4, 'the written kind as bytes');
  // Magics: a default colour in the header; a triangle's own five bits a colour unless its top bit says to take the default
  const head = new Uint8Array(80); [...'COLOR='].forEach((c, i) => { head[i] = c.charCodeAt(0); }); head.set([255, 128, 0, 255], 6);
  const tinted = G.parseSTL(binarySTL(TETRA, { head, bits: (n) => (n === 0 ? 0x8000 : n === 1 ? 31 : n === 2 ? 31 << 5 : 31 << 10) }));
  assert(near(tinted.color.slice(0, 3), [1, lin(128 / 255), 0]) && near(tinted.color.slice(9, 12), [1, 0, 0]) && near(tinted.color.slice(18, 21), [0, 1, 0]) && near(tinted.color.slice(27, 30), [0, 0, 1]), 'colours: the default, then red, green, blue: ' + Array.from(tinted.color.slice(0, 12)));
  // a triangle with no area keeps what the file says of it
  const thin = binarySTL([[0, 0, 0, 1, 0, 0, 2, 0, 0]]); new DataView(thin.buffer).setFloat32(84 + 4, 1, true);
  assert(near(G.parseSTL(thin).normal.slice(0, 3), [0, 1, 0]), 'a triangle with no area: the file\'s own normal');
  assert(/not an STL file/.test(said(() => G.parseSTL(new Uint8Array(200)))) && /not an STL file/.test(said(() => G.parseSTL('hello'))), 'what is not an STL is refused: ' + said(() => G.parseSTL(new Uint8Array(200))));
});

// a square of four corners with colours, normals and uv, as one face of four corners and one extra element to skip
function ply(format) {
  const rows = [[0, 0, 0, 0, 0, 1, 255, 0, 0, 0, 0], [1, 0, 0, 0, 0, 1, 0, 255, 0, 1, 0], [1, 1, 0, 0, 0, 1, 0, 0, 255, 1, 1], [0, 1, 0, 0, 0, 1, 128, 128, 128, 0, 1]];
  const head = `ply\nformat ${format} 1.0\ncomment made in a test\nelement note 2\nproperty list uchar short tags\nproperty double weight\nelement vertex 4\nproperty float x\nproperty float y\nproperty float z\nproperty float nx\nproperty float ny\nproperty float nz\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nproperty float s\nproperty float t\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n`;
  if (format === 'ascii') return head + '2 7 -7 0.5\n0 2.5\n' + rows.map((r) => r.join(' ')).join('\n') + '\n4 0 1 2 3\n';
  const little = format === 'binary_little_endian', body = new Uint8Array((1 + 4 + 8) + (1 + 8) + 4 * (24 + 3 + 8) + 1 + 16), view = new DataView(body.buffer); let o = 0;
  view.setUint8(o, 2); o += 1; view.setInt16(o, 7, little); o += 2; view.setInt16(o, -7, little); o += 2; view.setFloat64(o, 0.5, little); o += 8;
  view.setUint8(o, 0); o += 1; view.setFloat64(o, 2.5, little); o += 8;
  for (const r of rows) { for (let k = 0; k < 6; k++) { view.setFloat32(o, r[k], little); o += 4; } for (let k = 6; k < 9; k++) view.setUint8(o++, r[k]); for (let k = 9; k < 11; k++) { view.setFloat32(o, r[k], little); o += 4; } }
  view.setUint8(o, 4); o += 1; for (const i of [0, 1, 2, 3]) { view.setInt32(o, i, little); o += 4; }
  const all = new Uint8Array(head.length + body.length); all.set(new TextEncoder().encode(head)); all.set(body, head.length);
  return all;
}

t('FMT4: parsePLY: written out, and binary of either byte order, give the same mesh: corners, normals, colours made linear, uv turned, a face of four corners as two triangles, an element it has no use for skipped unharmed; strips; a cloud of points; what is wrong is said', async () => {
  const { G } = await glForTests(), kinds = ['ascii', 'binary_little_endian', 'binary_big_endian'].map((f) => G.parsePLY(ply(f)));
  for (const p of kinds) {
    assertEqual(`${p.vertices} ${p.faces} ${Array.from(p.index).join()}`, '4 1 0,1,2,0,2,3', 'four corners, one face, two triangles');
    assert(near(p.position, [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]) && near(p.normal, [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 'corners and normals');
    assert(near(p.color, [1, 0, 0, 0, 1, 0, 0, 0, 1, lin(128 / 255), lin(128 / 255), lin(128 / 255)]) && near(p.uv, [0, 1, 1, 1, 1, 0, 0, 0]), 'colours linear, uv turned: ' + Array.from(p.uv));
    assertEqual(p.comments.join(), 'made in a test'); assertEqual(p.elements.map((e) => `${e.name}:${e.count}`).join(), 'note:2,vertex:4,face:1');
  }
  // a strip of four corners with a break in it: two triangles, the second turned to face the same way; and a file with other names for things
  const strip = G.parsePLY('ply\nformat ascii 1.0\nelement vertex 5\nproperty float x\nproperty float y\nproperty float z\nelement tristrips 1\nproperty list int int vertex_indices\nend_header\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n2 2 0\n6 0 1 2 3 -1 4\n');
  assertEqual(Array.from(strip.index).join(), '0,1,2,2,1,3', 'a strip: every other triangle turned, a break starts again');
  assert(strip.normal === null && strip.color === null && strip.uv === null, 'what the file has not is null');
  const cloud = G.parsePLY('ply\r\nformat ascii 1.0\r\nelement vertex 2\r\nproperty double x\r\nproperty double y\r\nproperty double z\r\nproperty ushort diffuse_red\r\nproperty ushort diffuse_green\r\nproperty ushort diffuse_blue\r\nend_header\r\n1 2 3 65535 0 0\r\n4 5 6 0 65535 0\r\n');
  assert(cloud.index === null && near(cloud.position, [1, 2, 3, 4, 5, 6]) && near(cloud.color, [1, 0, 0, 0, 1, 0]), 'a cloud of points, lines ended the other way, colours of sixteen bits: ' + Array.from(cloud.color));
  assert(/not a PLY file/.test(said(() => G.parsePLY('plain text\n'))) && /ends before its numbers do/.test(said(() => G.parsePLY('ply\nformat ascii 1.0\nelement vertex 2\nproperty float x\nproperty float y\nproperty float z\nend_header\n0 0 0\n'))), 'not a PLY; a PLY cut short');
  assert(/a face names corner 7, and there are 3/.test(said(() => G.parsePLY('ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nelement face 1\nproperty list uchar int vertex_index\nend_header\n0 0 0\n1 0 0\n0 1 0\n3 0 1 7\n'))), 'a face that names a corner that is not there');
  const cut = ply('binary_little_endian'); assert(/ends before its numbers do/.test(said(() => G.parsePLY(cut.subarray(0, cut.length - 5)))), 'a binary file cut short');
});

t('FMT5: loadOBJ, loadSTL, loadPLY and loadDRC give what loadGLTF gives: meshes with materials that answer to the lights, bounds, find and dispose; an OBJ\'s .mtl and pictures are fetched from beside it and what is missing is named; z up is turned to stand; <Model> shows one', async () => {
  const kit = await glForTests(), { G } = kit, lights = G.createLights(), asked = [];
  const files = { '/models/things.obj': OBJ, '/models/things.mtl': MTL, '/models/wood grain.png': 'png', '/models/normals.png': 'png' };
  const fetch = async (url) => { asked.push(url); const body = files[url]; return { ok: body !== undefined, status: body !== undefined ? 200 : 404, arrayBuffer: async () => new TextEncoder().encode(body).buffer, text: async () => body, blob: async () => ({ of: url }) }; };
  const decodeImage = async (blob) => ({ width: 2, height: 2, data: new Uint8Array(16).fill(blob.of.endsWith('normals.png') ? 128 : 255) });
  const model = await G.loadOBJ('/models/things.obj', { lights, fetch, decodeImage, castShadow: true });
  assertEqual(asked.join(' '), '/models/things.obj /models/things.mtl /models/wood grain.png /models/normals.png', 'the .mtl and its pictures, from beside the file; a path from another machine by its last part');
  assertEqual(model.meshes.map((m) => `${m.name}:${m.material.name}:${m.geometry.count}`).join(' '), 'plate:red:6 fin:blue:3 fin:red:3');
  const [red, blue] = model.materials;
  assertEqual(model.materials.length, 2, 'two materials for three meshes');
  assert(red.uniforms.tMap.value && red.uniforms.tMap.value.width === 2 && red.defines.MAP === 1 && red.defines.NORMAL_MAP === 1 && near(red.uniforms.uColor.value, [1, 0, 0]) && Math.abs(red.uniforms.uSurface.value[0] - 0.5) < 1e-6, 'red: its picture, its normals, its colour, its roughness: ' + JSON.stringify(red.defines));
  assert(blue.blend === 'alpha' && Math.abs(blue.uniforms.uOpacity.value - 0.75) < 1e-6 && blue.uniforms.uSurface.value[1] === 1, 'blue: three quarters there, a metal');
  assert(near(model.bounds.min, [0, 0, -1]) && near(model.bounds.max, [3, 1, 0]) && near(model.bounds.center, [1.5, 0.5, -0.5]) && model.find('plate') === model.meshes[0] && model.meshes[0].layers === 3, 'bounds, find, and its meshes cast shadows: ' + JSON.stringify(model.bounds));
  assertEqual(model.missing.join(), '', 'nothing missing');
  assert(red.fragment.includes('shade(') && red.uniforms.uSunDir === lights.uniforms.uSunDir, 'its materials answer to the lights given');
  model.dispose();
  // what is missing is named, and the model still comes; materials given by hand; one material for all
  const bare = await G.loadOBJ(OBJ, { lights, fetch, decodeImage, baseUrl: '/nowhere/' });
  assertEqual(bare.missing.join(), 'things.mtl', 'the .mtl was not there: said, and the model is plain');
  assert(near(bare.materials[0].uniforms.uColor.value, [1, 1, 1]), 'plain white');
  const own = await G.loadOBJ(OBJ, { lights, fetch, decodeImage, mtl: 'newmtl red\nKd 0 1 0\n' });
  assert(near(own.materials[0].uniforms.uColor.value, [0, 1, 0]) && own.missing.length === 0, 'materials given as text');
  const mine = G.standard(lights, { color: '#000000' }), all = await G.loadOBJ(OBJ, { lights, fetch, material: mine, up: 'z' });
  assert(all.meshes.every((m) => m.material === mine) && all.materials.length === 1, 'one material for all of it');
  assert(near(all.meshes[0].geometry.attributes.position.data.slice(6, 9), [1, 0, -1]) && near(all.meshes[0].geometry.attributes.normal.data.slice(0, 3), [0, 1, 0]) && near(all.bounds.max, [3, 0, 0]) && near(all.bounds.min, [0, -1, -1]), 'z was up in the file: it stands, and its normals with it: ' + Array.from(all.meshes[0].geometry.attributes.position.data.slice(6, 9)));
  // STL and PLY
  const part = await G.loadSTL(binarySTL(TETRA), { lights, color: '#ff0000', metalness: 1, roughness: 0.4 });
  assert(part.meshes.length === 1 && part.meshes[0].geometry.count === 12 && near(part.materials[0].uniforms.uColor.value, [1, 0, 0]) && near(part.bounds.max, [1, 1, 1]) && part.scene.name === 'made in a test', 'an STL: one mesh of the colour asked for');
  const smooth = await G.loadSTL(writtenSTL(TETRA), { lights, smooth: 180 }), n = smooth.meshes[0].geometry.attributes.normal.data;
  assert(Math.abs(Math.hypot(n[0], n[1], n[2]) - 1) < 1e-6 && n[0] < -0.1 && n[1] < -0.1 && n[2] < -0.1, 'smooth: the corner at the origin faces away from all three sides it joins: ' + Array.from(n.slice(0, 3)));
  const scan = await G.loadPLY(ply('binary_big_endian'), { lights });
  assert(scan.meshes[0].geometry.index && scan.meshes[0].geometry.count === 6 && scan.meshes[0].geometry.attributes.color && scan.meshes[0].geometry.attributes.uv.size === 2 && scan.meshes[0].geometry.mode === 'triangles', 'a PLY: an indexed mesh with its colours and uv');
  const bent = await G.loadPLY('ply\nformat ascii 1.0\nelement vertex 4\nproperty float x\nproperty float y\nproperty float z\nelement face 2\nproperty list uchar int vertex_indices\nend_header\n0 0 0\n1 0 0\n0 1 0\n0 0 1\n3 0 1 2\n3 1 0 3\n', { lights }), bn = bent.meshes[0].geometry.attributes.normal.data, k = Math.SQRT1_2;
  assert(near(bn.slice(0, 6), [0, k, k, 0, k, k]) && near(bn.slice(6, 9), [0, 0, 1]), 'no normals in the file: rounded over the mesh: ' + Array.from(bn).map((v) => +v.toFixed(3)));
  const cloud = await G.loadPLY('ply\nformat ascii 1.0\nelement vertex 2\nproperty float x\nproperty float y\nproperty float z\nend_header\n0 0 0\n1 1 1\n', { lights, pointSize: 6 });
  assert(cloud.meshes[0].geometry.mode === 'points' && cloud.meshes[0].geometry.count === 2 && cloud.materials[0].uniforms.uPointSize.value === 6 && /gl_PointSize = uPointSize;\s*\}\s*$/.test(cloud.materials[0].vertex), 'no faces: a cloud of points, each six pixels');
  // a Draco file on its own: a mesh (its colours kept, its normals rounded where it has none, its uv turned to run down), and a cloud of points
  {
    const { encodeDraco } = await import('./draco-fixture.js'), places = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]], hues = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [128, 128, 128]];
    const position = { type: 0, id: 0, kind: 'plain', dataType: 9, values: places }, colour = { type: 2, id: 1, kind: 'integer', dataType: 2, values: hues, guess: 0 }, uv = { type: 3, id: 2, kind: 'plain', dataType: 9, values: [[0, 0], [1, 0], [0, 1], [0.25, 0.75]] };
    const mesh = await G.loadDRC(encodeDraco({ faces: [[0, 1, 2], [1, 0, 3]], attributes: [position, colour, uv] }, { walk: 'sequential' }).bytes, { lights, color: '#ff0000' }), g = mesh.meshes[0].geometry, dn = g.attributes.normal.data, kk = Math.SQRT1_2, lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    assert(mesh.meshes.length === 1 && g.mode === 'triangles' && g.index && g.count === 6 && near(mesh.bounds.max, [1, 1, 1]) && near(mesh.materials[0].uniforms.uColor.value, [1, 0, 0]), 'a .drc mesh: one indexed mesh of the colour asked for');
    assert(near(dn.slice(0, 6), [0, kk, kk, 0, kk, kk]) && near(dn.slice(6, 9), [0, 0, 1]), 'no normals in the file: rounded over the mesh: ' + Array.from(dn).map((v) => +v.toFixed(3)));
    assert(near(g.attributes.color.data.slice(0, 3), [1, 0, 0]) && near(g.attributes.color.data.slice(9, 12), [lin(128 / 255), lin(128 / 255), lin(128 / 255)]) && near(g.attributes.uv.data, [0, 1, 1, 1, 0, 0, 0.25, 0.25]), 'its colours, made linear, and its uv with v running down: ' + Array.from(g.attributes.uv.data));
    const walked = await G.loadDRC(encodeDraco({ faces: [[0, 1, 2], [1, 0, 3]], attributes: [{ type: 0, id: 0, kind: 'quantized', bits: 12, values: places, guess: 1 }] }, { walk: 'standard' }).bytes.buffer, { lights, up: 'z' });
    assert(walked.meshes[0].geometry.count === 6 && near(walked.bounds.max, [1, 1, 0], 1e-3) && near(walked.bounds.min, [0, 0, -1], 1e-3), 'a mesh told as a walk, given as an ArrayBuffer, with z up in the file: ' + walked.bounds.max.map((v) => +v.toFixed(3)));
    const dots = await G.loadDRC(encodeDraco({ faces: [], attributes: [position, colour] }, { cloud: true, minor: 3 }).bytes, { lights, pointSize: 5 }), dg = dots.meshes[0].geometry;
    assert(dg.mode === 'points' && dg.count === 4 && !dg.index && !dg.attributes.normal && dots.materials[0].uniforms.uPointSize.value === 5 && near(dg.attributes.color.data.slice(3, 6), [0, 1, 0]), 'a .drc with no triangles: a cloud of points, each five pixels, with its colours');
    let no = ''; try { await G.loadDRC(encodeDraco({ faces: [], attributes: [position] }, { cloud: true, tree: true }).bytes, { lights }); } catch (e) { no = e.message; }
    let text = ''; try { await G.loadDRC('DRACO\nnot bytes', { lights }); } catch (e) { text = e.message; }
    assert(/k-d tree/.test(no) && /loadDRC: a Draco file is bytes, not text/.test(text), 'a cloud packed as a k-d tree, and text, are refused in words: ' + no + ' | ' + text);
    mesh.dispose(); walked.dispose(); dots.dispose();
  }
  let refused = ''; try { await G.loadSTL('/models/none.stl', { lights, fetch }); } catch (e) { refused = e.message; }
  assert(/loadSTL: \/models\/none.stl: 404/.test(refused), 'a file that is not there: ' + refused);
  // a <Model> shows what they give
  globalThis.__fmt = { part };
  const m = await kit.mountWith(`
    component App() {
      render {
        <Scene camera={ { position: [0, 0, 5] } } onCreated={ globalThis.__created }>
          <Model src={ globalThis.__fmt.part } onLoad={ (model, animator) => { globalThis.__fmt.loaded = [model, animator] } } />
        </Scene>
      }
    }`, {}, 'Model');
  await flush();
  const api = m.api(); let found = false; const walk = (node) => { if (node === part.scene) found = true; node.children.forEach(walk); }; walk(api.scene);
  assert(found && globalThis.__fmt.loaded?.[0] === part && globalThis.__fmt.loaded[1], 'in the scene, and onLoad told, with an animator that has nothing to play');
  m.unmount(); delete globalThis.__fmt;
  for (const x of [bare, own, all, part, smooth, scan, bent, cloud]) x.dispose();
});
