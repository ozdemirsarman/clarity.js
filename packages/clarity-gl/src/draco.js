// @clarity-js/gl — Draco meshes, opened.
//
//   const mesh = decodeDraco(bytes)
//   mesh.points       how many points the mesh has
//   mesh.faces        Uint32Array: three points a triangle
//   mesh.attributes   [{ id, type, components, normalized, data }]: `data` keeps `components` numbers a point;
//                     type is 'position', 'normal', 'color', 'uv' or 'generic'; `id` is the number glTF names it by
//
// Draco (Google) packs a mesh small by not storing it as a list: the triangles are told as a
// walk over the surface, one letter a triangle (Edgebreaker), and every number a point carries
// is told as how far it lies from a guess made from the points already known (across a
// triangle's far edge, for a position; from the shape of the surface, for a normal or a
// texture coordinate). What is left is squeezed with an arithmetic coder (rANS).
// This decoder is the package's own, written from the Draco bitstream specification
// (version 2.2, the one glTF's KHR_draco_mesh_compression asks for). It is fetched only by a
// model that needs it. Read: triangle meshes, told in order or as an Edgebreaker walk
// (standard and valence), every guess the specification has, quantised positions, normals
// on the octahedron, integers and plain numbers; and point clouds, told in order or packed
// as a k-d tree (which the specification does not describe: that part is written from what
// Draco's own decoder does, and held to a cloud its encoder made). Not read: files older
// than 2.2 (a k-d tree: than 2.3), numbers of 64 bits.

const fail = (what) => { throw new Error(`[clarity/gl] decodeDraco: ${what}`); };
const TYPES = ['position', 'normal', 'color', 'uv', 'generic'];
const ARRAYS = [null, Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, null, null, Float32Array];
const NEVER = 0x7fffffff;

// ── bytes ──────────────────────────────────────────────────────────────────────────────
// ── a point cloud packed as a k-d tree ───────────────────────────────────────────────────────
// (The format's specification stops at meshes and at clouds told in order; this is written from
// what Draco's own decoder does, and held to a cloud its encoder made.)
// The points, every number each carries side by side as one long row of whole numbers, are sorted
// into a tree: all of them lie in a box; the box is cut in half along one of its ways and the
// file says how many fall in each half; each half is cut again, along the next way, until a box
// holds one point or two, whose remaining bits are then written out, or is so small that nothing
// is left to say. The points come out in the tree's order, not the order they were given in.

// bits as they were written, thirty-two to a word, the high bit first
function plainBits(r) {
  const size = r.u32();
  if (!size || size & 3) fail('a row of bits that is not whole words');
  const d = r.bytes(size);
  let at = 0;
  const bit = () => { const w = at >> 5; if (w * 4 >= size) fail('a row of bits that ends before the tree does'); const v = (d[w * 4 + 3 - ((at & 31) >> 3)] >> (7 - (at & 7))) & 1; at++; return v; };
  return { bit, bits(n) { let v = 0; for (let k = 0; k < n; k++) v = v * 2 + bit(); return v; } };
}
// numbers of n bits, each bit a coin of the arithmetic coder: one coin for them all, or a coin of its own for each place in the number
const coinBits = (r) => { const c = readCoin(r); return { bits(n) { let v = 0; for (let k = 0; k < n; k++) v = v * 2 + c(); return v; } }; };
function foldedBits(r) {
  const each = []; for (let i = 0; i < 32; i++) each.push(readCoin(r));
  readCoin(r);                                               // a coin for single bits, which a tree does not ask of it
  return { bits(n) { let v = 0; for (let k = 0; k < n; k++) v = v * 2 + each[k](); return v; } };
}
// level: how hard the encoder tried (0 … 6). → every point's row of `dims` whole numbers, in the tree's order
function tree(r, dims, level, expected) {
  const length = r.u32(), count = r.u32();
  if (length > 32) fail('points of more bits than a number has');
  if (count !== expected) fail('a tree that holds another number of points than the cloud says it has');
  const out = new Uint32Array(count * dims);
  if (!count) return out;
  const numbers = level < 2 ? plainBits(r) : level < 4 ? coinBits(r) : foldedBits(r), rest = plainBits(r), ways = plainBits(r), halves = plainBits(r);
  const base = new Uint32Array(dims), levels = new Uint32Array(dims), p = new Uint32Array(dims), undo = [], stack = [[count, 0, 0]];
  let depth = 0, done = 0;
  const put = (row) => { if (done >= count) fail('a tree with more points than it says'); out.set(row, done++ * dims); };
  while (stack.length) {
    const [left, last, d] = stack.pop();
    if (d !== depth) {
      // back up the tree: the boxes cut since are whole again; the cut at this depth stands, and this is its other half
      if (d > depth) fail('a tree that goes down where it should come up');
      while (undo.length) {
        const cut = undo[undo.length - 1];
        if (cut[0] < d) break;
        base[cut[1]] = cut[3];
        if (cut[0] === d) break;
        levels[cut[1]] = cut[2];
        undo.pop();
      }
      depth = d;
    }
    if (left > count) fail('a box with more points than there are');
    // which way to cut: the next in turn; or, where the encoder chose, the way cut least so far (few points) or the one it names
    let axis = 0;
    if (level < 6) axis = (last + 1) % dims;
    else if (left < 64) { for (let a = 1; a < dims; a++) if (levels[axis] > levels[a]) axis = a; }
    else axis = ways.bits(4);
    if (axis >= dims) fail('a cut along a way the points do not have');
    const bitsLeft = length - levels[axis];
    if (bitsLeft === 0) { for (let i = 0; i < left; i++) put(base); continue; }      // a box of one place: every point in it is there
    if (left <= 2) {
      // one point or two: what is left of each of their numbers, written out
      for (let i = 0; i < left; i++) {
        for (let j = 0, a = axis; j < dims; j++, a = (a + 1) % dims) { const n = length - levels[a]; p[a] = (base[a] | (n ? rest.bits(n) : 0)) >>> 0; }
        put(p);
      }
      continue;
    }
    // how many of the points fall in each half: half of them, less a number, and a bit for which half has the fewer
    const number = numbers.bits(31 - Math.clz32(left));
    let first = left >> 1;
    if (first < number) fail('a box cut into halves that do not add up');
    first -= number;
    let second = left - first;
    if (first !== second && !halves.bit()) { const swap = first; first = second; second = swap; }
    undo.push([depth, axis, levels[axis], base[axis]]);
    levels[axis]++; base[axis] += bitsLeft > 31 ? 0x80000000 : 1 << (bitsLeft - 1);
    if (first) stack.push([first, axis, depth]);
    if (second) stack.push([second, axis, depth + 1]);
    depth++;
  }
  if (done !== count) fail('a tree with fewer points than it says');
  return out;
}
// the whole cloud: how many points, what each carries, then for each group its tree and what turns the tree's whole numbers back
function cloud(r, most) {
  const points = r.i32();
  if (points < 0 || points > most * 3) fail('a point cloud with more points than a file of its size can hold');
  const groups = [], attributes = [];
  for (let i = r.u8(); i > 0; i--) groups.push([]);
  for (const g of groups) for (let j = r.varint(); j > 0; j--) { const a = { type: r.u8(), dataType: r.u8(), components: r.u8(), normalized: r.u8() > 0, id: r.varint() }; if (!a.components) fail('an attribute of no numbers'); g.push(a); }
  for (const g of groups) {
    const level = r.u8();
    if (level > 6) fail('a k-d tree packed harder than the format knows how');
    let dims = 0;
    for (const a of g) { if (!(a.dataType >= 1 && a.dataType <= 6) && a.dataType !== 9) fail('a k-d tree of numbers that are neither whole nor floats of thirty-two bits'); a.at = dims; dims += a.components; }
    if (!dims) continue;
    const rows = tree(r, dims, level, points);
    // floats were kept as whole numbers between their least and their most; whole numbers below zero were moved up by their least
    for (const a of g) if (a.dataType === 9) { a.min = []; for (let k = 0; k < a.components; k++) a.min.push(r.f32()); a.range = r.f32(); a.bits = r.u8(); if (a.bits > 31) fail('numbers quantised to more bits than there can be'); }
    for (const a of g) if (a.dataType === 1 || a.dataType === 3 || a.dataType === 5) { a.least = []; for (let k = 0; k < a.components; k++) { const v = r.varint(); a.least.push(v % 2 ? -Math.floor(v / 2) - 1 : v / 2); } }
    for (const a of g) {
      const A = ARRAYS[a.dataType], data = new A(points * a.components), step = a.dataType === 9 ? a.range / (2 ** a.bits - 1) : 0;
      for (let i = 0; i < points; i++) for (let k = 0; k < a.components; k++) { const v = rows[i * dims + a.at + k]; data[i * a.components + k] = a.dataType === 9 ? a.min[k] + v * step : a.least ? v + a.least[k] : v; }
      attributes.push({ id: a.id, type: TYPES[a.type] || 'generic', components: a.components, normalized: a.normalized, data });
    }
  }
  return { points, faces: new Uint32Array(0), attributes };
}

