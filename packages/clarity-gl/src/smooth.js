// @clarity-js/gl — smooth land that can be dug: a field of numbers, drawn where it crosses zero.
//
//   const ground = createSmoothVoxels({ materials: { rock: '#8a8378', soil: '#6b4f33', grass: '#5b8c3a' } })
//   ground.generate([-32, -16, -32], [32, 24, 32], (x, y, z) => hills(x, z) - y, (x, y, z, d) => (d < 1.5 ? 'grass' : d < 4 ? 'soil' : 'rock'))
//   <SmoothVoxels field={ ground } receiveShadow on:click={ ground.dig(e.local, 2.5) } />
//
//   ground.dig(point, radius)   ground.add(point, radius, 'soil')      round holes, round heaps
//   ground.valueAt(x, y, z)     ground.raycast(origin, direction)      ground.push(position, radius)
//
// Where blocks (voxel.js) keep a kind in every cell, this keeps a number at every corner of the
// grid: above zero is inside the ground, below is air, and the surface is drawn where the number
// passes through zero between two corners (marching cubes). So a hole is round, a heap is round,
// and the land can have caves and overhangs, which a height map cannot.
// The field is kept in chunks; a change makes only the chunks it reaches again.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { frame } from '@ozsarman/clarityjs/game-loop';
import { Geometry, Node } from './gl.js';
import { standard, linear } from './lit.js';
import { mat4 } from './math.js';
import { node3d, read, callback, EVENT } from './components.js';

const floorDiv = (a, n) => Math.floor(a / n);

// ── marching cubes: for each of the 256 ways the eight corners of a cell can be inside or outside, the triangles ──
// The table is worked out here, not written down. A cell's corners are numbered by their place (bit 0: x, bit 1: y,
// bit 2: z), its twelve edges join corners that differ in one bit. On each of its six faces the edges the surface
// crosses are joined in pairs; where all four are crossed, the two round each inside corner are (a neighbour sees the
// same face and joins it the same way, so the surface has no hole). The joins close into rings, and each ring is
// cut into triangles that face the outside.
const EDGE = [];
for (let axis = 0; axis < 3; axis++) for (let c = 0; c < 8; c++) if (!(c & (1 << axis))) EDGE.push([c, c | (1 << axis), axis]);
const FACE = [];
for (let axis = 0; axis < 3; axis++) for (let side = 0; side < 2; side++) FACE.push(EDGE.map((e, i) => (((e[0] >> axis) & 1) === side && ((e[1] >> axis) & 1) === side ? i : -1)).filter((i) => i >= 0));
const at = (c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1];
const TRI = /* @__PURE__ */ (() => {
  const table = [];
  for (let m = 0; m < 256; m++) {
    const inside = (c) => (m >> c) & 1, crossed = EDGE.map(([a, b]) => inside(a) !== inside(b)), next = EDGE.map(() => []);
    for (const face of FACE) {
      const es = face.filter((e) => crossed[e]);
      if (es.length === 2) { next[es[0]].push(es[1]); next[es[1]].push(es[0]); }
      else if (es.length === 4) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const shared = EDGE[es[i]].slice(0, 2).find((c) => EDGE[es[j]][0] === c || EDGE[es[j]][1] === c);
        if (shared !== undefined && inside(shared)) { next[es[i]].push(es[j]); next[es[j]].push(es[i]); }
      }
    }
    const out = [], done = new Set();
    for (let start = 0; start < 12; start++) {
      if (!crossed[start] || done.has(start)) continue;
      const ring = [start]; done.add(start);
      for (let from = -1, e = start; ;) { const to = next[e][0] === from ? next[e][1] : next[e][0]; if (to === start || to === undefined) break; ring.push(to); done.add(to); from = e; e = to; }
      // which way the ring faces: its own normal (Newell) against the way from its inside corners to its outside ones
      const mid = ring.map((e) => { const a = at(EDGE[e][0]), b = at(EDGE[e][1]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; });
      const n = [0, 0, 0], d = [0, 0, 0];
      for (let i = 0; i < ring.length; i++) {
        const p = mid[i], q = mid[(i + 1) % ring.length];
        n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]);
        const [a, b] = EDGE[ring[i]], pa = at(a), pb = at(b), sign = inside(a) ? 1 : -1;
        for (let k = 0; k < 3; k++) d[k] += (pb[k] - pa[k]) * sign;
      }
      if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) ring.reverse();
      for (let i = 1; i + 1 < ring.length; i++) out.push(ring[0], ring[i], ring[i + 1]);
    }
    table.push(Uint8Array.from(out));
  }
  return table;
})();

