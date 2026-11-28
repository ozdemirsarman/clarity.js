// serpentine/snake.js — turning simulation particles into snakes.
//
// Each snake is ONE static grid mesh (rings × segments), drawn by @clarity-js/gl. Every frame the CPU fits a
// Catmull-Rom spline through the particles, builds a rotation-minimising frame along it
// (belly kept down) and writes position + frame into a small float texture; the vertex
// shader reads its row from that texture and wraps the ring around it with the species'
// head / neck / body / tail profile. Shadows use the same vertex code.
//
// The skin is procedural, per pixel: an imbricate scale lattice (each scale overlaps the
// one behind it; its free tip stands proud), keels for vipers and rat snakes, ventral
// scutes on the belly, big shields on the head, lips, a mouth line and heat pits, and a
// per-SCALE colour taken from the species pattern at the scale's centre — so patterns
// are made of scales, the way real ones are. Sunbeam snakes and rainbow boas get
// thin-film iridescence on top.

import { Geometry, Node, Texture, material, quat, linear } from '@clarity-js/gl';
import { SKIN } from './light.js';


// head shape, in body radii: widest half-width, half-height, half-width at the snout
const HEAD_W = { python: 1.12, milk: 0.98, gtp: 1.25, rainbow: 1.08, sunbeam: 0.96, gaboon: 1.5, bluecoral: 0.9, mandarin: 0.96 };
const HEAD_H = { python: 0.72, milk: 0.74, gtp: 0.8, rainbow: 0.72, sunbeam: 0.7, gaboon: 0.66, bluecoral: 0.72, mandarin: 0.74 };
const SNOUT_W = { python: 0.46, milk: 0.4, gtp: 0.48, rainbow: 0.44, sunbeam: 0.42, gaboon: 0.5, bluecoral: 0.44, mandarin: 0.4 };
// how much bigger the head's scales are than the body's (colubrids and elapids carry
// nine large shields; pythons, tree pythons and vipers have small head scales)
const HEAD_SCALE = { python: 1.8, milk: 2.6, gtp: 1.4, rainbow: 2.0, sunbeam: 2.6, gaboon: 1.3, bluecoral: 2.6, mandarin: 2.6 };
const ROWS_K = { python: 44, milk: 26, gtp: 40, rainbow: 38, sunbeam: 22, gaboon: 36, bluecoral: 18, mandarin: 24 };
// eyes: radius (× body radius), distance from the snout (× head length), height on the side (sin θ)
const EYE_R = { python: 0.2, milk: 0.25, gtp: 0.23, rainbow: 0.2, sunbeam: 0.16, gaboon: 0.19, bluecoral: 0.17, mandarin: 0.2 };
const EYE_POS = { python: 0.4, milk: 0.4, gtp: 0.38, rainbow: 0.4, sunbeam: 0.4, gaboon: 0.36, bluecoral: 0.42, mandarin: 0.4 };
const EYE_UP = { python: 0.36, milk: 0.34, gtp: 0.4, rainbow: 0.36, sunbeam: 0.4, gaboon: 0.5, bluecoral: 0.34, mandarin: 0.34 };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Cross-section at arc length s from the nose: half-width, half-height (above the
// centre line) and how much of that height the underside has (a thin lower jaw on the
// head, a slightly flattened belly on the body).
export function profile(sp, s) {
  const R = sp.radius, L = sp.length, sh = sp.headLen * R;
  const hw = HEAD_W[sp.id] ?? 1, hh = HEAD_H[sp.id] ?? 0.74, sw0 = SNOUT_W[sp.id] ?? 0.42;
  let w, h, belly;
  const u = s / sh;
  if (u <= 1) {
    // snout → widest at the jaw hinge; low at the snout, full height by the eyes
    w = R * (sw0 + (hw - sw0) * Math.pow(smooth(0, 0.82, u), 0.75));
    h = R * (0.36 + (hh - 0.36) * smooth(0, 0.62, u));
    belly = 0.62;
  } else if (u <= 1.7) {
    const k = smooth(1, 1.7, u);
    w = R * (hw + (0.86 - hw) * k);
    h = R * (hh + (0.826 - hh) * k);
    belly = 0.62 + (0.86 - 0.62) * k;
  } else {
    const t = s / L, t0 = (1.7 * sh) / L;
    const body = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - t0) / (0.8 - t0))));
    w = R * (0.86 + 0.14 * body);
    h = w * 0.96;
    belly = 0.86;
  }
  const t = s / L;
  if (t > 0.76) {
    const k = Math.pow(Math.max(0, (1 - t) / 0.24), 0.72);     // a full tail that ends bluntly, not a needle
    w *= Math.max(k, 0); h *= Math.max(k, 0);
  }
  // round the snout and the tail tip
  const capN = Math.sqrt(Math.min(1, s / (0.32 * R)));
  const capT = Math.sqrt(Math.min(1, (L - s) / (0.08 * R)));
  return [w * capN * capT, h * capN * capT, belly];
}

// ── GLSL ──────────────────────────────────────────────────────────────────────────────
const VERT = /* glsl */`
uniform sampler2D uCurve;
uniform float uBreath;
in float aRow;
in float aAng;
in vec4 aProf;   // half-width, half-height, -dr/ds, scale-row coordinate
in vec2 aTS;      // t (0..1 along body), s (arc length from the nose)
in float aBelly; // underside height ÷ upper height
uniform float uK;        // scales around the body
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vAlong; out vec3 vAround; out float vDepth;
out vec2 vScale;
out float vAngle;
out vec2 vTS;
out vec2 vWH;

void snakeVertex(out vec3 pos, out vec3 nrm, out vec3 along, out vec3 around) {
  ivec2 c = ivec2(int(aRow), 0);
  vec3 P  = texelFetch(uCurve, c, 0).xyz;
  vec3 SD = texelFetch(uCurve, c + ivec2(0, 1), 0).xyz;
  vec3 DR = texelFetch(uCurve, c + ivec2(0, 2), 0).xyz;
  vec3 TT = texelFetch(uCurve, c + ivec2(0, 3), 0).xyz;
  float th = aAng * 6.28318530718;
  float cw = cos(th), sw = sin(th);
  float br = mix(1.0, uBreath, smoothstep(0.08, 0.2, aTS.x) * smoothstep(0.75, 0.55, aTS.x));
  float w = aProf.x * br;
  float h = aProf.y * br;
  float hb = sw < 0.0 ? h * aBelly : h;          // thin lower jaw, slightly flattened belly
  vec3 off = SD * (cw * w) + DR * (sw * hb);
  // inside a tight bend the ring may not reach past the bend's centre, or the skin folds
  // over itself (the "paper ribbon" look): squeeze the inner side instead
  vec3 K = texelFetch(uCurve, c + ivec2(0, 4), 0).xyz;
  float kl = length(K);
  if (kl > 1e-4) {
    float into = dot(off, K);                       // = offset towards the centre × curvature
    if (into > 0.62) off -= (K / kl) * ((into - 0.62) * 0.85 / kl);
  }
  pos = P + off;
  nrm = normalize(SD * (cw / max(w, 1e-5)) + DR * (sw / max(hb, 1e-5)) + TT * (aProf.z * 1.0));
  along = TT;
  around = normalize(-SD * sw * w + DR * cw * hb + 1e-6);
}
void main() {
  vec3 p, n, along, around;
  snakeVertex(p, n, along, around);
  vec4 e = viewMatrix * vec4(p, 1.0);
  vW = p; vN = n; vAlong = along; vAround = around; vDepth = -e.z;
  vScale = vec2(aAng * uK, aProf.w); vAngle = aAng; vTS = aTS; vWH = aProf.xy;
  gl_Position = projectionMatrix * e;
}
`;

