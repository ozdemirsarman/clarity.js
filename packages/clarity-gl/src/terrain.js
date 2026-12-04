// @clarity-js/gl — land from a height map: a picture, a function or a table of numbers as hills.
//
//   const land = createTerrain({ heights: await loadHeights('/island.png'), size: 512, height: 60,
//     layers: [{ color: '#5b8c3a', map: grass, scale: 6 }, { color: '#7d7468', slope: [35, 90] }, { color: '#e9e2c8', to: 3 }] })
//   <Terrain terrain={ land } receiveShadow on:click={ plant(e.point) } />
//
//   land.heightAt(x, z)          where feet, wheels and houses stand (the very surface that is drawn close by)
//   land.normalAt(x, z)  land.slopeAt(x, z)  land.raycast(origin, direction)
//   land.raise(x, z, radius, amount)  land.flatten(…)  land.smooth(…)       dig and build; only what changed is made again
//   land.scatter({ count: 2000, slope: [0, 25], height: [4, 40] })           places for trees and stones, as copies of one mesh
//
// The land is cut into chunks; each is drawn finer near the eye and coarser far away, and one that
// is out of the picture is not drawn at all. The ground is up to four layers (a colour, a picture
// that repeats), laid by height and steepness, or by a picture that says how much of each there is.
// x is across and z is down the height map: its first row is the far side (−z), as on a map with
// north at the top. The land is centred on its own origin.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, Texture } from './gl.js';
import { standard, linear } from './lit.js';
import { mat4 } from './math.js';
import { node3d, read, callback, bind, EVENT } from './components.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const FAR = 1e6;

/**
 * The pixels of a picture as heights 0 … 1 (or metres, for the two map encodings).
 * pixels: { width, height, data } with four bytes a pixel (an ImageData, or what a canvas gives).
 *   channel     'luma' (default: how bright it is) | 'r' | 'g' | 'b' | 'a'
 *   encoding    'gray' (default) | 'rg16' (red × 256 + green, of 65535: sixteen bits of height in an ordinary picture)
 *               | 'terrarium' | 'terrain-rgb' (the two ways map services pack metres above the sea into colours)
 *   smooth      how many times to soften it (an eight-bit picture has only 256 heights, which shows as steps: 1 or 2 takes them out)
 * → { width, height, data: Float32Array }, the first row first
 */
export function heightsFromPixels(pixels, { channel = 'luma', encoding = 'gray', smooth = 0 } = {}) {
  const { width, height, data } = pixels, n = width * height, out = new Float32Array(n);
  if (!(width > 1 && height > 1) || !data || data.length < n * 4) throw new Error('[clarity-gl] heightsFromPixels: { width, height, data } with four bytes for every pixel');
  const at = { r: 0, g: 1, b: 2, a: 3 }[channel];
  if (encoding === 'gray' && channel !== 'luma' && at === undefined) throw new Error(`[clarity-gl] heightsFromPixels: channel "${channel}": 'luma', 'r', 'g', 'b' or 'a'`);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = data[p], g = data[p + 1], b = data[p + 2];
    if (encoding === 'gray') out[i] = (channel === 'luma' ? 0.2126 * r + 0.7152 * g + 0.0722 * b : data[p + at]) / 255;
    else if (encoding === 'rg16') out[i] = (r * 256 + g) / 65535;
    else if (encoding === 'terrarium') out[i] = r * 256 + g + b / 256 - 32768;
    else if (encoding === 'terrain-rgb') out[i] = -10000 + (r * 65536 + g * 256 + b) * 0.1;
    else throw new Error(`[clarity-gl] heightsFromPixels: encoding "${encoding}": 'gray', 'rg16', 'terrarium' or 'terrain-rgb'`);
  }
  for (let pass = 0; pass < smooth; pass++) soften(out, width, height, 0, 0, width - 1, height - 1, 1);
  return { width, height, data: out };
}
// each sample towards the mean of the nine round it, within a rectangle
function soften(h, cols, rows, c0, r0, c1, r1, amount, weight = null) {
  const w = c1 - c0 + 1, was = new Float32Array(w * (r1 - r0 + 1));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    let sum = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) sum += h[clamp(r + dr, 0, rows - 1) * cols + clamp(c + dc, 0, cols - 1)];
    was[(r - r0) * w + (c - c0)] = sum / 9;
  }
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const k = amount * (weight ? weight(c, r) : 1), i = r * cols + c; h[i] += (was[(r - r0) * w + (c - c0)] - h[i]) * k; }
}

/**
 * A height map from a picture file (in a browser). options: what heightsFromPixels() takes, and
 * `fetch`. → { width, height, data: Float32Array }
 */
export async function loadHeights(url, options = {}) {
  const res = await (options.fetch || globalThis.fetch)(url);
  if (!res.ok) throw new Error(`[clarity-gl] could not load ${url}: ${res.status}`);
  const picture = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(picture.width, picture.height) : Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height });
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(picture, 0, 0);
  return heightsFromPixels(c.getImageData(0, 0, picture.width, picture.height), options);
}

const WHITE = () => new Texture({ width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]), format: 'srgb8', filter: 'nearest', wrap: 'repeat' });

