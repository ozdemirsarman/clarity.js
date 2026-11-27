// lightkeeper/world.js — everything that is not water: the sky, the headland and its
// lighthouse, the rocks, the boats and the two channel buoys. All of it is built in code
// (no models, no image files), so the whole night is a few kilobytes on the wire.

import { Geometry, Mesh, Node, material, mat4, box, cylinder, cone, sphere, torus, lathe, plane, normals, translate, scale, rotateY } from '@clarity-js/gl';
import { SKY, BEAM, LIT } from './glsl.js';
import { LAMP, GOALS } from './sim.js';
import { waveHeight } from './sea.js';

export const OCCLUDER = 2;            // layer bit: things that cast a shadow in the beam
const GLOWS = 40;                     // lamps, buoy lights and flares that can shine at once

function rng(seed) {
  let a = (seed * 4294967296) >>> 0 || 1;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** A colour as painters write it (0xrrggbb) → the linear light a shader works in. */
const paintOf = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ── shaders: one for everything solid, one for the sky, one for everything that glows ──
const SOLID_V = /* glsl */`
in vec3 position;
in vec3 normal;
in vec3 color;
in vec3 aMat;                  // roughness, metalness, and > 0 if it shines by itself (a window, a lamp)
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vN; out vec3 vColor; out vec3 vMat; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0), e = viewMatrix * w;
  vW = w.xyz; vN = mat3(modelMatrix) * normal; vColor = color; vMat = aMat; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;
const SOLID_F = /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vColor; in vec3 vMat; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform float uGlow;
${BEAM}
${LIT}
void main() {
  if (vMat.z > 0.0) { o = vec4(vColor * uGlow, 1.0); return; }
  vec3 c = nightLit(vColor, normalize(vN), vW, normalize(cameraPosition - vW), vMat.x, vMat.y);
  o = vec4(nightFog(c, vDepth), 1.0);
}
`;
/** What the lamp's depth picture is drawn with: the same shapes, depth only. */
export const DEPTH_F = /* glsl */`out vec4 o; void main() { o = vec4(0.0); }`;
export { SOLID_V };

const SKY_V = /* glsl */`
in vec3 position;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vDir;
void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = vec4(p.xy, p.w * 0.999999, p.w); }
`;
const SKY_F = /* glsl */`
in vec3 vDir; out vec4 o;
${SKY}
void main() { vec3 d = normalize(vDir); d.y = max(d.y, -0.02); o = vec4(skyColor(normalize(d), 1.0), 1.0); }
`;
// a light seen from afar: a soft disc that always faces the eye, added onto the picture
const GLOW_V = /* glsl */`
in vec3 position;
in vec4 aGlow;                 // where it is, and how wide
in vec3 aTint;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec2 vQ; out vec3 vTint;
void main() {
  vQ = position.xy * 2.0; vTint = aTint;
  vec4 e = viewMatrix * vec4(aGlow.xyz, 1.0);
  e.xy += position.xy * aGlow.w;
  gl_Position = projectionMatrix * e;
}
`;
const GLOW_F = /* glsl */`
in vec2 vQ; in vec3 vTint; out vec4 o;
void main() { float v = max(0.0, 1.0 - length(vQ)); o = vec4(vTint * min(1.0, pow(v, 2.4) * 0.85 + pow(v, 9.0) * 0.6), 1.0); }
`;
const GLASS_F = /* glsl */`
in vec3 vColor; out vec4 o;
void main() { o = vec4(vColor, 1.0); }
`;

// ── building: shapes go in as triangle lists, one mesh comes out ───────────────────
/** Collects parts into one geometry. A part: triangles, a colour (or a function of a triangle), [roughness, metalness, glow], and how round its edges are. */
function builder() {
  const pos = [], nor = [], col = [], mat = [];
  const b = {
    /** colour: [r, g, b], or (centreY, facingUp, topY) → [r, g, b] for every triangle; crease: 0 facets, 40+ rounds the edges. */
    add(p, colour, surface = [0.8, 0, 0], crease = 0) {
      const n = normals(p, crease), pick = typeof colour === 'function';
      for (let i = 0; i < p.length; i += 9) {
        let c = colour;
        if (pick) {
          const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
          const up = (az * bx - ax * bz) / (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) || 1);
          c = colour((p[i + 1] + p[i + 4] + p[i + 7]) / 3, up, Math.max(p[i + 1], p[i + 4], p[i + 7]));
        }
        for (let k = 0; k < 9; k += 3) { pos.push(p[i + k], p[i + k + 1], p[i + k + 2]); nor.push(n[i + k], n[i + k + 1], n[i + k + 2]); col.push(c[0], c[1], c[2]); mat.push(surface[0], surface[1], surface[2]); }
      }
      return b;
    },
    /** A part that already has a colour at every corner. */
    addPainted(p, colours, surface = [0.8, 0, 0], crease = 0) {
      const n = normals(p, crease);
      for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(colours[i], colours[i + 1], colours[i + 2]); mat.push(surface[0], surface[1], surface[2]); }
      return b;
    },
    get size() { return pos.length / 3; },
    geometry: () => new Geometry({ attributes: { position: { data: new Float32Array(pos) }, normal: { data: new Float32Array(nor) }, color: { data: new Float32Array(col) }, aMat: { data: new Float32Array(mat) } } }),
  };
  return b;
}

