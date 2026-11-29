// @clarity-js/gl — models packed by meshoptimizer (EXT_meshopt_compression and KHR_meshopt_compression).
//
// A glTF that uses the extension keeps some of its buffer views packed: attributes (corners,
// normals, weights, the keys of an animation), triangles, or a run of indices. loadGLTF() fetches
// this file only for such a model and opens each view before it reads the numbers:
//
//   const bytes = unpackMeshopt(source, { count, byteStride, mode: 'ATTRIBUTES', filter: 'OCTAHEDRAL' })
//
// Written from the Khronos specification of the two extensions: the three bitstreams (attributes
// in versions 0 and 1, triangles, indices) and the four filters (octahedral, quaternion,
// exponential, colour). A stream that ends early, or has bytes left over, is refused.

const fail = (what) => { throw new Error('[clarity-gl] meshopt: ' + what); };

// ── attributes ────────────────────────────────────────────────────────────────────────
// Each byte of an element is kept apart from the others, as how far it is from the same byte of
// the element before. Elements come in blocks, and within a block in groups of 16; a group says
// how many bits its 16 differences take, and one that does not fit follows as a whole byte.
const BITS0 = [0, 2, 4, 8], BITS1 = [[0, 1, 2, 4], [1, 2, 4, 8]];

function attributes(src, count, stride) {
  const v1 = src[0] === 0xa1;
  if (!v1 && src[0] !== 0xa0) fail('these are not packed attributes');
  if (!stride || stride % 4 || stride > 256) fail('an element of ' + stride + ' bytes');
  const out = new Uint8Array(count * stride), tail = stride + (v1 ? stride / 4 : 0), end = src.length - tail;
  if (end < 1) fail('the stream is too short');
  const last = src.slice(end, end + stride), channels = v1 ? src.subarray(end + stride, end + tail) : null;
  const most = Math.min((8192 / stride | 0) & ~15, 256), deltas = new Uint8Array(most * stride);
  let at = 1, done = 0;
  while (done < count) {
    const n = Math.min(count - done, most), groups = (n + 15) >> 4;
    const control = v1 ? at : -1;
    if (v1) at += stride / 4;
    for (let k = 0; k < stride; k++) {
      const mode = v1 ? (src[control + (k >> 2)] >> ((k & 3) * 2)) & 3 : -1, to = k * most;
      if (mode === 2) { deltas.fill(0, to, to + n); continue; }
      if (mode === 3) { if (at + n > end) fail('the stream ends early'); deltas.set(src.subarray(at, at + n), to); at += n; continue; }
      const widths = v1 ? BITS1[mode] : BITS0, head = at;
      at += (groups + 3) >> 2;
      for (let g = 0; g < groups; g++) {
        const bits = widths[(src[head + (g >> 2)] >> ((g & 3) * 2)) & 3], o = to + g * 16;
        if (at > end) fail('the stream ends early');
        if (bits === 0) { for (let i = 0; i < 16 && g * 16 + i < most; i++) deltas[o + i] = 0; continue; }
        if (bits === 8) { for (let i = 0; i < 16; i++) if (g * 16 + i < most) deltas[o + i] = src[at + i]; at += 16; continue; }
        const sentinel = (1 << bits) - 1;
        let extra = at + bits * 2;                      // the whole bytes follow the 16 small ones
        for (let i = 0; i < 16; i++) {
          const byte = src[at + ((i * bits) >> 3)], inByte = (i * bits) & 7;
          let d = bits === 1 ? (byte >> inByte) & 1 : (byte >> (8 - bits - inByte)) & sentinel;      // one bit: from the low end; two and four: from the high end
          if (d === sentinel) d = src[extra++];
          if (g * 16 + i < most) deltas[o + i] = d;
        }
        at = extra;
        if (at > end) fail('the stream ends early');
      }
    }
    // from differences to values, a channel of four bytes at a time
    for (let c = 0; c < stride; c += 4) {
      const how = channels ? channels[c >> 2] : 0, mode = how & 15, turn = how >> 4;
      if (mode > 2 || (mode < 2 && turn)) fail('an unknown channel mode');
      if (mode === 0) {
        for (let k = c; k < c + 4; k++) {
          let p = last[k];
          for (let i = 0, o = done * stride + k; i < n; i++, o += stride) { const d = deltas[k * most + i]; p = (p + ((d & 1) ? ~(d >> 1) : d >> 1)) & 255; out[o] = p; }
          last[k] = p;
        }
      } else if (mode === 1) {
        for (let k = c; k < c + 4; k += 2) {
          let p = last[k] | (last[k + 1] << 8);
          for (let i = 0, o = done * stride + k; i < n; i++, o += stride) {
            const d = deltas[k * most + i] | (deltas[(k + 1) * most + i] << 8);
            p = (p + ((d & 1) ? ~(d >> 1) : d >> 1)) & 65535;
            out[o] = p & 255; out[o + 1] = p >> 8;
          }
          last[k] = p & 255; last[k + 1] = p >> 8;
        }
      } else {
        let p = (last[c] | (last[c + 1] << 8) | (last[c + 2] << 16) | (last[c + 3] << 24)) >>> 0;
        for (let i = 0, o = done * stride + c; i < n; i++, o += stride) {
          const d = (deltas[c * most + i] | (deltas[(c + 1) * most + i] << 8) | (deltas[(c + 2) * most + i] << 16) | (deltas[(c + 3) * most + i] << 24)) >>> 0;
          p = (p ^ (turn ? ((d >>> turn) | (d << (32 - turn))) >>> 0 : d)) >>> 0;       // the packer turned the difference left; turn it back
          out[o] = p & 255; out[o + 1] = (p >>> 8) & 255; out[o + 2] = (p >>> 16) & 255; out[o + 3] = p >>> 24;
        }
        last[c] = p & 255; last[c + 1] = (p >>> 8) & 255; last[c + 2] = (p >>> 16) & 255; last[c + 3] = p >>> 24;
      }
    }
    done += n;
  }
  // what is left before the tail is padding, and nothing else: the tail is at least 32 bytes (24 in version 1)
  const floor = v1 ? 24 : 32;
  if (at !== end - Math.max(0, floor - tail) && at !== end) fail('bytes are left over');
  return out;
}

