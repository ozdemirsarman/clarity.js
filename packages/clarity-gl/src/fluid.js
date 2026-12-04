// @clarity-js/gl — fluid: a body of water that moves when something touches it.
//
//   const pool = fluid(renderer, { size: 256, extent: [8, 8], speed: 1.4, calm: 0.4 });
//   pool.drop(x, z, 0.3, -0.06);                  // a pebble, a diver, a finger on the glass
//   pool.wake(x, z, 0.25, 0.02);                  // something moving through it, every frame
//   frame((dt) => pool.step(dt));
//   surface material: uniforms { tFluid: pool.uniform, uFluidBox: pool.box }, ${FLUID_GLSL}
//
// The water is a height field on the GPU: every cell keeps its height and how fast it is rising,
// and the wave equation moves both on, a fixed number of steps a second, so the waves travel at
// the same speed on every screen. Waves run out to the edge of the pool and come back from it;
// cells marked solid (a pier, a rock, a hull) are walls they come back from too.
//
// One texture holds it all (rgba16f): r the height (metres above rest), g its speed, b and a the
// slope along x and z. FLUID_GLSL has what a shader needs to read it: fluidHeight, fluidNormal,
// and fluidCaustic, the light the waves focus on whatever lies below them.
//
// fluidCPU is the same water in plain JavaScript, step for step: for tests, for rules that need
// to know where the water is (a boat riding on it), and for machines with no GPU.

import { createPass } from './fx.js';
import { Texture } from './gl.js';

const MAX_DROPS = 16;

