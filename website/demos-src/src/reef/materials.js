// reef/materials.js — the reef's look, injected into three.js' standard materials:
//   • sway:     plants and soft corals move with the current (stronger higher up)
//   • caustics: the dancing light pattern the surface throws on everything that faces up
//   • bleach:   a bleached (white) reef that regains its colour as `bloom` goes 0 → 1
// All reef materials share the same uniforms, so one update per frame drives them all.

import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  uBloom: { value: 0 },          // 0 = bleached reef, 1 = fully restored
  uCaustic: { value: 1 },        // caustics strength (quality setting)
  uSurface: { value: 24 },       // water surface height
  uPulse: { value: 0 },          // brief flash when the reef heals a step
};

const CAUSTIC_GLSL = /* glsl */`
float reefCaustic(vec2 p, float t) {
  // after "Water turbulence" by joltz0r — a few domain-warped sine iterations make the
  // bright, wobbling network that light forms through a moving surface.
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 7.0), 0.0, 1.6);
}
`;

/**
 * A MeshStandardMaterial with the reef shader features.
 * @param {object} params    MeshStandardMaterial parameters
 * @param {object} o
 * @param {number} [o.sway=0]       sway amplitude (world units at 1 m height)
 * @param {number} [o.swayHeight=1] height over which the sway ramps up
 * @param {boolean} [o.caustics=true]
 * @param {boolean} [o.bleach=false]  pale when the reef is bleached
 * @param {number} [o.glow=0]       emissive boost that grows with bloom (bioluminescent tips)
 * @param {number} [o.wag=0]        fish: tail wag amplitude (body along +z, tail at -z)
 * @param {number} [o.wagFreq=8]    fish: wag frequency (rad/s); m.userData.wagSpeed scales it live
 * @param {number} [o.flap=0]       rays: wing flap amplitude (wings along ±x)
 * @param {string} [o.underside]    colour of back faces (a manta's white belly)
 * @param {boolean} [o.ripples]     sand ripples
 */
export function reefMaterial(params = {}, o = {}) {
  const m = new THREE.MeshStandardMaterial(params);
  const sway = o.sway ?? 0;
  const swayH = o.swayHeight ?? 1;
  const caustics = o.caustics !== false;
  const bleach = !!o.bleach;
  const glow = o.glow ?? 0;
  const wag = o.wag ?? 0;
  const flap = o.flap ?? 0;
  const under = o.underside ? new THREE.Color(o.underside) : null;
  const ripples = !!o.ripples;
  m.userData.wagSpeed = { value: 1 };
  m.userData.wagPhase = { value: 0 };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, U);
    shader.uniforms.uSway = { value: sway };
    shader.uniforms.uSwayH = { value: swayH };
    shader.uniforms.uGlow = { value: glow };
    shader.uniforms.uWag = { value: wag };
    shader.uniforms.uWagF = { value: o.wagFreq ?? 8 };
    shader.uniforms.uWagSpeed = m.userData.wagSpeed;
    shader.uniforms.uWagPhase = m.userData.wagPhase;
    shader.uniforms.uFlap = { value: flap };
    if (under) shader.uniforms.uUnder = { value: under };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform float uSway; uniform float uSwayH;
uniform float uWag; uniform float uWagF; uniform float uWagSpeed; uniform float uWagPhase; uniform float uFlap;
varying vec3 vReefPos; varying float vReefUp; varying float vReefH;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 reefBase = vec3(0.0);
#ifdef USE_INSTANCING
  reefBase = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
#endif
reefBase += (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
float reefHt = max(position.y, 0.0) / uSwayH;
vReefH = reefHt;
if (uSway > 0.0) {
  float ph = dot(reefBase.xz, vec2(0.21, 0.17));
  float k = uSway * reefHt * reefHt;
  transformed.x += (sin(uTime * 1.15 + ph + reefHt * 1.7) + 0.35 * sin(uTime * 2.7 + ph * 2.0)) * k;
  transformed.z += cos(uTime * 0.95 + ph * 1.3 + reefHt * 1.2) * k * 0.7;
}
if (uWag > 0.0) {
  float wph = uWagPhase;
  #ifdef USE_INSTANCING
    wph += float(gl_InstanceID) * 1.37;
  #endif
  float body = smoothstep(0.25, -1.0, position.z);
  transformed.x += sin(uTime * uWagF * uWagSpeed + wph - position.z * 2.6) * uWag * (0.15 + body);
}
if (uFlap > 0.0) {
  float ax = abs(position.x);
  transformed.y += sin(uTime * 1.5 + uWagPhase - ax * 0.55) * pow(ax, 1.4) * uFlap;
}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 reefW = vec4(transformed, 1.0);
vec3 reefN = objectNormal;
#ifdef USE_INSTANCING
  reefW = instanceMatrix * reefW;
  reefN = mat3(instanceMatrix) * reefN;
#endif
reefW = modelMatrix * reefW;
vReefPos = reefW.xyz;
vReefUp = normalize(mat3(modelMatrix) * reefN).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uTime; uniform float uBloom; uniform float uCaustic; uniform float uSurface; uniform float uPulse; uniform float uGlow;
${under ? 'uniform vec3 uUnder;' : ''}
varying vec3 vReefPos; varying float vReefUp; varying float vReefH;
${CAUSTIC_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${under ? 'if (!gl_FrontFacing) diffuseColor.rgb = uUnder;' : ''}
${ripples ? `{
  vec2 q = vReefPos.xz;
  float w = sin(q.x * 2.1 + sin(q.y * 0.35) * 2.5 + sin(q.x * 0.17) * 3.0) * 0.5 + 0.5;
  float w2 = sin(q.y * 1.7 + sin(q.x * 0.41) * 2.2) * 0.5 + 0.5;
  diffuseColor.rgb *= 0.86 + 0.14 * mix(w, w2, 0.35);
}` : ''}
${bleach ? `{
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 bleached = mix(vec3(lum), vec3(0.8, 0.79, 0.75), 0.55);
  // the healed area is a ring that spreads outwards from the reef heart as bloom grows
  float healR = uBloom * 165.0;
  float healed = 1.0 - smoothstep(healR - 28.0, healR + 6.0, length(vReefPos.xz));
  diffuseColor.rgb = mix(bleached, diffuseColor.rgb, healed);
}` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
${caustics ? `{
  float depthK = clamp(1.0 - (uSurface - vReefPos.y) / 48.0, 0.15, 1.0);
  float cau = reefCaustic(vReefPos.xz * 0.95 + vec2(17.0, 3.0), uTime * 0.6);
  cau += 0.6 * reefCaustic(vReefPos.xz * 0.53 + vec2(-4.0, 9.0), uTime * 0.43 + 2.0);
  float up = clamp(vReefUp * 0.85 + 0.25, 0.0, 1.0);
  totalEmissiveRadiance += vec3(0.7, 0.95, 1.0) * cau * up * depthK * 0.55 * uCaustic * (diffuseColor.rgb * 0.75 + 0.15);
}` : ''}
${glow > 0 ? `totalEmissiveRadiance += diffuseColor.rgb * uGlow * smoothstep(0.55, 1.0, vReefH) * (0.25 + uBloom * 1.2 + uPulse * 2.0);` : ''}`);
  };
  m.customProgramCacheKey = () => `reef:${sway}:${swayH}:${caustics}:${bleach}:${glow}:${wag}:${flap}:${!!under}:${ripples}`;
  return m;
}

/** Soft round sprite texture (for particles). */
export function dotTexture(size = 64, inner = 0.0) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const r = size / 2;
  const grd = g.createRadialGradient(r, r, r * inner, r, r, r);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