/**
 * Land from heights. options:
 *   heights       a Float32Array (or array) of rows × columns, the far row (−z) first; or { width, height, data } from
 *                 loadHeights(); or (x, z) → a height, asked at every sample
 *   columns, rows how many samples each way (for a plain array; for a function: 257 unless you say)
 *   size = 256    how wide the land is, in the scene's units: a number, or [width, depth]
 *   height = 1    what the samples are multiplied by (a picture's 0 … 1 becomes 0 … height); offset: added after
 *   chunk = 32    cells along a chunk's side
 *   lod = true    drawn coarser far from the eye; { levels: 4, distance: 96, ratio: 2 }: the first change at `distance`,
 *                 each further one `ratio` times as far; false: all of it at its finest
 *   layers        up to four grounds, the first under the others: { color, map, scale, from, to, slope: [from, to], blend, slopeBlend }
 *                   color, map     its colour, and a picture that repeats every `scale` units (a Texture with wrap 'repeat')
 *                   from, to       the heights it lies between; slope: the steepness, in degrees (0 flat, 90 a wall)
 *                   blend, slopeBlend   how soft its edges are (units of height, degrees)
 *   splat         a picture as wide as the land whose red, green, blue and alpha say how much of layers 1 … 4 there is,
 *                 in place of heights and slopes (painted in an editor, or by hand)
 *   roughness = 1, metalness = 0
 */
