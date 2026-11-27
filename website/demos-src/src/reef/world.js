// reef/world.js — the static reef: sand, boulders, corals, seagrass, the Heart Coral,
// sky gradient, the water surface, god rays, marine snow and bubble vents.
// Everything heavy is instanced; the per-frame work is a handful of uniforms.

import * as THREE from 'three';
import { U, reefMaterial, dotTexture } from './materials.js';
import * as C from './corals.js';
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

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const tmpE = new THREE.Euler();
const tmpC = new THREE.Color();

function instanced(geo, mat, n, { shadows = true } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.castShadow = shadows;
  m.receiveShadow = true;
  m.count = 0;
  m.frustumCulled = false;
  return m;
}

function put(mesh, x, y, z, s, ry, color, tilt = 0, sy = s) {
  const i = mesh.count++;
  tmpE.set(tilt * (Math.random() - 0.5), ry, tilt * (Math.random() - 0.5));
  tmpQ.setFromEuler(tmpE);
  tmpS.set(s, sy, s);
  tmpP.set(x, y, z);
  tmpM.compose(tmpP, tmpQ, tmpS);
  mesh.setMatrixAt(i, tmpM);
  mesh.setColorAt(i, tmpC.set(color));
}

export function buildWorld({ quality = 'high' } = {}) {
  const hi = quality === 'high';
  const r = rng(20261127);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const group = new THREE.Group();
  group.name = 'reef';
  const updaters = [];

  // ── Sand ───────────────────────────────────────────────────────────────────
  const seg = hi ? 240 : 150;
  const sandGeo = new THREE.PlaneGeometry(440, 440, seg, seg);
  sandGeo.rotateX(-Math.PI / 2);
  const sp = sandGeo.attributes.position;
  const scol = new Float32Array(sp.count * 3);
  const sand = new THREE.Color('#b19a70'), dark = new THREE.Color('#6f7c70'), algae = new THREE.Color('#7f9a5c'), deep = new THREE.Color('#1d3a4a');
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), z = sp.getZ(i);
    const y = groundY(x, z);
    sp.setY(i, y);
    const rr = Math.hypot(x, z);
    tmpC.copy(sand).lerp(dark, clamp(fbm(x * 0.06 + 3, z * 0.06, 3) * 0.9 - 0.25, 0, 0.55));
    tmpC.lerp(algae, clamp((fbm(x * 0.04 - 9, z * 0.04, 3) - 0.55) * 2.5, 0, 0.6));
    tmpC.lerp(deep, smoothstep(REEF_R - 5, REEF_R + 30, rr));
    scol[i * 3] = tmpC.r; scol[i * 3 + 1] = tmpC.g; scol[i * 3 + 2] = tmpC.b;
  }
  sandGeo.setAttribute('color', new THREE.BufferAttribute(scol, 3));
  sandGeo.computeVertexNormals();
  const sandMesh = new THREE.Mesh(sandGeo, reefMaterial({ vertexColors: true, roughness: 1, metalness: 0 }, { caustics: true, ripples: true }));
  sandMesh.receiveShadow = true;
  sandMesh.name = 'sand';
  group.add(sandMesh);

  // ── Bommies (coral heads): boulders with corals on top ─────────────────────
  const rockGeos = [1, 2, 3, 4, 5].map((s) => C.rock(s * 13));
  const rockMat = reefMaterial({ vertexColors: true, roughness: 0.95 }, { caustics: true, bleach: true });
  const rockMeshes = rockGeos.map((g) => instanced(g, rockMat, 40));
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
      const mi = Math.floor(r() * rockMeshes.length);
      put(rockMeshes[mi], ox, gy - 0.3, oz, s, r() * 6.3, pick(PALETTE.rock), 0.2, sy);
      rocks.push({ x: ox, y: gy - 0.3, z: oz, rx: s * 0.95, ry: sy * 0.75 * 0.98 });
    }
  }
  // scattered single rocks
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 12 + r() * 100;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const s = 0.6 + r() * 1.4, gy = groundY(x, z);
    put(rockMeshes[i % rockMeshes.length], x, gy - 0.2, z, s, r() * 6.3, pick(PALETTE.rock), 0.3, s * 0.8);
    rocks.push({ x, y: gy - 0.2, z, rx: s * 0.95, ry: s * 0.8 * 0.73 });
  }
  for (const m of rockMeshes) { m.instanceMatrix.needsUpdate = true; group.add(m); }

  /** Reef surface height: sand or the top of a boulder. */
  function surfaceY(x, z) {
    let y = groundY(x, z);
    for (const k of rocks) {
      const dx = (x - k.x) / k.rx, dz = (z - k.z) / k.rx;
      const q = dx * dx + dz * dz;
      if (q < 1) { const h = k.y + k.ry * Math.sqrt(1 - q); if (h > y) y = h; }
    }
    return y;
  }

  // ── Corals ─────────────────────────────────────────────────────────────────
  const k = hi ? 1 : 0.55;
  const coralMat = reefMaterial({ vertexColors: true, roughness: 0.62 }, { bleach: true, glow: 0.35 });
  const softMat = reefMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }, { bleach: true, sway: 0.09, swayHeight: 2.2 });
  const spongeMat = reefMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }, { bleach: true });
  const anemoneMat = reefMaterial({ vertexColors: true, roughness: 0.5 }, { bleach: true, sway: 0.13, swayHeight: 0.9, glow: 1.2 });
  const kinds = [
    { geo: C.branching(11), mat: coralMat, n: Math.round(190 * k), pal: PALETTE.hard, s: [0.8, 1.7] },
    { geo: C.branching(29, { depth: 3, spread: 0.8, height: 1.2 }), mat: coralMat, n: Math.round(190 * k), pal: PALETTE.hard, s: [0.9, 1.8] },
    { geo: C.brain(3), mat: coralMat, n: Math.round(110 * k), pal: PALETTE.brain, s: [0.6, 1.6] },
    { geo: C.table(5), mat: coralMat, n: Math.round(60 * k), pal: PALETTE.table, s: [0.8, 1.7] },
    { geo: C.tubes(8), mat: spongeMat, n: Math.round(80 * k), pal: PALETTE.sponge, s: [0.55, 1.05] },
    { geo: C.fan(13), mat: softMat, n: Math.round(80 * k), pal: PALETTE.fan, s: [1.0, 1.9] },
    { geo: C.mushroom(17), mat: softMat, n: Math.round(70 * k), pal: PALETTE.mushroom, s: [0.7, 1.4] },
  ];
  const coralMeshes = kinds.map((kd) => ({ kd, mesh: instanced(kd.geo, kd.mat, kd.n) }));
  for (const { kd, mesh } of coralMeshes) {
    for (let i = 0; i < kd.n; i++) {
      const b = bommies[i % bommies.length];
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (b.r + 4.5);
      let x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
      if (r() < 0.24) { const a2 = r() * 6.28, d2 = 8 + r() * 105; x = Math.cos(a2) * d2; z = Math.sin(a2) * d2; }
      const s = kd.s[0] + r() * (kd.s[1] - kd.s[0]);
      put(mesh, x, surfaceY(x, z) - 0.08, z, s, r() * 6.3, pick(kd.pal), 0.35);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
  }

  // Anemones (clownfish live in one of them)
  const anemoneGeo = C.anemone(6, hi ? 80 : 50);
  const anemones = instanced(anemoneGeo, anemoneMat, 22);
  const anemoneSpots = [];
  for (let i = 0; i < 22; i++) {
    const b = bommies[(i * 5) % bommies.length];
    const a = r() * 6.28, d = b.r + 1 + r() * 2.5;
    const x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
    const y = surfaceY(x, z) - 0.05, s = 0.9 + r() * 0.7;
    put(anemones, x, y, z, s, r() * 6.3, pick(PALETTE.anemone), 0.15);
    anemoneSpots.push(new THREE.Vector3(x, y + s * 0.8, z));
  }
  anemones.instanceMatrix.needsUpdate = true;
  group.add(anemones);

  // Seagrass meadows
  const nGrass = hi ? 9000 : 3500;
  const grass = instanced(C.blade(), reefMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }, { sway: 0.32, swayHeight: 1, bleach: false }), nGrass, { shadows: false });
  const meadows = [];
  for (let m = 0; m < 7; m++) {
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
  grass.instanceMatrix.needsUpdate = true;
  group.add(grass);

  // ── The Heart Coral at the centre ──────────────────────────────────────────
  const heart = new THREE.Group();
  heart.name = 'heart-coral';
  const hy = surfaceY(0, 0);
  heart.position.set(0, hy - 0.2, 0);
  const heartMat = reefMaterial({ vertexColors: true, roughness: 0.4, color: '#ff8fd1', emissive: '#ff3fa4', emissiveIntensity: 0.12 }, { glow: 0.9, bleach: false });
  const heartCoral = new THREE.Mesh(C.branching(77, { depth: 5, spread: 0.7, height: 2.4 }), heartMat);
  heartCoral.scale.setScalar(2.4);
  heartCoral.castShadow = true;
  heart.add(heartCoral);
  const heartLight = new THREE.PointLight('#ff7ad1', 3, 20, 1.8);
  heartLight.position.set(0, 5, 0);
  heart.add(heartLight);
  group.add(heart);

  // ── Sky gradient (seen through the water) ──────────────────────────────────
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uDepth: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform float uDepth; varying vec3 vDir;
      void main(){
        float y = vDir.y;
        vec3 deep = vec3(0.004, 0.03, 0.06);
        vec3 mid = mix(vec3(0.035, 0.29, 0.43), vec3(0.012, 0.13, 0.22), uDepth);
        vec3 top = mix(vec3(0.38, 0.85, 0.95), vec3(0.1, 0.4, 0.55), uDepth);
        vec3 c = y < 0.0 ? mix(mid, deep, smoothstep(0.0, -0.7, y)) : mix(mid, top, pow(smoothstep(0.0, 1.0, y), 1.6));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  group.add(sky);

  // ── The surface seen from below ────────────────────────────────────────────
  const surfMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: U.uTime, uCam: { value: new THREE.Vector3() } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uCam; varying vec3 vW;
      float net(vec2 p, float t){ vec2 i = p; float c = 1.0; float inten = 0.005;
        for (int n = 0; n < 4; n++) { float tt = t * (1.0 - (3.5 / float(n + 1)));
          i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
          c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten))); }
        c /= 4.0; c = 1.17 - pow(c, 1.4); return clamp(pow(abs(c), 6.0), 0.0, 1.5); }
      void main(){
        float d = length(vW.xz - uCam.xz);
        float window = smoothstep(95.0, 8.0, d);       // Snell's window: bright overhead
        float lines = net(vW.xz * 0.22, uTime * 0.5);
        vec3 base = mix(vec3(0.05, 0.29, 0.41), vec3(0.32, 0.68, 0.8), window);
        vec3 c = base + vec3(0.7, 0.95, 1.0) * lines * (0.12 + window * 0.5);
        float a = mix(0.0, 0.92, smoothstep(170.0, 25.0, d));
        gl_FragColor = vec4(c, a);
      }`,
  });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 1, 1), surfMat);
  surface.rotation.x = Math.PI / 2;
  surface.position.y = SURFACE;
  surface.renderOrder = -5;
  group.add(surface);

  // ── God rays ───────────────────────────────────────────────────────────────
  const rayMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: U.uTime, uStrength: { value: 1 } },
    vertexShader: `varying float vH; varying vec3 vN; varying vec3 vV; varying float vSeed;
      void main(){ vH = uv.y; vec4 w = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); vSeed = modelMatrix[3].x*0.13 + modelMatrix[3].z*0.07; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform float uStrength; varying float vH; varying vec3 vN; varying vec3 vV; varying float vSeed;
      void main(){
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);
        float fall = smoothstep(0.0, 0.9, vH) * (0.6 + 0.4*sin(uTime*0.6 + vSeed*10.0));
        float a = edge * fall * 0.2 * uStrength;
        gl_FragColor = vec4(vec3(0.75, 0.97, 1.0) * a, a);
      }`,
  });
  const rays = [];
  const nRays = hi ? 16 : 9;
  for (let i = 0; i < nRays; i++) {
    const h = 30 + r() * 10;
    const g = new THREE.CylinderGeometry(1.2 + r() * 1.5, 4 + r() * 4, h, 20, 1, true);
    g.translate(0, -h / 2, 0);
    const m = new THREE.Mesh(g, rayMat);
    m.position.y = SURFACE;
    m.rotation.z = 0.18;
    m.rotation.x = 0.08;
    m.userData.off = new THREE.Vector2((r() - 0.5) * 70, (r() - 0.5) * 70);
    m.renderOrder = 5;
    m.frustumCulled = false;
    rays.push(m);
    group.add(m);
  }

  // ── Marine snow (wraps around the camera in the shader) ────────────────────
  const nSnow = hi ? 3500 : 1500;
  const snowPos = new Float32Array(nSnow * 3), snowSeed = new Float32Array(nSnow);
  for (let i = 0; i < nSnow; i++) { snowPos[i * 3] = r() * 60; snowPos[i * 3 + 1] = r() * 60; snowPos[i * 3 + 2] = r() * 60; snowSeed[i] = r(); }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  snowGeo.setAttribute('seed', new THREE.BufferAttribute(snowSeed, 1));
  const dot = dotTexture(64);
  const snowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: U.uTime, uCam: { value: new THREE.Vector3() }, uMap: { value: dot }, uBloom: U.uBloom, uScale: { value: 300 } },
    vertexShader: `uniform float uTime; uniform vec3 uCam; uniform float uScale; uniform float uBloom; attribute float seed; varying float vA; varying float vGlow;
      void main(){
        vec3 p = position + vec3(sin(uTime*0.2+seed*30.0)*0.6, -uTime*(0.12+seed*0.15), cos(uTime*0.17+seed*20.0)*0.6);
        p = mod(p - uCam + 30.0, 60.0) - 30.0 + uCam;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        vGlow = step(0.93, seed) * uBloom;
        vA = smoothstep(30.0, 4.0, d) * smoothstep(0.3, 1.5, d) * (0.35 + vGlow * 1.4);
        gl_PointSize = (0.06 + seed * 0.08 + vGlow * 0.12) * uScale / d;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; varying float vGlow;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); vec3 c = mix(vec3(0.8,0.92,0.95), vec3(0.4,1.0,0.95), vGlow); gl_FragColor = vec4(c * t.a * vA, t.a * vA); }`,
  });
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  snow.renderOrder = 6;
  group.add(snow);

  // ── Bubble vents ───────────────────────────────────────────────────────────
  const vents = [];
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 15 + r() * 90; const x = Math.cos(a) * d, z = Math.sin(a) * d; vents.push(new THREE.Vector3(x, groundY(x, z), z)); }
  const nb = 60;
  const bPos = new Float32Array(vents.length * nb * 3), bSeed = new Float32Array(vents.length * nb);
  vents.forEach((v, vi) => { for (let i = 0; i < nb; i++) { const j = vi * nb + i; bPos[j * 3] = v.x; bPos[j * 3 + 1] = v.y; bPos[j * 3 + 2] = v.z; bSeed[j] = r(); } });
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bGeo.setAttribute('seed', new THREE.BufferAttribute(bSeed, 1));
  const bubbleMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: U.uTime, uMap: { value: dotTexture(64, 0.55) }, uScale: { value: 300 }, uSurface: U.uSurface },
    vertexShader: `uniform float uTime; uniform float uScale; uniform float uSurface; attribute float seed; varying float vA;
      void main(){
        float h = uSurface - position.y;
        float t = mod(uTime * (1.4 + seed) + seed * h, h);
        vec3 p = position + vec3(sin(t*2.0+seed*40.0)*0.25, t, cos(t*1.7+seed*30.0)*0.25);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = smoothstep(60.0, 5.0, -mv.z) * smoothstep(h, h - 2.0, t);
        gl_PointSize = (0.08 + seed * 0.12 + t * 0.004) * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(0.85,0.97,1.0), t.a * vA * 0.9); }`,
  });
  const bubbles = new THREE.Points(bGeo, bubbleMat);
  bubbles.frustumCulled = false;
  group.add(bubbles);

  // ── Clam spots: one pearl per ring sector, on a bommie edge ────────────────
  const clamSpots = [];
  const order = [0, 5, 10, 3, 8, 13, 15];
  for (const bi of order) {
    const b = bommies[bi];
    const a = Math.atan2(b.z, b.x) + 0.6;
    const x = b.x + Math.cos(a) * (b.r + 1.5), z = b.z + Math.sin(a) * (b.r + 1.5);
    clamSpots.push(new THREE.Vector3(x, surfaceY(x, z), z));
  }

  // ── Per-frame ──────────────────────────────────────────────────────────────
  const sunTilt = new THREE.Vector3(0.18, 0, 0.08);
  function update(dt, cam, depth01) {
    snowMat.uniforms.uCam.value.copy(cam);
    surfMat.uniforms.uCam.value.copy(cam);
    skyMat.uniforms.uDepth.value = depth01;
    sky.position.copy(cam);
    rayMat.uniforms.uStrength.value = 1 - depth01 * 0.7;
    for (const m of rays) {
      // rays live in a loose grid around the camera, so they are always nearby
      const gx = Math.round(cam.x / 70) * 70, gz = Math.round(cam.z / 70) * 70;
      m.position.x = gx + m.userData.off.x + Math.sin(U.uTime.value * 0.05 + m.userData.off.y) * 3;
      m.position.z = gz + m.userData.off.y;
    }
    void sunTilt;
  }
  const setPointScale = (px) => { snowMat.uniforms.uScale.value = px; bubbleMat.uniforms.uScale.value = px; };

  return {
    group, update, setPointScale, surfaceY, groundY,
    bommies, rocks, anemoneSpots, meadows, clamSpots, heart, heartLight, heartMat,
  };
}
