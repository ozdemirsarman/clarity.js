// lightkeeper/world.js — everything that is not water: the sky, the headland and its
// lighthouse, the rocks, the boats and the two channel buoys. All of it is built in code
// (no models, no image files), so the whole night is a few kilobytes on the wire.

import * as THREE from 'three';
import { SKY } from './glsl.js';
import { LAMP, GOALS, CONE } from './sim.js';
import { waveHeight } from './sea.js';

const OCCLUDER = 1;            // layer: things that cast a shadow in the beam

function rng(seed) {
  let a = (seed * 4294967296) >>> 0 || 1;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ── noise for shaping stone ────────────────────────────────────────────────────
function hash3(x, y, z, s) { let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453; return h - Math.floor(h); }
function noise3(x, y, z, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), tx = f(x - x0), ty = f(y - y0), tz = f(z - z0);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash3(x0, y0, z0, s), hash3(x0 + 1, y0, z0, s), tx), l(hash3(x0, y0 + 1, z0, s), hash3(x0 + 1, y0 + 1, z0, s), tx), ty),
    l(l(hash3(x0, y0, z0 + 1, s), hash3(x0 + 1, y0, z0 + 1, s), tx), l(hash3(x0, y0 + 1, z0 + 1, s), hash3(x0 + 1, y0 + 1, z0 + 1, s), tx), ty), tz);
}

/** A sea-worn rock: a noisy lump, darker and wetter at the waterline, paler on top. */
function rockGeometry(seed, { detail = 3, sx = 1, sy = 0.78, sz = 1, flat = 0 } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const P = geo.attributes.position, C = new Float32Array(P.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    const n = noise3(v.x * 1.6 + 5, v.y * 1.6, v.z * 1.6, seed) * 0.62 + noise3(v.x * 3.7, v.y * 3.7 + 3, v.z * 3.7, seed) * 0.27 + noise3(v.x * 8.5, v.y * 8.5, v.z * 8.5 + 9, seed) * 0.11;
    let r = 0.74 + n * 0.62;
    let y = v.y * r * sy;
    if (flat > 0 && y > flat) y = flat + (y - flat) * 0.12;        // a ledge on top (for the tower)
    P.setXYZ(i, v.x * r * sx, y, v.z * r * sz);
  }
  geo.computeVertexNormals();
  const N = geo.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), up = Math.max(0, N.getY(i));
    const wet = THREE.MathUtils.smoothstep(y, 0.42 * sy, 0.05 * sy);       // 1 at the waterline
    const g = 0.060 + up * 0.075 * (1 - wet) + noise3(P.getX(i) * 6, y * 6, P.getZ(i) * 6, seed + 3) * 0.03 - wet * 0.035;
    C[i * 3] = g * 0.95; C[i * 3 + 1] = g; C[i * 3 + 2] = g * 1.10;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return geo;
}

// ── boats ──────────────────────────────────────────────────────────────────────
const BANDS = [0x1f6fb5, 0xc23b2e, 0x1c8f6b, 0xe0a521, 0x14a3b8, 0xd96a1d, 0x7a4fb0];

