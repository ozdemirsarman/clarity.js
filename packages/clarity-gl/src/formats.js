// @clarity-js/gl — models in the older, plainer formats: OBJ (with its MTL), STL and PLY.
//
//   const chair = await loadOBJ('/models/chair.obj', { lights })      its .mtl and pictures are fetched from beside it
//   const part  = await loadSTL('/models/bracket.stl', { lights, up: 'z', color: '#9aa4b0', metalness: 1, roughness: 0.4 })
//   const scan  = await loadPLY('/models/bunny.ply', { lights })      corners' colours kept; with no faces: a cloud of points
//   <Model src={ chair } />                                            what they return is what loadGLTF() returns
//
// Each reads a URL, the file's bytes, or its text. The readers themselves need no GPU and no
// page: parseOBJ(text), parseMTL(text), parseSTL(bytes), parsePLY(bytes) give plain numbers.
//
// What is read. OBJ: corners, their normals, uv and colours, faces of any number of corners
// (cut as a fan: right for faces that bulge nowhere inwards), objects, groups, materials,
// smoothing groups where the file gives no normals; its lines (l) and its free curves (Bézier,
// B-spline, cardinal; weights too) as thin lines; not its points or surfaces. MTL: Kd,
// Ke, Ns or Pr, Pm, d or Tr, map_Kd, map_Ke, norm; not a picture's -o and -s, and map_Bump only
// if you say it holds normals (it is meant for heights). STL: both kinds, and the colours
// Materialise Magics writes. PLY: ascii and binary of either byte order; x y z, normals,
// colours, uv, faces and triangle strips; every other element is skipped unharmed.

import { Geometry, Node, Texture } from './gl.js';
import { createLights, standard, textured, basic } from './lit.js';
import { normals } from './shapes.js';

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const fail = (who, what) => { throw new Error(`[clarity/gl] ${who}: ${what}`); };
const asBytes = (d) => (d instanceof Uint8Array ? d : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d));
const asText = (d) => (typeof d === 'string' ? d : new TextDecoder().decode(asBytes(d)));

// ── OBJ ────────────────────────────────────────────────────────────────────────────────

// An OBJ's free curve as points along it. Weighted points [x, y, z, w]; null for a kind or a count that does not fit.
function freeCurve(kind, degree, pts, { from, to, knots }, steps) {
  const out = [], n = pts.length, lift = (p) => [p[0] * p[3], p[1] * p[3], p[2] * p[3], p[3]], drop = (h) => [h[0] / h[3], h[1] / h[3], h[2] / h[3]];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
  if (kind === 'bezier') {                      // spans of degree + 1 corners, each beginning where the last ended
    if (n < degree + 1 || (n - 1) % degree) return null;
    for (let s = 0; s + degree < n; s += degree) for (let k = s ? 1 : 0; k <= steps; k++) {
      let row = pts.slice(s, s + degree + 1).map(lift);
      while (row.length > 1) row = row.slice(1).map((q, i) => mix(row[i], q, k / steps));
      out.push(drop(row[0]));
    }
    return out;
  }
  if (kind === 'bspline') {                     // de Boor, over the file's own knots
    if (!knots || knots.length !== n + degree + 1 || n < degree + 1) return null;
    const lo = Math.max(from, knots[degree]), hi = Math.min(to, knots[n]), count = (n - degree) * steps;
    for (let k = 0; k <= count; k++) {
      const u = lo + (hi - lo) * k / count; let span = degree;
      while (span < n - 1 && u >= knots[span + 1]) span++;
      const d = []; for (let j = 0; j <= degree; j++) d.push(lift(pts[span - degree + j]));
      for (let r = 1; r <= degree; r++) for (let j = degree; j >= r; j--) { const i = span - degree + j, w = knots[i + degree - r + 1] - knots[i], t = w > 0 ? (u - knots[i]) / w : 0; d[j] = mix(d[j - 1], d[j], t); }
      out.push(drop(d[degree]));
    }
    return out;
  }
  if (kind === 'cardinal') {                    // through its corners (Catmull-Rom); the first and last only steer
    if (n < 4) return null;
    for (let s = 1; s + 2 < n; s++) for (let k = s > 1 ? 1 : 0; k <= steps; k++) {
      const t = k / steps, a = pts[s - 1], b = pts[s], c = pts[s + 1], e = pts[s + 2], p = [];
      for (let i = 0; i < 3; i++) p.push(0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - e[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + e[i]) * t * t * t));
      out.push(p);
    }
    return out;
  }
  return null;
}

/**
 * Read the text of an OBJ file. → { meshes, libraries }: one mesh for each object (or group)
 * and material, as triangles: { name, object, group, material, position, normal, uv, color }
 * (uv and color are null when the file has none; uv's v runs down, as the pictures here do).
 * libraries: the .mtl files it names. lines: what the file draws as lines (`l`) and as free curves
 * (`cstype` bezier, bspline or cardinal with `deg`, `curv`, `parm u`; `rat` for weights, a corner's
 * fourth number), one for each object and material: { name, object, group, material, position },
 * position holding a stretch's two ends one after the other; a curve is cut into `curveSteps`
 * stretches (16) for each of its spans.
 */
