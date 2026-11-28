// @clarity-js/gl — volumes: cloud, smoke and fire drawn by marching through a block of density.
//
//   const cloud = makeVolume([48, 32, 48], (x, y, z) => …0 to 1…)       // or cloudVolume(), or vdbVolume(grid)
//
//   <Volume data={ cloud } scale={ [8, 5, 8] } position={ [0, 6, 0] } color="#ffffff" density={ 6 } />
//   <Volume data={ flames } fire={ 3 } color="#1a1a1a" detail={ 0.5 } wind={ [0, 0.6, 0] } />
//
// The volume fills the box from 0 to 1 on each axis (scale and place it like any node). For every
// pixel the shader walks through the box, adds up what is in the way, and lights each sample by
// the scene's sun (a short walk towards it, so a cloud shades itself), its sky and its ground.
// `fire` makes dense, hot parts glow. `detail` eats into the shape with moving noise, so a still
// volume drifts. `steps` is how many samples a pixel takes: bind it to quality.use('steps').
//
// It is drawn after solid things, where its far side is in front of them: something standing
// inside a volume hides the part of it in front of itself.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { frame } from '@ozsarman/clarityjs/game-loop';
import { Geometry, Node, Texture, material } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { noise3D } from './fx.js';
import { node3d, bind, read } from './components.js';

/**
 * A volume from a function: `fn(x, y, z)` with each from 0 to 1 gives the density there, 0 to 1.
 * Give `heat` as well for fire that is hot somewhere else than where it is dense.
 * → { size, data, channels }: what <Volume data> takes.
 */
export function makeVolume(size, fn, heat = null) {
  const [nx, ny, nz] = typeof size === 'number' ? [size, size, size] : size, ch = heat ? 2 : 1;
  const data = new Uint8Array(nx * ny * nz * ch), byte = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255));
  let i = 0;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const u = (x + 0.5) / nx, v = (y + 0.5) / ny, w = (z + 0.5) / nz;
    data[i++] = byte(fn(u, v, w));
    if (heat) data[i++] = byte(heat(u, v, w));
  }
  return { size: [nx, ny, nz], data, channels: ch };
}

// value noise that needs no table: the same seed gives the same cloud everywhere
function noiseAt(seed) {
  const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(seed, 1442695041); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const f = (t) => t * t * (3 - 2 * t), l = (a, b, t) => a + (b - a) * t;
  return (x, y, z) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z), tx = f(x - x0), ty = f(y - y0), tz = f(z - z0);
    return l(l(l(h(x0, y0, z0), h(x0 + 1, y0, z0), tx), l(h(x0, y0 + 1, z0), h(x0 + 1, y0 + 1, z0), tx), ty),
             l(l(h(x0, y0, z0 + 1), h(x0 + 1, y0, z0 + 1), tx), l(h(x0, y0 + 1, z0 + 1), h(x0 + 1, y0 + 1, z0 + 1), tx), ty), tz);
  };
}
/** A cloud made here, with no file: lumps that thin out towards the edges of the box. cover: 0 (wisps) … 1 (a full bank). */
export function cloudVolume({ size = 48, seed = 1, cover = 0.5, lumps = 3 } = {}) {
  const n = noiseAt(seed | 0);
  return makeVolume(size, (x, y, z) => {
    const dx = x - 0.5, dy = (y - 0.42) * 1.5, dz = z - 0.5, edge = 1 - Math.min(1, Math.hypot(dx, dy, dz) * 2.1);
    const v = n(x * lumps, y * lumps, z * lumps) * 0.6 + n(x * lumps * 2.7, y * lumps * 2.7, z * lumps * 2.7) * 0.28 + n(x * lumps * 6.1, y * lumps * 6.1, z * lumps * 6.1) * 0.12;
    return Math.max(0, (v - (0.62 - cover * 0.36)) * 3.2) * Math.min(1, edge * 3) * (y < 0.12 ? y / 0.12 : 1);
  });
}

const CUBE = /* @__PURE__ */ (() => {
  const c = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const q = [[1, 0, 3, 2], [4, 5, 6, 7], [0, 4, 7, 3], [5, 1, 2, 6], [3, 7, 6, 2], [0, 1, 5, 4]], out = [];
  for (const [a, b, d, e] of q) for (const k of [a, b, d, a, d, e]) out.push(...c[k]);
  return out;
})();

