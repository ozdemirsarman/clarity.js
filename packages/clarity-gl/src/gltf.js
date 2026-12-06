// @clarity-js/gl — glTF 2.0: models made elsewhere (Blender, a scanner, a generator), with their
// materials, their skeletons and their animations.
//
//   const model = await loadGLTF('/models/fox.glb', { lights })     // a .glb, a .gltf, bytes, parsed JSON, or a model the build packed
//   root.add(model.scene)                                            // or <Primitive object={ model.scene } />, or <Model src="…" />
//   const anim = createAnimator(model); anim.play('Run')             // ./animation.js
//   frame((dt) => anim.update(dt))
//
// What is read: meshes (triangles, lines, points; indices; normals, uv, vertex colours), the node
// tree, metallic-roughness materials with their pictures (base colour, normal, metal/rough,
// emissive, occlusion; alpha blend and cut-out; double-sided; unlit; a clear coat and the sheen of
// cloth by their numbers), skins, morph targets (a face's
// expressions: `model.morphs` names them, `model.morph('smile', 0.8)` sets one), the cameras and
// lights kept in the file (`model.cameras`, `model.lights`), and animations of position, rotation,
// scale and morph weights (step, linear and cubic). Files packed by meshoptimizer (gltfpack,
// glTF-Transform: EXT_meshopt_compression, KHR_meshopt_compression) are opened by a decoder that
// is fetched only for them, and a transform on a material's pictures (KHR_texture_transform) is
// put into the mesh's own coordinates. Pictures in KTX2 files (KHR_texture_basisu) are opened by ktx2.js once a page has
// called useKTX2(): UASTC and ETC1S both. Meshes packed by Draco (KHR_draco_mesh_compression) are opened by a decoder
// of the package's own (draco.js), fetched only by a model that has them.

import { Geometry, Texture, Node, Skin } from './gl.js';
import { standard, textured, basic, createLights } from './lit.js';
import { physical } from './surfaces.js';
import { mat4 } from './math.js';
import { readers } from './readers.js';

const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
const ARRAYS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const GET = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' };
const UNIT = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const packedBy = (x) => x && x.extensions && (x.extensions.KHR_meshopt_compression || x.extensions.EXT_meshopt_compression);
const PATHS = { translation: 'position', rotation: 'quaternion', scale: 'scale', weights: 'weights' };

/**
 * A geometry that has other shapes (`geometry.morph`: for each, how far every corner moves and
 * how its normal turns) is put at these weights: 0 is its own shape, 1 is the other one whole.
 * The corners are moved here and sent to the GPU again, so shadows, clicks and bounds follow.
 */
export function blendShapes(geometry, weights) {
  const m = geometry.morph;
  if (!m) return geometry;
  const P = geometry.attributes.position, N = geometry.attributes.normal && m.base.normal ? geometry.attributes.normal : null;
  P.data.set(m.base.position); if (N) N.data.set(m.base.normal);
  for (let t = 0; t < m.position.length; t++) {
    const w = weights[t] || 0;
    if (!w) continue;
    const d = m.position[t], dn = N && m.normal[t];
    if (d) { const o = P.data; for (let i = 0; i < d.length; i++) o[i] += d[i] * w; }
    if (dn) { const o = N.data; for (let i = 0; i < dn.length; i++) o[i] += dn[i] * w; }
  }
  P.version++; if (N) N.version++;
  return geometry;
}

/** The two parts of a .glb file: its JSON, and the bytes its buffers point into. */
export function parseGLB(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength);
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67) throw new Error('[clarity-gl] not a .glb file');
  let at = 12, json = null, bin = null;
  while (at + 8 <= u8.byteLength) {
    const length = v.getUint32(at, true), type = v.getUint32(at + 4, true), chunk = u8.subarray(at + 8, at + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(chunk)); else if (type === 0x004e4942) bin = chunk;
    at += 8 + length + ((4 - (length % 4)) % 4);
  }
  if (!json) throw new Error('[clarity-gl] a .glb file with no JSON in it');
  return { json, bin };
}