// ── stone ──────────────────────────────────────────────────────────────────────
function hash3(x, y, z, s) { let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453; return h - Math.floor(h); }
function noise3(x, y, z, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), tx = f(x - x0), ty = f(y - y0), tz = f(z - z0);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash3(x0, y0, z0, s), hash3(x0 + 1, y0, z0, s), tx), l(hash3(x0, y0 + 1, z0, s), hash3(x0 + 1, y0 + 1, z0, s), tx), ty),
    l(l(hash3(x0, y0, z0 + 1, s), hash3(x0 + 1, y0, z0 + 1, s), tx), l(hash3(x0, y0 + 1, z0 + 1, s), hash3(x0 + 1, y0 + 1, z0 + 1, s), tx), ty), tz);
}

/** A sea-worn rock: a noisy lump, darker and wetter at the waterline, paler on top. Returns its triangles and a colour for every corner. */
function rock(seed, { detail = 3, sx = 1, sy = 0.78, sz = 1, flat = 0 } = {}) {
  const p = sphere(1, detail);
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y0 = p[i + 1], z = p[i + 2];
    const n = noise3(x * 1.6 + 5, y0 * 1.6, z * 1.6, seed) * 0.62 + noise3(x * 3.7, y0 * 3.7 + 3, z * 3.7, seed) * 0.27 + noise3(x * 8.5, y0 * 8.5, z * 8.5 + 9, seed) * 0.11;
    const r = 0.74 + n * 0.62;
    let y = y0 * r * sy;
    if (flat > 0 && y > flat) y = flat + (y - flat) * 0.12;        // a ledge on top (for the tower)
    p[i] = x * r * sx; p[i + 1] = y; p[i + 2] = z * r * sz;
  }
  const N = normals(p, 0), c = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1], up = Math.max(0, N[i + 1]);
    const wet = 1 - smooth(0.05 * sy, 0.42 * sy, y);                // 1 at the waterline
    const g = 0.060 + up * 0.075 * (1 - wet) + noise3(p[i] * 6, y * 6, p[i + 2] * 6, seed + 3) * 0.03 - wet * 0.035;
    c[i] = g * 0.95; c[i + 1] = g; c[i + 2] = g * 1.10;
  }
  return { p, c };
}
const STONE = [0.82, 0, 0];