function reader(d) {
  let p = 0;
  const need = (n) => { if (n < 0 || p + n > d.length) fail('a file that ends before it says it does'); };
  const r = {
    u8() { need(1); return d[p++]; },
    i8() { need(1); return (d[p++] << 24) >> 24; },
    u32() { need(4); p += 4; return (d[p - 4] | (d[p - 3] << 8) | (d[p - 2] << 16) | (d[p - 1] << 24)) >>> 0; },
    i32() { return r.u32() | 0; },
    f32() { need(4); p += 4; return new DataView(d.buffer, d.byteOffset + p - 4, 4).getFloat32(0, true); },
    // a number in sevens of bits, the low ones first
    varint() { let v = 0, k = 1; for (;;) { const b = r.u8(); v += (b & 127) * k; if (b < 128) return v; k *= 128; if (k > 2 ** 49) fail('a number that does not end'); } },
    bytes(n) { need(n); p += n; return d.subarray(p - n, p); },
    // bits from here on, the low bit of each byte first; done() steps over the bytes they took
    bits() { const from = p; let b = 0; return { read(n) { let v = 0; for (let k = 0; k < n; k++, b++) v |= ((d[from + (b >> 3)] >> (b & 7)) & 1) << k; return v >>> 0; }, done() { need((b + 7) >> 3); p = from + ((b + 7) >> 3); } }; },
  };
  return r;
}

// ── the arithmetic coder (rANS), read from the end of its bytes towards their start ──────────
// yes-or-no answers, each as likely to be no as `zero` in 256
function coin(d, zero) {
  let n = d.length;
  if (!n) fail('a coded section with nothing in it');
  const more = d[n - 1] >> 6;
  if (more > 2 || n < more + 1) fail('a coded section that does not begin as one');
  n -= more + 1;
  let state = 4096 + ((d[n] | (more > 0 ? d[n + 1] << 8 : 0) | (more > 1 ? d[n + 2] << 16 : 0)) & (more === 0 ? 0x3f : more === 1 ? 0x3fff : 0x3fffff));
  const p = 256 - zero;
  return () => {
    if (state < 4096 && n > 0) state = state * 256 + d[--n];
    const q = state >>> 8, rem = state & 255;
    if (rem < p) { state = q * p + rem; return 1; }
    state = state - q * p - p;
    return 0;
  };
}
const readCoin = (r) => { const zero = r.u8(), n = r.varint(); return coin(r.bytes(n), zero); };

// `count` numbers, sent either as how many bits each takes (and then the bits), or each as a symbol of its own
function symbols(r, count, components) {
  const out = new Uint32Array(count), scheme = r.u8();
  if (scheme > 1) fail('numbers coded in a way that is not known');
  const bits = scheme ? r.u8() : 5;
  if (scheme && (bits < 1 || bits > 18)) fail('numbers coded with a table of a size the format does not use');
  const precisionBits = Math.min(20, Math.max(12, (3 * bits) >> 1)), precision = 1 << precisionBits, base = precision * 4;
  // how likely each symbol is, as it is sent, and from that which symbol each slot of the coder's range belongs to
  const n = r.varint();
  if (n > 1 << 20) fail('a table of more symbols than there can be');
  const prob = new Uint32Array(n), start = new Uint32Array(n), slot = precision > 65536 || n > 65535 ? new Uint32Array(precision) : new Uint16Array(precision);
  for (let i = 0; i < n; i++) {
    const b = r.u8(), extra = b & 3;
    if (extra === 3) { if (i + (b >> 2) >= n) fail('a table that runs past its end'); i += b >> 2; continue; }
    let v = b >> 2;
    for (let j = 0; j < extra; j++) v |= r.u8() << (8 * (j + 1) - 2);
    prob[i] = v;
  }
  for (let i = 0, at = 0; i < n; i++) { start[i] = at; if (at + prob[i] > precision) fail('a table whose chances add up to more than all'); slot.fill(i, at, at + prob[i]); at += prob[i]; }
  const d = r.bytes(r.varint());
  if (!count) return out;
  if (!n) fail('numbers with no table to read them by');
  let at = d.length;
  if (!at) fail('a coded section with nothing in it');
  const more = d[at - 1] >> 6;
  if (at < more + 1) fail('a coded section that does not begin as one');
  at -= more + 1;
  let state = base + (((d[at] | (more > 0 ? d[at + 1] << 8 : 0) | (more > 1 ? d[at + 2] << 16 : 0) | (more > 2 ? d[at + 3] << 24 : 0)) & [0x3f, 0x3fff, 0x3fffff, 0x3fffffff][more]) >>> 0);
  const one = () => {
    while (state < base && at > 0) state = state * 256 + d[--at];
    const rem = state & (precision - 1), s = slot[rem];
    state = (state >>> precisionBits) * prob[s] + rem - start[s];
    return s;
  };
  if (scheme) { for (let i = 0; i < count; i++) out[i] = one(); return out; }
  const b = r.bits();
  for (let i = 0; i < count; i += components) { const size = one(); if (size > 32) fail('a number of more than thirty-two bits'); for (let j = 0; j < components && i + j < count; j++) out[i + j] = b.read(size); }
  b.done();
  return out;
}

