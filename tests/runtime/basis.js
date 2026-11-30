/**
 * UASTC, opened (packages/clarity-gl/src/basis.js). The format's specification gives sixty-four
 * example blocks and the pixels each must decode to, exactly (tests/runtime/uastc-vectors.js):
 * the decoder is held to every one of them. Then a picture of several blocks: each block's
 * pixels are put where they belong, also when the picture's size is no multiple of four.
 * (While it was written the decoder was also held to a photograph a real encoder had packed:
 * 46.9 dB against the photograph. That file is not in the repository.)
 */

import { assert, assertEqual } from './harness.js';
import { decodeUASTC, packUASTC, bc7UASTC } from '../../packages/clarity-gl/src/basis.js';
import { pixelsBC7, apart } from './bc7-fixture.js';
import { pixelsASTC, readsASTC } from './astc-fixture.js';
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

// a block of modes 2, 3 or 7 written field by field: its pattern, the ends of its lines as they are kept (a part in threes
// or fives, and plain bits), and, once it is known which pixel is on which line, its weights
function lined(mode, pat, digits, lows, weights, lineOf) {
  const M = { 2: { code: 29, patBits: 5, base: 0, bits: 4, wbits: 3, lines: 2 }, 3: { code: 3, patBits: 4, base: 3, bits: 2, wbits: 2, lines: 3 }, 7: { code: 7, patBits: 5, base: 5, bits: 3, wbits: 2, lines: 2 } }[mode];
  const f = [[0, 5, M.code], [20, M.patBits, pat]], n = 6 * M.lines, group = M.base === 3 ? 5 : 3;
  let p = 20 + M.patBits;
  if (M.base) for (let g = 0; g < n; g += group) { const size = Math.min(group, n - g), width = (M.base === 3 ? [0, 2, 4, 5, 7, 8] : [0, 3, 5, 7])[size]; let code = 0; for (let k = size - 1; k >= 0; k--) code = code * M.base + digits[g + k]; f.push([p, width, code]); p += width; }
  for (let i = 0; i < n; i++) { f.push([p, M.bits, lows[i]]); p += M.bits; }
  if (lineOf) for (let i = 0, seen = 0; i < 16; i++) { const first = !(seen & (1 << lineOf[i])); seen |= 1 << lineOf[i]; f.push([p, M.wbits - (first ? 1 : 0), weights[i]]); p += M.wbits - (first ? 1 : 0); }
  return written(f);
}
const same = (a, b, what) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) throw new Error(`${what}: byte ${i} (pixel ${i >> 2}) is ${a[i]} by the ASTC standard, ${b[i]} opened`); };

t('UA4: a UASTC picture kept packed: its blocks, put where ASTC keeps each field, are the same picture by the ASTC standard\'s own account of a block, pixel for pixel: the specification\'s sixty-four examples, and a colour line whose first end is the lighter one', async () => {
  const all = Uint8Array.from(BLOCKS.flat()), astc = packUASTC(all, 32, 32);
  assertEqual(astc.length, all.length, 'sixteen bytes a block, as it came');
  readsASTC.contracted = 0;
  same(pixelsASTC(astc, 8, 8), decodeUASTC(all, 32, 32), 'the sixty-four examples');
  assertEqual(readsASTC.contracted, 0, 'no line is left the way round that ASTC reads by its other rule');
  // one colour line, eight bits a number (mode 1), its first end white and its second dark: written the other way round, its weights turned over
  let turned = 0;
  for (const [lo, hi] of [[[250, 240, 230], [10, 20, 30]], [[10, 20, 30], [250, 240, 230]], [[100, 100, 100], [100, 100, 99]], [[0, 0, 0], [0, 0, 0]]]) {
    const f = [[0, 6, 53]]; let p = 21;
    for (let c = 0; c < 3; c++) { f.push([p, 8, lo[c]], [p + 8, 8, hi[c]]); p += 16; }
    for (let i = 0; i < 16; i++) { const bits = i ? 2 : 1; f.push([p, bits, i ? (i * 7) % 4 : 1]); p += bits; }
    const one = written(f), packed = packUASTC(one, 4, 4), px = decodeUASTC(one, 4, 4);
    same(pixelsASTC(packed, 1, 1), px, `a line from ${lo} to ${hi}`);
    assert(px[0] !== px[4 * 5] || lo[0] === hi[0], 'its pixels differ along the line');
    if (lo[0] + lo[1] + lo[2] > hi[0] + hi[1] + hi[2]) turned++;
  }
  assertEqual(turned, 2, 'two of the four had their first end the lighter');
  assertEqual(readsASTC.contracted, 0);
  // a size that is no multiple of four: whole blocks all the same; too few bytes are refused
  assertEqual(packUASTC(all.subarray(0, 6 * 16), 9, 7).length, 6 * 16);
  let said = ''; try { packUASTC(all.subarray(0, 40), 9, 7); } catch (e) { said = e.message; }
  assert(/packUASTC: 9 × 7 pixels are 6 blocks of 16 bytes, and there are 40 bytes/.test(said), said);
});

