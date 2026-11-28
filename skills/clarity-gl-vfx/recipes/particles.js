// particles.js — a pool of particles drawn in one call: smoke, steam, rain, sparks, snow, dust.
//
//   const steam = createParticles({ max: 200, look: 'puff', blend: 'alpha', sort: true })
//   world.add(steam.node)
//   steam.emit({ position: [0, 1, 0], velocity: [0, 0.4, 0], life: 2.5, size: [0.05, 0.4], color: [1, 1, 1, 0.5], colorEnd: [1, 1, 1, 0] })
//   frame((dt) => steam.update(dt, camera))          // camera: only needed for `sort` (blended puffs, far to near)
//
// The particles live on the CPU (a few hundred to a few thousand cost nothing) and reach the GPU
// as instance attributes: one quad, drawn `count` times, always facing the eye.
//
// look:  'puff'   a soft ragged ball, lit by a key light from one side: smoke, steam, cloud, mist
//        'glow'   a soft round dot: embers, snow, fireflies, stars, droplets
//        'streak' a dot stretched along the way it moves: rain, sparks, tracers, speed lines
// blend: 'alpha'  it covers what is behind it (smoke, rain, snow)
//        'add'    it adds light (sparks, embers, magic): give colours brighter than 1 and let the bloom find them
//
// Colours are linear light, [r, g, b, a]. Draw particles under a lens (createLens) so that light
// brighter than 1 blooms; straight to the screen, pass { screen: true } and they encode themselves.

import { Geometry, Node, material } from '@clarity-js/gl';

const VERT = /* glsl */`
in vec3 position;                 // a corner of the quad, −1 … 1
in vec4 aPos;                     // where, and how big
in vec4 aColor;
in vec4 aMisc;                    // turn, age 0 … 1, a random number, unused
in vec3 aVel;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec2 uFade;               // the part of its life a particle fades in, and out
uniform float uStretch;           // streak: how many seconds of travel one streak covers
uniform vec3 uKeyDir;             // puff: towards the key light (world)
uniform vec4 uFlash;              // puff: a flash at xyz that reaches w
uniform vec3 uFlashColor;
out vec2 vUv; out vec4 vColor; out vec2 vLife; out vec3 vKey; out vec3 vFlash;
void main() {
  vec4 e = viewMatrix * vec4(aPos.xyz, 1.0);
#ifdef STREAK
  vec3 vv = mat3(viewMatrix) * aVel;
  float speed = length(vv.xy);
  vec2 dir = speed > 1e-5 ? vv.xy / speed : vec2(0.0, 1.0);
  e.xy += dir * position.y * (aPos.w + speed * uStretch * 0.5) + vec2(-dir.y, dir.x) * position.x * aPos.w;
#else
  float c = cos(aMisc.x), s = sin(aMisc.x);
  e.xy += mat2(c, s, -s, c) * position.xy * aPos.w;
#endif
  float fade = smoothstep(0.0, max(uFade.x, 1e-4), aMisc.y) * (1.0 - smoothstep(1.0 - uFade.y, 1.0, aMisc.y));
  vColor = vec4(aColor.rgb, aColor.a * fade);
  vUv = position.xy; vLife = aMisc.yz;
  vKey = mat3(viewMatrix) * uKeyDir;
  float d = distance(aPos.xyz, uFlash.xyz) / max(uFlash.w, 1e-4);
  vFlash = uFlashColor / (1.0 + 6.0 * d * d);
  gl_Position = projectionMatrix * e;
}
`;

const FRAG = /* glsl */`
in vec2 vUv; in vec4 vColor; in vec2 vLife; in vec3 vKey; in vec3 vFlash; out vec4 o;
uniform vec3 uKey;                // puff: the key light's colour × strength, and the light from everywhere else
uniform vec3 uAmbient;
uniform vec3 uShape;              // puff: grain of the ragged edge, how ragged, how fast it churns
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float r2 = dot(vUv, vUv);
  vec3 c = vColor.rgb; float a = vColor.a;
#if defined(PUFF)
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  vec2 q = vUv * uShape.x + vLife.y * 37.0 + vec2(0.0, vLife.x * uShape.z);
  float n = vnoise(q) * 0.65 + vnoise(q * 2.3 + 9.0) * 0.35;
  a *= smoothstep(1.0, 0.2, r + (n - 0.5) * uShape.y);
  vec3 N = normalize(vec3(vUv, sqrt(max(1.0 - r2, 0.0)) * 0.8 + 0.2));
  float key = 0.5 + 0.5 * dot(N, normalize(vKey));          // light wraps round a cloud
  c = c * (uAmbient + uKey * key * key) + vFlash * (0.35 + 0.65 * n);
#elif defined(STREAK)
  a *= exp(-vUv.x * vUv.x * 5.0) * (1.0 - smoothstep(0.35, 1.0, abs(vUv.y)));
#else
  a *= exp(-r2 * 4.5) * (1.0 - smoothstep(0.7, 1.0, r2));
#endif
#ifdef ADD
  o = vec4(c * a, 1.0);
#else
  o = vec4(c, a);
#endif
#ifdef SCREEN
  o.rgb = pow(clamp(o.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
#endif
}
`;

