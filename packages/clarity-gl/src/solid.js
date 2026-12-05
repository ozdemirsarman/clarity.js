// @clarity-js/gl — a solid said in a few lines, made, and checked before it is handed over.
//
//   plate  = box 4 0.4 2 | round 0.05
//   holes  = cylinder 0.25 1 | at 1.5 0 0.6 | mirror xz
//   knob   = sphere 0.3 | on plate top | color #e24a4a
//   expect holes 4
//   plate - holes + knob
//
// For a person in a hurry and for an AI agent: a thing is described by what it is (a plate, four holes, a knob that
// sits on the plate's top), not by corners and their numbers. Every line is a shape from a formula (sdf.js), so the
// same text is drawn as it is by <SDF>, with no triangles, and becomes triangles for a file, for physics, for print.
//
// What makes it fit for an agent is the check. A solid that was made is looked at before anything is written: is it
// there at all, is it closed, is it one piece, has it the holes that were asked for, is a part too thin for the grid
// it was made on. What is wrong is said with where it is and what would mend it, and nothing is handed over: a bad
// model does not get into a game without anyone having seen it.
//
// The language, a line at a time:
//
//   name = shape            a part to use below by its name          w = 4      a number to use by its name
//   shape                   (a line with no name) the solid itself; with none, the last part named
//   expect …                what must be true of the solid (below)
//   // a note
//
//   a shape is one of       sphere r · box w h d (box s) · cylinder r h · cone r h · torus ring tube · capsule length r ·
//                           ellipsoid rx ry rz · octahedron r · a part's name · ( … )
//   then, each after a |    at x y z · turn x y z (degrees) · scale s · round r · shell t · mirror x|y|z|xz… ·
//                           repeat px py pz count · twist degrees-a-unit · color #e24a4a ·
//                           on part top|bottom|left|right|front|back [gap]     set down on that side of a part
//                           center part                                         its middle on that part's middle
//   and joined              a + b (both) · a - b (a with b cut out) · a & b (what both share), left to right;
//                           ( a + b ) | smooth 0.2 softens the seam
//
//   expect pieces 1         how many separate pieces (1 unless said otherwise)
//   expect holes 4          how many holes go through it (not checked unless said)
//   expect volume > 2       its volume, or `< 5`
//   expect clearance a b >= 0.1     the nearest two parts come to one another
//
// Units are the scene's (a metre, in a headset); y is up; a shape is centred on the origin until it is moved.

import { sdf } from './sdf.js';
import { thin } from './clusters.js';

const CREASE = Math.cos(38 * Math.PI / 180);

const PRIMS = { sphere: [1, 1], box: [1, 3], cylinder: [2, 2], cone: [2, 2], torus: [2, 2], capsule: [2, 2], ellipsoid: [3, 3], octahedron: [1, 1] };
const SIDES = { top: [1, 1], bottom: [1, -1], right: [0, 1], left: [0, -1], front: [2, 1], back: [2, -1] };
const OPS = ['at', 'turn', 'scale', 'round', 'shell', 'mirror', 'repeat', 'twist', 'color', 'colour', 'smooth', 'on', 'center', 'centre'];
const RAD = Math.PI / 180;

const painted = (shape) => shape.kind === 'color' || shape.kids.some(painted);

class SolidError extends Error {
  constructor(message, line) { super(line ? `line ${line}: ${message}` : message); this.name = 'SolidError'; this.line = line ?? null; }
}

/**
 * The text → { shape, parts: { name: shape }, numbers: { name: value }, expects: [ … ] }.
 * Throws a SolidError (with .line) for a line that cannot be read, saying what was expected there.
 */
