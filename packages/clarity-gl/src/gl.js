// @clarity-js/gl — the renderer: a thin, complete layer over WebGL2 with no dependencies.
//
//   createRenderer(canvas)        the context, its state, and everything that lives on the GPU
//   Geometry                      vertex attributes (instanced ones too) and an optional index
//   Texture                       pixels you made yourself (noise, lookup tables), uploaded when first used
//   material({ vertex, fragment })  a shader, its uniforms and how it blends
//   Node / Camera                 a small scene graph: a Node with a geometry and a material is drawn
//   Skin                          bones for a mesh: joints in the scene graph that move its corners
//   renderer.render(root, camera) draw it; renderer.target(…) to draw into a texture instead
//
// Shaders are GLSL ES 3.00, written whole: declare what you use. The renderer fills in
// modelMatrix, viewMatrix, projectionMatrix and cameraPosition when a shader declares them.
// Uniforms are { value } boxes, so one box can be shared by many materials and changed once.

import { mat4, quat } from './math.js';

const HEADER = '#version 300 es\n';
const PRECISION = 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler3D;\nprecision highp sampler2DShadow;\nprecision highp sampler2DArray;\n';
let ids = 0;

/**
 * Vertex data. attributes: { name: { data, size, instanced?, dynamic? } }; `count` is vertices (or indices).
 * mode: 'triangles' (default), 'lines' (pairs of points) or 'points' (the shader sets gl_PointSize).
 * An attribute may read another geometry's numbers on the GPU in place of its own:
 * { size, instanced, shared: [geometry, 'name'] } (what one geometry works out, another draws).
 */
export class Geometry {
  constructor({ attributes = {}, index = null, count, instances, mode = 'triangles' } = {}) {
    this.id = ++ids; this.mode = mode;
    this.attributes = {};
    // a plain list of numbers (what box() and the other shapes give) is taken as floats
    for (const [name, a] of Object.entries(attributes)) this.attributes[name] = { size: 3, instanced: false, dynamic: false, version: 1, ...a, data: Array.isArray(a.data) ? new Float32Array(a.data) : a.data };
    this.index = index ? { data: index, version: 1 } : null;
    const first = Object.values(this.attributes).find((a) => !a.instanced && a.data);
    this.count = count ?? (index ? index.length : first ? first.data.length / first.size : 0);
    /** Set to a number to draw the geometry that many times (attributes marked `instanced` advance once per copy). */
    this.instances = instances;
    this._gpu = null; this._bounds = null; this._boundsOf = 0; this._given = null;
  }
  /**
   * The box and the ball the geometry fits in, in its own space: { min, max, center, radius }. Worked
   * out from the `position` attribute, and again when that changes. Set it by hand where the shader
   * moves the corners or there are copies: `geometry.bounds = { center: [0, 2, 0], radius: 40 }` (or
   * `{ min, max }`). null: there is no telling.
   */
  get bounds() { return this._given || this._measure(); }
  /** @internal — the bounds of the corners as they are stored, whatever was set by hand (picking tries each copy against it). */
  _measure() {
    const a = this.attributes.position;
    if (!a || !a.data || a.instanced || a.size < 3) return null;
    if (this._bounds && this._boundsOf === a.version) return this._bounds;
    const d = a.data, n = a.size;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i + 2 < d.length; i += n) { const x = d[i], y = d[i + 1], z = d[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (x0 > x1) return null;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    let r = 0;
    for (let i = 0; i + 2 < d.length; i += n) { const q = (d[i] - cx) ** 2 + (d[i + 1] - cy) ** 2 + (d[i + 2] - cz) ** 2; if (q > r) r = q; }
    this._boundsOf = a.version;
    return (this._bounds = { min: [x0, y0, z0], max: [x1, y1, z1], center: [cx, cy, cz], radius: Math.sqrt(r) });
  }
  set bounds(b) {
    if (!b) { this._given = null; return; }
    const center = b.center || (b.min && b.max ? [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2] : [0, 0, 0]);
    const radius = b.radius ?? (b.min && b.max ? Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) / 2 : 0);
    this._given = { min: b.min || center.map((c) => c - radius), max: b.max || center.map((c) => c + radius), center, radius, given: true };
  }
  /** Tell the renderer that an attribute's data changed. */
  touch(name) { this.attributes[name].version++; return this; }
  dispose() { this._gpu?.free(); this._gpu = null; }
}

/**
 * A skeleton for a mesh: `joints` are Nodes in the scene, `inverse` one 4×4 matrix for each
 * (where the joint stood when the mesh was bound to it; none: the joints stand at the origin).
 * Give it to a mesh as `node.skin`; the geometry says which joints move each corner with two
 * attributes of four numbers, `skinIndex` and `skinWeight`. The renderer keeps the bones up to
 * date and hands them to any shader that declares `uniform sampler2D tBones` (lit.js: SKIN).
 */
export class Skin {
  constructor(joints, inverse = null) {
    this.joints = joints; this.inverse = inverse;
    /** One matrix a bone, in the world: where its joint is now × where it was bound. */
    this.matrices = new Float32Array(Math.max(1, joints.length) * 16);
    for (let i = 0; i < this.matrices.length; i += 16) this.matrices[i] = this.matrices[i + 5] = this.matrices[i + 10] = this.matrices[i + 15] = 1;
    this.texture = new Texture({ width: 4, height: Math.max(1, joints.length), data: this.matrices, format: 'rgba32f', filter: 'nearest' });
    this._stamp = -1;
  }
  /** Read where the joints are (their `world`, so after updateWorld) into the bones. The renderer calls this. */
  update() {
    const m = this.matrices, inv = this.inverse;
    for (let i = 0; i < this.joints.length; i++) {
      const w = this.joints[i].world, o = i * 16;
      if (!inv) { m.set(w, o); continue; }
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) m[o + c * 4 + r] = w[r] * inv[o + c * 4] + w[4 + r] * inv[o + c * 4 + 1] + w[8 + r] * inv[o + c * 4 + 2] + w[12 + r] * inv[o + c * 4 + 3];
    }
    this.texture.touch();
    return this;
  }
  dispose() { this.texture.dispose(); }
}

