// @clarity-js/gl — Gaussian splats: a captured scene drawn as soft, flat-looking blobs.
//
//   const garden = await loadSplats('/garden.ply')          // a 3D Gaussian Splatting .ply, or a .splat file
//
//   <Scene>
//     <Splats data={ garden } rotation={ [0, 0, Math.PI] } />      // captures often hang upside down: turn them
//     <Mesh geometry="sphere" position={ [0, 1, 0] } />            // meshes stand in the same space, in front of and behind splats
//   </Scene>
//
// A splat is a centre, three sizes, a turn and a colour with an opacity. Each is drawn as one
// rectangle, shaped by where its ellipsoid lands on the screen, and they are laid over one another
// from the farthest to the nearest. The order depends on where the camera stands, so it is worked
// out again (off the main thread, where the browser allows) whenever the view has changed; until
// the new order arrives the old one is drawn.
//
// What a splat keeps of the capture is its base colour: light that changes with the angle
// (the higher terms a .ply may carry) is not drawn. Splats do not cast or take shadows.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, Texture, material } from './gl.js';
import { mat4 } from './math.js';
import { node3d, bind, callback } from './components.js';

const WIDTH = 1024, SH0 = 0.28209479177387814;

/**
 * Splats from numbers. count, and for splat i:
 *   position(i) → [x, y, z]   scale(i) → [sx, sy, sz]   rotation(i) → [w, x, y, z]   color(i) → [r, g, b, a] (0…1, as written)
 * → what <Splats data> takes: { count, centers, bounds, … }
 */
export function makeSplats({ count, position, scale, rotation = () => [1, 0, 0, 0], color }) {
  const height = Math.max(1, Math.ceil(count / WIDTH)), n = WIDTH * height * 4;
  const a = new Float32Array(n), b = new Float32Array(n), c = new Float32Array(n), centers = new Float32Array(count * 3);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let i = 0; i < count; i++) {
    const p = position(i), s = scale(i), q = rotation(i), col = color(i), o = i * 4;
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1, w = q[0] / l, x = q[1] / l, y = q[2] / l, z = q[3] / l;
    // the turn as a matrix, each column stretched by one size: M = R · S, and the shape is M · Mᵀ
    const m = [
      (1 - 2 * (y * y + z * z)) * s[0], (2 * (x * y + w * z)) * s[0], (2 * (x * z - w * y)) * s[0],
      (2 * (x * y - w * z)) * s[1], (1 - 2 * (x * x + z * z)) * s[1], (2 * (y * z + w * x)) * s[1],
      (2 * (x * z + w * y)) * s[2], (2 * (y * z - w * x)) * s[2], (1 - 2 * (x * x + y * y)) * s[2],
    ];
    const cov = (r, k) => m[r] * m[k] + m[3 + r] * m[3 + k] + m[6 + r] * m[6 + k];
    centers[i * 3] = p[0]; centers[i * 3 + 1] = p[1]; centers[i * 3 + 2] = p[2];
    a[o] = p[0]; a[o + 1] = p[1]; a[o + 2] = p[2]; a[o + 3] = cov(2, 2);
    b[o] = cov(0, 0); b[o + 1] = cov(0, 1); b[o + 2] = cov(0, 2); b[o + 3] = cov(1, 1);
    c[o] = cov(1, 2); c[o + 1] = byte(col[0]) + byte(col[1]) * 256; c[o + 2] = byte(col[2]) + byte(col[3] ?? 1) * 256;
    for (let k = 0; k < 3; k++) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k]; }
  }
  return { count, centers, bounds: count ? { min, max } : { min: [0, 0, 0], max: [0, 0, 0] }, _width: WIDTH, _height: height, _a: a, _b: b, _c: c };
}

/**
 * A file of splats → what <Splats data> takes. Two kinds are read:
 *   .ply    as 3D Gaussian Splatting writes it (binary, little-endian: x y z, f_dc_0…2, opacity, scale_0…2, rot_0…3)
 *   .splat  32 bytes a splat: position, sizes, colour, turn
 * max: read at most this many (the first ones in the file).
 */