export function readSolid(text) {
  const parts = {}, numbers = {}, expects = [];
  let result = null, last = null;
  const lines = String(text).split(/\r?\n/);
  for (let n = 0; n < lines.length; n++) {
    const line = n + 1, src = lines[n].replace(/\/\/.*$/, '').trim();
    if (!src) continue;
    const fail = (m) => { throw new SolidError(m, line); };
    const tokens = src.replace(/([()|])/g, ' $1 ').trim().split(/\s+/);
    let at = 0;
    const peek = () => tokens[at], take = () => tokens[at++];
    const isNumber = (t) => t !== undefined && (/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(t) || Object.hasOwn(numbers, t));
    const number = (what) => { const t = take(); if (!isNumber(t)) fail(`${what} is a number${t === undefined ? ', and the line ends' : `, not "${t}"`}`); return Object.hasOwn(numbers, t) ? numbers[t] : Number(t); };
    const part = (what) => { const t = take(); if (!Object.hasOwn(parts, t ?? '')) fail(`${what} is a part named above${t === undefined ? ', and the line ends' : `; there is no "${t}"`}${Object.keys(parts).length ? ' (' + Object.keys(parts).join(', ') + ')' : ''}`); return t; };

    const atom = () => {
      const t = take();
      if (t === undefined) fail('a shape was expected, and the line ends');
      if (t === '(') { const e = expr(); if (take() !== ')') fail('a ( is not closed'); return e; }
      if (PRIMS[t]) {
        const [least, most] = PRIMS[t], v = [];
        while (v.length < most && isNumber(peek())) v.push(number());
        if (v.length < least) fail(`${t} takes ${least === most ? least : least + ' to ' + most} number${most > 1 ? 's' : ''} (${{ sphere: 'radius', box: 'width height depth, or one size', cylinder: 'radius height', cone: 'radius height', torus: 'ring tube', capsule: 'length radius', ellipsoid: 'rx ry rz', octahedron: 'radius' }[t]})`);
        if (v.some((x) => !(x > 0))) fail(`${t}: a size is more than 0`);
        if (t === 'box') { if (v.length === 2) fail('box takes width height depth, or one size'); return sdf.box(v.length === 1 ? [v[0], v[0], v[0]] : v); }
        if (t === 'ellipsoid') return sdf.ellipsoid(v);
        return sdf[t](...v);
      }
      if (Object.hasOwn(parts, t)) return parts[t];
      fail(Object.hasOwn(numbers, t) ? `"${t}" is a number, and a shape was expected` : `"${t}" is not a shape (${Object.keys(PRIMS).join(', ')}) nor a part named above`);
    };
    const unit = () => {
      let s = atom();
      while (peek() === '|') {
        take();
        const op = take();
        if (!OPS.includes(op ?? '')) fail(`after | comes one of ${OPS.filter((o) => o !== 'colour' && o !== 'centre').join(', ')}${op === undefined ? '' : `, not "${op}"`}`);
        if (op === 'at') s = s.at([number('at x'), number('at y'), number('at z')]);
        else if (op === 'turn') s = s.turn([number('turn x') * RAD, number('turn y') * RAD, number('turn z') * RAD]);
        else if (op === 'scale') { const k = number('scale'); if (!(k > 0)) fail('scale is more than 0'); s = s.scale(k); }
        else if (op === 'round') s = s.round(number('round'));
        else if (op === 'shell') { const t = number('shell'); if (!(t > 0)) fail('shell: the thickness of the skin is more than 0'); s = s.shell(t); }
        else if (op === 'mirror') { const axes = take(); if (!/^[xyz]{1,3}$/.test(axes ?? '')) fail('mirror takes the axes: x, y, z, xz …'); s = s.mirror(axes); }
        else if (op === 'repeat') { const p = [number('repeat x'), number('repeat y'), number('repeat z')]; if (!isNumber(peek())) fail('repeat takes how many each way after the three distances (repeat 1 0 0 2: five in a row)'); s = s.repeat(p, Math.round(number())); }
        else if (op === 'twist') s = s.twist(number('twist') * RAD);
        else if (op === 'color' || op === 'colour') { const c = take(); if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c ?? '')) fail('color takes a colour as #rgb or #rrggbb'); s = s.color(c); }
        else if (op === 'smooth') { try { s = s.smooth(number('smooth')); } catch (e) { if (e instanceof SolidError) throw e; fail('smooth softens the seam of shapes joined with + - &: ( a + b ) | smooth 0.2'); } }
        else if (op === 'on') {
          const name = part('on'), side = take(), gap = isNumber(peek()) ? number() : 0;
          if (!SIDES[side]) fail(`on ${name} takes a side: ${Object.keys(SIDES).join(', ')}`);
          const [axis, dir] = SIDES[side], mine = s.extent(), theirs = parts[name].extent();
          if (![...mine.min, ...mine.max, ...theirs.min, ...theirs.max].every(Number.isFinite)) fail('on: a shape with no end has no side to stand on');
          const move = [0, 1, 2].map((i) => (theirs.min[i] + theirs.max[i]) / 2 - (mine.min[i] + mine.max[i]) / 2);
          move[axis] = dir > 0 ? theirs.max[axis] - mine.min[axis] + gap : theirs.min[axis] - mine.max[axis] - gap;
          s = s.at(move);
        } else {
          const name = part('center'), mine = s.extent(), theirs = parts[name].extent();
          if (![...mine.min, ...mine.max, ...theirs.min, ...theirs.max].every(Number.isFinite)) fail('center: a shape with no end has no middle');
          s = s.at([0, 1, 2].map((i) => (theirs.min[i] + theirs.max[i]) / 2 - (mine.min[i] + mine.max[i]) / 2));
        }
      }
      return s;
    };
    function expr() {
      let s = unit(), chain = null;                 // what the shape so far was joined with on this line, if it was
      for (;;) {
        const t = peek();
        if (t !== '+' && t !== '-' && t !== '&') return s;
        take();
        const other = unit(), kind = t === '+' ? 'union' : t === '-' ? 'subtract' : 'intersect';
        // a + b + c is one joining of three. What is cut with a shape that has no colour of its own keeps its colour on
        // the wall of the cut (a hole drilled in a grey plate is grey inside)
        const plain = kind === 'subtract' && !painted(other), together = chain === kind && !!s.args.keep === plain;
        s = together ? sdf[kind](...s.kids, other) : sdf[kind](s, other);
        if (plain) s = s.keep();
        chain = kind;
      }
    }

    if (tokens[0] === 'expect') {
      take();
      const what = take();
      if (what === 'pieces' || what === 'holes') { const v = number(`expect ${what}`); if (!Number.isInteger(v) || v < 0) fail(`expect ${what} takes a whole number`); expects.push({ what, value: v, line }); }
      else if (what === 'volume') { const op = take(); if (op !== '>' && op !== '<') fail('expect volume > 2, or < 5'); expects.push({ what, op, value: number('the volume'), line }); }
      else if (what === 'clearance') { const a = part('expect clearance'), b = part('expect clearance'), op = take(); if (op !== '>=' && op !== '>') fail('expect clearance a b >= 0.1'); expects.push({ what, a, b, value: number('the clearance'), line }); }
      else fail('expect takes one of: pieces 1 · holes 4 · volume > 2 · clearance a b >= 0.1');
      if (at < tokens.length) fail(`"${tokens[at]}" is left over at the end of the line`);
      continue;
    }
    let name = null;
    if (tokens[1] === '=') {
      name = tokens[0];
      if (!/^[A-Za-z_][\w-]*$/.test(name)) fail(`"${name}" is not a name (a letter first, then letters, digits, _ or -)`);
      if (PRIMS[name] || OPS.includes(name) || name === 'expect') fail(`"${name}" is a word of the language and cannot name a part`);
      at = 2;
      if (tokens.length === 3 && isNumber(tokens[2])) { numbers[name] = number(); delete parts[name]; continue; }
    }
    const shape = expr();
    if (at < tokens.length) fail(`"${tokens[at]}" is left over at the end of the line${tokens[at] === '-' || /^-/.test(tokens[at]) ? ' (a cut is written with a space on both sides: a - b)' : ''}`);
    if (name) { parts[name] = shape; delete numbers[name]; last = shape; } else result = shape;
  }
  const shape = result ?? parts.result ?? last;
  if (!shape) throw new SolidError('there is no shape in this text: a line such as "box 1 1 1"');
  return { shape, parts, numbers, expects };
}

