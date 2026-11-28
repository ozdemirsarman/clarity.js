// lens.js — how the scene is photographed: light brighter than white blooms, then the picture is
// tone-mapped, graded and sent to the screen. Every effect that glows needs this.
//
//   const lens = createLens({ quality: 'high', background: [0.01, 0.012, 0.02] })
//   <Scene effects={ lens } … />
//   lens.look.bloom = 0.7                       // change the look any time: it is read every frame
//   lens.look.flash = [0.4, 0.5, 0.8]           // lightning: light over the whole picture (fade it yourself)
//   lens.look.heat = [0.5, 0.6, 0.2, 1]         // hot air at screen x, y (0 … 1), radius, strength
//   lens.before = ({ renderer, dt }) => pond.step()      // work that needs the renderer, before the scene is drawn
//
// The scene is drawn once into a multisampled HDR target (so materials stay linear: under a lens
// <Scene> tells them not to tone-map themselves), createBloom finds what is brighter than
// `threshold`, and one last pass does the rest. On slow devices createAutoScale lowers the
// resolution of the HDR target until the frame rate holds.

import { createPass, createBloom, createAutoScale, GLSL } from '@clarity-js/gl';

const FINAL = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tBloom;
uniform float uTime;
uniform vec4 uLook;               // exposure, bloom, vignette, grain
uniform vec2 uGrade;              // saturation, contrast
uniform vec3 uShadows; uniform vec3 uLights;
uniform vec3 uFlash;
uniform float uAberration;
uniform vec4 uHeat;               // x, y, radius, strength
uniform float uAspect;
${GLSL.acesHill}
${GLSL.srgb}
${GLSL.hash}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 uv = vUv;
  if (uHeat.w > 0.0) {                                         // hot air bends what is behind it
    vec2 d = (uv - uHeat.xy) * vec2(uAspect, 1.0) / uHeat.z;
    float m = exp(-dot(d, d)) * uHeat.w;
    uv += (vec2(vnoise(vec2(uv.x * 34.0, uv.y * 22.0 - uTime * 2.6)), vnoise(vec2(uv.x * 27.0 + 9.0, uv.y * 19.0 - uTime * 2.1))) - 0.5) * m * 0.014;
  }
  vec2 q = uv - 0.5;
  vec3 c = texture(tColor, uv).rgb;
  if (uAberration > 0.0) {                                     // colours pulled apart towards the edges: a blow, a blast
    vec2 s = q * dot(q, q) * uAberration;
    c = vec3(texture(tColor, uv + s).r, c.g, texture(tColor, uv - s).b);
  }
  c += texture(tBloom, uv).rgb * uLook.y + uFlash;
  c = acesHill(c * uLook.x);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uGrade.x);
  c = (c - 0.5) * uGrade.y + 0.5;
  c *= mix(uShadows, uLights, smoothstep(0.0, 0.7, l));         // one tint for the dark parts, another for the bright
  c *= 1.0 - dot(q, q) * uLook.z;
  c = toSRGB(clamp(c, 0.0, 1.0));
  c += (hash12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * uLook.w;   // a little grain hides banding in dark skies
  o = vec4(c, 1.0);
}
`;

/**
 * quality 'high' | 'low'; background: what the picture is cleared to, linear [r, g, b];
 * threshold, knee: where bloom starts (1 = paper white); levels: how wide it reaches;
 * samples: multisampling of the scene (default 4 on high, none on low); autoScale: false to switch it off;
 * depth: 'texture' if a pass of yours has to read the scene's depth (lens.target.depthTexture).
 * Returns the function <Scene effects> wants, with `look`, `before` and `after` on it.
 */
export function createLens({ quality = 'high', background = [0, 0, 0], threshold = 1, knee = 0.6, levels = null, samples = null, autoScale = true, depth = true } = {}) {
  const hi = quality === 'high';
  const look = {
    exposure: 1, bloom: 0.5, vignette: 0.5, grain: 1 / 170, saturation: 1, contrast: 1,
    shadows: [1, 1, 1], lights: [1, 1, 1], flash: [0, 0, 0], aberration: 0, heat: [0.5, 0.5, 0.2, 0],
  };
  function makeEffects({ renderer, scene, camera }) {
    const auto = autoScale ? createAutoScale({ fps: 45, min: 0.6 }) : { scale: 1, tick: () => false };
    const bloom = createBloom(renderer, { levels: levels ?? (hi ? 6 : 5), threshold, knee });
    const u = {
      tColor: { value: null }, tBloom: { value: null }, uTime: { value: 0 }, uLook: { value: [1, 0.5, 0.5, 0] }, uGrade: { value: [1, 1] },
      uShadows: { value: look.shadows }, uLights: { value: look.lights }, uFlash: { value: look.flash }, uAberration: { value: 0 },
      uHeat: { value: look.heat }, uAspect: { value: 1 },
    };
    const final = createPass(FINAL, u);
    let rt = null, w = 1, h = 1, dpr = 1;
    function alloc() {
      rt?.dispose();
      const W = Math.max(2, Math.round(w * dpr * auto.scale)), H = Math.max(2, Math.round(h * dpr * auto.scale));
      rt = renderer.target(W, H, { depth, samples: samples ?? (hi ? (dpr > 1.5 ? 2 : 4) : 0) });
      u.tColor.value = rt.texture; u.uAspect.value = w / h;
      bloom.setSize(W, H);
      api.target = rt;
    }
    const api = {
      target: null,
      /** The render scale the device settled on (1: full resolution). */
      get scale() { return auto.scale; },
      render(dt) {
        if (!rt || auto.tick(dt)) alloc();
        u.uTime.value += dt;
        makeEffects.before?.({ renderer, scene, camera, dt });
        renderer.setTarget(rt); renderer.clear(background[0], background[1], background[2], 1);
        renderer.render(scene, camera);
        makeEffects.after?.({ renderer, scene, camera, dt, target: rt });
        u.tBloom.value = bloom.render(rt.texture);
        const L = u.uLook.value;
        L[0] = look.exposure; L[1] = look.bloom; L[2] = look.vignette; L[3] = look.grain;
        u.uGrade.value[0] = look.saturation; u.uGrade.value[1] = look.contrast;
        u.uShadows.value = look.shadows; u.uLights.value = look.lights; u.uFlash.value = look.flash; u.uHeat.value = look.heat;
        u.uAberration.value = look.aberration;
        final.render(renderer, null);
      },
      setSize(nw, nh) { w = nw; h = nh; alloc(); },
      setPixelRatio(r) { dpr = r; },
      dispose() { rt?.dispose(); bloom.dispose(); },
    };
    return api;
  }
  makeEffects.look = look;
  /** Called every frame before the scene is drawn, with { renderer, scene, camera, dt }: feedback steps, shadow maps, anything that draws elsewhere. */
  makeEffects.before = null;
  /** Called after the scene is drawn, while its HDR target is still the place being drawn into. */
  makeEffects.after = null;
  return makeEffects;
}