// ── a mesh as corners: three a face, each knowing its point and the corner across its far edge ──
const next = (c) => (c % 3 === 2 ? c - 2 : c + 1), prev = (c) => (c % 3 ? c - 1 : c + 2);
// the same point's corner in the face to the left, and to the right (−1 where the surface ends)
const left = (t, c) => { const o = t.o[next(c)]; return o < 0 ? -1 : next(o); };
const right = (t, c) => { const o = t.o[prev(c)]; return o < 0 ? -1 : prev(o); };

// The triangles, told as a walk: one letter a triangle, read from the last one back
function edgebreaker(r, room0) {
  const kind = r.u8();
  if (kind !== 0 && kind !== 2) fail(kind === 1 ? 'a walk told in the predictive way, which is not read (no tool has written it for years)' : 'a walk told in a way that is not known');
  const told = r.varint(), nf = r.varint(), nData = r.u8(), nSym = r.varint(), nSplitSym = r.varint();
  if (nf > room0) fail('a walk of more faces than a file of its size can hold');
  if (told > nf * 3 || nSym > nf || nf > nSym + Math.floor(nSym / 3) || nSplitSym > nSym) fail('a walk whose counts do not agree with one another');
  const room = told + nSplitSym, nc = nf * 3;
  // where the walk split in two and came back together
  const splits = [], nSplits = r.varint();
  if (nSplits > nf) fail('more splits than faces');
  for (let i = 0, last = 0; i < nSplits; i++) { const source = last + r.varint(), back = r.varint(); if (back > source) fail('a split that points before the walk began'); splits.push({ source, split: source - back, edge: 0 }); last = source; }
  if (nSplits) { const b = r.bits(); for (const s of splits) s.edge = b.read(1); b.done(); }
  // the letters, the faces walks began from, and where each attribute's surface is cut
  let letters = null;
  if (kind === 0) { const d = r.bytes(r.varint()); let b = 0; letters = (n) => { let v = 0; for (let k = 0; k < n; k++, b++) v |= ((d[b >> 3] >> (b & 7)) & 1) << k; return v; }; }
  const began = readCoin(r), cut = [];
  for (let a = 0; a < nData; a++) cut.push(readCoin(r));
  const groups = [], waiting = [];
  if (kind === 2) for (let i = 0; i < 6; i++) { const n = r.varint(); if (n > nf) fail('more letters than faces'); groups.push(n ? symbols(r, n, 1) : null); waiting.push(n); }

  const o = new Int32Array(nc).fill(-1), v = new Int32Array(nc).fill(-1), lm = new Int32Array(room).fill(-1), hole = new Uint8Array(room).fill(1), meet = kind === 2 ? new Int32Array(room) : null;
  const t = { o, v };
  const pair = (a, b) => { o[a] = b; o[b] = a; };
  const broken = () => fail('a walk that does not make a surface');
  const stack = [], reopened = new Map(), gone = [];
  let verts = 0, group = -1;
  const point = () => { if (verts >= room) fail('a walk with more points than it says'); return verts++; };
  for (let s = 0; s < nSym; s++) {
    const c = 3 * s;
    let letter;
    if (kind === 0) { letter = letters(1); if (letter) letter |= letters(2) << 1; }
    else if (group < 0) letter = 7;
    else { if (--waiting[group] < 0) broken(); letter = [0, 1, 3, 5, 7][groups[group][waiting[group]]]; }
    let check = false;
    if (letter === 0) {                                      // C: a face that closes in on a point already ringed on one side
      if (!stack.length) broken();
      const a = stack[stack.length - 1], x = v[next(a)];
      let b = prev(a);
      for (let steps = 0; o[b] >= 0; b = prev(o[b])) if (++steps > nc) broken();
      if (a === b || o[a] >= 0) broken();
      pair(a, c + 1); pair(b, c + 2);
      const far = v[prev(a)], near = v[next(b)];
      if (x === far || x === near) broken();
      v[c] = x; v[c + 1] = near; v[c + 2] = far; lm[far] = c + 2; hole[x] = 0;
      stack[stack.length - 1] = c;
      if (meet) { meet[near]++; meet[far]++; }
    } else if (letter === 1) {                               // S: a face that joins two open edges, and with them two points into one
      const b = stack.pop(), again = reopened.get(s);
      if (b === undefined) broken();
      if (again !== undefined) stack.push(again);
      if (!stack.length) broken();
      const a = stack[stack.length - 1];
      if (a === b || o[a] >= 0 || o[b] >= 0) broken();
      pair(a, c + 2); pair(b, c + 1);
      const keep = v[prev(a)], drop = v[next(b)], far = v[prev(b)];
      v[c] = keep; v[c + 1] = v[next(a)]; v[c + 2] = far; lm[far] = c + 2;
      if (meet) meet[keep] += meet[drop];
      lm[keep] = lm[drop];
      for (let k = next(b), steps = 0; k >= 0; k = left(t, k)) { v[k] = keep; if (++steps > nc) broken(); }
      lm[drop] = -1; gone.push(drop);
      stack[stack.length - 1] = c;
      if (meet) { meet[v[c + 1]]++; meet[far]++; }
    } else if (letter === 5 || letter === 3) {               // R, L: a face on an open edge, with one new point
      if (!stack.length) broken();
      const a = stack[stack.length - 1];
      if (o[a] >= 0) broken();
      const tip = letter === 5 ? c + 2 : c + 1, l = letter === 5 ? c + 1 : c, rr = letter === 5 ? c : c + 2;
      pair(tip, a);
      const fresh = point(), old = v[prev(a)];
      v[tip] = fresh; lm[fresh] = tip; v[rr] = old; lm[old] = rr; v[l] = v[next(a)];
      stack[stack.length - 1] = c; check = true;
      if (meet) { meet[v[rr]]++; meet[v[l]]++; meet[fresh] += 2; }
    } else if (letter === 7) {                               // E: a face on its own, three new points
      for (let k = 0; k < 3; k++) { const fresh = point(); v[c + k] = fresh; lm[fresh] = c + k; if (meet) meet[fresh] += 2; }
      stack.push(c); check = true;
    } else broken();
    if (meet) group = Math.min(7, Math.max(2, meet[v[c + 1]])) - 2;      // the next letter is read from the letters kept for points that so many faces meet at
    if (check) for (const from = nSym - s - 1; splits.length && splits[splits.length - 1].source >= from;) {
      const e = splits.pop(), top = stack[stack.length - 1];
      if (e.source > from) broken();
      reopened.set(nSym - e.split - 1, e.edge ? next(top) : prev(top));
    }
  }
  // the face each walk began from, where it was not at the surface's edge
  let faces = nSym;
  while (stack.length) {
    const a = stack.pop();
    if (!began()) continue;
    if (faces >= nf) fail('a walk with more faces than it says');
    let b = prev(a), d = next(a);
    for (let steps = 0; o[b] >= 0; b = prev(o[b])) if (++steps > nc) broken();
    for (let steps = 0; o[d] >= 0; d = next(o[d])) if (++steps > nc) broken();
    if (a === b || a === d || b === d || o[a] >= 0) broken();
    const c = 3 * faces++;
    pair(c, a); pair(c + 1, b); pair(c + 2, d);
    v[c] = v[next(b)]; v[c + 1] = v[next(d)]; v[c + 2] = v[next(a)];
    hole[v[c]] = hole[v[c + 1]] = hole[v[c + 2]] = 0;
  }
  if (faces !== nf) fail('a walk with fewer faces than it says');
  // points that were joined into others leave their numbers to the last ones
  for (const dead of gone) {
    let from = verts - 1;
    while (from >= 0 && lm[from] < 0) from = --verts - 1;
    if (from < dead) continue;
    for (let k = lm[from], first = k, leftwards = true, steps = 0; k >= 0;) {
      if (v[k] !== from || ++steps > nc) broken();
      v[k] = dead;
      if (!leftwards) k = right(t, k);
      else { k = left(t, k); if (k < 0) { k = right(t, first); leftwards = false; } else if (k === first) k = -1; }
    }
    lm[dead] = lm[from]; lm[from] = -1; hole[dead] = hole[from]; hole[from] = 0; verts--;
  }
  // a point on the surface's edge is known by its leftmost corner
  for (let x = 0; x < verts; x++) if (hole[x] && lm[x] >= 0) { let c = lm[x], k = left(t, c), steps = 0; while (k >= 0 && k !== lm[x]) { c = k; k = left(t, k); if (++steps > nc) broken(); } if (k < 0) lm[x] = c; }
  t.left = lm.subarray(0, verts); t.n = verts;

  // an attribute that changes across an edge (a seam) has a surface of its own, cut along those edges
  const data = [];
  for (let a = 0; a < nData; a++) data.push({ seam: new Uint8Array(nc), touched: new Uint8Array(verts) });
  const mark = (d, c) => { for (const k of o[c] >= 0 ? [c, o[c]] : [c]) { d.seam[k] = 1; d.touched[v[next(k)]] = d.touched[v[prev(k)]] = 1; } };
  if (nData) for (let c = 0; c < nc; c++) {
    if (o[c] < 0) { for (const d of data) mark(d, c); continue; }
    if (((o[c] / 3) | 0) < ((c / 3) | 0)) continue;
    for (let a = 0; a < nData; a++) if (cut[a]()) mark(data[a], c);
  }
  for (const d of data) {
    const ao = o.slice(), av = new Int32Array(nc).fill(-1), al = [], cutT = { o: ao, v: av };
    for (let c = 0; c < nc; c++) if (d.seam[c]) ao[c] = -1;
    let count = 0;
    for (let x = 0; x < verts; x++) {
      const c = lm[x];
      if (c < 0) continue;
      let id = count++, first = c;
      if (d.touched[x]) for (let k = left(cutT, first), steps = 0; k >= 0; k = left(cutT, k)) { first = k; if (k === c || ++steps > nc) broken(); }
      av[first] = id; al.push(first);
      for (let k = right(t, first), steps = 0; k >= 0 && k !== first; k = right(t, k)) { if (d.seam[next(k)]) { id = count++; al.push(k); } av[k] = id; if (++steps > nc) broken(); }
    }
    cutT.left = Int32Array.from(al); cutT.n = count;
    d.table = cutT;
  }
  // points: a corner of the surface, split wherever any attribute is cut there
  if (!nData) return { nf, table: t, data, points: verts, cornerPoint: v };
  const cornerPoint = new Int32Array(nc).fill(-1);
  let points = 0;
  for (let x = 0; x < verts; x++) {
    let c = lm[x];
    if (c < 0) continue;
    let first = c;
    if (!hole[x]) search: for (const d of data) {
      if (!d.touched[x]) continue;
      for (let k = right(t, c), steps = 0; k !== c; k = right(t, k)) { if (k < 0 || ++steps > nc) broken(); if (d.table.v[k] !== d.table.v[c]) { first = k; break search; } }
    }
    c = first; cornerPoint[c] = points++;
    for (let before = c, k = right(t, c), steps = 0; k >= 0 && k !== first; before = k, k = right(t, k)) {
      let seam = false;
      for (const d of data) if (d.table.v[k] !== d.table.v[before]) { seam = true; break; }
      cornerPoint[k] = seam ? points++ : cornerPoint[before];
      if (++steps > nc) broken();
    }
  }
  return { nf, table: t, data, points, cornerPoint };
}