export function createTerrain({ heights, columns, rows, size = 256, height: scale = 1, offset = 0, chunk: C = 32, lod = true, layers = null, splat = null, roughness = 1, metalness = 0, skirt = null } = {}) {
  const W = Array.isArray(size) ? Number(size[0]) : Number(size), D = Array.isArray(size) ? Number(size[1]) : Number(size);
  if (!(W > 0 && D > 0)) throw new Error('[clarity-gl] createTerrain: size: how wide the land is (a number, or [width, depth])');
  let cols, rws, H;
  if (typeof heights === 'function') {
    cols = Math.floor(columns ?? rows ?? 257); rws = Math.floor(rows ?? columns ?? 257);
    if (!(cols > 1 && rws > 1)) throw new Error('[clarity-gl] createTerrain: columns and rows: at least 2 each');
    H = new Float32Array(cols * rws);
    for (let r = 0; r < rws; r++) for (let c = 0; c < cols; c++) H[r * cols + c] = Number(heights(-W / 2 + (c / (cols - 1)) * W, -D / 2 + (r / (rws - 1)) * D)) * scale + offset;
  } else {
    const src = heights && heights.data ? heights.data : heights;
    cols = Math.floor(heights && heights.data ? heights.width : columns ?? 0); rws = Math.floor(heights && heights.data ? heights.height : rows ?? (cols ? (src ? src.length / cols : 0) : 0));
    if (!src || !src.length) throw new Error('[clarity-gl] createTerrain: heights: numbers (with columns and rows), { width, height, data } from loadHeights(), or (x, z) => a height');
    if (!cols && !rws) { cols = rws = Math.round(Math.sqrt(src.length)); }
    if (!(cols > 1 && rws > 1) || cols * rws !== src.length) throw new Error(`[clarity-gl] createTerrain: ${src.length} heights are not ${cols} columns × ${rws} rows`);
    H = new Float32Array(src.length);
    for (let i = 0; i < H.length; i++) H[i] = src[i] * scale + offset;
  }
  C = Math.max(2, Math.floor(C));
  const cellX = W / (cols - 1), cellZ = D / (rws - 1), x0 = -W / 2, z0 = -D / 2;
  const levels = lod === false ? 1 : Math.max(1, Math.min(8, Math.floor((lod && lod.levels) ?? 4), Math.floor(Math.log2(C)) + 1));
  const firstAt = (lod && lod.distance) ?? Math.max(48, C * Math.max(cellX, cellZ) * 2), ratio = Math.max(1.2, (lod && lod.ratio) ?? 2);
  const hang = skirt ?? Math.max(cellX, cellZ) * 1.5;
  const root = new Node(), listeners = new Set(), dirty = new Set();
  let lights = null, mat = null, ownMat = false, casts = false, white = null, queued = false, lo = Infinity, hi = -Infinity;
  const stats = { chunks: 0, built: 0, triangles: 0, levels: new Array(levels).fill(0) };
  const measure = () => { lo = Infinity; hi = -Infinity; for (let i = 0; i < H.length; i++) { if (H[i] < lo) lo = H[i]; if (H[i] > hi) hi = H[i]; } };
  measure();

  // the height at a sample, the edge's beyond the edge
  const at = (c, r) => H[clamp(r, 0, rws - 1) * cols + clamp(c, 0, cols - 1)];
  // which way the ground faces at a sample: from the samples on either side of it (always the finest, so the light does not change with the level)
  const facing = (c, r, out, o) => {
    const dx = (at(c + 1, r) - at(c - 1, r)) / ((Math.min(c + 1, cols - 1) - Math.max(c - 1, 0)) * cellX), dz = (at(c, r + 1) - at(c, r - 1)) / ((Math.min(r + 1, rws - 1) - Math.max(r - 1, 0)) * cellZ);
    const l = 1 / Math.hypot(dx, 1, dz);
    out[o] = -dx * l; out[o + 1] = l; out[o + 2] = -dz * l;
  };

  // chunks: each a node whose geometry is the level it is drawn at
  const across = Math.ceil((cols - 1) / C), down = Math.ceil((rws - 1) / C), chunks = [];
  for (let cz = 0; cz < down; cz++) for (let cx = 0; cx < across; cx++) {
    const c = { cx, cz, c0: cx * C, c1: Math.min(cols - 1, (cx + 1) * C), r0: cz * C, r1: Math.min(rws - 1, (cz + 1) * C), node: new Node(), made: new Array(levels).fill(null), level: -1, lo: 0, hi: 0 };
    c.node.name = 'land ' + cx + ',' + cz; c.node.chunk = c;
    chunks.push(c); root.add(c.node); stats.chunks++;
  }
  const span = (c) => { let a = Infinity, b = -Infinity; for (let r = c.r0; r <= c.r1; r++) for (let k = c.c0; k <= c.c1; k++) { const v = H[r * cols + k]; if (v < a) a = v; if (v > b) b = v; } c.lo = a; c.hi = b; };
  for (const c of chunks) span(c);

  // the samples a level takes along one side of a chunk: every 2^level-th, and always the last
  const steps = (from, to, s) => { const out = []; for (let v = from; v < to; v += s) out.push(v); out.push(to); return out; };
  const indexOf = new Map();
  function triangles(nx, nz) {
    const k = nx + ',' + nz;
    let idx = indexOf.get(k);
    if (idx) return idx;
    const top = nx * nz, ring = [];
    for (let i = 0; i < nx; i++) ring.push(i);                                     // the far side, left to right
    for (let j = 1; j < nz; j++) ring.push(j * nx + nx - 1);                       // the right side, towards the eye
    for (let i = nx - 2; i >= 0; i--) ring.push((nz - 1) * nx + i);                // the near side, right to left
    for (let j = nz - 2; j >= 1; j--) ring.push(j * nx);                           // the left side, away again
    const out = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; out.push(a, c, b, b, c, d); }
    // the skirt: from every corner of the edge one hangs down, and the two rows are joined facing outwards
    for (let i = 0; i < ring.length; i++) { const v0 = ring[i], v1 = ring[(i + 1) % ring.length], w0 = top + i, w1 = top + ((i + 1) % ring.length); out.push(v0, v1, w0, v1, w1, w0); }
    idx = { index: top + ring.length > 65535 ? new Uint32Array(out) : new Uint16Array(out), ring };
    indexOf.set(k, idx);
    return idx;
  }
  function build(c, level) {
    const s = 1 << level, xs = steps(c.c0, c.c1, s), zs = steps(c.r0, c.r1, s), nx = xs.length, nz = zs.length, { index, ring } = triangles(nx, nz);
    const n = nx * nz + ring.length, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++, o++) {
      const x = x0 + xs[i] * cellX, z = z0 + zs[j] * cellZ;
      position[o * 3] = x; position[o * 3 + 1] = H[zs[j] * cols + xs[i]]; position[o * 3 + 2] = z;
      facing(xs[i], zs[j], normal, o * 3);
      uv[o * 2] = x; uv[o * 2 + 1] = z;
    }
    const drop = hang * s;
    for (let i = 0; i < ring.length; i++, o++) {
      const v = ring[i];
      position[o * 3] = position[v * 3]; position[o * 3 + 1] = position[v * 3 + 1] - drop; position[o * 3 + 2] = position[v * 3 + 2];
      normal[o * 3] = normal[v * 3]; normal[o * 3 + 1] = normal[v * 3 + 1]; normal[o * 3 + 2] = normal[v * 3 + 2];
      uv[o * 2] = uv[v * 2]; uv[o * 2 + 1] = uv[v * 2 + 1];
    }
    stats.built++;
    return new Geometry({ attributes: { position: { data: position }, normal: { data: normal }, uv: { data: uv, size: 2 } }, index });
  }
  function show(c, level) {
    if (c.level === level && c.made[level]) return;
    const g = c.made[level] ??= build(c, level);
    if (c.level >= 0) { stats.levels[c.level]--; stats.triangles -= c.node.geometry.count / 3; }
    c.node.geometry = g; c.node.material = mat; c.node.layers = casts ? 3 : 1; c.level = level;
    stats.levels[level]++; stats.triangles += g.count / 3;
  }

  // ── the ground's look ──
  const rule = [0, 1, 2, 3].map(() => ({ value: [FAR, FAR + 1, -1, 91] })), edge = [0, 1, 2, 3].map(() => ({ value: [1, 4, 0, 0] })), tint = [0, 1, 2, 3].map(() => ({ value: [1, 1, 1, 1] })), pic = [0, 1, 2, 3].map(() => ({ value: null }));
  const uSplat = { value: [1 / W, 1 / D, 0.5, 0.5] }, uHow = { value: [0, 0, 0, 0] }, tSplat = { value: null };
  let ground = [];
  function dress(list, paint) {
    ground = (list && list.length ? list : [{ color: '#6f8f4e' }]).slice(0, 4);
    if (list && list.length > 4) throw new Error('[clarity-gl] createTerrain: a land has at most four layers');
    white ??= WHITE();
    for (let i = 0; i < 4; i++) {
      const l = ground[i];
      if (!l) { rule[i].value = [FAR, FAR + 1, -1, 91]; tint[i].value = [0, 0, 0, 1]; pic[i].value = white; continue; }
      const c = linear(l.color ?? '#ffffff'), sl = l.slope || [0, 90];
      rule[i].value = [l.from ?? -FAR, l.to ?? FAR, sl[0] > 0 ? sl[0] : -1, sl[1] < 90 ? sl[1] : 91];
      edge[i].value = [Math.max(1e-3, l.blend ?? 1), Math.max(1e-3, l.slopeBlend ?? 4), 0, 0];
      tint[i].value = [c[0], c[1], c[2], 1 / Math.max(1e-6, l.scale ?? 8)];
      pic[i].value = l.map || white;
    }
    tSplat.value = paint || white; uHow.value = [paint ? 1 : 0, 0, 0, 0];
  }
  dress(layers, splat);
  function material() {
    const m = standard(lights, { roughness, metalness, receiveShadow: looks.receiveShadow });
    const v = m.vertex, f = m.fragment;
    m.vertex = v.replace('out vec3 vW;', 'out float vHigh; out float vUp; out vec3 vW;').replace('vUv = uv;', 'vUv = uv; vHigh = position.y; vUp = normal.y;');
    m.fragment = f.replace('in vec3 vW;', `in vec2 vUv; in float vHigh; in float vUp;
uniform sampler2D tGround0; uniform sampler2D tGround1; uniform sampler2D tGround2; uniform sampler2D tGround3; uniform sampler2D tSplat;
uniform vec4 uRule0; uniform vec4 uRule1; uniform vec4 uRule2; uniform vec4 uRule3;      // each layer's heights (from, to) and steepness (from, to, in degrees)
uniform vec4 uEdge0; uniform vec4 uEdge1; uniform vec4 uEdge2; uniform vec4 uEdge3;      // how soft those edges are
uniform vec4 uTint0; uniform vec4 uTint1; uniform vec4 uTint2; uniform vec4 uTint3;      // its colour, and how often its picture repeats
uniform vec4 uSplat; uniform vec4 uHow;
float band(float v, float lo, float hi, float soft) { return smoothstep(lo - soft, lo + soft, v) * (1.0 - smoothstep(hi - soft, hi + soft, v)); }
float lies(vec4 rule, vec4 edge, float high, float tilt) { return band(high, rule.x, rule.y, edge.x) * band(tilt, rule.z, rule.w, edge.y); }
in vec3 vW;`)
      .replace('vec3 c = shade(uColor * vColor,', `vec3 g0 = uTint0.rgb * texture(tGround0, vUv * uTint0.a).rgb, g1 = uTint1.rgb * texture(tGround1, vUv * uTint1.a).rgb, g2 = uTint2.rgb * texture(tGround2, vUv * uTint2.a).rgb, g3 = uTint3.rgb * texture(tGround3, vUv * uTint3.a).rgb;
  vec4 much = texture(tSplat, vUv * uSplat.xy + uSplat.zw);
  float tilt = acos(clamp(vUp, 0.0, 1.0)) * 57.29578;
  // by rule: the first layer everywhere, each next one over it where its heights and its steepness say
  vec3 ruled = mix(mix(mix(g0, g1, lies(uRule1, uEdge1, vHigh, tilt)), g2, lies(uRule2, uEdge2, vHigh, tilt)), g3, lies(uRule3, uEdge3, vHigh, tilt));
  // by a painted picture: as much of each as its colour says
  vec3 painted = (g0 * much.r + g1 * much.g + g2 * much.b + g3 * much.a) / max(much.r + much.g + much.b + much.a, 1e-4);
  vec3 kd = uColor * vColor * mix(ruled, painted, uHow.x);
  vec3 c = shade(kd,`);
    if (m.vertex === v || !m.fragment.includes('vec3 c = shade(kd,') || !m.fragment.includes('uniform sampler2D tSplat')) throw new Error('[clarity-gl] terrain: the standard material is not as it was when this was written');
    const u = m.uniforms;
    for (let i = 0; i < 4; i++) { u['tGround' + i] = pic[i]; u['uRule' + i] = rule[i]; u['uEdge' + i] = edge[i]; u['uTint' + i] = tint[i]; }
    u.tSplat = tSplat; u.uSplat = uSplat; u.uHow = uHow;
    m._key = null;
    return m;
  }
  const looks = { receiveShadow: false };

  function changed() {
    land.version++;
    if (queued || !listeners.size) return;
    queued = true;
    queueMicrotask(() => { queued = false; for (const f of listeners) f(land); });
  }
  // heights changed between these samples: the chunks that hold them (and those whose edge looks at them) are made again
  function touched(c0, r0, c1, r1) {
    for (const c of chunks) if (c.c0 <= c1 + 1 && c.c1 >= c0 - 1 && c.r0 <= r1 + 1 && c.r1 >= r0 - 1) dirty.add(c);
    measure(); changed();
  }
  // a round brush: fn(sample column, row, 0 … 1 how much of the brush is here) for every sample under it
  function brush(x, z, radius, fn) {
    const cc = (x - x0) / cellX, cr = (z - z0) / cellZ, rc = radius / cellX, rr = radius / cellZ;
    const c0 = Math.max(0, Math.ceil(cc - rc)), c1 = Math.min(cols - 1, Math.floor(cc + rc)), r0 = Math.max(0, Math.ceil(cr - rr)), r1 = Math.min(rws - 1, Math.floor(cr + rr));
    if (c0 > c1 || r0 > r1) return null;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const d = Math.hypot((c - cc) / rc, (r - cr) / rr);
      if (d < 1) fn(c, r, 0.5 + 0.5 * Math.cos(Math.PI * d));
    }
    return [c0, r0, c1, r1];
  }
  const toLocal = (p, inv) => mat4.transformPoint([0, 0, 0], inv, p);

  const land = {
    node: root, columns: cols, rows: rws, size: [W, D], cell: [cellX, cellZ], chunk: C, levels, stats,
    /** Counts every change to the heights. */
    version: 0,
    /** The heights themselves, rows × columns, the far row first. Change them with set() or the brushes, so that the land is made again. */
    get heights() { return H; },
    /** The lowest and the highest point. */
    get min() { return lo; }, get max() { return hi; },
    /** Is this place over the land? (x, z in the land's own space.) */
    inside: (x, z) => x >= x0 && x <= -x0 && z >= z0 && z <= -z0,
    /** A place → its sample: [column, row], not rounded. */
    sample: (x, z) => [(x - x0) / cellX, (z - z0) / cellZ],
    /** A sample → its place: [x, y, z]. */
    place: (column, row) => [x0 + column * cellX, at(Math.round(column), Math.round(row)), z0 + row * cellZ],
    /**
     * How high the ground is at a place (in the land's own space; beyond the edge, the edge's height).
     * It is the surface that is drawn at the finest level, to the triangle: feet neither sink nor float.
     */
    heightAt(x, z) {
      const fc = clamp((x - x0) / cellX, 0, cols - 1), fr = clamp((z - z0) / cellZ, 0, rws - 1);
      const c = Math.min(cols - 2, Math.floor(fc)), r = Math.min(rws - 2, Math.floor(fr)), u = fc - c, v = fr - r, i = r * cols + c;
      const a = H[i], b = H[i + 1], d = H[i + cols], e = H[i + cols + 1];
      return u + v <= 1 ? a + u * (b - a) + v * (d - a) : e + (1 - u) * (d - e) + (1 - v) * (b - e);
    },
    /** Which way the ground faces at a place: a unit vector (smoothed over the samples round it). */
    normalAt(x, z, into = [0, 0, 0]) {
      const fc = clamp((x - x0) / cellX, 0, cols - 1), fr = clamp((z - z0) / cellZ, 0, rws - 1), c = Math.min(cols - 2, Math.floor(fc)), r = Math.min(rws - 2, Math.floor(fr)), u = fc - c, v = fr - r;
      const n = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      facing(c, r, n, 0); facing(c + 1, r, n, 3); facing(c, r + 1, n, 6); facing(c + 1, r + 1, n, 9);
      for (let k = 0; k < 3; k++) into[k] = (n[k] * (1 - u) + n[3 + k] * u) * (1 - v) + (n[6 + k] * (1 - u) + n[9 + k] * u) * v;
      const l = Math.hypot(into[0], into[1], into[2]) || 1;
      into[0] /= l; into[1] /= l; into[2] /= l;
      return into;
    },
    /** How steep the ground is at a place, in degrees: 0 flat, 90 a wall. */
    slopeAt(x, z) { return Math.acos(clamp(land.normalAt(x, z)[1], -1, 1)) * 180 / Math.PI; },
    /**
     * Where a ray meets the ground (origin and direction in the scene's space; the land may have been moved,
     * turned or scaled). far: how far to look. → { point, normal, distance } (scene space) or null
     */
    raycast(origin, direction, far = 1000) {
      const inv = mat4.invert(mat4.create(), root.world), o = toLocal(origin, inv), e = toLocal([origin[0] + direction[0], origin[1] + direction[1], origin[2] + direction[2]], inv);
      const d = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], len = Math.hypot(d[0], d[1], d[2]) || 1;
      d[0] /= len; d[1] /= len; d[2] /= len;
      const above = (t) => o[1] + d[1] * t - land.heightAt(o[0] + d[0] * t, o[2] + d[2] * t);
      const step = Math.min(cellX, cellZ) * 0.5, reach = far / (Math.hypot(direction[0], direction[1], direction[2]) || 1) * len;
      let t0 = 0;
      if (above(0) < 0 && land.inside(o[0], o[2])) return null;                    // it starts under the ground
      for (let t = step; t <= reach + step; t += step) {
        const x = o[0] + d[0] * t, z = o[2] + d[2] * t, h = above(t);
        if (h <= 0 && land.inside(x, z)) {
          let a = t0, b = t;
          for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (above(m) > 0) a = m; else b = m; }
          const p = [o[0] + d[0] * b, 0, o[2] + d[2] * b];
          if (!land.inside(p[0], p[2])) { p[0] = x; p[2] = z; }                     // it came in under the land's edge: where it is now
          p[1] = land.heightAt(p[0], p[2]);
          const point = mat4.transformPoint([0, 0, 0], root.world, p), n = land.normalAt(p[0], p[2]), tip = mat4.transformPoint([0, 0, 0], root.world, [p[0] + n[0], p[1] + n[1], p[2] + n[2]]);
          const normal = [tip[0] - point[0], tip[1] - point[1], tip[2] - point[2]], nl = Math.hypot(normal[0], normal[1], normal[2]) || 1;
          return { point, normal: [normal[0] / nl, normal[1] / nl, normal[2] / nl], distance: Math.hypot(point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]) };
        }
        t0 = t;
        if (o[1] + d[1] * t > hi && d[1] >= 0) return null;                        // above everything and not coming down
      }
      return null;
    },

    /** One sample's height (in the scene's units, as heightAt gives it). */
    set(column, row, value) {
      if (column < 0 || row < 0 || column >= cols || row >= rws) return land;
      H[row * cols + column] = value; touched(column, row, column, row);
      return land;
    },
    /** Lift the ground under a round brush by `amount` at its middle, fading to its edge (a negative amount digs). */
    raise(x, z, radius, amount) { const box = brush(x, z, radius, (c, r, k) => { H[r * cols + c] += amount * k; }); if (box) touched(...box); return land; },
    /** Bring the ground under a brush towards one height (`to`; none: the height at its middle). strength 0 … 1. */
    flatten(x, z, radius, to = null, strength = 1) { const goal = to ?? land.heightAt(x, z), box = brush(x, z, radius, (c, r, k) => { const i = r * cols + c; H[i] += (goal - H[i]) * Math.min(1, k * strength * 2); }); if (box) touched(...box); return land; },
    /** Soften the ground under a brush: each sample towards the mean of those round it. */
    smooth(x, z, radius, strength = 1) {
      const cc = (x - x0) / cellX, cr = (z - z0) / cellZ, rc = radius / cellX, rr = radius / cellZ;
      const box = brush(x, z, radius, () => {});
      if (!box) return land;
      soften(H, cols, rws, box[0], box[1], box[2], box[3], clamp(strength, 0, 1), (c, r) => { const d = Math.hypot((c - cc) / rc, (r - cr) / rr); return d < 1 ? 0.5 + 0.5 * Math.cos(Math.PI * d) : 0; });
      touched(...box);
      return land;
    },

    /**
     * Places on the land, for trees, stones, grass: scattered by a seed, kept to the heights and the steepness you say.
     *   count = 1000     how many to try for (fewer come back where the land does not suit)
     *   seed = 1         the same seed, the same places
     *   area             { min: [x, z], max: [x, z] }: only here (default: all of the land)
     *   height: [lo, hi], slope: [lo, hi]      only where the ground is this high and this steep (degrees)
     *   spacing = 0      no two nearer than this
     *   scale = [0.8, 1.25]   each one's size, between these (a number: all the same)
     *   align = 0        0: they stand upright; 1: they lean with the ground
     *   turn = true      each turned its own way round its upright
     *   sink = 0         how far into the ground their foot goes
     *   where            (x, z, height, slope) → false to leave a place out (a road, a lake)
     * → { count, positions: Float32Array (x, y, z …), matrices: Float32Array (16 a place), geometry(shape) }
     *   geometry(shape)  one mesh for all of them: shape is a list of triangle corners (box(), cone() …) or
     *                    { position, normal, index, … }; draw it with <Mesh geometry={ … }> or new Node(geometry, material)
     */
    scatter({ count = 1000, seed = 1, area = null, height: hs = null, slope: ss = null, spacing = 0, scale: sc = [0.8, 1.25], align = 0, turn = true, sink = 0, where = null } = {}) {
      let s = (Math.floor(seed) ^ 0x9e3779b9) >>> 0;
      const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const ax0 = area ? area.min[0] : x0, az0 = area ? area.min[1] : z0, ax1 = area ? area.max[0] : -x0, az1 = area ? area.max[1] : -z0;
      const s0 = Array.isArray(sc) ? sc[0] : sc, s1 = Array.isArray(sc) ? sc[1] : sc;
      const cells = spacing > 0 ? new Map() : null, key = (x, z) => Math.floor(x / spacing) + ',' + Math.floor(z / spacing);
      const pos = [], mats = [], n = [0, 0, 0], m = mat4.create();
      for (let i = 0; i < count; i++) {
        const x = ax0 + rnd() * (ax1 - ax0), z = az0 + rnd() * (az1 - az0), size = s0 + rnd() * (s1 - s0), yaw = turn ? rnd() * Math.PI * 2 : 0;
        if (!land.inside(x, z)) continue;
        const y = land.heightAt(x, z);
        if (hs && (y < hs[0] || y > hs[1])) continue;
        land.normalAt(x, z, n);
        const tilt = Math.acos(clamp(n[1], -1, 1)) * 180 / Math.PI;
        if (ss && (tilt < ss[0] || tilt > ss[1])) continue;
        if (where && where(x, z, y, tilt) === false) continue;
        if (cells) {
          let near = false;
          const gx = Math.floor(x / spacing), gz = Math.floor(z / spacing);
          for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1 && !near; dx++) { const list = cells.get((gx + dx) + ',' + (gz + dz)); if (list) for (let k = 0; k < list.length; k += 2) if (Math.hypot(list[k] - x, list[k + 1] - z) < spacing) { near = true; break; } }
          if (near) continue;
          const k = key(x, z), list = cells.get(k); if (list) list.push(x, z); else cells.set(k, [x, z]);
        }
        // its upright: straight up, or leaning towards the ground's own; then its two sides, turned
        const ux = n[0] * align, uy = 1 - align + n[1] * align, uz = n[2] * align, ul = Math.hypot(ux, uy, uz) || 1, up = [ux / ul, uy / ul, uz / ul];
        let fx = Math.cos(yaw), fz = Math.sin(yaw), fy = -(up[0] * fx + up[2] * fz) / (up[1] || 1);
        const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
        const rx = fy * up[2] - fz * up[1], ry = fz * up[0] - fx * up[2], rz = fx * up[1] - fy * up[0];      // forward × up: a right-handed frame, so that faces keep their side
        m[0] = fx * size; m[1] = fy * size; m[2] = fz * size; m[3] = 0;
        m[4] = up[0] * size; m[5] = up[1] * size; m[6] = up[2] * size; m[7] = 0;
        m[8] = rx * size; m[9] = ry * size; m[10] = rz * size; m[11] = 0;
        m[12] = x - up[0] * sink; m[13] = y - up[1] * sink; m[14] = z - up[2] * sink; m[15] = 1;
        pos.push(x, y, z); for (let k = 0; k < 16; k++) mats.push(m[k]);
      }
      const positions = new Float32Array(pos), matrices = new Float32Array(mats), placed = pos.length / 3;
      return {
        count: placed, positions, matrices,
        geometry(shape) {
          const flat = Array.isArray(shape) || ArrayBuffer.isView(shape), p = flat ? shape : shape.position;
          let r = 0;
          for (let i = 0; i < p.length; i += 3) r = Math.max(r, Math.hypot(p[i], p[i + 1], p[i + 2]));
          const attributes = { position: { data: p }, instanceMatrix: { data: matrices, size: 16, instanced: true } };
          if (flat) attributes.normal = { data: flatNormals(p) };
          else for (const [k, v] of Object.entries(shape)) if (k !== 'position' && k !== 'index' && v) attributes[k] = v.data ? v : { data: v, size: k === 'uv' ? 2 : 3 };
          const g = new Geometry({ attributes, index: flat ? null : shape.index ?? null, instances: placed });
          // all of them as one ball, so that the whole wood is left out when none of it is in the picture
          let cx = 0, cy = 0, cz = 0, far = 0;
          for (let i = 0; i < pos.length; i += 3) { cx += pos[i]; cy += pos[i + 1]; cz += pos[i + 2]; }
          if (placed) { cx /= placed; cy /= placed; cz /= placed; }
          for (let i = 0; i < pos.length; i += 3) far = Math.max(far, Math.hypot(pos[i] - cx, pos[i + 1] - cy, pos[i + 2] - cz));
          g.bounds = { center: [cx, cy, cz], radius: far + r * Math.max(s0, s1), given: true };
          return g;
        },
      };
    },
    /**
     * The land as plain triangles, at a level (0 the finest; 2: every fourth sample): { positions, index, indices }
     * (the last two are the same list under both names). For a mesh to walk on (navMesh(land.mesh())), for physics
     * (world.body({ shape: 'mesh', ...land.mesh(1) })), for a map in a corner.
     */
    mesh(level = 2) {
      const s = 1 << Math.max(0, Math.floor(level)), xs = steps(0, cols - 1, s), zs = steps(0, rws - 1, s), nx = xs.length, nz = zs.length;
      const positions = new Float32Array(nx * nz * 3), index = new Uint32Array((nx - 1) * (nz - 1) * 6);
      let o = 0;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { positions[o++] = x0 + xs[i] * cellX; positions[o++] = H[zs[j] * cols + xs[i]]; positions[o++] = z0 + zs[j] * cellZ; }
      o = 0;
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; index[o++] = a; index[o++] = c; index[o++] = b; index[o++] = b; index[o++] = c; index[o++] = d; }
      return { positions, index, indices: index };
    },

    /** The layers of the ground, and the painted picture if there is one: change the look without making the land again. */
    paint(next, picture = splat) { layers = next; splat = picture; dress(next, picture); changed(); return land; },
    get layers() { return ground.slice(); },
    /**
     * Give the land its lights, so that it can be drawn: makes its material. <Terrain> does this. By hand:
     * land.attach(lights), then land.update(camera) before every picture (the first makes the meshes).
     * castShadow / receiveShadow as for a mesh; or bring a `material` of your own (it is handed position, normal and uv,
     * which is the place on the land: x and z).
     */
    attach(sceneLights, { castShadow = false, receiveShadow = false, material: own = null } = {}) {
      lights = sceneLights; casts = !!castShadow; looks.receiveShadow = !!receiveShadow;
      if (own) { mat = own; ownMat = false; } else { mat = material(); ownMat = true; }
      for (const c of chunks) { c.node.material = mat; c.node.layers = casts ? 3 : 1; }
      return land;
    },
    get material() { return mat; },
    /**
     * Choose each chunk's level by how far the eye is, and make again what the brushes changed. Give the camera
     * (or its place, in the scene's space); none: every chunk stays at the level it has (the finest, if it has none yet).
     * → true when something changed (the picture should be drawn again)
     */
    update(camera) {
      let moved = false;
      if (dirty.size) {
        for (const c of dirty) {
          span(c);
          if (c.level < 0) continue;                                                // not drawn yet: it will be made as it is now
          const level = c.level;
          stats.levels[level]--; stats.triangles -= c.node.geometry.count / 3;
          for (let l = 0; l < levels; l++) { c.made[l]?.dispose(); c.made[l] = null; }
          c.level = -1; c.node.geometry = null;
          show(c, level);
        }
        dirty.clear(); moved = true;
      }
      const eye = camera ? (camera.position ? toLocal(camera.position, mat4.invert(mat4.create(), root.world)) : toLocal(camera, mat4.invert(mat4.create(), root.world))) : null;
      for (const c of chunks) {
        let level = c.level < 0 ? 0 : c.level;
        if (eye && levels > 1) {
          // how far the eye is from the chunk's box
          const bx0 = x0 + c.c0 * cellX, bx1 = x0 + c.c1 * cellX, bz0 = z0 + c.r0 * cellZ, bz1 = z0 + c.r1 * cellZ;
          const dx = Math.max(bx0 - eye[0], 0, eye[0] - bx1), dy = Math.max(c.lo - eye[1], 0, eye[1] - c.hi), dz = Math.max(bz0 - eye[2], 0, eye[2] - bz1), dist = Math.hypot(dx, dy, dz);
          let want = 0, edgeAt = firstAt;
          while (want < levels - 1 && dist >= edgeAt) { want++; edgeAt *= ratio; }
          // a chunk at a boundary stays as it is until the eye is clearly past it: no flicker between two levels
          if (c.level >= 0 && want !== c.level) { const line = firstAt * ratio ** (Math.min(want, c.level)); if (Math.abs(dist - line) < line * 0.08) want = c.level; }
          level = want;
        }
        if (level !== c.level) { show(c, level); moved = true; }
      }
      return moved;
    },
    /** Hear of every change to the heights or the look (after it happened). Returns the way to stop. */
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    dispose() {
      for (const c of chunks) for (const g of c.made) g?.dispose();
      white?.dispose(); listeners.clear(); root.children.length = 0;
    },
  };
  return land;
}

