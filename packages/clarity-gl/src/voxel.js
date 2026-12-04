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
import { node3d, read, callback, bind, EVENT } from './components.js';

const TRI = [[0, 1, 2, 0, 2, 3], [1, 2, 3, 1, 3, 0], [3, 2, 0, 2, 1, 0], [0, 3, 1, 3, 2, 1]];      // a face's two triangles: as it is, with the other diagonal, and both seen from behind
const SHADE = [0.52, 0.7, 0.86, 1];                  // how dark a corner is with 3, 2, 1, 0 blocks crowding it
const EMPTY = new Uint8Array(0);                    // a chunk of nothing but air
const floorDiv = (a, n) => Math.floor(a / n);
const mod = (a, n) => ((a % n) + n) % n;

/**
 * The triangles of one chunk. `look(x, y, z)` gives the block at a cell of the chunk, from −1 to n
 * (one cell past each side, so faces and shading know their neighbours); `kind[id]` is 0 for air,
 * 1 for a solid block, 2 for one you can see through; `colour[id]` its linear colour.
 * → { solid, clear }: each { position, normal, color, index } or null when it has no faces.
 * pictures: [id] → [top, side, bottom] frames of a sheet (or nothing for a block that is only a colour): then each
 *   corner also has `uv` (where it is on the face, in blocks: a joined face repeats its picture) and `rect` (the
 *   frame's place in the sheet: u, v, width, height; all 0 for a block with no picture).
 * lightAt: (x, y, z) → the light in a cell, as the sky's (0 … 15) × 16 + the lamps' (0 … 15): then each corner has
 *   `light` (the lamps', the sky's, each 0 … 1), smoothed over the cells round it. emit: [id] → the light a block
 *   gives (its own faces are at least that bright).
 */
export function meshChunk(n, look, kind, colour, { ao = true, greedy = true, pictures = null, lightAt = null, emit = null } = {}) {
  const out = [[[], [], [], [], [], [], []], [[], [], [], [], [], [], []]];      // solid, clear: position, normal, color, index, uv, rect, light
  const mask = new Int32Array(n * n), lmask = lightAt ? new Uint32Array(n * n) : null, x = [0, 0, 0], q = [0, 0, 0];
  const e1 = [0, 0, 0], e2 = [0, 0, 0], e3 = [0, 0, 0], p = [0, 0, 0], light = [0, 0, 0, 0], cu = [0, 0, 0, 0], cv = [0, 0, 0, 0];      // made once: this runs for every face of every chunk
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
              let shade = 255, lit = 0;                // 3 3 3 3: nothing near any corner
              if ((ao && k === 1) || lightAt) {
                if (ao && k === 1) shade = 0;
                for (let c = 0; c < 4; c++) {
                  const du = c === 0 || c === 3 ? -1 : 1, dv = c < 2 ? -1 : 1;
                  e1[0] = e2[0] = e3[0] = q[0]; e1[1] = e2[1] = e3[1] = q[1]; e1[2] = e2[2] = e3[2] = q[2];
                  e1[u] += du; e2[v] += dv; e3[u] += du; e3[v] += dv;
                  const s1 = solidAt(e1[0], e1[1], e1[2]), s2 = solidAt(e2[0], e2[1], e2[2]), s3 = solidAt(e3[0], e3[1], e3[2]);
                  if (ao && k === 1) shade |= (s1 && s2 ? 0 : 3 - s1 - s2 - s3) << (c * 2);
                  if (lightAt) {
                    // the light at a corner: the cells round it on the open side, those that light can be in
                    let l = lightAt(q[0], q[1], q[2]), sky = l >> 4, lamp = l & 15, of = 1;
                    if (!s1) { l = lightAt(e1[0], e1[1], e1[2]); sky += l >> 4; lamp += l & 15; of++; }
                    if (!s2) { l = lightAt(e2[0], e2[1], e2[2]); sky += l >> 4; lamp += l & 15; of++; }
                    if (!s3 && !(s1 && s2)) { l = lightAt(e3[0], e3[1], e3[2]); sky += l >> 4; lamp += l & 15; of++; }
                    lit += ((Math.round(sky / of) << 4) | Math.max(Math.round(lamp / of), emit ? emit[id] : 0)) * 2 ** (c * 8);
                  }
                }
              }
              m = id | (shade << 8) | (k === 2 ? 1 << 16 : 0);
              if (lmask) lmask[b * n + a] = lit;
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
          const lm = lmask ? lmask[b * n + a] : 0, even = !lmask || lm === (lm & 255) * 0x1010101;      // the same light at all four corners
          if (greedy && ((m >> 8) & 255) === 255 && even) {
            while (a + w < n && mask[b * n + a + w] === m && (!lmask || lmask[b * n + a + w] === lm)) w++;
            grow: for (; b + h < n; h++) for (let k = 0; k < w; k++) if (mask[(b + h) * n + a + k] !== m || (lmask && lmask[(b + h) * n + a + k] !== lm)) break grow;
          }
          for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) mask[(b + j) * n + a + k] = 0;
          const id = m & 255, shade = (m >> 8) & 255, o = out[(m >> 16) & 1], base = o[0].length / 3, col = colour[id];
          const at = i + (s > 0 ? 1 : 0);
          cu[0] = cu[3] = a; cu[1] = cu[2] = a + w; cv[0] = cv[1] = b; cv[2] = cv[3] = b + h;
          light[0] = shade & 3; light[1] = (shade >> 2) & 3; light[2] = (shade >> 4) & 3; light[3] = (shade >> 6) & 3;
          // the picture on this face: the top's, the bottom's or the sides'
          const pic = pictures ? pictures[id] : null, f = pic ? pic[d === 1 ? (s > 0 ? 0 : 2) : 1] : null;
          for (let c = 0; c < 4; c++) {
            p[d] = at; p[u] = cu[c]; p[v] = cv[c];
            const k = SHADE[light[c]];
            o[0].push(p[0], p[1], p[2]); o[1].push(d === 0 ? s : 0, d === 1 ? s : 0, d === 2 ? s : 0); o[2].push(col[0] * k, col[1] * k, col[2] * k);
            if (pictures) {
              // across the face and up it, in blocks, so that the picture stands upright on a side and is not mirrored on the far one
              const tu = d === 0 ? p[2] * -s : d === 2 ? p[0] * s : p[0], tv = d === 1 ? p[2] * s : p[1];
              o[4].push(tu, tv);
              if (f) o[5].push(f[0], f[1], f[2], f[3]); else o[5].push(0, 0, 0, 0);
            }
            if (lmask) { const l = (lm / 2 ** (c * 8)) & 255; o[6].push((l & 15) / 15, (l >> 4) / 15); }
          }
          // the diagonal runs between the two brighter corners, so a shaded corner does not smear across the face
          const bright = (c) => light[c] * 10 + (lmask ? ((lm / 2 ** (c * 8)) & 15) + (((lm / 2 ** (c * 8)) >> 4) & 15) : 0);
          const flip = bright(0) + bright(2) < bright(1) + bright(3);
          const tri = TRI[(flip ? 1 : 0) + (s < 0 ? 2 : 0)];
          o[3].push(base + tri[0], base + tri[1], base + tri[2], base + tri[3], base + tri[4], base + tri[5]);
          a += w;
        }
      }
    }
  }
  const pack = (o) => (o[3].length ? { position: new Float32Array(o[0]), normal: new Float32Array(o[1]), color: new Float32Array(o[2]), index: o[0].length / 3 > 65535 ? new Uint32Array(o[3]) : new Uint16Array(o[3]), ...(pictures ? { uv: new Float32Array(o[4]), rect: new Float32Array(o[5]) } : {}), ...(lmask ? { light: new Float32Array(o[6]) } : {}) } : null);
  return { solid: pack(out[0]), clear: pack(out[1]) };
}

