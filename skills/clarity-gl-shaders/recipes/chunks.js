// chunks.js — small pieces of GLSL to paste into your own shaders: `${NOISE}` inside a template string.
// GLSL ES 3.00, no textures needed. Each chunk says what it gives you; paste a chunk once per shader.
//
//   import { NOISE, VORONOI, FRESNEL, FIRE, ROT } from './chunks.js'
//   const fragment = `… ${NOISE} … float n = fbm(p.xz * 3.0); …`

/** hash11/12/13/22 · vnoise(vec2|vec3) 0…1 · fbm(vec2|vec3) 0…1 (four octaves) */
export const NOISE = /* glsl */`
float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec2 hash22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.9375; }
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.9375; }
`;

/** voronoi(vec2) → x: distance to the nearest cell point, y: distance to the nearest cell wall (cracks, scales, frost). Needs NOISE. */
export const VORONOI = /* glsl */`
vec2 voronoi(vec2 p) {
  vec2 n = floor(p), f = fract(p), mg, mr; float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), r = g + hash22(n + g) - f; float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  float wall = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(float(i), float(j)), r = g + hash22(n + g) - f;
    if (dot(mr - r, mr - r) > 1e-5) wall = min(wall, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return vec2(sqrt(md), wall);
}
`;

/** rot(a): a 2×2 turn. `p.xz = rot(t) * p.xz;` */
export const ROT = /* glsl */`
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

/** fresnel(N, V, f0): how mirror-like a surface is at this angle (Schlick). Glass and water: f0 ≈ 0.02 … 0.04. */
export const FRESNEL = /* glsl */`
float fresnel(vec3 N, vec3 V, float f0) { float c = 1.0 - clamp(dot(N, V), 0.0, 1.0), c2 = c * c; return f0 + (1.0 - f0) * c2 * c2 * c; }
`;

/**
 * fire(t): the colour of a flame from its coldest edge (0) to its hottest core (1), as linear light
 * brighter than white (so bloom picks it up). spirit(t): the blue of burning alcohol or gas.
 */
export const FIRE = /* glsl */`
vec3 fire(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c = mix(vec3(0.0), vec3(0.9, 0.08, 0.01), smoothstep(0.0, 0.25, t));
  c = mix(c, vec3(2.6, 0.62, 0.06), smoothstep(0.2, 0.55, t));
  c = mix(c, vec3(4.2, 2.3, 0.55), smoothstep(0.5, 0.8, t));
  return mix(c, vec3(6.0, 5.2, 3.6), smoothstep(0.8, 1.0, t));
}
vec3 spirit(float t) {
  t = clamp(t, 0.0, 1.0);
  return mix(vec3(0.02, 0.06, 0.5), vec3(0.5, 1.3, 4.0), t * t) * smoothstep(0.0, 0.2, t);
}
`;

/**
 * dissolve(n, amount, edge): 1 where the surface is still there, 0 where it is gone; `n` is any
 * noise 0…1 and `amount` goes 0 → 1. burn(n, amount, edge): 1 in the thin band that is going right now
 * (give it a hot colour). The same pair grows things: frost over glass, rust, moss.
 */
export const DISSOLVE = /* glsl */`
float dissolve(float n, float amount, float edge) { return smoothstep(amount - edge, amount + edge, n * (1.0 - 2.0 * edge) + edge); }
float burn(float n, float amount, float edge) { float d = n * (1.0 - 2.0 * edge) + edge - amount; return smoothstep(edge * 2.0, 0.0, abs(d)) * step(0.001, amount) * step(amount, 0.999); }
`;

/** triplanar(P, N, scale): noise laid on a shape from three sides, so it needs no texture coordinates. Needs NOISE. */
export const TRIPLANAR = /* glsl */`
float triplanar(vec3 P, vec3 N, float scale) {
  vec3 w = pow(abs(N), vec3(4.0)); w /= w.x + w.y + w.z;
  return fbm(P.yz * scale) * w.x + fbm(P.zx * scale) * w.y + fbm(P.xy * scale) * w.z;
}
`;

/** palette(t, a, b, c, d): Inigo Quilez's cosine palette: a + b·cos(2π(c·t + d)). One line gives a whole range of colours. */
export const PALETTE = /* glsl */`
vec3 palette(float t, vec3 a, vec3 b, vec3 c, vec3 d) { return a + b * cos(6.28318 * (c * t + d)); }
`;
