// @clarity-js/gl — Basis Universal pictures, opened: ETC1S to plain pixels.
//
//   const pixels = decodeETC1S(books, colourSlice, secondSlice, width, height)      // → RGBA8, four bytes a pixel
//   const blocks = packETC1S(books, colourSlice, width, height)                     // → ETC1 blocks, as a GPU that reads ETC2 takes them
//
// ETC1S is the small kind of Basis Universal picture. Every block of four by four pixels
// names an entry in a book of colours (a colour of five bits a channel and one of eight
// steps of contrast) and an entry in a book of patterns (which of four shades each of its
// sixteen pixels takes). The two books are shared by the whole file and are themselves
// squeezed; the blocks' entries are squeezed again, each guessed from its neighbours.
// This decoder is the package's own, written from the format's specification (the ".basis
// File Format and ETC1S Texture Video Specification", public domain, and the KTX 2.0
// specification's account of BasisLZ). It was held to pictures real encoders had packed.
// Not read: texture video (pictures that refer to the frame before them).

const fail = (what) => { throw new Error(`[clarity/gl] decodeETC1S: ${what}`); };
// the order in which the lengths of the codes that spell out a table's lengths are sent
const ORDER = [17, 18, 19, 20, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15, 16];
// ETC1's eight steps of contrast: what each of the four shades adds to the block's colour
const SHADES = [[-8, -2, 2, 8], [-17, -5, 5, 17], [-29, -9, 9, 29], [-42, -13, 13, 42], [-60, -18, 18, 60], [-80, -24, 24, 80], [-106, -33, 33, 106], [-183, -47, 47, 183]];

// bits of a run of bytes, low bit first
function reader(d) {
  let p = 0;
  const r = {
    bits(n) { let v = 0; for (let k = 0; k < n; k++, p++) v |= (((d[p >> 3] || 0) >> (p & 7)) & 1) << k; if (p > d.length * 8 + 64) fail('a section ends before its bits do'); return v; },
    // a code of a canonical table, a bit at a time: the first bit read is the code's highest
    code(t) {
      if (!t) fail('a code of a table that was not sent');
      let code = 0, first = 0, at = 0;
      for (let len = 1; len <= 16; len++) {
        code |= r.bits(1);
        const count = t.count[len];
        if (code - first < count) return t.symbols[at + code - first];
        at += count; first = (first + count) << 1; code <<= 1;
      }
      fail('a code that is in no table');
    },
    // a number in chunks: `n` bits of it, and one that says whether more follow
    chunks(n) { let v = 0, shift = 0; for (;;) { const s = r.bits(n + 1); v += (s & ((1 << n) - 1)) * 2 ** shift; shift += n; if (!(s >> n)) return v; if (shift >= 32) fail('a number that does not end'); } },
    // a table as it is sent: how many symbols, the lengths of the codes that spell out lengths, then the lengths (runs of none, repeats)
    table() {
      const total = r.bits(14);
      if (!total) return null;
      const n = r.bits(5), small = new Uint8Array(21);
      if (n < 1 || n > 21) fail('a table that is not written as the format says');
      for (let i = 0; i < n; i++) small[ORDER[i]] = r.bits(3);
      const spell = canonical(small), lens = new Uint8Array(total);
      for (let i = 0; i < total;) {
        const s = r.code(spell);
        if (s <= 16) { lens[i++] = s; continue; }
        const run = s === 17 ? r.bits(3) + 3 : s === 18 ? r.bits(7) + 11 : s === 19 ? r.bits(2) + 3 : r.bits(7) + 7, v = s < 19 ? 0 : i ? lens[i - 1] : fail('a table that repeats before it has begun');
        if (i + run > total) fail('a table longer than it says');
        lens.fill(v, i, i + run); i += run;
      }
      return canonical(lens);
    },
  };
  return r;
}
// lengths → a table to decode with: how many codes of each length, and the symbols in the order of their codes
function canonical(lens) {
  const count = new Uint16Array(17), start = new Uint16Array(18), symbols = new Uint16Array(lens.length);
  for (const l of lens) count[l]++;
  count[0] = 0;
  for (let l = 1; l <= 16; l++) start[l + 1] = start[l] + count[l];
  for (let s = 0; s < lens.length; s++) if (lens[s]) symbols[start[lens[s]]++] = s;
  return { count, symbols };
}

