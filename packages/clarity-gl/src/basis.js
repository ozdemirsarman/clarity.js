// @clarity-js/gl — Basis Universal pictures, opened: UASTC blocks to plain pixels.
//
//   const pixels = decodeUASTC(blocks, width, height)        // 16 bytes a block of 4 × 4 → RGBA8, four bytes a pixel
//   const astc = packUASTC(blocks, width, height)            // the same blocks as ASTC keeps them, for a GPU that reads ASTC
//   const bc7 = bc7UASTC(blocks, width, height)              // the nearest BC7 blocks, for a GPU that reads BC7
//
// UASTC is the high-quality kind of Basis Universal picture: a part of ASTC, sixteen bytes
// for every four by four pixels, in nineteen modes (one to three colour lines a block, one
// or two sets of weights, colour, colour with alpha, or grey with alpha). This decoder is
// the package's own, written from the format's specification (which is in the public
// domain), and it gives, for the specification's sixty-four example blocks, exactly the
// pixels the specification gives. A block that is not valid comes out purple, as it says.
// loadKTX2() uses it for a .ktx2 that holds UASTC: the picture is opened to plain pixels, or
// kept packed: where the GPU reads ASTC as the ASTC blocks it is (packUASTC()), where it reads
// BC7 as the nearest BC7 blocks (bc7UASTC()).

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

// ── kept packed where ASTC is not read: a UASTC block as the nearest BC7 block ────────────────
// BC7 is what desktop GPUs read. It keeps the same kind of block (colour lines, patterns, weights) more coarsely in
// places, so this turning, unlike the one above, is near and not exact: the ends of a line are rounded to BC7's bits as
// the UASTC specification says to round them (its encoder counted on exactly that), weights finer or coarser than
// BC7's are moved to the nearest, and a line told the other way round in BC7 is turned, with its weights.
// For each of UASTC's patterns, the BC7 pattern it is (the BC7 standard's tables and the UASTC specification's, copied by a script):
//   two lines: BC7's number | 64 if its lines are the other way round | the pixel BC7 tells its second line's first weight at << 7
const B2 = [1920, 1921, 1986, 1923, 1988, 1925, 1990, 1991, 1928, 1993, 1930, 1995, 1996, 1997, 1934, 1999, 337, 1106, 275, 276, 1045, 1110, 2007, 280, 1113, 282, 1117, 2016, 2017, 2036];
//   three lines, and mode 7's two (three in BC7): BC7's number | how its lines map << 6 | those pixels for its second and third lines << 9, << 13
const B3 = [126980, 127304, 127305, 126090, 126091, 125964, 125709, 124500, 84579, 85348, 128057], B7 = [126218, 126219, 124608, 73474, 127304, 125709, 67201, 32417, 57064, 124692, 67093, 127226, 32259, 127136, 129659, 124642, 124500, 124686, 73439];
//   and for mode 7, which of BC7's three lines each pixel is on (two bits a pixel)
const B7MAP = [2863289600, 2425393296, 2858963024, 1515864576, 2857697280, 2762253476, 1784303680, 1351655592, 1342874960, 2829603924, 1785348160, 2695210400, 1414570152, 2846195712, 2516582400, 2829094992, 2829603924, 2846200912, 1784283648];
const ORDERS = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0], [0, 2, 1], [1, 0, 2]];
// which BC7 mode each UASTC mode goes to, and a weight of so many bits as the nearest of BC7's
const TO7 = [6, 3, 1, 2, 3, 6, 5, 2, 0, 7, 6, 5, 6, 5, 6, 6, 7, 5, 6];
const W12 = [0, 3], W24 = [0, 5, 10, 15], W34 = [0, 2, 4, 6, 9, 11, 13, 15], W54 = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7, 8, 9, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];
let flat6 = null, flat5 = null;
// one colour for a whole block: for every number out of 255, the two ends that land nearest it at a fixed weight (21 of 64)
function flats() {
  const best = (mix) => { const t = new Int32Array(256).fill(-1); for (let lo = 0; lo < 128; lo++) for (let hi = 0; hi < 128; hi++) { const v = mix(lo, hi); if (t[v] < 0) t[v] = (lo << 8) | hi; } const err = new Uint8Array(256); for (let c = 0; c < 256; c++) if (t[c] < 0) for (let d = 1; d < 256; d++) { const k = t[c - d] >= 0 ? c - d : t[c + d] >= 0 ? c + d : -1; if (k >= 0) { t[c] = t[k]; err[c] = d; break; } } return { t, err }; };
  flat6 = [0, 1].map((pb) => best((lo, hi) => (43 * ((lo << 1) | pb) + 21 * ((hi << 1) | pb) + 32) >> 6));
  flat5 = best((lo, hi) => (43 * ((lo << 1) | (lo >> 6)) + 21 * ((hi << 1) | (hi >> 6)) + 32) >> 6);
}
// the nearest ends BC7 can keep where their last bit is told apart (a "p-bit"): one bit shared by both ends, or one each;
// the rounding is the UASTC specification's. lo, hi: four numbers out of 255, made the numbers BC7 keeps; → the two bits
function nearest(comps, bits, lo, hi, shared) {
  const total = bits + 1, top = (1 << total) - 1, round = (x, pb) => Math.min(top - 1 + pb, Math.max(pb, Math.trunc(((x / 255) * top - pb) / 2 + 0.5) * 2 + pb)), wide = (x) => { const v = x << (8 - total); return v | (v >> total); };
  let e0 = Infinity, e1 = Infinity, p0 = 0, p1 = 0, keepLo = null, keepHi = null;
  for (let pb = 0; pb < 2; pb++) {
    const l = lo.map((x) => round(x, pb)), h = hi.map((x) => round(x, pb));
    let a = 0, b = 0;
    for (let c = 0; c < comps; c++) { a += (wide(l[c]) - lo[c]) ** 2; b += (wide(h[c]) - hi[c]) ** 2; }
    if (shared) { if (a + b < e0) { e0 = a + b; p0 = p1 = pb; keepLo = l; keepHi = h; } continue; }
    if (a < e0) { e0 = a; p0 = pb; keepLo = l; }
    if (b < e1) { e1 = b; p1 = pb; keepHi = h; }
  }
  for (let c = 0; c < 4; c++) { lo[c] = keepLo[c] >> 1; hi[c] = keepHi[c] >> 1; }
  return [p0, p1];
}

