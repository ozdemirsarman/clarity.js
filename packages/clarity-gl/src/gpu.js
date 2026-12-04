// @clarity-js/gl — the renderer on WebGPU: the same renderer, a second way to the GPU.
//
//   import { webgpu } from '@clarity-js/gl/webgpu'
//   <Scene backend={ webgpu } … />            // WebGPU where the browser has it, WebGL2 where it has not
//
//   const renderer = await createGPURenderer(canvas)          // by hand: what createRenderer() gives, on WebGPU
//
// Everything that draws through the renderer draws through this one unchanged: geometry,
// textures, targets, materials, the scene graph, the lights, a lens, particles. The shaders stay
// the GLSL you wrote; they are translated to WGSL as they are first used (wgsl.js). Pictures come
// out the same way up, depth runs the same way, a picture drawn into a texture is read back with
// the same coordinates.
//
// What is different underneath, and looked after here:
//   · WebGPU draws inside passes and sends them all at once. A pass opens when something is
//     drawn and closes when the target changes; flush() sends what there is (<Scene> calls it
//     after every picture, and it is called by itself before the browser takes the frame).
//   · Uniforms are not set one by one: each draw gets its own copy of the shader's block.
//   · A pipeline is made for each combination of shader, blending, target and vertex layout that
//     is really drawn, the first time it is drawn.
//   · A shader that keeps what it writes (feedback(): particles) runs as a compute pass.

import { translate } from './wgsl.js';

const FORMAT = { rgba8: 'rgba8unorm', srgb8: 'rgba8unorm-srgb', rgba16f: 'rgba16float', rgba32f: 'rgba32float', r8: 'r8unorm', rg8: 'rg8unorm', depth: 'depth24plus', depth32f: 'depth32float' };
const TEXEL = { rgba8: 4, srgb8: 4, rgba16f: 8, rgba32f: 16, r8: 1, rg8: 2 };
// pictures that stay packed on the GPU: the feature that reads them, the format, bytes a block
const PACKED = { bc1: ['texture-compression-bc', 'bc1-rgba-unorm', 8], bc3: ['texture-compression-bc', 'bc3-rgba-unorm', 16], etc2: ['texture-compression-etc2', 'etc2-rgb8unorm', 8], etc2a: ['texture-compression-etc2', 'etc2-rgba8unorm', 16], astc4: ['texture-compression-astc', 'astc-4x4-unorm', 16], bc7: ['texture-compression-bc', 'bc7-rgba-unorm', 16],
  // then: a block's width and height where it is not four by four, and true where the kind has no form for colours
  bc4: ['texture-compression-bc', 'bc4-r-unorm', 8, 4, 4, true], bc5: ['texture-compression-bc', 'bc5-rg-unorm', 16, 4, 4, true], bc6h: ['texture-compression-bc', 'bc6h-rgb-ufloat', 16, 4, 4, true] };
for (const [w, h] of [[5, 4], [5, 5], [6, 5], [6, 6], [8, 5], [8, 6], [8, 8], [10, 5], [10, 6], [10, 8], [10, 10], [12, 10], [12, 12]]) PACKED[`astc${w}x${h}`] = ['texture-compression-astc', `astc-${w}x${h}-unorm`, 16, w, h];
const VERTEX = [null, 'float32', 'float32x2', 'float32x3', 'float32x4'];
const DIMENSION = { sampler2D: '2d', sampler2DShadow: '2d', sampler3D: '3d', samplerCube: 'cube', sampler2DArray: '2d-array' };
const BLIT = `
@group(0) @binding(0) var t: texture_2d<f32>;
@group(0) @binding(1) var s: sampler;
struct V { @builtin(position) p: vec4f, @location(0) uv: vec2f }
@vertex fn v(@builtin(vertex_index) i: u32) -> V { let p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0))[i]; return V(vec4f(p, 0.0, 1.0), vec2f(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5)); }
@fragment fn f(i: V) -> @location(0) vec4f { return textureSample(t, s, i.uv); }`;
const DEPTH_DOWN = `
@group(0) @binding(0) var t: texture_depth_multisampled_2d;
@vertex fn v(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { let p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0))[i]; return vec4f(p, 0.0, 1.0); }
@fragment fn f(@builtin(position) p: vec4f) -> @builtin(frag_depth) f32 { return textureLoad(t, vec2i(p.xy), 0); }`;
let ids = 0;

/**
 * The renderer on WebGPU. Resolves to what createRenderer() returns (texture, target, setTarget,
 * clear, render, draw, stats, setSize, onRestore, dispose …) with `backend: 'webgpu'`, `device`,
 * and flush(). Rejects when the browser has no WebGPU or gives no adapter: the canvas is then
 * untouched, and createRenderer(canvas) still works on it.
 */
