// dustup/world.js — the things on the flat: the ground itself, the rock spires, the buggies, the
// tracks they leave, and the dust as the picture sees it (the same puffs the rules use).

import { Geometry, Mesh, Node, material, mat4, quat, box, cylinder, ground as groundQuad, translate, rotateY, rotateZ } from '@clarity-js/gl';
import { LIGHT, NOISE } from './glsl.js';
import { R_CAR } from './sim.js';

export const OCCLUDER = 2;             // layer bit: things that cast a shadow in the evening light
const MAX_PUFFS = 1100, RIDERS = 9, TRACK_LEN = 150, TRACK_LIFE = 18, ROCKS = 110;

// ── the ground ────────────────────────────────────────────────────────────────
const GROUND_V = /* glsl */`
in vec3 position;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const GROUND_F = /* glsl */`
in vec3 vW; out vec4 o;
${LIGHT}
${NOISE}
// a dry lake bed: plates of hardpan a few metres across, split by cracks, with sand blown over parts of it
float relief(vec2 p, float sandy) {
  vec2 c = cracks(p * 0.31);
  return smoothstep(0.0, 0.08, c.x) * 0.055 * (1.0 - sandy) + c.y * 0.02 * (1.0 - sandy) + fbm(p * 0.9) * 0.03;
}
void main() {
  vec2 p = vW.xz;
  float big = fbm(p * 0.017 + 3.0), mid = fbm(p * 0.12 + 13.0);
  float sandy = smoothstep(0.50, 0.70, big);
  vec2 c = cracks(p * 0.31);
  float plate = smoothstep(0.0, 0.08, c.x);
  vec3 pan = mix(vec3(0.52, 0.36, 0.24), vec3(0.70, 0.56, 0.40), c.y * 0.55 + mid * 0.45);
  vec3 sand = vec3(0.64, 0.38, 0.20) * (0.88 + 0.24 * mid);
  vec3 alb = mix(pan * (0.66 + 0.34 * plate), sand, sandy);
  alb *= 0.90 + 0.20 * vnoise(p * 3.3);
  alb = mix(alb, alb * vec3(0.62, 0.50, 0.44), smoothstep(0.62, 0.9, fbm(p * 0.045 - 9.0)) * 0.55);    // old stains
  float e = 0.14;
  float h0 = relief(p, sandy), hx = relief(p + vec2(e, 0.0), sandy), hz = relief(p + vec2(0.0, e), sandy);
  vec3 n = vec3((h0 - hx) / e, 1.0, (h0 - hz) / e);
  float ripple = sin(dot(p, vec2(0.83, 0.56)) * 5.4 + fbm(p * 0.33) * 9.0);
  n.xz += sandy * 0.10 * ripple * vec2(0.83, 0.56);
  n = normalize(n);
  float key = sunShadow(vW + vec3(0.0, 0.06, 0.0)) * dustShadow(vW);
  o = vec4(evening(alb, n, vW, key), 1.0);
}
`;

// ── rocks and buggies: faceted, lit by the same evening ───────────────────────────
// one vertex shader for everything solid: drawn once, or many times with a matrix per copy
const SOLID_V = /* glsl */`
in vec3 position;
in vec3 color;
in float aEmit;
in mat4 instanceMatrix;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out vec3 vColor; out float vEmit; out float vSeed; out float vUp;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
  vec4 w = m * vec4(position, 1.0);
  vW = w.xyz; vUp = position.y; vEmit = aEmit; vColor = color;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
