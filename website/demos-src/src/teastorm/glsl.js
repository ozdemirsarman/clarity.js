// teastorm/glsl.js — the room the glass stands in, and how tea, glass, porcelain and wood answer its light.
//
// ROOM is shared by every material here: two soft boxes (a warm lamp in front, a cooler one
// behind), the dim room itself, and the two lights the weather adds: lightning and fire.
// The noise, the cell pattern and the Fresnel term come from the skill pack's shader chunks.

import { NOISE, VORONOI, FRESNEL } from '../../../../skills/clarity-gl-shaders/recipes/chunks.js';
import { WATER } from '../../../../skills/clarity-gl-vfx/recipes/ripples.js';

export const CORE = 0.07;                 // how wide the middle of the whirlpool is

export const ROOM = /* glsl */`
uniform float uTime;
uniform vec3 uKeyDir; uniform vec3 uKey;          // the lamp: towards it, and its light
uniform vec3 uBackDir; uniform vec3 uBack;        // the light behind the glass, which the tea glows in
uniform vec3 uAmbient;
uniform vec4 uFlash; uniform vec3 uFlashPos;      // lightning: colour × strength, and where it is
uniform vec3 uFireLight;                          // the flambé, as a lamp just above the tea
uniform vec4 uWeather;                            // how much storm, frost, fire, calm
uniform vec4 uTea;                                // ice, depth of the whirlpool, how far the tea has turned, cracks
uniform float uLevel;                             // where the surface of the tea stands
${NOISE}
${FRESNEL}
float softBox(vec3 d, vec3 n, float halfWidth, float halfHeight) {
  float w = dot(d, n);
  if (w <= 0.0) return 0.0;
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), n)), u = cross(n, r);
  vec2 p = vec2(dot(d, r), dot(d, u)) / w;
  return smoothstep(halfWidth, halfWidth * 0.35, abs(p.x)) * smoothstep(halfHeight, halfHeight * 0.6, abs(p.y));
}
// what a mirror sees in direction d
vec3 room(vec3 d) {
  vec3 c = uAmbient * (0.5 + 1.1 * smoothstep(-0.3, 0.9, d.y));
  c += softBox(d, uKeyDir, 0.15, 0.5) * uKey * 5.0;                                      // the lamps themselves are far brighter than what they light
  c += softBox(d, uBackDir, 0.1, 0.36) * uBack * 3.5;
  // two tall windows at eye height, one to each side: the long streaks down a glass
  c += softBox(d, vec3(-0.78, 0.1, 0.62), 0.07, 1.1) * uKey * 2.6 + softBox(d, vec3(0.86, 0.08, 0.5), 0.045, 0.9) * uBack * 1.4;
  c += vec3(0.055, 0.03, 0.014) * uKey.r * 0.3 * smoothstep(0.05, -0.5, d.y);           // the table, from below
  c += uFlash.rgb * (0.35 + 0.65 * smoothstep(-0.2, 1.0, d.y));
  c += uFireLight * 0.22 * smoothstep(-0.3, 0.9, d.y);
  return c;
}
// the light that falls on a matte surface at P
vec3 lightOn(vec3 P, vec3 N, float keyShade) {
  vec3 c = uAmbient + uKey * max(dot(N, uKeyDir), 0.0) * keyShade + uBack * max(dot(N, uBackDir), 0.0) * 0.35;
  vec3 f = uFlashPos - P; float fd = length(f);
  c += uFlash.rgb * (0.25 + 0.75 * max(dot(N, f / fd), 0.0)) * 2.2 / (1.0 + fd * fd * 1.2);
  vec3 h = vec3(0.0, uLevel + 0.22, 0.0) - P; float hd = length(h);
  c += uFireLight * max(dot(N, h / hd), 0.0) / (0.35 + hd * hd * 2.2);
  return c;
}
// the shadow the glass and saucer throw on what they stand on, and the glow of the light that came through the tea
float standShadow(vec2 p, float size) {
  vec2 c = -uKeyDir.xz / uKeyDir.y * 0.42;
  vec2 q = p - c; q = vec2(dot(q, normalize(c)), dot(q, vec2(-c.y, c.x) / length(c)));
  return 1.0 - 0.8 * exp(-dot(q / vec2(size * 1.9, size), q / vec2(size * 1.9, size)));
}
vec3 teaGlow(vec2 p) {
  vec2 c = -uBackDir.xz / uBackDir.y * 0.34;
  vec2 q = p - c; q = vec2(dot(q, normalize(c)), dot(q, vec2(-c.y, c.x) / length(c)));
  float g = exp(-dot(q / vec2(0.32, 0.2), q / vec2(0.32, 0.2)));
  float shimmer = 0.75 + 0.5 * vnoise(p * 9.0 + vec2(uTea.z * 0.4, uTime * 0.2));
  return uBack * vec3(1.0, 0.16, 0.03) * g * shimmer * 0.55 * (1.0 - 0.8 * uTea.x);
}
// frost creeping over a thing: 0 clear … 1 white
float rime(vec2 at, float amount, float bias) {
  float n = fbm(at) * 0.75 + 0.25 * vnoise(at * 5.3);
  float th = 1.12 - 1.3 * amount;                // amount 1 covers everything; give less to leave clear patches
  return smoothstep(th - 0.1, th + 0.1, n + bias);
}
`;

