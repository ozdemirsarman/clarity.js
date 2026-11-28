/**
 * Writes small OpenVDB files for the tests, from the file format as OpenVDB's own reader takes it
 * (io/Archive.cc, io/Compression.h, tree/RootNode.h, InternalNode.h, LeafNode.h): format 224, a
 * 5-4-3 tree of floats (or half floats), values plain, zipped or in Blosc frames, with or without
 * active-mask compression. The zip is Node's own zlib; the Blosc frames written here are the
 * stored kind (the packed kind, made by the real library, is in blosc-frames.json).
 */

import zlib from 'node:zlib';

const ZIP = 1, MASK = 2, BLOSC = 4;

class Out {
  constructor() { this.parts = []; this.length = 0; }
  bytes(b) { const u = b instanceof Uint8Array ? b : new Uint8Array(b); this.parts.push(u); this.length += u.length; return this; }
  u8(v) { return this.bytes([v & 255]); }
  u32(v) { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0, true); return this.bytes(b); }
  i32(v) { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, v, true); return this.bytes(b); }
  i64(v) { const b = new Uint8Array(8); new DataView(b.buffer).setBigInt64(0, BigInt(v), true); return this.bytes(b); }
  f32(v) { const b = new Uint8Array(4); new DataView(b.buffer).setFloat32(0, v, true); return this.bytes(b); }
  f64(...vs) { const b = new Uint8Array(8 * vs.length), d = new DataView(b.buffer); vs.forEach((v, i) => d.setFloat64(i * 8, v, true)); return this.bytes(b); }
  str(s) { this.u32(s.length); return this.bytes(Array.from(s, (c) => c.charCodeAt(0))); }
  done() { const all = new Uint8Array(this.length); let p = 0; for (const u of this.parts) { all.set(u, p); p += u.length; } return all; }
}
const toHalf = (v) => { const f = new Float32Array([v]), x = new Uint32Array(f.buffer)[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 255) - 112, m = x & 0x7fffff; return e <= 0 ? s : e >= 31 ? s | 0x7c00 : s | (e << 10) | (m >> 13); };

/**
 * grids: [{ name, voxels: [[x, y, z, value] …], tiles: [[x, y, z, value] …] (8³ blocks, by their corner),
 *           half, type ('Tree_float_5_4_3' unless said), voxelSize, translation, background }]
 * compression: 0, ZIP, BLOSC, each with or without MASK. → the bytes of a .vdb file
 */
export function makeVDB({ grids, compression = 0, version = 224 }) {
  const blobs = grids.map((g) => grid(g, compression, version));
  const head = new Out();
  head.bytes([0x20, 0x42, 0x44, 0x56, 0, 0, 0, 0]).u32(version).u32(11).u32(0).u8(1);
  head.bytes(Array.from('0f8fad5b-d9cb-469f-a165-70867728950e', (c) => c.charCodeAt(0)));
  head.u32(1).str('creator').str('string').str('clarity tests');
  head.u32(grids.length);
  const descr = grids.map((g) => new Out().str(g.name + '\x1e0').str((g.type || 'Tree_float_5_4_3') + (g.half ? '_HalfFloat' : '')).str(''));
  let at = head.length + descr.reduce((n, d) => n + d.length + 24, 0);
  blobs.forEach((b, i) => { head.bytes(descr[i].done()).i64(at).i64(at + b.blocks).i64(at + b.bytes.length); at += b.bytes.length; });
  for (const b of blobs) head.bytes(b.bytes);
  return head.done();
}
makeVDB.ZIP = ZIP; makeVDB.MASK = MASK; makeVDB.BLOSC = BLOSC;