function paint(geo, pick) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) {
    const cy = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3;
    const ax = P.getX(i + 1) - P.getX(i), ay = P.getY(i + 1) - P.getY(i), az = P.getZ(i + 1) - P.getZ(i);
    const bx = P.getX(i + 2) - P.getX(i), by = P.getY(i + 2) - P.getY(i), bz = P.getZ(i + 2) - P.getZ(i);
    const ny = (az * bx - ax * bz) / (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) || 1);
    c.set(pick(cy, ny, Math.max(P.getY(i), P.getY(i + 1), P.getY(i + 2))));
    for (let k = 0; k < 3; k++) { C[(i + k) * 3] = c.r; C[(i + k) * 3 + 1] = c.g; C[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
}

function merge(parts) {
  let n = 0;
  for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); col.set(p.attributes.color.array, o * 3);
    o += p.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A small wooden fishing boat: white hull, one bright band, a wheelhouse, a mast with a lamp. */
function boatGeometry(kind, band) {
  const L = kind ? 4.4 : 3.3, B = kind ? 1.55 : 1.2, H = kind ? 1.05 : 0.85;
  // deck outline, bow towards +z
  const s = new THREE.Shape();
  const hb = B / 2, st = -L / 2, bw = L / 2;
  s.moveTo(-hb * 0.78, st);
  s.lineTo(hb * 0.78, st);
  s.bezierCurveTo(hb * 1.02, st + L * 0.22, hb * 1.04, st + L * 0.52, hb * 0.72, st + L * 0.78);
  s.quadraticCurveTo(hb * 0.30, bw - L * 0.04, 0, bw);
  s.quadraticCurveTo(-hb * 0.30, bw - L * 0.04, -hb * 0.72, st + L * 0.78);
  s.bezierCurveTo(-hb * 1.04, st + L * 0.52, -hb * 1.02, st + L * 0.22, -hb * 0.78, st);
  let hull = new THREE.ExtrudeGeometry(s, { depth: H, steps: 4, bevelEnabled: false, curveSegments: 7 });
  hull.rotateX(Math.PI / 2);                 // shape XY → XZ, extrusion downwards
  hull.translate(0, H * 0.48, 0);
  hull = paint(hull, (y, ny, top) => (ny > 0.8 ? 0x6e5234 : top > H * 0.28 ? band : top > H * -0.10 ? 0xe9e6dc : 0x3a1512));
  const P = hull.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), z = P.getZ(i), t = Math.min(1, Math.max(0, (y - (H * 0.48 - H)) / H));       // 0 keel … 1 gunwale
    const taper = 0.34 + 0.66 * Math.pow(t, 0.55);
    const bow = Math.max(0, (z - st) / L);
    P.setX(i, P.getX(i) * taper);
    P.setZ(i, st + (z - st) * (0.86 + 0.14 * t));                           // the stem rakes forward
    P.setY(i, y + bow * bow * 0.30 * t + (1 - t) * bow * 0.10);              // sheer: the bow stands higher
  }
  hull.computeVertexNormals();
  const box = (w, h, d, x, y, z, color, roof) => {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z);
    return paint(g, (cy, ny) => (ny > 0.8 && roof ? roof : color));
  };
  const cyl = (r, h, x, y, z, color) => { const g = new THREE.CylinderGeometry(r, r, h, 6); g.translate(x, y, z); return paint(g, () => color); };
  const top = H * 0.48;
  const parts = [hull];
  if (kind) {
    parts.push(box(B * 0.62, 0.95, 1.25, 0, top + 0.47, -L * 0.20, 0xe9e6dc, band));
    parts.push(box(B * 0.70, 0.07, 1.45, 0, top + 0.98, -L * 0.20, band));
    parts.push(cyl(0.045, 2.3, 0, top + 1.15, L * 0.12, 0x2a2a2a));
    parts.push(cyl(0.03, 1.7, 0, top + 1.55, -L * 0.36, 0x2a2a2a));
    parts.push(box(0.5, 0.3, 0.7, 0, top + 0.15, L * 0.26, 0x33506b));       // a crate of nets
  } else {
    parts.push(box(B * 0.56, 0.62, 0.78, 0, top + 0.31, -L * 0.16, 0xe9e6dc, band));
    parts.push(box(B * 0.64, 0.06, 0.94, 0, top + 0.65, -L * 0.16, band));
    parts.push(cyl(0.035, 1.5, 0, top + 0.75, L * 0.16, 0x2a2a2a));
  }
  const geo = merge(parts);
  // lit windows and the masthead lamp
  const w = kind ? [B * 0.62, 0.95, 1.25, -L * 0.20, top + 0.62] : [B * 0.56, 0.62, 0.78, -L * 0.16, top + 0.40];
  const glow = [];
  const pane = (pw, ph, x, y, z, ry) => { const g = new THREE.PlaneGeometry(pw, ph); g.rotateY(ry); g.translate(x, y, z); glow.push(g); };
  pane(w[0] * 0.7, 0.2, 0, w[4], w[3] + w[2] / 2 + 0.012, 0);
  pane(w[2] * 0.6, 0.2, w[0] / 2 + 0.012, w[4], w[3], Math.PI / 2);
  pane(w[2] * 0.6, 0.2, -w[0] / 2 - 0.012, w[4], w[3], -Math.PI / 2);
  const lampY = top + (kind ? 2.34 : 1.54), lampZ = kind ? L * 0.12 : L * 0.16;
  const bulb = new THREE.SphereGeometry(0.07, 8, 6); bulb.translate(0, lampY, lampZ); glow.push(bulb);
  const gp = []; for (const g of glow) gp.push(...g.toNonIndexed().attributes.position.array);
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(gp), 3));
  return { geo, glowGeo, L, lamp: new THREE.Vector3(0, lampY, lampZ) };
}