/**
 * A shader and how it is drawn. blend: null | 'alpha' | 'add'. cull: 'back' | 'none'.
 * feedback: { out: 'attribute' }: what the vertex shader writes to `out` is kept, for
 * feedback() to put in that attribute of another geometry (work done on the GPU and read again
 * the next frame: particles).
 */
export function material({ vertex, fragment, uniforms = {}, defines = {}, blend = null, depthTest = true, depthWrite = true, cull = 'back', polygonOffset = null, colorWrite = true, feedback = null }) {
  const m = { id: ++ids, vertex, fragment, uniforms, defines, blend, depthTest, depthWrite, cull, polygonOffset, colorWrite, feedback, _key: null };
  made?.(m);
  return m;
}
let made = null;
/** @internal — hot.js hears of every material made (development: shaders swapped while the page runs). */
export function _onMaterial(fn) { made = fn; }

/**
 * Pixels for shaders to sample: put one in a uniform box. format: 'rgba8' (numbers as they are) |
 * 'srgb8' (colours as written, e.g. a canvas you drew: the shader gets them as linear light) |
 * 'rgba16f' | 'rgba32f' (floats: tables a vertex shader reads, with filter 'nearest') | 'r8' | 'rg8';
 * filter: 'linear' | 'nearest'; wrap: 'clamp' | 'repeat'; mipmap: smaller copies for when it is
 * seen from far away. Give `depth` for bytes in three dimensions (noise for fog and smoke, a volume).
 * A picture the build packed for the GPU ('bc1' | 'bc3' | 'etc2' | 'etc2a' | 'astc4' | 'bc7', with srgb for colours) has
 * `data` as a list: the picture and its smaller copies (loadTexture() makes these for you).
 * It reaches the GPU the first time a shader uses it; after changing `data`, call touch().
 */
export class Texture {
  constructor({ width, height = width, depth = 0, data, format = depth ? 'r8' : 'rgba8', filter = 'linear', wrap = depth ? 'repeat' : 'clamp', mipmap = false, srgb = false, anisotropy = 1 }) {
    this.width = width; this.height = height; this.depth = depth; this.data = data;
    this.format = format; this.filter = filter; this.wrap = wrap; this.mipmap = mipmap; this.srgb = srgb;
    /** How many looks along a slope, for a picture seen at a low angle (a road, a floor): 1 (none) … 16. It needs mipmap. */
    this.anisotropy = anisotropy;
    this.version = 1; this._gpu = null;
  }
  touch() { this.version++; return this; }
  dispose() { this._gpu?.dispose(); this._gpu = null; }
}

/** Something with a place in the world. rotation is heading-pitch-roll (applied y, then x, then z), in radians. */
export class Node {
  /** Give it a geometry and a material and it is drawn; without them it only holds its children together. */
  constructor(geometry = null, mat = null) {
    this.geometry = geometry; this.material = mat;
    /** Within solid things, and within blended things, lower `order` draws first. */
    this.order = 0;
    /** A bit mask: a render call draws the nodes that share a bit with its own mask. */
    this.layers = 1;
    this.position = [0, 0, 0]; this.rotation = [0, 0, 0]; this.scale = [1, 1, 1];
    /** Give it a quaternion [x, y, z, w] and it turns by that instead of by `rotation` (see quat.look, quat.slerp). */
    this.quaternion = null;
    this.children = []; this.parent = null; this.visible = true;
    /**
     * Whether the mesh is left out of a picture it cannot be in. Not set: it is, where the renderer can
     * trust the geometry's bounds (see Camera.sees). true: always tested. false: always drawn.
     */
    this.cull = undefined;
    /** Where this mesh can be, in its own space: { center, radius }. Not set: the geometry's bounds. */
    this.bounds = null;
    /** A Skin, when the geometry is moved by bones. */
    this.skin = null;
    this.world = mat4.create(); this._local = mat4.create(); this._q = quat.create();
  }
  add(...nodes) { for (const n of nodes) { n.parent?.remove(n); n.parent = this; this.children.push(n); } return this; }
  remove(n) { const i = this.children.indexOf(n); if (i >= 0) { this.children.splice(i, 1); n.parent = null; } return this; }
  updateWorld(parent) {
    mat4.compose(this._local, this.position, this.quaternion || quat.fromEulerYXZ(this._q, this.rotation[0], this.rotation[1], this.rotation[2]), this.scale);
    if (parent) mat4.multiply(this.world, parent, this._local); else this.world.set(this._local);
    for (const c of this.children) c.updateWorld(this.world);
  }
}