// a file's books, opened once: every level of the picture is read with the same ones
const opened = new WeakMap();
function open(books) {
  let o = opened.get(books);
  if (o) return o;
  const ne = books.endpointCount, ns = books.selectorCount;
  if (!ne || !ns) fail('a file with no books');
  // the book of colours: each entry by how it differs from the one before
  let r = reader(books.endpoints);
  const models = [r.table(), r.table(), r.table()], contrast = r.table(), grey = r.bits(1), ends = new Uint8Array(ne * 4), prev = [16, 16, 16];
  for (let i = 0, step = 0; i < ne; i++) {
    step = (r.code(contrast) + step) & 7; ends[i * 4 + 3] = step;
    for (let c = 0; c < (grey ? 1 : 3); c++) { prev[c] = (prev[c] + r.code(models[prev[c] <= 9 ? 0 : prev[c] <= 21 ? 1 : 2])) & 31; ends[i * 4 + c] = prev[c]; }
    if (grey) ends[i * 4 + 1] = ends[i * 4 + 2] = ends[i * 4];
  }
  // the book of patterns: four bytes an entry, a row a byte, two bits a pixel
  r = reader(books.selectors);
  if (r.bits(1) || r.bits(1)) fail('a book of patterns of a kind the format does not use');
  const raw = r.bits(1), pats = new Uint8Array(ns * 4), model = raw ? null : r.table();
  for (let i = 0; i < ns; i++) for (let j = 0; j < 4; j++) pats[i * 4 + j] = raw || !i ? r.bits(8) : r.code(model) ^ pats[(i - 1) * 4 + j];
  // the tables the slices are read with
  r = reader(books.tables);
  o = { ne, ns, ends, pats, guess: r.table(), delta: r.table(), which: r.table(), runs: r.table(), kept: r.bits(13), etc: null, bc: null };
  opened.set(books, o);
  return o;
}
// a slice: for every block, which entry of each book it names
function slice({ ne, ns, guess, delta, which, runs, kept }, bytes, bw, bh, write) {
  const s = reader(bytes), above = [new Uint16Array(bw), new Uint16Array(bw)], below = new Uint8Array(bw), history = new Uint16Array(kept);
  let rover = kept >> 1, run = 0, bitsNow = 0, last = 0, again = 0, before = 0;
  for (let by = 0; by < bh; by++) {
    const mine = above[by & 1], other = above[(by & 1) ^ 1];
    for (let bx = 0; bx < bw; bx++) {
      // once for every two by two blocks: how each of the four guesses its colour entry
      if (!(bx & 1)) {
        if (!(by & 1)) {
          if (again) { again--; bitsNow = last; }
          else { bitsNow = s.code(guess); if (bitsNow === 256) { again = s.chunks(4) + 2; bitsNow = last; } else last = bitsNow; }
          below[bx] = bitsNow >> 4;
        } else bitsNow = below[bx];
      }
      const how = bitsNow & 3; bitsNow >>= 2;
      let e;
      if (how === 0) { if (!bx) fail('a block that takes its colour from the left, at the left edge'); e = before; }
      else if (how === 1) { if (!by) fail('a block that takes its colour from above, at the top'); e = other[bx]; }
      else if (how === 2) { if (!bx || !by) fail('a block that takes its colour from the corner, at an edge (or a frame of video, which is not read)'); e = other[bx - 1]; }
      else { e = s.code(delta) + before; if (e >= ne) e -= ne; }
      if (e >= ne) fail('a block that names a colour that is not in the book');
      mine[bx] = e; before = e;
      // its pattern: an entry of the book, or one of the last ones used, or the very last again for a run of blocks
      let sym;
      if (run) { run--; sym = ns; }
      else {
        sym = s.code(which);
        if (sym === ns + kept) { const n = s.code(runs); run = (n === 63 ? s.chunks(7) : n) + 3 - 1; sym = ns; }
      }
      let p;
      if (sym >= ns) {
        const h = sym - ns;
        if (h >= kept) fail('a block that names a pattern that is not in the book');
        p = history[h];
        if (h) { const half = h >> 1, x = history[half]; history[half] = history[h]; history[h] = x; }
      } else { p = sym; if (kept) { history[rover++] = p; if (rover === kept) rover = kept >> 1; } }
      if (p >= ns) fail('a block that names a pattern that is not in the book');
      write(bx, by, e, p);
    }
  }
}

