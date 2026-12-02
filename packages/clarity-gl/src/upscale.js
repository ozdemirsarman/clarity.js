// @clarity-js/gl — upscaling: draw the scene small, show it large and sharp.
//
//   import { Scene, upscaler, createQuality } from '@clarity-js/gl'
//
//   <Scene upscale={ upscaler() } quality={ quality }>            // the dial's `scale` is how small the scene is drawn
//   <Scene upscale={ upscaler({ mode: "temporal", scale: 0.5 }) }>
//
// The scene is drawn into a picture `scale` times the size of the canvas, and enlarged to fill it:
//
//   'spatial'   one frame at a time: a bicubic enlargement that follows edges (so slanted lines
//               do not come out as stairs), then sharpening that backs off where contrast is
//               already high. The method AMD published as FSR 1, in spirit.
//   'temporal'  every frame is drawn a fraction of a pixel aside, and the frames are added up
//               in a full-size picture that follows the camera (through the depth of what was
//               drawn). A still view grows sharper for a few frames, to more detail than one
//               small frame holds. Then the same sharpening.
//
// This is the job DLSS does in native engines, done with what a browser has: it runs on any
// GPU, a phone's included. What moves on its own leaves a faint trail in 'temporal' (there
// are no motion vectors; a moving camera is followed exactly). It is used in place of a lens:
// <Scene effects> wins when both are given.

import { createPass } from './fx.js';
import { mat4 } from './math.js';