export function parseOBJ(text, { curveSteps = 16 } = {}) {
  const v = [], vt = [], vn = [], vc = [], vw = [], meshes = [], byKey = new Map(), libraries = [], drawn = [], lineKey = new Map();
  let lineCur = null, kind = '', rational = false, degree = 3, curve = null;
  const stretch = () => {
    if (!lineCur) { const key = object + '\n' + group + '\n' + material; lineCur = lineKey.get(key); if (!lineCur) { lineCur = { name: object || group, object, group, material, p: [] }; lineKey.set(key, lineCur); drawn.push(lineCur); } }
    return lineCur.p;
  };
  let object = '', group = '', material = '', smooth = 0, cur = null, coloured = false, n = 0;
  const lines = asText(text).replace(/\\\r?\n/g, ' ').split('\n');
  const index = (s, count, what) => {
    const i = Number(s), at = i < 0 ? count + i : i - 1;
    if (!(at >= 0 && at < count) || at !== Math.floor(at)) fail('parseOBJ', `line ${n}: a face names ${what} ${s}, and there are ${count} so far`);
    return at;
  };
  for (const raw of lines) {
    n++;
    const hash = raw.indexOf('#'), line = (hash < 0 ? raw : raw.slice(0, hash)).trim();
    if (!line) continue;
    const a = line.split(/\s+/), rest = line.slice(a[0].length).trim();
    switch (a[0]) {
      case 'v':
        v.push(+a[1], +a[2], +a[3]); vw.push(a.length === 5 ? +a[4] : 1);
        if (a.length >= 7) { vc.push(toLinear(+a[4]), toLinear(+a[5]), toLinear(+a[6])); coloured = true; } else vc.push(1, 1, 1);
        break;
      case 'vt': vt.push(+a[1], a.length > 2 ? +a[2] : 0); break;
      case 'vn': vn.push(+a[1], +a[2], +a[3]); break;
      case 'o': object = rest; group = ''; cur = lineCur = null; break;
      case 'g': group = rest; cur = lineCur = null; break;
      case 'usemtl': material = rest; cur = lineCur = null; break;
      case 'mtllib': libraries.push(rest); break;
      case 's': smooth = rest === 'off' || rest === '0' ? 0 : Number(rest) || 1; break;
      case 'f': {
        if (a.length < 4) fail('parseOBJ', `line ${n}: a face of ${a.length - 1} corners`);
        if (!cur) {
          const key = object + '\n' + group + '\n' + material;
          cur = byKey.get(key);
          if (!cur) { cur = { name: object || group, object, group, material, p: [], t: [], n: [], c: [], at: [], sg: [], uvs: 0 }; byKey.set(key, cur); meshes.push(cur); }
        }
        const corners = [];
        for (let k = 1; k < a.length; k++) {
          const s = a[k].split('/');
          corners.push([index(s[0], v.length / 3, 'corner'), s[1] ? index(s[1], vt.length / 2, 'uv') : -1, s[2] ? index(s[2], vn.length / 3, 'normal') : -1]);
        }
        for (let k = 1; k + 1 < corners.length; k++) for (const [pi, ti, ni] of [corners[0], corners[k], corners[k + 1]]) {
          cur.p.push(v[pi * 3], v[pi * 3 + 1], v[pi * 3 + 2]); cur.c.push(vc[pi * 3], vc[pi * 3 + 1], vc[pi * 3 + 2]);
          if (ti >= 0) { cur.t.push(vt[ti * 2], 1 - vt[ti * 2 + 1]); cur.uvs++; } else cur.t.push(0, 0);
          if (ni >= 0) cur.n.push(vn[ni * 3], vn[ni * 3 + 1], vn[ni * 3 + 2]); else cur.n.push(NaN, 0, 0);
          cur.at.push(pi); cur.sg.push(smooth);
        }
        break;
      }
      case 'l': {                               // a line through corners
        if (a.length < 3) fail('parseOBJ', `line ${n}: a line of ${a.length - 1} corner`);
        const out = stretch(); let before = -1;
        for (let k = 1; k < a.length; k++) { const at = index(a[k].split('/')[0], v.length / 3, 'corner'); if (before >= 0) out.push(v[before * 3], v[before * 3 + 1], v[before * 3 + 2], v[at * 3], v[at * 3 + 1], v[at * 3 + 2]); before = at; }
        break;
      }
      case 'cstype': rational = a[1] === 'rat'; kind = a[rational ? 2 : 1] || ''; break;
      case 'deg': degree = Math.max(1, Number(a[1]) | 0); break;
      case 'curv': curve = { from: +a[1], to: +a[2], at: a.slice(3).map((s) => index(s, v.length / 3, 'corner')), knots: null, line: n }; break;
      case 'parm': if (curve && a[1] === 'u') curve.knots = a.slice(2).map(Number); break;
      case 'end': {
        if (!curve) break;
        const pts = curve.at.map((i) => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2], rational ? vw[i] : 1]), out = stretch(), path = freeCurve(kind, degree, pts, curve, Math.max(1, curveSteps | 0));
        if (!path) fail('parseOBJ', `line ${curve.line}: a ${kind || 'nameless'} curve of degree ${degree} with ${pts.length} corners${kind === 'bspline' ? ` and ${curve.knots?.length ?? 0} knots` : ''} cannot be drawn`);
        for (let k = 0; k + 1 < path.length; k++) out.push(path[k][0], path[k][1], path[k][2], path[k + 1][0], path[k + 1][1], path[k + 1][2]);
        curve = null;
        break;
      }
      default:                                  // points, surfaces, and what a program added of its own: not read
    }
  }
  // corners the file gave no normal: flat, or rounded over the corners that share a place within one smoothing group
  const round = new Map(), face = (p, i) => {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  };
  for (const m of meshes) for (let i = 0; i < m.p.length; i += 9) {
    const f = face(m.p, i);
    for (let k = 0; k < 3; k++) {
      const c = i / 3 + k;
      if (m.n[c * 3] === m.n[c * 3] || !m.sg[c]) continue;
      const key = m.sg[c] + ':' + m.at[c], sum = round.get(key);
      if (sum) { sum[0] += f[0]; sum[1] += f[1]; sum[2] += f[2]; } else round.set(key, f.slice());
    }
  }
  return {
    libraries,
    lines: drawn.filter((l) => l.p.length).map((l) => ({ name: l.name, object: l.object, group: l.group, material: l.material, position: new Float32Array(l.p) })),
    meshes: meshes.map((m) => {
      for (let i = 0; i < m.p.length; i += 9) {
        const f = face(m.p, i);
        for (let k = 0; k < 3; k++) {
          const c = i / 3 + k;
          if (m.n[c * 3] === m.n[c * 3]) continue;
          const w = m.sg[c] ? round.get(m.sg[c] + ':' + m.at[c]) : f, l = Math.hypot(w[0], w[1], w[2]) || 1;
          m.n[c * 3] = w[0] / l; m.n[c * 3 + 1] = w[1] / l; m.n[c * 3 + 2] = w[2] / l;
        }
      }
      return { name: m.name, object: m.object, group: m.group, material: m.material, position: new Float32Array(m.p), normal: new Float32Array(m.n), uv: m.uvs ? new Float32Array(m.t) : null, color: coloured ? new Float32Array(m.c) : null };
    }),
  };
}