export function parseSplats(bytes, { max = Infinity } = {}) {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), view = new DataView(u.buffer, u.byteOffset, u.byteLength);
  if (u[0] === 0x70 && u[1] === 0x6c && u[2] === 0x79) {                // "ply"
    let end = -1;
    for (let i = 0; i < Math.min(u.length - 10, 65536); i++) if (u[i] === 0x65 && String.fromCharCode(...u.subarray(i, i + 11)) === 'end_header\n') { end = i + 11; break; }
    if (end < 0) throw new Error('[clarity-gl] this .ply file has no header');
    const head = String.fromCharCode(...u.subarray(0, end));
    if (!/format binary_little_endian/.test(head)) throw new Error('[clarity-gl] only binary little-endian .ply files are read');
    const count = Math.min(max, +(/element vertex (\d+)/.exec(head) || [])[1] || 0), SIZE = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 };
    const at = {}; let stride = 0;
    for (const line of head.split('\n')) {
      const m = /^property (\w+) (\w+)/.exec(line.trim());
      if (!m) continue;
      at[m[2]] = [stride, m[1]]; stride += SIZE[m[1]] ?? 4;
    }
    for (const need of ['x', 'y', 'z', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3', 'opacity', 'f_dc_0', 'f_dc_1', 'f_dc_2']) if (!at[need]) throw new Error(`[clarity-gl] this .ply file is not a set of Gaussian splats: it has no "${need}"`);
    const f = (i, name) => { const [off, type] = at[name], p = end + i * stride + off; return type === 'double' || type === 'float64' ? view.getFloat64(p, true) : view.getFloat32(p, true); };
    return makeSplats({
      count,
      position: (i) => [f(i, 'x'), f(i, 'y'), f(i, 'z')],
      scale: (i) => [Math.exp(f(i, 'scale_0')), Math.exp(f(i, 'scale_1')), Math.exp(f(i, 'scale_2'))],
      rotation: (i) => [f(i, 'rot_0'), f(i, 'rot_1'), f(i, 'rot_2'), f(i, 'rot_3')],
      color: (i) => [0.5 + SH0 * f(i, 'f_dc_0'), 0.5 + SH0 * f(i, 'f_dc_1'), 0.5 + SH0 * f(i, 'f_dc_2'), 1 / (1 + Math.exp(-f(i, 'opacity')))],
    });
  }
  if (u.length < 32 || u.length % 32) throw new Error('[clarity-gl] not a file of splats: neither a .ply nor a .splat (32 bytes a splat)');
  return makeSplats({
    count: Math.min(max, u.length / 32),
    position: (i) => [view.getFloat32(i * 32, true), view.getFloat32(i * 32 + 4, true), view.getFloat32(i * 32 + 8, true)],
    scale: (i) => [view.getFloat32(i * 32 + 12, true), view.getFloat32(i * 32 + 16, true), view.getFloat32(i * 32 + 20, true)],
    color: (i) => [u[i * 32 + 24] / 255, u[i * 32 + 25] / 255, u[i * 32 + 26] / 255, u[i * 32 + 27] / 255],
    rotation: (i) => [(u[i * 32 + 28] - 128) / 128, (u[i * 32 + 29] - 128) / 128, (u[i * 32 + 30] - 128) / 128, (u[i * 32 + 31] - 128) / 128],
  });
}
/** Fetch a .ply or .splat file and read it. */
export async function loadSplats(url, options) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`[clarity-gl] ${url}: ${res.status}`);
  return parseSplats(await res.arrayBuffer(), options);
}

/**
 * The order to draw splats in, farthest first, for a view. `row` is the row of the model-view
 * matrix that gives depth: [m2, m6, m10]. → order (indices into the splats), written into `out`.
 * (Kept free of everything outside itself: it is also run in a worker, from its own text.)
 */
