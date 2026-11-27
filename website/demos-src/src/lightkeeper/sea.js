// lightkeeper/sea.js — the water. One fan-shaped mesh from the foot of the headland to the
// horizon (fine near the camera, coarse far away), five Gerstner swells in the vertex
// shader, and a fragment shader that answers four questions for every pixel: what of the
// sky does it mirror, is there foam, is the beam on it (and is a boat's shadow in the
// way), and is the plankton glowing there — the sea sparkle that rings every rock and
// trails behind every hull.

import * as THREE from 'three';
import { createFeedback } from '@clarity-js/fx';
import { SKY, BEAM } from './glsl.js';

export const BOX = { x0: -52, z0: -124, w: 104, h: 134 };       // the stretch of sea the wake map covers
const WAVES = [                                                   // direction (x, z), wavelength, steepness
  [0.20, 0.98, 41, 0.085], [-0.50, 0.866, 24, 0.095], [0.62, 0.78, 14.5, 0.085], [-0.12, 0.99, 8.6, 0.075], [0.80, 0.60, 5.2, 0.055],
];
const SPEED = 0.62;                                               // slower than physics: a heavy, cinematic sea

/** Height of the swell at a point (the same sum the vertex shader draws): boats ride on this. */
export function waveHeight(x, z, t, sea) {
  let y = 0;
  for (const [dx, dz, len, steep] of WAVES) {
    const l = Math.hypot(dx, dz), k = (2 * Math.PI) / len, c = Math.sqrt(9.8 / k) * SPEED;
    y += (steep / k) * sea * Math.sin(k * ((dx * x + dz * z) / l - c * t));
  }
  return y;
}

/** Tileable noise: rg = slope, b = height. Every water and cloud detail samples this. */
export function noiseTexture(size = 256, seed = 5) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const H = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < 5; o++) {
    const G = 8 << o, lat = new Float32Array(G * G);
    for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const px = (x / size) * G, py = (y / size) * G, x0 = Math.floor(px), y0 = Math.floor(py);
      let tx = px - x0, ty = py - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = lat[(y0 % G) * G + (x0 % G)], b = lat[(y0 % G) * G + ((x0 + 1) % G)], c = lat[((y0 + 1) % G) * G + (x0 % G)], d = lat[((y0 + 1) % G) * G + ((x0 + 1) % G)];
      H[y * size + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
    }
    total += amp; amp *= 0.5;
  }
  const data = new Uint8Array(size * size * 4);
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)] / total;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    data[i] = Math.max(0, Math.min(255, 127.5 + (at(x + 1, y) - at(x - 1, y)) * 1400));
    data[i + 1] = Math.max(0, Math.min(255, 127.5 + (at(x, y + 1) - at(x, y - 1)) * 1400));
    data[i + 2] = Math.max(0, Math.min(255, (at(x, y) - 0.5) * 1.9 * 255 + 127.5));
    data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}

