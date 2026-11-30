/**
 * ASTC blocks of four by four pixels → pixels, by the ASTC standard's own account of a block
 * (Khronos Data Format Specification, "ASTC compressed texture image formats"), kept here,
 * apart from the package: the part of the standard that UASTC uses, read the way a decoder
 * of ASTC reads it, with nothing known of UASTC. How a block is laid out is in its first
 * bits; how finely its colours are kept is worked out from the bits that are left over, as
 * the standard has a decoder do; which pixel is on which colour line comes from the
 * standard's own function of a seed; a colour line whose second end is darker than its
 * first is read by the standard's other rule ("blue contraction").
 */

// the ranges a number can be kept in: [levels, plain bits, 1 if a part is in threes, 1 if in fives]
const RANGES = [[2, 1, 0, 0], [3, 0, 1, 0], [4, 2, 0, 0], [5, 0, 0, 1], [6, 1, 1, 0], [8, 3, 0, 0], [10, 1, 0, 1], [12, 2, 1, 0], [16, 4, 0, 0], [20, 2, 0, 1], [24, 3, 1, 0], [32, 5, 0, 0], [40, 3, 0, 1], [48, 4, 1, 0], [64, 6, 0, 0], [80, 4, 0, 1], [96, 5, 1, 0], [128, 7, 0, 0], [160, 5, 0, 1], [192, 6, 1, 0], [256, 8, 0, 0]];
const size = (r, n) => RANGES[r][1] * n + (RANGES[r][2] ? Math.ceil((8 * n) / 5) : 0) + (RANGES[r][3] ? Math.ceil((7 * n) / 3) : 0);

// five threes from the byte they share, and three fives from their seven bits
function threes(T) {
  const b = (i) => (T >> i) & 1; let c, t = [];
  if (((T >> 2) & 7) === 7) { c = ((T >> 5) << 2) | (T & 3); t[4] = 2; t[3] = 2; } else { c = T & 31; if (((T >> 5) & 3) === 3) { t[4] = 2; t[3] = b(7); } else { t[4] = b(7); t[3] = (T >> 5) & 3; } }
  const k = (i) => (c >> i) & 1;
  if ((c & 3) === 3) { t[2] = 2; t[1] = k(4); t[0] = (k(3) << 1) | (k(2) & ~k(3)); } else if (((c >> 2) & 3) === 3) { t[2] = 2; t[1] = 2; t[0] = c & 3; } else { t[2] = k(4); t[1] = (c >> 2) & 3; t[0] = (k(1) << 1) | (k(0) & ~k(1)); }
  return t;
}
function fives(Q) {
  const b = (i) => (Q >> i) & 1;
  if (((Q >> 1) & 3) === 3 && ((Q >> 5) & 3) === 0) return [4, 4, (b(0) << 2) | ((b(4) & ~b(0)) << 1) | (b(3) & ~b(0))];
  let q2, c;
  if (((Q >> 1) & 3) === 3) { q2 = 4; c = (((Q >> 3) & 3) << 3) | ((~(Q >> 5) & 3) << 1) | b(0); } else { q2 = (Q >> 5) & 3; c = Q & 31; }
  return (c & 7) === 5 ? [(c >> 3) & 3, 4, q2] : [c & 7, (c >> 3) & 3, q2];
}
// a number kept in a range → what it means out of 255
function unquant(r, digit, bits) {
  const [, n, three, five] = RANGES[r];
  if (!three && !five) { let v = 0; for (let have = 0; have < 8; have += n) v = (v << n) | bits; return (v >> ((Math.ceil(8 / n) * n) - 8)) & 255; }
  const a = bits & 1, A = a ? 0x1ff : 0, x = (i) => (bits >> i) & 1, b = x(1), c = x(2), d = x(3), e = x(4), f = x(5);
  const bit = (...list) => list.reduce((v, on) => (v << 1) | on, 0);
  const [B, C] = { '1,1,0': [0, 204], '1,0,1': [0, 113], '2,1,0': [bit(b, 0, 0, 0, b, 0, b, b, 0), 93], '2,0,1': [bit(b, 0, 0, 0, 0, b, b, 0, 0), 54], '3,1,0': [bit(c, b, 0, 0, 0, c, b, c, b), 44], '3,0,1': [bit(c, b, 0, 0, 0, 0, c, b, c), 26], '4,1,0': [bit(d, c, b, 0, 0, 0, d, c, b), 22], '4,0,1': [bit(d, c, b, 0, 0, 0, 0, d, c), 13], '5,1,0': [bit(e, d, c, b, 0, 0, 0, e, d), 11], '5,0,1': [bit(e, d, c, b, 0, 0, 0, 0, e), 6], '6,1,0': [bit(f, e, d, c, b, 0, 0, 0, f), 5] }[`${n},${three},${five}`];
  const T = (digit * C + B) ^ A;
  return (A & 0x80) | (T >> 2);
}
// which colour line a pixel is on, from a seed (the standard's function, for a block of fewer than 31 pixels)
function lineOf(seed, x, y, lines) {
  x <<= 1; y <<= 1; seed += (lines - 1) * 1024;
  let p = seed >>> 0;
  p ^= p >>> 15; p = (p - (p << 17)) >>> 0; p = (p + (p << 7)) >>> 0; p = (p + (p << 4)) >>> 0; p ^= p >>> 5; p = (p + (p << 16)) >>> 0; p ^= p >>> 7; p ^= p >>> 3; p = (p ^ (p << 6)) >>> 0; p ^= p >>> 17; p >>>= 0;
  const s = [p & 15, (p >>> 4) & 15, (p >>> 8) & 15, (p >>> 12) & 15, (p >>> 16) & 15, (p >>> 20) & 15, (p >>> 24) & 15, (p >>> 28) & 15].map((v) => v * v);
  const sh1 = seed & 1 ? (seed & 2 ? 4 : 5) : lines === 3 ? 6 : 5, sh2 = seed & 1 ? (lines === 3 ? 6 : 5) : seed & 2 ? 4 : 5;
  s.forEach((v, i) => { s[i] = v >> (i % 2 ? sh2 : sh1); });
  const a = (s[0] * x + s[1] * y + (p >>> 14)) & 63, b = (s[2] * x + s[3] * y + (p >>> 10)) & 63, c = lines < 3 ? 0 : (s[4] * x + s[5] * y + (p >>> 6)) & 63;
  return a >= b && a >= c ? 0 : b >= c ? 1 : 2;
}