/**
 * A world of blocks. blocks: { name: colour } or { name: { color, opacity, texture, light } }, in the
 * order of their numbers (the first is 1; 0 is air), at most 255. chunk: blocks along a chunk's side.
 * ao: shade crowded corners. greedy: join flat runs into one rectangle.
 *   sheet     a sheet of pictures (sheet(), loadSheet()): a block's `texture` is a frame of it, by number or name,
 *             or { top, side, bottom } (or [top, side, bottom]) for a block with a different top. Its colour tints it.
 *   light     true: the world keeps light in its cells. The sky's falls straight down and creeps sideways 15 cells,
 *             a block with `light: 1 … 15` glows that far. Caves are dark, a lamp in one lights it. Or
 *             { color: '#ffb46b', strength: 1.6, dark: 0.05 }: what lamp light looks like, and how much of the
 *             scene's light is left where the sky's does not reach. (A block that has `light` turns this on.)
 */
export function createVoxels({ blocks = { stone: '#8a8f98' }, chunk: N = 16, ao = true, greedy = true, sheet = null, light = false } = {}) {
  const names = [null], kind = new Uint8Array(256), colour = [[0, 0, 0]], opacity = [0], emit = new Uint8Array(256), pictures = [null];
  let pictured = false, lit = !!light, ready = false;
  const glow = { color: '#ffb46b', strength: 1.6, dark: 0.05, ...(light && typeof light === 'object' ? light : {}) };
  const uGlow = { value: [1, 1, 1, 0.05] }, tAtlas = { value: sheet ? sheet.texture : null };
  const setGlow = () => { const c = linear(glow.color), k = Number(glow.strength); uGlow.value = [c[0] * k, c[1] * k, c[2] * k, Math.min(1, Math.max(0, Number(glow.dark)))]; };
  setGlow();
  // a frame of the sheet → where it is in the picture, a hair inside its edge so that its neighbour never shows: u, v, width, height
  const rectOf = (which) => {
    const f = sheet.frame(which), k = sheet.texture && sheet.texture.filter === 'linear' ? 0.5 : 1 / 128, hx = k / sheet.width, hy = k / sheet.height;
    if (f.rotated) throw new Error('[clarity-gl] a block\'s texture cannot be a frame that was packed turned on its side');
    return [f.u0 + hx, f.v0 + hy, f.u1 - f.u0 - 2 * hx, f.v1 - f.v0 - 2 * hy];
  };
  const define = (name, spec) => {
    if (names.length > 255) throw new Error('[clarity-gl] a voxel world holds at most 255 kinds of block');
    const s = typeof spec === 'object' && spec !== null && !Array.isArray(spec) ? spec : { color: spec };
    const id = names.length, clear = s.opacity != null && s.opacity < 1;
    let pics = null;
    if (s.texture != null) {
      if (!sheet) throw new Error(`[clarity-gl] block "${name}" has a texture, but the world has no sheet: createVoxels({ sheet, blocks })`);
      const t = s.texture, parts = Array.isArray(t) ? { top: t[0], side: t[1], bottom: t[2] } : typeof t === 'object' ? t : { side: t };
      const side = parts.side ?? parts.top ?? parts.bottom, top = parts.top ?? side, bottom = parts.bottom ?? top;
      pics = [rectOf(top), rectOf(side), rectOf(bottom)];
    }
    const glows = Math.max(0, Math.min(15, Math.round(Number(s.light === true ? 15 : s.light) || 0)));
    names.push(name); kind[id] = clear ? 2 : 1; colour.push(linear(s.color ?? '#ffffff')); opacity.push(clear ? Number(s.opacity) : 1);
    pictures.push(pics); emit[id] = glows;
    if (pics && !pictured) { pictured = true; remake(); }
    if (glows && !lit) { lit = true; remake(true); }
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

  const chunks = new Map(), dirty = new Set(), listeners = new Set(), columns = new Map();
  const key = (cx, cy, cz) => cx + ',' + cy + ',' + cz;
  const root = new Node();
  let lights = null, solidMat = null, clearMat = null, ownMat = false, casts = false, queued = false, look = null, gate = null;
  const stats = { meshed: 0, chunks: 0, blocks: 0, triangles: 0 };
  const SIZE = N * N * N, scratch = new Uint8Array(SIZE);

  // the chunk a cell is in, found once for a run of cells that are near each other: → the chunk (or null), with `ci` the cell's place in it
  let cc = null, ccx = NaN, ccy = NaN, ccz = NaN, ci = 0, clx = 0, cly = 0, clz = 0;
  const seek = (x, y, z) => {
    const cx = floorDiv(x, N), cy = floorDiv(y, N), cz = floorDiv(z, N);
    if (cx !== ccx || cy !== ccy || cz !== ccz) { cc = chunks.get(key(cx, cy, cz)) || null; ccx = cx; ccy = cy; ccz = cz; }
    clx = x - cx * N; cly = y - cy * N; clz = z - cz * N; ci = clx + N * (clz + N * cly);
    return cc;
  };
  const forget = () => { ccx = NaN; };
  // a new chunk. In a lit world the chunks of a column have no gaps between them: an empty chunk that rock closes in
  // must hold its darkness, and only a chunk that is there can
  const make = (cx, cy, cz, later = false) => {
    const k = key(cx, cy, cz), c = { cx, cy, cz, key: k, data: new Uint8Array(SIZE), light: lit ? new Uint8Array(SIZE) : null, count: 0, solid: null, clear: null, edge: 0, edited: false, form: 0 };
    chunks.set(k, c); stats.chunks++; forget();
    const ck = cx + ',' + cz, col = columns.get(ck);
    if (!col) columns.set(ck, { lo: cy, hi: cy, n: 1 });
    else {
      col.n++;
      const lo = col.lo, hi = col.hi;
      if (cy < lo) col.lo = cy; if (cy > hi) col.hi = cy;
      if (lit) { for (let y = hi + 1; y < cy; y++) if (!chunks.has(key(cx, y, cz))) make(cx, y, cz); for (let y = cy + 1; y < lo; y++) if (!chunks.has(key(cx, y, cz))) make(cx, y, cz); }
    }
    if (lit && !later) arrive(c);
    return c;
  };

  // ── light ──
  // Each cell of a lit world holds two lights, 0 … 15: the sky's (the high half of its byte) and the lamps'. The sky's
  // is 15 wherever there is no chunk (outside the world is open air); it falls straight down undimmed and loses 1 for
  // every other step. A lamp's starts at the block's `light` and loses 1 a step. Blocks you cannot see through stop
  // both. A change is not worked out again from nothing: what the changed cell lit is taken away as far as it reached
  // (the *Del lists), then light is let in again from what is left around it (the *Add lists).
  const skyAdd = [], skyDel = [], lampAdd = [], lampDel = [], relit = new Set();
  const WAYS = [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1], DOWN = 9;
  let holding = 0;
  // the cell seek() found had its light changed: its chunk, and the neighbours that see it across a border, are to be drawn again
  const flag = (c, lx, ly, lz) => { c.edge |= (lx === 0 ? 1 : 0) | (lx === N - 1 ? 2 : 0) | (ly === 0 ? 4 : 0) | (ly === N - 1 ? 8 : 0) | (lz === 0 ? 16 : 0) | (lz === N - 1 ? 32 : 0) | 64; relit.add(c); };
  const mark = (c) => flag(c, clx, cly, clz);
  // a block changed in the cell at `i` of chunk `c`
  function relight(c, i, x, y, z, was, id) {
    const wasShut = kind[was] === 1, shut = kind[id] === 1;
    if (wasShut === shut && emit[was] === emit[id]) return;
    const l = c.light[i], sky = l >> 4, lamp = l & 15;
    if (shut && sky) { c.light[i] &= 15; skyDel.push(x, y, z, sky); }
    if (lamp) { c.light[i] &= 0xf0; lampDel.push(x, y, z, lamp); }
    if (emit[id]) { c.light[i] = (c.light[i] & 0xf0) | emit[id]; lampAdd.push(x, y, z); }
    if (!shut && wasShut) for (let d = 0; d < 18; d += 3) { skyAdd.push(x + WAYS[d], y + WAYS[d + 1], z + WAYS[d + 2]); lampAdd.push(x + WAYS[d], y + WAYS[d + 1], z + WAYS[d + 2]); }
    seek(x, y, z); mark(c);
  }
  // A chunk that was not there is there now, with its blocks in it and no light yet. Where it stands was open air,
  // which lit what was beside it: that is taken back. Then the sky's light comes straight down into it wherever the
  // sky stands above it (most of the light of most chunks, and no work for the lists), and the lists are given only the
  // places where something is left to spread: a beam beside a darker cell, a lamp, open air beyond a side.
  function arrive(c) {
    const { cx, cy, cz, data, light: mine } = c, x0 = cx * N, y0 = cy * N, z0 = cz * N, LAYER = N * N;
    const up = chunks.get(key(cx, cy + 1, cz));
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      if (up && (up.light[x + N * z] >> 4) !== 15) continue;
      for (let y = N - 1, i = x + N * z + LAYER * (N - 1); y >= 0; y--, i -= LAYER) { if (kind[data[i]] === 1) break; mine[i] |= 0xf0; }
    }
    for (let d = 0; d < 18; d += 3) {
      const wx = WAYS[d], wy = WAYS[d + 1], wz = WAYS[d + 2], nb = chunks.get(key(cx + wx, cy + wy, cz + wz));
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
        // my cell on this side, and the cell across from it
        const lx = wx ? (wx > 0 ? N - 1 : 0) : a, ly = wy ? (wy > 0 ? N - 1 : 0) : (wx ? a : b), lz = wz ? (wz > 0 ? N - 1 : 0) : b;
        const i = lx + N * (lz + N * ly), sky = mine[i] >> 4, open = kind[data[i]] !== 1;
        const ox = x0 + lx + wx, oy = y0 + ly + wy, oz = z0 + lz + wz;
        if (!nb) { if (open && sky < 14) skyAdd.push(ox, oy, oz); continue; }      // open air beyond this side
        const nx = wx ? (wx > 0 ? 0 : N - 1) : lx, ny = wy ? (wy > 0 ? 0 : N - 1) : ly, nz = wz ? (wz > 0 ? 0 : N - 1) : lz, j = nx + N * (nz + N * ny);
        const nl = nb.light[j] >> 4;
        if (nl === 15 && d !== DOWN) { if (open && sky < 14) skyAdd.push(ox, oy, oz); }      // a beam beside me
        else if (nl > (d === DOWN && sky === 15 ? 15 : sky - 1)) { nb.light[j] &= 15; flag(nb, nx, ny, nz); skyDel.push(ox, oy, oz, nl); }      // more than I give it: it may have had it from the open air
        if (sky === 15 && kind[nb.data[j]] !== 1 && (nb.light[j] >> 4) < (d === DOWN ? 15 : 14)) skyAdd.push(x0 + lx, y0 + ly, z0 + lz);
        if (open && (nb.light[j] & 15) > 1) lampAdd.push(ox, oy, oz);
      }
    }
    const dim = (j) => (mine[j] >> 4) < 14 && kind[data[j]] !== 1;
    for (let i = 0; i < SIZE; i++) {
      const id = data[i];
      if (emit[id]) { mine[i] = (mine[i] & 0xf0) | emit[id]; lampAdd.push(x0 + (i % N), y0 + Math.floor(i / LAYER), z0 + (Math.floor(i / N) % N)); }
      if ((mine[i] >> 4) !== 15) continue;
      const lx = i % N, lz = Math.floor(i / N) % N;
      if ((lx > 0 && dim(i - 1)) || (lx < N - 1 && dim(i + 1)) || (lz > 0 && dim(i - N)) || (lz < N - 1 && dim(i + N))) skyAdd.push(x0 + lx, y0 + Math.floor(i / LAYER), z0 + lz);
    }
    c.edge = 127; relit.add(c);
  }
  function settle() {
    if (!lit) return;
    for (let h = 0; h < skyDel.length; h += 4) {
      const x = skyDel[h], y = skyDel[h + 1], z = skyDel[h + 2], old = skyDel[h + 3];
      for (let d = 0; d < 18; d += 3) {
        const nx = x + WAYS[d], ny = y + WAYS[d + 1], nz = z + WAYS[d + 2], c = seek(nx, ny, nz);
        if (!c) { skyAdd.push(nx, ny, nz); continue; }           // open air beyond the world: it lights what is left
        const nl = c.light[ci] >> 4;
        if (!nl) continue;
        if (nl < old || (d === DOWN && old === 15 && nl === 15)) { c.light[ci] &= 15; mark(c); skyDel.push(nx, ny, nz, nl); }
        else skyAdd.push(nx, ny, nz);
      }
    }
    skyDel.length = 0;
    for (let h = 0; h < skyAdd.length; h += 3) {
      const x = skyAdd[h], y = skyAdd[h + 1], z = skyAdd[h + 2], c = seek(x, y, z), L = c ? c.light[ci] >> 4 : 15;
      if (L < 2) continue;
      for (let d = 0; d < 18; d += 3) {
        const nx = x + WAYS[d], ny = y + WAYS[d + 1], nz = z + WAYS[d + 2], nc = seek(nx, ny, nz);
        if (!nc || kind[nc.data[ci]] === 1) continue;
        const want = d === DOWN && L === 15 ? 15 : L - 1;
        if ((nc.light[ci] >> 4) < want) { nc.light[ci] = (nc.light[ci] & 15) | (want << 4); mark(nc); skyAdd.push(nx, ny, nz); }
      }
    }
    skyAdd.length = 0;
    for (let h = 0; h < lampDel.length; h += 4) {
      const x = lampDel[h], y = lampDel[h + 1], z = lampDel[h + 2], old = lampDel[h + 3];
      for (let d = 0; d < 18; d += 3) {
        const nx = x + WAYS[d], ny = y + WAYS[d + 1], nz = z + WAYS[d + 2], c = seek(nx, ny, nz);
        if (!c) continue;
        const nl = c.light[ci] & 15;
        if (!nl) continue;
        if (nl < old) {
          const own = emit[c.data[ci]];                            // a lamp keeps its own light
          if (nl > own) { c.light[ci] = (c.light[ci] & 0xf0) | own; mark(c); lampDel.push(nx, ny, nz, nl); }
          if (own) lampAdd.push(nx, ny, nz);
        } else lampAdd.push(nx, ny, nz);
      }
    }
    lampDel.length = 0;
    for (let h = 0; h < lampAdd.length; h += 3) {
      const x = lampAdd[h], y = lampAdd[h + 1], z = lampAdd[h + 2], c = seek(x, y, z), L = c ? c.light[ci] & 15 : 0;
      if (L < 2) continue;
      for (let d = 0; d < 18; d += 3) {
        const nx = x + WAYS[d], ny = y + WAYS[d + 1], nz = z + WAYS[d + 2], nc = seek(nx, ny, nz);
        if (!nc || kind[nc.data[ci]] === 1) continue;
        if ((nc.light[ci] & 15) < L - 1) { nc.light[ci] = (nc.light[ci] & 0xf0) | (L - 1); mark(nc); lampAdd.push(nx, ny, nz); }
      }
    }
    lampAdd.length = 0;
    // every chunk whose light changed is drawn again, and so are the neighbours that look across the border it changed at
    for (const c of relit) {
      const e = c.edge; c.edge = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx < 0 && !(e & 1)) || (dx > 0 && !(e & 2)) || (dy < 0 && !(e & 4)) || (dy > 0 && !(e & 8)) || (dz < 0 && !(e & 16)) || (dz > 0 && !(e & 32))) continue;
        const nk = dx || dy || dz ? key(c.cx + dx, c.cy + dy, c.cz + dz) : c.key;
        if (chunks.has(nk)) dirty.add(nk);
      }
    }
    relit.clear();
  }
  // one cell's block, and what that does to the light. → did it change?
  function put(c, i, x, y, z, id) {
    const was = c.data[i];
    if (was === id) return false;
    c.data[i] = id; c.count += (id ? 1 : 0) - (was ? 1 : 0); stats.blocks += (id ? 1 : 0) - (was ? 1 : 0);
    if (lit) relight(c, i, x, y, z, was, id);
    return true;
  }
  // the chunk and all 26 round it are to be drawn again
  const around = (c) => { for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const nk = key(c.cx + dx, c.cy + dy, c.cz + dz); if (chunks.has(nk)) dirty.add(nk); } };
  // textures or light came to a world that had none (a block defined late): new materials, every chunk drawn again;
  // light: worked out for the whole world as it stands
  function remake(light) {
    if (!ready) return;
    if (light) {
      // as if every chunk had just come, with its blocks in it
      for (const c of chunks.values()) c.light = new Uint8Array(SIZE);
      for (const c of [...chunks.values()]) {
        const col = columns.get(c.cx + ',' + c.cz);
        for (let y = col.lo; y <= col.hi; y++) if (!chunks.has(key(c.cx, y, c.cz))) make(c.cx, y, c.cz);
      }
      for (const c of chunks.values()) arrive(c);
      settle();
    }
    if (lights && ownMat) materials();
    for (const k of chunks.keys()) dirty.add(k);
    changed();
  }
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
      if (!c) { if (!id) return false; c = make(cx, cy, cz); }
      const lx = mod(x, N), ly = mod(y, N), lz = mod(z, N), i = lx + N * (lz + N * ly);
      if (!put(c, i, x, y, z, id)) return false;
      c.edited = true;
      // this chunk, and every neighbour that sees this cell across its border (for its faces and its shading)
      for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if ((dx < 0 && lx > 0) || (dx > 0 && lx < N - 1) || (dy < 0 && ly > 0) || (dy > 0 && ly < N - 1) || (dz < 0 && lz > 0) || (dz > 0 && lz < N - 1)) continue;
        const nk = key(cx + dx, cy + dy, cz + dz);
        if (chunks.has(nk)) dirty.add(nk);
      }
      if (!holding) settle();
      changed();
      return true;
    },
    /**
     * Many changes as one: the light is worked out once, when `fn` is done (fill, generate, load and paste
     * do this themselves). → what `fn` gave back
     */
    batch(fn) {
      holding++;
      try { return fn(world); } finally { if (!--holding) settle(); }
    },
    /** Every cell from `min` to `max` (both included) becomes `block`. */
    fill(min, max, block) {
      const id = idOf(block);
      return world.batch(() => {
        for (let y = Math.min(min[1], max[1]); y <= Math.max(min[1], max[1]); y++) for (let z = Math.min(min[2], max[2]); z <= Math.max(min[2], max[2]); z++) for (let x = Math.min(min[0], max[0]); x <= Math.max(min[0], max[0]); x++) world.set(x, y, z, id);
        return world;
      });
    },
    /** Ask `fn(x, y, z)` what every cell from `min` to `max` should be (a name, a number, or nothing for air). */
    generate(min, max, fn) {
      // a function, or land from createVoxelLand() (asked in this world's own numbers, with the next best for a block it lacks)
      const from = typeof fn === 'function' ? fn : (x, y, z) => fn.cell(x, y, z, look ??= (name) => Math.max(0, names.indexOf(name)));
      return world.batch(() => {
        for (let y = min[1]; y <= max[1]; y++) for (let z = min[2]; z <= max[2]; z++) for (let x = min[0]; x <= max[0]; x++) world.set(x, y, z, from(x, y, z) ?? 0);
        return world;
      });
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
      for (const [k, c] of chunks) { if (c.count) { stats.blocks -= c.count; c.data.fill(0); c.count = 0; dirty.add(k); } if (lit) { c.light.fill(0xf0); dirty.add(k); } }      // nothing but air: the sky's light is everywhere
      skyAdd.length = skyDel.length = lampAdd.length = lampDel.length = 0; relit.clear();
      changed();
      return world;
    },

    /** Does the world keep light in its cells? */
    get lit() { return lit; },
    /**
     * The light in a cell of a lit world: { sky, lamp, level }, each 0 … 15 (`level`: the brighter of the two).
     * In a world without light, and in open air beyond its chunks: the sky's, 15.
     */
    lightAt(x, y, z) {
      const c = lit ? seek(Math.floor(x), Math.floor(y), Math.floor(z)) : null, l = c ? c.light[ci] : 0xf0;
      return { sky: l >> 4, lamp: l & 15, level: Math.max(l >> 4, l & 15) };
    },
    /** What lamp light looks like: glow({ color, strength, dark }) changes it, glow() reads it. */
    glow(next) { if (next) { Object.assign(glow, next); setGlow(); changed(); } return { ...glow }; },

    /**
     * A whole chunk at once (the fast way to make land, and what a stream of chunks uses). cx, cy, cz: which
     * chunk (cell ÷ chunk size). source: (x, y, z) → a block, or land from createVoxelLand(), or N³ numbers
     * (x fastest, then z, then y); nothing: all air. (Air above or below all the chunks of its column is not
     * kept as a chunk: open air is what is there anyway.)
     */
    fillChunk(cx, cy, cz, source) {
      const x0 = cx * N, y0 = cy * N, z0 = cz * N;
      let from = source, c = chunks.get(key(cx, cy, cz));
      if (source && typeof source.chunk === 'function') from = source.chunk(cx, cy, cz, N, look ??= (name) => Math.max(0, names.indexOf(name)));
      if (from == null) from = EMPTY;
      if (typeof from === 'function') { let i = 0; for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++, i++) scratch[i] = idOf(from(x0 + x, y0 + y, z0 + z) ?? 0); from = scratch; }
      else if (from !== EMPTY) {
        if (from.length !== SIZE) throw new Error(`[clarity-gl] fillChunk: a chunk of this world is ${SIZE} numbers (${N} × ${N} × ${N})`);
        for (let i = 0; i < SIZE; i++) if (from[i] >= names.length) throw new Error(`[clarity-gl] fillChunk: no block number ${from[i]} (there are ${names.length - 1})`);
      }
      if (!c) {
        // nothing but air, above or below all that is there: open air is that already, and no chunk is kept for it
        if (from === EMPTY) { const col = columns.get(cx + ',' + cz); if (!col || cy > col.hi || cy < col.lo) return world; }
        c = make(cx, cy, cz, true);
        if (from !== EMPTY) { c.data.set(from); let n = 0; for (let i = 0; i < SIZE; i++) if (from[i]) n++; c.count = n; stats.blocks += n; }
        if (lit) arrive(c);
      } else if (from === EMPTY) { if (c.count) for (let i = 0; i < SIZE; i++) if (c.data[i]) put(c, i, x0 + (i % N), y0 + Math.floor(i / (N * N)), z0 + (Math.floor(i / N) % N), 0); }
      else { let i = 0; for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++, i++) put(c, i, x0 + x, y0 + y, z0 + z, from[i]); }
      c.edited = false;
      around(c);
      if (!holding) settle();
      changed();
      return world;
    },
    /**
     * Take a chunk away, with all that is in it (a stream does this to chunks far behind you).
     * quiet: leave the light of the chunks beside it as it is (right again once the same chunk is back).
     */
    dropChunk(cx, cy, cz, { quiet = false } = {}) {
      const k = key(cx, cy, cz), c = chunks.get(k);
      if (!c) return false;
      for (const part of ['solid', 'clear']) { const node = c[part]; if (node) { stats.triangles -= node.geometry.count / 3; node.geometry.dispose(); root.remove(node); } }
      stats.blocks -= c.count; stats.chunks--; chunks.delete(k); dirty.delete(k); relit.delete(c); forget();
      const ck = cx + ',' + cz, col = columns.get(ck);
      if (--col.n <= 0) columns.delete(ck);
      else { while (!chunks.has(key(cx, col.lo, cz))) col.lo++; while (!chunks.has(key(cx, col.hi, cz))) col.hi--; }
      if (lit && !quiet) {
        // the open air where it was lights the chunks beside it; what its lamps lit there goes dark
        const x0 = cx * N, y0 = cy * N, z0 = cz * N;
        for (let i = 0; i < SIZE; i++) {
          const lx = i % N, lz = Math.floor(i / N) % N, ly = Math.floor(i / (N * N));
          if (lx && ly && lz && lx < N - 1 && ly < N - 1 && lz < N - 1) continue;
          skyAdd.push(x0 + lx, y0 + ly, z0 + lz);
          if (c.light[i] & 15) lampDel.push(x0 + lx, y0 + ly, z0 + lz, c.light[i] & 15);
        }
        if (!holding) settle();
      }
      around({ cx, cy, cz });
      changed();
      return true;
    },
    /** The chunks of a column: { lo, hi } (the lowest and the highest cy that is there), or null. */
    columnAt(cx, cz) { const col = columns.get(cx + ',' + cz); return col ? { lo: col.lo, hi: col.hi } : null; },
    /** Is this chunk there? */
    hasChunk(cx, cy, cz) { return chunks.has(key(cx, cy, cz)); },
    /** A chunk as it is kept: { data: N³ numbers (x fastest, then z, then y), count, edited: set() changed it since it was filled } or null. Not a copy. */
    chunkAt(cx, cy, cz) { const c = chunks.get(key(cx, cy, cz)); return c ? { data: c.data, count: c.count, edited: c.edited } : null; },
    /** Say a chunk was changed by hand (or was not): a stream keeps the changed ones when it lets chunks go. */
    markEdited(cx, cy, cz, on = true) { const c = chunks.get(key(cx, cy, cz)); if (c) c.edited = !!on; return world; },
    /**
     * Which chunks update() may draw: fn(cx, cy, cz) → false leaves one waiting (a stream holds a chunk back
     * until the chunks beside it are there, so that it is not drawn twice). null: all of them.
     */
    set gate(fn) { gate = fn || null; },
    get gate() { return gate; },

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
      return world.batch(() => {
        const cells = new Uint8Array(SIZE);
        for (const [k, runs] of Object.entries(data.chunks)) {
          const [cx, cy, cz] = k.split(',').map(Number);
          let i = 0;
          for (let r = 0; r < runs.length; r += 2) { cells.fill(map[runs[r + 1]], i, i + runs[r]); i += runs[r]; }
          world.fillChunk(cx, cy, cz, cells);
        }
        return world;
      });
    },
    /**
     * Put a model from parseVox() into the world with its corner at `at`. Its colours become
     * blocks named `prefix` + their number in the model's palette (made as they are met).
     */
    paste(model, at = [0, 0, 0], prefix = 'vox') {
      const made = new Map();
      return world.batch(() => {
        for (let i = 0; i < model.voxels.length; i += 4) {
          const c = model.voxels[i + 3];
          let id = made.get(c);
          if (id === undefined) { const name = prefix + c, known = names.indexOf(name); id = known > 0 ? known : define(name, model.palette[c]); made.set(c, id); }
          world.set(at[0] + model.voxels[i], at[1] + model.voxels[i + 1], at[2] + model.voxels[i + 2], id);
        }
        return world;
      });
    },

    /**
     * Give the world its lights, so it can be drawn: makes the materials. <Voxels> does this.
     * castShadow / receiveShadow / roughness as for a mesh; or bring a `material` of your own (it is
     * handed position, normal and color; with a sheet also uv and aRect, in a lit world aLight).
     */
    attach(sceneLights, { castShadow = false, receiveShadow = false, roughness = 1, metalness = 0, material: own = null } = {}) {
      lights = sceneLights; casts = !!castShadow; look3 = { roughness, metalness, receiveShadow };
      if (own) { solidMat = own; clearMat = own; ownMat = false; }
      else { ownMat = true; materials(); }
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
      let held = 0;
      for (const k of dirty) {
        const c = chunks.get(k);
        if (c && gate && !gate(c.cx, c.cy, c.cz)) { held++; continue; }
        dirty.delete(k);
        if (c) remesh(c);
        if (budget !== Infinity && performance.now() - start >= budget) break;
      }
      return held ? Math.max(0, dirty.size - held) : dirty.size;
    },
    /** How many chunks are waiting for update() (those a gate holds back among them). */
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

  // the materials: the standard one, taught the blocks' pictures and the light kept in the cells (only what this world uses)
  let look3 = { roughness: 1, metalness: 0, receiveShadow: false };
  function materials() {
    const dress = (mat) => {
      if (!pictured && !lit) return mat;
      const v = mat.vertex, f = mat.fragment;
      mat.vertex = v.replace('out vec3 vW;', `${pictured ? 'in vec4 aRect; out vec4 vRect; ' : ''}${lit ? 'in vec2 aLight; out vec2 vLight; ' : ''}out vec3 vW;`)
        .replace('vUv = uv;', `vUv = uv;${pictured ? ' vRect = aRect;' : ''}${lit ? ' vLight = aLight;' : ''}`);
      mat.fragment = f.replace('in vec3 vW;', `${pictured ? 'in vec2 vUv; in vec4 vRect; uniform sampler2D tAtlas; ' : ''}${lit ? 'in vec2 vLight; uniform vec4 uGlow; ' : ''}in vec3 vW;`)
        .replace('vec3 c = shade(uColor * vColor,', `vec3 kd = uColor * vColor;${pictured ? `
  vec2 at = fract(vUv);                                // a face of many blocks shows its picture once on each
  kd *= mix(vec3(1.0), texture(tAtlas, vRect.xy + vec2(at.x, 1.0 - at.y) * vRect.zw).rgb, step(1e-6, vRect.z));` : ''}
  vec3 c = shade(kd,`)
        .replace('+ uEmissive;', `+ uEmissive;${lit ? `
  c = c * mix(uGlow.a, 1.0, vLight.y * vLight.y) + kd * uGlow.rgb * (vLight.x * vLight.x);      // the sky's light opens the scene's; a lamp's adds its own` : ''}`);
      if (mat.vertex === v || mat.fragment === f || (lit && !mat.fragment.includes('uGlow.rgb')) || (pictured && !mat.fragment.includes('tAtlas,'))) throw new Error('[clarity-gl] voxels: the standard material is not as it was when this was written');
      if (pictured) mat.uniforms.tAtlas = tAtlas;
      if (lit) mat.uniforms.uGlow = uGlow;
      mat._key = null;
      return mat;
    };
    solidMat = dress(standard(lights, look3));
    let see = 0.6;                                  // blocks you can see through share one opacity: the first such block's
    for (let i = names.length - 1; i > 0; i--) if (kind[i] === 2) see = opacity[i];
    clearMat = dress(standard(lights, { roughness: Math.min(look3.roughness, 0.35), receiveShadow: look3.receiveShadow, opacity: see, side: 'double' }));
    for (const c of chunks.values()) { if (c.solid) c.solid.material = solidMat; if (c.clear) c.clear.material = clearMat; }
  }

  const P = N + 2, pad = new Uint8Array(P * P * P), lpad = new Uint8Array(P * P * P);
  function remesh(c) {
    // the chunk and one cell around it, copied once (27 chunks looked up, not one for every cell)
    for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const nb = dx || dy || dz ? chunks.get(key(c.cx + dx, c.cy + dy, c.cz + dz)) : c;
      const x0 = dx < 0 ? -1 : dx > 0 ? N : 0, x1 = dx < 0 ? -1 : dx > 0 ? N : N - 1;
      const y0 = dy < 0 ? -1 : dy > 0 ? N : 0, y1 = dy < 0 ? -1 : dy > 0 ? N : N - 1;
      const z0 = dz < 0 ? -1 : dz > 0 ? N : 0, z1 = dz < 0 ? -1 : dz > 0 ? N : N - 1;
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const at = (x + 1) + P * ((z + 1) + P * (y + 1)), from = mod(x, N) + N * (mod(z, N) + N * mod(y, N));
        pad[at] = nb ? nb.data[from] : 0;
        if (lit) lpad[at] = nb ? nb.light[from] : 0xf0;
      }
    }
    const form = (pictured ? 1 : 0) | (lit ? 2 : 0);
    const made = c.count ? meshChunk(N, (x, y, z) => pad[(x + 1) + P * ((z + 1) + P * (y + 1))], kind, colour, { ao, greedy, pictures: pictured ? pictures : null, lightAt: lit ? (x, y, z) => lpad[(x + 1) + P * ((z + 1) + P * (y + 1))] : null, emit: lit ? emit : null }) : { solid: null, clear: null };
    stats.meshed++;
    for (const part of ['solid', 'clear']) {
      const m = made[part];
      let node = c[part];
      // a mesh made before the world had pictures or light has not the corners' numbers for them: it is made anew
      if (node && (!m || c.form !== form)) { stats.triangles -= node.geometry.count / 3; node.geometry.dispose(); root.remove(node); node = c[part] = null; }
      if (!m) continue;
      if (!node) {
        const attributes = { position: { data: m.position }, normal: { data: m.normal }, color: { data: m.color } };
        if (m.uv) { attributes.uv = { data: m.uv, size: 2 }; attributes.aRect = { data: m.rect, size: 4 }; }
        if (m.light) attributes.aLight = { data: m.light, size: 2 };
        node = c[part] = new Node(new Geometry({ attributes, index: m.index }), part === 'solid' ? solidMat : clearMat);
        node.position = [c.cx * N, c.cy * N, c.cz * N]; node.name = 'chunk ' + key(c.cx, c.cy, c.cz);
        if (part === 'solid') node.layers = casts ? 3 : 1; else node.order = 1;
        root.add(node); stats.triangles += m.index.length / 3;
        continue;
      }
      const g = node.geometry;
      stats.triangles += m.index.length / 3 - g.count / 3;
      g.attributes.position.data = m.position; g.attributes.normal.data = m.normal; g.attributes.color.data = m.color;
      g.touch('position'); g.touch('normal'); g.touch('color');
      if (m.uv) { g.attributes.uv.data = m.uv; g.attributes.aRect.data = m.rect; g.touch('uv'); g.touch('aRect'); }
      if (m.light) { g.attributes.aLight.data = m.light; g.touch('aLight'); }
      g.index.data = m.index; g.index.version++; g.count = m.index.length;
    }
    c.form = form;
  }
  ready = true;
  return world;
}

