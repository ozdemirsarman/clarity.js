// lightkeeper/lens.js — how the night is photographed.
//
//   1. the beam's shadow map: what the lamp can see (rocks, hulls), from the lamp
//   2. the scene, once, in HDR with a depth texture
//   3. the light in the air: a ray-march through the beam's cone only (the ray is clipped
//      to the cone analytically, so every step lands inside the light), with the mist
//      drifting through it and the shadow map carving dark shafts behind every boat
//   4. bloom, tone mapping and the grade
//
// Built from @clarity-js/fx pieces; nothing here re-renders the scene.

import * as THREE from 'three';
import { createPass, createTarget, createBloom, createAutoScale, noiseTexture3D, GLSL } from '@clarity-js/fx';
import { BEAM } from './glsl.js';

const VOLUME = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tDepth;
uniform sampler3D tMist;
uniform mat4 uProjInv;
uniform mat4 uViewInv;
uniform vec3 uCam;
uniform vec3 uBeamColor;
uniform float uBeamPower;
uniform float uFog;
uniform float uStorm;
uniform float uTime;
${BEAM}
${GLSL.ign}
bool inside(vec3 P) { vec3 l = P - uLamp; return dot(l, uBeamDir) > uCone.y * length(l); }
void main() {
  float depth = texture(tDepth, vUv).x;
  vec4 v = uProjInv * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec3 W = (uViewInv * vec4(v.xyz / v.w, 1.0)).xyz;
  vec3 rd = W - uCam; float tMax = length(rd); rd /= tMax; tMax = min(tMax, 460.0);

  // clip the view ray to the cone of light
  float c2 = uCone.y * uCone.y;
  vec3 co = uCam - uLamp;
  float da = dot(rd, uBeamDir), ca = dot(co, uBeamDir);
  float A = da * da - c2, B = 2.0 * (da * ca - c2 * dot(rd, co)), C = ca * ca - c2 * dot(co, co);
  float disc = B * B - 4.0 * A * C;
  float t0 = 0.0, t1 = tMax;
  if (disc <= 0.0 || abs(A) < 1e-7) {
    if (!inside(uCam + rd * tMax * 0.5)) { o = vec4(0.0); return; }
  } else {
    float sq = sqrt(disc);
    float r1 = (-B - sq) / (2.0 * A), r2 = (-B + sq) / (2.0 * A);
    if (r1 > r2) { float s = r1; r1 = r2; r2 = s; }
    float a1 = clamp(r1, 0.0, tMax), a2 = clamp(r2, 0.0, tMax);
    bool i1 = a1 > 1e-3 && inside(uCam + rd * a1 * 0.5);
    bool i2 = a2 - a1 > 1e-3 && inside(uCam + rd * (a1 + a2) * 0.5);
    bool i3 = tMax - a2 > 1e-3 && inside(uCam + rd * (a2 + tMax) * 0.5);
    if (!(i1 || i2 || i3)) { o = vec4(0.0); return; }
    t0 = i1 ? 0.0 : (i2 ? a1 : a2);
    t1 = i3 ? tMax : (i2 ? a2 : a1);
  }
  float span = t1 - t0;
  if (span <= 0.0) { o = vec4(0.0); return; }

  float dt = span / float(STEPS);
  float j = ign(gl_FragCoord.xy + fract(uTime * 7.0) * 61.0);
  vec3 wind = vec3(uTime * 0.9, uTime * 0.12, uTime * 0.5);
  float L = 0.0, T = 1.0;
  float base = 0.040 + uFog * 0.50 + uStorm * 0.08;
  for (int i = 0; i < STEPS; i++) {
    vec3 P = uCam + rd * (t0 + (float(i) + j) * dt);
    vec3 l = P - uLamp; float d = length(l); vec3 ld = l / d;
    float cone = smoothstep(uCone.y, uCone.x, dot(ld, uBeamDir));
    float mist = texture(tMist, (P + wind) * 0.019).r * 0.65 + texture(tMist, (P - wind * 1.7) * 0.061).r * 0.35;
    float rho = base * (0.30 + 1.9 * mist * mist) * exp(-max(P.y, 0.0) * 0.035);
    float E = 1.0 / (1.0 + d * 0.035 + d * d * 0.0006);
    float cosT = dot(rd, ld);
    float phase = 0.55 + 0.34 * (1.0 + cosT * cosT);
    L += cone * cone * E * rho * phase * beamShadow(P) * T * dt;
    T *= exp(-rho * 0.05 * dt);
  }
  // a shoulder: looking straight down the beam adds up a lot of light; let it glow, not burn out
  float lum = uBeamPower * L;
  o = vec4(uBeamColor * (1.0 + uFog * 0.45) * (1.0 - exp(-lum * 0.5)), 1.0 - T);
}
`;

const FINAL = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor;
uniform sampler2D tVolume;
uniform sampler2D tBloom;
uniform vec2 uVolTexel;
uniform float uTime;
uniform float uExposure;
uniform float uBloom;
uniform float uDawn;
uniform float uHurt;
uniform float uStorm;
uniform float uAspect;
${GLSL.aces}
${GLSL.srgb}
${GLSL.hash}
// rain, in the storm: three sheets of slanted streaks; it only shows where there is light to catch
float rain(vec2 uv, float t) {
  float r = 0.0;
  for (int i = 0; i < 3; i++) {
    float f = 1.0 + float(i) * 0.75;
    vec2 p = uv * vec2(46.0, 5.0) * f; p.x += p.y * 1.1; p.y += t * (8.0 + float(i) * 3.5);
    vec2 id = floor(p), fr = fract(p);
    float h = hash12(id + float(i) * 17.3);
    r += smoothstep(0.045, 0.0, abs(fr.x - 0.5 - (h - 0.5) * 0.6)) * smoothstep(0.0, 0.3, fr.y) * smoothstep(1.0, 0.5, fr.y) * step(0.55, h) / f;
  }
  return r;
}
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  // the half-resolution light shafts, softened on the way up
  vec4 vol = texture(tVolume, vUv) * 0.4 + 0.15 * (texture(tVolume, vUv + uVolTexel).rgba + texture(tVolume, vUv - uVolTexel).rgba + texture(tVolume, vUv + vec2(uVolTexel.x, -uVolTexel.y)).rgba + texture(tVolume, vUv + vec2(-uVolTexel.x, uVolTexel.y)).rgba);
  c = c * (1.0 - vol.a * 0.35) + vol.rgb;
  if (uStorm > 0.01) c += rain(vec2(vUv.x * uAspect, vUv.y), uTime) * uStorm * (vec3(0.012, 0.016, 0.024) + vol.rgb * 0.55 + c * 0.25);
  c += texture(tBloom, vUv).rgb * uBloom;
  c *= uExposure;
  c = aces(c);
  // grade: cold shadows at night, a little warmth as the day comes
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, c * vec3(0.90, 1.0, 1.10) + vec3(0.0, 0.004, 0.012), (1.0 - smoothstep(0.0, 0.5, l)) * (1.0 - uDawn * 0.7));
  c = mix(c, c * vec3(1.06, 1.0, 0.94), uDawn * 0.5);
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot(q, q) * 0.62;
  c = mix(c, vec3(0.5, 0.03, 0.02), uHurt * smoothstep(0.15, 0.75, dot(q, q) * 2.0) * 0.6);
  c = toSRGB(c);
  c += (hash12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) / 180.0;
  o = vec4(c, 1.0);
}
`;

