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
// what <Environment> makes from a sky or a panorama). It is for when the scene is built or has
// changed, not for every frame. Everything mirrors what is seen from the probe's one point: right
// for things near it, further off for things far from it.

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

/**
 * A point that looks at the scene all round and makes what it sees the surroundings of the lit
 * materials (those made with `lights`): mirrors on smooth ones, blurred on rough ones, light
 * from each side on matte ones.
 *
 * options: position ([0, 1, 0]) · size (64: the side of each of the six pictures, in pixels; the
 * canvas must be at least six of them wide and two high) · detail (64) and levels (5): how the
 * surroundings are kept (see createEnvironment) · near (0.05), far (500) · background: the colour
 * where nothing is ('#000000') · intensity (1)
 * → { position, env, capture(renderer, scene) → env, dispose() }: capture() looks now, and puts
 * the result to use; call it before drawing a picture (it draws on the screen's corner).
 */
export function reflectionProbe(lights, { position = [0, 1, 0], size = 64, detail = 64, levels = 5, near = 0.05, far = 500, background = '#000000', intensity = 1 } = {}) {
  const eye = new Camera(); eye.perspective(90, 1, near, far);
  let made = null;
  const api = {
    position, intensity, background, env: null,
    capture(renderer, scene) {
      const n = Math.max(4, Math.min(size, Math.floor(renderer.width / 6), Math.floor(renderer.height / 2))), p = api.position, bg = linear(api.background), was = lights.uniforms.uScreen.value > 0.5;
      if (!made || made.n !== n || made.of !== renderer) {
        made?.free();
        const faces = SIDES.map(() => renderer.target(n, n, { depth: true })), strip = renderer.target(6 * n, 2 * n, { format: 'rgba8', filter: 'nearest' });
        const pack = createPass(PACK, Object.fromEntries(faces.map((f, i) => ['t' + i, { value: f.texture }]))), show = createPass(SHOW, { tStrip: { value: strip.texture }, uStrip: { value: [6 * n, 2 * n] } });
        made = { n, of: renderer, faces, strip, pack, show, free() { for (const f of faces) f.dispose(); strip.dispose(); } };
      }
      lights.toScreen(false);                                  // light as it is, not as a screen shows it
      const frames = [];
      for (let f = 0; f < 6; f++) {
        const s = SIDES[f];
        eye.place(p, [p[0] + s[0], p[1] + s[1], p[2] + s[2]], s[1] ? [0, 0, 1] : [0, 1, 0]);
        renderer.setTarget(made.faces[f]); renderer.clear(bg[0], bg[1], bg[2], 1);
        renderer.render(scene, eye);
        const m = eye.world;
        frames.push({ right: [m[0], m[1], m[2]], up: [m[4], m[5], m[6]], fwd: [-m[8], -m[9], -m[10]] });
      }
      lights.toScreen(was);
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
      api.env?.texture.dispose();
      api.env = createEnvironment(look, { size: detail, levels, samples: 24 });
      useEnvironment(lights, api.env, { intensity: api.intensity });
      return api.env;
    },
    dispose() { made?.free(); made = null; api.env?.texture.dispose(); api.env = null; useEnvironment(lights, null); },
  };
  return api;
}

/**
 * `<ReflectionProbe position={ [0, 1.2, 0] } />` inside a `<Scene>`: looks at the scene from
 * there before its first picture, and again whenever `refresh` (any value: a count, a level's
 * name) changes. size, detail, levels, near, far, background as reflectionProbe(); intensity
 * may be state. onCapture(env) is told each time.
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
      stop = c.beforeRender((dt, renderer) => {
        if (!due || !renderer) return;
        due = false;
        let root = el.__glnode; while (root.parent) root = root.parent;
        const env = probe.capture(renderer, root);
        (typeof props.onCapture === 'function' ? props.onCapture : null)?.(env);
      });
      c.invalidate('the reflection probe');
    };
    onDispose(() => { stop?.(); probe?.dispose(); });
    return el;
  }, 'ReflectionProbe');
}
