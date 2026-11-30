// @clarity-js/gl — KTX 2.0: the file pictures made for a GPU travel in.
//
//   const wall = await loadKTX2('/textures/wall.ktx2', { renderer })     // a Texture, as loadTexture() gives
//   const file = await readKTX2(bytes)                                   // what the file holds, levels opened
//   const head = parseKTX2(bytes)                                        // its header alone: sizes, format, keys
//
// What is read: the whole container (header, levels, the data format descriptor, the keys),
// levels stored plain, squeezed with Zstandard (the package's own decoder, zstd.js) or with
// zlib (the browser's). Of what the levels may hold:
//   plain bytes     R8, RG8, RGB8, RGBA8, BGR8, BGRA8, as numbers or as colours (sRGB), and
//                   RGBA16F and RGBA32F: read on every GPU
//   kept packed     BC1, BC3 (desktops) and ETC2 RGB, ETC2 RGBA (phones): given to the GPU as
//                   they are, smaller copies and all, where the GPU reads that kind
// Not read: Basis Universal pictures (ETC1S / BasisLZ and UASTC), which is what most .ktx2
// files made for the web hold: they have to be transcoded, and that is not written yet. Nor
// BC4, BC5, BC6H, BC7, ASTC, cube maps, arrays and 3D pictures. Each is refused by its name.

import { Texture } from './gl.js';
import { textureSupport } from './pack.js';
import { unzstd } from './zstd.js';

const fail = (who, what) => { throw new Error(`[clarity/gl] ${who}: ${what}`); };
const MAGIC = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];
// Vulkan's numbers for the formats read: [name, how it is given to a Texture, bytes a pixel in the file (plain) or the GPU's kind (packed), colours]
const FORMATS = {
  9: ['R8', 'plain', 1, false], 15: ['R8 sRGB', 'plain', 1, true], 16: ['RG8', 'plain', 2, false], 22: ['RG8 sRGB', 'plain', 2, true],
  23: ['RGB8', 'plain', 3, false], 29: ['RGB8 sRGB', 'plain', 3, true], 30: ['BGR8', 'plain', 3, false], 36: ['BGR8 sRGB', 'plain', 3, true],
  37: ['RGBA8', 'plain', 4, false], 43: ['RGBA8 sRGB', 'plain', 4, true], 44: ['BGRA8', 'plain', 4, false], 50: ['BGRA8 sRGB', 'plain', 4, true],
  97: ['RGBA16F', 'plain', 8, false], 109: ['RGBA32F', 'plain', 16, false],
  131: ['BC1', 'bc1', 8, false], 132: ['BC1 sRGB', 'bc1', 8, true], 133: ['BC1 with a cut-out', 'bc1', 8, false], 134: ['BC1 with a cut-out, sRGB', 'bc1', 8, true],
  137: ['BC3', 'bc3', 16, false], 138: ['BC3 sRGB', 'bc3', 16, true],
  147: ['ETC2 RGB', 'etc2', 8, false], 148: ['ETC2 RGB sRGB', 'etc2', 8, true], 151: ['ETC2 RGBA', 'etc2a', 16, false], 152: ['ETC2 RGBA sRGB', 'etc2a', 16, true],
};
// and for those that are not, so that a refusal can say what the file holds
const OTHERS = [[135, 136, 'BC2'], [139, 140, 'BC4'], [141, 142, 'BC5'], [143, 144, 'BC6H'], [145, 146, 'BC7'], [149, 150, 'ETC2 with a cut-out'], [153, 156, 'EAC'], [157, 184, 'ASTC']];
const SCHEMES = ['none', 'basislz', 'zstd', 'zlib'];

/**
 * Read a KTX2 file's header (nothing is opened): { width, height, depth, layers, faces,
 * levelCount, vkFormat, format, kind, srgb, basis, supercompression, premultiplied,
 * orientation, keys, levels }.
 *   format   its name ('RGBA8 sRGB', 'BC3', 'ETC1S', 'UASTC', …); kind: 'plain', 'bc1', 'bc3', 'etc2', 'etc2a', or null for one that is not read
 *   basis    'etc1s' | 'uastc' for a Basis Universal picture, else null
 *   levels   for each, the largest first: { offset, length, size (opened), width, height }
 *   keys     the file's keys and values (texts as texts, the rest as bytes); orientation: KTXorientation, 'rd' when it has none
 */
