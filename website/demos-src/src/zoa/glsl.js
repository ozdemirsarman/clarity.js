// zoa/glsl.js — the shaders of the tank. Everything under water is lit by one function (the lamp
// over the tank, the net of light it throws through the surface, and the water between the thing
// and the eye), so a change of light is a change of a few uniforms and never of a shader.

import { NOISE, FRESNEL } from '../../../../skills/clarity-gl-shaders/recipes/chunks.js';
import { TANK } from './sim.js';

const f = (v) => v.toFixed(3);
/** The water as a box: its middle and half its size. */
const WATER_BOX = /* glsl */`
const vec3 W_MID = vec3(0.0, ${f(TANK.water / 2)}, 0.0);
const vec3 W_HALF = vec3(${f(TANK.w / 2)}, ${f(TANK.water / 2)}, ${f(TANK.d / 2)});
`;

/**
 * lampOn(P, N): the light on a surface under water. caustic(P): the moving net of light.
 * inWater(colour, P): the same colour seen through the water between P and the glass.
 */
export const TANK_LIGHT = /* glsl */`
uniform vec3 cameraPosition;
uniform vec3 uLampPos; uniform vec3 uLamp; uniform vec3 uAmbient; uniform float uTime;
uniform vec4 uFog;                        // what distance turns to (rgb) and how thick the water is
${WATER_BOX}
float cNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
// the net of light under moving water: bright where two slow fields of noise cross their middle
float caustic(vec3 P) {
  vec2 p = P.xz * 4.4 + P.y * 1.3;
  float t = uTime * 0.42;
  p += 0.7 * vec2(cNoise(p * 0.8 + t), cNoise(p * 0.8 - t + 7.3));
  float a = abs(cNoise(p * 1.5 + vec2(t * 0.8, 0.0)) - 0.5), b = abs(cNoise(p * 1.9 + vec2(3.1, -t * 0.7)) - 0.5);
  float net = (1.0 - smoothstep(0.0, 0.07, a)) + 0.8 * (1.0 - smoothstep(0.0, 0.06, b));
  return min(net * net * 0.7, 1.4);
}
vec3 lampOn(vec3 P, vec3 N) {
  vec3 L = normalize(uLampPos - P);
  float d = dot(N, L), wrap = 0.5 + 0.5 * d;
  float deep = clamp((W_MID.y * 2.0 - P.y) / (W_MID.y * 2.0), 0.0, 1.0);
  return uLamp * (1.0 - 0.4 * deep) * (max(d, 0.0) * (0.78 + 0.5 * caustic(P)) + 0.22 * wrap * wrap) + uAmbient;
}
vec3 inWater(vec3 colour, vec3 P) {
  // how far the light travels in water on its way to the eye: from P to the wall of the box, along the line to the eye
  vec3 V = normalize(cameraPosition - P), q = (W_HALF - sign(V) * (P - W_MID)) / (abs(V) + 1e-4);
  float path = max(0.0, min(q.x, min(q.y, q.z)));
  return mix(uFog.rgb, colour, exp(-path * uFog.a));
}
`;

