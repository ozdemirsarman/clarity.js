// @clarity-js/gl — land for a world of blocks, and a world with no end.
//
//   const land = createVoxelLand({ seed: 7 })                 hills, a sea, caves, trees: the same for the same seed
//   const world = createVoxels({ blocks: land.blocks, light: true })
//   world.generate([-48, 0, -48], [47, 63, 47], land)         a piece of it, once
//
//   const stream = createVoxelStream(world, { source: land, radius: 6 })
//   stream.update(player.position)                            every frame: the chunks round the player come, the far ones go
//   <Voxels world={ world } stream={ stream } around={ player.position } />      … or let the component do it
//
// A stream keeps what was changed by hand: a chunk someone dug in comes back as they left it.
// stream.edits() is those chunks as plain data (to save), stream.restore(data) puts them back.

import { createNoise } from './noise.js';

/** The blocks createVoxelLand() builds with, by the names it uses: hand them to createVoxels({ blocks }) or bring your own under the same names. */
export const LAND_BLOCKS = {
  grass: '#5c9a3c', dirt: '#7b5b3d', stone: '#8a8f98', sand: '#d8c88c', water: { color: '#2c6fb3', opacity: 0.72 },
  snow: '#f1f4f7', bedrock: '#3b3e44', wood: '#6a4a2c', leaves: '#3d7a2e',
};

/**
 * Land made from a seed. options:
 *   seed            any number: the same seed is the same land, cell for cell, wherever and in whatever order it is asked for
 *   sea = 20        the height of the water (null: no sea)
 *   base = 24       where the ground is on average; relief = 18: how far hills rise and valleys sink round it
 *   scale = 96      how wide a hill is, in blocks; octaves = 5: how much small detail
 *   peaks = 28      how much higher the mountains stand (0: none); they come in regions about three hills wide
 *   snow            the height snow lies above (default: only the high peaks, and never without peaks; null: never)
 *   soil = 3        how deep the earth is over the stone; beach = 2: how far above the water the sand goes
 *   caves = true    tunnels under the ground, or { size: 28, width: 1 } for longer / wider ones; false: solid
 *   trees = 0.012   how many of the grass cells have a tree (0: none)
 *   floor = 0       the lowest layer, of bedrock: nothing is made below it
 *   names           other names for the blocks: { grass: 'moss', leaves: 'needles' }
 * → { blocks, sea, height(x, z), block(x, y, z), chunk(…), cell(…) }
 *   blocks          LAND_BLOCKS under your names: createVoxels({ blocks: land.blocks })
 *   height(x, z)    the y of the top block of ground there (water and trees aside)
 *   block(x, y, z)  what is in a cell: a block's name, or null for air
 * A world that lacks one of the blocks gets the next best (snow → stone, sand → dirt, no water or trees at all).
 */
