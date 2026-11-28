// lagoon/glsl.js — a lagoon seen from the air on a clear day: how sand, coral and animals look
// through a few metres of moving water, and what the surface itself adds on top.
//
// SEA is shared by every material here: the sun and the sky, the ripple texture, the pattern of
// light the waves throw on what is below (caustics), and what water does to a colour on its way
// down and back up. The noise and the Fresnel term are the skill pack's shader chunks; the ripples
// are its ripples recipe.

import { NOISE, FRESNEL } from '../../../../skills/clarity-gl-shaders/recipes/chunks.js';
import { WATER } from '../../../../skills/clarity-gl-vfx/recipes/ripples.js';

export const EXTENT = 11;                 // the ripple texture covers the square −EXTENT … EXTENT
const WAVES = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + 0.5 + 0.3 * Math.sin(i * 5.1); return [Math.cos(a), Math.sin(a), 3.6 + 1.75 * i]; });

export const SEA = /* glsl */`
uniform float uTime;
uniform vec3 uSunDir; uniform vec3 uSun;          // towards the sun, and its light
uniform vec3 uSkyLight;                           // the light from the rest of the sky
uniform vec3 uSkyTop; uniform vec3 uSkyLow;       // the colour of the sky overhead and near the horizon
uniform vec4 uEye;                                // where the eye is; w: 1 when it is under water
uniform float uNight;                             // 0 by day … 1 at night
uniform float uClear;                             // from the air: 1 the water as it is … less as the eye comes close and looks through it
uniform sampler2D tWater; uniform vec2 uWaterTexel;
uniform sampler2D tLife;                          // how awake the reef is, over the same square
${NOISE}
${WATER}
const float EXTENT = ${EXTENT.toFixed(1)};
const vec3 ABSORB = vec3(0.86, 0.15, 0.082);     // what a unit of water takes from light: red goes first
const vec3 BACK = vec3(0.0015, 0.021, 0.062);      // what deep water sends back by itself
vec2 seaUv(vec2 xz) { return xz / (2.0 * EXTENT) + 0.5; }
float inSquare(vec2 uv) { vec2 e = min(uv, 1.0 - uv); return smoothstep(0.0, 0.05, min(e.x, e.y)); }
// how the surface tilts over (x, z)
vec2 ripple(vec2 xz) { vec2 uv = seaUv(xz); return waterSlope(tWater, uv, uWaterTexel) * inSquare(uv); }
float lifeAt(vec2 xz) { return texture(tLife, seaUv(xz)).r; }
// The net of light the waves throw on what is under them. Where the surface curves like a lens,
// light gathers: seven small waves going seven ways, their curvatures added, and the brightness
// is one over how much a patch of light is squeezed on its way down (1 / |det|).
const vec3 WAVES[7] = vec3[7](${WAVES.map((w) => `vec3(${w.map((v) => v.toFixed(4)).join(', ')})`).join(', ')});      // direction, and how many to a unit
float caustics(vec2 p, float t) {
  float xx = 0.0, zz = 0.0, xz = 0.0;
  for (int i = 0; i < 7; i++) {
    vec3 w = WAVES[i]; float f = float(i);
    float s = 0.56 * sin(dot(w.xy, p) * w.z + t * (0.8 + 0.21 * f) + f * 1.9);
    xx += s * w.x * w.x; zz += s * w.y * w.y; xz += s * w.x * w.y;
  }
  float det = (1.0 - xx) * (1.0 - zz) - xz * xz;
  return clamp(0.28 / (abs(det) + 0.1) - 0.22, 0.0, 2.4);
}
// the shadows of a few small clouds going over
float clouds(vec2 xz) { return 1.0 - 0.3 * smoothstep(0.52, 0.72, fbm(xz * 0.045 + vec2(uTime * 0.012, uTime * 0.005))); }
// a colour d below the surface, as it reaches an eye above: down through the water and back up
vec3 throughWater(vec3 c, float d, vec3 light) {
  vec3 k = exp(-ABSORB * 2.0 * max(d, 0.0));
  return c * k + BACK * light * (1.0 - k);
}
vec3 daylight(float cloud) { return uSkyLight + uSun * uSunDir.y * cloud; }
// the colour of the water itself, looking along it
vec3 waterAhead(vec3 light) { return vec3(0.012, 0.21, 0.34) * light * exp(-ABSORB * max(-uEye.y, 0.0) * 0.6); }
// shafts of light between the eye and P: the pattern on the surface, followed down along the sun
float shafts(vec3 P) {
  vec3 d = P - uEye.xyz; float s = 0.0;
  for (int i = 1; i <= 5; i++) {
    vec3 q = uEye.xyz + d * (float(i) / 5.5);
    vec2 at = q.xz + uSunDir.xz / uSunDir.y * -q.y;
    s += vnoise(at * 1.6 + uTime * vec2(0.13, 0.07)) * vnoise(at * 4.4 - uTime * vec2(0.09, 0.11));
  }
  return smoothstep(0.12, 0.5, s / 5.0);
}
// A lit colour at P as the eye sees it. From the air: down through the water and back up. From
// under water: the sun's light came down to it, and what it sends back crosses the water between.
vec3 seen(vec3 c, vec3 P, vec3 light) {
  float d = max(-P.y, 0.0);
  if (uEye.w < 0.5) return throughWater(c, d * uClear, light);
  vec3 across = exp(-(ABSORB * 0.2 + 0.085) * distance(P, uEye.xyz));        // water takes colour away, and what floats in it takes everything
  return c * exp(-ABSORB * d * 0.25) * across + waterAhead(light) * (1.0 - across);
}
`;

