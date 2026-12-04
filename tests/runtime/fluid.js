/**
 * fluid (@clarity-js/gl): a body of water on the GPU, and fluidCPU, the same water in JavaScript.
 * Here the arithmetic is tried in JavaScript (how fast a wave travels, that the edge and a wall send
 * it back, that a calm pool settles and a still one keeps its waves, that it is the same every time),
 * and the GPU step is put through the GLSL → WGSL translator. That the GPU gets the same numbers
 * as fluidCPU, on WebGL2 and on WebGPU, is tried in tests/e2e ("Fluid:").
 */

import { assert, assertEqual } from './harness.js';
import { fluidCPU, FLUID_STEP, FLUID_GLSL } from '../../packages/clarity-gl/src/fluid.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
// the waves, not the level: a drop leaves its water in the pool, spread flat
const energy = (p) => { const h = p.height, v = p.speed; let m = 0; for (const x of h) m += x; m /= h.length; let e = 0; for (let i = 0; i < h.length; i++) e += (h[i] - m) ** 2 + v[i] * v[i]; return e; };

t('FL1 fluid: a drop spreads as a ring at the speed asked for', () => {
  const pool = fluidCPU({ size: 160, extent: [8, 8], speed: 1.5, calm: 1, rate: 120 });
  pool.drop(0, 0, 0.25, -0.1);
  pool.steps(120);                                     // one second
  // the crest: the highest water along a line out from the drop
  let best = 0, at = 0;
  for (let r = 0.3; r < 3.6; r += 0.02) { const h = Math.abs(pool.heightAt(r, 0)); if (h > best) { best = h; at = r; } }
  assert(at > 1.5 * 0.8 && at < 1.5 * 1.25, 'after a second the ring is about 1.5 m out: ' + at.toFixed(2));
  assert(Math.abs(pool.heightAt(at, 0) - pool.heightAt(0, at)) < 0.2 * best, 'and as far in every direction');
});

t('FL2 fluid: a still pool keeps its waves, a calm one lets them die away, and none of it blows up', () => {
  const still = fluidCPU({ size: 64, extent: [4, 4], speed: 1.2, calm: 1 });
  still.drop(0.4, -0.3, 0.4, -0.08); still.steps(1);
  const e0 = energy(still);
  still.steps(2400);                                   // twenty seconds of waves going to the edge and back
  const e1 = energy(still);
  assert(e1 > e0 * 0.2 && e1 < e0 * 2, 'the waves are still there, no bigger than they began: ' + JSON.stringify([e0, e1]));
  const calm = fluidCPU({ size: 64, extent: [4, 4], speed: 1.2, calm: 0.4 });
  calm.drop(0.4, -0.3, 0.4, -0.08); calm.steps(1);
  const c0 = energy(calm);
  calm.steps(120 * 6);
  assert(energy(calm) < c0 * 0.001, 'six seconds later the calm pool is flat: ' + energy(calm) / c0);
  // too fast for the cells: the step is held where it stays stable
  const quick = fluidCPU({ size: 32, extent: [1, 1], speed: 40, calm: 1 });
  assert(quick.settings.k <= 0.25, 'the pull of the neighbours is held below the limit: ' + quick.settings.k);
  quick.drop(0, 0, 0.2, -0.1); quick.steps(600);
  assert(Number.isFinite(energy(quick)) && energy(quick) < 10, 'and the water does not blow up');
});

t('FL3 fluid: a wall sends the wave back and holds no water; a gap lets it through', () => {
  const wall = (x, z) => Math.abs(z) < 0.12 && Math.abs(x) > 0.3;
  const pool = fluidCPU({ size: 96, extent: [4, 4], speed: 1.2, calm: 1, solid: wall });
  pool.drop(0, -1.2, 0.4, -0.08);
  pool.steps(300);
  let inWall = 0, beyond = 0, behind = 0;
  for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) {
    const x = -2 + (i + 0.5) / 96 * 4, z = -2 + (j + 0.5) / 96 * 4, h = Math.abs(pool.height[j * 96 + i]);
    if (wall(x, z)) inWall = Math.max(inWall, h);
    else if (z > 0.6 && Math.abs(x) < 0.4) beyond = Math.max(beyond, h);
    else if (z > 0.6 && Math.abs(x) > 1.4) behind = Math.max(behind, h);
  }
  assertEqual(inWall, 0, 'nothing stands in the wall');
  assert(beyond > 2e-3, 'through the gap: ' + beyond);
  assert(behind < beyond * 0.5, 'behind the wall, less than through the gap: ' + JSON.stringify([behind, beyond]));
});