// a picture named in a material: the options before its name are passed over (-clamp on is kept)
function pictureOf(words) {
  let i = 0, clamp = false;
  while (i < words.length && words[i][0] === '-' && words.length - i > 1) {
    const o = words[i++].toLowerCase();
    if (o === '-clamp') clamp = words[i++] === 'on';
    else if (o === '-o' || o === '-s' || o === '-t') { let k = 0; while (k < 3 && i < words.length - 1 && !isNaN(Number(words[i]))) { i++; k++; } }
    else if (o === '-mm') i += 2;
    else i++;
  }
  return { file: words.slice(i).join(' '), clamp };
}

/**
 * Read the text of an MTL file. → { name: { name, color, emissive (linear), roughness, metalness,
 * opacity, map, emissiveMap, normalMap, bump, clamp } }: the pictures as the file names them.
 * A shininess (Ns) is taken as roughness = 1 − √(Ns / 1000), which is what Blender writes.
 */
export function parseMTL(text) {
  const out = {}; let m = null;
  for (const raw of asText(text).split('\n')) {
    const hash = raw.indexOf('#'), line = (hash < 0 ? raw : raw.slice(0, hash)).trim();
    if (!line) continue;
    const a = line.split(/\s+/), k = a[0].toLowerCase(), rest = line.slice(a[0].length).trim(), three = () => [toLinear(+a[1]), toLinear(+(a[2] ?? a[1])), toLinear(+(a[3] ?? a[1]))];
    if (k === 'newmtl') { m = out[rest] = { name: rest, color: [1, 1, 1], emissive: [0, 0, 0], roughness: 1, metalness: 0, opacity: 1, map: null, emissiveMap: null, normalMap: null, bump: null, clamp: false }; continue; }
    if (!m) continue;
    if (k === 'kd') m.color = three();
    else if (k === 'ke') m.emissive = three();
    else if (k === 'ns') { if (m._pr === undefined) m.roughness = 1 - Math.sqrt(Math.min(Math.max(+a[1], 0), 1000) / 1000); }
    else if (k === 'pr') { m.roughness = +a[1]; m._pr = true; }
    else if (k === 'pm') m.metalness = +a[1];
    else if (k === 'd') { m.opacity = +a[1]; m._d = true; }
    else if (k === 'tr') { if (!m._d) m.opacity = 1 - +a[1]; }
    else if (k === 'map_kd' || k === 'map_ke' || k === 'norm' || k === 'map_kn' || k === 'map_bump' || k === 'bump') {
      const p = pictureOf(a.slice(1));
      if (k === 'map_kd') { m.map = p.file; m.clamp = p.clamp; } else if (k === 'map_ke') m.emissiveMap = p.file; else if (k === 'norm' || k === 'map_kn') m.normalMap = p.file; else m.bump = p.file;
    }
  }
  for (const name in out) { delete out[name]._pr; delete out[name]._d; }
  return out;
}

