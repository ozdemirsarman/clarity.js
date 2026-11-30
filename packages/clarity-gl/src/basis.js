// @clarity-js/gl — Basis Universal pictures, opened: UASTC blocks to plain pixels.
//
//   const pixels = decodeUASTC(blocks, width, height)        // 16 bytes a block of 4 × 4 → RGBA8, four bytes a pixel
//   const astc = packUASTC(blocks, width, height)            // the same blocks as ASTC keeps them, for a GPU that reads ASTC
//
// UASTC is the high-quality kind of Basis Universal picture: a part of ASTC, sixteen bytes
// for every four by four pixels, in nineteen modes (one to three colour lines a block, one
// or two sets of weights, colour, colour with alpha, or grey with alpha). This decoder is
// the package's own, written from the format's specification (which is in the public
// domain), and it gives, for the specification's sixty-four example blocks, exactly the
// pixels the specification gives. A block that is not valid comes out purple, as it says.
// loadKTX2() uses it for a .ktx2 that holds UASTC: the picture is opened to plain pixels, or,
// where the GPU reads ASTC, kept packed (packUASTC(): a UASTC block is an ASTC block).

// The tables below are the specification's, copied by a script, not by hand.
// each mode's code and how many bits it has (code | bits << 8); the first byte's low bits say which
const CODES = /* @__PURE__ */ Uint16Array.of(1025, 1589, 1309, 1283, 1299, 1291, 1307, 1287, 1303, 1295, 770, 512, 774, 1311, 1293, 1797, 1557, 1573, 1033, 1861);
// for each mode: bits a weight, the range its endpoints are kept in, how many colour lines, how many sets of weights, how many channels
const WBITS = [4, 2, 3, 2, 2, 3, 2, 2, 0, 2, 4, 2, 3, 1, 2, 4, 2, 2, 5], ERANGE = [19, 20, 8, 7, 12, 20, 18, 12, 0, 8, 13, 13, 19, 20, 20, 20, 20, 20, 11], SUBSETS = [1, 1, 2, 3, 2, 1, 1, 2, 0, 2, 1, 1, 1, 1, 1, 1, 2, 1, 1], PLANES = [1, 1, 1, 1, 1, 1, 2, 1, 0, 1, 1, 2, 1, 2, 1, 1, 1, 2, 1], COMPS = [3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 2, 2, 2, 3];
// 1: it carries five bits of help for ETC1 · 2: a second bit of help for BC1 · 4: eight bits of help for ETC2's alpha (all passed over here)
const HELP = [3, 3, 3, 3, 3, 3, 3, 3, 4, 7, 4, 4, 4, 7, 7, 7, 7, 7, 3];
// which colour line each pixel is on: two lines (a bit a pixel), three lines (two bits a pixel), and the two-line patterns of mode 7
const P2 = [52428, 34952, 4369, 60616, 14207, 65260, 311, 4991, 51200, 19, 65152, 6143, 23, 255, 65520, 4095, 65393, 36607, 2254, 140, 29456, 52991, 29489, 2188, 52975, 26214, 61455, 21845, 3855, 14025];
const P3 = [2779054080, 2852148565, 2852126805, 43605, 623191333, 2492765332, 1482184792, 1448477186, 2459079314, 1437204565, 2689618080];
const P7 = [240, 17476, 307, 52352, 61695, 8738, 65480, 52430, 15363, 238, 30464, 12291, 206, 65408, 28671, 4915, 4607, 4972, 239];
// a weight's bits → how much of the second end of the line, out of 64
const WEIGHTS = [null, [0, 64], [0, 21, 43, 64], [0, 9, 18, 27, 37, 46, 55, 64], [0, 4, 8, 12, 17, 21, 25, 29, 35, 39, 43, 47, 52, 56, 60, 64], [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64]];
// the ranges endpoints are kept in: [bits, 1 if a part is in threes, 1 if in fives], and for those not plain bits, what each kept number means out of 255
const RANGES = { 7: [2, 1, 0], 8: [4, 0, 0], 11: [5, 0, 0], 12: [3, 0, 1], 13: [4, 1, 0], 18: [5, 0, 1], 19: [6, 1, 0], 20: [8, 0, 0] };
const MEANS = { 7: '00ff45ba17e85ca32ed1748b', 12: '00ff20df41be619e06f927d847b868970df22dd24eb16e9113ec34cb54ab758a1ae53ac55ba47b84', 13: '00ff10ef20df30cf41be51ae619e718e05fa15ea26d936c946b956a9679877880bf41be42bd43bc44cb35ca36c937c83', 18: '00ff08f710ef18e720df28d730cf38c740bf48b750af58a7609f6897708f788701fe09f611ee19e621de29d631ce39c641be49b651ae59a6619e6996718e798603fc0bf413ec1be423dc2bd433cc3bc443bc4bb453ac5ba4639c6b94738c7b8404fb0cf314eb1ce324db2cd334cb3cc344bb4cb354ab5ca3649b6c93748b7c8306f90ef116e91ee126d92ed136c93ec146b94eb156a95ea166996e9176897e81', 19: '00ff04fb08f70cf310ef14eb18e71ce320df24db28d72cd330cf34cb38c73cc340bf44bb48b74cb350af54ab58a75ca3609f649b68976c93708f748b78877c8301fe05fa09f60df211ee15ea19e61de221de25da29d62dd231ce35ca39c63dc241be45ba49b64db251ae55aa59a65da2619e659a69966d92718e758a79867d8202fd06f90af50ef112ed16e91ae51ee122dd26d92ad52ed132cd36c93ac53ec142bd46b94ab54eb152ad56a95aa55ea1629d66996a956e91728d76897a857e81' };
const TRIT_BITS = [0, 2, 4, 5, 7, 8], QUINT_BITS = [0, 3, 5, 7];
// the seed ASTC makes each of those patterns from: two lines, three lines, mode 7's
const SEED2 = [28, 20, 16, 29, 91, 9, 107, 72, 149, 204, 50, 114, 496, 17, 78, 39, 252, 828, 43, 156, 116, 210, 476, 273, 684, 359, 246, 195, 694, 524];
const SEED3 = [260, 74, 32, 156, 183, 15, 745, 0, 335, 902, 254], SEED7 = [36, 48, 61, 137, 161, 183, 226, 281, 302, 307, 479, 495, 593, 594, 605, 799, 812, 988, 993];
let modeOf = null, means = null, threes = null, fives = null;
function ready() {
  if (modeOf) return;
  modeOf = new Uint8Array(128).fill(19);
  for (let i = 0; i < 128; i++) for (let m = 0; m < 20; m++) if ((i & ((1 << (CODES[m] >> 8)) - 1)) === (CODES[m] & 255)) modeOf[i] = m;
  means = {};
  for (const r in MEANS) means[r] = Uint8Array.from(MEANS[r].match(/../g), (x) => parseInt(x, 16));
}

