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
//   a shape is one of       sphere r · box w h d (box s) · cylinder r h · cone r h (its point up) · torus ring tube (lying
//                           flat) · capsule length r · ellipsoid rx ry rz · octahedron r · prism w h d (a roof: a triangle
//                           w wide and h high, d long along z) · polygon sides r h (standing; r to its corners, a flat
//                           side to the front) · a part's name · ( … )
//   then, each after a |    at x y z · turn x y z (degrees, about the origin, counter-clockwise seen from the axis's far
//                           end; z first, then x, then y) · scale s · round r (larger by r all round) ·
//                           shell t (hollow, its wall t thick inside the surface; closed until it is opened) ·
//                           half top|bottom|left|right|front|back [where]   that side of a flat cut (through the middle,
//                                                                           or at that place along the axis)
//                           mirror x|y|z|xz… (across the planes through the origin) ·
//                           repeat dx dy dz n (n more on each side, a step apart, round the shape where it is) ·
//                           ring n [x|y|z] (n all the way round the axis through the origin) ·
//                           twist degrees-a-unit · color #e24a4a ·
//                           on part top|bottom|left|right|front|back [gap]     set down on that side of a part
//                           center part                                         its middle on that part's middle
//   and joined              a + b (both) · a - b (a with b cut out) · a & b (what both share), left to right;
//                           ( a + b ) | smooth 0.2 softens the seam. A | changes the one shape before it.
//
//   expect pieces 1         how many separate pieces (1 unless said otherwise)
//   expect holes 4          how many holes go through it: tunnels, and loops such as a handle (not checked unless said)
//   expect rooms 1          how many hollows closed all round are inside it (0 unless said otherwise)
//   expect volume > 2       its volume, or `< 5`
//   expect clearance a b >= 0.1     the nearest two parts come to one another
//
// Units are the scene's (a metre, in a headset); y is up; a shape is centred on the origin until it is moved.

import { sdf } from './sdf.js';
import { thin } from './clusters.js';

const CREASE = Math.cos(38 * Math.PI / 180);

const PRIMS = { sphere: [1, 1], box: [1, 3], cylinder: [2, 2], cone: [2, 2], torus: [2, 2], capsule: [2, 2], ellipsoid: [3, 3], octahedron: [1, 1], prism: [3, 3], polygon: [3, 3] };
const SIDES = { top: [1, 1], bottom: [1, -1], right: [0, 1], left: [0, -1], front: [2, 1], back: [2, -1] };
const OPS = ['at', 'turn', 'scale', 'round', 'shell', 'mirror', 'repeat', 'ring', 'half', 'twist', 'color', 'colour', 'smooth', 'on', 'center', 'centre'];
const RAD = Math.PI / 180;

