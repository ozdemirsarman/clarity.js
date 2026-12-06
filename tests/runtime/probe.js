/**
 * A moving picture as a texture (packages/clarity-gl/src/video.js) and a scene that mirrors
 * itself (probe.js): the side that needs no GPU. A video here is a thing that says when it has
 * a new frame; a renderer one that draws nothing and hands back, as the bytes of its screen,
 * the six pictures a probe asks for, written the way the probe's shader writes them. What is
 * tested is that the probe reads them back as the light they stand for, from the right side.
 * On a real GPU: tests/e2e/surface2-bench.js.
 */

import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';
import { translate } from '../../packages/clarity-gl/src/wgsl.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const close = (a, b, by) => Array.from(a).every((v, i) => Math.abs(v - b[i]) <= by);

t('VT1: videoTexture(): it takes the video\'s size when the video knows it, is sent again for every frame the video shows and not otherwise, and lets go when disposed', async () => {
  const { G } = await glForTests();
  const waiting = [];
  const video = { videoWidth: 0, videoHeight: 0, readyState: 0, paused: false, ended: false, cancelled: 0, requestVideoFrameCallback(fn) { waiting.push(fn); return waiting.length; }, cancelVideoFrameCallback() { this.cancelled++; } };
  const shows = () => { const fn = waiting.shift(); fn && fn(); };                 // the video shows a frame
  let told = 0;
  const tex = G.videoTexture(video, { onFrame: () => told++ });
  assertEqual(`${tex.width}x${tex.height} ${tex.format} ${tex.ready} ${waiting.length}`, '2x2 srgb8 false 1', 'before the video knows its size: a small dark picture, and it waits to be told of a frame');
  const v0 = tex.version;
  shows(); assertEqual(`${tex.version - v0} ${told} ${tex.ready}`, '0 0 false', 'a frame with nothing in it yet changes nothing');
  video.videoWidth = 320; video.videoHeight = 180; video.readyState = 4;
  let gone = 0; tex._gpu = { dispose() { gone++; } };
  shows();
  assert(tex.width === 320 && tex.height === 180 && tex.data === video && tex.ready && gone === 1 && tex._gpu === null, 'the first real frame: the video\'s size, the video itself as its picture, and the small one is off the GPU');
  assertEqual(`${tex.version - v0} ${told}`, '1 1', 'sent, and told');
  shows(); shows();
  assertEqual(`${tex.version - v0} ${told} ${waiting.length}`, '3 3 1', 'once for every frame shown; and nothing in between');
  tex.dispose(); shows();
  assertEqual(`${tex.version - v0} ${told} ${video.cancelled}`, '3 3 1', 'disposed: it no longer follows the video');
  // a browser that does not tell of frames: looked at once a screen frame while the video plays
  const raf = globalThis.requestAnimationFrame, caf = globalThis.cancelAnimationFrame, ticks = [];
  globalThis.requestAnimationFrame = (fn) => { ticks.push(fn); return ticks.length; }; globalThis.cancelAnimationFrame = () => {};
  try {
    const old = { videoWidth: 64, videoHeight: 64, readyState: 4, paused: true, ended: false };
    const t2 = G.videoTexture(old), w0 = t2.version;
    ticks.shift()(); assertEqual(t2.version, w0, 'paused: not sent again');
    old.paused = false; ticks.shift()(); assertEqual(t2.version, w0 + 1, 'playing: sent');
    t2.dispose();
  } finally { globalThis.requestAnimationFrame = raf; globalThis.cancelAnimationFrame = caf; }
});

