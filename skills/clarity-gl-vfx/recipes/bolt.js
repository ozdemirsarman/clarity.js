// bolt.js — lightning, sparks between two points, energy beams that crackle.
//
//   const bolts = createBolts({ max: 400, color: [0.45, 0.6, 1.0] })
//   world.add(bolts.node)
//   bolts.strike([0, 3, 0], [0.2, 0, 0.1], { random, branches: 3 })   // from, to
//   frame((dt) => { bolts.update(dt); lamp.intensity = bolts.flash * 40 })
//
// makeBolt() is only the shape (a jagged path with forks, as line pieces), so you can use it for
// cracks, roots, rivers and veins too. createBolts() draws such paths as ribbons of light that
// face the eye, flash, flicker twice and are gone in a third of a second. Additive: draw it under
// a lens with bloom (createLens) and give the scene a flash of light when it strikes.

import { Geometry, Node, material } from '@clarity-js/gl';

/**
 * A jagged path from `from` to `to` with forks. random: () => 0 … 1 (pass a seeded one and the
 * same bolt comes back). jag: how far it strays, as a part of its length; detail: each step
 * doubles the pieces; branches: forks off the main path; fork: how long a fork is.
 * → Float32Array, 8 numbers a piece: a.xyz, b.xyz, width (1 on the main path), how far along (0 … 1).
 */
export function makeBolt(from, to, random = Math.random, { jag = 0.22, detail = 5, branches = 3, fork = 0.45 } = {}) {
  const out = [];
  const path = (a, b, width, levels, sway, t0, t1, forks) => {
    let pts = [a, b];
    for (let l = 0; l < levels; l++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = Math.hypot(d[0], d[1], d[2]) || 1;
        // a direction square to the piece: cross it with whichever axis it is least like
        const ax = Math.abs(d[1]) < 0.9 * len ? [0, 1, 0] : [1, 0, 0];
        let u = [d[1] * ax[2] - d[2] * ax[1], d[2] * ax[0] - d[0] * ax[2], d[0] * ax[1] - d[1] * ax[0]];
        const ul = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / ul, u[1] / ul, u[2] / ul];
        const w = [(d[1] * u[2] - d[2] * u[1]) / len, (d[2] * u[0] - d[0] * u[2]) / len, (d[0] * u[1] - d[1] * u[0]) / len];
        const ang = random() * 6.2832, off = (random() * 2 - 1) * len * sway, cu = Math.cos(ang) * off, cw = Math.sin(ang) * off;
        next.push([(p[0] + q[0]) / 2 + u[0] * cu + w[0] * cw, (p[1] + q[1]) / 2 + u[1] * cu + w[1] * cw, (p[2] + q[2]) / 2 + u[2] * cu + w[2] * cw], q);
      }
      pts = next; sway *= 0.62;
    }
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) out.push(pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], width, t0 + (t1 - t0) * (i / n));
    for (let f = 0; f < forks; f++) {
      const i = 1 + Math.floor((0.12 + random() * 0.6) * (n - 1)), p = pts[i], main = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const len = Math.hypot(main[0], main[1], main[2]) * fork * (0.5 + random() * 0.5) * (1 - i / n + 0.25);
      const m = Math.hypot(main[0], main[1], main[2]) || 1;
      const dir = [main[0] + (random() - 0.5) * 1.4 * m, main[1] + (random() - 0.5) * 0.5 * m, main[2] + (random() - 0.5) * 1.4 * m];
      const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
      const end = [p[0] + dir[0] / dl * len, p[1] + dir[1] / dl * len, p[2] + dir[2] / dl * len];
      const at = t0 + (t1 - t0) * (i / n);
      path(p, end, width * 0.5, Math.max(2, levels - 2), sway * 2.2, at, Math.min(1, at + 0.35), width > 0.6 && random() < 0.5 ? 1 : 0);
    }
  };
  path(from, to, 1, detail, jag, 0, 1, branches);
  return new Float32Array(out);
}

