// @clarity-js/gl — cull: of a mesh drawn in many copies, only the copies that can be seen.
//
//   <Scene> <Culling /> <Mesh geometry={ forest } /> … </Scene>      every mesh drawn in copies, in a scene
//
//   const hides = occluders(renderer);                 by hand: what stands in front of things
//   const cull = cullCopies(renderer, node);           a node whose geometry has `instanceMatrix` and `instances`
//   // before each picture:
//   hides.draw(root, camera);  cull.update(camera, hides);
//   await cull.drawn();                                how many copies the last picture drew
//
// A copy that is outside the picture is left out, and so is one that is wholly behind something
// else. With WebGPU all of it happens on the GPU: a compute pass looks at every copy, writes
// the ones that can be seen side by side into a second buffer and counts them, and the draw
// takes its count from there. Nothing comes back to the page, so ten thousand copies cost the
// page nothing. What "behind something else" means is read from a small picture of depth: the
// meshes that are not drawn in copies (walls, ground, buildings) drawn once more, 256 pixels
// wide, from the eye of this very picture, so nothing is a frame late.
// With WebGL2 the page looks at every copy itself, and only leaves out what is outside the picture.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node } from './gl.js';
import { depthMaterial } from './lit.js';
import { node3d, read } from './components.js';

const HIDES = 1 << 21;                                   // the layer bit of what is drawn into the picture of depth

// the six sides of what a camera sees, each [x, y, z, d] pointing inwards, lengths made 1
function sides(vp, out) {
  for (let i = 0; i < 6; i++) {
    const k = i >> 1, s = i & 1 ? -1 : 1, x = vp[3] + s * vp[k], y = vp[7] + s * vp[4 + k], z = vp[11] + s * vp[8 + k], w = vp[15] + s * vp[12 + k], l = Math.hypot(x, y, z) || 1;
    out[i * 4] = x / l; out[i * 4 + 1] = y / l; out[i * 4 + 2] = z / l; out[i * 4 + 3] = w / l;
  }
  return out;
}

// ── what stands in front of things ───────────────────────────────────────────
const TRIANGLE = /* wgsl */`@vertex fn v(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32((i << 1u) & 2u) * 2.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.0, 1.0); }`;
// each level of the pyramid keeps the furthest of the four it is made from: a ball is hidden only if it is behind all of it
const fold = (source, load) => /* wgsl */`${TRIANGLE}
@group(0) @binding(0) var src: ${source};
@fragment fn f(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let c = vec2i(p.xy) * 2;
  return vec4f(max(max(${load('c')}, ${load('c + vec2i(1, 0)')}), max(${load('c + vec2i(0, 1)')}, ${load('c + vec2i(1, 1)')})));
}`;

/**
 * The picture of depth that cullCopies() reads what is hidden from. draw(root, camera) once
 * before each picture: the solid meshes under `root` that are not drawn in copies are drawn
 * into it; draw(root, camera, [wall, ground]) draws just those (fewer is cheaper).
 * size: how wide it is (256). On WebGL2 it does nothing, and nothing is taken as hidden.
 */
