// @clarity-js/gl/assets — pictures, packed at build time (Node) the way a GPU keeps them.
//
//   const { bc, etc, info } = packTexture(fs.readFileSync('wall.png'))
//
// A picture drawn from a PNG or a JPEG is opened into four bytes a pixel on the GPU, and a third
// more for its smaller copies. A packed picture stays packed on the GPU: blocks of four by four
// pixels in 8 or 16 bytes (4 or 8 bits a pixel instead of 32). Two kinds are written, because no
// one kind is read everywhere: BC (BC1, or BC3 when the picture has alpha) for desktop GPUs, ETC2
// for phones. The smaller copies are made here, in linear light, so nothing is worked out when
// the picture arrives. The page asks its GPU which it reads and fetches that one (loadTexture()).

import zlib from 'node:zlib';
import { decodePNG } from './png.js';
import { decodeJPEG } from './jpeg.js';

const fail = (m) => { throw new Error('[clarity-gl/assets] ' + m); };

// ── smaller copies ───────────────────────────────────────────────────────────
const TO_LINEAR = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
const toSRGB = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
/** A picture at another size (each new pixel the average of what it covers; colours averaged as light when srgb). */
export function resize({ width, height, data }, w, h, srgb = true) {
  if (w === width && h === height) return { width, height, data };
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * height) / h), y1 = Math.max(y0 + 1, Math.ceil(((y + 1) * height) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * width) / w), x1 = Math.max(x0 + 1, Math.ceil(((x + 1) * width) / w));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let v = y0; v < y1 && v < height; v++) for (let u = x0; u < x1 && u < width; u++) {
        const i = (v * width + u) * 4;
        if (srgb) { r += TO_LINEAR[data[i]]; g += TO_LINEAR[data[i + 1]]; b += TO_LINEAR[data[i + 2]]; } else { r += data[i]; g += data[i + 1]; b += data[i + 2]; }
        a += data[i + 3]; n++;
      }
      const o = (y * w + x) * 4;
      if (srgb) { out[o] = toSRGB(r / n); out[o + 1] = toSRGB(g / n); out[o + 2] = toSRGB(b / n); } else { out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n); out[o + 2] = Math.round(b / n); }
      out[o + 3] = Math.round(a / n);
    }
  }
  return { width: w, height: h, data: out };
}
// the sixteen pixels of a block, the edge repeated where the picture ends inside it
function block(img, bx, by, px) {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const i = (Math.min(img.height - 1, by * 4 + y) * img.width + Math.min(img.width - 1, bx * 4 + x)) * 4, o = (y * 4 + x) * 4;
    px[o] = img.data[i]; px[o + 1] = img.data[i + 1]; px[o + 2] = img.data[i + 2]; px[o + 3] = img.data[i + 3];
  }
}

