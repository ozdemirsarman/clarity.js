/**
 * An ETC1S picture written for the tests, bit by bit as the format's specification lays it
 * out: the book of colours, the book of patterns, the tables, and a slice in which every
 * block takes its colour entry the cheapest way the format allows (from the left, from
 * above, from the corner, or as a step from the one before; a run of the same guesses as one
 * code) and its pattern from the book, from the last ones used, or as a run. Every code has
 * the same length here (a table need not be a good one to be a table). And, apart from the
 * decoder, the pixels such a picture must come out as.
 */

const ORDER = [17, 18, 19, 20, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15, 16];
// ETC1's eight steps of contrast (the ETC1 standard's table): what each of the four shades adds
export const SHADES = [[-8, -2, 2, 8], [-17, -5, 5, 17], [-29, -9, 9, 29], [-42, -13, 13, 42], [-60, -18, 18, 60], [-80, -24, 24, 80], [-106, -33, 33, 106], [-183, -47, 47, 183]];

function writer() {
  const bytes = []; let p = 0;
  const w = {
    bits(v, n) { for (let k = 0; k < n; k++, p++) { if (!(p & 7)) bytes.push(0); bytes[p >> 3] |= ((v >>> k) & 1) << (p & 7); } },
    // a table of `n` symbols whose codes all have `len` bits: its header, the lengths of the 21 codes that spell lengths (5 bits each), then `len` n times
    table(n, len) { w.bits(n, 14); w.bits(21, 5); for (let i = 0; i < 21; i++) w.bits(5, 3); for (let i = 0; i < n; i++) w.code(len, 5); return len; },
    // a code of a table whose codes all have `len` bits is the symbol itself, its highest bit first
    code(sym, len) { for (let k = len - 1; k >= 0; k--) w.bits((sym >> k) & 1, 1); },
    chunks(v, n) { do { const more = v >>> n ? 1 : 0; w.bits((v & ((1 << n) - 1)) | (more << n), n + 1); v >>>= n; if (!more) break; } while (true); },
    done() { return Uint8Array.from(bytes); },
  };
  return w;
}
const width = (n) => Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));

/**
 * endpoints: [[red, green, blue (0 … 31), contrast (0 … 7)], …]; selectors: [[16 shades, 0 … 3, a row after the other], …]
 * slices: [{ e: [entry of each block], s: [pattern of each block] }, …], `bw` blocks wide and `bh` high
 * kept: how many of the last patterns the format remembers (0: none); raw: the book of patterns sent plain
 * → { books: { endpointCount, selectorCount, endpoints, selectors, tables }, slices: [bytes, …], used }
 *   used: how often each way of saying a block was taken (so that a test can see that it tested them)
 */
export function encodeETC1S({ endpoints, selectors, slices, bw, bh, kept = 0, raw = false, grey = false }) {
  const ne = endpoints.length, ns = selectors.length, used = { left: 0, above: 0, corner: 0, step: 0, repeat: 0, book: 0, recent: 0, run: 0, long: 0 };
  // the book of colours
  let w = writer();
  w.table(32, 5); w.table(32, 5); w.table(32, 5); w.table(8, 3); w.bits(grey ? 1 : 0, 1);
  const prev = [16, 16, 16]; let step = 0;
  for (const e of endpoints) { w.code((e[3] - step) & 7, 3); step = e[3]; for (let c = 0; c < (grey ? 1 : 3); c++) { w.code((e[c] - prev[c]) & 31, 5); prev[c] = e[c]; } }
  const endpointBytes = w.done();
  // the book of patterns
  w = writer(); w.bits(0, 2); w.bits(raw ? 1 : 0, 1);
  const rows = selectors.map((s) => [0, 1, 2, 3].map((y) => s[y * 4] | s[y * 4 + 1] << 2 | s[y * 4 + 2] << 4 | s[y * 4 + 3] << 6));
  if (!raw) w.table(256, 8);
  rows.forEach((r, i) => r.forEach((b, j) => { if (raw || !i) w.bits(b, 8); else w.code(b ^ rows[i - 1][j], 8); }));
  const selectorBytes = w.done();
  // the tables the slices are read with
  w = writer();
  const dBits = width(ne), sBits = width(ns + kept + 1);
  w.table(257, 9); w.table(ne, dBits); w.table(ns + kept + 1, sBits); w.table(64, 6); w.bits(kept, 13);
  const tableBytes = w.done();

  const out = slices.map((slice) => ((bw, bh) => {                // a slice may have a size of its own (a smaller level of the same picture)
    const { e, s } = slice, o = writer(), at = (x, y) => y * bw + x;
    // how each block says its colour entry
    const how = e.map((v, i) => { const x = i % bw, y = (i / bw) | 0; return x && e[i - 1] === v ? 0 : y && e[i - bw] === v ? 1 : x && y && e[i - bw - 1] === v ? 2 : 3; });
    how.forEach((h) => used[['left', 'above', 'corner', 'step'][h]]++);
    // one code for every two by two blocks, in the order they are met; a run of the same code as one
    const groups = [];
    for (let y = 0; y < bh; y += 2) for (let x = 0; x < bw; x += 2) { const g = (k, dx, dy) => (x + dx < bw && y + dy < bh ? how[at(x + dx, y + dy)] : 0) << k; groups.push(g(0, 0, 0) | g(2, 1, 0) | g(4, 0, 1) | g(6, 1, 1)); }
    const plan = new Array(groups.length);
    for (let g = 0, last = -1; g < groups.length;) {
      let n = 0; while (g + n < groups.length && groups[g + n] === last) n++;
      if (n >= 3) { plan[g] = { repeat: n - 3 }; for (let k = 1; k < n; k++) plan[g + k] = null; g += n; used.repeat++; }
      else { plan[g] = { sym: groups[g] }; last = groups[g]; g++; }
    }
    // the patterns: from the last ones used where one is there, a run where the very last comes three times or more
    const history = new Array(kept).fill(0); let rover = kept >> 1, run = 0, before = 0;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const i = at(x, y);
      if (!(x & 1) && !(y & 1)) { const p = plan[(y >> 1) * Math.ceil(bw / 2) + (x >> 1)]; if (p) { if (p.repeat !== undefined) { o.code(256, 9); o.chunks(p.repeat, 4); } else o.code(p.sym, 9); } }
      if (how[i] === 3) o.code((e[i] - before + ne) % ne, dBits);
      before = e[i];
      if (run) { run--; continue; }
      const h = kept ? history.indexOf(s[i]) : -1;
      if (h === 0) {
        let n = 1; while (i + n < s.length && s[i + n] === s[i]) n++;
        if (n >= 3) { o.code(ns + kept, sBits); if (n - 3 >= 63) { o.code(63, 6); o.chunks(n - 3, 7); used.long++; } else o.code(n - 3, 6); run = n - 1; used.run++; continue; }
      }
      if (h >= 0) { o.code(ns + h, sBits); if (h) { const half = h >> 1, t = history[half]; history[half] = history[h]; history[h] = t; } used.recent++; }
      else { o.code(s[i], sBits); if (kept) { history[rover++] = s[i]; if (rover === kept) rover = kept >> 1; } used.book++; }
    }
    return o.done();
  })(slice.bw ?? bw, slice.bh ?? bh));
  return { books: { endpointCount: ne, selectorCount: ns, endpoints: endpointBytes, selectors: selectorBytes, tables: tableBytes }, slices: out, used };
}

