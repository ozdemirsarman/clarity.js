// @clarity-js/gl — KTX 2.0: the file pictures made for a GPU travel in.
//
//   const wall = await loadKTX2('/textures/wall.ktx2', { renderer })     // a Texture, as loadTexture() gives
//   const file = await readKTX2(bytes)                                   // what the file holds, levels opened
//   const head = parseKTX2(bytes)                                        // its header alone: sizes, format, keys
//   useKTX2()                                                            // once: models then read the pictures they keep in KTX2 files
//
// What is read: the whole container (header, levels, the data format descriptor, the keys),
// levels stored plain, squeezed with Zstandard (the package's own decoder, zstd.js) or with
// zlib (the browser's). Of what the levels may hold:
//   plain bytes     R8, RG8, RGB8, RGBA8, BGR8, BGRA8, as numbers or as colours (sRGB), and
//                   RGBA16F and RGBA32F: read on every GPU
//                   Floats packed three to a word (R11G11B10, and RGB9E5 with its shared
//                   exponent: light brighter than white in four bytes a pixel) are opened to
//                   RGBA16F
//   kept packed     BC1, BC3, BC7 (desktops) and ETC2 RGB, ETC2 RGBA, ASTC in blocks of every
//                   size from 4 × 4 to 12 × 12 (phones): given to the GPU as they are, smaller
//                   copies and all, where the GPU reads that kind. BC6H likewise (light
//                   brighter than white, on desktops). BC4 and BC5 (one number and two: a
//                   height, a roughness, a normal's x and y) are kept packed where the GPU reads
//                   them and opened to plain R8 and RG8 where it does not
//   UASTC           the high-quality kind of Basis Universal picture: kept packed where the
//                   picture has its levels in the file, as ASTC blocks where the GPU reads ASTC
//                   (the same picture) or as BC7 blocks where it reads BC7 (near it); otherwise
//                   opened to plain pixels by the package's own decoder (basis.js)
//   ETC1S           the small kind of Basis Universal picture (BasisLZ): kept packed where the
//                   picture has its levels in the file, as ETC1 blocks where the GPU reads
//                   ETC2 (the same colours; with alpha, ETC2's blocks, the alpha near) or as
//                   BC1 blocks, BC3 with alpha, where it reads BC (near it); otherwise, and
//                   where it holds two numbers, opened to plain pixels (etc1s.js), with its
//                   second slice as alpha or as green
// Not read: BC2, signed BC4, BC5 and BC6H, EAC, ASTC with a wide range of light, cube maps, arrays,
// 3D pictures and texture video. Each is refused by its name.

import { Texture } from './gl.js';
import { textureSupport, ASTC_BLOCKS } from './pack.js';
import { unzstd } from './zstd.js';
import { decodeUASTC, packUASTC, bc7UASTC } from './basis.js';
import { decodeETC1S, packETC1S, bcETC1S } from './etc1s.js';
import { readers } from './readers.js';

