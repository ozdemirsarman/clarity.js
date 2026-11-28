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
