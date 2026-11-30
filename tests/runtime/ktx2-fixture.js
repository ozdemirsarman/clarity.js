/**
 * KTX2 files made for the tests, byte by byte as the format's description lays them out:
 * the identifier, the header, the index of levels, a data format descriptor, the keys, then
 * the levels, the smallest first. squeeze: a function that squeezes one level (Node's own
 * Zstandard or zlib), with `scheme` saying which (0 none, 1 BasisLZ, 2 Zstandard, 3 zlib).
 * sample: the kind of the descriptor's first sample (what a Basis picture's channels hold), or a list of kinds, a sample each;
 * none: a descriptor with no samples. global: what all levels share (a Basis picture's books), kept before the levels.
 */
export function makeKTX2({ vkFormat, width, height, depth = 0, layers = 0, faces = 1, levels, levelCount = levels.length, scheme = 0, squeeze = (b) => b, keys = {}, model = 1, transfer = 1, flags = 0, align = 4, sample = null, global = null }) {
  const text = new TextEncoder(), kv = [];
  for (const [k, v] of Object.entries(keys).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const key = text.encode(k), value = typeof v === 'string' ? text.encode(v + '\0') : v, n = key.length + 1 + value.length, entry = new Uint8Array(4 + n + ((4 - (n % 4)) % 4));
    new DataView(entry.buffer).setUint32(0, n, true); entry.set(key, 4); entry.set(value, 4 + key.length + 1);
    kv.push(entry);
  }
  const kvLen = kv.reduce((n, e) => n + e.length, 0), stored = levels.map(squeeze), samples = sample == null ? [] : [].concat(sample), index = 80 + levels.length * 24, dfdAt = index, dfdLen = 28 + samples.length * 16, kvAt = dfdAt + dfdLen;
  const sgdAt = global ? Math.ceil((kvAt + kvLen) / 8) * 8 : 0;
  // the levels go in smallest first, each where its bytes may begin
  const at = new Array(levels.length); let end = global ? sgdAt + global.length : kvAt + kvLen;
  for (let i = levels.length - 1; i >= 0; i--) { if (scheme === 0) end = Math.ceil(end / align) * align; at[i] = end; end += stored[i].length; }
  const out = new Uint8Array(end), v = new DataView(out.buffer);
  out.set([0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a]);
  [vkFormat, 1, width, height, depth, layers, faces, levelCount, scheme, dfdAt, dfdLen, kvLen ? kvAt : 0, kvLen].forEach((x, i) => v.setUint32(12 + i * 4, x, true));
  levels.forEach((level, i) => { const o = 80 + i * 24; v.setUint32(o, at[i], true); v.setUint32(o + 8, stored[i].length, true); v.setUint32(o + 16, scheme === 1 ? 0 : level.length, true); });
  v.setUint32(dfdAt, dfdLen, true); v.setUint32(dfdAt + 8, 2 | ((dfdLen - 4) << 16), true);
  samples.forEach((kind, i) => { out[dfdAt + 28 + i * 16 + 2] = 127; out[dfdAt + 28 + i * 16 + 3] = kind; });
  if (global) { v.setUint32(64, sgdAt, true); v.setUint32(72, global.length, true); out.set(global, sgdAt); }
  out[dfdAt + 12] = model; out[dfdAt + 13] = 1; out[dfdAt + 14] = transfer; out[dfdAt + 15] = flags;
  let o = kvAt; for (const e of kv) { out.set(e, o); o += e.length; }
  stored.forEach((bytes, i) => out.set(bytes, at[i]));
  return out;
}

/** A picture of four squares, `size` wide: red and green above, blue and white below. Four bytes a pixel, top row first. */
export function fourSquares(size = 8) {
  const out = new Uint8Array(size * size * 4), half = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) out.set(y < half ? (x < half ? [255, 0, 0, 255] : [0, 255, 0, 255]) : (x < half ? [0, 0, 255, 255] : [255, 255, 255, 255]), (y * size + x) * 4);
  return out;
}
/** The same four squares packed as BC1: one block of one colour for each square of an 8 × 8 picture, and its smaller copies (4, 2 and 1 wide: the top left's red, as a smaller copy cannot hold four). */
export function fourSquaresBC1() {
  const block = (c) => Uint8Array.of(c & 255, c >> 8, c & 255, c >> 8, 0, 0, 0, 0), red = 0xf800, green = 0x07e0, blue = 0x001f, white = 0xffff, big = new Uint8Array(32);
  [red, green, blue, white].forEach((c, i) => big.set(block(c), i * 8));
  return [big, block(red), block(red), block(red)];
}
/** And as ETC2 RGB: each block two halves of one colour, every pixel that colour and a little (the format's smallest step, 2 of 255). */
export function fourSquaresETC2() {
  const block = (r, g, b) => Uint8Array.of(r * 17, g * 17, b * 17, 0, 0, 0, 0, 0), big = new Uint8Array(32);
  [[15, 0, 0], [0, 15, 0], [0, 0, 15], [15, 15, 15]].forEach((c, i) => big.set(block(...c), i * 8));
  return [big, block(15, 0, 0), block(15, 0, 0), block(15, 0, 0)];
}

/** A UASTC block of one colour (the format's mode 8): its five-bit code, then red, green, blue and alpha, eight bits each. */
export function solidUASTC(r, g, b, a = 255) {
  const out = new Uint8Array(16), bits = [[0x17, 5], [r, 8], [g, 8], [b, 8], [a, 8]]; let p = 0;
  for (const [v, n] of bits) for (let k = 0; k < n; k++, p++) out[p >> 3] |= ((v >> k) & 1) << (p & 7);
  return out;
}
/** The four squares as UASTC: an 8 × 8 picture of four blocks, each of one colour. */
export function fourSquaresUASTC() { const out = new Uint8Array(64); [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255]].forEach((c, i) => out.set(solidUASTC(...c), i * 16)); return out; }