const fail = (who, what) => { throw new Error(`[clarity/gl] ${who}: ${what}`); };
// a number → the sixteen bits a GPU keeps it in (what is too large is the largest it holds)
const toHalf = /* @__PURE__ */ (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return (v) => { f[0] = v; const x = u[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 255) - 112, m = x & 0x7fffff; return e <= 0 ? (e < -10 ? s : s | ((m | 0x800000) >> (14 - e))) : e >= 31 ? s | 0x7bff : s | (e << 10) | (m >> 13); }; })();
const MAGIC = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];
// Vulkan's numbers for the formats read: [name, how it is given to a Texture, bytes a pixel in the file (plain) or the GPU's kind (packed), colours]
const FORMATS = {
  9: ['R8', 'plain', 1, false], 15: ['R8 sRGB', 'plain', 1, true], 16: ['RG8', 'plain', 2, false], 22: ['RG8 sRGB', 'plain', 2, true],
  23: ['RGB8', 'plain', 3, false], 29: ['RGB8 sRGB', 'plain', 3, true], 30: ['BGR8', 'plain', 3, false], 36: ['BGR8 sRGB', 'plain', 3, true],
  37: ['RGBA8', 'plain', 4, false], 43: ['RGBA8 sRGB', 'plain', 4, true], 44: ['BGRA8', 'plain', 4, false], 50: ['BGRA8 sRGB', 'plain', 4, true],
  97: ['RGBA16F', 'plain', 8, false], 109: ['RGBA32F', 'plain', 16, false],
  131: ['BC1', 'bc1', 8, false], 132: ['BC1 sRGB', 'bc1', 8, true], 133: ['BC1 with a cut-out', 'bc1', 8, false], 134: ['BC1 with a cut-out, sRGB', 'bc1', 8, true],
  137: ['BC3', 'bc3', 16, false], 138: ['BC3 sRGB', 'bc3', 16, true], 145: ['BC7', 'bc7', 16, false], 146: ['BC7 sRGB', 'bc7', 16, true],
  147: ['ETC2 RGB', 'etc2', 8, false], 148: ['ETC2 RGB sRGB', 'etc2', 8, true], 151: ['ETC2 RGBA', 'etc2a', 16, false], 152: ['ETC2 RGBA sRGB', 'etc2a', 16, true],
  157: ['ASTC 4 × 4', 'astc4', 16, false], 158: ['ASTC 4 × 4 sRGB', 'astc4', 16, true],
  // floats packed three to a word: 'packed11' and 'packed9' say how the four bytes are read
  122: ['R11G11B10 floats', 'plain', 4, false, 'packed11'], 123: ['RGB9E5 floats', 'plain', 4, false, 'packed9'],
  139: ['BC4', 'bc4', 8, false], 141: ['BC5', 'bc5', 16, false], 143: ['BC6H', 'bc6h', 16, false],
};
// ASTC's other blocks: two numbers a size (plain, then colours) from 159 on. [name, kind, bytes a block, colours, , a block's width, its height]
for (let i = 1; i < ASTC_BLOCKS.length; i++) { const [w, h] = ASTC_BLOCKS[i]; for (const c of [0, 1]) FORMATS[157 + i * 2 + c] = [`ASTC ${w} × ${h}${c ? ' sRGB' : ''}`, `astc${w}x${h}`, 16, !!c, null, w, h]; }
// and for those that are not, so that a refusal can say what the file holds
const OTHERS = [[135, 136, 'BC2'], [140, 140, 'signed BC4'], [142, 142, 'signed BC5'], [144, 144, 'signed BC6H'], [149, 150, 'ETC2 with a cut-out'], [153, 156, 'EAC']];
// what a GPU must read for each packed kind: [what textureSupport() calls it, its name, where else to turn]
const ASSET = 'loadTexture() with the asset step keeps both', BASIS = 'a UASTC picture is read on every GPU';
const NEEDS = { bc1: ['bc', 'BC', ASSET], bc3: ['bc', 'BC', ASSET], etc2: ['etc', 'ETC2', ASSET], etc2a: ['etc', 'ETC2', ASSET], bc7: ['bc7', 'BC7', BASIS], astc4: ['astc', 'ASTC', BASIS], bc6h: ['bc7', 'BC6H', 'an RGBA16F picture is read on every GPU'] };
for (let i = 1; i < ASTC_BLOCKS.length; i++) NEEDS['astc' + ASTC_BLOCKS[i].join('x')] = ['astc', 'ASTC', BASIS];
const SCHEMES = ['none', 'basislz', 'zstd', 'zlib'];

/**
 * Read a KTX2 file's header (nothing is opened): { width, height, depth, layers, faces,
 * levelCount, vkFormat, format, kind, srgb, basis, supercompression, premultiplied,
 * orientation, keys, levels }.
 *   format   its name ('RGBA8 sRGB', 'BC3', 'ETC1S', 'UASTC', …); kind: 'plain', 'bc1', 'bc3', 'bc7', 'etc2', 'etc2a', 'astc4', or null for one that is not read
 *   basis    'etc1s' | 'uastc' for a Basis Universal picture, else null; channels: what such a picture's channels hold ('rgb', 'rgba', 'rrr', 'rrra', 'rrrg', 'rg')
 *   levels   for each, the largest first: { offset, length, size (opened), width, height }
 *   keys     the file's keys and values (texts as texts, the rest as bytes); orientation: KTXorientation, 'rd' when it has none
 */
