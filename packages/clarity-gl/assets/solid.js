// A solid made from a few lines (src/solid.js), as files: a .glb to load, and a picture of it from four sides to look
// at before it is kept. For tools (the command line, an agent): this runs in Node.

import { writeGLB } from './model.js';
import zlib from 'node:zlib';
import { encodePNG } from './png.js';

/**
 * A solid's triangles → a .glb file's bytes: one mesh with its corners, the way they face and their colours, and one
 * material. mesh: { position, normal, index, color? } as buildSolid gives it.
 *   name = 'solid', roughness = 0.6, metalness = 0
 */
export function solidGLB(mesh, { name = 'solid', roughness = 0.6, metalness = 0 } = {}) {
  const count = mesh.position.length / 3, wide = count > 65535, index = wide ? (mesh.index instanceof Uint32Array ? mesh.index : Uint32Array.from(mesh.index)) : (mesh.index instanceof Uint16Array ? mesh.index : Uint16Array.from(mesh.index));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.position.length; i++) { const v = mesh.position[i], a = i % 3; if (v < min[a]) min[a] = v; if (v > max[a]) max[a] = v; }
  const parts = [], views = [], accessors = [], attributes = {};
  let at = 0;
  const put = (array, target, accessor, role) => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    views.push({ buffer: 0, byteOffset: at, byteLength: bytes.length, target });
    accessors.push({ bufferView: views.length - 1, ...accessor });
    if (role) attributes[role] = accessors.length - 1;
    parts.push([at, bytes]);
    at += Math.ceil(bytes.length / 4) * 4;
    return accessors.length - 1;
  };
  put(mesh.position, 34962, { componentType: 5126, count, type: 'VEC3', min, max }, 'POSITION');
  if (mesh.normal) put(mesh.normal, 34962, { componentType: 5126, count, type: 'VEC3' }, 'NORMAL');
  if (mesh.color) put(mesh.color, 34962, { componentType: 5126, count, type: 'VEC3' }, 'COLOR_0');
  const indices = put(index, 34963, { componentType: wide ? 5125 : 5123, count: index.length, type: 'SCALAR' });
  const bin = new Uint8Array(at);
  for (const [where, bytes] of parts) bin.set(bytes, where);
  return writeGLB({
    json: {
      asset: { version: '2.0', generator: 'Clarity (solid)' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name, mesh: 0 }],
      meshes: [{ name, primitives: [{ attributes, indices, material: 0, mode: 4 }] }],
      materials: [{ name, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], roughnessFactor: roughness, metallicFactor: metalness } }],
      accessors, bufferViews: views, buffers: [{ byteLength: bin.length }],
    },
    bin,
  });
}

// the four sides it is looked at from: what is to the right, what is up, and what comes towards the eye
const SIDES = [
  { name: 'front', right: [1, 0, 0], up: [0, 1, 0], near: [0, 0, 1] },
  { name: 'right', right: [0, 0, -1], up: [0, 1, 0], near: [1, 0, 0] },
  { name: 'top', right: [1, 0, 0], up: [0, 0, -1], near: [0, 1, 0] },
  { name: 'corner', right: [0.7071, 0, -0.7071], up: [-0.4082, 0.8165, -0.4082], near: [0.5774, 0.5774, 0.5774] },
];
// the letters of those four names, five dots wide and seven high
const LETTERS = {
  f: [0b00110, 0b01000, 0b11110, 0b01000, 0b01000, 0b01000, 0b01000], r: [0, 0, 0b10110, 0b11000, 0b10000, 0b10000, 0b10000], o: [0, 0, 0b01110, 0b10001, 0b10001, 0b10001, 0b01110],
  n: [0, 0, 0b11110, 0b10001, 0b10001, 0b10001, 0b10001], t: [0b01000, 0b01000, 0b11110, 0b01000, 0b01000, 0b01000, 0b00110], i: [0b00100, 0, 0b01100, 0b00100, 0b00100, 0b00100, 0b01110],
  g: [0, 0, 0b01111, 0b10001, 0b01111, 0b00001, 0b01110], h: [0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b10001], p: [0, 0, 0b11110, 0b10001, 0b11110, 0b10000, 0b10000],
  c: [0, 0, 0b01110, 0b10000, 0b10000, 0b10000, 0b01110], e: [0, 0, 0b01110, 0b10001, 0b11111, 0b10000, 0b01110],
};
const LIGHT = (() => { const l = [0.35, 0.8, 0.5], n = Math.hypot(...l); return l.map((v) => v / n); })();
const toByte = (v) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v))));      // linear light → what a screen is given (near enough for a look)