export function parseKTX2(data) {
  const d = data instanceof Uint8Array ? data : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data);
  if (d.length < 104 || MAGIC.some((b, i) => d[i] !== b)) fail('parseKTX2', 'this is not a KTX2 file');
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength), u32 = (o) => v.getUint32(o, true), u64 = (o) => v.getUint32(o, true) + v.getUint32(o + 4, true) * 4294967296;
  const vkFormat = u32(12), width = u32(20), height = u32(24), depth = u32(28), layers = u32(32), faces = u32(36), levelCount = u32(40), scheme = u32(44);
  const dfdAt = u32(48), dfdLen = u32(52), kvAt = u32(56), kvLen = u32(60), count = Math.max(1, levelCount);
  if (80 + count * 24 > d.length || dfdAt + dfdLen > d.length || kvAt + kvLen > d.length) fail('parseKTX2', 'the file is cut short');
  const levels = [];
  for (let i = 0; i < count; i++) {
    const o = 80 + i * 24, level = { offset: u64(o), length: u64(o + 8), size: u64(o + 16), width: Math.max(1, width >> i), height: Math.max(1, height >> i) };
    if (level.offset + level.length > d.length) fail('parseKTX2', `the file is cut short: level ${i} runs to byte ${level.offset + level.length} of ${d.length}`);
    levels.push(level);
  }
  // the data format descriptor: what a texel is made of. Read for what a format's number does not say
  const model = dfdLen >= 28 ? d[dfdAt + 12] : 0, transfer = dfdLen >= 28 ? d[dfdAt + 14] : 0, flags = dfdLen >= 28 ? d[dfdAt + 15] : 0;
  const keys = {}, text = new TextDecoder();
  for (let o = kvAt; o + 4 <= kvAt + kvLen;) {
    const n = u32(o), body = d.subarray(o + 4, o + 4 + n), zero = body.indexOf(0);
    if (n < 2 || zero < 0 || o + 4 + n > kvAt + kvLen) fail('parseKTX2', 'its keys are not written as the format says');
    const value = body.subarray(zero + 1), isText = value.length > 0 && value[value.length - 1] === 0 && value.subarray(0, -1).every((c) => c >= 9);
    keys[text.decode(body.subarray(0, zero))] = isText ? text.decode(value.subarray(0, -1)) : value.slice();
    o += 4 + n + ((4 - (n % 4)) % 4);
  }
  const known = FORMATS[vkFormat], basis = vkFormat === 0 ? (model === 163 ? 'etc1s' : model === 166 ? 'uastc' : null) : null;
  const other = OTHERS.find(([a, b]) => vkFormat >= a && vkFormat <= b);
  return {
    width, height, depth, layers, faces, levelCount, vkFormat,
    format: known ? known[0] : basis ? basis.toUpperCase() : other ? other[2] : `format ${vkFormat}`,
    kind: known ? known[1] : null,
    srgb: known ? known[3] : transfer === 2,
    basis, supercompression: SCHEMES[scheme] ?? `scheme ${scheme}`, premultiplied: !!(flags & 1),
    orientation: typeof keys.KTXorientation === 'string' ? keys.KTXorientation : 'rd', keys, levels,
  };
}

/**
 * Read a KTX2 file and open its levels: what parseKTX2() gives, and `data`: the bytes of each
 * level, the largest first, as the file's format has them. Basis Universal levels are left
 * as they are stored (they are not transcoded).
 */
