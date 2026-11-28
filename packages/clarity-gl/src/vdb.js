// @clarity-js/gl — OpenVDB: read the density (and heat) grids of a .vdb file into a volume.
//
//   const smoke = await loadVDB('/smoke.vdb')                     // the first float grid, or { grid: 'density' }
//   const fire = await loadVDB('/explosion.vdb', { grid: 'density', heat: 'temperature' })
//   <Volume data={ smoke } scale={ smoke.worldSize } />
//
// A .vdb file keeps each grid as a sparse tree (a root, two levels of branches, leaves of 8³
// voxels). This reads float, half-float and double grids of the usual tree (5-4-3), whether the
// values are stored plain, zipped or packed with Blosc (LZ4), and lays them out as the box of
// bytes <Volume> draws: the grid's bounding box, made smaller when a side would be longer than
// `max` cells. Everything is done here, with no dependencies: the inflate and the LZ4 are below.
//
// Not read: grids of vectors, points or other tree shapes (they are listed, with their type),
// Blosc with a codec other than LZ4 or zlib, and files older than format 222 (2013).

// ── bytes ───────────────────────────────────────────────────────────────────────────────

const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
function huffman(lengths) {
  const count = new Uint16Array(16), offs = new Uint16Array(16), symbol = new Uint16Array(lengths.length);
  for (let i = 0; i < lengths.length; i++) count[lengths[i]]++;
  count[0] = 0;
  for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
  for (let s = 0; s < lengths.length; s++) if (lengths[s]) symbol[offs[lengths[s]]++] = s;
  return { count, symbol };
}
let FIXED = null;
/** A zlib stream (the two-byte header, then deflate) → `size` bytes. */
export function inflate(src, size, out = new Uint8Array(size)) {
  let pos = 2, buf = 0, have = 0, o = 0;
  const bits = (n) => { while (have < n) { buf |= src[pos++] << have; have += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; have -= n; return v; };
  const decode = (h) => {
    let code = 0, first = 0, index = 0;
    for (let len = 1; len < 16; len++) {
      code |= bits(1);
      const c = h.count[len];
      if (code - c < first) return h.symbol[index + (code - first)];
      index += c; first = (first + c) << 1; code <<= 1;
    }
    throw new Error('[clarity-gl] vdb: a zipped block is damaged');
  };
  for (let last = 0; !last;) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      buf = 0; have = 0;
      const len = src[pos] | (src[pos + 1] << 8); pos += 4;
      out.set(src.subarray(pos, pos + len), o); pos += len; o += len;
      continue;
    }
    let lit, dist;
    if (type === 1) {
      if (!FIXED) { const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288); FIXED = [huffman(l), huffman(new Uint8Array(30).fill(5))]; }
      [lit, dist] = FIXED;
    } else if (type === 2) {
      const nlen = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4, lengths = new Uint8Array(320);
      for (let i = 0; i < ncode; i++) lengths[ORDER[i]] = bits(3);
      const lencode = huffman(lengths.subarray(0, 19));
      for (let i = 0; i < nlen + ndist;) {
        const sym = decode(lencode);
        if (sym < 16) { lengths[i++] = sym; continue; }
        let prev = 0, rep;
        if (sym === 16) { prev = lengths[i - 1]; rep = 3 + bits(2); } else if (sym === 17) rep = 3 + bits(3); else rep = 11 + bits(7);
        while (rep--) lengths[i++] = prev;
      }
      lit = huffman(lengths.slice(0, nlen)); dist = huffman(lengths.slice(nlen, nlen + ndist));
    } else throw new Error('[clarity-gl] vdb: a zipped block is damaged');
    for (;;) {
      let sym = decode(lit);
      if (sym < 256) { out[o++] = sym; continue; }
      if (sym === 256) break;
      sym -= 257;
      const len = LBASE[sym] + bits(LEXT[sym]), ds = decode(dist), d = DBASE[ds] + bits(DEXT[ds]);
      for (let i = 0, from = o - d; i < len; i++) out[o++] = out[from + i];
    }
  }
  return out;
}