// Everything on one side of a flat cut: where n · (p − through) ≤ 0, n a direction of length 1.
function side(n, through) {
  const tilt = Math.acos(Math.max(-1, Math.min(1, n[1]))), spin = Math.atan2(n[0], n[2]);
  // the plain plane keeps what is below it (it faces up): turned until it faces n, whichever way a turn is counted
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const h = sdf.plane(0).turn([sx * tilt, 0, 0]).turn([0, sy * spin, 0]);
    if (Math.abs(h.distance(n[0], n[1], n[2]) - 1) < 1e-6 && Math.abs(h.distance(n[2], 0, -n[0])) < 1e-6 && Math.abs(h.distance(0, n[2], -n[1])) < 1e-6) return h.at(through);
  }
  throw new Error('[clarity-gl] solid: no turn faces ' + n);
}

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
        if (v.length < least) fail(`${t} takes ${least === most ? least : least + ' to ' + most} number${most > 1 ? 's' : ''} (${{ sphere: 'radius', box: 'width height depth, or one size', cylinder: 'radius height', cone: 'radius height', torus: 'ring tube', capsule: 'length radius', ellipsoid: 'rx ry rz', octahedron: 'radius', prism: 'width height depth', polygon: 'sides radius height' }[t]})`);
        if (v.some((x) => !(x > 0))) fail(`${t}: a size is more than 0`);
        if (t === 'polygon') {
          const [n, r, h] = v;
          if (!Number.isInteger(n) || n < 3 || n > 24) fail('polygon takes how many sides it has (3 to 24), then how far its corners are from the middle, then its height: polygon 6 0.5 0.2');
          const flats = [];                                                       // a flat side faces +z, and from the top the corners go round from there
          for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n, d = [Math.sin(a), 0, Math.cos(a)], reach = r * Math.cos(Math.PI / n); flats.push(side(d, [d[0] * reach, 0, d[2] * reach])); }
          return sdf.intersect(sdf.box([2 * r, h, 2 * r]), ...flats).keep();
        }
        if (t === 'prism') { const [w, h, d] = v, l = Math.hypot(h, w / 2); return sdf.intersect(sdf.box([w, h, d]), side([h / l, w / 2 / l, 0], [0, h / 2, 0]), side([-h / l, w / 2 / l, 0], [0, h / 2, 0])).keep(); }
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
        else if (op === 'shell') { const t = number('shell'); if (!(t > 0)) fail('shell: the thickness of the wall is more than 0'); s = sdf.subtract(s, s.round(-t)).keep(); }      // (the wall is inside the shape's surface: it stays the size it was)
        else if (op === 'mirror') { const axes = take(); if (!/^[xyz]{1,3}$/.test(axes ?? '')) fail('mirror takes the axes: x, y, z, xz …'); s = s.mirror(axes); }
        else if (op === 'repeat') {
          const p = [number('repeat x'), number('repeat y'), number('repeat z')].map(Math.abs);
          if (!isNumber(peek())) fail('repeat takes how many more each way after the three steps (repeat 1 0 0 2: two more on each side, five in a row)');
          const n = Math.round(number()), box = s.extent(), size = box.max.map((v, i) => v - box.min[i]);
          if (!(n >= 0)) fail('repeat: how many more each way is 0 or more');
          if (!size.every(Number.isFinite)) fail('repeat: a shape with no end cannot be laid in a row');
          // the copies stand round the shape where it is (not round the middle of the scene), a step apart
          if (p.every((step, i) => !(step > 0) || size[i] <= step * 0.98)) { const c = box.min.map((v, i) => (p[i] > 0 ? (v + box.max[i]) / 2 : 0)); s = c.some((v) => v !== 0) ? s.at(c.map((v) => -v)).repeat(p, n).at(c) : s.repeat(p, n); }
          else {
            // wider than the step: the copies run into one another, and each is laid on its own
            const each = p.map((step) => (step > 0 ? n : 0)), all = [];
            if ((2 * each[0] + 1) * (2 * each[1] + 1) * (2 * each[2] + 1) > 125) fail('repeat: the shape is wider than the step, so the copies overlap, and there are too many of them to join one by one: a longer step, or fewer');
            for (let i = -each[0]; i <= each[0]; i++) for (let j = -each[1]; j <= each[1]; j++) for (let k = -each[2]; k <= each[2]; k++) all.push(i || j || k ? s.at([i * p[0], j * p[1], k * p[2]]) : s);
            s = all.length > 1 ? sdf.union(...all) : s;
          }
        }
        else if (op === 'ring') {
          const n = number('ring'), axis = /^[xyz]$/.test(peek() ?? '') ? take() : 'y';
          if (!Number.isInteger(n) || n < 2 || n > 64) fail('ring takes how many there are all the way round (2 to 64), then the axis they go round if it is not y: ring 6, ring 8 z');
          const all = [s];
          for (let k = 1; k < n; k++) { const a = 2 * Math.PI * k / n; all.push(s.turn(axis === 'x' ? [a, 0, 0] : axis === 'y' ? [0, a, 0] : [0, 0, a])); }
          s = sdf.union(...all);
        }
        else if (op === 'half') {
          const name = take();
          if (!SIDES[name]) fail(`half takes the side that is kept (${Object.keys(SIDES).join(', ')}), then where the cut is if not through the middle: half bottom, half top 0.2`);
          const [axis, dir] = SIDES[name], box = s.extent(), through = [0, 0, 0], n = [0, 0, 0];
          through[axis] = isNumber(peek()) ? number() : (box.min[axis] + box.max[axis]) / 2;
          if (!Number.isFinite(through[axis])) fail('half: say where the cut is (the shape has no end, and so no middle)');
          n[axis] = -dir;
          if ([...box.min, ...box.max].every(Number.isFinite)) {
            // (a box that takes in the side kept: then what is left knows how large it is, for `on` and for the grid)
            const far = Math.max(...box.max.map((m, i) => m - box.min[i])), lo = box.min.map((m) => m - far), hi = box.max.map((m) => m + far);
            if (dir > 0) lo[axis] = through[axis]; else hi[axis] = through[axis];
            if (!(hi[axis] > lo[axis])) fail(`half ${name}: nothing of the shape is on that side of ${through[axis]} (it goes from ${+box.min[axis].toFixed(4)} to ${+box.max[axis].toFixed(4)} there)`);
            s = sdf.intersect(s, sdf.box(hi.map((m, i) => m - lo[i])).at(hi.map((m, i) => (m + lo[i]) / 2))).keep();
          } else s = sdf.intersect(s, side(n, through)).keep();                       // (the flat of the cut in the shape's own colour)
        }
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
      if (what === 'pieces' || what === 'holes' || what === 'rooms') { const v = number(`expect ${what}`); if (!Number.isInteger(v) || v < 0) fail(`expect ${what} takes a whole number`); expects.push({ what, value: v, line }); }
      else if (what === 'volume') { const op = take(); if (op !== '>' && op !== '<') fail('expect volume > 2, or < 5'); expects.push({ what, op, value: number('the volume'), line }); }
      else if (what === 'clearance') { const a = part('expect clearance'), b = part('expect clearance'), op = take(); if (op !== '>=' && op !== '>') fail('expect clearance a b >= 0.1'); expects.push({ what, a, b, value: number('the clearance'), line }); }
      else fail('expect takes one of: pieces 1 · holes 4 · rooms 1 · volume > 2 · clearance a b >= 0.1');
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
 *     more than two triangles, pieces: [{ triangles, volume, holes, min, max }] (largest first), of: the piece each corner
 *     belongs to, holes, volume, area, min, max }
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
  const pieces = [...by.entries()].filter(([, p]) => p.triangles).map(([root, p]) => ({ root, triangles: p.triangles, volume: p.volume, holes: Math.max(0, Math.round((2 - (p.vertices - p.edges + p.triangles)) / 2)), min: p.min, max: p.max })).sort((a, b) => Math.abs(b.volume) - Math.abs(a.volume));
  const min = [0, 1, 2].map((i) => Math.min(...pieces.map((p) => p.min[i]))), max = [0, 1, 2].map((i) => Math.max(...pieces.map((p) => p.max[i])));
  const which = new Map(pieces.map((p, i) => [p.root, i])), of = new Int32Array(V);
  for (let v = 0; v < V; v++) of[v] = which.get(find(v)) ?? -1;
  for (const p of pieces) delete p.root;
  return { vertices: V, triangles: T, watertight: open.length === 0 && tangled === 0, open, tangled, pieces, of, holes: pieces.reduce((s, p) => s + p.holes, 0), volume: pieces.reduce((s, p) => s + p.volume, 0), area, min, max };
}

