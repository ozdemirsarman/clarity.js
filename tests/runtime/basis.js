/**
 * UASTC, opened (packages/clarity-gl/src/basis.js). The format's specification gives sixty-four
 * example blocks and the pixels each must decode to, exactly (tests/runtime/uastc-vectors.js):
 * the decoder is held to every one of them. Then a picture of several blocks: each block's
 * pixels are put where they belong, also when the picture's size is no multiple of four.
 * (While it was written the decoder was also held to a photograph a real encoder had packed:
 * 46.9 dB against the photograph. That file is not in the repository.)
 */

import { assert, assertEqual } from './harness.js';
import { decodeUASTC } from '../../packages/clarity-gl/src/basis.js';
import { BLOCKS, PIXELS } from './uastc-vectors.js';
import { solidUASTC } from './ktx2-fixture.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const pixel = (px, i) => (px[i * 4] | px[i * 4 + 1] << 8 | px[i * 4 + 2] << 16 | px[i * 4 + 3] << 24) >>> 0;

t('UA1: the sixty-four example blocks of the UASTC specification decode to exactly the pixels it gives: sixteen of the nineteen modes, one to three colour lines, two sets of weights, colour with alpha, and the three that are not valid, purple', async () => {
  assertEqual(BLOCKS.length, 64); assertEqual(PIXELS.length, 64);
  const modes = new Set(); let purple = 0;
  BLOCKS.forEach((b, i) => {
    const px = decodeUASTC(Uint8Array.from(b), 4, 4), got = Array.from({ length: 16 }, (_, k) => pixel(px, k));
    assert(got.every((v, k) => v === PIXELS[i][k]), `block ${i}: ${got.map((x) => x.toString(16)).join(' ')} decoded, ${PIXELS[i].map((x) => x.toString(16)).join(' ')} in the specification`);
    const bad = PIXELS[i].every((x) => x === 0xffff00ff); if (bad) purple++;
    assertEqual(px.bad, bad ? 1 : 0, `block ${i}: said to be ${bad ? 'not ' : ''}valid`);
    // which mode a block is in: the specification's codes, by the block's first bits
    const first = b[0] & 127, codes = [[0x1, 4], [0x35, 6], [0x1d, 5], [0x3, 5], [0x13, 5], [0xb, 5], [0x1b, 5], [0x7, 5], [0x17, 5], [0xf, 5], [0x2, 3], [0x0, 2], [0x6, 3], [0x1f, 5], [0xd, 5], [0x5, 7], [0x15, 6], [0x25, 6], [0x9, 4], [0x45, 7]];
    modes.add(codes.findIndex(([c, n]) => (first & ((1 << n) - 1)) === c));
  });
  assertEqual(purple, 3, 'three of them are not valid, on purpose');
  assertEqual([...modes].sort((a, b) => a - b).join(), '0,1,2,3,4,5,6,8,9,10,11,12,13,14,15,18', 'the modes the examples cover: all but 7, 16 and 17, which UA3 builds by hand');
});

t('UA2: a picture of several blocks: each block\'s pixels where they belong, row after row; a size that is no multiple of four keeps the part of its last blocks that is in the picture; too few bytes are refused', async () => {
  // three blocks across, two down, from the specification's examples
  const pick = [1, 3, 4, 7, 8, 9], blocks = new Uint8Array(6 * 16); pick.forEach((b, i) => blocks.set(BLOCKS[b], i * 16));
  const px = decodeUASTC(blocks, 12, 8);
  assertEqual(px.length, 12 * 8 * 4);
  pick.forEach((b, i) => { const bx = i % 3, by = (i / 3) | 0; for (let k = 0; k < 16; k++) assert(pixel(px, (by * 4 + (k >> 2)) * 12 + bx * 4 + (k & 3)) === PIXELS[b][k], `block ${i} pixel ${k}`); });
  // ten by six: the last column of blocks gives two pixels of its four, the last row two of its four
  const cut = decodeUASTC(blocks, 10, 6);
  assertEqual(cut.length, 10 * 6 * 4);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) assert(pixel(cut, y * 10 + x) === pixel(px, y * 12 + x), `pixel ${x}, ${y} of the smaller picture`);
  // one colour a block; given as a buffer
  const solid = decodeUASTC(solidUASTC(10, 20, 30, 40).buffer, 4, 4);
  assert(solid.every((v, i) => v === [10, 20, 30, 40][i % 4]) && solid.bad === 0, 'a block of one colour');
  let said = ''; try { decodeUASTC(blocks.subarray(0, 80), 12, 8); } catch (e) { said = e.message; }
  assert(/12 × 8 pixels are 6 blocks of 16 bytes, and there are 80 bytes/.test(said), 'too few bytes: ' + said);
});

