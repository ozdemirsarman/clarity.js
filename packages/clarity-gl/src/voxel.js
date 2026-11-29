// @clarity-js/gl — voxels: a world made of blocks.
//
//   const world = createVoxels({ blocks: { grass: '#5b8c3a', dirt: '#8a5a2b', water: { color: '#3b82f6', opacity: 0.6 } } })
//   world.fill([-8, 0, -8], [7, 0, 7], 'grass')         // a floor
//   world.set(0, 1, 0, 'dirt')                           // one block; 0 or null takes it away
//
//   <Scene events={ pointerEvents }>
//     <Voxels world={ world } castShadow receiveShadow on:click={ world.set(...e.block, 0) } />
//   </Scene>
//
// The world is kept in chunks (16 blocks a side unless you say otherwise) and each chunk is one
// mesh. Faces between two solid blocks are never made, flat runs of the same block are joined
// into one rectangle, and corners where blocks meet are shaded a little (ambient occlusion,
// baked into the corners' colours). A block that changes re-meshes its own chunk, and the
// neighbours it touches when it lies on their border; nothing else.
//
//   world.pick(origin, direction)      the first block a ray meets: { block, face, place, id, name, distance, point }
//   world.move(position, half, delta)  slide a box through the world: { position, hit, grounded }
//   world.save() / world.load(data)    plain data, run-length packed
//   parseVox(bytes), loadVox(url)      a MagicaVoxel .vox model → world.paste(model, at)
//
// By hand, without <Voxels>: scene.add(world.attach(lights).node), then world.update() before you draw.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { frame } from '@ozsarman/clarityjs/game-loop';
import { Geometry, Node } from './gl.js';
import { standard, linear } from './lit.js';
import { mat4 } from './math.js';
import { node3d, read, callback, EVENT } from './components.js';

const SHADE = [0.52, 0.7, 0.86, 1];                  // how dark a corner is with 3, 2, 1, 0 blocks crowding it
const floorDiv = (a, n) => Math.floor(a / n);
const mod = (a, n) => ((a % n) + n) % n;

/**
 * The triangles of one chunk. `look(x, y, z)` gives the block at a cell of the chunk, from −1 to n
 * (one cell past each side, so faces and shading know their neighbours); `kind[id]` is 0 for air,
 * 1 for a solid block, 2 for one you can see through; `colour[id]` its linear colour.
 * → { solid, clear }: each { position, normal, color, index } or null when it has no faces.
 */