export function parseKTX2(data) {
  const d = data instanceof Uint8Array ? data : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data);
  if (d.length < 104 || MAGIC.some((b, i) => d[i] !== b)) fail('parseKTX2', 'this is not a KTX2 file');
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength), u32 = (o) => v.getUint32(o, true), u64 = (o) => v.getUint32(o, true) + v.getUint32(o + 4, true) * 4294967296;
  const vkFormat = u32(12), width = u32(20), height = u32(24), depth = u32(28), layers = u32(32), faces = u32(36), levelCount = u32(40), scheme = u32(44);
  const dfdAt = u32(48), dfdLen = u32(52), kvAt = u32(56), kvLen = u32(60), sgdAt = u64(64), sgdLen = u64(72), count = Math.max(1, levelCount);
  if (80 + count * 24 > d.length || dfdAt + dfdLen > d.length || kvAt + kvLen > d.length || sgdAt + sgdLen > d.length) fail('parseKTX2', 'the file is cut short');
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
  // what a Basis picture's channels hold, by its first sample's kind: colour, colour and alpha, one number three times, that and a second in alpha, or two numbers
  // (UASTC: 0 colour, 3 colour and alpha, 4 one number, 5 one number and a second in alpha, 6 two numbers. ETC1S, a slice a sample: 0 colour, 3 red, 4 green, 15 alpha)
  const sample = dfdLen >= 44 ? d[dfdAt + 31] & 15 : 0, next = dfdLen >= 60 ? d[dfdAt + 47] & 15 : -1;
  const channels = basis === 'uastc' ? (['rgb', , , 'rgba', 'rrr', 'rrrg', 'rg'][sample] || 'rgb') : basis === 'etc1s' ? (next === 4 ? 'rg' : (sample === 3 ? 'rrr' : 'rgb') + (next === 15 ? 'a' : '')) : null;
  const other = OTHERS.find(([a, b]) => vkFormat >= a && vkFormat <= b);
  return {
    width, height, depth, layers, faces, levelCount, vkFormat,
    format: known ? known[0] : basis ? basis.toUpperCase() : other ? other[2] : vkFormat === 0 && model > 127 ? `Basis Universal (a newer kind than ETC1S and UASTC: colour model ${model})` : `format ${vkFormat}`,
    kind: known ? known[1] : null,
    srgb: known ? known[3] : transfer === 2,
    basis, channels, supercompression: SCHEMES[scheme] ?? `scheme ${scheme}`, premultiplied: !!(flags & 1),
    orientation: typeof keys.KTXorientation === 'string' ? keys.KTXorientation : 'rd', keys, levels,
    /** Where the file keeps what all its levels share (a Basis picture's books), and how many bytes. */
    global: { offset: sgdAt, length: sgdLen },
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
 * Open a KTX2 file's picture: its bytes → what a Texture is made of.
 *   → { width, height, format, data, srgb, mipmap, packed, orientation }
 * format 'rgba8' | 'srgb8' | 'r8' | 'rg8' | 'rgba16f' | 'rgba32f' with `data` the pixels, top row first; or, packed: true,
 * 'bc1' | 'bc3' | 'etc2' | 'etc2a' | 'astc4' | 'bc7' with `data` the levels as the GPU takes them. Options: renderer (asked whether its GPU
 * reads a packed kind), srgb (whether it holds colours; not given: what the file says), rgba (true: plain pictures of one,
 * two or three bytes a pixel are made four), pixels (true: a Basis picture is always opened to pixels, never kept packed). It throws, naming what the file holds, for a kind that is not read.
 */
export async function openKTX2(bytes, { renderer = null, srgb, rgba = false, pixels = false } = {}) {
  const head = parseKTX2(bytes), what = `${/^[AE]/.test(head.format) ? 'an' : 'a'} ${head.format} picture`;
  if (!head.kind && !head.basis) fail('loadKTX2', `this file holds ${what}, which is not read`);
  if (head.faces !== 1 || head.layers > 0 || head.depth > 0 || !head.height) fail('loadKTX2', `this file holds ${head.faces === 6 ? 'a cube map' : head.depth ? 'a picture in three dimensions' : head.layers ? 'a pile of pictures' : 'a line of pixels'}, and one flat picture is what is read`);
  // one number and two (BC4, BC5): kept packed where the GPU reads them, opened where it does not (or where pixels are asked for)
  const few = head.kind === 'bc4' || head.kind === 'bc5', open = few && (pixels || !renderer || !textureSupport(renderer).rgtc);
  if (head.kind && head.kind !== 'plain' && !few) {
    const [needs, name, turn] = NEEDS[head.kind];
    if (!textureSupport(renderer)[needs]) fail('loadKTX2', `this file holds ${what}, and this GPU does not read ${name} pictures (a .ktx2 holds one kind; ${turn})`);
  }
  const file = await readKTX2(bytes), colours = srgb ?? file.srgb, { width, height } = file, n = width * height;
  if (file.kind && file.kind !== 'plain') {
    // blocks of pixels (four by four, but for ASTC's other blocks), as the GPU takes them: each level must hold exactly its blocks
    const bw = FORMATS[file.vkFormat][5] || 4, bh = FORMATS[file.vkFormat][6] || 4;
    file.data.forEach((level, i) => { const blocks = Math.ceil(Math.max(1, width >> i) / bw) * Math.ceil(Math.max(1, height >> i) / bh), size = FORMATS[file.vkFormat][2]; if (level.length !== blocks * size) fail('loadKTX2', `its level ${i} has ${level.length} bytes where ${blocks} blocks of ${size} need ${blocks * size}`); });
    if (open) {
      // BC4, or BC5's two halves: eight numbers between two ends (or six, with 0 and 255), three bits a pixel
      const per = file.kind === 'bc4' ? 1 : 2, src = file.data[0], out = new Uint8Array(n * per), tall = file.orientation[1] === 'u', pal = new Uint8Array(8);
      for (let by = 0, at = 0; by < height; by += 4) for (let bx = 0; bx < width; bx += 4) for (let c = 0; c < per; c++, at += 8) {
        const a = src[at], b = src[at + 1];
        pal[0] = a; pal[1] = b;
        if (a > b) for (let k = 1; k < 7; k++) pal[k + 1] = ((7 - k) * a + k * b + 3) / 7 | 0;
        else { for (let k = 1; k < 5; k++) pal[k + 1] = ((5 - k) * a + k * b + 2) / 5 | 0; pal[6] = 0; pal[7] = 255; }
        for (let half = 0; half < 2; half++) {
          const bits = src[at + 2 + half * 3] | (src[at + 3 + half * 3] << 8) | (src[at + 4 + half * 3] << 16);
          for (let k = 0; k < 8; k++) { const x = bx + (k & 3), y = by + half * 2 + (k >> 2); if (x < width && y < height) out[((tall ? height - 1 - y : y) * width + x) * per + c] = pal[(bits >> (k * 3)) & 7]; }
        }
      }
      return { width, height, format: per === 1 ? 'r8' : 'rg8', data: out, srgb: false, mipmap: file.levelCount !== 1, packed: false, orientation: 'rd' };
    }
    return { width, height, format: file.kind, data: file.data, srgb: file.kind === 'bc4' || file.kind === 'bc5' || file.kind === 'bc6h' ? false : colours, mipmap: file.data.length > 1, packed: true, orientation: file.orientation };
  }
  const up = file.orientation[1] === 'u', row = (y) => (up ? height - 1 - y : y) * width, done = (format, data, mipmap) => ({ width, height, format, data, srgb: colours, mipmap, packed: false, orientation: 'rd' });
  if (file.basis) {
    let px;
    if (file.basis === 'etc1s') {
      // ETC1S: the file's two books and tables, then the largest level's slice of colours and, if it has one, its second slice
      const d = bytes instanceof Uint8Array ? bytes : ArrayBuffer.isView(bytes) ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : new Uint8Array(bytes);
      const g = d.subarray(file.global.offset, file.global.offset + file.global.length), v = new DataView(g.buffer, g.byteOffset, g.byteLength), images = Math.max(1, file.levelCount);
      if (g.length < 20 + images * 20) fail('loadKTX2', 'an ETC1S picture without its books');
      const sizes = [v.getUint32(4, true), v.getUint32(8, true), v.getUint32(12, true)], at = 20 + images * 20;
      if (at + sizes[0] + sizes[1] + sizes[2] > g.length) fail('loadKTX2', 'an ETC1S picture whose books are cut short');
      const flags = v.getUint32(20, true), part = (o, level = 0) => { const from = v.getUint32(o, true), n = v.getUint32(o + 4, true), d = file.data[level]; if (!d || from + n > d.length) fail('loadKTX2', 'an ETC1S picture whose slices are cut short'); return n ? d.subarray(from, from + n) : null; };
      if (flags & 2 || file.keys.KTXanimData) fail('loadKTX2', 'this file holds texture video (frames that refer to the frame before), which is not read');
      const books = { endpointCount: v.getUint16(0, true), selectorCount: v.getUint16(2, true), endpoints: g.subarray(at, at + sizes[0]), selectors: g.subarray(at + sizes[0], at + sizes[0] + sizes[1]), tables: g.subarray(at + sizes[0] + sizes[1], at + sizes[0] + sizes[1] + sizes[2]) };
      const first = part(24) || fail('loadKTX2', 'an ETC1S picture with no slice of colours'), second = part(32);
      // colours alone, the right way up, with the levels it is to be drawn with: kept packed where the GPU of the renderer that
      // was named reads ETC2 (an ETC1S block is an ETC1 block, exactly) or, failing that, BC (the nearest BC1 block: near, not
      // exact). With no renderer named it is opened, which every GPU can draw; and one that asks for its smaller copies to be
      // made is opened too: a GPU makes none of packed ones
      // One with alpha likewise, in blocks of sixteen bytes: ETC2's (its alpha the nearest ETC2 can say) or BC3's. Two numbers are opened
      const can = !pixels && renderer && !up && file.levelCount >= 1 && file.channels !== 'rg' ? textureSupport(renderer) : {}, to = can.etc ? packETC1S : can.bc ? bcETC1S : null;
      if (to) {
        const levels = [to(books, first, width, height, second)];
        for (let i = 1; i < file.data.length; i++) levels.push(to(books, part(24 + i * 20, i) || fail('loadKTX2', 'an ETC1S picture with a level that has no slice of colours'), Math.max(1, width >> i), Math.max(1, height >> i), second && (part(32 + i * 20, i) || fail('loadKTX2', 'an ETC1S picture with a level that has no slice of alpha'))));
        return { width, height, format: can.etc ? (second ? 'etc2a' : 'etc2') : second ? 'bc3' : 'bc1', data: levels, srgb: colours, mipmap: levels.length > 1, packed: true, orientation: file.orientation };
      }
      px = decodeETC1S(books, first, second, width, height, { as: file.channels === 'rg' ? 'green' : 'alpha' });
    } else {
      // UASTC: kept packed where the GPU of the renderer that was named reads ASTC (a UASTC block is an ASTC block, exactly), or,
      // failing that, BC7 (the nearest BC7 block: near, not exact), every level in the file; not one that keeps a second number
      // in alpha, which is opened so that the number can be moved to green
      const can = !pixels && renderer && !up && file.levelCount >= 1 && file.channels !== 'rrrg' ? textureSupport(renderer) : {}, as = can.astc ? 'astc4' : can.bc7 ? 'bc7' : '';
      if (as) return { width, height, format: as, data: file.data.map((blocks, i) => (as === 'bc7' ? bc7UASTC : packUASTC)(blocks, Math.max(1, width >> i), Math.max(1, height >> i))), srgb: colours, mipmap: file.data.length > 1, packed: true, orientation: file.orientation };
      // otherwise blocks of sixteen bytes → pixels. A second number kept in alpha (two-channel pictures such as normals) is moved to green
      px = decodeUASTC(file.data[0], width, height);
      if (file.channels === 'rrrg') for (let i = 0; i < px.length; i += 4) { px[i + 1] = px[i + 3]; px[i + 2] = 0; px[i + 3] = 255; }
    }
    if (up) for (let y = 0, line = width * 4; y < height >> 1; y++) { const a = px.subarray(y * line, (y + 1) * line), b = px.subarray((height - 1 - y) * line, (height - y) * line), keep = a.slice(); a.set(b); b.set(keep); }
    return done(colours ? 'srgb8' : 'rgba8', px, file.levelCount !== 1);
  }
  const size = FORMATS[file.vkFormat][2], src = file.data[0], mip = file.levelCount !== 1;
  if (src.length !== n * size) fail('loadKTX2', `its largest level has ${src.length} bytes where ${width} × ${height} pixels of ${size} need ${n * size}`);
  const packedAs = FORMATS[file.vkFormat][4];
  if (packedAs) {
    // floats packed three to a word → sixteen bits each. R11G11B10: red and green five bits of exponent and six of the number,
    // blue five and five; RGB9E5: nine bits each and one exponent of five for all three
    const whole = new Uint16Array(n * 4), view = new DataView(src.buffer, src.byteOffset, src.byteLength);
    const small = (bits, m) => { const e = bits >> m, f = bits & ((1 << m) - 1); return e === 0 ? (f / (1 << m)) * 6.103515625e-5 : e === 31 ? 65504 : (1 + f / (1 << m)) * Math.pow(2, e - 15); };
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const v = view.getUint32((row(y) + x) * 4, true), o = (y * width + x) * 4;
      if (packedAs === 'packed11') { whole[o] = toHalf(small(v & 0x7ff, 6)); whole[o + 1] = toHalf(small((v >>> 11) & 0x7ff, 6)); whole[o + 2] = toHalf(small(v >>> 22, 5)); }
      else { const k = Math.pow(2, (v >>> 27) - 24); whole[o] = toHalf((v & 0x1ff) * k); whole[o + 1] = toHalf(((v >>> 9) & 0x1ff) * k); whole[o + 2] = toHalf(((v >>> 18) & 0x1ff) * k); }
      whole[o + 3] = 15360;
    }
    return done('rgba16f', whole, false);
  }
  if (size > 4) {
    // floats: sixteen bits or thirty-two a number, as the GPU takes them
    const per = size / 4, whole = per === 2 ? new Uint16Array(n * 4) : new Float32Array(n * 4), view = new DataView(src.buffer, src.byteOffset, src.byteLength);
    for (let y = 0; y < height; y++) for (let i = 0; i < width * 4; i++) { const o = (row(y) * 4 + i) * per; whole[y * width * 4 + i] = per === 2 ? view.getUint16(o, true) : view.getFloat32(o, true); }
    return done(per === 2 ? 'rgba16f' : 'rgba32f', whole, false);
  }
  if (!colours && size <= 2 && !rgba) {
    const data = new Uint8Array(n * size);
    for (let y = 0; y < height; y++) data.set(src.subarray(row(y) * size, (row(y) + width) * size), y * width * size);
    return done(size === 1 ? 'r8' : 'rg8', data, mip);
  }
  // four bytes a pixel, red first: what is missing is nothing, and all there
  const swap = file.vkFormat === 30 || file.vkFormat === 36 || file.vkFormat === 44 || file.vkFormat === 50, data = new Uint8Array(n * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (row(y) + x) * size, o = (y * width + x) * 4;
    data[o] = src[i + (swap ? 2 : 0)]; data[o + 1] = size > 1 ? src[i + 1] : 0; data[o + 2] = size > 2 ? src[i + (swap ? 0 : 2)] : 0; data[o + 3] = size > 3 ? src[i + 3] : 255;
  }
  return done(colours ? 'srgb8' : 'rgba8', data, mip);
}

