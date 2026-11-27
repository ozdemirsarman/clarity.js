// lightkeeper/glsl.js — the three things every surface of the night agrees on: what the sky looks
// like in a given direction, how much of the beam reaches a point (cone and shadow), and how
// stone, paint and iron answer the lights of the night (moon, lamp, porch, flare, daybreak).

/** uniform block + skyColor(dir, detail). detail 1: stars, moon disc and full clouds. */
export const SKY = /* glsl */`
uniform vec3 uMoonDir;
uniform vec3 uSunDir;
uniform float uDawn;
uniform float uStorm;
uniform float uFlash;
uniform float uSkyTime;
uniform sampler2D tNoise;

float skyHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }

float cloudField(vec2 uv, float detail) {
  vec2 w = vec2(uSkyTime * 0.006, uSkyTime * 0.002);
  float n = texture(tNoise, uv * 0.11 + w).b * 0.62 + texture(tNoise, uv * 0.27 - w * 1.7).b * 0.38;
  if (detail > 0.5) n = n * 0.82 + texture(tNoise, uv * 0.71 + w * 2.6).b * 0.18;
  return n;
}

vec3 skyColor(vec3 d, float detail) {
  float h = clamp(d.y, 0.0, 1.0);
  // night → dawn
  vec3 zen = mix(vec3(0.0035, 0.0065, 0.016), vec3(0.045, 0.10, 0.24), uDawn);
  vec3 hor = mix(vec3(0.017, 0.028, 0.050), vec3(0.30, 0.20, 0.21), uDawn);
  vec3 c = mix(hor, zen, pow(h, 0.42));
  // the sun, still under the horizon, warms the sky around where it will rise
  float sd = max(dot(normalize(vec3(d.x, max(d.y, 0.0) * 0.55, d.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0);
  c += vec3(1.0, 0.42, 0.14) * pow(sd, 5.0) * (1.0 - h) * (1.0 - h) * uDawn * 1.0;
  c += vec3(1.0, 0.72, 0.38) * pow(sd, 40.0) * exp(-h * 14.0) * uDawn * 1.4;

  float m = max(dot(d, uMoonDir), 0.0);
  vec3 moonCol = vec3(0.80, 0.88, 1.0);
  float night = 1.0 - uDawn * 0.85;

  // clouds: a flat deck seen in perspective
  vec2 cuv = d.xz / (d.y + 0.16) * 1.1;
  float cover = mix(0.50, 0.30, uStorm);
  float cn = cloudField(cuv, detail);
  float cl = smoothstep(cover, cover + 0.30, cn) * smoothstep(-0.02, 0.10, d.y);
  float thick = smoothstep(cover + 0.05, cover + 0.45, cn);

  if (detail > 0.5) {
    // stars
    vec3 q = d * 210.0; vec3 cell = floor(q); vec3 f = fract(q) - 0.5;
    float s = skyHash(cell);
    float star = step(0.9925, s) * smoothstep(0.42, 0.0, length(f)) * (0.55 + 0.45 * sin(uSkyTime * (1.5 + s * 5.0) + s * 40.0));
    c += vec3(0.9, 0.95, 1.0) * star * 1.6 * smoothstep(0.02, 0.25, d.y) * (1.0 - cl) * night * night;
    // the moon: a soft disc with a little relief
    float disc = smoothstep(0.99954, 0.99972, m);
    float relief = 0.82 + 0.18 * texture(tNoise, d.xy * 9.0).b;
    c += moonCol * disc * relief * 5.5 * (1.0 - cl * 0.92) * night;
  }
  // halo: wide in haze, wider in storm
  c += moonCol * (pow(m, 260.0) * 0.40 + pow(m, 26.0) * 0.035 + pow(m, 5.0) * 0.008) * night;

  // cloud colour: dark bellies, silver where the moon is behind, ember at dawn
  vec3 cc = mix(vec3(0.012, 0.017, 0.028), vec3(0.030, 0.040, 0.060), 1.0 - thick);
  cc += moonCol * pow(m, 9.0) * (1.0 - thick) * 0.26 * night;
  cc += vec3(1.0, 0.45, 0.20) * pow(sd, 3.0) * (1.0 - thick * 0.6) * uDawn * 0.55;
  cc = mix(cc, vec3(0.22, 0.20, 0.24), uDawn * 0.35);
  cc += vec3(0.75, 0.82, 1.0) * uFlash * (0.35 + 0.65 * thick);
  c = mix(c, cc, cl * 0.94);
  // sea haze on the horizon
  float haze = exp(-h * 22.0);
  c = mix(c, mix(vec3(0.020, 0.030, 0.050), vec3(0.36, 0.25, 0.24), uDawn) + moonCol * pow(m, 4.0) * 0.02, haze * 0.55);
  return c;
}
`;