// ── the bottom: sand, seagrass, the reef, and the cay that stands out of the water ───────
export const BED_V = /* glsl */`
in vec3 position; in vec3 normal; in vec2 aKind;      // aKind: how much reef, how much cay
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec2 vKind;
void main() { vW = position; vN = normal; vKind = aKind; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const BED_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec2 vKind; out vec4 o;
${SEA}
// colonies of coral: x how far from the middle of the nearest one, y and z two numbers of its own
vec3 colonies(vec2 p) {
  vec2 n = floor(p), f = fract(p); float md = 8.0; vec2 id = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), h = hash22(n + g), r = g + 0.15 + 0.7 * h - f; float d = dot(r, r);
    if (d < md) { md = d; id = h; }
  }
  return vec3(sqrt(md), id);
}
vec3 coralColour(float t) {
  vec3 c = mix(vec3(0.86, 0.42, 0.20), vec3(0.93, 0.70, 0.22), smoothstep(0.0, 0.22, t));     // rust → ochre
  c = mix(c, vec3(0.40, 0.56, 0.24), smoothstep(0.22, 0.42, t));                              // olive
  c = mix(c, vec3(0.80, 0.34, 0.50), smoothstep(0.42, 0.62, t));                              // rose
  c = mix(c, vec3(0.50, 0.36, 0.72), smoothstep(0.62, 0.8, t));                               // violet
  return mix(c, vec3(0.30, 0.62, 0.66), smoothstep(0.8, 1.0, t));                             // sea-green
}
void main() {
  float depth = -vW.y, wet = step(0.0, depth), under = clamp(depth, 0.0, 3.0);
  float cloud = clouds(vW.xz);
  vec3 plain = vec3(0.88, 0.84, 0.72) * (uSkyLight + uSun * uSunDir.y * 0.82 * cloud);
  if (depth > 6.5) {                                 // out at sea there is nothing to see of the bottom but its colour
    vec3 far = seen(plain, vW, daylight(cloud));
    if (uEye.w > 0.5) far += uSun * vec3(0.02, 0.2, 0.3) * shafts(vW) * 0.5;
    o = vec4(far, 1.0); return;
  }
  // seen through a tilted surface, the bottom is a little to one side of where it lies
  vec2 p = vW.xz + ripple(vW.xz) * 2.2 * under + 0.022 * under * vec2(sin(vW.z * 2.9 + uTime * 1.3), cos(vW.x * 2.6 + uTime * 1.1));
  vec3 N = normalize(vN);
  float soft = fbm(p * 0.9), reef = smoothstep(0.3, 0.62, vKind.x + (soft - 0.5) * 0.5) * (1.0 - smoothstep(0.25, 0.6, vKind.y));

  // sand, with the marks the water leaves in it, and meadows of seagrass where it is deep and still
  float marks = sin((p.x * 0.8 + p.y * 0.55 + fbm(p * 0.33) * 5.0) * 8.0) * 0.5 + 0.5;
  vec3 c = mix(vec3(0.82, 0.76, 0.62), vec3(0.98, 0.95, 0.84), fbm(p * 1.4)) * (0.93 + 0.07 * marks) * (0.94 + 0.12 * vnoise(p * 46.0));      // grains, for when the eye comes close
  float meadow = smoothstep(0.5, 0.7, fbm(p * 0.36 + 3.7) + 0.16 * (fbm(p * 2.6) - 0.5)) * smoothstep(1.2, 1.6, depth) * (1.0 - smoothstep(5.0, 6.2, length(vW.xz)));
  c = mix(c, vec3(0.20, 0.27, 0.12) * (0.7 + 0.6 * vnoise(p * 9.0)), meadow * 0.62);

  if (reef > 0.001) {
    // the reef: rock, and on it colonies that are pale until the lagoon wakes them
    vec3 cell = colonies(p * 2.3 + (soft - 0.5) * 0.8), fine = colonies(p * 6.1 + 4.2);
    float life = lifeAt(vW.xz), grows = step(0.3, cell.y), dome = smoothstep(0.52, 0.12, cell.x);
    vec3 rock = mix(vec3(0.12, 0.11, 0.08), vec3(0.27, 0.24, 0.17), fbm(p * 2.6));
    vec3 pale = vec3(0.37, 0.32, 0.25) * (0.75 + 0.3 * cell.z);
    vec3 coral = mix(pale, coralColour(cell.z) * (0.55 + 0.4 * cell.y), smoothstep(0.0, 0.7, life + (cell.y - 0.5) * 0.3));
    coral *= 0.62 + 0.5 * dome + 0.16 * smoothstep(0.3, 0.05, fine.x);                      // each colony is a little hill, with a grain of polyps
    vec3 r = mix(rock, coral, grows * smoothstep(0.5, 0.36, cell.x));
    r = mix(r, c * 0.8, smoothstep(0.64, 0.78, vnoise(p * 1.1 + 8.0)) * 0.8);                     // pockets of sand between
    c = mix(c, r, reef);
  }
  // the cay: dry sand, darker where the sea has just been
  float shore = smoothstep(-0.11, -0.01, -depth);
  c = mix(c, vec3(1.0, 0.97, 0.88) * (0.9 + 0.1 * vnoise(vW.xz * 14.0)), (1.0 - wet) * (1.0 - 0.3 * shore));
  c = mix(c, c * vec3(0.78, 0.74, 0.66), (1.0 - wet) * shore);

  float net = depth < 7.0 ? caustics(p, uTime) * exp(-depth * 0.3) * wet : 0.0;
  vec3 light = uSkyLight + uSun * max(dot(N, uSunDir), 0.0) * cloud * mix(1.0, 0.82 + 0.6 * net, wet);
  c = mix(c * light, plain, smoothstep(4.0, 6.5, depth));
  if (wet > 0.5) {
    c = seen(c, vW, daylight(cloud));
    if (uEye.w > 0.5) c += uSun * vec3(0.02, 0.2, 0.3) * shafts(vW) * (1.0 - exp(-distance(vW, uEye.xyz) * 0.25)) * 0.8;
  }
  o = vec4(c, 1.0);
}
`;

