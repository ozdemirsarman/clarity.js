/**
 * A small .glb written by hand, for the glTF tests (tests/runtime/gltf.js and the E2E bench): a
 * ribbon two units tall bound to two bones, with three animations (a bend joined by straight
 * lines, a hop in steps, a sway on a curve), a flag beside it drawn as a strip with no normals,
 * and every way of storing numbers the loader has to read: interleaved floats, normalised
 * shorts and bytes, a sparse accessor, a node given as a matrix, a picture inside the file.
 */

const F = 5126, U8 = 5121, U16 = 5123;

export function makeGLB({ png = null, required = [] } = {}) {
  const chunks = [], views = [], accessors = [];
  let length = 0;
  const view = (typed, extra = {}) => {
    const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - (length % 4)) % 4;
    if (pad) { chunks.push(new Uint8Array(pad)); length += pad; }
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.byteLength, ...extra });
    chunks.push(bytes); length += bytes.byteLength;
    return views.length - 1;
  };
  const accessor = (a) => accessors.push(a) - 1;
  const put = (typed, componentType, type, extra = {}) => accessor({ bufferView: view(typed), componentType, type, count: typed.length / { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type], ...extra });

  // the ribbon: three rows of two corners, position and normal woven into one run of bytes
  const rows = [0, 1, 2], woven = new Float32Array(6 * 6);
  rows.forEach((y, r) => [-0.25, 0.25].forEach((x, k) => woven.set([x, y, 0, 0, 0, 1], (r * 2 + k) * 6)));
  const wovenView = view(woven, { byteStride: 24 });
  const POSITION = accessor({ bufferView: wovenView, byteOffset: 0, componentType: F, type: 'VEC3', count: 6, min: [-0.25, 0, 0], max: [0.25, 2, 0] });
  const NORMAL = accessor({ bufferView: wovenView, byteOffset: 12, componentType: F, type: 'VEC3', count: 6 });
  const TEXCOORD_0 = put(new Uint16Array([0, 65535, 65535, 65535, 0, 32768, 65535, 32768, 0, 0, 65535, 0]), U16, 'VEC2', { normalized: true });
  const COLOR_0 = put(new Uint8Array([255, 0, 0, 255, 255, 0, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 255, 255]), U8, 'VEC4', { normalized: true });
  const JOINTS_0 = put(new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), U8, 'VEC4');
  const WEIGHTS_0 = put(new Uint8Array([255, 0, 0, 0, 255, 0, 0, 0, 128, 127, 0, 0, 128, 127, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0]), U8, 'VEC4', { normalized: true });
  const indices = put(new Uint16Array([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5]), U16, 'SCALAR');
  const inverse = put(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1, 0, 1]), F, 'MAT4');

  // the flag: a strip of four corners with no normals; one corner is moved by a sparse accessor
  const flagBase = view(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 9, 9, 9]));
  const sparseIndex = view(new Uint8Array([3])), sparseValue = view(new Float32Array([1, 1, 0]));
  const flagPosition = accessor({ bufferView: flagBase, componentType: F, type: 'VEC3', count: 4, min: [0, 0, 0], max: [1, 1, 0], sparse: { count: 1, indices: { bufferView: sparseIndex, componentType: U8 }, values: { bufferView: sparseValue } } });

  // three animations
  const half = Math.SQRT1_2;
  const bendT = put(new Float32Array([0, 1]), F, 'SCALAR', { min: [0], max: [1] }), bendV = put(new Float32Array([0, 0, 0, 1, 0, 0, half, half]), F, 'VEC4');
  const hopT = put(new Float32Array([0, 0.5, 1]), F, 'SCALAR', { min: [0], max: [1] }), hopV = put(new Float32Array([0, 0, 0, 0, 1, 0, 0, 0, 0]), F, 'VEC3');
  const swayT = put(new Float32Array([0, 2]), F, 'SCALAR', { min: [0], max: [2] }), swayV = put(new Float32Array([0, 0, 0, 0, 0, 0, 2, 0, 0, /* then: slope in, value, slope out */ 4, 0, 0, 2, 0, 0, 0, 0, 0]), F, 'VEC3');

  const json = {
    asset: { version: '2.0', generator: 'clarity tests' },
    scene: 0, scenes: [{ name: 'Fixture', nodes: [0] }],
    nodes: [
      { name: 'Rig', children: [1, 2, 4] },
      { name: 'Bar', mesh: 0, skin: 0 },
      { name: 'Root', children: [3] },
      { name: 'Tip', translation: [0, 1, 0] },
      { name: 'Flag', mesh: 1, matrix: [0, 2, 0, 0, -2, 0, 0, 0, 0, 0, 2, 0, 4, 0.5, -1, 1] },     // turned a quarter round z, twice the size, moved
    ],
    meshes: [
      { name: 'Ribbon', primitives: [{ attributes: { POSITION, NORMAL, TEXCOORD_0, COLOR_0, JOINTS_0, WEIGHTS_0 }, indices, material: 0 }] },
      { name: 'Flag', primitives: [{ attributes: { POSITION: flagPosition }, mode: 5, material: 1 }] },
    ],
    skins: [{ joints: [2, 3], inverseBindMatrices: inverse }],
    materials: [
      { name: 'Cloth', doubleSided: true, emissiveFactor: [0.1, 0, 0], pbrMetallicRoughness: { baseColorFactor: [1, 0.5, 0.25, 1], metallicFactor: 0, roughnessFactor: 0.6, ...(png ? { baseColorTexture: { index: 0 } } : {}) } },
      { name: 'Net', alphaMode: 'MASK', alphaCutoff: 0.4, pbrMetallicRoughness: { baseColorFactor: [0.2, 0.4, 1, 1], metallicFactor: 1 } },
    ],
    animations: [
      { name: 'Bend', samplers: [{ input: bendT, output: bendV }], channels: [{ sampler: 0, target: { node: 3, path: 'rotation' } }] },
      { name: 'Hop', samplers: [{ input: hopT, output: hopV, interpolation: 'STEP' }], channels: [{ sampler: 0, target: { node: 2, path: 'translation' } }] },
      { name: 'Sway', samplers: [{ input: swayT, output: swayV, interpolation: 'CUBICSPLINE' }], channels: [{ sampler: 0, target: { node: 2, path: 'translation' } }, { sampler: 0, target: { node: 1, path: 'weights' } }] },
    ],
    accessors, bufferViews: views,
  };
  if (required.length) { json.extensionsRequired = required; json.extensionsUsed = required; }
  if (png) { json.images = [{ bufferView: view(png), mimeType: 'image/png' }]; json.samplers = [{ magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }]; json.textures = [{ source: 0, sampler: 0 }]; }
  json.buffers = [{ byteLength: length }];

  const bin = new Uint8Array(length + ((4 - (length % 4)) % 4));
  let at = 0;
  for (const c of chunks) { bin.set(c, at); at += c.byteLength; }
  let text = new TextEncoder().encode(JSON.stringify(json));
  if (text.byteLength % 4) { const padded = new Uint8Array(text.byteLength + 4 - (text.byteLength % 4)).fill(0x20); padded.set(text); text = padded; }
  const out = new Uint8Array(12 + 8 + text.byteLength + 8 + bin.byteLength), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.byteLength, true);
  dv.setUint32(12, text.byteLength, true); dv.setUint32(16, 0x4e4f534a, true); out.set(text, 20);
  dv.setUint32(20 + text.byteLength, bin.byteLength, true); dv.setUint32(24 + text.byteLength, 0x004e4942, true); out.set(bin, 28 + text.byteLength);
  return { glb: out, json, bin };
}