const VERT = /* glsl */`
in vec3 position;                 // x: −1 … 1 across the ribbon, y: 0 … 1 along it
in vec4 aA;                       // one end, and the width
in vec4 aB;                       // the other end, and how bright
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float uWidth;
out vec3 vS; out float vI;
void main() {
  vec4 a = viewMatrix * vec4(aA.xyz, 1.0), b = viewMatrix * vec4(aB.xyz, 1.0);
  vec2 d = b.xy - a.xy; float l = length(d); d = l > 1e-6 ? d / l : vec2(0.0, 1.0);
  float w = aA.w * uWidth, along = position.y * 2.0 - 1.0;
  vec4 e = mix(a, b, position.y);
  e.xy += vec2(-d.y, d.x) * position.x * w + d * along * w;        // wide enough for the glow, and past both ends so the joints close
  vS = vec3(position.x, along * (l * 0.5 + w) / w, l * 0.5 / w);
  vI = aB.w;
  gl_Position = projectionMatrix * e;
}
`;
const FRAG = /* glsl */`
in vec3 vS; in float vI; out vec4 o;
uniform vec3 uColor; uniform vec3 uCore;
void main() {
  float cap = max(abs(vS.y) - vS.z, 0.0), r2 = vS.x * vS.x + cap * cap;
  o = vec4((uCore * exp(-r2 * 60.0) + uColor * exp(-r2 * 5.0) * 0.35) * vI, 1.0);
}
`;

/**
 * max: the most line pieces on screen at once. color: the glow; core: the hot middle (both linear
 * light, far brighter than 1); width: the glow's radius in world units for a piece of width 1.
 */
export function createBolts({ max = 512, color = [3, 5, 14], core = [18, 20, 26], width = 0.03, order = 10 } = {}) {
  const aA = new Float32Array(max * 4), aB = new Float32Array(max * 4);
  const geometry = new Geometry({
    attributes: {
      position: { data: new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0]) },
      aA: { data: aA, size: 4, instanced: true, dynamic: true }, aB: { data: aB, size: 4, instanced: true, dynamic: true },
    },
    instances: 0,
  });
  const uniforms = { uColor: { value: color }, uCore: { value: core }, uWidth: { value: width } };
  const node = new Node(geometry, material({ vertex: VERT, fragment: FRAG, uniforms, blend: 'add', depthWrite: false, cull: 'none' }));
  node.order = order;
  const live = [];
  let flash = 0;

  return {
    node, geometry, uniforms,
    /** How bright the lightning is right now, 0 … about 1: drive a lamp, the lens and the sound from it. */
    get flash() { return flash; },
    get count() { return live.length; },
    /**
     * Lightning from `from` to `to`. life: seconds until it is gone; power: brightness; width: of this bolt;
     * the rest goes to makeBolt (random, jag, detail, branches, fork). Returns the pieces.
     */
    strike(from, to, { random = Math.random, life = 0.34, power = 1, width = 1, ...shape } = {}) {
      const pieces = makeBolt(from, to, random, shape);
      live.push({ pieces, age: 0, life, power, width, seed: random() * 100 });
      return pieces;
    },
    update(dt) {
      let n = 0; flash = 0;
      for (let k = live.length - 1; k >= 0; k--) {
        const b = live[k];
        b.age += dt;
        if (b.age >= b.life) { live.splice(k, 1); continue; }
        const t = b.age / b.life;
        // a first flash, then two weaker ones on the same path, the way real lightning re-strikes
        const beat = Math.exp(-t * 7) + 0.55 * Math.exp(-Math.pow((t - 0.32) * 14, 2)) + 0.35 * Math.exp(-Math.pow((t - 0.58) * 14, 2));
        const flicker = 0.8 + 0.2 * Math.sin(b.seed + b.age * 190);
        const I = b.power * beat * flicker, reach = b.age / 0.03;           // the leader runs down the path in a thirtieth of a second
        flash = Math.max(flash, I);
        for (let i = 0; i < b.pieces.length && n < max; i += 8) {
          const p = b.pieces;
          if (p[i + 7] > reach) continue;
          aA[n * 4] = p[i]; aA[n * 4 + 1] = p[i + 1]; aA[n * 4 + 2] = p[i + 2]; aA[n * 4 + 3] = p[i + 6] * b.width;
          aB[n * 4] = p[i + 3]; aB[n * 4 + 1] = p[i + 4]; aB[n * 4 + 2] = p[i + 5]; aB[n * 4 + 3] = I * (0.35 + 0.65 * p[i + 6]);
          n++;
        }
      }
      geometry.instances = n;
      geometry.touch('aA'); geometry.touch('aB');
    },
    clear() { live.length = 0; geometry.instances = 0; flash = 0; },
    dispose() { geometry.dispose(); },
  };
}