/**
 * Open an ETC1S picture: → RGBA8, four bytes a pixel, top row first.
 *   books    { endpointCount, selectorCount, endpoints, selectors, tables }: the file's two books and the tables its
 *            slices are read with, each as the bytes the file keeps (a KTX2 file's supercompression global data)
 *   colour   the slice of the picture's colours
 *   second   a second slice, or null: its green is the picture's alpha, or its green when `as` is 'green'
 *            (a picture of two numbers, as normals are kept: the first in red, the second in green)
 */
export function decodeETC1S(books, colour, second, width, height, { as = 'alpha' } = {}) {
  const o = open(books), { ends, pats } = o, bw = (width + 3) >> 2, bh = (height + 3) >> 2, px = new Uint8Array(width * height * 4);
  const base = (v) => (v << 3) | (v >> 2), clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  slice(o, colour, bw, bh, (bx, by, e, p) => {
    const shades = SHADES[ends[e * 4 + 3]], cr = base(ends[e * 4]), cg = base(ends[e * 4 + 1]), cb = base(ends[e * 4 + 2]);
    for (let y = 0; y < 4 && by * 4 + y < height; y++) for (let x = 0, row = pats[p * 4 + y]; x < 4 && bx * 4 + x < width; x++) {
      const add = shades[(row >> (x * 2)) & 3], at = ((by * 4 + y) * width + bx * 4 + x) * 4;
      px[at] = clamp(cr + add); px[at + 1] = clamp(cg + add); px[at + 2] = clamp(cb + add); px[at + 3] = 255;
    }
  });
  if (second) slice(o, second, bw, bh, (bx, by, e, p) => {
    const shades = SHADES[ends[e * 4 + 3]], cg = base(ends[e * 4 + 1]), to = as === 'green' ? 1 : 3;
    for (let y = 0; y < 4 && by * 4 + y < height; y++) for (let x = 0, row = pats[p * 4 + y]; x < 4 && bx * 4 + x < width; x++) {
      const at = ((by * 4 + y) * width + bx * 4 + x) * 4;
      px[at + to] = clamp(cg + shades[(row >> (x * 2)) & 3]);
      if (to === 1) px[at + 2] = 0;
    }
  });
  return px;
}

/**
 * The same picture kept packed: a slice of colours → its blocks as ETC1 writes them, eight bytes for four by four
 * pixels, a row of blocks after another. An ETC1S block is an ETC1 block said in fewer bits (one colour of five bits a
 * channel for both its halves, one step of contrast, a pattern), so nothing is lost or guessed in the turning; a GPU
 * that reads ETC2 reads these as they are, at an eighth of the memory the opened pixels take. With a slice of alpha
 * the blocks are ETC2's of sixteen bytes, at a quarter: the colours exact still, the alpha the nearest ETC2 can say.
 */