// The order in which a surface's points are told: a walk from each face not yet reached. `byDegree`: the other walk, which
// goes first to the points most of whose neighbours are known.
function walk(t, nf, byDegree) {
  const seenF = new Uint8Array(nf), seenV = new Uint8Array(t.n), order = [], entry = new Int32Array(t.n).fill(NEVER);
  const see = (x, c) => { if (x < 0) fail('a surface with a corner that has no point'); seenV[x] = 1; entry[x] = order.length; order.push(c); };
  const edge = (x) => { const c = t.left[x]; return c < 0 || left(t, c) < 0; };
  const done = (c) => c < 0 || seenF[(c / 3) | 0] === 1;
  const degree = byDegree ? new Int32Array(t.n) : null, stacks = [[], [], []];
  let best = 0;
  const weigh = (c) => { const x = t.v[c]; return seenV[x] ? 0 : ++degree[x] > 1 ? 1 : 2; };
  const put = (c, w) => { stacks[w].push(c); if (w < best) best = w; };
  const take = () => { for (let i = best; i < 3; i++) if (stacks[i].length) { best = i; return stacks[i].pop(); } return -1; };
  for (let f = 0; f < nf; f++) {
    let c = 3 * f;
    if (seenF[f]) continue;
    for (const k of byDegree ? [next(c), prev(c), c] : [next(c), prev(c)]) if (!seenV[t.v[k]]) see(t.v[k], k);
    if (byDegree) {
      stacks[0].push(c); best = 0;
      while ((c = take()) >= 0) {
        if (seenF[(c / 3) | 0]) continue;
        for (;;) {
          seenF[(c / 3) | 0] = 1;
          if (!seenV[t.v[c]]) see(t.v[c], c);
          const rc = t.o[next(c)], lc = t.o[prev(c)], rDone = done(rc);
          if (!done(lc)) { const w = weigh(lc); if (rDone && w <= best) { c = lc; continue; } put(lc, w); }
          if (!rDone) { const w = weigh(rc); if (w <= best) { c = rc; continue; } put(rc, w); }
          break;
        }
      }
      continue;
    }
    const stack = [c];
    while (stack.length) {
      c = stack[stack.length - 1];
      if (done(c)) { stack.pop(); continue; }
      for (;;) {
        seenF[(c / 3) | 0] = 1;
        const x = t.v[c];
        if (!seenV[x]) { const atEdge = edge(x); see(x, c); if (!atEdge) { c = t.o[next(c)]; if (c < 0) fail('a surface that ends where it should not'); continue; } }
        const rc = t.o[next(c)], lc = t.o[prev(c)];
        if (done(rc)) { if (done(lc)) { stack.pop(); break; } c = lc; }
        else if (done(lc)) c = rc;
        else { stack[stack.length - 1] = lc; stack.push(rc); break; }
      }
    }
  }
  return { order: Int32Array.from(order), entry };
}