// The mesh as it is drawn: where two sides meet at an edge, a corner is there once for each side, facing as its own
// side does. (Until then a corner on an edge faced between the two, and a large triangle carried that across a flat side.)
// A colour, too, ends at an edge of the triangles and is not run from one corner to the next: each triangle is the
// colour the formula has in its middle (the grid only knew a corner's colour to within a cell, and a long triangle
// carried that a long way).
function creased(mesh, shape = null) {
  const P = mesh.position, I = mesh.index, C = mesh.color, T = I.length / 3, V = P.length / 3;
  const fn = new Float32Array(T * 3), start = new Int32Array(V + 1);
  let paint = null, shades = null;
  if (C && shape) {
    const seen = new Map(); shades = [];
    for (let v = 0; v < V; v++) { const key = Math.round(C[v * 3] * 1023) * 1048576 + Math.round(C[v * 3 + 1] * 1023) * 1024 + Math.round(C[v * 3 + 2] * 1023); if (!seen.has(key)) { seen.set(key, shades.length); shades.push([C[v * 3], C[v * 3 + 1], C[v * 3 + 2]]); } }
    if (shades.length > 1) {
      paint = new Int32Array(T);
      for (let t = 0; t < T; t++) {
        const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, at = shape.colorAt((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3);
        let best = 0, least = Infinity;
        for (let k = 0; k < shades.length; k++) { const d = (shades[k][0] - at[0]) ** 2 + (shades[k][1] - at[1]) ** 2 + (shades[k][2] - at[2]) ** 2; if (d < least) { least = d; best = k; } }
        paint[t] = best;
      }
    }
  }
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
      const key = (v * 2097152 + (Math.round(nx * 50) + 50) * 10201 + (Math.round(ny * 50) + 50) * 101 + (Math.round(nz * 50) + 50)) + (paint ? ':' + paint[t] : '');
      let id = seen.get(key);
      if (id === undefined) { id = position.length / 3; seen.set(key, id); position.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); normal.push(nx, ny, nz); if (C) { if (paint) color.push(...shades[paint[t]]); else color.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); } }
      index[t * 3 + k] = id;
    }
  }
  const out = { position: new Float32Array(position), normal: new Float32Array(normal), index: position.length / 3 > 65535 ? index : Uint16Array.from(index) };
  if (C) out.color = new Float32Array(color);
  return out;
}

// The three directions a symmetric 3 × 3 holds, and how much of it lies along each (Jacobi's turns).
function eigen3(xx, xy, xz, yy, yz, zz) {
  const m = [xx, xy, xz, xy, yy, yz, xz, yz, zz], v = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (let sweep = 0; sweep < 12; sweep++) {
    if (Math.abs(m[1]) + Math.abs(m[2]) + Math.abs(m[5]) < 1e-14) break;
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      const apq = m[p * 3 + q];
      if (Math.abs(apq) < 1e-18) continue;
      const theta = (m[q * 3 + q] - m[p * 3 + p]) / (2 * apq), t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < 3; k++) { const a = m[k * 3 + p], b = m[k * 3 + q]; m[k * 3 + p] = c * a - s * b; m[k * 3 + q] = s * a + c * b; }
      for (let k = 0; k < 3; k++) { const a = m[p * 3 + k], b = m[q * 3 + k]; m[p * 3 + k] = c * a - s * b; m[q * 3 + k] = s * a + c * b; }
      for (let k = 0; k < 3; k++) { const a = v[k * 3 + p], b = v[k * 3 + q]; v[k * 3 + p] = c * a - s * b; v[k * 3 + q] = s * a + c * b; }
    }
  }
  return { values: [m[0], m[4], m[8]], vectors: v };
}

const EDGE = Math.cos(20 * RAD);

