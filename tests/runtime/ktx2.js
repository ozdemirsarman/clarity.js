/**
 * KTX2 (packages/clarity-gl/src/ktx2.js): the side that needs no GPU. Every file read here is
 * made here (tests/runtime/ktx2-fixture.js), its levels squeezed by Node's own Zstandard and
 * zlib: the header, the keys and the levels come out as they went in, a picture is given to a
 * Texture as the GPU takes it, and what is not read is refused by its name. That such a
 * Texture is drawn rightly is tested on a real GPU: tests/e2e/ktx2-bench.js.
 */

import zlib from 'node:zlib';
import { assert, assertEqual, withNodeZstd } from './harness.js';
import { glForTests } from './scene.js';
import { makeKTX2, fourSquares, fourSquaresBC1, fourSquaresETC2, fourSquaresUASTC, solidUASTC } from './ktx2-fixture.js';
import { decodeUASTC } from '../../packages/clarity-gl/src/basis.js';
import { BLOCKS } from './uastc-vectors.js';
import { encodeETC1S, pixelsETC1S, pixelsETC1, globalETC1S } from './etc1s-fixture.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const same = (a, b) => a.length === b.length && Array.from(a).every((v, i) => v === b[i]);
const zstd = (b) => new Uint8Array(zlib.zstdCompressSync(b)), deflate = (b) => new Uint8Array(zlib.deflateSync(b));
const refused = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
// smaller copies of a picture of four bytes a pixel: each pixel the top left of the four it stands for
const smaller = (px, size) => { const out = [px]; for (let s = size; s > 1; s >>= 1) { const from = out[out.length - 1], half = s >> 1, to = new Uint8Array(half * half * 4); for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) to.set(from.subarray((y * 2 * s + x * 2) * 4, (y * 2 * s + x * 2) * 4 + 4), (y * half + x) * 4); out.push(to); } return out; };

t('KX1: parseKTX2 and readKTX2: the header, the keys and every level come out as they went in, stored plain, squeezed with Zstandard or with zlib; what is not a KTX2, or is cut short, is refused', withNodeZstd(async () => {
  const { G } = await glForTests(), levels = smaller(fourSquares(8), 8);
  for (const [scheme, squeeze, name] of [[0, (b) => b, 'none'], [2, zstd, 'zstd'], [3, deflate, 'zlib']]) {
    const bytes = makeKTX2({ vkFormat: 43, width: 8, height: 8, levels, scheme, squeeze, keys: { KTXorientation: 'rd', KTXwriter: 'a test', mine: Uint8Array.of(1, 0, 2) } }), head = G.parseKTX2(bytes);
    assertEqual(`${head.width}×${head.height} ${head.format} ${head.kind} ${head.srgb} ${head.supercompression} ${head.levelCount} ${head.faces} ${head.layers} ${head.depth} ${head.basis}`, `8×8 RGBA8 sRGB plain true ${name} 4 1 0 0 null`, 'the header');
    assertEqual(JSON.stringify([head.orientation, head.keys.KTXwriter, Array.from(head.keys.mine)]), '["rd","a test",[1,0,2]]', 'the keys: texts as texts, the rest as bytes');
    assertEqual(head.levels.map((l) => `${l.width}:${l.size}`).join(), '8:256,4:64,2:16,1:4', 'the levels, the largest first');
    assert(head.levels[0].offset > head.levels[3].offset && (scheme !== 0 || head.levels.every((l) => l.offset % 4 === 0 && l.length === l.size)), 'stored the smallest first, each where it may begin');
    const file = await G.readKTX2(bytes);
    assert(file.data.length === 4 && file.data.every((d, i) => same(d, levels[i])), `${name}: every level opens to the bytes that went in`);
    assert(same((await G.readKTX2(bytes.buffer)).data[0], levels[0]), 'given as a buffer');
  }
  // what the header says of other kinds, by name
  const of = (o) => G.parseKTX2(makeKTX2({ width: 8, height: 8, levels: [new Uint8Array(32)], ...o }));
  assertEqual([of({ vkFormat: 131 }), of({ vkFormat: 138 }), of({ vkFormat: 147 }), of({ vkFormat: 152 }), of({ vkFormat: 9 }), of({ vkFormat: 97 })].map((h) => `${h.format}/${h.kind}/${h.srgb}`).join(' '), 'BC1/bc1/false BC3 sRGB/bc3/true ETC2 RGB/etc2/false ETC2 RGBA sRGB/etc2a/true R8/plain/false RGBA16F/plain/false');
  assertEqual([of({ vkFormat: 0, model: 163, scheme: 1, transfer: 2 }), of({ vkFormat: 0, model: 166, scheme: 2, squeeze: zstd }), of({ vkFormat: 145 }), of({ vkFormat: 157 }), of({ vkFormat: 999 })].map((h) => `${h.format}/${h.kind}/${h.basis}/${h.supercompression}/${h.srgb}`).join(' '), 'ETC1S/null/etc1s/basislz/true UASTC/null/uastc/zstd/false BC7/bc7/null/none/false ASTC 4 × 4/astc4/null/none/false format 999/null/null/none/false');
  assertEqual([146, 158, 143, 159, 166, 172, 184].map((vkFormat) => { const h = of({ vkFormat }); return `${h.format}/${h.kind}/${h.srgb}`; }).join(' '), 'BC7 sRGB/bc7/true ASTC 4 × 4 sRGB/astc4/true BC6H/bc6h/false ASTC 5 × 4/astc5x4/false ASTC 6 × 6 sRGB/astc6x6/true ASTC 8 × 8 sRGB/astc8x8/true ASTC 12 × 12 sRGB/astc12x12/true', 'BC7, BC6H and ASTC in blocks of every size are kinds a GPU is given as they are, each named with its size');
  assertEqual([139, 141, 122, 123, 140, 142, 144, 135, 153].map((vkFormat) => { const h = of({ vkFormat }); return `${h.format}/${h.kind}`; }).join(' '), 'BC4/bc4 BC5/bc5 R11G11B10 floats/plain RGB9E5 floats/plain signed BC4/null signed BC5/null signed BC6H/null BC2/null EAC/null', 'one number and two, floats packed three to a word; what is not read, by name');
  assertEqual(of({ vkFormat: 37 }).orientation + of({ vkFormat: 37, flags: 1 }).premultiplied, 'rdtrue', 'no orientation written: right and down; alpha multiplied in is said');
  const whole = makeKTX2({ vkFormat: 43, width: 8, height: 8, levels });
  assert(/not a KTX2 file/.test(await refused(() => G.parseKTX2(new Uint8Array(200)))) && /not a KTX2 file/.test(await refused(() => G.parseKTX2(whole.subarray(0, 60)))), 'not a KTX2');
  assert(/cut short: level 0 runs to byte/.test(await refused(() => G.parseKTX2(whole.subarray(0, whole.length - 10)))), 'cut short: ' + await refused(() => G.parseKTX2(whole.subarray(0, whole.length - 10))));
  const lying = makeKTX2({ vkFormat: 43, width: 8, height: 8, levels: [levels[0]], scheme: 2, squeeze: () => zstd(levels[1]) });
  assert(/opens to 64 bytes where the file says 256/.test(await refused(() => G.readKTX2(lying))), 'a level that opens to another size than the file says');
}));

