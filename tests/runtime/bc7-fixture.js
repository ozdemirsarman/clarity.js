/**
 * BC7 blocks → pixels, by the BC7 standard's own account of a block (Khronos Data Format
 * Specification, "BPTC compressed texture image formats"), kept here, apart from the package,
 * with nothing known of UASTC. The tables are the standard's, copied from its source by a
 * script: which of two or three colour lines each pixel is on for each of the sixty-four
 * patterns (a bit a pixel, and two bits a pixel), and the pixel at which each line's first
 * weight is told a bit short. Modes 1, 2, 3, 5, 6 and 7 are read: the ones UASTC is turned into.
 */

const P2 = [52428, 34952, 61166, 60616, 51328, 65260, 65224, 60544, 51200, 65516, 65152, 59392, 65512, 65280, 65520, 61440, 63248, 142, 28928, 2254, 140, 29456, 12544, 36046, 2188, 12560, 26214, 13932, 6120, 4080, 29070, 14748, 43690, 61680, 23130, 13260, 15420, 21930, 38550, 42330, 29646, 5064, 12876, 15324, 27030, 49980, 39270, 1632, 626, 1252, 20032, 10016, 51510, 37740, 14790, 25500, 37686, 40134, 33150, 59160, 52464, 4044, 30532, 60962];
const P3 = [2858963024, 1784303680, 1515864576, 1414570152, 2779054080, 2694860880, 1431675040, 1515868240, 2857697280, 2857719040, 2863289600, 2425393296, 2492765332, 2762253476, 2846200912, 705315408, 2777960512, 172118100, 2779096320, 1436590240, 2829603924, 1785348160, 2762231808, 437912832, 5285028, 2862977168, 342452500, 1768494080, 2693105056, 2860651540, 1352967248, 1784283648, 2846195712, 1351655592, 2829094992, 606348324, 11162880, 613566756, 608801316, 1352993360, 1342874960, 2863285316, 1717960704, 2778768800, 1352683680, 1764256040, 1152035396, 1717986816, 2856600644, 1420317864, 2508232064, 2526451200, 2824098984, 2157286784, 2853442580, 2526412800, 2863272980, 2689618080, 2695210400, 2516582400, 1082146944, 2846402984, 2863311428, 709513812];
const A2 = [15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 2, 8, 2, 2, 8, 8, 15, 2, 8, 2, 2, 8, 8, 2, 2, 15, 15, 6, 8, 2, 8, 15, 15, 2, 8, 2, 2, 2, 15, 15, 6, 6, 2, 6, 8, 15, 15, 2, 2, 15, 15, 15, 15, 15, 2, 2, 15];
const A32 = [3, 3, 15, 15, 8, 3, 15, 15, 8, 8, 6, 6, 6, 5, 3, 3, 3, 3, 8, 15, 3, 3, 6, 10, 5, 8, 8, 6, 8, 5, 15, 15, 8, 15, 3, 5, 6, 10, 8, 15, 15, 3, 15, 5, 15, 15, 15, 15, 3, 15, 5, 5, 5, 8, 5, 10, 5, 10, 8, 13, 15, 12, 3, 3];
const A33 = [15, 8, 8, 3, 15, 15, 3, 8, 15, 15, 15, 15, 15, 15, 15, 8, 15, 8, 15, 3, 15, 8, 15, 8, 3, 15, 6, 10, 15, 15, 10, 8, 15, 3, 15, 10, 10, 8, 9, 10, 6, 15, 8, 15, 3, 6, 6, 8, 15, 3, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 3, 15, 15, 8];
const W = { 2: [0, 21, 43, 64], 3: [0, 9, 18, 27, 37, 46, 55, 64], 4: [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64] };
// for each mode: lines, bits of the pattern's number, bits a colour, bits of alpha, a last bit for each end (2) or each line (1), bits a weight
const MODES = { 1: [2, 6, 6, 0, 1, 3], 2: [3, 6, 5, 0, 0, 2], 3: [2, 6, 7, 0, 2, 2], 5: [1, 0, 7, 8, 0, 2], 6: [1, 0, 7, 7, 2, 4], 7: [2, 6, 5, 5, 2, 2] };

