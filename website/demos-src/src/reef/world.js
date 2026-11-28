// reef/world.js — the static reef: sand, boulders, corals, seagrass, the Heart Coral,
// sky gradient, the water surface, god rays, marine snow and bubble vents.
// Everything heavy is instanced; the per-frame work is a handful of uniforms.

import { Geometry, Node, material, sphere, ground, mat4, quat, linear, CASTS } from '@clarity-js/gl';
import { U, reefMaterial, DOT } from './materials.js';
import * as C from './corals.js';
import { tube, copies } from './shape.js';
import { rng, fbm, smoothstep, clamp } from './noise.js';

export const SURFACE = 24;
export const REEF_R = 118;        // the reef plateau; beyond it the wall drops to the deep
export const WORLD_R = 165;       // the player is turned back beyond this

/** Sand height (no rocks). */
export function groundY(x, z) {
  const r = Math.hypot(x, z);
  let y = -6 + (fbm(x * 0.028, z * 0.028, 4) - 0.5) * 6.5 + (fbm(x * 0.11 + 7, z * 0.11, 3) - 0.5) * 1.1;
  y += 3.2 * Math.exp(-(r * r) / (2 * 34 * 34));
  y -= smoothstep(REEF_R, REEF_R + 34, r) * 40;
  return y;
}

const PALETTE = {
  hard: ['#a64bf4', '#e0479e', '#25c9d6', '#9bd84a', '#ff8a3d', '#3d8bff', '#ffcf3f', '#ff5a6e', '#35d39a'],
  brain: ['#8fbf4a', '#c99a4b', '#e3874f', '#5fb2a0', '#b77de0'],
  table: ['#3fb6a8', '#8f7a5a', '#6aa9e8', '#a6c96a'],
  sponge: ['#ff7a2f', '#a44bd8', '#ffcc33', '#e8434a', '#3d8bff'],
  fan: ['#e8434a', '#ff8a3d', '#b04be0', '#ffd23f'],
  anemone: ['#ff6fb5', '#b98cff', '#7ef0d9', '#ffb36b'],
  mushroom: ['#c9a36b', '#8fd18a', '#d98bd0', '#e7d27a'],
  grass: ['#6cc46a', '#7fd36c', '#8fc853', '#5cb87c'],
  rock: ['#6b5a73', '#7a5f6e', '#5f6b75', '#8a6f63', '#6f5f86', '#5d6f6a'],
};

const mix3 = (a, b, t) => { a[0] += (b[0] - a[0]) * t; a[1] += (b[1] - a[1]) * t; a[2] += (b[2] - a[2]) * t; return a; };

