/**
 * Clarity.js — golden frames
 *
 * A picture of a scene at a fixed moment, kept beside the tests, and compared with what the
 * scene draws now. With a clock that can be stepped and chance that comes from a seed, the same
 * moment draws the same picture, so a change in the picture is a change in the code.
 *
 *   import { matchGolden, compareFrames } from '@ozsarman/clarityjs/golden'
 *
 *   // in the page (Playwright, or any browser you drive):
 *   //   clock.pause(); for (let i = 0; i < 120; i++) clock.step(1 / 60)
 *   //   return packFrame(readFrame(scene))                 both from '@clarity-js/gl'
 *   const r = await matchGolden('tests/golden/harbour-2s.png', frame, { threshold: 8, tolerance: 0.002 })
 *   if (!r.pass) throw new Error(r.message)             // …-2s.actual.png and …-2s.diff.png are beside it
 *
 * The first run writes the picture; so does CLARITY_UPDATE_GOLDEN=1, when the change is meant.
 * A frame is { width, height, data }: RGBA bytes, top row first (data may be base64 text, as
 * packFrame() makes it to cross from the page).
 *
 * threshold: how far a colour channel (0 … 255) may be off before a pixel counts as different.
 * tolerance: the share of pixels (0 … 1) that may be different. Two GPUs do not round alike, and
 * edges land differently: on one machine both can be 0, across machines give them some room.
 */

const bytes = (data) => (typeof data === 'string' ? Uint8Array.from(atob(data), (c) => c.charCodeAt(0)) : data);

/**
 * Compare two frames.
 * @returns {{ pass: boolean, different: number, ratio: number, max: number, message: string, diff?: object }}
 *   different: pixels off by more than `threshold`; max: the largest difference in any channel;
 *   diff (when asked for): a frame that shows them, red on a faded copy of the first.
 */
export function compareFrames(a, b, { threshold = 0, tolerance = 0, diff = false } = {}) {
  if (a.width !== b.width || a.height !== b.height) return { pass: false, different: -1, ratio: 1, max: 255, message: `the sizes differ: ${a.width}×${a.height} against ${b.width}×${b.height}` };
  const p = bytes(a.data), q = bytes(b.data), n = a.width * a.height, out = diff ? new Uint8Array(n * 4) : null;
  let different = 0, max = 0;
  for (let i = 0; i < n * 4; i += 4) {
    const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]), Math.abs(p[i + 3] - q[i + 3]));
    if (d > max) max = d;
    if (d > threshold) different++;
    if (out) { const g = 160 + ((p[i] + p[i + 1] + p[i + 2]) >> 4); out[i] = d > threshold ? 255 : g; out[i + 1] = out[i + 2] = d > threshold ? 0 : g; out[i + 3] = 255; }
  }
  const ratio = n ? different / n : 0, pass = ratio <= tolerance;
  return {
    pass, different, ratio, max,
    message: pass ? 'the frames match' : `${different} of ${n} pixels differ by more than ${threshold} (${(ratio * 100).toFixed(2)} %, allowed ${(tolerance * 100).toFixed(2)} %; the largest difference is ${max})`,
    ...(out ? { diff: { width: a.width, height: a.height, data: out } } : {}),
  };
}

// ─── PNG, with nothing but Node's own zlib ────────────────────────────────────
const node = (name) => import(/* @vite-ignore */ 'node:' + name);
let table = null;
function crc32(buf) {
  table ||= Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const SIGN = [137, 80, 78, 71, 13, 10, 26, 10];

/** A frame → the bytes of a PNG file (Node). */
export async function encodePNG(frame) {
  const { deflateSync } = await node('zlib');
  const { width, height } = frame, data = bytes(frame.data), raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  const chunk = (type, body) => {
    const out = Buffer.alloc(12 + body.length);
    out.writeUInt32BE(body.length, 0); out.write(type, 4, 'latin1'); body.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 6;       // 8 bits a channel, RGBA
  return Buffer.concat([Buffer.from(SIGN), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** The bytes of a PNG file → a frame (Node). Reads 8-bit RGB and RGBA that are not interlaced: what encodePNG and most tools write. */
export async function decodePNG(file) {
  const { inflateSync } = await node('zlib');
  const buf = Buffer.from(file);
  if (!SIGN.every((v, i) => buf[i] === v)) throw new Error('[clarity golden] not a PNG file');
  let at = 8, width = 0, height = 0, channels = 4;
  const parts = [];
  while (at < buf.length) {
    const size = buf.readUInt32BE(at), type = buf.toString('latin1', at + 4, at + 8), body = buf.subarray(at + 8, at + 8 + size);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0); height = body.readUInt32BE(4); channels = body[9] === 6 ? 4 : body[9] === 2 ? 3 : 0;
      if (body[8] !== 8 || !channels || body[12]) throw new Error('[clarity golden] this PNG is not 8-bit RGB or RGBA, or is interlaced: save it again as plain RGBA');
    } else if (type === 'IDAT') parts.push(body);
    else if (type === 'IEND') break;
    at += 12 + size;
  }
  const raw = inflateSync(Buffer.concat(parts)), line = width * channels, data = new Uint8Array(width * height * 4), row = new Uint8Array(line), up = new Uint8Array(line);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (line + 1)], src = raw.subarray(y * (line + 1) + 1, (y + 1) * (line + 1));
    for (let x = 0; x < line; x++) {
      const a = x >= channels ? row[x - channels] : 0, b = up[x], c = x >= channels ? up[x - channels] : 0;
      let v = src[x];
      if (filter === 1) v += a; else if (filter === 2) v += b; else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      row[x] = v & 255;
    }
    for (let x = 0; x < width; x++) { const o = (y * width + x) * 4, i = x * channels; data[o] = row[i]; data[o + 1] = row[i + 1]; data[o + 2] = row[i + 2]; data[o + 3] = channels === 4 ? row[i + 3] : 255; }
    up.set(row);
  }
  return { width, height, data };
}

/**
 * Compare a frame with the picture kept in `file` (Node).
 * No file yet, or `update` (CLARITY_UPDATE_GOLDEN=1): the frame is written there and it passes.
 * When they differ, `file` minus .png, plus .actual.png and .diff.png, are written beside it.
 * @returns {Promise<{ pass, created?, different, ratio, max, message, actual?, diff? }>}
 */
export async function matchGolden(file, frame, { threshold = 0, tolerance = 0, update = undefined } = {}) {
  const fs = await node('fs/promises'), path = await node('path');
  const want = update ?? !!globalThis.process?.env?.CLARITY_UPDATE_GOLDEN;
  const now = { width: frame.width, height: frame.height, data: bytes(frame.data) };
  const there = await fs.readFile(file).catch(() => null);
  if (!there || want) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, await encodePNG(now));
    return { pass: true, created: true, different: 0, ratio: 0, max: 0, message: `wrote ${file}` };
  }
  const r = compareFrames(await decodePNG(there), now, { threshold, tolerance, diff: true });
  const base = file.replace(/\.png$/i, ''), actual = base + '.actual.png', diff = base + '.diff.png';
  if (r.pass) { await fs.rm(actual, { force: true }); await fs.rm(diff, { force: true }); return { ...r, diff: undefined }; }
  await fs.writeFile(actual, await encodePNG(now));
  if (r.diff) await fs.writeFile(diff, await encodePNG(r.diff));
  return { ...r, message: `${path.basename(file)}: ${r.message}. See ${path.basename(actual)}${r.diff ? ' and ' + path.basename(diff) : ''}`, actual, diff: r.diff ? diff : undefined };
}