/** BC7 blocks (sixteen bytes each, `bw` by `bh` of them) → pixels, four bytes each, top row first. → also `.modes`: how many blocks of each mode there were. */
export function pixelsBC7(blocks, bw, bh) {
  const px = new Uint8Array(bw * 4 * bh * 4 * 4), modes = {};
  for (let blk = 0; blk < bw * bh; blk++) {
    const d = blocks.subarray(blk * 16, blk * 16 + 16);
    let p = 0;
    const get = (n) => { let v = 0; for (let k = 0; k < n; k++, p++) v |= ((d[p >> 3] >> (p & 7)) & 1) << k; return v; };
    let mode = 0; while (mode < 8 && !get(1)) mode++;
    const M = MODES[mode]; if (!M) throw new Error(`fixture: a BC7 block of mode ${mode}, which this reader does not read`);
    modes[mode] = (modes[mode] || 0) + 1;
    const [lines, pbits, cbits, abits, last, ibits] = M, part = get(pbits), turn = mode === 5 ? get(2) : 0, ends = [];
    for (let i = 0; i < lines * 2; i++) ends.push([0, 0, 0, 255]);
    for (let c = 0; c < 3; c++) for (const e of ends) e[c] = get(cbits);
    if (abits) for (const e of ends) e[3] = get(abits);
    const wide = (v, n) => (n >= 8 ? v : (v << (8 - n)) | (v >> (2 * n - 8)));
    if (last === 2) for (const e of ends) { const b = get(1); for (let c = 0; c < (abits ? 4 : 3); c++) e[c] = wide((e[c] << 1) | b, cbits + 1); }
    else if (last === 1) for (let s = 0; s < lines; s++) { const b = get(1); for (const e of [ends[s * 2], ends[s * 2 + 1]]) for (let c = 0; c < 3; c++) e[c] = wide((e[c] << 1) | b, cbits + 1); }
    else for (const e of ends) { for (let c = 0; c < 3; c++) e[c] = wide(e[c], cbits); if (abits) e[3] = wide(e[3], abits); }
    const lineOf = (i) => (lines === 1 ? 0 : lines === 2 ? (P2[part] >> i) & 1 : (P3[part] >>> (i * 2)) & 3), anchors = lines === 1 ? [0] : lines === 2 ? [0, A2[part]] : [0, A32[part], A33[part]];
    for (const a of anchors) if (lineOf(a) !== anchors.indexOf(a)) throw new Error(`fixture: the standard's tables do not agree with themselves at pattern ${part}`);
    const read = () => Array.from({ length: 16 }, (_, i) => get(ibits - (anchors.includes(i) ? 1 : 0))), first = read(), second = mode === 5 ? read() : first;
    if (p !== 128) throw new Error(`fixture: a block of mode ${mode} read to bit ${p}, not 128`);
    for (let i = 0; i < 16; i++) {
      const s = lineOf(i), lo = ends[s * 2], hi = ends[s * 2 + 1], mix = (c, w) => ((64 - w) * lo[c] + w * hi[c] + 32) >> 6, c = [0, 1, 2].map((k) => mix(k, W[ibits][first[i]]));
      c.push(mode === 5 ? mix(3, W[ibits][second[i]]) : abits ? mix(3, W[ibits][first[i]]) : 255);
      if (turn) { const x = c[3]; c[3] = c[turn - 1]; c[turn - 1] = x; }
      px.set(c, ((((blk / bw) | 0) * 4 + (i >> 2)) * bw * 4 + (blk % bw) * 4 + (i & 3)) * 4);
    }
  }
  px.modes = modes;
  return px;
}
/** How far two pictures of four bytes a pixel are apart: { worst, psnr } (decibels over every byte; Infinity where they are the same). */
export function apart(a, b) { let worst = 0, sum = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > worst) worst = d; sum += d * d; } return { worst, psnr: sum ? 10 * Math.log10((255 * 255 * a.length) / sum) : Infinity }; }