export function sortSplats(centers, count, row, out) {
  out = out || new Uint32Array(count);
  if (!count) return out;
  const depth = new Float32Array(count);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < count; i++) { const d = row[0] * centers[i * 3] + row[1] * centers[i * 3 + 1] + row[2] * centers[i * 3 + 2]; depth[i] = d; if (d < lo) lo = d; if (d > hi) hi = d; }
  const B = 65536, k = hi > lo ? (B - 1) / (hi - lo) : 0, counts = new Uint32Array(B + 1);
  for (let i = 0; i < count; i++) counts[((depth[i] - lo) * k | 0) + 1]++;
  for (let i = 1; i <= B; i++) counts[i] += counts[i - 1];
  for (let i = 0; i < count; i++) out[counts[(depth[i] - lo) * k | 0]++] = i;      // what is deepest into the screen (most negative) comes first
  return out;
}

const VERT = /* glsl */`
in vec2 position; in float splatIndex;
uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tC;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec2 uViewport; uniform float uSize;
out vec4 vColor; out vec2 vP;
void main() {
  int i = int(splatIndex + 0.5); ivec2 at = ivec2(i % ${WIDTH}, i / ${WIDTH});
  vec4 a = texelFetch(tA, at, 0), b = texelFetch(tB, at, 0), c = texelFetch(tC, at, 0);
  mat4 mv = viewMatrix * modelMatrix;
  vec4 eye = mv * vec4(a.xyz, 1.0), clip = projectionMatrix * eye;
  float edge = 1.3 * clip.w;
  if (clip.w <= 0.0 || clip.z < -clip.w || abs(clip.x) > edge || abs(clip.y) > edge) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  // the ellipsoid in the camera's space, then flattened onto the screen (in pixels)
  mat3 shape = mat3(b.x, b.y, b.z, b.y, b.w, c.x, b.z, c.x, a.w), w = mat3(mv);
  vec2 focal = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * uViewport * 0.5;
  float z = -eye.z;
  mat3 j = mat3(focal.x / z, 0.0, 0.0, 0.0, focal.y / z, 0.0, focal.x * eye.x / (z * z), focal.y * eye.y / (z * z), 0.0);
  mat3 t = j * w, seen = t * shape * transpose(t);
  float xx = seen[0][0] + 0.3, xy = seen[0][1], yy = seen[1][1] + 0.3;
  float mid = 0.5 * (xx + yy), spread = length(vec2(0.5 * (xx - yy), xy));
  float big = mid + spread, small = max(mid - spread, 0.1);
  vec2 dir = spread < 1e-6 ? vec2(1.0, 0.0) : normalize(vec2(xy, big - xx));
  vec2 major = min(sqrt(2.0 * big), 1024.0) * dir, minor = min(sqrt(2.0 * small), 1024.0) * vec2(dir.y, -dir.x);
  float g = floor(c.y / 256.0), al = floor(c.z / 256.0);
  vColor = vec4(c.y - g * 256.0, g, c.z - al * 256.0, al) / 255.0;
  vP = position;
  vec2 centre = clip.xy / clip.w;
  gl_Position = vec4(centre + (position.x * major + position.y * minor) * uSize * 2.0 / uViewport, clip.z / clip.w, 1.0);
}`;
const FRAG = /* glsl */`
in vec4 vColor; in vec2 vP; out vec4 o;
uniform float uScreen; uniform float uOpacity;
void main() {
  float d = -dot(vP, vP);
  if (d < -4.0) discard;
  float a = exp(d) * vColor.a * uOpacity;
  vec3 c = vColor.rgb;
  if (uScreen < 0.5) c = pow(c, vec3(2.2));            // a lens wants linear light; straight to the screen the colours go as captured
  o = vec4(c, a);
}`;

/**
 * <Splats data={ garden } position rotation scale opacity={ 1 } size={ 1 } />
 *
 * data: from loadSplats(), parseSplats() or makeSplats(); may be state (a scene that loads later).
 * opacity fades all of them; size makes every splat larger or smaller on the screen.
 * Everything a <Group> takes works here too. onSort={ (ms) => … } hears how long each ordering took.
 */