// ── BC1 / BC3 (desktop) ──────────────────────────────────────────────────────
const to565 = (r, g, b) => (Math.round((r * 31) / 255) << 11) | (Math.round((g * 63) / 255) << 5) | Math.round((b * 31) / 255);
const from565 = (c, out, o) => { const r = c >> 11, g = (c >> 5) & 63, b = c & 31; out[o] = (r << 3) | (r >> 2); out[o + 1] = (g << 2) | (g >> 4); out[o + 2] = (b << 3) | (b >> 2); };
const pal = new Uint8Array(12);
function bc1(px, out, o) {
  // the line through the colours they lie along most, and its two ends
  let mr = 0, mg = 0, mb = 0;
  for (let i = 0; i < 64; i += 4) { mr += px[i]; mg += px[i + 1]; mb += px[i + 2]; }
  mr /= 16; mg /= 16; mb /= 16;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let i = 0; i < 64; i += 4) { const r = px[i] - mr, g = px[i + 1] - mg, b = px[i + 2] - mb; xx += r * r; xy += r * g; xz += r * b; yy += g * g; yz += g * b; zz += b * b; }
  let ax = 1, ay = 1, az = 1;
  for (let k = 0; k < 6; k++) { const nx = xx * ax + xy * ay + xz * az, ny = xy * ax + yy * ay + yz * az, nz = xz * ax + yz * ay + zz * az, l = Math.hypot(nx, ny, nz); if (l < 1e-6) break; ax = nx / l; ay = ny / l; az = nz / l; }
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 64; i += 4) { const d = (px[i] - mr) * ax + (px[i + 1] - mg) * ay + (px[i + 2] - mb) * az; if (d < lo) lo = d; if (d > hi) hi = d; }
  const clamp = (v) => Math.max(0, Math.min(255, v));
  let c0 = to565(clamp(mr + ax * hi), clamp(mg + ay * hi), clamp(mb + az * hi)), c1 = to565(clamp(mr + ax * lo), clamp(mg + ay * lo), clamp(mb + az * lo));
  let bits = 0;
  for (let pass = 0; pass < 2; pass++) {
    if (c0 < c1) { const t = c0; c0 = c1; c1 = t; }
    from565(c0, pal, 0); from565(c1, pal, 3);
    for (let c = 0; c < 3; c++) { pal[6 + c] = (2 * pal[c] + pal[3 + c] + 1) / 3; pal[9 + c] = (pal[c] + 2 * pal[3 + c] + 1) / 3; }
    bits = 0;
    // each pixel takes the nearest of the four; then the ends are moved to fit the pixels that chose them, once
    let a2 = 0, b2 = 0, ab = 0, ar = 0, ag = 0, abl = 0, br = 0, bg = 0, bb = 0;
    for (let p = 0; p < 16; p++) {
      const r = px[p * 4], g = px[p * 4 + 1], b = px[p * 4 + 2];
      let best = 0, err = Infinity;
      for (let k = 0; k < 4; k++) { const dr = r - pal[k * 3], dg = g - pal[k * 3 + 1], db = b - pal[k * 3 + 2], e = dr * dr + dg * dg + db * db; if (e < err) { err = e; best = k; } }
      bits |= best << (p * 2);
      const wa = best === 0 ? 1 : best === 1 ? 0 : best === 2 ? 2 / 3 : 1 / 3, wb = 1 - wa;
      a2 += wa * wa; b2 += wb * wb; ab += wa * wb; ar += wa * r; ag += wa * g; abl += wa * b; br += wb * r; bg += wb * g; bb += wb * b;
    }
    const det = a2 * b2 - ab * ab;
    if (pass || c0 === c1 || Math.abs(det) < 1e-4) break;
    const n0 = to565(clamp((ar * b2 - br * ab) / det), clamp((ag * b2 - bg * ab) / det), clamp((abl * b2 - bb * ab) / det)), n1 = to565(clamp((br * a2 - ar * ab) / det), clamp((bg * a2 - ag * ab) / det), clamp((bb * a2 - abl * ab) / det));
    if (n0 === c0 && n1 === c1) break;
    c0 = n0; c1 = n1;
  }
  if (c0 === c1) bits = 0;                               // one colour: every pixel the first
  out[o] = c0 & 255; out[o + 1] = c0 >> 8; out[o + 2] = c1 & 255; out[o + 3] = c1 >> 8;
  out[o + 4] = bits & 255; out[o + 5] = (bits >>> 8) & 255; out[o + 6] = (bits >>> 16) & 255; out[o + 7] = (bits >>> 24) & 255;
}
function bc3alpha(px, out, o) {
  let lo = 255, hi = 0;
  for (let i = 3; i < 64; i += 4) { if (px[i] < lo) lo = px[i]; if (px[i] > hi) hi = px[i]; }
  out[o] = hi; out[o + 1] = lo;
  let a = 0, b = 0;                                      // 48 bits: three a pixel, the first pixel lowest
  if (hi > lo) for (let p = 0; p < 16; p++) {
    const v = px[p * 4 + 3];
    let best = 0, err = Infinity;
    for (let k = 0; k < 8; k++) { const s = k === 0 ? hi : k === 1 ? lo : ((8 - k) * hi + (k - 1) * lo) / 7, e = Math.abs(v - s); if (e < err) { err = e; best = k; } }
    if (p < 8) a |= best << (p * 3); else b |= best << ((p - 8) * 3);
  }
  out[o + 2] = a & 255; out[o + 3] = (a >> 8) & 255; out[o + 4] = (a >> 16) & 255; out[o + 5] = b & 255; out[o + 6] = (b >> 8) & 255; out[o + 7] = (b >> 16) & 255;
}