export function occluders(renderer, { size = 256 } = {}) {
  if (renderer.backend !== 'webgpu') return { ready: false, draw() {}, dispose() {} };
  const depth = depthMaterial(), levels = Math.max(1, Math.round(Math.log2(size)) - 2);
  let target = null, pyramid = null, views = [], pipes = null, groups = null, made = null;
  const free = () => { target?.dispose(); pyramid?.destroy(); target = pyramid = null; };
  function make() {
    const device = renderer.device;
    free(); made = device;
    target = renderer.target(size, size, { format: 'rgba8', depth: 'texture', filter: 'nearest' });
    pyramid = device.createTexture({ size: [size / 2, size / 2], mipLevelCount: levels, format: 'r32float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    views = Array.from({ length: levels }, (_, i) => pyramid.createView({ baseMipLevel: i, mipLevelCount: 1 }));
    const pipe = (code, sampleType) => {
      const m = device.createShaderModule({ code }), layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType } }] });
      const p = device.createRenderPipeline({ layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), vertex: { module: m, entryPoint: 'v' }, fragment: { module: m, entryPoint: 'f', targets: [{ format: 'r32float' }] } });
      p.group = layout;
      return p;
    };
    pipes = [pipe(fold('texture_depth_2d', (at) => `textureLoad(src, ${at}, 0)`), 'depth'), pipe(fold('texture_2d<f32>', (at) => `textureLoad(src, ${at}, 0).x`), 'unfilterable-float')];
    groups = views.map((_, i) => device.createBindGroup({ layout: pipes[i ? 1 : 0].group, entries: [{ binding: 0, resource: i ? views[i - 1] : target.depthTexture.view }] }));
    hides.view = pyramid.createView(); hides.levels = levels;
  }
  // what hides things: a solid mesh that is not drawn in copies and stands where the package's own vertex shader puts it
  // (a line, a sprite or words are set out by shaders of their own: drawn with another they would be somewhere else)
  const mark = (node, on, deep) => {
    const g = node.geometry, m = node.material;
    if (g && m) node.layers = on && g.instances === undefined && !m.blend && m.vertex === depth.vertex ? node.layers | HIDES : node.layers & ~HIDES;
    if (deep) for (const c of node.children) mark(c, on, true);
  };
  const hides = {
    ready: false, view: null, levels,
    /** Draw what hides things, as `camera` sees it. only: a list of nodes to draw instead of every solid mesh under root. */
    draw(root, camera, only = null) {
      if (renderer.lost) return;
      if (made !== renderer.device) make();
      const list = only || [root];
      for (const n of list) mark(n, true, !only);
      renderer.setTarget(target); renderer.clear(0, 0, 0, 1);
      renderer.render(root, camera, { override: depth, layers: HIDES });
      for (const n of list) mark(n, false, !only);
      const enc = renderer._commands();
      for (let i = 0; i < levels; i++) {
        const p = enc.beginRenderPass({ colorAttachments: [{ view: views[i], loadOp: 'clear', clearValue: [1, 1, 1, 1], storeOp: 'store' }] });
        p.setPipeline(pipes[i ? 1 : 0]); p.setBindGroup(0, groups[i]); p.draw(3); p.end();
      }
      hides.ready = true;
    },
    dispose() { free(); hides.ready = false; },
  };
  return hides;
}

// ── the copies that can be seen ──────────────────────────────────────────────
// One look at every copy. The ball round the shape, where this copy puts it, against the six
// sides of what the camera sees; then, if there is a picture of depth, the box round the ball
// as the picture shows it against the furthest depth drawn there: at the level of the pyramid
// where that box is no more than two cells wide, so four looks cover it. A ball that reaches
// the eye is not judged. A copy that stays is written at the next free place, and counted in
// the very number the draw reads.
const LOOK = /* wgsl */`
struct U { view: mat4x4f, proj: mat4x4f, world: mat4x4f, sides: array<vec4f, 6>, ball: vec4f, n: u32, hidden: u32, levels: u32, pad: u32, bias: vec4f }
struct Draw { count: u32, copies: atomic<u32>, first: u32, base: u32, firstCopy: u32 }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> all: array<mat4x4f>;
@group(0) @binding(2) var<storage, read_write> seen: array<mat4x4f>;
@group(0) @binding(3) var<storage, read_write> draw: Draw;
@group(0) @binding(4) var pyramid: texture_2d<f32>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= u.n) { return; }
  let m = u.world * all[i];
  let c = (m * vec4f(u.ball.xyz, 1.0)).xyz;
  let r = u.ball.w * sqrt(max(dot(m[0].xyz, m[0].xyz), max(dot(m[1].xyz, m[1].xyz), dot(m[2].xyz, m[2].xyz))));
  for (var k = 0; k < 6; k++) { if (dot(u.sides[k].xyz, c) + u.sides[k].w < -r) { return; } }
  if (u.hidden == 1u) {
    let e = (u.view * vec4f(c, 1.0)).xyz;
    let z = e.z + r;
    if (u.proj[2][3] * z + u.proj[3][3] > 0.0001) {
      let lo = u.proj * vec4f(e.x - r, e.y - r, z, 1.0);
      let hi = u.proj * vec4f(e.x + r, e.y + r, z, 1.0);
      let a = lo.xy / lo.w * 0.5 + 0.5;
      let b = hi.xy / hi.w * 0.5 + 0.5;
      let span = max(b.x - a.x, b.y - a.y) * f32(textureDimensions(pyramid, 0).x);
      let level = i32(ceil(log2(max(span, 1.0))));
      if (level < i32(u.levels)) {
        let top = vec2i(textureDimensions(pyramid, level)) - 1;
        let p = clamp(vec2i(floor(a * vec2f(top + 1))), vec2i(0), top);
        let q = clamp(vec2i(floor(b * vec2f(top + 1))), vec2i(0), top);
        let furthest = max(max(textureLoad(pyramid, p, level).x, textureLoad(pyramid, vec2i(q.x, p.y), level).x), max(textureLoad(pyramid, vec2i(p.x, q.y), level).x, textureLoad(pyramid, q, level).x));
        if (lo.z / lo.w * 0.5 + 0.5 > furthest + u.bias.x) { return; }
      }
    }
  }
  let at = atomicAdd(&draw.copies, 1u);
  seen[at] = all[i];
}`;