const SKIN_PATTERN = /* glsl */`
uniform float uPattern;
uniform float uK;
uniform float uRowsTotal;
uniform float uHeadRows;
uniform float uKeel;
uniform float uHeadS;
uniform float uHeadK;     // head scales around the head (even)
uniform float uHeadLen;   // head scale length ÷ body scale length
uniform vec3 uBelly;
uniform float uDetail;
uniform float uEyeS;      // arc length of the eyes from the snout
uniform float uEyeTh;     // angle of the right eye above the side line (left = π − it)
uniform float uEyeR;      // eye radius (world)
uniform vec3 uIris;
uniform float uSlit;
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth;
in vec2 vWH;
in vec2 vScale;
in float vAngle;
in vec2 vTS;

// per-scale results shared by the later chunks
vec3 sCol; float sAO; float sRough; vec2 sGrad; float sHash; float sEdge; float sEye; float sEyeCatch;

float h12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 h22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }

// cellular noise: F1 and F2
vec2 cells(vec2 p) {
  vec2 n = floor(p), f = fract(p);
  float f1 = 8.0, f2 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = h22(n + g);
    float d = length(g + o - f);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return vec2(f1, f2);
}

vec3 srgb(vec3 c) { return pow(c, vec3(2.2)); }

// Species pattern, evaluated once per scale at its centre.
// row: scale row (nose → tail), m: 0 on the spine … 1 on the belly, t: 0..1 along the body,
// head: 1 on the head shields, hs: per-scale random, side: ±1
vec3 pattern(float row, float m, float t, float head, float hs, float side) {
  vec3 c;
  int P = int(uPattern + 0.5);
  if (P == 0) {               // albino Burmese python: golden blotches in a white network
    vec2 f = cells(vec2(row / 7.5, m * 3.4 + 7.0));
    float net = 1.0 - smoothstep(0.06, 0.2, f.y - f.x);
    vec3 gold = mix(srgb(vec3(1.0, 0.80, 0.27)), srgb(vec3(1.0, 0.60, 0.10)), smoothstep(0.55, 0.05, f.x));
    c = mix(gold, srgb(vec3(1.0, 0.96, 0.86)), net);
    c = mix(c, srgb(vec3(1.0, 0.93, 0.70)), smoothstep(0.62, 0.9, m) * 0.7);
    if (head > 0.5) c = mix(srgb(vec3(1.0, 0.83, 0.36)), srgb(vec3(1.0, 0.95, 0.82)), step(0.88, hs) + smoothstep(0.55, 0.75, m));
    c *= 0.92 + 0.12 * hs;
  } else if (P == 1) {        // Honduran milk snake: red – black – yellow – black
    float u = mod(row + (hs - 0.5) * 0.9 + m * 1.2, 30.0);
    vec3 red = srgb(vec3(0.86, 0.13, 0.09)), blk = srgb(vec3(0.07, 0.05, 0.05)), yel = srgb(vec3(0.98, 0.70, 0.18));
    c = u < 15.0 ? red : u < 18.0 ? blk : u < 23.0 ? yel : u < 26.0 ? blk : red;
    if (u < 15.0 || u >= 26.0) c = mix(c, blk, step(0.86, hs) * 0.85);       // black-tipped scales
    if (head > 0.5) c = row > uHeadRows * 0.55 ? yel : blk;
    c = mix(c, c * 0.8 + 0.08, smoothstep(0.75, 0.95, m));
    c *= 0.9 + 0.15 * hs;
  } else if (P == 2) {        // green tree python
    vec3 g = mix(srgb(vec3(0.10, 0.62, 0.30)), srgb(vec3(0.12, 0.55, 0.42)), smoothstep(0.4, 0.0, m) * 0.4);
    g = mix(g, srgb(vec3(0.62, 0.80, 0.18)), smoothstep(0.55, 0.85, m));
    c = g * (0.85 + 0.25 * hs);
    float spine = step(m, 0.06) * step(0.42, fract(row * 0.137 + hs * 0.3));
    c = mix(c, srgb(vec3(0.95, 0.96, 0.82)), max(spine, step(0.972, hs) * step(m, 0.6)));
    if (head > 0.5) c = mix(g, srgb(vec3(0.75, 0.85, 0.30)), smoothstep(0.5, 0.8, m)) * (0.9 + 0.2 * hs);
  } else if (P == 3) {        // Brazilian rainbow boa: rings along the back, spots on the flanks
    vec3 base = mix(srgb(vec3(0.74, 0.34, 0.14)), srgb(vec3(0.86, 0.50, 0.24)), smoothstep(0.2, 0.7, m));
    float k = floor(row / 9.0 + 0.5);
    float d = length(vec2((row - k * 9.0) / 3.2, m * 8.0));
    float ring = smoothstep(1.15, 0.95, d) * smoothstep(0.55, 0.75, d);
    c = mix(base, srgb(vec3(0.20, 0.09, 0.05)), ring);
    c = mix(c, srgb(vec3(0.85, 0.48, 0.22)), smoothstep(0.6, 0.3, d));
    float k2 = floor(row / 9.0) + 0.5;
    float d2 = length(vec2((row - k2 * 9.0) / 2.4, (m - 0.52) * 9.0));
    c = mix(c, srgb(vec3(0.16, 0.07, 0.04)), smoothstep(1.0, 0.8, d2));
    c = mix(c, srgb(vec3(0.95, 0.72, 0.46)), smoothstep(1.35, 1.1, length(vec2((row - k2 * 9.0) / 2.4, (m - 0.42) * 9.0))) * (1.0 - smoothstep(1.0, 0.8, d2)));
    if (head > 0.5) c = mix(base, srgb(vec3(0.22, 0.1, 0.05)), step(abs(abs(side * m * 6.0) - 0.5), 0.18) * step(m, 0.5));
    c *= 0.9 + 0.16 * hs;
  } else if (P == 4) {        // sunbeam snake: glossy near-black, white belly
    c = srgb(vec3(0.09, 0.07, 0.062)) * (0.85 + 0.3 * hs);
    c = mix(c, srgb(vec3(0.66, 0.64, 0.60)), smoothstep(0.78, 0.84, m));
    if (head > 0.5) c = mix(c, srgb(vec3(0.62, 0.6, 0.56)), smoothstep(0.62, 0.72, m));
  } else if (P == 5) {        // Gaboon viper: tan rectangles, brown hourglasses, purple triangles
    float u = mod(row + 3.0, 13.0) - 6.5;
    vec3 tan = srgb(vec3(0.86, 0.76, 0.58)), brn = srgb(vec3(0.27, 0.16, 0.11)), pur = srgb(vec3(0.36, 0.28, 0.33)), crm = srgb(vec3(0.80, 0.70, 0.52));
    c = brn;
    if (m < 0.2 && abs(u) < 3.6) c = mix(tan, srgb(vec3(0.95, 0.88, 0.72)), step(abs(u), 1.2) * step(m, 0.08));
    float tri = abs(u) / 6.5 + (0.62 - m) / 0.36;
    if (m > 0.22 && m < 0.66 && tri < 1.0) c = pur;
    float dia = abs(mod(row + 9.5, 13.0) - 6.5) / 4.2 + abs(m - 0.42) / 0.16;
    if (dia < 1.0) c = mix(crm, brn, step(0.72, dia));
    if (m > 0.68) c = mix(crm, brn, step(0.8, hs) * 0.6);
    if (head > 0.5) {
      c = srgb(vec3(0.80, 0.70, 0.53));
      if (m < 0.035) c = brn;                                                   // median line
      float tri = (row / max(uHeadRows, 1.0) - 0.42) * 1.6;                     // widens towards the back
      if (tri > 0.0 && abs(m - 0.47) < 0.05 + 0.2 * tri) c = mix(brn, pur, 0.3);
    }
    c *= 0.88 + 0.2 * hs;
  } else if (P == 6) {        // blue Malayan coral snake
    vec3 red = srgb(vec3(0.92, 0.20, 0.12)), blk = srgb(vec3(0.03, 0.035, 0.07)), blu = srgb(vec3(0.10, 0.42, 1.0));
    c = blk;
    if (abs(m - 0.46) < 0.075) c = blu;
    if (abs(m - 0.46) < 0.022) c = mix(blu, vec3(0.75, 0.88, 1.0), 0.3);
    if (m > 0.74) c = red;
    if (head > 0.5 || t < 0.06 || t > 0.86) c = red;
    c *= 0.9 + 0.14 * hs;
  } else {                    // Mandarin rat snake: yellow-hearted black diamonds on grey
    float u = mod(row, 12.0) - 6.0;
    float dd = abs(u) / 4.2 + m / 0.5;
    vec3 gry = srgb(vec3(0.58, 0.55, 0.50)), blk = srgb(vec3(0.05, 0.05, 0.05)), yel = srgb(vec3(0.95, 0.80, 0.24));
    c = gry;
    if (dd < 1.15) c = yel;
    if (dd < 1.0) c = blk;
    if (dd < 0.5) c = yel;
    float l = abs(mod(row + 6.0, 12.0) - 6.0) / 2.2 + abs(m - 0.62) / 0.12;
    if (l < 1.0) c = blk;
    if (m > 0.72) c = mix(srgb(vec3(0.93, 0.88, 0.70)), blk, step(0.78, hs));
    if (head > 0.5) c = mod(floor(row / max(1.0, uHeadRows * 0.28)), 2.0) < 0.5 ? blk : yel;
    c *= 0.9 + 0.15 * hs;
  }
  return c;
}

// Imbricate lattice: candidate scales around p; the most anterior one that covers p wins
void lattice(vec2 p, vec2 rad, out vec2 cid, out vec2 q, out float e, out float found) {
  float i0 = floor(p.x);
  found = 0.0; e = 9.0; cid = vec2(0.0); q = vec2(0.0);
  float bestY = 1e9, nearE = 9.0; vec2 nearC = vec2(0.0), nearQ = vec2(0.0);
  for (int di = -1; di <= 1; di++) {
    float ci = i0 + float(di);
    float off = 0.5 * mod(ci, 2.0);
    float j0 = floor(p.y - off);
    for (int dj = -1; dj <= 1; dj++) {
      float cj = j0 + float(dj);
      vec2 c = vec2(ci + 0.5, cj + 0.5 + off);
      vec2 d = (p - c) / rad;
      float ee = length(d);
      if (ee < 1.0 && c.y < bestY) { bestY = c.y; cid = vec2(ci, cj + off); q = d; e = ee; found = 1.0; }
      if (ee < nearE) { nearE = ee; nearC = vec2(ci, cj + off); nearQ = d; }
    }
  }
  if (found < 0.5) { cid = nearC; q = nearQ; e = nearE; }
}

void snakeEye();
void snakeSkin() {
  float m = abs(fract(vAngle - 0.25 + 0.5) - 0.5) * 2.0;     // 0 spine … 1 belly
  float sideSign = cos(vAngle * 6.28318530718) >= 0.0 ? 1.0 : -1.0;
  bool onHead = vTS.y < uHeadS * 0.9;
  sEye = 0.0; sEyeCatch = 0.0;
  vec2 fw = fwidth(vScale);
  float detail = clamp(1.6 - max(fw.x, fw.y) * 1.4, 0.0, 1.0) * uDetail;   // fade micro-relief when scales get tiny on screen

  vec2 cid, q; float e, found;
  float head = 0.0;
  float rowC;
  if (m > 0.84 && !onHead) {
    // ventral scutes: one wide plate per row
    float r = vScale.y * 0.78;
    float j = floor(r);
    float fy = fract(r) * 2.0 - 1.0;
    float fx = (m - 0.84) / 0.16;
    q = vec2(fx * 0.3, fy);
    e = max(abs(fy), fx * fx * 0.6);
    found = 1.0;
    cid = vec2(-1.0, j);
    rowC = (j + 0.5) / 0.78;
    sHash = h12(vec2(j, 3.1));
    sCol = uBelly * (0.92 + 0.1 * sHash);
    float hgt = 0.35 + 0.65 * (fy * 0.5 + 0.5);
    sGrad = vec2(0.0, 0.25 * (fy * 0.5 + 0.5)) * detail;
    sEdge = smoothstep(0.82, 1.0, abs(fy));
    sAO = mix(1.0, mix(0.72, 1.0, smoothstep(-1.0, -0.6, fy)), detail);
    sRough = 0.0;
    return;
  }
  if (onHead) {
    head = 1.0;
    vec2 ph = vec2(vAngle * uHeadK, vScale.y / uHeadLen);
    lattice(ph, vec2(0.7, 0.78), cid, q, e, found);
    rowC = (cid.y + 0.5) * uHeadLen;
    sHash = h12(vec2(mod(cid.x, uHeadK), cid.y) + 17.0);
  } else {
    lattice(vScale, vec2(0.66, 0.8), cid, q, e, found);
    rowC = cid.y + 0.5;
    sHash = h12(vec2(mod(cid.x, uK), cid.y));
  }
  float mc = abs(fract((cid.x + 0.5) / (head > 0.5 ? uHeadK : uK) - 0.25 + 0.5) - 0.5) * 2.0;
  sCol = pattern(rowC, mc, rowC / uRowsTotal, head, sHash, sideSign);
  if (head > 0.5) sCol = mix(sCol, uBelly * (0.9 + 0.12 * sHash), smoothstep(0.7, 0.78, mc));   // chin and throat

  // relief: a dome that rises towards the free tip, plus an optional keel
  float ins = found;
  // height = (1 - e²) · (0.4 + 0.6·tip): zero slope-blowup at the rim, highest near the free tip
  float tip = 0.5 + 0.5 * clamp(q.y, -1.0, 1.0);
  float body = max(1.0 - e * e, 0.0);
  vec2 g = -2.0 * q * (0.4 + 0.6 * tip) + vec2(0.0, 0.3) * body;
  g *= 0.24;
  float keel = uKeel * (1.0 - head) * exp(-q.x * q.x / 0.018) * smoothstep(-0.9, 0.2, q.y);
  g.x += -uKeel * (1.0 - head) * exp(-q.x * q.x / 0.018) * (2.0 * q.x / 0.018) * 0.05 * smoothstep(-0.9, 0.2, q.y);
  sGrad = g * ins * detail;
  sEdge = smoothstep(0.78, 1.0, e) * ins + (1.0 - ins);
  // shadow under the tip of the scale in front, darker skin in the gaps
  float under = mix(0.5, 1.0, smoothstep(-0.95, -0.25, q.y));
  float rim = mix(1.0, 0.72, smoothstep(0.82, 1.0, e));
  sAO = ins > 0.5 ? under * rim : 0.42;
  sAO = mix(1.0, sAO, detail * 0.9 + 0.1);
  sCol = mix(sCol, sCol * 0.55 + 0.01, (1.0 - ins) * 0.85);
  sRough = (1.0 - ins) * 0.35 + sEdge * 0.12 + keel * 0.08;

  // head details: lips, mouth line, heat pits
  if (vTS.y < uHeadS) {
    float y = sin(vAngle * 6.28318530718);
    float along = vTS.y / uHeadS;
    float lip = smoothstep(-0.1, -0.35, y) * step(along, 0.95);
    sCol = mix(sCol, sCol * 0.85 + vec3(0.06, 0.05, 0.04), lip * 0.25);
    sAO = mix(sAO, 1.0, lip * 0.5);                 // labial scales: no deep gaps (they read as teeth)
    float mouth = smoothstep(0.05, 0.0, abs(y + 0.28 + along * 0.06)) * smoothstep(0.92, 0.75, along);
    sCol *= 1.0 - mouth * 0.85; sAO *= 1.0 - mouth * 0.6;
    if (uPattern < 0.5 || abs(uPattern - 2.0) < 0.5 || abs(uPattern - 3.0) < 0.5) {
      float pit = step(fract(along * 9.0 + 0.3), 0.22) * smoothstep(0.035, 0.0, abs(y + 0.46)) * step(along, 0.7);
      sCol *= 1.0 - pit * 0.5; sAO *= 1.0 - pit * 0.3;
    }
    float nostril = smoothstep(0.035, 0.0, length(vec2(along - 0.09, (abs(y - 0.25)) * 0.35)));
    sCol *= 1.0 - nostril * 0.9;
    snakeEye();
  }
}

// The eyes are part of the skin, not objects on it: a glossy, slightly domed spectacle
// over the iris, set in a ring of small scales and shaded from above by the brow scale.
void snakeEye() {
  float th = vAngle * 6.28318530718;
  float dR = th - uEyeTh;
  dR -= 6.28318530718 * floor((dR + 3.14159265) / 6.28318530718);
  float dL = th - (3.14159265 - uEyeTh);
  dL -= 6.28318530718 * floor((dL + 3.14159265) / 6.28318530718);
  bool right = abs(dR) < abs(dL);
  float dth = right ? dR : dL;
  float rl = length(vec2(vWH.x * sin(th), vWH.y * cos(th)));        // arc length per radian here
  vec2 q = vec2(vTS.y - uEyeS, dth * rl) / uEyeR;                   // x: along the body, y: around
  float up = right ? q.y : -q.y;                                    // towards the spine
  float d = length(q * vec2(0.94, 1.0));
  if (d > 1.45) return;
  // circumorbital scales: a darker ring with a crease right at the eye
  float ring = smoothstep(1.22, 1.03, d);
  sCol = mix(sCol, sCol * 0.82, ring * 0.3);
  sAO = mix(sAO, sAO * 0.8, smoothstep(1.12, 1.0, d) * step(1.0, d));
  if (d >= 1.0) return;
  sEye = smoothstep(1.0, 0.9, d);
  float a = atan(q.y, q.x);
  float fib = 0.6 + 0.4 * h12(vec2(floor(a * 22.0), 7.0)) + 0.2 * sin(a * 61.0 + d * 9.0);
  vec3 iris = uIris * 1.7 * fib * mix(1.3, 0.75, d);
  iris = mix(iris, uIris * 0.3, smoothstep(0.84, 0.99, d));                     // limbal ring
  float pupil = uSlit > 0.5
    ? step(abs(q.x) * 6.5 + q.y * q.y * 0.55, 0.62) * step(abs(q.y), 0.86)
    : step(d, 0.42);
  vec3 c = mix(iris, vec3(0.004), pupil);
  c *= mix(1.0, 0.72, smoothstep(0.35, 0.98, up));                            // brow shadow
  // a catchlight: the wet spectacle always mirrors a bit of sky, up and to the front
  sEyeCatch = smoothstep(0.17, 0.06, length(q - vec2(-0.28, 0.0) - vec2(0.0, 0.34) * (right ? 1.0 : -1.0))) * sEye;
  sCol = mix(sCol, c, sEye);
  // dome of the spectacle
  vec2 g = -q / sqrt(max(1.0 - d * d, 0.08)) * 0.32;
  sGrad = mix(sGrad, vec2(g.y, g.x), sEye);
  sAO = mix(sAO, 1.0, sEye);
}
`;