// ── boats ──────────────────────────────────────────────────────────────────────
const BANDS = [0x1f6fb5, 0xc23b2e, 0x1c8f6b, 0xe0a521, 0x14a3b8, 0xd96a1d, 0x7a4fb0].map(paintOf);
const WOOD = paintOf(0x6e5234), WHITE = paintOf(0xe9e6dc), KEEL = paintOf(0x3a1512), SPAR = paintOf(0x2a2a2a), CRATE = paintOf(0x33506b);
const HULL = [0.62, 0, 0], WINDOW = [2.6, 1.7, 0.8];

/** The hull: the deck's outline, drawn from above (bow towards +z), pushed down into a keel. */
function hullShape(L, B, H) {
  const hb = B / 2, st = -L / 2, bw = L / 2, line = [];
  const curve = (pts) => {                                              // a Bézier of any order, in 7 steps
    for (let s = 1; s <= 7; s++) {
      const t = s / 7; let q = pts.map((v) => v.slice());
      while (q.length > 1) q = q.slice(1).map((v, i) => [q[i][0] + (v[0] - q[i][0]) * t, q[i][1] + (v[1] - q[i][1]) * t]);
      line.push(q[0]);
    }
  };
  line.push([-hb * 0.78, st], [hb * 0.78, st]);
  curve([[hb * 0.78, st], [hb * 1.02, st + L * 0.22], [hb * 1.04, st + L * 0.52], [hb * 0.72, st + L * 0.78]]);
  curve([[hb * 0.72, st + L * 0.78], [hb * 0.30, bw - L * 0.04], [0, bw]]);
  curve([[0, bw], [-hb * 0.30, bw - L * 0.04], [-hb * 0.72, st + L * 0.78]]);
  curve([[-hb * 0.72, st + L * 0.78], [-hb * 1.04, st + L * 0.52], [-hb * 1.02, st + L * 0.22], [-hb * 0.78, st]]);
  line.pop();                                                           // the last point is the first again
  const top = H * 0.48, p = [], n = line.length, ROWS = 4;
  const tri = (a, b, c, out) => {                                       // wind it so it faces `out`
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (nx * out[0] + ny * out[1] + nz * out[2] >= 0) p.push(...a, ...b, ...c); else p.push(...a, ...c, ...b);
  };
  for (let i = 0; i < n; i++) {
    const a = line[i], b = line[(i + 1) % n], out = [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2 - L * 0.05];
    tri([0, top, 0], [a[0], top, a[1]], [b[0], top, b[1]], [0, 1, 0]);                   // deck
    tri([0, top - H, 0], [a[0], top - H, a[1]], [b[0], top - H, b[1]], [0, -1, 0]);      // bottom
    for (let r = 0; r < ROWS; r++) {                                                     // sides, in strakes
      const y0 = top - (H * r) / ROWS, y1 = top - (H * (r + 1)) / ROWS;
      tri([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], out);
      tri([a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], out);
    }
  }
  return p;
}

