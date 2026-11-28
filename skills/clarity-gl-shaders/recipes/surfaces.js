// surfaces.js — four finished materials and the studio that lights them, to use as they are or
// to take apart: a glass shell, a coloured liquid seen through it, a force field, and a surface
// that dissolves. None needs a texture, texture coordinates, or the scene's lights.
//
//   const studio = createStudio()                                  // the light, as uniform boxes
//   const [far, near] = glassPair(geometry, studio)                // a hollow glass thing: two nodes, one geometry
//   const tea = new Node(bodyGeometry, liquid(studio, { absorb: [2.3, 9, 22], radius: 0.3 }))
//   world.add(far, tea, near)                                      // far wall, what is inside, near wall
//
//   const shield = forceField({ color: [0.2, 0.9, 2.4] });  shield.hit([0, 1, 0.5])      // where it was struck (world)
//   const ghost = dissolving(studio, { color: [0.6, 0.62, 0.7] });  ghost.amount = 0.4    // 0 whole … 1 gone
//   frame((dt) => { shield.update(dt) })
//
// The studio is the idea worth stealing: instead of an environment map, the room is a function
// (`studio(direction)`: what a mirror sees that way), so every material reflects the same soft
// boxes, and moving a light is changing one uniform.

import { Node, material } from '@clarity-js/gl';
import { NOISE, VORONOI, FRESNEL, FIRE, DISSOLVE } from './chunks.js';

const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/**
 * The light of a small studio: a key lamp, a fill light behind, and the dim room. Colours are
 * linear light (a lamp is 2 … 3, not 1). Returns uniform boxes: share them between materials and
 * change `.value` to move or dim a light.
 */
export function createStudio({ keyDir = [-0.5, 0.62, 0.6], key = [2.1, 1.72, 1.28], fillDir = [0.55, 0.38, -0.75], fill = [1.1, 1.2, 1.5], ambient = [0.03, 0.03, 0.035] } = {}) {
  return { uKeyDir: { value: unit(keyDir) }, uKey: { value: key }, uFillDir: { value: unit(fillDir) }, uFill: { value: fill }, uAmbient: { value: ambient } };
}

/** studio(d): what a mirror sees in direction d. studioLight(N): the light on a matte surface facing N. */
export const STUDIO = /* glsl */`
uniform vec3 uKeyDir; uniform vec3 uKey; uniform vec3 uFillDir; uniform vec3 uFill; uniform vec3 uAmbient;
float softBox(vec3 d, vec3 n, float halfWidth, float halfHeight) {
  float w = dot(d, n);
  if (w <= 0.0) return 0.0;
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), n)), u = cross(n, r);
  vec2 p = vec2(dot(d, r), dot(d, u)) / w;
  return smoothstep(halfWidth, halfWidth * 0.35, abs(p.x)) * smoothstep(halfHeight, halfHeight * 0.6, abs(p.y));
}
vec3 studio(vec3 d) {
  vec3 c = uAmbient * (0.5 + 1.1 * smoothstep(-0.3, 0.9, d.y));
  c += softBox(d, uKeyDir, 0.15, 0.5) * uKey * 5.0;            // a lamp is far brighter than what it lights
  c += softBox(d, uFillDir, 0.1, 0.36) * uFill * 3.5;
  return c;
}
vec3 studioLight(vec3 N) { return uAmbient + uKey * max(dot(N, uKeyDir), 0.0) + uFill * max(dot(N, uFillDir), 0.0) * 0.35; }
`;

