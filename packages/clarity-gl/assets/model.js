// @clarity-js/gl/assets — models, packed at build time (Node).
//
//   const { bytes, info } = packModel(fs.readFileSync('ship.glb'))
//
// The numbers of a model take most of its file, and most of their bits say nothing: a position
// kept as three floats is exact to a millionth of the model's size, far finer than a screen
// shows. Packing keeps what is seen:
//   · positions and texture coordinates on a grid (14 and 12 bits by default), each corner as the
//     step from the one before, low and high bytes apart;
//   · normals and tangents as a point on a folded square, a byte a number;
//   · weights and colours as bytes; turns in animations as two bytes a number;
//   · corners put in the order the triangles first name them, so the indices are short codes;
//   · everything else (times, matrices, the pictures in the file) as it was, floats with their
//     bytes sorted by place;
// and deflates the lot. What comes out is opened in the page by unpackModel() (src/pack.js),
// which gives ordinary glTF back; loadGLTF() and <Model> do that by themselves.

import zlib from 'node:zlib';

const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
const ARRAYS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const GET = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' };
const UNIT = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const ROLES = [[/^POSITION$/, 'position'], [/^NORMAL$/, 'normal'], [/^TANGENT$/, 'tangent'], [/^TEXCOORD_\d+$/, 'uv'], [/^COLOR_\d+$/, 'color'], [/^JOINTS_\d+$/, 'joints'], [/^WEIGHTS_\d+$/, 'weights']];
const fail = (m) => { throw new Error('[clarity-gl/assets] ' + m); };

/** A .glb file's bytes → { json, bin }. */
export function readGLB(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67) fail('not a .glb file');
  let at = 12, json = null, bin = new Uint8Array(0);
  while (at + 8 <= u8.byteLength) {
    const length = v.getUint32(at, true), type = v.getUint32(at + 4, true), chunk = u8.subarray(at + 8, at + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(chunk)); else if (type === 0x004e4942) bin = chunk;
    at += 8 + length + ((4 - (length % 4)) % 4);
  }
  if (!json) fail('a .glb file with no JSON in it');
  return { json, bin };
}
/**
 * A .gltf whose numbers and pictures are in other files (or written into it as data: addresses),
 * gathered into { json, bin } with everything in the one buffer, as a .glb has it.
 * source: the .gltf's text or its parsed JSON. read(uri): the bytes of a file named in it
 * (the build plugin reads beside the .gltf). → { json, bin, files: the addresses that were read }
 */
export function gatherGLTF(source, read = () => fail('the .gltf names other files: give a function that reads them')) {
  const json = JSON.parse(typeof source === 'string' ? source : source instanceof Uint8Array || source instanceof ArrayBuffer ? new TextDecoder().decode(source) : JSON.stringify(source));
  const files = [], parts = [];
  let length = 0;
  const bytes = (uri) => {
    if (/^data:/i.test(uri)) { const comma = uri.indexOf(','), body = uri.slice(comma + 1); return /;base64/i.test(uri.slice(0, comma)) ? new Uint8Array(Buffer.from(body, 'base64')) : new TextEncoder().encode(decodeURIComponent(body)); }
    files.push(decodeURIComponent(uri));
    const b = read(decodeURIComponent(uri));
    return b instanceof Uint8Array ? b : new Uint8Array(b);
  };
  const place = (b) => { const at = length; parts.push([at, b]); length = Math.ceil((at + b.length) / 4) * 4; return at; };
  // every buffer, one after another; a view says where its own begins in the whole
  const starts = (json.buffers || []).map((b) => place(b.uri ? bytes(b.uri) : new Uint8Array(b.byteLength || 0)));
  json.bufferViews = (json.bufferViews || []).map((v) => ({ ...v, buffer: 0, byteOffset: starts[v.buffer || 0] + (v.byteOffset || 0) }));
  // every picture that is a file of its own becomes a view too, and says what kind it is
  for (const img of json.images || []) {
    if (!img.uri) continue;
    const kind = /^data:/i.test(img.uri) ? (/^data:([^;,]+)/i.exec(img.uri) || [])[1] : /\.jpe?g$/i.test(img.uri) ? 'image/jpeg' : /\.webp$/i.test(img.uri) ? 'image/webp' : 'image/png';
    const b = bytes(img.uri);
    json.bufferViews.push({ buffer: 0, byteOffset: place(b), byteLength: b.length });
    img.bufferView = json.bufferViews.length - 1; img.mimeType = img.mimeType || kind || 'image/png';
    delete img.uri;
  }
  const bin = new Uint8Array(length);
  for (const [at, b] of parts) bin.set(b, at);
  json.buffers = [{ byteLength: bin.length }];
  return { json, bin, files };
}
/** { json, bin } → a .glb file's bytes. */
export function writeGLB({ json, bin }) {
  const text = new TextEncoder().encode(JSON.stringify(json)), jl = Math.ceil(text.length / 4) * 4, bl = Math.ceil(bin.length / 4) * 4;
  const out = new Uint8Array(12 + 8 + jl + 8 + bl), v = new DataView(out.buffer);
  v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, out.length, true);
  v.setUint32(12, jl, true); v.setUint32(16, 0x4e4f534a, true); out.fill(0x20, 20, 20 + jl); out.set(text, 20);
  v.setUint32(20 + jl, bl, true); v.setUint32(24 + jl, 0x004e4942, true); out.set(bin, 28 + jl);
  return out;
}