/**
 * A picture of the solid from four sides, as RGBA: front and right above, top and a corner view below, each drawn to
 * the same scale with no vanishing point, lit from above. → { width, height, data, sides: ['front', 'right', 'top', 'corner'] }
 *   size = 256      each of the four, in pixels          background = [0.93, 0.94, 0.96]
 */
export function solidPicture(mesh, { size = 256, background = [0.93, 0.94, 0.96] } = {}) {
  const W = size * 2, data = new Uint8Array(W * W * 4), P = mesh.position, N = mesh.normal, C = mesh.color, I = mesh.index;
  const bg = background.map(toByte);
  for (let i = 0; i < W * W; i++) { data[i * 4] = bg[0]; data[i * 4 + 1] = bg[1]; data[i * 4 + 2] = bg[2]; data[i * 4 + 3] = 255; }
  // one scale for all four: the longest way across the solid, seen from anywhere
  let cx = 0, cy = 0, cz = 0; const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) { if (P[i + a] < min[a]) min[a] = P[i + a]; if (P[i + a] > max[a]) max[a] = P[i + a]; }
  cx = (min[0] + max[0]) / 2; cy = (min[1] + max[1]) / 2; cz = (min[2] + max[2]) / 2;
  const across = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1, scale = (size * 0.9) / across;
  const depth = new Float32Array(size * size), sx = new Float32Array(P.length / 3), sy = new Float32Array(P.length / 3), sz = new Float32Array(P.length / 3);
  const shade = new Float32Array(size * size * 3);
  SIDES.forEach((side, s) => {
    const ox = (s % 2) * size, oy = Math.floor(s / 2) * size, { right: R, up: U, near: D } = side;
    depth.fill(-Infinity);
    let nearest = -Infinity, furthest = Infinity;
    for (let v = 0, i = 0; i < P.length; i += 3, v++) {
      const x = P[i] - cx, y = P[i + 1] - cy, z = P[i + 2] - cz;
      sx[v] = size / 2 + (x * R[0] + y * R[1] + z * R[2]) * scale;
      sy[v] = size / 2 - (x * U[0] + y * U[1] + z * U[2]) * scale;
      sz[v] = x * D[0] + y * D[1] + z * D[2];
    }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2];
      const area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a]);
      if (area >= 0) continue;                                                     // faces away (y runs down the picture)
      const x0 = Math.max(0, Math.floor(Math.min(sx[a], sx[b], sx[c]))), x1 = Math.min(size - 1, Math.ceil(Math.max(sx[a], sx[b], sx[c])));
      const y0 = Math.max(0, Math.floor(Math.min(sy[a], sy[b], sy[c]))), y1 = Math.min(size - 1, Math.ceil(Math.max(sy[a], sy[b], sy[c])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const wa = ((sx[b] - px) * (sy[c] - py) - (sx[c] - px) * (sy[b] - py)) / area, wb = ((sx[c] - px) * (sy[a] - py) - (sx[a] - px) * (sy[c] - py)) / area, wc = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const z = wa * sz[a] + wb * sz[b] + wc * sz[c], k = y * size + x;
        if (z <= depth[k]) continue;
        depth[k] = z;
        let nx = 0, ny = 1, nz = 0;
        if (N) { nx = wa * N[a * 3] + wb * N[b * 3] + wc * N[c * 3]; ny = wa * N[a * 3 + 1] + wb * N[b * 3 + 1] + wc * N[c * 3 + 1]; nz = wa * N[a * 3 + 2] + wb * N[b * 3 + 2] + wc * N[c * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
        // lit from above and a little from the eye, so that a side that faces down is still seen
        const lit = 0.28 + 0.52 * Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) + 0.2 * Math.max(0, nx * D[0] + ny * D[1] + nz * D[2]);
        for (let ch = 0; ch < 3; ch++) shade[k * 3 + ch] = (C ? wa * C[a * 3 + ch] + wb * C[b * 3 + ch] + wc * C[c * 3 + ch] : 0.8) * lit;
      }
    }
    // What is further off is darker, and where the solid steps back there is a line: with no vanishing point and no
    // shadow, an opening into a hollow of the same colour could otherwise not be told from the wall round it.
    for (let k = 0; k < size * size; k++) if (depth[k] > -Infinity) { if (depth[k] > nearest) nearest = depth[k]; if (depth[k] < furthest) furthest = depth[k]; }
    const range = nearest - furthest || 1, step = across * 0.012;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const k = y * size + x, z = depth[k];
      if (z === -Infinity) continue;
      let dim = 1 - 0.38 * (nearest - z) / range;
      for (const q of [x > 0 ? k - 1 : k, x < size - 1 ? k + 1 : k, y > 0 ? k - size : k, y < size - 1 ? k + size : k]) if (depth[q] - z > step) { dim *= 0.55; break; }      // (the dot behind an edge, not the one on it)
      const o = ((oy + y) * W + ox + x) * 4;
      for (let ch = 0; ch < 3; ch++) data[o + ch] = toByte(shade[k * 3 + ch] * dim);
    }
  });
  // each of the four says which it is
  const ink = size >= 384 ? 2 : 1;
  SIDES.forEach((side, s) => {
    let x = (s % 2) * size + 6 * ink;
    const y = Math.floor(s / 2) * size + 6 * ink;
    for (const ch of side.name) {
      const rows = LETTERS[ch];
      for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (rows[r] >> (4 - q) & 1) for (let dy = 0; dy < ink; dy++) for (let dx = 0; dx < ink; dx++) { const o = ((y + r * ink + dy) * W + x + q * ink + dx) * 4; data[o] = data[o + 1] = data[o + 2] = 110; }
      x += 6 * ink;
    }
  });
  // a hairline between the four
  for (let i = 0; i < W; i++) for (const o of [(size * W + i) * 4, (i * W + size) * 4]) { data[o] = data[o + 1] = data[o + 2] = 200; }
  return { width: W, height: W, data, sides: SIDES.map((s) => s.name) };
}