// ── ETC2 (phones): the ETC1 part of it for colour, EAC for alpha ─────────────
const STEPS = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]];
const EAC = [[-3, -6, -9, -15, 2, 5, 8, 14], [-3, -7, -10, -13, 2, 6, 9, 12], [-2, -5, -8, -13, 1, 4, 7, 12], [-2, -4, -6, -13, 1, 3, 5, 12], [-3, -6, -8, -12, 2, 5, 7, 11], [-3, -7, -9, -11, 2, 6, 8, 10], [-4, -7, -8, -11, 3, 6, 7, 10], [-3, -5, -8, -11, 2, 4, 7, 10],
  [-2, -6, -8, -10, 1, 5, 7, 9], [-2, -5, -8, -10, 1, 4, 7, 9], [-2, -4, -8, -10, 1, 3, 7, 9], [-2, -5, -7, -10, 1, 4, 6, 9], [-3, -4, -7, -10, 2, 3, 6, 9], [-1, -2, -3, -10, 0, 1, 2, 9], [-4, -6, -8, -9, 3, 5, 7, 8], [-3, -5, -7, -9, 2, 4, 6, 8]];
const HALVES = [0, 1].map((flip) => [0, 1].map((half) => { const list = []; for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) if ((flip ? y : x) >> 1 === half) list.push([x, y]); return list; }));
const sat = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
// one half of a block around a base colour: the table of steps that fits it best
function half(px, list, r, g, b) {
  let best = Infinity, table = 0;
  for (let t = 0; t < 8; t++) {
    const s = STEPS[t][0], l = STEPS[t][1];
    let total = 0;
    for (let n = 0; n < 8 && total < best; n++) {
      const i = (list[n][1] * 4 + list[n][0]) * 4, pr = px[i], pg = px[i + 1], pb = px[i + 2];
      let err = Infinity;
      for (let k = 0; k < 4; k++) { const m = k === 0 ? s : k === 1 ? l : k === 2 ? -s : -l, dr = pr - sat(r + m), dg = pg - sat(g + m), db = pb - sat(b + m), e = dr * dr * 3 + dg * dg * 6 + db * db; if (e < err) err = e; }
      total += err;
    }
    if (total < best) { best = total; table = t; }
  }
  return [best, table];
}
function etc1(px, out, o) {
  let best = null;
  for (let flip = 0; flip < 2; flip++) {
    // each half around its average colour: five bits a colour and a small step to the other half when they are close, four bits each when not
    const avg = [0, 1].map((h) => { let r = 0, g = 0, b = 0; for (const [x, y] of HALVES[flip][h]) { const i = (y * 4 + x) * 4; r += px[i]; g += px[i + 1]; b += px[i + 2]; } return [r / 8, g / 8, b / 8]; });
    const q5 = avg.map((c) => c.map((v) => Math.round((v * 31) / 255))), d = [0, 1, 2].map((c) => q5[1][c] - q5[0][c]);
    const diff = d.every((v) => v >= -4 && v <= 3);
    const base = diff ? q5.map((c) => c.map((v) => (v << 3) | (v >> 2))) : avg.map((c) => c.map((v) => { const q = Math.round((v * 15) / 255); return (q << 4) | q; }));
    const [e0, t0] = half(px, HALVES[flip][0], base[0][0], base[0][1], base[0][2]), [e1, t1] = half(px, HALVES[flip][1], base[1][0], base[1][1], base[1][2]);
    if (!best || e0 + e1 < best.err) best = { err: e0 + e1, flip, diff, q5, d, base, t: [t0, t1] };
  }
  const { flip, diff, q5, d, base, t } = best;
  let hi;
  if (diff) hi = (q5[0][0] << 27) | ((d[0] & 7) << 24) | (q5[0][1] << 19) | ((d[1] & 7) << 16) | (q5[0][2] << 11) | ((d[2] & 7) << 8);
  else hi = ((base[0][0] >> 4) << 28) | ((base[1][0] >> 4) << 24) | ((base[0][1] >> 4) << 20) | ((base[1][1] >> 4) << 16) | ((base[0][2] >> 4) << 12) | ((base[1][2] >> 4) << 8);
  hi |= (t[0] << 5) | (t[1] << 2) | ((diff ? 1 : 0) << 1) | flip;
  let lo = 0;                                            // which step each pixel takes: two bits, the high ones and the low ones apart, pixels counted down the columns
  for (let h = 0; h < 2; h++) {
    const list = HALVES[flip][h], s = STEPS[t[h]][0], l = STEPS[t[h]][1], [r, g, b] = base[h];
    for (let n = 0; n < 8; n++) {
      const [x, y] = list[n], i = (y * 4 + x) * 4;
      let err = Infinity, which = 0;
      for (let k = 0; k < 4; k++) { const m = k === 0 ? s : k === 1 ? l : k === 2 ? -s : -l, dr = px[i] - sat(r + m), dg = px[i + 1] - sat(g + m), db = px[i + 2] - sat(b + m), e = dr * dr * 3 + dg * dg * 6 + db * db; if (e < err) { err = e; which = k; } }
      const p = x * 4 + y;
      lo |= ((which >> 1) << (16 + p)) | ((which & 1) << p);
    }
  }
  hi >>>= 0; lo >>>= 0;
  out[o] = hi >>> 24; out[o + 1] = (hi >>> 16) & 255; out[o + 2] = (hi >>> 8) & 255; out[o + 3] = hi & 255;
  out[o + 4] = lo >>> 24; out[o + 5] = (lo >>> 16) & 255; out[o + 6] = (lo >>> 8) & 255; out[o + 7] = lo & 255;
}
function eac(px, out, o) {
  let lo = 255, hi = 0;
  for (let i = 3; i < 64; i += 4) { if (px[i] < lo) lo = px[i]; if (px[i] > hi) hi = px[i]; }
  let best = { err: Infinity, base: lo, mult: 1, table: 13 };
  if (hi === lo) best = { err: 0, base: lo, mult: 1, table: 13 };
  else for (let table = 0; table < 16; table++) {
    const T = EAC[table], span = T[7] - T[3], want = (hi - lo) / span;
    for (let mult = Math.max(1, Math.floor(want)); mult <= Math.min(15, Math.ceil(want) + 1); mult++) {
      const mid = Math.round(lo - T[3] * mult);
      for (let base = Math.max(0, mid - 2); base <= Math.min(255, mid + 2); base++) {
        let err = 0;
        for (let p = 0; p < 16 && err < best.err; p++) { const v = px[p * 4 + 3]; let e = Infinity; for (let k = 0; k < 8; k++) { const x = v - sat(base + T[k] * mult); if (x * x < e) e = x * x; } err += e; }
        if (err < best.err) best = { err, base, mult, table };
      }
    }
  }
  out[o] = best.base; out[o + 1] = (best.mult << 4) | best.table;
  const T = EAC[best.table];
  let a = 0, b = 0;                                      // 48 bits, the first pixel highest, pixels counted down the columns
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    const v = px[(y * 4 + x) * 4 + 3], p = x * 4 + y;
    let e = Infinity, which = 0;
    for (let k = 0; k < 8; k++) { const d2 = Math.abs(v - sat(best.base + T[k] * best.mult)); if (d2 < e) { e = d2; which = k; } }
    if (p < 8) a |= which << (21 - p * 3); else b |= which << (21 - (p - 8) * 3);
  }
  out[o + 2] = (a >> 16) & 255; out[o + 3] = (a >> 8) & 255; out[o + 4] = a & 255; out[o + 5] = (b >> 16) & 255; out[o + 6] = (b >> 8) & 255; out[o + 7] = b & 255;
}