/** One LZ4 block, src[s … end) → out from `o`. → where writing ended */
function lz4(src, s, end, out, o) {
  while (s < end) {
    const token = src[s++];
    let lit = token >> 4;
    if (lit === 15) { let b; do { b = src[s++]; lit += b; } while (b === 255); }
    for (let i = 0; i < lit; i++) out[o++] = src[s++];
    if (s >= end) break;
    const off = src[s] | (src[s + 1] << 8); s += 2;
    let len = token & 15;
    if (len === 15) { let b; do { b = src[s++]; len += b; } while (b === 255); }
    len += 4;
    for (let i = 0, from = o - off; i < len; i++) out[o++] = out[from + i];
  }
  return o;
}
/** A Blosc (version 1) frame → its bytes. Codecs: LZ4 and zlib; byte shuffle. */
export function unblosc(src) {
  const view = new DataView(src.buffer, src.byteOffset, src.byteLength), flags = src[2], typesize = src[3];
  const nbytes = view.getUint32(4, true), blocksize = view.getUint32(8, true), codec = flags >> 5;
  const out = new Uint8Array(nbytes);
  if (flags & 2) { out.set(src.subarray(16, 16 + nbytes)); return out; }             // stored as it is
  if (flags & 4) throw new Error('[clarity-gl] vdb: Blosc bit-shuffle is not read here');
  if (codec !== 1 && codec !== 3) throw new Error('[clarity-gl] vdb: Blosc codec ' + ['blosclz', 'lz4', 'snappy', 'zlib', 'zstd'][codec] + ' is not read here (LZ4 and zlib are)');
  const nblocks = Math.ceil(nbytes / blocksize), shuffled = (flags & 1) && typesize > 1, tmp = shuffled ? new Uint8Array(blocksize) : null;
  for (let b = 0; b < nblocks; b++) {
    const size = Math.min(blocksize, nbytes - b * blocksize), leftover = size < blocksize;
    const splits = !(flags & 16) && !leftover && typesize <= 16 && blocksize / typesize >= 128 ? typesize : 1, part = size / splits;
    const dest = shuffled ? tmp : out, base = shuffled ? 0 : b * blocksize;
    let p = view.getInt32(16 + b * 4, true);
    for (let j = 0; j < splits; j++) {
      const c = view.getInt32(p, true); p += 4;
      if (c === part) dest.set(src.subarray(p, p + c), base + j * part);
      else if (codec === 1) lz4(src, p, p + c, dest, base + j * part);
      else inflate(src.subarray(p, p + c), part, dest.subarray(base + j * part, base + (j + 1) * part));
      p += c;
    }
    if (shuffled) {
      const n = Math.floor(size / typesize), at = b * blocksize;
      for (let k = 0; k < typesize; k++) for (let i = 0; i < n; i++) out[at + i * typesize + k] = tmp[k * n + i];
      for (let i = n * typesize; i < size; i++) out[at + i] = tmp[i];
    }
  }
  return out;
}

// ── the file ─────────────────────────────────────────────────────────────────────────────

const ZIP = 1, MASK = 2, BLOSC = 4;
const MAPS = { UniformScaleMap: 0, ScaleMap: 0, UniformScaleTranslateMap: 1, ScaleTranslateMap: 1, TranslationMap: 2, AffineMap: 3, UnitaryMap: 3 };

class Reader {
  constructor(bytes) { this.b = bytes; this.v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); this.p = 0; }
  u8() { return this.b[this.p++]; }
  u32() { const v = this.v.getUint32(this.p, true); this.p += 4; return v; }
  i32() { const v = this.v.getInt32(this.p, true); this.p += 4; return v; }
  i64() { const v = Number(this.v.getBigInt64(this.p, true)); this.p += 8; return v; }
  f64() { const v = this.v.getFloat64(this.p, true); this.p += 8; return v; }
  str() { const n = this.u32(), s = String.fromCharCode(...this.b.subarray(this.p, this.p + n)); this.p += n; return s; }
  take(n) { const s = this.b.subarray(this.p, this.p + n); this.p += n; return s; }
  meta() {
    const out = {};
    for (let n = this.u32(); n > 0; n--) {
      const name = this.str(), type = this.str(), size = this.u32(), at = this.p;
      out[name] = type === 'string' ? String.fromCharCode(...this.b.subarray(at, at + size)) : type === 'float' ? this.v.getFloat32(at, true) : type === 'double' ? this.v.getFloat64(at, true)
        : type === 'int32' ? this.v.getInt32(at, true) : type === 'int64' ? Number(this.v.getBigInt64(at, true)) : type === 'bool' ? this.b[at] !== 0
        : type === 'vec3i' ? [0, 4, 8].map((o) => this.v.getInt32(at + o, true)) : type === 'vec3d' ? [0, 8, 16].map((o) => this.v.getFloat64(at + o, true)) : type === 'vec3s' ? [0, 4, 8].map((o) => this.v.getFloat32(at + o, true)) : undefined;
      this.p = at + size;
    }
    return out;
  }
}
const half = (h) => { const e = (h >> 10) & 31, m = h & 1023, s = h & 32768 ? -1 : 1; return s * (e === 0 ? m * 2 ** -24 : e === 31 ? (m ? NaN : Infinity) : (1 + m / 1024) * 2 ** (e - 15)); };