// the surface of n × n × n cells of a field `f` kept with one more sample on every low side and two on every high side
// (P = n + 3 along each axis, the sample at −1 first). mats: which material each sample is, colours: [id] → [r, g, b].
function march(f, mats, P, n, iso, colours) {
  const L = n + 1, seen = new Int32Array(L * L * L * 3).fill(-1), position = [], normal = [], color = [], index = [];
  const I = (x, y, z) => (x + 1) + P * ((y + 1) + P * (z + 1)), v = new Float32Array(8);
  const grad = (x, y, z, out) => { const i = I(x, y, z); out[0] = (f[i + 1] - f[i - 1]) / 2; out[1] = (f[i + P] - f[i - P]) / 2; out[2] = (f[i + P * P] - f[i - P * P]) / 2; };
  const ga = [0, 0, 0], gb = [0, 0, 0];
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { v[c] = f[I(x + (c & 1), y + ((c >> 1) & 1), z + ((c >> 2) & 1))]; if (v[c] > iso) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    const tris = TRI[mask];
    for (let t = 0; t < tris.length; t++) {
      const [a, b, axis] = EDGE[tris[t]], ax = x + (a & 1), ay = y + ((a >> 1) & 1), az = z + ((a >> 2) & 1), key = (ax + L * (ay + L * az)) * 3 + axis;
      let id = seen[key];
      if (id < 0) {
        const va = v[a], vb = v[b], k = (iso - va) / (vb - va), bx = x + (b & 1), by = y + ((b >> 1) & 1), bz = z + ((b >> 2) & 1);
        id = seen[key] = position.length / 3;
        position.push(ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k);
        // the surface faces away from where the field grows
        grad(ax, ay, az, ga); grad(bx, by, bz, gb);
        const nx = -(ga[0] + (gb[0] - ga[0]) * k), ny = -(ga[1] + (gb[1] - ga[1]) * k), nz = -(ga[2] + (gb[2] - ga[2]) * k), l = Math.hypot(nx, ny, nz) || 1;
        normal.push(nx / l, ny / l, nz / l);
        if (colours) { const col = colours[mats[va > iso ? I(ax, ay, az) : I(bx, by, bz)]] || colours[0]; color.push(col[0], col[1], col[2]); }
      }
      index.push(id);
    }
  }
  if (!index.length) return null;
  const out = { position: new Float32Array(position), normal: new Float32Array(normal), index: position.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index) };
  if (colours) out.color = new Float32Array(color);
  return out;
}

/**
 * The surface of a field, as triangles (marching cubes). size: how many cells along each axis (a number, or [x, y, z]);
 * sample(x, y, z) → the field at a corner of the grid, asked from −1 to size + 1 (above `iso` is inside).
 *   iso = 0         where the surface is
 *   color           (x, y, z) → a colour as written, for the corner the surface hangs on (none: no `color`)
 * → { position, normal, index, color? } in the grid's own units, or null when the surface does not pass through it.
 * For a shape that is not cut into chunks: a blob, a sculpture, a shape from a formula turned into a mesh.
 */
export function marchCubes(size, sample, { iso = 0, color = null } = {}) {
  const [nx, ny, nz] = Array.isArray(size) ? size : [size, size, size], n = Math.max(nx, ny, nz), P = n + 3;
  const f = new Float32Array(P * P * P).fill(iso - 1), mats = color ? new Uint16Array(P * P * P) : null, colours = color ? [[1, 1, 1]] : null, known = color ? new Map() : null;
  for (let z = -1; z <= nz + 1; z++) for (let y = -1; y <= ny + 1; y++) for (let x = -1; x <= nx + 1; x++) {
    const i = (x + 1) + P * ((y + 1) + P * (z + 1));
    f[i] = sample(x, y, z);
    if (color && x >= 0 && y >= 0 && z >= 0 && x <= nx && y <= ny && z <= nz && f[i] > iso) { const c = color(x, y, z), k = String(c); let id = known.get(k); if (id === undefined) { id = colours.length; known.set(k, id); colours.push(linear(c)); } mats[i] = id; }
  }
  return march(f, mats, P, n, iso, colours);
}