/** A small wooden fishing boat: white hull, one bright band, a wheelhouse, a mast with a lamp. */
function boatGeometry(kind, band) {
  const L = kind ? 4.4 : 3.3, B = kind ? 1.55 : 1.2, H = kind ? 1.05 : 0.85, st = -L / 2, top = H * 0.48;
  const b = builder();
  // paint the hull while it is still a straight-sided tub, then give it its lines
  const hull = hullShape(L, B, H), hullCol = [];
  for (let i = 0; i < hull.length; i += 9) {
    const ax = hull[i + 3] - hull[i], ay = hull[i + 4] - hull[i + 1], az = hull[i + 5] - hull[i + 2], bx = hull[i + 6] - hull[i], by = hull[i + 7] - hull[i + 1], bz = hull[i + 8] - hull[i + 2];
    const up = (az * bx - ax * bz) / (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) || 1), y = Math.max(hull[i + 1], hull[i + 4], hull[i + 7]);
    const c = up > 0.8 ? WOOD : y > H * 0.28 ? band : y > H * -0.10 ? WHITE : KEEL;
    hullCol.push(...c, ...c, ...c);
  }
  for (let i = 0; i < hull.length; i += 3) {
    const y = hull[i + 1], z = hull[i + 2], t = Math.min(1, Math.max(0, (y - (top - H)) / H));       // 0 keel … 1 gunwale
    const taper = 0.34 + 0.66 * Math.pow(t, 0.55), bow = Math.max(0, (z - st) / L);
    hull[i] *= taper;
    hull[i + 2] = st + (z - st) * (0.86 + 0.14 * t);                          // the stem rakes forward
    hull[i + 1] = y + bow * bow * 0.30 * t + (1 - t) * bow * 0.10;            // sheer: the bow stands higher
  }
  b.addPainted(hull, hullCol, HULL);
  const block = (w, h, d, x, y, z, color, roof) => b.add(translate(box(w, h, d), x, y, z), roof ? (cy, up) => (up > 0.8 ? roof : color) : color, HULL);
  const spar = (r, h, x, y, z) => b.add(translate(cylinder(r, h, 6), x, y, z), SPAR, HULL);
  if (kind) {
    block(B * 0.62, 0.95, 1.25, 0, top + 0.47, -L * 0.20, WHITE, band);
    block(B * 0.70, 0.07, 1.45, 0, top + 0.98, -L * 0.20, band);
    spar(0.045, 2.3, 0, top + 1.15, L * 0.12);
    spar(0.03, 1.7, 0, top + 1.55, -L * 0.36);
    block(0.5, 0.3, 0.7, 0, top + 0.15, L * 0.26, CRATE);                     // a crate of nets
  } else {
    block(B * 0.56, 0.62, 0.78, 0, top + 0.31, -L * 0.16, WHITE, band);
    block(B * 0.64, 0.06, 0.94, 0, top + 0.65, -L * 0.16, band);
    spar(0.035, 1.5, 0, top + 0.75, L * 0.16);
  }
  // lit windows and the masthead lamp
  const w = kind ? [B * 0.62, 0.95, 1.25, -L * 0.20, top + 0.62] : [B * 0.56, 0.62, 0.78, -L * 0.16, top + 0.40];
  const pane = (pw, ph, x, y, z, turn) => b.add(translate(rotateY(plane(pw, ph), turn), x, y, z), WINDOW, [1, 0, 1]);
  pane(w[0] * 0.7, 0.2, 0, w[4], w[3] + w[2] / 2 + 0.012, 0);
  pane(w[2] * 0.6, 0.2, w[0] / 2 + 0.012, w[4], w[3], Math.PI / 2);
  pane(w[2] * 0.6, 0.2, -w[0] / 2 - 0.012, w[4], w[3], -Math.PI / 2);
  const lampY = top + (kind ? 2.34 : 1.54), lampZ = kind ? L * 0.12 : L * 0.16;
  b.add(translate(sphere(0.07, 1), 0, lampY, lampZ), WINDOW, [1, 0, 1]);
  return { geo: b.geometry(), L, lamp: [0, lampY, lampZ] };
}