// ── the surface: the sky in it, the sun's glitter, foam, and the bloom of plankton ───────
export const SURFACE_V = /* glsl */`
in vec3 position; in vec2 aKind;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out float vDepth; out vec2 vKind;
void main() { vW = vec3(position.x, 0.0, position.z); vDepth = -position.y; vKind = aKind; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }
`;
export const SURFACE_F = /* glsl */`
in vec3 vW; in float vDepth; in vec2 vKind; out vec4 o;
uniform vec3 cameraPosition;
uniform vec4 uPatch[8];                           // plankton: x, z, how wide, how much
${SEA}
${FRESNEL}
vec2 chop(vec2 p) { float e = 0.07; return vec2(vnoise(p + vec2(e, 0.0)) - vnoise(p - vec2(e, 0.0)), vnoise(p + vec2(0.0, e)) - vnoise(p - vec2(0.0, e))); }
void main() {
  if (vDepth < -0.012) discard;                   // the cay stands out of the water
  vec2 uv = seaUv(vW.xz); float inside = inSquare(uv), far = length(vW.xz);
  float open = smoothstep(7.2, 11.0, far) * (1.0 - vKind.x);                // out at sea the wind has room
  vec2 tilt = waterSlope(tWater, uv, uWaterTexel) * inside * 4.5;
  tilt += chop(vW.xz * 2.2 + uTime * vec2(0.24, 0.13)) * (0.22 + 0.3 * open) + chop(vW.xz * 6.3 - uTime * vec2(0.19, 0.31)) * (0.14 + 0.14 * open);
  tilt += open * 0.11 * vec2(0.5, 0.86) * cos(dot(vW.xz, vec2(0.5, 0.86)) * 1.25 + uTime * 0.9 + 2.0 * vnoise(vW.xz * 0.13));   // the swell
  vec3 N = normalize(vec3(-tilt.x, 1.0, -tilt.y)), V = normalize(cameraPosition - vW), R = reflect(-V, N);
  float F = fresnel(N, V, 0.02), cloud = clouds(vW.xz);
  if (uEye.w > 0.5) {
    // from below: straight up there is a round window with the sky squeezed into it; beyond it the surface is a mirror of the water under it
    vec3 I = normalize(vW - cameraPosition), T = refract(I, -N, 1.33), day = daylight(cloud);
    vec3 mirror = waterAhead(day) * (0.75 + 0.5 * tilt.x);
    vec3 col = mirror;
    if (dot(T, T) > 0.0) {
      float sunward = max(dot(T, uSunDir), 0.0);
      vec3 sky = mix(uSkyLow, uSkyTop, clamp(T.y, 0.0, 1.0)) * 1.6 + uSun * (pow(sunward, 60.0) * 6.0 + pow(sunward, 6.0) * 0.5);
      col = mix(mirror, sky * exp(-ABSORB * max(-uEye.y, 0.0) * 0.5), smoothstep(0.0, 0.3, T.y));
    }
    vec3 through = exp(-(ABSORB * 0.2 + 0.085) * distance(vW, cameraPosition));
    col = col * through + waterAhead(day) * (1.0 - through) + uSun * vec3(0.02, 0.2, 0.3) * shafts(vW) * 0.5;
    o = vec4(col, 1.0); return;
  }
  vec3 c = mix(uSkyLow, uSkyTop, clamp(R.y, 0.0, 1.0)) * F;
  float a = F;
  // the sun: a hard sparkle where a facet of the water is turned just right, and a soft sheen around it
  float s = max(dot(R, uSunDir), 0.0), glint = (pow(s, 900.0) * 4.5 + pow(s, 60.0) * 0.03) * cloud;
  c += uSun * glint; a += glint;

  // foam: where the ripples churn, where the swell breaks on the outside of the reef, and along the shore of the cay
  float lace = vnoise(vW.xz * 5.0 + uTime * vec2(0.07, -0.05)) * 0.6 + vnoise(vW.xz * 13.0 - uTime * 0.1) * 0.4;
  float churn = waterFoam(tWater, uv) * inside, foam = smoothstep(0.3, 0.9, churn) * 0.9;        // only water that was thrown about, not every wave that passes
  float windward = 0.3 + 0.7 * smoothstep(-0.5, 0.7, dot(vW.xz / max(far, 1e-3), vec2(0.5, 0.86)));              // the swell comes in from the near side
  float outer = smoothstep(7.9, 8.6, far) * smoothstep(0.05, 0.4, vKind.x) * smoothstep(2.0, 0.9, vDepth) * windward;
  float roll = sin(far * 3.4 + uTime * 1.5 + 4.0 * vnoise(vW.xz * 0.5));
  foam += outer * (smoothstep(0.2, 1.0, roll) * 0.8 + 0.1) * smoothstep(0.42, 0.7, lace + 0.2 * outer);
  foam += smoothstep(0.5, 1.0, vKind.x) * smoothstep(7.2, 8.2, far) * smoothstep(0.68, 0.82, lace) * 0.25;                 // what is left of it drifts in over the reef
  float lap = 0.07 + 0.04 * sin(uTime * 0.9 + 6.0 * vnoise(vW.xz * 0.7));
  foam += smoothstep(lap, lap * 0.3, vDepth) * smoothstep(0.02, 0.3, vKind.y) * (0.5 + 0.5 * lace);
  foam = clamp(foam, 0.0, 1.0);
  vec3 day = daylight(cloud);
  c = mix(c, day * 0.95, foam); a = mix(a, 1.0, foam * 0.92);

  // plankton: a milky green bloom just under the surface
  float bloom = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 q = uPatch[i];
    if (q.w <= 0.0) continue;
    vec2 d = (vW.xz - q.xy) / q.z;
    bloom += q.w * exp(-dot(d, d));
  }
  bloom = (1.0 - exp(-bloom * 0.55)) * smoothstep(0.3, 0.72, fbm(vW.xz * 2.4 + uTime * vec2(0.06, 0.04)) * 0.8 + 0.2 * lace) * (1.0 - smoothstep(5.6, 6.8, far));
  c += vec3(0.22, 0.5, 0.05) * day * 0.26 * bloom; a += 0.1 * bloom;
  // at night what is stirred glows: the plankton itself, and every wake through it
  vec3 spark = vec3(0.08, 0.55, 1.0) * uNight * (bloom * (0.6 + 0.8 * lace) + smoothstep(0.03, 0.5, churn) * 1.6);
  c += spark; a += dot(spark, vec3(0.3));

  a = clamp(a, 0.0, 1.0);
  o = vec4(c / max(a, 1e-3), a);
}
`;