const UP = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tScene; uniform vec2 uSize;
vec3 at(vec2 p) { return texture(tScene, p / uSize).rgb; }
void main() {
  // a bicubic enlargement (Catmull-Rom) in nine looks, each already blended by the GPU
  vec2 p = vUv * uSize, c = floor(p - 0.5) + 0.5, f = p - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2, t0 = c - 1.0, t3 = c + 2.0, t12 = c + w2 / w12;
  vec3 sharp = at(vec2(t0.x, t0.y)) * w0.x * w0.y + at(vec2(t12.x, t0.y)) * w12.x * w0.y + at(vec2(t3.x, t0.y)) * w3.x * w0.y
             + at(vec2(t0.x, t12.y)) * w0.x * w12.y + at(vec2(t12.x, t12.y)) * w12.x * w12.y + at(vec2(t3.x, t12.y)) * w3.x * w12.y
             + at(vec2(t0.x, t3.y)) * w0.x * w3.y + at(vec2(t12.x, t3.y)) * w12.x * w3.y + at(vec2(t3.x, t3.y)) * w3.x * w3.y;
  // which way an edge runs here, and how strong it is: along a strong edge, lean on two looks taken along it
  const vec3 L = vec3(0.299, 0.587, 0.114);
  float n = dot(at(p + vec2(0.0, 1.0)), L), s = dot(at(p - vec2(0.0, 1.0)), L), e = dot(at(p + vec2(1.0, 0.0)), L), w = dot(at(p - vec2(1.0, 0.0)), L);
  vec2 grad = vec2(e - w, n - s);
  float edge = smoothstep(0.06, 0.3, length(grad));
  vec2 along = normalize(vec2(-grad.y, grad.x) + 1e-5) * 0.6;
  vec3 smoothed = 0.5 * (at(p + along) + at(p - along));
  vec3 lo = min(min(at(c), at(c + vec2(1.0, 0.0))), min(at(c + vec2(0.0, 1.0)), at(c + 1.0))), hi = max(max(at(c), at(c + vec2(1.0, 0.0))), max(at(c + vec2(0.0, 1.0)), at(c + 1.0)));
  o = vec4(mix(clamp(sharp, lo, hi), smoothed, edge * 0.6), 1.0);       // a bicubic may overshoot: keep it within what its four neighbours hold
}`;
const SHARPEN = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tScene; uniform vec2 uPixel; uniform float uSharp;
void main() {
  vec3 e = texture(tScene, vUv).rgb, b = texture(tScene, vUv - vec2(0.0, uPixel.y)).rgb, d = texture(tScene, vUv - vec2(uPixel.x, 0.0)).rgb, f = texture(tScene, vUv + vec2(uPixel.x, 0.0)).rgb, h = texture(tScene, vUv + vec2(0.0, uPixel.y)).rgb;
  vec3 lo = min(e, min(min(b, d), min(f, h))), hi = max(e, max(max(b, d), max(f, h)));
  vec3 room = sqrt(clamp(min(lo, 1.0 - hi) / max(hi, vec3(1e-4)), 0.0, 1.0));      // little where the neighbourhood already spans black to white
  vec3 k = room * -mix(0.06, 0.2, uSharp);
  o = vec4(clamp((e + (b + d + f + h) * k) / (1.0 + 4.0 * k), 0.0, 1.0), 1.0);
}`;
const RESOLVE = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tHistory;
uniform vec2 uSize; uniform vec2 uJitter; uniform mat4 uBack; uniform float uFresh; uniform vec2 uDepthMap;
void main() {
  // where this pixel's middle lies in the small picture, which was drawn uJitter pixels aside
  vec2 p = vUv * uSize + uJitter; ivec2 cell = ivec2(floor(p)), top = ivec2(uSize) - 1;
  vec3 cur = texelFetch(tScene, clamp(cell, ivec2(0), top), 0).rgb, lo = cur, hi = cur;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 n = texelFetch(tScene, clamp(cell + ivec2(x, y), ivec2(0), top), 0).rgb; lo = min(lo, n); hi = max(hi, n); }
  vec2 off = p - (vec2(cell) + 0.5);
  float close = exp(-dot(off, off) * 5.0);              // 1 when the small picture's sample sits on this pixel's middle
  // where this point was in the last picture: back through the depth that was drawn
  float depth = texelFetch(tDepth, clamp(cell, ivec2(0), top), 0).r;
  vec4 was = uBack * vec4(vUv * 2.0 - 1.0, depth * uDepthMap.x + uDepthMap.y, 1.0);
  vec2 prev = was.xy / was.w * 0.5 + 0.5;
  bool known = uFresh < 0.5 && was.w > 0.0 && prev.x >= 0.0 && prev.x <= 1.0 && prev.y >= 0.0 && prev.y <= 1.0;
  if (!known) { o = vec4(texture(tScene, p / uSize).rgb, 1.0); return; }
  vec3 mid = 0.5 * (lo + hi), reach = 0.5 * (hi - lo) * 1.25 + 0.004;
  vec3 held = clamp(texture(tHistory, prev).rgb, mid - reach, mid + reach);       // what is remembered may not stray far from what is here now
  o = vec4(mix(held, cur, mix(0.03, 0.6, close)), 1.0);
}`;

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

/**
 * An upscaler for <Scene upscale>. mode: 'spatial' | 'temporal'. scale: how small the scene is
 * drawn (0.25 … 1); left out, it is the quality dial's `scale` (and 0.67 with no dial).
 * sharpness: 0 … 1. frames: how many frames a still view goes on improving for ('temporal').
 * A dial's row may say `upscale: 'spatial' | 'temporal' | 'off'` to choose for that level.
 */
export function upscaler({ mode = 'spatial', scale = null, sharpness = 0.5, frames = 16 } = {}) {
  return ({ renderer, scene, camera, quality, lights, invalidate, background, reversed = false }) => {
    let w = 1, h = 1, lw = 0, lh = 0, low = null, full = null, history = [null, null], flip = 0, count = 0, mine = false, had = false, withDepth = false;
    const prevVP = mat4.create(), inv = mat4.create(), back = mat4.create();
    const up = createPass(UP, { tScene: { value: null }, uSize: { value: [1, 1] } });
    const sharpen = createPass(SHARPEN, { tScene: { value: null }, uPixel: { value: [1, 1] }, uSharp: { value: sharpness } });
    const resolve = createPass(RESOLVE, { tScene: { value: null }, tDepth: { value: null }, tHistory: { value: null }, uSize: { value: [1, 1] }, uJitter: { value: [0, 0] }, uBack: { value: back }, uFresh: { value: 1 }, uDepthMap: { value: [2, -1] } });
    const how = () => { const q = quality && quality.get('upscale'); return q === 'off' || q === 'spatial' || q === 'temporal' ? q : mode; };
    const factor = () => Math.max(0.25, Math.min(1, Number(scale ?? (quality ? quality.get('scale') : 0.67)) || 1));
    function fit(kind) {
      const nw = Math.max(1, Math.round(w * factor())), nh = Math.max(1, Math.round(h * factor())), depth = kind === 'temporal';
      if (low && nw === lw && nh === lh && depth === withDepth && full && full.width === w && full.height === h) return;
      low?.dispose(); full?.dispose(); history[0]?.dispose(); history[1]?.dispose();
      lw = nw; lh = nh; withDepth = depth;
      low = renderer.target(lw, lh, { format: 'rgba8', depth: depth ? 'texture' : true, filter: depth ? 'nearest' : 'linear', reversed });
      full = renderer.target(w, h, { format: 'rgba8' });
      history = depth ? [renderer.target(w, h, { format: 'rgba16f' }), renderer.target(w, h, { format: 'rgba16f' })] : [null, null];
      had = false; count = 0;
    }
    const drawScene = (target) => { const b = background ? background() : [0, 0, 0]; renderer.setTarget(target); renderer.clear(b[0], b[1], b[2], 1); renderer.render(scene, camera); };
    return {
      /** What is in use now: 'off' | 'spatial' | 'temporal', and the size the scene is drawn at. */
      get mode() { return how(); }, get size() { return [lw, lh]; }, get frames() { return count; },
      setSize() { w = renderer.width; h = renderer.height; },
      render() {
        const kind = how();
        lights.toScreen(true);                           // the scene writes colours as the screen shows them: enlarging and sharpening work on those
        if (kind === 'off' || factor() >= 1 && kind === 'spatial') { drawScene(null); return; }
        fit(kind);
        if (kind === 'spatial') {
          drawScene(low);
          up.uniforms.tScene.value = low.texture; up.uniforms.uSize.value = [lw, lh]; up.render(renderer, full);
        } else {
          // a frame asked for by this upscaler itself refines a still view; any other is something new to look at
          if (mine) mine = false; else count = 0;
          const jx = halton((count % frames) + 1, 2) - 0.5, jy = halton((count % frames) + 1, 3) - 0.5;
          const p8 = camera.projection[8], p9 = camera.projection[9];
          mat4.multiply(inv, camera.projection, camera.view);              // this view, not yet moved aside
          camera.projection[8] = p8 - (jx * 2) / lw; camera.projection[9] = p9 - (jy * 2) / lh;
          drawScene(low);
          camera.projection[8] = p8; camera.projection[9] = p9;
          mat4.multiply(back, prevVP, mat4.invert(mat4.create(), inv));    // a point on the screen now → where it was in the last picture
          prevVP.set(inv);
          const u = resolve.uniforms, to = history[flip], from = history[1 - flip];
          u.tScene.value = low.texture; u.tDepth.value = low.depthTexture; u.uDepthMap.value = low.reversed ? [-2, 1] : [2, -1]; u.tHistory.value = from.texture;
          u.uSize.value = [lw, lh]; u.uJitter.value = [jx, jy]; u.uFresh.value = had ? 0 : 1;
          resolve.render(renderer, to);
          had = true; flip = 1 - flip; count++;
          if (count < frames && invalidate) { mine = true; invalidate('the upscaler', 'gathering frames'); }
        }
        const src = kind === 'spatial' ? full : history[1 - flip];
        sharpen.uniforms.tScene.value = src.texture; sharpen.uniforms.uPixel.value = [1 / w, 1 / h]; sharpen.uniforms.uSharp.value = sharpness;
        sharpen.render(renderer, null);
      },
      dispose() { low?.dispose(); full?.dispose(); history[0]?.dispose(); history[1]?.dispose(); low = full = null; history = [null, null]; },
    };
  };
}