t('KX2: loadKTX2 gives a Texture as the GPU takes it: colours and numbers, three bytes a pixel made four, blue-first turned red-first, one and two bytes kept, floats, a picture stored bottom row first turned the right way up, packed kinds with their smaller copies where the GPU reads them; and what is not read is refused by its name', withNodeZstd(async () => {
  const { G } = await glForTests(), px = fourSquares(8), levels = smaller(px, 8);
  const colours = await G.loadKTX2(makeKTX2({ vkFormat: 43, width: 8, height: 8, levels, scheme: 2, squeeze: zstd }));
  assert(colours instanceof G.Texture && colours.format === 'srgb8' && colours.width === 8 && colours.mipmap && colours.wrap === 'repeat' && same(colours.data, px), 'RGBA8 sRGB, squeezed: a picture of colours, its bytes as they were');
  const numbers = await G.loadKTX2(makeKTX2({ vkFormat: 37, width: 8, height: 8, levels: [px], levelCount: 1 }), { filter: 'nearest', wrap: 'clamp' });
  assert(numbers.format === 'rgba8' && !numbers.mipmap && numbers.filter === 'nearest' && numbers.wrap === 'clamp', 'RGBA8, one level and no more meant: numbers, no smaller copies');
  assert((await G.loadKTX2(makeKTX2({ vkFormat: 37, width: 8, height: 8, levels: [px] }), { srgb: true })).format === 'srgb8', 'told to hold colours whatever the file says');
  // three bytes a pixel, and blue first
  const rgb = new Uint8Array(8 * 8 * 3), bgra = new Uint8Array(px.length);
  for (let i = 0; i < 64; i++) { rgb.set(px.subarray(i * 4, i * 4 + 3), i * 3); bgra.set([px[i * 4 + 2], px[i * 4 + 1], px[i * 4], px[i * 4 + 3]], i * 4); }
  assert(same((await G.loadKTX2(makeKTX2({ vkFormat: 29, width: 8, height: 8, levels: [rgb], align: 12 }))).data, px), 'RGB8: a fourth byte, all there, is added');
  assert(same((await G.loadKTX2(makeKTX2({ vkFormat: 50, width: 8, height: 8, levels: [bgra] }))).data, px), 'BGRA8: turned red first');
  // one and two bytes; floats
  const grey = Uint8Array.from({ length: 16 }, (_, i) => i * 17), one = await G.loadKTX2(makeKTX2({ vkFormat: 9, width: 4, height: 4, levels: [grey], scheme: 3, squeeze: deflate }));
  assert(one.format === 'r8' && same(one.data, grey), 'R8: kept as one byte a pixel');
  const two = await G.loadKTX2(makeKTX2({ vkFormat: 16, width: 4, height: 2, levels: [grey] }));
  assert(two.format === 'rg8' && same(two.data, grey) && two.height === 2, 'RG8: kept as two');
  const shown = await G.loadKTX2(makeKTX2({ vkFormat: 15, width: 4, height: 4, levels: [grey] }));
  assert(shown.format === 'srgb8' && same(shown.data.subarray(4, 8), [17, 0, 0, 255]), 'R8 as a colour: red alone, of four bytes');
  const halves = new Uint16Array([0x3c00, 0, 0x4000, 0x3c00, 0x3800, 0x3800, 0x3800, 0x3c00]), floats = new Float32Array([1, 2, 3, 1, 0.5, 0.25, 0.125, 1]);
  const h16 = await G.loadKTX2(makeKTX2({ vkFormat: 97, width: 2, height: 1, levels: [new Uint8Array(halves.buffer)], align: 8 })), f32 = await G.loadKTX2(makeKTX2({ vkFormat: 109, width: 2, height: 1, levels: [new Uint8Array(floats.buffer)], scheme: 2, squeeze: zstd }));
  assert(h16.format === 'rgba16f' && h16.data instanceof Uint16Array && same(h16.data, halves) && !h16.mipmap && f32.format === 'rgba32f' && same(f32.data, floats) && f32.filter === 'nearest', 'floats of sixteen and of thirty-two bits, as the GPU takes them');
  // bottom row first
  const upside = new Uint8Array(px.length); for (let y = 0; y < 8; y++) upside.set(px.subarray((7 - y) * 32, (8 - y) * 32), y * 32);
  const turned = await G.loadKTX2(makeKTX2({ vkFormat: 43, width: 8, height: 8, levels: [upside], keys: { KTXorientation: 'ru' } }));
  assert(same(turned.data, px) && turned.orientation === 'rd', 'stored bottom row first: turned the right way up');
  // packed kinds: where the GPU reads them
  const bc = makeKTX2({ vkFormat: 132, width: 8, height: 8, levels: fourSquaresBC1(), scheme: 2, squeeze: zstd, align: 8 }), etc = makeKTX2({ vkFormat: 147, width: 8, height: 8, levels: fourSquaresETC2(), align: 8 });
  const desktop = { compressed: { bc: true, etc: false } }, phone = { compressed: { bc: false, etc: true } };
  const packed = await G.loadKTX2(bc, { renderer: desktop });
  assert(packed.format === 'bc1' && packed.srgb && packed.mipmap && packed.data.length === 4 && same(packed.data[0], fourSquaresBC1()[0]) && packed.data[3].length === 8, 'BC1 on a GPU that reads it: handed over as it is, with its smaller copies');
  const stone = await G.loadKTX2(etc, { renderer: phone });
  assert(stone.format === 'etc2' && !stone.srgb && stone.data.length === 4, 'ETC2 on a GPU that reads it');
  assert(/holds a BC1 sRGB picture, and this GPU does not read BC pictures/.test(await refused(() => G.loadKTX2(bc, { renderer: phone }))) && /does not read ETC2 pictures/.test(await refused(() => G.loadKTX2(etc, { renderer: desktop }))), 'and refused, by name, on one that does not: ' + await refused(() => G.loadKTX2(bc, { renderer: phone })));
  // BC7 and ASTC in blocks of 4 × 4: handed over as they are too, where the GPU reads them (the blocks here are the four squares, as the package's own writers make them)
  {
    const squares = fourSquaresUASTC(), grey = solidUASTC(128, 128, 128), levelsOf = (to) => [to(squares, 8, 8), to(grey, 4, 4), to(grey, 2, 2), to(grey, 1, 1)];
    const b7 = levelsOf(G.bc7UASTC), as = levelsOf(G.packUASTC), tower = { compressed: { bc: true, etc: false, astc: false, bc7: true } }, tablet = { compressed: { bc: false, etc: true, astc: true, bc7: false } };
    const f7 = makeKTX2({ vkFormat: 146, width: 8, height: 8, levels: b7, align: 16 }), fa = makeKTX2({ vkFormat: 157, width: 8, height: 8, levels: as, scheme: 2, squeeze: zstd, align: 16 });
    const t7 = await G.loadKTX2(f7, { renderer: tower }), ta = await G.loadKTX2(fa, { renderer: tablet });
    assert(t7.format === 'bc7' && t7.srgb && t7.mipmap && t7.data.length === 4 && t7.data.every((level, i) => same(level, b7[i])), 'BC7 on a GPU that reads it: handed over as it is, with its smaller copies');
    assert(ta.format === 'astc4' && !ta.srgb && ta.mipmap && ta.data.length === 4 && ta.data.every((level, i) => same(level, as[i])), 'ASTC in blocks of 4 × 4, squeezed, on a GPU that reads it: the same');
    const no7 = await refused(() => G.loadKTX2(f7, { renderer: tablet })), noA = await refused(() => G.loadKTX2(fa, { renderer: tower }));
    assert(/holds a BC7 sRGB picture, and this GPU does not read BC7 pictures/.test(no7) && /holds an ASTC 4 × 4 picture, and this GPU does not read ASTC pictures/.test(noA) && /a UASTC picture is read on every GPU/.test(noA), 'and refused, by name, on one that does not: ' + no7 + ' | ' + noA);
    const short = await refused(() => G.loadKTX2(makeKTX2({ vkFormat: 146, width: 8, height: 8, levels: [b7[0].subarray(0, 48)], levelCount: 1 }), { renderer: tower }));
    assert(/its level 0 has 48 bytes where 4 blocks of 16 need 64/.test(short), 'a level that does not hold its blocks is refused before the GPU is given it: ' + short);
  }
  // not read: said by name
  const no = async (o) => refused(() => G.loadKTX2(makeKTX2({ width: 8, height: 8, levels: [new Uint8Array(64)], ...o })));
  // ETC1S: opened to plain pixels by the package's own decoder; its books are what all levels share
  const ebw = 5, ebh = 3, ends = Array.from({ length: 12 }, (_, i) => [(i * 7) % 32, (i * 13) % 32, (i * 5) % 32, i % 8]), pats = Array.from({ length: 9 }, (_, i) => Array.from({ length: 16 }, (_, k) => (i + k * (i + 1)) % 4));
  const colourSlice = { e: Array.from({ length: 15 }, (_, i) => (i * 5) % 12), s: Array.from({ length: 15 }, (_, i) => (i * 2) % 9) }, secondSlice = { e: Array.from({ length: 15 }, (_, i) => (i * 7 + 3) % 12), s: Array.from({ length: 15 }, (_, i) => (i + 4) % 9) };
  const enc = encodeETC1S({ endpoints: ends, selectors: pats, slices: [colourSlice, secondSlice], bw: ebw, bh: ebh, kept: 4 }), both = new Uint8Array(enc.slices[0].length + enc.slices[1].length); both.set(enc.slices[0]); both.set(enc.slices[1], enc.slices[0].length);
  const wantColour = pixelsETC1S({ endpoints: ends, selectors: pats, slice: colourSlice, bw: ebw, bh: ebh }), wantSecond = pixelsETC1S({ endpoints: ends, selectors: pats, slice: secondSlice, bw: ebw, bh: ebh });
  const smallFile = (o) => makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, width: 20, height: 12, levelCount: 0, ...o });
  const e1 = await G.loadKTX2(smallFile({ sample: 0, levels: [enc.slices[0]], global: globalETC1S(enc.books, [{ colour: enc.slices[0].length }]) }));
  assert(e1.format === 'srgb8' && e1.width === 20 && e1.height === 12 && e1.mipmap && Array.from({ length: 240 }, (_, i) => i).every((i) => e1.data[i * 4] === wantColour[i * 3] && e1.data[i * 4 + 1] === wantColour[i * 3 + 1] && e1.data[i * 4 + 2] === wantColour[i * 3 + 2] && e1.data[i * 4 + 3] === 255), 'ETC1S: the pixels its books and its slice give, as colours');
  const twoSlices = { levels: [both], global: globalETC1S(enc.books, [{ colour: enc.slices[0].length, second: enc.slices[1].length }]) };
  const e2 = await G.loadKTX2(smallFile({ sample: [0, 15], ...twoSlices })), e3 = await G.loadKTX2(smallFile({ sample: [3, 4], transfer: 1, ...twoSlices }));
  assertEqual(G.parseKTX2(smallFile({ sample: [0, 15], ...twoSlices })).channels + ' ' + G.parseKTX2(smallFile({ sample: [3, 4], ...twoSlices })).channels + ' ' + G.parseKTX2(smallFile({ sample: [3, 15], ...twoSlices })).channels, 'rgba rg rrra');
  assert(Array.from({ length: 240 }, (_, i) => i).every((i) => e2.data[i * 4] === wantColour[i * 3] && e2.data[i * 4 + 3] === wantSecond[i * 3 + 1]), 'ETC1S with a second slice: its green is the picture\'s alpha');
  assert(e3.format === 'rgba8' && Array.from({ length: 240 }, (_, i) => i).every((i) => e3.data[i * 4] === wantColour[i * 3] && e3.data[i * 4 + 1] === wantSecond[i * 3 + 1] && e3.data[i * 4 + 2] === 0 && e3.data[i * 4 + 3] === 255), 'ETC1S holding two numbers: the first slice\'s red and the second\'s green');
  assert(/texture video/.test(await refused(() => G.loadKTX2(smallFile({ sample: 0, levels: [enc.slices[0]], global: globalETC1S(enc.books, [{ colour: enc.slices[0].length, flags: 2 }]) })))), 'texture video is refused by name');
  assert(/an ETC1S picture without its books/.test(await no({ vkFormat: 0, model: 163, scheme: 1 })) && /books are cut short/.test(await refused(() => G.loadKTX2(smallFile({ sample: 0, levels: [enc.slices[0]], global: globalETC1S(enc.books, [{ colour: enc.slices[0].length }]).subarray(0, 60) })))), 'an ETC1S file without its books, or with books cut short');
  assert(/slices are cut short/.test(await refused(() => G.loadKTX2(smallFile({ sample: 0, levels: [enc.slices[0]], global: globalETC1S(enc.books, [{ colour: enc.slices[0].length + 9 }]) })))), 'a slice said to be longer than its level');
  // ETC1S kept packed: colours alone, with its levels in the file, on a GPU that reads ETC2: every level as ETC1 blocks
  {
    const sizes = [[20, 12], [10, 6], [5, 3], [2, 1], [1, 1]], blocksOf = ([w, h]) => [(w + 3) >> 2, (h + 3) >> 2];
    const slicesIn = sizes.map((size, i) => { const [w2, h2] = blocksOf(size); return { bw: w2, bh: h2, e: Array.from({ length: w2 * h2 }, (_, k) => (k * 5 + i) % 12), s: Array.from({ length: w2 * h2 }, (_, k) => (k * 2 + i) % 9) }; });
    const many = encodeETC1S({ endpoints: ends, selectors: pats, slices: slicesIn, bw: 5, bh: 3, kept: 4 });
    const withLevels = (o) => makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, width: 20, height: 12, sample: 0, levels: many.slices, global: globalETC1S(many.books, many.slices.map((sl) => ({ colour: sl.length }))), ...o });
    const kept = await G.openKTX2(withLevels({}), { renderer: phone });
    assert(kept.packed && kept.format === 'etc2' && kept.srgb && kept.mipmap && kept.data.length === 5, 'ETC1S with its levels, on a GPU that reads ETC2: kept packed, every level: ' + JSON.stringify({ ...kept, data: kept.data.length }));
    kept.data.forEach((blocks, i) => { const [w2, h2] = blocksOf(sizes[i]), got = pixelsETC1(blocks, w2, h2), want = pixelsETC1S({ endpoints: ends, selectors: pats, slice: slicesIn[i], bw: w2, bh: h2 }); assert(blocks.length === w2 * h2 * 8 && got.every((v, k) => v === want[k]), `level ${i} (${sizes[i].join(' × ')}): its blocks are, by the ETC1 standard, the pixels its entries say`); });
    const texture = await G.loadKTX2(withLevels({}), { renderer: phone });
    assert(texture.format === 'etc2' && texture.mipmap && texture.width === 20 && texture.height === 12, 'and as a Texture');
    // a GPU that reads BC and not ETC2 (a desktop card): the nearest BC1 blocks, every level; one that reads both is given ETC1, which is exact
    const near = await G.openKTX2(withLevels({}), { renderer: desktop }), { decode: pixelsOf } = await import('./assets.js');
    assert(near.packed && near.format === 'bc1' && near.srgb && near.mipmap && near.data.length === 5, 'ETC1S with its levels, on a GPU that reads BC and not ETC2: kept packed as BC1, every level: ' + JSON.stringify({ ...near, data: near.data.length }));
    near.data.forEach((blocks, i) => { const [w2, h2] = blocksOf(sizes[i]), got = pixelsOf(blocks, w2 * 4, h2 * 4, 'bc1'), want = pixelsETC1S({ endpoints: ends, selectors: pats, slice: slicesIn[i], bw: w2, bh: h2 }); let worst = 0; for (let k = 0; k < w2 * h2 * 16; k++) for (let c = 0; c < 3; c++) worst = Math.max(worst, Math.abs(got[k * 4 + c] - want[k * 3 + c])); assert(blocks.length === w2 * h2 * 8 && worst <= 70, `level ${i}: its blocks are, by BC1's layout, near the pixels its entries say: the worst byte ${worst} of 255 off`); });
    const none = { compressed: { bc: false, etc: false } }, both = { compressed: { bc: true, etc: true } };
    const open = async (o, options) => { const k = await G.openKTX2(withLevels(o), options); return `${k.format}${k.packed ? ' packed' : ''}`; };
    assertEqual([await open({}, { renderer: both }), await open({}, { renderer: desktop, pixels: true })].join(', '), 'etc2 packed, srgb8', 'ETC1, which is exact, before BC1; and pixels where they are asked for');
    assertEqual([await open({}, { renderer: none }), await open({}, { renderer: phone, pixels: true }), await open({}, {}), await open({ levelCount: 0, levels: [many.slices[0]], global: globalETC1S(many.books, [{ colour: many.slices[0].length }]) }, { renderer: phone }), await open({ keys: { KTXorientation: 'ru' } }, { renderer: phone }), await open({ transfer: 1 }, { renderer: phone })].join(', '),
      'srgb8, srgb8, srgb8, srgb8, srgb8, etc2 packed', 'opened instead: where the GPU reads neither ETC2 nor BC, where pixels are asked for, with no renderer to ask, where the smaller copies are to be made, and where it is stored bottom row first; numbers, not colours, are kept packed too');
    const both2 = new Uint8Array(enc.slices[0].length + enc.slices[1].length); both2.set(enc.slices[0]); both2.set(enc.slices[1], enc.slices[0].length);
    const alpha = await G.openKTX2(makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, width: 20, height: 12, sample: [0, 15], levels: [both2], global: globalETC1S(enc.books, [{ colour: enc.slices[0].length, second: enc.slices[1].length }]) }), { renderer: phone });
    // one with alpha is kept packed too, in blocks of sixteen bytes: ETC2's where the GPU reads ETC2 (the colours exact, the alpha near), BC3's where it reads BC; two numbers are opened
    const alphaFile = (o) => makeKTX2({ vkFormat: 0, model: 163, scheme: 1, transfer: 2, width: 20, height: 12, sample: [0, 15], levels: [both2], global: globalETC1S(enc.books, [{ colour: enc.slices[0].length, second: enc.slices[1].length }]), ...o });
    const opened = await G.openKTX2(alphaFile({}), { renderer: phone, pixels: true }), three = await G.openKTX2(alphaFile({}), { renderer: desktop });
    assert(alpha.packed && alpha.format === 'etc2a' && alpha.data.length === 1 && alpha.data[0].length === 5 * 3 * 16 && !opened.packed && opened.format === 'srgb8', 'ETC1S with alpha on a GPU that reads ETC2: kept packed in blocks of sixteen bytes; opened where pixels are asked for: ' + alpha.format + ', ' + opened.format);
    const seenE = pixelsOf(alpha.data[0], 20, 12, 'etc2a'), seenB = pixelsOf(three.data[0], 20, 12, 'bc3'), worstOf = (a, b, chans) => { let w = 0; for (let i = 0; i < 20 * 12; i++) for (const c of chans) w = Math.max(w, Math.abs(a[i * 4 + c] - b[i * 4 + c])); return w; };
    assert(worstOf(seenE, opened.data, [0, 1, 2]) === 0 && worstOf(seenE, opened.data, [3]) <= 6, `its colours are the opened picture's exactly, its alpha within 6 of 255: ${worstOf(seenE, opened.data, [0, 1, 2])}, ${worstOf(seenE, opened.data, [3])}`);
    assert(three.packed && three.format === 'bc3' && three.data[0].length === 5 * 3 * 16 && worstOf(seenB, opened.data, [3]) <= 14 && worstOf(seenB, opened.data, [0, 1, 2]) <= 70, `and on a GPU that reads BC and not ETC2: BC3, near: colours ${worstOf(seenB, opened.data, [0, 1, 2])} of 255 off at worst, alpha ${worstOf(seenB, opened.data, [3])}`);
    const pair = await G.openKTX2(alphaFile({ sample: [3, 4] }), { renderer: phone });
    assert(!pair.packed && pair.format === 'srgb8', 'a picture of two numbers is opened still: ' + pair.format + (pair.packed ? ' packed' : ''));
  }
  // UASTC kept packed: with its levels in the file, on a GPU that reads ASTC: every level as ASTC blocks
  {
    const tablet = { compressed: { bc: false, etc: false, astc: true } }, { pixelsASTC } = await import('./astc-fixture.js');
    const big = Uint8Array.from(BLOCKS.flat()), levelsIn = [big, big.subarray(0, 16 * 16), big.subarray(0, 4 * 16), big.subarray(16, 32), big.subarray(32, 48), big.subarray(48, 64)];
    const file = (o) => makeKTX2({ vkFormat: 0, model: 166, transfer: 2, sample: 3, width: 32, height: 32, levels: levelsIn, scheme: 2, squeeze: (b) => new Uint8Array(zlib.zstdCompressSync(b)), ...o });
    const kept = await G.openKTX2(file({}), { renderer: tablet });
    assert(kept.packed && kept.format === 'astc4' && kept.srgb && kept.mipmap && kept.data.length === 6, 'UASTC with its levels, on a GPU that reads ASTC: kept packed, every level: ' + JSON.stringify({ ...kept, data: kept.data.length }));
    kept.data.forEach((blocks, i) => { const side = Math.max(1, 32 >> i), b = (side + 3) >> 2, got = pixelsASTC(blocks, b, b), want = G.decodeUASTC(levelsIn[i], b * 4, b * 4); assert(blocks.length === b * b * 16 && got.every((v, k) => v === want[k]), `level ${i} (${side} × ${side}): its blocks are, by the ASTC standard, the pixels the opened level has`); });
    const texture = await G.loadKTX2(file({}), { renderer: tablet });
    assert(texture.format === 'astc4' && texture.mipmap && texture.width === 32, 'and as a Texture');
    const how = async (o, options) => { const k = await G.openKTX2(file(o), options); return `${k.format}${k.packed ? ' packed' : ''}`; };
    assertEqual([await how({}, { renderer: phone }), await how({}, { renderer: tablet, pixels: true }), await how({}, {}), await how({ levelCount: 0, levels: [big] }, { renderer: tablet }), await how({ keys: { KTXorientation: 'ru' } }, { renderer: tablet }), await how({ sample: 5 }, { renderer: tablet }), await how({ transfer: 1, sample: 0 }, { renderer: tablet })].join(', '),
      'srgb8, srgb8, srgb8, srgb8, srgb8, srgb8, astc4 packed', 'opened instead: where the GPU does not read ASTC, where pixels are asked for, with no renderer named, where the smaller copies are to be made, where it is stored bottom row first, and where a second number is kept in alpha; numbers are kept packed as colours are');
    assertEqual(JSON.stringify(G.textureSupport(tablet)), '{"bc":false,"etc":false,"astc":true}');
    // a GPU that reads BC7 and not ASTC (a desktop): the nearest BC7 blocks; one that reads both: ASTC, which is exact
    const tower = { compressed: { bc: true, etc: false, astc: false, bc7: true } }, { pixelsBC7, apart } = await import('./bc7-fixture.js');
    const near = await G.openKTX2(file({}), { renderer: tower });
    assert(near.packed && near.format === 'bc7' && near.srgb && near.data.length === 6 && near.data[0].length === big.length, 'UASTC on a GPU that reads BC7: kept packed as BC7, every level: ' + JSON.stringify({ ...near, data: near.data.length }));
    const off = apart(pixelsBC7(near.data[0], 8, 8), G.decodeUASTC(big, 32, 32));
    assert(off.worst <= 4, `its blocks are, by the BC7 standard, near the pixels the opened level has: the worst byte ${off.worst} of 255 off`);
    assertEqual([await how({}, { renderer: { compressed: { bc: true, etc: true, astc: true, bc7: true } } }), await how({ sample: 5 }, { renderer: tower }), await how({}, { renderer: tower, pixels: true }), await how({}, { renderer: desktop })].join(', '), 'astc4 packed, srgb8, srgb8, srgb8', 'ASTC before BC7 where both are read; opened where a second number is kept in alpha, where pixels are asked for, and on a GPU that reads neither');
    assert((await G.loadKTX2(file({}), { renderer: tower })).format === 'bc7', 'and as a Texture');
  }
  // UASTC: opened to plain pixels by the package's own decoder
  const blocks = new Uint8Array(6 * 16); [1, 3, 4, 7, 8, 9].forEach((b, i) => blocks.set(BLOCKS[b], i * 16));
  const plainPx = decodeUASTC(blocks, 12, 8), ua = await G.loadKTX2(makeKTX2({ vkFormat: 0, model: 166, transfer: 2, sample: 3, width: 12, height: 8, levels: [blocks], levelCount: 0, scheme: 2, squeeze: zstd, align: 16 }));
  assert(ua.format === 'srgb8' && ua.width === 12 && ua.height === 8 && ua.mipmap && same(ua.data, plainPx), 'UASTC, squeezed with Zstandard: the pixels its blocks decode to, as colours');
  assertEqual(G.parseKTX2(makeKTX2({ vkFormat: 0, model: 166, sample: 5, width: 8, height: 8, levels: [fourSquaresUASTC()] })).channels, 'rrrg');
  const pair = await G.loadKTX2(makeKTX2({ vkFormat: 0, model: 166, sample: 5, width: 4, height: 4, levels: [solidUASTC(200, 200, 200, 90)], levelCount: 1 }));
  assert(pair.format === 'rgba8' && !pair.mipmap && same(pair.data.subarray(0, 4), [200, 90, 0, 255]), 'UASTC holding two numbers (the second in alpha, as normals are kept): the second is moved to green: ' + Array.from(pair.data.subarray(0, 4)));
  const turnedUp = await G.loadKTX2(makeKTX2({ vkFormat: 0, model: 166, sample: 0, width: 12, height: 8, levels: [blocks], keys: { KTXorientation: 'ru' }, align: 16 }));
  assert(same(turnedUp.data.subarray(0, 48), plainPx.subarray(7 * 48, 8 * 48)) && same(turnedUp.data.subarray(7 * 48), plainPx.subarray(0, 48)), 'UASTC stored bottom row first: turned the right way up');
  const opened = await G.openKTX2(makeKTX2({ vkFormat: 9, width: 4, height: 4, levels: [grey] }), { rgba: true });
  assert(opened.format === 'rgba8' && !opened.packed && same(opened.data.subarray(4, 8), [17, 0, 0, 255]), 'openKTX2: what a Texture is made of; one byte a pixel made four when asked');
  assert(/holds a signed BC6H picture, which is not read/.test(await no({ vkFormat: 144 })) && /holds a BC2 picture, which is not read/.test(await no({ vkFormat: 135 })) && /holds a format 999 picture/.test(await no({ vkFormat: 999 })), 'signed BC6H, BC2, an unknown number: ' + await no({ vkFormat: 144 }));
  assert(/holds a cube map/.test(await no({ vkFormat: 37, faces: 6 })) && /a pile of pictures/.test(await no({ vkFormat: 37, layers: 3 })) && /three dimensions/.test(await no({ vkFormat: 37, depth: 4 })), 'a cube map, an array, a volume');
  assert(/has 64 bytes where 8 × 8 pixels of 4 need 256/.test(await no({ vkFormat: 37 })), 'a level too small for its picture: ' + await no({ vkFormat: 37 }));
  const asked = [], fetch = async (url) => { asked.push(url); return url.endsWith('wall.ktx2') ? { ok: true, arrayBuffer: async () => makeKTX2({ vkFormat: 43, width: 8, height: 8, levels: [px] }).buffer } : { ok: false, status: 404 }; };
  assert((await G.loadKTX2('/t/wall.ktx2', { fetch })).format === 'srgb8' && /loadKTX2: \/t\/none.ktx2: 404/.test(await refused(() => G.loadKTX2('/t/none.ktx2', { fetch }))) && asked.length === 2, 'from a URL; and one that is not there');
}));