/** The same picture as a PNG file's bytes. */
export function solidPNG(mesh, options) { return encodePNG(solidPicture(mesh, options)); }


// ── a cut through it ────────────────────────────────────────────────────────────────────────────────────────────────

const AXES = { x: [2, 1, 0], y: [0, 2, 1], z: [0, 1, 2] };

/**
 * A cut through a solid (sectionSolid) as an SVG drawing: what is solid filled, what is cut out of it left open, to
 * scale, with the size written beside it. → the file's text.
 *   size = 512 (the longer side, in pixels)   fill = '#c8ced8'   stroke = '#2b3240'
 */
export function sectionSVG(section, { size = 512, fill = '#c8ced8', stroke = '#2b3240' } = {}) {
  const [w, h] = section.size, pad = 28, k = (size - pad * 2) / (Math.max(w, h) || 1), W = Math.round((w * k || 1) + pad * 2), H = Math.round((h * k || 1) + pad * 2 + 18);
  const at = (p) => `${+(pad + (p[0] - section.min[0]) * k).toFixed(2)},${+(pad + (section.max[1] - p[1]) * k).toFixed(2)}`;      // (up the page is up the axis)
  const d = section.outlines.map((o) => 'M' + o.points.map(at).join('L') + 'Z').join('');
  const n = (v) => +v.toFixed(4), holes = section.outlines.filter((o) => o.hole).length;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, sans-serif" font-size="11">\n`
    + `<title>A cut at ${section.axis} = ${n(section.at)}</title>\n<rect width="${W}" height="${H}" fill="#f5f6f9"/>\n`
    + (d ? `<path d="${d}" fill="${fill}" fill-rule="evenodd" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round"/>\n` : '')
    + `<text x="${pad}" y="${H - 10}" fill="${stroke}">${section.axis} = ${n(section.at)} · ${n(w)} × ${n(h)} (${section.across} across, ${section.up} up) · area ${n(section.area)}${holes ? ` · ${holes} cut out` : ''}</text>\n</svg>\n`;
}

