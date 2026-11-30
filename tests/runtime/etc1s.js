/**
 * ETC1S, opened (packages/clarity-gl/src/etc1s.js). The pictures read here are written here,
 * bit by bit as the format's specification lays them out (tests/runtime/etc1s-fixture.js),
 * so that every way the format has of saying a block is met and counted: a colour entry
 * taken from the left, from above, from the corner, or as a step; runs of the same guesses;
 * a pattern from the book, from the last ones used, or as a run, short and long. What comes
 * out must be the pixels the ETC1 standard's arithmetic gives for those entries.
 * (While it was written the decoder was held to pictures real encoders had packed: a
 * photograph at 35.3 dB, a colour map at 39.4 dB, a picture of two colours exactly, and a
 * picture with alpha at 45.9 dB for its colours and 35.1 dB for its alpha. Those files are
 * not in the repository.)
 */

import { assert, assertEqual } from './harness.js';
import { decodeETC1S, packETC1S } from '../../packages/clarity-gl/src/etc1s.js';
import { encodeETC1S, pixelsETC1S, pixelsETC1 } from './etc1s-fixture.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
// numbers that look like chance, the same every time
function chance(seed) { let x = seed >>> 0 || 1; return (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }; }
// a picture with stretches of the same colour and the same pattern, so that every way of saying a block comes up
function picture(bw, bh, ne, ns, seed) {
  const r = chance(seed), endpoints = Array.from({ length: ne }, () => [r(32), r(32), r(32), r(8)]), selectors = Array.from({ length: ns }, () => Array.from({ length: 16 }, () => r(4)));
  const e = [], s = [];
  for (let i = 0; i < bw * bh; i++) {
    const x = i % bw, k = r(10);
    e.push(k < 3 && x ? e[i - 1] : k < 5 && i >= bw ? e[i - bw] : k < 6 && i >= bw && x ? e[i - bw - 1] : r(ne));
    s.push(k < 4 && i ? s[i - 1] : k < 6 && i > 3 ? s[i - 1 - r(3)] : r(ns));
  }
  return { endpoints, selectors, slice: { e, s } };
}
const check = (px, want, n, what) => { for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) if (px[i * 4 + c] !== want[i * 3 + c]) throw new Error(`${what}: pixel ${i}, channel ${c}: ${px[i * 4 + c]} decoded, ${want[i * 3 + c]} by the standard's arithmetic`); };

t('ET1: an ETC1S picture written bit by bit as the specification lays it out comes out as the pixels the ETC1 standard gives: colour entries taken from the left, from above, from the corner and as steps, runs of the same guesses, patterns from the book, from the last ones used and in runs short and long', async () => {
  const seen = { left: 0, above: 0, corner: 0, step: 0, repeat: 0, book: 0, recent: 0, run: 0, long: 0 };
  for (const [bw, bh, ne, ns, kept, raw, seed] of [[9, 7, 40, 50, 0, true, 1], [16, 12, 200, 300, 8, false, 2], [31, 20, 1000, 900, 64, false, 3], [2, 2, 3, 3, 4, true, 4], [1, 1, 1, 1, 0, false, 5], [40, 24, 16, 6, 16, false, 6]]) {
    const pic = picture(bw, bh, ne, ns, seed), enc = encodeETC1S({ endpoints: pic.endpoints, selectors: pic.selectors, slices: [pic.slice], bw, bh, kept, raw });
    const px = decodeETC1S(enc.books, enc.slices[0], null, bw * 4, bh * 4), want = pixelsETC1S({ endpoints: pic.endpoints, selectors: pic.selectors, slice: pic.slice, bw, bh });
    check(px, want, bw * bh * 16, `${bw} × ${bh} blocks, ${ne} colours, ${ns} patterns, ${kept} remembered`);
    assert(px.every((v, i) => i % 4 !== 3 || v === 255), 'no second slice: all there');
    for (const k in seen) seen[k] += enc.used[k];
  }
  // a long stretch of one pattern and one colour: a run of more than sixty-six blocks, and a run of the same guesses
  const flat = { e: new Array(30 * 8).fill(2), s: new Array(30 * 8).fill(1) }, ends = [[1, 2, 3, 0], [31, 0, 0, 7], [10, 20, 30, 3]], pats = [new Array(16).fill(0), [0, 1, 2, 3, 3, 2, 1, 0, 0, 0, 3, 3, 1, 2, 1, 2]];
  flat.s[0] = 0; flat.e[0] = 1;
  const enc = encodeETC1S({ endpoints: ends, selectors: pats, slices: [flat], bw: 30, bh: 8, kept: 2 });
  check(decodeETC1S(enc.books, enc.slices[0], null, 120, 32), pixelsETC1S({ endpoints: ends, selectors: pats, slice: flat, bw: 30, bh: 8 }), 120 * 32, 'a flat picture');
  for (const k in seen) seen[k] += enc.used[k];
  assert(Object.values(seen).every((n) => n > 0), 'every way the format has of saying a block was met: ' + JSON.stringify(seen));
  // light and dark at the ends of what a byte holds: nothing wraps round
  const edge = encodeETC1S({ endpoints: [[31, 31, 0, 7]], selectors: [[0, 3, 0, 3, 0, 3, 0, 3, 0, 3, 0, 3, 0, 3, 0, 3]], slices: [{ e: [0], s: [0] }], bw: 1, bh: 1 });
  const lit = decodeETC1S(edge.books, edge.slices[0], null, 4, 4);
  assertEqual(Array.from(lit.subarray(0, 8)).join(), '72,72,0,255,255,255,183,255', 'a colour at the top of its range, darkened and lit by the strongest contrast: kept between 0 and 255');
});