// ── bodies: everything that swims, grows or stands, above the water or under it ─────────
// A body is modelled along +x (nose) with +y up. uMove says how its kind swims: side to side
// (fish, sharks), up and down (whales), with wings (rays, turtles), and how many waves run along
// it. uNow is this animal now: where it is in its stroke, how hard it works, how much it turns.
export const BODY_V = /* glsl */`
in vec3 position; in vec3 normal; in vec3 color; in mat4 instanceMatrix; in vec3 instanceColor; in vec2 aSwim;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uMove; uniform vec4 uNow; uniform float uLength;
uniform float uTime; uniform sampler2D tWater; uniform vec2 uWaterTexel;
${WATER}
const float EXTENT = ${EXTENT.toFixed(1)};
out vec3 vW; out vec3 vN; out vec3 vColor; out vec3 vL;
void main() {
  vec3 p = position, tint = color * instanceColor;
  mat4 m = modelMatrix * instanceMatrix;
#ifdef SWIMS
  float phase = uNow.x + aSwim.x, power = uNow.y + aSwim.y, s = 0.5 - p.x / uLength, lash = s * s * power * uLength;
  float wave = sin(phase - s * uMove.w * 6.2832);
  p.z += uMove.x * lash * wave + uNow.z * (s - 0.3) * abs(s - 0.3) * uLength;
  p.y += uMove.y * lash * wave;
  float wing = abs(p.z) / uLength;
  p.y += uMove.z * wing * wing * uLength * sin(phase - wing * 2.6) * (0.35 + 0.65 * power);
#endif
  vec4 w = m * vec4(p, 1.0);
  // seen through the ripples, what is under water wobbles with them
  vec2 uv = w.xz / (2.0 * EXTENT) + 0.5, e = min(uv, 1.0 - uv);
  w.xz += waterSlope(tWater, uv, uWaterTexel) * smoothstep(0.0, 0.05, min(e.x, e.y)) * 2.2 * clamp(-w.y, 0.0, 3.0);
  vW = w.xyz; vN = mat3(m) * normal; vColor = tint; vL = position;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const BODY_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vColor; in vec3 vL; out vec4 o;
uniform vec3 cameraPosition;
${SEA}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float d = -vW.y, wet = smoothstep(0.015, -0.015, vW.y), cloud = clouds(vW.xz);
  float net = wet > 0.0 ? caustics(vW.xz, uTime) * exp(-max(d, 0.0) * 0.3) : 0.0;
  vec3 light = uSkyLight * (0.6 + 0.4 * N.y) + uSun * max(dot(N, uSunDir), 0.0) * cloud * mix(1.0, 0.82 + 0.6 * net, wet);
  vec3 c = vColor * light;
  // out of the water it is wet: the sun glints on it and the sky lies along its edges
  c += (1.0 - wet) * (uSun * cloud * pow(max(dot(N, normalize(uSunDir + V)), 0.0), 180.0) * 1.3 + vec3(0.5, 0.66, 0.9) * 0.22 * pow(1.0 - max(dot(N, V), 0.0), 3.0));
  o = vec4(mix(c, seen(c, vW, daylight(cloud)), wet), 1.0);
}
`;

