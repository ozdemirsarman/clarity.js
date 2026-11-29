// @clarity-js/gl/assets — a JPEG read into RGBA, with nothing but this file: baseline and
// progressive pictures, 8 bits a sample, grey or colour, with any subsampling of the colour and
// with restart markers. The camera's "this side up" (EXIF orientation) is applied, as a browser
// applies it. Not read: arithmetic coding, lossless, 12-bit samples and CMYK, which a texture
// never is; each says so by name.

const fail = (m) => { throw new Error('[clarity-gl/assets] ' + m); };
const ZIGZAG = new Uint8Array([0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]);
// the cosines of the transform, once: COS[x * 8 + u] = c(u) cos((2x + 1) u π / 16) / 2
const COS = new Float64Array(64);
for (let x = 0; x < 8; x++) for (let u = 0; u < 8; u++) COS[x * 8 + u] = (u === 0 ? Math.SQRT1_2 : 1) * Math.cos(((2 * x + 1) * u * Math.PI) / 16) / 2;

// a Huffman table as the file gives it (how many codes of each length, then their values) → what decoding needs
function table(counts, values) {
  const max = new Int32Array(18).fill(-1), first = new Int32Array(18), at = new Int32Array(18);
  let code = 0, k = 0;
  for (let len = 1; len <= 16; len++) {
    at[len] = k; first[len] = code;
    code += counts[len - 1]; k += counts[len - 1];
    max[len] = counts[len - 1] ? code - 1 : -1;
    code <<= 1;
  }
  return { max, first, at, values };
}

function readScan(data, start, frame, parts, restart, from, to, high, low) {
  const perLine = frame.mcusPerLine, progressive = frame.progressive;
  let offset = start, bits = 0, left = 0, eobrun = 0, state = 0, next = 0;
  const bit = () => {
    if (left > 0) { left--; return (bits >> left) & 1; }
    bits = data[offset++];
    if (bits === undefined) fail('the JPEG ends in the middle of its picture');
    if (bits === 0xff) { const n = data[offset++]; if (n) fail('the JPEG has a marker (ff' + n.toString(16) + ') in the middle of its picture'); }
    left = 7;
    return bits >>> 7;
  };
  const symbol = (t) => {
    let code = 0;
    for (let len = 1; len <= 16; len++) {
      code = (code << 1) | bit();
      if (code <= t.max[len]) return t.values[t.at[len] + code - t.first[len]];
    }
    fail('the JPEG has a code that is in none of its tables');
  };
  const take = (n) => { let v = 0; while (n-- > 0) v = (v << 1) | bit(); return v; };
  const signed = (n) => { if (n === 0) return 0; const v = take(n); return v >= 1 << (n - 1) ? v : v + (-1 << n) + 1; };

  const baseline = (c, zz, o) => {
    const t = symbol(c.dc);
    zz[o] = (c.pred += t === 0 ? 0 : signed(t));
    for (let k = 1; k < 64;) {
      const rs = symbol(c.ac), s = rs & 15, r = rs >> 4;
      if (s === 0) { if (r < 15) break; k += 16; continue; }
      k += r;
      zz[o + ZIGZAG[k]] = signed(s);
      k++;
    }
  };
  const dcFirst = (c, zz, o) => { const t = symbol(c.dc); zz[o] = (c.pred += t === 0 ? 0 : signed(t) * (1 << low)); };
  const dcMore = (c, zz, o) => { if (bit()) zz[o] |= 1 << low; };
  const acFirst = (c, zz, o) => {
    if (eobrun > 0) { eobrun--; return; }
    for (let k = from; k <= to;) {
      const rs = symbol(c.ac), s = rs & 15, r = rs >> 4;
      if (s === 0) { if (r < 15) { eobrun = take(r) + (1 << r) - 1; break; } k += 16; continue; }
      k += r;
      zz[o + ZIGZAG[k]] = signed(s) * (1 << low);
      k++;
    }
  };
  const acMore = (c, zz, o) => {
    let k = from, r = 0;
    while (k <= to) {
      const z = o + ZIGZAG[k], way = zz[z] < 0 ? -1 : 1;
      if (state === 0) {
        const rs = symbol(c.ac), s = rs & 15;
        r = rs >> 4;
        if (s === 0) { if (r < 15) { eobrun = take(r) + (1 << r); state = 4; } else { r = 16; state = 1; } }
        else { if (s !== 1) fail('the JPEG is not put together as a progressive one should be'); next = signed(s); state = r ? 2 : 3; }
        continue;
      }
      if (state === 1 || state === 2) {
        if (zz[z]) zz[z] += (bit() << low) * way;
        else { r--; if (r === 0) state = state === 2 ? 3 : 0; }
      } else if (state === 3) {
        if (zz[z]) zz[z] += (bit() << low) * way;
        else { zz[z] = next << low; state = 0; }
      } else if (zz[z]) zz[z] += (bit() << low) * way;
      k++;
    }
    if (state === 4) { eobrun--; if (eobrun === 0) state = 0; }
  };
  const decode = !progressive ? baseline : from === 0 ? (high === 0 ? dcFirst : dcMore) : high === 0 ? acFirst : acMore;

  const alone = parts.length === 1;
  const total = alone ? parts[0].blocksPerLine * parts[0].blocksPerColumn : perLine * frame.mcusPerColumn;
  const every = restart || total;
  for (let mcu = 0; mcu < total;) {
    for (const c of parts) c.pred = 0;
    eobrun = 0; state = 0;
    for (let n = 0; n < every && mcu < total; n++, mcu++) {
      if (alone) { const c = parts[0]; decode(c, c.blocks, (Math.floor(mcu / c.blocksPerLine) * c.stride + (mcu % c.blocksPerLine)) * 64); continue; }
      const row = Math.floor(mcu / perLine), col = mcu % perLine;
      for (const c of parts) for (let j = 0; j < c.v; j++) for (let k = 0; k < c.h; k++) decode(c, c.blocks, ((row * c.v + j) * c.stride + col * c.h + k) * 64);
    }
    left = 0;
    // what follows is a restart marker (and more picture) or the end of the scan
    while (offset < data.length - 1 && !(data[offset] === 0xff && data[offset + 1] !== 0 && data[offset + 1] !== 0xff)) offset++;
    if (data[offset] === 0xff && data[offset + 1] >= 0xd0 && data[offset + 1] <= 0xd7) offset += 2;
    else break;
  }
  return offset;
}