// ── triangles ─────────────────────────────────────────────────────────────────────────
// A byte for most triangles: an edge met a moment ago and one more corner, which is the next new
// one, one met a moment ago, a neighbour of the last, or written out.
function triangles(src, count, stride) {
  if (src[0] !== 0xe1) fail('these are not packed triangles');
  if (count % 3) fail('a count of indices that is not whole triangles');
  if (stride !== 2 && stride !== 4) fail('an index of ' + stride + ' bytes');
  const tris = count / 3, aux = src.length - 16;
  if (aux < 1 + tris) fail('the stream is too short');
  const out = stride === 2 ? new Uint16Array(count) : new Uint32Array(count);
  const edges = new Uint32Array(32), verts = new Uint32Array(16);
  let data = 1 + tris, next = 0, last = 0, e = 0, v = 0;
  const edge = (a, b) => { edges[e * 2] = a; edges[e * 2 + 1] = b; e = (e + 1) & 15; };
  const vert = (a) => { verts[v] = a; v = (v + 1) & 15; };
  const index = () => {
    let n = 0, shift = 0, b;
    do { if (data >= aux) fail('the stream ends early'); b = src[data++]; n |= (b & 127) << shift; shift += 7; } while (b & 128 && shift < 35);
    n >>>= 0;
    last = (last + ((n & 1) ? ~(n >>> 1) : n >>> 1)) >>> 0;
    return last;
  };
  for (let i = 0; i < tris; i++) {
    const code = src[1 + i], X = code >> 4, Y = code & 15;
    let a, b, c;
    if (X < 15) {
      const at = ((e - 1 - X) & 15) * 2;
      a = edges[at]; b = edges[at + 1];
      if (Y === 0) { c = next; next = (next + 1) >>> 0; vert(c); }
      else if (Y < 13) c = verts[(v - 1 - Y) & 15];
      else if (Y === 13) { c = last = (last - 1) >>> 0; vert(c); }
      else if (Y === 14) { c = last = (last + 1) >>> 0; vert(c); }
      else { c = index(); vert(c); }
      edge(c, b); edge(a, c);
    } else {
      let Z, W;
      if (Y < 14) { const t = src[aux + Y]; Z = t >> 4; W = t & 15; a = next; next = (next + 1) >>> 0; }
      else {
        if (data >= aux) fail('the stream ends early');
        const t = src[data++]; Z = t >> 4; W = t & 15;
        if (t === 0) next = 0;
        if (Y === 14) { a = next; next = (next + 1) >>> 0; } else a = index();
      }
      const free = Y >= 14;                             // only the long form writes a corner out
      if (Z === 0) { b = next; next = (next + 1) >>> 0; } else if (Z < 15 || !free) b = verts[(v - Z) & 15]; else b = index();
      if (W === 0) { c = next; next = (next + 1) >>> 0; } else if (W < 15 || !free) c = verts[(v - W) & 15]; else c = index();
      edge(b, a); edge(c, b); edge(a, c);
      vert(a);
      if (Z === 0 || (free && Z === 15)) vert(b);
      if (W === 0 || (free && W === 15)) vert(c);
    }
    out[i * 3] = a; out[i * 3 + 1] = b; out[i * 3 + 2] = c;
  }
  if (data !== aux) fail('bytes are left over');
  return new Uint8Array(out.buffer);
}