export function createLens(night, { quality }) {
  const hi = quality === 'high';
  return function makeEffects({ renderer, scene, camera }) {
    const u = night.shared;
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const auto = createAutoScale({ fps: 45, min: 0.6 });
    const SM = hi ? 768 : 512;
    const shadow = createTarget(SM, SM, { depth: true, type: THREE.UnsignedByteType, filter: THREE.NearestFilter });
    shadow.depthTexture.minFilter = shadow.depthTexture.magFilter = THREE.NearestFilter;
    u.tBeamDepth.value = shadow.depthTexture;
    const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
    const mist = noiseTexture3D(32, 3);

    const volume = createPass(VOLUME, {
      tDepth: { value: null }, tMist: { value: mist },
      uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
      uBeamColor: u.uBeamColor, uBeamPower: u.uBeamPower, uFog: { value: 0 }, uStorm: u.uStorm, uTime: u.uTime,
      uLamp: u.uLamp, uBeamDir: u.uBeamDir, uCone: u.uCone, uBeamVP: u.uBeamVP, uBeamNF: u.uBeamNF, tBeamDepth: u.tBeamDepth,
    }, { defines: { STEPS: hi ? (coarse ? 28 : 40) : 20 } });
    const bloom = createBloom({ levels: hi ? 6 : 5, threshold: 0.9, knee: 0.7, spread: 1.0 });
    const final = createPass(FINAL, {
      tColor: { value: null }, tVolume: { value: null }, tBloom: { value: null }, uVolTexel: { value: new THREE.Vector2() },
      uTime: u.uTime, uExposure: { value: 1.25 }, uBloom: { value: 0.55 }, uDawn: u.uDawn, uHurt: { value: 0 }, uStorm: u.uStorm, uAspect: { value: 1 },
    });
    // bloom reads the scene with the light shafts already in it
    const merge = createPass(/* glsl */`
in vec2 vUv; out vec4 o; uniform sampler2D tColor; uniform sampler2D tVolume;
void main() { o = vec4(texture(tColor, vUv).rgb + texture(tVolume, vUv).rgb, 1.0); }`, { tColor: { value: null }, tVolume: { value: null } });

    let rt = null, volRT = null, mergeRT = null, w = 1, h = 1, dpr = 1;
    function alloc() {
      rt?.dispose(); volRT?.dispose(); mergeRT?.dispose();
      const W = Math.max(2, Math.round(w * dpr * auto.scale)), H = Math.max(2, Math.round(h * dpr * auto.scale));
      rt = createTarget(W, H, { depth: true, samples: hi ? 4 : 0 });
      volRT = createTarget(Math.ceil(W / 2), Math.ceil(H / 2));
      mergeRT = createTarget(Math.ceil(W / 2), Math.ceil(H / 2));
      volume.uniforms.tDepth.value = rt.depthTexture;
      final.uniforms.tColor.value = rt.texture; final.uniforms.tVolume.value = volRT.texture;
      final.uniforms.uVolTexel.value.set(1 / volRT.width, 1 / volRT.height);
      merge.uniforms.tColor.value = rt.texture; merge.uniforms.tVolume.value = volRT.texture;
      bloom.setSize(mergeRT.width, mergeRT.height);
      final.uniforms.uAspect.value = W / H;
    }

    const api = {
      uniforms: { exposure: final.uniforms.uExposure, bloom: final.uniforms.uBloom, hurt: final.uniforms.uHurt },
      /** The render scale the device settled on (1 = full resolution). */
      get scale() { return auto.scale; },
      render(dt) {
        if (!rt || auto.tick(dt)) alloc();
        night.prepare(renderer, dt || 0.016);
        // 1. what the lamp sees
        const fog = scene.fog, bg = scene.background;
        scene.overrideMaterial = depthOnly; scene.fog = null;
        renderer.setRenderTarget(shadow); renderer.clear();
        renderer.render(scene, night.beamCam);
        scene.overrideMaterial = null; scene.fog = fog; scene.background = bg;
        // 2. the scene
        renderer.setRenderTarget(rt); renderer.clear();
        renderer.render(scene, camera);
        // 3. the light in the air
        volume.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
        volume.uniforms.uViewInv.value.copy(camera.matrixWorld);
        volume.uniforms.uCam.value.setFromMatrixPosition(camera.matrixWorld);
        volume.uniforms.uFog.value = night.sim.fog;
        volume.render(renderer, volRT);
        // 4. bloom and the grade
        merge.render(renderer, mergeRT);
        final.uniforms.tBloom.value = bloom.render(renderer, mergeRT.texture);
        final.render(renderer, null);
      },
      setSize(nw, nh) { w = nw; h = nh; alloc(); },
      setPixelRatio(r) { dpr = r; },
      dispose() { rt?.dispose(); volRT?.dispose(); mergeRT?.dispose(); shadow.dispose(); mist.dispose(); volume.dispose(); final.dispose(); merge.dispose(); bloom.dispose(); depthOnly.dispose(); },
    };
    return api;
  };
}