// A grid cuts a corner off: where two sides of a solid meet, marching cubes lays a narrow strip from one side to the
// other, a cell wide, and an edge that is sharp in the formula comes out as soft as the grid is coarse. The formula
// knows better. Each corner of the mesh is first put on the surface itself, and faces as the surface does there. A
// corner whose neighbours face another way stands beside an edge: it goes to the point that lies in all their sides
// at once (on the edge where two sides meet, on the corner where three do), if the formula agrees that the solid's
// surface is there. A rounded edge is left as round as it was said: the point where its sides would meet is in the air.
// No triangle is made or taken away, so the solid stays as closed as it was; the strip, now with no area, is what
// the thinning takes out first.
function sharpened(mesh, shape, cell) {
  const V = mesh.position.length / 3, I = mesh.index, T = I.length / 3, P = Float64Array.from(mesh.position), N = new Float64Array(V * 3);
  const h = cell * 0.01, g = [0, 0, 0], sure = new Uint8Array(V);
  let bend = 0;
  // the way the formula rises at a point (and, in `bend`, how much that changes across the point: on an edge it does)
  const slope = (x, y, z, d) => {
    const x1 = shape.distance(x + h, y, z), x0 = shape.distance(x - h, y, z), y1 = shape.distance(x, y + h, z), y0 = shape.distance(x, y - h, z), z1 = shape.distance(x, y, z + h), z0 = shape.distance(x, y, z - h);
    g[0] = (x1 - x0) / (2 * h); g[1] = (y1 - y0) / (2 * h); g[2] = (z1 - z0) / (2 * h);
    bend = Math.max(Math.abs(x1 + x0 - 2 * d), Math.abs(y1 + y0 - 2 * d), Math.abs(z1 + z0 - 2 * d)) / h;
    return g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
  };
  for (let v = 0; v < V; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], d = shape.distance(x, y, z), l2 = slope(x, y, z, d);
    for (let step = 0; step < 3 && Math.abs(d) > cell * 1e-4 && l2 > 1e-12; step++) {
      let k = d / l2; const far = Math.abs(k) * Math.sqrt(l2); if (far > cell * 0.5) k *= cell * 0.5 / far;
      const nx = x - g[0] * k, ny = y - g[1] * k, nz = z - g[2] * k, nd = shape.distance(nx, ny, nz);
      if (Math.abs(nd) >= Math.abs(d)) break;
      x = nx; y = ny; z = nz; d = nd; l2 = slope(x, y, z, d);
    }
    if (Math.hypot(x - P[v * 3], y - P[v * 3 + 1], z - P[v * 3 + 2]) <= cell) { P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; } else l2 = slope(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], shape.distance(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]));
    const l = Math.sqrt(l2) || 1; N[v * 3] = g[0] / l; N[v * 3 + 1] = g[1] / l; N[v * 3 + 2] = g[2] / l;
    sure[v] = bend < 0.1 * l ? 1 : 0;                  // a corner that came to stand on an edge itself faces between its sides: it has nothing to say about either
  }
  // who stands beside whom
  const start = new Int32Array(V + 1), pairs = new Set();
  for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) { const a = I[t * 3 + e], b = I[t * 3 + (e + 1) % 3]; if (a < b) pairs.add(a * V + b); else pairs.add(b * V + a); }
  for (const key of pairs) { start[Math.floor(key / V) + 1]++; start[key % V + 1]++; }
  for (let v = 0; v < V; v++) start[v + 1] += start[v];
  const beside = new Int32Array(pairs.size * 2), fill = start.slice(0, V);
  for (const key of pairs) { const a = Math.floor(key / V), b = key % V; beside[fill[a]++] = b; beside[fill[b]++] = a; }
  const Q = Float64Array.from(P);
  let moved = 0;
  for (let v = 0; v < V; v++) {
    const from = start[v], to = start[v + 1];
    let edge = false;
    for (let i = from; i < to && !edge; i++) {
      const a = beside[i] * 3;
      if (!sure[a / 3]) continue;
      if (sure[v] && N[a] * N[v * 3] + N[a + 1] * N[v * 3 + 1] + N[a + 2] * N[v * 3 + 2] < EDGE) edge = true;
      for (let j = i + 1; j < to && !edge; j++) { const b = beside[j] * 3; if (sure[b / 3] && N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2] < EDGE) edge = true; }
    }
    if (!edge) continue;
    // the point nearest this corner that lies in every neighbour's side
    const cx = P[v * 3], cy = P[v * 3 + 1], cz = P[v * 3 + 2];
    let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0, rx = 0, ry = 0, rz = 0;
    for (let i = from - 1; i < to; i++) {
      const a = (i < from ? v : beside[i]) * 3;
      if (!sure[a / 3]) continue;
      const nx = N[a], ny = N[a + 1], nz = N[a + 2], off = nx * (P[a] - cx) + ny * (P[a + 1] - cy) + nz * (P[a + 2] - cz);
      xx += nx * nx; xy += nx * ny; xz += nx * nz; yy += ny * ny; yz += ny * nz; zz += nz * nz; rx += nx * off; ry += ny * off; rz += nz * off;
    }
    const { values, vectors } = eigen3(xx, xy, xz, yy, yz, zz), top = Math.max(values[0], values[1], values[2]);
    let qx = cx, qy = cy, qz = cz, rank = 0;
    for (let k = 0; k < 3; k++) {
      if (values[k] < top * 0.05) continue;                                          // nothing to say along this way (along the edge itself): the corner stays where it is along it
      const ex = vectors[k], ey = vectors[3 + k], ez = vectors[6 + k], along = (ex * rx + ey * ry + ez * rz) / values[k];
      qx += ex * along; qy += ey * along; qz += ez * along; rank++;
    }
    if (rank < 2) continue;
    if (Math.hypot(qx - cx, qy - cy, qz - cz) > cell * 3) continue;
    if (Math.abs(shape.distance(qx, qy, qz)) > cell * 0.05) continue;                 // the sides meet in the air, or inside: the edge is a rounded one                 // the sides meet in the air, or inside: the edge is a rounded one
    Q[v * 3] = qx; Q[v * 3 + 1] = qy; Q[v * 3 + 2] = qz; moved++;
  }
  const sides = Float32Array.from(N);                  // for the thinning: the sides that are known
  for (let v = 0; v < V; v++) if (!sure[v]) sides[v * 3] = sides[v * 3 + 1] = sides[v * 3 + 2] = 0;
  if (!moved) return { mesh: { ...mesh, position: Float32Array.from(P), normal: Float32Array.from(N) }, sides, moved: 0 };
  // a triangle that would be turned over keeps its corners where they were
  const facing = (X, t, out) => {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    out[0] = (X[b + 1] - X[a + 1]) * (X[c + 2] - X[a + 2]) - (X[b + 2] - X[a + 2]) * (X[c + 1] - X[a + 1]);
    out[1] = (X[b + 2] - X[a + 2]) * (X[c] - X[a]) - (X[b] - X[a]) * (X[c + 2] - X[a + 2]);
    out[2] = (X[b] - X[a]) * (X[c + 1] - X[a + 1]) - (X[b + 1] - X[a + 1]) * (X[c] - X[a]);
    return Math.hypot(out[0], out[1], out[2]);
  };
  // A triangle that would be turned over: two corners that went to the same edge have changed places along it, and
  // become one (the second goes where the first went); a corner that went alone goes back where it was. Which way a
  // triangle faced before is taken from the triangle itself, or, when it had next to no height then, from the formula.
  const was = [0, 0, 0], now = [0, 0, 0], gone = (v) => Q[v] !== P[v] || Q[v + 1] !== P[v + 1] || Q[v + 2] !== P[v + 2];
  const long = (X, u, v) => (X[v] - X[u]) ** 2 + (X[v + 1] - X[u + 1]) ** 2 + (X[v + 2] - X[u + 2]) ** 2, c = [0, 0, 0];
  const turned = (t) => {
    c[0] = I[t * 3] * 3; c[1] = I[t * 3 + 1] * 3; c[2] = I[t * 3 + 2] * 3;
    if (!gone(c[0]) && !gone(c[1]) && !gone(c[2])) return false;
    const l1 = facing(Q, t, now);
    if (l1 < Math.sqrt(Math.max(long(Q, c[0], c[1]), long(Q, c[1], c[2]), long(Q, c[2], c[0]))) * cell * 0.05) return false;      // (the strip along the edge, now with next to no height, faces nowhere)
    const l0 = facing(P, t, was);
    if (l0 >= Math.sqrt(Math.max(long(P, c[0], c[1]), long(P, c[1], c[2]), long(P, c[2], c[0]))) * cell * 0.05) return was[0] * now[0] + was[1] * now[1] + was[2] * now[2] < 0;
    const x = (Q[c[0]] + Q[c[1]] + Q[c[2]]) / 3, y = (Q[c[0] + 1] + Q[c[1] + 1] + Q[c[2] + 1]) / 3, z = (Q[c[0] + 2] + Q[c[1] + 2] + Q[c[2] + 2]) / 3;
    slope(x, y, z, shape.distance(x, y, z));
    return g[0] * now[0] + g[1] * now[1] + g[2] * now[2] < 0;
  };
  for (let pass = 0; pass < 40; pass++) {
    let any = 0;
    for (let t = 0; t < T; t++) {
      if (!turned(t)) continue;
      any++;
      let best = -1, least = Infinity;
      if (pass < 6) for (let k = 0; k < 3; k++) { const u = c[k], v = c[(k + 1) % 3]; if (gone(u) && gone(v) && long(Q, u, v) < least) { least = long(Q, u, v); best = k; } }
      if (best >= 0 && least < cell * cell) { const u = c[best], v = c[(best + 1) % 3]; Q[v] = Q[u]; Q[v + 1] = Q[u + 1]; Q[v + 2] = Q[u + 2]; continue; }
      for (const v of c) if (gone(v)) { Q[v] = P[v]; Q[v + 1] = P[v + 1]; Q[v + 2] = P[v + 2]; moved--; }
    }
    if (!any) break;
    if (pass === 39) return { mesh: { ...mesh, position: Float32Array.from(P), normal: Float32Array.from(N) }, sides, moved: 0 };      // (it does not settle: the corners stay on the surface, and no edge is made)
  }
  return { mesh: { ...mesh, position: Float32Array.from(Q), normal: Float32Array.from(N) }, sides, moved };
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