/** A small .glb written here: `build(put)` gives the JSON, `put(typed, componentType, type)` stores numbers and gives their accessor. */
export function tinyGLB(build) {
  const chunks = [], views = [], accessors = [];
  let length = 0;
  const put = (typed, componentType, type, extra = {}) => {
    const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - (length % 4)) % 4;
    if (pad) { chunks.push(new Uint8Array(pad)); length += pad; }
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.byteLength }); chunks.push(bytes); length += bytes.byteLength;
    return accessors.push({ bufferView: views.length - 1, componentType, type, count: typed.length / { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type], ...extra }) - 1;
  };
  const json = { asset: { version: '2.0' }, ...build(put), accessors, bufferViews: views, buffers: [{ byteLength: length }] };
  const bin = new Uint8Array(length + ((4 - (length % 4)) % 4));
  let at = 0;
  for (const c of chunks) { bin.set(c, at); at += c.byteLength; }
  let text = new TextEncoder().encode(JSON.stringify(json));
  if (text.byteLength % 4) { const padded = new Uint8Array(text.byteLength + 4 - (text.byteLength % 4)).fill(0x20); padded.set(text); text = padded; }
  const out = new Uint8Array(28 + text.byteLength + bin.byteLength), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.byteLength, true);
  dv.setUint32(12, text.byteLength, true); dv.setUint32(16, 0x4e4f534a, true); out.set(text, 20);
  dv.setUint32(20 + text.byteLength, bin.byteLength, true); dv.setUint32(24 + text.byteLength, 0x004e4942, true); out.set(bin, 28 + text.byteLength);
  return out;
}