t('RP1: reflectionProbe(): six pictures of the scene from where it stands, read back as the light they hold (far brighter than a byte), each from the side it looked at; the result becomes the surroundings of the lit materials', async () => {
  const { G } = await glForTests(), { reflectionProbe, createLights, Node } = G;
  const lights = createLights(), scene = new Node();
  // the world this fake renderer "draws": red light of 40 from +x, green of 2 from above, blue of 0.25 from −z, a dim grey elsewhere
  const world = (d) => (d[0] > 0.8 ? [40, 0, 0] : d[1] > 0.8 ? [0, 2, 0] : d[2] < -0.8 ? [0, 0, 0.25] : [0.05, 0.05, 0.05]);
  const W = 400, H = 200, looks = [], passes = [];
  let screenWhile = null;
  const r = {
    width: W, height: H, gl: null,
    target: (w, h, o = {}) => ({ width: w, height: h, options: o, texture: {}, dispose() { this.gone = true; } }),
    setTarget() {}, clear() {}, flush() {},
    render(s, camera) { const m = camera.world; looks.push({ at: [...camera.position], fov: camera.fov, right: [m[0], m[1], m[2]], up: [m[4], m[5], m[6]], fwd: [-m[8], -m[9], -m[10]] }); screenWhile = lights.uniforms.uScreen.value; },
    draw(geo, mat) { passes.push(mat); },
    // the screen: the strip the probe's two passes would have drawn, in its bottom left corner
    pixels() {
      const data = new Uint8Array(W * H * 4), n = 32;
      for (let f = 0; f < 6; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const b = looks[f], s = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1, d = [0, 1, 2].map((k) => b.fwd[k] + b.right[k] * s + b.up[k] * v), l = Math.hypot(...d), c = world(d.map((x) => x / l));
        const e = Math.min(16, Math.max(-16, Math.ceil(Math.log2(Math.max(c[0], c[1], c[2], 0.0000152588))))), low = ((H - 1 - j) * W + f * n + i) * 4, high = ((H - 1 - j - n) * W + f * n + i) * 4;
        for (let k = 0; k < 3; k++) { data[low + k] = Math.round(Math.min(1, c[k] / 2 ** e) * 255); data[high + k] = Math.round((e + 16) / 32 * 255); }
        data[low + 3] = data[high + 3] = 255;
      }
      return { width: W, height: H, data };
    },
  };
  lights.toScreen(true);
  const probe = reflectionProbe(lights, { position: [1, 2, 3], size: 32, detail: 32, levels: 3 });
  const env = probe.capture(r, scene);
  assertEqual(looks.length, 6, 'six pictures');
  assert(looks.every((l) => l.fov === 90 && close(l.at, [1, 2, 3], 1e-9)), 'each a quarter turn wide, from where the probe stands');
  assertEqual(JSON.stringify(looks.map((l) => l.fwd.map(Math.round))), '[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]', 'along +x, −x, +y, −y, +z, −z');
  assert(screenWhile === 0 && lights.uniforms.uScreen.value === 1, 'drawn as light, not as a screen shows it; and the lights are left as they were');
  assertEqual(passes.length, 2, 'the six are written side by side as bytes, and that strip put on the screen to be read');
  for (const m of passes) assert(translate({ vertex: m.vertex, fragment: m.fragment, defines: m.defines }).fragment.length > 100, 'both shaders go through the WebGPU translator');
  // read back as the light it was: brighter than a byte, dimmer than a hundredth, from the right sides
  assert(close(env.at(1, 0, 0, 0), [40, 0, 0], 0.4) && close(env.at(0, 1, 0, 0), [0, 2, 0], 0.02) && close(env.at(0, 0, -1, 0), [0, 0, 0.25], 0.003) && close(env.at(-1, 0, 0, 0), [0.05, 0.05, 0.05], 0.001), 'from +x red of 40, from above green of 2, from −z blue of a quarter, elsewhere the dim grey: ' + JSON.stringify([env.at(1, 0, 0, 0), env.at(0, 1, 0, 0), env.at(0, 0, -1, 0), env.at(-1, 0, 0, 0)].map((c) => Array.from(c).map((v) => +v.toFixed(3)))));
  assert(env.at(0, 0, 1, 0)[2] < 0.06 && env.at(0, -1, 0, 0)[1] < 0.06, 'and not from the opposite sides');
  const lit = env.arriving(1, 0, 0), away = env.arriving(-1, 0, 0);
  assert(lit[0] > away[0] * 3 && lit[0] > 1, 'a matte surface facing +x gets the red; one facing away far less: ' + [lit[0], away[0]]);
  assert(lights.uniforms.tEnv.value === env.texture && lights.uniforms.uEnv.value[0] === 1 && probe.env === env, 'it is the surroundings of the lit materials now');
  // again: the old one is let go; disposed: the surroundings are taken away
  let gone = 0; const old = env.texture.dispose.bind(env.texture); env.texture.dispose = () => { gone++; old(); };
  const again = probe.capture(r, scene);
  assert(again !== env && gone === 1 && lights.uniforms.tEnv.value === again.texture, 'looked again: a new picture of the surroundings, the old one let go');
  probe.dispose();
  assert(lights.uniforms.uEnv.value[0] === 0 && probe.env === null, 'disposed: no surroundings');
  // several probes: each thing mirrors the one nearest to the middle of its shape, asked for at every draw
  const U = lights.uniforms, value = (box) => (box.peek ? box.peek() : box.value);
  const west = reflectionProbe(lights, { position: [-4, 0, 0], size: 32, detail: 32, levels: 3 }), east = reflectionProbe(lights, { position: [4, 0, 0], size: 32, detail: 32, levels: 3, intensity: 0.5 });
  looks.length = 0; const w = west.capture(r, scene);
  assert(!U.tEnv.peek && U.tEnv.value === w.texture, 'one probe: the boxes are plain, as before');
  looks.length = 0; const e = east.capture(r, scene);
  assert(typeof U.tEnv.peek === 'function' && typeof U.uEnv.peek === 'function' && typeof U.uEnvSH.peek === 'function', 'two: the boxes answer for each mesh');
  const mesh = (x, center) => ({ world: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]), geometry: center ? { bounds: { center, radius: 1 } } : {} });
  r.drawing = mesh(-3); assert(value(U.tEnv) === w.texture && value(U.uEnv)[0] === 1 && value(U.uEnvSH) === w.sh, 'a thing in the west mirrors the west');
  r.drawing = mesh(1); assert(value(U.tEnv) === e.texture && value(U.uEnv)[0] === 0.5 && value(U.uEnvSH) === e.sh, 'a thing in the east the east, as strongly as that probe says');
  r.drawing = mesh(1, [-3, 0, 0]); assert(value(U.tEnv) === w.texture, 'where it is counts as the middle of its shape, not where its node stands');
  r.drawing = mesh(-0.1); east.position = [-0.2, 0, 0]; assert(value(U.tEnv) === e.texture, 'a probe that was moved is nearer now');
  r.drawing = null; assert(value(U.tEnv) === w.texture, 'a pass that draws no mesh gets the first');
  east.dispose();
  assert(!U.tEnv.peek && U.tEnv.value === w.texture && U.uEnv.value[0] === 1, 'one left: plain boxes again, and its surroundings stay');
  west.dispose();
  assert(U.uEnv.value[0] === 0, 'none left: no surroundings');
});
