// serpentine/snake.js — turning simulation particles into snakes.
//
// Each snake is ONE static grid mesh (rings × segments). Every frame the CPU fits a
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

import * as THREE from 'three';

const HEAD_W = { python: 1.15, milk: 1.0, gtp: 1.28, rainbow: 1.1, sunbeam: 0.98, gaboon: 1.3, bluecoral: 0.86, mandarin: 0.96 };
const ROWS_K = { python: 44, milk: 26, gtp: 40, rainbow: 38, sunbeam: 22, gaboon: 36, bluecoral: 18, mandarin: 24 };
// eyes: radius (× body radius), distance from the snout (× head length), height on the side (sin θ)
const EYE_R = { python: 0.27, milk: 0.33, gtp: 0.31, rainbow: 0.28, sunbeam: 0.22, gaboon: 0.25, bluecoral: 0.24, mandarin: 0.33 };
const EYE_POS = { python: 0.4, milk: 0.4, gtp: 0.38, rainbow: 0.4, sunbeam: 0.4, gaboon: 0.36, bluecoral: 0.42, mandarin: 0.4 };
const EYE_UP = { python: 0.36, milk: 0.34, gtp: 0.4, rainbow: 0.36, sunbeam: 0.4, gaboon: 0.5, bluecoral: 0.34, mandarin: 0.34 };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Cross-section half-width / half-height at arc length s from the nose.
export function profile(sp, s) {
  const R = sp.radius, L = sp.length, sh = sp.headLen * R;
  const hw = HEAD_W[sp.id] ?? 1;
  let w, h;
  const u = s / sh;
  if (u <= 1) {
    w = R * (0.5 + (hw - 0.5) * Math.pow(smooth(0, 0.85, u), 0.8));
    h = R * (0.46 + 0.3 * smooth(0, 0.9, u));
  } else if (u <= 1.45) {
    const k = smooth(1, 1.45, u);
    w = R * (hw + (0.84 - hw) * k);
    h = R * (0.76 + (0.84 - 0.76) * k);
  } else {
    const t = s / L, t0 = (1.45 * sh) / L;
    const body = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - t0) / (0.8 - t0))));
    w = R * (0.86 + 0.14 * body);
    h = w * 0.96;
  }
  const t = s / L;
  if (t > 0.76) {
    const k = Math.pow(Math.max(0, (1 - t) / 0.24), 0.95);
    w *= Math.max(k, 0); h *= Math.max(k, 0);
  }
  // round the snout and the tail tip
  const capN = Math.sqrt(Math.min(1, s / (0.32 * R)));
  const capT = Math.sqrt(Math.min(1, (L - s) / (0.08 * R)));
  return [w * capN * capT, h * capN * capT];
}

// ── GLSL ──────────────────────────────────────────────────────────────────────────────
const VERT_PARS = /* glsl */`
uniform sampler2D uCurve;
uniform float uBreath;
attribute float aRow;
attribute float aAng;
attribute vec4 aProf;   // half-width, half-height, -dr/ds, scale-row coordinate
attribute vec2 aTS;     // t (0..1 along body), s (arc length from the nose)
varying vec3 vAlongV;
varying vec3 vAroundV;
varying vec2 vScale;
varying float vAngle;
varying vec2 vTS;
varying float vSide;
varying vec2 vWH;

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
  float hb = sw < 0.0 ? h * 0.86 : h;            // slightly flattened belly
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
`;