export async function createGPURenderer(canvas, { alpha = false, antialias = false, powerPreference = 'high-performance', xr = false } = {}) {
  const gpu = globalThis.navigator && globalThis.navigator.gpu;
  if (!gpu) throw new Error('[clarity-gl] WebGPU is not available in this browser');
  let device = null, filterFloat = false;
  async function open() {
    const adapter = await gpu.requestAdapter(xr ? { powerPreference, xrCompatible: true } : { powerPreference });      // xr: a device a headset can take pictures from
    if (!adapter) throw new Error('[clarity-gl] WebGPU gave no adapter');
    filterFloat = adapter.features.has('float32-filterable');
    const most = (name, n) => Math.min(adapter.limits[name], n);
    device = await adapter.requestDevice({
      requiredFeatures: ['float32-filterable', 'texture-compression-bc', 'texture-compression-etc2', 'texture-compression-astc', 'timestamp-query'].filter((f) => adapter.features.has(f)),
      requiredLimits: { maxVertexBuffers: most('maxVertexBuffers', 16), maxVertexAttributes: most('maxVertexAttributes', 24), maxStorageBuffersPerShaderStage: most('maxStorageBuffersPerShaderStage', 16) },
    });
    device.addEventListener('uncapturederror', (e) => console.error('[clarity-gl] WebGPU: ' + (e.error && e.error.message)));
    const mine = device;
    device.lost.then((info) => { if (mine === device && !disposed && (info.reason !== 'destroyed' || forced)) restore(); });
  }
  let disposed = false, forced = false;
  await open();
  const context = canvas.getContext('webgpu');
  if (!context) { device.destroy(); throw new Error('[clarity-gl] this canvas cannot be drawn on with WebGPU'); }
  const screenFormat = gpu.getPreferredCanvasFormat();
  // `clarity gpu-check` is running this page: what the GPU says later (a shader it refuses, a pipeline it will not make) is told to it, and it waits for the answers
  const check = globalThis.__clarityCheck, told = (shader) => check && check.shader && check.shader(shader), awaited = (p) => check && check.pending && check.pending(p);
  const configure = () => context.configure({ device, format: screenFormat, alphaMode: alpha ? 'premultiplied' : 'opaque', usage: check ? 17 : 16 });      // a check copies the picture off the GPU itself: the canvas has to allow that
  configure();

  const U = GPUBufferUsage, T = GPUTextureUsage, me = {};
  const stats = { calls: 0, triangles: 0, programs: 0, frames: 0, restored: 0, culled: 0 };
  const programs = new Map(), samplers = new Map(), alive = new Set(), whenRestored = new Set();
  let viewW = canvas.width, viewH = canvas.height, current = null, lost = false, gen = 0;
  let enc = null, pass = null, pending = null, submit = 1, epoch = 0, queued = false, part = null;
  let screen = null, blits = new Map(), depthDown = null, dummies = null;
  // a tool that times pictures (inspect.js) looks in here: it says where each pass writes when it began and ended, and takes the times when the commands are handed over
  let watch = null;

  // ── the frame's uniforms: one long buffer, a piece of it for every draw ─────
  let room = 1 << 16, bytes = new ArrayBuffer(room), f32 = new Float32Array(bytes), i32 = new Int32Array(bytes), cursor = 0, arena = null;
  const arenaBuffer = () => arena || (arena = device.createBuffer({ size: room, usage: U.UNIFORM | U.COPY_DST }));
  function take(size) {
    let at = Math.ceil(cursor / 256) * 256;
    if (at + size > room) {                                // full: what is drawn so far goes out with the buffer it knows, and the next is twice as long
      flush();
      room *= 2; while (size > room) room *= 2;
      arena?.destroy(); arena = null; epoch++;
      bytes = new ArrayBuffer(room); f32 = new Float32Array(bytes); i32 = new Int32Array(bytes);
      at = 0;
    }
    cursor = at + size;
    f32.fill(0, at >> 2, (at + size) >> 2);
    return at;
  }

  // ── passes ─────────────────────────────────────────────────────────────────
  function screenParts() {
    if (screen && screen.w === viewW && screen.h === viewH) return screen;
    screen?.depth.destroy(); screen?.msaa?.destroy();
    const n = antialias ? 4 : 1, size = [viewW, viewH];
    const depth = device.createTexture({ size, format: 'depth24plus', sampleCount: n, usage: T.RENDER_ATTACHMENT });
    const msaa = n > 1 ? device.createTexture({ size, format: screenFormat, sampleCount: n, usage: T.RENDER_ATTACHMENT }) : null;
    return (screen = { w: viewW, h: viewH, depth, depthView: depth.createView(), msaa, msaaView: msaa && msaa.createView(), samples: n });
  }
  // the same for a screen that is somewhere else: depth, and the samples when edges are smoothed, the size of its whole texture
  let onto = null, far = null;
  function elsewhere() {
    const o = onto;
    if (far) return far;                                 // screen() has let go of one that did not fit
    const n = antialias ? 4 : 1, size = [o.fullWidth, o.fullHeight];
    const depth = device.createTexture({ size, format: 'depth24plus', sampleCount: n, usage: T.RENDER_ATTACHMENT });
    const msaa = n > 1 ? device.createTexture({ size, format: o.format, sampleCount: n, usage: T.RENDER_ATTACHMENT }) : null;
    return (far = { w: o.fullWidth, h: o.fullHeight, format: o.format, depth, depthView: depth.createView(), msaa, msaaView: msaa && msaa.createView(), samples: n });
  }
  function encoder() {
    if (!enc) { enc = device.createCommandEncoder(); if (!queued) { queued = true; queueMicrotask(() => { queued = false; if (!lost) flush(); }); } }
    return enc;
  }
  function begin() {
    if (pass) return pass;
    encoder();
    const c = pending, t = current; pending = null;
    const color = (view, resolveTarget) => ({ view, resolveTarget, loadOp: c ? 'clear' : 'load', clearValue: c ? c.color : undefined, storeOp: 'store' });
    const depth = (view) => ({ view, depthLoadOp: c && c.depth ? 'clear' : 'load', depthClearValue: t && t.reversed ? 0 : 1, depthStoreOp: 'store' });
    if (t) {
      t.dirty = true;
      pass = enc.beginRenderPass({ colorAttachments: t.texture ? [t.msaaView ? color(t.msaaView, t.texture.view) : color(t.texture.view)] : [], depthStencilAttachment: t.depthView ? depth(t.depthView) : undefined, timestampWrites: watch?.stamps() });
      pass.key = t.key; pass.flip = -1; pass.w = t.width; pass.h = t.height; pass.reversed = t.reversed;
    } else if (onto) {                                   // the screen is somewhere else: an eye of a headset
      const o = onto, s = elsewhere();
      pass = enc.beginRenderPass({ colorAttachments: [s.msaaView ? color(s.msaaView, o.view) : color(o.view)], depthStencilAttachment: depth(s.depthView), timestampWrites: watch?.stamps() });
      pass.key = `${o.format}/depth24plus/${s.samples}`; pass.flip = 1; pass.w = o.fullWidth; pass.h = o.fullHeight; pass.reversed = false;
      pass.pipeline = null;
      if (part) within(); else { pass.setViewport(o.x, o.y, o.width, o.height, 0, 1); pass.setScissorRect(o.x, o.y, o.width, o.height); }
      return pass;
    } else {
      const s = screenParts(), view = context.getCurrentTexture().createView();
      pass = enc.beginRenderPass({ colorAttachments: [s.msaaView ? color(s.msaaView, view) : color(view)], depthStencilAttachment: depth(s.depthView), timestampWrites: watch?.stamps() });
      pass.key = `${screenFormat}/depth24plus/${s.samples}`; pass.flip = 1; pass.w = viewW; pass.h = viewH; pass.reversed = false;
    }
    pass.pipeline = null;
    if (part) within();
    return pass;
  }
  // the part of the target that is drawn into. A texture is kept the way WebGL keeps it, bottom row first, so the corner needs no turning there
  function within() {
    const [x, h0, w, h] = part || [0, 0, pass.w, pass.h], y = pass.flip < 0 ? h0 : pass.h - h0 - h;
    pass.setViewport(x, y, w, h, 0, 1); pass.setScissorRect(x, y, w, h);
  }
  /** Draw into one part of the target from now on (corner from the bottom left, and size, in pixels). No arguments: the whole of it; setTarget() does that too. */
  function viewport(x, y, w, h) { part = x === undefined ? null : [x, y, w, h]; if (pass) within(); }
  function end() {
    if (!pass) return;
    pass.end(); pass = null;
    const t = current;
    if (t && t.resolveDepth) {                             // many samples of depth → the one a shader can read
      const zf = t.reversed ? 'depth32float' : 'depth24plus';
      depthDown ??= {};
      const down = depthDown[zf] ??= device.createRenderPipeline({ layout: 'auto', vertex: { module: device.createShaderModule({ code: DEPTH_DOWN }), entryPoint: 'v' }, fragment: { module: device.createShaderModule({ code: DEPTH_DOWN }), entryPoint: 'f', targets: [] }, depthStencil: { format: zf, depthWriteEnabled: true, depthCompare: 'always' } });
      const p = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: t.depthTexture.view, depthLoadOp: 'clear', depthClearValue: t.reversed ? 0 : 1, depthStoreOp: 'store' } });
      p.setPipeline(down);
      p.setBindGroup(0, device.createBindGroup({ layout: down.getBindGroupLayout(0), entries: [{ binding: 0, resource: t.depthView }] }));
      p.draw(3); p.end();
    }
  }
  /** Send what has been drawn. Called for you after every picture <Scene> draws, and before the browser takes the frame. */
  function flush() {
    if (!enc && !pending) return;
    if (pending) begin();                                  // a clear that nothing was drawn after still happens
    end();
    if (cursor) device.queue.writeBuffer(arenaBuffer(), 0, bytes, 0, Math.ceil(cursor / 4) * 4);
    watch?.ending(enc);
    device.queue.submit([enc.finish()]);
    enc = null; cursor = 0; submit++;
  }
  // new data for something this frame has already drawn with: what was drawn goes out first, so it keeps the old
  // (a texture or a target that is let go does the same: commands not yet sent may still draw with it)
  const fresh = (thing) => { if (thing.used === submit && enc) flush(); };
  function setTarget(t = null) {
    if (t === current) return;
    if (pending) begin();
    end();
    current = t; part = null;
  }
  function clear(r = 0, g = 0, b = 0, a = 1, depth = true) { if (lost) return; end(); pending = { color: [r, g, b, a], depth }; encoder(); }

  // ── textures and targets ───────────────────────────────────────────────────
  function sampler(filter, wrap, mipmap, compare, aniso = 1) {
    aniso = mipmap && filter !== 'nearest' && !compare ? Math.max(1, Math.min(16, aniso | 0)) : 1;      // more looks along a slope need every filter to be smooth
    const key = `${filter}|${wrap}|${+mipmap}|${+compare}|${aniso}`;
    let s = samplers.get(key);
    if (!s) {
      const f = filter === 'nearest' ? 'nearest' : 'linear', w = wrap === 'repeat' ? 'repeat' : 'clamp-to-edge';
      s = device.createSampler({ magFilter: f, minFilter: mipmap ? 'linear' : f, mipmapFilter: mipmap ? 'linear' : 'nearest', addressModeU: w, addressModeV: w, addressModeW: w, compare: compare ? 'less-equal' : undefined, maxAnisotropy: aniso });
      s.id = ++ids; samplers.set(key, s);
    }
    return s;
  }
  function mipmaps(t) {
    let p = blits.get(t.gpuFormat);
    if (!p) { const module = device.createShaderModule({ code: BLIT }); blits.set(t.gpuFormat, p = device.createRenderPipeline({ layout: 'auto', vertex: { module, entryPoint: 'v' }, fragment: { module, entryPoint: 'f', targets: [{ format: t.gpuFormat }] } })); }
    const e = device.createCommandEncoder(), smooth = sampler('linear', 'clamp', false, false);
    for (let level = 1; level < t.levels; level++) {
      const r = e.beginRenderPass({ colorAttachments: [{ view: t.tex.createView({ baseMipLevel: level, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }] });
      r.setPipeline(p);
      r.setBindGroup(0, device.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: t.tex.createView({ baseMipLevel: level - 1, mipLevelCount: 1 }) }, { binding: 1, resource: smooth }] }));
      r.draw(3); r.end();
    }
    device.queue.submit([e.finish()]);
  }
  function upload(t, pixels) {
    if (!pixels) return;
    fresh(t);
    if (ArrayBuffer.isView(pixels)) device.queue.writeTexture({ texture: t.tex }, pixels, { bytesPerRow: t.width * TEXEL[t.format], rowsPerImage: t.height }, [t.width, t.height, t.depth || 1]);
    else device.queue.copyExternalImageToTexture({ source: pixels }, { texture: t.tex }, [t.width, t.height]);       // a canvas, an image, a video frame
    if (t.levels > 1) mipmaps(t);
  }
  /** A 2D texture, made now. format: 'rgba8' | 'srgb8' | 'rgba16f' | 'rgba32f' | 'r8' | 'rg8' | 'depth'. compare: true makes a depth texture a shadow sampler. */
  function texture({ width, height, data = null, format = 'rgba8', filter = 'linear', wrap = 'clamp', compare = false, mipmap = false, srgb = false, anisotropy = 1 }) {
    const packed = PACKED[format], isDepth = format === 'depth' || format === 'depth32f', gpuFormat = packed ? packed[1] + (srgb && !packed[5] ? '-srgb' : '') : FORMAT[format] || FORMAT.rgba8;
    let last = data;
    const t = {
      tex: null, view: null, id: 0, width, height, depth: 0, format, gpuFormat, kind: '2d', used: 0,
      levels: packed ? (Array.isArray(data) ? data.length : 1) : mipmap && !isDepth ? Math.floor(Math.log2(Math.max(width, height))) + 1 : 1,
      // what a shader may do with it: F a filtered read, U only a read of the nearest texel, D a depth compare as well
      get reads() { return isDepth ? 'D' : format === 'rgba32f' && !filterFloat ? 'U' : 'F'; },
      sampler: null, exact: null, compare: null,
      /** New pixels, same size. */
      update(pixels) { last = pixels; if (packed) { t.tex?.destroy(); t._make(); } else upload(t, pixels); },
      dispose() { flush(); t.tex?.destroy(); t.tex = null; alive.delete(t); epoch++; },
      _make() {
        if (packed) {                                    // packed for the GPU by the build: handed over as it is, smaller copies and all
          if (!device.features.has(packed[0])) throw new Error(`[clarity-gl] this GPU does not read ${format} pictures (loadTexture() asks first and fetches a kind it does read)`);
          const levels = Array.isArray(last) ? last : [last];
          t.tex = device.createTexture({ size: [width, height], format: gpuFormat, mipLevelCount: levels.length, usage: T.TEXTURE_BINDING | T.COPY_DST });
          const cw = packed[3] || 4, ch = packed[4] || 4;       // a block's size: four by four, but for ASTC's other blocks
          if (width % cw || height % ch) throw new Error(`[clarity-gl] WebGPU takes a packed picture only in whole blocks: ${width} × ${height} is not a whole number of ${cw} × ${ch} blocks (WebGL2 takes it; or pack it at a size that is)`);
          levels.forEach((bytes, i) => { const bw = Math.ceil(Math.max(1, width >> i) / cw), bh = Math.ceil(Math.max(1, height >> i) / ch); device.queue.writeTexture({ texture: t.tex, mipLevel: i }, bytes, { bytesPerRow: bw * packed[2], rowsPerImage: bh }, [bw * cw, bh * ch]); });
          t.view = t.tex.createView(); t.id = ++ids; t.used = 0; epoch++;
          t.sampler = sampler(filter, wrap, levels.length > 1, false, anisotropy); t.exact = sampler('nearest', wrap, false, false);
          return;
        }
        t.tex = device.createTexture({ size: [width, height], format: gpuFormat, mipLevelCount: t.levels, usage: isDepth ? T.RENDER_ATTACHMENT | T.TEXTURE_BINDING : T.RENDER_ATTACHMENT | T.TEXTURE_BINDING | T.COPY_DST | T.COPY_SRC });
        t.view = t.tex.createView(); t.id = ++ids; t.used = 0; epoch++;
        t.sampler = sampler(isDepth ? 'nearest' : filter, wrap, t.levels > 1, false, anisotropy); t.exact = sampler('nearest', wrap, false, false);
        t.compare = isDepth ? sampler(filter, wrap, false, true) : null;
        upload(t, last);
      },
    };
    t._make(); alive.add(t);
    return t;
  }
  /** A block of bytes in three dimensions (format 'r8', or 'rg8' for two values a cell). */
  function texture3D({ size, width = size, height = size, depth = size, data, filter = 'linear', wrap = 'repeat', format = 'r8' }) {
    let last = data;
    const t = {
      tex: null, view: null, id: 0, width, height, depth, format, gpuFormat: FORMAT[format], kind: '3d', used: 0, levels: 1, reads: 'F', sampler: null, exact: null, compare: null,
      update(pixels) { last = pixels; upload(t, pixels); },
      dispose() { flush(); t.tex?.destroy(); t.tex = null; alive.delete(t); epoch++; },
      _make() {
        t.tex = device.createTexture({ size: [width, height, depth], dimension: '3d', format: t.gpuFormat, usage: T.TEXTURE_BINDING | T.COPY_DST });
        t.view = t.tex.createView(); t.id = ++ids; t.used = 0; epoch++;
        t.sampler = sampler(filter, wrap, false, false); t.exact = sampler('nearest', wrap, false, false);
        upload(t, last);
      },
    };
    t._make(); alive.add(t);
    return t;
  }
  // a Texture you described → its twin on the GPU, uploaded when it is new or was touched
  function gpuTexture(t) {
    let g = t._gpu;
    if (!g || g.owner !== me || !g.tex) { g = t._gpu = t.depth ? texture3D({ width: t.width, height: t.height, depth: t.depth, data: t.data, filter: t.filter, wrap: t.wrap, format: t.format }) : texture(t); g.version = t.version; g.owner = me; }
    else if (g.version !== t.version) { g.update(t.data); g.version = t.version; }
    return g;
  }
  /**
   * Something to draw into instead of the screen. Its picture is `.texture`.
   * depth: false | true (a buffer) | 'texture' (readable afterwards as .depthTexture) | 'shadow' (a shadow map: no colour, compared and filtered by the GPU).
   * samples: more than 1 draws with four samples a pixel and settles them into the textures when you move on.
   * reversed (1.11): its depth is reversed (near 1, far 0) and kept as 32-bit floats; render() into it uses
   * the camera's reversedProjection. `t.reversed` says it is.
   */
  function target(width, height, { format = 'rgba16f', depth = false, samples = 0, filter = 'linear', wrap = 'clamp', reversed = false } = {}) {
    width = Math.max(1, width | 0); height = Math.max(1, height | 0);
    const shadow = depth === 'shadow', n = samples > 1 && !shadow && format !== 'rgba32f' ? 4 : 1, rev = !!(reversed && depth && !shadow), zf = rev ? 'depth32float' : 'depth24plus';
    let own = [];
    const t = {
      width, height, texture: null, depthTexture: null, dirty: false, msaaView: null, depthView: null, resolveDepth: false, key: '', reversed: rev,
      dispose() { flush(); own.forEach((x) => x.destroy()); own = []; t.texture?.dispose(); t.depthTexture?.dispose(); alive.delete(t); },
      _make() {
        own.forEach((x) => x.destroy()); own = [];
        const make = (f) => { const x = device.createTexture({ size: [width, height], format: f, sampleCount: n, usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING }); own.push(x); return x.createView(); };
        t.msaaView = n > 1 ? make(t.texture.gpuFormat) : null;
        t.depthView = !depth ? null : n > 1 || !t.depthTexture ? make(zf) : t.depthTexture.view;
        t.resolveDepth = n > 1 && !!t.depthTexture;
        t.key = `${t.texture ? t.texture.gpuFormat : '-'}/${depth ? zf : '-'}/${n}`;
      },
    };
    if (!shadow) t.texture = texture({ width, height, format, filter, wrap });
    if (depth === 'texture' || shadow) t.depthTexture = texture({ width, height, format: rev ? 'depth32f' : 'depth', compare: shadow, filter: shadow ? 'linear' : 'nearest' });
    t._make(); alive.add(t);
    return t;
  }

  // ── programs ───────────────────────────────────────────────────────────────
  const writer = (u) => {
    const at = u.offset >> 2, n = u.length, step = (u.stride || 0) >> 2;
    switch (u.type) {
      case 'float': return n ? (v, o) => { for (let i = 0, m = Math.min(n, v.length); i < m; i++) f32[o + at + i * 4] = v[i]; } : (v, o) => { f32[o + at] = v; };
      case 'int': case 'uint': return n ? (v, o) => { for (let i = 0, m = Math.min(n, v.length); i < m; i++) i32[o + at + i * 4] = v[i]; } : (v, o) => { i32[o + at] = v; };
      case 'bool': return (v, o) => { i32[o + at] = v ? 1 : 0; };
      case 'mat3': return (v, o) => { for (let k = 0, m = Math.min(n || 1, v.length / 9 | 0); k < m; k++) for (let c = 0; c < 3; c++) { const d = o + at + k * 12 + c * 4, s = k * 9 + c * 3; f32[d] = v[s]; f32[d + 1] = v[s + 1]; f32[d + 2] = v[s + 2]; } };
      case 'mat4': case 'mat2': case 'vec4': case 'ivec4': case 'uvec4': {
        const size = u.type === 'mat4' ? 16 : 4, a = u.type[0] === 'i' || u.type[0] === 'u' ? 'i' : 'f', most = size * (n || 1);
        return (v, o) => { const into = a === 'i' ? i32 : f32; if (v.length <= most) into.set(v, o + at); else for (let i = 0; i < most; i++) into[o + at + i] = v[i]; };
      }
      default: {                                           // vec2, vec3 and their whole-number kinds: one at a time, or a row of them with room between
        const size = u.type.endsWith('2') ? 2 : 3, whole = u.type[0] === 'i' || u.type[0] === 'u';
        return (v, o) => { const into = whole ? i32 : f32; for (let k = 0, m = Math.min(n || 1, v.length / size | 0); k < m; k++) for (let c = 0; c < size; c++) into[o + at + k * (step || 4) + c] = v[k * size + c]; };
      }
    }
  };
  function build(mat, points, feedback, sizes) {
    let tr;
    try { tr = translate({ vertex: mat.vertex, fragment: mat.fragment, defines: mat.defines, points, feedback: feedback ? mat.feedback : null, sizes, lookup: feedback ? mat.lookup : null, lines: !!check }); }
    catch (e) { e.shader = { backend: 'webgpu', stage: e.stage || 'link', translated: false, log: e.message, line: e.line, material: mat }; throw e; }      // for tools: the line is one of the GLSL as it was written
    const module = (code, label) => {
      const m = device.createShaderModule({ code, label });
      awaited(m.getCompilationInfo().then((info) => { for (const x of info.messages) if (x.type === 'error') { console.error(`[clarity-gl] the ${label} shader did not become WGSL the GPU accepts: ${x.message}\n${code.split('\n').slice(Math.max(0, x.lineNum - 3), x.lineNum + 1).join('\n')}`); told({ backend: 'webgpu', stage: label, translated: true, log: x.message, line: x.lineNum, source: code, material: mat }); } }).catch(() => {}));
      return m;
    };
    const p = { id: ++ids, tr, bytes: tr.uniformBytes, uniforms: [], builtin: {}, slots: tr.samplers, attributes: tr.attributes, layouts: new Map(), pipelines: new Map(), groups: new Map(), epoch: -1 };
    for (const u of tr.uniforms) { const w = { name: u.name, write: writer(u) }; if (u.name === 'modelMatrix' || u.name === 'viewMatrix' || u.name === 'projectionMatrix' || u.name === 'cameraPosition') p.builtin[u.name] = w.write; else p.uniforms.push(w); }
    if (feedback) p.compute = module(tr.compute, 'compute');
    else { p.vertex = module(tr.vertex, 'vertex'); p.fragment = module(tr.fragment, 'fragment'); }
    stats.programs++;
    return p;
  }
  const keyOf = (mat) => mat._key || (mat._key = Object.entries(mat.defines).map(([k, v]) => `#define ${k} ${v}\n`).join('') + '\u0000' + mat.vertex + '\u0000' + mat.fragment + (mat.feedback ? '\u0000' + Object.keys(mat.feedback).join() : ''));
  function program(mat, points = false) {
    const key = points ? keyOf(mat) + '\u0000points' : keyOf(mat);
    let p = programs.get(key);
    if (!p) programs.set(key, p = build(mat, points, false));
    return p;
  }
  // the textures a draw reads, the layout they ask for, and the group that binds them with the uniforms
  const reading = [];
  let rest = null, stamp = 0;
  function gather(p, uniforms, skin) {
    let sig = '';
    reading.length = 0;
    for (const s of p.slots) {
      let t = null;
      if (s.name === 'tBones') {
        if (skin && skin._stamp !== stamp) { skin._stamp = stamp; skin.update(); }
        rest ??= texture({ width: 4, height: 1, data: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), format: 'rgba32f', filter: 'nearest' });       // a mesh with no skin: one bone that does nothing
        t = skin ? gpuTexture(skin.texture) : rest;
      } else {
        const box = uniforms[s.name], v = box ? (typeof box === 'function' ? box() : box.peek ? box.peek() : box.value) : null;
        t = v ? (v.tex && v.view ? v : v._gpu !== undefined ? gpuTexture(v) : null) : null;       // one the renderer made, or a Texture you described
      }
      if (!t || !t.tex) t = dummy(s.type);
      reading.push(t);
      sig += s.type === 'sampler2DShadow' ? 'D' : t.reads === 'F' ? 'F' : 'U';
    }
    return sig;
  }
  function dummy(type) {
    dummies ??= {};
    if (type === 'sampler3D') return dummies.three ??= texture3D({ size: 1, data: new Uint8Array([0]) });
    if (type === 'sampler2DShadow') return dummies.depth ??= texture({ width: 1, height: 1, format: 'depth', compare: true });
    return dummies.flat ??= texture({ width: 1, height: 1, data: new Uint8Array([0, 0, 0, 255]) });
  }
  function layoutOf(p, sig, compute) {
    let l = p.layouts.get(sig);
    if (l) return l;
    const visibility = compute ? GPUShaderStage.COMPUTE : GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
    const entries = [{ binding: 0, visibility, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: p.bytes } }];
    p.slots.forEach((s, i) => {
      const k = sig[i];
      entries.push({ binding: s.binding, visibility, texture: { sampleType: k === 'D' ? 'depth' : k === 'F' ? 'float' : 'unfilterable-float', viewDimension: DIMENSION[s.type] } });
      entries.push({ binding: s.binding + 1, visibility, sampler: { type: k === 'D' ? 'comparison' : k === 'F' ? 'filtering' : 'non-filtering' } });
    });
    const group = device.createBindGroupLayout({ entries }), groups = [group];
    if (compute) groups.push(device.createBindGroupLayout({ entries: [...p.tr.inputs.map((x) => ({ binding: x.binding, visibility, buffer: { type: 'read-only-storage' } })), ...p.tr.outputs.map((x) => ({ binding: x.binding, visibility, buffer: { type: 'storage' } }))] }));
    p.layouts.set(sig, l = { group, storage: groups[1], pipeline: device.createPipelineLayout({ bindGroupLayouts: groups }) });
    return l;
  }
  function groupOf(p, sig, layout) {
    if (p.epoch !== epoch) { p.groups.clear(); p.epoch = epoch; }
    let key = sig;
    for (const t of reading) key += ':' + t.id;
    let g = p.groups.get(key);
    if (g) return g;
    const entries = [{ binding: 0, resource: { buffer: arenaBuffer(), offset: 0, size: p.bytes } }];
    p.slots.forEach((s, i) => { const t = reading[i], k = sig[i]; entries.push({ binding: s.binding, resource: t.view }, { binding: s.binding + 1, resource: k === 'D' ? t.compare || sampler('linear', 'clamp', false, true) : k === 'F' ? t.sampler : t.exact }); });
    p.groups.set(key, g = device.createBindGroup({ layout: layout.group, entries }));
    return g;
  }
  function feed(p, uniforms, at) {
    const o = at >> 2;
    for (const u of p.uniforms) {
      const box = uniforms[u.name];
      if (!box) continue;
      const v = typeof box === 'function' ? box() : box.peek ? box.peek() : box.value;       // a getter, a signal, or a box with a value
      if (v !== null && v !== undefined) u.write(v, o);
    }
  }

  // ── geometry ───────────────────────────────────────────────────────────────
  function gpuOf(geo) {
    if (geo._gpu && geo._gpu.owner === me && geo._gpu.gen === gen) return geo._gpu;
    const buffers = new Map(), layouts = new Map();
    let index = null;
    return (geo._gpu = {
      owner: me, gen, layouts,
      buffer(name) {
        const a = geo.attributes[name];
        if (a.shared) return gpuOf(a.shared[0]).buffer(a.shared[1]);
        if (a.gpu) return a.gpu;                             // a buffer filled on the GPU itself (cull.js): { handle }
        let b = buffers.get(name);
        if (!b) buffers.set(name, b = { handle: null, version: 0, bytes: 0, used: 0 });
        if (b.version !== a.version) {
          const size = Math.ceil(a.data.byteLength / 4) * 4;
          if (!b.handle || b.bytes !== size) { b.handle?.destroy(); b.handle = device.createBuffer({ size: Math.max(4, size), usage: U.VERTEX | U.STORAGE | U.COPY_DST | U.COPY_SRC }); b.bytes = size; b.used = 0; }
          else fresh(b);
          device.queue.writeBuffer(b.handle, 0, a.data.buffer, a.data.byteOffset, a.data.byteLength);
          b.version = a.version;
        }
        return b;
      },
      index() {
        if (geo.index.gpu) return geo.index.gpu;             // filled on the GPU itself (virtual.js): { handle, format }
        if (!index) index = { handle: null, version: 0, bytes: 0, used: 0, format: 'uint16' };
        if (index.version !== geo.index.version) {
          const d = geo.index.data, size = Math.ceil(d.byteLength / 4) * 4;
          if (!index.handle || index.bytes !== size) { index.handle?.destroy(); index.handle = device.createBuffer({ size: Math.max(4, size), usage: U.INDEX | U.COPY_DST }); index.bytes = size; index.used = 0; }
          else fresh(index);
          if (d.byteLength % 4) { const whole = new Uint8Array(size); whole.set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); device.queue.writeBuffer(index.handle, 0, whole); }
          else device.queue.writeBuffer(index.handle, 0, d.buffer, d.byteOffset, d.byteLength);
          index.version = geo.index.version; index.format = d instanceof Uint32Array ? 'uint32' : 'uint16';
        }
        return index;
      },
      // several attributes side by side in one buffer (a device takes only so many buffers a draw)
      pack(names) {
        const id = names.join('|');
        let b = buffers.get(id), version = '';
        if (!b) buffers.set(id, b = { handle: null, version: '', bytes: 0, used: 0 });
        for (const n of names) version += geo.attributes[n].version + ',';
        if (b.version !== version) {
          const list = names.map((n) => geo.attributes[n]), stride = list.reduce((sum, a) => sum + a.size, 0);
          const count = Math.min(...list.map((a) => Math.floor(a.data.length / a.size))), data = new Float32Array(count * stride);
          let at = 0;
          for (const a of list) { const d = a.data, n = a.size; for (let i = 0; i < count; i++) for (let c = 0; c < n; c++) data[i * stride + at + c] = d[i * n + c]; at += n; }
          if (!b.handle || b.bytes !== data.byteLength) { b.handle?.destroy(); b.handle = device.createBuffer({ size: Math.max(4, data.byteLength), usage: U.VERTEX | U.COPY_DST }); b.bytes = data.byteLength; b.used = 0; }
          else fresh(b);
          device.queue.writeBuffer(b.handle, 0, data);
          b.version = version;
        }
        return b;
      },
      free() { for (const b of buffers.values()) b.handle?.destroy(); index?.handle?.destroy(); buffers.clear(); index = null; geo._gpu = null; },
    });
  }
  // how this geometry's buffers meet this shader's attributes. An attribute the geometry does not have reads one fixed value.
  let fixed = null;
  function vertexLayout(geo, p, wide) {
    const gpu = gpuOf(geo);
    let l = gpu.layouts.get(p.id);
    if (l && l.wide === wide) return l;
    const buffers = [], names = [], missing = [], present = [];
    let key = wide ? 'w' : '';
    for (const at of p.attributes) {
      const a = geo.attributes[at.name];
      if (a) present.push({ at, a, each: !!(a.instanced || wide) }); else { missing.push(at); key += `|${at.location}-`; }
    }
    let groups = present.map((x) => [x]);
    if (groups.length > device.limits.maxVertexBuffers - (missing.length ? 1 : 0)) {
      // more buffers than the device takes in one draw: the attributes that step alike share one (what another geometry works out stays on its own)
      const own = present.filter((x) => x.a.shared || x.a.gpu), rest = present.filter((x) => !x.a.shared && !x.a.gpu), v = rest.filter((x) => !x.each), i = rest.filter((x) => x.each);
      groups = [...own.map((x) => [x]), ...(v.length ? [v] : []), ...(i.length ? [i] : [])];
    }
    for (const g of groups) {
      const attributes = [];
      let stride = 0;
      for (const { at, a } of g) {
        const per = a.size / at.columns;
        for (let c = 0; c < at.columns; c++) attributes.push({ shaderLocation: at.location + c, offset: (stride + c * per) * 4, format: VERTEX[per] });
        stride += a.size; key += `|${at.location}:${a.size}`;
      }
      buffers.push({ arrayStride: stride * 4, stepMode: g[0].each ? 'instance' : 'vertex', attributes });
      names.push(g.length === 1 ? g[0].at.name : g.map((x) => x.at.name)); key += g[0].each ? 'i' : 'v';
    }
    if (missing.length) {
      // no colours given: white; no bones: no weight; a shader written for many copies draws a single mesh as one copy, in place
      const attributes = [];
      for (const at of missing) {
        const one = at.name === 'color' || at.name === 'instanceColor';
        const where = at.columns === 4 ? 0 : one ? 64 : at.name === 'skinWeight' ? 96 : 80;
        for (let c = 0; c < at.columns; c++) attributes.push({ shaderLocation: at.location + c, offset: where + c * 16, format: 'float32x4' });
      }
      buffers.push({ arrayStride: 0, stepMode: 'instance', attributes });
    }
    gpu.layouts.set(p.id, l = { key, buffers, names, fixed: missing.length > 0, wide });
    return l;
  }
  function fixedBuffer() {
    if (fixed) return fixed;
    fixed = device.createBuffer({ size: 112, usage: U.VERTEX | U.COPY_DST });
    device.queue.writeBuffer(fixed, 0, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, /* 64: white */ 1, 1, 1, 1, /* 80: nothing */ 0, 0, 0, 1, /* 96: no weight */ 0, 0, 0, 0]));
    return fixed;
  }

  // ── drawing ────────────────────────────────────────────────────────────────
  const BLEND = {
    add: { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } },
    alpha: { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } },
  };
  function pipelineOf(p, mat, layout, sig, vl, topology, r) {
    const off = mat.polygonOffset, key = `${sig}|${vl.key}|${topology}|${mat.blend || ''}|${+mat.depthTest}${+mat.depthWrite}${+mat.colorWrite}|${mat.cull}|${off ? off[0] + '/' + off[1] : ''}|${r.key}|${r.flip}`;
    let pl = p.pipelines.get(key);
    if (pl) return pl;
    const [colour, depth, samples] = r.key.split('/'), rev = depth === 'depth32float';      // only a reversed target has 32-bit float depth
    if (check) device.pushErrorScope('validation');
    pl = device.createRenderPipeline({
      layout: layout.pipeline,
      vertex: { module: p.vertex, entryPoint: 'main', buffers: vl.buffers },
      fragment: { module: p.fragment, entryPoint: 'main', targets: colour === '-' ? [] : [{ format: colour, blend: mat.blend ? BLEND[mat.blend === 'add' ? 'add' : 'alpha'] : undefined, writeMask: mat.colorWrite ? 15 : 0 }] },
      primitive: { topology, cullMode: mat.cull === 'none' ? 'none' : mat.cull === 'front' ? 'front' : 'back', frontFace: r.flip > 0 ? 'ccw' : 'cw' },
      depthStencil: depth === '-' ? undefined : { format: depth, depthWriteEnabled: !!(mat.depthTest && mat.depthWrite), depthCompare: mat.depthTest ? (rev ? 'greater-equal' : 'less-equal') : 'always', depthBias: off ? Math.round(off[1]) * (rev ? -1 : 1) : 0, depthBiasSlopeScale: off ? off[0] * (rev ? -1 : 1) : 0 },
      multisample: { count: Number(samples) },
    });
    if (check) awaited(device.popErrorScope().then((e) => { if (e) told({ backend: 'webgpu', stage: 'pipeline', log: e.message, material: mat }); }));
    p.pipelines.set(key, pl);
    return pl;
  }
  function drawWith(geo, mat, world, camera, skin) {
    const count = geo.count, copies = geo.instances;
    if (copies !== undefined && copies <= 0) return;
    const isPoints = geo.mode === 'points';
    let p = program(mat, false);
    const wide = isPoints && p.tr.pointSize;               // points with a size: a square for each
    if (wide) { if (copies !== undefined) throw new Error('[clarity-gl] WebGPU: points with a size cannot also be drawn in copies'); p = program(mat, true); }
    const vl = vertexLayout(geo, p, wide), gpu = geo._gpu, held = [];
    for (const name of vl.names) held.push(typeof name === 'string' ? gpu.buffer(name) : gpu.pack(name));
    const index = geo.index && !wide ? gpu.index() : null;
    const sig = gather(p, mat.uniforms, skin), layout = layoutOf(p, sig, false);
    const at = take(p.bytes), r = begin(), o = at >> 2;
    f32[o] = r.reversed ? r.flip * 2 : r.flip; f32[o + 1] = r.h; f32[o + 2] = 2 / r.w; f32[o + 3] = 2 / r.h;      // twice the flip: depth 0 … 1 as it is (a reversed target)
    const b = p.builtin;
    if (world && b.modelMatrix) b.modelMatrix(world, o);
    if (camera) { if (b.viewMatrix) b.viewMatrix(camera.view, o); if (b.projectionMatrix) b.projectionMatrix(r.reversed ? camera.reversedProjection || camera.projection : camera.projection, o); if (b.cameraPosition) b.cameraPosition(camera.position, o); }
    feed(p, mat.uniforms, at);
    const pl = pipelineOf(p, mat, layout, sig, vl, wide ? 'triangle-list' : isPoints ? 'point-list' : geo.mode === 'lines' ? 'line-list' : 'triangle-list', r);
    if (r.pipeline !== pl) { r.setPipeline(pl); r.pipeline = pl; }
    r.setBindGroup(0, groupOf(p, sig, layout), [at]);
    for (const t of reading) t.used = submit;
    let slot = 0;
    for (const h of held) { h.used = submit; r.setVertexBuffer(slot++, h.handle); }
    if (vl.fixed) r.setVertexBuffer(slot, fixedBuffer());
    const told = geo.indirect;                             // how many copies is written in a buffer on the GPU (cull.js)
    if (index) { index.used = submit; r.setIndexBuffer(index.handle, index.format); }
    if (wide) r.draw(6, count);
    else if (told) { if (index) r.drawIndexedIndirect(told, 0); else r.drawIndirect(told, 0); }
    else if (index) r.drawIndexed(count, copies ?? 1);
    else r.draw(count, copies ?? 1);
    if (geo.mode === 'triangles') stats.triangles += (count / 3) * (copies ?? 1);
    stats.calls++;
  }
  const list = [];
  function collect(node) {
    if (!node.visible) return;
    if (node.geometry && node.material) list.push(node);
    for (const c of node.children) collect(c);
  }
  let drawing = null;                                 // the mesh render() is drawing now (renderer.drawing)
  /**
   * Draw a scene. override: draw everything with this one material (a shadow pass);
   * layers: only meshes that share a bit with this mask.
   */
  function render(root, camera, { override = null, layers = 1 } = {}) {
    if (lost) return;
    root.updateWorld(null);
    stamp++;
    list.length = 0; collect(root);
    list.sort((a, b) => (!!a.material.blend - !!b.material.blend) || (a.order - b.order));
    for (const mesh of list) {
      if (!(mesh.layers & layers)) continue;
      if (camera.sees && !camera.sees(mesh)) { stats.culled++; continue; }   // nowhere in this picture
      drawing = mesh;
      drawWith(mesh.geometry, override ? (override.depthOnly && mesh.material.cast) || override : mesh.material, mesh.world, camera, mesh.skin);
    }
    drawing = null;
  }
  /** Draw one geometry with one material, no scene and no camera: full-screen passes, maps drawn from above. */
  function draw(geo, mat) { if (!lost) drawWith(geo, mat, null, null, null); }

  /** @internal — feedback() on WebGPU: the vertex shader of `mat` as a compute pass over `from`, written into `to`. */
  function keep(from, to, mat) {
    if (lost) return;
    const sizes = {};
    for (const [name, a] of Object.entries(from.attributes)) sizes[name] = a.size;
    const key = keyOf(mat) + '\u0000kept' + JSON.stringify(sizes);
    let p = programs.get(key);
    if (!p) programs.set(key, p = build(mat, false, true, sizes));
    const ins = p.tr.inputs.map((x) => gpuOf(from).buffer(x.name)), outs = p.tr.outputs.map((x) => gpuOf(to).buffer(x.attribute));
    const sig = gather(p, mat.uniforms, null), layout = layoutOf(p, sig, true);
    const at = take(p.bytes), o = at >> 2;
    if (pending) begin();
    end(); encoder();
    f32[o] = from.count;
    feed(p, mat.uniforms, at);
    p.kept ??= device.createComputePipeline({ layout: layout.pipeline, compute: { module: p.compute, entryPoint: 'main' } });
    const c = enc.beginComputePass({ timestampWrites: watch?.stamps() });
    c.setPipeline(p.kept);
    c.setBindGroup(0, groupOf(p, sig, layout), [at]);
    c.setBindGroup(1, device.createBindGroup({ layout: layout.storage, entries: [...ins.map((b, i) => ({ binding: p.tr.inputs[i].binding, resource: { buffer: b.handle } })), ...outs.map((b, i) => ({ binding: p.tr.outputs[i].binding, resource: { buffer: b.handle } }))] }));
    c.dispatchWorkgroups(Math.ceil(from.count / 64));
    c.end();
    for (const t of reading) t.used = submit;
    for (const b of ins) b.used = submit;
    for (const b of outs) b.used = submit;
    stats.calls++;
  }

  // the device was taken away (a driver reset, the GPU process fell over): ask for another and make everything again
  async function restore() {
    lost = true; enc = null; pass = null; pending = null; cursor = 0;
    try { await open(); } catch (e) { console.error(e && e.message ? e.message : e); return; }
    if (disposed) return;
    forced = false; gen++; epoch++; stats.restored++; stats.programs = 0;
    programs.clear(); samplers.clear(); blits = new Map(); depthDown = null; fixed = null; arena = null; screen = null; far = null; onto = null;
    configure();
    for (const r of alive) if ('tex' in r) r._make();                                   // textures first: a target is made around its textures
    for (const r of alive) if (!('tex' in r)) r._make();
    lost = false;
    for (const f of whenRestored) { try { f(); } catch (e) { console.error('[clarity-gl] onRestore:', e); } }
  }

  let scratch = null;
  return {
    backend: 'webgpu', gl: null, canvas, stats, texture, texture3D, target, setTarget, viewport, clear, render, draw, program, flush,
    floatTargets: true,
    /** The mesh render() is drawing now, for a uniform given as a function that answers for each mesh in turn. */
    get drawing() { return drawing; },
    /** Whether a target can have reversed depth here (1.11): always, on WebGPU. */
    reversedDepth: true,
    /** Which packed pictures this GPU reads: BC (desktops) and ETC2 (phones). */
    get compressed() { return { bc: device.features.has('texture-compression-bc'), etc: device.features.has('texture-compression-etc2'), astc: device.features.has('texture-compression-astc'), bc7: device.features.has('texture-compression-bc') , rgtc: device.features.has('texture-compression-bc') }; },
    get device() { return device; },
    get lost() { return lost; },
    /** @internal */
    _feedback: keep,
    /** @internal — the encoder this frame's commands are gathered in, with no pass open: for a module that adds passes of its own (cull.js). */
    _commands() { if (pending) begin(); end(); return encoder(); },
    /** @internal — the buffer an attribute of a geometry lives in, with what it holds now: { handle }. */
    _buffer: (geo, name) => gpuOf(geo).buffer(name),
    /** What an attribute holds on the GPU now (after feedback() or compute wrote it), as numbers. Resolves to a Float32Array. */
    async read(geo, name) {
      const b = gpuOf(geo).buffer(name);
      flush();
      const size = Math.max(4, b.bytes), out = device.createBuffer({ size, usage: U.COPY_DST | U.MAP_READ }), e = device.createCommandEncoder();
      e.copyBufferToBuffer(b.handle, 0, out, 0, size);
      device.queue.submit([e.finish()]);
      await out.mapAsync(GPUMapMode.READ);
      const data = new Float32Array(out.getMappedRange().slice(0));
      out.unmap(); out.destroy();
      return data;
    },
    /** @internal — for tests: take the device away as a driver reset would. */
    _lose() { forced = true; lost = true; device.destroy(); },
    /** The picture on the screen as bytes: { width, height, data } RGBA, top row first. */
    pixels() {
      flush();
      scratch ??= document.createElement('canvas'); scratch.width = viewW; scratch.height = viewH;
      const c = scratch.getContext('2d', { willReadFrequently: true });
      c.drawImage(canvas, 0, 0);
      return { width: viewW, height: viewH, data: new Uint8Array(c.getImageData(0, 0, viewW, viewH).data.buffer) };
    },
    /**
     * @internal — for `clarity gpu-check`: the picture on the screen, copied on the GPU itself (no compositor in between).
     * Call it in the turn the picture was drawn in. Resolves to { width, height, data }: RGBA, top row first.
     */
    _grab() {
      flush();
      const w = viewW, h = viewH, row = Math.ceil(w / 64) * 256, out = device.createBuffer({ size: row * h, usage: U.COPY_DST | U.MAP_READ }), e = device.createCommandEncoder();
      e.copyTextureToBuffer({ texture: context.getCurrentTexture() }, { buffer: out, bytesPerRow: row, rowsPerImage: h }, [w, h]);
      device.queue.submit([e.finish()]);
      return out.mapAsync(GPUMapMode.READ).then(() => {
        const src = new Uint8Array(out.getMappedRange()), data = new Uint8Array(w * h * 4), blue = screenFormat[0] === 'b';
        for (let y = 0; y < h; y++) for (let x = 0, i = y * row, o = y * w * 4; x < w; x++, i += 4, o += 4) { data[o] = src[blue ? i + 2 : i]; data[o + 1] = src[i + 1]; data[o + 2] = src[blue ? i : i + 2]; data[o + 3] = alpha ? src[i + 3] : 255; }
        out.unmap(); out.destroy();
        return { width: w, height: h, data };
      });
    },
    /** @internal — a tool that times pictures (inspect.js) looks in, or stops looking (null): { stamps(), ending(encoder) }. What was waiting to be drawn is handed over first. */
    _watch(w) { flush(); watch = w; },
    /** Call `fn` each time the device has come back and everything is on the GPU again. Returns a function that stops it. */
    onRestore(fn) { whenRestored.add(fn); return () => whenRestored.delete(fn); },
    /** The size of the screen in real pixels. */
    setSize(w, h) { const nw = Math.max(1, Math.round(w)), nh = Math.max(1, Math.round(h)); if (nw === viewW && nh === viewH && canvas.width === nw && canvas.height === nh) return; flush(); viewW = canvas.width = nw; viewH = canvas.height = nh; },
    get width() { return onto ? onto.width : viewW; }, get height() { return onto ? onto.height : viewH; },
    /**
     * The screen is somewhere else from now on: one part of a texture that is not the canvas's
     * ({ view, format, fullWidth, fullHeight, x, y, width, height }, the corner from the top left:
     * an eye of a headset). What draws "to the screen" draws there. No argument: the canvas again.
     */
    screen(where = null) {
      if (!current) { if (pending) begin(); end(); }
      if (where && far && (far.w !== where.fullWidth || far.h !== where.fullHeight || far.format !== where.format)) { flush(); far.depth.destroy(); far.msaa?.destroy(); far = null; }      // what was drawn with the old ones goes out first
      onto = where;
    },
    dispose() { disposed = true; try { flush(); } catch { /* the device may be gone */ } for (const r of [...alive]) r.dispose?.(); device.destroy(); },
  };
}

/**
 * For <Scene backend={ webgpu }>: the renderer on WebGPU, or null where there is none
 * (the scene then draws with WebGL2, and says so once in the console when `strict` is not set).
 */
export async function webgpu(canvas, options) {
  try { return await createGPURenderer(canvas, options); }
  catch (e) { if (globalThis.navigator && globalThis.navigator.gpu) console.warn((e && e.message) || e); return null; }
}

export { translate };