t('KX6: one number and two, light brighter than white, and ASTC\'s other blocks: BC4 and BC5 are kept packed where the GPU reads them and opened to the bytes their blocks say where it does not; floats packed three to a word are opened to sixteen bits each; BC6H and ASTC in blocks of every size are given to a GPU that reads them, each level held to its own blocks, and refused by name on one that does not', async () => {
  const { G } = await glForTests();
  // a BC4 block: two ends and sixteen numbers of three bits. Ends 200 and 40 (the first the larger: six steps between them);
  // the pixels count 0, 1, 2 … 7, 0, 1 … along the rows
  const block = (a, b, at) => { const out = new Uint8Array(8); out[0] = a; out[1] = b; let bits = 0n; for (let k = 0; k < 16; k++) bits |= BigInt(at(k)) << BigInt(k * 3); for (let i = 0; i < 6; i++) out[2 + i] = Number((bits >> BigInt(i * 8)) & 255n); return out; };
  const steps = block(200, 40, (k) => k % 8), want8 = [200, 40, 177, 154, 131, 109, 86, 63];
  const one = await G.openKTX2(makeKTX2({ vkFormat: 139, width: 4, height: 4, levels: [steps], levelCount: 1 }));
  assertEqual(one.format + ' ' + one.packed + ' ' + Array.from(one.data).join(), 'r8 false ' + [...want8, ...want8].join(), 'BC4 with no GPU named: opened, the eight numbers between its ends as the standard counts them');
  // ends the other way round: four steps, then 0 and 255
  const six = await G.openKTX2(makeKTX2({ vkFormat: 139, width: 4, height: 4, levels: [block(40, 200, (k) => k % 8)], levelCount: 1 }));
  assertEqual(Array.from(six.data.subarray(0, 8)).join(), '40,200,72,104,136,168,0,255', 'the smaller end first: four numbers between them, then nothing and all');
  // BC5: two such blocks a block, the first for red and the second for green; a picture 8 × 4 stored bottom row first
  const flat = (v) => block(v, v, () => 0), two = new Uint8Array(32); two.set(steps, 0); two.set(flat(9), 8); two.set(flat(77), 16); two.set(steps, 24);
  const pair = await G.openKTX2(makeKTX2({ vkFormat: 141, width: 8, height: 4, levels: [two], levelCount: 1, keys: { KTXorientation: 'ru' } }), { renderer: { compressed: { bc: true, rgtc: false } } });
  assert(pair.format === 'rg8' && !pair.packed && pair.orientation === 'rd', 'BC5 on a GPU that does not read it: opened to two bytes a pixel, the right way up');
  assertEqual(Array.from(pair.data.subarray(0, 8)).join() + ' ' + Array.from(pair.data.subarray(8, 12)).join() + ' ' + Array.from(pair.data.subarray(48, 56)).join(), '131,9,109,9,86,9,63,9 77,131,77,109 200,9,40,9,177,9,154,9', 'red from the first half of each block and green from the second; the file\'s last row is the picture\'s first');
  const packed = await G.openKTX2(makeKTX2({ vkFormat: 141, width: 8, height: 4, levels: [two], levelCount: 1 }), { renderer: { compressed: { bc: true, rgtc: true } } });
  assert(packed.packed && packed.format === 'bc5' && packed.srgb === false && packed.data[0].length === 32, 'on a GPU that reads it: kept packed, as numbers');
  assertEqual((await G.openKTX2(makeKTX2({ vkFormat: 141, width: 8, height: 4, levels: [two], levelCount: 1 }), { renderer: { compressed: { rgtc: true } }, pixels: true })).format, 'rg8', 'and opened all the same when pixels are asked for');
  const tex = await G.loadKTX2(makeKTX2({ vkFormat: 139, width: 4, height: 4, levels: [steps], levelCount: 1 }), { renderer: { compressed: { rgtc: true } } });
  assert(tex instanceof G.Texture && tex.format === 'bc4', 'as a Texture');

  // floats packed three to a word. R11G11B10: 1, 0.5 and 2; then a number brighter than white, a very small one, and nothing
  const half = (h) => { const e = (h >> 10) & 31, f = h & 1023; return e === 0 ? f / 1024 * 2 ** -14 : (1 + f / 1024) * 2 ** (e - 15); };
  const r11 = (v) => { const e = Math.floor(Math.log2(v)); return ((e + 15) << 6) | Math.round((v / 2 ** e - 1) * 64); }, b10 = (v) => { const e = Math.floor(Math.log2(v)); return ((e + 15) << 5) | Math.round((v / 2 ** e - 1) * 32); };
  const words = new Uint32Array([r11(1) | (r11(0.5) << 11) | (b10(2) << 22), r11(1000) | (r11(0.015625) << 11) | (b10(6.5) << 22), 0, (1 | (3 << 11)) >>> 0]);
  const eleven = await G.openKTX2(makeKTX2({ vkFormat: 122, width: 2, height: 2, levels: [new Uint8Array(words.buffer)], levelCount: 1 }));
  assertEqual(eleven.format + ' ' + eleven.packed + ' ' + eleven.data.constructor.name + ' ' + eleven.data.length, 'rgba16f false Uint16Array 16');
  const got = Array.from(eleven.data).map(half);
  assert(got.slice(0, 4).join() === '1,0.5,2,1' && got.slice(4, 8).join() === '1000,0.015625,6.5,1' && got.slice(8, 12).join() === '0,0,0,1', 'R11G11B10: each number as it was written: ' + got.slice(0, 12));
  assert(Math.abs(got[12] - 2 ** -14 / 64) < 1e-9 && Math.abs(got[13] - 3 * 2 ** -14 / 64) < 1e-9, 'and the smallest it can say, below its smallest power of two: ' + got.slice(12, 14));
  // RGB9E5: nine bits each and one exponent for all three. 1, 0.5, 0.25 with the exponent that makes 256 a one; then 400, 3, 0
  const nine = (r, g, b, e) => ((r | (g << 9) | (b << 18) | ((e + 24) << 27)) >>> 0), shared = await G.openKTX2(makeKTX2({ vkFormat: 123, width: 2, height: 1, levels: [new Uint8Array(new Uint32Array([nine(256, 128, 64, -8), nine(400, 3, 0, 0)]).buffer)], levelCount: 1 }));
  assertEqual(Array.from(shared.data).map(half).join(), '1,0.5,0.25,1,400,3,0,1', 'RGB9E5: the three numbers times two to their shared exponent');

  // BC6H and ASTC's other blocks: given as they are to a GPU that reads them
  const tower = { compressed: { bc: true, bc7: true } }, tablet = { compressed: { astc: true } };
  const hdr = await G.openKTX2(makeKTX2({ vkFormat: 143, width: 8, height: 8, levels: [new Uint8Array(64), new Uint8Array(16)], levelCount: 2 }), { renderer: tower });
  assert(hdr.packed && hdr.format === 'bc6h' && hdr.srgb === false && hdr.mipmap && hdr.data.length === 2, 'BC6H on a desktop: kept packed, both levels');
  assert(/holds a BC6H picture, and this GPU does not read BC6H pictures/.test(await refused(() => G.openKTX2(makeKTX2({ vkFormat: 143, width: 8, height: 8, levels: [new Uint8Array(64)] }), { renderer: tablet }))), 'and refused by name on a GPU that does not read it');
  // 20 × 10 pixels in blocks of 6 × 6: four across and two down, sixteen bytes each; its next level 10 × 5: two and one
  const blocks66 = await G.openKTX2(makeKTX2({ vkFormat: 166, width: 20, height: 10, levels: [new Uint8Array(8 * 16), new Uint8Array(2 * 16)], levelCount: 2 }), { renderer: tablet });
  assert(blocks66.packed && blocks66.format === 'astc6x6' && blocks66.srgb === true && blocks66.data.length === 2, 'ASTC 6 × 6 on a phone: kept packed, as colours');
  assert(/level 0 has 96 bytes where 8 blocks of 16 need 128/.test(await refused(() => G.openKTX2(makeKTX2({ vkFormat: 166, width: 20, height: 10, levels: [new Uint8Array(96)] }), { renderer: tablet }))), 'a level is held to its own blocks, whatever their size');
  assertEqual((await G.openKTX2(makeKTX2({ vkFormat: 183, width: 24, height: 24, levels: [new Uint8Array(4 * 16)] }), { renderer: tablet })).format, 'astc12x12', 'twelve by twelve');
  assert(/holds an ASTC 5 × 4 picture, and this GPU does not read ASTC pictures/.test(await refused(() => G.openKTX2(makeKTX2({ vkFormat: 159, width: 8, height: 8, levels: [new Uint8Array(64)] }), { renderer: tower }))), 'ASTC on a desktop that does not read it: refused by name');
});