export function meshChunk(n, look, kind, colour, { ao = true, greedy = true } = {}) {
  const out = [[[], [], [], []], [[], [], [], []]];      // solid, clear: position, normal, color, index
  const mask = new Int32Array(n * n), x = [0, 0, 0], q = [0, 0, 0];
  const solidAt = (px, py, pz) => (kind[look(px, py, pz)] === 1 ? 1 : 0);
  for (let d = 0; d < 3; d++) {
    const u = (d + 1) % 3, v = (d + 2) % 3;
    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < n; i++) {
        // what faces this slice shows on this side: block id, and how crowded its four corners are
        let any = false;
        for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
          x[d] = i; x[u] = a; x[v] = b;
          const id = look(x[0], x[1], x[2]), k = kind[id];
          let m = 0;
          if (k) {
            q[0] = x[0]; q[1] = x[1]; q[2] = x[2]; q[d] += s;
            const next = look(q[0], q[1], q[2]), nk = kind[next];
            if (k === 1 ? nk !== 1 : (nk === 0 || (nk === 2 && next !== id))) {
              let shade = 255;                         // 3 3 3 3: nothing near any corner
              if (ao && k === 1) {
                shade = 0;
                for (let c = 0; c < 4; c++) {
                  const du = c === 0 || c === 3 ? -1 : 1, dv = c < 2 ? -1 : 1;
                  const e1 = [q[0], q[1], q[2]], e2 = [q[0], q[1], q[2]], e3 = [q[0], q[1], q[2]];
                  e1[u] += du; e2[v] += dv; e3[u] += du; e3[v] += dv;
                  const s1 = solidAt(e1[0], e1[1], e1[2]), s2 = solidAt(e2[0], e2[1], e2[2]);
                  shade |= (s1 && s2 ? 0 : 3 - s1 - s2 - solidAt(e3[0], e3[1], e3[2])) << (c * 2);
                }
              }
              m = id | (shade << 8) | (k === 2 ? 1 << 16 : 0);
              any = true;
            }
          }
          mask[b * n + a] = m;
        }
        if (!any) continue;
        // join equal neighbours into rectangles (only where the shading is even, so it stays right)
        for (let b = 0; b < n; b++) for (let a = 0; a < n;) {
          const m = mask[b * n + a];
          if (!m) { a++; continue; }
          let w = 1, h = 1;
          if (greedy && ((m >> 8) & 255) === 255) {
            while (a + w < n && mask[b * n + a + w] === m) w++;
            grow: for (; b + h < n; h++) for (let k = 0; k < w; k++) if (mask[(b + h) * n + a + k] !== m) break grow;
          }
          for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) mask[(b + j) * n + a + k] = 0;
          const id = m & 255, shade = (m >> 8) & 255, o = out[(m >> 16) & 1], base = o[0].length / 3, col = colour[id];
          const at = i + (s > 0 ? 1 : 0), corner = [[a, b], [a + w, b], [a + w, b + h], [a, b + h]];
          const light = [shade & 3, (shade >> 2) & 3, (shade >> 4) & 3, (shade >> 6) & 3];
          for (let c = 0; c < 4; c++) {
            const p = [0, 0, 0]; p[d] = at; p[u] = corner[c][0]; p[v] = corner[c][1];
            const nrm = [0, 0, 0]; nrm[d] = s;
            const k = SHADE[light[c]];
            o[0].push(p[0], p[1], p[2]); o[1].push(nrm[0], nrm[1], nrm[2]); o[2].push(col[0] * k, col[1] * k, col[2] * k);
          }
          // the diagonal runs between the two brighter corners, so a shaded corner does not smear across the face
          const flip = light[0] + light[2] < light[1] + light[3];
          const tri = flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
          if (s < 0) tri.reverse();
          for (const t of tri) o[3].push(base + t);
          a += w;
        }
      }
    }
  }
  const pack = (o) => (o[3].length ? { position: new Float32Array(o[0]), normal: new Float32Array(o[1]), color: new Float32Array(o[2]), index: o[0].length / 3 > 65535 ? new Uint32Array(o[3]) : new Uint16Array(o[3]) } : null);
  return { solid: pack(out[0]), clear: pack(out[1]) };
}

/**
 * A world of blocks. blocks: { name: colour } or { name: { color, opacity } }, in the order of
 * their numbers (the first is 1; 0 is air), at most 255. chunk: blocks along a chunk's side.
 * ao: shade crowded corners. greedy: join flat runs into one rectangle.
 */