// The mesh with only the corners its triangles name.
function packed(mesh) {
  const V = mesh.position.length / 3, map = new Int32Array(V).fill(-1);
  let n = 0;
  for (const i of mesh.index) if (map[i] < 0) map[i] = n++;
  const out = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), index: n > 65535 ? new Uint32Array(mesh.index.length) : new Uint16Array(mesh.index.length) };
  if (mesh.color) out.color = new Float32Array(n * 3);
  for (let v = 0; v < V; v++) { const to = map[v]; if (to < 0) continue; for (let a = 0; a < 3; a++) { out.position[to * 3 + a] = mesh.position[v * 3 + a]; out.normal[to * 3 + a] = mesh.normal[v * 3 + a]; if (out.color) out.color[to * 3 + a] = mesh.color[v * 3 + a]; } }
  for (let i = 0; i < mesh.index.length; i++) out.index[i] = map[mesh.index[i]];
  return out;
}

// Corners that came to stand in the same place (at a point of a cone, at a corner three sides share) made into one,
// and the triangles between them, which had no area, taken out. → the mesh, or null when nothing stood twice.
function welded(mesh) {
  const P = mesh.position, V = P.length / 3, to = new Int32Array(V), seen = new Map(), C = mesh.color;
  let n = 0;
  for (let v = 0; v < V; v++) { const key = P[v * 3] + ',' + P[v * 3 + 1] + ',' + P[v * 3 + 2]; let id = seen.get(key); if (id === undefined) seen.set(key, id = n++); to[v] = id; }
  if (n === V) return null;
  const index = [];
  for (let t = 0; t < mesh.index.length; t += 3) { const a = to[mesh.index[t]], b = to[mesh.index[t + 1]], c = to[mesh.index[t + 2]]; if (a !== b && b !== c && c !== a) index.push(a, b, c); }
  const out = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), index: n > 65535 ? Uint32Array.from(index) : Uint16Array.from(index) };
  if (C) out.color = new Float32Array(n * 3);
  for (let v = V - 1; v >= 0; v--) for (let a = 0; a < 3; a++) { out.position[to[v] * 3 + a] = P[v * 3 + a]; out.normal[to[v] * 3 + a] = mesh.normal[v * 3 + a]; if (C) out.color[to[v] * 3 + a] = C[v * 3 + a]; }
  return out;
}