// ── STL ────────────────────────────────────────────────────────────────────────────────

/**
 * Read an STL file, of either kind (bytes, or the text of the written kind).
 * → { name, triangles, position, normal, color }: each triangle's normal is worked out from its
 * corners (the file's own is taken only for a triangle with no area); color is null unless the
 * file carries the colours Materialise Magics writes.
 */
export function parseSTL(data) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : asBytes(data);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), count = bytes.length >= 84 ? view.getUint32(80, true) : -1;
  let name = '', position, given, color = null;
  if (count >= 0 && 84 + count * 50 === bytes.length) {
    // 80 bytes of anything, how many triangles, then for each: a normal, three corners, two bytes
    let head = ''; for (let i = 0; i < 80; i++) head += String.fromCharCode(bytes[i]);
    name = head.replace(/\0.*$/, '').trim();
    const tint = head.indexOf('COLOR=');
    position = new Float32Array(count * 9); given = new Float32Array(count * 3);
    if (tint >= 0 && tint + 10 <= 80) color = new Float32Array(count * 9);
    for (let t = 0, o = 84; t < count; t++, o += 50) {
      for (let k = 0; k < 3; k++) given[t * 3 + k] = view.getFloat32(o + k * 4, true);
      for (let k = 0; k < 9; k++) position[t * 9 + k] = view.getFloat32(o + 12 + k * 4, true);
      if (color) {
        const bits = view.getUint16(o + 48, true), own = !(bits & 0x8000);
        const rgb = own ? [(bits & 31) / 31, ((bits >> 5) & 31) / 31, ((bits >> 10) & 31) / 31] : [bytes[tint + 6] / 255, bytes[tint + 7] / 255, bytes[tint + 8] / 255];
        for (let k = 0; k < 9; k++) color[t * 9 + k] = toLinear(rgb[k % 3]);
      }
    }
  } else {
    const text = asText(bytes);
    if (!/^\s*solid\b/.test(text) || !/\bfacet\b/.test(text)) fail('parseSTL', bytes.length < 84 ? 'this is not an STL file' : `this is not an STL file: its ${bytes.length} bytes are neither the ${84 + Math.max(count, 0) * 50} its count of triangles asks for nor the written kind`);
    name = (/^\s*solid[ \t]*([^\r\n]*)/.exec(text)[1] || '').trim();
    const p = [], g = [], num = '([-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][-+]?\\d+)?)', sp = '\\s+';
    const facet = new RegExp('facet' + sp + 'normal' + sp + num + sp + num + sp + num + '\\s+outer' + sp + 'loop((?:\\s+vertex' + sp + num + sp + num + sp + num + ')+)\\s+endloop\\s+endfacet', 'g'), corner = new RegExp('vertex' + sp + num + sp + num + sp + num, 'g');
    for (let f; (f = facet.exec(text));) {
      const c = [...f[4].matchAll(corner)];
      if (c.length !== 3) fail('parseSTL', `a facet of ${c.length} corners`);
      g.push(+f[1], +f[2], +f[3]);
      for (const m of c) p.push(+m[1], +m[2], +m[3]);
    }
    position = new Float32Array(p); given = new Float32Array(g);
  }
  const normal = new Float32Array(position.length);
  for (let i = 0, t = 0; i < position.length; i += 9, t++) {
    const p = position, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z);
    if (!(l > 0)) { x = given[t * 3]; y = given[t * 3 + 1]; z = given[t * 3 + 2]; l = Math.hypot(x, y, z) || 1; }
    for (let k = 0; k < 3; k++) { normal[i + k * 3] = x / l; normal[i + k * 3 + 1] = y / l; normal[i + k * 3 + 2] = z / l; }
  }
  return { name, triangles: position.length / 9, position, normal, color };
}

// ── PLY ────────────────────────────────────────────────────────────────────────────────

const PLY_TYPES = { char: 'Int8', int8: 'Int8', uchar: 'Uint8', uint8: 'Uint8', short: 'Int16', int16: 'Int16', ushort: 'Uint16', uint16: 'Uint16', int: 'Int32', int32: 'Int32', uint: 'Uint32', uint32: 'Uint32', float: 'Float32', float32: 'Float32', double: 'Float64', float64: 'Float64' };
const PLY_BYTES = { Int8: 1, Uint8: 1, Int16: 2, Uint16: 2, Int32: 4, Uint32: 4, Float32: 4, Float64: 8 };
const PLY_FULL = { Uint8: 255, Uint16: 65535, Int8: 127, Int16: 32767 };

/**
 * Read a PLY file: written out, or binary of either byte order (bytes, or the text of the written kind).
 * → { vertices, faces, position, normal, uv, color, index, comments, elements }: normal, uv and
 * color are null when the file has none (uv's v runs down; colours are made linear), index is
 * null for a cloud of points. Faces of more than three corners are cut as fans, triangle strips
 * into triangles. elements: every element the file has, with its count and its properties' names.
 */