// ── the shadow a swimmer throws on the sand below it: a soft dark patch, one for each ────
export const SHADE_V = /* glsl */`
in vec3 position; in mat4 instanceMatrix; in vec3 instanceColor;     // instanceColor: how dark, and how high above the bottom the thing that throws it is
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 uSunDir;
out vec2 vUv; out float vA;
void main() {
  vec4 w = instanceMatrix * vec4(position, 1.0);
  w.xz -= uSunDir.xz / uSunDir.y * instanceColor.g;
  vUv = position.xz; vA = instanceColor.r; gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const SHADE_F = /* glsl */`
in vec2 vUv; in float vA; out vec4 o;
void main() { o = vec4(0.0, 0.085, 0.13, smoothstep(1.0, 0.2, length(vUv)) * vA); }
`;

// ── corals: colonies that draw their polyps in and out, sway, pulse, grow, and glow at night ─────
export const CORAL_V = /* glsl */`
in vec3 position; in vec3 normal; in vec4 aSkin; in vec3 aRoot; in vec3 aFlex;
in mat4 instanceMatrix; in vec3 instanceColor; in vec3 aTint; in vec2 aGrow;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uTime; uniform float uNight; uniform sampler2D tWater; uniform vec2 uWaterTexel; uniform sampler2D tLife;
${WATER}
const float EXTENT = ${EXTENT.toFixed(1)};
out vec3 vW; out vec3 vN; out vec3 vL; out vec4 vSkin; out vec3 vBody; out vec3 vAccent; out vec2 vLife;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec2 at = m[3].xz / (2.0 * EXTENT) + 0.5;
  float life = texture(tLife, at).r, grown = aGrow.x, mine = aGrow.y * 6.2832 + aFlex.z * 6.2832;
  // what hangs from a root: polyps draw in to it when the colony is closed, hands close on it, everything soft sways about it
  vec3 d = position - aRoot;
  float open = mix(0.22, 1.0, smoothstep(0.03, 0.55, life)) * (1.0 + 0.18 * uNight);
  d *= mix(1.0, open, aFlex.y);
  float beat = aSkin.z * (0.5 + 0.5 * sin(uTime * 2.4 + mine)) * smoothstep(0.1, 0.5, life);
  d.xz *= 1.0 - 0.62 * beat; d.y *= 1.0 + 0.22 * beat;
  float reach = length(d), surge = sin(uTime * 0.8 + m[3].x * 0.6 + m[3].z * 0.4);
  d.xz += aFlex.x * reach * (0.22 * vec2(sin(uTime * 1.5 + mine), cos(uTime * 1.2 + mine * 1.7)) + 0.3 * surge * vec2(0.8, 0.6));
  // a frag is a third the size of the colony it will be, and lower than it is wide
  vec3 p = (aRoot + d) * vec3(0.45 + 0.55 * grown, 0.35 + 0.65 * grown, 0.45 + 0.55 * grown);
  vec4 w = m * vec4(p, 1.0);
  vec2 uv = w.xz / (2.0 * EXTENT) + 0.5, e = min(uv, 1.0 - uv);
  w.xz += waterSlope(tWater, uv, uWaterTexel) * smoothstep(0.0, 0.05, min(e.x, e.y)) * 2.2 * clamp(-w.y, 0.0, 3.0);
  vW = w.xyz; vN = mat3(m) * normal; vL = position; vSkin = aSkin; vBody = instanceColor; vAccent = aTint; vLife = vec2(life, aFlex.y);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const CORAL_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vL; in vec4 vSkin; in vec3 vBody; in vec3 vAccent; in vec2 vLife; out vec4 o;