/** A vertex shader for any solid thing, single or instanced: world position, normal, local position, depth. */
export const SURFACE_V = /* glsl */`
in vec3 position; in vec3 normal;
in mat4 instanceMatrix;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vL; out float vDepth;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  vW = w.xyz; vN = mat3(m) * normal; vL = position; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;

const GLASS_F = /* glsl */`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 cameraPosition;
uniform vec4 uGlass;                  // mirror at face-on (f0), how solid the face is, how much of this wall shows, unused
uniform vec3 uTint;
${STUDIO}
${FRESNEL}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  if (!gl_FrontFacing) N = -N;
  float F = fresnel(N, V, uGlass.x);
  // clear where you look straight through, a mirror of the room at the edges
  o = vec4(studio(reflect(-V, N)) + uTint * studioLight(N) * 0.05, clamp(F * 1.15 + uGlass.y, 0.0, 1.0) * uGlass.z);
}
`;

/**
 * A hollow glass thing from one closed geometry: the far wall (drawn first, fainter) and the near
 * wall (drawn last). Put what is inside between them in the tree and in `order`.
 * f0: 0.04 is glass, 0.02 water or ice, 0.17 diamond. face: how solid it looks face-on (0.015: thin and clean).
 */
export function glassPair(geometry, studio, { f0 = 0.04, face = 0.015, tint = [0.8, 0.9, 1.0], order = [1, 40] } = {}) {
  const wall = (side, cull) => material({ vertex: SURFACE_V, fragment: GLASS_F, uniforms: { ...studio, uGlass: { value: [f0, face, side, 0] }, uTint: { value: tint } }, blend: 'alpha', depthWrite: false, cull });
  const far = new Node(geometry, wall(0.45, 'front')), near = new Node(geometry, wall(1, 'back'));
  far.order = order[0]; near.order = order[1];
  return [far, near];
}

const LIQUID_F = /* glsl */`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uAbsorb; uniform vec3 uCentre; uniform float uCloud;
${STUDIO}
${FRESNEL}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  // how much liquid the eye looks through here: a round body is thick in the middle, thin at the edge
  float chord = 2.0 * length(vW.xz - uCentre.xz) * clamp(dot(N, V), 0.0, 1.0);
  vec3 through = exp(-uAbsorb * chord);                          // each colour dies at its own rate (Beer's law)
  vec3 behind = uFill * 0.27 + uKey * 0.09 + uAmbient * 1.5;     // the light that comes through from the far side
  vec3 c = behind * through;
  c += uCloud * studioLight(N) * exp(-uAbsorb * 0.08);          // a cloudy liquid also scatters light back
  c += studio(reflect(-V, N)) * fresnel(N, V, 0.02) * 0.25;
  o = vec4(c, 1.0);
}
`;

/**
 * A coloured liquid in a round vessel, lit from behind. absorb: how fast red, green and blue die
 * with depth, per unit of distance: tea [2.3, 9, 22], red wine [1.2, 14, 16], cola [6, 10, 16],
 * sea water [9, 1.6, 0.9], absinthe [5, 0.8, 9]. centre: the axis of the vessel (world x, z).
 * cloud 0 … 1: milk in it. It is solid (not blended): the glass round it does the blending.
 */
export function liquid(studio, { absorb = [2.3, 9, 22], centre = [0, 0, 0], cloud = 0 } = {}) {
  return material({ vertex: SURFACE_V, fragment: LIQUID_F, uniforms: { ...studio, uAbsorb: { value: absorb }, uCentre: { value: centre }, uCloud: { value: cloud } } });
}

const HITS = 4;
const FIELD_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition; uniform float uTime;
uniform vec3 uColor; uniform vec3 uField;      // cells across, how bright the cells are, power
uniform vec4 uHit[${HITS}];                    // where it was struck, and how long ago (seconds; negative: never)
${NOISE}
${VORONOI}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float rim = pow(1.0 - abs(dot(N, V)), 2.5);
  // cells laid on from three sides, so any shape can wear it
  vec3 w = pow(abs(N), vec3(4.0)); w /= w.x + w.y + w.z;
  float wall = voronoi(vL.yz * uField.x).y * w.x + voronoi(vL.zx * uField.x).y * w.y + voronoi(vL.xy * uField.x).y * w.z;
  float cells = (1.0 - smoothstep(0.0, 0.07, wall)) * (0.6 + 0.4 * sin(uTime * 1.7 + vL.y * 4.0));
  float ring = 0.0;
  for (int i = 0; i < ${HITS}; i++) {
    float age = uHit[i].w;
    if (age < 0.0) continue;
    float d = distance(vW, uHit[i].xyz) - age * 2.2;             // a ring that runs outward from the blow
    ring += exp(-d * d * 30.0) * exp(-age * 2.5) * 3.0 + exp(-dot(vW - uHit[i].xyz, vW - uHit[i].xyz) * 6.0) * exp(-age * 9.0) * 4.0;
  }
  float a = (rim * 0.9 + cells * uField.y * (0.25 + rim) + ring) * uField.z;
  o = vec4(uColor * a, 1.0);
}
`;