// ── normals on the octahedron ─────────────────────────────────────────────────────────────
// a unit vector is kept as two whole numbers: where it lands on an octahedron unfolded to a square
function octa(bits) {
  const full = (1 << bits) - 1, max = full - 1, centre = max >> 1;
  const invert = (p) => {
    const ss = p[0] >= 0 && p[1] >= 0 ? 1 : p[0] <= 0 && p[1] <= 0 ? -1 : p[0] > 0 ? 1 : -1, st = p[0] >= 0 && p[1] >= 0 ? 1 : p[0] <= 0 && p[1] <= 0 ? -1 : p[1] > 0 ? 1 : -1;
    const cs = ss * centre, ct = st * centre;
    let s = 2 * p[0] - cs, u = 2 * p[1] - ct;
    if (ss * st >= 0) { const x = s; s = -u; u = -x; } else { const x = s; s = u; u = x; }
    p[0] = ((s + cs) / 2) | 0; p[1] = ((u + ct) / 2) | 0;
  };
  const turn = (p, n) => { const [a, b] = p; if (n === 1) { p[0] = b; p[1] = -a; } else if (n === 2) { p[0] = -a; p[1] = -b; } else if (n === 3) { p[0] = -b; p[1] = a; } };
  const wrap = (x) => (x > centre ? x - full : x < -centre ? x + full : x);
  return {
    centre, max,
    // a guess and how far the truth lies from it → the truth, both as places on the square
    correct(gs, gt, cs, ct, out, at) {
      const p = [gs - centre, gt - centre], inside = Math.abs(p[0]) + Math.abs(p[1]) <= centre;
      if (!inside) invert(p);
      const low = (p[0] === 0 && p[1] === 0) || (p[0] < 0 && p[1] <= 0);
      const turns = p[0] === 0 ? (p[1] === 0 ? 0 : p[1] > 0 ? 3 : 1) : p[0] > 0 ? (p[1] >= 0 ? 2 : 1) : p[1] <= 0 ? 0 : 3;
      if (!low) turn(p, turns);
      p[0] = wrap(p[0] + cs); p[1] = wrap(p[1] + ct);
      if (!low) turn(p, (4 - turns) % 4);
      if (!inside) invert(p);
      out[at] = p[0] + centre; out[at + 1] = p[1] + centre;
    },
    // a vector of whole numbers → its place on the square
    place(x, y, z) {
      let s, u;
      if (x >= 0) { s = y + centre; u = z + centre; } else { s = y < 0 ? Math.abs(z) : max - Math.abs(z); u = z < 0 ? Math.abs(y) : max - Math.abs(y); }
      if ((s === 0 && u === 0) || (s === 0 && u === max) || (s === max && u === 0)) { s = max; u = max; }
      else if (s === 0 && u > centre) u = centre - (u - centre);
      else if (s === max && u < centre) u = centre + (centre - u);
      else if (u === max && s < centre) s = centre + (centre - s);
      else if (u === 0 && s > centre) s = centre - (s - centre);
      return [s, u];
    },
    // a place on the square → the unit vector
    vector(s, u, out, at) {
      let y = s * (2 / max) - 1, z = u * (2 / max) - 1;
      const x = 1 - Math.abs(y) - Math.abs(z), fold = Math.max(0, -x);
      y += y < 0 ? fold : -fold; z += z < 0 ? fold : -fold;
      const len = x * x + y * y + z * z, k = len < 1e-6 ? 0 : 1 / Math.sqrt(len);
      out[at] = x * k; out[at + 1] = y * k; out[at + 2] = z * k;
    },
  };
}
const octaBits = (maxQ) => { if (maxQ % 2 === 0) fail('normals kept in a way the format does not use'); const bits = 32 - Math.clz32(maxQ); if (bits < 2 || bits > 30) fail('normals kept with more bits, or fewer, than there can be'); return bits; };