function dataUri(uri) {
  const comma = uri.indexOf(','), body = uri.slice(comma + 1);
  if (!/;base64/i.test(uri.slice(0, comma))) return new TextEncoder().encode(decodeURIComponent(body));
  if (typeof atob === 'function') { const s = atob(body), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
  return new Uint8Array(Buffer.from(body, 'base64'));
}
/** A matrix → where, which way, how big (the three a Node keeps). */
function decompose(m, position, quaternion, scale) {
  position[0] = m[12]; position[1] = m[13]; position[2] = m[14];
  let sx = Math.hypot(m[0], m[1], m[2]); const sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
  if (m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]) < 0) sx = -sx;      // mirrored
  scale[0] = sx; scale[1] = sy; scale[2] = sz;
  const a = m[0] / sx, b = m[4] / sy, c = m[8] / sz, d = m[1] / sx, e = m[5] / sy, f = m[9] / sz, g = m[2] / sx, h = m[6] / sy, i = m[10] / sz, t = a + e + i;
  let x, y, z, w;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (h - f) / s; y = (c - g) / s; z = (d - b) / s; }
  else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; w = (h - f) / s; x = s / 4; y = (b + d) / s; z = (c + g) / s; }
  else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; w = (c - g) / s; x = (b + d) / s; y = s / 4; z = (f + h) / s; }
  else { const s = Math.sqrt(1 + i - a - e) * 2; w = (d - b) / s; x = (c + g) / s; y = (f + h) / s; z = s / 4; }
  quaternion[0] = x; quaternion[1] = y; quaternion[2] = z; quaternion[3] = w;
}

/**
 * Load a model. source: a URL, the bytes of a .glb or .gltf (ArrayBuffer, Uint8Array), or glTF JSON
 * already parsed. Options:
 *   lights        the lights its materials answer to (createLights(), or a <Scene>'s `api.lights`); without them it brings its own, unlit until you set them
 *   castShadow    its meshes cast the sun's shadow; receiveShadow: and it falls on them
 *   baseUrl       where the file's other files are (a .gltf with a .bin and pictures beside it); a URL source knows this itself
 *   fetch         your own way to get them: (url) → Promise<Response>
 *   decodeImage   your own way to open a picture: (blob) → Promise<ImageBitmap | canvas | { width, height, data }>
 *   anisotropy    how sharp its pictures stay on a surface seen at a low angle: 1 (as it was) … 16
 * Returns { scene, nodes, meshes, materials, skins, clips, names, bounds, json, dispose() }.
 */