export function parsePLY(data) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : asBytes(data);
  // the header is text, up to the line that says end_header
  let end = -1, head = '';
  for (let i = 0; i < bytes.length && i < 1 << 20; i++) {
    head += String.fromCharCode(bytes[i]);
    if (bytes[i] === 10 && /(^|\n)end_header\r?\n$/.test(head.slice(-13))) { end = i + 1; break; }
  }
  if (end < 0 || !/^ply\r?\n/.test(head)) fail('parsePLY', 'this is not a PLY file: it does not begin with "ply" and a header that ends with "end_header"');
  const elements = [], comments = []; let format = '';
  for (const raw of head.split('\n')) {
    const a = raw.trim().split(/\s+/);
    if (a[0] === 'format') format = a[1];
    else if (a[0] === 'comment') comments.push(raw.trim().slice(8));
    else if (a[0] === 'element') elements.push({ name: a[1], count: Number(a[2]), properties: [] });
    else if (a[0] === 'property') {
      const e = elements[elements.length - 1], type = (t) => PLY_TYPES[t] || fail('parsePLY', `a property of a kind it does not know: ${t}`);
      if (!e) fail('parsePLY', 'a property before any element');
      if (a[1] === 'list') e.properties.push({ name: a[4], list: type(a[2]), type: type(a[3]) }); else e.properties.push({ name: a[2], type: type(a[1]) });
    }
  }
  if (format !== 'ascii' && format !== 'binary_little_endian' && format !== 'binary_big_endian') fail('parsePLY', `a format it does not know: ${format || 'none given'}`);
  // one way to take the next number, whichever kind the file is
  let next;
  if (format === 'ascii') {
    const words = asText(bytes.subarray(end)).split(/\s+/); let w = words[0] === '' ? 1 : 0;
    next = () => { if (w >= words.length || words[w] === '') fail('parsePLY', 'the file ends before its numbers do'); return Number(words[w++]); };
  } else {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), little = format === 'binary_little_endian'; let o = end;
    next = (type) => { const size = PLY_BYTES[type]; if (o + size > bytes.length) fail('parsePLY', 'the file ends before its numbers do'); const x = view['get' + type](o, little); o += size; return x; };
  }
  const out = { vertices: 0, faces: 0, position: null, normal: null, uv: null, color: null, index: null, comments, elements: elements.map((e) => ({ name: e.name, count: e.count, properties: e.properties.map((p) => p.name) })) };
  const tris = [];
  for (const e of elements) {
    if (e.name === 'vertex') {
      const at = (...names) => e.properties.findIndex((p) => !p.list && names.includes(p.name));
      const x = at('x'), y = at('y'), z = at('z'), nx = at('nx'), ny = at('ny'), nz = at('nz'), r = at('red', 'r', 'diffuse_red'), g = at('green', 'g', 'diffuse_green'), b = at('blue', 'b', 'diffuse_blue'), s = at('s', 'u', 'texture_u'), t = at('t', 'v', 'texture_v');
      if (x < 0 || y < 0 || z < 0) fail('parsePLY', 'its corners have no x, y and z');
      const n = e.count, row = new Array(e.properties.length), full = (i) => PLY_FULL[e.properties[i].type] || 1;
      out.vertices = n; out.position = new Float32Array(n * 3);
      if (nx >= 0 && ny >= 0 && nz >= 0) out.normal = new Float32Array(n * 3);
      if (r >= 0 && g >= 0 && b >= 0) out.color = new Float32Array(n * 3);
      if (s >= 0 && t >= 0) out.uv = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < row.length; k++) { const p = e.properties[k]; if (p.list) { for (let c = next(p.list); c > 0; c--) next(p.type); } else row[k] = next(p.type); }
        out.position[i * 3] = row[x]; out.position[i * 3 + 1] = row[y]; out.position[i * 3 + 2] = row[z];
        if (out.normal) { out.normal[i * 3] = row[nx]; out.normal[i * 3 + 1] = row[ny]; out.normal[i * 3 + 2] = row[nz]; }
        if (out.color) { out.color[i * 3] = toLinear(row[r] / full(r)); out.color[i * 3 + 1] = toLinear(row[g] / full(g)); out.color[i * 3 + 2] = toLinear(row[b] / full(b)); }
        if (out.uv) { out.uv[i * 2] = row[s]; out.uv[i * 2 + 1] = 1 - row[t]; }
      }
    } else {
      const strips = e.name === 'tristrips', which = e.name === 'face' || strips ? e.properties.findIndex((p) => p.list && (p.name === 'vertex_indices' || p.name === 'vertex_index')) : -1;
      for (let i = 0; i < e.count; i++) for (let k = 0; k < e.properties.length; k++) {
        const p = e.properties[k];
        if (!p.list) { next(p.type); continue; }
        const c = next(p.list), list = k === which ? [] : null;
        for (let j = 0; j < c; j++) { const x = next(p.type); list?.push(x); }
        if (!list) continue;
        if (strips) { for (let j = 0, run = 0; j < list.length; j++) { if (list[j] < 0) { run = 0; continue; } if (++run >= 3) { if (run % 2) tris.push(list[j - 2], list[j - 1], list[j]); else tris.push(list[j - 1], list[j - 2], list[j]); } } }
        else { out.faces++; for (let j = 1; j + 1 < list.length; j++) tris.push(list[0], list[j], list[j + 1]); }
      }
    }
  }
  if (!out.position) fail('parsePLY', 'it has no corners (no element named vertex)');
  if (tris.length) {
    for (const i of tris) if (!(i >= 0 && i < out.vertices)) fail('parsePLY', `a face names corner ${i}, and there are ${out.vertices}`);
    out.index = new Uint32Array(tris);
  }
  return out;
}

