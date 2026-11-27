// lightkeeper/glsl.js — the two things every surface of the night agrees on: what the sky looks
// like in a given direction, and how much of the beam reaches a point (cone and shadow).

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

/** uniform block + beamCone(P) (0…1, the cone only) and beamShadow(P) (0 or 1). */
export const BEAM = /* glsl */`
uniform vec3 uLamp;
uniform vec3 uBeamDir;
uniform vec2 uCone;            // cos(inner), cos(outer)
uniform mat4 uBeamVP;
uniform vec2 uBeamNF;
uniform sampler2D tBeamDepth;

float beamLin(float z) { return (2.0 * uBeamNF.x * uBeamNF.y) / (uBeamNF.y + uBeamNF.x - (z * 2.0 - 1.0) * (uBeamNF.y - uBeamNF.x)); }
float beamCone(vec3 P) {
  vec3 l = P - uLamp;
  return smoothstep(uCone.y, uCone.x, dot(l / max(length(l), 1e-3), uBeamDir));
}
float beamShadowAt(vec3 P, vec2 off) {
  vec4 c = uBeamVP * vec4(P, 1.0);
  if (c.w <= 0.0) return 1.0;
  vec3 n = c.xyz / c.w * 0.5 + 0.5;
  if (n.x < 0.0 || n.x > 1.0 || n.y < 0.0 || n.y > 1.0) return 1.0;
  float z = texture(tBeamDepth, n.xy + off).r;
  return beamLin(n.z) - 0.55 > beamLin(z) ? 0.0 : 1.0;
}
float beamShadow(vec3 P) { return beamShadowAt(P, vec2(0.0)); }
`;
