// @clarity-js/gl — a world laid out of tiles.
//
//   const map = createTilemap({ sheet, layers: ['ground', 'walls'] })       // tiles are the sheet's frames: 1 is its first, 0 is empty
//   map.set('ground', 3, 2, 5)                                             // column 3, row 2 (rows count down from the top)
//   map.fill('ground', [0, 0], [39, 21], 'grass')                           // by name, when the sheet's frames have names
//   map.rows('walls', ['####', '#..#', '####'], { '#': 12 })               // or a string a row
//   <Tilemap map={ map } />
//
//   const level = await loadTiled('/levels/cave.tmj')                       // what the Tiled editor saves (.tmj, .json, .tmx)
//   <Tilemap map={ level } />   level.objects   level.object('spawn')
//
// A cell is one unit wide and high unless you say `tile`; the map's top-left corner is at the
// node's own place and rows go down (rows: 'up' turns that round). Each layer is drawn as a few
// meshes (a chunk of 32 × 32 cells each): a changed cell re-meshes its own chunk only, and a chunk
// off the screen is not drawn. Tiles that move (water, a torch) are frames changed on the clock.
//
//   map.solid(x, y)                       whether a cell blocks (a layer marked solid, or a tile marked so)
//   map.move(position, half, delta)       slide a box through the map: { position, hit, grounded }
//   map.cast(from, to)                    the first solid cell a line meets
//   map.cell(point) / map.point(x, y)     between the world and cells
//
// Seen at a slant: orientation: 'isometric' lays the cells out as diamonds (a cell twice as wide as it is
// high: tile: [1, 0.5]), 'staggered' as diamonds in rows set half a cell aside. What stands up from the
// ground (a tile taller than a cell: a wall, a tree) is drawn by how far down the picture its foot is, and so
// is a sprite given the same depth, so a walker goes behind a wall and comes out in front of it:
//
//   const map = createTilemap({ sheet, orientation: 'isometric', tile: [1, 0.5], layers: ['ground', 'walls'] })
//   <Tilemap map={ map } reveal={ hero } />                               walls in front of the hero open round it
//   <Sprites sheet={ people } items={ walkers } depth={ map } alphaTest={ 0.5 } />
//   map.place(gx, gy)   where a point of the grid is in the world: [x, y, z]   map.grid(point)   the way back
//
// By hand, without <Tilemap>: scene.add(map.attach(lights).node), then map.update(dt, camera) before you draw.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { SHOWN } from './sprite.js';
import { sheet as makeSheet, loadPicture } from './sheet.js';
import { inflate } from './vdb.js';
import { node3d, read, callback, EVENT } from './components.js';

const FLIP_H = 0x80000000, FLIP_V = 0x40000000, FLIP_D = 0x20000000, ID = 0x0fffffff;
const floorDiv = (a, n) => Math.floor(a / n);
const mod = (a, n) => ((a % n) + n) % n;
const key = (x, y) => x + ',' + y;