/** The wave equation, one step, as the GPU runs it (fluidCPU below does the same arithmetic). */
export const FLUID_STEP = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tPrev; uniform sampler2D tSolid;
uniform vec2 uTexel; uniform vec4 uBox; uniform vec4 uRun; uniform vec4 uDrops[${MAX_DROPS}];
// uRun: x the pull of the neighbours (k), y what a step keeps of the motion, z drops this step, w the size of a cell (m)
float solid(vec2 uv) { return texture(tSolid, uv).r; }
// A number as the texture's half floats hold it, rounded here to the nearest one. Left to itself a GPU rounds what it
// writes in its own way, and some cut towards zero: that takes a little off every wave at every step (after a second
// and a half the water was a fifteenth of a wave's height from where it should be). The quarter step on top lands the
// number inside the one it is meant to be, whichever way the GPU then rounds, and however exactly it works out a power of two.
float held(float x) {
  float a = abs(x);
  float q = a < 6.103515625e-5 ? 5.9604644775390625e-8 : exp2(floor(log2(a)) - 10.0);
  return sign(x) * (floor(a / q + 0.5) + 0.25) * q;
}
float heightNear(vec2 uv, float own) {
  vec2 c = clamp(uv, 0.5 * uTexel, 1.0 - 0.5 * uTexel);
  return mix(texture(tPrev, c).r, own, step(0.5, solid(c)));     // a wall gives back what reaches it
}
void main() {
  vec4 c = texture(tPrev, vUv);
  float l = heightNear(vUv - vec2(uTexel.x, 0.0), c.r), r = heightNear(vUv + vec2(uTexel.x, 0.0), c.r);
  float d = heightNear(vUv - vec2(0.0, uTexel.y), c.r), u = heightNear(vUv + vec2(0.0, uTexel.y), c.r);
  float speed = (c.g + uRun.x * (l + r + d + u - 4.0 * c.r)) * uRun.y;
  float h = c.r + speed;
  vec2 p = uBox.xy + vUv * uBox.zw;
  for (int i = 0; i < ${MAX_DROPS}; i++) {
    vec4 drop = uDrops[i];
    float k = max(0.0, 1.0 - length(p - drop.xy) / max(drop.z, 1e-4));
    h += (0.5 - 0.5 * cos(k * 3.14159265)) * drop.w * step(float(i) + 0.5, uRun.z);
  }
  float wall = step(0.5, solid(vUv));
  o = vec4(held(h * (1.0 - wall)), held(speed * (1.0 - wall)), (r - l) / (2.0 * uRun.w), (u - d) / (2.0 * uRun.w));
}
`;

/** What a shader needs to read the water. Declare `uniform sampler2D tFluid; uniform vec4 uFluidBox;` itself. */
export const FLUID_GLSL = /* glsl */`
vec2 fluidUv(vec2 xz) { return (xz - uFluidBox.xy) / uFluidBox.zw; }
float fluidHeight(vec2 xz) { return texture(tFluid, fluidUv(xz)).r; }
vec3 fluidNormal(vec2 xz) { vec4 f = texture(tFluid, fluidUv(xz)); return normalize(vec3(-f.b, 1.0, -f.a)); }
// Light bent by the surface gathers where the slopes converge: a bright web on the floor, depth metres below.
float fluidCaustic(vec2 xz, float depth) {
  vec2 e = uFluidBox.zw / vec2(textureSize(tFluid, 0));
  vec2 uv = fluidUv(xz);
  float sx = texture(tFluid, uv + vec2(e.x / uFluidBox.z, 0.0)).b - texture(tFluid, uv - vec2(e.x / uFluidBox.z, 0.0)).b;
  float sz = texture(tFluid, uv + vec2(0.0, e.y / uFluidBox.w)).a - texture(tFluid, uv - vec2(0.0, e.y / uFluidBox.w)).a;
  float converge = -(sx / (2.0 * e.x) + sz / (2.0 * e.y));
  return clamp(1.0 + converge * depth * 0.75, 0.0, 3.0);
}
`;

function settings({ size = 256, extent = [8, 8], origin = null, speed = 1.4, calm = 0.4, rate = 120 } = {}) {
  size = Math.max(16, Math.min(1024, size | 0));
  const [w, d] = Array.isArray(extent) ? extent : [extent, extent];
  const box = [origin ? origin[0] : -w / 2, origin ? origin[1] : -d / 2, w, d];
  const cell = w / size;
  // waves cross a cell in no less than two steps, or the height field would blow up
  const k = Math.min(0.24, (speed / (rate * cell)) ** 2);
  // the motion loses half its share to the height every swing: squared, so a wave keeps `calm` of its height a second
  const keep = Math.pow(Math.max(0, Math.min(1, calm)), 2 / rate);
  return { size, box, cell, k, keep, rate };
}

/** What solid() gives: a Uint8Array size×size (1 where water cannot be) from a function of (x, z). */
function solidMask(s, solid) {
  const m = new Uint8Array(s.size * s.size);
  if (typeof solid === 'function') for (let j = 0; j < s.size; j++) for (let i = 0; i < s.size; i++) {
    const x = s.box[0] + (i + 0.5) / s.size * s.box[2], z = s.box[1] + (j + 0.5) / s.size * s.box[3];
    m[j * s.size + i] = solid(x, z) ? 1 : 0;
  } else if (solid) m.set(solid.subarray ? solid.subarray(0, m.length) : solid.slice(0, m.length));
  return m;
}

/**
 * A pool of water on the GPU. size: cells across; extent: [width, depth] in metres (centred on
 * origin [x, z], or on 0 0); speed: how fast a wave travels (m/s); calm: what a second leaves of
 * the motion (0 still at once … 1 never); rate: steps a second; solid: (x, z) => true where there is
 * no water, or a mask of size×size bytes.
 * → { texture, uniform, box, size, drop(x, z, radius, height), wake(…), step(dt), setSolid(solid), clear(), dispose() }
 */
export function fluid(renderer, options = {}) {
  const s = settings(options);
  const N = s.size;
  let a = renderer.target(N, N, { format: 'rgba16f', filter: 'linear' }), b = renderer.target(N, N, { format: 'rgba16f', filter: 'linear' });
  const mask = solidMask(s, options.solid);
  const solidTex = new Texture({ width: N, height: N, data: mask.map((v) => v * 255), format: 'r8', filter: 'nearest' });
  const drops = new Float32Array(MAX_DROPS * 4);
  const queue = [];
  const run = [s.k, s.keep, 0, s.cell];
  const pass = createPass(FLUID_STEP, {
    tPrev: { value: null }, tSolid: { value: solidTex }, uTexel: { value: [1 / N, 1 / N] },
    uBox: { value: s.box }, uRun: { value: run }, uDrops: { value: drops },
  });
  const out = { value: a.texture };
  let carry = 0;
  const clear = () => { for (const t of [a, b]) { renderer.setTarget(t); renderer.clear(0, 0, 0, 0); } renderer.setTarget(null); };
  clear();
  const once = () => {
    const n = Math.min(MAX_DROPS, queue.length);
    for (let i = 0; i < n; i++) drops.set(queue[i], i * 4);
    queue.splice(0, n);
    run[2] = n;
    pass.uniforms.tPrev.value = a.texture; pass.render(renderer, b);
    const t = a; a = b; b = t; out.value = a.texture;
    run[2] = 0;
  };
  return {
    size: N, box: { value: s.box }, uniform: out, settings: s,
    get texture() { return a.texture; },
    /** Push the water at (x, z): a bump of `height` metres (below zero: a hollow) over `radius`. */
    drop(x, z, radius = 0.2, height = -0.05) { queue.push([x, z, radius, height]); return this; },
    /** The same, for something that keeps moving through the water: call it every frame. */
    wake(x, z, radius = 0.2, height = 0.01) { if (queue.length < MAX_DROPS) queue.push([x, z, radius, height]); return this; },
    /** Move the water on by dt seconds (at most eight steps a frame: a long pause does not flood it). */
    step(dt = 1 / 60) {
      carry = Math.min(carry + Math.max(0, dt) * s.rate, 8);
      let n = Math.floor(carry); carry -= n;
      if (!n && queue.length) n = 1;
      while (n-- > 0) once();
      renderer.setTarget(null);
      return this;
    },
    /** Exactly n steps of the wave equation, whatever the clock says (tests, a still picture). */
    steps(n) { while (n-- > 0) once(); renderer.setTarget(null); return this; },
    setSolid(solid) { const m = solidMask(s, solid); solidTex.data.set(m.map((v) => v * 255)); solidTex.touch(); return this; },
    clear() { clear(); queue.length = 0; carry = 0; return this; },
    dispose() { a.dispose(); b.dispose(); solidTex.dispose(); },
  };
}

/**
 * The same water in JavaScript, step for step (no GPU): heights you can read where you need them.
 * → { size, box, height: Float32Array, speed: Float32Array, drop(), wake(), step(dt), heightAt(x, z), normalAt(x, z), clear() }
 */
export function fluidCPU(options = {}) {
  const s = settings(options);
  const N = s.size;
  let h = new Float32Array(N * N), v = new Float32Array(N * N), h2 = new Float32Array(N * N), v2 = new Float32Array(N * N);
  // a number as a half float holds it, the nearest one: what the GPU's texture keeps of a height and of a speed (held() in FLUID_STEP)
  const one = new Float32Array(1), bits = new Uint32Array(one.buffer);
  const held = (x) => {
    const a = Math.abs(x);
    if (a < 6.103515625e-5) return Math.sign(x) * Math.floor(a * 16777216 + 0.5) / 16777216 || 0;
    one[0] = x; bits[0] = (bits[0] + 0x1000) & 0xffffe000;                 // ten of the fraction's bits are kept, the rest rounded into them
    return one[0];
  };
  let solid = solidMask(s, options.solid);
  const queue = [];
  let carry = 0;
  const at = (arr, i, j, own) => {
    i = i < 0 ? 0 : i >= N ? N - 1 : i; j = j < 0 ? 0 : j >= N ? N - 1 : j;
    return solid[j * N + i] ? own : arr[j * N + i];
  };
  const once = () => {
    const ds = queue.splice(0, MAX_DROPS);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = j * N + i, c = h[o];
      if (solid[o]) { h2[o] = 0; v2[o] = 0; continue; }
      const speed = (v[o] + s.k * (at(h, i - 1, j, c) + at(h, i + 1, j, c) + at(h, i, j - 1, c) + at(h, i, j + 1, c) - 4 * c)) * s.keep;
      let nh = c + speed;
      if (ds.length) {
        const x = s.box[0] + (i + 0.5) / N * s.box[2], z = s.box[1] + (j + 0.5) / N * s.box[3];
        for (const [dx, dz, r, dh] of ds) { const k = Math.max(0, 1 - Math.hypot(x - dx, z - dz) / Math.max(r, 1e-4)); nh += (0.5 - 0.5 * Math.cos(k * Math.PI)) * dh; }
      }
      h2[o] = held(nh); v2[o] = held(speed);
    }
    [h, h2] = [h2, h]; [v, v2] = [v2, v];
  };
  const sample = (arr, x, z) => {
    const fx = (x - s.box[0]) / s.box[2] * N - 0.5, fz = (z - s.box[1]) / s.box[3] * N - 0.5;
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const g = (a, b) => at(arr, a, b, 0);
    return (g(i, j) * (1 - tx) + g(i + 1, j) * tx) * (1 - tz) + (g(i, j + 1) * (1 - tx) + g(i + 1, j + 1) * tx) * tz;
  };
  return {
    size: N, box: s.box, settings: s,
    get height() { return h; }, get speed() { return v; },
    drop(x, z, radius = 0.2, height = -0.05) { queue.push([x, z, radius, height]); return this; },
    wake(x, z, radius = 0.2, height = 0.01) { if (queue.length < MAX_DROPS) queue.push([x, z, radius, height]); return this; },
    step(dt = 1 / 60) {
      carry = Math.min(carry + Math.max(0, dt) * s.rate, 8);
      let n = Math.floor(carry); carry -= n;
      if (!n && queue.length) n = 1;
      while (n-- > 0) once();
      return this;
    },
    /** Steps of the wave equation, exactly n (for tests that compare with the GPU). */
    steps(n) { while (n-- > 0) once(); return this; },
    heightAt(x, z) { return sample(h, x, z); },
    normalAt(x, z) {
      const e = s.cell, gx = (sample(h, x + e, z) - sample(h, x - e, z)) / (2 * e), gz = (sample(h, x, z + e) - sample(h, x, z - e)) / (2 * e);
      const l = Math.hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l];
    },
    setSolid(next) { solid = solidMask(s, next); return this; },
    clear() { h.fill(0); v.fill(0); queue.length = 0; carry = 0; return this; },
  };
}