const FRAG_PARS = /* glsl */`
uniform float uPattern;
uniform float uK;
uniform float uRowsTotal;
uniform float uHeadRows;
uniform float uKeel;
uniform float uHeadS;
uniform vec3 uBelly;
uniform float uDetail;
uniform float uEyeS;      // arc length of the eyes from the snout
uniform float uEyeTh;     // angle of the right eye above the side line (left = π − it)
uniform float uEyeR;      // eye radius (world)
uniform vec3 uIris;
uniform float uSlit;
varying vec2 vWH;
varying vec3 vAlongV;
varying vec3 vAroundV;
varying vec2 vScale;
varying float vAngle;
varying vec2 vTS;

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
    if (head > 0.5) { c = tan; if (abs(m - 0.36) < 0.08) c = brn; }
    c *= 0.88 + 0.2 * hs;
  } else if (P == 6) {        // blue Malayan coral snake
    vec3 red = srgb(vec3(0.92, 0.20, 0.12)), blk = srgb(vec3(0.03, 0.035, 0.07)), blu = srgb(vec3(0.30, 0.58, 1.0));
    c = blk;
    if (abs(m - 0.46) < 0.075) c = blu;
    if (abs(m - 0.46) < 0.022) c = mix(blu, vec3(0.9), 0.35);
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
  bool onHead = vTS.y < uHeadS * 0.86 && m < 0.78;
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
    vec2 ph = vec2(vScale.x / 2.6, vScale.y / 2.2);
    lattice(ph, vec2(0.7, 0.78), cid, q, e, found);
    rowC = (cid.y + 0.5) * 2.2;
    sHash = h12(cid + 17.0);
  } else {
    lattice(vScale, vec2(0.66, 0.8), cid, q, e, found);
    rowC = cid.y + 0.5;
    sHash = h12(vec2(mod(cid.x, uK), cid.y));
  }
  float mc = abs(fract((cid.x + 0.5) / (head > 0.5 ? uK / 2.6 : uK) - 0.25 + 0.5) - 0.5) * 2.0;
  sCol = pattern(rowC, mc, rowC / uRowsTotal, head, sHash, sideSign);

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
  float ring = smoothstep(1.3, 1.04, d);
  sCol = mix(sCol, sCol * 0.78, ring * 0.5);
  sAO = mix(sAO, sAO * 0.75, smoothstep(1.16, 1.0, d) * step(1.0, d));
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
  sEyeCatch = smoothstep(0.24, 0.1, length(q - vec2(-0.28, 0.0) - vec2(0.0, 0.34) * (right ? 1.0 : -1.0))) * sEye;
  sCol = mix(sCol, c, sEye);
  // dome of the spectacle
  vec2 g = -q / sqrt(max(1.0 - d * d, 0.08)) * 0.32;
  sGrad = mix(sGrad, vec2(g.y, g.x), sEye);
  sAO = mix(sAO, 1.0, sEye);
}
`;

export function createSnakeMaterial(sp, k, { quality }) {
  const uniforms = {
    uCurve: { value: null },
    uBreath: { value: 1 },
    uPattern: { value: sp.pattern },
    uK: { value: ROWS_K[sp.id] ?? 30 },
    uRowsTotal: { value: 1 },
    uHeadRows: { value: 1 },
    uKeel: { value: sp.keel },
    uHeadS: { value: sp.headLen * sp.radius },
    uBelly: { value: new THREE.Color(sp.belly).convertSRGBToLinear() },
    uDetail: { value: 1 },
    uEyeS: { value: sp.headLen * sp.radius * (EYE_POS[sp.id] ?? 0.36) },
    uEyeTh: { value: Math.asin(EYE_UP[sp.id] ?? 0.45) },
    uEyeR: { value: (EYE_R[sp.id] ?? 0.2) * sp.radius },
    uIris: { value: new THREE.Color(sp.iris).convertSRGBToLinear() },
    uSlit: { value: sp.pupil === 'slit' ? 1 : 0 },
  };
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: sp.rough,
    metalness: 0,
    clearcoat: sp.coat,
    clearcoatRoughness: 0.12 + sp.rough * 0.25,
    iridescence: sp.iridescence,
    iridescenceIOR: 1.55,
    specularIntensity: 0.7,
    envMapIntensity: 1.0,
  });
  mat.iridescenceThicknessMinimum = 180;
  mat.iridescenceThicknessMaximum = 560;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <beginnormal_vertex>', `
        vec3 sPos, sNrm, sAlong, sAround;
        snakeVertex(sPos, sNrm, sAlong, sAround);
        vec3 objectNormal = sNrm;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3( tangent.xyz );
        #endif
        vAlongV = normalize(normalMatrix * sAlong);
        vAroundV = normalize(normalMatrix * sAround);
        vScale = vec2(aAng * ${(ROWS_K[sp.id] ?? 30).toFixed(1)}, aProf.w);
        vAngle = aAng;
        vTS = aTS;
        vWH = aProf.xy;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = sPos;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\nsnakeSkin();\ndiffuseColor.rgb *= sCol;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.9, 0.95, 1.0) * sEyeCatch * 1.4;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(roughnessFactor + sRough + (sHash - 0.5) * 0.06, 0.04, 1.0), 0.045, sEye);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal - (sGrad.x * vAroundV + sGrad.y * vAlongV));`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
        #ifdef USE_CLEARCOAT
          clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.8));
        #endif`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_IRIDESCENCE
          // film thickness drifts slowly along the body (broad rainbow bands that slide
          // as the snake moves), with only a little per-scale jitter
          material.iridescenceThickness = mix(iridescenceThicknessMinimum, iridescenceThicknessMaximum,
            0.5 + 0.38 * sin(vTS.y * 2.3 + vAngle * 3.1) + (sHash - 0.5) * 0.12);
          material.iridescence *= mix(0.7, 1.0, 1.0 - sEdge) * (1.0 - sEye);
        #endif`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= sAO;
        reflectedLight.indirectSpecular *= sAO;
        reflectedLight.directDiffuse *= mix(1.0, sAO, 0.55);
        reflectedLight.directSpecular *= mix(1.0, sAO, 0.75);
        #if defined( USE_CLEARCOAT )
          clearcoatSpecularIndirect *= sAO;
          clearcoatSpecularDirect *= mix(1.0, sAO, 0.8);
        #endif`);
  };
  mat.customProgramCacheKey = () => 'snake-skin-' + (sp.iridescence > 0 ? 'iri' : 'std') + '-' + (ROWS_K[sp.id] ?? 30);

  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <begin_vertex>', 'vec3 sPos, sNrm, sAlong, sAround; snakeVertex(sPos, sNrm, sAlong, sAround); vec3 transformed = sPos;');
  };
  depth.customProgramCacheKey = () => 'snake-depth';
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