// whole-number arithmetic the way the format does it: past what a JavaScript number keeps exactly, with BigInt
const safe = Number.isSafeInteger;
const mulDiv = (a, b, c) => (safe(a * b) ? Math.trunc((a * b) / c) : Number((BigInt(a) * BigInt(b)) / BigInt(c)));
const root = (n) => { let x = Math.floor(Math.sqrt(n)); while (x * x > n) x--; while ((x + 1) * (x + 1) <= n) x++; return x; };
const rootBig = (n) => { let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; };

// ── the numbers one attribute keeps: whole numbers, each told as its distance from a guess ───
function integers(r, att, n, mesh, dec) {
  const comps = att.decoder === 3 ? 2 : att.components, count = n * comps;
  const method = r.i8(), eb = !!mesh.table;
  if (method < -2 || method > 6 || method === -1) fail('a way of guessing that is not known');
  const how = method === -2 ? -1 : r.i8();
  if (method !== -2 && how !== (att.decoder === 3 ? 3 : 1)) fail(how === 2 ? 'normals corrected in the older way, which is not read' : 'guesses corrected in a way that is not read');
  if (eb && (method === 2 || method === 3)) fail('a way of guessing that only old files use, which is not read');
  if (att.decoder === 3 ? eb && method !== 0 && method !== 6 && method !== -2 : method === 6) fail('a way of guessing that does not go with what is guessed');
  let raw;
  if (r.u8()) raw = symbols(r, count, comps);
  else {
    const size = r.u8();
    if (size < 1 || size > 4) fail('whole numbers of a size that is not read');
    const d = r.bytes(size * count);
    raw = new Uint32Array(count);
    for (let i = 0; i < count; i++) for (let k = 0; k < size; k++) raw[i] |= d[i * size + k] << (8 * k);
  }
  const out = new Int32Array(count);
  if (how === 3) out.set(raw); else for (let i = 0; i < count; i++) out[i] = (raw[i] >>> 1) ^ -(raw[i] & 1);
  if (method === -2) return out;
  // what the guessing needs that is kept beside the numbers (a mesh told in order has no surface to guess from: each number from the one before)
  const guess = !eb ? 0 : method, t = dec.table, order = dec.order, entry = dec.entry;
  let crease = null, turned = null, flips = null;
  if (guess === 4) { crease = []; for (let i = 0; i < 4; i++) { const k = r.varint(); if (k > n * 4) fail('more creases than there are edges to guess across'); const flags = new Uint8Array(k); if (k) { const c = readCoin(r); for (let j = 0; j < k; j++) flags[j] = c(); } crease.push(flags); } }
  if (guess === 5) { const k = r.i32(); if (k < 0 || k > n) fail('more turns than texture coordinates'); const c = readCoin(r); turned = new Uint8Array(k); for (let i = 0, last = 1; i < k; i++) { if (!c()) last ^= 1; turned[i] = last; } }
  let lo = 0, hi = 0, span = 0, oct = null;
  if (how === 1) { lo = r.i32(); hi = r.i32(); span = 1 + hi - lo; }
  else { oct = octa(octaBits(r.i32())); r.i32(); }
  if (guess === 6) { const c = readCoin(r); flips = new Uint8Array(n); for (let i = 0; i < n; i++) flips[i] = c(); }
  if (!count) return out;
  // a guess and the distance told → the number
  const g = new Int32Array(comps);
  const settle = oct
    ? (at) => oct.correct(g[0], g[1], out[at], out[at + 1], out, at)
    : (at) => { for (let k = 0; k < comps; k++) { let x = (g[k] > hi ? hi : g[k] < lo ? lo : g[k]) + out[at + k]; if (x > hi) x -= span; else if (x < lo) x += span; out[at + k] = x; } };
  const fromBefore = (e) => { for (let k = 0; k < comps; k++) g[k] = e ? out[(e - 1) * comps + k] : 0; };
  // across the far edge of a triangle: the fourth corner of the parallelogram the three known ones make
  const across = (e, c, to) => {
    const oc = t.o[c];
    if (oc < 0) return false;
    const a = entry[t.v[oc]], b = entry[t.v[next(oc)]], d = entry[t.v[prev(oc)]];
    if (a >= e || b >= e || d >= e) return false;
    for (let k = 0; k < comps; k++) to[k] = out[b * comps + k] + out[d * comps + k] - out[a * comps + k];
    return true;
  };
  // where the point an entry belongs to keeps its position (whole numbers, before they are made lengths)
  const pos = mesh.pos, I = pos && pos.ints;
  const where = (e) => { if (e === NEVER) fail('a guess from a point that is not there'); return (pos.map ? pos.map[dec.pointOf[e]] : dec.pointOf[e]) * 3; };
  if ((guess === 5 || guess === 6) && !pos) fail('numbers guessed from positions, in a file that keeps no positions before them');
  if (guess === 5 && comps !== 2) fail('texture coordinates that are not two numbers');

  if (guess === 0) for (let e = 0; e < n; e++) { fromBefore(e); settle(e * comps); }
  else if (guess === 1) for (let e = 0; e < n; e++) { if (!e || !across(e, order[e], g)) fromBefore(e); settle(e * comps); }
  else if (guess === 4) {
    const some = [0, 1, 2, 3].map(() => new Int32Array(comps)), used = [0, 0, 0, 0], sum = new Float64Array(comps);
    for (let e = 0; e < n; e++) {
      let found = 0;
      if (e) for (let c = order[e], start = c, first = true, steps = 0; c >= 0;) {
        if (across(e, c, some[found]) && ++found === 4) break;
        c = first ? left(t, c) : right(t, c);
        if (c === start || ++steps > t.v.length) break;
        if (c < 0 && first) { first = false; c = right(t, start); }
      }
      let kept = 0;
      sum.fill(0);
      for (let i = 0; i < found; i++) { const flags = crease[found - 1]; if (used[found - 1] >= flags.length) fail('a guess with no word on which edges are creases'); if (!flags[used[found - 1]++]) { kept++; for (let k = 0; k < comps; k++) sum[k] += some[i][k]; } }
      if (!kept) fromBefore(e); else for (let k = 0; k < comps; k++) g[k] = Math.trunc(sum[k] / kept);
      settle(e * comps);
    }
  } else if (guess === 5) {
    // a texture coordinate from the triangle's shape: the corner's place over the far edge, kept in proportion
    let turn = turned.length;
    for (let e = 0; e < n; e++) {
      const c = order[e], ne = entry[t.v[next(c)]], pe = entry[t.v[prev(c)]];
      let known = false;
      if (pe < e && ne < e) {
        const nu = out[ne * 2], nv = out[ne * 2 + 1], pu = out[pe * 2], pv = out[pe * 2 + 1];
        if (nu === pu && nv === pv) { g[0] = pu; g[1] = pv; known = true; }
        else {
          const T = where(e), N = where(ne), P = where(pe);
          const ax = I[P] - I[N], ay = I[P + 1] - I[N + 1], az = I[P + 2] - I[N + 2], len = ax * ax + ay * ay + az * az;
          if (len) {
            if (!turn) fail('a texture coordinate with no word on which side it lies');
            const side = turned[--turn], bx = I[T] - I[N], by = I[T + 1] - I[N + 1], bz = I[T + 2] - I[N + 2], dot = ax * bx + ay * by + az * bz, du = pu - nu, dv = pv - nv;
            const xu = nu * len + dot * du, xv = nv * len + dot * dv;
            const cx = I[T] - (I[N] + Math.trunc((dot * ax) / len)), cy = I[T + 1] - (I[N + 1] + Math.trunc((dot * ay) / len)), cz = I[T + 2] - (I[N + 2] + Math.trunc((dot * az) / len)), off = cx * cx + cy * cy + cz * cz;
            let exact = safe(len) && safe(nu * len) && safe(nv * len) && safe(dot * du) && safe(dot * dv) && safe(xu) && safe(xv) && safe(dot * ax) && safe(dot * ay) && safe(dot * az) && safe(off) && safe(off * len);
            if (exact) {
              const far = root(off * len), su = dv * far, sv = -du * far, U = side ? xu + su : xu - su, V = side ? xv + sv : xv - sv;
              exact = safe(su) && safe(sv) && safe(U) && safe(V);
              if (exact) { g[0] = Math.trunc(U / len); g[1] = Math.trunc(V / len); }
            }
            if (!exact) {
              // the same sums in whole numbers of sixty-four bits, which is what every encoder does them in: where a product
              // runs past that, it wraps round, and the guess the encoder corrected was made from the wrapped one
              const B = BigInt, w = (x) => B.asIntN(64, x), L = B(len), D = B(dot), X = [0, 1, 2].map((k) => B(I[T + k]) - (B(I[N + k]) + w(D * B(I[P + k] - I[N + k])) / L));
              const far = rootBig(B.asUintN(64, w(X[0] * X[0] + X[1] * X[1] + X[2] * X[2]) * L)), U = w(B(nu) * L + D * B(du)), V = w(B(nv) * L + D * B(dv)), su = w(B(dv) * far), sv = w(-B(du) * far);
              g[0] = Number(B.asIntN(32, w(side ? U + su : U - su) / L)); g[1] = Number(B.asIntN(32, w(side ? V + sv : V - sv) / L));
            }
            known = true;
          }
        }
      }
      if (!known) { const from = ne < e ? ne : e ? e - 1 : -1; g[0] = from < 0 ? 0 : out[from * 2]; g[1] = from < 0 ? 0 : out[from * 2 + 1]; }
      settle(e * 2);
    }
  } else if (guess === 6) {
    // a normal from the faces round the point: their normals, added up
    for (let e = 0; e < n; e++) {
      const c0 = order[e], C = where(entry[t.v[c0]]);
      let x = 0, y = 0, z = 0;
      for (let c = c0, leftwards = true, steps = 0; c >= 0;) {
        const A = where(entry[t.v[next(c)]]), B = where(entry[t.v[prev(c)]]);
        const ax = I[A] - I[C], ay = I[A + 1] - I[C + 1], az = I[A + 2] - I[C + 2], bx = I[B] - I[C], by = I[B + 1] - I[C + 1], bz = I[B + 2] - I[C + 2];
        x += ay * bz - az * by; y += az * bx - ax * bz; z += ax * by - ay * bx;
        if (++steps > t.v.length) fail('a surface that goes round a point without end');
        if (!leftwards) c = right(t, c);
        else { c = left(t, c); if (c < 0) { c = right(t, c0); leftwards = false; } else if (c === c0) c = -1; }
      }
      let sum = Math.abs(x) + Math.abs(y) + Math.abs(z);
      if (sum > 1 << 29) { const q = Math.trunc(sum / (1 << 29)); x = Math.trunc(x / q); y = Math.trunc(y / q); z = Math.trunc(z / q); sum = Math.abs(x) + Math.abs(y) + Math.abs(z); }
      if (!sum) { x = oct.centre; } else { x = mulDiv(x, oct.centre, sum); y = mulDiv(y, oct.centre, sum); z = (z >= 0 ? 1 : -1) * (oct.centre - Math.abs(x) - Math.abs(y)); }
      if (flips[e]) { x = -x; y = -y; z = -z; }
      const [s, u] = oct.place(x, y, z);
      g[0] = s; g[1] = u;
      settle(e * 2);
    }
  }
  return out;
}