uniform vec3 cameraPosition;
${SEA}
void main() {
  vec3 N = normalize(vN);
  float tone = vSkin.x, glow = vSkin.y, kind = vSkin.w, cloud = clouds(vW.xz);
  float grain = vnoise(vL * 11.0) * 0.6 + vnoise(vL * 27.0) * 0.4;
  if (kind > 0.5 && kind < 1.5) {                 // a brain: winding walls, and the valleys between them
    float wind = vL.x * 7.0 + 2.4 * sin(vL.z * 4.0 + 1.7 * sin(vL.x * 3.0 + vL.y * 2.0)) + 3.2 * vnoise(vL * 2.4);
    float wall = smoothstep(-0.1, 0.6, sin(wind * 4.6));
    tone = 0.78 + 0.22 * wall; glow = (1.0 - wall) * 0.9;
  } else if (kind > 1.5 && kind < 2.5) {          // a plate: fine walls running from the rim to the mouth
    float r = length(vL.xz), septa = 0.5 + 0.5 * sin(atan(vL.z, vL.x) * 46.0);
    tone = 0.5 + 0.5 * septa * smoothstep(0.05, 0.3, r);
    glow = smoothstep(0.07, 0.015, abs(vL.z)) * smoothstep(0.34, 0.2, abs(vL.x)) + 0.5 * smoothstep(0.82, 1.0, r);
  } else if (kind > 3.5 && kind < 4.5) {          // an SPS: skin peppered with tiny cups
    float cups = smoothstep(0.55, 0.8, vnoise(vL * 34.0));
    tone *= 0.82 + 0.3 * cups; glow = max(glow, cups * 0.25);
  }
  vec3 albedo;
  if (kind > 8.5) albedo = vBody * (0.55 + 0.7 * grain) * mix(vec3(1.0), vec3(1.1, 0.88, 1.02), smoothstep(0.55, 0.75, vnoise(vL * 4.0)));      // the rock it stands on, crusted with pink algae
  else {
    albedo = mix(vBody * 0.4, vBody, tone) * (0.8 + 0.4 * grain);
    albedo = mix(albedo, vAccent, clamp(glow, 0.0, 1.0) * 0.85);
    // asleep it is the colour of bone; fed, it takes its colours
    albedo = mix(vec3(0.46, 0.4, 0.32) * (0.55 + 0.45 * tone), albedo, smoothstep(0.02, 0.6, vLife.x));
  }
  float d = -vW.y, net = d > 0.0 ? caustics(vW.xz, uTime) * exp(-d * 0.3) : 0.0;
  // living tissue is not stone: light wraps round it a little, so the side away from the sun is not black
  vec3 light = uSkyLight * (0.7 + 0.3 * N.y) + uSun * max(dot(N, uSunDir) * 0.62 + 0.38, 0.0) * cloud * (0.82 + 0.6 * net);
  light = mix(light, uSkyLight + uSun * cloud * 0.6, vLife.y * 0.75);                 // soft tissue lets the light through: no hard shade on a tentacle
  vec3 c = albedo * light;
  // under the moon the living tissue gives back light of its own colour
  if (kind < 8.5) c += (vAccent * clamp(glow, 0.0, 1.0) * 1.5 + vBody * tone * 0.22) * uNight * smoothstep(0.02, 0.5, vLife.x);
  o = vec4(seen(c, vW, daylight(cloud)), 1.0);
}
`;