// ── as models ──────────────────────────────────────────────────────────────────────────

// a URL, bytes or text → bytes or text, and where the file's neighbours are
async function take(who, source, get, baseUrl) {
  if (typeof source === 'string' && !/[\n\r]/.test(source)) {
    const res = await get(source);
    if (!res.ok) fail(who, `${source}: ${res.status}`);
    return { data: new Uint8Array(await res.arrayBuffer()), base: baseUrl || source.slice(0, source.lastIndexOf('/') + 1) };
  }
  if (source == null) fail(who, 'nothing to read');
  return { data: source, base: baseUrl };
}

// corners smoothed over a mesh with an index: every triangle's normal, weighed by its area, added at its corners
function rounded(p, index) {
  const n = new Float32Array(p.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3, ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
    for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}
// z was up in the file: y is up here
const stand = (a) => { if (a) for (let i = 0; i < a.length; i += 3) { const y = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = -y; } return a; };

// what loadGLTF() returns, of plain meshes: so that <Model src>, an animator, bounds and dispose() are the same for every kind of file
function asModel(name, parts, materials, textures, { castShadow, up }) {
  const scene = new Node(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], geometries = [], meshes = [];
  scene.name = name || '';
  for (const part of parts) {
    if (up === 'z') { stand(part.attributes.position.data); stand(part.attributes.normal?.data); }
    const p = part.attributes.position.data;
    for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < min[k]) min[k] = p[i]; if (p[i] > max[k]) max[k] = p[i]; }
    const geometry = new Geometry({ attributes: part.attributes, index: part.index || null, mode: part.mode || 'triangles' }), node = new Node(geometry, part.material);
    node.name = part.name || ''; node.layers = castShadow ? 3 : 1;
    geometries.push(geometry); meshes.push(node); scene.add(node);
  }
  if (!meshes.length) { min.fill(0); max.fill(0); }
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  return {
    scene, nodes: meshes, meshes, materials, skins: [], clips: [], names: [], cameras: [], lights: [], morphs: [], json: null,
    morph(_, value) { return value === undefined ? 0 : this; },
    bounds: { min, max, center, radius: Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 },
    /** A mesh by the name it has in the file. */
    find(n) { return meshes.find((m) => m.name === n) ?? null; },
    dispose() { for (const g of geometries) g.dispose(); for (const t of textures) t.dispose(); },
  };
}

/**
 * Load an OBJ model. source: a URL, or the file's bytes or text. Options:
 *   lights        the lights its materials answer to (createLights(), or a <Scene>'s api.lights); without them it brings its own
 *   mtl           its materials: the text of an .mtl, or what parseMTL() gave; false: none. Not given: the .mtl the file names is fetched from beside it
 *   baseUrl       where the .mtl and the pictures are; a URL source knows this itself
 *   fetch, decodeImage, anisotropy, castShadow, receiveShadow   as loadGLTF()
 *   bumpIsNormal  a map_Bump in the .mtl holds normals (Blender writes them so), not heights
 *   up            'z': the file's z is up (it is turned to stand)
 *   material      one material for all of it, in place of the file's
 *   curveSteps    the stretches a span of one of the file's curves is cut into (16)
 * → what loadGLTF() returns ({ scene, meshes, materials, bounds, find(name), dispose(), … }), `missing`: the files it asked for and did not get,
 *   and `lines`: what the file draws as lines and curves, each a node in the scene already, drawn one pixel wide in its material's
 *   colour (for a width: <Line points={ node.geometry } width={ 3 } />, and node.visible = false).
 */