t('UA5: every pattern of colour lines the format has, sixty of them: the seed ASTC is given makes, by the ASTC standard\'s own function, the pattern UASTC keeps in its tables; with ends kept in sixteens, in threes and in fives', async () => {
  let x = 99; const rnd = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; };
  const met = new Set();
  for (const [mode, patterns, lines, base, top, wtop] of [[2, 30, 2, 1, 16, 8], [3, 11, 3, 3, 4, 4], [7, 19, 2, 5, 8, 4]]) for (let pat = 0; pat < patterns; pat++) {
    // which pixel is on which line: seen by giving each line one colour of its own
    const n = 6 * lines, probe = decodeUASTC(lined(mode, pat, new Array(n).fill(0), Array.from({ length: n }, (_, i) => ((i / 6) | 0) + 1), [], null), 4, 4);
    const reds = [...new Set(Array.from({ length: 16 }, (_, i) => probe[i * 4]))].sort((a, b) => a - b), lineOf = Array.from({ length: 16 }, (_, i) => reds.indexOf(probe[i * 4]));
    assertEqual(reds.length, lines, `mode ${mode}, pattern ${pat}: ${lines} lines`);
    met.add(`${mode}:${lineOf.join('')}`);
    for (let round = 0; round < 6; round++) {
      const seen = new Set(), weights = lineOf.map((s) => { const first = !seen.has(s); seen.add(s); return rnd(first ? wtop / 2 : wtop); });
      const one = lined(mode, pat, Array.from({ length: n }, () => rnd(base)), Array.from({ length: n }, () => rnd(top)), weights, lineOf);
      same(pixelsASTC(packUASTC(one, 4, 4), 1, 1), decodeUASTC(one, 4, 4), `mode ${mode}, pattern ${pat}, round ${round}`);
    }
  }
  assertEqual(met.size, 60, 'sixty patterns, no two alike within a mode');
});

