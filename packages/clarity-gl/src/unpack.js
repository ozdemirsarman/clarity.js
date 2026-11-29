// @clarity-js/gl — opening what the build's asset step packed (see pack.js). No part of the
// renderer is needed for it, so the loader can fetch this alone when it meets a packed model.
const text = (bytes) => new TextDecoder().decode(bytes);
/** Bytes that were deflated → the bytes they were (the browser's own inflate; Node's too). */
export async function inflate(bytes) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
const is = (u8, magic) => u8.length > 8 && u8[0] === magic.charCodeAt(0) && u8[1] === magic.charCodeAt(1) && u8[2] === magic.charCodeAt(2) && u8[3] === magic.charCodeAt(3);
/** Whether these bytes are a packed model (what loadGLTF() looks at before reading a file as glTF). */
export const isPackedModel = (u8) => is(u8, 'CLM1');
async function open(bytes, magic, what) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength);
  if (!is(u8, magic)) throw new Error(`[clarity-gl] this is not a packed ${what}`);
  const raw = await inflate(u8.subarray(4)), n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  return { json: JSON.parse(text(raw.subarray(4, 4 + n))), data: raw.subarray(4 + n) };
}

const unzig = (z) => (z >>> 1) ^ -(z & 1);
const DECODE = {
  // steps on a grid between the smallest and the largest value: two bytes a number, low bytes together, high bytes together
  q(s, src, out) {
    const { count, size, bits, min, max } = s, top = (1 << bits) - 1;
    for (let c = 0; c < size; c++) {
      const lo = c * 2 * count, hi = lo + count, span = (max[c] - min[c]) / top;
      for (let i = 0, q = 0; i < count; i++) { q = (q + unzig(src[lo + i] | (src[hi + i] << 8))) & 0xffff; out[i * size + c] = min[c] + q * span; }
    }
  },
  // a direction as a point on a folded square (two numbers); octw: and a sign beside it (tangents)
  oct(s, src, out) {
    const { count, size } = s, k = 2 / 255;
    for (let i = 0; i < count; i++) {
      let x = src[i] * k - 1, y = src[count + i] * k - 1;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const ox = x; x = (1 - Math.abs(y)) * (ox < 0 ? -1 : 1); y = (1 - Math.abs(ox)) * (y < 0 ? -1 : 1); }
      const l = Math.hypot(x, y, z) || 1;
      out[i * size] = x / l; out[i * size + 1] = y / l; out[i * size + 2] = z / l;
      if (size === 4) out[i * 4 + 3] = src[2 * count + i] ? 1 : -1;
    }
  },
  u8n(s, src, out) { const { count, size } = s; for (let c = 0; c < size; c++) for (let i = 0; i < count; i++) out[i * size + c] = src[c * count + i] / 255; },
  // numbers from −1 to 1 in two bytes each (turns), brought back to length one
  i16n(s, src, out) {
    const { count, size } = s;
    for (let i = 0; i < count; i++) {
      let l = 0;
      for (let c = 0; c < size; c++) { const v = ((src[c * 2 * count + i] | (src[(c * 2 + 1) * count + i] << 8)) << 16 >> 16) / 32767; out[i * size + c] = v; l += v * v; }
      l = Math.sqrt(l) || 1;
      for (let c = 0; c < size; c++) out[i * size + c] /= l;
    }
  },
  // indices: how far below the next corner not yet named, in as few bytes as it takes
  idx(s, src, out) {
    for (let i = 0, at = 0, next = 0; i < s.count; i++) {
      let z = 0, shift = 0, b;
      do { b = src[at++]; z |= (b & 127) << shift; shift += 7; } while (b & 128);
      const v = next - unzig(z >>> 0);
      out[i] = v;
      if (v >= next) next = v + 1;
    }
  },
  // floats with their bytes sorted by place, so like lies beside like
  f32(s, src, out) { const n = s.count * s.size, b = new Uint8Array(out.buffer, out.byteOffset, n * 4); for (let p = 0; p < 4; p++) for (let i = 0; i < n; i++) b[i * 4 + p] = src[p * n + i]; },
};
const ARRAYS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };

/** A packed model → { json, bin }: ordinary glTF, as parseGLB() gives it. loadGLTF() takes it as it is. */
export async function unpackModel(bytes) {
  const { json, data } = await open(bytes, 'CLM1', 'model'), pack = json.extras.clarityPack;
  const bin = new Uint8Array(json.buffers[0].byteLength);
  for (const s of pack.streams) {
    const view = json.bufferViews[s.view], src = data.subarray(s.offset, s.offset + s.length);
    if (s.mode === 'raw') { bin.set(src, view.byteOffset); continue; }
    const A = ARRAYS[s.type];
    DECODE[s.mode](s, src, new A(bin.buffer, view.byteOffset, s.count * s.size));
  }
  delete json.extras.clarityPack;
  if (!Object.keys(json.extras).length) delete json.extras;
  return { json, bin };
}

/** A packed texture → { width, height, format: 'bc1' | 'bc3' | 'etc2' | 'etc2a', srgb, levels: [bytes, …] }. */
export async function unpackTexture(bytes) {
  const { json, data } = await open(bytes, 'CLT1', 'texture');
  let at = 0;
  return { width: json.width, height: json.height, format: json.format, srgb: !!json.srgb, alpha: !!json.alpha, levels: json.levels.map((n) => data.subarray(at, (at += n))) };
}