/**
 * The same cut as a picture, in the colours the parts have inside: every dot of it asks the formula what is there.
 * shape: the solid's formula (buildSolid's `shape`); box: { min, max } of the solid (its report).
 *   axis = 'y', at (the middle), size = 384 (the longer side, in pixels), background
 * → { width, height, data } (RGBA)
 */
export function sectionPicture(shape, box, { axis = 'y', at = null, size = 384, background = [0.93, 0.94, 0.96] } = {}) {
  const [U, V, A] = AXES[axis] ?? AXES.y, level = at ?? (box.min[A] + box.max[A]) / 2;
  const w = box.max[U] - box.min[U], h = box.max[V] - box.min[V], pad = Math.round(size * 0.06), k = (size - pad * 2) / (Math.max(w, h) || 1);
  const W = Math.max(8, Math.round(w * k) + pad * 2), H = Math.max(8, Math.round(h * k) + pad * 2), data = new Uint8Array(W * H * 4), p = [0, 0, 0];
  p[A] = level;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {      // four looks to a dot: an outline is not a staircase
      p[U] = box.min[U] + (x + 0.25 + i * 0.5 - pad) / k; p[V] = box.max[V] - (y + 0.25 + j * 0.5 - pad) / k;
      const sample = shape.sample(p[0], p[1], p[2], true);                        // (the colour of the stuff there: what a cut left is all of one colour)
      if (sample[3] < 0) { r += sample[0] * 0.82; g += sample[1] * 0.82; b += sample[2] * 0.82; } else { r += background[0]; g += background[1]; b += background[2]; }
    }
    const o = (y * W + x) * 4;
    data[o] = toByte(r / 4); data[o + 1] = toByte(g / 4); data[o + 2] = toByte(b / 4); data[o + 3] = 255;
  }
  return { width: W, height: H, data };
}
/** That picture as a PNG file's bytes. */
export function sectionPNG(shape, box, options) { return encodePNG(sectionPicture(shape, box, options)); }

// ── files for a printer and for a drawing program ───────────────────────────────────────────────────────────────────
// A scene has y up and a metre for its unit; a printer and a drawing program have z up and a millimetre. So these
// three turn the solid onto its feet (x stays, what was up is z, what came towards the eye is −y) and take `scale`:
// how many of the file's units one of the solid's is (1: the numbers as they are; 1000: a metre said in millimetres).
// They are given the closed mesh (buildSolid's `closed`: every corner there once), not the one for drawing.

const stood = (mesh, scale) => { const P = mesh.position, out = new Float64Array(P.length); for (let i = 0; i < P.length; i += 3) { out[i] = P[i] * scale; out[i + 1] = -P[i + 2] * scale; out[i + 2] = P[i + 1] * scale; } return out; };