// ── indices ───────────────────────────────────────────────────────────────────────────
// Each index is how far it is from one of two that came before: two rows woven together stay cheap.
function indices(src, count, stride) {
  if (src[0] !== 0xd1) fail('these are not packed indices');
  if (stride !== 2 && stride !== 4) fail('an index of ' + stride + ' bytes');
  const out = stride === 2 ? new Uint16Array(count) : new Uint32Array(count), end = src.length - 4, last = [0, 0];
  let at = 1;
  for (let i = 0; i < count; i++) {
    let n = 0, shift = 0, b;
    do { if (at >= end) fail('the stream ends early'); b = src[at++]; n |= (b & 127) << shift; shift += 7; } while (b & 128 && shift < 35);
    n >>>= 0;
    const which = n & 1;
    last[which] = (last[which] + ((n & 2) ? ~(n >>> 2) : n >>> 2)) >>> 0;
    out[i] = last[which];
  }
  if (at !== end) fail('bytes are left over');
  return new Uint8Array(out.buffer);
}

// ── filters ───────────────────────────────────────────────────────────────────────────
const round = (x) => (x < 0 ? -Math.floor(0.5 - x) : Math.floor(x + 0.5));      // halves go away from zero

/** Unit vectors folded onto a square: two numbers and what one is written as → x, y, z as whole numbers; the fourth passes through. */
function octahedral(bytes, count, stride) {
  if (stride !== 4 && stride !== 8) fail('the octahedral filter is for elements of 4 or 8 bytes');
  const d = stride === 4 ? new Int8Array(bytes.buffer, bytes.byteOffset, count * 4) : new Int16Array(bytes.buffer, bytes.byteOffset, count * 4), top = stride === 4 ? 127 : 32767, f = Math.fround;
  for (let i = 0; i < count * 4; i += 4) {
    const one = d[i + 2];
    let x = f(d[i] / one), y = f(d[i + 1] / one);
    const z = f(1 - Math.abs(x) - Math.abs(y)), t = Math.min(z, 0);
    x = f(x - (x < 0 || Object.is(x, -0) ? t : -t));      // the lower half is folded back: t, with the sign of x
    y = f(y - (y < 0 || Object.is(y, -0) ? t : -t));
    const len = f(Math.sqrt(f(x * x + y * y + z * z)));
    d[i] = round(f(x / len) * top); d[i + 1] = round(f(y / len) * top); d[i + 2] = round(f(z / len) * top);
  }
}