// What the skin is under the pattern: the relief of each scale tilts the surface, the clear
// coat follows it only loosely (it fills the gaps), the gaps are dull and shaded, the eye is wet.
const FRAG = SKIN_PATTERN + /* glsl */`
uniform vec3 cameraPosition;
uniform vec4 uCoat;       // roughness, clear coat, its roughness, thin film
out vec4 o;
${SKIN}
void main() {
  snakeSkin();
  vec3 Ng = normalize(vN);
  vec3 N = normalize(Ng - (sGrad.x * normalize(vAround) + sGrad.y * normalize(vAlong)));
  // a surface that curves fast across one pixel cannot be mirror-smooth there: it would glitter
  vec3 turn = max(abs(dFdx(Ng)), abs(dFdy(Ng)));
  float curved = max(max(turn.x, turn.y), turn.z);
  Surface s;
  s.albedo = sCol;
  s.rough = min(max(mix(clamp(uCoat.x + sRough + (sHash - 0.5) * 0.06, 0.04, 1.0), 0.045, sEye), 0.0525) + curved, 1.0);
  s.f0 = vec3(0.028); s.f90 = 0.7;
  s.coat = uCoat.y; s.coatRough = min(max(uCoat.z, 0.0525) + curved, 1.0);
  // film thickness drifts slowly along the body (broad rainbow bands that slide as the snake
  // moves), with only a little per-scale jitter
  s.film = uCoat.w * mix(0.7, 1.0, 1.0 - sEdge) * (1.0 - sEye);
  s.thickness = mix(180.0, 560.0, 0.5 + 0.38 * sin(vTS.y * 2.3 + vAngle * 3.1) + (sHash - 0.5) * 0.12);
  s.ao = sAO;
  s.N = N; s.Nc = normalize(mix(Ng, N, 0.8));
  s.glow = vec3(0.9, 0.95, 1.0) * sEyeCatch * 0.9;
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), keyShadow(vW, Ng)), vDepth), 1.0);
}
`;