const zig16 = (d) => { const s = (d << 16) >> 16; return ((s << 1) ^ (s >> 15)) & 0xffff; };
function planes16(values, count, size, each) {             // two bytes a number: the low bytes of a part together, then its high bytes
  const out = new Uint8Array(count * size * 2);
  for (let c = 0; c < size; c++) for (let i = 0; i < count; i++) { const v = each(values, i, c); out[c * 2 * count + i] = v & 255; out[(c * 2 + 1) * count + i] = (v >> 8) & 255; }
  return out;
}
const ENCODE = {
  q(data, count, size, { bits }) {
    const top = (1 << bits) - 1, min = [], max = [], q = new Uint16Array(count * size);
    for (let c = 0; c < size; c++) {
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < count; i++) { const v = data[i * size + c]; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (!count) lo = hi = 0;
      min.push(lo); max.push(hi);
      const k = hi > lo ? top / (hi - lo) : 0;
      for (let i = 0; i < count; i++) q[i * size + c] = Math.round((data[i * size + c] - lo) * k);
    }
    return { bytes: planes16(q, count, size, (v, i, c) => zig16(v[i * size + c] - (i ? v[(i - 1) * size + c] : 0))), bits, min, max };
  },
  oct(data, count, size) {
    const out = new Uint8Array(count * (size === 4 ? 3 : 2));
    for (let i = 0; i < count; i++) {
      let x = data[i * size], y = data[i * size + 1], z = data[i * size + 2];
      const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
      x /= l; y /= l; z /= l;
      if (z < 0) { const ox = x; x = (1 - Math.abs(y)) * (ox < 0 ? -1 : 1); y = (1 - Math.abs(ox)) * (y < 0 ? -1 : 1); }
      out[i] = Math.round((x * 0.5 + 0.5) * 255); out[count + i] = Math.round((y * 0.5 + 0.5) * 255);
      if (size === 4) out[2 * count + i] = data[i * 4 + 3] < 0 ? 0 : 1;
    }
    return { bytes: out };
  },
  u8n(data, count, size, { sum }) {
    const out = new Uint8Array(count * size);
    for (let i = 0; i < count; i++) {
      let total = 0, big = 0;
      for (let c = 0; c < size; c++) { const v = Math.max(0, Math.min(255, Math.round(data[i * size + c] * 255))); out[c * count + i] = v; total += v; if (v > out[big * count + i]) big = c; }
      if (sum && total > 0) out[big * count + i] = Math.max(0, Math.min(255, out[big * count + i] + 255 - total));     // weights that add up to one still do
    }
    return { bytes: out };
  },
  i16n(data, count, size) { return { bytes: planes16(data, count, size, (v, i, c) => Math.round(Math.max(-1, Math.min(1, v[i * size + c])) * 32767) & 0xffff) }; },
  idx(data, count) {
    const out = [];
    for (let i = 0, next = 0; i < count; i++) {
      const v = data[i], d = next - v;
      let z = ((d << 1) ^ (d >> 31)) >>> 0;
      while (z > 127) { out.push((z & 127) | 128); z >>>= 7; }
      out.push(z);
      if (v >= next) next = v + 1;
    }
    return { bytes: Uint8Array.from(out) };
  },
  f32(data, count, size) {
    const n = count * size, f = data instanceof Float32Array ? data : Float32Array.from(data), b = new Uint8Array(f.buffer, f.byteOffset, n * 4), out = new Uint8Array(n * 4);
    for (let p = 0; p < 4; p++) for (let i = 0; i < n; i++) out[p * n + i] = b[i * 4 + p];
    return { bytes: out };
  },
};