/** An eye. perspective() or ortho(), then place() it; the matrices follow. */
export class Camera {
  constructor() { this.projection = mat4.create(); this.world = mat4.create(); this.view = mat4.create(); this.viewProjection = mat4.create(); this.inverseProjection = mat4.create(); this.position = [0, 0, 5]; this.fov = 50; this.aspect = 1; this.near = 0.1; this.far = 1000; this.isOrtho = false; }
  /** fov: vertical field of view, degrees. */
  perspective(fov = this.fov, aspect = this.aspect, near = this.near, far = this.far) {
    this.fov = fov; this.aspect = aspect; this.near = near; this.far = far; this.isOrtho = false;
    mat4.perspective(this.projection, fov * Math.PI / 180, aspect, near, far);
    this._made = [0, fov, aspect, near, far, this.projection[10], this.projection[14]];
    return this._sync();
  }
  ortho(left, right, bottom, top, near, far) { this.isOrtho = true; this.near = near; this.far = far; mat4.ortho(this.projection, left, right, bottom, top, near, far); this._made = [1, left, right, bottom, top, near, far, this.projection[10], this.projection[14]]; return this._sync(); }
  /**
   * The projection for a picture whose depth is reversed (1.11): the near plane at depth 1 and the far one at
   * 0, clip-space depth 0 … 1. Worked out from the numbers the lens was made with, in double precision (a far
   * plane at Infinity is allowed); a projection set by hand is turned over as it is.
   */
  get reversedProjection() {
    const p = this.projection, r = this._revM ??= mat4.create(), m = this._made;
    r.set(p);                                          // x, y and w as the projection is now (an upscaler moves it aside a little each frame)
    if (m && p[10] === m[m.length - 2] && p[14] === m[m.length - 1]) {      // still the lens it was made as: the depth row from its numbers
      const n = m[0] ? m[5] : m[3], f = m[0] ? m[6] : m[4];
      r[2] = 0; r[6] = 0;
      if (m[0]) { r[10] = 1 / (f - n); r[14] = f / (f - n); }
      else { r[10] = f === Infinity ? 0 : n / (f - n); r[14] = f === Infinity ? n : f * n / (f - n); }
    } else for (let c = 0; c < 4; c++) r[c * 4 + 2] = (p[c * 4 + 3] - p[c * 4 + 2]) / 2;      // set by hand: depth 1 − d, the z row becomes (w row − z row) / 2
    return r;
  }
  /** Stand at `eye` and look at `target`. */
  place(eye, target, up) { this.position[0] = eye[0]; this.position[1] = eye[1]; this.position[2] = eye[2]; mat4.lookAt(this.world, eye, target, up); return this._sync(); }
  /** Move without turning. */
  shift(dx, dy, dz) { this.position[0] += dx; this.position[1] += dy; this.position[2] += dz; this.world[12] += dx; this.world[13] += dy; this.world[14] += dz; return this._sync(); }
  _sync() { mat4.invert(this.view, this.world); mat4.multiply(this.viewProjection, this.projection, this.view); mat4.invert(this.inverseProjection, this.projection); this._planes = null; return this; }
  /**
   * Whether any of a mesh can be in this camera's picture: its bounds (a ball) against the six sides of
   * the view. A mesh that says `cull = false`, or whose bounds nobody knows, is always seen. Unless it
   * says `cull = true`, a mesh is only tested where its bounds can be trusted: they were given by hand,
   * or it is drawn by one of the package's materials with no bones and no copies. Your own vertex shader
   * may move corners anywhere, so such a mesh is tested once you say where it can be (`geometry.bounds`
   * or `node.bounds`).
   */
  sees(mesh) {
    if (mesh.cull === false) return true;
    const geo = mesh.geometry, b = mesh.bounds || (geo && geo.bounds);
    if (!b) return true;
    if (mesh.cull !== true && !mesh.bounds && !b.given && !(mesh.material && mesh.material.still && !mesh.skin && !geo.instances)) return true;
    let f = this._planes;
    if (!f) {                                          // the six sides, from the rows of the matrix that takes the world to the screen
      f = this._planes = new Float32Array(24);
      const m = this.viewProjection;
      for (let i = 0; i < 6; i++) {
        const k = i >> 1, sign = i & 1 ? -1 : 1;
        const x = m[3] + sign * m[k], y = m[7] + sign * m[4 + k], z = m[11] + sign * m[8 + k], w = m[15] + sign * m[12 + k], l = Math.hypot(x, y, z) || 1;
        f[i * 4] = x / l; f[i * 4 + 1] = y / l; f[i * 4 + 2] = z / l; f[i * 4 + 3] = w / l;
      }
    }
    const w = mesh.world, c = b.center;
    const x = w[0] * c[0] + w[4] * c[1] + w[8] * c[2] + w[12], y = w[1] * c[0] + w[5] * c[1] + w[9] * c[2] + w[13], z = w[2] * c[0] + w[6] * c[1] + w[10] * c[2] + w[14];
    const r = b.radius * Math.sqrt(Math.max(w[0] * w[0] + w[1] * w[1] + w[2] * w[2], w[4] * w[4] + w[5] * w[5] + w[6] * w[6], w[8] * w[8] + w[9] * w[9] + w[10] * w[10]));
    for (let i = 0; i < 24; i += 4) if (f[i] * x + f[i + 1] * y + f[i + 2] * z + f[i + 3] < -r) return false;
    return true;
  }
  /** A point in the world → where it lands on the screen (−1 … 1), written into `out`. */
  project(point, out = [0, 0, 0]) { return mat4.transformPoint(out, this.viewProjection, point); }
  /** A point on the screen (−1 … 1) → the ray through it: where it starts (on the near plane) and which way it goes. */
  ray(x, y, origin = [0, 0, 0], direction = [0, 0, 0]) {
    const inv = mat4.invert(scratch, this.viewProjection), a = mat4.transformPoint(pA, inv, [x, y, -1]), b = mat4.transformPoint(pB, inv, [x, y, 0]);      // not the far plane: it may be at infinity
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1;
    origin[0] = a[0]; origin[1] = a[1]; origin[2] = a[2]; direction[0] = dx / l; direction[1] = dy / l; direction[2] = dz / l;
    return { origin, direction };
  }
  /** A point on the screen (−1 … 1) → the spot on the plane y = height under it, or null if the ray never gets there. */
  toGround(x, y, height = 0, out = [0, 0, 0]) {
    const inv = mat4.invert(scratch, this.viewProjection), a = mat4.transformPoint(pA, inv, [x, y, -1]), b = mat4.transformPoint(pB, inv, [x, y, 0]);
    const dy = b[1] - a[1];
    if (Math.abs(dy) < 1e-9) return null;
    const t = (height - a[1]) / dy;
    if (t < 0) return null;
    out[0] = a[0] + (b[0] - a[0]) * t; out[1] = height; out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }
}
const scratch = mat4.create(), pA = [0, 0, 0], pB = [0, 0, 0];

// pictures that stay packed on the GPU are handed over by pack.js, so a page with none does not carry the code
let packer = null;
/** @internal — pack.js gives the renderer what it needs to take a packed picture. */
export function _packed(p) { packer = p; }
const FORMATS = (gl) => ({
  rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], srgb8: [gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE], rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT],
  rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT], r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE], rg8: [gl.RG8, gl.RG, gl.UNSIGNED_BYTE],
  r32f: [gl.R32F, gl.RED, gl.FLOAT], rg32f: [gl.RG32F, gl.RG, gl.FLOAT], rgb32f: [gl.RGB32F, gl.RGB, gl.FLOAT],
  depth: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT], depth32f: [gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT],
});