export function createVoxels({ blocks = { stone: '#8a8f98' }, chunk: N = 16, ao = true, greedy = true } = {}) {
  const names = [null], kind = new Uint8Array(256), colour = [[0, 0, 0]], opacity = [0];
  const define = (name, spec) => {
    if (names.length > 255) throw new Error('[clarity-gl] a voxel world holds at most 255 kinds of block');
    const s = typeof spec === 'object' && spec !== null && !Array.isArray(spec) ? spec : { color: spec };
    const id = names.length, clear = s.opacity != null && s.opacity < 1;
    names.push(name); kind[id] = clear ? 2 : 1; colour.push(linear(s.color ?? '#ffffff')); opacity.push(clear ? Number(s.opacity) : 1);
    return id;
  };
  for (const [name, spec] of Object.entries(blocks)) define(name, spec);
  const idOf = (b) => {
    if (b == null || b === 0 || b === false) return 0;
    if (typeof b === 'number') { if (b < 0 || b >= names.length || b !== (b | 0)) throw new Error(`[clarity-gl] no block number ${b} (there are ${names.length - 1})`); return b; }
    const i = names.indexOf(b);
    if (i < 1) throw new Error(`[clarity-gl] unknown block "${b}": this world has ${names.slice(1).join(', ')}`);
    return i;
  };

  const chunks = new Map(), dirty = new Set(), listeners = new Set();
  const key = (cx, cy, cz) => cx + ',' + cy + ',' + cz;
  const root = new Node();
  let lights = null, solidMat = null, clearMat = null, ownMat = false, casts = false, queued = false;
  const stats = { meshed: 0, chunks: 0, blocks: 0, triangles: 0 };
  const world = {
    node: root, chunk: N, stats,
    /** Counts every change: read it to know the world is not the one you last looked at. */
    version: 0,
    /** The names of the blocks, by number (0: nothing). */
    get blocks() { return names.slice(); },
    /** A name → its number. A number comes back as it is; nothing, 0 or null is air. */
    id: idOf,
    /** A number → its name (null for air). */
    name: (id) => names[id] ?? null,
    /** One more kind of block, after the world was made. → its number */
    define(name, spec) { const id = define(name, spec); return id; },
    /** The block at a cell (its number; 0 is air). */
    get(x, y, z) {
      const c = chunks.get(key(floorDiv(x, N), floorDiv(y, N), floorDiv(z, N)));
      return c ? c.data[mod(x, N) + N * (mod(z, N) + N * mod(y, N))] : 0;
    },
    /** Is there a block you cannot walk through? (One you can see through still stops you.) */
    solid(x, y, z) { return world.get(x, y, z) !== 0; },
    /** Put a block (by name or number) at a cell; 0 or null takes it away. → true when the world changed */
    set(x, y, z, block) {
      x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
      const id = idOf(block), cx = floorDiv(x, N), cy = floorDiv(y, N), cz = floorDiv(z, N), k = key(cx, cy, cz);
      let c = chunks.get(k);
      if (!c) { if (!id) return false; c = { cx, cy, cz, data: new Uint8Array(N * N * N), count: 0, solid: null, clear: null }; chunks.set(k, c); stats.chunks++; }
      const lx = mod(x, N), ly = mod(y, N), lz = mod(z, N), i = lx + N * (lz + N * ly), was = c.data[i];
      if (was === id) return false;
      c.data[i] = id; c.count += (id ? 1 : 0) - (was ? 1 : 0); stats.blocks += (id ? 1 : 0) - (was ? 1 : 0);
      // this chunk, and every neighbour that sees this cell across its border (for its faces and its shading)
      for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx < 0 && lx > 0) || (dx > 0 && lx < N - 1) || (dy < 0 && ly > 0) || (dy > 0 && ly < N - 1) || (dz < 0 && lz > 0) || (dz > 0 && lz < N - 1)) continue;
        const nk = key(cx + dx, cy + dy, cz + dz);
        if (chunks.has(nk)) dirty.add(nk);
      }
      changed();
      return true;
    },
    /** Every cell from `min` to `max` (both included) becomes `block`. */
    fill(min, max, block) {
      const id = idOf(block);
      for (let y = Math.min(min[1], max[1]); y <= Math.max(min[1], max[1]); y++) for (let z = Math.min(min[2], max[2]); z <= Math.max(min[2], max[2]); z++) for (let x = Math.min(min[0], max[0]); x <= Math.max(min[0], max[0]); x++) world.set(x, y, z, id);
      return world;
    },
    /** Ask `fn(x, y, z)` what every cell from `min` to `max` should be (a name, a number, or nothing for air). */
    generate(min, max, fn) {
      for (let y = min[1]; y <= max[1]; y++) for (let z = min[2]; z <= max[2]; z++) for (let x = min[0]; x <= max[0]; x++) world.set(x, y, z, fn(x, y, z) ?? 0);
      return world;
    },
    /** Call `fn(x, y, z, id)` for every block there is. */
    each(fn) {
      for (const c of chunks.values()) {
        if (!c.count) continue;
        for (let i = 0; i < c.data.length; i++) if (c.data[i]) fn(c.cx * N + (i % N), c.cy * N + Math.floor(i / (N * N)), c.cz * N + (Math.floor(i / N) % N), c.data[i]);
      }
      return world;
    },
    /** The cells that hold the first and the last block on each axis: { min, max }, or null for an empty world. */
    bounds() {
      let min = null, max = null;
      world.each((x, y, z) => {
        if (!min) { min = [x, y, z]; max = [x, y, z]; return; }
        if (x < min[0]) min[0] = x; if (y < min[1]) min[1] = y; if (z < min[2]) min[2] = z;
        if (x > max[0]) max[0] = x; if (y > max[1]) max[1] = y; if (z > max[2]) max[2] = z;
      });
      return min ? { min, max } : null;
    },
    /** Take every block away. */
    clear() {
      for (const [k, c] of chunks) { if (c.count) { stats.blocks -= c.count; c.data.fill(0); c.count = 0; dirty.add(k); } }
      changed();
      return world;
    },

    /**
     * The first block a ray meets (origin and direction in the scene's space; the world may have been
     * moved, turned or scaled). far: how many blocks to look through.
     * → { block: [x, y, z], id, name, face: [nx, ny, nz], place: the empty cell in front of that face,
     *     distance, point } or null. `distance` and `point` are in the scene's space.
     */
    pick(origin, direction, far = 96) {
      const inv = mat4.invert(mat4.create(), root.world);
      const o = mat4.transformPoint([0, 0, 0], inv, origin), e = mat4.transformPoint([0, 0, 0], inv, [origin[0] + direction[0], origin[1] + direction[1], origin[2] + direction[2]]);
      const d = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], len = Math.hypot(d[0], d[1], d[2]) || 1;
      d[0] /= len; d[1] /= len; d[2] /= len;
      const cell = [Math.floor(o[0]), Math.floor(o[1]), Math.floor(o[2])], step = [0, 0, 0], tMax = [Infinity, Infinity, Infinity], tDelta = [Infinity, Infinity, Infinity], face = [0, 0, 0];
      for (let a = 0; a < 3; a++) {
        if (d[a] > 0) { step[a] = 1; tDelta[a] = 1 / d[a]; tMax[a] = (cell[a] + 1 - o[a]) / d[a]; }
        else if (d[a] < 0) { step[a] = -1; tDelta[a] = -1 / d[a]; tMax[a] = (cell[a] - o[a]) / d[a]; }
      }
      let t = 0;
      for (let guard = 0; guard < far * 3 + 3; guard++) {
        const id = world.get(cell[0], cell[1], cell[2]);
        if (id) {
          const local = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], point = mat4.transformPoint([0, 0, 0], root.world, local);
          return { block: cell.slice(), id, name: names[id], face: face.slice(), place: [cell[0] + face[0], cell[1] + face[1], cell[2] + face[2]], distance: Math.hypot(point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]), point };
        }
        const a = tMax[0] < tMax[1] ? (tMax[0] < tMax[2] ? 0 : 2) : (tMax[1] < tMax[2] ? 1 : 2);
        t = tMax[a];
        if (t > far) return null;
        cell[a] += step[a]; tMax[a] += tDelta[a];
        face[0] = face[1] = face[2] = 0; face[a] = -step[a];
      }
      return null;
    },
    /**
     * A point on a block's face and that face's normal (as a pointer event gives them, in the
     * scene's space) → { block, place, face, id, name }: the block that was touched and the empty
     * cell in front of it.
     */
    at(point, normal) {
      const inv = mat4.invert(mat4.create(), root.world), p = mat4.transformPoint([0, 0, 0], inv, point);
      const q = mat4.transformPoint([0, 0, 0], inv, [point[0] + normal[0], point[1] + normal[1], point[2] + normal[2]]);
      const n = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], a = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : (Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2);
      const face = [0, 0, 0]; face[a] = n[a] > 0 ? 1 : -1;
      const block = [Math.floor(p[0] - face[0] * 0.5), Math.floor(p[1] - face[1] * 0.5), Math.floor(p[2] - face[2] * 0.5)];
      block[a] = Math.round(p[a]) - (face[a] > 0 ? 1 : 0);
      const id = world.get(block[0], block[1], block[2]);
      return { block, place: [block[0] + face[0], block[1] + face[1], block[2] + face[2]], face, id, name: names[id] ?? null };
    },
    /**
     * Slide a box through the world: `position` is its middle, `half` half its size on each axis,
     * `delta` how far it wants to go (all in blocks, in the world's own space). It stops at blocks,
     * one axis at a time, so it slides along walls and lands on floors.
     * → { position, hit: [−1 | 0 | 1 on each axis], grounded }
     */
    move(position, half, delta) {
      const p = [position[0], position[1], position[2]], hit = [0, 0, 0], eps = 1e-4;
      const blocked = () => {
        for (let y = Math.floor(p[1] - half[1] + eps); y <= Math.floor(p[1] + half[1] - eps); y++) for (let z = Math.floor(p[2] - half[2] + eps); z <= Math.floor(p[2] + half[2] - eps); z++) for (let x = Math.floor(p[0] - half[0] + eps); x <= Math.floor(p[0] + half[0] - eps); x++) if (world.get(x, y, z)) return true;
        return false;
      };
      for (const a of [1, 0, 2]) {
        const d = delta[a];
        if (!d) continue;
        const steps = Math.max(1, Math.ceil(Math.abs(d) / 0.5)), inc = d / steps;
        for (let i = 0; i < steps; i++) {
          p[a] += inc;
          if (!blocked()) continue;
          p[a] = inc > 0 ? Math.floor(p[a] + half[a]) - half[a] : Math.floor(p[a] - half[a]) + 1 + half[a];      // back to the face it ran into
          hit[a] = inc > 0 ? 1 : -1;
          break;
        }
      }
      return { position: p, hit, grounded: hit[1] < 0 };
    },

    /** The world as plain data (JSON-safe): block names and every chunk, run-length packed. */
    save() {
      const packed = {};
      for (const [k, c] of chunks) {
        if (!c.count) continue;
        const runs = [];
        for (let i = 0; i < c.data.length;) { const id = c.data[i]; let n = 1; while (i + n < c.data.length && c.data[i + n] === id && n < 65535) n++; runs.push(n, id); i += n; }
        packed[k] = runs;
      }
      return { v: 1, chunk: N, blocks: names.slice(1), chunks: packed };
    },
    /** Put back what save() gave. Blocks are matched by name, so a world with more kinds can read an older save. */
    load(data) {
      if (!data || data.v !== 1 || data.chunk !== N) throw new Error('[clarity-gl] this is not a save of a voxel world with chunks of ' + N);
      const map = [0, ...data.blocks.map((b) => idOf(b))];
      world.clear();
      for (const [k, runs] of Object.entries(data.chunks)) {
        const [cx, cy, cz] = k.split(',').map(Number);
        let i = 0;
        for (let r = 0; r < runs.length; r += 2) {
          const id = map[runs[r + 1]];
          if (id) for (let j = 0; j < runs[r]; j++) { const at = i + j; world.set(cx * N + (at % N), cy * N + Math.floor(at / (N * N)), cz * N + (Math.floor(at / N) % N), id); }
          i += runs[r];
        }
      }
      return world;
    },
    /**
     * Put a model from parseVox() into the world with its corner at `at`. Its colours become
     * blocks named `prefix` + their number in the model's palette (made as they are met).
     */
    paste(model, at = [0, 0, 0], prefix = 'vox') {
      const made = new Map();
      for (let i = 0; i < model.voxels.length; i += 4) {
        const c = model.voxels[i + 3];
        let id = made.get(c);
        if (id === undefined) { const name = prefix + c, known = names.indexOf(name); id = known > 0 ? known : define(name, model.palette[c]); made.set(c, id); }
        world.set(at[0] + model.voxels[i], at[1] + model.voxels[i + 1], at[2] + model.voxels[i + 2], id);
      }
      return world;
    },

    /**
     * Give the world its lights, so it can be drawn: makes the materials. <Voxels> does this.
     * castShadow / receiveShadow / roughness as for a mesh; or bring a `material` of your own (it is
     * handed position, normal and color).
     */
    attach(sceneLights, { castShadow = false, receiveShadow = false, roughness = 1, metalness = 0, material: own = null } = {}) {
      lights = sceneLights; casts = !!castShadow;
      if (own) { solidMat = own; clearMat = own; ownMat = false; }
      else {
        solidMat = standard(lights, { roughness, metalness, receiveShadow });
        let see = 0.6;                                  // blocks you can see through share one opacity: the first such block's
        for (let i = names.length - 1; i > 0; i--) if (kind[i] === 2) see = opacity[i];
        clearMat = standard(lights, { roughness: Math.min(roughness, 0.35), receiveShadow, opacity: see, side: 'double' });
        ownMat = true;
      }
      for (const c of chunks.values()) { if (c.solid) { c.solid.material = solidMat; c.solid.layers = casts ? 3 : 1; } if (c.clear) c.clear.material = clearMat; }
      return world;
    },
    /** The material solid blocks are drawn with (after attach): change it with .set({ roughness: … }). */
    get material() { return solidMat; },
    /**
     * Make the meshes of the chunks that changed. budget: stop after this many milliseconds and say
     * how many are left (call again next frame). <Voxels> calls this before each picture.
     * → the number of chunks still waiting
     */
    update(budget = Infinity) {
      if (!dirty.size) return 0;
      const start = budget === Infinity ? 0 : performance.now();
      for (const k of dirty) {
        dirty.delete(k);
        const c = chunks.get(k);
        if (c) remesh(c);
        if (budget !== Infinity && performance.now() - start >= budget) break;
      }
      return dirty.size;
    },
    /** How many chunks are waiting for update(). */
    get pending() { return dirty.size; },
    /** Hear of every change (after it happened). Returns the way to stop. */
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    dispose() {
      for (const c of chunks.values()) { c.solid?.geometry.dispose(); c.clear?.geometry.dispose(); }
      chunks.clear(); dirty.clear(); listeners.clear(); root.children.length = 0;
    },
  };

  // tell whoever listens, once for a run of edits made together
  function changed() {
    world.version++;
    if (queued || !listeners.size) return;
    queued = true;
    queueMicrotask(() => { queued = false; for (const f of listeners) f(world); });
  }

  const P = N + 2, pad = new Uint8Array(P * P * P);
  function remesh(c) {
    // the chunk and one cell around it, copied once (27 chunks looked up, not one for every cell)
    for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const nb = dx || dy || dz ? chunks.get(key(c.cx + dx, c.cy + dy, c.cz + dz)) : c;
      const x0 = dx < 0 ? -1 : dx > 0 ? N : 0, x1 = dx < 0 ? -1 : dx > 0 ? N : N - 1;
      const y0 = dy < 0 ? -1 : dy > 0 ? N : 0, y1 = dy < 0 ? -1 : dy > 0 ? N : N - 1;
      const z0 = dz < 0 ? -1 : dz > 0 ? N : 0, z1 = dz < 0 ? -1 : dz > 0 ? N : N - 1;
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        pad[(x + 1) + P * ((z + 1) + P * (y + 1))] = nb ? nb.data[mod(x, N) + N * (mod(z, N) + N * mod(y, N))] : 0;
      }
    }
    const made = c.count ? meshChunk(N, (x, y, z) => pad[(x + 1) + P * ((z + 1) + P * (y + 1))], kind, colour, { ao, greedy }) : { solid: null, clear: null };
    stats.meshed++;
    for (const part of ['solid', 'clear']) {
      const m = made[part];
      let node = c[part];
      if (!m) { if (node) { stats.triangles -= node.geometry.count / 3; node.geometry.dispose(); root.remove(node); c[part] = null; } continue; }
      if (!node) {
        node = c[part] = new Node(new Geometry({ attributes: { position: { data: m.position }, normal: { data: m.normal }, color: { data: m.color } }, index: m.index }), part === 'solid' ? solidMat : clearMat);
        node.position = [c.cx * N, c.cy * N, c.cz * N]; node.name = 'chunk ' + key(c.cx, c.cy, c.cz);
        if (part === 'solid') node.layers = casts ? 3 : 1; else node.order = 1;
        root.add(node); stats.triangles += m.index.length / 3;
        continue;
      }
      const g = node.geometry;
      stats.triangles += m.index.length / 3 - g.count / 3;
      g.attributes.position.data = m.position; g.attributes.normal.data = m.normal; g.attributes.color.data = m.color;
      g.touch('position'); g.touch('normal'); g.touch('color');
      g.index.data = m.index; g.index.version++; g.count = m.index.length;
    }
  }
  return world;
}