/**
 * What a mesh is as a solid. mesh: { position, index } (triangles).
 * → { vertices, triangles, watertight, open: [[x, y, z] …] (where an edge has one side only), tangled: edges shared by
 *     more than two triangles, pieces: [{ triangles, volume, holes, min, max }] (largest first), holes, volume, area, min, max }
 */
export function checkSolid(mesh) {
  const P = mesh.position, I = mesh.index, V = P.length / 3, T = I.length / 3;
  const parent = new Int32Array(V).map((_, i) => i), find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const edges = new Map();
  for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) {
    const a = I[t * 3 + e], b = I[t * 3 + (e + 1) % 3], key = a < b ? a * V + b : b * V + a;
    edges.set(key, (edges.get(key) ?? 0) + 1);
    const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb;
  }
  const open = []; let tangled = 0;
  for (const [key, count] of edges) {
    if (count === 2) continue;
    if (count > 2) { tangled++; continue; }
    const a = Math.floor(key / V), b = key % V;
    if (open.length < 12) open.push([(P[a * 3] + P[b * 3]) / 2, (P[a * 3 + 1] + P[b * 3 + 1]) / 2, (P[a * 3 + 2] + P[b * 3 + 2]) / 2]);
    else open.length++;
  }
  const by = new Map();
  const piece = (root) => { let p = by.get(root); if (!p) by.set(root, p = { triangles: 0, vertices: 0, edges: 0, volume: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }); return p; };
  for (let v = 0; v < V; v++) { const p = piece(find(v)); p.vertices++; for (let i = 0; i < 3; i++) { const x = P[v * 3 + i]; if (x < p.min[i]) p.min[i] = x; if (x > p.max[i]) p.max[i] = x; } }
  for (const key of edges.keys()) piece(find(key % V)).edges++;
  let area = 0;
  for (let t = 0; t < T; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, p = piece(find(I[t * 3]));
    const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by2 = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2];
    p.triangles++;
    p.volume += (ax * (by2 * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by2 * cx)) / 6;
    area += Math.hypot((by2 - ay) * (cz - az) - (bz - az) * (cy - ay), (bz - az) * (cx - ax) - (bx - ax) * (cz - az), (bx - ax) * (cy - ay) - (by2 - ay) * (cx - ax)) / 2;
  }
  // a closed surface with g holes through it has V − E + F = 2 − 2g
  const pieces = [...by.values()].filter((p) => p.triangles).map((p) => ({ triangles: p.triangles, volume: p.volume, holes: Math.max(0, Math.round((2 - (p.vertices - p.edges + p.triangles)) / 2)), min: p.min, max: p.max })).sort((a, b) => Math.abs(b.volume) - Math.abs(a.volume));
  const min = [0, 1, 2].map((i) => Math.min(...pieces.map((p) => p.min[i]))), max = [0, 1, 2].map((i) => Math.max(...pieces.map((p) => p.max[i])));
  return { vertices: V, triangles: T, watertight: open.length === 0 && tangled === 0, open, tangled, pieces, holes: pieces.reduce((s, p) => s + p.holes, 0), volume: pieces.reduce((s, p) => s + p.volume, 0), area, min, max };
}