// A triangle with next to no height whose third corner lies along its longest edge (what is left of the strip along an
// edge that bends, such as a rim): the edge is given to the triangle across it instead, which makes two triangles with
// some height of the two, facing as that one did. (Such a triangle may lie turned over; after this none of them is.)
// → the mesh, or null when there was none.
function uncapped(mesh, low) {
  const P = mesh.position, I = Uint32Array.from(mesh.index), T = I.length / 3, V = P.length / 3, n = [0, 0, 0], m = [0, 0, 0];
  const face = (a, b, c, out) => {
    out[0] = (P[b * 3 + 1] - P[a * 3 + 1]) * (P[c * 3 + 2] - P[a * 3 + 2]) - (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3 + 1] - P[a * 3 + 1]);
    out[1] = (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]);
    out[2] = (P[b * 3] - P[a * 3]) * (P[c * 3 + 1] - P[a * 3 + 1]) - (P[b * 3 + 1] - P[a * 3 + 1]) * (P[c * 3] - P[a * 3]);
    return Math.hypot(out[0], out[1], out[2]);
  };
  const long = (a, b) => Math.hypot(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]);
  const height = (a, b, c, out) => face(a, b, c, out) / (Math.max(long(a, b), long(b, c), long(c, a)) || 1);
  let all = 0;
  for (let pass = 0; pass < 6; pass++) {
    const across = new Map(), done = new Uint8Array(T);
    for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) across.set(I[t * 3 + k] * V + I[t * 3 + (k + 1) % 3], t * 3 + k);
    let any = 0;
    for (let t = 0; t < T; t++) {
      if (done[t]) continue;
      const c = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], sides = [long(c[0], c[1]), long(c[1], c[2]), long(c[2], c[0])], k = sides.indexOf(Math.max(...sides));
      const h = face(c[0], c[1], c[2], n) / (sides[k] || 1);
      if (h >= low || Math.min(...sides) < low) continue;                      // (not low; or a needle, which the thinning takes)
      const u = c[k], v = c[(k + 1) % 3], w = c[(k + 2) % 3], slot = across.get(v * V + u);
      if (slot === undefined) continue;
      const other = Math.floor(slot / 3), d = I[other * 3 + (slot % 3 + 2) % 3];
      if (done[other] || d === w || across.has(w * V + d) || across.has(d * V + w)) continue;
      const l = face(v, u, d, m);
      if (l < 1e-20 || Math.abs((P[w * 3] - P[u * 3]) * m[0] + (P[w * 3 + 1] - P[u * 3 + 1]) * m[1] + (P[w * 3 + 2] - P[u * 3 + 2]) * m[2]) / l > low) continue;      // (only in the plane of the one across)
      const first = height(u, d, w, n), firstFaces = n[0] * m[0] + n[1] * m[1] + n[2] * m[2], second = height(d, v, w, n), secondFaces = n[0] * m[0] + n[1] * m[1] + n[2] * m[2];
      if (!(firstFaces > 0 && secondFaces > 0 && first > h && second > h)) continue;
      I[t * 3] = u; I[t * 3 + 1] = d; I[t * 3 + 2] = w; I[other * 3] = d; I[other * 3 + 1] = v; I[other * 3 + 2] = w;
      done[t] = done[other] = 1; any++;
    }
    all += any;
    if (!any) break;
  }
  return all ? { ...mesh, index: V > 65535 ? I : Uint16Array.from(I) } : null;
}

// The same surface with fewer triangles: marching cubes gives a couple for every cell it passes through, on a flat
// side as on a curved one. A corner is only moved onto one of its own colour, so a colour's edge stays where it is.
function thinned(mesh, limit, sides = null, weight = 0, sliver = 0, facing = null) {
  const V = mesh.position.length / 3;
  let group = null;
  if (mesh.color) { group = new Int32Array(V); const ids = new Map(); for (let v = 0; v < V; v++) { const key = Math.round(mesh.color[v * 3] * 255) * 65536 + Math.round(mesh.color[v * 3 + 1] * 255) * 256 + Math.round(mesh.color[v * 3 + 2] * 255); let id = ids.get(key); if (id === undefined) ids.set(key, id = ids.size); group[v] = id; } }
  return packed({ ...mesh, index: thin(mesh.position, mesh.index, { limit, group, normal: sides, weight, sliver, facing }).index });
}

/**
 * The text (or what readSolid gave) made into triangles, and checked.
 *   detail = 96      how many cells along the solid's longest side (32 to 256): a part thinner than a cell is lost
 *   sharp = true     corners are put on the surface the formula has, and on its edges and corners where it has them:
 *                    a box is its six flat sides at any detail. false: the mesh as the grid gave it, every edge cut
 *                    off a cell wide
 *   tolerance = 0.1  how far the triangles may be from that surface, in cells, when those a flat or gently curved part
 *                    does not need are taken out (0: only those that change nothing; with sharp: false, none at all)
 * → { ok, problems: [{ what, where?, fix }], mesh: { position, normal, index, color } or null (to draw and to write:
 *     a corner on a sharp edge is there once for each side, and each triangle is of one colour), closed: the same
 *     triangles with every corner there once (for physics, for checkSolid, for a printer's file), report: { size, min,
 *     max, cell, vertices, triangles, pieces, rooms, holes, volume, area, watertight }, shape, parts }
 * ok is false when anything in `problems` is wrong; the mesh is given all the same, to look at, and is not to be kept.
 */