/**
 * Open a Draco mesh, or a point cloud told in order: → { points, faces, attributes }.
 *   faces        Uint32Array: three points a triangle (none for a point cloud)
 *   attributes   [{ id, type, components, normalized, data }]: `components` numbers a point, in the kind of array the file names
 */
export function decodeDraco(bytes) {
  const u = bytes instanceof Uint8Array ? bytes : ArrayBuffer.isView(bytes) ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : new Uint8Array(bytes);
  try { return open(u); } catch (e) { if (e instanceof RangeError) fail('a file that asks for more memory than there is: it is spoiled, or too large to open here'); throw e; }
}
function open(u) {
  const r = reader(u);
  if (u.length < 11 || String.fromCharCode(...u.subarray(0, 5)) !== 'DRACO') fail('this is not a Draco file');
  r.bytes(5);
  const major = r.u8(), minor = r.u8(), type = r.u8(), method = r.u8(), flags = r.u8() | (r.u8() << 8);
  if (type > 1) fail('a file that is neither a mesh nor a point cloud');
  // a mesh is of version 2.2, the one glTF asks for; a point cloud of 2.2 or 2.3, the two its encoders have written since
  if (major !== 2 || (minor !== 2 && !(type === 0 && minor === 3))) fail(`a file of Draco's version ${major}.${minor}: only 2.2 is read${type ? ', the one glTF asks for' : ', and 2.3 for a point cloud'}`);
  if (type === 0 && method === 1 && minor !== 3) fail('a point cloud packed as a k-d tree by an encoder older than version 2.3, whose layout is not read');
  if (method > 1) fail(type ? 'triangles told in a way that is not known' : 'a point cloud told in a way that is not known');
  if (flags & 0x8000) {                                      // notes kept beside the mesh: stepped over
    const name = () => r.bytes(r.u8());
    const notes = (depth) => { if (depth > 64) fail('notes nested without end'); for (let i = r.varint(); i > 0; i--) { name(); r.bytes(r.varint()); } for (let i = r.varint(); i > 0; i--) { name(); notes(depth + 1); } };
    for (let i = r.varint(); i > 0; i--) { r.varint(); notes(0); }
    notes(0);
  }
  // the triangles (a file names its own counts: one that names more than its bytes could ever hold is spoiled, and is not given the memory)
  const most = Math.min(1 << 28, 4096 + u.length * 256);
  let mesh, faces, points;
  if (type === 0 && method === 1) return cloud(r, most);
  if (type === 0) {
    // a point cloud told in order: how many points, and then what they carry, as a mesh told in order has it
    points = r.u32();
    if (points > most * 3) fail('a point cloud with more points than a file of its size can hold');
    faces = new Uint32Array(0);
    mesh = { nf: 0, table: null, data: [], points, cornerPoint: null };
  } else if (method === 1) {
    mesh = edgebreaker(r, most);
    points = mesh.points;
    faces = new Uint32Array(mesh.cornerPoint);
  } else {
    const nf = r.varint();
    points = r.varint();
    if (nf > most || points > most * 3) fail('a mesh with more faces or points than a file of its size can hold');
    const packed = r.u8(), n = nf * 3;
    faces = new Uint32Array(n);
    if (packed === 0) { const s = symbols(r, n, 1); for (let i = 0, last = 0; i < n; i++) { last += s[i] & 1 ? -(s[i] >>> 1) : s[i] >>> 1; faces[i] = last; } }
    else if (packed !== 1) fail('triangles listed in a way that is not known');
    else if (points < 256) faces.set(r.bytes(n));
    else if (points < 65536) { const d = r.bytes(n * 2); for (let i = 0; i < n; i++) faces[i] = d[i * 2] | (d[i * 2 + 1] << 8); }
    else if (points < 1 << 21) for (let i = 0; i < n; i++) faces[i] = r.varint();
    else for (let i = 0; i < n; i++) faces[i] = r.u32();
    for (let i = 0; i < n; i++) if (faces[i] >= points) fail('a triangle that names a point that is not there');
    mesh = { nf, table: null, data: [], points, cornerPoint: null };
  }
  // what the points carry, group by group: each group is told in an order of its own
  const groups = [], nGroups = r.u8();
  for (let i = 0; i < nGroups; i++) {
    const g = { data: -1, perCorner: 0, byDegree: 0, atts: [] };
    if (method === 1) { g.data = r.i8(); g.perCorner = r.u8(); g.byDegree = r.u8(); if (g.data >= mesh.data.length || g.perCorner > 1 || g.byDegree > 1 || (g.perCorner && (g.data < 0 || g.byDegree))) fail('a group of attributes laid out in a way that is not read'); }
    groups.push(g);
  }
  for (const g of groups) {
    for (let j = r.varint(); j > 0; j--) g.atts.push({ type: r.u8(), dataType: r.u8(), components: r.u8(), normalized: r.u8() > 0, id: r.varint(), decoder: 0 });
    for (const a of g.atts) { a.decoder = r.u8(); if (a.decoder > 3) fail('an attribute kept in a way that is not known'); if (!a.components) fail('an attribute of no numbers'); }
  }
  const attributes = [];
  for (const g of groups) {
    let n = points, map = null;
    if (method === 1) {
      const t = g.perCorner ? mesh.data[g.data].table : mesh.table, w = walk(t, mesh.nf, g.byDegree);
      g.table = t; g.order = w.order; g.entry = w.entry; n = w.order.length;
      g.pointOf = new Int32Array(n);
      for (let e = 0; e < n; e++) g.pointOf[e] = mesh.cornerPoint[w.order[e]];
      map = new Int32Array(points).fill(-1);
      for (let c = 0; c < mesh.nf * 3; c++) map[mesh.cornerPoint[c]] = w.entry[t.v[c]];
      for (let p = 0; p < points; p++) if (map[p] < 0 || map[p] >= n) fail('a point the walk never reached');
    }
    // first every attribute's numbers as they are packed, then what turns them back, then the numbers themselves
    for (const a of g.atts) {
      if (a.decoder === 0) {
        const A = ARRAYS[a.dataType];
        if (!A) fail(a.dataType === 7 || a.dataType === 8 || a.dataType === 10 ? 'numbers of sixty-four bits, which are not read' : 'numbers of a kind that is not known');
        const d = r.bytes(n * a.components * A.BYTES_PER_ELEMENT);
        a.values = new A(d.slice().buffer);
      } else {
        a.ints = integers(r, a, n, mesh, g);
        if (a.type === 0 && a.components === 3 && !mesh.pos) mesh.pos = { ints: a.ints, map };
      }
    }
    for (const a of g.atts) {
      if (a.decoder === 3) a.bits = r.u8();
      else if (a.decoder === 2) { a.min = []; for (let k = 0; k < a.components; k++) a.min.push(r.f32()); a.range = r.f32(); a.bits = r.u8(); if (a.bits < 1 || a.bits > 30) fail('numbers quantised to more bits, or fewer, than there can be'); }
    }
    for (const a of g.atts) {
      let values = a.values, comps = a.components;
      if (a.decoder === 1) { const A = ARRAYS[a.dataType]; if (!A) fail('whole numbers of a kind that is not read'); values = A === Int32Array ? a.ints : new A(a.ints); }
      else if (a.decoder === 2) {
        if (a.dataType !== 9) fail('quantised numbers that are not floats');
        const step = a.range / ((1 << a.bits) - 1);
        values = new Float32Array(a.ints.length);
        for (let i = 0; i < values.length; i++) values[i] = a.min[i % comps] + a.ints[i] * step;
      } else if (a.decoder === 3) {
        if (a.dataType !== 9 || comps !== 3) fail('normals that are not three floats');
        if (a.bits < 2 || a.bits > 30) fail('normals kept with more bits, or fewer, than there can be');
        const oct = octa(a.bits);
        values = new Float32Array(n * 3);
        for (let e = 0; e < n; e++) oct.vector(a.ints[e * 2], a.ints[e * 2 + 1], values, e * 3);
      }
      let data = values;
      if (map) { data = new values.constructor(points * comps); for (let p = 0; p < points; p++) for (let k = 0; k < comps; k++) data[p * comps + k] = values[map[p] * comps + k]; }
      attributes.push({ id: a.id, type: TYPES[a.type] || 'generic', components: comps, normalized: a.normalized, data });
    }
  }
  return { points, faces, attributes };
}