// a face of four corners with two other shapes (a smile lifts the top two corners and leans the normals; a blink pulls the first corner aside),
// used by two nodes at different weights; a mesh with four shapes; a camera and two lights kept in the file
export const faceGLB = () => tinyGLB((put) => {
  const F = 5126, quad = put(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), F, 'VEC3', { min: [-1, 0, 0], max: [1, 1, 0] }), up = put(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), F, 'VEC3');
  const index = put(new Uint16Array([0, 1, 2, 2, 1, 3]), 5123, 'SCALAR');
  const smile = put(new Float32Array([0, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0.5, 0]), F, 'VEC3'), lean = put(new Float32Array([0, 0.2, 0, 0, 0.2, 0, 0, 0.2, 0, 0, 0.2, 0]), F, 'VEC3');
  const blink = put(new Float32Array([-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), F, 'VEC3');
  const four = [0, 1, 2, 3].map((k) => put(Float32Array.from({ length: 12 }, (_, i) => (i === k * 3 + 2 ? 1 : 0)), F, 'VEC3'));       // shape k pushes corner k out by one
  const t01 = put(new Float32Array([0, 1]), F, 'SCALAR', { min: [0], max: [1] });
  const grin = put(new Float32Array([0, 0, 1, 0.25]), F, 'SCALAR'), count = put(new Float32Array([0, 0, 0, 0, 1, 0, 0, 0]), F, 'SCALAR');
  return {
    scene: 0, scenes: [{ nodes: [0, 1, 2, 3, 4, 5] }],
    nodes: [
      { name: 'Face', mesh: 0 }, { name: 'Twin', mesh: 0, weights: [1, 0], translation: [3, 0, 0] }, { name: 'Four', mesh: 1 },
      { name: 'Eye', camera: 0, translation: [0, 1, 5] }, { name: 'Lamp', translation: [0, 3, 0], extensions: { KHR_lights_punctual: { light: 0 } } }, { name: 'Sun', extensions: { KHR_lights_punctual: { light: 1 } } },
    ],
    meshes: [
      { primitives: [{ attributes: { POSITION: quad, NORMAL: up }, indices: index, targets: [{ POSITION: smile, NORMAL: lean }, { POSITION: blink }] }], weights: [0, 0.5], extras: { targetNames: ['smile', 'blink'] } },
      { primitives: [{ attributes: { POSITION: quad }, indices: index, targets: four.map((POSITION) => ({ POSITION })) }] },
    ],
    cameras: [{ type: 'perspective', perspective: { yfov: Math.PI / 3, aspectRatio: 1.5, znear: 0.1, zfar: 50 } }],
    extensionsUsed: ['KHR_lights_punctual'],
    extensions: { KHR_lights_punctual: { lights: [{ name: 'spot', type: 'spot', color: [1, 0.5, 0.25], intensity: 40, range: 9, spot: { innerConeAngle: 0.2, outerConeAngle: 0.5 } }, { type: 'directional', intensity: 3 }] } },
    animations: [
      { name: 'Grin', samplers: [{ input: t01, output: grin }], channels: [{ sampler: 0, target: { node: 0, path: 'weights' } }] },
      { name: 'Count', samplers: [{ input: t01, output: count }], channels: [{ sampler: 0, target: { node: 2, path: 'weights' } }] },
    ],
  };
});