/**
 * A field that can be dug. options:
 *   materials     { name: colour }: what the ground is made of, in the order of their numbers (the first is 1). A point of
 *                 the surface has the colour of the ground it hangs on, and the colours run into one another between.
 *   chunk = 16    cells along a chunk's side
 *   map, mapScale a picture laid on from three sides (so that it needs no unwrapping), repeated every `mapScale` (4) cells;
 *                 the materials' colours tint it
 * The field's own units are cells: scale the node (or <SmoothVoxels scale>) for larger or smaller ground.
 */
export function createSmoothVoxels({ materials = { ground: '#8a8378' }, chunk: N = 16, map = null, mapScale = 4 } = {}) {
  const names = [null], colours = [[1, 1, 1]];
  const define = (name, colour) => { if (names.length > 255) throw new Error('[clarity-gl] a smooth field holds at most 255 materials'); names.push(name); colours.push(linear(colour ?? '#ffffff')); return names.length - 1; };
  for (const [name, colour] of Object.entries(materials)) define(name, colour);
  const idOf = (m) => {
    if (m == null) return 1;
    if (typeof m === 'number') { if (m < 1 || m >= names.length || m !== (m | 0)) throw new Error(`[clarity-gl] no material number ${m} (there are ${names.length - 1})`); return m; }
    const i = names.indexOf(m);
    if (i < 1) throw new Error(`[clarity-gl] unknown material "${m}": this field has ${names.slice(1).join(', ')}`);
    return i;
  };
  const SIZE = N * N * N, AIR = -1, chunks = new Map(), dirty = new Set(), listeners = new Set(), root = new Node();
  const key = (cx, cy, cz) => cx + ',' + cy + ',' + cz;
  const stats = { chunks: 0, meshed: 0, triangles: 0 };
  let lights = null, mat = null, casts = false, queued = false, looks = { roughness: 1, metalness: 0, receiveShadow: false };
  // the chunk a sample is in, found once for a run of samples that are near each other
  let cc = null, ccx = NaN, ccy = NaN, ccz = NaN, ci = 0;
  const seek = (x, y, z, make) => {
    const cx = floorDiv(x, N), cy = floorDiv(y, N), cz = floorDiv(z, N);
    if (cx !== ccx || cy !== ccy || cz !== ccz || (make && !cc)) {
      cc = chunks.get(key(cx, cy, cz)) || null; ccx = cx; ccy = cy; ccz = cz;
      if (!cc && make) { cc = { cx, cy, cz, key: key(cx, cy, cz), f: new Float32Array(SIZE).fill(AIR), m: new Uint8Array(SIZE).fill(1), node: null }; chunks.set(cc.key, cc); stats.chunks++; }
    }
    ci = (x - cx * N) + N * ((y - cy * N) + N * (z - cz * N));
    return cc;
  };
  const get = (x, y, z) => (seek(x, y, z, false) ? cc.f[ci] : AIR);
  // a sample changed: its chunk, and every neighbour whose mesh looks at it (one sample below a chunk, two above), are made again
  const touch = (x, y, z) => {
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = floorDiv(x + dx * 2, N), cy = floorDiv(y + dy * 2, N), cz = floorDiv(z + dz * 2, N);
      dirty.add(key(cx, cy, cz));
    }
  };
  const touchBox = (min, max) => { for (let cz = floorDiv(min[2] - 2, N); cz <= floorDiv(max[2] + 2, N); cz++) for (let cy = floorDiv(min[1] - 2, N); cy <= floorDiv(max[1] + 2, N); cy++) for (let cx = floorDiv(min[0] - 2, N); cx <= floorDiv(max[0] + 2, N); cx++) dirty.add(key(cx, cy, cz)); };
  function changed() {
    field.version++;
    if (queued || !listeners.size) return;
    queued = true;
    queueMicrotask(() => { queued = false; for (const f of listeners) f(field); });
  }
  // the field between the samples: each of the eight round a point, by how near it is
  const valueAt = (x, y, z) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z), u = x - x0, v = y - y0, w = z - z0;
    const a = get(x0, y0, z0), b = get(x0 + 1, y0, z0), c = get(x0, y0 + 1, z0), d = get(x0 + 1, y0 + 1, z0), e = get(x0, y0, z0 + 1), f = get(x0 + 1, y0, z0 + 1), g = get(x0, y0 + 1, z0 + 1), h = get(x0 + 1, y0 + 1, z0 + 1);
    return ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) * (1 - w) + ((e * (1 - u) + f * u) * (1 - v) + (g * (1 - u) + h * u) * v) * w;
  };
  const slope = (x, y, z, out) => { const h = 0.5; out[0] = (valueAt(x + h, y, z) - valueAt(x - h, y, z)); out[1] = (valueAt(x, y + h, z) - valueAt(x, y - h, z)); out[2] = (valueAt(x, y, z + h) - valueAt(x, y, z - h)); return out; };
  // a ball of the field: fn(x, y, z, how far from the middle) for every sample it may reach
  const ball = (p, radius, fn) => {
    const r = radius + 1.5, min = [Math.floor(p[0] - r), Math.floor(p[1] - r), Math.floor(p[2] - r)], max = [Math.ceil(p[0] + r), Math.ceil(p[1] + r), Math.ceil(p[2] + r)];
    for (let z = min[2]; z <= max[2]; z++) for (let y = min[1]; y <= max[1]; y++) for (let x = min[0]; x <= max[0]; x++) fn(x, y, z, Math.hypot(x - p[0], y - p[1], z - p[2]));
    touchBox(min, max); changed();
  };

  const field = {
    node: root, chunk: N, stats,
    /** Counts every change. */
    version: 0,
    /** The names of the materials, by number (0: none). */
    get materials() { return names.slice(); },
    /** One more material, after the field was made. → its number */
    define,
    /** The field at a corner of the grid (above 0: inside the ground; where nothing was ever put: −1). */
    get,
    /** One corner's number, and what the ground is made of there. */
    set(x, y, z, value, material) {
      seek(x, y, z, true); cc.f[ci] = value; if (material != null) cc.m[ci] = idOf(material);
      touch(x, y, z); changed();
      return field;
    },
    /** The material at a corner: its name. */
    materialAt(x, y, z) { return seek(Math.round(x), Math.round(y), Math.round(z), false) ? names[cc.m[ci]] : null; },
    /**
     * Fill the corners from `min` to `max` (both included). density: (x, y, z) → a number, above 0 inside the ground;
     * near the surface it should grow by about 1 for each cell into the ground (a distance), so that holes are round
     * and things rest on it rightly: for hills, height(x, z) − y. Or a shape from sdf.js: its inside is ground.
     * material: a name, or (x, y, z, density) → a name.
     */
    generate(min, max, density, material = null) {
      const from = typeof density === 'function' ? density : (x, y, z) => -density.distance(x, y, z), fixed = typeof material === 'function' ? 0 : idOf(material);
      for (let z = min[2]; z <= max[2]; z++) for (let y = min[1]; y <= max[1]; y++) for (let x = min[0]; x <= max[0]; x++) {
        const d = from(x, y, z);
        seek(x, y, z, true); cc.f[ci] = d; cc.m[ci] = fixed || idOf(material(x, y, z, d));
      }
      touchBox(min, max); changed();
      return field;
    },
    /** Take a ball out of the ground (in the field's own units): a round hole. */
    dig(point, radius) { ball(point, radius, (x, y, z, d) => { if (seek(x, y, z, false) && cc.f[ci] > d - radius) cc.f[ci] = d - radius; }); return field; },
    /** Put a ball of ground there: a round heap, of `material`. */
    add(point, radius, material = null) { const id = idOf(material); ball(point, radius, (x, y, z, d) => { const v = radius - d; if (v > -1.5 && get(x, y, z) < v) { seek(x, y, z, true); cc.f[ci] = v; cc.m[ci] = id; } }); return field; },
    /** Make the ground inside a ball one material (its shape stays). */
    paint(point, radius, material) { const id = idOf(material); ball(point, radius, (x, y, z, d) => { if (d <= radius && seek(x, y, z, false)) cc.m[ci] = id; }); return field; },
    /** The field anywhere, between the corners (above 0: inside). */
    valueAt,
    /** Is this point inside the ground? */
    solid: (x, y, z) => valueAt(x, y, z) > 0,
    /** Which way the surface faces near a point: a unit vector, away from the ground. */
    normalAt(x, y, z, into = [0, 0, 0]) { slope(x, y, z, into); const l = Math.hypot(into[0], into[1], into[2]) || 1; into[0] /= -l; into[1] /= -l; into[2] /= -l; return into; },
    /**
     * Where a ray meets the ground (origin and direction in the scene's space; the field may have been moved, turned
     * or scaled). far: how far to look, in the scene's units. → { point, normal, distance, local } or null
     * (`local`: the point in the field's own units, as dig() and add() take it).
     */
    raycast(origin, direction, far = 200) {
      const inv = mat4.invert(mat4.create(), root.world), o = mat4.transformPoint([0, 0, 0], inv, origin), e = mat4.transformPoint([0, 0, 0], inv, [origin[0] + direction[0], origin[1] + direction[1], origin[2] + direction[2]]);
      const d = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], len = Math.hypot(d[0], d[1], d[2]) || 1;
      d[0] /= len; d[1] /= len; d[2] /= len;
      const reach = far / (Math.hypot(direction[0], direction[1], direction[2]) || 1) * len, f = (t) => valueAt(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
      if (f(0) > 0) return null;                                                    // it starts inside the ground
      for (let t = 0.4, t0 = 0; t <= reach + 0.4; t0 = t, t += 0.4) {
        if (f(t) <= 0) continue;
        let a = t0, b = t;
        for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; }
        const local = [o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b], point = mat4.transformPoint([0, 0, 0], root.world, local), n = field.normalAt(local[0], local[1], local[2]);
        const tip = mat4.transformPoint([0, 0, 0], root.world, [local[0] + n[0], local[1] + n[1], local[2] + n[2]]), normal = [tip[0] - point[0], tip[1] - point[1], tip[2] - point[2]], nl = Math.hypot(normal[0], normal[1], normal[2]) || 1;
        return { point, normal: [normal[0] / nl, normal[1] / nl, normal[2] / nl], distance: Math.hypot(point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]), local };
      }
      return null;
    },
    /**
     * Keep a ball out of the ground: `position` is its middle (the field's own units). Where it has sunk in, it is moved
     * out the shortest way. → { position, hit, normal }: for a marble, a walker's feet, a camera that must stay above ground.
     */
    push(position, radius) {
      const p = [position[0], position[1], position[2]], g = [0, 0, 0], normal = [0, 1, 0];
      let hit = false;
      for (let i = 0; i < 6; i++) {
        const v = valueAt(p[0], p[1], p[2]);
        slope(p[0], p[1], p[2], g);
        const steep = Math.hypot(g[0], g[1], g[2]);
        if (steep < 1e-6) break;
        const out = -v / steep;                                                     // how far outside the surface the middle is
        if (out >= radius - 1e-4) break;
        const move = radius - out;
        normal[0] = -g[0] / steep; normal[1] = -g[1] / steep; normal[2] = -g[2] / steep;
        p[0] += normal[0] * move; p[1] += normal[1] * move; p[2] += normal[2] * move; hit = true;
      }
      return { position: p, hit, normal };
    },
    /** All of the surface as plain triangles: { positions, index, indices }, for the physics kit ({ shape: 'mesh', … }) and for navMesh(). */
    mesh() {
      field.update();
      const ps = [], is = [];
      for (const c of chunks.values()) {
        if (!c.node) continue;
        const base = ps.length / 3, P = c.node.geometry.attributes.position.data, I = c.node.geometry.index.data;
        for (let i = 0; i < P.length; i++) ps.push(P[i]);
        for (let i = 0; i < I.length; i++) is.push(I[i] + base);
      }
      const index = new Uint32Array(is);
      return { positions: new Float32Array(ps), index, indices: index };
    },
    /** The field as plain data (JSON-safe): the materials' names and every chunk's numbers, rounded to a hundredth. */
    save() {
      const out = {};
      for (const [k, c] of chunks) out[k] = { f: Array.from(c.f, (v) => Math.round(v * 100) / 100), m: Array.from(c.m) };
      return { v: 1, chunk: N, materials: names.slice(1), chunks: out };
    },
    /** Put back what save() gave. Materials are matched by name. */
    load(data) {
      if (!data || data.v !== 1 || data.chunk !== N) throw new Error('[clarity-gl] this is not a save of a smooth field with chunks of ' + N);
      const ids = [1, ...data.materials.map((m) => idOf(m))];
      for (const c of chunks.values()) { c.f.fill(AIR); dirty.add(c.key); }
      for (const [k, c] of Object.entries(data.chunks)) {
        const [cx, cy, cz] = k.split(',').map(Number);
        seek(cx * N, cy * N, cz * N, true);
        cc.f.set(c.f); for (let i = 0; i < SIZE; i++) cc.m[i] = ids[c.m[i]] ?? 1;
        touchBox([cx * N, cy * N, cz * N], [cx * N + N - 1, cy * N + N - 1, cz * N + N - 1]);
      }
      changed();
      return field;
    },

    /**
     * Give the field its lights, so that it can be drawn: makes its material. <SmoothVoxels> does this.
     * castShadow / receiveShadow / roughness as for a mesh; or bring a `material` of your own (it is handed position,
     * normal and color).
     */
    attach(sceneLights, { castShadow = false, receiveShadow = false, roughness = 1, metalness = 0, material: own = null } = {}) {
      lights = sceneLights; casts = !!castShadow; looks = { roughness, metalness, receiveShadow };
      mat = own || material();
      for (const c of chunks.values()) if (c.node) { c.node.material = mat; c.node.layers = casts ? 3 : 1; }
      return field;
    },
    get material() { return mat; },
    /**
     * Make the meshes of the chunks that changed. budget: stop after this many milliseconds and say how many are left.
     * → the number of chunks still waiting
     */
    update(budget = Infinity) {
      if (!dirty.size) return 0;
      const start = budget === Infinity ? 0 : performance.now();
      for (const k of dirty) {
        dirty.delete(k);
        const [cx, cy, cz] = k.split(',').map(Number);
        remesh(cx, cy, cz);
        if (budget !== Infinity && performance.now() - start >= budget) break;
      }
      return dirty.size;
    },
    get pending() { return dirty.size; },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    dispose() { for (const c of chunks.values()) c.node?.geometry.dispose(); chunks.clear(); dirty.clear(); listeners.clear(); root.children.length = 0; },
  };

  const P = N + 3, pad = new Float32Array(P * P * P), mpad = new Uint8Array(P * P * P);
  function remesh(cx, cy, cz) {
    // the chunk's samples with one more below and two more above on every axis, from the chunks round it
    let any = false;
    for (let z = -1; z <= N + 1; z++) for (let y = -1; y <= N + 1; y++) for (let x = -1; x <= N + 1; x++) {
      const i = (x + 1) + P * ((y + 1) + P * (z + 1)), c = seek(cx * N + x, cy * N + y, cz * N + z, false);
      pad[i] = c ? c.f[ci] : AIR; mpad[i] = c ? c.m[ci] : 1;
      if (pad[i] > 0) any = true;
    }
    const made = any ? march(pad, mpad, P, N, 0, colours) : null, k = key(cx, cy, cz);
    // corners are kept by where they are in the whole field (a picture laid on from three sides runs on from chunk to chunk)
    if (made) for (let i = 0; i < made.position.length; i += 3) { made.position[i] += cx * N; made.position[i + 1] += cy * N; made.position[i + 2] += cz * N; }
    let c = chunks.get(k);
    stats.meshed++;
    if (!made) { if (c && c.node) { stats.triangles -= c.node.geometry.count / 3; c.node.geometry.dispose(); root.remove(c.node); c.node = null; } return; }
    if (!c) { seek(cx * N, cy * N, cz * N, true); c = cc; }                         // a chunk of air that the ground beside it reaches into
    if (!c.node) {
      c.node = new Node(new Geometry({ attributes: { position: { data: made.position }, normal: { data: made.normal }, color: { data: made.color } }, index: made.index }), mat);
      c.node.name = 'ground ' + k; c.node.layers = casts ? 3 : 1;
      root.add(c.node); stats.triangles += made.index.length / 3;
      return;
    }
    const g = c.node.geometry;
    stats.triangles += made.index.length / 3 - g.count / 3;
    g.attributes.position.data = made.position; g.attributes.normal.data = made.normal; g.attributes.color.data = made.color;
    g.touch('position'); g.touch('normal'); g.touch('color');
    if (g.index.data.constructor !== made.index.constructor) { const fresh = new Geometry({ attributes: { position: { data: made.position }, normal: { data: made.normal }, color: { data: made.color } }, index: made.index }); g.dispose(); c.node.geometry = fresh; }
    else { g.index.data = made.index; g.index.version++; g.count = made.index.length; }
  }
  // the material: the standard one; with a picture, laid on from three sides by which way the surface faces
  function material() {
    const m = standard(lights, looks);
    if (!map) return m;
    const v = m.vertex, f = m.fragment;
    m.vertex = v.replace('out vec3 vW;', 'out vec3 vAt; out vec3 vFace; out vec3 vW;').replace('vUv = uv;', 'vUv = uv; vAt = position; vFace = normal;');
    m.fragment = f.replace('in vec3 vW;', 'in vec3 vAt; in vec3 vFace; uniform sampler2D tSides; uniform vec4 uSides; in vec3 vW;')
      .replace('vec3 c = shade(uColor * vColor,', `vec3 side = pow(abs(normalize(vFace)), vec3(4.0)); side /= side.x + side.y + side.z;
  vec3 at = vAt * uSides.w;
  vec3 kd = uColor * vColor * (texture(tSides, at.zy).rgb * side.x + texture(tSides, at.xz).rgb * side.y + texture(tSides, at.xy).rgb * side.z);
  vec3 c = shade(kd,`);
    if (m.vertex === v || !m.fragment.includes('vec3 c = shade(kd,')) throw new Error('[clarity-gl] smooth voxels: the standard material is not as it was when this was written');
    m.uniforms.tSides = { value: map }; m.uniforms.uSides = { value: [0, 0, 0, 1 / Math.max(1e-6, mapScale)] };
    m._key = null;
    return m;
  }
  return field;
}