// One block's fields as the format keeps them, read into F (the same one every time). false: not a valid block.
//   e      the ends of the colour lines out of 255; digit, low: the same as they are kept (a part in threes or fives, and plain bits)
//   w      two weights a pixel (the same twice where a block has one set); line: which colour line each pixel is on
const F = { mode: 0, solid: null, lines: 1, planes: 1, comps: 3, wbits: 0, pat: 0, apart: -1, e: new Uint8Array(18), digit: new Uint8Array(18), low: new Uint8Array(18), w: new Uint8Array(32), line: new Uint8Array(16) };
function fields(d, o) {
  const mode = modeOf[d[o] & 127];
  let p = CODES[mode] >> 8;
  const take = (n) => { let v = 0; for (let k = 0; k < n; k++, p++) v |= ((d[o + (p >> 3)] >> (p & 7)) & 1) << k; return v; };
  if (mode === 19) return false;
  F.mode = mode;
  if (mode === 8) { F.solid = [take(8), take(8), take(8), take(8)]; return true; }
  const help = HELP[mode], lines = SUBSETS[mode], planes = PLANES[mode], comps = COMPS[mode], wbits = WBITS[mode];
  F.solid = null; F.lines = lines; F.planes = planes; F.comps = comps; F.wbits = wbits; F.pat = 0; F.apart = -1;
  p += 9 + (help & 2 ? 1 : 0) + (help & 1 ? 5 : 0) + (help & 4 ? 8 : 0);            // help for other formats: not needed to see the pixels
  if (lines > 1) { F.pat = take(mode === 3 ? 4 : 5); if (F.pat >= (mode === 3 ? 11 : mode === 7 ? 19 : 30)) return false; }
  if (planes === 2) F.apart = mode === 17 ? 3 : take(2);
  // the ends of the colour lines: a part in threes or fives packed several to a code, then each one's plain bits
  const n = comps * 2 * lines, range = RANGES[ERANGE[mode]], bits = range[0], pat = F.pat;
  F.digit.fill(0);
  if (range[1] || range[2]) {
    const base = range[1] ? 3 : 5, group = range[1] ? 5 : 3, sizes = range[1] ? TRIT_BITS : QUINT_BITS;
    for (let g = 0; g < n; g += group) {
      // (a code larger than its group can hold is not refused: what is over is dropped, as the specification's own examples show)
      const size = Math.min(group, n - g); let code = take(sizes[size]);
      for (let k = 0; k < size; k++) { F.digit[g + k] = code % base; code = (code - F.digit[g + k]) / base; }
    }
  }
  const table = means[ERANGE[mode]];
  for (let i = 0; i < n; i++) { const b = take(bits), v = (F.digit[i] << bits) | b; F.low[i] = b; F.e[i] = table ? table[v] : bits === 4 ? v * 17 : bits === 5 ? (v << 3) | (v >> 2) : v; }
  // the weights, a pixel after another (both sets of a pixel together); the first pixel of each line has one bit less
  let seen = 0;
  for (let i = 0; i < 16; i++) {
    const s = lines === 1 ? 0 : mode === 3 ? (P3[pat] >>> (i * 2)) & 3 : ((mode === 7 ? P7[pat] : P2[pat]) >> i) & 1, first = !(seen & (1 << s)); seen |= 1 << s;
    F.line[i] = s;
    F.w[i * 2] = take(wbits - (first ? 1 : 0)); F.w[i * 2 + 1] = planes === 2 ? take(wbits - (first ? 1 : 0)) : F.w[i * 2];
  }
  return true;
}