export async function readKTX2(data) {
  const d = data instanceof Uint8Array ? data : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data), file = parseKTX2(d);
  file.data = [];
  for (const level of file.levels) {
    const stored = d.subarray(level.offset, level.offset + level.length);
    let bytes = stored;
    if (file.supercompression === 'zstd') bytes = unzstd(stored, { size: level.size });
    else if (file.supercompression === 'zlib') bytes = new Uint8Array(await new Response(new Blob([stored]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    else if (file.supercompression !== 'none' && file.supercompression !== 'basislz') fail('readKTX2', `its levels are squeezed in a way that is not read (${file.supercompression})`);
    if (file.supercompression !== 'basislz' && bytes.length !== level.size) fail('readKTX2', `a level opens to ${bytes.length} bytes where the file says ${level.size}`);
    file.data.push(bytes);
  }
  return file;
}

/**
 * A picture from a KTX2 file, as a Texture. source: a URL or the file's bytes. Options:
 *   renderer    the renderer that will draw it: asked whether its GPU reads a packed kind (BC on desktops, ETC2 on phones)
 *   filter, wrap, anisotropy   as loadTexture() ('linear', 'repeat', 1)
 *   srgb        whether it holds colours; not given: what the file says
 *   fetch       your own way to get the file
 * A plain picture's smaller copies are made on the GPU (the file's own are not used; a file
 * that says it has exactly one level gets none). A picture stored bottom row first is turned
 * the right way up when it is plain; a packed one cannot be, and `texture.orientation` says so.
 * It throws, naming what the file holds, for a kind that is not read or that this GPU does not read.
 */
export async function loadKTX2(source, { renderer = null, filter, wrap = 'repeat', anisotropy = 1, srgb, fetch: get = globalThis.fetch } = {}) {
  let bytes = source;
  if (typeof source === 'string') { const res = await get(source); if (!res.ok) fail('loadKTX2', `${source}: ${res.status}`); bytes = new Uint8Array(await res.arrayBuffer()); }
  const head = parseKTX2(bytes), what = `a ${head.format} picture`;
  if (head.basis) fail('loadKTX2', `this file holds ${what} (Basis Universal), which has to be transcoded for the GPU: that is not read yet`);
  if (!head.kind) fail('loadKTX2', `this file holds ${what}, which is not read`);
  if (head.faces !== 1 || head.layers > 0 || head.depth > 0 || !head.height) fail('loadKTX2', `this file holds ${head.faces === 6 ? 'a cube map' : head.depth ? 'a picture in three dimensions' : head.layers ? 'a pile of pictures' : 'a line of pixels'}, and one flat picture is what is read`);
  if (head.kind !== 'plain') {
    const can = textureSupport(renderer), needs = head.kind.startsWith('bc') ? 'bc' : 'etc';
    if (!can[needs]) fail('loadKTX2', `this file holds ${what}, and this GPU does not read ${needs === 'bc' ? 'BC' : 'ETC2'} pictures (a .ktx2 holds one kind; loadTexture() with the asset step keeps both)`);
  }
  const file = await readKTX2(bytes), colours = srgb ?? file.srgb, { width, height } = file;
  let texture;
  if (file.kind !== 'plain') texture = new Texture({ width, height, data: file.data, format: file.kind, srgb: colours, filter: filter || 'linear', wrap, mipmap: file.data.length > 1, anisotropy });
  else {
    const size = FORMATS[file.vkFormat][2], src = file.data[0], n = width * height;
    if (src.length !== n * size) fail('loadKTX2', `its largest level has ${src.length} bytes where ${width} × ${height} pixels of ${size} need ${n * size}`);
    const up = file.orientation[1] === 'u', row = (y) => (up ? height - 1 - y : y) * width;
    let data, format, mip = file.levelCount !== 1;
    if (size > 4) {
      // floats: sixteen bits or thirty-two a number, as the GPU takes them
      const per = size / 4, whole = per === 2 ? new Uint16Array(n * 4) : new Float32Array(n * 4), view = new DataView(src.buffer, src.byteOffset, src.byteLength);
      for (let y = 0; y < height; y++) for (let i = 0; i < width * 4; i++) { const o = (row(y) * 4 + i) * per; whole[y * width * 4 + i] = per === 2 ? view.getUint16(o, true) : view.getFloat32(o, true); }
      data = whole; format = per === 2 ? 'rgba16f' : 'rgba32f'; mip = false;
    } else if (!colours && size <= 2) {
      data = new Uint8Array(n * size);
      for (let y = 0; y < height; y++) data.set(src.subarray(row(y) * size, (row(y) + width) * size), y * width * size);
      format = size === 1 ? 'r8' : 'rg8';
    } else {
      // four bytes a pixel, red first: what is missing is nothing, and all there
      const swap = file.vkFormat === 30 || file.vkFormat === 36 || file.vkFormat === 44 || file.vkFormat === 50;
      data = new Uint8Array(n * 4);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const i = (row(y) + x) * size, o = (y * width + x) * 4;
        data[o] = src[i + (swap ? 2 : 0)]; data[o + 1] = size > 1 ? src[i + 1] : 0; data[o + 2] = size > 2 ? src[i + (swap ? 0 : 2)] : 0; data[o + 3] = size > 3 ? src[i + 3] : 255;
      }
      format = colours ? 'srgb8' : 'rgba8';
    }
    texture = new Texture({ width, height, data, format, filter: filter || (format === 'rgba32f' ? 'nearest' : 'linear'), wrap, mipmap: mip, anisotropy });
  }
  texture.orientation = file.kind === 'plain' ? 'rd' : file.orientation;
  return texture;
}