export function packETC1S(books, colour, width, height, alpha = null) {
  const o = open(books), { ends, pats, ns } = o, bw = (width + 3) >> 2, bh = (height + 3) >> 2, size = alpha ? 16 : 8, out = new Uint8Array(bw * bh * size);
  if (!o.etc) {
    // each pattern as ETC1 keeps one: a bit of each pixel's shade in one half of thirty-two bits, the other bit in the other
    // half, the pixels counted down the columns; and ETC1 numbers the four shades 2, 3, 1, 0 from the darkest up
    o.etc = new Uint32Array(ns);
    for (let p = 0; p < ns; p++) { let w = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const shade = [3, 2, 0, 1][(pats[p * 4 + y] >> (x * 2)) & 3], i = x * 4 + y; w |= (shade & 1) << i; w |= (shade >> 1) << (16 + i); } o.etc[p] = w >>> 0; }
  }
  slice(o, colour, bw, bh, (bx, by, e, p) => {
    const at = (by * bw + bx) * size + size - 8, step = ends[e * 4 + 3], w = o.etc[p];
    out[at] = ends[e * 4] << 3; out[at + 1] = ends[e * 4 + 1] << 3; out[at + 2] = ends[e * 4 + 2] << 3;      // five bits a channel, and no difference between the halves
    out[at + 3] = (step << 5) | (step << 2) | 2;                                                             // the same step for both halves; "the second half is told as a difference"
    out[at + 4] = w >>> 24; out[at + 5] = (w >>> 16) & 255; out[at + 6] = (w >>> 8) & 255; out[at + 7] = w & 255;
  });
  // with alpha: ETC2's block of sixteen bytes, the alpha's eight first. Each pixel's alpha is a base and one of eight steps
  // times a number: the nearest such to the slice's four shades (near, not exact; the colours stay exact)
  if (alpha) slice(o, alpha, bw, bh, (bx, by, e, p) => {
    const at = (by * bw + bx) * 16, w = shadesOf(0, ends[e * 4 + 1], ends[e * 4 + 3], usedBy(o)[p]);
    let hi = 0, lo = 0;
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const i = x * 4 + y, code = (w >> (16 + ((pats[p * 4 + y] >> (x * 2)) & 3) * 3)) & 7; if (i < 8) hi |= code << (21 - i * 3); else lo |= code << (21 - (i - 8) * 3); }
    out[at] = w & 255; out[at + 1] = (w >> 8) & 255;
    out[at + 2] = hi >> 16; out[at + 3] = (hi >> 8) & 255; out[at + 4] = hi & 255; out[at + 5] = lo >> 16; out[at + 6] = (lo >> 8) & 255; out[at + 7] = lo & 255;
  });
  return out;
}

// which of the four shades each pattern of a book uses
function usedBy(o) {
  if (!o.used) { o.used = new Uint8Array(o.ns); for (let i = 0; i < o.ns * 4; i++) for (let x = 0; x < 8; x += 2) o.used[i >> 2] |= 1 << ((o.pats[i] >> x) & 3); }
  return o.used;
}
// EAC's sixteen sets of eight steps (the ETC2 standard's table for alpha)
const EAC = [[-3, -6, -9, -15, 2, 5, 8, 14], [-3, -7, -10, -13, 2, 6, 9, 12], [-2, -5, -8, -13, 1, 4, 7, 12], [-2, -4, -6, -13, 1, 3, 5, 12], [-3, -6, -8, -12, 2, 5, 7, 11], [-3, -7, -9, -11, 2, 6, 8, 10], [-4, -7, -8, -11, 3, 6, 7, 10], [-3, -5, -8, -11, 2, 4, 7, 10],
  [-2, -6, -8, -10, 1, 5, 7, 9], [-2, -5, -8, -10, 1, 4, 7, 9], [-2, -4, -8, -10, 1, 3, 7, 9], [-2, -5, -7, -10, 1, 4, 6, 9], [-3, -4, -7, -10, 2, 3, 6, 9], [-1, -2, -3, -10, 0, 1, 2, 9], [-4, -6, -8, -9, 3, 5, 7, 8], [-3, -5, -7, -9, 2, 4, 6, 8]];