// one component's numbers → its samples, 0 … 255, in a plane as wide as its blocks
function plane(c) {
  const w = c.stride * 8, h = c.rows * 8, out = new Uint8ClampedArray(w * h), q = c.q, f = new Float64Array(64), t = new Float64Array(64);
  for (let by = 0; by < c.rows; by++) for (let bx = 0; bx < c.stride; bx++) {
    const o = (by * c.stride + bx) * 64;
    for (let i = 0; i < 64; i++) f[i] = c.blocks[o + i] * q[i];
    for (let v = 0; v < 8; v++) for (let x = 0; x < 8; x++) { let s = 0; for (let u = 0; u < 8; u++) s += COS[x * 8 + u] * f[v * 8 + u]; t[v * 8 + x] = s; }
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { let s = 0; for (let v = 0; v < 8; v++) s += COS[y * 8 + v] * t[v * 8 + x]; out[(by * 8 + y) * w + bx * 8 + x] = Math.round(s + 128); }
  }
  return { data: out, width: w, height: h };
}

// EXIF: which way up the camera says the picture is (1 … 8), from the first directory of an APP1 block
function orientation(d, at, length) {
  if (length < 14 || String.fromCharCode(d[at], d[at + 1], d[at + 2], d[at + 3]) !== 'Exif') return 1;
  const base = at + 6, little = d[base] === 0x49, u16 = (o) => (little ? d[o] | (d[o + 1] << 8) : (d[o] << 8) | d[o + 1]), u32 = (o) => (little ? (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0 : ((d[o] << 24) | (d[o + 1] << 16) | (d[o + 2] << 8) | d[o + 3]) >>> 0);
  const dir = base + u32(base + 4), end = at + length;
  if (dir + 2 > end) return 1;
  for (let i = 0, n = u16(dir); i < n && dir + 14 + i * 12 <= end; i++) if (u16(dir + 2 + i * 12) === 0x0112) { const v = u16(dir + 10 + i * 12); return v >= 1 && v <= 8 ? v : 1; }
  return 1;
}

function parse(bytes, whole) {
  const d = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (d.length < 4 || d[0] !== 0xff || d[1] !== 0xd8) fail('not a JPEG file');
  const quant = [], dcTables = [], acTables = [];
  let at = 2, frame = null, restart = 0, adobe = -1, turn = 1;
  const u16 = (o) => (d[o] << 8) | d[o + 1];
  while (at < d.length) {
    if (d[at] !== 0xff) { at++; continue; }
    const marker = d[at + 1];
    if (marker === 0xff || marker === 0) { at++; continue; }
    at += 2;
    if (marker === 0xd9) break;
    if (marker >= 0xd0 && marker <= 0xd8) continue;
    const length = u16(at), body = at + 2, end = at + length;
    if (marker === 0xe1) turn = orientation(d, body, length - 2);
    else if (marker === 0xee && length >= 14 && String.fromCharCode(d[body], d[body + 1], d[body + 2], d[body + 3], d[body + 4]) === 'Adobe') adobe = d[body + 11];
    else if (marker === 0xdb) for (let p = body; p < end;) {
      const wide = d[p] >> 4, id = d[p] & 15, q = new Int32Array(64); p++;
      for (let i = 0; i < 64; i++) { q[ZIGZAG[i]] = wide ? u16(p) : d[p]; p += wide ? 2 : 1; }
      quant[id] = q;
    } else if (marker === 0xc4) for (let p = body; p < end;) {
      const kind = d[p] >> 4, id = d[p] & 15, counts = d.subarray(p + 1, p + 17); let n = 0;
      for (let i = 0; i < 16; i++) n += counts[i];
      (kind ? acTables : dcTables)[id] = table(counts, d.subarray(p + 17, p + 17 + n));
      p += 17 + n;
    } else if (marker === 0xdd) restart = u16(body);
    else if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (d[body] !== 8) fail('a JPEG with ' + d[body] + ' bits a sample: save it with 8');
      frame = { progressive: marker === 0xc2, height: u16(body + 1), width: u16(body + 3), parts: [], turn: 1 };
      for (let i = 0, n = d[body + 5]; i < n; i++) { const p = body + 6 + i * 3; frame.parts.push({ id: d[p], h: d[p + 1] >> 4, v: d[p + 1] & 15, tq: d[p + 2] }); }
      if (!frame.width || !frame.height) fail('a JPEG that does not say how large it is');
      if (!whole) { frame.turn = turn; return frame; }
      if (frame.parts.length !== 1 && frame.parts.length !== 3) fail(frame.parts.length === 4 ? 'a CMYK JPEG, made for print: save it as RGB' : 'a JPEG with ' + frame.parts.length + ' components');
      const hmax = Math.max(...frame.parts.map((c) => c.h)), vmax = Math.max(...frame.parts.map((c) => c.v));
      frame.hmax = hmax; frame.vmax = vmax;
      frame.mcusPerLine = Math.ceil(frame.width / (8 * hmax)); frame.mcusPerColumn = Math.ceil(frame.height / (8 * vmax));
      for (const c of frame.parts) {
        c.blocksPerLine = Math.ceil(Math.ceil((frame.width * c.h) / hmax) / 8); c.blocksPerColumn = Math.ceil(Math.ceil((frame.height * c.v) / vmax) / 8);
        c.stride = frame.mcusPerLine * c.h; c.rows = frame.mcusPerColumn * c.v;
        c.blocks = new Int16Array(c.stride * c.rows * 64); c.pred = 0;
      }
    } else if ((marker >= 0xc3 && marker <= 0xcf) && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) fail(marker >= 0xc9 ? 'a JPEG with arithmetic coding: save it as an ordinary one' : 'a lossless or hierarchical JPEG: save it as an ordinary one');
    else if (marker === 0xda) {
      if (!frame) fail('a JPEG whose picture comes before its size');
      const n = d[body], parts = [];
      for (let i = 0; i < n; i++) {
        const c = frame.parts.find((x) => x.id === d[body + 1 + i * 2]);
        if (!c) fail('a JPEG scan of a component the picture does not have');
        c.dc = dcTables[d[body + 2 + i * 2] >> 4]; c.ac = acTables[d[body + 2 + i * 2] & 15];
        parts.push(c);
      }
      const p = body + 1 + n * 2;
      at = readScan(d, end, frame, parts, restart, d[p], d[p + 1], d[p + 2] >> 4, d[p + 2] & 15);
      continue;
    }
    at = end;
  }
  if (!frame) fail('a JPEG with no picture in it');
  frame.turn = turn; frame.adobe = adobe;
  for (const c of frame.parts) { c.q = quant[c.tq]; if (!c.q) fail('a JPEG that names a table it does not have'); }
  return frame;
}