/** A turn with its largest part left out: three numbers, and in the fourth what one is written as and which part is missing. */
function quaternion(bytes, count, stride) {
  if (stride !== 8) fail('the quaternion filter is for elements of 8 bytes');
  const d = new Int16Array(bytes.buffer, bytes.byteOffset, count * 4), range = Math.SQRT1_2, f = Math.fround;
  for (let i = 0; i < count * 4; i += 4) {
    const one = d[i + 3] | 3, which = d[i + 3] & 3;
    const x = f(d[i] / one * range), y = f(d[i + 1] / one * range), z = f(d[i + 2] / one * range), w = f(Math.sqrt(Math.max(0, f(1 - x * x - y * y - z * z))));
    d[i + ((which + 1) & 3)] = round(x * 32767); d[i + ((which + 2) & 3)] = round(y * 32767); d[i + ((which + 3) & 3)] = round(z * 32767); d[i + which] = round(w * 32767);
  }
}

/** Floats written as a small power of two and a whole number: 2^e · m. */
function exponential(bytes, count, stride) {
  if (stride % 4) fail('the exponential filter is for elements of whole floats');
  const n = (count * stride) / 4, d = new Int32Array(bytes.buffer, bytes.byteOffset, n), o = new Float32Array(bytes.buffer, bytes.byteOffset, n);
  for (let i = 0; i < n; i++) { const v = d[i]; o[i] = Math.pow(2, v >> 24) * ((v << 8) >> 8); }
}

/** Colours as brightness and two differences (YCoCg), and alpha with a bit on top that says how many bits there are. */
function colour(bytes, count, stride) {
  if (stride !== 4 && stride !== 8) fail('the colour filter is for elements of 4 or 8 bytes');
  const wide = stride === 8, u = wide ? new Uint16Array(bytes.buffer, bytes.byteOffset, count * 4) : new Uint8Array(bytes.buffer, bytes.byteOffset, count * 4);
  const s = wide ? new Int16Array(bytes.buffer, bytes.byteOffset, count * 4) : new Int8Array(bytes.buffer, bytes.byteOffset, count * 4), top = wide ? 65535 : 255, f = Math.fround;
  for (let i = 0; i < count * 4; i += 4) {
    const as = (1 << (32 - Math.clz32(u[i + 3]))) - 1, y = u[i], co = s[i + 1], cg = s[i + 2];
    let a = u[i + 3] & (as >> 1);
    a = (a << 1) | (a & 1);
    const ss = f(top / as);
    u[i] = round(f(y + co - cg) * ss); u[i + 1] = round(f(y + cg) * ss); u[i + 2] = round(f(y - co - cg) * ss); u[i + 3] = round(f(a) * ss);
  }
}

const MODES = { ATTRIBUTES: attributes, TRIANGLES: triangles, INDICES: indices };
const FILTERS = { OCTAHEDRAL: octahedral, QUATERNION: quaternion, EXPONENTIAL: exponential, COLOR: colour };

/**
 * Opens one packed buffer view: `source` are its bytes, `count` how many elements it holds,
 * `byteStride` the size of one, `mode` 'ATTRIBUTES', 'TRIANGLES' or 'INDICES', and `filter`
 * (attributes only) 'NONE', 'OCTAHEDRAL', 'QUATERNION', 'EXPONENTIAL' or 'COLOR'.
 * → the bytes as the file's accessors expect them (count × byteStride of them).
 */
export function unpackMeshopt(source, { count, byteStride, mode = 'ATTRIBUTES', filter = 'NONE' } = {}) {
  const open = MODES[mode];
  if (!open) fail('an unknown mode: ' + mode);
  const out = open(source, count, byteStride);
  if (filter && filter !== 'NONE') {
    if (mode !== 'ATTRIBUTES') fail('a filter is for attributes only');
    const fix = FILTERS[filter];
    if (!fix) fail('an unknown filter: ' + filter);
    fix(out, count, byteStride);
  }
  return out;
}