// A slice of alpha is shades of one number: for a number of five bits, a step of contrast and the shades a block uses, the
// nearest block of alpha as ETC2 keeps one (kind 0: base, set << 8, multiplier << 12) or as BC3 does (kind 1: first end,
// second end << 8), with the code of each shade, three bits each, from bit 16. Worked out once for each, whatever the file
let known = null;
function shadesOf(kind, five, step, mask) {
  const k = (((kind << 5) | five) << 7) | (step << 4) | mask;
  if (!known) known = [new Uint32Array(8192), new Uint8Array(8192)];
  if (known[1][k]) return known[0][k];
  const v = [], S = [], clamp = (x) => (x < 0 ? 0 : x > 255 ? 255 : x);
  for (let s = 0; s < 4; s++) if ((mask >> s) & 1) { S.push(s); v.push(clamp(((five << 3) | (five >> 2)) + SHADES[step][s])); }
  const n = v.length, low = v[0], high = v[n - 1];
  let best = 1e18, out = 0;
  // one way of saying a block is tried: its eight (or six, and the two ends of the scale) values, each shade to the nearest
  const lay = (pal, head) => {
    let err = 0, codes = 0;
    for (let i = 0; i < n && err < best; i++) { let near = 1e9, at = 0; for (let j = 0; j < 8; j++) { const d = Math.abs(pal[j] - v[i]); if (d < near) { near = d; at = j; } } err += near * near; codes |= at << (S[i] * 3); }
    if (err < best) { best = err; out = (head | (codes << 16)) >>> 0; }
  };
  const pal = new Array(8);
  if (!kind) {
    // every set and multiplier that can reach from the darkest to the lightest, with the base set so that the darkest, or
    // the lightest, falls on one of its eight values
    for (let T = 0; T < 16 && best; T++) for (let m = 1; m < 16 && best; m++) {
      const tab = EAC[T];
      if ((tab[7] - tab[3]) * m < high - low - m) continue;
      for (let a = 0; a < 16; a++) {
        const base = a < 8 ? low - tab[a] * m : high - tab[a - 8] * m;
        if (base < 0 || base > 255) continue;
        for (let j = 0; j < 8; j++) pal[j] = clamp(base + tab[j] * m);
        lay(pal, base | (T << 8) | (m << 12));
      }
    }
  } else {
    // BC3's alpha: two ends and the sevenths between them where the first is the greater; where it is not, the fifths
    // between them, and nothing and all. Ends are tried a few steps either side of the darkest and the lightest shade (of
    // those that are neither nothing nor all, for the second way)
    const inner = v.filter((x) => x > 0 && x < 255), a = inner.length ? inner[0] : 0, b = inner.length ? inner[inner.length - 1] : 255;
    for (let d = -3; d <= 3 && best; d++) for (let l = -3; l <= 3 && best; l++) {
      const a1 = clamp(low + d), a0 = clamp(high + l), b0 = clamp(a + d), b1 = clamp(b + l);
      if (a0 > a1) { pal[0] = a0; pal[1] = a1; for (let j = 2; j < 8; j++) pal[j] = ((8 - j) * a0 + (j - 1) * a1 + 3) / 7 | 0; lay(pal, a0 | (a1 << 8)); }
      if (b0 <= b1) { pal[0] = b0; pal[1] = b1; for (let j = 2; j < 6; j++) pal[j] = ((6 - j) * b0 + (j - 1) * b1 + 2) / 5 | 0; pal[6] = 0; pal[7] = 255; lay(pal, b0 | (b1 << 8)); }
    }
  }
  known[1][k] = 1;
  return (known[0][k] = out);
}