t('ET2: a second slice is the picture\'s alpha, or its green for a picture of two numbers; a grey book; a size that is no multiple of four; and what is cut short or not ETC1S is refused in words', async () => {
  const bw = 6, bh = 5, a = picture(bw, bh, 30, 40, 11), b = picture(bw, bh, 30, 40, 12);
  // both slices are read with the same books: the second slice's entries are entries of the first picture's books
  const enc = encodeETC1S({ endpoints: a.endpoints, selectors: a.selectors, slices: [a.slice, b.slice], bw, bh, kept: 4 });
  const first = pixelsETC1S({ endpoints: a.endpoints, selectors: a.selectors, slice: a.slice, bw, bh }), second = pixelsETC1S({ endpoints: a.endpoints, selectors: a.selectors, slice: b.slice, bw, bh });
  const withAlpha = decodeETC1S(enc.books, enc.slices[0], enc.slices[1], 24, 20);
  check(withAlpha, first, 24 * 20, 'the colours');
  for (let i = 0; i < 24 * 20; i++) assert(withAlpha[i * 4 + 3] === second[i * 3 + 1], `alpha of pixel ${i} is the second slice's green`);
  const two = decodeETC1S(enc.books, enc.slices[0], enc.slices[1], 24, 20, { as: 'green' });
  for (let i = 0; i < 24 * 20; i++) assert(two[i * 4] === first[i * 3] && two[i * 4 + 1] === second[i * 3 + 1] && two[i * 4 + 2] === 0 && two[i * 4 + 3] === 255, `two numbers, pixel ${i}: the first slice's red and the second's green`);
  // twenty-two by eighteen: the last blocks give the part of themselves that is in the picture
  const cut = decodeETC1S(enc.books, enc.slices[0], null, 22, 18);
  assertEqual(cut.length, 22 * 18 * 4);
  for (let y = 0; y < 18; y++) for (let x = 0; x < 22; x++) for (let c = 0; c < 3; c++) assert(cut[(y * 22 + x) * 4 + c] === first[(y * 24 + x) * 3 + c], `pixel ${x}, ${y} of the smaller picture`);
  // a book of greys keeps one number a colour
  const greys = [[5, 0, 0, 1], [20, 0, 0, 4], [31, 0, 0, 0]], g = encodeETC1S({ endpoints: greys, selectors: a.selectors, slices: [{ e: [0, 1, 2, 1], s: [0, 1, 2, 3] }], bw: 2, bh: 2, grey: true });
  check(decodeETC1S(g.books, g.slices[0], null, 8, 8), pixelsETC1S({ endpoints: greys, selectors: a.selectors, slice: { e: [0, 1, 2, 1], s: [0, 1, 2, 3] }, bw: 2, bh: 2, grey: true }), 64, 'a book of greys');
  const said = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
  assert(/decodeETC1S: /.test(said(() => decodeETC1S(enc.books, enc.slices[0].subarray(0, 6), null, 24, 20))), 'a slice cut short: ' + said(() => decodeETC1S(enc.books, enc.slices[0].subarray(0, 6), null, 24, 20)));
  assert(/a file with no books/.test(said(() => decodeETC1S({ ...enc.books, endpointCount: 0 }, enc.slices[0], null, 24, 20))), 'no books');
  assert(/decodeETC1S: /.test(said(() => decodeETC1S({ ...enc.books, tables: new Uint8Array(40) }, enc.slices[0], null, 24, 20))), 'tables that are not tables: ' + said(() => decodeETC1S({ ...enc.books, tables: new Uint8Array(40) }, enc.slices[0], null, 24, 20)));
});