/**
 * A shield of light: bright at its edge, a faint pattern of cells, and a ring that runs out from
 * wherever it is hit. Additive (draw it under a lens with bloom); give it to any closed shape.
 * color: linear and brighter than 1. Returns the material, with hit(point), update(dt) and `power` on it.
 */
export function forceField({ color = [0.2, 0.9, 2.4], cells = 5, pattern = 0.6, power = 1 } = {}) {
  const hits = new Float32Array(HITS * 4).fill(-1), u = { uTime: { value: 0 }, uColor: { value: color }, uField: { value: [cells, pattern, power] }, uHit: { value: hits } };
  const mat = material({ vertex: SURFACE_V, fragment: FIELD_F, uniforms: u, blend: 'add', depthWrite: false, cull: 'none' });
  let next = 0;
  /** It was struck at this point (world). Four blows can ring at once. */
  mat.hit = (p) => { hits.set([p[0], p[1], p[2], 0], next * 4); next = (next + 1) % HITS; };
  mat.update = (dt) => { u.uTime.value += dt; for (let i = 0; i < HITS; i++) if (hits[i * 4 + 3] >= 0) { hits[i * 4 + 3] += dt; if (hits[i * 4 + 3] > 4) hits[i * 4 + 3] = -1; } };
  Object.defineProperty(mat, 'power', { get: () => u.uField.value[2], set: (v) => { u.uField.value[2] = v; } });
  return mat;
}

const DISSOLVE_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec4 uGone;       // amount 0 … 1, width of the burning edge, grain of the noise, 1: from the bottom up
${STUDIO}
${NOISE}
${FRESNEL}
${FIRE}
${DISSOLVE}
void main() {
  float n = fbm(vL * uGone.z);
  n = mix(n, clamp(vL.y * 0.5 + 0.5 + (n - 0.5) * 0.35, 0.0, 1.0), uGone.w);     // or let it climb, with a ragged front
  if (dissolve(n, uGone.x, uGone.y) < 0.5) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  if (!gl_FrontFacing) N = -N;
  vec3 c = uColor * studioLight(N) + studio(reflect(-V, N)) * fresnel(N, V, 0.04) * 0.3;
  c += fire(0.35 + 0.65 * burn(n, uGone.x, uGone.y)) * burn(n, uGone.x, uGone.y);   // the edge that is going right now glows
  o = vec4(c, 1.0);
}
`;

/**
 * A solid thing that burns away (or, run backwards, appears). color: its matte colour, linear.
 * edge: how wide the glowing edge is; grain: the size of the holes; climb: true to go from the
 * bottom up (for a shape about −1 … 1 tall in its own space) instead of all over at once.
 * Returns the material with `amount` on it: 0 whole … 1 gone.
 */
export function dissolving(studio, { color = [0.6, 0.62, 0.7], edge = 0.06, grain = 3, climb = false } = {}) {
  const gone = [0, edge, grain, climb ? 1 : 0];
  const mat = material({ vertex: SURFACE_V, fragment: DISSOLVE_F, uniforms: { ...studio, uColor: { value: color }, uGone: { value: gone } }, cull: 'none' });
  Object.defineProperty(mat, 'amount', { get: () => gone[0], set: (v) => { gone[0] = Math.max(0, Math.min(1, v)); } });
  return mat;
}