export function Splats(props = {}) {
  return _component(() => {
    const quad = new Float32Array([-2, -2, 2, -2, 2, 2, -2, -2, 2, 2, -2, 2]);
    const geo = new Geometry({ attributes: { position: { data: quad, size: 2 }, splatIndex: { data: new Float32Array(1), size: 1, instanced: true, dynamic: true } }, instances: 0 });
    const mesh = new Node(geo, null);
    mesh.order = 3; mesh.pickable = false;
    const el = node3d('splats', mesh, props);
    const u = { tA: { value: null }, tB: { value: null }, tC: { value: null }, uOpacity: { value: 1 }, uSize: { value: 1 }, uScreen: { value: 1 }, uViewport: () => [1, 1] };
    let data = null, tex = [], ctx = null, worker = null, busy = false, again = false, started = 0;
    const sorted = [NaN, NaN, NaN], row = [0, 0, 0], mv = mat4.create();
    const take = (order) => {
      if (!data || order.length !== data.count) return;
      const idx = geo.attributes.splatIndex.data;
      for (let i = 0; i < order.length; i++) idx[i] = order[i];
      geo.touch('splatIndex');
      callback(props.onSort)?.(performance.now() - started);
      ctx?.invalidate('splats');
    };
    const sort = () => {
      if (!data || !data.count) return;
      if (busy) { again = true; return; }
      started = performance.now();
      if (worker) { busy = true; worker.postMessage({ row: row.slice() }); }
      else take(sortSplats(data.centers, data.count, row));
    };
    // asked for every time the splats are drawn: the moment to see whether the view has changed since they were put in order
    const look = () => {
      if (!ctx || !data) return;
      mat4.multiply(mv, ctx.camera.view, mesh.world);
      row[0] = mv[2]; row[1] = mv[6]; row[2] = mv[10];
      if (Math.abs(row[0] - sorted[0]) + Math.abs(row[1] - sorted[1]) + Math.abs(row[2] - sorted[2]) > 0.01 || Number.isNaN(sorted[0])) { sorted[0] = row[0]; sorted[1] = row[1]; sorted[2] = row[2]; sort(); }
    };
    u.uViewport = () => { look(); return [ctx ? ctx.canvas.width : 1, ctx ? ctx.canvas.height : 1]; };
    const show = (next) => {
      for (const t of tex) t.dispose();
      tex = []; data = next || null; sorted[0] = NaN;
      worker?.terminate(); worker = null; busy = false;
      if (!data) { geo.instances = 0; u.tA.value = u.tB.value = u.tC.value = null; return; }
      const make = (d) => { const t = new Texture({ width: data._width, height: data._height, data: d, format: 'rgba32f', filter: 'nearest' }); tex.push(t); return t; };
      u.tA.value = make(data._a); u.tB.value = make(data._b); u.tC.value = make(data._c);
      const idx = new Float32Array(Math.max(1, data.count));
      for (let i = 0; i < data.count; i++) idx[i] = i;
      geo.attributes.splatIndex.data = idx; geo.touch('splatIndex'); geo.instances = data.count;
      // a worker of its own for big sets, made from the text of sortSplats (no second file to serve)
      if (data.count > 20000 && typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        try {
          const src = `const sortSplats = ${sortSplats.toString()}; let centers = null, count = 0; onmessage = (e) => { if (e.data.centers) { centers = e.data.centers; count = e.data.count; return; } const order = sortSplats(centers, count, e.data.row); postMessage({ order }, [order.buffer]); };`;
          worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
          worker.onmessage = (e) => { busy = false; take(e.data.order); if (again) { again = false; sort(); } };
          worker.onerror = () => { worker?.terminate(); worker = null; busy = false; sort(); };
          worker.postMessage({ centers: data.centers.slice(), count: data.count });
        } catch { worker = null; }
      }
    };
    bind(el, props.data, (v) => show(v));
    bind(el, props.opacity, (v) => { u.uOpacity.value = Number(v ?? 1); });
    bind(el, props.size, (v) => { u.uSize.value = Number(v ?? 1); });
    el.__glonAttach = (c) => {
      ctx = c; u.uScreen = c.lights.uniforms.uScreen;
      if (!mesh.material) mesh.material = material({ vertex: VERT, fragment: FRAG, uniforms: u, blend: 'alpha', depthWrite: false, cull: 'none' });
      else mesh.material.uniforms.uScreen = u.uScreen;
    };
    onDispose(() => { for (const t of tex) t.dispose(); worker?.terminate(); geo.dispose(); });
    return el;
  }, 'Splats');
}