// The mesh as it is drawn: where two sides meet at an edge, a corner is there once for each side, facing as its own
// side does. (Until then a corner on an edge faced between the two, and a large triangle carried that across a flat side.)
function creased(mesh) {
  const P = mesh.position, I = mesh.index, C = mesh.color, T = I.length / 3, V = P.length / 3;
  const fn = new Float32Array(T * 3), start = new Int32Array(V + 1);
  for (let t = 0; t < T; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    fn[t * 3] = (P[b + 1] - P[a + 1]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c + 1] - P[a + 1]);
    fn[t * 3 + 1] = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]);
    fn[t * 3 + 2] = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]);      // as long as twice the triangle's area: a large side counts for more
    for (let k = 0; k < 3; k++) start[I[t * 3 + k] + 1]++;
  }
  for (let v = 0; v < V; v++) start[v + 1] += start[v];
  const round = new Int32Array(T * 3), fill = start.slice(0, V);
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) round[fill[I[t * 3 + k]]++] = t;
  const position = [], normal = [], color = C ? [] : null, index = new Uint32Array(T * 3), seen = new Map();
  for (let t = 0; t < T; t++) {
    const tx = fn[t * 3], ty = fn[t * 3 + 1], tz = fn[t * 3 + 2], tl = Math.hypot(tx, ty, tz) || 1;
    for (let k = 0; k < 3; k++) {
      const v = I[t * 3 + k];
      let nx = 0, ny = 0, nz = 0;
      for (let i = start[v]; i < start[v + 1]; i++) { const f = round[i], fx = fn[f * 3], fy = fn[f * 3 + 1], fz = fn[f * 3 + 2], fl = Math.hypot(fx, fy, fz) || 1; if ((fx * tx + fy * ty + fz * tz) / (fl * tl) >= CREASE) { nx += fx; ny += fy; nz += fz; } }
      if (nx === 0 && ny === 0 && nz === 0) { nx = mesh.normal[v * 3]; ny = mesh.normal[v * 3 + 1]; nz = mesh.normal[v * 3 + 2]; }      // a triangle with no area faces nowhere: the way the formula faces there
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const key = v * 2097152 + (Math.round(nx * 50) + 50) * 10201 + (Math.round(ny * 50) + 50) * 101 + (Math.round(nz * 50) + 50);
      let id = seen.get(key);
      if (id === undefined) { id = position.length / 3; seen.set(key, id); position.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); normal.push(nx, ny, nz); if (C) color.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); }
      index[t * 3 + k] = id;
    }
  }
  const out = { position: new Float32Array(position), normal: new Float32Array(normal), index: position.length / 3 > 65535 ? index : Uint16Array.from(index) };
  if (C) out.color = new Float32Array(color);
  return out;
}