// one block of sixteen bytes → sixteen pixels (four bytes each) into px at `to`, rows `stride` apart; false: not a valid block (purple)
function block(d, o, px, to, stride, w, h) {
  const put = (i, r, g, b, a) => { const x = i & 3, y = i >> 2; if (x < w && y < h) { const k = to + y * stride + x * 4; px[k] = r; px[k + 1] = g; px[k + 2] = b; px[k + 3] = a; } };
  if (!fields(d, o)) { for (let i = 0; i < 16; i++) put(i, 255, 0, 255, 255); return false; }
  if (F.solid) { for (let i = 0; i < 16; i++) put(i, F.solid[0], F.solid[1], F.solid[2], F.solid[3]); return true; }
  const { comps, apart, e } = F, W = WEIGHTS[F.wbits];
  for (let i = 0; i < 16; i++) {
    const w0 = W[F.w[i * 2]], w1 = W[F.w[i * 2 + 1]], at = F.line[i] * comps * 2, c = [0, 0, 0, 255];
    for (let k = 0; k < 4; k++) {
      // grey with alpha keeps two channels: the grey for red, green and blue, then the alpha
      const ch = comps === 2 ? (k === 3 ? 1 : 0) : k;
      if (ch >= comps) continue;
      const lo = e[at + ch * 2], hi = e[at + ch * 2 + 1], wt = k === apart ? w1 : w0;
      c[k] = (((lo << 8) | lo) * (64 - wt) + ((hi << 8) | hi) * wt + 32) >> 14;
    }
    put(i, c[0], c[1], c[2], c[3]);
  }
  return true;
}