export function buildSolid(source, { detail = 96, tolerance = 0.1, sharp = true } = {}) {
  const read = typeof source === 'string' ? readSolid(source) : source, { shape, parts, expects = [] } = read;
  const problems = [], box = shape.extent(), size = box.max.map((v, i) => v - box.min[i]);
  if (!size.every(Number.isFinite)) return { ok: false, problems: [{ what: 'The solid has no end (a repeat with no count, or only a plane).', fix: 'Give repeat a count, or cross it with a box: ( … ) & box 4 4 4.' }], mesh: null, report: null, shape, parts };
  if (size.some((s) => s <= 0)) return { ok: false, problems: [{ what: 'Nothing is left: the shapes crossed with & do not meet.', fix: 'Move them until they overlap.' }], mesh: null, report: null, shape, parts };
  const n = Math.min(256, Math.max(32, Math.round(detail))), cell = Math.max(...size) / n;
  const bounds = { min: box.min.map((v) => v - cell * 2), max: box.max.map((v) => v + cell * 2) };
  let mesh = shape.mesh({ bounds, cell, color: true });
  if (!mesh) return { ok: false, problems: [{ what: 'Nothing is left: there is no solid anywhere in the space the shapes take up.', fix: 'Everything was cut away (make what is cut out smaller, or move it), or the shapes crossed with & (or cut with `half`) do not meet.' }], mesh: null, report: null, shape, parts };
  let c = checkSolid(mesh), sides = null;
  if (c.pieces.some((p) => Math.abs(p.volume) < cell ** 3 * 1e-3)) {
    // where a flat side lies exactly on the grid, the grid leaves a few triangles with nothing in them beside it: not pieces
    const keep = c.pieces.map((p) => Math.abs(p.volume) >= cell ** 3 * 1e-3), index = [];
    for (let t = 0; t < mesh.index.length; t += 3) if (keep[c.of[mesh.index[t]]]) index.push(mesh.index[t], mesh.index[t + 1], mesh.index[t + 2]);
    if (index.length) { mesh = packed({ ...mesh, index }); c = checkSolid(mesh); }
  }
  if (sharp && c.watertight) {
    // corners onto the surface, and onto the solid's own edges: kept if the solid is still the solid (a little larger: the edges are now there)
    const made = sharpened(mesh, shape, cell), again = checkSolid(made.mesh);
    if (Math.abs(again.volume - c.volume) <= Math.abs(c.volume) * 0.05 + cell ** 3 && again.pieces.filter((p) => p.volume < 0).length === c.pieces.filter((p) => p.volume < 0).length) { mesh = made.mesh; c = again; sides = made.sides; }
  }
  if ((tolerance > 0 || sides) && c.watertight) {
    // fewer triangles, if the solid is still the solid afterwards: as closed, in as many pieces, with as many holes
    const less = thinned(mesh, cell * Math.max(tolerance, 1e-4), sides, cell * cell / 4, sides ? cell * 0.05 : 0, (x, y, z) => shape.normalAt(x, y, z)), again = checkSolid(less);
    if (again.watertight && again.pieces.length === c.pieces.length && again.holes === c.holes && Math.abs(again.volume - c.volume) <= Math.abs(c.volume) * 0.01 && again.area <= c.area * 1.002 + cell * cell) { mesh = less; c = again; }      // (and no larger: a triangle laid over others would add to it)
  }
  if (sides && c.watertight) {
    const one = welded(mesh), again = one && checkSolid(one);
    if (again && again.watertight && again.pieces.length === c.pieces.length && again.holes === c.holes) { mesh = one; c = again; }
    const even = uncapped(mesh, cell * 0.05), then = even && checkSolid(even);
    if (then && then.watertight && then.pieces.length === c.pieces.length && then.holes === c.holes && Math.abs(then.volume - c.volume) <= Math.abs(c.volume) * 1e-3 && then.area <= c.area * 1.002 + cell * cell) { mesh = even; c = then; }
  }
  if (!c.watertight) problems.push({ what: `The surface is not closed (${c.open.length} open edge${c.open.length === 1 ? '' : 's'}${c.tangled ? `, ${c.tangled} tangled` : ''}).`, where: c.open[0] ?? null, fix: 'A wall there is thinner than a cell of the grid: make it thicker, or build with more detail (`--detail 192`).' });
  // an empty room closed in the solid is a surface of its own, inside out: not a piece, and counted apart
  const solids = c.pieces.filter((p) => p.volume >= 0), rooms = c.pieces.filter((p) => p.volume < 0);
  const wanted = expects.find((e) => e.what === 'pieces')?.value ?? 1, roomy = expects.find((e) => e.what === 'rooms')?.value ?? 0;
  if (solids.length !== wanted) {
    const odd = solids[Math.min(wanted, solids.length - 1)];
    problems.push(solids.length > wanted
      ? { what: `It is ${solids.length} separate pieces, and ${wanted} ${wanted === 1 ? 'was' : 'were'} expected: a part does not touch the rest.`, where: odd.min.map((v, i) => (v + odd.max[i]) / 2), fix: 'Move it until it overlaps the rest a little (a part set down with "on" only touches: give it a small negative gap, `on part top -0.02`), or say `expect pieces ' + solids.length + '` if it is meant.' }
      : { what: `It is ${solids.length} piece${solids.length === 1 ? '' : 's'}, and ${wanted} were expected: parts that were to stay apart have run together.`, fix: `Parts that touch, or are nearer than about ${+(cell * 1.5).toPrecision(2)} (a cell and a half of the grid at this detail), are one piece: leave at least that between them (\`on part top ${+(cell * 2).toPrecision(2)}\`), build with more detail (\`--detail 192\`), or say \`expect pieces ${solids.length}\`.` });
  }
  if (rooms.length !== roomy) {
    const room = rooms[0];
    problems.push(rooms.length > roomy
      ? { what: `There ${rooms.length === 1 ? 'is an empty room' : `are ${rooms.length} empty rooms`} closed inside the solid${roomy ? `, and ${roomy} ${roomy === 1 ? 'was' : 'were'} expected` : ''}: nothing of ${rooms.length === 1 ? 'it' : 'them'} can be seen from outside.`, where: room.min.map((v, i) => (v + room.max[i]) / 2), fix: '`shell` makes a closed skin with nothing in it: cut an opening into it (`( cylinder 0.5 1 | shell 0.05 ) | half bottom 0.4` for a cup, or `- box …`), or say `expect rooms ' + rooms.length + '` if a closed hollow is meant.' }
      : { what: `There ${rooms.length === 1 ? 'is 1 closed room' : `are ${rooms.length} closed rooms`} inside the solid, and ${roomy} ${roomy === 1 ? 'was' : 'were'} expected (line ${expects.find((e) => e.what === 'rooms')?.line}).`, fix: 'A room that was to be closed is open to the outside, or is not there: see the picture, or say `expect rooms ' + rooms.length + '`.' });
  }
  for (const e of expects) {
    if (e.what === 'holes' && c.holes !== e.value) problems.push({ what: `It has ${c.holes} hole${c.holes === 1 ? '' : 's'} through it, and ${e.value} ${e.value === 1 ? 'was' : 'were'} expected (line ${e.line}).`, fix: (problems.length ? 'This may only follow from what is said above: mend that first. Otherwise: ' : '') + (c.holes < e.value ? 'A cut does not go all the way through or misses the solid (make what is cut out longer than the wall is thick, and see where it is), or a loop that was to be closed (a handle, a ring) does not reach.' : 'Two cuts meet, a cut opens a side, or parts that nearly touch have closed a loop between them: move them apart or make them smaller.') });
    if (e.what === 'volume' && !(e.op === '>' ? c.volume > e.value : c.volume < e.value)) problems.push({ what: `Its volume is ${+c.volume.toPrecision(4)}, and ${e.op} ${e.value} was expected (line ${e.line}).`, fix: e.op === '>' ? 'Too much was cut away, or a part is missing.' : 'It is larger than meant: look at the sizes.' });
    if (e.what === 'clearance') { const g = clearance(parts[e.a], parts[e.b]); if (g.distance < e.value) problems.push({ what: `${e.a} and ${e.b} are ${+g.distance.toFixed(4)} apart at the nearest, and at least ${e.value} was expected (line ${e.line}).`, where: g.at, fix: 'Move one of them, or make it smaller.' }); }
  }
  for (const p of problems) if (p.where) p.what += ` Near ${near(p.where)}.`;
  const report = { size: c.max.map((v, i) => +(v - c.min[i]).toFixed(4)), min: c.min, max: c.max, cell, vertices: c.vertices, triangles: c.triangles, pieces: solids.length, rooms: rooms.length, holes: c.holes, volume: +c.volume.toPrecision(6), area: +c.area.toPrecision(6), watertight: c.watertight };
  return { ok: problems.length === 0, problems, mesh: creased(mesh, shape), closed: mesh, report, shape, parts };
}