/**
 * A UASTC picture for a GPU that reads BC7 (desktops): UASTC blocks → BC7 blocks, sixteen bytes each. Near, not exact:
 * BC7 keeps the ends of a colour line, and in some modes its weights, more coarsely than UASTC does. A block that is
 * not valid becomes a block of purple.
 */
export function bc7UASTC(blocks, width, height) {
  ready();
  if (!flat6) flats();
  const d = blocks instanceof Uint8Array ? blocks : new Uint8Array(blocks.buffer || blocks, blocks.byteOffset || 0, blocks.byteLength), n = ((width + 3) >> 2) * ((height + 3) >> 2), out = new Uint8Array(n * 16);
  if (d.length < n * 16) throw new Error(`[clarity/gl] bc7UASTC: ${width} × ${height} pixels are ${n} blocks of 16 bytes, and there are ${d.length} bytes`);
  const idx = new Uint8Array(16), idx2 = new Uint8Array(16), sub = new Uint8Array(16);
  for (let b = 0; b < n; b++) {
    const at = b * 16, ok = fields(d, at), put = (pos, bits, v) => { for (let k = 0; k < bits; k++) if ((v >> k) & 1) out[at + ((pos + k) >> 3)] |= 1 << ((pos + k) & 7); };
    // weights as BC7 tells them: one after another, the first of each line (at the pixel BC7 names) a bit short
    const told = (pos, list, bits, anchors) => { for (let i = 0; i < 16; i++) { const short = anchors.includes(i) ? 1 : 0; put(pos, bits - short, list[i]); pos += bits - short; } };
    if (!ok || F.solid) {
      const c = ok ? F.solid : [255, 0, 255, 255], e0 = [0, 1, 2, 3].reduce((s, k) => s + flat6[0].err[c[k]], 0), e1 = [0, 1, 2, 3].reduce((s, k) => s + flat6[1].err[c[k]], 0);
      if (e0 && e1) {                                        // mode 6 cannot say it exactly: mode 5, whose alpha is whole
        put(0, 6, 32);
        for (let k = 0; k < 3; k++) { put(8 + k * 14, 7, flat5.t[c[k]] >> 8); put(15 + k * 14, 7, flat5.t[c[k]] & 255); }
        put(50, 8, c[3]); put(58, 8, c[3]);
        told(66, idx.fill(1), 2, [0]);
      } else {
        const pb = e1 < e0 ? 1 : 0;
        put(0, 7, 64);
        for (let k = 0; k < 4; k++) { put(7 + k * 14, 7, flat6[pb].t[c[k]] >> 8); put(14 + k * 14, 7, flat6[pb].t[c[k]] & 255); }
        put(63, 1, pb); put(64, 1, pb);
        told(65, idx.fill(5), 4, [0]);
      }
      continue;
    }
    const { mode, comps, lines, wbits, e } = F, to = TO7[mode];
    // a UASTC line's two ends as red, green, blue and alpha out of 255
    const ends = (s) => { const o = s * comps * 2, at2 = (k, hi) => (comps === 2 ? e[o + (k === 3 ? 2 : 0) + hi] : k < comps ? e[o + k * 2 + hi] : 255); return [[0, 1, 2, 3].map((k) => at2(k, 0)), [0, 1, 2, 3].map((k) => at2(k, 1))]; };
    const near = to === 6 ? (wbits === 2 ? W24 : wbits === 3 ? W34 : wbits === 5 ? W54 : null) : wbits === 1 ? W12 : null;
    for (let i = 0; i < 16; i++) { idx[i] = near ? near[F.w[i * 2]] : F.w[i * 2]; idx2[i] = near ? near[F.w[i * 2 + 1]] : F.w[i * 2 + 1]; }
    if (to === 6) {                                          // one line, colour and alpha, weights of four bits
      const [lo, hi] = ends(0), pb = nearest(4, 7, lo, hi, false), turn = idx[0] & 8;
      if (turn) for (let i = 0; i < 16; i++) idx[i] = 15 - idx[i];
      put(0, 7, 64);
      for (let k = 0; k < 4; k++) { put(7 + k * 14, 7, turn ? hi[k] : lo[k]); put(14 + k * 14, 7, turn ? lo[k] : hi[k]); }
      put(63, 1, pb[turn ? 1 : 0]); put(64, 1, pb[turn ? 0 : 1]);
      told(65, idx, 4, [0]);
    } else if (to === 5) {                                   // one line with a channel on weights of its own: BC7 keeps that channel where alpha goes, and says which it was
      const [lo, hi] = ends(0), c = F.apart, a = [lo[c], hi[c]];
      if (c < 3) { lo[c] = lo[3]; hi[c] = hi[3]; }
      const seven = (x) => Math.trunc((x * 127 + 127) / 255), turn = idx[0] & 2, turn2 = idx2[0] & 2;
      if (turn) for (let i = 0; i < 16; i++) idx[i] = 3 - idx[i];
      if (turn2) for (let i = 0; i < 16; i++) idx2[i] = 3 - idx2[i];
      put(0, 6, 32); put(6, 2, (c + 1) & 3);
      for (let k = 0; k < 3; k++) { put(8 + k * 14, 7, seven(turn ? hi[k] : lo[k])); put(15 + k * 14, 7, seven(turn ? lo[k] : hi[k])); }
      put(50, 8, a[turn2 ? 1 : 0]); put(58, 8, a[turn2 ? 0 : 1]);
      told(66, idx, 2, [0]); told(97, idx2, 2, [0]);
    } else {
      // more lines than one: which BC7 pattern, which of its lines each pixel is on, which UASTC line each of them is, and where BC7 tells each line's first weight
      let part = 0, from, anchors;
      if (to === 2) {
        const three = mode === 3, v = (three ? B3 : B7)[F.pat], how = (v >> 6) & 7;
        part = v & 63; anchors = [0, (v >> 9) & 15, (v >> 13) & 15];
        if (three) { const order = ORDERS[how]; for (let i = 0; i < 16; i++) sub[i] = order[F.line[i]]; from = [order.indexOf(0), order.indexOf(1), order.indexOf(2)]; }
        else { for (let i = 0; i < 16; i++) sub[i] = (B7MAP[F.pat] >>> (i * 2)) & 3; from = [0, 1, 2].map((q) => ((how >> 1) === 0 ? (q <= 1 ? 0 : 1) : (how >> 1) === 1 ? (q === 0 ? 0 : 1) : q === 1 ? 1 : 0) ^ (how & 1)); }
      } else {
        const v = lines === 1 ? B2[0] : B2[F.pat], other = (v >> 6) & 1;
        part = v & 63; anchors = [0, v >> 7];
        for (let i = 0; i < 16; i++) sub[i] = lines === 1 ? (P2[0] >> i) & 1 : F.line[i] ^ other;
        from = lines === 1 ? [0, 0] : [other, other ^ 1];
      }
      const ibits = to === 1 ? 3 : 2, most = (1 << ibits) - 1, cbits = to === 1 ? 6 : to === 3 ? 7 : 5, chans = to === 7 ? 4 : 3, kept = [], pbs = [];
      for (let q = 0; q < from.length; q++) {
        const [lo, hi] = ends(from[q]);
        let pb = [0, 0];
        if (to === 2) for (let k = 0; k < 3; k++) { lo[k] = Math.trunc((lo[k] * 31 + 127) / 255); hi[k] = Math.trunc((hi[k] * 31 + 127) / 255); }
        else pb = nearest(chans, cbits, lo, hi, to === 1);
        if (idx[anchors[q]] & (1 << (ibits - 1))) { for (let i = 0; i < 16; i++) if (sub[i] === q) idx[i] = most - idx[i]; kept.push(hi, lo); pbs.push(pb[1], pb[0]); } else { kept.push(lo, hi); pbs.push(pb[0], pb[1]); }
      }
      const head = to === 1 ? 2 : to === 2 ? 3 : to === 3 ? 4 : 8;
      put(0, head, 1 << (head - 1)); put(head, 6, part);
      let p = head + 6;
      for (let k = 0; k < chans; k++) for (const end of kept) { put(p, cbits, end[k]); p += cbits; }
      if (to === 1) { put(p++, 1, pbs[0]); put(p++, 1, pbs[2]); } else if (to !== 2) for (const bit of pbs) put(p++, 1, bit);
      told(p, idx, ibits, anchors);
    }
  }
  return out;
}