export async function loadGLTF(source, { lights = null, castShadow = false, receiveShadow = false, baseUrl = '', fetch: get = globalThis.fetch, decodeImage = null, renderer = null, anisotropy = 1 } = {}) {
  let json = null, bin = null;
  // pictures the build took out of the model and packed for the GPU (what importing a model gives says where they are)
  // The module also hands over what opens them (openPicture), so a page whose models carry their pictures inside has none of that code.
  const outside = source && typeof source === 'object' && Array.isArray(source.pictures) && source.pictures.some(Boolean) ? source.pictures : null, open = outside && source.openPicture;
  if (source && typeof source === 'object' && typeof source.url === 'string' && !source.asset) { baseUrl ||= source.url; source = source.url; }      // what importing a model gives, with the asset step in the build
  if (typeof source === 'string') {
    const res = await get(source);
    if (!res.ok) throw new Error(`[clarity-gl] could not load ${source}: ${res.status}`);
    baseUrl ||= source;
    source = await res.arrayBuffer();
  }
  if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) {
    const u8 = source instanceof Uint8Array ? source : new Uint8Array(source.buffer ?? source, source.byteOffset ?? 0, source.byteLength);
    if (u8[0] === 0x43 && u8[1] === 0x4c && u8[2] === 0x4d && u8[3] === 0x31) ({ json, bin } = await (await import('./unpack.js')).unpackModel(u8));       // packed by the build: opened into plain glTF
    else if (u8[0] === 0x67 && u8[1] === 0x6c && u8[2] === 0x54 && u8[3] === 0x46) ({ json, bin } = parseGLB(u8)); else json = JSON.parse(new TextDecoder().decode(u8));
  } else if (source && source.json && source.bin) ({ json, bin } = source);
  else json = source;
  if (!json?.asset) throw new Error('[clarity-gl] this is not glTF');
  lights ||= createLights();

  const resolve = (uri) => { try { return new URL(uri, new URL(baseUrl, globalThis.location?.href ?? 'file:///')).href; } catch { return uri; } };
  const file = async (uri) => { if (uri.startsWith('data:')) return dataUri(uri); const res = await get(resolve(uri)); if (!res.ok) throw new Error(`[clarity-gl] could not load ${uri}: ${res.status}`); return new Uint8Array(await res.arrayBuffer()); };
  // a buffer that only stands in for packed views (for loaders that cannot open them) is not fetched
  const buffers = await Promise.all((json.buffers || []).map((b, i) => (packedBy(b)?.fallback ? new Uint8Array(0) : b.uri ? file(b.uri) : i === 0 && bin ? bin : new Uint8Array(b.byteLength))));
  // views packed by meshoptimizer are opened once, here; the decoder comes only with a file that needs it
  const unpacked = new Map(), packedViews = (json.bufferViews || []).filter(packedBy);
  if (packedViews.length) {
    const { unpackMeshopt } = await import('./meshopt.js');
    for (const view of packedViews) {
      const m = packedBy(view), from = buffers[m.buffer];
      if (!from || (m.byteOffset || 0) + m.byteLength > from.byteLength) throw new Error('[clarity-gl] a packed view of this model points outside its buffer');
      unpacked.set(view, unpackMeshopt(from.subarray(m.byteOffset || 0, (m.byteOffset || 0) + m.byteLength), { count: m.count, byteStride: m.byteStride, mode: m.mode || 'ATTRIBUTES', filter: m.filter || 'NONE' }));
    }
  }
  // meshes packed by Draco are opened once, here too, and their decoder likewise comes only with a file that has them
  const drawn = new Map(), packedPrims = (json.meshes || []).flatMap((m) => m.primitives || []).filter((p) => p.extensions?.KHR_draco_mesh_compression);
  if (packedPrims.length) {
    const { decodeDraco } = await import('./draco.js');
    for (const prim of packedPrims) {
      const d = prim.extensions.KHR_draco_mesh_compression, view = (json.bufferViews || [])[d.bufferView], open = view && unpacked.get(view), from = open || (view && buffers[view.buffer]), at = open ? 0 : view?.byteOffset || 0;
      if (!from || at + view.byteLength > from.byteLength) throw new Error('[clarity-gl] a Draco mesh of this model points outside its buffer');
      const mesh = decodeDraco(from.subarray(at, at + view.byteLength)), named = { index: mesh.faces };
      for (const [name, id] of Object.entries(d.attributes || {})) {
        const a = mesh.attributes.find((x) => x.id === id);
        if (!a) throw new Error(`[clarity-gl] a Draco mesh of this model does not hold the ${name} it is said to hold`);
        named[name] = a.data;
      }
      drawn.set(prim, named);
    }
  }

  // ── accessors: numbers in the buffers ─────────────────────────────────────────────────
  function numbers(view, offset, type, size, count) {
    const open = unpacked.get(view);
    const A = ARRAYS[type], n = count * size, buf = open || buffers[view.buffer], at = buf.byteOffset + (open ? 0 : view.byteOffset || 0) + offset, step = view.byteStride || 0, bytes = A.BYTES_PER_ELEMENT;
    if (!step || step === size * bytes) return at % bytes === 0 ? new A(buf.buffer, at, n) : new A(buf.buffer.slice(at, at + n * bytes));
    const out = new A(n), dv = new DataView(buf.buffer, at), get = GET[type];                      // interleaved with other things
    for (let i = 0; i < count; i++) for (let c = 0; c < size; c++) out[i * size + c] = dv[get](i * step + c * bytes, true);
    return out;
  }
  /** An accessor's numbers. float: as a Float32Array, with normalised integers brought to −1 … 1. given: the numbers themselves, where a packed mesh has been opened. */
  function read(index, float = false, given = null) {
    const a = json.accessors[index], size = SIZES[a.type], A = ARRAYS[a.componentType];
    let out = given ? (given instanceof A ? given : new A(given)) : a.bufferView != null ? numbers(json.bufferViews[a.bufferView], a.byteOffset || 0, a.componentType, size, a.count) : new A(a.count * size);
    if (a.sparse) {                                  // a few values that replace the ones underneath
      out = out.slice();
      const s = a.sparse, which = numbers(json.bufferViews[s.indices.bufferView], s.indices.byteOffset || 0, s.indices.componentType, 1, s.count), values = numbers(json.bufferViews[s.values.bufferView], s.values.byteOffset || 0, a.componentType, size, s.count);
      for (let i = 0; i < s.count; i++) for (let c = 0; c < size; c++) out[which[i] * size + c] = values[i * size + c];
    }
    if (!float || out instanceof Float32Array) return out;
    const f = new Float32Array(out.length), k = a.normalized ? 1 / UNIT[a.componentType] : 1;
    for (let i = 0; i < f.length; i++) f[i] = Math.max(out[i] * k, a.normalized ? -1 : -Infinity);
    return f;
  }

  // ── pictures ─────────────────────────────────────────────────────────────────────
  decodeImage ||= typeof createImageBitmap === 'function' ? (blob) => createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) : null;
  const images = (json.images || []).map((img, i) => (async () => {
    const ref = outside && outside[i];
    if (ref) {
      // the kind this GPU reads, as it is; where it reads neither (or nothing was handed over to open packed ones), the picture itself
      try {
        if (open) return await open(ref, { renderer, fetch: get, decodeImage });
        const res = await get(ref.src);
        if (!res.ok) throw new Error(`could not load ${ref.src}: ${res.status}`);
        return decodeImage ? await decodeImage(await res.blob()) : null;
      } catch (e) { console.warn('[clarity-gl] a picture of the model could not be opened:', e?.message ?? e); return null; }
    }
    const ktx = img.mimeType === 'image/ktx2' || /\.ktx2$/i.test(img.uri || '');
    if (!decodeImage && !ktx) return null;
    try {
      const bytes = img.bufferView != null ? (() => { const v = json.bufferViews[img.bufferView], b = buffers[v.buffer]; return b.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); })() : await file(img.uri);
      if (ktx) {
        // a KTX2 picture (KHR_texture_basisu): opened by its own reader, which a page adds with useKTX2(). Whether it holds colours is for the material to say
        if (!readers.ktx2) throw new Error('it is a KTX2 file: call useKTX2() once (import { useKTX2 } from \'@clarity-js/gl\') for models to read those');
        const k = await readers.ktx2(bytes, { renderer, rgba: true });
        return k.packed ? { packed: { width: k.width, height: k.height, format: k.format, levels: k.data } } : { width: k.width, height: k.height, data: k.data };
      }
      return await decodeImage(new Blob([bytes], { type: img.mimeType || (img.uri?.endsWith('.jpg') || img.uri?.endsWith('.jpeg') ? 'image/jpeg' : 'image/png') }));
    } catch (e) { console.warn('[clarity-gl] a picture in the model could not be opened:', e?.message ?? e); return null; }
  })());
  const opened = await Promise.all(images), textures = new Map();
  /** The Texture for { index } in a material: colours as written (srgb) or plain numbers (normals, roughness). */
  function picture(ref, srgb) {
    if (!ref) return null;
    const t = json.textures?.[ref.index], img = t ? opened[t.extensions?.KHR_texture_basisu?.source ?? t.source ?? t.extensions?.EXT_texture_webp?.source] : null;
    if (!img) return null;
    const key = ref.index + (srgb ? 's' : 'l');
    if (!textures.has(key)) {
      const s = json.samplers?.[t.sampler] || {}, clamp = s.wrapS === 33071 && s.wrapT === 33071, smooth = s.minFilter !== 9728 && s.minFilter !== 9729;
      if (img.packed) textures.set(key, new Texture({ width: img.packed.width, height: img.packed.height, data: img.packed.levels, format: img.packed.format, srgb: img.packed.srgb ?? srgb, filter: s.magFilter === 9728 ? 'nearest' : 'linear', wrap: clamp ? 'clamp' : 'repeat', mipmap: smooth && img.packed.levels.length > 1, anisotropy }));
      else textures.set(key, new Texture({ width: img.width, height: img.height, data: img.data ?? img, format: srgb ? 'srgb8' : 'rgba8', filter: s.magFilter === 9728 ? 'nearest' : 'linear', wrap: clamp ? 'clamp' : 'repeat', mipmap: smooth, anisotropy }));
    }
    return textures.get(key);
  }

  // ── materials ────────────────────────────────────────────────────────────────────
  const made = new Map(), variantNames = (json.extensions?.KHR_materials_variants?.variants || []).map((v, i) => v.name ?? `variant ${i + 1}`), dressed = [];
  let wearing = null;
  function surface(index, flat) {
    const key = index + (flat ? 'f' : '');
    if (made.has(key)) return made.get(key);
    const def = json.materials?.[index] || {}, pbr = def.pbrMetallicRoughness || {}, c = pbr.baseColorFactor || [1, 1, 1, 1], mode = def.alphaMode || 'OPAQUE';
    const common = { color: [c[0], c[1], c[2]], opacity: mode === 'BLEND' ? c[3] : 1, side: def.doubleSided ? 'double' : 'front' };
    let mat;
    if (def.extensions?.KHR_materials_unlit) mat = basic(lights, common);
    else {
      const lit = { ...common, flatShading: flat, receiveShadow, roughness: pbr.roughnessFactor ?? 1, metalness: pbr.metallicFactor ?? 1,
        emissive: def.emissiveFactor || [0, 0, 0], emissiveIntensity: def.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1 };
      const pictures = { map: picture(pbr.baseColorTexture, true), surfaceMap: picture(pbr.metallicRoughnessTexture, false), normalMap: picture(def.normalTexture, false), emissiveMap: picture(def.emissiveTexture, true), occlusionMap: picture(def.occlusionTexture, false) };
      // a clear coat, the sheen of cloth, a film of colours, glints drawn out (KHR_materials_clearcoat, _sheen, _iridescence, _anisotropy:
      // their numbers, and the pictures of how much coat there is and how rough, how much film and how thick), and how strongly a
      // surface that is not a metal throws light back (KHR_materials_specular, and _ior on a thing light does not go through)
      const ext = def.extensions || {}, coat = ext.KHR_materials_clearcoat, cloth = ext.KHR_materials_sheen, film = ext.KHR_materials_iridescence, brush = ext.KHR_materials_anisotropy, shine = ext.KHR_materials_specular, bends = ext.KHR_materials_ior;
      const more = coat || cloth || film || brush || shine || bends ? { clearcoat: coat?.clearcoatFactor ?? 0, clearcoatRoughness: coat?.clearcoatRoughnessFactor ?? 0, sheen: cloth?.sheenColorFactor || [0, 0, 0], sheenRoughness: cloth?.sheenRoughnessFactor ?? 0,
        clearcoatMap: picture(coat?.clearcoatTexture, false), clearcoatRoughnessMap: picture(coat?.clearcoatRoughnessTexture, false),
        iridescence: film?.iridescenceFactor ?? 0, iridescenceIOR: film?.iridescenceIor ?? 1.3, iridescenceThickness: film?.iridescenceThicknessMaximum ?? 400, iridescenceThicknessMinimum: film?.iridescenceThicknessMinimum ?? 100,
        iridescenceMap: picture(film?.iridescenceTexture, false), iridescenceThicknessMap: picture(film?.iridescenceThicknessTexture, false),
        anisotropy: brush?.anisotropyStrength ?? 0, anisotropyRotation: brush?.anisotropyRotation ?? 0, anisotropyMap: picture(brush?.anisotropyTexture, false),
        ior: bends?.ior ?? 1.5, specular: shine?.specularFactor ?? 1, specularColor: shine?.specularColorFactor || [1, 1, 1] } : null;
      // light goes through it (KHR_materials_transmission, with _ior and _volume: their numbers): it is glass, as glass() makes one. The refraction() pass
      // draws what is behind it through it, bent by its ior over its thickness (none: a thin wall, not bent), in its colour, blurred by its roughness;
      // without the pass it is see-through. Its own surface keeps a little of itself, so that it is there to be seen
      const through = Math.min(Math.max(ext.KHR_materials_transmission?.transmissionFactor ?? 0, 0), 1);
      if (through > 0) lit.opacity = common.opacity * (1 - 0.85 * through);
      // a material with no picture and nothing cut out of it is the plain lit one
      if (mode === 'OPAQUE' && !more && !through && !Object.values(pictures).some(Boolean)) mat = standard(lights, lit);
      else mat = (more ? physical : textured)(lights, { ...more, ...lit, ...pictures, normalScale: def.normalTexture?.scale ?? 1, occlusionStrength: def.occlusionTexture?.strength ?? 1, transparent: mode === 'BLEND' || through > 0, alphaTest: mode === 'MASK' ? def.alphaCutoff ?? 0.5 : 0 });
      if (through > 0) {
        const tint = ext.KHR_materials_volume?.attenuationColor || [1, 1, 1];
        mat.glass = { ior: ext.KHR_materials_ior?.ior ?? 1.5, thickness: ext.KHR_materials_volume?.thicknessFactor ?? 0, tint: [c[0] * tint[0], c[1] * tint[1], c[2] * tint[2]], frost: lit.roughness, edge: 1, dispersion: ext.KHR_materials_dispersion?.dispersion ?? 0 };
      }
    }
    mat.name = def.name || '';
    made.set(key, mat);
    return mat;
  }

  // a material may move, turn and scale its pictures (KHR_texture_transform: what packers use to keep
  // coordinates in few bits). One transform for a material: it is put into the coordinates of the meshes that wear it.
  const moved = new Map();
  function transformOf(index) {
    if (moved.has(index)) return moved.get(index);
    const def = json.materials?.[index] || {}, pbr = def.pbrMetallicRoughness || {};
    const all = [pbr.baseColorTexture, pbr.metallicRoughnessTexture, def.normalTexture, def.emissiveTexture, def.occlusionTexture].map((t) => t?.extensions?.KHR_texture_transform).filter(Boolean);
    const t = all[0] || null, key = (x) => JSON.stringify([x.offset || [0, 0], x.rotation || 0, x.scale || [1, 1]]);
    if (t && all.some((x) => key(x) !== key(t))) console.warn(`[clarity-gl] material "${def.name || index}" moves its pictures in different ways: the first way is used for all of them`);
    moved.set(index, t);
    return t;
  }

  // ── meshes ───────────────────────────────────────────────────────────────────────
  const geometries = [];
  function shape(prim) {
    const at = prim.attributes, opened = drawn.get(prim), get = (name, float) => read(at[name], float, opened && opened[name]);
    const attributes = { position: { data: get('POSITION', true) } };
    if (at.NORMAL != null) attributes.normal = { data: get('NORMAL', true) };
    if (at.TEXCOORD_0 != null) {
      let data = get('TEXCOORD_0', true);
      const t = prim.material != null ? transformOf(prim.material) : null;
      if (t) {
        const [ox, oy] = t.offset || [0, 0], [sx, sy] = t.scale || [1, 1], c = Math.cos(t.rotation || 0), sn = Math.sin(t.rotation || 0), to = new Float32Array(data.length);
        for (let i = 0; i < data.length; i += 2) { const a = data[i] * sx, b = data[i + 1] * sy; to[i] = a * c - b * sn + ox; to[i + 1] = a * sn + b * c + oy; }
        data = to;
      }
      attributes.uv = { data, size: 2 };
    }
    if (at.COLOR_0 != null) {
      let data = get('COLOR_0', true);
      if (json.accessors[at.COLOR_0].type === 'VEC4') { const rgb = new Float32Array(data.length / 4 * 3); for (let i = 0, o = 0; i < data.length; i += 4) { rgb[o++] = data[i]; rgb[o++] = data[i + 1]; rgb[o++] = data[i + 2]; } data = rgb; }
      attributes.color = { data };
    }
    if (at.JOINTS_0 != null && at.WEIGHTS_0 != null) { attributes.skinIndex = { data: new Float32Array(get('JOINTS_0')), size: 4 }; attributes.skinWeight = { data: get('WEIGHTS_0', true), size: 4 }; }
    let index = opened ? opened.index : prim.indices != null ? read(prim.indices) : null;                     // an opened mesh is plain triangles, whatever it was before it was packed
    const mode = opened ? 4 : prim.mode ?? 4, count = index ? index.length : attributes.position.data.length / 3, corner = (i) => (index ? index[i] : i);
    if (mode === 5 || mode === 6) {                  // a strip or a fan → plain triangles
      const list = [];
      for (let i = 2; i < count; i++) { if (mode === 6) list.push(corner(0), corner(i - 1), corner(i)); else if (i % 2) list.push(corner(i - 1), corner(i - 2), corner(i)); else list.push(corner(i - 2), corner(i - 1), corner(i)); }
      index = list;
    } else if (mode === 2 || mode === 3) {           // a loop or a strip of lines → pairs of points
      const list = [];
      for (let i = 1; i < count; i++) list.push(corner(i - 1), corner(i));
      if (mode === 2 && count > 2) list.push(corner(count - 1), corner(0));
      index = list;
    }
    if (index && !(index instanceof Uint16Array) && !(index instanceof Uint32Array)) index = attributes.position.data.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index);
    const g = new Geometry({ attributes, index, mode: mode === 0 ? 'points' : mode >= 1 && mode <= 3 ? 'lines' : 'triangles' });
    if (prim.targets && prim.targets.length) {         // other shapes of the same mesh: how far each corner moves, and its normal turns, for each
      const P = g.attributes.position, N = g.attributes.normal;
      P.data = P.data.slice(); P.dynamic = true;        // its own numbers: another node may wear the same mesh at other weights
      if (N) { N.data = N.data.slice(); N.dynamic = true; }
      g.morph = {
        position: prim.targets.map((t) => (t.POSITION != null ? read(t.POSITION, true) : null)),
        normal: prim.targets.map((t) => (N && t.NORMAL != null ? read(t.NORMAL, true) : null)),
        base: { position: P.data.slice(), normal: N ? N.data.slice() : null },
      };
    }
    geometries.push(g);
    return g;
  }

  // ── the tree ─────────────────────────────────────────────────────────────────────
  const nodes = (json.nodes || []).map((n) => {
    const node = new Node();
    node.name = n.name || ''; node.quaternion = [0, 0, 0, 1];
    if (n.matrix) decompose(n.matrix, node.position, node.quaternion, node.scale);
    else { if (n.translation) node.position = n.translation.slice(); if (n.rotation) node.quaternion = n.rotation.slice(); if (n.scale) node.scale = n.scale.slice(); }
    /** Where it stands when nothing moves it: an animation starts from here. */
    node.rest = { position: node.position.slice(), quaternion: node.quaternion.slice(), scale: node.scale.slice() };
    return node;
  });
  function places(at) {
    const t = at.TRANSLATION != null ? read(at.TRANSLATION, true) : null, r = at.ROTATION != null ? read(at.ROTATION, true) : null, sc = at.SCALE != null ? read(at.SCALE, true) : null;
    const count = (t || r || sc) ? (t ? t.length / 3 : r ? r.length / 4 : sc.length / 3) : 0, out = new Float32Array(count * 16), m = new Float32Array(16);
    for (let i = 0; i < count; i++) {
      mat4.compose(m, t ? t.subarray(i * 3, i * 3 + 3) : [0, 0, 0], r ? r.subarray(i * 4, i * 4 + 4) : [0, 0, 0, 1], sc ? sc.subarray(i * 3, i * 3 + 3) : [1, 1, 1]);
      out.set(m, i * 16);
    }
    return out;
  }
  const skins = (json.skins || []).map((s) => new Skin(s.joints.map((j) => nodes[j]), s.inverseBindMatrices != null ? read(s.inverseBindMatrices, true) : null));
  const meshes = [], morphed = [], layers = castShadow ? 3 : 1;
  (json.nodes || []).forEach((n, i) => {
    const node = nodes[i];
    for (const c of n.children || []) node.add(nodes[c]);
    if (n.mesh == null) return;
    const prims = json.meshes[n.mesh].primitives.filter((p) => p.attributes?.POSITION != null), parts = [];
    // the same mesh many times (EXT_mesh_gpu_instancing): where each copy stands, turned and sized, as one matrix a copy
    const many = n.extensions?.EXT_mesh_gpu_instancing?.attributes, copies = many && places(many);
    prims.forEach((prim, k) => {
      let geometry = shape(prim);
      if (copies) {
        const one = geometry.bounds;
        geometry = new Geometry({ attributes: { ...geometry.attributes, instanceMatrix: { data: copies, size: 16, instanced: true } }, index: geometry.index?.data || null, mode: geometry.mode, instances: copies.length / 16 });
        geometries.push(geometry);
        if (one) {
          // the box all the copies fit in: each copy's ball, moved and grown as the copy is
          const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], c = one.center;
          for (let i = 0; i < copies.length; i += 16) {
            const m = copies.subarray(i, i + 16), r = one.radius * Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10]));
            for (let k = 0; k < 3; k++) { const at = m[k] * c[0] + m[4 + k] * c[1] + m[8 + k] * c[2] + m[12 + k]; lo[k] = Math.min(lo[k], at - r); hi[k] = Math.max(hi[k], at + r); }
          }
          geometry.bounds = { min: lo, max: hi };
        }
      }
      const part = prims.length === 1 ? node : new Node();
      part.geometry = geometry; part.material = surface(prim.material ?? -1, !geometry.attributes.normal && geometry.mode === 'triangles');
      // the same thing in other finishes (KHR_materials_variants): which material this part wears in each
      const others = prim.extensions?.KHR_materials_variants?.mappings;
      if (others && variantNames.length) {
        const flat = !geometry.attributes.normal && geometry.mode === 'triangles', wears = new Map();
        for (const m of others) for (const v of m.variants || []) if (variantNames[v] !== undefined && m.material != null) wears.set(variantNames[v], surface(m.material, flat));
        dressed.push({ part, own: part.material, wears });
      }
      part.skin = n.skin != null && geometry.attributes.skinIndex ? skins[n.skin] : null; part.layers = layers;
      if (part !== node) { part.name = `${node.name}:${k}`; node.add(part); }
      meshes.push(part); parts.push(part);
    });
    // a mesh with other shapes: how much of each (the node's own weights, or the mesh's), and what they are called
    const mesh = json.meshes[n.mesh], count = prims[0] && prims[0].targets ? prims[0].targets.length : 0;
    if (count) {
      node.weights = new Float32Array(count);
      node.weights.set((n.weights || mesh.weights || []).slice(0, count));
      node.rest.weights = node.weights.slice();
      node.morphs = (mesh.extras && mesh.extras.targetNames) || Array.from({ length: count }, (_, k) => 'morph ' + (k + 1));
      /** The node's weights have changed: its corners are moved to match. The animator calls it; so does model.morph(). */
      let last = null;
      node.blend = () => {
        if (last && last.every((w, k) => w === node.weights[k])) return;       // as it already is
        last = Array.from(node.weights);
        for (const part of parts) blendShapes(part.geometry, node.weights);
      };
      if (node.weights.some((w) => w !== 0)) node.blend();
      morphed.push(node);
    }
  });
  const scene = new Node();
  scene.name = json.scenes?.[json.scene ?? 0]?.name || '';
  for (const i of json.scenes?.[json.scene ?? 0]?.nodes ?? nodes.map((_, k) => k).filter((k) => !nodes[k].parent)) scene.add(nodes[i]);

  // ── animations ───────────────────────────────────────────────────────────────────
  const clips = (json.animations || []).map((a, i) => {
    const tracks = [];
    let duration = 0;
    for (const ch of a.channels) {
      const node = nodes[ch.target.node], path = PATHS[ch.target.path], s = a.samplers[ch.sampler];
      if (!node || !path || (path === 'weights' && !node.weights)) continue;
      const times = read(s.input, true);
      tracks.push({ node, path, times, values: read(s.output, true), mode: s.interpolation || 'LINEAR', size: path === 'quaternion' ? 4 : path === 'weights' ? node.weights.length : 3 });
      duration = Math.max(duration, times[times.length - 1] || 0);
    }
    return { name: a.name || `clip ${i + 1}`, duration, tracks };
  });

  // the cameras and the lights kept in the file: where each is (its node; both look along the node's -z), and its numbers
  const cameras = [], lamps = [], inFile = json.extensions?.KHR_lights_punctual?.lights || [];
  (json.nodes || []).forEach((n, i) => {
    const c = n.camera != null && json.cameras?.[n.camera], l = inFile[n.extensions?.KHR_lights_punctual?.light];
    if (c) cameras.push(c.type === 'orthographic' ? { node: nodes[i], name: c.name || '', type: 'orthographic', xmag: c.orthographic.xmag, ymag: c.orthographic.ymag, near: c.orthographic.znear, far: c.orthographic.zfar }
      : { node: nodes[i], name: c.name || '', type: 'perspective', fov: (c.perspective.yfov * 180) / Math.PI, aspect: c.perspective.aspectRatio ?? null, near: c.perspective.znear, far: c.perspective.zfar ?? null });
    if (l) lamps.push({ node: nodes[i], name: l.name || '', type: l.type, color: l.color || [1, 1, 1], intensity: l.intensity ?? 1, range: l.range ?? 0, inner: l.spot?.innerConeAngle ?? 0, outer: l.spot?.outerConeAngle ?? Math.PI / 4 });
  });

  // how big it is, standing still: enough to put a camera in front of it
  scene.updateWorld(null);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], p = [0, 0, 0];
  for (const m of meshes) {
    const b = m.geometry.bounds;
    if (!b) continue;
    for (let k = 0; k < 8; k++) {
      mat4.transformPoint(p, m.world, [k & 1 ? b.max[0] : b.min[0], k & 2 ? b.max[1] : b.min[1], k & 4 ? b.max[2] : b.min[2]]);
      for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], p[c]); max[c] = Math.max(max[c], p[c]); }
    }
  }
  if (min[0] > max[0]) { min.fill(-1); max.fill(1); }
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];

  return {
    scene, nodes, meshes, skins, clips, json, materials: [...made.values()],
    /** The names of its animations. */
    names: clips.map((c) => c.name),
    /** The cameras kept in the file: { node, name, type: 'perspective' | 'orthographic', fov (degrees), aspect, near, far } or { xmag, ymag }. One looks along its node's -z. */
    cameras,
    /** The lights kept in the file (KHR_lights_punctual): { node, name, type: 'directional' | 'point' | 'spot', color (linear), intensity, range, inner, outer }. One shines along its node's -z. */
    lights: lamps,
    /** The names of its other finishes (KHR_materials_variants): a shoe in three colours, a car in its trims. */
    variants: variantNames,
    /**
     * Wear a finish: variant('midnight blue'). Every part that has a material for it takes it; a part that has none wears its own.
     * null: every part its own again. No argument: the one worn now (null: its own).
     */
    variant(name) {
      if (name === undefined) return wearing;
      if (name !== null && !variantNames.includes(name)) throw new Error(`[clarity/gl] loadGLTF: this model has no variant called "${name}" (it has: ${variantNames.join(', ') || 'none'})`);
      wearing = name;
      for (const d of dressed) d.part.material = (name !== null && d.wears.get(name)) || d.own;
      return this;
    },
    /** The names of its other shapes (a face's expressions), from every mesh that has them. */
    morphs: [...new Set(morphed.flatMap((n) => n.morphs))],
    /**
     * How much of a shape: morph('smile', 0.8). Every mesh that has a shape of that name takes it,
     * and keeps it under animations that do not move it. No value: what it is now.
     */
    morph(name, value) {
      let now = 0;
      for (const n of morphed) {
        const i = n.morphs.indexOf(name);
        if (i < 0) continue;
        if (value === undefined) { now = n.weights[i]; continue; }
        n.weights[i] = n.rest.weights[i] = value; n.blend();
      }
      return value === undefined ? now : this;
    },
    bounds: { min, max, center, radius: Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 },
    /** A node by the name it has in the file. */
    find(name) { return nodes.find((n) => n.name === name) ?? null; },
    dispose() { for (const g of geometries) g.dispose(); for (const t of textures.values()) t.dispose(); for (const s of skins) s.dispose(); for (const img of opened) img?.close?.(); },
  };
}
