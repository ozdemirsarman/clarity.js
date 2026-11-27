// dustup/lens.js — how the evening is photographed.
//
//   1. the dust map: every puff, from straight above, added into one small texture
//   2. the key light's shadow map: what the low sun (later the moon) can see of rocks and buggies
//   3. the scene, once, in HDR with a depth texture — the ground and everything on it read
//      both maps, so a wall of dust lays a long shadow across the flat
//   4. the dust itself: a ray-march through the few metres of air it hangs in, lit from the
//      side by the sun, shadowed by rocks and by its own thickness, and caught in headlamps
//   5. bloom, tone mapping and the grade
//
// Built from @clarity-js/gl pieces; nothing here re-renders the scene.

import { createPass, createBloom, createAutoScale, noise3D, material, GLSL } from '@clarity-js/gl';
import { LIGHT } from './glsl.js';
import { SOLID_V, DEPTH_F } from './world.js';

const VOLUME = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tDepth;
uniform sampler3D tBillow;
uniform mat4 uProjInv;
uniform mat4 uViewInv;
uniform vec3 uCam;
uniform vec2 uWind;
uniform vec2 uCar;
uniform float uTime;
${LIGHT}
${GLSL.ign}
vec3 lampsInAir(vec3 p) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    vec3 l = p - uLampPos[i];
    float d2 = dot(l, l);
    if (d2 > 4200.0) continue;
    float cone = mix(1.0, smoothstep(0.86, 0.98, dot(l * inversesqrt(d2), uLampDir[i].xyz)), uLampDir[i].w);
    sum += uLampColor[i] * cone / (1.0 + 0.02 * d2) * mix(0.35, 1.0, uLampDir[i].w);        // a fire lights the smoke less than a lamp lights dust
  }
  return sum;
}
void main() {
  float depth = texture(tDepth, vUv).x;
  vec4 v = uProjInv * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec3 W = (uViewInv * vec4(v.xyz / v.w, 1.0)).xyz;
  vec3 rd = W - uCam; float tMax = length(rd); rd /= tMax;
  // the dust hangs in the first few metres above the flat: march only through that slab
  float t0 = max((TOP - uCam.y) / rd.y, 0.0), t1 = min(-uCam.y / rd.y, tMax);
  if (rd.y > -1e-3 || t1 <= t0) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float ds = (t1 - t0) / float(STEPS);
  float j = ign(gl_FragCoord.xy + fract(uTime * 7.0) * 61.0);
  vec3 drift = vec3(uWind.x, 0.3, uWind.y) * uTime * 0.55;
  float cosT = dot(rd, uSunDir);
  float phase = 0.60 + 0.40 * cosT * cosT + 0.8 * pow(max(cosT, 0.0), 6.0);
  vec3 L = vec3(0.0); float T = 1.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 P = uCam + rd * (t0 + (float(i) + j) * ds);
    if (dustAt(P.xz).r < 0.0008) continue;                    // clear air: nothing to look up
    float billow = texture(tBillow, (P - drift) * 0.085).r * 0.6 + texture(tBillow, (P - drift * 1.7) * 0.27).r * 0.4;
    // the cloud's edge is ragged: look the dust up a little to one side, by the same noise
    vec3 d = dustAt(P.xz + (vec2(billow, texture(tBillow, (P.zxy + drift) * 0.07).r) - 0.5) * 3.0);
    if (d.r < 0.002) continue;
    float top = dustTop(d);
    float rho = dustDensity(d, P.y + (0.5 - billow) * 0.45 * top) * smoothstep(0.18, 0.72, billow) * 2.0;
    rho *= smoothstep(1.0, 3.6, distance(P.xz, uCar));           // the air round your own car stays clear enough to see it
    if (rho < 1e-4) continue;
    float a = 1.0 - exp(-rho * 6.5 * ds);
    // dust scatters light many times: deep inside a cloud it is dimmer, never black
    float tau = dustTau(P);
    float key = sunShadow(P) * max(exp(-tau * 2.2), 0.32 * exp(-tau * 0.25));
    float soot = clamp(d.b / max(d.r, 1e-4), 0.0, 1.0);
    vec3 alb = mix(vec3(0.96, 0.68, 0.41), vec3(0.035, 0.03, 0.03), soot);
    vec3 light = uSunColor * key * phase * 0.66 + uSkyColor * 0.95 + uBounce * 2.0 + lampsInAir(P) * 0.55;
    L += T * a * alb * light;
    T *= 1.0 - a;
    if (T < 0.02) break;
  }
  o = vec4(L, T);
}
`;

const FINAL = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor;
uniform sampler2D tVolume;
uniform sampler2D tBloom;
uniform vec2 uVolTexel;
uniform vec2 uSunSide;
uniform float uGlare;
uniform float uTime;
uniform float uExposure;
uniform float uBloom;
uniform float uDusk;
uniform float uHurt;
${GLSL.aces}
${GLSL.srgb}
${GLSL.hash}
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  // the half-resolution dust, softened on the way up
  vec4 vol = texture(tVolume, vUv) * 0.4 + 0.15 * (texture(tVolume, vUv + uVolTexel) + texture(tVolume, vUv - uVolTexel) + texture(tVolume, vUv + vec2(uVolTexel.x, -uVolTexel.y)) + texture(tVolume, vUv + vec2(-uVolTexel.x, uVolTexel.y)));
  c = c * vol.a + vol.rgb;
  c += texture(tBloom, vUv).rgb * uBloom;
  // the sun is just off the picture, low: it veils the side it shines from
  vec2 q = vUv - 0.5;
  float veil = smoothstep(-0.25, 0.75, dot(q, uSunSide));
  c += vec3(1.0, 0.52, 0.22) * veil * veil * uGlare * 0.085;
  c *= uExposure;
  c = aces(c);
  // grade: gold in the lights and blue in the shadows while the sun is up, colder after
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, c * vec3(1.05, 1.0, 0.92), smoothstep(0.3, 0.9, l) * (1.0 - uDusk) * 0.8);
  c = mix(c, c * vec3(0.90, 0.98, 1.12) + vec3(0.0, 0.003, 0.010), (1.0 - smoothstep(0.0, 0.45, l)) * (0.35 + 0.5 * uDusk));
  c *= 1.0 - dot(q, q) * 0.55;
  c = mix(c, vec3(0.55, 0.05, 0.02), uHurt * smoothstep(0.12, 0.7, dot(q, q) * 2.0) * 0.6);
  c = toSRGB(c);
  c += (hash12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) / 170.0;
  o = vec4(c, 1.0);
}
`;