const KINDS = { bc1: [8, (px, out, o) => bc1(px, out, o)], bc3: [16, (px, out, o) => { bc3alpha(px, out, o); bc1(px, out, o + 8); }], etc2: [8, (px, out, o) => etc1(px, out, o)], etc2a: [16, (px, out, o) => { eac(px, out, o); etc1(px, out, o + 8); }] };
/** One picture as blocks. format: 'bc1' | 'bc3' | 'etc2' | 'etc2a'. → bytes (blocks left to right, top to bottom). */
export function encodeBlocks(img, format) {
  const [size, encode] = KINDS[format] || fail(`'${format}' is not a kind of packed picture`), bw = Math.ceil(img.width / 4), bh = Math.ceil(img.height / 4);
  const out = new Uint8Array(bw * bh * size), px = new Uint8Array(64);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) { block(img, bx, by, px); encode(px, out, (by * bw + bx) * size); }
  return out;
}

function container(width, height, format, srgb, alpha, levels) {
  const head = new TextEncoder().encode(JSON.stringify({ width, height, format, srgb, alpha, levels: levels.map((l) => l.length) }));
  const total = levels.reduce((n, l) => n + l.length, 0), payload = new Uint8Array(4 + head.length + total);
  new DataView(payload.buffer).setUint32(0, head.length, true);
  payload.set(head, 4);
  let at = 4 + head.length;
  for (const l of levels) { payload.set(l, at); at += l.length; }
  const deflated = zlib.deflateRawSync(payload, { level: 9 }), bytes = new Uint8Array(4 + deflated.length);
  bytes.set([0x43, 0x4c, 0x54, 0x31]); bytes.set(deflated, 4);
  return bytes;
}