/**
 * <Voxels world={ world } castShadow receiveShadow roughness={ 0.9 } on:click={ world.set(...e.block, 0) } />
 *
 * world: from createVoxels() (or give `blocks` and one is made). The meshes are made before the
 * first picture and again, chunk by chunk, as blocks change. budget: milliseconds a frame may spend
 * on that (the rest waits for the next frame; default: all at once).
 * Pointer events say which block: e.block, e.face, e.place (the empty cell in front), e.id, e.name.
 * stream: a stream from createVoxelStream(world, …), with around={ [x, y, z] }: the place (in the world's
 * own blocks) the chunks are kept round; it may change every frame.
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
    delete mine.stream; delete mine.around;
    const el = node3d('voxels', world.node, mine), stream = read(props.stream) ?? null;
    let stopFrames = null, stopHearing = null, where = null, pump = null;
    // one step: chunks that are due are fetched (a stream), chunks that changed are drawn. → is there more to do?
    const step = () => {
      const left = stream ? stream.update(where) : 0;
      return world.update(Number(read(props.budget)) || Infinity) + left > 0;
    };
    el.__glonAttach = (ctx) => {
      world.attach(ctx.lights, { castShadow: !!read(props.castShadow), receiveShadow: !!read(props.receiveShadow), roughness: read(props.roughness) ?? 1, metalness: read(props.metalness) ?? 0, material: read(props.material) ?? null });
      pump = () => {
        if (step() && !stopFrames) stopFrames = frame(() => { if (!step()) { stopFrames?.(); stopFrames = null; } ctx.invalidate('voxels', 'chunks are being built'); });
        ctx.invalidate('voxels');
      };
      if (!stream) world.update();                      // all of it before the first picture
      pump();
      stopHearing?.(); stopHearing = world.onChange(pump);
    };
    if (stream) bind(el, props.around, (p) => { where = p ?? null; pump?.(); }, 'the place its chunks are kept round');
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