t('UA6: a UASTC picture for a GPU that reads BC7: its blocks turned to the nearest BC7 blocks are, by the BC7 standard\'s own account of a block, the same picture to within a few parts in 255: every mode, every pattern of colour lines, one colour, a channel on weights of its own; and the six BC7 modes UASTC goes to are all met', async () => {
  const examples = Uint8Array.from(BLOCKS.flat()), all = everyKind(), got = pixelsBC7(bc7UASTC(all, 64, 32), 16, 8), whole = apart(got, decodeUASTC(all, 64, 32));
  assertEqual(Object.keys(got.modes).join(), '1,2,3,5,6,7', 'the BC7 modes that came out');
  assert(whole.worst <= 6 && whole.psnr > 44, `a picture of every kind of block: the worst byte ${whole.worst} of 255 off, ${whole.psnr.toFixed(1)} dB`);
  // block by block: none is far off (a line on the wrong pixels, or told the wrong way round, would be off by tens)
  for (let b = 0; b < 128; b++) { const one = all.subarray(b * 16, b * 16 + 16), d = apart(pixelsBC7(bc7UASTC(one, 4, 4), 1, 1), decodeUASTC(one, 4, 4)); assert(d.worst <= 6, `block ${b}: ${d.worst} of 255 off`); }
  assert(apart(pixelsBC7(bc7UASTC(examples, 32, 32), 8, 8), decodeUASTC(examples, 32, 32)).worst <= 4, 'the specification\'s examples: no byte more than 4 of 255 off');
  // one colour: every colour BC7 can say exactly is said exactly, and none is more than 1 off; alpha is whole
  let exact = 0, worst = 0;
  for (let i = 0; i < 400; i++) { const c = [(i * 37) % 256, (i * 91 + 3) % 256, (i * 13 + 200) % 256, i % 3 ? 255 : (i * 7) % 256], px = pixelsBC7(bc7UASTC(solidUASTC(...c), 4, 4), 1, 1), d = Math.max(...c.map((v, k) => Math.abs(px[k] - v))); if (!d) exact++; if (d > worst) worst = d; for (let p = 1; p < 16; p++) assert(px[p * 4] === px[0] && px[p * 4 + 3] === px[3], 'one colour all over'); }
  assert(worst <= 1 && exact > 100, `four hundred blocks of one colour: ${exact} exact, the worst ${worst} of 255 off`);
  const spare = new Uint8Array(16); spare[0] = 69;      // the mode the format keeps for later
  assertEqual(Array.from(pixelsBC7(bc7UASTC(spare, 4, 4), 1, 1).subarray(0, 4)).join() + ' ' + decodeUASTC(spare, 4, 4).bad, '255,0,255,255 1', 'a block that is not valid: purple');
  let said = ''; try { bc7UASTC(all.subarray(0, 40), 9, 7); } catch (e) { said = e.message; }
  assert(/bc7UASTC: 9 × 7 pixels are 6 blocks of 16 bytes, and there are 40 bytes/.test(said), said);
});

/**
 * A hundred and twenty-eight blocks that between them use every mode and every pattern of colour lines: the specification's
 * sixty-four examples, one block for each of the sixty patterns, and four single lines. A picture sixteen blocks wide and
 * eight high (64 × 32 pixels), for a test that draws it on a GPU.
 */
export function everyKind() {
  const out = new Uint8Array(128 * 16); out.set(Uint8Array.from(BLOCKS.flat()));
  let x = 7, at = 64 * 16; const rnd = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; };
  for (const [mode, patterns, lines, base, top, wtop] of [[2, 30, 2, 1, 16, 8], [3, 11, 3, 3, 4, 4], [7, 19, 2, 5, 8, 4]]) for (let pat = 0; pat < patterns; pat++, at += 16) {
    const n = 6 * lines, probe = decodeUASTC(lined(mode, pat, new Array(n).fill(0), Array.from({ length: n }, (_, i) => ((i / 6) | 0) + 1), [], null), 4, 4);
    const reds = [...new Set(Array.from({ length: 16 }, (_, i) => probe[i * 4]))].sort((a, b) => a - b), lineOf = Array.from({ length: 16 }, (_, i) => reds.indexOf(probe[i * 4])), seen = new Set();
    out.set(lined(mode, pat, Array.from({ length: n }, () => rnd(base)), Array.from({ length: n }, () => rnd(top)), lineOf.map((s) => { const first = !seen.has(s); seen.add(s); return rnd(first ? wtop / 2 : wtop); }), lineOf), at);
  }
  for (const [lo, hi] of [[[250, 240, 230], [10, 20, 30]], [[10, 20, 30], [250, 240, 230]], [[200, 30, 30], [30, 30, 200]], [[0, 90, 0], [255, 255, 0]]]) {
    const f = [[0, 6, 53]]; let p = 21;
    for (let c = 0; c < 3; c++) { f.push([p, 8, lo[c]], [p + 8, 8, hi[c]]); p += 16; }
    for (let i = 0; i < 16; i++) { const bits = i ? 2 : 1; f.push([p, bits, i ? (i * 7) % 4 : 1]); p += bits; }
    out.set(written(f), at); at += 16;
  }
  return out;
}