/**
 * Pack a model. input: a .glb file's bytes, or { json, bin } with everything in the one buffer.
 * options: positionBits (14; up to 16), uvBits (12; up to 16), reorder (true: corners in the
 * order the triangles first name them).
 * → { bytes, info: { nodes, meshes, materials, clips, triangles, vertices, bounds, bytes: { before, after } } }
 */
export function packModel(input, { positionBits = 14, uvBits = 12, reorder = true, pictures = false } = {}) {
  const before = input.byteLength ?? (input.bin.byteLength + JSON.stringify(input.json).length);
  const { json: source, bin } = input.json ? input : readGLB(input), json = JSON.parse(JSON.stringify(source));
  if ((json.buffers || []).length > 1 || (json.buffers || []).some((b) => b.uri)) fail('the model keeps its numbers in other files: pack a .glb (or give { json, bin } with one buffer)');
  for (const e of json.extensionsRequired || []) if (/draco|meshopt|basisu/i.test(e)) fail(`the model is already compressed with ${e}: export it plain and let this step pack it`);
  const accessors = json.accessors || [], views = json.bufferViews || [];

  // every accessor's numbers, read out whole
  function numbers(view, offset, type, size, count) {
    const A = ARRAYS[type], bytes = A.BYTES_PER_ELEMENT, step = view.byteStride || size * bytes, out = new A(count * size);
    const dv = new DataView(bin.buffer, bin.byteOffset + (view.byteOffset || 0) + offset), get = GET[type];
    for (let i = 0; i < count; i++) for (let c = 0; c < size; c++) out[i * size + c] = dv[get](i * step + c * bytes, true);
    return out;
  }
  const data = accessors.map((a) => {
    const size = SIZES[a.type], A = ARRAYS[a.componentType];
    const out = a.bufferView != null ? numbers(views[a.bufferView], a.byteOffset || 0, a.componentType, size, a.count) : new A(a.count * size);
    if (a.sparse) {
      const s = a.sparse, which = numbers(views[s.indices.bufferView], s.indices.byteOffset || 0, s.indices.componentType, 1, s.count), values = numbers(views[s.values.bufferView], s.values.byteOffset || 0, a.componentType, size, s.count);
      for (let i = 0; i < s.count; i++) for (let c = 0; c < size; c++) out[which[i] * size + c] = values[i * size + c];
    }
    return out;
  });
  const floats = (i) => {                               // as floats, normalised whole numbers brought to −1 … 1
    const a = accessors[i], d = data[i];
    if (d instanceof Float32Array) return d;
    const f = new Float32Array(d.length), k = a.normalized ? 1 / UNIT[a.componentType] : 1;
    for (let j = 0; j < f.length; j++) f[j] = Math.max(d[j] * k, a.normalized ? -1 : -Infinity);
    return f;
  };

  // what each accessor is for, and how many things use it
  const role = new Array(accessors.length).fill(null), uses = new Array(accessors.length).fill(0);
  const give = (i, r) => { if (i == null) return; uses[i]++; role[i] = role[i] === null || role[i] === r ? r : 'raw'; };
  for (const mesh of json.meshes || []) for (const p of mesh.primitives || []) {
    for (const [name, i] of Object.entries(p.attributes || {})) give(i, (ROLES.find(([re]) => re.test(name)) || [0, 'raw'])[1]);
    give(p.indices, 'index');
    for (const t of p.targets || []) for (const i of Object.values(t)) give(i, 'raw');
  }
  for (const anim of json.animations || []) for (const ch of anim.channels || []) { const s = anim.samplers[ch.sampler]; give(s.input, 'time'); give(s.output, ch.target.path === 'rotation' ? 'rotation' : 'vector'); }
  for (const skin of json.skins || []) give(skin.inverseBindMatrices, 'matrix');

  // corners in the order the triangles first name them (where nothing else shares them)
  if (reorder) for (const mesh of json.meshes || []) for (const p of mesh.primitives || []) {
    const attrs = Object.values(p.attributes || {});
    if (p.indices == null || p.targets || uses[p.indices] !== 1 || attrs.some((i) => uses[i] !== 1) || !attrs.length) continue;
    const index = data[p.indices], count = accessors[attrs[0]].count, to = new Int32Array(count).fill(-1), from = [];
    for (let i = 0; i < index.length; i++) { const v = index[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } }
    for (let v = 0; v < count; v++) if (to[v] < 0) { to[v] = from.length; from.push(v); }      // corners no triangle names keep their place at the end
    for (let i = 0; i < index.length; i++) index[i] = to[index[i]];
    for (const a of attrs) { const d = data[a], size = SIZES[accessors[a].type], moved = d.slice(); for (let n = 0; n < count; n++) for (let c = 0; c < size; c++) moved[n * size + c] = d[from[n] * size + c]; data[a] = moved; }
  }

  // pack each, and lay out the buffer it will be opened into
  const streams = [], parts = [], newViews = [];
  let packed = 0, opened = 0;
  const place = (bytes) => { opened = Math.ceil(opened / 4) * 4; const at = opened; opened += bytes; return at; };
  accessors.forEach((a, i) => {
    const size = SIZES[a.type], count = a.count, r = role[i], isFloat = a.componentType === 5126 || a.normalized;
    let mode = 'raw', type = a.componentType, d = data[i], extra = {};
    if (r === 'position' && size === 3) { mode = 'q'; extra = { bits: positionBits }; }
    else if (r === 'uv' && size === 2 && isFloat) { mode = 'q'; extra = { bits: uvBits }; }
    else if ((r === 'normal' && size === 3) || (r === 'tangent' && size === 4)) mode = 'oct';
    else if (r === 'weights' && isFloat) { mode = 'u8n'; extra = { sum: true }; }
    else if (r === 'color' && isFloat) mode = 'u8n';
    else if (r === 'rotation' && size === 4 && isFloat) mode = 'i16n';
    else if (r === 'index') { mode = 'idx'; let most = 0; for (let j = 0; j < d.length; j++) if (d[j] > most) most = d[j]; type = most > 65535 ? 5125 : 5123; }
    else if (a.componentType === 5126) mode = 'f32';
    let bytes;
    if (mode === 'raw') bytes = new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    else {
      if (mode !== 'idx') { d = floats(i); type = 5126; }
      const e = ENCODE[mode](d, count, size, extra);
      bytes = e.bytes; delete e.bytes; delete extra.sum; extra = { ...extra, ...e };
    }
    const width = ARRAYS[type].BYTES_PER_ELEMENT * size * count;
    newViews.push({ buffer: 0, byteOffset: place(width), byteLength: width });
    streams.push({ view: i, mode, type, offset: packed, length: bytes.length, count, size, ...extra });
    parts.push(bytes); packed += bytes.length;
    a.bufferView = i; a.componentType = type; delete a.byteOffset; delete a.sparse;
    if (mode !== 'raw' && mode !== 'idx') delete a.normalized;
  });
  // the pictures inside the file (and anything else that points at bytes): as they are
  const carry = (holder) => {
    if (!holder || holder.bufferView == null) return;
    const v = views[holder.bufferView], bytes = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    newViews.push({ buffer: 0, byteOffset: place(bytes.length), byteLength: bytes.length });
    streams.push({ view: newViews.length - 1, mode: 'raw', offset: packed, length: bytes.length });
    parts.push(bytes); packed += bytes.length;
    holder.bufferView = newViews.length - 1;
  };
  // pictures: true takes each picture out of the file and hands it back, so the build can pack it for the GPU as it packs
  // a picture of its own (the page then fetches the kind its GPU reads). A picture that one material reads as colours and
  // another as numbers stays inside, as do kinds the packer does not read (WebP).
  const taken = [];
  if (pictures) {
    const colour = new Set(), plain = new Set();
    const of = (ref) => { const t = ref && json.textures?.[ref.index]; return t ? t.source : undefined; };
    for (const m of json.materials || []) {
      const p = m.pbrMetallicRoughness || {};
      for (const r of [p.baseColorTexture, m.emissiveTexture]) if (of(r) != null) colour.add(of(r));
      for (const r of [p.metallicRoughnessTexture, m.normalTexture, m.occlusionTexture]) if (of(r) != null) plain.add(of(r));
    }
    (json.images || []).forEach((img, i) => {
      if (img.bufferView == null || colour.has(i) === plain.has(i)) return;
      const v = views[img.bufferView], bytes = bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8, png = bytes[0] === 0x89 && bytes[1] === 0x50;
      if (!jpeg && !png) return;
      taken.push({ index: i, name: img.name || 'picture' + i, bytes, mime: jpeg ? 'image/jpeg' : 'image/png', srgb: colour.has(i) });
      delete img.bufferView;
      img.mimeType = jpeg ? 'image/jpeg' : 'image/png';
    });
  }
  for (const img of json.images || []) carry(img);
  json.bufferViews = newViews;
  json.buffers = [{ byteLength: Math.ceil(opened / 4) * 4 }];
  json.extras = { ...(json.extras || {}), clarityPack: { version: 1, streams } };

  const head = new TextEncoder().encode(JSON.stringify(json)), payload = new Uint8Array(4 + head.length + packed);
  new DataView(payload.buffer).setUint32(0, head.length, true);
  payload.set(head, 4);
  let at = 4 + head.length;
  for (const p of parts) { payload.set(p, at); at += p.length; }
  const deflated = zlib.deflateRawSync(payload, { level: 9 }), bytes = new Uint8Array(4 + deflated.length);
  bytes.set([0x43, 0x4c, 0x4d, 0x31]); bytes.set(deflated, 4);

  return { bytes, info: describe(source, before, bytes.length), pictures: taken };
}