// ── everything solid: table, saucer, sugar, spoon, the wall behind ─────────────────────
export const SOLID_V = /* glsl */`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vL;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = mat3(modelMatrix) * normal; vL = position;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const SOLID_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
${ROOM}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float r = length(vW.xz);
  vec3 c;
#if defined(TABLE)
  // walnut: long grain along x, with the rings pulled about by noise
  vec2 g = vW.xz * vec2(1.3, 9.0);
  float grain = fbm(g + fbm(g * 0.6) * 2.4), pores = vnoise(vW.xz * vec2(18.0, 160.0));
  vec3 wood = mix(vec3(0.085, 0.036, 0.014), vec3(0.23, 0.105, 0.04), grain) * (0.82 + 0.25 * pores);
  float shade = standShadow(vW.xz, 0.5) * mix(0.25, 1.0, smoothstep(0.52, 0.95, r));
  c = wood * lightOn(vW, N, shade) + teaGlow(vW.xz) * wood * 1.8 * smoothstep(0.58, 0.8, r);
  float gloss = fresnel(N, V, 0.04) * (0.25 + 0.5 * grain);
  c += room(reflect(-V, N)) * gloss * 0.22;
  float dusting = smoothstep(0.3, 0.85, fbm(vW.xz * 5.0) * 0.7 + 0.3 * vnoise(vW.xz * 40.0)) * uWeather.y * smoothstep(1.9, 0.55, r);
  c = mix(c, vec3(0.75, 0.85, 1.0) * lightOn(vW, N, shade) * 0.6, dusting * 0.7);
  c *= 1.0 - smoothstep(1.3, 3.6, r);                                    // the table is lost in the dark of the room
#elif defined(SAUCER)
  vec3 white = vec3(0.70, 0.67, 0.62);
  float top = step(0.0, N.y);
  // a red band and a thin gold line, the way these saucers are painted
  float band = smoothstep(0.495, 0.505, r) * (1.0 - smoothstep(0.555, 0.565, r));
  float teeth = step(0.5, fract(atan(vW.z, vW.x) * 9.549)) * smoothstep(0.455, 0.46, r) * (1.0 - smoothstep(0.492, 0.497, r));
  float gold = smoothstep(0.582, 0.586, r) * (1.0 - smoothstep(0.594, 0.598, r));
  vec3 paint = mix(white, vec3(0.5, 0.025, 0.02), max(band, teeth) * top);
  paint = mix(paint, vec3(0.75, 0.5, 0.12), gold * top);
  float shade = mix(1.0, standShadow(vW.xz, 0.3), top) * mix(0.3, 1.0, smoothstep(0.24, 0.42, r));
  c = paint * lightOn(vW, N, shade) + teaGlow(vW.xz) * paint * 3.0 * top * smoothstep(0.22, 0.34, r);
  c += room(reflect(-V, N)) * fresnel(N, V, 0.05) * (0.3 + 0.9 * gold);
  c = mix(c, vec3(0.8, 0.9, 1.0) * lightOn(vW, N, shade) * 0.75, rime(vW.xz * 7.0, uWeather.y * 0.72, 0.05) * 0.8);
#elif defined(SUGAR)
  float sparkle = pow(vnoise(vL * 140.0), 6.0);
  c = vec3(0.86, 0.85, 0.82) * (0.9 + 0.1 * vnoise(vL * 60.0)) * lightOn(vW, N, 1.0) + sparkle * uKey * 0.5 * max(dot(N, uKeyDir), 0.0);
  c = mix(c, vec3(0.8, 0.9, 1.0) * lightOn(vW, N, 1.0) * 0.75, uWeather.y * 0.6);
#elif defined(SPOON)
  vec3 steel = vec3(0.86, 0.84, 0.8);
  // brushed steel: broad soft highlights (a mirror this thin would only flicker)
  c = steel * (lightOn(vW, N, 1.0) * 0.16 + uKey * pow(max(dot(N, normalize(uKeyDir + V)), 0.0), 26.0) * 0.6 + uBack * pow(max(dot(N, normalize(uBackDir + V)), 0.0), 26.0) * 0.45 + room(reflect(-V, N)) * 0.05);
  c += uFlash.rgb * 0.6 * smoothstep(uLevel + 0.1, uLevel + 0.4, vW.y);                 // a lightning rod glows where it was hit
  c = mix(c, vec3(0.8, 0.9, 1.0) * lightOn(vW, N, 1.0) * 0.7, rime(vL.xy * 30.0, uWeather.y, 0.0) * 0.7);
#else
  // the wall, far behind and out of focus: a dim warmth, and a few lights that are only discs
  vec2 p = vL.xy;
  c = vec3(0.016, 0.011, 0.012) + vec3(0.05, 0.026, 0.014) * exp(-dot(p - vec2(-1.6, 0.4), p - vec2(-1.6, 0.4)) * 0.16) * uKey.r * 0.3;
  for (int i = 0; i < 14; i++) {
    float fi = float(i);
    vec2 at = vec2(hash11(fi * 3.7) * 5.6 - 2.8, hash11(fi * 9.1 + 2.0) * 3.0 - 0.9);
    float size = 0.16 + 0.2 * hash11(fi * 5.3);
    float disc = 1.0 - smoothstep(size * 0.82, size, length(p - at));
    vec3 tint = mix(vec3(1.0, 0.55, 0.2), vec3(0.5, 0.65, 1.0), step(0.72, hash11(fi * 1.7)));
    c += tint * disc * (0.035 + 0.03 * hash11(fi * 2.9)) * (0.75 + 0.25 * sin(uTime * (0.5 + hash11(fi)) + fi)) * uKey.r * 0.35;
  }
  c += uFlash.rgb * 0.06 + uFireLight * 0.012;
  c *= 1.0 - 0.5 * uWeather.x;
#endif
  o = vec4(c, 1.0);
}
`;