/** The nearest two shapes come to one another (0 where they touch or overlap), and where: { distance, at }. */
export function clearance(a, b, { detail = 40 } = {}) {
  const box = a.extent(), size = box.max.map((v, i) => v - box.min[i]);
  if (!size.every(Number.isFinite)) throw new SolidError('clearance: a shape with no end');
  const cell = Math.max(...size) / detail, mesh = a.mesh({ bounds: { min: box.min.map((v) => v - cell * 2), max: box.max.map((v) => v + cell * 2) }, cell });
  if (!mesh) return { distance: Infinity, at: null };
  let best = Infinity, at = null;
  for (let i = 0; i < mesh.position.length; i += 3) { const d = b.distance(mesh.position[i], mesh.position[i + 1], mesh.position[i + 2]); if (d < best) { best = d; at = [mesh.position[i], mesh.position[i + 1], mesh.position[i + 2]]; } }
  return { distance: Math.max(0, best), at };
}

const near = (p) => `(${p.map((v) => +v.toFixed(2)).join(', ')})`;

// The same surface with fewer triangles: marching cubes gives a couple for every cell it passes through, on a flat
// side as on a curved one. A corner is only moved onto one of its own colour, so a colour's edge stays where it is.
function thinned(mesh, limit) {
  const V = mesh.position.length / 3;
  let group = null;
  if (mesh.color) { group = new Int32Array(V); const ids = new Map(); for (let v = 0; v < V; v++) { const key = Math.round(mesh.color[v * 3] * 255) * 65536 + Math.round(mesh.color[v * 3 + 1] * 255) * 256 + Math.round(mesh.color[v * 3 + 2] * 255); let id = ids.get(key); if (id === undefined) ids.set(key, id = ids.size); group[v] = id; } }
  const made = thin(mesh.position, mesh.index, { limit, group }), map = new Int32Array(V).fill(-1);
  let n = 0;
  for (const i of made.index) if (map[i] < 0) map[i] = n++;
  const out = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), index: n > 65535 ? new Uint32Array(made.index.length) : new Uint16Array(made.index.length) };
  if (mesh.color) out.color = new Float32Array(n * 3);
  for (let v = 0; v < V; v++) { const to = map[v]; if (to < 0) continue; for (let a = 0; a < 3; a++) { out.position[to * 3 + a] = mesh.position[v * 3 + a]; out.normal[to * 3 + a] = mesh.normal[v * 3 + a]; if (out.color) out.color[to * 3 + a] = mesh.color[v * 3 + a]; } }
  for (let i = 0; i < made.index.length; i++) out.index[i] = map[made.index[i]];
  return out;
}

/**
 * The text (or what readSolid gave) made into triangles, and checked.
 *   detail = 96      how many cells along the solid's longest side (32 to 256): a corner is as sharp as a cell is small
 *   tolerance = 0.2  how far the triangles may be from the surface the grid found, in cells, when those a flat or
 *                    gently curved part does not need are taken out (0: every triangle the grid gave is kept)
 * → { ok, problems: [{ what, where?, fix }], mesh: { position, normal, index, color } or null (to draw and to write:
 *     a corner on a sharp edge is there once for each side), closed: the same triangles with every corner there once
 *     (for physics, for checkSolid), report: { size, min, max, cell, vertices, triangles, pieces, holes, volume, area,
 *     watertight }, shape, parts }
 * ok is false when anything in `problems` is wrong; the mesh is given all the same, to look at, and is not to be kept.
 */