function grid(g, compression, version) {
  const o = new Out(), s = g.voxelSize ?? 1, bg = g.background ?? 0, stored = g.half ? 2 : 4;
  o.u32(compression);
  o.u32(2).str('class').str('string').str('fog volume').str('file_voxel_count').str('int64').u32(8).i64((g.voxels || []).length);
  if (g.translation) o.str('ScaleTranslateMap').f64(...g.translation, s, s, s, s, s, s, 1 / s, 1 / s, 1 / s, 1 / (s * s), 1 / (s * s), 1 / (s * s), 0.5 / s, 0.5 / s, 0.5 / s);
  else o.str('UniformScaleMap').f64(s, s, s, s, s, s, 1 / s, 1 / s, 1 / s, 1 / (s * s), 1 / (s * s), 1 / (s * s), 0.5 / s, 0.5 / s, 0.5 / s);
  if (g.type && g.type !== 'Tree_float_5_4_3') return { bytes: o.done(), blocks: o.length };      // a grid this reader lists but does not read: nothing more is needed of it

  // values as OpenVDB writes them for a node: a byte that says how missing ones are filled in, then the values
  const values = (vals, mask) => {
    let keep = vals;
    if (compression & MASK) { o.u8(0); keep = vals.filter((_, i) => (mask[i >> 3] >> (i & 7)) & 1); }         // 0: what is not stored is background
    else o.u8(6);                                                                                              // 6: everything is stored
    const raw = new Uint8Array(keep.length * stored), dv = new DataView(raw.buffer);
    keep.forEach((v, i) => (g.half ? dv.setUint16(i * 2, toHalf(v), true) : dv.setFloat32(i * 4, v, true)));
    if (compression & BLOSC) {
      if (keep.length % 2) { o.i64(-raw.length).bytes(raw); return; }                    // "did not pack": the bytes as they are, behind a negative size
      const frame = new Uint8Array(16 + raw.length), fv = new DataView(frame.buffer);     // a Blosc frame of the stored kind
      frame[0] = 2; frame[1] = 1; frame[2] = 0x33; frame[3] = stored; fv.setUint32(4, raw.length, true); fv.setUint32(8, raw.length, true); fv.setUint32(12, frame.length, true); frame.set(raw, 16);
      o.i64(frame.length).bytes(frame);
    } else if (compression & ZIP) {
      const z = zlib.deflateSync(raw, { level: keep.length > 600 ? 9 : 1 });
      if (z.length < raw.length) o.i64(z.length).bytes(z); else o.i64(-raw.length).bytes(raw);
    } else o.bytes(raw);
  };

  // sort what there is into the tree: 4096-wide branches, 128-wide branches, leaves of 8
  const tree = new Map();
  const node = (x, y, z) => {
    const k2 = [x >> 12, y >> 12, z >> 12].join(), k1 = [x >> 7, y >> 7, z >> 7].join();
    if (!tree.has(k2)) tree.set(k2, { o: [(x >> 12) << 12, (y >> 12) << 12, (z >> 12) << 12], kids: new Map() });
    const top = tree.get(k2);
    if (!top.kids.has(k1)) top.kids.set(k1, { o: [(x >> 7) << 7, (y >> 7) << 7, (z >> 7) << 7], leaves: new Map(), tiles: new Map() });
    return top.kids.get(k1);
  };
  for (const [x, y, z, v] of g.voxels || []) {
    const mid = node(x, y, z), k = [x >> 3, y >> 3, z >> 3].join();
    if (!mid.leaves.has(k)) mid.leaves.set(k, { o: [(x >> 3) << 3, (y >> 3) << 3, (z >> 3) << 3], vals: new Array(512).fill(bg), mask: new Uint8Array(64) });
    const leaf = mid.leaves.get(k), i = ((x & 7) << 6) | ((y & 7) << 3) | (z & 7);
    leaf.vals[i] = v; leaf.mask[i >> 3] |= 1 << (i & 7);
  }
  for (const [x, y, z, v] of g.tiles || []) node(x, y, z).tiles.set((((x >> 3) & 15) << 8) | (((y >> 3) & 15) << 4) | ((z >> 3) & 15), v);
  const sorted = (m) => [...m.values()].sort((a, b) => a.o[0] - b.o[0] || a.o[1] - b.o[1] || a.o[2] - b.o[2]);
  const index = (o, parent, shift, dim) => ((((o[0] - parent[0]) >> shift) & (dim - 1)) * dim + (((o[1] - parent[1]) >> shift) & (dim - 1))) * dim + (((o[2] - parent[2]) >> shift) & (dim - 1));

  o.u32(1);                                                    // one buffer a leaf
  o.f32(bg).u32(0).u32(tree.size);
  const order = [];
  for (const top of sorted(tree)) {
    o.i32(top.o[0]).i32(top.o[1]).i32(top.o[2]);
    const kids = new Uint8Array(4096), none = new Uint8Array(4096), mids = [...top.kids.values()].map((m) => [index(m.o, top.o, 7, 32), m]).sort((a, b) => a[0] - b[0]);
    for (const [i] of mids) kids[i >> 3] |= 1 << (i & 7);
    o.bytes(kids).bytes(none);
    values(new Array(32768).fill(bg), none);
    for (const [, mid] of mids) {
      const kmask = new Uint8Array(512), vmask = new Uint8Array(512), vals = new Array(4096).fill(bg);
      const leaves = [...mid.leaves.values()].map((l) => [index(l.o, mid.o, 3, 16), l]).sort((a, b) => a[0] - b[0]);
      for (const [i] of leaves) kmask[i >> 3] |= 1 << (i & 7);
      for (const [i, v] of mid.tiles) { vmask[i >> 3] |= 1 << (i & 7); vals[i] = v; }
      o.bytes(kmask).bytes(vmask);
      values(vals, vmask);
      for (const [, leaf] of leaves) { o.bytes(leaf.mask); order.push(leaf); }
    }
  }
  const blocks = o.length;
  for (const leaf of order) {
    o.bytes(leaf.mask);
    values(leaf.vals, leaf.mask);
  }
  return { bytes: o.done(), blocks };
}