/**
 * Open a UASTC picture: its blocks (16 bytes for every 4 × 4 pixels, row after row) → RGBA8,
 * four bytes a pixel, top row first. A block that is not valid is purple (255, 0, 255), as the
 * format's specification has it; `bad` on what is returned says how many there were.
 */
export function decodeUASTC(blocks, width, height) {
  ready();
  const d = blocks instanceof Uint8Array ? blocks : new Uint8Array(blocks.buffer || blocks, blocks.byteOffset || 0, blocks.byteLength), bw = (width + 3) >> 2, bh = (height + 3) >> 2;
  if (d.length < bw * bh * 16) throw new Error(`[clarity/gl] decodeUASTC: ${width} × ${height} pixels are ${bw * bh} blocks of 16 bytes, and there are ${d.length} bytes`);
  const px = new Uint8Array(width * height * 4);
  let bad = 0;
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) if (!block(d, (by * bw + bx) * 16, px, (by * 4 * width + bx * 4) * 4, width * 4, width - bx * 4, height - by * 4)) bad++;
  px.bad = bad;
  return px;
}

// ── kept packed: a UASTC block as the ASTC block it is ───────────────────────────────────────
// ASTC keeps numbers in threes five to a byte, and in fives three to seven bits, by a rule that is told for the
// reading; the tables for the writing are made from it once: for every five threes (or three fives), a code that reads back as them
function packings() {
  threes = new Uint8Array(243); fives = new Uint8Array(125);
  for (let T = 255; T >= 0; T--) {
    const b = (i) => (T >> i) & 1; let c, t3, t4, t0, t1, t2;
    if (((T >> 2) & 7) === 7) { c = ((T >> 5) << 2) | (T & 3); t4 = 2; t3 = 2; } else { c = T & 31; if (((T >> 5) & 3) === 3) { t4 = 2; t3 = b(7); } else { t4 = b(7); t3 = (T >> 5) & 3; } }
    if ((c & 3) === 3) { t2 = 2; t1 = (c >> 4) & 1; t0 = (((c >> 3) & 1) << 1) | (((c >> 2) & 1) & ~((c >> 3) & 1)); }
    else if (((c >> 2) & 3) === 3) { t2 = 2; t1 = 2; t0 = c & 3; }
    else { t2 = (c >> 4) & 1; t1 = (c >> 2) & 3; t0 = (((c >> 1) & 1) << 1) | ((c & 1) & ~((c >> 1) & 1)); }
    threes[t0 + 3 * t1 + 9 * t2 + 27 * t3 + 81 * t4] = T;
  }
  for (let Q = 127; Q >= 0; Q--) {
    const b = (i) => (Q >> i) & 1; let q0, q1, q2;
    if (((Q >> 1) & 3) === 3 && ((Q >> 5) & 3) === 0) { q2 = (b(0) << 2) | ((b(4) & ~b(0)) << 1) | (b(3) & ~b(0)); q1 = 4; q0 = 4; }
    else {
      let c;
      if (((Q >> 1) & 3) === 3) { q2 = 4; c = (((Q >> 3) & 3) << 3) | ((~(Q >> 5) & 3) << 1) | b(0); } else { q2 = (Q >> 5) & 3; c = Q & 31; }
      if ((c & 7) === 5) { q1 = 4; q0 = (c >> 3) & 3; } else { q1 = (c >> 3) & 3; q0 = c & 7; }
    }
    if (q0 < 5 && q1 < 5 && q2 < 5) fives[q0 + 5 * q1 + 25 * q2] = Q;
  }
}

/**
 * The same picture kept packed: UASTC blocks → ASTC blocks of four by four pixels, sixteen bytes each, which a GPU that
 * reads ASTC takes as they are. UASTC is a part of ASTC written another way, so nothing is lost or guessed in the turning:
 * each block's fields are put where ASTC keeps them. A block that is not valid becomes a block of purple.
 */