// for each of the 256 values a channel can have: the two ends, of five bits [0] and of six [1], whose colour a third of
// the way between them is nearest that value (ends far apart cost a little, since GPUs differ in how they round the thirds)
let third = null;
function thirds() {
  if (third) return third;
  third = [new Uint8Array(512), new Uint8Array(512)];
  for (let k = 0; k < 2; k++) {
    const n = k ? 64 : 32, wide = new Uint8Array(n);
    for (let v = 0; v < n; v++) wide[v] = k ? (v << 2) | (v >> 4) : (v << 3) | (v >> 2);
    for (let v = 0; v < 256; v++) { let best = 1e9; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const err = Math.abs((2 * wide[a] + wide[b]) / 3 - v) + Math.abs(wide[a] - wide[b]) * 0.03; if (err < best) { best = err; third[k][v * 2] = a; third[k][v * 2 + 1] = b; } } }
  }
  return third;
}

/**
 * The same picture for a GPU that reads BC and not ETC2 (desktop cards): a slice of colours → BC1 blocks, eight bytes
 * for four by four pixels; with a slice of alpha, BC3 blocks of sixteen bytes, the alpha's eight first. Near, not exact.
 * An ETC1S block is four shades of one colour; a BC1 block is two colours of five, six and five bits and the two thirds
 * between them. Each block is given the two ends that leave the shades it uses nearest (worked out once for each colour
 * of the book and each set of shades), and its pattern as it is. Alpha likewise: two ends and the sevenths between them.
 */