export function buildSolid(source, { detail = 96, tolerance = 0.2 } = {}) {
  const read = typeof source === 'string' ? readSolid(source) : source, { shape, parts, expects = [] } = read;
  const problems = [], box = shape.extent(), size = box.max.map((v, i) => v - box.min[i]);
  if (!size.every(Number.isFinite)) return { ok: false, problems: [{ what: 'The solid has no end (a repeat with no count, or only a plane).', fix: 'Give repeat a count, or cross it with a box: ( … ) & box 4 4 4.' }], mesh: null, report: null, shape, parts };
  if (size.some((s) => s <= 0)) return { ok: false, problems: [{ what: 'Nothing is left: the shapes crossed with & do not meet.', fix: 'Move them until they overlap.' }], mesh: null, report: null, shape, parts };
  const n = Math.min(256, Math.max(32, Math.round(detail))), cell = Math.max(...size) / n;
  const bounds = { min: box.min.map((v) => v - cell * 2), max: box.max.map((v) => v + cell * 2) };
  let mesh = shape.mesh({ bounds, cell, color: true });
  if (!mesh) return { ok: false, problems: [{ what: 'Nothing is left: everything was cut away, or the shapes crossed with & do not meet.', fix: 'Make what is cut out smaller, or move it.' }], mesh: null, report: null, shape, parts };
  let c = checkSolid(mesh);
  if (tolerance > 0 && c.watertight) {
    // fewer triangles, if the solid is still the solid afterwards: as closed, in as many pieces, with as many holes
    const less = thinned(mesh, cell * tolerance), again = checkSolid(less);
    if (again.watertight && again.pieces.length === c.pieces.length && again.holes === c.holes && Math.abs(again.volume - c.volume) <= Math.abs(c.volume) * 0.01) { mesh = less; c = again; }
  }
  if (!c.watertight) problems.push({ what: `The surface is not closed (${c.open.length} open edge${c.open.length === 1 ? '' : 's'}${c.tangled ? `, ${c.tangled} tangled` : ''}).`, where: c.open[0] ?? null, fix: 'A wall there is thinner than a cell of the grid: make it thicker, or build with more detail.' });
  const wanted = expects.find((e) => e.what === 'pieces')?.value ?? 1;
  if (c.pieces.length !== wanted) {
    problems.push(c.pieces.length > wanted
      ? { what: `It is ${c.pieces.length} separate pieces, and ${wanted} ${wanted === 1 ? 'was' : 'were'} expected: a part does not touch the rest.`, where: c.pieces[Math.min(wanted, c.pieces.length - 1)].min.map((v, i) => (v + c.pieces[Math.min(wanted, c.pieces.length - 1)].max[i]) / 2), fix: 'Move it until it overlaps the rest a little (a part set down with "on" touches without overlapping: give it a small negative gap), or say `expect pieces ' + c.pieces.length + '` if it is meant.' }
      : { what: `It is ${c.pieces.length} piece${c.pieces.length === 1 ? '' : 's'}, and ${wanted} were expected: parts that were to stay apart have run together.`, fix: 'Move them apart, or say `expect pieces ' + c.pieces.length + '`.' });
  }
  // a part thinner than the grid is lost without a trace in the mesh: the formula still knows it
  for (const p of c.pieces) if (p.volume < 0) problems.push({ what: 'A piece is inside out (an empty room closed in the solid).', where: p.min.map((v, i) => (v + p.max[i]) / 2), fix: 'If the room is meant, open it to the outside; if not, a shell is thicker than what it was laid over.' });
  for (const e of expects) {
    if (e.what === 'holes' && c.holes !== e.value) problems.push({ what: `It has ${c.holes} hole${c.holes === 1 ? '' : 's'} through it, and ${e.value} ${e.value === 1 ? 'was' : 'were'} expected (line ${e.line}).`, fix: c.holes < e.value ? 'A cut does not go all the way through, or misses the solid: make what is cut out longer than the wall is thick, and see where it is.' : 'Two cuts meet, or a cut opens a side: move them apart or make them smaller.' });
    if (e.what === 'volume' && !(e.op === '>' ? c.volume > e.value : c.volume < e.value)) problems.push({ what: `Its volume is ${+c.volume.toFixed(4)}, and ${e.op} ${e.value} was expected (line ${e.line}).`, fix: e.op === '>' ? 'Too much was cut away, or a part is missing.' : 'It is larger than meant: look at the sizes.' });
    if (e.what === 'clearance') { const g = clearance(parts[e.a], parts[e.b]); if (g.distance < e.value) problems.push({ what: `${e.a} and ${e.b} are ${+g.distance.toFixed(4)} apart at the nearest, and at least ${e.value} was expected (line ${e.line}).`, where: g.at, fix: 'Move one of them, or make it smaller.' }); }
  }
  for (const p of problems) if (p.where) p.what += ` Near ${near(p.where)}.`;
  const report = { size: c.max.map((v, i) => +(v - c.min[i]).toFixed(4)), min: c.min, max: c.max, cell, vertices: c.vertices, triangles: c.triangles, pieces: c.pieces.length, holes: c.holes, volume: +c.volume.toFixed(5), area: +c.area.toFixed(5), watertight: c.watertight };
  return { ok: problems.length === 0, problems, mesh: creased(mesh), closed: mesh, report, shape, parts };
}

export { SolidError };