// what the key light's shadow pass draws: the same body, only its depth
const DEPTH_FRAG = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vAlong; in vec3 vAround; in float vDepth; in vec2 vWH; in vec2 vScale; in float vAngle; in vec2 vTS;
out vec4 o;
void main() { o = vec4(0.0); }
`;

// The belly and iris colours in the species table were chosen through two conversions to
// linear light (so they come out deeper than written): keep it that way, the eyes depend on it.
const deep = (c) => linear(c).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));

export function createSnakeMaterial(sp, k, light) {
  const K = ROWS_K[sp.id] ?? 30;
  const uniforms = {
    ...light.uniforms,
    uCurve: { value: null },
    uBreath: { value: 1 },
    uPattern: { value: sp.pattern },
    uK: { value: K },
    uRowsTotal: { value: 1 },
    uHeadRows: { value: 1 },
    uKeel: { value: sp.keel },
    uHeadS: { value: sp.headLen * sp.radius },
    uHeadK: { value: Math.max(8, 2 * Math.round(K / (HEAD_SCALE[sp.id] ?? 2.6) / 2)) },
    uHeadLen: { value: (HEAD_SCALE[sp.id] ?? 2.6) * 0.85 },
    uBelly: { value: deep(sp.belly) },
    uDetail: { value: 1 },
    uEyeS: { value: sp.headLen * sp.radius * (EYE_POS[sp.id] ?? 0.36) },
    uEyeTh: { value: Math.asin(EYE_UP[sp.id] ?? 0.45) },
    uEyeR: { value: (EYE_R[sp.id] ?? 0.2) * sp.radius },
    uIris: { value: deep(sp.iris) },
    uSlit: { value: sp.pupil === 'slit' ? 1 : 0 },
    uCoat: { value: [sp.rough, sp.coat, 0.12 + sp.rough * 0.25, sp.iridescence] },
  };
  const mat = material({ vertex: VERT, fragment: FRAG, uniforms });
  // the far side of the body is what throws the shadow: the lit side then never shades itself
  const depth = material({ vertex: VERT, fragment: DEPTH_FRAG, uniforms, cull: 'front', polygonOffset: [1, 1] });
  return { mat, depth, uniforms };
}

// ── geometry: rows denser on the head ───────────────────────────────────────────────
function buildRows(sp, rowsBody) {
  const L = sp.length, sh = sp.headLen * sp.radius;
  const sHeadZone = Math.min(L * 0.3, sh * 2.2);
  const headRows = Math.max(26, Math.round(rowsBody * 0.16));
  const ts = [];
  for (let i = 0; i < headRows; i++) {
    const u = i / headRows;
    ts.push((u * u * 0.35 + u * 0.65) * sHeadZone / L);
  }
  const rest = rowsBody;
  for (let i = 0; i <= rest; i++) ts.push((sHeadZone + (L - sHeadZone) * (i / rest)) / L);
  return ts;
}

export function createSnake(sp, k, sim, { quality, light, limit = true }) {
  const s = sim.snakes[k];
  const hi = quality === 'high';
  const RS = hi ? 26 : 18;
  const rowsBody = Math.round((s.n - 1) * (hi ? 3 : 2));
  const ts = buildRows(sp, rowsBody);
  const LS = ts.length;
  const K = ROWS_K[sp.id] ?? 30;

  // per-row profile + scale-row coordinate (∫ ds / scale length)
  const prof = new Float32Array(LS * 4), bellyRow = new Float32Array(LS);
  let rowAcc = 0;
  for (let i = 0; i < LS; i++) {
    const sArc = ts[i] * sp.length;
    const [w, h, belly] = profile(sp, sArc);
    bellyRow[i] = belly;
    const ds = 0.004;
    const [w2] = profile(sp, Math.min(sp.length, sArc + ds));
    if (i > 0) {
      const sPrev = ts[i - 1] * sp.length;
      const rEff = Math.max(0.55 * sp.radius, (w + h) * 0.5);
      rowAcc += (sArc - sPrev) / ((2 * Math.PI * rEff / K) * 0.84);
    }
    prof[i * 4] = w; prof[i * 4 + 1] = h; prof[i * 4 + 2] = -(w2 - w) / ds; prof[i * 4 + 3] = rowAcc;
  }
  const headRowIdx = ts.findIndex((t) => t * sp.length > sp.headLen * sp.radius);

  const nv = LS * (RS + 1);
  const aRow = new Float32Array(nv), aAng = new Float32Array(nv), aProf = new Float32Array(nv * 4), aTS = new Float32Array(nv * 2), aBelly = new Float32Array(nv);
  for (let i = 0; i < LS; i++) for (let j = 0; j <= RS; j++) {
    const v = i * (RS + 1) + j;
    aRow[v] = i; aAng[v] = j / RS;
    aProf.set(prof.subarray(i * 4, i * 4 + 4), v * 4);
    aTS[v * 2] = ts[i]; aTS[v * 2 + 1] = ts[i] * sp.length;
    aBelly[v] = bellyRow[i];
  }
  const idx = [];
  for (let i = 0; i < LS - 1; i++) for (let j = 0; j < RS; j++) {
    const a = i * (RS + 1) + j, b = a + RS + 1;
    // counter-clockwise seen from OUTSIDE: (∂/∂row) × (∂/∂angle) points along the outward
    // normal. (The other order draws the tube inside-out: with back-face culling you then
    // see the far wall's inner side — a half-pipe that almost passes for a snake.)
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new Geometry({
    attributes: { aRow: { data: aRow, size: 1 }, aAng: { data: aAng, size: 1 }, aProf: { data: aProf, size: 4 }, aTS: { data: aTS, size: 2 }, aBelly: { data: aBelly, size: 1 } },
    index: nv > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
  });

  // the body's path, as a table the vertex shader reads: one column per ring, five rows
  // (where it is, its side, its back, which way it runs, how it bends)
  const data = new Float32Array(LS * 5 * 4);
  const tex = new Texture({ width: LS, height: 5, data, format: 'rgba32f', filter: 'nearest' });

  const { mat, depth, uniforms } = createSnakeMaterial(sp, k, light);
  uniforms.uCurve.value = tex;
  uniforms.uRowsTotal.value = rowAcc;
  uniforms.uHeadRows.value = prof[Math.max(0, headRowIdx) * 4 + 3];
  const mesh = new Node(geo, mat);
  mesh.name = 'snake-' + sp.id;
  /** The same body for the shadow pass. */
  const shadow = new Node(geo, depth);

  // ── tongue (the eyes are painted into the skin shader) ─────────────────────────────
  const tongue = new Node(tongueGeometry(), tongueMaterial(light, sp.tongue));
  tongue.visible = false;
  tongue.quaternion = quat.create();
  const group = new Node();
  group.add(mesh, tongue);

  // CPU frame arrays (also used for picking & the camera)
  const P = new Float32Array(LS * 3), SD = new Float32Array(LS * 3), DR = new Float32Array(LS * 3), TT = new Float32Array(LS * 3);
  let lastTime = 0;
  const PD = new Float32Array(LS * 3);   // last frame's dorsal per row
  const KV = new Float32Array(LS * 3);   // curvature vector per row
  let hasPrev = false;
  const vx = [0, 0, 0], vy = [0, 0, 0];


  // render-side smoothing: two passes of [1 2 1] over the particles before the spline,
  // so a momentary kink in the physics never shows up as a crease in the skin
  const sm = new Float32Array(s.n * 3), sm2 = new Float32Array(s.n * 3);
  // thicker snakes are smoothed over a wider window (they cannot bend as tightly)
  const passes = Math.round(Math.min(10, Math.max(2, (sp.radius / s.spacing) ** 2 * 1.2)));
  function smoothChain() {
    const n = s.n, src = sim.pos;
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) sm[i * 3 + c] = src[(s.start + i) * 3 + c];
    for (let pass = 0; pass < passes; pass++) {
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) {
        const a = sm[Math.max(0, i - 1) * 3 + c], b = sm[i * 3 + c], d = sm[Math.min(n - 1, i + 1) * 3 + c];
        sm2[i * 3 + c] = i <= s.nHead || i === n - 1 ? b : (a + 2 * b + d) * 0.25;   // the skull is rigid: leave it
      }
      sm.set(sm2);
    }
  }
  // A snake cannot bend tighter than about twice its own thickness, and its skull not at
  // all — but a particle simulation under pressure will. So the body that is DRAWN is a
  // chain of its own, kept from frame to frame: every frame it is drawn towards the
  // simulated particles and then relaxed until no joint bends past its limit and the
  // skull is a straight line. Because it carries its own state it converges over a few
  // frames and can never snap or whip; where the simulation behaves, it simply follows.
  const Q = new Float32Array(s.n * 3), eMax = new Float32Array(s.n), rho = new Float32Array(s.n);
  let hasQ = false;
  for (let i = 0; i < s.n; i++) {
    // the widest the DRAWN body is around this joint (the jaw is wider than the particle)
    let r = sp.radius * 0.6;
    for (let d = -1; d <= 1; d++) r = Math.max(r, profile(sp, Math.min(sp.length, Math.max(0, (i + d) * s.spacing)))[0]);
    const th = Math.min(0.9, s.spacing / (1.9 * r));
    eMax[i] = s.spacing * Math.sin(th / 2);
    rho[i] = s.spacing / th;                    // tightest radius the body may take here
  }
  // struts: joints `gap` apart may not come closer than the chord of the tightest arc
  const GAPS = [2, 3, 5, 8];
  const strut = GAPS.map((g) => { const a = new Float32Array(s.n); for (let i = 0; i < s.n; i++) { const r = Math.max(rho[i], rho[Math.min(s.n - 1, i + g)]); a[i] = 2 * r * Math.sin(Math.min(Math.PI / 2, (g * s.spacing) / (2 * r))) * 0.985; } return a; });
  // the skull is one bone: its joints lie on a straight line behind the snout
  function skull(n, nH, step, from) {
    const nA = (from ?? Math.min(n - 1, nH + Math.max(2, Math.round(nH * 0.6)))) * 3;
    let ax = Q[0] - Q[nA], ay = Q[1] - Q[nA + 1], az = Q[2] - Q[nA + 2];
    const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    for (let i = 1; i <= nH; i++) { Q[i * 3] = Q[0] - ax * i * step; Q[i * 3 + 1] = Q[1] - ay * i * step; Q[i * 3 + 2] = Q[2] - az * i * step; }
  }
  function relax(sweeps) {
    const n = s.n, nH = Math.min(n - 3, s.nHead), step = s.spacing;
    for (let sweep = 0; sweep < sweeps; sweep++) {
      // the skull: a straight line behind the snout, pointing where snout and head-base say
      // (aimed from a point a little way down the neck, so head and neck meet in line)
      skull(n, nH, step);
      // struts unfold anything the simulation has knocked into a hairpin (the skull is fixed)
      for (let gi = GAPS.length - 1; gi >= 0; gi--) {
        const g = GAPS[gi], min = strut[gi];
        for (let i = Math.max(0, nH - g + 1); i < n - g; i++) {
          const a = i * 3, b = a + g * 3;
          let dx = Q[b] - Q[a], dy = Q[b + 1] - Q[a + 1], dz = Q[b + 2] - Q[a + 2];
          let d = Math.hypot(dx, dy, dz);
          if (d >= min[i]) continue;
          if (d < 1e-7) { dx = Q[a] - Q[Math.max(0, a - 3)]; dy = Q[a + 1] - Q[Math.max(1, a - 2)]; dz = Q[a + 2] - Q[Math.max(2, a - 1)]; d = Math.hypot(dx, dy, dz) || 1; }
          const k = (min[i] - d) / d;
          const wa = i <= nH ? 0 : 0.5, wb = 1 - wa;
          Q[a] -= dx * k * wa; Q[a + 1] -= dy * k * wa; Q[a + 2] -= dz * k * wa;
          Q[b] += dx * k * wb; Q[b + 1] += dy * k * wb; Q[b + 2] += dz * k * wb;
        }
      }
      // bending limits behind it (the head's base does not give: the neck lines up with it)
      for (let jj = nH; jj < n - 1; jj++) {
        const i = sweep & 1 ? n - 1 - jj + nH : jj;
        if (i < nH || i > n - 2) continue;
        const a = (i - 1) * 3, b = i * 3, c = (i + 1) * 3;
        const ex = Q[b] - (Q[a] + Q[c]) * 0.5, ey = Q[b + 1] - (Q[a + 1] + Q[c + 1]) * 0.5, ez = Q[b + 2] - (Q[a + 2] + Q[c + 2]) * 0.5;
        const e = Math.hypot(ex, ey, ez);
        if (e <= eMax[i] || e < 1e-9) continue;
        const k = (e - eMax[i]) / e;
        let wa = 0.25, wb = 0.5, wc = 0.25;
        if (i === nH) { wa = 0; wb = 0; wc = 1.6; } else if (i === nH + 1) { wa = 0; wb = 0.6; wc = 0.4; }
        Q[b] -= ex * k * wb; Q[b + 1] -= ey * k * wb; Q[b + 2] -= ez * k * wb;
        Q[a] += ex * k * wa; Q[a + 1] += ey * k * wa; Q[a + 2] += ez * k * wa;
        Q[c] += ex * k * wc; Q[c + 1] += ey * k * wc; Q[c + 2] += ez * k * wc;
      }
      // joints stay one spacing apart, or a bend could hide by bunching them up
      for (let i = nH; i < n - 1; i++) {
        const a = i * 3, b = a + 3;
        const dx = Q[b] - Q[a], dy = Q[b + 1] - Q[a + 1], dz = Q[b + 2] - Q[a + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-9, k = (d - step) / d;
        const wa = i === nH ? 0 : 0.5, wb = 1 - wa;
        Q[a] += dx * k * wa; Q[a + 1] += dy * k * wa; Q[a + 2] += dz * k * wa;
        Q[b] -= dx * k * wb; Q[b + 1] -= dy * k * wb; Q[b + 2] -= dz * k * wb;
      }
    }
  }
  const QP = new Float32Array(s.n * 3);
  function limitBends(dt) {
    const n = s.n;
    if (!hasQ) { Q.set(sm); relax(120); QP.set(Q); hasQ = true; return; }
    // follow the simulation (the snout exactly, the body with a little give) …
    Q[0] = sm[0]; Q[1] = sm[1]; Q[2] = sm[2];
    for (let i = 3; i < n * 3; i++) Q[i] += (sm[i] - Q[i]) * 0.4;
    // … then make it a body a snake could have …
    relax(8);
    // … that never twitches: no joint of the drawn body moves faster than a snake could
    // (1.3 units a second; a snake in your hand may swing three times as fast). If the
    // simulation lurches, the skin takes a few frames to catch up instead of jumping.
    const cap = (s.held >= 0 ? 4 : 1.3) * dt;
    for (let i = 0; i < n * 3; i += 3) {
      const dx = Q[i] - QP[i], dy = Q[i + 1] - QP[i + 1], dz = Q[i + 2] - QP[i + 2];
      const d = Math.hypot(dx, dy, dz);
      if (d > cap) { const k = cap / d; Q[i] = QP[i] + dx * k; Q[i + 1] = QP[i + 1] + dy * k; Q[i + 2] = QP[i + 2] + dz * k; }
    }
    // the cap holds each joint back on its own, which would bend the skull when the head swings:
    // lay it straight again between its own (capped) ends, so it stays one bone and still never jumps
    { const nH = Math.min(n - 3, s.nHead); skull(n, nH, s.spacing, nH); }
    QP.set(Q);
  }
  function sampleNode(fi, out, o) {
    // Catmull-Rom through the bend-limited chain at fractional index fi
    const n = s.n, pos = Q;
    const start = 0;
    const i1 = Math.min(n - 2, Math.max(0, Math.floor(fi)));
    const f = Math.min(1, Math.max(0, fi - i1));
    const i0 = Math.max(0, i1 - 1), i2 = Math.min(n - 1, i1 + 1), i3 = Math.min(n - 1, i1 + 2);
    const f2 = f * f, f3 = f2 * f;
    for (let c = 0; c < 3; c++) {
      const p0 = pos[(start + i0) * 3 + c], p1 = pos[(start + i1) * 3 + c], p2 = pos[(start + i2) * 3 + c], p3 = pos[(start + i3) * 3 + c];
      out[o + c] = 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (-p0 + 3 * p1 - 3 * p2 + p3) * f3);
    }
  }

  function update(time) {
    const n = s.n;
    smoothChain();
    const dt = Math.min(0.05, Math.max(1 / 120, time - lastTime || 1 / 60)); lastTime = time;
    if (limit) limitBends(dt); else Q.set(sm);
    for (let i = 0; i < LS; i++) sampleNode(ts[i] * (n - 1), P, i * 3);
    // tangents (towards the tail)
    for (let i = 0; i < LS; i++) {
      const a = Math.max(0, i - 1), b = Math.min(LS - 1, i + 1);
      let x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2];
      const l = Math.hypot(x, y, z) || 1;
      TT[i * 3] = x / l; TT[i * 3 + 1] = y / l; TT[i * 3 + 2] = z / l;
    }
    // Frame along the body: rotation-minimising from the head, turned (by a bounded angle)
    // towards "belly down", and anchored to the previous frame's frame so the roll can't
    // snap — without this a head pointing straight up has no defined "up", and its eyes
    // jump around the head from one frame to the next.
    const first = !hasPrev;
    let dx = 0, dy = 1, dz = 0;
    for (let i = 0; i < LS; i++) {
      const tx = TT[i * 3], ty = TT[i * 3 + 1], tz = TT[i * 3 + 2];
      if (i === 0 && !first) { dx = PD[0]; dy = PD[1]; dz = PD[2]; }
      // project onto the plane ⟂ T
      let d = dx * tx + dy * ty + dz * tz;
      dx -= tx * d; dy -= ty * d; dz -= tz * d;
      let l = Math.hypot(dx, dy, dz);
      if (l < 1e-4) {          // degenerate: any vector ⟂ T, continuous with the last frame
        const ax = Math.abs(tx) < 0.9 ? 1 : 0, ay = ax ? 0 : 1;
        dx = ay * tz - 0; dy = 0 * tx - ax * tz; dz = ax * ty - ay * tx;
        l = Math.hypot(dx, dy, dz) || 1;
      }
      dx /= l; dy /= l; dz /= l;
      // temporal damping: meet last frame's roll halfway
      if (!first && i > 0) rotateTowards(tx, ty, tz, PD[i * 3], PD[i * 3 + 1], PD[i * 3 + 2], 0.5, 3.2);
      // belly down, where "down" means something (the body is not near-vertical here)
      const ux = -tx * ty, uy = 1 - ty * ty, uz = -tz * ty;
      const ul = Math.hypot(ux, uy, uz);
      if (ul > 0.15) {
        const w = (first && i === 0 ? 1 : i === 0 ? 0.06 : 0.22) * Math.min(1, ul * ul * 1.4);
        rotateTowards(tx, ty, tz, ux / ul, uy / ul, uz / ul, w, first && i === 0 ? 3.2 : 0.3);
      }
      DR[i * 3] = dx; DR[i * 3 + 1] = dy; DR[i * 3 + 2] = dz;
      // side = T × dorsal
      SD[i * 3] = ty * dz - tz * dy; SD[i * 3 + 1] = tz * dx - tx * dz; SD[i * 3 + 2] = tx * dy - ty * dx;
    }
    PD.set(DR); hasPrev = true;

    // rotate (dx,dy,dz) about the unit axis T towards target v (projected ⟂ T) by
    // fraction f of the angle between them, at most maxA radians
    function rotateTowards(tx, ty, tz, vx, vy, vz, f, maxA) {
      let vd = vx * tx + vy * ty + vz * tz;
      vx -= tx * vd; vy -= ty * vd; vz -= tz * vd;
      const vl = Math.hypot(vx, vy, vz);
      if (vl < 1e-4) return;
      vx /= vl; vy /= vl; vz /= vl;
      // signed angle from d to v around T
      const cx = dy * vz - dz * vy, cy = dz * vx - dx * vz, cz = dx * vy - dy * vx;
      const ang = Math.atan2(cx * tx + cy * ty + cz * tz, dx * vx + dy * vy + dz * vz);
      const a = Math.max(-maxA, Math.min(maxA, ang * f));
      const c = Math.cos(a), sn = Math.sin(a);
      // Rodrigues about T (d ⟂ T)
      const kx = ty * dz - tz * dy, ky = tz * dx - tx * dz, kz = tx * dy - ty * dx;
      const nx = dx * c + kx * sn, ny = dy * c + ky * sn, nz = dz * c + kz * sn;
      const nl = Math.hypot(nx, ny, nz) || 1;
      dx = nx / nl; dy = ny / nl; dz = nz / nl;
    }
    for (let i = 0; i < LS; i++) {
      data[i * 4] = P[i * 3]; data[i * 4 + 1] = P[i * 3 + 1]; data[i * 4 + 2] = P[i * 3 + 2];
      const r1 = (LS + i) * 4, r2 = (2 * LS + i) * 4, r3 = (3 * LS + i) * 4;
      data[r1] = SD[i * 3]; data[r1 + 1] = SD[i * 3 + 1]; data[r1 + 2] = SD[i * 3 + 2];
      data[r2] = DR[i * 3]; data[r2 + 1] = DR[i * 3 + 1]; data[r2 + 2] = DR[i * 3 + 2];
      data[r3] = TT[i * 3]; data[r3 + 1] = TT[i * 3 + 1]; data[r3 + 2] = TT[i * 3 + 2];
    }
    // curvature vector dT/ds (points to the centre of the bend, length 1/radius), smoothed
    // along the body so the inner-bend squeeze in the vertex shader never makes a crease
    for (let i = 0; i < LS; i++) {
      const a = Math.max(0, i - 1), b = Math.min(LS - 1, i + 1);
      const ds = Math.hypot(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]) || 1;
      KV[i * 3] = (TT[b * 3] - TT[a * 3]) / ds; KV[i * 3 + 1] = (TT[b * 3 + 1] - TT[a * 3 + 1]) / ds; KV[i * 3 + 2] = (TT[b * 3 + 2] - TT[a * 3 + 2]) / ds;
    }
    for (let pass = 0; pass < 3; pass++) {
      let px = KV[0], py = KV[1], pz = KV[2];
      for (let i = 1; i < LS - 1; i++) {
        const cx = KV[i * 3], cy = KV[i * 3 + 1], cz = KV[i * 3 + 2];
        KV[i * 3] = (px + 2 * cx + KV[i * 3 + 3]) * 0.25; KV[i * 3 + 1] = (py + 2 * cy + KV[i * 3 + 4]) * 0.25; KV[i * 3 + 2] = (pz + 2 * cz + KV[i * 3 + 5]) * 0.25;
        px = cx; py = cy; pz = cz;
      }
    }
    for (let i = 0; i < LS; i++) {
      const r4 = (4 * LS + i) * 4;
      data[r4] = KV[i * 3]; data[r4 + 1] = KV[i * 3 + 1]; data[r4 + 2] = KV[i * 3 + 2];
    }
    tex.touch();
    uniforms.uBreath.value = 1 + 0.02 * Math.sin(time * (1.1 + k * 0.07) + k);

    // tongue: out-flick-in
    const fl = s.flick;
    const ext = fl > 0 ? Math.sin(Math.PI * Math.min(1, (1 - fl) * 1.15)) : 0;
    tongue.visible = ext > 0.03;
    if (tongue.visible) {
      const fn = frameAt((0.1 * sp.radius) / sp.length);
      // out and slightly down, the tips waving while it is out
      const wig = Math.sin(time * 34 + k) * 0.3 * ext;
      for (let c = 0; c < 3; c++) { vy[c] = fn.dr[c]; vx[c] = -fn.t[c] + fn.dr[c] * (-0.18 + wig); }
      quat.look(tongue.quaternion, vx, vy);            // the tongue is built along its own +z, its top towards +y
      for (let c = 0; c < 3; c++) tongue.position[c] = fn.p[c] - fn.dr[c] * sp.radius * 0.07;
      const wS = sp.radius * 1.25;
      tongue.scale[0] = wS * (0.55 + 0.45 * ext); tongue.scale[1] = wS; tongue.scale[2] = sp.radius * 1.5 * ext;
    }
  }

  const fr = { p: [0, 0, 0], sd: [0, 0, 0], dr: [0, 0, 0], t: [0, 0, 0] };
  function frameAt(t) {
    // nearest rows around t (rows are sorted)
    let lo = 0, hi2 = LS - 1;
    while (hi2 - lo > 1) { const mid = (lo + hi2) >> 1; if (ts[mid] <= t) lo = mid; else hi2 = mid; }
    const f = ts[hi2] > ts[lo] ? Math.min(1, Math.max(0, (t - ts[lo]) / (ts[hi2] - ts[lo]))) : 0;
    for (let c = 0; c < 3; c++) {
      fr.p[c] = P[lo * 3 + c] + (P[hi2 * 3 + c] - P[lo * 3 + c]) * f;
      fr.sd[c] = SD[lo * 3 + c] + (SD[hi2 * 3 + c] - SD[lo * 3 + c]) * f;
      fr.dr[c] = DR[lo * 3 + c] + (DR[hi2 * 3 + c] - DR[lo * 3 + c]) * f;
      fr.t[c] = TT[lo * 3 + c] + (TT[hi2 * 3 + c] - TT[lo * 3 + c]) * f;
    }
    return fr;
  }

  function headPoint() {
    const f = frameAt((sp.headLen * sp.radius * 0.45) / sp.length);
    return { x: f.p[0] + f.dr[0] * sp.radius * 0.3, y: f.p[1] + f.dr[1] * sp.radius * 0.3, z: f.p[2] + f.dr[2] * sp.radius * 0.3 };
  }

  function dispose() {
    geo.dispose(); tex.dispose(); tongue.geometry.dispose();
  }

  return { sp, k, group, mesh, shadow, update, headPoint, frameAt, dispose, rows: LS, verts: nv, chain: Q };
}

// The tongue is a plain glossy surface in the same light.
const TONGUE_VERT = /* glsl */`
in vec3 position; in vec3 normal;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(modelMatrix);
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;
const TONGUE_FRAG = /* glsl */`
in vec3 vW; in vec3 vN; in float vDepth; out vec4 o;
uniform vec3 cameraPosition; uniform vec3 uColor;
${SKIN}
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  Surface s = plain(uColor, 0.4, N);
  s.coat = 0.5;
  o = vec4(intoFog(shade(s, normalize(cameraPosition - vW), 1.0), vDepth), 1.0);
}
`;
function tongueMaterial(light, colour) {
  return material({ vertex: TONGUE_VERT, fragment: TONGUE_FRAG, uniforms: { ...light.uniforms, uColor: { value: linear(colour) } }, cull: 'none' });
}

