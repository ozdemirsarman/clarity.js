// reef/materials.js — the reef's look: one lit shader, with the things water does to it switched
// on where they belong:
//   • sway:     plants and soft corals move with the current (stronger higher up)
//   • caustics: the dancing light pattern the surface throws on everything that faces up
//   • bleach:   a bleached (white) reef that regains its colour as `bloom` goes 0 → 1
//   • wag/flap: fish beat their tails and rays their wings, in the vertex shader
// Every reef material shares the same uniform boxes, so one update per frame drives them all.
// The light itself (sun and its shadow, sky, the two lamps, fog) is @clarity-js/gl's LIGHTS.

import { material, LIGHTS, linear } from '@clarity-js/gl';

export const U = {
  uTime: { value: 0 },
  uBloom: { value: 0 },          // 0 = bleached reef, 1 = fully restored
  uCaustic: { value: 1 },        // caustics strength (quality setting)
  uWater: { value: 24 },         // water surface height
  uPulse: { value: 0 },          // brief flash when the reef heals a step
};

export const CAUSTIC = /* glsl */`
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

/** A soft round dot inside a point sprite: alpha from the middle out. `inner`: how much of the middle is solid. */
export const DOT = /* glsl */`
float dot2(vec2 pc, float inner) {
  float t = clamp((length(pc - 0.5) * 2.0 - inner) / (1.0 - inner), 0.0, 1.0);
  return t < 0.35 ? mix(1.0, 0.55, t / 0.35) : mix(0.55, 0.0, (t - 0.35) / 0.65);
}
`;

const VERT = /* glsl */`
in vec3 position;
in vec3 normal;
in vec3 color;
in mat4 instanceMatrix;
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uTime;
uniform vec4 uMove;              // sway, the height it grows over, tail wag, wing flap
uniform vec3 uWagging;           // beats (rad/s), a live speed-up, a phase
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out float vH; out float vUp;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec3 p = position;
  float ht = max(position.y, 0.0) / uMove.y;
  vH = ht;
#ifdef SWAY
  float ph = dot(m[3].xz, vec2(0.21, 0.17)), k = uMove.x * ht * ht;
  p.x += (sin(uTime * 1.15 + ph + ht * 1.7) + 0.35 * sin(uTime * 2.7 + ph * 2.0)) * k;
  p.z += cos(uTime * 0.95 + ph * 1.3 + ht * 1.2) * k * 0.7;
#endif
#ifdef WAG
  float body = smoothstep(0.25, -1.0, position.z);       // the nose leads, the tail swings
  p.x += sin(uTime * uWagging.x * uWagging.y + uWagging.z + float(gl_InstanceID) * 1.37 - position.z * 2.6) * uMove.z * (0.15 + body);
#endif
#ifdef FLAP
  float ax = abs(position.x);
  p.y += sin(uTime * 1.5 + uWagging.z - ax * 0.55) * pow(ax, 1.4) * uMove.w;
#endif
  vec4 w = m * vec4(p, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);
  vec3 n = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal;
  vW = w.xyz; vN = n; vUp = normalize(n).y; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;