export function createVoxelLand({ seed = 1, sea = 20, base = 24, relief = 18, scale = 96, octaves = 5, peaks = 28, snow, soil = 3, beach = 2, caves = true, trees = 0.012, floor = 0, names = {} } = {}) {
  const noise = createNoise(seed);
  const nm = { grass: 'grass', dirt: 'dirt', stone: 'stone', sand: 'sand', water: 'water', snow: 'snow', bedrock: 'bedrock', wood: 'wood', leaves: 'leaves', ...names };
  const level = sea == null ? -Infinity : Math.floor(sea);
  const snowLine = snow === null ? Infinity : snow ?? (peaks > 0 ? base + relief * 0.6 + peaks * 0.45 : Infinity);
  const cave = caves ? { size: 28, width: 1, ...(typeof caves === 'object' ? caves : {}) } : null;
  const cf = cave ? 1 / cave.size : 0, cw = cave ? 0.01 * cave.width * cave.width : 0;
  const density = Math.max(0, Number(trees) || 0);

  const height = (x, z) => {
    const n = noise.fbm2(x / scale, z / scale, { octaves });
    let h = base + n * relief * 1.6;
    if (peaks) { const m = noise.fbm2(x / (scale * 3) + 37.2, z / (scale * 3) - 11.8, { octaves: 3 }); if (m > 0) h += Math.min(1, m * m * 9) * peaks * (0.6 + 0.4 * noise.ridged2(x / (scale * 0.7), z / (scale * 0.7), { octaves: 3 })); }
    return Math.max(floor + 2, Math.floor(h));
  };
  // what the ground itself is in a cell of a column whose top is h: 1 grass, 2 dirt, 3 stone, 4 sand, 5 water, 6 snow, 7 bedrock, 0 air
  const ground = (x, y, z, h) => {
    if (y < floor) return 0;
    if (y === floor) return 7;
    if (y > h) return y <= level ? 5 : 0;
    const low = h < level + beach;
    if (cave && y > floor + 1 && (y <= h - 3 || h > level + 2)) {
      const a = noise.noise3(x * cf, y * cf * 1.7, z * cf), b = noise.noise3(x * cf + 40.5, y * cf * 1.7 + 12.25, z * cf - 77.1);
      if (a * a + b * b < cw) return 0;
    }
    if (y === h) return low ? 4 : h >= snowLine ? 6 : 1;
    if (y > h - soil) return low ? 4 : h >= snowLine ? 3 : 2;
    return 3;
  };
  // is the foot of a tree in this column? → how tall its trunk is (0: no tree)
  const treeAt = (x, z, h) => {
    if (!density || noise.hash(x, z, 1) >= density) return 0;
    if (h < level + beach || h >= snowLine || ground(x, h, z, h) !== 1) return 0;
    return 4 + Math.floor(noise.hash(x, z, 2) * 3);
  };
  // a cell `dx, dz` beside a tree's foot and `dy` above its ground: 8 wood, 9 leaves, 0 neither
  const treePart = (dx, dy, dz, tall) => {
    if (dy < 1 || dy > tall + 1) return 0;
    if (!dx && !dz && dy <= tall) return 8;
    if (dy < tall - 2) return 0;
    const ax = Math.abs(dx), az = Math.abs(dz);
    if (dy === tall + 1) return ax + az <= 1 ? 9 : 0;
    const r = dy <= tall - 1 ? 2 : 1;
    return ax <= r && az <= r && !(r === 2 && ax === 2 && az === 2) ? 9 : 0;
  };
  const part = (x, y, z) => {
    const h = height(x, z), g = ground(x, y, z, h);
    if (g || !density || y <= h || y > h + 40) return g;
    for (let oz = z - 2; oz <= z + 2; oz++) for (let ox = x - 2; ox <= x + 2; ox++) {
      if (noise.hash(ox, oz, 1) >= density) continue;
      const oh = ox === x && oz === z ? h : height(ox, oz), tall = treeAt(ox, oz, oh);
      if (!tall) continue;
      const t = treePart(x - ox, y - oh, z - oz, tall);
      if (t) return t;
    }
    return 0;
  };
  const NAME = [null, nm.grass, nm.dirt, nm.stone, nm.sand, nm.water, nm.snow, nm.bedrock, nm.wood, nm.leaves];
  // the parts as this world's numbers, with the next best where it has no such block
  const numbers = new WeakMap();
  const idsOf = (id) => {
    let ids = numbers.get(id);
    if (ids) return ids;
    const first = (...list) => { for (const n of list) { const i = id(n); if (i) return i; } return 0; };
    const stone = first(nm.stone, nm.dirt, nm.bedrock), dirt = first(nm.dirt, nm.stone), wood = first(nm.wood), leaves = wood ? first(nm.leaves) : 0;
    ids = Uint8Array.of(0, first(nm.grass, nm.dirt, nm.stone), dirt, stone, first(nm.sand, nm.dirt, nm.stone), first(nm.water), first(nm.snow, nm.stone, nm.dirt), first(nm.bedrock, nm.stone, nm.dirt), wood, leaves);
    if (!stone && !dirt) throw new Error(`[clarity-gl] createVoxelLand: this world has none of the land's blocks (${nm.stone}, ${nm.dirt}, ${nm.grass} …): createVoxels({ blocks: land.blocks })`);
    numbers.set(id, ids);
    return ids;
  };

  // the heights of a chunk's columns and of two more on every side (a tree leans over the border), kept for the chunks above and below
  const kept = new Map();
  const heights = (cx, cz, N) => {
    const k = cx + ',' + cz + ',' + N;
    let hs = kept.get(k);
    if (hs) return hs;
    const W = N + 4;
    hs = new Int16Array(W * W + 2);
    let lo = Infinity, hi = -Infinity;
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
      const h = height(cx * N + x - 2, cz * N + z - 2);
      hs[x + W * z] = h;
      if (h < lo) lo = h; if (h > hi) hi = h;
    }
    hs[W * W] = lo; hs[W * W + 1] = hi;
    if (kept.size >= 96) kept.delete(kept.keys().next().value);
    kept.set(k, hs);
    return hs;
  };
  let buf = null;

  const blocks = {};
  for (const [k, v] of Object.entries(LAND_BLOCKS)) blocks[nm[k]] = v;

  return {
    seed, sea: sea == null ? null : level, floor, names: nm, noise,
    /** The blocks this land is made of, for createVoxels({ blocks }). */
    blocks,
    /** The y of the top block of ground at a column (water and trees aside). Stand at height + 1. */
    height,
    /** What is in a cell: a block's name, or null for air. */
    block: (x, y, z) => NAME[part(Math.floor(x), Math.floor(y), Math.floor(z))],
    /** The same as a number of the world whose `id` (name → number, 0 when it has no such block) is given. */
    cell: (x, y, z, id) => idsOf(id)[part(x, y, z)],
    /**
     * A whole chunk: N³ numbers (x fastest, then z, then y), or null when it is all air. The array is used again for
     * the next chunk: copy it if you keep it. (world.fillChunk(cx, cy, cz, land) calls this.)
     */
    chunk(cx, cy, cz, N, id) {
      const ids = idsOf(id), hs = heights(cx, cz, N), W = N + 4, x0 = cx * N, y0 = cy * N, z0 = cz * N, y1 = y0 + N - 1;
      const hi = hs[W * W + 1];
      if (y1 < floor || y0 > Math.max(hi, level) + (density && ids[8] ? 8 : 0)) return null;
      if (!buf || buf.length !== N * N * N) buf = new Uint8Array(N * N * N); else buf.fill(0);
      let any = false;
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
        const h = hs[x + 2 + W * (z + 2)], top = Math.min(y1, Math.max(h, level));
        for (let y = Math.max(y0, floor); y <= top; y++) {
          const g = ground(x0 + x, y, z0 + z, h);
          if (g) { const b = ids[g]; if (b) { buf[x + N * (z + N * (y - y0))] = b; any = true; } }
        }
      }
      if (density && ids[8]) {
        for (let oz = 0; oz < W; oz++) for (let ox = 0; ox < W; ox++) {
          const wx = x0 + ox - 2, wz = z0 + oz - 2;
          if (noise.hash(wx, wz, 1) >= density) continue;
          const oh = hs[ox + W * oz];
          if (oh + 1 > y1 || oh + 8 < y0) continue;
          const tall = treeAt(wx, wz, oh);
          if (!tall) continue;
          // a tree whose foot comes first (in z, then x) is the one a shared cell belongs to, as in block()
          for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
            const x = ox - 2 + dx, z = oz - 2 + dz;
            if (x < 0 || z < 0 || x >= N || z >= N) continue;
            for (let dy = 1; dy <= tall + 1; dy++) {
              const y = oh + dy;
              if (y < y0 || y > y1) continue;
              const t = treePart(dx, dy, dz, tall), at = x + N * (z + N * (y - y0));
              if (t && !buf[at] && y > hs[x + 2 + W * (z + 2)]) { buf[at] = ids[t]; any = true; }
            }
          }
        }
      }
      return any ? buf : null;
    },
  };
}