/** How large a JPEG is, without reading its picture: { width, height } as it will be shown (turned as the camera says). */
export function jpegSize(bytes) {
  const f = parse(bytes, false), swap = f.turn >= 5;
  return { width: swap ? f.height : f.width, height: swap ? f.width : f.height };
}

/** A JPEG file's bytes → { width, height, data: RGBA bytes, alpha: false }. */
export function decodeJPEG(bytes) {
  const f = parse(bytes, true), W = f.width, H = f.height, planes = f.parts.map(plane), rgba = new Uint8ClampedArray(W * H * 4);
  // a component kept smaller than the picture is stretched back smoothly: each sample is the middle of the pixels it stands for
  const at = (p, c, x, y) => {
    if (c.h === f.hmax && c.v === f.vmax) return p.data[y * p.width + x];
    const maxX = Math.ceil((W * c.h) / f.hmax) - 1, maxY = Math.ceil((H * c.v) / f.vmax) - 1;
    const fx = Math.min(Math.max(((x + 0.5) * c.h) / f.hmax - 0.5, 0), maxX), fy = Math.min(Math.max(((y + 0.5) * c.v) / f.vmax - 0.5, 0), maxY);
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(x0 + 1, maxX), y1 = Math.min(y0 + 1, maxY), tx = fx - x0, ty = fy - y0, d = p.data, w = p.width;
    return (d[y0 * w + x0] * (1 - tx) + d[y0 * w + x1] * tx) * (1 - ty) + (d[y1 * w + x0] * (1 - tx) + d[y1 * w + x1] * tx) * ty;
  };
  const colour = f.parts.length === 3, rgb = colour && (f.adobe === 0 || (f.adobe < 0 && f.parts[0].id === 82 && f.parts[1].id === 71 && f.parts[2].id === 66));
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    const a = at(planes[0], f.parts[0], x, y);
    if (!colour) { rgba[o] = rgba[o + 1] = rgba[o + 2] = a; }
    else {
      const b = at(planes[1], f.parts[1], x, y), c = at(planes[2], f.parts[2], x, y);
      if (rgb) { rgba[o] = a; rgba[o + 1] = b; rgba[o + 2] = c; }
      else { rgba[o] = a + 1.402 * (c - 128); rgba[o + 1] = a - 0.344136 * (b - 128) - 0.714136 * (c - 128); rgba[o + 2] = a + 1.772 * (b - 128); }
    }
    rgba[o + 3] = 255;
  }
  if (f.turn === 1) return { width: W, height: H, data: new Uint8Array(rgba.buffer), alpha: false };
  // which way up: 2 mirrored, 3 upside down, 4 flipped, 5 … 8 the same four lying on their side
  const t = f.turn, swap = t >= 5, w = swap ? H : W, h = swap ? W : H, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sx, sy;
    if (t === 2) { sx = W - 1 - x; sy = y; } else if (t === 3) { sx = W - 1 - x; sy = H - 1 - y; } else if (t === 4) { sx = x; sy = H - 1 - y; }
    else if (t === 5) { sx = y; sy = x; } else if (t === 6) { sx = y; sy = H - 1 - x; } else if (t === 7) { sx = W - 1 - y; sy = H - 1 - x; } else { sx = W - 1 - y; sy = x; }
    const s = (sy * W + sx) * 4, o = (y * w + x) * 4;
    out[o] = rgba[s]; out[o + 1] = rgba[s + 1]; out[o + 2] = rgba[s + 2]; out[o + 3] = 255;
  }
  return { width: w, height: h, data: out, alpha: false };
}