/** What is in a model, by name: for the types written beside the file and for the module the page imports. */
export function describe(json, before = 0, after = 0) {
  const names = (list, word) => (list || []).map((x, i) => x.name || (word ? word + i : null)).filter((n) => typeof n === 'string' && n);
  let triangles = 0, vertices = 0;
  const seen = new Set(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of json.meshes || []) for (const p of mesh.primitives || []) {
    const pos = p.attributes?.POSITION, a = pos != null ? json.accessors[pos] : null;
    if ((p.mode ?? 4) === 4) triangles += Math.floor((p.indices != null ? json.accessors[p.indices].count : a ? a.count : 0) / 3);
    if (a && !seen.has(pos)) { seen.add(pos); vertices += a.count; if (a.min && a.max) for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], a.min[c]); max[c] = Math.max(max[c], a.max[c]); } }
  }
  const bounded = min.every(Number.isFinite);
  return {
    nodes: names(json.nodes), meshes: names(json.meshes), materials: names(json.materials), clips: names(json.animations, 'clip'),
    triangles, vertices, bounds: { min: bounded ? min : [0, 0, 0], max: bounded ? max : [0, 0, 0] }, bytes: { before, after },
  };
}

const key = (n) => (/^[A-Za-z_$][\w$]*$/.test(n) ? n : JSON.stringify(n));
const table = (list) => (list.length ? `{ ${[...new Set(list)].map((n) => `readonly ${key(n)}: ${JSON.stringify(n)}`).join('; ')} }` : '{}');
/** The TypeScript that goes beside a model (ship.glb → ship.d.glb.ts): its nodes, materials and clips by name. */
export function modelTypes(info, file) {
  return `// Written by @clarity-js/gl/assets from ${file}. It follows the file: do not edit.
declare const model: {
  /** Where the page fetches the model from. Give the whole object to <Model src> or loadGLTF(). */
  readonly url: string;
  /** Whether the build packed it. */
  readonly packed: boolean;
  /** The nodes that have a name: model.find(ship.nodes.Hull). */
  readonly nodes: ${table(info.nodes)};
  readonly meshes: ${table(info.meshes)};
  readonly materials: ${table(info.materials)};
  /** The animations: anim.play(ship.clips.Fly). */
  readonly clips: ${table(info.clips)};
  readonly triangles: ${info.triangles};
  readonly vertices: ${info.vertices};
  readonly bounds: { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number] };
  /** Its own pictures, packed for the GPU by the build (null where one stayed inside the file). */
  readonly pictures?: readonly ({ readonly src: string; readonly bc: string; readonly etc: string; readonly width: number; readonly height: number; readonly alpha: boolean; readonly srgb: boolean } | null)[];
  /** With pictures: what opens them. loadGLTF() and <Model> call it. */
  readonly openPicture?: (...args: any[]) => Promise<any>;
};
export default model;
`;
}
/** The object a page gets when it imports a model: `url` is JavaScript source for where it is served from. */
export function modelModule(info, url, packed, pictures = null) {
  const map = (list) => JSON.stringify(Object.fromEntries([...new Set(list)].map((n) => [n, n])));
  // pictures: for each picture of the model, where its packed kinds are (code, as the build writes addresses), or null where it stayed inside
  // and the module brings what opens them, so only pages with such a model carry that code
  const has = !!(pictures && pictures.some(Boolean));
  const outside = has ? `, pictures: [${pictures.map((p) => (p ? `{ src: ${p.src}, bc: ${p.bc}, etc: ${p.etc}, width: ${p.width}, height: ${p.height}, alpha: ${p.alpha}, srgb: ${p.srgb} }` : 'null')).join(', ')}], openPicture` : '';
  return `${has ? "import { openPicture } from '@clarity-js/gl';\n" : ''}export default { url: ${url}, packed: ${packed}, nodes: ${map(info.nodes)}, meshes: ${map(info.meshes)}, materials: ${map(info.materials)}, clips: ${map(info.clips)}, triangles: ${info.triangles}, vertices: ${info.vertices}, bounds: ${JSON.stringify(info.bounds)}${outside} };\n`;
}
