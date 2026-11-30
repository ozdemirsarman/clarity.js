// @clarity-js/gl — virtual geometry: a mesh of any number of triangles, drawn with as many as the picture needs.
//
//   const data = buildClusters(rock);                                    // once: clusters, and coarser clusters to stand in for them
//   <VirtualMesh data={ data } color="#8a8f98" error={ 1 } />            in a <Scene>
//   const v = createVirtual(renderer, data, material); v.update(camera)  by hand, before each picture
//
// buildClusters() (clusters.js) cuts the mesh up. Here, before every picture, each cluster is
// asked whether it is the one to draw: fine enough that its error would not show (less than
// `error` pixels), while the coarser one above it would. Close to the eye that is the mesh's
// own triangles; far away a few clusters stand for all of it; and one mesh can be both at once.
// Clusters outside the picture are left out.
//
// With WebGPU the asking is a compute pass: every cluster that is to be drawn copies its
// triangles into one list on the GPU, at a place it takes from a shared count, and the draw
// reads that count where it is. The page is told nothing and does nothing. With WebGL2 the
// page asks each cluster itself and sends the list when it changes.
//
// What it is not: triangles smaller than a pixel are still drawn by the GPU's own rasteriser
// (so keep `error` at a pixel or more). One material, no bones. A mesh in memory is all there
// at once; one packed into a file (stream.js: packClusters(), loadClusters()) is fetched piece
// by piece, as the eye needs it.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node } from './gl.js';
import { standard } from './lit.js';
import { node3d, bind, read, callback } from './components.js';
import { CLUSTER, cutOf } from './clusters.js';

const ASK = /* wgsl */`
struct C { mine: vec4f, parents: vec4f, own: vec4f, mineError: f32, parentsError: f32, first: u32, count: u32 }
struct U { sides: array<vec4f, 6>, eye: vec4f, how: vec4f }
struct Draw { count: atomic<u32>, copies: u32, first: u32, base: u32, firstCopy: u32 }
@group(0) @binding(5) var<storage, read> here: array<u32>;
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> clusters: array<C>;
@group(0) @binding(2) var<storage, read> all: array<u32>;
@group(0) @binding(3) var<storage, read_write> chosen: array<u32>;
@group(0) @binding(4) var<storage, read_write> draw: Draw;
fn seen(e: f32, ball: vec4f) -> f32 {
  if (u.how.z > 0.5) { return e * u.how.x; }
  return e * u.how.x / max(distance(ball.xyz, u.eye.xyz) - ball.w, u.eye.w);
}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= u32(u.how.w)) { return; }
  let c = clusters[i];
  let s = here[i];                                       // 1: it is here · 2: so are the finer clusters that replace it (a mesh that comes piece by piece)
  if ((s & 1u) == 0u || (seen(c.mineError, c.mine) > u.how.y && (s & 2u) != 0u) || seen(c.parentsError, c.parents) <= u.how.y) { return; }
  for (var k = 0; k < 6; k++) { if (dot(u.sides[k].xyz, c.own.xyz) + u.sides[k].w < -c.own.w) { return; } }
  let at = atomicAdd(&draw.count, c.count);
  for (var k = 0u; k < c.count; k++) { chosen[at + k] = all[c.first + k]; }
}`;

// the six sides of what the camera sees, taken into the mesh's own space: [x, y, z, d], pointing inwards
function sidesIn(camera, world, out) {
  const vp = camera.viewProjection, m = new Float64Array(16);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) m[c * 4 + r] = vp[r] * world[c * 4] + vp[4 + r] * world[c * 4 + 1] + vp[8 + r] * world[c * 4 + 2] + vp[12 + r] * world[c * 4 + 3];
  for (let i = 0; i < 6; i++) {
    const k = i >> 1, s = i & 1 ? -1 : 1, x = m[3] + s * m[k], y = m[7] + s * m[4 + k], z = m[11] + s * m[8 + k], w = m[15] + s * m[12 + k], l = Math.hypot(x, y, z) || 1;
    out[i * 4] = x / l; out[i * 4 + 1] = y / l; out[i * 4 + 2] = z / l; out[i * 4 + 3] = w / l;
  }
  return out;
}
// where the eye is in the mesh's own space, and how much larger the world draws the mesh
function eyeIn(camera, world) {
  const p = camera.position, x = p[0] - world[12], y = p[1] - world[13], z = p[2] - world[14];
  const sx = Math.hypot(world[0], world[1], world[2]) || 1, sy = Math.hypot(world[4], world[5], world[6]) || 1, sz = Math.hypot(world[8], world[9], world[10]) || 1;
  return [(world[0] * x + world[1] * y + world[2] * z) / (sx * sx), (world[4] * x + world[5] * y + world[6] * z) / (sy * sy), (world[8] * x + world[9] * y + world[10] * z) / (sz * sz), Math.max(sx, sy, sz)];
}

