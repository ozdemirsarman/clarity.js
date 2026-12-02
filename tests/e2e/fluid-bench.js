// The fluid bench: water stepped on the GPU and checked against fluidCPU, the same arithmetic in
// JavaScript, on WebGL2 and (with ?gpu) on WebGPU. Bundled and opened by tests/e2e/run.mjs; the
// result is left in window.__fluid.

import { createRenderer, fluid, fluidCPU, createPass, readPixels } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const N = 64, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(N, N);
  const out = { backend: renderer.backend };
  // a height, two bytes of it, into the picture: 1/65025 of 1/8 m
  const show = createPass(/* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D tF;
    void main() { float v = clamp(texture(tF, vUv).r * 8.0 + 0.5, 0.0, 1.0); float a = floor(v * 255.0) / 255.0; o = vec4(a, fract(v * 255.0), 0.0, 1.0); }`, { tF: { value: null } });
  const read = async (pool) => {
    show.uniforms.tF.value = pool.texture; show.render(renderer, null);
    const px = await readPixels(renderer), h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const o = (y * N + x) * 4, j = N - 1 - y;                            // top row first; the pool's first row is at the bottom
      h[j * N + x] = ((px.data[o] + px.data[o + 1] / 255) / 255 - 0.5) / 8;
    }
    return h;
  };
  const compare = (got, want) => { let worst = 0, peak = 0; for (let i = 0; i < want.length; i++) { worst = Math.max(worst, Math.abs(got[i] - want[i])); peak = Math.max(peak, Math.abs(want[i])); } return { worst, peak, ratio: worst / Math.max(peak, 1e-9) }; };
  try {
    // 1 · a drop off centre, in open water with walls at the edge of the pool
    const opts = { size: N, extent: [4, 4], speed: 1.2, calm: 0.6, rate: 120 };
    const gpu = fluid(renderer, opts), cpu = fluidCPU(opts);
    for (const p of [gpu, cpu]) p.drop(0.7, -0.5, 0.45, -0.06);
    gpu.steps(1); cpu.steps(1);
    out.first = compare(await read(gpu), cpu.height);
    gpu.steps(59); cpu.steps(59);
    out.ring = compare(await read(gpu), cpu.height);
    gpu.steps(120); cpu.steps(120);
    out.later = compare(await read(gpu), cpu.height);
    // 2 · a wall across the middle with a gap: the wave goes through the gap, nothing stands in the wall
    const wall = (x, z) => Math.abs(z) < 0.12 && Math.abs(x) > 0.3;
    const g2 = fluid(renderer, { ...opts, solid: wall }), c2 = fluidCPU({ ...opts, solid: wall });
    for (const p of [g2, c2]) p.drop(0, -1.2, 0.4, -0.08);
    g2.steps(300); c2.steps(300);
    const h2 = await read(g2);
    out.wall = compare(h2, c2.height);
    let inWall = 0, beyond = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -2 + (i + 0.5) / N * 4, z = -2 + (j + 0.5) / N * 4;
      if (wall(x, z)) inWall = Math.max(inWall, Math.abs(h2[j * N + i]));
      if (z > 0.6 && Math.abs(x) < 0.4) beyond = Math.max(beyond, Math.abs(h2[j * N + i]));
    }
    out.inWall = inWall; out.beyond = beyond;
    for (const p of [gpu, g2]) p.dispose();
  } catch (e) { out.failed = String(e && e.stack || e); }
  window.__fluid = out;
})();