/**
 * The table of contents of a .vdb file: its metadata and its grids, none of them read yet.
 * → { version, meta, grids: [{ name, type, readable, half }], read(name?) }
 * read() gives one grid: { name, min, max (the cells that hold values), voxelSize, translation,
 * background, leaves, meta, each(fn) }, where each(fn) calls fn(x, y, z, value, size) for every
 * value that is not background: single voxels (size 1) and whole constant blocks (size 8, 128 …).
 * (In a level set that includes the inside, which the file keeps as blocks of −background.)
 */
export function parseVDB(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), r = new Reader(b);
  if (b.length < 40 || r.u32() !== 0x56444220 || r.u32() !== 0) throw new Error('[clarity-gl] not a .vdb file');
  const version = r.u32();
  if (version < 222) throw new Error('[clarity-gl] this .vdb file is in format ' + version + ': too old to read here (222 and later are)');
  r.p += 8;                                              // the library that wrote it
  const offsets = r.u8();
  r.p += 36;                                             // a uuid
  const meta = r.meta();
  if (!offsets) throw new Error('[clarity-gl] this .vdb file was written as a stream, without the table that says where each grid is');
  const grids = [];
  for (let n = r.u32(); n > 0; n--) {
    const unique = r.str(), full = r.str(), parent = r.str(), gridPos = r.i64(), blockPos = r.i64(), endPos = r.i64();
    const isHalf = full.endsWith('_HalfFloat'), type = isHalf ? full.slice(0, -10) : full, m = /^Tree_(float|double)_5_4_3$/.exec(type);
    grids.push({ name: unique.split('\x1e')[0], type, half: isHalf, readable: !!m && !parent, _value: m ? m[1] : null, _at: [gridPos, blockPos, endPos] });
  }
  const file = {
    version, meta, grids,
    read(name) {
      const g = name == null ? grids.find((x) => x.readable) : grids.find((x) => x.name === name);
      if (!g) throw new Error(name == null ? '[clarity-gl] this .vdb file holds no grid of numbers: ' + grids.map((x) => x.name + ' (' + x.type + ')').join(', ') : `[clarity-gl] no grid "${name}" in this .vdb file: it holds ${grids.map((x) => x.name).join(', ')}`);
      if (!g.readable) throw new Error(`[clarity-gl] the grid "${g.name}" is a ${g.type}: only grids of numbers in the usual tree (Tree_float_5_4_3, also half and double) are read`);
      return readGrid(b, g);
    },
  };
  return file;
}