const runsOf = (data) => { const runs = []; for (let i = 0; i < data.length;) { const id = data[i]; let n = 1; while (i + n < data.length && data[i + n] === id && n < 65535) n++; runs.push(n, id); i += n; } return runs; };

/**
 * A world with no end: the chunks round a place are made as it moves, the ones left behind are let go.
 *   source          where chunks come from: land from createVoxelLand(), or (x, y, z) → a block
 *   radius = 6      how many chunks away the world reaches (a circle); keep: how far a chunk may be before it is let go (radius + 1.5)
 *   bottom = 0, top = 64      the heights (in blocks) the source is asked for
 *   perFrame = 2    how many columns of chunks one update() makes
 * → { update(position, { all }), pending, loaded, centre, edits(), restore(data), dispose() }
 *   update(position)   position: [x, y, z] in the world's own blocks. → how many columns are still to come
 *                      { all: true }: make everything in reach now (a loading screen, a test)
 *   edits()            the chunks that were changed by hand, as plain data (JSON-safe); restore(data) puts them back
 * While a stream runs, a chunk is drawn only once the chunks beside it are there (world.gate), so none is drawn twice.
 */
export function createVoxelStream(world, { source, radius = 6, keep = null, bottom = 0, top = 64, perFrame = 2, onLoad = null, onDrop = null } = {}) {
  if (!source) throw new Error('[clarity-gl] createVoxelStream: source: land from createVoxelLand(), or (x, y, z) → a block');
  const N = world.chunk, low = Math.floor(bottom / N), high = Math.max(low, Math.floor((top - 1) / N));
  const R = Math.max(1, Number(radius)), reach = (R + 0.5) * (R + 0.5), far = Math.max(R + 0.5, keep ?? R + 1.5) ** 2;
  const ring = [];
  for (let dz = -Math.ceil(R); dz <= Math.ceil(R); dz++) for (let dx = -Math.ceil(R); dx <= Math.ceil(R); dx++) if (dx * dx + dz * dz <= reach) ring.push([dx, dz, dx * dx + dz * dz]);
  ring.sort((a, b) => a[2] - b[2]);
  const loaded = new Set(), saved = new Map();            // saved: 'cx,cz' → Map(cy → the chunk's numbers), for chunks changed by hand and let go
  let centre = null, at = 0, gone = false;
  const wanted = (cx, cz) => centre !== null && (cx - centre[0]) ** 2 + (cz - centre[1]) ** 2 <= reach;
  const waits = (cx, cz) => wanted(cx, cz) && !loaded.has(cx + ',' + cz);
  const gate = (cx, cy, cz) => !(waits(cx + 1, cz) || waits(cx - 1, cz) || waits(cx, cz + 1) || waits(cx, cz - 1));
  world.gate = gate;

  const load = (cx, cz) => {
    const k = cx + ',' + cz, mine = saved.get(k);
    world.batch(() => {
      for (let cy = low; cy <= high; cy++) { const s = mine?.get(cy); world.fillChunk(cx, cy, cz, s ?? source); if (s) world.markEdited(cx, cy, cz); }
      if (mine) for (const [cy, s] of mine) if (cy < low || cy > high) { world.fillChunk(cx, cy, cz, s); world.markEdited(cx, cy, cz); }
    });
    saved.delete(k); loaded.add(k);
    onLoad?.(cx, cz);
  };
  const drop = (cx, cz) => {
    const k = cx + ',' + cz, col = world.columnAt(cx, cz);
    if (col) {
      let mine = null;
      for (let cy = col.lo; cy <= col.hi; cy++) {
        const c = world.chunkAt(cx, cy, cz);
        if (!c) continue;
        if (c.edited) (mine ??= new Map()).set(cy, c.data.slice());
        world.dropChunk(cx, cy, cz, { quiet: true });
      }
      if (mine) saved.set(k, mine);
    }
    loaded.delete(k);
    onDrop?.(cx, cz);
  };

  const stream = {
    world, radius: R,
    /** The columns of chunks that are there: 'cx,cz'. */
    loaded,
    /** The chunk the stream is centred on: [cx, cz], or null before the first update. */
    get centre() { return centre; },
    /** How many columns are still to come (at most). */
    get pending() { return centre === null || gone ? 0 : ring.length - at; },
    update(position, { all = false } = {}) {
      if (gone) return 0;
      if (position) {
        const px = Array.isArray(position) || ArrayBuffer.isView(position) ? position[0] : position.x, pz = Array.isArray(position) || ArrayBuffer.isView(position) ? position[2] : position.z;
        const cx = Math.floor(px / N), cz = Math.floor(pz / N);
        if (centre === null || centre[0] !== cx || centre[1] !== cz) {
          centre = [cx, cz]; at = 0;
          for (const k of [...loaded]) { const i = k.indexOf(','), x = Number(k.slice(0, i)), z = Number(k.slice(i + 1)); if ((x - cx) ** 2 + (z - cz) ** 2 > far) drop(x, z); }
        }
      }
      if (centre === null) return 0;
      let made = 0;
      const most = all ? Infinity : Math.max(1, perFrame);
      while (at < ring.length && made < most) {
        const cx = centre[0] + ring[at][0], cz = centre[1] + ring[at][1];
        if (!loaded.has(cx + ',' + cz)) { load(cx, cz); made++; }
        at++;
      }
      while (at < ring.length && loaded.has((centre[0] + ring[at][0]) + ',' + (centre[1] + ring[at][1]))) at++;
      return ring.length - at;
    },
    /** The chunks changed by hand (those that are there and those let go), as plain data. */
    edits() {
      const chunks = {};
      for (const [k, mine] of saved) { const [cx, cz] = k.split(','); for (const [cy, data] of mine) chunks[cx + ',' + cy + ',' + cz] = runsOf(data); }
      for (const k of loaded) {
        const [cx, cz] = k.split(',').map(Number), col = world.columnAt(cx, cz);
        if (col) for (let cy = col.lo; cy <= col.hi; cy++) { const c = world.chunkAt(cx, cy, cz); if (c && c.edited) chunks[cx + ',' + cy + ',' + cz] = runsOf(c.data); }
      }
      return { v: 1, chunk: N, blocks: world.blocks.slice(1), chunks };
    },
    /** Put back what edits() gave (blocks are matched by name). Chunks that are there change at once; the others when they come. */
    restore(data) {
      if (!data || data.v !== 1 || data.chunk !== N) throw new Error('[clarity-gl] stream.restore: these are not the edits of a world with chunks of ' + N);
      const map = [0, ...data.blocks.map((b) => world.id(b))];
      world.batch(() => {
        for (const [k, runs] of Object.entries(data.chunks)) {
          const [cx, cy, cz] = k.split(',').map(Number), cells = new Uint8Array(N * N * N);
          let i = 0;
          for (let r = 0; r < runs.length; r += 2) { cells.fill(map[runs[r + 1]], i, i + runs[r]); i += runs[r]; }
          const ck = cx + ',' + cz;
          if (loaded.has(ck)) { world.fillChunk(cx, cy, cz, cells); world.markEdited(cx, cy, cz); }
          else { let mine = saved.get(ck); if (!mine) saved.set(ck, mine = new Map()); mine.set(cy, cells); }
        }
      });
      return stream;
    },
    /** Stop: the world keeps the chunks it has, and draws them all. */
    dispose() { gone = true; if (world.gate === gate) world.gate = null; },
  };
  return stream;
}
