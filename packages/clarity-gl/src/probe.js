// @clarity-js/gl — a scene that mirrors itself: a reflection probe looks at the scene from one
// point, all round, and makes what it sees the surroundings of the lit materials.
//
//   <Scene>
//     <ReflectionProbe position={ [0, 1.2, 0] } refresh={ level } />      looked at once, and again when `refresh` changes
//     <Mesh geometry="sphere" metalness={ 1 } roughness={ 0.1 } />          it mirrors the room it is in
//   </Scene>
//
//   const probe = reflectionProbe(lights, { position: [0, 1.2, 0] })       by hand
//   probe.capture(renderer, scene)                                         before a picture; again when the scene has changed
//
// Looking is six small pictures of the lit scene and a moment of arithmetic (the copies that
// grow blurrier, for rough surfaces, and how much light arrives from each side, for matte ones:
// what <Environment> makes from a sky or a panorama). capture() does that arithmetic in the page,
// from the pictures read back: exact, and for when the scene is built or has changed, not for
// every frame. Everything mirrors what is seen from the probe's one point: right for things near
// it, further off for things far from it.
//
//     <ReflectionProbe position={ [0, 1.2, 0] } live />                    looked at again every frame
//   probe.update(renderer, scene)                                          by hand, each frame
//
// A probe that is `live` does the same arithmetic on the GPU, where the pictures are: nothing is
// read back, so it can look again every frame, and a car's paint mirrors the street it drives
// down. What it costs is the scene drawn six more times, small (`size`: 64 pixels a side), and a
// handful of small passes. `every={ 3 }` looks every third frame. On a GPU that cannot draw into
// floats it falls back to capture().
//
//     <ReflectionProbe position={ [-4, 1.2, 0] } />  <ReflectionProbe position={ [4, 1.2, 0] } />
//
// Several probes on the same lights: each thing mirrors the one nearest to it (to the middle of its
// shape, where it stands now), so a hall and the room beside it each mirror their own walls. A
// thing that goes from one to the next changes its surroundings halfway between them. The probes
// of one scene are all of one kind: looked at when asked, or all `live`.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Camera, Node } from './gl.js';
import { createPass } from './fx.js';
import { linear } from './lit.js';
import { createEnvironment, useEnvironment } from './env.js';
import { readPixels } from './capture.js';
import { element, bind, read } from './components.js';

const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// The six pictures side by side, written as bytes a page can read back: light can be far
// brighter than a byte holds, so the lower row keeps each pixel's colour divided by a power of
// two, and the upper row which power (−16 … 16).
const PACK = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D t0; uniform sampler2D t1; uniform sampler2D t2; uniform sampler2D t3; uniform sampler2D t4; uniform sampler2D t5;
void main() {
  vec2 at = vUv * vec2(6.0, 2.0), uv = fract(at);
  float f = floor(at.x);
  vec3 c = f < 0.5 ? textureLod(t0, uv, 0.0).rgb : f < 1.5 ? textureLod(t1, uv, 0.0).rgb : f < 2.5 ? textureLod(t2, uv, 0.0).rgb : f < 3.5 ? textureLod(t3, uv, 0.0).rgb : f < 4.5 ? textureLod(t4, uv, 0.0).rgb : textureLod(t5, uv, 0.0).rgb;
  float e = clamp(ceil(log2(max(max(c.r, max(c.g, c.b)), 0.0000152588))), -16.0, 16.0);
  o = at.y < 1.0 ? vec4(clamp(c / exp2(e), 0.0, 1.0), 1.0) : vec4(vec3((e + 16.0) / 32.0), 1.0);
}`;
// that strip, pixel for pixel, in the bottom left corner of the screen (where it can be read)
const SHOW = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tStrip; uniform vec2 uStrip;
void main() { vec2 uv = gl_FragCoord.xy / uStrip; o = uv.x < 1.0 && uv.y < 1.0 ? vec4(textureLod(tStrip, uv, 0.0).rgb, 1.0) : vec4(0.0, 0.0, 0.0, 1.0); }`;

