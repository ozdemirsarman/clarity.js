// reef/postfx.js — how the dive is photographed (the "Beautiful" setting): the scene once, in
// HDR; bloom for everything that glows; tone mapping; then a grade — a touch of lens distortion
// at the edges, a vignette, film grain, and a red pulse when the shark bites.
// Built from @clarity-js/gl pieces.

import { createPass, createBloom, GLSL } from '@clarity-js/gl';
import { U } from './materials.js';

// only what is brighter than paper white glows: light sources, pearls, the tips of healed corals
const BRIGHT = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform float uThreshold;
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  o = vec4(c * smoothstep(uThreshold, uThreshold + 0.01, dot(c, vec3(0.2126, 0.7152, 0.0722))), 1.0);
}
`;

const GRADE = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tBloom;
uniform float uTime; uniform float uHurt; uniform float uWarp; uniform float uBloom;
${GLSL.acesHill}
${GLSL.srgb}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 look(vec2 uv) { return toSRGB(acesHill(texture(tColor, uv).rgb + texture(tBloom, uv).rgb * uBloom)); }
void main() {
  vec2 uv = vUv;
  vec2 c = uv - 0.5;
  // water: a gentle wobble that grows towards the edges
  uv += vec2(sin(uv.y * 18.0 + uTime * 1.3), cos(uv.x * 16.0 + uTime * 1.1)) * 0.0014 * (0.4 + dot(c, c) * 3.0 + uWarp);
  float ca = 0.0022 * (dot(c, c) * 4.0 + uHurt * 2.0);
  vec3 col = vec3(look(uv + c * ca).r, look(uv).g, look(uv - c * ca).b);
  float vig = smoothstep(0.95, 0.25, length(c * vec2(1.1, 1.25)));
  col *= mix(0.55, 1.0, vig);
  col = mix(col, col * vec3(1.6, 0.35, 0.35), uHurt * (1.0 - vig * 0.6));
  col += (hash(uv * 900.0 + uTime) - 0.5) * 0.025;
  o = vec4(col, 1.0);
}
`;

export function makeEffects({ renderer, scene, camera }) {
  const bright = createPass(BRIGHT, { tColor: { value: null }, uThreshold: { value: 1.25 } });
  const bloom = createBloom(renderer, { levels: 5, threshold: 0, knee: 1e-4, spread: 1 });
  const grade = createPass(GRADE, { tColor: { value: null }, tBloom: { value: null }, uTime: U.uTime, uHurt: { value: 0 }, uWarp: { value: 0 }, uBloom: { value: 0.55 } });

  let rt = null, half = null, w = 1, h = 1, dpr = 1;
  function alloc() {
    rt?.dispose(); half?.dispose();
    const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr));
    rt = renderer.target(W, H, { depth: true, samples: dpr > 1.5 ? 2 : 4 });
    half = renderer.target(Math.ceil(W / 2), Math.ceil(H / 2));
    bright.uniforms.tColor.value = rt.texture; grade.uniforms.tColor.value = rt.texture;
    bloom.setSize(half.width * 2, half.height * 2);      // the glow's first step stays at half size: tight around small lights
  }

  return {
    bloom, grade,
    render() {
      if (!rt) alloc();
      renderer.setTarget(rt); renderer.clear(0, 0, 0, 1);
      renderer.render(scene, camera);
      bright.render(renderer, half);
      grade.uniforms.tBloom.value = bloom.render(half.texture);
      grade.render(renderer, null);
    },
    setSize(nw, nh) { w = nw; h = nh; alloc(); },
    setPixelRatio(r) { dpr = r; },
    dispose() { rt?.dispose(); half?.dispose(); bloom.dispose(); },
  };
}