t('ET3: an ETC1S picture kept packed: its blocks, turned to the eight bytes ETC1 keeps a block in, are the same picture by the ETC1 standard\'s own account of a block, pixel for pixel, at every size and with every book', async () => {
  for (const [bw, bh, ne, ns, kept, raw, seed, w, h] of [[9, 7, 40, 50, 0, true, 21, 36, 28], [16, 12, 200, 300, 8, false, 22, 64, 48], [6, 5, 30, 40, 4, false, 23, 22, 18], [1, 1, 5, 5, 0, false, 24, 1, 1], [3, 2, 1000, 900, 64, false, 25, 9, 6]]) {
    const pic = picture(bw, bh, ne, ns, seed), enc = encodeETC1S({ endpoints: pic.endpoints, selectors: pic.selectors, slices: [pic.slice], bw, bh, kept, raw });
    const blocks = packETC1S(enc.books, enc.slices[0], w, h), opened = decodeETC1S(enc.books, enc.slices[0], null, w, h), byStandard = pixelsETC1(blocks, bw, bh), byHand = pixelsETC1S({ endpoints: pic.endpoints, selectors: pic.selectors, slice: pic.slice, bw, bh });
    assertEqual(blocks.length, bw * bh * 8, 'eight bytes a block, whole blocks to the edge');
    for (let i = 0; i < byStandard.length; i++) if (byStandard[i] !== byHand[i]) throw new Error(`${bw} × ${bh} blocks: byte ${i} of the picture the packed blocks make by the ETC1 standard is ${byStandard[i]}, where the entries say ${byHand[i]}`);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) assert(opened[(y * w + x) * 4 + c] === byStandard[(y * bw * 4 + x) * 3 + c], `pixel ${x}, ${y}: opened and kept packed are the same picture`);
    assert(blocks.every((v, i) => i % 8 !== 3 || (v & 3) === 2), 'every block: both halves one colour, the second told as no difference from the first');
  }
  // a book of greys, and both ends of what a byte holds
  const g = encodeETC1S({ endpoints: [[5, 0, 0, 1], [31, 0, 0, 7], [0, 0, 0, 7]], selectors: [[0, 1, 2, 3, 3, 2, 1, 0, 0, 3, 0, 3, 1, 1, 2, 2]], slices: [{ e: [0, 1, 2, 1], s: [0, 0, 0, 0] }], bw: 2, bh: 2, grey: true });
  const kept = pixelsETC1(packETC1S(g.books, g.slices[0], 8, 8), 2, 2), open = decodeETC1S(g.books, g.slices[0], null, 8, 8);
  for (let i = 0; i < 64; i++) for (let c = 0; c < 3; c++) assert(kept[i * 3 + c] === open[i * 4 + c], `greys, pixel ${i}`);
  assertEqual(Array.from(kept.subarray(4 * 3, 4 * 3 + 12)).join(), '72,72,72,208,208,208,255,255,255,255,255,255', 'the lightest grey under the strongest contrast, across a row: 255 − 183, 255 − 47, and kept at 255');
});