const V = /* glsl */`
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec2 vUv; out float vDepth; out vec3 vAt;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec4 e = viewMatrix * w;
  vUv = uv; vDepth = -e.z; vAt = w.xyz;
  gl_Position = projectionMatrix * e;
}`;
// uReveal: a place (x, y), a radius and a depth. What is nearer the eye than that depth is opened round the
// place, more the nearer its middle: pixels are left out in a fine pattern (a tile is solid or it is not).
const F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vUv; in float vDepth; in vec3 vAt; out vec4 o;
uniform sampler2D tMap; uniform vec4 uTint; uniform vec2 uCut; uniform vec4 uReveal; uniform vec2 uRevealHow;
${LIGHTS}
${SHOWN}
void main() {
  vec4 c = texture(tMap, vUv) * uTint;
  if (c.a <= uCut.x) discard;
  if (uReveal.z > 0.0 && vAt.z > uReveal.w) {
    float d = distance(vAt.xy, uReveal.xy) / uReveal.z;
    float keep = smoothstep(uRevealHow.x, 1.0, d) * (1.0 - uRevealHow.y) + uRevealHow.y;
    if (keep < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  }
  o = vec4(shown(c.rgb, vDepth, uCut.y), c.a);
}`)();

/**
 * Where a tile's four corners read the picture: [u, v] for bottom-left, bottom-right, top-right, top-left, eight
 * numbers into `out` at `at`. flags: the tile's turn bits (FLIP_H | FLIP_V | FLIP_D, as Tiled writes them).
 * in: [x, y], how far inside the tile's edge the corners read (so the tile beside it in the sheet never shows in a seam).
 */
export function tileUV(f, flags, out, at, inside = null) {
  const ex = inside ? inside[0] : 0, ey = inside ? inside[1] : 0, u0 = f.u0 + ex, v0 = f.v0 + ey, du = f.u1 - f.u0 - 2 * ex, dv = f.v1 - f.v0 - 2 * ey;
  for (let k = 0; k < 4; k++) {
    let s = k === 1 || k === 2 ? 1 : 0, t = k < 2 ? 1 : 0;        // across, and down from the top
    if (flags & FLIP_V) t = 1 - t;
    if (flags & FLIP_H) s = 1 - s;
    if (flags & FLIP_D) { const q = s; s = t; t = q; }
    if (f.rotated) { const q = s; s = 1 - t; t = q; }
    out[at + k * 2] = u0 + s * du; out[at + k * 2 + 1] = v0 + t * dv;
  }
}
// how far inside a tile's edge its corners read: a hair for a picture drawn pixel for pixel, half a pixel for a smoothed one
const insideOf = (sh) => { const k = sh.texture && sh.texture.filter === 'linear' ? 0.5 : 1 / 128; return (sh._inside ??= [k / sh.width, k / sh.height]); };

/**
 * A map of tiles. options:
 *   sheet                 the tiles' picture (its frame n is tile n + 1), or sheets: [{ sheet, first }] for several
 *   layers                names in drawing order, or { name: { order, opacity, tint, visible, solid, platform, parallax: [x, y], offset: [x, y], z } }
 *   width, height         in cells (none: as far as you set tiles)
 *   tile                  a cell's size in units: a number or [w, h] (1)
 *   rows                  'down' (row 0 is the top: the map hangs below the node's place) | 'up'
 *   chunk                 cells along a mesh's side (32)
 *   pixels                [w, h]: how many pixels of the sheet a cell is (the first sheet's first frame); a larger tile overhangs up and right
 *   orientation           'orthogonal' (squares) | 'isometric' (diamonds) | 'staggered' (diamonds in rows, every other one set half a cell aside)
 *   stagger               for 'staggered': { axis: 'y' | 'x', index: 'odd' | 'even' } (which rows, or columns, are set aside)
 *   depthScale            how much nearer the eye a thing is drawn for each unit its foot is further down the picture (0.001)
 * A layer's `sorted`: true (every tile of it stands up and is drawn by depth) | 'tall' (only tiles taller than a cell: the
 * default for maps seen at a slant) | false (it lies flat, behind what stands: the default for squares).
 */
export function createTilemap({ sheet = null, sheets = null, layers = ['ground'], width = null, height = null, tile = 1, rows = 'down', chunk: C = 32, pixels = null, orientation = 'orthogonal', stagger = null, depthScale = 0.001 } = {}) {
  const tw = Array.isArray(tile) ? tile[0] : tile, th = Array.isArray(tile) ? tile[1] : tile, down = rows !== 'up';
  const iso = orientation === 'isometric', stag = orientation === 'staggered', square = !iso && !stag;
  if (square && orientation !== 'orthogonal') throw new Error(`[clarity-gl] createTilemap(): no orientation "${orientation}" (orthogonal, isometric, staggered)`);
  if (!square && !down) throw new Error("[clarity-gl] createTilemap(): a map seen at a slant hangs below its origin (rows: 'up' is for squares)");
  const byRow = (stagger?.axis ?? 'y') !== 'x', odd = (stagger?.index ?? 'odd') !== 'even';
  const aside = (n) => (((n % 2) + 2) % 2 === 1) === odd;        // whether a row (or column) of a staggered map is one of those set aside
  const BACK = -20;                                      // where what lies flat is drawn, once anything stands up: behind it all
  const books = [];                                      // { sheet, first, last, offset }
  /** Another sheet of tiles. first: the number of its first tile (none: after the last sheet's). offset: [x, y] pixels its tiles are drawn aside (y down). → that first number */
  const addSheet = (s, first, offset = null) => {
    if (!s || !s.frames) throw new Error('[clarity-gl] createTilemap(): sheet: a sheet from sheet() or loadSheet()');
    const f = first ?? (books.length ? books[books.length - 1].last + 1 : 1);
    books.push({ sheet: s, first: f, last: f + s.frames.length - 1, offset: offset ?? [0, 0] });
    books.sort((a, b) => a.first - b.first);
    return f;
  };
  for (const s of sheets ?? (sheet ? [sheet] : [])) if (s.sheet) addSheet(s.sheet, s.first, s.offset); else addSheet(s);
  let px = pixels;
  const unit = () => { px ??= books.length ? [books[0].sheet.frames[0].sw, books[0].sheet.frames[0].sh] : [1, 1]; return px; };
  // a tile's number → which sheet and which of its frames
  const find = (g) => { for (let i = books.length - 1; i >= 0; i--) if (g >= books[i].first) return g <= books[i].last ? i : -1; return -1; };
  const idOf = (v, flags) => {
    if (v == null || v === 0 || v === false) return 0;
    let g;
    if (typeof v === 'number') g = v;
    else {
      g = 0;
      for (const b of books) { const i = b.sheet.names[v]; if (i !== undefined) { g = b.first + i; break; } }
      if (!g) throw new Error(`[clarity-gl] no tile is called "${v}"`);
    }
    if (flags) g = (g | (flags.flipX ? FLIP_H : 0) | (flags.flipY ? FLIP_V : 0) | (flags.diagonal ? FLIP_D : 0)) >>> 0;
    return g >>> 0;
  };

  const root = new Node();
  root.name = 'tilemap';
  const all = [], byName = {}, listeners = new Set(), animations = new Map(), solids = new Set(), platforms = new Set(), properties = new Map();
  const stats = { meshed: 0, chunks: 0, tiles: 0, quads: 0 };
  let lights = null, look = { alphaTest: 0, tone: false }, queued = false, time = 0, bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const showing = [0, 0, 0, 0], showingHow = [0.5, 0];        // reveal: where, how wide, how deep; how soft its edge
  const layerOf = (l) => { const L = typeof l === 'object' && l ? l : byName[l] ?? all[l]; if (!L) throw new Error(`[clarity-gl] this map has no layer "${l}"` + (all.length ? `: it has ${all.map((x) => x.name).join(', ')}` : '')); return L; };
  const wake = () => { if (queued) return; queued = true; for (const fn of listeners) fn(); };
  const inside = (x, y) => (width == null || (x >= 0 && x < width)) && (height == null || (y >= 0 && y < height));

  function addLayer(name, o = {}) {
    if (byName[name]) throw new Error(`[clarity-gl] this map already has a layer "${name}"`);
    const node = new Node();
    node.name = 'layer ' + name;
    const L = {
      name, index: all.length, node, chunks: new Map(), dirty: new Set(), meshes: new Map(), materials: [],
      order: o.order ?? all.length, opacity: o.opacity ?? 1, tint: o.tint ?? '#ffffff', visible: o.visible !== false, sorted: o.sorted ?? (square ? false : 'tall'),
      solid: !!o.solid, platform: !!o.platform, parallax: o.parallax ?? [1, 1], offset: o.offset ?? [0, 0], z: o.z ?? 0, properties: o.properties ?? {},
      get(x, y) { const c = L.chunks.get(key(floorDiv(x, C), floorDiv(y, C))); return c ? c[mod(y, C) * C + mod(x, C)] : 0; },
    };
    node.visible = L.visible; node.position = [L.offset[0], L.offset[1], L.z];
    all.push(L); byName[name] = L; root.add(node);
    return L;
  }
  if (Array.isArray(layers)) for (const l of layers) addLayer(typeof l === 'string' ? l : l.name, typeof l === 'string' ? {} : l);
  else for (const [name, o] of Object.entries(layers)) addLayer(name, o ?? {});

  // the middle of cell (x, y), in the map's own space
  const midX = (x, y) => (square ? (x + 0.5) * tw : iso ? (x - y) * tw / 2 : byRow ? (x + (aside(y) ? 1 : 0.5)) * tw : (x + 1) * tw / 2);
  const midY = (x, y) => (square ? (down ? -(y + 0.5) * th : (y + 0.5) * th) : iso ? -(x + y + 1) * th / 2 : byRow ? -(y + 1) * th / 2 : -(y + (aside(x) ? 1 : 0.5)) * th);
  // where a thing whose foot is at height y of the map is drawn along z: the further down the picture, the nearer the eye
  const depthAt = (y) => -y * depthScale;
  // a thing standing in a cell has its foot on the cell's lower edge (squares) or in its middle (diamonds)
  const footY = (x, y) => (square ? midY(x, y) - th / 2 : midY(x, y));
  // whether anything in the map stands up: then every layer is drawn solid and by depth, the flat ones at the back
  const deep = () => all.some((L) => L.sorted);

  /** The quads of one chunk of one layer, a list for each sheet it uses: { position, uv, index, moving: [first corner, tile] }. */
  function mesh(L, cx, cy) {
    const data = L.chunks.get(key(cx, cy)), out = new Map();
    if (!data) return out;
    const [pw, ph] = unit(), ux = tw / pw, uy = th / ph, standing = deep(), flat = standing ? BACK + L.index * 1e-3 : 0;
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const raw = data[j * C + i], g = raw & ID;
      if (!g) continue;
      const b = find(g);
      if (b < 0) continue;                                              // a number no sheet has: left empty
      let m = out.get(b);
      if (!m) out.set(b, (m = { position: [], uv: [], index: [], moving: [], stands: [] }));
      const anim = animations.get(g), shown = anim ? anim.frames[anim.at] : g, bs = anim ? find(shown) : b;
      const book = books[bs >= 0 ? bs : b], f = book.sheet.frames[shown - book.first];
      const gx = cx * C + i, gy = cy * C + j;
      const x0 = midX(gx, gy) - tw / 2 + (f.ox + book.offset[0]) * ux, y0 = midY(gx, gy) - th / 2 + (f.sh - f.oy - f.h - book.offset[1]) * uy, x1 = x0 + f.w * ux, y1 = y0 + f.h * uy;
      // a tile that stands up is drawn by where its foot is; one that lies flat, behind everything that stands
      const up = L.sorted === true || (L.sorted && f.sh * uy > th * 1.01), z = up ? depthAt(footY(gx, gy)) : flat;
      const v = m.position.length / 3;
      m.stands.push(up ? gx : NaN, gy);                 // a click on something that stands is a click on its own cell, wherever on its picture it lands
      m.position.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z);
      const at = m.uv.length;
      m.uv.length = at + 8;
      tileUV(f, raw, m.uv, at, insideOf(book.sheet));
      m.index.push(v, v + 1, v + 2, v, v + 2, v + 3);
      if (anim) m.moving.push(v, raw);
    }
    return out;
  }

  function materialOf(L, b) {
    if (L.materials[b]) return L.materials[b];
    const u = { ...lights.uniforms, tMap: { value: books[b].sheet.texture }, uTint: { value: [1, 1, 1, 1] }, uCut: { value: [0, 1] }, uReveal: { value: showing }, uRevealHow: { value: showingHow } };
    const mat = material({ vertex: V, fragment: F, uniforms: u, cull: 'none', blend: 'alpha', depthWrite: false });
    mat.still = true;                                    // the corners stay where the mesh has them: a chunk off the screen is left out
    L.materials[b] = mat;
    paint(L);
    return mat;
  }
  function paint(L) {
    // once anything stands up, tiles are cut out and solid, so that depth can decide what hides what
    const cut = look.alphaTest || (deep() ? 0.5 : 0);
    const c = linear(L.tint), solid = cut > 0 && L.opacity >= 1;
    for (const mat of L.materials) {
      if (!mat) continue;
      mat.uniforms.uTint.value = [c[0], c[1], c[2], L.opacity];
      mat.uniforms.uCut.value = [cut, look.tone ? 0 : 1];
      mat.blend = solid ? null : 'alpha'; mat.depthWrite = solid;
    }
    L.node.visible = L.visible; L.node.position[2] = L.z;
  }
  function build(L, k) {
    const [cx, cy] = k.split(',').map(Number), made = mesh(L, cx, cy), old = L.meshes.get(k) ?? new Map();
    stats.meshed++;
    for (const [b, n] of old) if (!made.has(b)) { stats.quads -= n.geometry.count / 6; n.geometry.dispose(); L.node.remove(n); old.delete(b); }
    for (const [b, m] of made) {
      const position = new Float32Array(m.position), uv = new Float32Array(m.uv), index = m.position.length / 3 > 65535 ? new Uint32Array(m.index) : new Uint16Array(m.index);
      let n = old.get(b);
      if (!n) {
        n = new Node(new Geometry({ attributes: { position: { data: position }, uv: { data: uv, size: 2 } }, index }), materialOf(L, b));
        n.name = 'tiles ' + L.name + ' ' + k; n.order = L.order;
        L.node.add(n); old.set(b, n); stats.quads += index.length / 6;
      } else {
        const g = n.geometry;
        stats.quads += index.length / 6 - g.count / 6;
        g.attributes.position.data = position; g.attributes.uv.data = uv; g.touch('position'); g.touch('uv');
        g.index.data = index; g.index.version++; g.count = index.length;
      }
      n.moving = m.moving; n.stands = m.stands; n.layer = L.name;
    }
    if (old.size) L.meshes.set(k, old); else L.meshes.delete(k);
  }

  const map = {
    node: root, layers: all, sheets: books, stats, chunk: C, tile: [tw, th],
    /** Whether rows count upwards from the node's place (rows: 'up'); otherwise the map hangs below it. */
    up: !down,
    /** 'orthogonal' | 'isometric' | 'staggered'. */
    orientation: square ? 'orthogonal' : orientation,
    get width() { return width; }, get height() { return height; },
    /** What the file said of the map itself, and of each tile: properties.get(tile) → { … }. */
    properties: {}, tiles: properties,
    /** Tiles that block, and tiles that hold from above only (a ledge to jump up through): Sets of tile numbers. */
    solids, platforms,
    /** Things placed on the map in an editor (Tiled's object layers): see parseTiled(). */
    objects: [],
    /** The cells that hold tiles, as far as any was set: [minX, minY, maxX, maxY] (null: none yet). */
    get extent() { return bounds[0] <= bounds[2] ? bounds.slice() : null; },
    /** How many chunks wait to be meshed. */
    get pending() { let n = 0; for (const L of all) n += L.dirty.size; return n; },
    get time() { return time; },
    layer: layerOf, addLayer, addSheet,
    /** A tile's number from its frame's name (or the number itself); flags: { flipX, flipY, diagonal }. */
    id: idOf,
    /** Which sheet's which frame a tile number is: { sheet, frame, flipX, flipY, diagonal } (null: none). */
    tileOf(g) { const id = g & ID, b = find(id); return b < 0 ? null : { sheet: books[b].sheet, frame: books[b].sheet.frames[id - books[b].first], flipX: !!(g & FLIP_H), flipY: !!(g & FLIP_V), diagonal: !!(g & FLIP_D) }; },

    /** The tile in a cell of a layer (0: empty), turn bits and all; `& 0x0fffffff` is the number alone. */
    get(layer, x, y) { return layerOf(layer).get(x, y); },
    /** Put a tile in a cell (0 or null empties it). flags: { flipX, flipY, diagonal }. → whether anything changed */
    set(layer, x, y, tile, flags) {
      const L = layerOf(layer), g = idOf(tile, flags);
      if (!inside(x, y)) return false;
      const cx = floorDiv(x, C), cy = floorDiv(y, C), k = key(cx, cy);
      let c = L.chunks.get(k);
      if (!c) { if (!g) return false; c = new Uint32Array(C * C); L.chunks.set(k, c); stats.chunks++; }
      const i = mod(y, C) * C + mod(x, C);
      if (c[i] === g) return false;
      stats.tiles += (g ? 1 : 0) - (c[i] ? 1 : 0);
      c[i] = g;
      if (g) { if (x < bounds[0]) bounds[0] = x; if (y < bounds[1]) bounds[1] = y; if (x > bounds[2]) bounds[2] = x; if (y > bounds[3]) bounds[3] = y; }
      L.dirty.add(k); wake();
      return true;
    },
    /** The same tile in every cell from one corner to the other (both included). → how many changed */
    fill(layer, from, to, tile, flags) {
      let n = 0;
      const x0 = Math.min(from[0], to[0]), x1 = Math.max(from[0], to[0]), y0 = Math.min(from[1], to[1]), y1 = Math.max(from[1], to[1]);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (map.set(layer, x, y, tile, flags)) n++;
      return n;
    },
    /** A string a row: each letter a tile by `legend` ({ '#': 12, 'g': 'grass' }); a letter it does not have is empty. at: the first cell. */
    rows(layer, lines, legend, at = [0, 0]) {
      lines.forEach((line, j) => { for (let i = 0; i < line.length; i++) { const t = legend[line[i]]; map.set(layer, at[0] + i, at[1] + j, t ?? 0); } });
      return map;
    },
    /** Numbers a row after a row, `across` to a row (what a file holds). at: the first cell. */
    paste(layer, data, across, at = [0, 0]) {
      const L = layerOf(layer);
      for (let i = 0; i < data.length; i++) if (data[i]) map.set(L, at[0] + (i % across), at[1] + Math.floor(i / across), data[i] >>> 0);
      return map;
    },
    /** Empty a layer, or the whole map. */
    clear(layer) {
      for (const L of layer == null ? all : [layerOf(layer)]) { for (const [k, c] of L.chunks) { c.fill(0); L.dirty.add(k); } }
      stats.tiles = 0;
      for (const L of all) for (const c of L.chunks.values()) for (let i = 0; i < c.length; i++) if (c[i]) stats.tiles++;
      wake();
      return map;
    },
    /** Change how a layer is drawn: { opacity, tint, visible, order, z, parallax, offset, solid, platform }. */
    look(layer, changes) {
      const L = layerOf(layer);
      Object.assign(L, changes);
      if (changes.order != null) for (const ms of L.meshes.values()) for (const n of ms.values()) n.order = L.order;
      if (changes.offset) { L.node.position[0] = L.offset[0]; L.node.position[1] = L.offset[1]; }
      if (changes.sorted !== undefined) { for (const K of all) { for (const k of K.chunks.keys()) K.dirty.add(k); paint(K); } }      // what stands and what lies flat changed: every tile's depth with it
      paint(L); wake();
      return map;
    },
    /** A tile that moves: where `tile` is set, these tiles are shown in turn. frames: tile numbers (or names); fps (8) or durations in seconds. */
    animate(tile, { frames, fps = 8, durations = null }) {
      const fr = frames.map((f) => idOf(f) & ID), each = 1 / (Number(fps) || 8), d = fr.map((_, i) => (durations ? Number(durations[i]) || each : each));
      animations.set(idOf(tile) & ID, { frames: fr, durations: d, total: d.reduce((a, b) => a + b, 0), at: 0 });
      for (const L of all) for (const k of L.chunks.keys()) L.dirty.add(k);
      wake();
      return map;
    },
    /** Whether anything on the map moves by itself (a scene then draws while time passes). */
    get moving() { return animations.size > 0; },

    // ── between the world and cells ────────────────────────────────────────────
    /** The cell a point of the map's own space is in: [x, y]. (A point of the world: take it into the node's space first, or leave the map at the origin.) */
    cell(point, out = [0, 0]) {
      if (!stag) { map.grid(point, out); out[0] = Math.floor(out[0]); out[1] = Math.floor(out[1]); return out; }
      // rows set aside: the cells near the point are tried, and the one whose diamond holds it is the cell
      const r0 = byRow ? Math.floor(-point[1] / (th / 2)) - 1 : Math.floor(-point[1] / th), c0 = byRow ? Math.floor(point[0] / tw) : Math.floor(point[0] / (tw / 2)) - 1;
      let best = Infinity;
      for (let y = r0 - 1; y <= r0 + 1; y++) for (let x = c0 - 1; x <= c0 + 1; x++) {
        const d = Math.abs(point[0] - midX(x, y)) / (tw / 2) + Math.abs(point[1] - midY(x, y)) / (th / 2);
        if (d < best) { best = d; out[0] = x; out[1] = y; }
      }
      return out;
    },
    /**
     * The middle of a cell (or, with `anchor` [0 … 1, 0 … 1], another point of the box round it: [0.5, 0] the middle of its
     * lower edge): [x, y, z], z being the depth a thing standing there is drawn at (0 in a map where nothing stands up).
     */
    point(x, y, anchor = [0.5, 0.5], out = [0, 0, 0]) { out[0] = midX(x, y) + (anchor[0] - 0.5) * tw; out[1] = midY(x, y) + (anchor[1] - 0.5) * th; out[2] = deep() ? map.depth(out[1]) : 0; return out; },
    /**
     * A point of the grid → where it is in the map's own space: [x, y, z]. The grid counts cells with fractions: (3, 2) is
     * the corner where cell (3, 2) begins, (3.5, 2.5) its middle. z is the depth a thing whose foot is there is drawn at.
     * Squares and diamonds; a staggered map has no even grid (use point()).
     */
    place(gx, gy, out = [0, 0, 0]) {
      if (stag) throw new Error('[clarity-gl] a staggered map has no even grid: use map.point(x, y) for a cell\'s middle');
      if (iso) { out[0] = (gx - gy) * tw / 2; out[1] = -(gx + gy) * th / 2; } else { out[0] = gx * tw; out[1] = down ? -gy * th : gy * th; }
      out[2] = map.depth(out[1]);
      return out;
    },
    /** A point of the map's own space → the point of the grid it is: [gx, gy], with fractions (the way back from place()). */
    grid(point, out = [0, 0]) {
      if (stag) throw new Error('[clarity-gl] a staggered map has no even grid: use map.cell(point)');
      if (iso) { const a = point[0] / (tw / 2), b = -point[1] / (th / 2); out[0] = (a + b) / 2; out[1] = (b - a) / 2; } else { out[0] = point[0] / tw; out[1] = down ? -point[1] / th : point[1] / th; }
      return out;
    },
    /** How near the eye a thing is drawn whose foot is at height y of the map: the z to give a sprite, so it goes behind what stands above it and in front of what stands below. */
    depth(y) { return -y * depthScale + 1e-5; },
    /** The cells beside a cell that share an edge with it (four of them): [[x, y], …]. In a staggered map they are not the ones beside it in the rows. */
    around(x, y) {
      if (!stag) return [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]];
      if (byRow) { const k = aside(y) ? 0 : -1; return [[x + k, y - 1], [x + k + 1, y - 1], [x + k + 1, y + 1], [x + k, y + 1]]; }
      const k = aside(x) ? 0 : -1; return [[x - 1, y + k], [x - 1, y + k + 1], [x + 1, y + k + 1], [x + 1, y + k]];
    },
    /**
     * Open what stands in front of a place, so that the thing there is seen: reveal([x, y]) (a point of the map's
     * own space: the hero's foot), or reveal(null) to close it again. radius (1.5 units), soft (0 … 1: how much of
     * the radius is fully open: 0.5), rest (0 … 1: how much of a tile is left at the middle: 0.15), lift (how far above
     * the foot the middle of the opening is: 0.5).
     */
    reveal(at, { radius = 1.5, soft = 0.5, rest = 0.15, lift = 0.5 } = {}) {
      if (!at) { showing[2] = 0; return map; }
      const x = at[0] ?? at.x ?? 0, y = at[1] ?? at.y ?? 0;
      showing[0] = x; showing[1] = y + lift; showing[2] = radius; showing[3] = map.depth(y);
      showingHow[0] = Math.min(0.999, Math.max(0, soft)); showingHow[1] = Math.min(1, Math.max(0, rest));
      return map;
    },
    /** The topmost tile at a cell: { layer, tile, id } (null: every layer is empty there). */
    at(x, y) {
      for (let i = all.length - 1; i >= 0; i--) { const g = all[i].get(x, y); if (g) return { layer: all[i].name, tile: g, id: g & ID }; }
      return null;
    },

    // ── what blocks ────────────────────────────────────────────────────────────
    /** Whether a cell blocks: a tile in a layer marked solid, or a tile whose number is in map.solids. */
    solid(x, y) {
      for (const L of all) { const g = L.get(x, y) & ID; if (g && (L.solid || solids.has(g))) return true; }
      return false;
    },
    /** Whether a cell holds a ledge: it carries what comes down on it and lets everything else through. */
    ledge(x, y) {
      for (const L of all) { const g = L.get(x, y) & ID; if (g && (L.platform || platforms.has(g))) return true; }
      return false;
    },
    /**
     * Slide a box through the map. position: its middle [x, y]; half: half its size [w, h]; delta: how far it
     * wants to go this step. One axis at a time (up and down first), so it slides along walls and lands on floors;
     * ledges stop it only on the way down, and only if it was above them.
     * → { position: [x, y], hit: [−1 | 0 | 1 across, −1 | 0 | 1 up], grounded }
     */
    move(position, half, delta) {
      if (stag) throw new Error('[clarity-gl] map.move() is for squares and diamonds: in a staggered map find a way from cell to cell (map.around, gridPath)');
      // in cells: gx across, gy down the rows. A map of diamonds is the same grid seen at a slant: the box is then given in cells.
      const s = down ? -1 : 1, hit = [0, 0], eps = 1e-5;
      const p = iso ? map.grid(position) : [position[0] / tw, s * position[1] / th], h = iso ? [half[0], half[1]] : [half[0] / tw, half[1] / th];
      const d = iso ? [(delta[0] / (tw / 2) - delta[1] / (th / 2)) / 2, (-delta[1] / (th / 2) - delta[0] / (tw / 2)) / 2] : [delta[0] / tw, s * delta[1] / th];
      const fall = down ? 1 : -1;                                       // which way along gy is down in the world
      const blocked = (axis, inc, before) => {
        for (let y = Math.floor(p[1] - h[1] + eps); y <= Math.floor(p[1] + h[1] - eps); y++) for (let x = Math.floor(p[0] - h[0] + eps); x <= Math.floor(p[0] + h[0] - eps); x++) {
          if (map.solid(x, y)) return true;
          if (!iso && axis === 1 && inc * fall > 0 && map.ledge(x, y)) {
            // the box's lower edge before this step, against the ledge's top
            const foot = before + fall * h[1], top = fall > 0 ? y : y + 1;
            if (fall > 0 ? foot <= top + eps : foot >= top - eps) return true;
          }
        }
        return false;
      };
      for (const a of [1, 0]) {
        if (!d[a]) continue;
        const steps = Math.max(1, Math.ceil(Math.abs(d[a]) / 0.5)), inc = d[a] / steps;
        for (let i = 0; i < steps; i++) {
          const before = p[a];
          p[a] += inc;
          if (!blocked(a, inc, before)) continue;
          p[a] = inc > 0 ? Math.floor(p[a] + h[a]) - h[a] : Math.floor(p[a] - h[a]) + 1 + h[a];      // back to the edge it ran into
          hit[a] = inc > 0 ? 1 : -1;
          break;
        }
      }
      if (iso) { const w = map.place(p[0], p[1]); return { position: [w[0], w[1]], cell: [p[0], p[1]], hit, grounded: false }; }
      const up = hit[1] * s;                                              // in the world: 1 it hit its head, −1 it landed
      return { position: [p[0] * tw, s * p[1] * th], hit: [hit[0], up], grounded: up < 0 };
    },
    /**
     * The first solid cell on the way from one point to another (a line of sight, a bullet).
     * → { cell: [x, y], point: [x, y], normal: [x, y], distance } or null when the way is clear. In a map of
     * diamonds the normal is told in cells (which side of the cell was met), not in the picture's x and y.
     */
    cast(from, to) {
      if (stag) throw new Error('[clarity-gl] map.cast() is for squares and diamonds');
      const s = down ? -1 : 1, A = iso ? map.grid(from) : [from[0] / tw, s * from[1] / th], B = iso ? map.grid(to) : [to[0] / tw, s * to[1] / th];
      const ax = A[0], ay = A[1], dx = B[0] - ax, dy = B[1] - ay;
      let x = Math.floor(ax), y = Math.floor(ay);
      if (map.solid(x, y)) return { cell: [x, y], point: [from[0], from[1]], normal: [0, 0], distance: 0 };
      const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, tdx = dx ? Math.abs(1 / dx) : Infinity, tdy = dy ? Math.abs(1 / dy) : Infinity;
      let tx = dx ? (dx > 0 ? x + 1 - ax : ax - x) * tdx : Infinity, ty = dy ? (dy > 0 ? y + 1 - ay : ay - y) * tdy : Infinity;
      for (let guard = 0; guard < 100000; guard++) {
        const t = Math.min(tx, ty);
        if (t > 1) return null;
        const side = tx < ty ? 0 : 1;
        if (side === 0) { x += sx; tx += tdx; } else { y += sy; ty += tdy; }
        if (map.solid(x, y)) {
          const px = from[0] + (to[0] - from[0]) * t, py = from[1] + (to[1] - from[1]) * t;
          return { cell: [x, y], point: [px, py], normal: side === 0 ? [-sx, 0] : [0, iso ? -sy : -sy * s], distance: Math.hypot(to[0] - from[0], to[1] - from[1]) * t };
        }
      }
      return null;
    },

    // ── drawing ────────────────────────────────────────────────────────────────
    /** Call `fn()` when there is meshing to do (a tile changed). Returns a function that stops it. */
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /** Give the map the scene's lights (for fog and how colours are finished). options: alphaTest (cut-out tiles are solid: they write depth) · tone (true: the film curve; default: colours as painted). */
    attach(l, options = {}) {
      lights = l; look = { alphaTest: Number(options.alphaTest) || 0, tone: !!options.tone };
      for (const L of all) paint(L);
      return map;
    },
    /**
     * Mesh what changed, move the tiles that move, and put each layer where the camera makes it lag (parallax).
     * dt: seconds since the last picture; camera: for parallax. → how many chunks still wait (always 0: all are done at once)
     */
    update(dt = 0, camera = null) {
      if (!lights) throw new Error('[clarity-gl] a tilemap needs lights before it is drawn: map.attach(lights), or put it in <Tilemap>');
      queued = false;
      // tiles that move: which frame each shows now, and the corners that show it
      if (animations.size) {
        time += dt;
        let changed = null;
        for (const [g, a] of animations) {
          let u = a.total > 0 ? time % a.total : 0, i = 0;
          while (i < a.frames.length - 1 && u >= a.durations[i] - 1e-9) { u -= a.durations[i]; i++; }
          if (i !== a.at) { a.at = i; (changed ??= new Set()).add(g); }
        }
        if (changed) for (const L of all) for (const [k, ms] of L.meshes) {
          if (L.dirty.has(k)) continue;
          for (const n of ms.values()) {
            if (!n.moving || !n.moving.length) continue;
            const uv = n.geometry.attributes.uv.data;
            let touched = false;
            for (let i = 0; i < n.moving.length; i += 2) {
              const raw = n.moving[i + 1], g = raw & ID;
              if (!changed.has(g)) continue;
              const a = animations.get(g), shown = a.frames[a.at], b = find(shown);
              if (b < 0) continue;
              tileUV(books[b].sheet.frames[shown - books[b].first], raw, uv, n.moving[i] * 2, insideOf(books[b].sheet));
              touched = true;
            }
            if (touched) n.geometry.touch('uv');
          }
        }
      }
      for (const L of all) { for (const k of L.dirty) build(L, k); L.dirty.clear(); }
      if (camera) for (const L of all) {
        if (L.parallax[0] === 1 && L.parallax[1] === 1) continue;
        L.node.position[0] = L.offset[0] + camera.position[0] * (1 - L.parallax[0]); L.node.position[1] = L.offset[1] + camera.position[1] * (1 - L.parallax[1]);
      }
      return 0;
    },
    dispose() { for (const L of all) { for (const ms of L.meshes.values()) for (const n of ms.values()) n.geometry.dispose(); L.meshes.clear(); } listeners.clear(); },
  };
  return map;
}

/**
 * Edges that join up by themselves: a terrain of 16 tiles, one for each way its four neighbours can be the same
 * terrain or not. tiles: the 16 tile numbers in that order (north 1 + east 2 + south 4 + west 8), or `first`: the
 * number of the first when the sheet has them in a row in that order. pick(mask8, mask4): your own choice instead
 * (mask8 adds north-east 16, south-east 32, south-west 64, north-west 128: a blob set of 47).
 * → { has(tile), put(map, layer, x, y, on = true) }: put sets or empties a cell and mends its neighbours.
 */
export function autotile({ tiles = null, first = null, pick = null } = {}) {
  const set16 = tiles ?? (first != null ? Array.from({ length: 16 }, (_, i) => first + i) : null), own = new Set(set16 ?? []);
  if (!set16 && !pick) throw new Error('[clarity-gl] autotile(): tiles (16 numbers), first, or pick(mask8, mask4)');
  const api = {
    /** Tell it which tile numbers are this terrain, when pick() chooses from numbers of its own. */
    tiles: own,
    has: (g) => own.has(g & ID),
    put(map, layer, x, y, on = true) {
      const L = map.layer(layer), is = (i, j) => (i === x && j === y ? on : own.has(L.get(i, j) & ID));
      const mend = (i, j) => {
        if (!is(i, j)) return;
        const n = is(i, j - 1), e = is(i + 1, j), s = is(i, j + 1), w = is(i - 1, j);
        const m4 = (n ? 1 : 0) | (e ? 2 : 0) | (s ? 4 : 0) | (w ? 8 : 0);
        const m8 = m4 | (n && e && is(i + 1, j - 1) ? 16 : 0) | (s && e && is(i + 1, j + 1) ? 32 : 0) | (s && w && is(i - 1, j + 1) ? 64 : 0) | (n && w && is(i - 1, j - 1) ? 128 : 0);
        const g = pick ? pick(m8, m4) : set16[m4];
        own.add(g & ID);
        map.set(L, i, j, g);
      };
      if (!on) map.set(L, x, y, 0);
      for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) mend(i, j);
      return api;
    },
  };
  return api;
}

// ── the Tiled editor's files ──────────────────────────────────────────────────
// A small reader of XML, for .tmx and .tsx: tags, attributes and the text between them.
function parseXML(text) {
  const root = { tag: '', attrs: {}, children: [], text: '' }, stack = [root];
  const unescape = (s) => s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (_, e) => ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e.toLowerCase()] ?? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))));
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<!DOCTYPE[^>]*>|<\/([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(text))) {
    const top = stack[stack.length - 1];
    if (m[1] !== undefined) top.text += m[1];
    else if (m[2]) { if (stack.length > 1) stack.pop(); }
    else if (m[3]) {
      const node = { tag: m[3], attrs: {}, children: [], text: '' };
      for (const a of m[4].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) node.attrs[a[1]] = unescape(a[2] ?? a[3]);
      top.children.push(node);
      if (!m[5]) stack.push(node);
    } else if (m[6]) top.text += unescape(m[6]);
  }
  return root.children[0] ?? null;
}
const NUMERIC = new Set(['version', 'width', 'height', 'tilewidth', 'tileheight', 'firstgid', 'spacing', 'margin', 'tilecount', 'columns', 'id', 'x', 'y', 'opacity', 'offsetx', 'offsety', 'parallaxx', 'parallaxy', 'gid', 'rotation', 'tileid', 'duration', 'infinite', 'visible', 'imagewidth', 'imageheight', 'nextlayerid', 'nextobjectid', 'pixelsize', 'wrap', 'repeatx', 'repeaty']);
// an element of a .tmx or .tsx → the same thing as the JSON form says it
function fromXML(el) {
  const o = {};
  for (const [k, v] of Object.entries(el.attrs)) o[k] = NUMERIC.has(k) ? Number(v) : v;
  if ('visible' in o) o.visible = !!o.visible;
  if ('infinite' in o) o.infinite = !!o.infinite;
  const kids = (tag) => el.children.filter((c) => c.tag === tag), kid = (tag) => el.children.find((c) => c.tag === tag);
  const props = kid('properties');
  if (props) o.properties = props.children.filter((c) => c.tag === 'property').map((p) => ({ name: p.attrs.name, type: p.attrs.type ?? 'string', value: ((t, v) => (t === 'int' || t === 'float' || t === 'object' ? Number(v) : t === 'bool' ? v === 'true' : v))(p.attrs.type ?? 'string', p.attrs.value ?? p.text) }));
  if (el.tag === 'map') {
    o.tilesets = kids('tileset').map(fromXML);
    o.layers = el.children.filter((c) => ['layer', 'objectgroup', 'group', 'imagelayer'].includes(c.tag)).map(fromXML);
  } else if (el.tag === 'tileset') {
    const img = kid('image'), off = kid('tileoffset');
    if (img) { o.image = img.attrs.source; o.imagewidth = Number(img.attrs.width); o.imageheight = Number(img.attrs.height); }
    if (off) o.tileoffset = { x: Number(off.attrs.x), y: Number(off.attrs.y) };
    o.tiles = kids('tile').map((t) => {
      const x = fromXML(t), an = t.children.find((c) => c.tag === 'animation'), og = t.children.find((c) => c.tag === 'objectgroup'), im = t.children.find((c) => c.tag === 'image');
      if (an) x.animation = an.children.filter((c) => c.tag === 'frame').map((f) => ({ tileid: Number(f.attrs.tileid), duration: Number(f.attrs.duration) }));
      if (og) x.objectgroup = fromXML(og);
      if (im) x.image = im.attrs.source;
      return x;
    });
  } else if (el.tag === 'layer') {
    o.type = 'tilelayer';
    const d = kid('data');
    if (d) {
      o.encoding = d.attrs.encoding ?? 'xml'; o.compression = d.attrs.compression ?? '';
      const read = (n) => (o.encoding === 'xml' ? n.children.filter((c) => c.tag === 'tile').map((c) => Number(c.attrs.gid ?? 0)) : o.encoding === 'csv' ? n.text.split(',').map((v) => Number(v.trim())) : n.text.trim());
      const chunks = d.children.filter((c) => c.tag === 'chunk');
      if (chunks.length) o.chunks = chunks.map((c) => ({ x: Number(c.attrs.x), y: Number(c.attrs.y), width: Number(c.attrs.width), height: Number(c.attrs.height), data: read(c) }));
      else o.data = read(d);
      if (o.encoding !== 'base64') o.encoding = 'csv';
    }
  } else if (el.tag === 'objectgroup') {
    o.type = 'objectgroup';
    o.objects = kids('object').map((ob) => {
      const x = fromXML(ob), points = (n) => n.attrs.points.trim().split(/\s+/).map((p) => { const [a, b] = p.split(','); return { x: Number(a), y: Number(b) }; });
      const pg = ob.children.find((c) => c.tag === 'polygon'), pl = ob.children.find((c) => c.tag === 'polyline'), tx = ob.children.find((c) => c.tag === 'text');
      if (ob.children.some((c) => c.tag === 'point')) x.point = true;
      if (ob.children.some((c) => c.tag === 'ellipse')) x.ellipse = true;
      if (pg) x.polygon = points(pg);
      if (pl) x.polyline = points(pl);
      if (tx) x.text = { text: tx.text };
      return x;
    });
  } else if (el.tag === 'group') { o.type = 'group'; o.layers = el.children.filter((c) => ['layer', 'objectgroup', 'group', 'imagelayer'].includes(c.tag)).map(fromXML); }
  else if (el.tag === 'imagelayer') { o.type = 'imagelayer'; const img = kid('image'); if (img) o.image = img.attrs.source; }
  return o;
}
const propsOf = (list) => { const o = {}; if (Array.isArray(list)) for (const p of list) o[p.name] = p.value; else if (list && typeof list === 'object') Object.assign(o, list); return o; };
const truthy = (p) => p.solid === true || p.collides === true || p.collide === true || p.collision === true;

// a layer's tiles as numbers: plain, or packed (base64, then perhaps zlib, gzip or zstd)
function tilesOf(data, encoding, compression, count, unzstd) {
  if (Array.isArray(data)) return data;
  if (encoding !== 'base64') throw new Error(`[clarity-gl] Tiled: tiles written as "${encoding}" are not read`);
  const bin = atob(String(data).trim());
  let bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (compression === 'zlib') bytes = inflate(bytes, count * 4);
  else if (compression === 'gzip') {
    // past the header (ten bytes, and the name and the rest when its flags say so), the same stream as zlib's
    let p = 10; const flags = bytes[3];
    if (flags & 4) p += 2 + (bytes[p] | (bytes[p + 1] << 8));
    if (flags & 8) { while (bytes[p++]); }
    if (flags & 16) { while (bytes[p++]); }
    if (flags & 2) p += 2;
    bytes = inflate(bytes.subarray(p - 2), count * 4);
  } else if (compression === 'zstd') {
    // its reader is a piece of its own, handed in by the page that needs it (a map packed another way does not carry it)
    if (!unzstd) throw new Error("[clarity-gl] Tiled: this map's tiles are packed with zstd: pass { unzstd } (import { unzstd } from '@clarity-js/gl'), or save the map with zlib");
    bytes = unzstd(bytes, { size: count * 4 });
  }
  else if (compression) throw new Error(`[clarity-gl] Tiled: tiles packed with "${compression}" are not read`);
  const out = new Array(count), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i < count; i++) out[i] = view.getUint32(i * 4, true);
  return out;
}

/**
 * A map from the Tiled editor → a tilemap. data: the JSON (.tmj, .json) as an object or a string, or the text of a .tmx.
 * options:
 *   pictures       (tileset) → the Texture of its picture (none: the map is made of numbers alone: it answers and collides, and draws nothing)
 *   tilesets       { 'file.tsj': data } for tilesets kept in files of their own (loadTiled() fetches them)
 *   tile           a cell's size in units (1: a cell is one unit, whatever its pixels)
 *   inset          for the sheets that are made
 *   unzstd         the zstd reader (import { unzstd } from '@clarity-js/gl'), for a map whose tiles are packed with it
 * Read: square (orthogonal) maps and maps seen at a slant (isometric, staggered), every layer kind (tiles, objects,
 * groups; a picture layer is told of in map.images),
 * tiles turned and mirrored, maps without an edge, tiles that move, each layer's opacity, tint, offset and parallax,
 * and properties. A tile whose property `solid` is true blocks; so does every tile of a layer whose property `solid`
 * is true; `platform` in the same two places makes a ledge; a layer's `sorted` (true, false or "tall") says which of
 * its tiles stand up. Objects come out in the map's own units:
 * map.objects = [{ id, name, type, layer, x, y, width, height, center, cell, rotation, tile, point, ellipse, polygon, text, properties }]
 * (on a map of diamonds x and y are the thing's upper corner, and its width and height are told in cells).
 */
export async function parseTiled(data, { pictures = null, tilesets = {}, tile = 1, inset = 0, unzstd = null } = {}) {
  let src = data;
  if (typeof src === 'string') src = src.trimStart().startsWith('<') ? fromXML(parseXML(src)) : JSON.parse(src);
  if (!src || !src.layers) throw new Error('[clarity-gl] parseTiled(): not a Tiled map (no layers)');
  const kind = src.orientation ?? 'orthogonal';
  if (kind !== 'orthogonal' && kind !== 'isometric' && kind !== 'staggered') throw new Error(`[clarity-gl] Tiled: a map laid out "${kind}" is not read here (orthogonal, isometric and staggered maps are)`);
  const books = [], images = [];
  for (const ref of src.tilesets ?? []) {
    let ts = ref;
    if (ref.source) {
      let ext = tilesets[ref.source] ?? tilesets[ref.source.split('/').pop()];
      if (!ext) throw new Error(`[clarity-gl] Tiled: the map uses the tileset file "${ref.source}": give it in tilesets, or use loadTiled()`);
      if (typeof ext === 'string') ext = ext.trimStart().startsWith('<') ? fromXML(parseXML(ext)) : JSON.parse(ext);
      ts = { ...ext, firstgid: ref.firstgid, source: ref.source };
    }
    if (!ts.image) throw new Error(`[clarity-gl] Tiled: the tileset "${ts.name}" is a collection of separate pictures: pack them into one picture (Tiled can export it) and it is read`);
    const picture = pictures ? await pictures(ts) : null;
    const made = makeSheet(picture, { width: picture?.width ?? ts.imagewidth, height: picture?.height ?? ts.imageheight, frame: [ts.tilewidth, ts.tileheight], margin: ts.margin ?? 0, spacing: ts.spacing ?? 0, count: ts.tilecount ?? null, inset });
    made.name = ts.name ?? null;
    books.push({ sheet: made, first: ts.firstgid, set: ts, offset: ts.tileoffset ? [ts.tileoffset.x ?? 0, ts.tileoffset.y ?? 0] : null });
  }
  const tiles = Array.isArray(tile) ? tile : [tile, tile * (src.tileheight / src.tilewidth)];
  const map = createTilemap({ sheets: books, layers: [], width: src.infinite ? null : src.width, height: src.infinite ? null : src.height, tile: tiles, pixels: [src.tilewidth, src.tileheight], orientation: kind, stagger: kind === 'staggered' ? { axis: src.staggeraxis ?? 'y', index: src.staggerindex ?? 'odd' } : null });
  map.properties = propsOf(src.properties);
  const ux = tiles[0] / src.tilewidth, uy = tiles[1] / src.tileheight;
  for (const { set, first } of books) {
    for (const t of set.tiles ?? []) {
      const p = propsOf(t.properties), g = first + t.id;
      if (t.type ?? t.class) p.type = t.type ?? t.class;
      if (Object.keys(p).length) map.tiles.set(g, p);
      if (truthy(p)) map.solids.add(g);
      if (p.platform === true || p.oneway === true) map.platforms.add(g);
      if (t.animation && t.animation.length) map.animate(g, { frames: t.animation.map((f) => first + f.tileid), durations: t.animation.map((f) => f.duration / 1000) });
    }
  }
  const seen = {};
  const walk = async (layers, parent) => {
    for (const l of layers) {
      const opacity = (l.opacity ?? 1) * parent.opacity, visible = l.visible !== false && parent.visible;
      const offset = [parent.offset[0] + (l.offsetx ?? 0) * ux, parent.offset[1] - (l.offsety ?? 0) * uy], parallax = [(l.parallaxx ?? 1) * parent.parallax[0], (l.parallaxy ?? 1) * parent.parallax[1]];
      const p = propsOf(l.properties);
      let name = l.name || l.type;
      if (seen[name]) name += ' ' + (++seen[name]); else seen[name] = 1;
      if (l.type === 'group') await walk(l.layers ?? [], { opacity, visible, offset, parallax });
      else if (l.type === 'tilelayer') {
        const L = map.addLayer(name, { opacity, visible, offset, parallax, tint: l.tintcolor ? '#' + l.tintcolor.replace('#', '').slice(-6) : '#ffffff', solid: truthy(p), platform: p.platform === true, properties: p, ...(p.sorted === true || p.sorted === false || p.sorted === 'tall' ? { sorted: p.sorted } : {}) });
        if (l.chunks) for (const c of l.chunks) map.paste(L, tilesOf(c.data, l.encoding ?? 'csv', l.compression ?? '', c.width * c.height, unzstd), c.width, [c.x, c.y]);
        else if (l.data) map.paste(L, tilesOf(l.data, l.encoding ?? 'csv', l.compression ?? '', l.width * l.height, unzstd), l.width, [l.x ?? 0, l.y ?? 0]);
      } else if (l.type === 'objectgroup') {
        for (const o of l.objects ?? []) {
          const gid = o.gid ? o.gid >>> 0 : null, more = { id: o.id, name: o.name ?? '', type: o.type ?? o.class ?? '', layer: name, rotation: -(o.rotation ?? 0) * Math.PI / 180, tile: gid, point: !!o.point, ellipse: !!o.ellipse, text: o.text?.text ?? null, visible: o.visible !== false && visible, properties: propsOf(o.properties) };
          if (kind === 'isometric') {
            // on a map of diamonds the file counts both ways in tile heights: a thing is told in cells, and its box is a diamond
            const k = src.tileheight, gx = o.x / k, gy = o.y / k, gw = (o.width ?? 0) / k, gh = (o.height ?? 0) / k;
            const at = (a, b) => { const q = map.place(a, b); return [q[0] + offset[0], q[1] + offset[1]]; };
            // a tile placed as a thing stands on the lower corner of its cell
            const mid = gid ? at(gx - 0.5, gy - 0.5) : at(gx + gw / 2, gy + gh / 2), corner = at(gx, gy), poly = (o.polygon ?? o.polyline)?.map((q) => at(gx + q.x / k, gy + q.y / k)) ?? null;
            map.objects.push({ ...more, x: corner[0], y: corner[1], width: gw, height: gh, center: mid, cell: gid ? [Math.floor(gx - 0.5), Math.floor(gy - 0.5)] : [Math.floor(gx + gw / 2), Math.floor(gy + gh / 2)], polygon: o.polygon ? poly : null, polyline: o.polyline ? poly : null });
            continue;
          }
          const w = (o.width ?? 0) * ux, h = (o.height ?? 0) * uy, x = o.x * ux + offset[0];
          // a tile placed as a thing stands on its lower left corner; every other shape is told by its upper left
          const top = -(o.gid ? o.y - (o.height ?? 0) : o.y) * uy + offset[1];
          const poly = (o.polygon ?? o.polyline)?.map((q) => [x + q.x * ux, -(o.y + q.y) * uy + offset[1]]) ?? null;
          const center = [x + w / 2, top - h / 2];
          map.objects.push({ ...more, x, y: top, width: w, height: h, center, cell: map.cell(center), polygon: o.polygon ? poly : null, polyline: o.polyline ? poly : null });
        }
      } else if (l.type === 'imagelayer') images.push({ name, image: l.image, offset, opacity, visible, parallax, repeat: [!!l.repeatx, !!l.repeaty], properties: p });
    }
  };
  await walk(src.layers, { opacity: 1, visible: true, offset: [0, 0], parallax: [1, 1] });
  /** Picture layers of the file: [{ name, image, offset, opacity, parallax, repeat }], for <Parallax> to show. */
  map.images = images;
  /** The first thing placed in the editor with this name (or null), and every thing of a type. */
  map.object = (name) => map.objects.find((o) => o.name === name) ?? null;
  map.objectsOf = (type) => map.objects.filter((o) => o.type === type);
  map.source = src;
  return map;
}

/**
 * Fetch a map the Tiled editor saved (.tmj, .json or .tmx), its tileset files and their pictures → a tilemap.
 * options: tile (a cell's size in units: 1) · filter ('nearest': pixel art, the default; 'linear') · inset ·
 * unzstd (the zstd reader, for a map packed with it).
 */
export async function loadTiled(url, { filter = 'nearest', fetch: get = globalThis.fetch, ...options } = {}) {
  const base = new URL(url, globalThis.location?.href ?? 'http://localhost/');
  const text = async (u) => { const res = await get(u); if (!res.ok) throw new Error(`[clarity-gl] could not load ${u}: ${res.status}`); return res.text(); };
  const body = await text(base.href);
  let src = body.trimStart().startsWith('<') ? fromXML(parseXML(body)) : JSON.parse(body);
  const tilesets = {}, where = new Map();
  for (const ref of src.tilesets ?? []) if (ref.source) { const u = new URL(ref.source, base); tilesets[ref.source] = await text(u.href); where.set(ref.source, u); }
  return parseTiled(src, { ...options, tilesets, pictures: (ts) => loadPicture(new URL(ts.image, ts.source ? where.get(ts.source) : base).href, { filter, fetch: get }) });
}

/**
 * <Tilemap map={ map } alphaTest={ 0.5 } tone reveal={ hero } revealRadius={ 1.5 } />
 *
 * map: from createTilemap() or loadTiled(). The chunks are meshed before the first picture and again,
 * one by one, as tiles change; tiles that move keep the scene drawing. alphaTest: tiles are cut out
 * and solid (they hide by depth what is behind them). tone: colours through the film curve.
 * reveal: what must stay in sight ({ x, y }, [x, y], a Node, or a function that says: its foot, in the map's own
 * space): what stands in front of it is opened round it (see map.reveal(); revealRadius, revealSoft).
 * Pointer events (with <Scene events={ pointerEvents }>) say where: e.cell [x, y], and e.tile, e.id and e.layer of
 * the topmost tile there. Everything a <Group> takes (position, rotation, scale, visible, name, ref) works here too.
 */
export function Tilemap(props = {}) {
  return _component(() => {
    const map = read(props.map);
    if (!map || !map.node) throw new Error('[clarity-gl] <Tilemap map>: a map from createTilemap() or loadTiled()');
    const mine = { ...props }, inv = new Float32Array(16);
    for (const k of Object.keys(props)) {
      const fn = EVENT.test(k) && callback(props[k]);
      if (fn) mine[k] = (e) => {
        if (e.point) {
          // the point in the map's own space, then its cell
          const w = map.node.world, d = e.point, x = d[0] - w[12], y = d[1] - w[13], z = d[2] - w[14];
          const sx = w[0] * w[0] + w[1] * w[1] + w[2] * w[2] || 1, sy = w[4] * w[4] + w[5] * w[5] + w[6] * w[6] || 1;
          inv[0] = (w[0] * x + w[1] * y + w[2] * z) / sx; inv[1] = (w[4] * x + w[5] * y + w[6] * z) / sy;
          // on a tile that stands up: its own cell; on the ground: the cell the point is in
          const hit = e.target, q = hit && hit.stands && e.triangle != null ? (e.triangle >> 1) * 2 : -1;
          if (q >= 0 && !Number.isNaN(hit.stands[q])) {
            e.cell = [hit.stands[q], hit.stands[q + 1]];
            e.tile = map.get(hit.layer, e.cell[0], e.cell[1]); e.id = e.tile & ID; e.layer = hit.layer;
          } else {
            e.cell = map.cell(inv);
            const top = map.at(e.cell[0], e.cell[1]);
            e.tile = top ? top.tile : 0; e.id = top ? top.id : 0; e.layer = top ? top.layer : null;
          }
        }
        fn(e);
      };
    }
    const el = node3d('tilemap', map.node, mine);
    let stop = null, stopHearing = null;
    el.__glonAttach = (ctx) => {
      map.attach(ctx.lights, { alphaTest: read(props.alphaTest), tone: read(props.tone) });
      map.update(0, ctx.camera);
      stopHearing?.(); stopHearing = map.onChange(() => ctx.invalidate(el, 'tiles changed'));
      stop?.(); stop = ctx.beforeRender((dt) => {
        if (props.reveal !== undefined) {
          let v = read(props.reveal);
          if (typeof v === 'function') v = v();
          const at = v && v.position && !('x' in v) ? v.position : v;
          map.reveal(at || null, { radius: read(props.revealRadius) ?? 1.5, soft: read(props.revealSoft) ?? 0.5 });
        }
        map.update(dt, ctx.camera);
        if (map.moving) (ctx.later || ctx.invalidate)(el, 'tiles are moving');
      });
    };
    onDispose(() => { stop?.(); stopHearing?.(); });
    return el;
  }, 'Tilemap');
}