// a normal for each corner of a list of triangles: its own triangle's (stones and trunks look cut, not blown up)
function flatNormals(p) {
  const out = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    for (let k = 0; k < 9; k += 3) { out[i + k] = x; out[i + k + 1] = y; out[i + k + 2] = z; }
  }
  return out;
}

/**
 * <Terrain terrain={ land } castShadow receiveShadow on:click={ plant(e.point) } />
 *
 * terrain: from createTerrain() (or give heights, size, height, layers … and one is made). Each chunk is
 * drawn at the level its distance from the eye asks for, before every picture.
 * Pointer events carry e.point (where on the ground), e.normal, and e.height, e.slope (degrees) there.
 * Everything a <Group> takes (position, rotation, scale, visible, name, ref) works here too.
 */
export function Terrain(props = {}) {
  return _component(() => {
    const given = read(props.terrain);
    const land = given ?? createTerrain({ heights: read(props.heights), columns: read(props.columns), rows: read(props.rows), size: read(props.size) ?? 256, height: read(props.height) ?? 1, offset: read(props.offset) ?? 0, chunk: read(props.chunk) ?? 32, lod: read(props.lod) ?? true, layers: read(props.layers) ?? null, splat: read(props.splat) ?? null, roughness: read(props.roughness) ?? 1, metalness: read(props.metalness) ?? 0 });
    const mine = { ...props };
    for (const k of ['terrain', 'heights', 'columns', 'rows', 'size', 'height', 'offset', 'chunk', 'lod', 'layers', 'splat']) delete mine[k];
    for (const k of Object.keys(props)) {
      const fn = EVENT.test(k) && callback(props[k]);
      if (fn) mine[k] = (e) => {
        if (e.point) { const p = mat4.transformPoint([0, 0, 0], mat4.invert(mat4.create(), land.node.world), e.point); e.height = land.heightAt(p[0], p[2]); e.slope = land.slopeAt(p[0], p[2]); }
        fn(e);
      };
    }
    const el = node3d('terrain', land.node, mine);
    let stop = null, stopHearing = null, first = true;
    // the look may change while the land stays: layers={ … } and splat={ … } that are state
    if (!given) bind(el, () => [read(props.layers), read(props.splat)], ([l, p]) => { if (first) { first = false; return; } land.paint(l ?? null, p ?? null); }, 'the ground\'s layers');
    el.__glonAttach = (ctx) => {
      land.attach(ctx.lights, { castShadow: !!read(props.castShadow), receiveShadow: !!read(props.receiveShadow), material: read(props.material) ?? null });
      land.node.updateWorld(land.node.parent ? land.node.parent.world : null);
      land.update(ctx.camera);
      stop?.(); stop = ctx.beforeRender(() => { land.update(ctx.camera); });
      stopHearing?.(); stopHearing = land.onChange(() => ctx.invalidate(el, 'the land changed'));
    };
    onDispose(() => { stop?.(); stopHearing?.(); if (!given) land.dispose(); });
    return el;
  }, 'Terrain');
}