// a block written field by field, each at the bit the specification's list of modes puts it
function written(fields) { const out = new Uint8Array(16); for (const [at, n, v] of fields) for (let k = 0; k < n; k++) out[(at + k) >> 3] |= ((v >> k) & 1) << ((at + k) & 7); return out; }
// the format's way from the two ends of a line and a weight (out of 64) to a byte
const between = (lo, hi, w) => ((((lo << 8) | lo) * (64 - w) + ((hi << 8) | hi) * w + 32) >> 6) >> 8, W2 = [0, 21, 43, 64];

t('UA3: the three modes the specification gives no example of, from blocks written field by field where its list of modes puts each field: grey with alpha on two lines (16), grey with alpha with weights of its own (17), and two colour lines by the patterns of mode 7', async () => {
  // mode 17: code 0x25 (6 bits); ends at 29 (grey low, grey high, alpha low, alpha high: 8 bits each); weights at 61, a pixel's two together, the first pixel's with one bit less
  const grey = [10, 250], alpha = [40, 200], w0 = Array.from({ length: 16 }, (_, i) => i % 4), w1 = Array.from({ length: 16 }, (_, i) => (i ? 3 - (i % 4) : 1));
  let f = [[0, 6, 0x25], [29, 8, grey[0]], [37, 8, grey[1]], [45, 8, alpha[0]], [53, 8, alpha[1]]], at = 61;
  for (let i = 0; i < 16; i++) for (const w of [w0[i], w1[i]]) { const n = i ? 2 : 1; f.push([at, n, w]); at += n; }
  assertEqual(at, 123, 'as many bits as the specification says the mode has');
  let px = decodeUASTC(written(f), 4, 4);
  for (let i = 0; i < 16; i++) { const l = between(grey[0], grey[1], W2[w0[i]]), a = between(alpha[0], alpha[1], W2[w1[i]]); assert(px[i * 4] === l && px[i * 4 + 1] === l && px[i * 4 + 2] === l && px[i * 4 + 3] === a, `mode 17, pixel ${i}: ${Array.from(px.subarray(i * 4, i * 4 + 4))} against grey ${l}, alpha ${a}`); }
  // mode 16: code 0x15 (6 bits); pattern at 29 (5 bits); ends at 34, a line after the other; weights at 98, the first pixel of each line with one bit less
  const pattern = [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1], ends = [0, 255, 255, 255, 100, 200, 50, 60], w = Array.from({ length: 16 }, (_, i) => (i === 0 ? 0 : i === 2 ? 1 : i % 4));
  f = [[0, 6, 0x15], [29, 5, 0]]; ends.forEach((e, k) => f.push([34 + k * 8, 8, e])); at = 98;
  for (let i = 0; i < 16; i++) { const n = i === 0 || i === 2 ? 1 : 2; f.push([at, n, w[i]]); at += n; }
  assertEqual(at, 128);
  px = decodeUASTC(written(f), 4, 4);
  for (let i = 0; i < 16; i++) { const s = pattern[i] * 4, l = between(ends[s], ends[s + 1], W2[w[i]]), a = between(ends[s + 2], ends[s + 3], W2[w[i]]); assert(px[i * 4] === l && px[i * 4 + 2] === l && px[i * 4 + 3] === a, `mode 16, pixel ${i}: ${Array.from(px.subarray(i * 4, i * 4 + 4))} against grey ${l}, alpha ${a}`); }
  // mode 7: code 0x7 (5 bits); pattern at 20 (5 bits, the table of mode 7); four codes of three fives at 25 (7 bits each); twelve ends of 3 bits at 53; weights at 89
  // what a kept number means, from the specification's table for 40 levels: 0 → 0, 1 → 255, 2 → 32, 3 → 223, 4 → 65, 5 → 190, 6 → 97, 7 → 158, 8 → 6
  const means = [0, 255, 32, 223, 65, 190, 97, 158, 6], pattern7 = [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0], kept = [0, 1, 2, 3, 4, 5, 8, 7, 6, 5, 1, 0], w7 = Array.from({ length: 16 }, (_, i) => (i === 0 ? 1 : i === 4 ? 0 : 3 - (i % 4)));
  f = [[0, 5, 0x7], [20, 5, 0]];
  for (let g = 0; g < 4; g++) f.push([25 + g * 7, 7, (kept[g * 3] >> 3) + (kept[g * 3 + 1] >> 3) * 5 + (kept[g * 3 + 2] >> 3) * 25]);
  kept.forEach((e, k) => f.push([53 + k * 3, 3, e & 7])); at = 89;
  for (let i = 0; i < 16; i++) { const n = i === 0 || i === 4 ? 1 : 2; f.push([at, n, w7[i]]); at += n; }
  assertEqual(at, 119);
  px = decodeUASTC(written(f), 4, 4);
  for (let i = 0; i < 16; i++) { const s = pattern7[i] * 6; for (let c = 0; c < 3; c++) assert(px[i * 4 + c] === between(means[kept[s + c * 2]], means[kept[s + c * 2 + 1]], W2[w7[i]]), `mode 7, pixel ${i}, channel ${c}: ${px[i * 4 + c]}`); assert(px[i * 4 + 3] === 255, 'no alpha: all there'); }
  assertEqual(px.bad, 0);
});