/** What the reader met: `contracted` counts the colour lines it read by the standard's other rule. */
export const readsASTC = { contracted: 0 };
/** ASTC 4 × 4 blocks (sixteen bytes each, `bw` by `bh` of them) → pixels, four bytes each, top row first. */
export function pixelsASTC(blocks, bw, bh) {
  const px = new Uint8Array(bw * 4 * bh * 4 * 4);
  for (let blk = 0; blk < bw * bh; blk++) {
    const d = blocks.subarray(blk * 16, blk * 16 + 16), get = (pos, n) => { let v = 0; for (let k = 0; k < n; k++) v |= ((d[(pos + k) >> 3] >> ((pos + k) & 7)) & 1) << k; return v; };
    const put = (i, c) => { const o = ((((blk / bw) | 0) * 4 + (i >> 2)) * bw * 4 + (blk % bw) * 4 + (i & 3)) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = c[3]; };
    if (get(0, 9) === 0x1fc) {                               // one colour for the whole block
      if (get(9, 1) || get(10, 2) !== 3) throw new Error('fixture: a block of one colour that is not of the plain kind');
      for (let i = 0; i < 16; i++) put(i, [d[9], d[11], d[13], d[15]]);
      continue;
    }
    // the layout: this reads the one the standard gives for weights four across (B = 0) and four down (A = 2)
    const mode = get(0, 11);
    if ((mode & 3) === 0 || ((mode >> 2) & 3) !== 0 || ((mode >> 5) & 3) !== 2 || ((mode >> 7) & 3) !== 0) throw new Error(`fixture: a block laid out (${mode.toString(2)}) in a way this reader does not read: not four by four weights`);
    const R = ((mode >> 4) & 1) | ((mode & 3) << 1), high = (mode >> 9) & 1, planes = ((mode >> 10) & 1) + 1, wLevels = (high ? [0, 0, 10, 12, 16, 20, 24, 32] : [0, 0, 2, 3, 4, 5, 6, 8])[R], wbits = Math.log2(wLevels);
    if (!Number.isInteger(wbits)) throw new Error('fixture: weights kept in threes or fives, which this reader does not read');
    const lines = get(11, 2) + 1, wTotal = 16 * planes * wbits;
    let seed = 0, cem, p;
    if (lines === 1) { cem = get(13, 4); p = 17; } else { seed = get(13, 10); if (get(23, 2)) throw new Error('fixture: lines of different kinds'); cem = get(25, 4); p = 29; }
    if (cem !== 4 && cem !== 8 && cem !== 12) throw new Error(`fixture: a kind of colour line (${cem}) this reader does not read`);
    const comps = cem === 4 ? 2 : cem === 8 ? 3 : 4, count = comps * 2 * lines, left = 128 - p - wTotal - (planes === 2 ? 2 : 0);
    // the finest range whose numbers fit in the bits that are left
    let r = 20; while (r >= 0 && size(r, count) > left) r--;
    if (r < 0) throw new Error('fixture: no room for the colours');
    const [, n, three, five] = RANGES[r], v = [];
    for (let i = 0; i < count;) {
      if (three) { const lows = [], g = Math.min(5, count - i); let T = 0, at = 0; [2, 2, 1, 2, 1].slice(0, g).forEach((sz) => { lows.push(get(p, n)); p += n; T |= get(p, sz) << at; p += sz; at += sz; }); const t = threes(T); for (let k = 0; k < g; k++) v.push(unquant(r, t[k], lows[k])); i += g; }
      else if (five) { const lows = [], g = Math.min(3, count - i); let Q = 0, at = 0; [3, 2, 2].slice(0, g).forEach((sz) => { lows.push(get(p, n)); p += n; Q |= get(p, sz) << at; p += sz; at += sz; }); const q = fives(Q); for (let k = 0; k < g; k++) v.push(unquant(r, q[k], lows[k])); i += g; }
      else { v.push(unquant(r, 0, get(p, n))); p += n; i++; }
    }
    // each line's two ends
    const ends = [];
    for (let s = 0; s < lines; s++) {
      const o = s * comps * 2;
      if (cem === 4) { ends.push([[v[o], v[o], v[o], v[o + 2]], [v[o + 1], v[o + 1], v[o + 1], v[o + 3]]]); continue; }
      const lo = [v[o], v[o + 2], v[o + 4], cem === 12 ? v[o + 6] : 255], hi = [v[o + 1], v[o + 3], v[o + 5], cem === 12 ? v[o + 7] : 255];
      if (hi[0] + hi[1] + hi[2] >= lo[0] + lo[1] + lo[2]) ends.push([lo, hi]);
      else { readsASTC.contracted++; const blue = (c) => [(c[0] + c[2]) >> 1, (c[1] + c[2]) >> 1, c[2], c[3]]; ends.push([blue(hi), blue(lo)]); }
    }
    const apart = planes === 2 ? get(128 - wTotal - 2, 2) : -1, W = (q) => { let w = 0; for (let have = 0; have < 6; have += wbits) w = (w << wbits) | q; w >>= Math.ceil(6 / wbits) * wbits - 6; return w > 32 ? w + 1 : w; };
    for (let i = 0, q = 127; i < 16; i++) {
      const w = []; for (let k = 0; k < planes; k++) { let x = 0; for (let j = 0; j < wbits; j++, q--) x |= ((d[q >> 3] >> (q & 7)) & 1) << j; w.push(W(x)); }
      const [lo, hi] = ends[lines === 1 ? 0 : lineOf(seed, i & 3, i >> 2, lines)];
      put(i, [0, 1, 2, 3].map((c) => { const wt = c === apart ? w[1] : w[0]; return ((((lo[c] << 8) | lo[c]) * (64 - wt) + ((hi[c] << 8) | hi[c]) * wt + 32) >> 6) >> 8; }));
    }
  }
  return px;
}