/**
 * Virtual geometry, by hand. data: what buildClusters() made. material: one of the package's
 * (standard(lights, …)) or a shader of yours that reads position, normal (and color).
 *
 * update(camera) before each picture. error (1): how many pixels the surface may be away from
 * where the whole mesh would put it; set it later with `virtual.error = 2`. drawn() resolves to
 * { triangles } the last picture drew (of `virtual.triangles` in the mesh). `node` goes in the
 * scene; move, turn and scale it as any node (one scale for all three directions).
 * A click does not find it.
 */
export function createVirtual(renderer, data, material, { error = 1 } = {}) {
  const gpu = renderer.backend === 'webgpu';
  const attributes = { position: { data: data.position }, normal: { data: data.normal } };
  if (data.color) attributes.color = { data: data.color };
  const geo = new Geometry({ attributes, index: new Uint32Array(3), count: gpu ? 3 : 0 });
  const node = new Node(geo, material);
  node.pickable = false;
  const whole = new Uint32Array(data.clusters.buffer, data.clusters.byteOffset, data.clusters.length), sides = new Float32Array(24);
  let res = null, made = null, last = 0, chosen = null, mark = -1, came = data.stream ? data.stream.version : 0;
  // a mesh that comes piece by piece: the pages this eye needs are asked for, and what has come since the last picture goes to the GPU
  const stream = data.stream || null;
  const fresh = (h) => {
    stream.ask(h.eye, { pixels: v.error, scale: h.scale, near: h.near, flat: h.flat });
    if (stream.version === came) return null;
    came = stream.version; mark = -1;
    for (const name in geo.attributes) geo.touch(name);
    return stream.changed();
  };

  function how(camera) {
    const e = eyeIn(camera, node.world), flat = !!camera.isOrtho, half = camera.projection[5] * renderer.height / 2;
    sidesIn(camera, node.world, sides);
    return { eye: e, flat, scale: flat ? half * e[3] : half, near: Math.max(camera.near || 0.01, 1e-6) / e[3] };
  }
  // WebGL2: the page asks every cluster, and sends the list of triangles when it is not the one already there
  function byHand(camera) {
    const h = how(camera), c = data.clusters;
    if (stream) fresh(h);
    chosen ??= new Uint32Array(data.triangles * 3);
    let at = 0, sig = 0;
    cutOf(data, h.eye, { pixels: v.error, scale: h.scale, near: h.near, flat: h.flat, visit(i) {
      const o = i * CLUSTER;
      for (let k = 0; k < 24; k += 4) if (sides[k] * c[o + 8] + sides[k + 1] * c[o + 9] + sides[k + 2] * c[o + 10] + sides[k + 3] < -c[o + 11]) return;
      const first = whole[o + 14], n = whole[o + 15];
      chosen.set(data.indices.subarray(first, first + n), at); at += n; sig = (Math.imul(sig, 31) + i + 1) | 0;
    } });
    last = at / 3;
    if (sig === mark && geo.count === at) return;
    mark = sig;
    geo.index.data = chosen.subarray(0, Math.max(at, 3)); geo.index.version++; geo.count = at;
  }
  // WebGPU: the GPU asks them
  function make() {
    const device = renderer.device, S = GPUBufferUsage, C = GPUShaderStage.COMPUTE;
    for (const b of res ? [res.clusters, res.all, res.chosen, res.told, res.uniforms, res.here] : []) b.destroy();
    made = device;
    const filled = (bytes, usage) => { const b = device.createBuffer({ size: Math.max(16, Math.ceil(bytes.byteLength / 4) * 4), usage: usage | S.COPY_DST }); device.queue.writeBuffer(b, 0, bytes.buffer, bytes.byteOffset, bytes.byteLength); return b; };
    const layout = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: C, buffer: { type: 'uniform' } }, { binding: 1, visibility: C, buffer: { type: 'read-only-storage' } }, { binding: 2, visibility: C, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: C, buffer: { type: 'storage' } }, { binding: 4, visibility: C, buffer: { type: 'storage' } }, { binding: 5, visibility: C, buffer: { type: 'read-only-storage' } },
    ] });
    res = {
      clusters: filled(data.clusters, S.STORAGE), all: filled(data.indices, S.STORAGE),
      chosen: device.createBuffer({ size: Math.max(16, data.triangles * 12), usage: S.INDEX | S.STORAGE }),
      told: device.createBuffer({ size: 20, usage: S.INDIRECT | S.STORAGE | S.COPY_DST | S.COPY_SRC }),
      uniforms: device.createBuffer({ size: 128, usage: S.UNIFORM | S.COPY_DST }),
      here: filled(stream ? stream.state : new Uint32Array(data.count).fill(3), S.STORAGE),
      pipeline: device.createComputePipeline({ layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), compute: { module: device.createShaderModule({ code: ASK }), entryPoint: 'main' } }),
      data: new Float32Array(32),
    };
    res.group = device.createBindGroup({ layout, entries: [res.uniforms, res.clusters, res.all, res.chosen, res.told, res.here].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    geo.index.gpu = { handle: res.chosen, format: 'uint32', used: 0 };
    geo.indirect = res.told;
  }
  function onGPU(camera) {
    const device = renderer.device;
    if (made !== device) make();
    const h = how(camera), f = res.data, part = stream ? fresh(h) : null;
    if (part) {
      renderer.flush();
      if (part[1] > part[0]) device.queue.writeBuffer(res.here, part[0] * 4, stream.state.buffer, stream.state.byteOffset + part[0] * 4, (part[1] - part[0]) * 4);
      if (part[3] > part[2]) device.queue.writeBuffer(res.all, part[2] * 4, data.indices.buffer, data.indices.byteOffset + part[2] * 4, (part[3] - part[2]) * 4);
    }
    f.set(sides, 0); f.set([h.eye[0], h.eye[1], h.eye[2], h.near], 24); f.set([h.scale, v.error, h.flat ? 1 : 0, data.count], 28);
    renderer.flush();                                    // what is waiting was told other numbers: it goes out with them first
    device.queue.writeBuffer(res.uniforms, 0, f);
    device.queue.writeBuffer(res.told, 0, new Uint32Array([0, 1, 0, 0, 0]));
    const pass = renderer._commands().beginComputePass();
    pass.setPipeline(res.pipeline); pass.setBindGroup(0, res.group);
    pass.dispatchWorkgroups(Math.ceil(data.count / 64));
    pass.end();
  }

  const v = {
    node, error,
    /** How many triangles the mesh has, and how many clusters it was cut into (all levels). */
    triangles: data.triangles, clusters: data.count,
    update(camera) { if (renderer.lost) return; if (gpu) onGPU(camera); else byHand(camera); },
    /** What the last picture drew: { triangles }. */
    async drawn() {
      if (!gpu) return { triangles: last };
      if (!res) return { triangles: 0 };
      const device = renderer.device, out = device.createBuffer({ size: 20, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
      renderer.flush();
      const e = device.createCommandEncoder();
      e.copyBufferToBuffer(res.told, 0, out, 0, 20);
      device.queue.submit([e.finish()]);
      await out.mapAsync(GPUMapMode.READ);
      const n = new Uint32Array(out.getMappedRange().slice(0))[0];
      out.unmap(); out.destroy();
      return { triangles: n / 3 };
    },
    dispose() { geo.dispose(); for (const b of res ? [res.clusters, res.all, res.chosen, res.told, res.uniforms, res.here] : []) b.destroy(); res = null; },
  };
  return v;
}

/**
 * <VirtualMesh data error material params color roughness metalness … />
 *
 * A mesh made by buildClusters(), drawn with as many triangles as the picture needs. error (1):
 * the pixels of difference allowed, may be state. material: a maker, (lights, params) =>
 * material, as <Mesh> takes (standard if left out); color, roughness, metalness, emissive and
 * `params` go to it. It takes position, rotation, scale, castShadow and the rest of a node's
 * props; `ref` is given the node, and onCreated={ (virtual) => … } the handle
 * ({ drawn(), triangles, error }).
 */
export function VirtualMesh(props = {}) {
  return _component(() => {
    const holder = new Node(), el = node3d('virtual', holder, props);
    let virt = null, stop = null, pixels = 1;
    bind(el, props.error, (x) => { pixels = Number(x) || 1; if (virt) virt.error = pixels; }, 'error');
    el.__glonAttach = (c) => {
      stop?.();
      stop = c.beforeRender((dt, renderer) => {
        const data = read(props.data);
        if (!data) return;
        if (!virt || virt.of !== renderer || virt.data !== data) {
          if (virt) { holder.remove(virt.node); virt.dispose(); }
          const make = callback(props.material) || standard, params = { ...(read(props.params) || {}) };
          for (const k of ['color', 'roughness', 'metalness', 'emissive', 'emissiveIntensity', 'opacity', 'side']) if (props[k] !== undefined) params[k] = read(props[k]);
          virt = createVirtual(renderer, data, make(c.lights, params), { error: pixels });
          virt.of = renderer; virt.data = data;
          virt.node.layers = holder.layers;
          holder.add(virt.node); holder.updateWorld(holder.parent ? holder.parent.world : null);
          callback(props.onCreated)?.(virt);
        }
        virt.node.layers = holder.layers;
        virt.update(c.camera);
      });
      c.invalidate('virtual');
    };
    onDispose(() => { stop?.(); virt?.dispose(); });
    return el;
  }, 'VirtualMesh');
}