const AXES = { x: [2, 1, 0], y: [0, 2, 1], z: [0, 1, 2] };      // what runs across the page, what runs up it, and the way the cut faces

/**
 * A solid cut through, flat: what a saw would show. mesh: the closed mesh (buildSolid's `closed`).
 *   axis = 'y'     the way the cut faces: 'y' is a floor plan (x across, z up the page), 'x' a side cut (z across, y up),
 *                  'z' a front cut (x across, y up)
 *   at             where along that axis (the middle of the solid, when not said)
 * → { axis, at, across, up, outlines: [{ points: [[u, v] …], area, hole }] (largest first: `hole` is one that is cut
 *     out of another), area: of the solid in the cut, min, max, size: [w, h] } — everything 0 where the cut misses.
 */
export function sectionSolid(mesh, { axis = 'y', at = null } = {}) {
  if (!AXES[axis]) throw new SolidError(`a cut faces along x, y or z, not "${axis}"`);
  const [U, W, A] = AXES[axis], P = mesh.position, I = mesh.index, V = P.length / 3;
  let lo = Infinity, hi = -Infinity;
  for (let v = 0; v < V; v++) { const a = P[v * 3 + A]; if (a < lo) lo = a; if (a > hi) hi = a; }
  const level = at ?? (lo + hi) / 2, above = (v) => P[v * 3 + A] >= level;       // a corner in the cut itself counts as above: no triangle is then cut along its own edge
  // where each edge of the mesh goes through the cut (once, for both triangles that share it), and from which to which
  const points = [], known = new Map(), next = new Map();
  const cross = (a, b) => {
    const key = a < b ? a * V + b : b * V + a;
    let id = known.get(key);
    if (id === undefined) { const da = P[a * 3 + A] - level, db = P[b * 3 + A] - level, t = da / (da - db); id = points.length; known.set(key, id); points.push([P[a * 3 + U] + (P[b * 3 + U] - P[a * 3 + U]) * t, P[a * 3 + W] + (P[b * 3 + W] - P[a * 3 + W]) * t]); }
    return id;
  };
  for (let t = 0; t < I.length; t += 3) {
    const c = [I[t], I[t + 1], I[t + 2]], up = c.map(above), n = up[0] + up[1] + up[2];
    if (n === 0 || n === 3) continue;
    const k = up.findIndex((u) => u === (n === 1)), a = c[k], b = c[(k + 1) % 3], d = c[(k + 2) % 3];      // the corner that is alone on its side
    const from = cross(a, b), to = cross(d, a);
    if (n === 1) next.set(to, from); else next.set(from, to);
  }
  const outlines = [], used = new Set();
  for (const first of next.keys()) {
    if (used.has(first)) continue;
    const loop = [];
    for (let p = first; p !== undefined && !used.has(p); p = next.get(p)) { used.add(p); loop.push(points[p]); }
    // corners that add nothing (in a line with their neighbours, or twice in one place) are left out
    const kept = [];
    for (let i = 0; i < loop.length; i++) { const a = loop[(i + loop.length - 1) % loop.length], b = loop[i], c = loop[(i + 1) % loop.length]; if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-6 * Math.hypot(c[0] - a[0], c[1] - a[1]) * Math.hypot(b[0] - a[0], b[1] - a[1])) kept.push(b); }
    if (kept.length < 3) continue;
    let area = 0;
    for (let i = 0; i < kept.length; i++) { const a = kept[i], b = kept[(i + 1) % kept.length]; area += a[0] * b[1] - a[1] * b[0]; }
    outlines.push({ points: kept, area: area / 2 });
  }
  const total = outlines.reduce((s, o) => s + o.area, 0), sign = total < 0 ? -1 : 1, min = [Infinity, Infinity], max = [-Infinity, -Infinity];
  for (const o of outlines) { o.hole = o.area * sign < 0; o.area = Math.abs(o.area); for (const p of o.points) for (let i = 0; i < 2; i++) { if (p[i] < min[i]) min[i] = p[i]; if (p[i] > max[i]) max[i] = p[i]; } }
  outlines.sort((a, b) => b.area - a.area);
  if (!outlines.length) return { axis, at: level, across: 'xyz'[U], up: 'xyz'[W], outlines, area: 0, min: [0, 0], max: [0, 0], size: [0, 0] };
  return { axis, at: level, across: 'xyz'[U], up: 'xyz'[W], outlines, area: Math.abs(total), min, max, size: [max[0] - min[0], max[1] - min[1]] };
}

export { SolidError };