/**
 * <Voxels world={ world } castShadow receiveShadow roughness={ 0.9 } on:click={ world.set(...e.block, 0) } />
 *
 * world: from createVoxels() (or give `blocks` and one is made). The meshes are made before the
 * first picture and again, chunk by chunk, as blocks change. budget: milliseconds a frame may spend
 * on that (the rest waits for the next frame; default: all at once).
 * Pointer events say which block: e.block, e.face, e.place (the empty cell in front), e.id, e.name.
 * Everything a <Group> takes (position, rotation, scale, visible, name, ref) works here too.
 */
export function Voxels(props = {}) {
  return _component(() => {
    const given = read(props.world), world = given ?? createVoxels(read(props.blocks) ? { blocks: read(props.blocks) } : {});
    const mine = { ...props };
    for (const k of Object.keys(props)) {
      const fn = EVENT.test(k) && callback(props[k]);
      if (fn) mine[k] = (e) => { if (e.point && e.normal) Object.assign(e, world.at(e.point, e.normal)); fn(e); };
    }
    const el = node3d('voxels', world.node, mine);
    let stopFrames = null, stopHearing = null;
    el.__glonAttach = (ctx) => {
      world.attach(ctx.lights, { castShadow: !!read(props.castShadow), receiveShadow: !!read(props.receiveShadow), roughness: read(props.roughness) ?? 1, metalness: read(props.metalness) ?? 0, material: read(props.material) ?? null });
      world.update();
      const pump = () => {
        const budget = Number(read(props.budget)) || Infinity;
        if (world.update(budget) > 0 && !stopFrames) stopFrames = frame(() => { if (!world.update(Number(read(props.budget)) || Infinity)) { stopFrames?.(); stopFrames = null; } ctx.invalidate('voxels', 'chunks are being built'); });
        ctx.invalidate('voxels');
      };
      stopHearing?.(); stopHearing = world.onChange(pump);
    };
    onDispose(() => { stopFrames?.(); stopHearing?.(); if (!given) world.dispose(); });
    return el;
  }, 'Voxels');
}