export function createRenderer(canvas, { alpha = false, antialias = false, preserveDrawingBuffer = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha, antialias, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer, powerPreference: 'high-performance' });
  if (!gl) throw new Error('[clarity-gl] WebGL2 is not available');
  const fmt = FORMATS(gl), bad = (f) => { throw new Error(`[clarity-gl] '${f}' is not a texture format this renderer takes (a packed picture is loaded with loadTexture())`); };
  const programs = new Map();
  const stats = { calls: 0, triangles: 0, programs: 0, frames: 0, restored: 0, culled: 0 };
  let current = null, onto = null, viewW = canvas.width, viewH = canvas.height, bound = null, lost = false, floatTargets = false, gen = 0, clipControl = null;
  const alive = new Set(), whenRestored = new Set();
  // what a fresh context needs before anything is drawn (extensions are per context: ask again)
  const setup = () => { floatTargets = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); clipControl = gl.getExtension('EXT_clip_control'); if (clipControl && typeof clipControl.clipControlEXT !== 'function') clipControl = null; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); };
  setup();
  // The browser may take the context away (a sleeping tab, a driver reset, too many contexts) and
  // give it back later. Everything on the GPU is gone then; everything described in JS is still
  // here. Programs and geometry are made again as they are next drawn; textures and targets are
  // remade now, in the order they were first made (so a target finds its textures). What a
  // target held (a picture that was fed back into itself) starts again from nothing.
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => {
    setup(); gen++; programs.clear(); stats.programs = 0; stats.restored++; bound = null; current = null;
    for (const k in state) state[k] = undefined;
    for (const r of alive) r._make();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, viewW, viewH);
    lost = false;
    for (const f of whenRestored) { try { f(); } catch (e) { console.error('[clarity-gl] onRestore:', e); } }
  });

  // ── programs ───────────────────────────────────────────────────────────────
  function compile(type, source, label, mat) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s) || '';
      const line = +(log.match(/ERROR: \d+:(\d+)/) || [])[1], lines = source.split('\n');
      const near = line ? lines.slice(Math.max(0, line - 3), line + 2).map((l, i) => `${Math.max(1, line - 2) + i}: ${l}`).join('\n') : '';
      gl.deleteShader(s);
      // `shader` is for tools (clarity gpu-check): which stage of which material, what the compiler said, and the text it was given
      throw Object.assign(new Error(`[clarity-gl] ${label} shader did not compile\n${log}\n${near}`), { shader: { backend: 'webgl2', stage: label, log, line, source, material: mat } });
    }
    return s;
  }
  function program(mat) {
    if (!mat._key) mat._key = Object.entries(mat.defines).map(([k, v]) => `#define ${k} ${v}\n`).join('') + '\u0000' + mat.vertex + '\u0000' + mat.fragment + (mat.feedback ? '\u0000' + Object.keys(mat.feedback).join() : '');
    let p = programs.get(mat._key);
    if (p) return p;
    const defs = Object.entries(mat.defines).map(([k, v]) => `#define ${k} ${v}\n`).join('');
    const vs = compile(gl.VERTEX_SHADER, HEADER + defs + PRECISION + mat.vertex, 'vertex', mat), fs = compile(gl.FRAGMENT_SHADER, HEADER + defs + PRECISION + mat.fragment, 'fragment', mat);
    const handle = gl.createProgram();
    gl.attachShader(handle, vs); gl.attachShader(handle, fs);
    if (mat.feedback) gl.transformFeedbackVaryings(handle, Object.keys(mat.feedback), gl.SEPARATE_ATTRIBS);
    gl.linkProgram(handle);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) { const log = gl.getProgramInfoLog(handle) || ''; throw Object.assign(new Error('[clarity-gl] program did not link\n' + log), { shader: { backend: 'webgl2', stage: 'link', log, material: mat } }); }
    p = { id: ++ids, handle, uniforms: [], attributes: [], builtin: {} };
    let unit = 0;
    for (let i = 0, n = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const info = gl.getActiveUniform(handle, i), name = info.name.replace(/\[0\]$/, ''), loc = gl.getUniformLocation(handle, info.name), t = info.type;
      let set, sampler = null;
      if (t === gl.SAMPLER_2D || t === gl.SAMPLER_2D_SHADOW || t === gl.SAMPLER_3D || t === gl.SAMPLER_CUBE || t === gl.SAMPLER_2D_ARRAY) { sampler = { unit: unit++, target: t === gl.SAMPLER_3D ? gl.TEXTURE_3D : t === gl.SAMPLER_CUBE ? gl.TEXTURE_CUBE_MAP : t === gl.SAMPLER_2D_ARRAY ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D }; }
      else if (t === gl.FLOAT) set = info.size > 1 ? (v) => gl.uniform1fv(loc, v) : (v) => gl.uniform1f(loc, v);
      else if (t === gl.FLOAT_VEC2) set = (v) => gl.uniform2fv(loc, v);
      else if (t === gl.FLOAT_VEC3) set = (v) => gl.uniform3fv(loc, v);
      else if (t === gl.FLOAT_VEC4) set = (v) => gl.uniform4fv(loc, v);
      else if (t === gl.FLOAT_MAT4) set = (v) => gl.uniformMatrix4fv(loc, false, v);
      else if (t === gl.FLOAT_MAT3) set = (v) => gl.uniformMatrix3fv(loc, false, v);
      else if (t === gl.INT || t === gl.BOOL) set = (v) => gl.uniform1i(loc, v);
      else if (t === gl.INT_VEC2) set = (v) => gl.uniform2iv(loc, v);
      else continue;
      const u = { name, loc, set, sampler };
      if (name === 'modelMatrix' || name === 'viewMatrix' || name === 'projectionMatrix' || name === 'cameraPosition' || name === 'tBones') p.builtin[name] = u; else p.uniforms.push(u);
    }
    for (let i = 0, n = gl.getProgramParameter(handle, gl.ACTIVE_ATTRIBUTES); i < n; i++) {
      const info = gl.getActiveAttrib(handle, i);
      if (info.name.startsWith('gl_')) continue;
      p.attributes.push({ name: info.name, loc: gl.getAttribLocation(handle, info.name), columns: info.type === gl.FLOAT_MAT4 ? 4 : 1 });
    }
    programs.set(mat._key, p); stats.programs++;
    return p;
  }

  // ── geometry ───────────────────────────────────────────────────────────────
  function gpuOf(geo) {
    if (geo._gpu && geo._gpu.gl === gl && geo._gpu.gen === gen) return geo._gpu;      // made by another renderer (a scene that was remounted) or before the context was lost: build it again here
    const buffers = new Map(), vaos = new Map(), lookups = new Map();
    let indexBuf = null, indexVersion = 0, indexType = 0;
    return (geo._gpu = {
      vaos, gl, gen, lookups,
      buffer(name) {
        const a = geo.attributes[name];
        if (a.shared) return gpuOf(a.shared[0]).buffer(a.shared[1]);
        let b = buffers.get(name);
        if (!b) { b = { handle: gl.createBuffer(), version: 0 }; buffers.set(name, b); }
        if (b.version !== a.version) {
          gl.bindBuffer(gl.ARRAY_BUFFER, b.handle);
          if (b.version === 0 || b.bytes !== a.data.byteLength) { gl.bufferData(gl.ARRAY_BUFFER, a.data, a.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); b.bytes = a.data.byteLength; }
          else gl.bufferSubData(gl.ARRAY_BUFFER, 0, a.data);
          b.version = a.version;
        }
        return b.handle;
      },
      index() {
        if (!geo.index) return 0;
        if (!indexBuf) indexBuf = gl.createBuffer();
        if (indexVersion !== geo.index.version) {
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.index.data, gl.STATIC_DRAW);
          indexVersion = geo.index.version; indexType = geo.index.data instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
        }
        return indexType;
      },
      get indexBuf() { return indexBuf; },
      free() { for (const b of buffers.values()) gl.deleteBuffer(b.handle); for (const v of vaos.values()) gl.deleteVertexArray(v); if (indexBuf) gl.deleteBuffer(indexBuf); for (const t of lookups.values()) t.dispose(); },
    });
  }
  function bindGeometry(geo, p) {
    const gpu = gpuOf(geo);
    let vao = gpu.vaos.get(p.id);
    const fresh = !vao;
    if (fresh) { vao = gl.createVertexArray(); gpu.vaos.set(p.id, vao); }
    gl.bindVertexArray(vao);
    // upload what changed (a buffer keeps its place in the vertex array once it is set)
    for (const at of p.attributes) {
      const a = geo.attributes[at.name];
      if (!a) {
        // a shader written for many copies draws a single mesh as one copy, in place: a missing matrix attribute reads as identity
        if (at.columns === 4) for (let c = 0; c < 4; c++) gl.vertexAttrib4f(at.loc + c, c === 0 ? 1 : 0, c === 1 ? 1 : 0, c === 2 ? 1 : 0, c === 3 ? 1 : 0);
        else { const one = at.name === 'color' || at.name === 'instanceColor' ? 1 : 0; gl.vertexAttrib4f(at.loc, one, one, one, at.name === 'skinWeight' ? 0 : 1); }   // no colours given: white; no bones: no weight
        continue;
      }
      const handle = gpu.buffer(at.name);
      if (!fresh) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, handle);
      const per = a.size / at.columns, stride = at.columns > 1 ? a.size * 4 : 0;
      for (let c = 0; c < at.columns; c++) {
        gl.enableVertexAttribArray(at.loc + c);
        gl.vertexAttribPointer(at.loc + c, per, gl.FLOAT, false, stride, c * per * 4);
        gl.vertexAttribDivisor(at.loc + c, a.instanced ? 1 : 0);
      }
    }
    const type = gpu.index();
    if (fresh && geo.index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.indexBuf);
    return type;
  }

  // ── textures and targets ───────────────────────────────────────────────────
  const param = (target, filter, wrap, mipmap, aniso = 1) => {
    const f = filter === 'nearest' ? gl.NEAREST : gl.LINEAR, w = wrap === 'repeat' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    if (aniso > 1 && mipmap && filter !== 'nearest') { const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(target, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1)); }
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, mipmap ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, w); gl.texParameteri(target, gl.TEXTURE_WRAP_T, w);
    if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, w);
  };
  /** A 2D texture, made now. format: 'rgba8' | 'srgb8' | 'rgba16f' | 'rgba32f' | 'r8' | 'depth'. compare: true makes a depth texture a shadow sampler. */
  function texture({ width, height, data = null, format = 'rgba8', filter = 'linear', wrap = 'clamp', compare = false, mipmap = false, srgb = false, anisotropy = 1 }) {
    const packed = packer && packer.formats[format], [internal, base, type] = packed ? [] : fmt[format] || bad(format);
    let last = data;                                   // the pixels to put back if the context is lost
    const t = {
      tex: null, target: gl.TEXTURE_2D, width, height,
      /** New pixels, same size. */
      update(pixels) { last = pixels; if (packed) { gl.deleteTexture(t.tex); t._make(); return; } gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, base, type, pixels); if (mipmap) gl.generateMipmap(gl.TEXTURE_2D); },
      dispose() { gl.deleteTexture(t.tex); alive.delete(t); },
      _make() {
        t.tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        if (packed) { packer.upload(gl, packed, { width, height, format, srgb, levels: Array.isArray(last) ? last : [last] }); param(gl.TEXTURE_2D, filter, wrap, Array.isArray(last) && last.length > 1, anisotropy); return; }
        gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, base, type, last);
        if (mipmap) gl.generateMipmap(gl.TEXTURE_2D);
        param(gl.TEXTURE_2D, (format === 'depth' || format === 'depth32f') && !compare ? 'nearest' : filter, wrap, mipmap, anisotropy);
        if (compare) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
      },
    };
    t._make(); alive.add(t);
    return t;
  }
  /**
   * A block of bytes in three dimensions: noise for fog, smoke, dust (a cube that repeats), or a
   * volume to march through (width × height × depth; format 'r8', or 'rg8' for two values a cell).
   */
  function texture3D({ size, width = size, height = size, depth = size, data, filter = 'linear', wrap = 'repeat', format = 'r8' }) {
    const [internal, base, type] = fmt[format];
    let last = data;
    const t = {
      tex: null, target: gl.TEXTURE_3D, width, height, depth,
      update(pixels) { last = pixels; gl.bindTexture(gl.TEXTURE_3D, t.tex); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, width, height, depth, base, type, pixels); },
      dispose() { gl.deleteTexture(t.tex); alive.delete(t); },
      _make() {
        t.tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_3D, t.tex);
        gl.texImage3D(gl.TEXTURE_3D, 0, internal, width, height, depth, 0, base, type, last);
        param(gl.TEXTURE_3D, filter, wrap);
      },
    };
    t._make(); alive.add(t);
    return t;
  }
  // a Texture you described → its twin on the GPU, uploaded when it is new or was touched (binds it to the active unit)
  function gpuTexture(t) {
    let g = t._gpu;
    if (!g || g.gl !== gl) { g = t._gpu = t.depth ? texture3D({ width: t.width, height: t.height, depth: t.depth, data: t.data, filter: t.filter, wrap: t.wrap, format: t.format }) : texture(t); g.version = t.version; g.gl = gl; }
    else if (g.version !== t.version) { g.update(t.data); g.version = t.version; }
    return g;
  }
  /**
   * Something to draw into instead of the screen. Its picture is `.texture`.
   * depth: false | true (a buffer) | 'texture' (readable afterwards as .depthTexture) | 'shadow' (a shadow map: no colour, compared and filtered by the GPU).
   * samples: multisampling; the result is resolved into the textures when you move on to another target.
   * reversed (1.11): its depth is reversed (near 1, far 0) and kept as 32-bit floats, which spends the
   * precision of a float where a perspective needs it: far things no longer fight. render() into it uses
   * the camera's reversedProjection. Where the browser cannot (WebGL2 without EXT_clip_control) the
   * target is an ordinary one; `t.reversed` says which it got.
   */
  function target(width, height, { format = 'rgba16f', depth = false, samples = 0, filter = 'linear', wrap = 'clamp', reversed = false } = {}) {
    width = Math.max(1, width | 0); height = Math.max(1, height | 0);
    if (format === 'rgba16f' && !floatTargets) format = 'rgba8';
    const shadow = depth === 'shadow', rev = !!(reversed && depth && !shadow && clipControl), zf = rev ? gl.DEPTH_COMPONENT32F : gl.DEPTH_COMPONENT24;
    let free = [];
    const t = {
      width, height, texture: null, depthTexture: null, fbo: null, draw: null, dirty: false, reversed: rev,
      dispose() { free.forEach((f) => f()); free = []; t.texture?.dispose(); t.depthTexture?.dispose(); alive.delete(t); },
      // the framebuffers, around textures that already exist (again, after the context was lost)
      _make() {
        const fbo = gl.createFramebuffer();
        free = [() => gl.deleteFramebuffer(fbo)]; t.fbo = t.draw = fbo; t.dirty = false;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        if (!shadow) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture.tex, 0);
        else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
        if (t.depthTexture) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t.depthTexture.tex, 0);
        else if (depth) {
          const rb = gl.createRenderbuffer(); free.push(() => gl.deleteRenderbuffer(rb));
          gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, zf, width, height);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
        }
        if (samples > 0 && !shadow) {
          const ms = gl.createFramebuffer(), color = gl.createRenderbuffer(), n = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES));
          gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
          gl.bindRenderbuffer(gl.RENDERBUFFER, color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt[format][0], width, height);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
          let zb = null;
          if (depth) { zb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, zb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, zf, width, height); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, zb); }
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
            t.draw = ms; t.resolveBits = gl.COLOR_BUFFER_BIT | (depth === 'texture' ? gl.DEPTH_BUFFER_BIT : 0);
            free.push(() => { gl.deleteFramebuffer(ms); gl.deleteRenderbuffer(color); if (zb) gl.deleteRenderbuffer(zb); });
          } else { gl.deleteFramebuffer(ms); gl.deleteRenderbuffer(color); if (zb) gl.deleteRenderbuffer(zb); }   // this device cannot multisample this format: draw straight into the texture
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, current ? current.draw : null);
      },
    };
    if (!shadow) t.texture = texture({ width, height, format, filter, wrap });
    if (depth === 'texture' || shadow) t.depthTexture = texture({ width, height, format: rev ? 'depth32f' : 'depth', compare: shadow, filter: shadow ? 'linear' : 'nearest' });
    t._make(); alive.add(t);
    return t;
  }
  function resolve(t) {
    if (!t || t.draw === t.fbo || !t.dirty) return;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.draw); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.fbo);
    gl.blitFramebuffer(0, 0, t.width, t.height, 0, 0, t.width, t.height, t.resolveBits, gl.NEAREST);
    t.dirty = false;
  }
  /** Draw into `t` from now on (null: the screen). */
  function setTarget(t = null) {
    if (t !== current) resolve(current);
    current = t;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.draw : onto ? onto.fbo : null);
    if (!t && onto) part(onto.x, onto.y, onto.width, onto.height);
    else { gl.viewport(0, 0, t ? t.width : viewW, t ? t.height : viewH); gl.disable(gl.SCISSOR_TEST); }
    if (t) t.dirty = true;
  }
  const part = (x, y, w, h) => { gl.viewport(x, y, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); };
  /**
   * Draw into one part of the target from now on: its corner (from the bottom left) and its size, in
   * pixels. No arguments: the whole of it again; setTarget() does that too. clear() comes first: it
   * is for the whole target.
   */
  function viewport(x, y, w, h) {
    if (x === undefined) { if (!current && onto) part(onto.x, onto.y, onto.width, onto.height); else { gl.viewport(0, 0, current ? current.width : viewW, current ? current.height : viewH); gl.disable(gl.SCISSOR_TEST); } return; }
    part(x, y, w, h);
  }
  function clear(r = 0, g = 0, b = 0, a = 1, depth = true) {
    gl.colorMask(true, true, true, true); gl.depthMask(true);
    gl.clearColor(r, g, b, a);
    if (depth) gl.clearDepth(current && current.reversed ? 0 : 1);
    gl.clear(gl.COLOR_BUFFER_BIT | (depth ? gl.DEPTH_BUFFER_BIT : 0));
    state.depthWrite = true; state.colorWrite = true;
  }

  // ── drawing ────────────────────────────────────────────────────────────────
  const state = { blend: undefined, depthTest: undefined, depthWrite: undefined, cull: undefined, offset: undefined, colorWrite: undefined, reversed: false, offsetSign: 1 };
  function apply(mat) {
    if (state.blend !== mat.blend) {
      state.blend = mat.blend;
      if (!mat.blend) gl.disable(gl.BLEND);
      else { gl.enable(gl.BLEND); if (mat.blend === 'add') gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    }
    if (state.depthTest !== mat.depthTest) { state.depthTest = mat.depthTest; mat.depthTest ? gl.enable(gl.DEPTH_TEST) : gl.disable(gl.DEPTH_TEST); gl.depthFunc(state.reversed ? gl.GEQUAL : gl.LEQUAL); }
    if (state.depthWrite !== mat.depthWrite) { state.depthWrite = mat.depthWrite; gl.depthMask(mat.depthWrite); }
    if (state.colorWrite !== mat.colorWrite) { state.colorWrite = mat.colorWrite; gl.colorMask(mat.colorWrite, mat.colorWrite, mat.colorWrite, mat.colorWrite); }
    if (state.cull !== mat.cull) { state.cull = mat.cull; if (mat.cull === 'none') gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(mat.cull === 'front' ? gl.FRONT : gl.BACK); } }
    const off = mat.polygonOffset, k = off && state.reversed ? -1 : 1;           // reversed depth: nearer is larger, so the offset turns round too
    if (state.offset !== off || state.offsetSign !== k) { state.offset = off; state.offsetSign = k; if (off) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(off[0] * k, off[1] * k); } else gl.disable(gl.POLYGON_OFFSET_FILL); }
  }
  function feed(p, uniforms) {
    for (const u of p.uniforms) {
      const box = uniforms[u.name];
      if (!box) continue;
      const v = typeof box === 'function' ? box() : box.peek ? box.peek() : box.value;       // a getter, a signal, or a box with a value
      if (u.sampler) {
        gl.activeTexture(gl.TEXTURE0 + u.sampler.unit);
        gl.bindTexture(u.sampler.target, v ? (v.tex || gpuTexture(v).tex) : null);
        gl.uniform1i(u.loc, u.sampler.unit);
      } else if (v !== null && v !== undefined) u.set(v);
    }
  }
  function drawGeometry(geo, p) {
    const type = bindGeometry(geo, p), n = geo.count, mode = geo.mode === 'lines' ? gl.LINES : geo.mode === 'points' ? gl.POINTS : gl.TRIANGLES;
    if (geo.instances !== undefined) {
      if (geo.instances <= 0) return;
      if (geo.index) gl.drawElementsInstanced(mode, n, type, 0, geo.instances); else gl.drawArraysInstanced(mode, 0, n, geo.instances);
      if (mode === gl.TRIANGLES) stats.triangles += (n / 3) * geo.instances;
    } else {
      if (geo.index) gl.drawElements(mode, n, type, 0); else gl.drawArrays(mode, 0, n);
      if (mode === gl.TRIANGLES) stats.triangles += n / 3;
    }
    stats.calls++;
  }
  // the bones of the mesh being drawn, for a shader that asks for them (a mesh with no skin: one bone that does nothing)
  let rest = null, stamp = 0;
  function bones(u, skin) {
    if (skin && skin._stamp !== stamp) { skin._stamp = stamp; skin.update(); }
    rest ??= new Texture({ width: 4, height: 1, data: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), format: 'rgba32f', filter: 'nearest' });
    gl.activeTexture(gl.TEXTURE0 + u.sampler.unit);
    gl.bindTexture(gl.TEXTURE_2D, gpuTexture(skin ? skin.texture : rest).tex);
    gl.uniform1i(u.loc, u.sampler.unit);
  }
  const list = [];
  let drawing = null;                                 // the mesh render() is drawing now: a uniform that is a function may ask (renderer.drawing)
  function gather(node) {
    if (!node.visible) return;
    if (node.geometry && node.material) list.push(node);
    for (const c of node.children) gather(c);
  }
  /**
   * Draw a scene. override: draw everything with this one material (a shadow pass; where it says
   * `depthOnly`, a mesh whose material has a `cast` material is drawn with that instead: a sprite, a leaf cut out of a picture);
   * layers: only meshes that share a bit with this mask.
   */
  // a reversed depth buffer: depth 0 … 1 in clip space, the test turned round (and back for anything else)
  function depthMode(rev) {
    if (state.reversed === rev) return;
    state.reversed = rev;
    if (clipControl) clipControl.clipControlEXT(clipControl.LOWER_LEFT_EXT, rev ? clipControl.ZERO_TO_ONE_EXT : clipControl.NEGATIVE_ONE_TO_ONE_EXT);
    gl.depthFunc(rev ? gl.GEQUAL : gl.LEQUAL);
  }
  function render(root, camera, { override = null, layers = 1 } = {}) {
    if (lost) return;
    const rev = !!(current && current.reversed);
    depthMode(rev);
    const projection = rev ? camera.reversedProjection || camera.projection : camera.projection;
    root.updateWorld(null);
    stamp++;
    list.length = 0; gather(root);
    // solid things first, then the ones that blend; `order` decides within each
    list.sort((a, b) => (!!a.material.blend - !!b.material.blend) || (a.order - b.order));
    for (const mesh of list) {
      if (!(mesh.layers & layers)) continue;
      if (camera.sees && !camera.sees(mesh)) { stats.culled++; continue; }   // nowhere in this picture
      // a pass that only writes depth (a shadow) draws a mesh with its own `cast` material where it has one: a sprite's corners are not where a plain mesh's are
      const mat = override ? (override.depthOnly && mesh.material.cast) || override : mesh.material, p = program(mat);
      if (bound !== p) { gl.useProgram(p.handle); bound = p; }
      apply(mat);
      const b = p.builtin;
      if (b.modelMatrix) b.modelMatrix.set(mesh.world);
      if (b.viewMatrix) b.viewMatrix.set(camera.view);
      if (b.projectionMatrix) b.projectionMatrix.set(projection);
      if (b.cameraPosition) b.cameraPosition.set(camera.position);
      if (b.tBones) bones(b.tBones, mesh.skin);
      drawing = mesh;
      feed(p, mat.uniforms);
      drawGeometry(mesh.geometry, p);
    }
    drawing = null;
    gl.bindVertexArray(null);
  }
  /** Draw one geometry with one material, no scene and no camera: full-screen passes, maps drawn from above. */
  function draw(geo, mat) {
    if (lost) return;
    const p = program(mat);
    if (bound !== p) { gl.useProgram(p.handle); bound = p; }
    depthMode(!!(current && current.reversed));
    apply(mat); if (p.builtin.tBones) bones(p.builtin.tBones, null); feed(p, mat.uniforms); drawGeometry(geo, p);
    gl.bindVertexArray(null);
  }

  return {
    backend: 'webgl2', gl, canvas, stats, texture, texture3D, target, setTarget, viewport, clear, render, draw, program,
    /** Whether a picture of floats can be drawn into (heights below zero, light brighter than white). */
    get floatTargets() { return floatTargets; },
    /** The mesh render() is drawing now, for a uniform given as a function that answers for each mesh in turn (where it was a frame ago, say). */
    get drawing() { return drawing; },
    /** Whether a target can have reversed depth here (1.11): EXT_clip_control. */
    get reversedDepth() { return !!clipControl; },
    /** Send what has been drawn (WebGL sends as it goes: nothing to do; the WebGPU renderer needs it). */
    flush() {},
    /** @internal — what feedback() needs of a renderer (kept out of here so a page that has no particles does not carry it). */
    _k: {
      use(mat) { const p = program(mat); if (bound !== p) { gl.useProgram(p.handle); bound = p; } feed(p, mat.uniforms); return p; }, bind: bindGeometry, gpu: gpuOf,
    },
    get lost() { return lost; },
    /** Call `fn` each time the context has come back and everything is on the GPU again. Returns a function that stops it. */
    onRestore(fn) { whenRestored.add(fn); return () => whenRestored.delete(fn); },
    /** The size of the screen in real pixels. */
    setSize(w, h) { viewW = canvas.width = Math.max(1, Math.round(w)); viewH = canvas.height = Math.max(1, Math.round(h)); if (!current) gl.viewport(0, 0, viewW, viewH); },
    get width() { return onto ? onto.width : viewW; }, get height() { return onto ? onto.height : viewH; },
    /**
     * The screen is somewhere else from now on: one part of a framebuffer that is not the canvas's
     * ({ fbo, x, y, width, height }: an eye of a headset). What draws "to the screen" draws there,
     * and `width` and `height` are that part's. No argument: the canvas again.
     */
    screen(where = null) { onto = where; if (!current) setTarget(null); },
    dispose() { for (const p of programs.values()) gl.deleteProgram(p.handle); programs.clear(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

/**
 * Work on the GPU, kept: run `mat`'s vertex shader over every vertex of `from` and put what it
 * writes to the outputs named in `mat.feedback` into those attributes of `to` (same count, same
 * sizes). Nothing is drawn. The numbers stay on the GPU: `to`'s own `data` is not changed, and
 * touching an attribute of `to` puts its `data` back.
 */
export function feedback(renderer, from, to, mat) {
  if (renderer.lost) return;
  if (renderer._feedback) { renderer._feedback(from, to, mat); return; }      // WebGPU: the same shader as a compute pass
  const gl = renderer.gl, k = renderer._k;
  // what the shader reads of other elements: the attribute's numbers as a texture as well, copied on the GPU
  if (mat.lookup) for (const name of Object.values(mat.lookup)) {
    const gpu = k.gpu(from), a = from.attributes[name], handle = gpu.buffer(name), n = a.data.length / a.size, w = Math.min(n, 1024), h = Math.floor(n / w);
    let t = gpu.lookups.get(name);
    if (!t) gpu.lookups.set(name, t = renderer.texture({ width: w, height: h, format: ['', 'r32f', 'rg32f', 'rgb32f', 'rgba32f'][a.size], filter: 'nearest' }));
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, handle); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, [0, gl.RED, gl.RG, gl.RGB, gl.RGBA][a.size], gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    mat.uniforms['t_' + name].value = t;
  }
  const p = k.use(mat), out = k.gpu(to);
  const handles = Object.values(mat.feedback).map((n) => out.buffer(n));
  k.bind(from, p);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);                // a buffer that is written to may be bound nowhere else
  const made = renderer.stats.restored;                // a context that came back has none of the old objects
  if (!k.tf || k.tfMade !== made) { k.tf = gl.createTransformFeedback(); k.tfMade = made; }
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, k.tf);
  for (let i = 0; i < handles.length; i++) gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, i, handles[i]);
  gl.enable(gl.RASTERIZER_DISCARD);
  gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, from.count); gl.endTransformFeedback();
  gl.disable(gl.RASTERIZER_DISCARD);
  for (let i = 0; i < handles.length; i++) gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, i, null);
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
  gl.bindVertexArray(null);
  renderer.stats.calls++;
}

/** What an attribute holds on the GPU now (after feedback() or compute() wrote it), as numbers. Resolves to a Float32Array. */
export function readAttribute(renderer, geometry, name) {
  if (renderer.read) return renderer.read(geometry, name);                       // WebGPU: a copy that arrives a moment later
  const gl = renderer.gl, out = new Float32Array(geometry.attributes[name].data.length);
  gl.bindBuffer(gl.ARRAY_BUFFER, renderer._k.gpu(geometry).buffer(name)); gl.getBufferSubData(gl.ARRAY_BUFFER, 0, out); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  return Promise.resolve(out);
}