const QUAD = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0];
const ease = (t) => t * (2 - t);                                  // fast at first, then settling
const rgba = (c, o, i) => { o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = c[3] ?? 1; };

/**
 * max: the most particles alive at once (more are quietly dropped).
 * fade: [in, out] parts of a life; stretch: seconds of travel a streak covers;
 * key, ambient, keyDir: how puffs are lit; shape: [grain, ragged, churn] of a puff's edge.
 * force(i, s, dt): called for every live particle before it moves: change s.v (velocity) or s.p (position) at i * 3.
 */
export function createParticles({ max = 256, look = 'glow', blend = 'alpha', sort = false, order = 0, fade = [0.1, 0.5], stretch = 0.05,
  key = [1, 1, 1], ambient = [0.5, 0.5, 0.5], keyDir = [0.4, 0.8, 0.4], shape = [2.2, 0.7, 1.6], screen = false, force = null } = {}) {
  const s = {
    max, count: 0, force,
    p: new Float32Array(max * 3), v: new Float32Array(max * 3),
    age: new Float32Array(max), life: new Float32Array(max),
    size: new Float32Array(max * 2), rot: new Float32Array(max), spin: new Float32Array(max),
    drag: new Float32Array(max), gravity: new Float32Array(max),
    c0: new Float32Array(max * 4), c1: new Float32Array(max * 4), seed: new Float32Array(max),
  };
  const aPos = new Float32Array(max * 4), aColor = new Float32Array(max * 4), aMisc = new Float32Array(max * 4), aVel = new Float32Array(max * 3);
  const geometry = new Geometry({
    attributes: {
      position: { data: new Float32Array(QUAD) },
      aPos: { data: aPos, size: 4, instanced: true, dynamic: true }, aColor: { data: aColor, size: 4, instanced: true, dynamic: true },
      aMisc: { data: aMisc, size: 4, instanced: true, dynamic: true }, aVel: { data: aVel, size: 3, instanced: true, dynamic: true },
    },
    instances: 0,
  });
  const uniforms = {
    uFade: { value: fade }, uStretch: { value: stretch }, uKeyDir: { value: keyDir }, uKey: { value: key }, uAmbient: { value: ambient },
    uShape: { value: shape }, uFlash: { value: [0, 0, 0, 1] }, uFlashColor: { value: [0, 0, 0] },
  };
  const defines = { [look === 'puff' ? 'PUFF' : look === 'streak' ? 'STREAK' : 'GLOW']: 1 };
  if (blend === 'add') defines.ADD = 1;
  if (screen) defines.SCREEN = 1;
  const mat = material({ vertex: VERT, fragment: FRAG, uniforms, defines, blend: blend === 'add' ? 'add' : 'alpha', depthWrite: false, cull: 'none' });
  const node = new Node(geometry, mat);
  node.order = order;
  const index = new Uint32Array(max), depth = new Float32Array(max);
  let rnd = 0x2545f491;
  const random = () => { rnd ^= rnd << 13; rnd ^= rnd >>> 17; rnd ^= rnd << 5; return (rnd >>> 0) / 4294967296; };

  function kill(i) {
    const j = --s.count;
    if (i === j) return;
    for (const [a, n] of [[s.p, 3], [s.v, 3], [s.size, 2], [s.c0, 4], [s.c1, 4]]) for (let k = 0; k < n; k++) a[i * n + k] = a[j * n + k];
    for (const a of [s.age, s.life, s.rot, s.spin, s.drag, s.gravity, s.seed]) a[i] = a[j];
  }

  return {
    node, geometry, material: mat, uniforms, state: s,
    get count() { return s.count; },
    /**
     * One new particle. position, velocity: [x, y, z]; life: seconds; size: a number or [at birth, at death] (its radius);
     * color, colorEnd: [r, g, b, a]; rotation, spin: radians, radians a second; drag: how fast it loses speed (per second);
     * gravity: how fast it falls (negative: it rises). Returns false when the pool is full.
     */
    emit({ position, velocity = [0, 0, 0], life = 1, size = 0.1, color = [1, 1, 1, 1], colorEnd = null, rotation = null, spin = 0, drag = 0, gravity = 0, age = 0 }) {
      if (s.count >= max) return false;
      const i = s.count++;
      s.p[i * 3] = position[0]; s.p[i * 3 + 1] = position[1]; s.p[i * 3 + 2] = position[2];
      s.v[i * 3] = velocity[0]; s.v[i * 3 + 1] = velocity[1]; s.v[i * 3 + 2] = velocity[2];
      s.age[i] = age; s.life[i] = life;
      if (typeof size === 'number') { s.size[i * 2] = size; s.size[i * 2 + 1] = size; } else { s.size[i * 2] = size[0]; s.size[i * 2 + 1] = size[1]; }
      rgba(color, s.c0, i * 4); rgba(colorEnd || color, s.c1, i * 4);
      s.seed[i] = random();
      s.rot[i] = rotation ?? s.seed[i] * 6.2832; s.spin[i] = spin; s.drag[i] = drag; s.gravity[i] = gravity;
      return true;
    },
    /** Move everything on by dt and hand the survivors to the GPU. camera: for `sort` (far ones first). */
    update(dt, camera = null) {
      for (let i = 0; i < s.count; i++) {
        s.age[i] += dt;
        if (s.age[i] >= s.life[i]) { kill(i); i--; continue; }
        const k = i * 3;
        if (s.force) s.force(i, s, dt);
        if (s.drag[i]) { const f = Math.exp(-s.drag[i] * dt); s.v[k] *= f; s.v[k + 1] *= f; s.v[k + 2] *= f; }
        s.v[k + 1] -= s.gravity[i] * dt;
        s.p[k] += s.v[k] * dt; s.p[k + 1] += s.v[k + 1] * dt; s.p[k + 2] += s.v[k + 2] * dt;
        s.rot[i] += s.spin[i] * dt;
      }
      const n = s.count;
      for (let i = 0; i < n; i++) index[i] = i;
      if (sort && camera && n > 1) {
        const m = camera.view;
        for (let i = 0; i < n; i++) depth[i] = m[2] * s.p[i * 3] + m[6] * s.p[i * 3 + 1] + m[10] * s.p[i * 3 + 2] + m[14];
        index.subarray(0, n).sort((a, b) => depth[a] - depth[b]);
      }
      for (let o = 0; o < n; o++) {
        const i = index[o], t = s.age[i] / s.life[i], e = ease(t), a = o * 4, c = i * 4;
        aPos[a] = s.p[i * 3]; aPos[a + 1] = s.p[i * 3 + 1]; aPos[a + 2] = s.p[i * 3 + 2];
        aPos[a + 3] = s.size[i * 2] + (s.size[i * 2 + 1] - s.size[i * 2]) * e;
        aColor[a] = s.c0[c] + (s.c1[c] - s.c0[c]) * t; aColor[a + 1] = s.c0[c + 1] + (s.c1[c + 1] - s.c0[c + 1]) * t;
        aColor[a + 2] = s.c0[c + 2] + (s.c1[c + 2] - s.c0[c + 2]) * t; aColor[a + 3] = s.c0[c + 3] + (s.c1[c + 3] - s.c0[c + 3]) * t;
        aMisc[a] = s.rot[i]; aMisc[a + 1] = t; aMisc[a + 2] = s.seed[i]; aMisc[a + 3] = 0;
        aVel[o * 3] = s.v[i * 3]; aVel[o * 3 + 1] = s.v[i * 3 + 1]; aVel[o * 3 + 2] = s.v[i * 3 + 2];
      }
      geometry.instances = n;
      geometry.touch('aPos'); geometry.touch('aColor'); geometry.touch('aMisc'); geometry.touch('aVel');
    },
    clear() { s.count = 0; geometry.instances = 0; },
    dispose() { geometry.dispose(); },
  };
}