t('FL4 fluid: the same drops give the same water; the clock runs whole steps, at most eight a frame', () => {
  const make = () => { const p = fluidCPU({ size: 48, extent: [3, 3] }); p.drop(0.2, 0.1, 0.3, -0.05); p.drop(-0.6, 0.4, 0.2, 0.03); p.steps(77); return p; };
  const a = make(), b = make();
  assertEqual(a.height.join(), b.height.join(), 'the same, number for number');
  const by = (fn) => { const p = fluidCPU({ size: 16, extent: [1, 1], rate: 120, calm: 1 }); p.drop(0, 0, 0.3, -0.1); fn(p); return Array.from(p.height).join(); };
  assertEqual(by((p) => p.step(0)), by((p) => p.steps(1)), 'a drop lands even on a frame with no time: one step');
  assertEqual(by((p) => { p.step(3.5 / 120); p.step(0.5 / 120); }), by((p) => p.steps(4)), 'three and a half steps, then a half: four in all');
  assertEqual(by((p) => p.step(10)), by((p) => p.steps(8)), 'a long pause: eight steps, not twelve hundred');
  const p = make();
  const h = p.heightAt(0, 0), nrm = p.normalAt(0.1, 0);
  assert(Number.isFinite(h) && Math.abs(Math.hypot(...nrm) - 1) < 1e-6, 'heights and normals can be read anywhere');
});

t('FL6 fluid: heights and speeds are kept as the GPU\'s half floats hold them, rounded to the nearest in the step itself (GPUs round what they write in their own ways)', () => {
  const p = fluidCPU({ size: 32, extent: [2, 2], calm: 0.8 });
  p.drop(0.2, -0.1, 0.4, -0.07); p.drop(-0.5, 0.3, 0.2, 0.004);
  // a float is one a half float can hold when the lowest thirteen bits of its fraction are clear, or (below 2^-14) when it is a whole number of 2^-24
  const one = new Float32Array(1), bits = new Uint32Array(one.buffer);
  const half = (x) => { const a = Math.abs(x); if (a < 2 ** -14) return Number.isInteger(a * 2 ** 24); one[0] = x; return (bits[0] & 0x1fff) === 0; };
  let moving = 0, small = 0;
  for (const n of [1, 30, 200]) {
    p.steps(n);
    for (let i = 0; i < p.height.length; i++) {
      assert(half(p.height[i]) && half(p.speed[i]), `after ${n} more steps cell ${i} holds ${p.height[i]} and ${p.speed[i]}`);
      if (p.height[i] !== 0) moving++;
      if (p.speed[i] !== 0 && Math.abs(p.speed[i]) < 2 ** -14) small++;
    }
  }
  assert(moving > 2000 && small > 100, 'the water moved, and some of it slowly enough for the smallest numbers: ' + moving + ', ' + small);
  // the nearest, not the one below: numbers cut towards zero take height off the waves step after step (a third of it in
  // five seconds of this pool). Against the same steps in plain floats, worked out here, the waves are as high
  const still = fluidCPU({ size: 32, extent: [2, 2], calm: 1 }), N = 32, k = still.settings.k;
  still.drop(0, 0, 0.5, -0.05); still.steps(1);
  let h = Float32Array.from(still.height), v = Float32Array.from(still.speed), h2 = new Float32Array(N * N), v2 = new Float32Array(N * N);
  const at = (arr, i, j) => arr[(j < 0 ? 0 : j >= N ? N - 1 : j) * N + (i < 0 ? 0 : i >= N ? N - 1 : i)];
  for (let n = 0; n < 600; n++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, c = h[o], sp = v[o] + k * (at(h, i - 1, j) + at(h, i + 1, j) + at(h, i, j - 1) + at(h, i, j + 1) - 4 * c); h2[o] = c + sp; v2[o] = sp; }
    [h, h2] = [h2, h]; [v, v2] = [v2, v];
  }
  still.steps(600);
  const rms = (a) => Math.sqrt(a.reduce((t, x) => t + x * x, 0) / a.length), kept = rms(still.height) / rms(h);
  assert(kept > 0.97 && kept < 1.03, 'after 600 steps the waves are as high as in plain floats: ' + kept.toFixed(4));
  // the shader does the same, with a quarter step on top so that either way of rounding lands on the number meant
  assert(FLUID_STEP.includes('float held(float x)') && FLUID_STEP.includes('o = vec4(held(h * (1.0 - wall)), held(speed * (1.0 - wall)),') && FLUID_STEP.includes('(floor(a / q + 0.5) + 0.25) * q'), 'the step on the GPU rounds what it writes');
});

t('FL5 fluid: the GPU step and the GLSL for reading the water go through the WGSL translator', () => {
  const vertex = `in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const step = translate({ vertex, fragment: FLUID_STEP });
  assert(step.fragment.includes('uDrops') && step.fragment.includes('array<vec4f, 16>'), 'sixteen drops a step, in the uniforms');
  const reader = translate({ vertex: `in vec3 position; uniform mat4 projectionMatrix; uniform mat4 viewMatrix; out vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragment: `in vec3 vP; out vec4 o; uniform sampler2D tFluid; uniform vec4 uFluidBox; ${FLUID_GLSL}
      void main() { o = vec4(fluidNormal(vP.xz) * 0.5 + 0.5, fluidHeight(vP.xz) + fluidCaustic(vP.xz, 2.0)); }` });
  assert(reader.fragment.includes('textureDimensions'), 'the cell size comes from the texture');
});