// ── the tea, seen through the side of the glass ────────────────────────────────────
export const BODY_V = /* glsl */`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uTea; uniform float uLevel;
out vec3 vW; out vec3 vN;
void main() {
  vec3 p = position;
  if (p.y > uLevel - 0.002) p.y += uTea.y * 0.2 + 0.006;                 // where it meets the surface: the tea climbs the wall as it spins
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz; vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const BODY_F = /* glsl */`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 cameraPosition;
${ROOM}
${VORONOI}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float R0 = length(vW.xz), nv = clamp(dot(N, V), 0.0, 1.0);
  float chord = 2.0 * R0 * nv;                                           // how much tea the eye looks through here
  // a whirlpool has air down its middle: where the line of sight crosses it there is less tea, and it shows
  vec3 d = -V; float l2 = max(dot(d.xz, d.xz), 1e-4), tc = -dot(vW.xz, d.xz) / l2;
  float near = length(vW.xz + d.xz * tc), below = uLevel - (vW.y + d.y * tc), edge = 0.0, hollow = 0.0;
  if (uTea.y > 0.002 && below > 0.0 && below < uTea.y) {
    float rf = ${CORE.toFixed(3)} * sqrt(uTea.y / below - 1.0);
    if (near < rf) { float air = 2.0 * sqrt(rf * rf - near * near); hollow = clamp(air / max(chord, 1e-3), 0.0, 1.0); chord = max(chord - air, 0.03); edge = smoothstep(0.6, 1.0, near / rf); }
  }
  float ang = atan(vW.z, vW.x);
  float swirl = fbm(vec2((ang - uTea.z) * 1.6, vW.y * 7.0 - (ang - uTea.z) * 0.9));
  chord *= 0.82 + 0.36 * swirl;
  vec3 through = exp(-vec3(2.3, 9.0, 22.0) * chord);                      // tea takes the blue first, then the green
  vec3 behind = uBack * 0.27 + uKey * 0.09 + uAmbient * 1.5;
  vec3 c = behind * through * (1.0 - 0.55 * hollow) + vec3(0.2, 0.02, 0.003) * (uKey + uBack) * 0.035;
  c += vec3(1.0, 0.6, 0.35) * uKey * 0.12 * edge * (1.0 - hollow * 0.5);       // the wall of the whirlpool catches the lamp
  c += uFlash.rgb * sqrt(through) * 1.6 / (1.0 + 2.5 * distance(vW, uFlashPos));
  c += uFireLight * through * 0.55 * smoothstep(uLevel - 0.6, uLevel, vW.y);
  // frozen: the tea turns to cloudy red ice, cracked
  vec2 cell = voronoi(vec2(ang * 3.0, vW.y * 6.0));
  vec3 ice = mix(vec3(0.5, 0.06, 0.04), vec3(0.75, 0.85, 0.95), 0.12 + 0.22 * swirl) * lightOn(vW, N, 1.0) * 0.6;
  ice = mix(ice, vec3(0.9, 0.95, 1.0) * (uKey + uBack) * 0.3, (1.0 - smoothstep(0.0, 0.035 + 0.05 * uTea.w, cell.y)) * (0.35 + 0.65 * uTea.w));
  c = mix(c, ice, uTea.x * 0.85);
  o = vec4(c, 1.0);
}
`;

// ── the surface of the tea ──────────────────────────────────────────────────────
export const SURFACE_V = /* glsl */`
in vec3 position;                     // a disc of radius 1 lying in xz
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform sampler2D tWater; uniform vec2 uWaterTexel;
uniform vec4 uTea; uniform float uLevel; uniform float uRadius;
out vec3 vW; out vec3 vN; out vec2 vUv;
${WATER}
void main() {
  vec2 uv = position.xz * 0.49 + 0.5;
  float r = length(position.xz) * uRadius, r2 = r * r, c2 = ${(CORE * CORE).toFixed(5)}, D = uTea.y, wet = 1.0 - uTea.x;
  float h = waterHeight(tWater, uv) * 0.11 * wet;
  float rim = length(position.xz);
  h += -D * c2 / (r2 + c2) + D * 0.2 * rim * rim + 0.006 * smoothstep(0.82, 1.0, rim);
  float slope = D * c2 * 2.0 * r / ((r2 + c2) * (r2 + c2)) + D * 0.4 * r / (uRadius * uRadius);
  vec2 out2 = r > 1e-5 ? position.xz / rim : vec2(0.0);
  vec2 ripple = waterSlope(tWater, uv, uWaterTexel) * (0.11 * wet / (2.0 * uWaterTexel.x * uRadius / 0.49));
  vW = vec3(position.x * uRadius, uLevel + h, position.z * uRadius);
  vN = normalize(vec3(-out2.x * slope - ripple.x, 1.0, -out2.y * slope - ripple.y));
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}
`;
export const SURFACE_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform sampler2D tWater; uniform float uRadius;
${ROOM}
${VORONOI}
${WATER}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float F = fresnel(N, V, 0.025), r = length(vW.xz) / uRadius;
  vec3 R = reflect(-V, N);
  // looking down into tea: red, and darker where it is deep
  float depth = clamp((vW.y - (uLevel - 0.5)) * 2.0, 0.0, 1.0);
  vec3 deep = (uBack * 0.16 + uKey * 0.16 + uAmbient * 2.0) * mix(vec3(0.04, 0.003, 0.001), vec3(0.34, 0.03, 0.006), depth * depth);
  deep += uFlash.rgb * vec3(0.5, 0.25, 0.3) * 1.6 / (1.0 + 6.0 * distance(vW, uFlashPos)) + uFireLight * vec3(0.5, 0.12, 0.03) * 0.5;
  vec3 c = mix(deep, room(R), F);
  c += uKey * pow(max(dot(R, uKeyDir), 0.0), 260.0) * 5.0 + uBack * pow(max(dot(R, uBackDir), 0.0), 180.0) * 2.5;
  c += uFireLight * pow(max(R.y, 0.0), 3.0) * F * 2.2;                    // the flames, mirrored
  // foam where the water has been thrown about, drawn out into streaks by the turning
  float foam = waterFoam(tWater, vUv) * (0.35 + 0.65 * vnoise(vW.xz * 90.0)) + smoothstep(0.93, 1.0, r) * 0.35 * min(1.0, uTea.y * 6.0);
  c = mix(c, vec3(0.92, 0.8, 0.66) * lightOn(vW, N, 1.0) * 0.55, clamp(foam, 0.0, 1.0) * 0.8 * (1.0 - uTea.x));
  // ice: matte, pale, with cracks that spread when it is tapped
  vec2 cell = voronoi(vW.xz * 11.0 + 3.0);
  float crack = 1.0 - smoothstep(0.0, 0.02 + 0.05 * uTea.w, cell.y);
  vec3 ice = mix(vec3(0.62, 0.3, 0.28), vec3(0.8, 0.9, 1.0), 0.55 + 0.25 * vnoise(vW.xz * 30.0)) * lightOn(vW, vec3(0.0, 1.0, 0.0), 1.0) * 0.55;
  ice = mix(ice, vec3(0.25, 0.05, 0.05), crack * (0.25 + 0.75 * uTea.w));
  ice += room(R) * fresnel(vec3(0.0, 1.0, 0.0), V, 0.03) * 0.5;
  c = mix(c, ice, smoothstep(0.15, 0.9, uTea.x + (vnoise(vW.xz * 14.0) - 0.5) * 0.5 - (1.0 - r) * 0.35 * (1.0 - uTea.x)));
  o = vec4(c, 1.0);
}
`;