/** uniform block + beamCone(P) (0…1, the cone only) and beamShadow(P) (1 where the lamp can see P). */
export const BEAM = /* glsl */`
uniform vec3 uLamp;
uniform vec3 uBeamDir;
uniform vec2 uCone;            // cos(inner), cos(outer)
uniform mat4 uBeamVP;
uniform vec2 uBeamNF;
uniform sampler2DShadow tBeamDepth;

float beamCone(vec3 P) {
  vec3 l = P - uLamp;
  return smoothstep(uCone.y, uCone.x, dot(l / max(length(l), 1e-3), uBeamDir));
}
// the lamp's own depth picture answers it; the GPU compares and softens the edge
float beamShadowAt(vec3 P, vec2 off) {
  vec4 c = uBeamVP * vec4(P, 1.0);
  if (c.w <= uBeamNF.x) return 1.0;
  vec2 uv = c.xy / c.w * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 1.0;
  float m = max(c.w - 0.55, uBeamNF.x);                      // c.w is metres along the beam; step back half a metre so nothing shades itself
  float z = (uBeamNF.y + uBeamNF.x - 2.0 * uBeamNF.x * uBeamNF.y / m) / (uBeamNF.y - uBeamNF.x);
  return texture(tBeamDepth, vec3(uv + off, min(z * 0.5 + 0.5, 1.0)));
}
float beamShadow(vec3 P) { return beamShadowAt(P, vec2(0.0)); }
`;

/**
 * Light on solid things. Needs BEAM before it. nightLit(albedo, N, P, V, roughness, metalness)
 * adds up the sky, the moon, the coming sun, the lamp, the porch light and a flare;
 * nightFog(colour, depth) fades it into the night air.
 */
export const LIT = /* glsl */`
uniform vec3 uMoonDir;
uniform vec3 uSunDir;
uniform vec3 uSkyLight;        // each light: colour × strength
uniform vec3 uGroundLight;
uniform vec3 uMoonLight;
uniform vec3 uSunLight;
uniform vec3 uBeamLight;
uniform vec2 uSpot;            // cos(edge), cos(core) of the lamp as surfaces see it
uniform vec3 uPorch;
uniform vec3 uPorchLight;
uniform vec3 uFlare;
uniform vec3 uFlareLight;
uniform vec3 uFogColor;
uniform float uFogDensity;

const float PI = 3.14159265;
// one light on one surface: matte colour plus a highlight (GGX), so wet paint and iron catch the lamp
vec3 shine(vec3 L, vec3 light, vec3 N, vec3 V, vec3 matte, vec3 f0, float a2) {
  float NdL = dot(N, L);
  if (NdL <= 0.0) return vec3(0.0);
  vec3 H = normalize(L + V);
  float NdV = max(dot(N, V), 1e-4), NdH = max(dot(N, H), 0.0), VdH = max(dot(V, H), 0.0);
  float d = NdH * NdH * (a2 - 1.0) + 1.0;
  float D = a2 / (PI * d * d);
  float vis = 0.5 / max(NdL * sqrt(a2 + (1.0 - a2) * NdV * NdV) + NdV * sqrt(a2 + (1.0 - a2) * NdL * NdL), 1e-5);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - VdH, 5.0);
  return light * NdL * (matte / PI + F * D * vis);
}
// a small lamp fades with distance and is gone at its reach
float reach(float d, float far, float decay) { float k = clamp(1.0 - pow(d / far, 4.0), 0.0, 1.0); return k * k / max(pow(d, decay), 0.01); }
vec3 nightLit(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness) {
  vec3 matte = albedo * (1.0 - metalness), f0 = mix(vec3(0.04), albedo, metalness);
  float a = max(roughness, 0.0525); a *= a; float a2 = a * a;
  vec3 c = matte / PI * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y);
  c += shine(uMoonDir, uMoonLight, N, V, matte, f0, a2);
  c += shine(normalize(vec3(uSunDir.x, 0.09, uSunDir.z)), uSunLight, N, V, matte, f0, a2);
  vec3 l = uLamp - P; float d = length(l); l /= d;
  float spot = smoothstep(uSpot.x, uSpot.y, dot(-l, uBeamDir));
  if (spot > 0.0) c += shine(l, uBeamLight * spot * beamShadow(P), N, V, matte, f0, a2);
  l = uPorch - P; d = length(l);
  c += shine(l / d, uPorchLight * reach(d, 16.0, 1.7), N, V, matte, f0, a2);
  l = uFlare - P; d = length(l);
  c += shine(l / d, uFlareLight * reach(d, 60.0, 1.6), N, V, matte, f0, a2);
  return c;
}
vec3 nightFog(vec3 c, float depth) { float f = uFogDensity * depth; return mix(uFogColor, c, exp(-f * f)); }
`;