/**
 * Draws only the copies of a mesh that can be seen. node: one whose geometry is drawn in copies
 * (an `instanceMatrix` attribute of sixteen numbers a copy, and `instances`), with one of the
 * package's materials or a shader of yours that reads `instanceMatrix`.
 *
 * update(camera, hides) before each picture: `hides` is what occluders() gave, after its draw();
 * left out, only what is outside the picture is left out. drawn() resolves to how many copies
 * the last picture drew, count() is how many there are. dispose() puts the node back as it was.
 *
 * bias (0.0005): how much further than what hides it a copy must be to count as hidden.
 * bounds: { center, radius } of one copy in its own space, if the shape's own are not right
 * (a shader that moves its corners).
 *
 * Shadows are still thrown by every copy. The copies that are drawn come in no fixed order, so
 * see-through copies (a material that blends) are better left unculled.
 */
export function cullCopies(renderer, node, { bias = 0.0005, bounds = null } = {}) {
  const full = node.geometry, src = full.attributes.instanceMatrix;
  if (!src || src.size !== 16 || full.instances === undefined) throw new Error('[clarity-gl] cullCopies: the node\'s geometry needs an instanceMatrix attribute (16 numbers a copy) and `instances`');
  const ball = bounds || full._measure() || { center: [0, 0, 0], radius: 1 }, gpu = renderer.backend === 'webgpu';
  // the same shape, drawn from a second list of copies
  const attributes = {};
  for (const [name, a] of Object.entries(full.attributes)) if (!a.instanced) attributes[name] = { size: a.size, shared: [full, name] };
  attributes.instanceMatrix = gpu ? { size: 16, instanced: true, gpu: { handle: null } } : { size: 16, instanced: true, dynamic: true, data: new Float32Array(16) };
  const shown = new Geometry({ attributes, index: full.index ? full.index.data : null, count: full.count, instances: gpu ? 1 : 0, mode: full.mode });
  const twin = new Node(shown, node.material);
  twin.pickable = false; twin.cull = false; twin.order = node.order; twin.layers = 1; twin.twinOf = node;
  const before = node.layers;
  node.layers &= ~1;                                     // the node itself goes on throwing shadows and being clicked; its twin is what the picture shows
  node.add(twin);
  const planes = new Float32Array(24);
  let last = 0, res = null, made = null;

  // WebGL2: the page looks at every copy
  function byHand(camera) {
    const d = src.data, n = Math.min(full.instances, d.length / 16 | 0), w = node.world, c = ball.center, a = shown.attributes.instanceMatrix;
    if (a.data.length < n * 16) a.data = new Float32Array(n * 16);
    const out = a.data;
    sides(camera.viewProjection, planes);
    let kept = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 16;
      // where this copy puts the middle of the ball (the node's own place, then the copy's), and the most it stretches it
      const lx = d[o] * c[0] + d[o + 4] * c[1] + d[o + 8] * c[2] + d[o + 12], ly = d[o + 1] * c[0] + d[o + 5] * c[1] + d[o + 9] * c[2] + d[o + 13], lz = d[o + 2] * c[0] + d[o + 6] * c[1] + d[o + 10] * c[2] + d[o + 14];
      const x = w[0] * lx + w[4] * ly + w[8] * lz + w[12], y = w[1] * lx + w[5] * ly + w[9] * lz + w[13], z = w[2] * lx + w[6] * ly + w[10] * lz + w[14];
      let s = 0;
      for (let k = 0; k < 3; k++) {
        const ax = d[o + k * 4], ay = d[o + k * 4 + 1], az = d[o + k * 4 + 2];
        const bx = w[0] * ax + w[4] * ay + w[8] * az, by = w[1] * ax + w[5] * ay + w[9] * az, bz = w[2] * ax + w[6] * ay + w[10] * az;
        s = Math.max(s, bx * bx + by * by + bz * bz);
      }
      const r = ball.radius * Math.sqrt(s);
      let inside = true;
      for (let k = 0; k < 24; k += 4) if (planes[k] * x + planes[k + 1] * y + planes[k + 2] * z + planes[k + 3] < -r) { inside = false; break; }
      if (!inside) continue;
      for (let k = 0; k < 16; k++) out[kept * 16 + k] = d[o + k];
      kept++;
    }
    shown.touch('instanceMatrix'); shown.instances = kept; last = kept;
  }

  // WebGPU: the GPU does
  function make() {
    const device = renderer.device, n = Math.max(1, full.instances);
    res?.seen.destroy(); res?.told.destroy(); res?.uniforms.destroy();
    made = device;
    const module = device.createShaderModule({ code: LOOK }), C = GPUShaderStage.COMPUTE;
    const layout = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: C, buffer: { type: 'uniform' } }, { binding: 1, visibility: C, buffer: { type: 'read-only-storage' } }, { binding: 2, visibility: C, buffer: { type: 'storage' } },
      { binding: 3, visibility: C, buffer: { type: 'storage' } }, { binding: 4, visibility: C, texture: { sampleType: 'unfilterable-float' } },
    ] });
    res = {
      n,
      seen: device.createBuffer({ size: n * 64, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.STORAGE }),
      told: device.createBuffer({ size: 20, usage: GPUBufferUsage.INDIRECT | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC }),
      uniforms: device.createBuffer({ size: 352, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
      pipeline: device.createComputePipeline({ layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), compute: { module, entryPoint: 'main' } }), layout,
      blank: null, data: new ArrayBuffer(352),
    };
    shown.attributes.instanceMatrix.gpu = { handle: res.seen, used: 0 };
    shown.indirect = res.told;
    shown._gpu?.layouts.clear();
  }
  function onGPU(camera, hides) {
    const device = renderer.device;
    if (made !== device || res.n < full.instances) make();
    const all = renderer._buffer(full, 'instanceMatrix'), seeing = !!(hides && hides.ready), f = new Float32Array(res.data), u = new Uint32Array(res.data);
    f.set(camera.view, 0); f.set(camera.projection, 16); f.set(node.world, 32);
    sides(camera.viewProjection, planes); f.set(planes, 48);
    f.set([ball.center[0], ball.center[1], ball.center[2], ball.radius], 72);
    u[76] = full.instances; u[77] = seeing ? 1 : 0; u[78] = seeing ? hides.levels : 1;
    f[80] = bias;
    renderer.flush();                                    // what is waiting was told other numbers: it goes out with them first
    device.queue.writeBuffer(res.uniforms, 0, res.data);
    device.queue.writeBuffer(res.told, 0, new Uint32Array([full.count, 0, 0, 0, 0]));
    if (!seeing) res.blank ??= device.createTexture({ size: [1, 1], format: 'r32float', usage: GPUTextureUsage.TEXTURE_BINDING }).createView();
    const enc = renderer._commands(), pass = enc.beginComputePass();
    pass.setPipeline(res.pipeline);
    pass.setBindGroup(0, device.createBindGroup({ layout: res.layout, entries: [
      { binding: 0, resource: { buffer: res.uniforms } }, { binding: 1, resource: { buffer: all.handle } }, { binding: 2, resource: { buffer: res.seen } },
      { binding: 3, resource: { buffer: res.told } }, { binding: 4, resource: seeing ? hides.view : res.blank },
    ] }));
    pass.dispatchWorkgroups(Math.ceil(full.instances / 64));
    pass.end();
    shown.instances = full.instances > 0 ? 1 : 0;        // more than none: the draw reads how many from the buffer
  }

  return {
    /** The node that is drawn in the node's place: its geometry is the copies that can be seen. */
    twin,
    update(camera, hides = null) { if (renderer.lost) return; if (gpu) onGPU(camera, hides); else byHand(camera); },
    /** How many copies there are. */
    count: () => full.instances,
    /** How many of them the last picture drew. */
    async drawn() {
      if (!gpu) return last;
      if (!res) return 0;
      const device = renderer.device, out = device.createBuffer({ size: 20, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
      renderer.flush();
      const e = device.createCommandEncoder();
      e.copyBufferToBuffer(res.told, 0, out, 0, 20);
      device.queue.submit([e.finish()]);
      await out.mapAsync(GPUMapMode.READ);
      const n = new Uint32Array(out.getMappedRange().slice(0))[1];
      out.unmap(); out.destroy();
      return n;
    },
    dispose() {
      node.remove(twin); node.layers = before; shown.dispose();
      res?.seen.destroy(); res?.told.destroy(); res?.uniforms.destroy(); res = null;
    },
  };
}

/**
 * <Culling occlusion size only />, anywhere inside a <Scene>.
 *
 * Every mesh of the scene that is drawn in copies draws only the copies that can be seen: the
 * ones in the picture and, with WebGPU, not behind something else. occlusion={ false } leaves
 * out only what is outside the picture. size (256): how wide the picture of depth is. only: a
 * function (node) => boolean that says which meshes hide things (all that are not drawn in
 * copies, if it is left out). `ref` is given { drawn() → Promise<number>, count() }.
 */
export function Culling(props = {}) {
  return _component(() => {
    const node = new Node(), el = node3d('culling', node, {});
    const culls = new Map();
    let stop = null, hides = null, of = null;
    const handle = {
      /** How many copies the last picture drew, over all the meshes. */
      async drawn() { let n = 0; for (const c of culls.values()) n += await c.drawn(); return n; },
      count() { let n = 0; for (const c of culls.values()) n += c.count(); return n; },
    };
    const ref = props.ref;
    if (typeof ref === 'function') ref(handle); else if (ref && ref._type === 'signal') ref.set(handle); else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = handle;
    el.__glonAttach = (c) => {
      stop?.();
      stop = c.beforeRender((dt, renderer) => {
        let root = node; while (root.parent) root = root.parent;
        if (of !== renderer) { for (const x of culls.values()) x.dispose(); culls.clear(); hides?.dispose(); hides = null; of = renderer; }
        // the meshes drawn in copies, as the scene has them now
        const found = new Set();
        (function walk(n) { if (n.geometry && n.material && !n.twinOf && n.geometry.instances !== undefined && n.geometry.attributes.instanceMatrix?.size === 16) found.add(n); for (const k of n.children) walk(k); })(root);
        for (const [n, x] of culls) if (!found.has(n)) { x.dispose(); culls.delete(n); }
        for (const n of found) if (!culls.has(n)) culls.set(n, cullCopies(renderer, n));
        if (!culls.size) return;
        const occlusion = read(props.occlusion) !== false, only = typeof props.only === 'function' ? props.only : null;
        if (occlusion) {
          hides ??= occluders(renderer, { size: read(props.size) || 256 });
          let list = null;
          if (only) { list = []; (function walk(n) { if (n.geometry && n.material && only(n)) list.push(n); for (const k of n.children) walk(k); })(root); }
          hides.draw(root, c.camera, list);
        }
        for (const x of culls.values()) x.update(c.camera, occlusion ? hides : null);
      });
    };
    onDispose(() => { stop?.(); for (const x of culls.values()) x.dispose(); culls.clear(); hides?.dispose(); });
    return el;
  }, 'Culling');
}