function readGrid(b, g) {
  const r = new Reader(b);
  r.p = g._at[0];
  const compression = r.u32(), meta = r.meta(), map = r.str(), kind = MAPS[map];
  if (kind === undefined) throw new Error(`[clarity-gl] vdb: the grid "${g.name}" is placed by a ${map}, which is not read here`);
  let voxelSize = [1, 1, 1], translation = [0, 0, 0];
  const v3 = () => [r.f64(), r.f64(), r.f64()];
  if (kind === 0) { voxelSize = v3(); r.p += 96; }
  else if (kind === 1) { translation = v3(); voxelSize = v3(); r.p += 96; }
  else if (kind === 2) translation = v3();
  else { const m = []; for (let i = 0; i < 16; i++) m.push(r.f64()); voxelSize = [Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10])]; translation = [m[12], m[13], m[14]]; }

  const wide = g._value === 'double', real = wide ? 8 : 4, stored = g.half ? 2 : real;
  const value = () => { const v = wide ? r.v.getFloat64(r.p, true) : r.v.getFloat32(r.p, true); r.p += real; return v; };
  // the values of one node: which are stored depends on the flags, the node's mask and a byte that says how the rest are filled in
  const scratch = { bytes: null };
  function values(count, mask, into) {
    const how = r.u8();
    let off0 = how === 0 ? background : -background, off1 = background;
    if (how === 2 || how === 4 || how === 5) { off0 = value(); if (how === 5) off1 = value(); }
    let pick = null;
    if (how >= 3 && how <= 5) pick = r.take(count >> 3);
    let n = count;
    if ((compression & MASK) && how !== 6) { n = 0; for (let i = 0; i < mask.length; i++) { let m = mask[i]; while (m) { m &= m - 1; n++; } } }
    const size = n * stored;
    let raw;
    if (compression & (BLOSC | ZIP)) {
      const packed = r.i64();
      if (packed <= 0) raw = r.take(-packed);
      else { const chunk = r.take(packed); raw = compression & BLOSC ? unblosc(chunk) : inflate(chunk, size, scratch.bytes && scratch.bytes.length === size ? scratch.bytes : (scratch.bytes = new Uint8Array(size))); }
    } else raw = r.take(size);
    const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const get = g.half ? (i) => half(dv.getUint16(i * 2, true)) : wide ? (i) => dv.getFloat64(i * 8, true) : (i) => dv.getFloat32(i * 4, true);
    if (n === count) { for (let i = 0; i < count; i++) into[i] = get(i); return; }
    for (let i = 0, k = 0; i < count; i++) into[i] = (mask[i >> 3] >> (i & 7)) & 1 ? get(k++) : pick && ((pick[i >> 3] >> (i & 7)) & 1) ? off1 : off0;
  }

  // the tree's shape first (where every node is and which cells hold values), then, further on, the leaves' values
  if (r.u32() !== 1) throw new Error('[clarity-gl] vdb: a tree with more than one buffer is not read here');
  const background = value(), tiles = [], leaves = [];
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const grow = (x, y, z, s) => { if (x < min[0]) min[0] = x; if (y < min[1]) min[1] = y; if (z < min[2]) min[2] = z; if (x + s - 1 > max[0]) max[0] = x + s - 1; if (y + s - 1 > max[1]) max[1] = y + s - 1; if (z + s - 1 > max[2]) max[2] = z + s - 1; };
  const numTiles = r.u32(), numChildren = r.u32();
  for (let i = 0; i < numTiles; i++) { const x = r.i32(), y = r.i32(), z = r.i32(), v = value(); r.p++; if (v !== background) { tiles.push([x, y, z, v, 4096]); grow(x, y, z, 4096); } }
  function branch(ox, oy, oz, log2, childLog2, childSize) {
    const count = 1 << (3 * log2), dim = 1 << log2, bytes = count >> 3;
    const kids = r.take(bytes), mask = r.take(bytes), vals = new Float64Array(count);
    values(count, mask, vals);
    for (let i = 0; i < count; i++) {
      if ((kids[i >> 3] >> (i & 7)) & 1 || vals[i] === background) continue;
      const x = ox + (i >> (2 * log2)) * childSize, y = oy + ((i >> log2) & (dim - 1)) * childSize, z = oz + (i & (dim - 1)) * childSize;
      tiles.push([x, y, z, vals[i], childSize]); grow(x, y, z, childSize);
    }
    for (let i = 0; i < count; i++) {
      if (!((kids[i >> 3] >> (i & 7)) & 1)) continue;
      const x = ox + (i >> (2 * log2)) * childSize, y = oy + ((i >> log2) & (dim - 1)) * childSize, z = oz + (i & (dim - 1)) * childSize;
      if (childLog2) branch(x, y, z, childLog2, 0, 8);
      else {
        const m = r.take(64).slice();
        leaves.push({ x, y, z, mask: m });
        for (let k = 0; k < 512; k++) if ((m[k >> 3] >> (k & 7)) & 1) grow(x + (k >> 6), y + ((k >> 3) & 7), z + (k & 7), 1);
      }
    }
  }
  for (let i = 0; i < numChildren; i++) { const x = r.i32(), y = r.i32(), z = r.i32(); branch(x, y, z, 5, 4, 128); }
  const blocks = g._at[1];
  return {
    name: g.name, type: g.type, meta, voxelSize, translation, background, leaves: leaves.length,
    min: leaves.length || tiles.length ? min : [0, 0, 0], max: leaves.length || tiles.length ? max : [0, 0, 0],
    /** fn(x, y, z, value, size) for every value that is not background. */
    each(fn) {
      for (const t of tiles) if (t[3] !== background) fn(t[0], t[1], t[2], t[3], t[4]);
      r.p = blocks;
      const vals = new Float64Array(512);
      for (const leaf of leaves) {
        r.p += 64;                                       // the leaf's mask again
        values(512, leaf.mask, vals);
        for (let k = 0; k < 512; k++) { const v = vals[k]; if (v !== background) fn(leaf.x + (k >> 6), leaf.y + ((k >> 3) & 7), leaf.z + (k & 7), v, 1); }
      }
    },
  };
}

