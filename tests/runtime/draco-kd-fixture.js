/**
 * A Draco point cloud packed as a k-d tree, written for the tests: the encoder's side of what
 * packages/clarity-gl/src/draco.js reads (its cloud(): the layout of version 2.3). It sorts the
 * points into the tree forwards while the decoder walks it backwards from the file, so the two
 * agree only where both follow the format; that the format is Draco's is held separately, to a
 * cloud Draco's own encoder made (see tests/runtime/draco.js, DR6).
 *
 *   encodeCloudKD({ attributes: [{ type, id, dataType, components, values: [[…], …], bits }], level })
 *
 * dataType as Draco numbers them: 1 … 6 whole numbers (int8, uint8, int16, uint16, int32,
 * uint32), 9 floats, kept as whole numbers of `bits` bits between their least and their most.
 * level 0 … 6: how the numbers of the tree are written (plain, one coin, a coin for each place)
 * and, at 6, the way of each cut chosen and named.
 */

import { writer, putCoin } from './draco-fixture.js';

// bits as the decoder reads them: thirty-two to a word, the high bit first; the word in hand is always written
function plainBits() {
  const list = [];
  return { bit(v) { list.push(v ? 1 : 0); }, bits(v, n) { for (let k = n - 1; k >= 0; k--) list.push(Math.floor(v / 2 ** k) % 2); },
    into(w) { const words = Math.floor(list.length / 32) + 1; w.u32(words * 4); for (let i = 0; i < words; i++) { let v = 0; for (let k = 0; k < 32; k++) v = v * 2 + (list[i * 32 + k] || 0); w.u32(v); } } };
}
const coinBits = () => { const list = []; return { bits(v, n) { for (let k = n - 1; k >= 0; k--) list.push(Math.floor(v / 2 ** k) % 2); }, into(w) { putCoin(w, list); } }; };
function foldedBits() {
  const each = Array.from({ length: 32 }, () => []);
  return { bits(v, n) { for (let k = 0; k < n; k++) each[k].push(Math.floor(v / 2 ** (n - 1 - k)) % 2); }, into(w) { for (const list of each) putCoin(w, list); putCoin(w, []); } };
}

export function encodeCloudKD({ attributes, level = 6, minor = 3 }) {
  const n = attributes[0].values.length, w = writer();
  // every point as one row of whole numbers: floats quantised, whole numbers below zero moved up by their least
  let dims = 0;
  const cols = [];
  for (const a of attributes) {
    a.at = dims; dims += a.components;
    if (a.dataType === 9) {
      a.min = Array.from({ length: a.components }, (_, k) => Math.min(...a.values.map((v) => v[k])));
      a.range = Math.max(...Array.from({ length: a.components }, (_, k) => Math.max(...a.values.map((v) => v[k])) - a.min[k]));
      const most = 2 ** a.bits - 1;
      a.rows = a.values.map((v) => v.map((x, k) => Math.max(0, Math.min(most, Math.floor(((x - a.min[k]) / (a.range || 1)) * most + 0.5)))));
    } else if (a.dataType === 1 || a.dataType === 3 || a.dataType === 5) {
      a.least = Array.from({ length: a.components }, (_, k) => Math.min(...a.values.map((v) => v[k])));
      a.rows = a.values.map((v) => v.map((x, k) => x - a.least[k]));
    } else a.rows = a.values;
    cols.push(a);
  }
  const points = Array.from({ length: n }, (_, i) => cols.flatMap((a) => a.rows[i]));
  const length = Math.max(1, ...points.flat().map((v) => (v ? Math.floor(Math.log2(v)) + 1 : 0)));

  w.bytes([68, 82, 65, 67, 79, 2, minor, 0, 1, 0, 0]);      // 'DRACO', the version, a point cloud, a k-d tree, no flags
  w.u32(n); w.u8(1); w.varint(attributes.length);
  for (const a of attributes) { w.u8(a.type); w.u8(a.dataType); w.u8(a.components); w.u8(0); w.varint(a.id); }
  w.u8(level); w.u32(length); w.u32(n);
  const numbers = level < 2 ? plainBits() : level < 4 ? coinBits() : foldedBits(), rest = plainBits(), ways = plainBits(), halves = plainBits();
  // the tree, in the order the decoder walks it: the half with the bit set first, then the other
  const split = (list, last, base, levels) => {
    if (!list.length) return;
    let axis = 0;
    if (level < 6) axis = (last + 1) % dims;
    else { for (let a = 1; a < dims; a++) if (levels[axis] > levels[a]) axis = a; if (list.length >= 64) ways.bits(axis, 4); }
    const left = length - levels[axis];
    if (left === 0) return;
    if (list.length <= 2) { for (const p of list) for (let j = 0, a = axis; j < dims; j++, a = (a + 1) % dims) { const m = length - levels[a]; if (m) rest.bits(p[a] - base[a], m); } return; }
    const cut = base[axis] + 2 ** (left - 1), lower = list.filter((p) => p[axis] < cut), upper = list.filter((p) => p[axis] >= cut);
    numbers.bits(Math.floor(list.length / 2) - Math.min(lower.length, upper.length), 31 - Math.clz32(list.length));
    if (lower.length !== upper.length) halves.bit(lower.length < upper.length);
    const deeper = levels.slice(); deeper[axis]++;
    const up = base.slice(); up[axis] = cut;
    split(upper, axis, up, deeper); split(lower, axis, base, deeper);
  };
  split(points, 0, new Array(dims).fill(0), new Array(dims).fill(0));
  numbers.into(w); rest.into(w); ways.into(w); halves.into(w);
  for (const a of attributes) if (a.dataType === 9) { for (const m of a.min) w.f32(m); w.f32(a.range); w.u8(a.bits); }
  for (const a of attributes) if (a.least) for (const v of a.least) w.varint(v >= 0 ? v * 2 : (-v - 1) * 2 + 1);
  return w.done();
}

/** What a float comes back as: the whole number it was kept as, on the way back. */
export const kept = (x, min, range, bits) => { const most = 2 ** bits - 1, q = Math.max(0, Math.min(most, Math.floor(((x - min) / (range || 1)) * most + 0.5))); return Math.fround(Math.fround(min) + q * (Math.fround(range) / most)); };