// ── the polyps: one shape, drawn once for every polyp in the tank ───────────────────────────────
// A polyp is a column, a disc on top of it, and two rows of tentacles round the rim. The disc is
// a strip of arc: nearly flat when the polyp is open, curled up into a bud when it shuts, and the
// tentacles are the same arc carried on, so they fold in over the mouth by themselves.
//
//   aP   part (0 column, 1 disc, 2 outer tentacle, 3 inner tentacle), where along it (0 … 1), angle round the column, length of a tentacle
//   aOff a tentacle's thickness: across, and out of the arc
//   aInst (instanced)  which morph, its own chance (0 … 1)        aState (instanced, changes) how open, how grown
export const POLYP_V = /* glsl */`
in vec4 aP; in vec2 aOff;
in mat4 instanceMatrix; in vec2 aInst; in vec2 aState;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uTime; uniform vec4 uFlow;
uniform vec4 uCols[48]; uniform vec4 uRings[8];
out vec3 vW; out vec3 vN; out vec4 vP; out float vOpen; out vec2 vFace;
flat out vec4 vC0; flat out vec4 vC1; flat out vec4 vC2; flat out vec4 vC3; flat out vec4 vC4; flat out vec4 vC5; flat out vec4 vRing;

// from p0, heading a0, along an arc of curvature k for a length u: where it ends and which way it heads
void arc(float k, float u, float a0, vec2 p0, out vec2 p, out float a) {
  a = a0 + k * u;
  p = abs(k) < 0.002 ? p0 + u * vec2(cos(a0), sin(a0)) : p0 + vec2(sin(a) - sin(a0), cos(a0) - cos(a)) / k;
}
void main() {
  float open = aState.x, shut = 1.0 - open, seed = aInst.y;
  float part = aP.x, s = aP.y, ang = aP.z;
  float H = 0.6 * (0.5 + 0.5 * open);                       // a shut polyp is also a shorter one
  float phi = 0.14 + shut * 2.5;                            // how far the disc is curled: nearly flat, or a bud
  vec3 local, nrm;
  if (part < 0.5) {
    float rad = mix(0.36, mix(0.5, 0.3, shut), s * s * s) * (1.0 + 0.12 * shut);    // it flares under an open disc, and narrows into the neck of a bud
    local = vec3(cos(ang) * rad, s * H, sin(ang) * rad);
    nrm = vec3(cos(ang), -0.3, sin(ang));
  } else {
    vec2 q; float heading;
    // the edge of a disc is never a circle: it wanders in and out a little, its own way for every polyp
    float edge = 1.0 + 0.07 * sin(ang * 3.0 + seed * 9.0) + 0.045 * sin(ang * 5.0 + seed * 23.0) + 0.02 * sin(ang * 11.0 + seed * 41.0);
    float sd = part < 1.5 ? s * mix(1.0, edge, s * s) : (part < 2.5 ? edge : 0.9 * edge);
    arc(phi, sd, 0.0, vec2(0.0, H), q, heading);
    // the face is not flat either: a low rise round the mouth, and a lip at the rim
    if (part < 1.5) q.y += (0.05 * exp(-s * s * 60.0) - 0.035 * exp(-(s - 0.12) * (s - 0.12) * 180.0) + 0.03 * s * s * s) * open;
    if (part > 1.5) {
      float inner = step(2.5, part), len = aP.w * (0.35 + 0.65 * open);
      float own = fract(sin(ang * 91.7 + seed * 37.0) * 43758.5453), own2 = fract(sin(ang * 53.3 + seed * 71.0) * 24634.6345);
      float sway = sin(uTime * (1.2 + seed) + ang * 5.0 + seed * 40.0) * 0.5 * open;
      // open: the outer row hangs out over the edge and the inner row stands up, every one bent its own way; shut: all fold in over the mouth
      float k = phi * 1.5 + (mix(-0.9, 1.3, inner) + (own - 0.5) * 3.4) * open + sway * 0.7;
      vec2 q2; float h2;
      arc(k, s * len, heading + (inner * 0.55 + (own2 - 0.5) * 0.5) * open, q, q2, h2);
      q = q2; heading = h2;
      ang += (own2 - 0.5) * 0.55 * s * s * open;            // and it swings a little to one side as it goes
    }
    vec2 out2 = vec2(-sin(heading), cos(heading));           // out of the arc, in its own plane
    q += out2 * aOff.y;
    local = vec3(cos(ang) * q.x - sin(ang) * aOff.x, q.y, sin(ang) * q.x + cos(ang) * aOff.x);
    vec3 up = vec3(cos(ang) * out2.x, out2.y, sin(ang) * out2.x);
    nrm = part > 1.5 ? up * aOff.y + vec3(-sin(ang), 0.0, cos(ang)) * aOff.x : up;
  }
  mat4 m = modelMatrix * instanceMatrix;
  float grown = aState.y * aState.y * (3.0 - 2.0 * aState.y);
  vec4 w = m * vec4(local * grown, 1.0);
  // the water: every polyp leans with the pulse of the pump, the top of it most
  float size = length(m[1].xyz), lean = sin(uTime * 1.25 + seed * 6.28 + w.x * 2.2 + w.z) * 0.5 + uFlow.z;
  w.xz += uFlow.xy * lean * local.y * size * (0.4 + 0.6 * open);
  vW = w.xyz; vN = mat3(m) * nrm; vP = vec4(part, s, ang, seed); vOpen = open; vFace = vec2(cos(aP.z), sin(aP.z)) * aP.y;
  int c = int(aInst.x + 0.5) * 6;
  vC0 = uCols[c]; vC1 = uCols[c + 1]; vC2 = uCols[c + 2]; vC3 = uCols[c + 3]; vC4 = uCols[c + 4]; vC5 = uCols[c + 5];
  vRing = uRings[int(aInst.x + 0.5)];
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const POLYP_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec4 vP; in float vOpen; in vec2 vFace;
flat in vec4 vC0; flat in vec4 vC1; flat in vec4 vC2; flat in vec4 vC3; flat in vec4 vC4; flat in vec4 vC5; flat in vec4 vRing;
out vec4 o;
uniform float uGlow;                       // how much blue light there is for the pigments to answer
${TANK_LIGHT}
// one of the fibres that run out from the mouth: a number 0 … 1 for each, the same again after a whole turn
float fibre(float x, float period, float seed) {
  float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(mod(i, period) * 127.1 + seed * 311.7) * 43758.5453), b = fract(sin(mod(i + 1.0, period) * 127.1 + seed * 311.7) * 43758.5453);
  return mix(a, b, f);
}
void main() {
  vec3 N = normalize(vN);
  float part = vP.x, s = vP.y, ang = vP.z, seed = vP.w, relief = 0.0;
  bool under = !gl_FrontFacing;
  vec4 col;
  if (part < 0.5 || (part < 1.5 && under)) {
    col = vC5;                                              // the column, and the outside of a bud, which takes the skirt's colour towards its top
    if (part > 0.5) col = mix(vC5, vec4(vC4.rgb * 0.5, vC4.a * 0.5), s * s * 0.7);
  } else if (part < 1.5) {
    // the face, as a living one is: bands of colour that run into each other along fine fibres from the
    // mouth to the rim, nothing with a hard edge, and the whole of it a little mottled
    s = length(vFace); ang = atan(vFace.y, vFace.x);
    float turn = ang / 6.2831853 + 0.5;
    float fine = fibre(turn * 96.0, 96.0, seed), coarse = fibre(turn * 30.0, 30.0, seed + 3.7);
    float mottle = cNoise(vFace * 9.0 + seed * 50.0), grain = cNoise(vFace * 46.0 + seed * 17.0);
    // where a band ends: pushed in and out by the fibres, more towards the rim
    float r = s + ((fine - 0.5) * 0.13 + (coarse - 0.5) * 0.1) * smoothstep(0.08, 0.5, s) + (mottle - 0.5) * 0.07;
    float soft = vRing.w;                                   // how far the bands bleed into each other
    // no band is one flat colour: the ring is deeper towards the mouth and lighter outwards, the face fades towards the rim
    vec4 ring = vC1, face = vC2;
    ring.rgb *= mix(vec3(0.82, 0.7, 0.75), vec3(1.08, 1.16, 1.0), smoothstep(vRing.x, vRing.y, r));
    face.rgb *= mix(1.14, 0.78, smoothstep(vRing.y, vRing.z, r));
    col = mix(vC0, ring, smoothstep(vRing.x - 0.05, vRing.x + 0.07, r));
    col = mix(col, face, smoothstep(vRing.y - 0.09 * soft - 0.03, vRing.y + 0.1 * soft + 0.03, r));
    col = mix(col, vC3, smoothstep(vRing.z - 0.07 * soft - 0.02, vRing.z + 0.07 * soft + 0.02, r));
    // the fibres themselves: brighter threads on the face, and the grain of the tissue
    float thread = smoothstep(0.55, 0.95, fine) * smoothstep(0.12, 0.4, s);
    col.rgb *= 0.82 + 0.3 * thread + 0.18 * (mottle - 0.5) + 0.1 * (grain - 0.5);
    col.a *= 0.9 + 0.3 * thread;
    // the mouth: a slit with pale lips, in a shallow pit
    float across = abs(sin(ang + seed * 6.0)) * s, slit = (1.0 - smoothstep(0.004, 0.02, across)) * (1.0 - smoothstep(0.04, 0.085, s));
    float lips = max((1.0 - smoothstep(0.015, 0.05, across)) * (1.0 - smoothstep(0.05, 0.11, s)) - slit, 0.0);
    col.rgb = mix(col.rgb, col.rgb * 0.18, slit) + vec3(0.1, 0.085, 0.12) * lips;
    // darker where the face dips round the mouth, and at the very rim, where the skirt shades it
    col.rgb *= (0.78 + 0.22 * smoothstep(0.05, 0.22, s)) * (1.0 - 0.3 * smoothstep(0.9, 1.0, s));
    relief = thread;
  } else {
    // the skirt: the root of a tentacle is dark and takes the rim's colour, its end is pale; no two quite the same shade
    float own = fract(sin(ang * 91.7 + seed * 37.0) * 43758.5453);
    vec3 root = mix(vC3.rgb, vC4.rgb, 0.35) * 0.45, body = vC4.rgb * (0.8 + 0.35 * own);
    col = vec4(mix(root, mix(body, mix(body, vec3(1.0), 0.18), s * s), smoothstep(0.0, 0.4, s)), vC4.a * (0.5 + 0.7 * s));
  }
  if (under && part > 0.5) N = -N;
  vec3 L = normalize(uLampPos - vW), V = normalize(cameraPosition - vW);
  // soft tissue lets light through, so the side turned from the lamp is never black; and it is wet, so it shines a
  // little, most along the fibres that stand proud of the face
  float wet = pow(max(dot(reflect(-L, N), V), 0.0), 40.0) * (part > 1.5 ? 0.14 : 0.05 + 0.2 * relief);
  vec3 lit = col.rgb * (lampOn(vW, N) + uLamp * 0.16 * (0.5 - 0.5 * dot(N, L))) + uLamp * wet * (0.4 + 0.6 * col.rgb);
  // under blue light the pigments give off light of their own: this is what brighter than white means here
  vec3 glow = col.rgb * col.a * uGlow * (0.75 + 0.5 * caustic(vW)) * (0.55 + 0.45 * max(N.y, 0.0));
  o = vec4(inWater(lit + glow, vW), 1.0);
}
`;