/**
 * A .vdb file (its bytes, or what parseVDB gave) → the volume <Volume data> draws.
 * grid: which grid is the density (default: the first grid of numbers). heat: a second grid, for fire.
 * max: the longest side of the box, in cells (192): a bigger grid is made smaller, keeping the
 * largest value of the cells that share a place. range: [low, high] of the values that become
 * 0 … 1 (default: 0 to the largest value found). up: 'y', or 'z' for files that stand on z.
 * A level set (a surface kept as distances, as models are) becomes a solid shape: full inside,
 * empty outside, soft across the surface.
 * → { size, data, channels, voxelSize, worldMin, worldSize, range, heatRange? }
 */
export function vdbVolume(source, { grid = null, heat = null, max: limit = 192, range = null, heatRange = null, up = 'y' } = {}) {
  const file = source && source.grids && source.read ? source : parseVDB(source);
  const a = file.read(grid), h = heat ? file.read(heat) : null;
  const lo = a.min.slice(), hi = a.max.slice();
  if (h) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], h.min[i]); hi[i] = Math.max(hi[i], h.max[i]); }
  const cells = [hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1], f = Math.max(1, Math.ceil(Math.max(...cells) / limit));
  const n = cells.map((c) => Math.ceil(c / f)), z = up === 'z';
  const size = z ? [n[0], n[2], n[1]] : n, total = size[0] * size[1] * size[2];
  function dense(g) {
    const out = new Float32Array(total), surface = g.meta.class === 'level set' && g.background > 0;
    let top = 0;
    g.each((x, y, zz, v, s) => {
      if (surface) v = Math.min(1, Math.max(0, 0.5 - v / (2 * g.background)));
      if (v > top) top = v;
      const x0 = Math.floor((x - lo[0]) / f), x1 = Math.floor((x + s - 1 - lo[0]) / f), y0 = Math.floor((y - lo[1]) / f), y1 = Math.floor((y + s - 1 - lo[1]) / f), z0 = Math.floor((zz - lo[2]) / f), z1 = Math.floor((zz + s - 1 - lo[2]) / f);
      for (let k = Math.max(0, z0); k <= Math.min(n[2] - 1, z1); k++) for (let j = Math.max(0, y0); j <= Math.min(n[1] - 1, y1); j++) for (let i = Math.max(0, x0); i <= Math.min(n[0] - 1, x1); i++) {
        const at = z ? i + size[0] * (k + size[1] * (n[1] - 1 - j)) : i + size[0] * (j + size[1] * k);
        if (v > out[at]) out[at] = v;
      }
    });
    return [out, top];
  }
  const [d, dTop] = dense(a), ch = h ? 2 : 1, data = new Uint8Array(total * ch);
  const r = range || [0, dTop || 1], scale = 255 / ((r[1] - r[0]) || 1);
  for (let i = 0; i < total; i++) data[i * ch] = Math.max(0, Math.min(255, Math.round((d[i] - r[0]) * scale)));
  const result = { size, data, channels: ch, voxelSize: a.voxelSize, range: r };
  if (h) {
    const [t, tTop] = dense(h), hr = heatRange || [0, tTop || 1], hs = 255 / ((hr[1] - hr[0]) || 1);
    for (let i = 0; i < total; i++) data[i * 2 + 1] = Math.max(0, Math.min(255, Math.round((t[i] - hr[0]) * hs)));
    result.heatRange = hr;
  }
  const wmin = [lo[0] * a.voxelSize[0] + a.translation[0], lo[1] * a.voxelSize[1] + a.translation[1], lo[2] * a.voxelSize[2] + a.translation[2]];
  const wsize = [cells[0] * a.voxelSize[0], cells[1] * a.voxelSize[1], cells[2] * a.voxelSize[2]];
  result.worldMin = z ? [wmin[0], wmin[2], -(wmin[1] + wsize[1])] : wmin;
  result.worldSize = z ? [wsize[0], wsize[2], wsize[1]] : wsize;
  return result;
}
/** Fetch a .vdb file and make a volume of it (see vdbVolume for the options). */
export async function loadVDB(url, options) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`[clarity-gl] ${url}: ${res.status}`);
  return vdbVolume(await res.arrayBuffer(), options);
}
