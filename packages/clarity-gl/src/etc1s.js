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
  o = { ne, ns, ends, pats, guess: r.table(), delta: r.table(), which: r.table(), runs: r.table(), kept: r.bits(13), etc: null };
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
 * that reads ETC2 reads these as they are, at an eighth of the memory the opened pixels take.
 */
export function packETC1S(books, colour, width, height) {
  const o = open(books), { ends, pats, ns } = o, bw = (width + 3) >> 2, bh = (height + 3) >> 2, out = new Uint8Array(bw * bh * 8);
  if (!o.etc) {
    // each pattern as ETC1 keeps one: a bit of each pixel's shade in one half of thirty-two bits, the other bit in the other
    // half, the pixels counted down the columns; and ETC1 numbers the four shades 2, 3, 1, 0 from the darkest up
    o.etc = new Uint32Array(ns);
    for (let p = 0; p < ns; p++) { let w = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const shade = [3, 2, 0, 1][(pats[p * 4 + y] >> (x * 2)) & 3], i = x * 4 + y; w |= (shade & 1) << i; w |= (shade >> 1) << (16 + i); } o.etc[p] = w >>> 0; }
  }
  slice(o, colour, bw, bh, (bx, by, e, p) => {
    const at = (by * bw + bx) * 8, step = ends[e * 4 + 3], w = o.etc[p];
    out[at] = ends[e * 4] << 3; out[at + 1] = ends[e * 4 + 1] << 3; out[at + 2] = ends[e * 4 + 2] << 3;      // five bits a channel, and no difference between the halves
    out[at + 3] = (step << 5) | (step << 2) | 2;                                                             // the same step for both halves; "the second half is told as a difference"
    out[at + 4] = w >>> 24; out[at + 5] = (w >>> 16) & 255; out[at + 6] = (w >>> 8) & 255; out[at + 7] = w & 255;
  });
  return out;
}