export function bcETC1S(books, colour, width, height, alpha = null) {
  const o = open(books), { ends, pats, ne } = o, bw = (width + 3) >> 2, bh = (height + 3) >> 2, size = alpha ? 16 : 8, out = new Uint8Array(bw * bh * size);
  if (!o.bc) o.bc = { used: usedBy(o), pair: new Uint32Array(ne * 16), map: new Uint8Array(ne * 16), done: new Uint8Array(ne * 16), rows: [] };
  const { used, pair, map, done, rows } = o.bc, clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  // the ends for one colour of the book and one set of shades: pair = the two ends, map = BC1's code for each shade, two bits each
  const work = (k) => {
    const e = k >> 4, mask = k & 15, shades = SHADES[ends[e * 4 + 3]], want = (c, s) => { const v = ends[e * 4 + c]; return clamp(((v << 3) | (v >> 2)) + shades[s]); };
    let lo = 0, hi = 3, dark = 0, light = 0, codes = 0;
    while (!((mask >> lo) & 1)) lo++;
    while (!((mask >> hi) & 1)) hi--;
    if (lo === hi) {
      // one shade: the colour a third of the way between two ends says it more finely than either end can
      const [five, six] = thirds(), r = want(0, lo) * 2, g = want(1, lo) * 2, b = want(2, lo) * 2;
      light = (five[r] << 11) | (six[g] << 5) | five[b]; dark = (five[r + 1] << 11) | (six[g + 1] << 5) | five[b + 1];
      codes = light > dark ? 0xaa : light < dark ? 0xff : 0;
      if (light < dark) { const x = light; light = dark; dark = x; }
    } else {
      // several shades: every way of laying them on BC1's four colours without changing their order is tried (shades
      // that meet at black or at white must share a colour, and the thirds are not where ETC1's shades are). For each
      // way and each channel: the two ends that leave the shades nearest by least squares, then the nearest ends the
      // bits can say, one step either way. The way with the least left over is kept
      const S = [], t = [], W = [[], [], []];
      for (let s = lo; s <= hi; s++) if ((mask >> s) & 1) { S.push(s); for (let c = 0; c < 3; c++) W[c].push(want(c, s)); }
      const n = S.length;
      let least = 1e18, bestT = null;
      const lay = () => {
        let total = 0, d565 = 0, l565 = 0;
        for (let c = 0; c < 3; c++) {
          const w = W[c], top = c === 1 ? 63 : 31;
          let A = 0, B = 0, C = 0, P = 0, Q = 0;
          for (let i = 0; i < n; i++) { const b = t[i] / 3, a = 1 - b; A += a * a; B += a * b; C += b * b; P += a * w[i]; Q += b * w[i]; }
          const det = A * C - B * B, D = det > 1e-6 ? (P * C - Q * B) / det : (P + Q) / n, L = det > 1e-6 ? (Q * A - P * B) / det : D;
          const d0 = Math.max(0, Math.min(top, Math.round(D * top / 255))), l0 = Math.max(0, Math.min(top, Math.round(L * top / 255)));
          let best = 1e18, bd = 0, bl = 0;
          for (let d = Math.max(0, d0 - 1); d <= d0 + 1 && d <= top; d++) for (let l = Math.max(d, l0 - 1); l <= l0 + 1 && l <= top; l++) {
            const wd = c === 1 ? (d << 2) | (d >> 4) : (d << 3) | (d >> 2), wl = c === 1 ? (l << 2) | (l >> 4) : (l << 3) | (l >> 2);
            let err = 0;
            for (let i = 0; i < n && err < best; i++) { const off = (wd * (3 - t[i]) + wl * t[i]) / 3 - w[i]; err += off * off; }
            if (err < best) { best = err; bd = d; bl = l; }
          }
          total += best;
          if (total >= least) return;
          d565 |= bd << (11 - c * 6 + (c >> 1)); l565 |= bl << (11 - c * 6 + (c >> 1));
        }
        least = total; dark = d565; light = l565; bestT = t.slice();
      };
      const walk = (i, from) => { if (i === n) return lay(); for (let v = from; v < 4; v++) { t[i] = v; walk(i + 1, v); } };
      walk(0, 0);
      // BC1 numbers its four colours: 0 the first end, 1 the second, 2 a third of the way from the first, 3 two thirds
      if (light > dark) for (let i = 0; i < n; i++) codes |= [1, 3, 2, 0][bestT[i]] << (S[i] * 2);
    }
    pair[k] = (light | (dark << 16)) >>> 0; map[k] = codes; done[k] = 1;
  };
  slice(o, colour, bw, bh, (bx, by, e, p) => {
    const k = e * 16 + used[p], at = (by * bw + bx) * size + size - 8;
    if (!done[k]) work(k);
    const c = pair[k], m = map[k];
    let row = rows[m];
    if (!row) { row = rows[m] = new Uint8Array(256); for (let v = 0; v < 256; v++) for (let x = 0; x < 8; x += 2) row[v] |= ((m >> (((v >> x) & 3) * 2)) & 3) << x; }
    // the lighter end first: BC1 reads four colours only where its first end is the greater number
    out[at] = c & 255; out[at + 1] = (c >> 8) & 255; out[at + 2] = (c >> 16) & 255; out[at + 3] = c >>> 24;
    out[at + 4] = row[pats[p * 4]]; out[at + 5] = row[pats[p * 4 + 1]]; out[at + 6] = row[pats[p * 4 + 2]]; out[at + 7] = row[pats[p * 4 + 3]];
  });
  if (alpha) slice(o, alpha, bw, bh, (bx, by, e, p) => {
    const at = (by * bw + bx) * 16, w = shadesOf(1, ends[e * 4 + 1], ends[e * 4 + 3], used[p]);
    out[at] = w & 255; out[at + 1] = (w >> 8) & 255;
    // three bits a pixel, a row after another, the first pixel in the lowest bits: two rows to three bytes
    for (let half = 0; half < 2; half++) { let bits = 0; for (let i = 0; i < 8; i++) bits |= ((w >> (16 + ((pats[p * 4 + half * 2 + (i >> 2)] >> ((i & 3) * 2)) & 3) * 3)) & 7) << (i * 3); out[at + 2 + half * 3] = bits & 255; out[at + 3 + half * 3] = (bits >> 8) & 255; out[at + 4 + half * 3] = bits >> 16; }
  });
  return out;
}