export function createLens(chase, { quality }) {
  const hi = quality === 'high';
  return function makeEffects({ renderer, scene, camera }) {
    const u = chase.shared, world = chase.world;
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const auto = createAutoScale({ fps: 45, min: 0.6 });
    const dust = renderer.target(chase.DUST_RES, chase.DUST_RES);
    const shadow = renderer.target(chase.SUN_RES, chase.SUN_RES, { depth: 'shadow' });
    u.tDust.value = dust.texture; u.tSun.value = shadow.depthTexture;
    const depthOnly = material({ vertex: SOLID_V, fragment: DEPTH_F, colorWrite: false });
    const billow = renderer.texture3D({ size: 32, data: noise3D(32, 11) });
    const wind = [0, 0], car = [0, 0];

    const volume = createPass(VOLUME, {
      ...u, tDepth: { value: null }, tBillow: { value: billow },
      uProjInv: { value: camera.inverseProjection }, uViewInv: { value: camera.world }, uCam: { value: camera.position }, uWind: { value: wind }, uCar: { value: car },
    }, { defines: { ...chase.defines, STEPS: hi ? (coarse ? 18 : 24) : 12, TOP: '11.0' } });
    const bloom = createBloom(renderer, { levels: hi ? 6 : 5, threshold: 1.0, knee: 0.6, spread: 1.0 });
    const final = createPass(FINAL, {
      tColor: { value: null }, tVolume: { value: null }, tBloom: { value: null }, uVolTexel: { value: [0, 0] },
      uSunSide: { value: [-1, -1] }, uGlare: { value: 1 },
      uTime: u.uTime, uExposure: { value: 1 }, uBloom: { value: 0.5 }, uDusk: { value: 0 }, uHurt: { value: 0 },
    });
    // bloom reads the scene with the dust already in it
    const merge = createPass(/* glsl */`
in vec2 vUv; out vec4 o; uniform sampler2D tColor; uniform sampler2D tVolume;
void main() { vec4 v = texture(tVolume, vUv); o = vec4(texture(tColor, vUv).rgb * v.a + v.rgb, 1.0); }`, { tColor: { value: null }, tVolume: { value: null } });

    let rt = null, volRT = null, mergeRT = null, w = 1, h = 1, dpr = 1;
    function alloc() {
      rt?.dispose(); volRT?.dispose(); mergeRT?.dispose();
      const W = Math.max(2, Math.round(w * dpr * auto.scale)), H = Math.max(2, Math.round(h * dpr * auto.scale));
      rt = renderer.target(W, H, { depth: 'texture', samples: hi ? 4 : 0 });
      volRT = renderer.target(Math.ceil(W / 2), Math.ceil(H / 2));
      mergeRT = renderer.target(Math.ceil(W / 2), Math.ceil(H / 2));
      volume.uniforms.tDepth.value = rt.depthTexture;
      final.uniforms.tColor.value = rt.texture; final.uniforms.tVolume.value = volRT.texture;
      final.uniforms.uVolTexel.value = [1 / volRT.width, 1 / volRT.height];
      merge.uniforms.tColor.value = rt.texture; merge.uniforms.tVolume.value = volRT.texture;
      bloom.setSize(mergeRT.width, mergeRT.height);
    }

    const api = {
      uniforms: { exposure: final.uniforms.uExposure, bloom: final.uniforms.uBloom, hurt: final.uniforms.uHurt },
      /** The render scale the device settled on (1 = full resolution). */
      get scale() { return auto.scale; },
      render(dt) {
        if (!rt || auto.tick(dt)) alloc();
        // 1. the dust map
        renderer.setTarget(dust); renderer.clear(0, 0, 0, 0, false);
        renderer.draw(world.puffs.geometry, world.puffs.material);
        // 2. what the key light sees
        renderer.setTarget(shadow); renderer.clear(0, 0, 0, 0);
        renderer.render(scene, chase.sunCam, { override: depthOnly, layers: chase.OCCLUDER });
        // 3. the scene
        renderer.setTarget(rt); renderer.clear(0, 0, 0, 1);
        renderer.render(scene, camera);
        // 4. the dust in the air
        wind[0] = chase.sim.wind.x; wind[1] = chase.sim.wind.z;
        car[0] = chase.sim.car.x; car[1] = chase.sim.car.z;
        volume.render(renderer, volRT);
        // 5. bloom and the grade
        merge.render(renderer, mergeRT);
        final.uniforms.tBloom.value = bloom.render(mergeRT.texture);
        final.uniforms.uExposure.value = chase.exposure;
        final.uniforms.uDusk.value = chase.sim.dusk;
        final.uniforms.uGlare.value = chase.glare;
        const sx = u.uSunDir.value[0], sz = -u.uSunDir.value[2], sl = Math.hypot(sx, sz) || 1, side = final.uniforms.uSunSide.value;
        side[0] = sx / sl; side[1] = sz / sl;
        final.render(renderer, null);
      },
      setSize(nw, nh) { w = nw; h = nh; alloc(); },
      setPixelRatio(r) { dpr = r; },
      dispose() { rt?.dispose(); volRT?.dispose(); mergeRT?.dispose(); dust.dispose(); shadow.dispose(); billow.dispose(); bloom.dispose(); },
    };
    return api;
  };
}