/**
 * A picture from a KTX2 file, as a Texture. source: a URL or the file's bytes. Options:
 *   renderer    the renderer that will draw it: asked whether its GPU reads a packed kind (BC and BC7 on desktops, ETC2 and ASTC on phones)
 *   filter, wrap, anisotropy   as loadTexture() ('linear', 'repeat', 1)
 *   srgb        whether it holds colours; not given: what the file says
 *   fetch       your own way to get the file
 * A plain or UASTC picture's smaller copies are made on the GPU (the file's own are not used; a
 * file that says it has exactly one level gets none). A picture stored bottom row first is turned
 * the right way up when it is plain; a packed one cannot be, and `texture.orientation` says so.
 * It throws, naming what the file holds, for a kind that is not read or that this GPU does not read.
 */
export async function loadKTX2(source, { renderer = null, filter, wrap = 'repeat', anisotropy = 1, srgb, pixels = false, fetch: get = globalThis.fetch } = {}) {
  let bytes = source;
  if (typeof source === 'string') { const res = await get(source); if (!res.ok) fail('loadKTX2', `${source}: ${res.status}`); bytes = new Uint8Array(await res.arrayBuffer()); }
  const k = await openKTX2(bytes, { renderer, srgb, pixels });
  const texture = new Texture({ width: k.width, height: k.height, data: k.data, format: k.format, ...(k.packed ? { srgb: k.srgb } : {}), filter: filter || (k.format === 'rgba32f' ? 'nearest' : 'linear'), wrap, mipmap: k.mipmap, anisotropy });
  texture.orientation = k.orientation;
  return texture;
}

/**
 * Let models read the pictures they keep in KTX2 files (glTF's KHR_texture_basisu): call it
 * once, and every loadGLTF() and <Model> after it opens them. (It is asked for by name so
 * that a page whose models have no such pictures does not carry this reader.)
 */
export function useKTX2() { readers.ktx2 = openKTX2; }