// what the key light's shadow map is drawn with: the same shapes, depth only
export const DEPTH_F = /* glsl */`out vec4 o; void main() { o = vec4(0.0); }`;
export { SOLID_V };
const ROCK_F = /* glsl */`
in vec3 vW; in vec3 vColor; in float vEmit; in float vSeed; in float vUp; out vec4 o;
${LIGHT}
${NOISE}
void main() {
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  // sandstone, laid down in bands
  float s = sin(vW.y * 2.6 + fbm(vW.xz * 0.35 + vSeed * 40.0) * 4.0 + vSeed * 31.0);
  vec3 alb = mix(vec3(0.40, 0.13, 0.07), vec3(0.62, 0.27, 0.11), smoothstep(-0.5, 0.4, s));
  alb = mix(alb, vec3(0.74, 0.50, 0.30), smoothstep(0.74, 0.97, s));
  alb *= 0.78 + 0.36 * vnoise(vW.xz * 1.7 + vW.y * 2.3);
  alb = mix(alb, vec3(0.58, 0.42, 0.28), smoothstep(0.8, 0.0, vW.y) * 0.6);          // dust lies round the foot
  float key = sunShadow(vW + n * 0.3) * dustShadow(vW);
  o = vec4(evening(alb, n, vW, key), 1.0);
}
`;
const CAR_F = /* glsl */`
in vec3 vW; in vec3 vColor; in float vEmit; in float vSeed; in float vUp; out vec4 o;
uniform float uBurn; uniform float uLampsOn; uniform float uTime; uniform vec3 cameraPosition;
${LIGHT}
void main() {
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  vec3 alb = mix(vColor, vec3(0.035, 0.03, 0.03), uBurn * 0.85);
  float key = sunShadow(vW + n * 0.25) * dustShadow(vW);
  vec3 c = evening(alb, n, vW, key);
  c += uSunColor * key * pow(max(dot(reflect(-uSunDir, n), normalize(cameraPosition - vW)), 0.0), 24.0) * 0.25 * (1.0 - uBurn);   // paint catches the sun
  float head = step(0.5, vEmit) * step(vEmit, 1.5), tail = step(1.5, vEmit);
  c += head * vec3(1.0, 0.90, 0.70) * (0.25 + 9.0 * uLampsOn) * (1.0 - uBurn);
  c += tail * vec3(1.0, 0.07, 0.03) * (1.4 + 3.0 * uLampsOn) * (1.0 - uBurn);
  float fire = uBurn * smoothstep(1.5, 0.3, vUp) * (0.6 + 0.4 * sin(uTime * 23.0 + vW.x * 5.0) * sin(uTime * 17.0 + vW.z * 4.0));
  c += vec3(1.0, 0.36, 0.06) * fire * 3.2;
  o = vec4(c, 1.0);
}
`;
const RING_V = /* glsl */`
in vec3 position;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec2 vUv;
void main() { vUv = position.xz / 6.4 + 0.5; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }
`;
const RING_F = /* glsl */`
in vec2 vUv; out vec4 o;
uniform float uBlind; uniform float uShow; uniform float uTime;
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float r = length(q), a = atan(q.y, q.x);
  float ring = smoothstep(0.66, 0.72, r) * smoothstep(0.84, 0.78, r);
  float dash = mix(1.0, step(0.0, sin(a * 7.0 + uTime * 2.0)), uBlind);          // a rider who has lost you: a broken, pale ring
  vec3 col = mix(vec3(1.0, 0.16, 0.08), vec3(0.75, 0.80, 0.90), uBlind);
  o = vec4(col * (1.6 - uBlind * 0.8), ring * dash * uShow * mix(0.75, 0.4, uBlind));
}
`;
const TRACK_V = /* glsl */`
in vec3 position;
in vec2 aInk;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vW; out float vInk;
uniform float uTime;
void main() {
  vec4 w = vec4(position, 1.0);
  vW = w.xyz; vInk = aInk.x * clamp(1.0 - (uTime - aInk.y) / ${TRACK_LIFE.toFixed(1)}, 0.0, 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
const TRACK_F = /* glsl */`
in vec3 vW; in float vInk; out vec4 o;
${LIGHT}
void main() {
  float key = sunShadow(vW + vec3(0.0, 0.06, 0.0)) * dustShadow(vW);
  o = vec4(evening(vec3(0.20, 0.13, 0.09), vec3(0.0, 1.0, 0.0), vW, key), vInk);
}
`;
// the dust map: every puff, seen from straight above, added into one texture
const PUFF_V = /* glsl */`
in vec3 position; in vec4 aPuff; in vec2 aRise;
uniform vec4 uDustWin;
out vec2 vQ; out vec3 vVal;
void main() {
  vQ = position.xy * 2.4;
  vVal = vec3(aPuff.w, aPuff.w * aRise.x, aPuff.w * aRise.y);
  gl_Position = vec4((aPuff.xy + vQ * aPuff.z - uDustWin.xy) * uDustWin.z * 2.0, 0.0, 1.0);
}
`;
const PUFF_F = /* glsl */`
in vec2 vQ; in vec3 vVal; out vec4 o;
void main() { o = vec4(vVal * exp(-dot(vQ, vQ)), 1.0); }
`;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A rock one unit tall with a foot one unit wide: scale it by (r, tall, r). Three characters: a spire, a hoodoo under its cap, a broken stump. */
function spire(seed, kind) {
  const R = mulberry(seed), SEG = 8;
  const levels = kind === 1
    ? [[0, 1.03], [0.08, 0.9], [0.24, 0.62], [0.5, 0.44], [0.68, 0.4], [0.72, 0.74], [0.86, 0.78], [0.95, 0.56], [1.0, 0.3]]
    : kind === 2
      ? [[0, 1.03], [0.12, 0.95], [0.34, 0.86], [0.6, 0.78], [0.82, 0.66], [0.96, 0.5]]
      : [[0, 1.03], [0.07, 0.9], [0.2, 0.72], [0.42, 0.58], [0.64, 0.45], [0.82, 0.36], [0.95, 0.24], [1.0, 0.1]];
  const lean = [(R() - 0.5) * 0.45, (R() - 0.5) * 0.45], rings = [];
  for (const [y, rad] of levels) {
    const ring = [], twist = R() * 0.5;
    for (let s = 0; s < SEG; s++) {
      const a = (s / SEG) * Math.PI * 2 + twist, k = rad * (0.78 + R() * 0.36);
      ring.push([Math.cos(a) * k + lean[0] * y * y, y * (0.96 + R() * 0.08), Math.sin(a) * k + lean[1] * y * y]);
    }
    rings.push(ring);
  }
  for (const v of rings[0]) v[1] = 0;
  const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let l = 0; l < rings.length - 1; l++) for (let s = 0; s < SEG; s++) {
    const a = rings[l][s], b = rings[l][(s + 1) % SEG], c = rings[l + 1][s], d = rings[l + 1][(s + 1) % SEG];
    if ((s + l) % 2) { tri(a, c, b); tri(b, c, d); } else { tri(a, d, b); tri(a, c, d); }
  }
  const top = rings[rings.length - 1], peak = [lean[0], kind === 2 ? 0.98 : 1.04, lean[1]];
  for (let s = 0; s < SEG; s++) tri(top[s], peak, top[(s + 1) % SEG]);
  // rubble round the foot
  for (let n = 0; n < 5; n++) {
    const a = R() * 6.283, d = 0.95 + R() * 0.35, w = 0.10 + R() * 0.16, cx = Math.cos(a) * d, cz = Math.sin(a) * d, h = w * (0.5 + R() * 0.5);
    const q = [0, 1, 2, 3].map((i) => [cx + Math.cos(a + i * 1.571 + 0.5) * w, 0, cz + Math.sin(a + i * 1.571 + 0.5) * w]), up = [cx + (R() - 0.5) * w, h, cz + (R() - 0.5) * w];
    for (let i = 0; i < 4; i++) tri(q[i], up, q[(i + 1) % 4]);
  }
  return pos;
}

/** A buggy from boxes and drums, nose towards +z. `parts` is a list of [triangles, colour, emit]. */
function assemble(parts) {
  const pos = [], col = [], emit = [];
  for (const [p, color, e = 0] of parts) for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); col.push(color[0], color[1], color[2]); emit.push(e); }
  return new Geometry({ attributes: { position: { data: new Float32Array(pos) }, color: { data: new Float32Array(col) }, aEmit: { data: new Float32Array(emit), size: 1 } } });
}
const block = (w, h, d, x, y, z) => translate(box(w, h, d), x, y, z);
const drum = (r, w, x, y, z) => translate(rotateZ(cylinder(r, w, 10), Math.PI / 2), x, y, z);

function playerGeometry() {
  const body = [0.04, 0.50, 0.52], pale = [0.90, 0.84, 0.70], dark = [0.05, 0.055, 0.06], glass = [0.07, 0.11, 0.14], metal = [0.20, 0.19, 0.18], tyre = [0.045, 0.045, 0.05];
  const parts = [
    [block(1.5, 0.30, 3.4, 0, 0.55, 0), body], [block(1.15, 0.24, 0.95, 0, 0.66, 1.5), body], [block(1.26, 0.50, 1.3, 0, 0.98, -0.15), glass],
    [block(1.32, 0.09, 1.42, 0, 1.27, -0.15), body], [block(0.34, 0.10, 1.44, 0, 1.275, -0.15), pale], [block(0.34, 0.25, 0.97, 0, 0.665, 1.5), pale],
    [block(1.3, 0.38, 0.95, 0, 0.78, -1.3), metal], [translate(cylinder(0.4, 0.2, 10), 0, 1.07, -1.3), tyre],
    [block(1.5, 0.10, 0.10, 0, 0.50, 2.05), dark], [block(1.4, 0.12, 0.12, 0, 0.5, -1.78), dark],
    [block(0.03, 1.3, 0.03, -0.55, 1.75, -1.25), dark], [block(0.02, 0.2, 0.36, -0.55, 2.3, -1.44), [0.95, 0.42, 0.10]],
    [block(0.28, 0.16, 0.08, 0.5, 0.70, 2.0), [1, 1, 0.9], 1], [block(0.28, 0.16, 0.08, -0.5, 0.70, 2.0), [1, 1, 0.9], 1],
    [block(0.32, 0.12, 0.06, 0.5, 0.74, -1.79), [1, 0.1, 0.05], 2], [block(0.32, 0.12, 0.06, -0.5, 0.74, -1.79), [1, 0.1, 0.05], 2],
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push([drum(0.46, 0.40, sx * 0.94, 0.46, sz * 1.2), tyre], [block(0.52, 0.10, 0.95, sx * 0.94, 0.98, sz * 1.2), body]);
  }
  return assemble(parts);
}
function riderGeometry(tint) {
  const dark = [0.05, 0.05, 0.055], metal = [0.17, 0.16, 0.15], tyre = [0.04, 0.04, 0.045], bone = [0.80, 0.74, 0.62];
  const parts = [
    [block(1.7, 0.30, 3.6, 0, 0.56, 0), tint], [block(1.3, 0.22, 1.0, 0, 0.74, 1.3), tint], [block(1.0, 0.5, 1.0, 0, 0.92, -1.2), metal],
    [block(0.13, 0.55, 0.13, 0.6, 1.25, -1.55), metal], [block(0.13, 0.55, 0.13, -0.6, 1.25, -1.55), metal],
    [block(0.9, 0.3, 0.8, 0, 0.86, -0.1), dark],
    [block(1.95, 0.36, 0.14, 0, 0.52, 1.98), metal], [block(0.16, 0.2, 0.4, 0.7, 0.5, 2.2), bone], [block(0.16, 0.2, 0.4, 0, 0.5, 2.25), bone], [block(0.16, 0.2, 0.4, -0.7, 0.5, 2.2), bone],
    [block(1.25, 0.12, 0.12, 0, 1.56, 0.25), [1, 1, 0.9], 1],
    [block(0.36, 0.12, 0.06, 0.55, 0.78, -1.82), [1, 0.1, 0.05], 2], [block(0.36, 0.12, 0.06, -0.55, 0.78, -1.82), [1, 0.1, 0.05], 2],
  ];
  for (const sx of [-1, 1]) {
    parts.push([block(0.08, 0.85, 0.08, sx * 0.6, 1.12, 0.3), dark], [block(0.08, 0.85, 0.08, sx * 0.6, 1.12, -0.6), dark], [block(0.08, 0.08, 1.0, sx * 0.6, 1.52, -0.15), dark]);
    for (const sz of [-1, 1]) parts.push([drum(0.56, 0.46, sx * 1.02, 0.56, sz * 1.32), tyre]);
  }
  return assemble(parts);
}
const TINTS = [[0.46, 0.13, 0.08], [0.70, 0.64, 0.54], [0.13, 0.13, 0.15], [0.66, 0.46, 0.10]];

export function createWorld({ shared, sim, defines }) {
  const root = new Node();

  // the ground: one big sheet that follows the camera (its pattern is drawn in world metres)
  const ground = new Mesh(new Geometry({ attributes: { position: { data: new Float32Array(groundQuad(560)) } } }),
    material({ vertex: GROUND_V, fragment: GROUND_F, uniforms: shared, defines }));
  ground.order = -2;
  root.add(ground);

  // rock spires: a few shapes, each drawn as many times as the flat needs
  const rockMat = material({ vertex: SOLID_V, fragment: ROCK_F, uniforms: shared, defines });
  const spires = [[3, 0], [11, 1], [29, 2], [47, 0], [61, 1]].map(([s, kind]) => {
    const geometry = new Geometry({ attributes: { position: { data: new Float32Array(spire(s, kind)) }, instanceMatrix: { data: new Float32Array(ROCKS * 16), size: 16, instanced: true, dynamic: true } }, instances: 0 });
    const m = new Mesh(geometry, rockMat);
    m.layers = 1 | OCCLUDER;
    root.add(m);
    return m;
  });
  const q = quat.create(), yAxis = [0, 1, 0];
  let rocksAt = null;
  function layRocks(x, z, force) {
    if (!force && rocksAt && Math.hypot(x - rocksAt.x, z - rocksAt.z) < 14) return;
    rocksAt = { x, z };
    for (const m of spires) m.geometry.instances = 0;
    for (const k of sim.rocksNear(x, z, 125)) {
      const g = spires[Math.floor(k.lean * 4.999)].geometry;
      if (g.instances >= ROCKS) continue;
      const at = g.instances++ * 16;
      mat4.compose(g.attributes.instanceMatrix.data.subarray(at, at + 16), [k.x, -0.05, k.z], quat.fromAxisAngle(q, yAxis, k.spin), [k.r, k.tall, k.r]);
    }
    for (const m of spires) m.geometry.touch('instanceMatrix');
  }

  // buggies
  const carMat = () => material({ vertex: SOLID_V, fragment: CAR_F, uniforms: { ...shared, uBurn: { value: 0 } }, defines });
  const car = new Mesh(playerGeometry(), carMat());
  car.layers = 1 | OCCLUDER;
  root.add(car);
  const riderGeos = TINTS.map(riderGeometry);
  const ringGeo = new Geometry({ attributes: { position: { data: new Float32Array(groundQuad(6.4)) } } });
  const riders = [];
  for (let i = 0; i < RIDERS; i++) {
    const mesh = new Mesh(riderGeos[0], carMat());
    mesh.layers = 1 | OCCLUDER; mesh.visible = false;
    const ring = new Mesh(ringGeo, material({
      vertex: RING_V, fragment: RING_F, uniforms: { uBlind: { value: 0 }, uShow: { value: 0 }, uTime: shared.uTime }, blend: 'alpha', depthWrite: false,
    }));
    ring.visible = false; ring.order = 1;
    root.add(mesh, ring);
    riders.push({ mesh, ring, id: 0, used: false });
  }

  // tyre tracks: two per buggy, each a ribbon that forgets its oldest metre
  const TRACKS = (RIDERS + 1) * 2, QUADS = TRACKS * TRACK_LEN;
  const tPos = new Float32Array(QUADS * 12), tInk = new Float32Array(QUADS * 8), tIdx = new Uint32Array(QUADS * 6);
  for (let n = 0; n < QUADS; n++) tIdx.set([n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 2, n * 4 + 1, n * 4 + 3], n * 6);
  const trackGeo = new Geometry({ attributes: { position: { data: tPos, dynamic: true }, aInk: { data: tInk, size: 2, dynamic: true } }, index: tIdx });
  const tracks = new Mesh(trackGeo, material({
    vertex: TRACK_V, fragment: TRACK_F, uniforms: shared, defines, blend: 'alpha', depthWrite: false, cull: 'none', polygonOffset: [-2, -2],
  }));
  tracks.order = -1;
  root.add(tracks);
  const trackState = Array.from({ length: TRACKS }, () => ({ at: 0, has: false, lx: 0, lz: 0, rx: 0, rz: 0, px: 0, pz: 0 }));
  let trackDirty = false;
  function lay(slot, c, side, now) {
    const st = trackState[slot], fx = Math.sin(c.h), fz = Math.cos(c.h);
    const wx = c.x - fx * 1.2 + fz * side * 0.95, wz = c.z - fz * 1.2 - fx * side * 0.95;
    if (st.has && Math.hypot(wx - st.px, wz - st.pz) < 0.75) return;
    const sp = Math.hypot(c.vx, c.vz) || 1, nx = c.vz / sp * 0.2, nz = -c.vx / sp * 0.2;        // across the direction of travel
    const lx = wx - nx, lz = wz - nz, rx = wx + nx, rz = wz + nz;
    if (st.has && Math.hypot(wx - st.px, wz - st.pz) < 6) {
      const n = slot * TRACK_LEN + st.at, o = n * 12, k = n * 8;
      const ink = Math.min(0.85, 0.16 + Math.abs(c.vl) * 0.11);
      tPos.set([st.lx, 0.02, st.lz, st.rx, 0.02, st.rz, lx, 0.02, lz, rx, 0.02, rz], o);
      tInk.set([ink, now, ink, now, ink, now, ink, now], k);
      st.at = (st.at + 1) % TRACK_LEN; trackDirty = true;
    }
    st.has = true; st.lx = lx; st.lz = lz; st.rx = rx; st.rz = rz; st.px = wx; st.pz = wz;
  }

  // the dust, for the map: one small square per puff, drawn straight into the dust map by the lens
  const aPuff = new Float32Array(MAX_PUFFS * 4), aRise = new Float32Array(MAX_PUFFS * 2);
  const puffs = {
    geometry: new Geometry({
      attributes: { position: { data: new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]) }, aPuff: { data: aPuff, size: 4, instanced: true, dynamic: true }, aRise: { data: aRise, size: 2, instanced: true, dynamic: true } },
      index: new Uint16Array([0, 1, 2, 2, 1, 3]), instances: 0,
    }),
    material: material({ vertex: PUFF_V, fragment: PUFF_F, uniforms: { uDustWin: shared.uDustWin }, blend: 'add', depthTest: false, depthWrite: false, cull: 'none' }),
  };

  // smoke from wrecks: the picture's own puffs, the rules never see them
  let smoke = [], fires = [];
  const rnd = mulberry(99);
  function burn(x, z) { fires.push({ x, z, age: 0, next: 0 }); if (fires.length > 4) fires.shift(); }

  function place(mesh, c, wrecked, now) {
    const clampRoll = Math.max(-0.24, Math.min(0.24, -(c.vl || 0) * 0.035));
    const bounce = wrecked ? 0 : Math.sin(now * 31 + c.x * 0.7) * 0.012 * Math.min(1, Math.hypot(c.vx, c.vz) / 10);
    mesh.position[0] = c.x; mesh.position[1] = wrecked ? -0.12 : 0; mesh.position[2] = c.z;
    mesh.rotation[0] = wrecked ? -0.16 : bounce; mesh.rotation[1] = c.h; mesh.rotation[2] = wrecked ? 0.42 : clampRoll;
  }

  function update(now, dt) {
    const c = sim.car;
    place(car, c, sim.ended === 'crash', now);
    car.material.uniforms.uBurn.value = sim.ended === 'crash' ? Math.min(1, car.material.uniforms.uBurn.value + dt * 1.5) : 0;
    if (sim.ended !== 'crash') { lay(0, c, -1, now); lay(1, c, 1, now); }

    // riders: each keeps its mesh for as long as it lives
    for (const r of riders) r.used = false;
    for (const p of sim.pack) {
      let r = riders.find((k) => k.id === p.id);
      if (!r) {
        r = riders.find((k) => k.id === 0);
        if (!r) continue;
        r.id = p.id; r.mesh.geometry = riderGeos[p.tint % riderGeos.length]; r.mesh.material.uniforms.uBurn.value = 0;
        const slot = riders.indexOf(r) + 1;
        trackState[slot * 2].has = false; trackState[slot * 2 + 1].has = false;
      }
      r.used = true;
      const wrecked = p.state === 'wreck', slot = riders.indexOf(r) + 1;
      place(r.mesh, p, wrecked, now);
      r.mesh.visible = true;
      const u = r.mesh.material.uniforms.uBurn;
      u.value = wrecked ? Math.min(1, u.value + dt * 2.5) : 0;
      if (!wrecked) { lay(slot * 2, p, -1, now); lay(slot * 2 + 1, p, 1, now); }
      const ru = r.ring.material.uniforms;
      r.ring.visible = p.state === 'chase';
      r.ring.position[0] = p.x; r.ring.position[1] = 0.05; r.ring.position[2] = p.z;
      ru.uBlind.value += ((p.blind ? 1 : 0) - ru.uBlind.value) * Math.min(1, dt * 7);
      ru.uShow.value = Math.min(1, ru.uShow.value + dt * 2);
    }
    for (const r of riders) if (!r.used && r.id) { r.id = 0; r.mesh.visible = false; r.ring.visible = false; r.ring.material.uniforms.uShow.value = 0; }
    if (trackDirty) { trackGeo.touch('position'); trackGeo.touch('aInk'); trackDirty = false; }

    // wreck fires and their smoke
    for (const f of fires) {
      f.age += dt; f.next -= dt;
      if (f.age < 9 && f.next <= 0) {
        f.next = 0.09;
        smoke.push({ x: f.x + (rnd() - 0.5), z: f.z + (rnd() - 0.5), r: 0.9, m: 1.3 * (1 - f.age / 9), age: 0, life: 6 + rnd() * 3 });
      }
    }
    fires = fires.filter((f) => f.age < 10);
    let live = 0;
    for (const s of smoke) {
      s.age += dt;
      if (s.age >= s.life) continue;
      s.x += sim.wind.x * dt * 1.1; s.z += sim.wind.z * dt * 1.1; s.r += 1.1 * dt;
      smoke[live++] = s;
    }
    smoke.length = live;

    // every puff into the instance buffers
    let n = 0;
    for (const p of sim.puffs) {
      if (n >= MAX_PUFFS) break;
      // a light trail is drawn a little thicker than it is, so the eye can follow where a car has been
      aPuff[n * 4] = p.x; aPuff[n * 4 + 1] = p.z; aPuff[n * 4 + 2] = p.r; aPuff[n * 4 + 3] = p.w * (1 + 1.6 * (1 - p.heavy) * (1 - p.heavy));
      aRise[n * 2] = 2.0 + (2.0 + 5.0 * p.heavy) * (1 - Math.exp(-p.age / 2.0)); aRise[n * 2 + 1] = 0;
      n++;
    }
    for (const s of smoke) {
      if (n >= MAX_PUFFS) break;
      const fade = 1 - s.age / s.life;
      aPuff[n * 4] = s.x; aPuff[n * 4 + 1] = s.z; aPuff[n * 4 + 2] = s.r; aPuff[n * 4 + 3] = s.m / (Math.PI * s.r * s.r) * fade;
      aRise[n * 2] = 2 + 6.5 * (1 - Math.exp(-s.age / 2)); aRise[n * 2 + 1] = 1;
      n++;
    }
    puffs.geometry.instances = n;
    puffs.geometry.touch('aPuff'); puffs.geometry.touch('aRise');
  }

  function reset() {
    for (const st of trackState) { st.has = false; st.at = 0; }
    tInk.fill(0); trackGeo.touch('aInk');
    smoke = []; fires = []; rocksAt = null;
    for (const r of riders) { r.id = 0; r.mesh.visible = false; r.ring.visible = false; }
  }

  return {
    root, ground, car, riders, puffs, layRocks, update, reset, burn,
    get fires() { return fires; },
    dispose() {
      ground.geometry.dispose(); for (const m of spires) m.geometry.dispose(); car.geometry.dispose(); for (const g of riderGeos) g.dispose();
      ringGeo.dispose(); trackGeo.dispose(); puffs.geometry.dispose();
    },
  };
}

export { R_CAR };