/**
 * <SmoothVoxels field={ ground } castShadow receiveShadow roughness={ 0.9 } on:click={ ground.dig(e.local, 2.5) } />
 *
 * field: from createSmoothVoxels(). The meshes are made before the first picture and again, chunk by chunk, as the
 * ground changes. budget: milliseconds a frame may spend on that (default: all at once).
 * Pointer events carry e.local: the point in the field's own units, as dig() and add() take it.
 * Everything a <Group> takes (position, rotation, scale, visible, name, ref) works here too.
 */
export function SmoothVoxels(props = {}) {
  return _component(() => {
    const given = read(props.field), field = given ?? createSmoothVoxels(read(props.materials) ? { materials: read(props.materials) } : {});
    const mine = { ...props };
    delete mine.field; delete mine.materials;
    for (const k of Object.keys(props)) {
      const fn = EVENT.test(k) && callback(props[k]);
      if (fn) mine[k] = (e) => { if (e.point) e.local = mat4.transformPoint([0, 0, 0], mat4.invert(mat4.create(), field.node.world), e.point); fn(e); };
    }
    const el = node3d('smooth-voxels', field.node, mine);
    let stopFrames = null, stopHearing = null;
    el.__glonAttach = (ctx) => {
      field.attach(ctx.lights, { castShadow: !!read(props.castShadow), receiveShadow: !!read(props.receiveShadow), roughness: read(props.roughness) ?? 1, metalness: read(props.metalness) ?? 0, material: read(props.material) ?? null });
      field.update();
      const pump = () => {
        const budget = Number(read(props.budget)) || Infinity;
        if (field.update(budget) > 0 && !stopFrames) stopFrames = frame(() => { if (!field.update(Number(read(props.budget)) || Infinity)) { stopFrames?.(); stopFrames = null; } ctx.invalidate('smooth voxels', 'the ground is being made'); });
        ctx.invalidate('smooth voxels');
      };
      stopHearing?.(); stopHearing = field.onChange(pump);
    };
    onDispose(() => { stopFrames?.(); stopHearing?.(); if (!given) field.dispose(); });
    return el;
  }, 'SmoothVoxels');
}