// ── the pieces of water that are not lit surfaces: they write their own colour ─────
const SKY_V = /* glsl */`
in vec3 position;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }
`;
const SKY_F = /* glsl */`
in vec3 vDir; out vec4 o;
uniform float uDepth;
void main() {
  float y = normalize(vDir).y;
  vec3 deep = vec3(0.004, 0.03, 0.06);
  vec3 mid = mix(vec3(0.035, 0.29, 0.43), vec3(0.012, 0.13, 0.22), uDepth);
  vec3 top = mix(vec3(0.38, 0.85, 0.95), vec3(0.1, 0.4, 0.55), uDepth);
  vec3 c = y < 0.0 ? mix(mid, deep, smoothstep(0.0, -0.7, y)) : mix(mid, top, pow(smoothstep(0.0, 1.0, y), 1.6));
  o = vec4(c, 1.0);
}
`;
const SURF_V = /* glsl */`
in vec3 position;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const SURF_F = /* glsl */`
in vec3 vW; out vec4 o;
uniform float uTime; uniform vec3 uCam;
float net(vec2 p, float t) {
  vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0; c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 6.0), 0.0, 1.5);
}
void main() {
  float d = length(vW.xz - uCam.xz);
  float window = smoothstep(95.0, 8.0, d);       // Snell's window: bright overhead
  float lines = net(vW.xz * 0.22, uTime * 0.5);
  vec3 base = mix(vec3(0.05, 0.29, 0.41), vec3(0.32, 0.68, 0.8), window);
  vec3 c = base + vec3(0.7, 0.95, 1.0) * lines * (0.12 + window * 0.5);
  o = vec4(c, mix(0.0, 0.92, smoothstep(170.0, 25.0, d)));
}
`;
const RAY_V = /* glsl */`
in vec3 position; in vec3 normal; in float along;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 cameraPosition;
out float vH; out vec3 vN; out vec3 vV; out float vSeed;
void main() {
  vH = along;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
  vSeed = modelMatrix[3].x * 0.13 + modelMatrix[3].z * 0.07;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
const RAY_F = /* glsl */`
in float vH; in vec3 vN; in vec3 vV; in float vSeed; out vec4 o;
uniform float uTime; uniform float uStrength;
void main() {
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);
  float fall = smoothstep(0.0, 0.9, vH) * (0.6 + 0.4 * sin(uTime * 0.6 + vSeed * 10.0));
  float a = edge * fall * 0.2 * uStrength;
  o = vec4(vec3(0.75, 0.97, 1.0) * a * a, 1.0);
}
`;
const SNOW_V = /* glsl */`
in vec3 position; in float seed;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uTime; uniform vec3 uCam; uniform float uScale; uniform float uBloom;
out float vA; out float vGlow;
void main() {
  vec3 p = position + vec3(sin(uTime * 0.2 + seed * 30.0) * 0.6, -uTime * (0.12 + seed * 0.15), cos(uTime * 0.17 + seed * 20.0) * 0.6);
  p = mod(p - uCam + 30.0, 60.0) - 30.0 + uCam;       // the flakes wrap around the camera: there is always snow nearby
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float d = -mv.z;
  vGlow = step(0.93, seed) * uBloom;
  vA = smoothstep(30.0, 4.0, d) * smoothstep(0.3, 1.5, d) * (0.35 + vGlow * 1.4);
  gl_PointSize = (0.06 + seed * 0.08 + vGlow * 0.12) * uScale / d;
  gl_Position = projectionMatrix * mv;
}
`;
const SNOW_F = /* glsl */`
in float vA; in float vGlow; out vec4 o;
${DOT}
void main() {
  float a = dot2(gl_PointCoord, 0.0) * vA;
  o = vec4(mix(vec3(0.8, 0.92, 0.95), vec3(0.4, 1.0, 0.95), vGlow) * a * a, 1.0);
}
`;
const BUBBLE_V = /* glsl */`
in vec3 position; in float seed;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uTime; uniform float uScale; uniform float uWater;
out float vA;
void main() {
  float h = uWater - position.y;
  float t = mod(uTime * (1.4 + seed) + seed * h, h);
  vec3 p = position + vec3(sin(t * 2.0 + seed * 40.0) * 0.25, t, cos(t * 1.7 + seed * 30.0) * 0.25);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vA = smoothstep(60.0, 5.0, -mv.z) * smoothstep(h, h - 2.0, t);
  gl_PointSize = (0.08 + seed * 0.12 + t * 0.004) * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;
const BUBBLE_F = /* glsl */`
in float vA; out vec4 o;
${DOT}
void main() { o = vec4(0.85, 0.97, 1.0, dot2(gl_PointCoord, 0.55) * vA * 0.9); }
`;

export function buildWorld(lights, { quality = 'high' } = {}) {
  const hi = quality === 'high';
  const r = rng(20261127);
  const lean = rng(77);            // how each thing tilts: its own dice, so the reef is the same on every visit
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const group = new Node();
  group.name = 'reef';

  // a kind of thing placed many times: remember where, then make one geometry that draws them all
  const q = quat.create(), m = mat4.create();
  const many = (geo, mat, { shadows = true } = {}) => ({ geo, mat, shadows, at: [] });
  function put(kind, x, y, z, s, ry, color, tilt = 0, sy = s) {
    quat.fromEulerYXZ(q, tilt * (lean() - 0.5), ry, tilt * (lean() - 0.5));
    mat4.compose(m, [x, y, z], q, [s, sy, s]);
    kind.at.push({ m: Array.from(m), c: linear(color) });
  }
  function plant(kind) {
    const { geometry, matrices, tints } = copies(kind.geo, kind.at.length);
    kind.at.forEach((it, i) => { matrices.set(it.m, i * 16); tints.set(it.c, i * 3); });
    const node = new Node(geometry, kind.mat);
    if (kind.shadows) node.layers |= CASTS;
    group.add(node);
    return node;
  }

  // ── Sand ───────────────────────────────────────────────────────────────────
  const seg = hi ? 240 : 150, side = seg + 1;
  const sandP = new Float32Array(side * side * 3), sandC = new Float32Array(side * side * 3), sandN = new Float32Array(side * side * 3);
  const sand = linear('#b19a70'), dark = linear('#6f7c70'), algae = linear('#7f9a5c'), deep = linear('#1d3a4a');
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const k = (j * side + i) * 3, x = (i / seg - 0.5) * 440, z = (j / seg - 0.5) * 440;
    sandP[k] = x; sandP[k + 1] = groundY(x, z); sandP[k + 2] = z;
    const c = sand.slice();
    mix3(c, dark, clamp(fbm(x * 0.06 + 3, z * 0.06, 3) * 0.9 - 0.25, 0, 0.55));
    mix3(c, algae, clamp((fbm(x * 0.04 - 9, z * 0.04, 3) - 0.55) * 2.5, 0, 0.6));
    mix3(c, deep, smoothstep(REEF_R - 5, REEF_R + 30, Math.hypot(x, z)));
    sandC.set(c, k);
  }
  const sandI = new Uint32Array(seg * seg * 6);
  for (let j = 0, o = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
    const a = j * side + i, b = a + 1, c = a + side, d = c + 1;
    sandI[o++] = a; sandI[o++] = c; sandI[o++] = b; sandI[o++] = b; sandI[o++] = c; sandI[o++] = d;
  }
  // a height field's normal is its slope: the heights next door are all it takes
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const k = (j * side + i) * 3, h = (di, dj) => sandP[((Math.min(seg, Math.max(0, j + dj))) * side + Math.min(seg, Math.max(0, i + di))) * 3 + 1];
    const step = 440 / seg, nx = (h(-1, 0) - h(1, 0)) / (2 * step), nz = (h(0, -1) - h(0, 1)) / (2 * step), l = Math.hypot(nx, 1, nz);
    sandN[k] = nx / l; sandN[k + 1] = 1 / l; sandN[k + 2] = nz / l;
  }
  const sandMesh = new Node(
    new Geometry({ attributes: { position: { data: sandP }, normal: { data: sandN }, color: { data: sandC } }, index: sandI }),
    reefMaterial(lights, { roughness: 1, metalness: 0, receiveShadow: true }, { caustics: true, ripples: true }),
  );
  sandMesh.name = 'sand';
  group.add(sandMesh);

  // ── Bommies (coral heads): boulders with corals on top ─────────────────────
  const rockMat = reefMaterial(lights, { roughness: 0.95, receiveShadow: true }, { caustics: true, bleach: true });
  const rockKinds = [1, 2, 3, 4, 5].map((s) => many(C.rock(s * 13), rockMat));
  const rocks = [];   // { x, y, z, rx, ry } domes for height queries
  const bommies = [];
  const nB = 16;
  for (let i = 0; i < nB; i++) {
    const a = (i / nB) * Math.PI * 2 + r() * 0.35;
    const d = 22 + (i % 3) * 26 + r() * 18;
    const bx = Math.cos(a) * d, bz = Math.sin(a) * d;
    bommies.push({ x: bx, z: bz, r: 4 + r() * 3 });
    const n = 3 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const ox = bx + (r() - 0.5) * 7, oz = bz + (r() - 0.5) * 7;
      const s = 1.6 + r() * 2.6;
      const gy = groundY(ox, oz);
      const sy = s * (0.8 + r() * 0.6);
      const mi = Math.floor(r() * rockKinds.length);
      put(rockKinds[mi], ox, gy - 0.3, oz, s, r() * 6.3, pick(PALETTE.rock), 0.2, sy);
      rocks.push({ x: ox, y: gy - 0.3, z: oz, rx: s * 0.95, ry: sy * 0.75 * 0.98 });
    }
  }
  // scattered single rocks
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 12 + r() * 100;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const s = 0.6 + r() * 1.4, gy = groundY(x, z);
    put(rockKinds[i % rockKinds.length], x, gy - 0.2, z, s, r() * 6.3, pick(PALETTE.rock), 0.3, s * 0.8);
    rocks.push({ x, y: gy - 0.2, z, rx: s * 0.95, ry: s * 0.8 * 0.73 });
  }
  rockKinds.forEach(plant);

  /** Reef surface height: sand or the top of a boulder. */
  function surfaceY(x, z) {
    let y = groundY(x, z);
    for (const k of rocks) {
      const dx = (x - k.x) / k.rx, dz = (z - k.z) / k.rx;
      const w = dx * dx + dz * dz;
      if (w < 1) { const h = k.y + k.ry * Math.sqrt(1 - w); if (h > y) y = h; }
    }
    return y;
  }

  // ── Corals ─────────────────────────────────────────────────────────────────
  const k = hi ? 1 : 0.55;
  const coralMat = reefMaterial(lights, { roughness: 0.62, receiveShadow: true }, { bleach: true, glow: 0.35 });
  const softMat = reefMaterial(lights, { roughness: 0.7, side: 'double', receiveShadow: true }, { bleach: true, sway: 0.09, swayHeight: 2.2 });
  const spongeMat = reefMaterial(lights, { roughness: 0.8, side: 'double', receiveShadow: true }, { bleach: true });
  const anemoneMat = reefMaterial(lights, { roughness: 0.5, receiveShadow: true }, { bleach: true, sway: 0.13, swayHeight: 0.9, glow: 1.2 });
  const kinds = [
    { geo: C.branching(11), mat: coralMat, n: Math.round(190 * k), pal: PALETTE.hard, s: [0.8, 1.7] },
    { geo: C.branching(29, { depth: 3, spread: 0.8, height: 1.2 }), mat: coralMat, n: Math.round(190 * k), pal: PALETTE.hard, s: [0.9, 1.8] },
    { geo: C.brain(3), mat: coralMat, n: Math.round(110 * k), pal: PALETTE.brain, s: [0.6, 1.6] },
    { geo: C.table(5), mat: coralMat, n: Math.round(60 * k), pal: PALETTE.table, s: [0.8, 1.7] },
    { geo: C.tubes(8), mat: spongeMat, n: Math.round(80 * k), pal: PALETTE.sponge, s: [0.55, 1.05] },
    { geo: C.fan(13), mat: softMat, n: Math.round(80 * k), pal: PALETTE.fan, s: [1.0, 1.9] },
    { geo: C.mushroom(17), mat: softMat, n: Math.round(70 * k), pal: PALETTE.mushroom, s: [0.7, 1.4] },
  ];
  for (const kd of kinds) {
    const kind = many(kd.geo, kd.mat);
    for (let i = 0; i < kd.n; i++) {
      const b = bommies[i % bommies.length];
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (b.r + 4.5);
      let x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
      if (r() < 0.24) { const a2 = r() * 6.28, d2 = 8 + r() * 105; x = Math.cos(a2) * d2; z = Math.sin(a2) * d2; }
      const s = kd.s[0] + r() * (kd.s[1] - kd.s[0]);
      put(kind, x, surfaceY(x, z) - 0.08, z, s, r() * 6.3, pick(kd.pal), 0.35);
    }
    plant(kind);
  }

  // Anemones (clownfish live in one of them)
  const anemones = many(C.anemone(6, hi ? 80 : 50), anemoneMat);
  const anemoneSpots = [];
  for (let i = 0; i < 22; i++) {
    const b = bommies[(i * 5) % bommies.length];
    const a = r() * 6.28, d = b.r + 1 + r() * 2.5;
    const x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
    const y = surfaceY(x, z) - 0.05, s = 0.9 + r() * 0.7;
    put(anemones, x, y, z, s, r() * 6.3, pick(PALETTE.anemone), 0.15);
    anemoneSpots.push([x, y + s * 0.8, z]);
  }
  plant(anemones);

  // Seagrass meadows
  const nGrass = hi ? 9000 : 3500;
  const grass = many(C.blade(), reefMaterial(lights, { roughness: 0.9, side: 'double', receiveShadow: true }, { sway: 0.32, swayHeight: 1, bleach: false }), { shadows: false });
  const meadows = [];
  for (let i = 0; i < 7; i++) {
    const a = r() * 6.28, d = 30 + r() * 75;
    meadows.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: 6 + r() * 7 });
  }
  for (let i = 0; i < nGrass; i++) {
    const md = meadows[i % meadows.length];
    const a = r() * 6.28, d = Math.sqrt(r()) * md.r;
    const x = md.x + Math.cos(a) * d, z = md.z + Math.sin(a) * d;
    const h = 0.6 + r() * 1.2;
    put(grass, x, groundY(x, z) - 0.05, z, 1, r() * 6.3, pick(PALETTE.grass), 0.25, h);
  }
  plant(grass);

  // ── The Heart Coral at the centre ──────────────────────────────────────────
  const heart = new Node();
  heart.name = 'heart-coral';
  heart.position = [0, surfaceY(0, 0) - 0.2, 0];
  const heartMat = reefMaterial(lights, { roughness: 0.4, color: '#ff8fd1', emissive: '#ff3fa4', emissiveIntensity: 0.12 }, { glow: 0.9, bleach: false });
  const heartCoral = new Node(C.branching(77, { depth: 5, spread: 0.7, height: 2.4 }), heartMat);
  heartCoral.scale = [2.4, 2.4, 2.4];
  heartCoral.layers |= CASTS;
  heart.add(heartCoral);
  const heartLight = new Node();
  heartLight.light = { kind: 'point', color: '#ff7ad1', intensity: 3, distance: 20, decay: 1.8 };
  heartLight.position = [0, 5, 0];
  heart.add(heartLight);
  group.add(heart);

  // ── Sky gradient (seen through the water) ──────────────────────────────────
  const skyMat = material({ vertex: SKY_V, fragment: SKY_F, uniforms: { uDepth: { value: 0 } }, cull: 'front', depthWrite: false });
  const sky = new Node(new Geometry({ attributes: { position: { data: new Float32Array(sphere(400, 3)) } } }), skyMat);
  sky.order = -10;
  group.add(sky);

  // ── The surface seen from below ────────────────────────────────────────────
  const surfMat = material({ vertex: SURF_V, fragment: SURF_F, uniforms: { uTime: U.uTime, uCam: { value: [0, 0, 0] } }, blend: 'alpha', depthWrite: false, cull: 'none' });
  const surface = new Node(new Geometry({ attributes: { position: { data: new Float32Array(ground(700, 700)) } } }), surfMat);
  surface.position[1] = SURFACE;
  surface.order = -5;
  group.add(surface);

  // ── God rays ───────────────────────────────────────────────────────────────
  const rayMat = material({ vertex: RAY_V, fragment: RAY_F, uniforms: { uTime: U.uTime, uStrength: { value: 1 } }, blend: 'add', depthWrite: false, cull: 'none' });
  const rays = [];
  const nRays = hi ? 16 : 9;
  for (let i = 0; i < nRays; i++) {
    const h = 30 + r() * 10;
    const top = 1.2 + r() * 1.5, bottom = 4 + r() * 4;
    const t = tube(bottom, top, h, 20), along = new Float32Array(t.p.length / 3);
    for (let v = 0; v < along.length; v++) { along[v] = t.p[v * 3 + 1] / h; t.p[v * 3 + 1] -= h; }     // hangs down from the surface
    const ray = new Node(new Geometry({ attributes: { position: { data: new Float32Array(t.p) }, normal: { data: new Float32Array(t.n) }, along: { data: along, size: 1 } } }), rayMat);
    ray.position[1] = SURFACE;
    ray.rotation = [0.08, 0, 0.18];
    ray.off = [(r() - 0.5) * 70, (r() - 0.5) * 70];
    ray.order = 5;
    rays.push(ray);
    group.add(ray);
  }

  // ── Marine snow (wraps around the camera in the shader) ────────────────────
  const nSnow = hi ? 3500 : 1500;
  const snowPos = new Float32Array(nSnow * 3), snowSeed = new Float32Array(nSnow);
  for (let i = 0; i < nSnow; i++) { snowPos[i * 3] = r() * 60; snowPos[i * 3 + 1] = r() * 60; snowPos[i * 3 + 2] = r() * 60; snowSeed[i] = r(); }
  const snowMat = material({
    vertex: SNOW_V, fragment: SNOW_F, blend: 'add', depthWrite: false,
    uniforms: { uTime: U.uTime, uCam: surfMat.uniforms.uCam, uBloom: U.uBloom, uScale: { value: 300 } },
  });
  const snow = new Node(new Geometry({ attributes: { position: { data: snowPos }, seed: { data: snowSeed, size: 1 } }, mode: 'points' }), snowMat);
  snow.order = 6;
  group.add(snow);

  // ── Bubble vents ───────────────────────────────────────────────────────────
  const vents = [];
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 15 + r() * 90; const x = Math.cos(a) * d, z = Math.sin(a) * d; vents.push([x, groundY(x, z), z]); }
  const nb = 60;
  const bPos = new Float32Array(vents.length * nb * 3), bSeed = new Float32Array(vents.length * nb);
  vents.forEach((v, vi) => { for (let i = 0; i < nb; i++) { const j = vi * nb + i; bPos.set(v, j * 3); bSeed[j] = r(); } });
  const bubbleMat = material({
    vertex: BUBBLE_V, fragment: BUBBLE_F, blend: 'alpha', depthWrite: false,
    uniforms: { uTime: U.uTime, uScale: snowMat.uniforms.uScale, uWater: U.uWater },
  });
  group.add(new Node(new Geometry({ attributes: { position: { data: bPos }, seed: { data: bSeed, size: 1 } }, mode: 'points' }), bubbleMat));

  // ── Clam spots: one pearl per ring sector, on a bommie edge ────────────────
  const clamSpots = [];
  const order = [0, 5, 10, 3, 8, 13, 15];
  for (const bi of order) {
    const b = bommies[bi];
    const a = Math.atan2(b.z, b.x) + 0.6;
    const x = b.x + Math.cos(a) * (b.r + 1.5), z = b.z + Math.sin(a) * (b.r + 1.5);
    clamSpots.push([x, surfaceY(x, z), z]);
  }

  // ── Per-frame ──────────────────────────────────────────────────────────────
  function update(dt, cam, depth01) {
    const c = surfMat.uniforms.uCam.value;
    c[0] = cam[0]; c[1] = cam[1]; c[2] = cam[2];
    skyMat.uniforms.uDepth.value = depth01;
    sky.position[0] = cam[0]; sky.position[1] = cam[1]; sky.position[2] = cam[2];
    rayMat.uniforms.uStrength.value = 1 - depth01 * 0.7;
    // rays live in a loose grid around the camera, so they are always nearby
    const gx = Math.round(cam[0] / 70) * 70, gz = Math.round(cam[2] / 70) * 70;
    for (const ray of rays) {
      ray.position[0] = gx + ray.off[0] + Math.sin(U.uTime.value * 0.05 + ray.off[1]) * 3;
      ray.position[2] = gz + ray.off[1];
    }
  }

  return {
    group, update, surfaceY, groundY,
    bommies, rocks, anemoneSpots, meadows, clamSpots, heart, heartLight, heartMat,
  };
}