export async function loadOBJ(source, { lights = null, mtl, baseUrl = '', fetch: get = globalThis.fetch, decodeImage = null, anisotropy = 1, castShadow = false, receiveShadow = false, bumpIsNormal = false, up = 'y', material = null, curveSteps = 16 } = {}) {
  const { data, base } = await take('loadOBJ', source, get, baseUrl), obj = parseOBJ(data, { curveSteps }), missing = [], textures = new Map();
  lights ||= createLights();
  decodeImage ||= typeof createImageBitmap === 'function' ? (blob) => createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) : null;
  const near = (file) => { const f = file.replace(/\\/g, '/'); return /^([a-zA-Z]:|\/)/.test(f) && !/^(https?:|data:|blob:)/.test(f) ? base + f.slice(f.lastIndexOf('/') + 1) : /^(https?:|data:|blob:)/.test(f) ? f : base + f; };
  let library = {};
  if (material || mtl === false) library = {};
  else if (mtl && typeof mtl === 'object' && !ArrayBuffer.isView(mtl) && !(mtl instanceof ArrayBuffer)) library = mtl;
  else if (mtl) library = parseMTL(mtl);
  else for (const file of obj.libraries) {
    try { const res = await get(near(file)); if (!res.ok) throw 0; Object.assign(library, parseMTL(await res.text())); } catch { missing.push(file); }
  }
  const picture = async (file, srgb, clamp) => {
    if (!file || !decodeImage) return null;
    const key = file + (srgb ? ':s' : ':l');
    if (!textures.has(key)) {
      let t = null;
      try {
        const res = await get(near(file)); if (!res.ok) throw 0;
        const img = await decodeImage(await res.blob());
        t = new Texture({ width: img.width, height: img.height, data: img.data ?? img, format: srgb ? 'srgb8' : 'rgba8', filter: 'linear', wrap: clamp ? 'clamp' : 'repeat', mipmap: true, anisotropy });
      } catch { missing.push(file); }
      textures.set(key, t);
    }
    return textures.get(key);
  };
  const made = new Map(), make = async (name) => {
    if (material) return material;
    if (made.has(name)) return made.get(name);
    const m = library[name] || {}, common = { color: m.color || [1, 1, 1], emissive: m.emissive || [0, 0, 0], roughness: m.roughness ?? 1, metalness: m.metalness ?? 0, opacity: m.opacity ?? 1, receiveShadow };
    const map = await picture(m.map, true, m.clamp), emissiveMap = await picture(m.emissiveMap, true, false), normalMap = await picture(m.normalMap || (bumpIsNormal ? m.bump : null), false, false);
    const mat = map || emissiveMap || normalMap || common.opacity < 1 ? textured(lights, { ...common, map, emissiveMap, normalMap, transparent: common.opacity < 1 }) : standard(lights, common);
    mat.name = name;
    made.set(name, mat);
    return mat;
  };
  const parts = [];
  for (const m of obj.meshes) {
    const attributes = { position: { data: m.position }, normal: { data: m.normal } };
    if (m.uv) attributes.uv = { data: m.uv, size: 2 };
    if (m.color) attributes.color = { data: m.color };
    parts.push({ name: m.name, attributes, material: await make(m.material) });
  }
  const model = asModel('', parts, material ? [material] : [...made.values()], [...textures.values()].filter(Boolean), { castShadow, up });
  model.missing = missing;
  // what the file draws as lines and curves: lines one pixel wide, in the colour of their material
  model.lines = [];
  if (obj.lines.length) {
    const b = model.bounds, made = [];
    if (!model.meshes.length) { b.min.fill(Infinity); b.max.fill(-Infinity); }
    for (const l of obj.lines) {
      if (up === 'z') stand(l.position);
      const p = l.position, level = new Float32Array(p.length);
      for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < b.min[k]) b.min[k] = p[i]; if (p[i] > b.max[k]) b.max[k] = p[i]; if (k === 1) level[i] = 1; }
      const geometry = new Geometry({ attributes: { position: { data: p }, normal: { data: level } }, mode: 'lines' }), node = new Node(geometry, basic(lights, { color: library[l.material]?.color || [1, 1, 1] }));
      node.name = l.name; node.pickable = false; model.scene.add(node); model.lines.push(node); made.push(geometry);
    }
    for (let k = 0; k < 3; k++) b.center[k] = (b.min[k] + b.max[k]) / 2;
    b.radius = Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) / 2;
    const end = model.dispose; model.dispose = () => { end.call(model); for (const g of made) g.dispose(); };
  }
  return model;
}

// one material for a file that names none: yours, or a lit one of the colour and finish asked for
const plain = (lights, { material, color, roughness, metalness, receiveShadow }) => material || standard(lights, { color, roughness, metalness, receiveShadow });

/**
 * Load an STL model. source: a URL, or the file's bytes (or the text of the written kind). Options:
 *   lights, castShadow, receiveShadow   as loadOBJ()
 *   color, roughness, metalness         what it is made of ('#ffffff', 0.6, 0): an STL says nothing of that
 *   smooth        round the edges between triangles that meet at less than this angle, in degrees (0: every triangle flat)
 *   up            'z': the file's z is up, as parts for printing are (it is turned to stand)
 *   material      a material of your own, in place of those three
 * → what loadGLTF() returns, of one mesh.
 */
export async function loadSTL(source, { lights = null, fetch: get = globalThis.fetch, castShadow = false, receiveShadow = false, color = '#ffffff', roughness = 0.6, metalness = 0, smooth = 0, up = 'y', material = null } = {}) {
  const { data } = await take('loadSTL', source, get, ''), stl = parseSTL(data);
  lights ||= createLights();
  const mat = plain(lights, { material, color, roughness, metalness, receiveShadow }), attributes = { position: { data: stl.position }, normal: { data: smooth > 0 ? new Float32Array(normals(stl.position, smooth)) : stl.normal } };
  if (stl.color) attributes.color = { data: stl.color };
  return asModel(stl.name, [{ name: stl.name, attributes, material: mat }], [mat], [], { castShadow, up });
}