// ── rock and sand ──────────────────────────────────────────────────────────────────────────────
export const SOLID_V = /* glsl */`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const ROCK_F = /* glsl */`
in vec3 vW; in vec3 vN; out vec4 o;
uniform float uGlow; uniform vec4 uMats[8];                 // where each colony sits (xyz) and how far it has spread (w)
${NOISE}
${TANK_LIGHT}
void main() {
  float big = fbm(vW * 2.3), fine = fbm(vW * 11.0 + 7.0), pits = vnoise(vW * 34.0);
  // the stone is rough: lean the surface by the slope of its own grain
  float e = 0.012, h0 = fbm(vW * 9.0), hx = fbm((vW + vec3(e, 0.0, 0.0)) * 9.0), hy = fbm((vW + vec3(0.0, e, 0.0)) * 9.0), hz = fbm((vW + vec3(0.0, 0.0, e)) * 9.0);
  vec3 N = normalize(normalize(vN) - vec3(hx - h0, hy - h0, hz - h0) / e * 0.05);
  // live rock: pale stone with holes in it, crusted with pink and purple algae on what faces the light
  float holes = smoothstep(0.34, 0.2, vnoise(vW * 15.0 + 2.0)) * smoothstep(0.3, 0.6, fine);
  vec3 stone = mix(vec3(0.17, 0.15, 0.14), vec3(0.46, 0.42, 0.37), fine) * (0.7 + 0.3 * pits) * (1.0 - 0.7 * holes);
  float crust = smoothstep(0.46, 0.66, big + 0.22 * N.y + 0.12 * fine);
  vec3 algae = mix(vec3(0.3, 0.1, 0.27), vec3(0.56, 0.24, 0.4), fbm(vW * 5.0 + 3.0));
  vec3 albedo = mix(stone, algae, crust * 0.6);
  // a mat of polyps keeps the rock under it in shade
  float shade = 1.0;
  for (int i = 0; i < 8; i++) { float d = distance(vW, uMats[i].xyz); shade *= 1.0 - 0.5 * (1.0 - smoothstep(uMats[i].w * 0.6, uMats[i].w * 1.15, d)); }
  shade *= smoothstep(${f(TANK.sand - 0.02)}, ${f(TANK.sand + 0.14)}, vW.y) * 0.6 + 0.4;                 // and it is dark where it meets the sand
  vec3 c = albedo * lampOn(vW, N) * shade + algae * crust * 0.16 * uGlow * shade;
  o = vec4(inWater(c, vW), 1.0);
}
`;
export const SAND_F = /* glsl */`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec4 uRocks[4]; uniform vec4 uRockR[4];
${NOISE}
${TANK_LIGHT}
void main() {
  float grain = vnoise(vW.xz * 90.0), dune = fbm(vW.xz * 3.0);
  vec3 N = normalize(vec3((vnoise(vW.xz * 9.0 + 0.3) - 0.5) * 0.5, 1.0, (vnoise(vW.xz * 9.0 + 5.1) - 0.5) * 0.5));
  vec3 albedo = mix(vec3(0.4, 0.37, 0.32), vec3(0.62, 0.59, 0.53), dune) * (0.8 + 0.2 * grain);
  float shade = 1.0;                                       // the rocks stand on it and keep the light off it
  for (int i = 0; i < 4; i++) { vec2 e = (vW.xz - uRocks[i].xz) / (uRockR[i].xz * 1.05); shade *= 0.35 + 0.65 * smoothstep(0.75, 1.25, length(e)); }
  o = vec4(inWater(albedo * lampOn(vW, N) * shade, vW), 1.0);
}
`;

// ── the water itself: the light of the lamp caught in it, worked out and not walked through ────
// Along a line of sight the lamp lights the water by 1 / distance², and the sum of that along the
// line has a closed form: (atan((t1 + b) / c) − atan((t0 + b) / c)) / c. No steps, so it costs a
// phone nothing. Drawn as the back of the water's box, added over what is in it.
export const HAZE_V = SOLID_V;
export const HAZE_F = /* glsl */`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 cameraPosition; uniform vec3 uLampPos; uniform vec3 uLamp; uniform vec4 uFog; uniform float uTime;
${WATER_BOX}
void main() {
  vec3 ro = cameraPosition, rd = normalize(vW - cameraPosition);
  vec3 inv = 1.0 / (rd + vec3(1e-5)), a = (W_MID - W_HALF - ro) * inv, b = (W_MID + W_HALF - ro) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(0.0, max(lo.x, max(lo.y, lo.z))), t1 = min(hi.x, min(hi.y, hi.z));
  if (t1 <= t0) discard;
  vec3 q = ro - uLampPos;
  float along = dot(q, rd), c = sqrt(max(dot(q, q) - along * along, 1e-4));
  float lamp = (atan((t1 + along) / c) - atan((t0 + along) / c)) / c;
  // thicker water holds more light; a slow shimmer keeps it from standing still
  float shimmer = 0.92 + 0.08 * sin(uTime * 0.7 + vW.x * 3.0 + vW.y * 2.0);
  o = vec4(uLamp * lamp * (0.012 + 0.2 * uFog.a) * shimmer + uFog.rgb * (t1 - t0) * 0.06 * uFog.a, 1.0);
}
`;

// ── glass, the surface of the water, and the room ──────────────────────────────────────────────
export const PANE_V = /* glsl */`
in vec3 position; in vec3 normal; in vec2 aEdge;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec2 vEdge;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = mat3(modelMatrix) * normal; vEdge = aEdge;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
/** A pane of the tank: only light is added. The dim room in it, more at a slant, and its cut edges lit from inside. */
export const GLASS_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec2 vEdge; out vec4 o;
uniform vec3 cameraPosition; uniform vec3 uLamp; uniform vec3 uSpill;
${FRESNEL}
vec3 room(vec3 d) {
  // a dark room: a doorway of warm light to one side, and a faint ceiling
  float door = smoothstep(0.93, 0.985, dot(d, normalize(vec3(-0.75, 0.2, 0.62)))), lamp = smoothstep(0.9, 0.99, dot(d, normalize(vec3(0.55, 0.6, 0.58))));
  return vec3(0.012, 0.014, 0.02) * (1.0 + d.y) + door * vec3(0.5, 0.36, 0.22) + lamp * vec3(0.12, 0.13, 0.16);
}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  if (!gl_FrontFacing) N = -N;
  float F = fresnel(N, V, 0.04);
  vec2 e = abs(vEdge);
  float edge = smoothstep(0.972, 0.992, max(e.x, e.y));
  // a thin shell mirrors twice, front face and back
  vec3 c = room(reflect(-V, N)) * (2.0 * F / (1.0 + F)) * 1.4;
  c += (vec3(0.35, 0.9, 0.7) * uSpill + uLamp * 0.06) * edge * 0.55;
  o = vec4(c * (gl_FrontFacing ? 1.0 : 0.45), 1.0);
}
`;
export const SURFACE_F = /* glsl */`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 cameraPosition; uniform vec3 uLamp; uniform float uTime;
${FRESNEL}
void main() {
  vec3 V = normalize(cameraPosition - vW);
  vec2 p = vW.xz * 5.0;
  float t = uTime * 0.9, a = sin(p.x * 1.3 + t + sin(p.y * 1.7 - t * 0.7)), b = sin(p.y * 1.5 - t * 1.2 + sin(p.x * 2.1 + t * 0.5));
  vec3 N = normalize(vec3(a * 0.22, 1.0, b * 0.22));
  if (V.y < 0.0) N.y = -N.y;
  float F = fresnel(N, V, 0.02), glint = pow(max(dot(reflect(-V, N), vec3(0.0, sign(V.y), 0.0)), 0.0), 40.0);
  o = vec4(uLamp * (0.01 + 0.16 * F + 1.2 * glint), 1.0);
}
`;
/** The cabinet, the wall, the floor and the lamp's own body: a dark room, lit only by what the tank lets out. */
export const ROOM_F = /* glsl */`
in vec3 vW; in vec3 vN; out vec4 o;
uniform vec3 uAlbedo; uniform vec3 uSpill; uniform vec3 uLamp; uniform vec4 uLed;     // uLed: white, blue, moon, unused
${NOISE}
void main() {
  vec3 N = normalize(vN);
  // the tank is the lamp of the room: its glow falls off with distance, and the lamp spills a little past the rim
  vec3 toTank = vec3(clamp(vW.x, -1.5, 1.5), clamp(vW.y, 0.1, 1.9), clamp(vW.z, -1.0, 1.0)) - vW;
  float d2 = dot(toTank, toTank), facing = 0.35 + 0.65 * max(dot(N, normalize(toTank + vec3(0.0, 0.0, 1e-4))), 0.0);
  vec3 light = uSpill * facing / (1.0 + d2 * 0.9) + uLamp * 0.1 / (1.0 + dot(vW - vec3(0.0, 2.4, 0.0), vW - vec3(0.0, 2.4, 0.0)));
  vec3 c = uAlbedo * (0.92 + 0.16 * fbm(vW * 1.7)) * (light + vec3(0.006, 0.007, 0.011));
  // the underside of the lamp: rows of small lights, white ones and blue ones
  if (uLed.w > 0.5 && N.y < -0.5) {
    vec2 g = vec2(vW.x * 14.0, vW.z * 10.0), cell = floor(g), in1 = fract(g) - 0.5;
    float dot1 = smoothstep(0.3, 0.12, length(in1)), blue = mod(cell.x + cell.y, 2.0);
    c += dot1 * mix(vec3(2.6, 2.4, 2.0) * uLed.x + vec3(0.25, 0.32, 0.6) * uLed.z, vec3(0.3, 0.6, 4.0) * uLed.y, blue);
  }
  o = vec4(c, 1.0);
}
`;

// ── what drifts: food, and the dust of the water ───────────────────────────────────────────────
export const DOT_V = /* glsl */`
in vec2 position; in vec4 aDot; in vec4 aTint;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec2 vAt; out vec4 vTint; out vec3 vW;
void main() {
  vec4 e = viewMatrix * modelMatrix * vec4(aDot.xyz, 1.0);
  e.xy += position * aDot.w;
  vAt = position; vTint = aTint; vW = aDot.xyz;
  gl_Position = projectionMatrix * e;
}
`;
export const DOT_F = /* glsl */`
in vec2 vAt; in vec4 vTint; in vec3 vW; out vec4 o;
${TANK_LIGHT}
void main() {
  float d = length(vAt);
  if (d > 1.0) discard;
  float soft = 1.0 - smoothstep(0.35, 1.0, d);
  o = vec4(inWater(vTint.rgb * (uLamp * 0.9 + uAmbient * 4.0 + 0.02), vW), vTint.a * soft);
}
`;