// ── the headland: the rock, the lighthouse on it and the keeper's house ─────────────
function buildHeadland() {
  const head = builder(), rest = builder();
  { const k = rock(0.37, { detail: 4, sx: 5.4, sy: 3.0, sz: 5.0, flat: 1.55 }); head.addPainted(translate(k.p, 0, 0.1, 0.4), k.c, STONE); }
  for (const [x, z, r, s] of [[-4.6, -2.6, 1.5, 0.61], [4.9, -1.8, 1.2, 0.13], [3.2, -4.4, 0.9, 0.83], [-2.4, -4.9, 0.8, 0.29]]) {
    const k = rock(s, { detail: 2 });
    rest.addPainted(translate(rotateY(scale(k.p, r), s * 9), x, -0.1, z), k.c, STONE);
  }
  const white = paintOf(0xd9d6cc), red = paintOf(0x8f2218), iron = paintOf(0x15171a);
  const WHITEWASH = [0.7, 0, 0], REDLEAD = [0.6, 0, 0], IRON = [0.5, 0.6, 0];
  const y0 = 1.55, y1 = 7.75, radius = (t) => 1.52 - 0.50 * Math.pow(t, 0.85);
  // the shaft, turned in one piece: white with two red bands
  const profile = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40; profile.push([radius(t), y0 + (y1 - y0) * t]); }
  const stripe = (cy) => { const t = (cy - y0) / (y1 - y0); return (t > 0.22 && t < 0.40) || (t > 0.62 && t < 0.80) ? red : white; };
  rest.add(lathe(profile, 28), stripe, WHITEWASH, 50);
  rest.add(translate(cylinder(1.95, 0.5, 28, { top: 1.75 }), 0, y0 + 0.1, 0), white, WHITEWASH, 40);                 // plinth
  rest.add(translate(cylinder(1.42, 0.2, 28, { top: 1.62 }), 0, y1 + 0.08, 0), iron, IRON, 40);                     // gallery deck
  for (const y of [y1 + 0.78, y1 + 0.48]) rest.add(translate(torus(1.58, 0.028, 40, 5), 0, y, 0), iron, IRON, 80);  // rails
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; rest.add(translate(cylinder(0.022, 0.62, 5), Math.cos(a) * 1.58, y1 + 0.48, Math.sin(a) * 1.58), iron, IRON, 80); }
  rest.add(translate(cylinder(0.86, 0.5, 20), 0, y1 + 0.42, 0), white, WHITEWASH, 40);                               // lantern room
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; rest.add(translate(box(0.05, 1.4, 0.05), Math.cos(a) * 0.84, LAMP.y + 0.1, Math.sin(a) * 0.84), iron, IRON); }
  rest.add(translate(cone(1.0, 0.85, 20), 0, LAMP.y + 1.2, 0), red, REDLEAD, 40);                                    // cap
  rest.add(translate(sphere(0.13, 2), 0, LAMP.y + 1.7, 0), iron, IRON, 60);
  rest.add(translate(scale(sphere(0.34, 3), 1, 1.25, 1), LAMP.x, LAMP.y, LAMP.z), [9, 7.6, 5.2], [1, 0, 1]);         // the lamp itself
  // a door and two windows, lit from inside
  for (const [h, w2, hh, a] of [[2.5, 0.42, 0.85, Math.PI], [4.4, 0.24, 0.42, Math.PI * 0.82], [6.1, 0.22, 0.38, Math.PI * 1.2]]) {
    const r = radius((h - y0) / (y1 - y0)) + 0.012;
    rest.add(translate(rotateY(plane(w2, hh), a), Math.sin(a) * r, h, Math.cos(a) * r), [2.4, 1.3, 0.5], [1, 0, 1]);
  }
  // the house
  const place = (p) => translate(rotateY(p, -0.35), 2.5, 1.55, 2.3), warm = [2.6, 1.5, 0.6];
  rest.add(place(translate(box(2.3, 1.15, 1.6), 0, 0.57, 0)), paintOf(0xcfc9bb), [0.8, 0, 0]);
  rest.add(place(translate(scale(rotateY(cylinder(1.38, 0.75, 4, { top: 0.02 }), Math.PI / 4), 1.18, 1, 0.84), 0, 1.52, 0)), paintOf(0x6e2a1e), [0.7, 0, 0]);
  rest.add(place(translate(plane(0.34, 0.36), -0.55, 0.66, 0.806)), warm, [1, 0, 1]);
  rest.add(place(translate(plane(0.34, 0.36), 0.55, 0.66, 0.806)), warm, [1, 0, 1]);
  rest.add(place(translate(rotateY(plane(0.34, 0.36), Math.PI / 2), 1.156, 0.66, 0)), warm, [1, 0, 1]);
  // the glass round the lamp: it only adds a little light
  const glass = builder().add(translate(cylinder(0.82, 1.4, 20, { open: true }), 0, LAMP.y + 0.1, 0), paintOf(0xffe2a6).map((v) => v * 0.16));
  return { head: head.geometry(), rest: rest.geometry(), glass: glass.geometry() };
}