/** The solid as an .stl file's bytes (the binary kind): triangles only, no colour. scale = 1, name = 'solid' */
export function solidSTL(mesh, { scale = 1, name = 'solid' } = {}) {
  const P = stood(mesh, scale), I = mesh.index, T = I.length / 3, out = Buffer.alloc(84 + T * 50);
  out.write(('Clarity solid: ' + name).slice(0, 79), 0, 'ascii');           // (never the word that opens the other, written kind)
  out.writeUInt32LE(T, 80);
  for (let t = 0, o = 84; t < T; t++, o += 50) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    let nx = (P[b + 1] - P[a + 1]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c + 1] - P[a + 1]), ny = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]), nz = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]);
    const l = Math.hypot(nx, ny, nz) || 1;
    out.writeFloatLE(nx / l, o); out.writeFloatLE(ny / l, o + 4); out.writeFloatLE(nz / l, o + 8);
    [a, b, c].forEach((v, k) => { out.writeFloatLE(P[v], o + 12 + k * 12); out.writeFloatLE(P[v + 1], o + 16 + k * 12); out.writeFloatLE(P[v + 2], o + 20 + k * 12); });
  }
  return new Uint8Array(out.buffer, out.byteOffset, out.length);
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (bytes) => { let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
// files → one .zip (what a .3mf is)
function zip(files) {
  const parts = [], dir = [];
  let at = 0;
  for (const [name, text] of files) {
    const raw = Buffer.from(text, 'utf8'), packed = zlib.deflateRawSync(raw, { level: 9 }), label = Buffer.from(name, 'utf8'), crc = crc32(raw);
    const head = Buffer.alloc(30); head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(8, 8); head.writeUInt16LE(0, 10); head.writeUInt16LE(0x21, 12); head.writeUInt32LE(crc, 14); head.writeUInt32LE(packed.length, 18); head.writeUInt32LE(raw.length, 22); head.writeUInt16LE(label.length, 26);
    const entry = Buffer.alloc(46); entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6); entry.writeUInt16LE(0x0800, 8); entry.writeUInt16LE(8, 10); entry.writeUInt16LE(0, 12); entry.writeUInt16LE(0x21, 14); entry.writeUInt32LE(crc, 16); entry.writeUInt32LE(packed.length, 20); entry.writeUInt32LE(raw.length, 24); entry.writeUInt16LE(label.length, 28); entry.writeUInt32LE(at, 42);
    parts.push(head, label, packed); dir.push(entry, label);
    at += 30 + label.length + packed.length;
  }
  const size = dir.reduce((s, b) => s + b.length, 0), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16);
  const all = Buffer.concat([...parts, ...dir, end]);
  return new Uint8Array(all.buffer, all.byteOffset, all.length);
}
const hexOf = (r, g, b) => '#' + [r, g, b].map((v) => toByte(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const num = (v) => { const s = (Math.abs(v) < 5e-10 ? 0 : v).toFixed(6).replace(/\.?0+$/, ''); return s === '-0' ? '0' : s; };

/**
 * The solid as a .3mf file's bytes (what a slicer opens, with its colours): the triangles once, each in the colour of
 * its part. shape (optional): the solid's formula, asked for each triangle's colour; without it a corner's colour is used.
 *   scale = 1000 (a .3mf is in millimetres)   name = 'solid'
 */
export function solid3MF(mesh, { scale = 1000, name = 'solid', shape = null } = {}) {
  const S = stood(mesh, scale), P = mesh.position, I = mesh.index, C = mesh.color, shades = [], seen = new Map(), of = [];
  if (C) {
    const shade = (r, g, b) => { const hex = hexOf(r, g, b); let id = seen.get(hex); if (id === undefined) { id = shades.length; seen.set(hex, id); shades.push(hex); } return id; };
    for (let v = 0; v < C.length; v += 3) shade(C[v], C[v + 1], C[v + 2]);
    const known = shades.map((hex) => [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2));
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      if (!shape) { of.push(shade(C[a], C[a + 1], C[a + 2])); continue; }
      const at = shape.colorAt((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3);
      let best = 0, least = Infinity;
      known.forEach((k, i) => { const d = (k[0] - at[0]) ** 2 + (k[1] - at[1]) ** 2 + (k[2] - at[2]) ** 2; if (d < least) { least = d; best = i; } });
      of.push(best);
    }
  }
  const x = (t) => String(t).replace(/[<>&"]/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch]));
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">', ` <metadata name="Title">${x(name)}</metadata>`, ' <metadata name="Application">Clarity</metadata>', ' <resources>'];
  if (shades.length) lines.push('  <basematerials id="1">', ...shades.map((hex, i) => `   <base name="colour ${i + 1}" displaycolor="${hex}"/>`), '  </basematerials>');
  lines.push(`  <object id="2" type="model" name="${x(name)}"${shades.length ? ' pid="1" pindex="0"' : ''}>`, '   <mesh>', '    <vertices>');
  for (let v = 0; v < S.length; v += 3) lines.push(`     <vertex x="${num(S[v])}" y="${num(S[v + 1])}" z="${num(S[v + 2])}"/>`);
  lines.push('    </vertices>', '    <triangles>');
  for (let t = 0; t < I.length; t += 3) lines.push(`     <triangle v1="${I[t]}" v2="${I[t + 1]}" v3="${I[t + 2]}"${shades.length > 1 ? ` pid="1" p1="${of[t / 3]}"` : ''}/>`);
  lines.push('    </triangles>', '   </mesh>', '  </object>', ' </resources>', ' <build>', '  <item objectid="2"/>', ' </build>', '</model>', '');
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n</Types>\n'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n</Relationships>\n'],
    ['3D/3dmodel.model', lines.join('\n')],
  ]);
}

/**
 * The solid as a .step file's text (ISO 10303-21, AP214), for a drawing program: one closed solid whose sides are
 * flat. Triangles that lie in one plane are one side, with its outline and what is cut out of it (a box is six
 * sides, a plate with four holes has its two sides with four openings each); a curved part is as many narrow flat
 * sides as it has triangles: it is not a cylinder or a ball to the program that opens it.
 *   scale = 1000 (written as millimetres)   name = 'solid'
 * → { text, solids (one for each separate piece), sides, edges, corners, rooms: closed rooms left out (the piece round one is written full) }
 */
export function solidSTEP(mesh, { scale = 1000, name = 'solid' } = {}) {
  const P = stood(mesh, scale), I = mesh.index, T = I.length / 3, V = P.length / 3;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < P.length; i++) { if (P[i] < lo) lo = P[i]; if (P[i] > hi) hi = P[i]; }
  const span = hi - lo || 1;
  // the way each triangle faces; those that share an edge and lie in one plane are one side
  const N = new Float64Array(T * 3), D = new Float64Array(T), flat = new Uint8Array(T), parent = new Int32Array(T).map((_, i) => i), find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }, own = new Int32Array(T).map((_, i) => i);
  for (let t = 0; t < T; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const nx = (P[b + 1] - P[a + 1]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c + 1] - P[a + 1]), ny = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]), nz = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]), l = Math.hypot(nx, ny, nz);
    if (l < span * span * 1e-12) { flat[t] = 1; continue; }                    // (one with no area: it is of whichever side it lies beside)
    N[t * 3] = nx / l; N[t * 3 + 1] = ny / l; N[t * 3 + 2] = nz / l; D[t] = (nx * P[a] + ny * P[a + 1] + nz * P[a + 2]) / l;
  }
  const across = new Map();
  for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) {
    const a = I[t * 3 + e], b = I[t * 3 + (e + 1) % 3], key = a < b ? a * V + b : b * V + a, other = across.get(key);
    if (other === undefined) { across.set(key, t); continue; }
    let same;
    if (flat[t] || flat[other]) { const thin = flat[t] ? t : other; same = flat[thin] === 1; if (same) { flat[thin] = 2; own[thin] = own[thin === t ? other : t]; } }      // (of one side only: the first it is found beside)
    else same = N[t * 3] * N[other * 3] + N[t * 3 + 1] * N[other * 3 + 1] + N[t * 3 + 2] * N[other * 3 + 2] > 1 - 1e-7 && Math.abs(D[t] - D[other]) < span * 1e-6;
    if (same) { const ra = find(t), rb = find(other); if (ra !== rb) parent[ra] = rb; }
  }
  // each side's triangles
  const sides = new Map();
  for (let t = 0; t < T; t++) { const root = find(t); let side = sides.get(root); if (!side) sides.set(root, side = []); side.push(t); }
  // and each separate piece's: a piece is a solid of its own in the file (one that is inside out is an empty room in
  // another, and is left out: the piece round it is written full)
  const piece = new Int32Array(V).map((_, i) => i), whose = (i) => { while (piece[i] !== i) { piece[i] = piece[piece[i]]; i = piece[i]; } return i; }, volume = new Map();
  for (let t = 0; t < T; t++) { const a = whose(I[t * 3]), b = whose(I[t * 3 + 1]), c = whose(I[t * 3 + 2]); piece[b] = a; piece[c] = a; }
  for (let t = 0; t < T; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, of = whose(I[t * 3]); volume.set(of, (volume.get(of) ?? 0) + (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) + P[a + 1] * (P[b + 2] * P[c] - P[b] * P[c + 2]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6); }
  const lines = [], put = (text) => { lines.push(text); return lines.length; };       // → its number
  const real = (v) => { const s = num(v); return s.includes('.') ? s : s + '.'; };
  const point = new Map(), corner = (v) => { let id = point.get(v); if (id === undefined) { const at = put(`CARTESIAN_POINT('',(${real(P[v * 3])},${real(P[v * 3 + 1])},${real(P[v * 3 + 2])}))`); id = put(`VERTEX_POINT('',#${at})`); point.set(v, [id, at]); return [id, at]; } return id; };
  const curve = new Map(), edge = (a, b) => {
    const key = a < b ? a * V + b : b * V + a;
    let id = curve.get(key);
    if (id === undefined) {
      const lo2 = Math.min(a, b), hi2 = Math.max(a, b), [va, pa] = corner(lo2), [vb] = corner(hi2);
      const dx = P[hi2 * 3] - P[lo2 * 3], dy = P[hi2 * 3 + 1] - P[lo2 * 3 + 1], dz = P[hi2 * 3 + 2] - P[lo2 * 3 + 2], l = Math.hypot(dx, dy, dz) || 1;
      const dir = put(`DIRECTION('',(${real(dx / l)},${real(dy / l)},${real(dz / l)}))`), vec = put(`VECTOR('',#${dir},${real(l)})`), line = put(`LINE('',#${pa},#${vec})`);
      id = put(`EDGE_CURVE('',#${va},#${vb},#${line},.T.)`); curve.set(key, id);
    }
    return put(`ORIENTED_EDGE('',*,*,#${id},${a < b ? '.T.' : '.F.'})`);
  };
  const shells = new Map();
  let faces = null, made = 0;
  // some triangles of one plane as one side. → false when its outline meets itself at a corner (and `whole` asks that it should not)
  const face = (tris, whole) => {
    const t = tris.find((k) => !flat[k]);
    if (t === undefined) return true;
    // an edge both of whose triangles are here is inside the side; the rest is its outline, the way the triangles go round
    const count = new Map(), edges = [];
    for (const k of tris) for (let e = 0; e < 3; e++) { const a = I[k * 3 + e], b = I[k * 3 + (e + 1) % 3], key = a < b ? a * V + b : b * V + a; edges.push([a, b, key]); count.set(key, (count.get(key) ?? 0) + 1); }
    const next = new Map();
    for (const [a, b, key] of edges) if (count.get(key) === 1) { if (!next.has(a)) next.set(a, []); next.get(a).push(b); }
    if (whole) for (const to of next.values()) if (to.length > 1) return false;
    const n = [N[t * 3], N[t * 3 + 1], N[t * 3 + 2]], loops = [];
    for (const first of [...next.keys()]) {
      while (next.get(first)?.length) {
        const loop = [first];
        let at = next.get(first).pop();
        while (at !== first && next.get(at)?.length) { loop.push(at); at = next.get(at).pop(); }
        if (at !== first || loop.length < 3) continue;
        // how much of the side it goes round (the largest is the outline, the others are cut out of it)
        let ax = 0, ay = 0, az = 0;
        for (let i = 0; i < loop.length; i++) { const p = loop[i] * 3, q = loop[(i + 1) % loop.length] * 3; ax += P[p + 1] * P[q + 2] - P[p + 2] * P[q + 1]; ay += P[p + 2] * P[q] - P[p] * P[q + 2]; az += P[p] * P[q + 1] - P[p + 1] * P[q]; }
        loops.push({ loop, area: (ax * n[0] + ay * n[1] + az * n[2]) / 2 });
      }
    }
    if (!loops.length) return true;
    loops.sort((p, q) => Math.abs(q.area) - Math.abs(p.area));
    const a0 = I[t * 3] * 3, ref = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], d = n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2], rx = ref[0] - n[0] * d, ry = ref[1] - n[1] * d, rz = ref[2] - n[2] * d, rl = Math.hypot(rx, ry, rz);
    const origin = put(`CARTESIAN_POINT('',(${real(P[a0])},${real(P[a0 + 1])},${real(P[a0 + 2])}))`), up = put(`DIRECTION('',(${real(n[0])},${real(n[1])},${real(n[2])}))`), along = put(`DIRECTION('',(${real(rx / rl)},${real(ry / rl)},${real(rz / rl)}))`);
    const place = put(`AXIS2_PLACEMENT_3D('',#${origin},#${up},#${along})`), plane = put(`PLANE('',#${place})`);
    const bounds = loops.map(({ loop }, k) => {
      const es = loop.map((v, i) => edge(v, loop[(i + 1) % loop.length])), el = put(`EDGE_LOOP('',(${es.map((e) => '#' + e).join(',')}))`);
      return put(`${k === 0 ? 'FACE_OUTER_BOUND' : 'FACE_BOUND'}('',#${el},.T.)`);
    });
    faces.push(put(`ADVANCED_FACE('',(${bounds.map((b) => '#' + b).join(',')}),#${plane},.T.)`)); made++;
    return true;
  };
  let rooms = 0;
  for (const [of, v] of volume) if (v < 0) rooms++;
  for (const tris of sides.values()) {
    const of = whose(I[tris[0] * 3]);
    if (volume.get(of) < 0) continue;
    faces = shells.get(of); if (!faces) shells.set(of, faces = []);
    if (face(tris, true)) continue;
    // an outline that meets itself: the side is given a triangle at a time (each with the ones of no area beside it)
    const each = new Map();
    for (const k of tris) { let o = k; while (own[o] !== o) o = own[o]; if (!each.has(o)) each.set(o, []); each.get(o).push(k); }
    for (const some of each.values()) face(some, false);
  }
  const said = name.replace(/'/g, "''"), breps = [...shells.values()].filter((f) => f.length).map((f, i, all) => put(`MANIFOLD_SOLID_BREP('${said}${all.length > 1 ? ' ' + (i + 1) : ''}',#${put(`CLOSED_SHELL('',(${f.map((k) => '#' + k).join(',')}))`)})`));
  const mm = put(`(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))`), rad = put(`(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))`), sr = put(`(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())`);
  const sure = put(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-6),#${mm},'distance_accuracy_value','')`);
  const context = put(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${sure}))GLOBAL_UNIT_ASSIGNED_CONTEXT((#${mm},#${rad},#${sr}))REPRESENTATION_CONTEXT('',''))`);
  const o = put(`CARTESIAN_POINT('',(0.,0.,0.))`), oz = put(`DIRECTION('',(0.,0.,1.))`), ox = put(`DIRECTION('',(1.,0.,0.))`), world = put(`AXIS2_PLACEMENT_3D('',#${o},#${oz},#${ox})`);
  const rep = put(`ADVANCED_BREP_SHAPE_REPRESENTATION('',(#${world},${breps.map((b) => '#' + b).join(',')}),#${context})`);
  const app = put(`APPLICATION_CONTEXT('core data for automotive mechanical design processes')`);
  put(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${app})`);
  const pc = put(`PRODUCT_CONTEXT('',#${app},'mechanical')`), product = put(`PRODUCT('${name.replace(/'/g, "''")}','${name.replace(/'/g, "''")}','',(#${pc}))`);
  const formation = put(`PRODUCT_DEFINITION_FORMATION('','',#${product})`), pdc = put(`PRODUCT_DEFINITION_CONTEXT('part definition',#${app},'design')`), def = put(`PRODUCT_DEFINITION('design','',#${formation},#${pdc})`);
  const pds = put(`PRODUCT_DEFINITION_SHAPE('','',#${def})`);
  put(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${rep})`);
  put(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(#${product}))`);
  const text = `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('Clarity solid'),'2;1');\nFILE_NAME('${name.replace(/'/g, "''")}.step','${new Date(0).toISOString().slice(0, 19)}',(''),(''),'Clarity','Clarity','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n${lines.map((l, i) => `#${i + 1}=${l};`).join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`;
  return { text, solids: breps.length, sides: made, edges: curve.size, corners: point.size, rooms };
}
