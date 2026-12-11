/**
 * Zstandard, opened (packages/clarity-gl/src/zstd.js). Every stream opened here is made here
 * by Node's own Zstandard (node:zlib), which is the reference library: text, noise, runs,
 * long files of several blocks, far repeats, every strength from 1 to 22, with and without
 * the size and the checksum written. What comes out must be the bytes that went in. And what
 * is not Zstandard, is cut short or asks for a dictionary is refused in words.
 */

import zlib from 'node:zlib';
import { assert, assertEqual, withNodeZstd } from './harness.js';
import { unzstd } from '../../packages/clarity-gl/src/zstd.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const C = zlib.constants, squeeze = (bytes, level = 3, more = {}) => new Uint8Array(zlib.zstdCompressSync(bytes, { params: { [C.ZSTD_c_compressionLevel]: level, ...more } }));
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const said = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
// numbers that look like noise, the same every time
function noise(n, seed = 1) { const out = new Uint8Array(n); let x = seed >>> 0 || 1; for (let i = 0; i < n; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; out[i] = x & 255; } return out; }
// writing with words that come again, as real text does
function prose(n, seed = 7) {
  const words = 'the a of light and shade a surface throws back what reaches it mirror glint rough smooth colour picture texture level corner triangle face normal'.split(' '), r = noise(n, seed), out = [];
  for (let i = 0; out.length < n; i++) { for (const c of words[r[i % n] % words.length]) out.push(c.charCodeAt(0)); out.push(r[(i * 7 + 3) % n] % 9 ? 32 : 10); }
  return Uint8Array.from(out.slice(0, n));
}
// a picture's bytes: smooth slopes with a little grain, four to a pixel
function pixels(w, h) { const out = new Uint8Array(w * h * 4), g = noise(w * h, 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; out[i] = (x * 255 / w) | 0; out[i + 1] = (y * 255 / h) | 0; out[i + 2] = ((x + y) & 31) * 8 + (g[y * w + x] & 3); out[i + 3] = 255; } return out; }

t('ZS1: what Node\'s Zstandard squeezes, unzstd opens to the same bytes: nothing, one byte, text, noise, runs, a picture, several blocks, far repeats, at every strength', withNodeZstd(async () => {
  const far = new Uint8Array(420000); far.set(noise(200000, 5)); far.set(noise(20000, 9), 200000); far.set(far.subarray(0, 200000), 220000);
  const mixed = new Uint8Array(300000); mixed.set(prose(100000)); mixed.set(noise(60000, 11), 100000); mixed.set(pixels(128, 128), 180000);
  const kinds = { nothing: new Uint8Array(0), 'one byte': Uint8Array.of(42), 'a word': prose(11), text: prose(5000), 'long text': prose(400000), noise: noise(70000), 'a run': new Uint8Array(1 << 20).fill(7), 'two runs': Uint8Array.from({ length: 5000 }, (_, i) => (i < 2500 ? 1 : 2)), picture: pixels(256, 256), 'far repeats': far, mixed };
  let streams = 0, bytes = 0;
  for (const [name, data] of Object.entries(kinds)) for (const level of [1, 3, 9, 19, 22]) {
    if (level > 9 && data.length > 300000) continue;
    const packed = squeeze(data, level), opened = unzstd(packed);
    assert(same(opened, data), `${name} at strength ${level}: ${data.length} bytes went in, ${packed.length} squeezed, ${opened.length} came out, ${same(opened, data) ? 'the same' : 'not the same'}`);
    streams++; bytes += data.length;
  }
  assert(streams >= 45 && bytes > 8e6, `${streams} streams, ${bytes} bytes`);
  // text really is squeezed with trees and tables (not passed through), so those are what was tested
  assert(squeeze(prose(400000), 19).length < 100000 && squeeze(noise(70000)).length > 69000, 'text squeezes hard, noise not at all');
}));

t('ZS2: frames as they may be written: with a checksum, without the size (and with a size told from outside), one after another, a frame to skip between them; and bytes that cannot be opened are refused in words', withNodeZstd(async () => {
  const text = prose(30000), sum = squeeze(text, 5, { [C.ZSTD_c_checksumFlag]: 1 }), bare = squeeze(text, 5, { [C.ZSTD_c_contentSizeFlag]: 0 });
  assert(same(unzstd(sum), text) && sum.length === squeeze(text, 5).length + 4, 'with a checksum (passed over)');
  assert(same(unzstd(bare), text) && same(unzstd(bare, { size: 30000 }), text) && same(unzstd(bare, { size: 10 }), text), 'with no size written: the output grows as it must');
  // two frames and a frame to skip between them
  const a = squeeze(prose(900, 2)), b = squeeze(noise(300)), skip = Uint8Array.of(0x53, 0x2a, 0x4d, 0x18, 5, 0, 0, 0, 1, 2, 3, 4, 5), joined = new Uint8Array(a.length + skip.length + b.length);
  joined.set(a); joined.set(skip, a.length); joined.set(b, a.length + skip.length);
  const both = unzstd(joined);
  assert(both.length === 1200 && same(both.subarray(0, 900), prose(900, 2)) && same(both.subarray(900), noise(300)), 'frames one after another, one to skip between them');
  assert(same(unzstd(a.buffer), prose(900, 2)) && same(unzstd(new DataView(a.buffer)), prose(900, 2)), 'given as a buffer, or as a view of one');
  // refused
  assert(/this is not Zstandard/.test(said(() => unzstd(Uint8Array.of(1, 2, 3, 4, 5, 6)))) && /this is not Zstandard/.test(said(() => unzstd(new Uint8Array(0)))), 'what is not Zstandard: ' + said(() => unzstd(new Uint8Array(0))));
  const whole = squeeze(text, 5);
  for (const cut of [3, 5, 9, 200, whole.length - 1]) assert(/unzstd: /.test(said(() => unzstd(whole.subarray(0, cut)))), `cut short at ${cut}: ` + said(() => unzstd(whole.subarray(0, cut))));
  const dict = whole.slice(); dict[4] |= 1; const withId = new Uint8Array(dict.length + 1); withId.set(dict.subarray(0, 5)); withId[5] = 9; withId.set(dict.subarray(5), 6);
  assert(/needs dictionary 9/.test(said(() => unzstd(withId))), 'a frame that names a dictionary: ' + said(() => unzstd(withId)));
  const spoiled = whole.slice(); spoiled[whole.length >> 1] ^= 0x55; spoiled[(whole.length >> 1) + 1] ^= 0xaa;
  const got = said(() => { const o = unzstd(spoiled); if (!same(o, text)) throw new Error('unzstd: other bytes came out'); });
  assert(/unzstd: /.test(got), 'a stream spoiled in the middle does not come out as if nothing were wrong: ' + got);
  assert(/bytes after its last frame/.test(said(() => unzstd(Uint8Array.from([...a, 9, 9, 9, 9])))), 'bytes after the last frame');
}));