const VERT = /* glsl */`
in vec3 position;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec3 cameraPosition; uniform vec3 uSunDir;
out vec3 vP; out float vDepth; flat out vec3 vEye; flat out vec3 vSun; flat out vec3 vSize;
void main() {
  mat4 inv = inverse(modelMatrix);
  vP = position; vEye = (inv * vec4(cameraPosition, 1.0)).xyz; vSun = normalize(mat3(inv) * uSunDir);
  vSize = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
  vec4 e = viewMatrix * modelMatrix * vec4(position, 1.0);
  vDepth = -e.z; gl_Position = projectionMatrix * e;
}`;
const FRAG = /* @__PURE__ */ (() => /* glsl */`
in vec3 vP; in float vDepth; flat in vec3 vEye; flat in vec3 vSun; flat in vec3 vSize; out vec4 o;
uniform sampler3D tDensity; uniform sampler3D tNoise;
uniform vec3 uColor;
uniform vec4 uLook;              // density, steps, steps towards the sun, 1: the second channel is heat
uniform vec4 uGlow;              // fire: how strongly it glows · where glowing starts · unused · opacity
uniform vec4 uDetail;            // how much noise eats away, its size, and how sharply
uniform vec3 uDrift;             // where the noise has drifted to
${LIGHTS}
float dense(vec3 p) {
  float d = texture(tDensity, p).r;
  if (uDetail.x > 0.0 && d > 0.0) {
    float n = texture(tNoise, p * uDetail.y + uDrift).r * 0.65 + texture(tNoise, p * uDetail.y * 2.3 - uDrift * 1.7).r * 0.35;
    d = max(0.0, d - uDetail.x * n * (1.0 - d * 0.6));
  }
  return d;
}
void main() {
  vec3 rd = normalize(vP - vEye), inv = 1.0 / rd;
  vec3 a = -vEye * inv, b = (1.0 - vEye) * inv, lo = min(a, b), hi = max(a, b);
  float t0 = max(max(max(lo.x, lo.y), lo.z), 0.0), t1 = min(min(hi.x, hi.y), hi.z);
  if (t1 <= t0) discard;
  float n = clamp(uLook.y, 4.0, float(STEPS)), dt = (t1 - t0) / n, world = length(rd * vSize) * dt;
  float sunStep = 0.5 / max(uLook.z, 1.0), sunWorld = length(vSun * vSize) * sunStep;
  vec3 p = vEye + rd * (t0 + dt * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453));
  float through = 1.0; vec3 light = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    if (float(i) >= n || through < 0.01) break;
    float d = dense(p);
    if (d > 0.004) {
      float towards = 0.0; vec3 q = p;
      for (int j = 0; j < SUN_STEPS; j++) { if (float(j) >= uLook.z) break; q += vSun * sunStep; towards += dense(q); }
      vec3 c = uColor * (uSunLight * exp(-towards * uLook.x * sunWorld) + mix(uGroundLight, uSkyLight, clamp(p.y, 0.0, 1.0)) * 0.6);
      float heat = uLook.w > 0.5 ? texture(tDensity, p).g : d, hot = smoothstep(uGlow.y, 1.0, heat);
      c += uGlow.x * hot * mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.7, 0.25), hot * hot) * (1.0 + hot);
      float took = 1.0 - exp(-d * uLook.x * world);
      light += through * took * c; through *= 1.0 - took;
    }
    p += rd * dt;
  }
  float alpha = (1.0 - through) * uGlow.w;
  if (alpha < 0.003) discard;
  o = vec4(finish(light / max(1.0 - through, 1e-4), vDepth), alpha);
}
`)();

/**
 * The material a volume is drawn with. data: { size, data, channels } (makeVolume, cloudVolume, vdbVolume).
 * color: what the smoke or cloud is made of; density: how thick; steps: samples a pixel takes (≤ 96);
 * sunSteps: samples towards the sun (0: it does not shade itself); fire: how strongly hot parts glow,
 * from `fireFrom` (0…1) up; detail: how much moving noise eats into the shape, at `detailScale`;
 * opacity: fade the whole of it. Change them later with .set({ … }).
 */