const FRAG = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; in float vH; in float vUp; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive; uniform vec3 uUnder;
uniform vec4 uLook;              // roughness, metalness, 1: shadows fall on it, how much its tips glow
uniform float uOpacity;
uniform float uTime; uniform float uBloom; uniform float uCaustic; uniform float uWater; uniform float uPulse;
${LIGHTS}
${CAUSTIC}
void main() {
  vec3 albedo = uColor * vColor;
#ifdef UNDERSIDE
  if (!gl_FrontFacing) albedo = uUnder;
#endif
#ifdef RIPPLES
  {
    vec2 q = vW.xz;
    float w = sin(q.x * 2.1 + sin(q.y * 0.35) * 2.5 + sin(q.x * 0.17) * 3.0) * 0.5 + 0.5;
    float w2 = sin(q.y * 1.7 + sin(q.x * 0.41) * 2.2) * 0.5 + 0.5;
    albedo *= 0.86 + 0.14 * mix(w, w2, 0.35);
  }
#endif
#ifdef BLEACH
  {
    float lum = dot(albedo, vec3(0.299, 0.587, 0.114));
    vec3 bleached = mix(vec3(lum), vec3(0.8, 0.79, 0.75), 0.55);
    // the healed area is a ring that spreads outwards from the reef heart as bloom grows
    float healR = uBloom * 165.0;
    float healed = 1.0 - smoothstep(healR - 28.0, healR + 6.0, length(vW.xz));
    albedo = mix(bleached, albedo, healed);
  }
#endif
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 glow = uEmissive;
#ifdef CAUSTICS
  {
    float depthK = clamp(1.0 - (uWater - vW.y) / 48.0, 0.15, 1.0);
    float cau = reefCaustic(vW.xz * 0.95 + vec2(17.0, 3.0), uTime * 0.6);
    cau += 0.6 * reefCaustic(vW.xz * 0.53 + vec2(-4.0, 9.0), uTime * 0.43 + 2.0);
    float up = clamp(vUp * 0.85 + 0.25, 0.0, 1.0);
    glow += vec3(0.7, 0.95, 1.0) * cau * up * depthK * 0.55 * uCaustic * (albedo * 0.75 + 0.15);
  }
#endif
#ifdef GLOW
  glow += albedo * uLook.w * smoothstep(0.55, 1.0, vH) * (0.25 + uBloom * 1.2 + uPulse * 2.0);
#endif
  vec3 c = shade(albedo, N, vW, normalize(cameraPosition - vW), uLook.x, uLook.y, uLook.z > 0.5 ? sunShadow(vW, N) : 1.0) + glow;
  o = vec4(finish(c, vDepth), uOpacity);
}
`;

/**
 * A lit reef surface.
 * @param {object} lights   the scene's lights (createLights())
 * @param {object} params   { color, emissive, emissiveIntensity, roughness, metalness, opacity, side: 'front' | 'double', receiveShadow }
 * @param {object} o
 * @param {number} [o.sway=0]       sway amplitude (world units at 1 m height)
 * @param {number} [o.swayHeight=1] height over which the sway ramps up
 * @param {boolean} [o.caustics=true]
 * @param {boolean} [o.bleach=false]  pale when the reef is bleached
 * @param {number} [o.glow=0]       emissive boost that grows with bloom (bioluminescent tips)
 * @param {number} [o.wag=0]        fish: tail wag amplitude (body along +z, tail at -z)
 * @param {number} [o.wagFreq=8]    fish: wag frequency (rad/s); material.wagging.value[1] scales it live
 * @param {number} [o.flap=0]       rays: wing flap amplitude (wings along ±x)
 * @param {string} [o.underside]    colour of back faces (a manta's white belly)
 * @param {boolean} [o.ripples]     sand ripples
 */
export function reefMaterial(lights, params = {}, o = {}) {
  const p = { color: '#ffffff', emissive: '#000000', emissiveIntensity: 1, roughness: 1, metalness: 0, opacity: 1, side: 'front', receiveShadow: false, ...params };
  const sway = o.sway ?? 0, glow = o.glow ?? 0, wag = o.wag ?? 0, flap = o.flap ?? 0;
  const defines = {};
  if (sway > 0) defines.SWAY = 1;
  if (wag > 0) defines.WAG = 1;
  if (flap > 0) defines.FLAP = 1;
  if (o.caustics !== false) defines.CAUSTICS = 1;
  if (o.bleach) defines.BLEACH = 1;
  if (glow > 0) defines.GLOW = 1;
  if (o.underside) defines.UNDERSIDE = 1;
  if (o.ripples) defines.RIPPLES = 1;
  const e = linear(p.emissive), k = p.emissiveIntensity;
  const wagging = { value: [o.wagFreq ?? 8, 1, 0] };
  const mat = material({
    vertex: VERT, fragment: FRAG, defines,
    uniforms: {
      ...lights.uniforms, ...U,
      uColor: { value: linear(p.color) }, uEmissive: { value: [e[0] * k, e[1] * k, e[2] * k] }, uUnder: { value: linear(o.underside ?? '#ffffff') },
      uLook: { value: [p.roughness, p.metalness, p.receiveShadow ? 1 : 0, glow] }, uOpacity: { value: p.opacity },
      uMove: { value: [sway, o.swayHeight ?? 1, wag, flap] }, uWagging: wagging,
    },
    cull: p.side === 'double' ? 'none' : 'back',
    blend: p.opacity < 1 ? 'alpha' : null, depthWrite: p.opacity >= 1,
  });
  mat.wagging = wagging;
  return mat;
}