export function createSnake(sp, k, sim, { quality }) {
  const s = sim.snakes[k];
  const hi = quality === 'high';
  const RS = hi ? 26 : 18;
  const rowsBody = Math.round((s.n - 1) * (hi ? 3 : 2));
  const ts = buildRows(sp, rowsBody);
  const LS = ts.length;
  const K = ROWS_K[sp.id] ?? 30;

  // per-row profile + scale-row coordinate (∫ ds / scale length)
  const prof = new Float32Array(LS * 4);
  let rowAcc = 0;
  for (let i = 0; i < LS; i++) {
    const sArc = ts[i] * sp.length;
    const [w, h] = profile(sp, sArc);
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
  const aRow = new Float32Array(nv), aAng = new Float32Array(nv), aProf = new Float32Array(nv * 4), aTS = new Float32Array(nv * 2);
  for (let i = 0; i < LS; i++) for (let j = 0; j <= RS; j++) {
    const v = i * (RS + 1) + j;
    aRow[v] = i; aAng[v] = j / RS;
    aProf.set(prof.subarray(i * 4, i * 4 + 4), v * 4);
    aTS[v * 2] = ts[i]; aTS[v * 2 + 1] = ts[i] * sp.length;
  }
  const idx = [];
  for (let i = 0; i < LS - 1; i++) for (let j = 0; j < RS; j++) {
    const a = i * (RS + 1) + j, b = a + RS + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  geo.setAttribute('aRow', new THREE.BufferAttribute(aRow, 1));
  geo.setAttribute('aAng', new THREE.BufferAttribute(aAng, 1));
  geo.setAttribute('aProf', new THREE.BufferAttribute(aProf, 4));
  geo.setAttribute('aTS', new THREE.BufferAttribute(aTS, 2));
  geo.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 6);

  const data = new Float32Array(LS * 5 * 4);
  const tex = new THREE.DataTexture(data, LS, 5, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;

  const { mat, depth, uniforms } = createSnakeMaterial(sp, k, { quality });
  uniforms.uCurve.value = tex;
  uniforms.uRowsTotal.value = rowAcc;
  uniforms.uHeadRows.value = prof[Math.max(0, headRowIdx) * 4 + 3];
  const mesh = new THREE.Mesh(geo, mat);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = 'snake-' + sp.id;

  // ── tongue (the eyes are painted into the skin shader) ─────────────────────────────
  const tongue = new THREE.Mesh(tongueGeometry(), new THREE.MeshPhysicalMaterial({ color: sp.tongue, roughness: 0.35, clearcoat: 0.6, sheen: 0.4 }));
  tongue.visible = false;
  const group = new THREE.Group();
  group.add(mesh, tongue);

  // CPU frame arrays (also used for picking & the camera)
  const P = new Float32Array(LS * 3), SD = new Float32Array(LS * 3), DR = new Float32Array(LS * 3), TT = new Float32Array(LS * 3);
  const PD = new Float32Array(LS * 3);   // last frame's dorsal per row
  let hasPrev = false;
  const tmpQ = new THREE.Quaternion(), mx = new THREE.Matrix4();
  const vx = new THREE.Vector3(), vy = new THREE.Vector3(), vz = new THREE.Vector3();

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
        sm2[i * 3 + c] = i === 0 || i === n - 1 ? b : (a + 2 * b + d) * 0.25;
      }
      sm.set(sm2);
    }
  }
  function sampleNode(fi, out, o) {
    // Catmull-Rom through the (smoothed) particles at fractional index fi
    const n = s.n, pos = sm;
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
      // curvature vector dT/ds (points to the centre of the bend, length 1/radius)
      const a = Math.max(0, i - 1), b = Math.min(LS - 1, i + 1);
      const ds = Math.hypot(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]) || 1;
      const r4 = (4 * LS + i) * 4;
      data[r4] = (TT[b * 3] - TT[a * 3]) / ds; data[r4 + 1] = (TT[b * 3 + 1] - TT[a * 3 + 1]) / ds; data[r4 + 2] = (TT[b * 3 + 2] - TT[a * 3 + 2]) / ds;
    }
    tex.needsUpdate = true;
    uniforms.uBreath.value = 1 + 0.02 * Math.sin(time * (1.1 + k * 0.07) + k);

    // tongue: out-flick-in
    const fl = s.flick;
    const ext = fl > 0 ? Math.sin(Math.PI * Math.min(1, (1 - fl) * 1.15)) : 0;
    tongue.visible = ext > 0.03;
    if (tongue.visible) {
      const fn = frameAt(0.05 * sp.radius / sp.length);
      vx.set(-fn.t[0], -fn.t[1], -fn.t[2]);
      vy.set(fn.dr[0], fn.dr[1], fn.dr[2]);
      // a slight downward angle, wiggling while out
      const wig = Math.sin(time * 38 + k) * 0.35 * ext;
      vx.addScaledVector(vy, -0.25 + wig).normalize();
      vz.crossVectors(vx, vy).normalize();
      vy.crossVectors(vz, vx).normalize();
      mx.makeBasis(vx, vy, vz);
      tongue.quaternion.setFromRotationMatrix(mx);
      tongue.position.set(fn.p[0] - fn.dr[0] * sp.radius * 0.12, fn.p[1] - fn.dr[1] * sp.radius * 0.12, fn.p[2] - fn.dr[2] * sp.radius * 0.12);
      const len = sp.radius * 2.0 * ext;
      tongue.scale.set(len, sp.radius * 0.32, sp.radius * 0.32 * (0.6 + 0.4 * ext));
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
    return new THREE.Vector3(f.p[0] + f.dr[0] * sp.radius * 0.3, f.p[1] + f.dr[1] * sp.radius * 0.3, f.p[2] + f.dr[2] * sp.radius * 0.3);
  }

  function dispose() {
    geo.dispose(); mat.dispose(); depth.dispose(); tex.dispose();
    tongue.geometry.dispose(); tongue.material.dispose();
  }

  return { sp, k, group, mesh, update, headPoint, frameAt, dispose, rows: LS, verts: nv };
}

// Forked tongue along +X (length 1), thickness along Y/Z (unit)
function tongueGeometry() {
  const parts = [];
  const stem = new THREE.CylinderGeometry(0.11, 0.14, 0.62, 8, 1, false);
  stem.rotateZ(-Math.PI / 2); stem.translate(0.31, 0, 0);
  parts.push(stem);
  for (const sg of [1, -1]) {
    const tine = new THREE.CylinderGeometry(0.015, 0.1, 0.42, 6, 1, false);
    tine.rotateZ(-Math.PI / 2);
    tine.rotateY(sg * 0.5);
    tine.translate(0.6 + 0.18, 0, sg * 0.1);
    parts.push(tine);
  }
  const merged = mergeGeos(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

function mergeGeos(geos) {
  let nv = 0, ni = 0;
  for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint16Array(ni);
  let vo = 0, io = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.array[i] + vo;
    vo += g.attributes.position.count; io += g.index.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