export function volumeMaterial(lights, params = {}) {
  const p = { data: null, color: '#ffffff', density: 4, steps: 48, sunSteps: 5, fire: 0, fireFrom: 0.25, detail: 0, detailScale: 2, opacity: 1, ...params };
  const u = {
    ...lights.uniforms, tDensity: { value: null }, tNoise: { value: null },
    uColor: { value: [1, 1, 1] }, uLook: { value: [4, 48, 5, 0] }, uGlow: { value: [0, 0.25, 0, 1] }, uDetail: { value: [0, 2, 0, 0] }, uDrift: { value: [0, 0, 0] },
  };
  const mat = material({ vertex: VERT, fragment: FRAG, uniforms: u, defines: { STEPS: 96, SUN_STEPS: 8 }, blend: 'alpha', depthWrite: false, cull: 'front' });
  let tex = null, noise = null, shown = null;
  mat.set = (next) => {
    Object.assign(p, next);
    if (p.data !== shown) {
      tex?.dispose(); shown = p.data; tex = null;
      if (shown) { const [w, h, d] = shown.size; tex = new Texture({ width: w, height: h, depth: d, data: shown.data, format: shown.channels === 2 ? 'rg8' : 'r8', filter: 'linear', wrap: 'clamp' }); }
      u.tDensity.value = tex;
    }
    if (!noise) { noise = new Texture({ width: 32, depth: 32, data: noise3D(32, 7), format: 'r8', filter: 'linear', wrap: 'repeat' }); u.tNoise.value = noise; }
    u.uColor.value = linear(p.color);
    u.uLook.value = [Number(p.density), Number(p.steps), Math.min(8, Number(p.sunSteps)), shown && shown.channels === 2 ? 1 : 0];
    u.uGlow.value = [Number(p.fire), Number(p.fireFrom), 0, Number(p.opacity)];
    u.uDetail.value = [Number(p.detail), Number(p.detailScale), 0, 0];
    return mat;
  };
  /** Move the noise that eats into the shape: call with how far it has drifted. */
  mat.drift = (x, y, z) => { u.uDrift.value[0] = x; u.uDrift.value[1] = y; u.uDrift.value[2] = z; };
  mat.dispose = () => { tex?.dispose(); noise?.dispose(); tex = noise = null; };
  return mat.set({});
}

const PROPS = ['data', 'color', 'density', 'steps', 'sunSteps', 'fire', 'fireFrom', 'detail', 'detailScale', 'opacity'];
/**
 * <Volume data={ cloud } scale={ [8, 5, 8] } position={ [-4, 5, -4] } density={ 6 } steps={ quality.use("steps") } />
 *
 * The volume fills a box from 0 to 1, so `position` is its near bottom corner and `scale` its size.
 * data, color, density, steps, sunSteps, fire, fireFrom, detail, detailScale, opacity: all may be state.
 * wind={ [x, y, z] }: the detail noise drifts that way each second (the scene then draws every frame).
 * Everything a <Group> takes works here too.
 */
export function Volume(props = {}) {
  return _component(() => {
    const mesh = new Node(new Geometry({ attributes: { position: { data: new Float32Array(CUBE) } } }), null);
    mesh.order = 2; mesh.pickable = false;
    const el = node3d('volume', mesh, props);
    const params = {};
    let mat = null, stop = null;
    for (const k of PROPS) if (props[k] !== undefined) bind(el, props[k], (v) => { params[k] = k === 'steps' && v <= 4 ? v * 48 : v; mat?.set({ [k]: params[k] }); });
    el.__glonAttach = (ctx) => {
      if (mat) return;
      mat = mesh.material = volumeMaterial(ctx.lights, params);
      const drift = [0, 0, 0];
      if (props.wind !== undefined) stop = frame((dt) => { const w = read(props.wind) || [0, 0, 0]; drift[0] += w[0] * dt; drift[1] += w[1] * dt; drift[2] += w[2] * dt; mat.drift(drift[0], drift[1], drift[2]); ctx.invalidate(); });
    };
    onDispose(() => { stop?.(); mat?.dispose(); mesh.geometry.dispose(); });
    return el;
  }, 'Volume');
}