// Forked tongue along +z (length 1): two tapered strands that run together, then part.
function tongueGeometry() {
  const SEG = 14, RAD = 5;
  const pos = [], idx = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG;
      const fork = Math.pow(Math.max(0, (u - 0.58) / 0.42), 1.3);
      const cy = -0.05 * Math.sin(Math.PI * u) + 0.07 * fork, cx = side * (0.012 + 0.16 * fork);
      const r = 0.05 * (1 - 0.9 * u * u);
      for (let j = 0; j < RAD; j++) {
        const a = (j / RAD) * Math.PI * 2;
        pos.push(cx - Math.cos(a) * r, cy + Math.sin(a) * r * 0.55, u);
      }
    }
    for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) {
      const a = base + i * RAD + j, b = base + i * RAD + ((j + 1) % RAD), c = a + RAD, d = b + RAD;
      idx.push(a, c, b, b, c, d);
    }
  }
  // every corner faces the average of the triangles that meet there
  const normal = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const v of [a, b, c]) { normal[v] += nx; normal[v + 1] += ny; normal[v + 2] += nz; }
  }
  for (let i = 0; i < normal.length; i += 3) { const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1; normal[i] /= l; normal[i + 1] /= l; normal[i + 2] /= l; }
  return new Geometry({ attributes: { position: { data: new Float32Array(pos) }, normal: { data: normal } }, index: new Uint16Array(idx) });
}