/**
 * Load a PLY model. source: a URL, or the file's bytes (or the text of the written kind). Options:
 *   lights, castShadow, receiveShadow, color, roughness, metalness, up, material   as loadSTL()
 *   pointSize     a file with no faces is a cloud of points: how many pixels wide each is drawn (2). They are not lit: each shows its colour
 * Corners' colours are kept and multiply the colour; where the file gives no normals they are rounded over the mesh.
 * → what loadGLTF() returns, of one mesh.
 */
export async function loadPLY(source, { lights = null, fetch: get = globalThis.fetch, castShadow = false, receiveShadow = false, color = '#ffffff', roughness = 0.6, metalness = 0, up = 'y', material = null, pointSize = 2 } = {}) {
  const { data } = await take('loadPLY', source, get, ''), ply = parsePLY(data);
  lights ||= createLights();
  const attributes = { position: { data: ply.position } };
  if (ply.color) attributes.color = { data: ply.color };
  let mat, mode = 'triangles';
  if (ply.index) {
    attributes.normal = { data: ply.normal || rounded(ply.position, ply.index) };
    if (ply.uv) attributes.uv = { data: ply.uv, size: 2 };
    mat = plain(lights, { material, color, roughness, metalness, receiveShadow });
  } else {
    mode = 'points';
    mat = material || pointsMaterial(lights, { color, size: pointSize });
  }
  return asModel('', [{ name: '', attributes, index: ply.index, mode, material: mat }], [mat], [], { castShadow, up });
}

/**
 * Load a Draco file (.drc) on its own: a mesh, or a cloud of points told in order. source: a URL, or the file's bytes. Options:
 *   lights, castShadow, receiveShadow, color, roughness, metalness, up, material, pointSize   as loadPLY()
 * The decoder is the package's own (the one glTF's packed meshes are opened with), fetched when this is first called. The
 * points' colours are kept and multiply the colour; normals the file lacks are rounded over the mesh; uv's v is turned to run
 * down. A cloud packed as a k-d tree is refused by name: the format's specification does not describe that way.
 * → what loadGLTF() returns, of one mesh.
 */
export async function loadDRC(source, { lights = null, fetch: get = globalThis.fetch, castShadow = false, receiveShadow = false, color = '#ffffff', roughness = 0.6, metalness = 0, up = 'y', material = null, pointSize = 2 } = {}) {
  const { data } = await take('loadDRC', source, get, '');
  if (typeof data === 'string') fail('loadDRC', 'a Draco file is bytes, not text');
  const { decodeDraco } = await import('./draco.js'), d = decodeDraco(asBytes(data)), of = (type, n) => d.attributes.find((a) => a.type === type && a.components >= n);
  // as floats: whole numbers that stand for a part of one (a byte for a colour) are divided by all they can say
  const floats = (a, part) => { if (a.data instanceof Float32Array) return a.data; const full = part || a.normalized ? 2 ** (a.data.BYTES_PER_ELEMENT * 8 - (a.data instanceof Int8Array || a.data instanceof Int16Array || a.data instanceof Int32Array ? 1 : 0)) - 1 : 1; return Float32Array.from(a.data, (v) => v / full); };
  const pos = of('position', 3), nor = of('normal', 3), uv = of('uv', 2), col = of('color', 3);
  if (!pos || pos.components !== 3) fail('loadDRC', 'it has no places for its points (no position of three numbers)');
  lights ||= createLights();
  const attributes = { position: { data: floats(pos) } };
  if (col) { const c = floats(col, true), n = col.components, lin = new Float32Array(d.points * 3); for (let i = 0; i < d.points; i++) for (let k = 0; k < 3; k++) lin[i * 3 + k] = toLinear(c[i * n + k]); attributes.color = { data: lin }; }
  let mat, mode = 'triangles', index = null;
  if (d.faces.length) {
    index = d.faces;
    attributes.normal = { data: nor ? floats(nor) : rounded(attributes.position.data, index) };
    if (uv) { const t = floats(uv), n = uv.components, down = new Float32Array(d.points * 2); for (let i = 0; i < d.points; i++) { down[i * 2] = t[i * n]; down[i * 2 + 1] = 1 - t[i * n + 1]; } attributes.uv = { data: down, size: 2 }; }
    mat = plain(lights, { material, color, roughness, metalness, receiveShadow });
  } else {
    mode = 'points';
    mat = material || pointsMaterial(lights, { color, size: pointSize });
  }
  return asModel('', [{ name: '', attributes, index, mode, material: mat }], [mat], [], { castShadow, up });
}

/**
 * A material for a geometry of points (`mode: 'points'`): each is a square `size` pixels wide,
 * of `color` times the point's own colour if the geometry has one. Not lit.
 */
export function pointsMaterial(lights, { color = '#ffffff', size = 2 } = {}) {
  const m = basic(lights, { color });
  m.uniforms.uPointSize = { value: Number(size) };
  m.vertex = 'uniform float uPointSize;\n' + m.vertex.replace(/\}\s*$/, '  gl_PointSize = uPointSize;\n}');
  m._key = null;
  return m;
}