function glowTexture() {
  const S = 64, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot(x - S / 2 + 0.5, y - S / 2 + 0.5) / (S / 2);
    const v = Math.max(0, 1 - r); const a = Math.pow(v, 2.4) * 0.85 + Math.pow(v, 9) * 0.6;
    const i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(255, a * 255);
  }
  const t = new THREE.DataTexture(d, S, S); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export function createWorld({ shared, sim }) {
  const root = new THREE.Group(); root.name = 'night';
  const glowTex = glowTexture();
  const sprite = (color, scale) => {
    const m = new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    const s = new THREE.Sprite(m); s.scale.setScalar(scale); return s;
  };

  // ── sky ──
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: shared, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: /* glsl */`out vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; gl_Position.z = gl_Position.w * 0.999999; }`,
    fragmentShader: /* glsl */`precision highp float; in vec3 vDir; out vec4 o; ${SKY} void main() { vec3 d = normalize(vDir); d.y = max(d.y, -0.02); o = vec4(skyColor(normalize(d), 1.0), 1.0); }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; sky.name = 'sky';
  root.add(sky);

  // ── light for everything that is not water ──
  const hemi = new THREE.HemisphereLight(0x22314f, 0x05070b, 0.55);
  const moon = new THREE.DirectionalLight(0x9db6e0, 0.42);
  const sun = new THREE.DirectionalLight(0xffa868, 0);
  const beam = new THREE.SpotLight(0xfff1d0, 2.4, 0, CONE.outer * 1.04, 0.62, 0);
  beam.position.set(LAMP.x, LAMP.y, LAMP.z);
  root.add(hemi, moon, sun, beam, beam.target);

  // ── the headland and the lighthouse ──
  const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.0 });
  const head = new THREE.Mesh(rockGeometry(0.37, { detail: 4, sx: 5.4, sy: 3.0, sz: 5.0, flat: 1.55 }), stone);
  head.position.set(0, 0.1, 0.4); head.layers.enable(OCCLUDER);
  root.add(head);
  for (const [x, z, r, s] of [[-4.6, -2.6, 1.5, 0.61], [4.9, -1.8, 1.2, 0.13], [3.2, -4.4, 0.9, 0.83], [-2.4, -4.9, 0.8, 0.29]]) {
    const m = new THREE.Mesh(rockGeometry(s, { detail: 2 }), stone); m.position.set(x, -0.1, z); m.scale.setScalar(r); m.rotation.y = s * 9; root.add(m);
  }
  const tower = new THREE.Group(); tower.name = 'lighthouse';
  {
    const white = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.7 });
    const red = new THREE.MeshStandardMaterial({ color: 0x8f2218, roughness: 0.6 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5, metalness: 0.6 });
    const y0 = 1.55, y1 = 7.75;
    // the shaft: white with two red bands (three stacked frusta would show seams: one lathe, split by colour)
    const prof = (a, b) => { const pts = []; for (let i = 0; i <= 8; i++) { const t = a + (b - a) * (i / 8); pts.push(new THREE.Vector2(1.52 - 0.50 * Math.pow(t, 0.85), y0 + (y1 - y0) * t)); } return pts; };
    for (const [a, b, m] of [[0, 0.22, white], [0.22, 0.40, red], [0.40, 0.62, white], [0.62, 0.80, red], [0.80, 1, white]]) tower.add(new THREE.Mesh(new THREE.LatheGeometry(prof(a, b), 28), m));
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.5, 28), white); plinth.position.y = y0 + 0.1; tower.add(plinth);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.42, 0.2, 28), iron); deck.position.y = y1 + 0.08; tower.add(deck);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.028, 5, 40), iron); rail.rotation.x = Math.PI / 2; rail.position.y = y1 + 0.78; tower.add(rail);
    const rail2 = rail.clone(); rail2.position.y = y1 + 0.48; tower.add(rail2);
    for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 5), iron); const a = (i / 14) * Math.PI * 2; p.position.set(Math.cos(a) * 1.58, y1 + 0.48, Math.sin(a) * 1.58); tower.add(p); }
    const room = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.5, 20), white); room.position.y = y1 + 0.42; tower.add(room);
    for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 0.05), iron); const a = (i / 8) * Math.PI * 2; p.position.set(Math.cos(a) * 0.84, LAMP.y + 0.1, Math.sin(a) * 0.84); tower.add(p); }
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.4, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2a6, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    glass.position.y = LAMP.y + 0.1; tower.add(glass);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.85, 20), red); cap.position.y = LAMP.y + 1.2; tower.add(cap);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), iron); ball.position.y = LAMP.y + 1.7; tower.add(ball);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.6, 5.2), fog: false }));
    lens.position.set(LAMP.x, LAMP.y, LAMP.z); lens.scale.y = 1.25; tower.add(lens);
    // a door and two windows, lit from inside
    const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.3, 0.5), fog: false });
    for (const [h, w2, hh, a] of [[2.5, 0.42, 0.85, Math.PI], [4.4, 0.24, 0.42, Math.PI * 0.82], [6.1, 0.22, 0.38, Math.PI * 1.2]]) {
      const t = (h - y0) / (y1 - y0), r = 1.52 - 0.50 * Math.pow(t, 0.85) + 0.012;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w2, hh), warm); p.position.set(Math.sin(a) * r, h, Math.cos(a) * r); p.rotation.y = a; tower.add(p);
    }
  }
  root.add(tower);
  {
    const wall = new THREE.MeshStandardMaterial({ color: 0xcfc9bb, roughness: 0.8 }), roof = new THREE.MeshStandardMaterial({ color: 0x6e2a1e, roughness: 0.7 });
    const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.5, 0.6), fog: false });
    const house = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 1.6), wall); body.position.y = 0.57;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 1.38, 0.75, 4, 1), roof); top.rotation.y = Math.PI / 4; top.scale.set(1.18, 1, 0.84); top.position.y = 1.52;
    const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.36), warm); w1.position.set(-0.55, 0.66, 0.806);
    const w2 = w1.clone(); w2.position.x = 0.55;
    const w3 = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.36), warm); w3.rotation.y = Math.PI / 2; w3.position.set(1.156, 0.66, 0);
    house.add(body, top, w1, w2, w3); house.position.set(2.5, 1.55, 2.3); house.rotation.y = -0.35;
    root.add(house);
    const porch = new THREE.PointLight(0xffb060, 26, 16, 1.7); porch.position.set(1.4, 3.1, 3.6); root.add(porch);
    const pg = sprite(new THREE.Color(1, 0.62, 0.28), 1.5); pg.position.copy(porch.position); root.add(pg);
  }
  const lampGlow = sprite(new THREE.Color(1.0, 0.86, 0.6), 5.5); lampGlow.position.set(LAMP.x, LAMP.y, LAMP.z); root.add(lampGlow);

  // ── buoys: red to port, green to starboard, as they come home ──
  const buoys = GOALS.map((g, i) => {
    const grp = new THREE.Group();
    const col = i === 0 ? 0xb3261e : 0x1f8a4c;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.7, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })); body.position.y = 0.25;
    const topc = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 })); topc.position.y = 0.95;
    const light = sprite(i === 0 ? new THREE.Color(1, 0.12, 0.08) : new THREE.Color(0.1, 1, 0.35), 1.7); light.position.y = 1.4;
    grp.add(body, topc, light); grp.position.set(g.x * 1.22, 0, g.z + 1.5); grp.userData = { light, i };
    body.layers.enable(OCCLUDER);
    root.add(grp); return grp;
  });

  // ── rocks (re-laid for every night) ──
  const rocks = new THREE.Group(); rocks.name = 'rocks'; root.add(rocks);
  function setRocks(list) {
    for (const m of [...rocks.children]) { rocks.remove(m); m.geometry.dispose(); }
    for (const k of list) {
      const R = rng(k.seed + 0.01);
      const add = (x, z, r, s) => {
        const m = new THREE.Mesh(rockGeometry(s, { detail: 3, sy: 0.62 + R() * 0.35 }), stone);
        m.position.set(x, -0.12 * r, z); m.scale.setScalar(r); m.rotation.y = R() * 6.28; m.layers.enable(OCCLUDER); rocks.add(m);
      };
      add(k.x, k.z, k.r * 0.86, k.seed);
      const n = 1 + Math.floor(R() * 3);
      for (let i = 0; i < n; i++) { const a = R() * 6.28, d = k.r * (0.55 + R() * 0.3), r = k.r * (0.28 + R() * 0.22); add(k.x + Math.cos(a) * d, k.z + Math.sin(a) * d, r, k.seed + i * 0.17 + 0.3); }
    }
  }

  // ── boats: a pool, dressed when a boat is launched ──
  const hullMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.0 });
  const boatKinds = new Map();
  const kindGeo = (kind, bandIdx) => { const key = kind * 10 + bandIdx; if (!boatKinds.has(key)) boatKinds.set(key, boatGeometry(kind, BANDS[bandIdx])); return boatKinds.get(key); };
  const pool = [];
  const fleet = new THREE.Group(); fleet.name = 'boats'; root.add(fleet);
  function dress(slot, b) {
    const g = kindGeo(b.kind, b.id % BANDS.length);
    slot.hull.geometry = g.geo; slot.glow.geometry = g.glowGeo; slot.L = g.L;
    slot.lamp.position.copy(g.lamp); slot.id = b.id; slot.group.visible = true;
  }
  function slotFor(b) {
    let s = pool.find((p) => p.id === b.id);
    if (s) return s;
    s = pool.find((p) => p.id < 0);
    if (!s) {
      const group = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BufferGeometry(), hullMat); hull.layers.enable(OCCLUDER);
      const glow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, 0.8), side: THREE.DoubleSide, fog: false }));
      const lamp = sprite(new THREE.Color(1, 0.74, 0.4), 1.9);
      group.add(hull, glow, lamp); fleet.add(group);
      s = { group, hull, glow, lamp, id: -1, L: 3 }; pool.push(s);
    }
    dress(s, b);
    return s;
  }

  // ── a distress flare for every wreck ──
  const flares = Array.from({ length: 3 }, () => { const s = sprite(new THREE.Color(1, 0.16, 0.10), 5); s.visible = false; root.add(s); return { s, t: 9, x: 0, z: 0 }; });
  const flareLight = new THREE.PointLight(0xff3a20, 0, 60, 1.6); root.add(flareLight);
  let flareAt = 0;

  const tmp = new THREE.Vector3();
  const stamps = [];

  return {
    root, sky, beam, moon, sun, hemi, tower, setRocks, OCCLUDER,
    flare(x, z) { const f = flares[flareAt++ % flares.length]; f.t = 0; f.x = x; f.z = z; f.s.visible = true; },
    /** Bring the meshes in line with the simulation; returns what disturbs the water. */
    update(t, dt) {
      const seaScale = shared.uSea.value;
      stamps.length = 0;
      const alive = new Set();
      for (const b of sim.boats) {
        const s = slotFor(b); alive.add(b.id);
        const fx = Math.sin(b.h), fz = Math.cos(b.h);
        const y0 = waveHeight(b.x, b.z, t, seaScale);
        const yb = waveHeight(b.x + fx * 1.3, b.z + fz * 1.3, t, seaScale), ys = waveHeight(b.x - fx * 1.3, b.z - fz * 1.3, t, seaScale);
        const yp = waveHeight(b.x + fz * 0.7, b.z - fx * 0.7, t, seaScale), yq = waveHeight(b.x - fz * 0.7, b.z + fx * 0.7, t, seaScale);
        const g = s.group;
        g.position.set(b.x, y0 * 0.8 + 0.02, b.z);
        g.rotation.set(0, 0, 0);
        g.rotation.y = b.h;
        let pitch = Math.atan2(ys - yb, 2.6) * 0.8, roll = Math.atan2(yp - yq, 1.4) * 0.8 + Math.sin(t * 1.3 + b.phase) * 0.03;
        if (b.state === 'wreck') { roll += b.sink * 1.15; pitch += b.sink * 0.5; g.position.y -= b.sink * b.sink * 2.4; }
        g.rotateX(pitch); g.rotateZ(roll);
        g.scale.setScalar(1.45);
        // the masthead lamp: steady and warm; a skipper who senses rocks flashes red
        const alarm = b.state === 'sailing' && b.alarm;
        const blink = alarm ? (Math.sin(t * 14) > 0 ? 1 : 0.15) : 1;
        s.lamp.material.color.setRGB(alarm ? 1.6 : 1.0, alarm ? 0.16 : 0.74, alarm ? 0.10 : 0.40);
        s.lamp.scale.setScalar((alarm ? 2.9 : 1.9) * blink * (b.state === 'wreck' ? Math.max(0, 1 - b.sink * 2.5) : 1));
        s.glow.visible = b.state !== 'wreck' || b.sink < 0.3;
        if (b.state === 'sailing' || b.state === 'saved') {
          stamps.push([b.x - fx * s.L * 0.5, b.z - fz * s.L * 0.5, 0.95 + b.kind * 0.25, 0.85]);
          stamps.push([b.x + fx * s.L * 0.42, b.z + fz * s.L * 0.42, 0.55, 0.5]);
        } else if (b.sink < 0.5) stamps.push([b.x, b.z, 1.2 + b.sink * 5, 1.1 * (1 - b.sink * 2)]);
      }
      for (const s of pool) if (s.id >= 0 && !alive.has(s.id)) { s.id = -1; s.group.visible = false; }
      for (const g of buoys) {
        const y = waveHeight(g.position.x, g.position.z, t, seaScale);
        g.position.y = y * 0.85; g.rotation.z = Math.sin(t * 1.1 + g.userData.i * 2) * 0.12; g.rotation.x = Math.cos(t * 0.9 + g.userData.i) * 0.1;
        g.userData.light.scale.setScalar(((t * 0.5 + g.userData.i * 0.5) % 1) < 0.5 ? 1.9 : 0.5);
      }
      // flares rise, hang, and die
      let fl = 0;
      for (const f of flares) {
        if (!f.s.visible) continue;
        f.t += dt;
        const up = Math.min(1, f.t / 1.8), y = 1 + (1 - (1 - up) * (1 - up)) * 16 - Math.max(0, f.t - 1.8) * 1.1;
        const life = Math.max(0, 1 - Math.max(0, f.t - 4.5) / 2.5);
        f.s.position.set(f.x + Math.sin(f.t * 0.8) * 0.6, y, f.z);
        f.s.scale.setScalar((4 + Math.sin(f.t * 23) * 0.6) * life);
        if (life <= 0) f.s.visible = false;
        else if (life > fl) { fl = life; flareLight.position.copy(f.s.position); }
      }
      flareLight.intensity = fl * 900;
      lampGlow.scale.setScalar(5.5 + Math.sin(t * 3.1) * 0.15);
      return stamps;
    },
    dispose() {
      root.traverse((o) => { o.geometry?.dispose?.(); if (o.material) for (const m of [].concat(o.material)) m.dispose?.(); });
      glowTex.dispose();
    },
  };
}