export function packUASTC(blocks, width, height) {
  ready();
  if (!threes) packings();
  const d = blocks instanceof Uint8Array ? blocks : new Uint8Array(blocks.buffer || blocks, blocks.byteOffset || 0, blocks.byteLength), n = ((width + 3) >> 2) * ((height + 3) >> 2), out = new Uint8Array(n * 16);
  if (d.length < n * 16) throw new Error(`[clarity/gl] packUASTC: ${width} × ${height} pixels are ${n} blocks of 16 bytes, and there are ${d.length} bytes`);
  for (let b = 0; b < n; b++) {
    const at = b * 16, ok = fields(d, at);
    if (!ok || F.solid) {
      // one colour for the whole block: ASTC has a block that says only that
      const c = ok ? F.solid : [255, 0, 255, 255];
      out[at] = 0xfc; out[at + 1] = 0xfd; out.fill(255, at + 2, at + 8);
      for (let k = 0; k < 4; k++) out[at + 8 + k * 2] = out[at + 9 + k * 2] = c[k];
      continue;
    }
    const put = (pos, bits, v) => { for (let k = 0; k < bits; k++) if ((v >> k) & 1) out[at + ((pos + k) >> 3)] |= 1 << ((pos + k) & 7); };
    const { mode, lines, planes, comps, wbits, digit, low, e } = F, count = comps * 2 * lines, most = (1 << wbits) - 1;
    // ASTC reads a colour line whose second end is darker than its first as another kind of line altogether ("blue
    // contraction"). UASTC has no such rule, so such a line is written the other way round, and its weights turned over
    let turned = 0;
    if (comps > 2) for (let s = 0; s < lines; s++) {
      const o = s * comps * 2;
      if (e[o + 1] + e[o + 3] + e[o + 5] >= e[o] + e[o + 2] + e[o + 4]) continue;
      turned |= 1 << s;
      for (let k = o; k < o + comps * 2; k += 2) { let x = digit[k]; digit[k] = digit[k + 1]; digit[k + 1] = x; x = low[k]; low[k] = low[k + 1]; low[k + 1] = x; }
    }
    // how the block is laid out: four by four weights of so many bits, one set or two; how many lines; which pattern; what the lines hold
    const R = [0, 2, 4, 7, 4, 7][wbits];
    put(0, 11, ((R >> 1) & 1) | (((R >> 2) & 1) << 1) | ((R & 1) << 4) | (2 << 5) | (wbits > 3 ? 1 << 9 : 0) | (planes === 2 ? 1 << 10 : 0));
    put(11, 2, lines - 1);
    let p = 17;
    if (lines > 1) { put(13, 10, (mode === 3 ? SEED3 : mode === 7 ? SEED7 : SEED2)[F.pat]); p = 29; }
    put(p - 4, 4, comps === 2 ? 4 : comps === 3 ? 8 : 12);
    // the ends of the lines: each one's plain bits, with its group's code for the threes or fives shared out between them
    const range = RANGES[ERANGE[mode]], bits = range[0], group = range[1] ? 5 : range[2] ? 3 : 0, share = range[1] ? [2, 2, 1, 2, 1] : [3, 2, 2];
    for (let i = 0, code = 0, taken = 0; i < count; i++) {
      put(p, bits, low[i]); p += bits;
      if (!group) continue;
      const k = i % group;
      if (!k) { code = range[1] ? threes[digit[i] + 3 * (digit[i + 1] || 0) + 9 * (digit[i + 2] || 0) + 27 * (digit[i + 3] || 0) + 81 * (digit[i + 4] || 0)] : fives[digit[i] + 5 * (digit[i + 1] || 0) + 25 * (digit[i + 2] || 0)]; taken = 0; }
      put(p, share[k], code >> taken); p += share[k]; taken += share[k];
    }
    // the weights: from the far end of the block backwards, a bit after another
    let q = 127;
    for (let i = 0; i < 16 * planes; i++) {
      const px = planes === 2 ? i >> 1 : i, v = (turned >> F.line[px]) & 1 ? most - F.w[planes === 2 ? i : i * 2] : F.w[planes === 2 ? i : i * 2];
      for (let k = 0; k < wbits; k++, q--) if ((v >> k) & 1) out[at + (q >> 3)] |= 1 << (q & 7);
    }
    if (planes === 2) put(q - 1, 2, F.apart);
  }
  return out;
}
