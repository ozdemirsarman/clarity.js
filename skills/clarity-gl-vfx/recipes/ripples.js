// ripples.js — a water surface that remembers: drops, wakes and waves that travel, bounce and die away.
//
//   const pond = createRipples(renderer, { size: 128, round: true })
//   pond.drop(0.5, 0.5, 0.04, 0.6)                 // u, v (0 … 1), radius, strength (negative pushes down)
//   frame(() => pond.step())                        // once a frame (twice for faster waves)
//   material({ …, uniforms: { tWater: pond.uniform, uWaterTexel: { value: pond.texel } } })
//
// In the shader (paste WATER): float h = waterHeight(tWater, uv);  vec2 slope = waterSlope(tWater, uv, uWaterTexel);
// A normal for a surface lying in xz: normalize(vec3(-slope.x * k, 1.0, -slope.y * k)).
//
// It is the wave equation on a small float texture that feeds back into itself (createFeedback):
// red is the height (−1 … 1), green how fast it is moving, blue how churned up the water is (foam).
// `round`: the pond is a disc and waves bounce off its rim (a glass, a bowl, a well).
// `spin`: radians a second the water itself turns (a stirred cup carries its ripples round).

import { createFeedback } from '@clarity-js/gl';

const DROPS = 8;

const STEP = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tPrev; uniform vec2 uTexel;
uniform vec4 uDrop[${DROPS}];      // u, v, radius, strength
uniform vec4 uWave;                // speed, damping, foam decay, 1: a round pond
uniform vec2 uTurn;                // the water turns by this much this step: cos, sin
vec2 at(vec2 uv) {
  vec2 c = uv - 0.5;
  if (uWave.w > 0.5 && dot(c, c) > 0.2401) uv = 0.5 + c * (0.49 / length(c));    // the rim sends the wave back
  return texture(tPrev, uv).rg;
}
void main() {
  vec2 c = vUv - 0.5;
  vec2 uv = 0.5 + vec2(c.x * uTurn.x - c.y * uTurn.y, c.x * uTurn.y + c.y * uTurn.x);
  vec2 s = at(uv);
  float foam = texture(tPrev, uv).b;
  float around = (at(uv + vec2(uTexel.x, 0.0)).x + at(uv - vec2(uTexel.x, 0.0)).x + at(uv + vec2(0.0, uTexel.y)).x + at(uv - vec2(0.0, uTexel.y)).x) * 0.25;
  float v = (s.y + (around - s.x) * uWave.x) * uWave.y;
  float h = (s.x + v) * 0.998;                                 // the water wants to lie flat again
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 d = uDrop[i];
    if (d.w == 0.0) continue;
    vec2 q = (vUv - d.xy) / d.z;
    h += d.w * exp(-dot(q, q));
  }
  foam = max(foam * uWave.z, clamp(abs(v) * 14.0 - 0.06, 0.0, 1.0));
  if (uWave.w > 0.5 && dot(c, c) > 0.25) { h = 0.0; v = 0.0; foam = 0.0; }
  o = vec4(clamp(h, -1.0, 1.0), clamp(v, -1.0, 1.0), foam, 1.0);
}
`;

/** Paste into a shader that reads the water. */
export const WATER = /* glsl */`
float waterHeight(sampler2D t, vec2 uv) { return texture(t, uv).r; }
float waterFoam(sampler2D t, vec2 uv) { return texture(t, uv).b; }
// how much the height changes across two pixels of the texture, in x and in y
vec2 waterSlope(sampler2D t, vec2 uv, vec2 texel) {
  return vec2(texture(t, uv + vec2(texel.x, 0.0)).r - texture(t, uv - vec2(texel.x, 0.0)).r,
              texture(t, uv + vec2(0.0, texel.y)).r - texture(t, uv - vec2(0.0, texel.y)).r);
}
`;

/**
 * size: the texture's side in pixels (64 … 256; waves cross it in about size / speed steps).
 * speed 0 … 0.5: how fast waves travel; damping just under 1: how long they live.
 */
export function createRipples(renderer, { size = 128, speed = 0.45, damping = 0.992, foam = 0.97, round = false } = {}) {
  const drops = new Float32Array(DROPS * 4), turn = [1, 0], wave = [speed, damping, foam, round ? 1 : 0];
  const fb = createFeedback(renderer, size, size, STEP, { uDrop: { value: drops }, uWave: { value: wave }, uTurn: { value: turn } }, { filter: 'linear' });
  // heights go below zero, so the texture has to hold floats; a device that cannot draw into one keeps a flat pond
  const alive = !!(renderer.gl.getExtension('EXT_color_buffer_float') || renderer.gl.getExtension('EXT_color_buffer_half_float'));
  let queued = 0;
  fb.clear();
  return {
    /** A uniform box that always holds the water as it is now: give it to the materials that read it. */
    uniform: fb.uniform, texel: [1 / size, 1 / size], size, alive,
    /** A push at (u, v), 0 … 1 across the texture. radius in the same units; strength about −1 … 1. Up to eight a step. */
    drop(u, v, radius = 0.04, strength = 0.5) {
      if (queued >= DROPS) return;
      drops.set([u, v, radius, strength], queued++ * 4);
    },
    /** One step of time. spin: how far the water itself turns this step, in radians. */
    step(spin = 0) {
      turn[0] = Math.cos(spin); turn[1] = Math.sin(-spin);
      if (alive) fb.step();
      if (queued) { drops.fill(0); queued = 0; }
    },
    /** Change how the water behaves while it runs (ice: damping 0.9; a storm: speed up). */
    set speed(v) { wave[0] = v; }, set damping(v) { wave[1] = v; },
    clear() { fb.clear(); },
    dispose() { fb.dispose(); },
  };
}
