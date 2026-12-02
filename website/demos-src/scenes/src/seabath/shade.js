// The Sea Bath: its shaders. One for everything solid (wood, rock, sand, the cut earth, grass,
// fish, lamps), one for the figures, one for the face of the water seen from above and one for
// the water seen through the cut sides of the block. All of them read the same water (fluid).
import {FLUID_GLSL} from '@clarity-js/gl'

export const K = {plain: 0, wood: 1, paint: 2, rock: 3, sand: 4, strata: 5, grass: 6, fish: 7, lamp: 8, metal: 9, cloth: 10, dark: 11, rope: 12, spray: 13}

/** The sea bed, in metres below the surface: the same numbers in JavaScript and GLSL. */
export function bed(x, z) {
  const d = Math.hypot(x + 4.8, z + 4.8)
  const shore = 2.9 * Math.max(0, Math.min(1, (3.4 - d) / 2.4)) ** 1.6
  return -2.25 + .22 * Math.sin(.9 * x + .4) * Math.cos(.7 * z - .3) + .1 * Math.sin(2.3 * z + 1.7 * x) + shore
}
const BED_GLSL = `
float bedAt(vec2 p) {
  float d = length(p + vec2(4.8));
  float shore = 2.9 * pow(clamp((3.4 - d) / 2.4, 0.0, 1.0), 1.6);
  return -2.25 + 0.22 * sin(0.9 * p.x + 0.4) * cos(0.7 * p.y - 0.3) + 0.1 * sin(2.3 * p.y + 1.7 * p.x) + shore;
}`

// world light, shared by every shader: sun direction (w: strength), sun colour, sky colour, water colour (w: lamps)
const LIGHT_GLSL = `
uniform vec4 uSun; uniform vec3 uSunColour; uniform vec3 uSky; uniform vec4 uWater; uniform vec4 uTime;
uniform sampler2D tFluid; uniform vec4 uFluidBox;
${FLUID_GLSL}
${BED_GLSL}
const vec3 LAMP0 = vec3(-1.78, 1.75, 1.78), LAMP1 = vec3(1.78, 1.75, 1.78), LAMP2 = vec3(-1.78, 1.75, -1.78), LAMP3 = vec3(1.78, 1.75, -1.78);
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
// the restless web the sun throws through moving water, made sharper where the waves gather light
float causticAt(vec2 p, float depth) {
  float t = uTime.x;
  vec2 q = p * 1.9 + vec2(t * 0.11, -t * 0.07);
  float a = abs(sin(q.x * 2.1 + sin(q.y * 1.7 + t * 0.6) * 1.3) + sin(q.y * 2.4 + sin(q.x * 1.3 - t * 0.5) * 1.2));
  float web = pow(clamp(1.0 - a * 0.55, 0.0, 1.0), 3.0);
  return (0.35 + 1.4 * web) * fluidCaustic(p, max(0.2, depth));
}
vec3 oneLamp(vec3 at, vec3 P, vec3 N) { vec3 d = at - P; float l = length(d); return vec3(1.0, 0.62, 0.3) * max(dot(N, d / l), 0.0) / (1.0 + l * l * 0.9); }
vec3 lampLight(vec3 P, vec3 N) {
  return (oneLamp(LAMP0, P, N) + oneLamp(LAMP1, P, N) + oneLamp(LAMP2, P, N) + oneLamp(LAMP3, P, N)) * uWater.w * 1.9;
}
vec3 lightUp(vec3 base, vec3 P, vec3 N) {
  vec3 L = normalize(uSun.xyz);
  float under = smoothstep(0.02, -0.08, P.y);
  float sun = max(dot(N, L), 0.0) * uSun.w;
  float hemi = 0.55 + 0.45 * N.y + 0.38 * max(-N.y, 0.0);   // sky above, light thrown up off the water below
  vec3 c = base * (uSky * hemi * 0.55 + uSunColour * sun * (1.0 - under * 0.45));
  if (under > 0.0) {
    float depth = -P.y;
    c += base * uSunColour * uSun.w * causticAt(P.xz, depth) * 0.75 * max(N.y, 0.15) * exp(-depth * 0.3) * under;
    c = mix(c, uWater.rgb * (0.25 + 0.75 * uSun.w), (1.0 - exp(-depth * 0.42)) * under);
  }
  c += base * lampLight(P, N);
  return c;
}
`