/** The pixels a slice must come out as: for every pixel [red, green, blue], by the ETC1 standard's arithmetic. */
export function pixelsETC1S({ endpoints, selectors, slice, bw, bh, grey = false }) {
  const px = new Uint8Array(bw * 4 * bh * 4 * 3), base = (v) => (v << 3) | (v >> 2), clamp = (v) => Math.min(255, Math.max(0, v));
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    const e = endpoints[slice.e[by * bw + bx]], s = selectors[slice.s[by * bw + bx]];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let c = 0; c < 3; c++) px[((by * 4 + y) * bw * 4 + bx * 4 + x) * 3 + c] = clamp(base(e[grey ? 0 : c]) + SHADES[e[3]][s[y * 4 + x]]);
  }
  return px;
}

/** A KTX2 file's shared data for an ETC1S picture: the counts and sizes, where each level's slices are, then the books and the tables. */
export function globalETC1S(books, images) {
  const out = new Uint8Array(20 + images.length * 20 + books.endpoints.length + books.selectors.length + books.tables.length), v = new DataView(out.buffer);
  v.setUint16(0, books.endpointCount, true); v.setUint16(2, books.selectorCount, true); v.setUint32(4, books.endpoints.length, true); v.setUint32(8, books.selectors.length, true); v.setUint32(12, books.tables.length, true);
  images.forEach((im, i) => { const o = 20 + i * 20; v.setUint32(o, im.flags || 0, true); v.setUint32(o + 4, 0, true); v.setUint32(o + 8, im.colour, true); v.setUint32(o + 12, im.second ? im.colour : 0, true); v.setUint32(o + 16, im.second || 0, true); });
  let at = 20 + images.length * 20; for (const part of [books.endpoints, books.selectors, books.tables]) { out.set(part, at); at += part.length; }
  return out;
}

/**
 * ETC1 blocks → pixels, [red, green, blue] a pixel, by the ETC1 standard's own account of a block (kept here, apart from
 * the package's decoder): two halves side by side or one above the other, each a colour of five bits a channel (the second
 * told as a difference) or of four, a step of contrast each, and two bits a pixel counted down the columns.
 */
export function pixelsETC1(blocks, bw, bh) {
  const STEPS = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]], px = new Uint8Array(bw * 4 * bh * 4 * 3), clamp = (v) => Math.min(255, Math.max(0, v));
  for (let b = 0; b < bw * bh; b++) {
    const d = blocks.subarray(b * 8, b * 8 + 8), diff = (d[3] >> 1) & 1, flip = d[3] & 1, word = ((d[4] << 24) | (d[5] << 16) | (d[6] << 8) | d[7]) >>> 0, bases = [[], []];
    for (let c = 0; c < 3; c++) {
      if (diff) { const first = d[c] >> 3, second = first + (((d[c] & 7) << 29) >> 29); if (second < 0 || second > 31) throw new Error('fixture: a block that is not ETC1 (ETC2 only)'); bases[0].push((first << 3) | (first >> 2)); bases[1].push((second << 3) | (second >> 2)); }
      else { bases[0].push((d[c] >> 4) * 17); bases[1].push((d[c] & 15) * 17); }
    }
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
      const i = x * 4 + y, half = (flip ? y : x) >= 2 ? 1 : 0, steps = STEPS[half ? (d[3] >> 2) & 7 : d[3] >> 5], add = [steps[0], steps[1], -steps[0], -steps[1]][(((word >>> (16 + i)) & 1) << 1) | ((word >>> i) & 1)];
      const o = (((((b / bw) | 0) * 4 + y) * bw * 4) + (b % bw) * 4 + x) * 3;
      for (let c = 0; c < 3; c++) px[o + c] = clamp(bases[half][c] + add);
    }
  }
  return px;
}