/**
 * A MagicaVoxel .vox file → { size: [x, y, z], voxels: Uint8Array of x, y, z, colour …, palette: 256 colours }.
 * The file stands on z; the model is turned to stand on y, as scenes here do. The first model of the file is read.
 */
export function parseVox(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 20 || String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'VOX ') throw new Error('[clarity-gl] not a .vox file');
  let size = null, raw = null, palette = null;
  const walk = (start, end) => {
    for (let p = start; p + 12 <= end;) {
      const id = String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]), n = view.getUint32(p + 4, true), kids = view.getUint32(p + 8, true), body = p + 12;
      if (id === 'SIZE' && !size) size = [view.getUint32(body, true), view.getUint32(body + 4, true), view.getUint32(body + 8, true)];
      else if (id === 'XYZI' && !raw) { const count = view.getUint32(body, true); raw = b.subarray(body + 4, body + 4 + count * 4); }
      else if (id === 'RGBA') { palette = ['#000000']; for (let i = 0; i < 255; i++) palette.push('#' + [0, 1, 2].map((k) => b[body + i * 4 + k].toString(16).padStart(2, '0')).join('')); }
      if (kids) walk(body + n, body + n + kids);
      p = body + n + kids;
    }
  };
  walk(8, b.length);
  if (!size || !raw) throw new Error('[clarity-gl] this .vox file holds no model');
  if (!palette) {                                       // a file without its own colours: a wheel of hues, so each number is still told apart
    palette = ['#000000'];
    for (let i = 1; i < 256; i++) { const h = (i * 137.5) % 360, f = (k) => { const a = (k + h / 60) % 6; return Math.round(255 * (0.9 - 0.55 * Math.max(0, Math.min(a, 4 - a, 1)))); }; palette.push('#' + [f(5), f(3), f(1)].map((c) => c.toString(16).padStart(2, '0')).join('')); }
  }
  const voxels = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 4) { voxels[i] = raw[i]; voxels[i + 1] = raw[i + 2]; voxels[i + 2] = size[1] - 1 - raw[i + 1]; voxels[i + 3] = raw[i + 3]; }
  return { size: [size[0], size[2], size[1]], voxels, palette };
}
/** Fetch a .vox file and read it. */
export async function loadVox(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`[clarity-gl] ${url}: ${res.status}`);
  return parseVox(await res.arrayBuffer());
}