export const paintVertex = `
in vec3 position, normal, paint; in vec4 spec;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 uTime; uniform vec4 uSplash;
out vec3 vP, vN, vC; out vec4 vS;
void main() {
  vec3 p = position, n = normal;
  float kind = spec.x;
  if (abs(kind - 13.0) < 0.5) {                      // spray thrown up by the latest splash, falling back
    float t = uSplash.z, size = uSplash.w, a = spec.z, sp = spec.w;
    vec3 dir = vec3(cos(a), 0.0, sin(a));
    vec3 at = vec3(uSplash.x, 0.0, uSplash.y) + dir * (0.25 + 1.3 * sp) * size * t * (1.0 - 0.3 * t) + vec3(0.0, (1.6 + 3.2 * sp * sp) * sqrt(size) * t - 4.9 * t * t, 0.0);
    float shown = step(t, 1.6) * step(-0.02, at.y) * step(0.01, size);
    p = at + position * (1.4 + 2.4 * size) * shown;
    if (shown < 0.5) p = vec3(0.0, -60.0, 0.0);
  }
  if (abs(kind - 6.0) < 0.5) {                       // grass: sways with the swell, more at the tip
    float tip = spec.w;
    p.x += sin(uTime.x * 1.3 + position.z * 1.7 + position.x) * 0.09 * tip * tip;
    p.z += cos(uTime.x * 1.1 + position.x * 1.3) * 0.06 * tip * tip;
  }
  if (abs(kind - 10.0) < 0.5) {                      // cloth: the pennant and the towels lift in the wind
    float w = spec.z;
    p.z += sin(uTime.x * (3.0 + 6.0 * uTime.y) - w * 5.0) * (0.02 + 0.07 * uTime.y) * w;
  }
  if (abs(kind - 7.0) < 0.5) {                       // fish: each swims its own ring round the piles
    float phase = spec.z, ring = spec.w;
    float a = uTime.x * (0.32 + 0.05 * sin(phase * 3.0)) + phase;
    vec3 centre = vec3(cos(a) * ring, -1.25 + 0.3 * sin(phase * 5.0 + uTime.x * 0.4), sin(a) * ring * 0.8);
    float h = atan(-sin(a) * ring, -cos(a) * ring * 0.8) ;
    vec3 local = position;
    local.x += sin(uTime.x * 9.0 + phase * 4.0) * 0.012 * max(0.0, -local.z) * 8.0;
    float c = cos(h), s = sin(h);
    p = centre + vec3(local.x * c + local.z * s, local.y, -local.x * s + local.z * c);
    n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
  }
  vec4 w = modelMatrix * vec4(p, 1.0);
  vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vC = paint; vS = spec;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

export const paintFragment = `
in vec3 vP, vN, vC; in vec4 vS;
${LIGHT_GLSL}
uniform vec3 cameraPosition;
out vec4 o;
void main() {
  vec3 N = normalize(vN), P = vP, base = vC;
  if (dot(N, cameraPosition - P) < 0.0 && abs(vS.x - 5.0) > 0.5) N = -N;   // two-sided: the side we see
  float kind = vS.x;
  if (abs(kind - 1.0) < 0.5) {                       // weathered planks: grain along u, a seam every board
    float grain = noise(vec2(vS.z * 40.0, vS.w * 3.0 + P.y * 9.0));
    base *= 0.82 + 0.3 * grain;
  } else if (abs(kind - 3.0) < 0.5) {                // rock
    base *= 0.7 + 0.5 * noise(P.xz * 5.0 + P.y * 3.0) * (0.7 + 0.3 * noise(P.xy * 13.0));
  } else if (abs(kind - 4.0) < 0.5) {                // sand ripples
    float r = sin(P.x * 7.0 + noise(P.xz * 1.5) * 4.0) * 0.5 + 0.5;
    base *= 0.86 + 0.16 * r + 0.08 * noise(P.xz * 30.0);
  } else if (abs(kind - 5.0) < 0.5) {                // the cut earth: beds of sand, gravel and rock
    float y = P.y + 0.08 * sin(P.x * 2.3 + P.z * 1.7);
    float band = fract(y * 2.4);
    vec3 a = vec3(0.62, 0.52, 0.38), b = vec3(0.46, 0.4, 0.33), c = vec3(0.34, 0.32, 0.3);
    base = mix(mix(a, b, step(0.45, band)), c, step(0.82, band)) * (0.8 + 0.35 * noise(P.xy * 9.0 + P.zy * 9.0));
  } else if (abs(kind - 8.0) < 0.5) {                // lamp glass: lit at dusk
    o = vec4(base * (0.25 + 2.6 * uWater.w) + vec3(1.0, 0.7, 0.35) * uWater.w * 1.4, 1.0); return;
  }
  vec3 c = lightUp(base, P, N);
  if (abs(kind - 9.0) < 0.5) { vec3 V = normalize(cameraPosition - P); c += uSunColour * pow(max(dot(reflect(-normalize(uSun.xyz), N), V), 0.0), 30.0) * 0.6 * uSun.w; }
  if (abs(kind - 5.0) < 0.5) c = base * (uSky * 0.7 + uSunColour * 0.35 * uSun.w + 0.06) ;   // the cut face lit evenly
  o = vec4(c, 1.0);
}`

/** The surface: a grid pushed up and down by the water, refracting what is below and reflecting the sky. */
export const surfaceVertex = `
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform sampler2D tFluid; uniform vec4 uFluidBox; uniform vec4 uTime;
out vec3 vP;
void main() {
  vec2 uv = (position.xz - uFluidBox.xy) / uFluidBox.zw;
  float h = textureLod(tFluid, uv, 0.0).r;
  float swell = 0.018 * sin(position.x * 1.3 + uTime.x * 1.1) * cos(position.z * 1.1 - uTime.x * 0.9) * (0.4 + uTime.y);
  vec4 w = modelMatrix * vec4(position.x, h + swell, position.z, 1.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
export const surfaceFragment = `
in vec3 vP;
${LIGHT_GLSL}
uniform vec3 cameraPosition;
out vec4 o;
void main() {
  float floorY = bedAt(vP.xz);
  if (floorY > vP.y - 0.01) discard;                 // the rocks of the shore stand out of the water
  vec4 F = texture(tFluid, fluidUv(vP.xz));
  vec3 N = normalize(vec3(-F.b * 3.0, 1.0, -F.a * 3.0));
  N = normalize(N + vec3(noise(vP.xz * 6.0 + uTime.x * 0.6) - 0.5, 0.0, noise(vP.zx * 6.0 - uTime.x * 0.5) - 0.5) * (0.06 + 0.12 * uTime.y));
  vec3 V = normalize(cameraPosition - vP);
  float fres = 0.02 + 0.6 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
  float depth = vP.y - floorY;
  vec3 deep = mix(uWater.rgb * 1.35, uWater.rgb * 0.55, smoothstep(0.3, 2.4, depth)) * (0.3 + 0.7 * uSun.w) + lampLight(vP, N) * 0.25;
  vec3 sky = mix(uSky, uSunColour, 0.25) * (0.5 + 0.5 * uSun.w);
  vec3 L = normalize(uSun.xyz);
  float glint = pow(max(dot(reflect(-L, N), V), 0.0), 180.0) * 3.5 * uSun.w;
  float foam = smoothstep(0.004, 0.03, abs(F.g)) * 0.55;
  float ridge = clamp(length(F.ba) * 5.0, 0.0, 1.0);
  float sparkle = pow(max(dot(reflect(-L, normalize(N + vec3(noise(vP.xz * 23.0 + uTime.x) - 0.5, 0.0, noise(vP.zx * 23.0 - uTime.x) - 0.5) * 0.5)), V), 0.0), 60.0) * uSun.w;
  vec3 c = mix(deep, sky, fres * 0.85 + 0.03) + uSunColour * (glint + sparkle * 0.8) + (foam + ridge * 0.35) * (uSky * 0.6 + 0.4);
  float alpha = clamp(0.34 + 0.4 * (1.0 - exp(-depth * 0.6)) + fres * 0.5 + foam + ridge * 0.3 + (glint + sparkle) * 0.3, 0.0, 0.94);
  o = vec4(c, alpha);
}`

/** The sides of the block where the sea is cut: clear water down to the bed, its top edge on the waves. */
export const sideVertex = `
in vec3 position, normal;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
out vec3 vP, vN;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`
export const sideFragment = `
in vec3 vP, vN;
${LIGHT_GLSL}
uniform vec3 cameraPosition;
out vec4 o;
void main() {
  vec2 inside = clamp(vP.xz, uFluidBox.xy + 0.03, uFluidBox.xy + uFluidBox.zw - 0.03);
  float top = fluidHeight(inside);
  if (vP.y > top) discard;
  float floorY = bedAt(inside);
  if (vP.y < floorY) discard;
  float depth = -vP.y;
  vec3 V = normalize(cameraPosition - vP);
  // shafts of light hanging down from the waves
  float shafts = noise(vec2(dot(vP.xz, vec2(0.7, 0.7)) * 3.0 + uTime.x * 0.15, depth * 0.35)) * smoothstep(-0.2, -2.2, -depth);
  vec3 c = uWater.rgb * 1.1 * (0.4 + 0.6 * uSun.w) * (1.0 - 0.5 * smoothstep(0.0, 2.6, depth)) + uSunColour * shafts * 0.14 * uSun.w;
  float rim = 1.0 - smoothstep(0.0, 0.035, top - vP.y);
  c += vec3(0.8, 0.95, 1.0) * rim * 0.5;
  float alpha = clamp(0.36 + 0.15 * depth + rim * 0.5, 0.0, 0.78);
  o = vec4(c, alpha);
}`

/** Figures: swimmers and the diver. Limbs swing about the shoulders and hips (spec.z: which limb). */
export const figureVertex = `
in vec3 position, normal, paint; in vec4 spec;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 uPose;          // x stroke phase, y pose (0 stand · 1 walk · 2 swim · 3 tuck), z spare, w spare
out vec3 vP, vN, vC; out vec4 vS;
mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
void main() {
  vec3 p = position, n = normal;
  float limb = spec.z, ph = uPose.x, pose = uPose.y;
  vec3 pivot = vec3(0.0); float a = 0.0;
  if (limb > 0.5 && limb < 2.5) {                    // arms
    float side = limb < 1.5 ? -1.0 : 1.0;
    pivot = vec3(0.19 * side, 1.42, 0.0);
    float swing = pose > 2.5 ? -1.9 : pose > 1.5 ? ph + (side > 0.0 ? 3.14159 : 0.0) : pose > 0.5 ? sin(ph + (side > 0.0 ? 3.14159 : 0.0)) * 0.6 : 0.05;
    a = pose > 1.5 && pose < 2.5 ? swing : swing;
  } else if (limb > 2.5) {                           // legs
    float side = limb < 3.5 ? -1.0 : 1.0;
    pivot = vec3(0.09 * side, 0.92, 0.0);
    a = pose > 2.5 ? -1.9 : pose > 1.5 ? sin(ph * 2.0 + side * 1.5) * 0.35 : pose > 0.5 ? sin(ph + (side > 0.0 ? 0.0 : 3.14159)) * 0.55 : 0.0;
  }
  if (limb > 0.5) { mat3 r = rx(-a); p = pivot + r * (p - pivot); n = r * n; }
  if (pose > 2.5 && limb > 2.5) { p.z += 0.0; }
  vec4 w = modelMatrix * vec4(p, 1.0);
  vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); vC = paint; vS = spec;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

/** The backdrop: a soft gradient that follows the time of day. */
export const backdropVertex = `
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
out vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`
export const backdropFragment = `
in vec3 vD;
uniform vec3 uTop; uniform vec3 uLow;
out vec4 o;
void main() { float y = normalize(vD).y; o = vec4(mix(uLow, uTop, smoothstep(-0.95, 0.35, y)), 1.0); }`