function fanGeometry({ cx = 0, cz = 34, r0 = 5, r1 = 3600, rings = 190, segs = 200, spread = 1.2 }) {
  const pos = new Float32Array((rings + 1) * (segs + 1) * 3), idx = [];
  let p = 0;
  for (let i = 0; i <= rings; i++) {
    const r = r0 * Math.pow(r1 / r0, i / rings);
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs * 2 - 1) * spread;
      pos[p++] = cx + Math.sin(a) * r; pos[p++] = 0; pos[p++] = cz - Math.cos(a) * r;
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j, b = a + segs + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

const VERT = /* glsl */`
uniform float uTime;
uniform float uSea;
uniform vec4 uWaves[5];
out vec3 vWorld;
out vec3 vN;
out float vCrest;
void main() {
  vec3 p = position;
  float fade = 1.0 - smoothstep(240.0, 900.0, length(p.xz - vec2(0.0, 34.0)));
  vec3 d3 = vec3(0.0); vec3 n = vec3(0.0, 1.0, 0.0); float crest = 0.0;
  for (int i = 0; i < 5; i++) {
    vec2 d = uWaves[i].xy; float k = uWaves[i].z; float a = uWaves[i].w / k * uSea * fade;
    float ph = k * (dot(d, p.xz) - sqrt(9.8 / k) * ${SPEED.toFixed(3)} * uTime);
    float s = sin(ph), c = cos(ph);
    d3.xz += d * a * c * 0.85; d3.y += a * s;
    n.xz -= d * k * a * c;
    crest += k * a * s;
  }
  p += d3;
  vWorld = p; vN = n; vCrest = crest;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */`
precision highp float;
in vec3 vWorld;
in vec3 vN;
in float vCrest;
out vec4 outColor;
uniform float uTime;
uniform sampler2D tWake;
uniform sampler2D tRocks;
uniform vec4 uBox;             // x0, z0, 1/w, 1/h
uniform vec3 uBeamColor;
uniform float uBeamPower;
uniform float uFogAtt;
uniform float uHaze;
uniform vec4 uTarget;          // x, z, radius, strength
${SKY}
${BEAM}
void main() {
  vec3 P = vWorld;
  vec3 Vv = cameraPosition - P; float dist = length(Vv); vec3 V = Vv / dist;
  vec2 xz = P.xz;
  float lod = 1.0 / (1.0 + dist * 0.012);
  vec3 na = texture(tNoise, xz * 0.031 + uTime * vec2(0.006, 0.011)).xyz;
  vec3 nb = texture(tNoise, xz * 0.097 + uTime * vec2(-0.013, 0.021)).xyz;
  vec3 nc = texture(tNoise, xz * 0.31 + uTime * vec2(0.021, 0.043)).xyz;
  vec2 g = (na.xy - 0.5) * 1.25 + (nb.xy - 0.5) * 0.9 + (nc.xy - 0.5) * 0.7 * lod;
  float chop = 0.50 + 0.55 * uStorm;
  vec3 N = normalize(vec3(vN.x + g.x * chop, vN.y, vN.z + g.y * chop));

  float night = 1.0 - uDawn;
  float NdV = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; R = normalize(R);
  vec3 sky = skyColor(R, 0.0);
  vec3 deep = mix(vec3(0.0025, 0.0075, 0.014), vec3(0.010, 0.030, 0.045), uDawn);
  float crest = smoothstep(0.02, 0.36, vCrest);
  vec3 col = deep + vec3(0.0, 0.020, 0.026) * crest * (0.4 + uDawn);
  col = col * (1.0 - fres) + sky * fres;

  // the moon on the water: a broken path of glints (and the sun's, at dawn)
  float mr = max(dot(R, uMoonDir), 0.0);
  col += vec3(0.80, 0.88, 1.0) * (pow(mr, 520.0) * 3.2 + pow(mr, 70.0) * 0.07) * night;
  float sr = max(dot(R, normalize(vec3(uSunDir.x, 0.06, uSunDir.z))), 0.0);
  col += vec3(1.0, 0.55, 0.25) * (pow(sr, 160.0) * 2.5 + pow(sr, 20.0) * 0.12) * uDawn;

  // foam: breaking crests, the wash round every rock, and wakes
  vec2 wuv = (xz - uBox.xy) * uBox.zw;
  float inBox = step(0.0, wuv.x) * step(wuv.x, 1.0) * step(0.0, wuv.y) * step(wuv.y, 1.0);
  float wake = texture(tWake, wuv).r * inBox;
  float rockD = mix(8.0, texture(tRocks, wuv).r * 8.0, inBox);
  float breakup = 0.45 + 0.55 * nc.z;
  float caps = smoothstep(0.17, 0.36, vCrest + (nb.z - 0.5) * 0.26 + uStorm * 0.05) * breakup;
  float wash = smoothstep(2.4, 0.2, rockD + sin(rockD * 2.5 - uTime * 1.25) * 0.38 + (nb.z - 0.5) * 1.7) * step(rockD, 7.9);
  float foam = clamp(caps * 0.75 + wash * (0.55 + 0.45 * nc.z) + min(wake, 1.0) * (0.5 + 0.5 * nc.z), 0.0, 1.0);
  vec3 ambient = mix(vec3(0.030, 0.044, 0.066), vec3(0.55, 0.42, 0.38), uDawn) + vec3(0.6, 0.7, 1.0) * uFlash * 0.5;
  col = mix(col, vec3(0.92) * ambient, foam * 0.8);

  // sea sparkle: disturbed water glows
  float spark = nc.z * nc.z * (0.55 + 0.45 * sin(uTime * 2.6 + na.z * 31.0 + xz.x * 0.7));
  col += vec3(0.03, 0.52, 0.74) * (wash * 0.55 + min(wake, 1.2) * 1.1) * spark * 1.7 * night;

  // the beam
  vec3 l = P - uLamp; float d = length(l); vec3 ld = l / d;
  float cone = smoothstep(uCone.y, uCone.x, dot(ld, uBeamDir));
  if (cone > 0.002) {
    float t = 0.0016;
    float sh = (beamShadowAt(P, vec2(t, t)) + beamShadowAt(P, vec2(-t, t)) + beamShadowAt(P, vec2(t, -t)) + beamShadowAt(P, vec2(-t, -t))) * 0.25;
    float E = uBeamPower / (1.0 + d * 0.035 + d * d * 0.0006) * exp(-uFogAtt * d);
    float lam = max(dot(N, -ld), 0.0);
    float spec = pow(max(dot(N, normalize(V - ld)), 0.0), 150.0);
    col += uBeamColor * E * cone * sh * (vec3(0.045, 0.105, 0.125) * (0.22 + 3.4 * lam) + vec3(0.9) * foam * (0.35 + 2.2 * lam) + spec * 5.0);
  }

  // where the keeper is pointing
  float rr = length(xz - uTarget.xy);
  col += vec3(0.75, 0.85, 1.0) * smoothstep(0.22, 0.0, abs(rr - uTarget.z)) * uTarget.w;

  // distance
  float hz = 1.0 - exp(-dist * uHaze);
  col = mix(col, skyColor(normalize(vec3(-V.x, 0.015, -V.z)), 0.0), hz);
  outColor = vec4(col, 1.0);
}
`;

const WAKE_FRAG = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tPrev; uniform vec2 uTexel; uniform float uDecay; uniform vec4 uBox; uniform vec4 uStamps[14];
void main() {
  float p = texture(tPrev, vUv).r * 0.52 + 0.12 * (texture(tPrev, vUv + vec2(uTexel.x, 0.0)).r + texture(tPrev, vUv - vec2(uTexel.x, 0.0)).r + texture(tPrev, vUv + vec2(0.0, uTexel.y)).r + texture(tPrev, vUv - vec2(0.0, uTexel.y)).r);
  p *= uDecay;
  vec2 w = uBox.xy + vUv * uBox.zw;
  for (int i = 0; i < 14; i++) {
    vec4 s = uStamps[i];
    if (s.w > 0.0) p = max(p, smoothstep(s.z, s.z * 0.2, length(w - s.xy)) * s.w);
  }
  o = vec4(min(p, 1.6), 0.0, 0.0, 1.0);
}
`;

export function createSea({ shared, quality }) {
  const hi = quality === 'high';
  const noise = shared.tNoise.value;
  const wake = createFeedback(hi ? 320 : 208, hi ? 416 : 272, WAKE_FRAG, {
    uDecay: { value: 0.99 }, uBox: { value: new THREE.Vector4(BOX.x0, BOX.z0, BOX.w, BOX.h) },
    uStamps: { value: Array.from({ length: 14 }, () => new THREE.Vector4()) },
  });
  const RW = 128, RH = 164;
  const rockData = new Uint8Array(RW * RH).fill(255);
  const rockTex = new THREE.DataTexture(rockData, RW, RH, THREE.RedFormat);
  rockTex.minFilter = rockTex.magFilter = THREE.LinearFilter; rockTex.unpackAlignment = 1; rockTex.needsUpdate = true;

  const uniforms = {
    ...shared,
    uSea: { value: 0.6 },
    uWaves: { value: WAVES.map(([dx, dz, len, steep]) => { const l = Math.hypot(dx, dz); return new THREE.Vector4(dx / l, dz / l, (2 * Math.PI) / len, steep); }) },
    tWake: wake.uniform, tRocks: { value: rockTex },
    uBox: { value: new THREE.Vector4(BOX.x0, BOX.z0, 1 / BOX.w, 1 / BOX.h) },
    uTarget: { value: new THREE.Vector4(0, -50, 1.5, 0) },
  };
  const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms });
  const mesh = new THREE.Mesh(fanGeometry(hi ? {} : { rings: 150, segs: 150 }), material);
  mesh.frustumCulled = false; mesh.name = 'sea';

  return {
    mesh, uniforms, wake, noise,
    /** Bake how far every patch of water is from the nearest rock (for the wash around them). */
    setRocks(rocks, extra = []) {
      const all = [...rocks.map((k) => [k.x, k.z, k.r * 0.92]), ...extra];
      for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) {
        const x = BOX.x0 + ((i + 0.5) / RW) * BOX.w, z = BOX.z0 + ((j + 0.5) / RH) * BOX.h;
        let d = 8;
        for (const [rx, rz, rr] of all) d = Math.min(d, Math.hypot(rx - x, rz - z) - rr);
        rockData[j * RW + i] = Math.max(0, Math.min(255, (d / 8) * 255));
      }
      rockTex.needsUpdate = true;
    },
    /** stamps: [x, z, radius, strength] of everything disturbing the water this frame. */
    update(renderer, dt, stamps) {
      wake.uniforms.uDecay.value = Math.exp(-dt * 0.42);
      const U = wake.uniforms.uStamps.value;
      for (let i = 0; i < U.length; i++) { const s = stamps[i]; if (s) U[i].set(s[0], s[1], s[2], s[3]); else U[i].set(0, 0, 1, 0); }
      wake.step(renderer);
    },
    dispose() { wake.dispose(); rockTex.dispose(); material.dispose(); mesh.geometry.dispose(); },
  };
}