/**
 * Pack a picture both ways. input: a PNG file's bytes, or { width, height, data } as RGBA bytes.
 * options: srgb (true: colours; false: numbers, such as a normal or a roughness map),
 * mipmaps (true: the smaller copies too), maxSize (the longer side is brought down to this).
 * A side that is not a whole number of blocks is brought to the next one (at most three pixels).
 * → { bc, etc: packed files' bytes, info: { width, height, alpha, srgb, levels, bytes: { before, bc, etc, onGPU, plainOnGPU } } }
 */
export function packTexture(input, { srgb = true, mipmaps = true, maxSize = 4096 } = {}) {
  const before = input.byteLength ?? input.data.byteLength;
  let img = input.data ? input : input[0] === 0xff && input[1] === 0xd8 ? decodeJPEG(input) : decodePNG(input);
  const alpha = img.alpha ?? (() => { for (let i = 3; i < img.data.length; i += 4) if (img.data[i] < 255) return true; return false; })();
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height)), four = (v) => Math.max(4, Math.ceil(Math.max(1, Math.round(v * scale)) / 4) * 4);
  img = resize(img, four(img.width), four(img.height), srgb);
  const chain = [img];
  if (mipmaps) while (chain[chain.length - 1].width > 1 || chain[chain.length - 1].height > 1) { const l = chain[chain.length - 1]; chain.push(resize(l, Math.max(1, l.width >> 1), Math.max(1, l.height >> 1), srgb)); }
  const one = (format) => container(img.width, img.height, format, srgb, alpha, chain.map((l) => encodeBlocks(l, format)));
  const bc = one(alpha ? 'bc3' : 'bc1'), etc = one(alpha ? 'etc2a' : 'etc2');
  const onGPU = chain.reduce((n, l) => n + Math.ceil(l.width / 4) * Math.ceil(l.height / 4) * (alpha ? 16 : 8), 0), plainOnGPU = chain.reduce((n, l) => n + l.width * l.height * 4, 0);
  return { bc, etc, info: { width: img.width, height: img.height, alpha, srgb, levels: chain.length, bytes: { before, bc: bc.length, etc: etc.length, onGPU, plainOnGPU } } };
}
/** The TypeScript for `import wall from './wall.png?texture'` (one declaration for all such imports). */
export const TEXTURE_TYPES = `declare module '*?texture' {
  const texture: { readonly kind: 'texture'; readonly src: string; readonly bc?: string; readonly etc?: string; readonly width: number; readonly height: number; readonly alpha: boolean; readonly srgb: boolean };
  export default texture;
}
`;