export function createWorld({ shared, sim }) {
  const root = new Node();
  const solid = (extra) => material({ vertex: SOLID_V, fragment: SOLID_F, uniforms: extra ? { ...shared, ...extra } : shared });
  const stone = solid();

  // ── sky: drawn last among the solid things, only where nothing else is ──
  const sky = new Mesh(new Geometry({ attributes: { position: { data: new Float32Array(box(2, 2, 2)) } } }),
    material({ vertex: SKY_V, fragment: SKY_F, uniforms: shared, cull: 'front', depthWrite: false }));
  sky.order = 100;
  root.add(sky);

  // ── the headland and the lighthouse ──
  const land = buildHeadland();
  const head = new Mesh(land.head, stone); head.layers = 1 | OCCLUDER;
  const tower = new Mesh(land.rest, stone);
  const glass = new Mesh(land.glass, material({ vertex: SOLID_V, fragment: GLASS_F, uniforms: shared, blend: 'add', depthWrite: false, cull: 'none' }));
  root.add(head, tower, glass);
  const PORCH = [1.4, 3.1, 3.6];
  shared.uPorch.value = PORCH;

  // ── everything that glows: one square per light, all drawn together ──
  const aGlow = new Float32Array(GLOWS * 4), aTint = new Float32Array(GLOWS * 3);
  const glowGeo = new Geometry({
    attributes: { position: { data: new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0]) }, aGlow: { data: aGlow, size: 4, instanced: true, dynamic: true }, aTint: { data: aTint, size: 3, instanced: true, dynamic: true } },
    index: new Uint16Array([0, 1, 2, 2, 1, 3]), instances: 0,
  });
  const glows = new Mesh(glowGeo, material({ vertex: GLOW_V, fragment: GLOW_F, uniforms: shared, blend: 'add', depthWrite: false, cull: 'none' }));
  glows.order = 2;
  root.add(glows);
  const glow = (x, y, z, size, r, g, b) => {
    const i = glowGeo.instances;
    if (i >= GLOWS || size <= 0) return;
    aGlow[i * 4] = x; aGlow[i * 4 + 1] = y; aGlow[i * 4 + 2] = z; aGlow[i * 4 + 3] = size;
    aTint[i * 3] = r; aTint[i * 3 + 1] = g; aTint[i * 3 + 2] = b;
    glowGeo.instances = i + 1;
  };

  // ── buoys: red to port, green to starboard, as they come home ──
  const buoys = GOALS.map((g, i) => {
    const b = builder();
    b.add(translate(cylinder(0.42, 0.7, 10, { top: 0.32 }), 0, 0.25, 0), paintOf(i === 0 ? 0xb3261e : 0x1f8a4c), [0.5, 0, 0], 40);
    b.add(translate(cone(0.2, 0.75, 8), 0, 0.95, 0), paintOf(0x222222), [0.6, 0, 0], 40);
    const mesh = new Mesh(b.geometry(), stone);
    mesh.position = [g.x * 1.22, 0, g.z + 1.5]; mesh.layers = 1 | OCCLUDER;
    root.add(mesh);
    return { mesh, i, tint: i === 0 ? [1, 0.12, 0.08] : [0.1, 1, 0.35] };
  });

  // ── rocks (re-laid for every night): all of them in one mesh ──
  const rocks = new Mesh(new Geometry({ attributes: { position: { data: new Float32Array(9) } } }), stone);
  rocks.layers = 1 | OCCLUDER; rocks.visible = false;
  root.add(rocks);
  function setRocks(list) {
    const b = builder();
    for (const k of list) {
      const R = rng(k.seed + 0.01);
      const add = (x, z, r, s) => {
        const one = rock(s, { detail: 3, sy: 0.62 + R() * 0.35 });
        b.addPainted(translate(rotateY(scale(one.p, r), R() * 6.28), x, -0.12 * r, z), one.c, STONE);
      };
      add(k.x, k.z, k.r * 0.86, k.seed);
      const n = 1 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) { const a = R() * 6.28, d = k.r * (0.55 + R() * 0.3), r = k.r * (0.28 + R() * 0.22); add(k.x + Math.cos(a) * d, k.z + Math.sin(a) * d, r, k.seed + i * 0.17 + 0.3); }
    }
    rocks.geometry.dispose();
    rocks.geometry = b.geometry(); rocks.visible = b.size > 0;
  }

  // ── boats: a pool, dressed when a boat is launched ──
  const boatKinds = new Map();
  const kindGeo = (kind, bandIdx) => { const key = kind * 10 + bandIdx; if (!boatKinds.has(key)) boatKinds.set(key, boatGeometry(kind, BANDS[bandIdx])); return boatKinds.get(key); };
  const pool = [];
  function slotFor(b) {
    let s = pool.find((p) => p.id === b.id);
    if (s) return s;
    s = pool.find((p) => p.id < 0);
    if (!s) {
      const lit = { value: 1 }, hull = new Mesh(null, solid({ uGlow: lit }));
      hull.layers = 1 | OCCLUDER; hull.scale = [1.45, 1.45, 1.45];
      root.add(hull);
      s = { hull, lit, lamp: [0, 0, 0], id: -1, L: 3 }; pool.push(s);
    }
    const g = kindGeo(b.kind, b.id % BANDS.length);
    s.hull.geometry = g.geo; s.L = g.L; s.lamp = g.lamp; s.id = b.id; s.hull.visible = true;
    return s;
  }

  // ── a distress flare for every wreck ──
  const flares = Array.from({ length: 3 }, () => ({ on: false, t: 9, x: 0, z: 0 }));
  let flareAt = 0;

  const at = [0, 0, 0], stamps = [];

  return {
    root, sky, tower, setRocks, OCCLUDER,
    flare(x, z) { const f = flares[flareAt++ % flares.length]; f.t = 0; f.x = x; f.z = z; f.on = true; },
    /** Bring the meshes in line with the simulation; returns what disturbs the water. */
    update(t, dt) {
      const seaScale = shared.uSea.value;
      stamps.length = 0; glowGeo.instances = 0;
      const alive = new Set();
      for (const b of sim.boats) {
        const s = slotFor(b); alive.add(b.id);
        const fx = Math.sin(b.h), fz = Math.cos(b.h);
        const y0 = waveHeight(b.x, b.z, t, seaScale);
        const yb = waveHeight(b.x + fx * 1.3, b.z + fz * 1.3, t, seaScale), ys = waveHeight(b.x - fx * 1.3, b.z - fz * 1.3, t, seaScale);
        const yp = waveHeight(b.x + fz * 0.7, b.z - fx * 0.7, t, seaScale), yq = waveHeight(b.x - fz * 0.7, b.z + fx * 0.7, t, seaScale);
        const g = s.hull;
        let y = y0 * 0.8 + 0.02;
        let pitch = Math.atan2(ys - yb, 2.6) * 0.8, roll = Math.atan2(yp - yq, 1.4) * 0.8 + Math.sin(t * 1.3 + b.phase) * 0.03;
        if (b.state === 'wreck') { roll += b.sink * 1.15; pitch += b.sink * 0.5; y -= b.sink * b.sink * 2.4; }
        g.position[0] = b.x; g.position[1] = y; g.position[2] = b.z;
        g.rotation[0] = pitch; g.rotation[1] = b.h; g.rotation[2] = roll;
        // the masthead lamp: steady and warm; a skipper who senses rocks flashes red
        const alarm = b.state === 'sailing' && b.alarm;
        const blink = alarm ? (Math.sin(t * 14) > 0 ? 1 : 0.15) : 1;
        g.updateWorld(null);
        mat4.transformPoint(at, g.world, s.lamp);
        glow(at[0], at[1], at[2], 1.45 * (alarm ? 2.9 : 1.9) * blink * (b.state === 'wreck' ? Math.max(0, 1 - b.sink * 2.5) : 1), alarm ? 1.6 : 1.0, alarm ? 0.16 : 0.74, alarm ? 0.10 : 0.40);
        s.lit.value = b.state !== 'wreck' || b.sink < 0.3 ? 1 : 0;
        if (b.state === 'sailing' || b.state === 'saved') {
          stamps.push([b.x - fx * s.L * 0.5, b.z - fz * s.L * 0.5, 0.95 + b.kind * 0.25, 0.85]);
          stamps.push([b.x + fx * s.L * 0.42, b.z + fz * s.L * 0.42, 0.55, 0.5]);
        } else if (b.sink < 0.5) stamps.push([b.x, b.z, 1.2 + b.sink * 5, 1.1 * (1 - b.sink * 2)]);
      }
      for (const s of pool) if (s.id >= 0 && !alive.has(s.id)) { s.id = -1; s.hull.visible = false; }
      for (const { mesh, i, tint } of buoys) {
        const p = mesh.position, rx = Math.cos(t * 0.9 + i) * 0.1, rz = Math.sin(t * 1.1 + i * 2) * 0.12;
        p[1] = waveHeight(p[0], p[2], t, seaScale) * 0.85; mesh.rotation[0] = rx; mesh.rotation[2] = rz;
        // its light sits 1.4 up the leaning buoy
        glow(p[0] - Math.sin(rz) * 1.4, p[1] + Math.cos(rz) * Math.cos(rx) * 1.4, p[2] + Math.cos(rz) * Math.sin(rx) * 1.4, ((t * 0.5 + i * 0.5) % 1) < 0.5 ? 1.9 : 0.5, tint[0], tint[1], tint[2]);
      }
      // flares rise, hang, and die
      let fl = 0;
      for (const f of flares) {
        if (!f.on) continue;
        f.t += dt;
        const up = Math.min(1, f.t / 1.8), y = 1 + (1 - (1 - up) * (1 - up)) * 16 - Math.max(0, f.t - 1.8) * 1.1;
        const life = Math.max(0, 1 - Math.max(0, f.t - 4.5) / 2.5), x = f.x + Math.sin(f.t * 0.8) * 0.6;
        if (life <= 0) { f.on = false; continue; }
        glow(x, y, f.z, (4 + Math.sin(f.t * 23) * 0.6) * life, 1, 0.16, 0.10);
        if (life > fl) { fl = life; shared.uFlare.value[0] = x; shared.uFlare.value[1] = y; shared.uFlare.value[2] = f.z; }
      }
      const fc = shared.uFlareLight.value, FLARE = paintOf(0xff3a20);
      fc[0] = FLARE[0] * fl * 900; fc[1] = FLARE[1] * fl * 900; fc[2] = FLARE[2] * fl * 900;
      glow(LAMP.x, LAMP.y, LAMP.z, 5.5 + Math.sin(t * 3.1) * 0.15, 1.0, 0.86, 0.6);
      glow(PORCH[0], PORCH[1], PORCH[2], 1.5, 1, 0.62, 0.28);
      glowGeo.touch('aGlow'); glowGeo.touch('aTint');
      return stamps;
    },
    dispose() {
      for (const m of [sky, head, tower, glass, glows, rocks, ...buoys.map((b) => b.mesh)]) m.geometry?.dispose();
      for (const k of boatKinds.values()) k.geo.dispose();
    },
  };
}