// ── the glass ─────────────────────────────────────────────────────────────
export const GLASS_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
uniform float uSide;                  // 1: the near wall, 0.45: the far wall, seen through the near one
${ROOM}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  if (!gl_FrontFacing) N = -N;
  float F = fresnel(N, V, 0.04);
  vec3 c = room(reflect(-V, N));
  float a = clamp(F * 1.15 + 0.015, 0.0, 1.0) * uSide;
  // the lip and the thick foot gather light
  float thick = smoothstep(0.965, 1.0, vL.y) + (1.0 - smoothstep(0.0, 0.05, vL.y)) * 0.6;
  c += (uKey * 0.06 + uBack * 0.1) * thick; a = max(a, thick * 0.3 * uSide);
  c += uFlash.rgb * 0.5 * F;
  // frost: feathers of ice that start at the foot and the lip and never quite close over the waist
  float ang = atan(vL.z, vL.x);
  vec2 at = vec2(ang * 2.4, vL.y * 6.0);
  float feather = pow(1.0 - abs(fbm(at * vec2(3.2, 1.3) + 7.0) * 2.0 - 1.0), 3.0);
  float frost = rime(at, uWeather.y * 0.66, abs(vL.y - 0.5) * 1.1 - 0.25) * (0.35 + 0.8 * feather);
  frost = clamp(frost, 0.0, 1.0);
  vec3 white = vec3(0.8, 0.9, 1.0) * lightOn(vW, N, 1.0) * (0.45 + 0.5 * feather);
  white += uKey * pow(vnoise(vec2(ang * 140.0, vL.y * 300.0)), 14.0) * 2.5 * max(dot(N, uKeyDir), 0.0);     // it glitters
  c = mix(c, white, frost);
  a = max(a, frost * 0.8 * mix(0.5, 1.0, uSide));
  o = vec4(c, a);
}
`;

// ── a column of water, or of fire, standing in the glass (the skill pack calls it a twister) ───────
export const TWISTER_V = /* glsl */`
in vec3 position;                     // a tube of radius 1 from y = 0 to y = 1
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uTime;
uniform vec4 uColumn;                 // where its foot is (y), where its head is (y), how much of it there is, which way it turns
out vec3 vW; out vec3 vN; out vec2 vUv;
void main() {
  float y = position.y, grown = uColumn.z;
  float waist = 0.034 + 0.13 * pow(abs(y - 0.42) * 1.25, 2.2) + 0.12 * smoothstep(0.78, 1.0, y) + 0.04 * (1.0 - smoothstep(0.0, 0.12, y));
  waist *= 0.55 + 0.45 * grown;
  float a = atan(position.z, position.x), t = uTime * 2.1;
  vec2 lean = vec2(sin(t + y * 5.5), cos(t * 1.3 + y * 4.3)) * 0.05 * sin(y * 3.1416) * grown;
  float top = mix(uColumn.x, uColumn.y, min(1.0, grown * 1.15));
  vec3 p = vec3(cos(a) * waist + lean.x, mix(uColumn.x, top, y), sin(a) * waist + lean.y);
  vW = p; vN = vec3(cos(a), 0.0, sin(a)); vUv = vec2(a, y);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
export const TWISTER_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
${ROOM}
uniform vec4 uColumn;
vec3 fire(float t) {
  vec3 c = mix(vec3(0.0), vec3(0.9, 0.08, 0.01), smoothstep(0.0, 0.25, t));
  c = mix(c, vec3(2.6, 0.62, 0.06), smoothstep(0.2, 0.55, t));
  c = mix(c, vec3(4.2, 2.3, 0.55), smoothstep(0.5, 0.8, t));
  return mix(c, vec3(6.0, 5.2, 3.6), smoothstep(0.8, 1.0, t));
}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float y = vUv.y, turn = uColumn.w, t = uTime;
  // streaks wound round the column, climbing
  float a = vUv.x * 2.0 + y * 9.0 * turn - t * 7.0 * turn;
  float n = vnoise(vec2(a, y * 5.0 - t * 2.2)) * 0.6 + vnoise(vec2(a * 2.3 + 4.0, y * 11.0 - t * 4.1)) * 0.4;
  float side = 1.0 - abs(dot(N, V));                                       // 0 in the middle, 1 at the edge
  float ends = smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.88, 1.0, y)) * uColumn.z;
#ifdef FIRE
  float heat = clamp((0.1 + 1.15 * n) * (0.35 + 0.75 * (1.0 - side)) * (1.1 - 0.6 * y), 0.0, 1.0);
  o = vec4(fire(heat * 0.86) * smoothstep(0.2, 0.55, heat) * ends * 0.42, 1.0);
#else
  // water in the air: bright at its edges, where the eye looks through most of it, and where the streaks run
  float body = pow(side, 2.0) * 0.8 + smoothstep(0.48, 0.8, n) * 0.5;
  vec3 c = (room(reflect(-V, N)) * 2.2 + vec3(0.55, 0.62, 0.7) * (uAmbient * 5.0 + uKey * 0.4 + uBack * 0.3) + uFlash.rgb * 1.6) * body;
  o = vec4(c * ends, 1.0);
#endif
}
`;