// ── the same on the GPU ──
const PI = Math.PI;
const DIR = /* glsl */`
vec3 dirOf(vec2 uv) { float t = uv.y * 3.14159265, p = (uv.x - 0.5) * 6.2831853, st = sin(t); return vec3(st * cos(p), cos(t), st * sin(p)); }`;
// the six pictures → one picture of all round, as an environment keeps it: each cell the mean of sixteen looks, none brighter than `uClamp`
const ROUND = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D t0; uniform sampler2D t1; uniform sampler2D t2; uniform sampler2D t3; uniform sampler2D t4; uniform sampler2D t5;
uniform vec3 uRight[6]; uniform vec3 uUp[6]; uniform vec2 uSize; uniform float uClamp;
${DIR}
vec3 look(vec3 d) {
  vec3 a = abs(d);
  int f = a.x >= a.y && a.x >= a.z ? (d.x > 0.0 ? 0 : 1) : a.y >= a.z ? (d.y > 0.0 ? 2 : 3) : (d.z > 0.0 ? 4 : 5);
  vec2 uv = vec2(dot(d, uRight[f]), dot(d, uUp[f])) / max(a.x, max(a.y, a.z)) * 0.5 + 0.5;
  vec3 c = f == 0 ? textureLod(t0, uv, 0.0).rgb : f == 1 ? textureLod(t1, uv, 0.0).rgb : f == 2 ? textureLod(t2, uv, 0.0).rgb : f == 3 ? textureLod(t3, uv, 0.0).rgb : f == 4 ? textureLod(t4, uv, 0.0).rgb : textureLod(t5, uv, 0.0).rgb;
  return min(c, vec3(uClamp));
}
void main() {
  vec3 sum = vec3(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += look(dirOf(vUv + (vec2(float(x), float(y)) - 1.5) / (4.0 * uSize)));
  o = vec4(sum / 16.0, 1.0);
}`;
// a blurrier copy of the one before: where a surface this rough looks, round its mirror direction (the looks are worked out in the page, the same set for every cell)
const BLUR = (samples) => /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tSrc; uniform vec3 uSet[${samples}]; uniform vec2 uSize;
${DIR}
vec3 look(vec3 d) { return textureLod(tSrc, vec2(atan(d.z, d.x) * 0.15915494 + 0.5, clamp(acos(clamp(d.y, -1.0, 1.0)) * 0.31830989, 0.5 / uSize.y, 1.0 - 0.5 / uSize.y)), 0.0).rgb; }
void main() {
  vec3 n = dirOf(vUv), t = normalize(abs(n.y) < 0.999 ? vec3(n.z, 0.0, -n.x) : vec3(0.0, -n.z, n.y)), b = cross(n, t), sum = vec3(0.0);
  float w = 0.0;
  for (int i = 0; i < ${samples}; i++) {
    vec3 s = uSet[i], h = t * s.x + b * s.y + n * s.z, l = 2.0 * dot(n, h) * h - n;
    float nl = dot(n, l);
    if (nl > 0.0) { sum += look(l) * nl; w += nl; }
  }
  o = vec4(sum / max(w, 1e-6), 1.0);
}`;
// how much light arrives from each side: nine numbers, a pixel each, every cell of the sharp picture added up for each
const NINE = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tSrc; uniform vec2 uSize;
${DIR}
void main() {
  int k = int(vUv.x * 9.0), W = int(uSize.x + 0.5), H = int(uSize.y + 0.5);
  vec3 sum = vec3(0.0);
  float solid = 0.0;
  for (int y = 0; y < H; y++) {
    float dw = sin((float(y) + 0.5) / uSize.y * 3.14159265) * (3.14159265 / uSize.y) * (6.2831853 / uSize.x);
    for (int x = 0; x < W; x++) {
      vec2 uv = (vec2(float(x), float(y)) + 0.5) / uSize;
      vec3 d = dirOf(uv);
      float basis = k == 0 ? 0.282095 : k == 1 ? 0.488603 * d.y : k == 2 ? 0.488603 * d.z : k == 3 ? 0.488603 * d.x : k == 4 ? 1.092548 * d.x * d.y : k == 5 ? 1.092548 * d.y * d.z : k == 6 ? 0.315392 * (3.0 * d.z * d.z - 1.0) : k == 7 ? 1.092548 * d.x * d.z : 0.546274 * (d.x * d.x - d.y * d.y);
      sum += textureLod(tSrc, uv, 0.0).rgb * (basis * dw);
      solid += dw;
    }
  }
  // each band weakened by how a matte surface gathers light, and the constants of the basis folded in (as createEnvironment does)
  float gather = k == 0 ? 0.886227 : k < 4 ? 1.023328 : k == 6 ? 0.247708 : k == 8 ? 0.429043 : 0.858086;
  o = vec4(sum * (gather * 12.5663706 / solid), 1.0);
}`;

/**
 * A point that looks at the scene all round and makes what it sees the surroundings of the lit
 * materials (those made with `lights`): mirrors on smooth ones, blurred on rough ones, light
 * from each side on matte ones.
 *
 * options: position ([0, 1, 0]) · size (64: the side of each of the six pictures, in pixels; the
 * canvas must be at least six of them wide and two high) · detail (64) and levels (5): how the
 * surroundings are kept (see createEnvironment) · near (0.05), far (500) · background: the colour
 * where nothing is ('#000000') · intensity (1)
 * → { position, env, capture(renderer, scene) → env, update(renderer, scene) → env, dispose() }: capture()
 * looks now, and puts the result to use; call it before drawing a picture (it draws on the screen's
 * corner). update() does the same on the GPU, with nothing read back: for every frame. (Its env has no
 * at() or arriving(): the numbers stay on the GPU.)
 */
// The surroundings of the lit materials are three boxes the lights hand to every one of them. With several probes
// those boxes answer for each mesh in turn (a box with peek() is asked at every draw): the probe nearest to the mesh
// the renderer is drawing. With one probe, or none, they are plain boxes again.
function serve(lights) {
  const reg = lights._probes, u = lights.uniforms;
  if (!u.tEnv) return;
  const list = [...reg.set].filter((p) => p.env && !!p.env.live === !!lights._envLive);
  if (list.length < 2) { delete u.tEnv.peek; delete u.uEnvSH.peek; delete u.uEnv.peek; return; }
  const four = [0, 0, 0, 0];
  const nearest = () => {
    const mesh = reg.renderer?.drawing;
    if (!mesh) return list[0];
    const m = mesh.world, c = mesh.geometry?.bounds?.center;
    const x = c ? m[0] * c[0] + m[4] * c[1] + m[8] * c[2] + m[12] : m[12], y = c ? m[1] * c[0] + m[5] * c[1] + m[9] * c[2] + m[13] : m[13], z = c ? m[2] * c[0] + m[6] * c[1] + m[10] * c[2] + m[14] : m[14];
    let best = list[0], least = Infinity;
    for (const p of list) { const q = p.position, d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < least) { least = d; best = p; } }
    return best;
  };
  u.tEnv.peek = () => nearest().env.texture;
  u.uEnvSH.peek = () => nearest().env.sh ?? u.uEnvSH.value;
  u.uEnv.peek = () => { const p = nearest(); four[0] = Number(p.intensity); four[1] = p.env.levels; four[2] = u.uEnv.value[2]; four[3] = p.env.rows; return four; };
}

export function reflectionProbe(lights, { position = [0, 1, 0], size = 64, detail = 64, levels = 5, near = 0.05, far = 500, background = '#000000', intensity = 1 } = {}) {
  const eye = new Camera(); eye.perspective(90, 1, near, far);
  let made = null, live = null;
  const reg = lights._probes ??= { set: new Set(), renderer: null };
  // what it saw is the surroundings now: of everything, or with other probes about, of what is nearest to it
  const given = (renderer) => { reg.renderer = renderer; reg.set.add(api); useEnvironment(lights, api.env, { intensity: api.intensity }); serve(lights); };
  // the six pictures of the scene, light as it is: into `faces`; → how each picture lies (its right and its up)
  const six = (renderer, scene, faces) => {
    const p = api.position, bg = linear(api.background), was = lights.uniforms.uScreen.value > 0.5, frames = [];
    lights.toScreen(false);                                    // light as it is, not as a screen shows it
    for (let f = 0; f < 6; f++) {
      const s = SIDES[f];
      eye.place(p, [p[0] + s[0], p[1] + s[1], p[2] + s[2]], s[1] ? [0, 0, 1] : [0, 1, 0]);
      renderer.setTarget(faces[f]); renderer.clear(bg[0], bg[1], bg[2], 1);
      renderer.render(scene, eye);
      const m = eye.world;
      frames.push({ right: [m[0], m[1], m[2]], up: [m[4], m[5], m[6]], fwd: [-m[8], -m[9], -m[10]] });
    }
    lights.toScreen(was);
    return frames;
  };
  const api = {
    position, intensity, background, env: null,
    /** Look now, on the GPU: for every frame. The canvas is not drawn on, and nothing is read back. */
    update(renderer, scene) {
      if (renderer.floatTargets === false) return api.capture(renderer, scene);      // nowhere to keep light brighter than white: the slow way
      const W = Math.max(8, detail & ~1), H = W >> 1, n = Math.max(4, size), samples = 24;
      if (!live || live.of !== renderer) {
        live?.free();
        const faces = SIDES.map(() => renderer.target(n, n, { depth: true })), rows = Array.from({ length: levels }, () => renderer.target(W, H, { wrap: 'repeat' }));
        const nine = renderer.target(9, 1, { filter: 'nearest' }), atlas = renderer.target(W, H * (levels + 1), { wrap: 'repeat' });
        const round = createPass(ROUND, { ...Object.fromEntries(faces.map((f, i) => ['t' + i, { value: f.texture }])), uRight: { value: new Float32Array(18) }, uUp: { value: new Float32Array(18) }, uSize: { value: [W, H] }, uClamp: { value: 60 } });
        // where a surface of each roughness looks, round its mirror direction: the same looks createEnvironment() takes
        const blurs = [];
        for (let l = 1; l < levels; l++) {
          const rough = l / (levels - 1), a = rough * rough, a2 = a * a, set = new Float32Array(samples * 3);
          for (let i = 0; i < samples; i++) {
            let bits = i; bits = ((bits << 16) | (bits >>> 16)) >>> 0; bits = (((bits & 0x55555555) << 1) | ((bits & 0xaaaaaaaa) >>> 1)) >>> 0; bits = (((bits & 0x33333333) << 2) | ((bits & 0xcccccccc) >>> 2)) >>> 0; bits = (((bits & 0x0f0f0f0f) << 4) | ((bits & 0xf0f0f0f0) >>> 4)) >>> 0; bits = (((bits & 0x00ff00ff) << 8) | ((bits & 0xff00ff00) >>> 8)) >>> 0;
            const u2 = bits * 2.3283064365386963e-10, phi = 2 * PI * (i + 0.5) / samples, ct = Math.sqrt((1 - u2) / (1 + (a2 - 1) * u2)), st = Math.sqrt(1 - ct * ct);
            set[i * 3] = Math.cos(phi) * st; set[i * 3 + 1] = Math.sin(phi) * st; set[i * 3 + 2] = ct;
          }
          blurs.push(createPass(BLUR(samples), { tSrc: { value: rows[l - 1].texture }, uSet: { value: set }, uSize: { value: [W, H] } }));
        }
        const sums = createPass(NINE, { tSrc: { value: rows[0].texture }, uSize: { value: [W, H] } });
        const copy = createPass('in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = textureLod(tColor, vUv, 0.0); }', { tColor: { value: null } });
        live = { of: renderer, faces, rows, nine, atlas, round, blurs, sums, copy, env: { texture: atlas.texture, sh: null, levels, rows: H, width: W, live: true, dispose() {} }, free() { for (const t of [...faces, ...rows, nine, atlas]) t.dispose(); } };
      }
      const frames = six(renderer, scene, live.faces), u = live.round.uniforms;
      for (let f = 0; f < 6; f++) { u.uRight.value.set(frames[f].right, f * 3); u.uUp.value.set(frames[f].up, f * 3); }
      live.round.render(renderer, live.rows[0]);
      for (let l = 1; l < levels; l++) live.blurs[l - 1].render(renderer, live.rows[l]);
      live.sums.render(renderer, live.nine);
      // one picture of it all: the rows, sharp to blurred, one under the other, and the nine numbers in a band of their own after them
      for (let l = 0; l <= levels; l++) {
        live.copy.uniforms.tColor.value = l < levels ? live.rows[l].texture : live.nine.texture;
        live.copy.render(renderer, live.atlas, [0, l * H, l < levels ? W : 9, H]);
      }
      if (api.env && api.env !== live.env) api.env.texture.dispose();
      api.env = live.env;
      given(renderer);
      return api.env;
    },
    capture(renderer, scene) {
      const n = Math.max(4, Math.min(size, Math.floor(renderer.width / 6), Math.floor(renderer.height / 2)));
      if (!made || made.n !== n || made.of !== renderer) {
        made?.free();
        const faces = SIDES.map(() => renderer.target(n, n, { depth: true })), strip = renderer.target(6 * n, 2 * n, { format: 'rgba8', filter: 'nearest' });
        const pack = createPass(PACK, Object.fromEntries(faces.map((f, i) => ['t' + i, { value: f.texture }]))), show = createPass(SHOW, { tStrip: { value: strip.texture }, uStrip: { value: [6 * n, 2 * n] } });
        made = { n, of: renderer, faces, strip, pack, show, free() { for (const f of faces) f.dispose(); strip.dispose(); } };
      }
      const frames = six(renderer, scene, made.faces);
      made.pack.render(renderer, made.strip);
      made.show.render(renderer, null);
      const shot = readPixels(renderer), W = shot.width, H = shot.height, px = shot.data;
      // what comes from a direction: the picture that looks that way, at the pixel the direction passes through
      const out = [0, 0, 0];
      const look = (x, y, z) => {
        const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), f = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : (z > 0 ? 4 : 5), b = frames[f];
        const k = x * b.fwd[0] + y * b.fwd[1] + z * b.fwd[2], s = (x * b.right[0] + y * b.right[1] + z * b.right[2]) / k, t = (x * b.up[0] + y * b.up[1] + z * b.up[2]) / k;
        const i = Math.min(n - 1, Math.max(0, Math.floor((s * 0.5 + 0.5) * n))), j = Math.min(n - 1, Math.max(0, Math.floor((t * 0.5 + 0.5) * n)));
        const at = ((H - 1 - j) * W + f * n + i) * 4, e = Math.pow(2, Math.round(px[((H - 1 - j - n) * W + f * n + i) * 4] / 255 * 32 - 16)) / 255;
        out[0] = px[at] * e; out[1] = px[at + 1] * e; out[2] = px[at + 2] * e;
        return out;
      };
      if (api.env && !api.env.live) api.env.texture.dispose();
      api.env = createEnvironment(look, { size: detail, levels, samples: 24 });
      given(renderer);
      return api.env;
    },
    dispose() {
      made?.free(); made = null; if (api.env && !api.env.live) api.env.texture.dispose(); live?.free(); live = null; api.env = null;
      reg.set.delete(api);
      // another probe's surroundings stay; with none left there are none
      const other = [...reg.set].find((p) => p.env);
      if (other) useEnvironment(lights, other.env, { intensity: other.intensity }); else useEnvironment(lights, null);
      serve(lights);
    },
  };
  return api;
}

/**
 * `<ReflectionProbe position={ [0, 1.2, 0] } />` inside a `<Scene>`: looks at the scene from
 * there before its first picture, and again whenever `refresh` (any value: a count, a level's
 * name) changes. size, detail, levels, near, far, background as reflectionProbe(); intensity
 * may be state. onCapture(env) is told each time.
 * live: it looks again before every picture, on the GPU (probe.update()); every={ 3 }: before every
 * third. A scene that draws only when something changes (frameloop="demand") looks again when it draws.
 */
export function ReflectionProbe(props = {}) {
  return _component(() => {
    const el = element('probe', new Node());
    let probe = null, ctx = null, stop = null, due = true;
    bind(el, props.refresh, () => { due = true; ctx?.invalidate('the reflection probe'); });
    bind(el, props.intensity, (v) => { if (probe && v !== undefined) { probe.intensity = Number(v); if (probe.env) useEnvironment(ctx.lights, probe.env, { intensity: probe.intensity }); ctx.invalidate('the reflection probe'); } });
    bind(el, props.position, (v) => { if (probe && v) { probe.position = v; due = true; ctx.invalidate('the reflection probe'); } });
    el.__glonAttach = (c) => {
      if (probe) return;
      ctx = c;
      probe = reflectionProbe(c.lights, { position: read(props.position) ?? [0, 1, 0], size: read(props.size) ?? 64, detail: read(props.detail) ?? 64, levels: read(props.levels) ?? 5, near: read(props.near) ?? 0.05, far: read(props.far) ?? 500, background: read(props.background) ?? '#000000', intensity: Number(read(props.intensity) ?? 1) });
      let count = 0;
      stop = c.beforeRender((dt, renderer) => {
        if (!renderer) return;
        const live = !!read(props.live), every = Math.max(1, Number(read(props.every)) || 1);
        if (!due && !(live && count++ % every === 0)) return;
        due = false;
        let root = el.__glnode; while (root.parent) root = root.parent;
        const env = live ? probe.update(renderer, root) : probe.capture(renderer, root);
        (typeof props.onCapture === 'function' ? props.onCapture : null)?.(env);
      });
      c.invalidate('the reflection probe');
    };
    onDispose(() => { stop?.(); probe?.dispose(); });
    return el;
  }, 'ReflectionProbe');
}
