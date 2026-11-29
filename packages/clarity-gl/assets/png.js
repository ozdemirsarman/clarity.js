// @clarity-js/gl/assets — reading a PNG at build time (Node), with nothing but zlib.
// Every kind a PNG can be (grey, colour, palette, with or without alpha; 1 to 16 bits) comes
// out as RGBA bytes, top row first. Interlaced files are not read: save them without it.

import zlib from 'node:zlib';

const fail = (m) => { throw new Error('[clarity-gl/assets] ' + m); };

/** A PNG file's bytes → { width, height, data: RGBA bytes, alpha: whether any pixel is not opaque }. */
export function decodePNG(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length < 33 || v.getUint32(0) !== 0x89504e47 || v.getUint32(4) !== 0x0d0a1a0a) fail('not a PNG file');
  let at = 8, width = 0, height = 0, depth = 8, kind = 6, interlace = 0, palette = null, clear = null;
  const idat = [];
  while (at + 12 <= u8.length) {
    const length = v.getUint32(at), type = String.fromCharCode(u8[at + 4], u8[at + 5], u8[at + 6], u8[at + 7]), body = u8.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') { width = v.getUint32(at + 8); height = v.getUint32(at + 12); depth = body[8]; kind = body[9]; interlace = body[12]; }
    else if (type === 'PLTE') palette = body;
    else if (type === 'tRNS') clear = body;
    else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    at += 12 + length;
  }
  if (interlace) fail('an interlaced PNG is not read: save it without interlacing');
  const channels = [1, 0, 3, 1, 2, 0, 4][kind];
  if (!channels || !width || !height) fail('a PNG of a kind that is not read');
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = Math.max(1, (channels * depth) >> 3), stride = Math.ceil((width * channels * depth) / 8);
  const lines = new Uint8Array(stride * height);
  for (let y = 0, p = 0; y < height; y++) {              // undo the filter each row was saved with
    const f = raw[p++], row = y * stride, up = row - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? lines[row + x - bpp] : 0, b = y ? lines[up + x] : 0, c = y && x >= bpp ? lines[up + x - bpp] : 0;
      let add = 0;
      if (f === 1) add = a; else if (f === 2) add = b; else if (f === 3) add = (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      lines[row + x] = (raw[p++] + add) & 255;
    }
  }
  const data = new Uint8Array(width * height * 4), top = (1 << depth) - 1;
  const sample = (row, i) => {                           // the i-th number of a row, as a byte
    if (depth === 8) return lines[row + i];
    if (depth === 16) return lines[row + i * 2];
    const bit = i * depth, v2 = (lines[row + (bit >> 3)] >> (8 - depth - (bit & 7))) & top;
    return kind === 3 ? v2 : Math.round((v2 * 255) / top);
  };
  let alpha = false;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const row = y * stride, o = (y * width + x) * 4;
    let r, g, b, a = 255;
    if (kind === 3) { const i = sample(row, x); r = palette[i * 3]; g = palette[i * 3 + 1]; b = palette[i * 3 + 2]; if (clear && i < clear.length) a = clear[i]; }
    else if (kind === 0 || kind === 4) { r = g = b = sample(row, x * channels); if (kind === 4) a = sample(row, x * 2 + 1); else if (clear && depth <= 8 && clear[1] === (depth === 8 ? r : Math.round((r * top) / 255))) a = 0; }
    else { r = sample(row, x * channels); g = sample(row, x * channels + 1); b = sample(row, x * channels + 2); if (kind === 6) a = sample(row, x * 4 + 3); else if (clear && depth === 8 && clear[1] === r && clear[3] === g && clear[5] === b) a = 0; }
    data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = a;
    if (a < 255) alpha = true;
  }
  return { width, height, data, alpha };
}

let crcs = null;
function crc(bytes) {
  if (!crcs) { crcs = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcs[n] = c; } }
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = crcs[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
/** RGBA bytes → a PNG file's bytes (for tools and tests; not small, not slow). */
export function encodePNG({ width, height, data }) {
  const raw = new Uint8Array((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) raw.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  const chunk = (type, body) => { const out = new Uint8Array(12 + body.length), v = new DataView(out.buffer); v.setUint32(0, body.length); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i); out.set(body, 8); v.setUint32(8 + body.length, crc(out.subarray(4, 8 + body.length))); return out; };
  const head = new Uint8Array(13), hv = new DataView(head.buffer);
  hv.setUint32(0, width); hv.setUint32(4, height); head[8] = 8; head[9] = 6;
  return new Uint8Array(Buffer.concat([Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', new Uint8Array(0))]));
}
