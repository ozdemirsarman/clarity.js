// @clarity-js/gl — fx: the pieces a lens is made of.
//
//   createPass(fragment, uniforms)   a full-screen shader pass
//   createBloom(renderer, options)   a wide, stable bloom (mip chain, 13-tap down, tent up)
//   createFeedback(renderer, w, h, fragment)  a texture that remembers: trails, wakes, ink
//   noise3D(size, seed)              tileable 3D noise for fog, smoke and dust
//   createLens(options)              a ready lens for <Scene effects>: glow, exposure, the film curve, vignette, grain
//   createAutoScale(options)         watches the frame time and lowers the render scale on slow devices
//   GLSL                             small shader chunks: tone mapping, sRGB, dither noise

import { Geometry, material } from './gl.js';

const FS_VERT = /* glsl */`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
let tri = null;
const triangle = () => tri || (tri = new Geometry({ attributes: { position: { data: new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), size: 3 } } }));

/** Shader chunks. Paste into a fragment shader: `${GLSL.aces}`. */
export const GLSL = {
  /** ACES filmic tone mapping (Narkowicz fit). */
  aces: /* glsl */`
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
`,
  /** ACES filmic, the fuller fit (Stephen Hill's): bright coloured lights keep their colour on the way to white. */
  acesHill: /* glsl */`
vec3 acesHill(vec3 c) {
  c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c / 0.6);
  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
}
`,
  /** Linear → sRGB. A pass writes to the screen as-is, so the last pass must do this. */
  srgb: /* glsl */`
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
`,
  /** Interleaved gradient noise: a cheap, even dither for ray-march offsets and banding. */
  ign: /* glsl */`
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`,
  hash: /* glsl */`
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`,
};

/**
 * A full-screen pass. `fragment` gets `in vec2 vUv` and declares its own `out vec4`.
 * render(renderer, target) draws it into a target (null: the screen).
 */
export function createPass(fragment, uniforms = {}, { defines = {}, blend = null } = {}) {
  const mat = material({ vertex: FS_VERT, fragment, uniforms, defines, blend, depthTest: false, depthWrite: false, cull: 'none' });
  return {
    material: mat, uniforms,
    /** Draw it over the whole of `target` (none: the screen), or over one part of it: [x, y, width, height] from its bottom left corner, in pixels. */
    render(renderer, target = null, part = null) { renderer.setTarget(target); if (part) renderer.viewport(part[0], part[1], part[2], part[3]); renderer.draw(triangle(), mat); if (part) renderer.viewport(); },
  };
}

const BLOOM_DOWN = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee; uniform float uFirst;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 pre(vec3 c) {                                   // soft threshold, on the first step only
  float b = max(c.r, max(c.g, c.b));
  float s = clamp(b - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  s = s * s / (4.0 * uKnee + 1e-4);
  return c * max(s, b - uThreshold) / max(b, 1e-4);
}
void main() {
  // 13 taps (Jimenez 2014): wide and free of the pulsing a 4-tap box gives on thin lights
  vec2 t = uTexel;
  vec3 a = texture(tSrc, vUv + t * vec2(-2.0, 2.0)).rgb, b = texture(tSrc, vUv + t * vec2(0.0, 2.0)).rgb, c = texture(tSrc, vUv + t * vec2(2.0, 2.0)).rgb;
  vec3 d = texture(tSrc, vUv + t * vec2(-2.0, 0.0)).rgb, e = texture(tSrc, vUv).rgb, f = texture(tSrc, vUv + t * vec2(2.0, 0.0)).rgb;
  vec3 g = texture(tSrc, vUv + t * vec2(-2.0, -2.0)).rgb, h = texture(tSrc, vUv + t * vec2(0.0, -2.0)).rgb, i = texture(tSrc, vUv + t * vec2(2.0, -2.0)).rgb;
  vec3 j = texture(tSrc, vUv + t * vec2(-1.0, 1.0)).rgb, k = texture(tSrc, vUv + t * vec2(1.0, 1.0)).rgb;
  vec3 l = texture(tSrc, vUv + t * vec2(-1.0, -1.0)).rgb, m = texture(tSrc, vUv + t * vec2(1.0, -1.0)).rgb;
  vec3 col;
  if (uFirst > 0.5) {
    // Karis average: weigh each group by 1/(1+luma) so one very bright pixel cannot flicker
    vec3 g0 = (a + b + d + e) * 0.25, g1 = (b + c + e + f) * 0.25, g2 = (d + e + g + h) * 0.25, g3 = (e + f + h + i) * 0.25, g4 = (j + k + l + m) * 0.25;
    float w0 = 1.0 / (1.0 + luma(g0)), w1 = 1.0 / (1.0 + luma(g1)), w2 = 1.0 / (1.0 + luma(g2)), w3 = 1.0 / (1.0 + luma(g3)), w4 = 4.0 / (1.0 + luma(g4));
    col = pre((g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4));
  } else {
    col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  o = vec4(max(col, 0.0), 1.0);
}
`;
const BLOOM_UP = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uSpread;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tLow, vUv).rgb * 4.0;
  s += (texture(tLow, vUv + vec2(t.x, 0.0)).rgb + texture(tLow, vUv - vec2(t.x, 0.0)).rgb + texture(tLow, vUv + vec2(0.0, t.y)).rgb + texture(tLow, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tLow, vUv + t).rgb + texture(tLow, vUv - t).rgb + texture(tLow, vUv + vec2(t.x, -t.y)).rgb + texture(tLow, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(s / 16.0 * uSpread + texture(tHigh, vUv).rgb, 1.0);
}
`;

/**
 * Bloom. render(texture) returns a half-resolution texture to add to the image.
 * levels: how wide the glow reaches (each level doubles it). threshold/knee are in scene
 * (linear, HDR) units: 1 = paper white.
 */
export function createBloom(renderer, { levels = 5, threshold = 1.0, knee = 0.5, spread = 1.0 } = {}) {
  const down = createPass(BLOOM_DOWN, { tSrc: { value: null }, uTexel: { value: [0, 0] }, uThreshold: { value: threshold }, uKnee: { value: knee }, uFirst: { value: 0 } });
  const up = createPass(BLOOM_UP, { tLow: { value: null }, tHigh: { value: null }, uTexel: { value: [0, 0] }, uSpread: { value: spread } });
  let downs = [], ups = [], srcW = 1, srcH = 1;
  const free = () => { for (const t of [...downs, ...ups]) t.dispose(); downs = []; ups = []; };
  return {
    uniforms: { threshold: down.uniforms.uThreshold, knee: down.uniforms.uKnee, spread: up.uniforms.uSpread },
    setSize(w, h) {
      free(); srcW = w; srcH = h;
      for (let i = 0; i < levels; i++) {
        const W = Math.max(2, w >> (i + 1)), H = Math.max(2, h >> (i + 1));
        downs.push(renderer.target(W, H));
        if (i < levels - 1) ups.push(renderer.target(W, H));
      }
    },
    render(texture) {
      if (!downs.length) return texture;
      for (let i = 0; i < downs.length; i++) {
        const sw = i === 0 ? srcW : downs[i - 1].width, sh = i === 0 ? srcH : downs[i - 1].height;
        down.uniforms.tSrc.value = i === 0 ? texture : downs[i - 1].texture; down.uniforms.uTexel.value = [1 / sw, 1 / sh]; down.uniforms.uFirst.value = i === 0 ? 1 : 0;
        down.render(renderer, downs[i]);
      }
      let low = downs[downs.length - 1];
      for (let i = downs.length - 2; i >= 0; i--) {
        up.uniforms.tLow.value = low.texture; up.uniforms.tHigh.value = downs[i].texture; up.uniforms.uTexel.value = [1 / low.width, 1 / low.height];
        up.render(renderer, ups[i]);
        low = ups[i];
      }
      return low.texture;
    },
    dispose() { free(); },
  };
}

const LENS = (tone, glow) => /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor;${glow ? ' uniform sampler2D tBloom; uniform float uBloom;' : ''}
uniform float uExposure; uniform float uVignette; uniform float uGrain; uniform float uTime;
${tone === 'aces' ? GLSL.aces : tone === 'none' ? '' : GLSL.acesHill}${GLSL.srgb}${GLSL.hash}
void main() {
  vec3 c = texture(tColor, vUv).rgb;
  ${glow ? 'c += texture(tBloom, vUv).rgb * uBloom;' : ''}
  vec2 d = vUv - 0.5;
  c *= uExposure * (1.0 - uVignette * dot(d, d) * 2.0);
  c = toSRGB(${tone === 'aces' ? 'aces(c)' : tone === 'none' ? 'clamp(c, 0.0, 1.0)' : 'acesHill(c)'});
  c += (hash12(gl_FragCoord.xy + uTime * 61.0) - 0.5) * uGrain;
  o = vec4(c, 1.0);
}`;

/**
 * A ready lens: <Scene effects={ createLens({ bloom: 0.6 }) }>. The scene is drawn in linear
 * light with range to spare, what is brighter than paper white glows, and the picture comes to
 * the screen through the film curve the materials use themselves, so a scene looks the same
 * with it as without, plus what the lens adds. In a headset (VR) it draws each eye.
 *
 * exposure (1) · bloom (0.5: how much glow is added; 0: none) with threshold (1), knee (0.5),
 * levels (5) and spread (1) · samples (4: smooth edges; 0: as drawn) · vignette (0 … 1: darker
 * corners) · grain (0 … 0.1) · tone: 'hill' (the materials' own), 'aces' or 'none'.
 * passes: more for the lens to do, in the order given: taa(), ambientOcclusion(), depthOfField(), outline(),
 * fxaa(), grade(), or a lensPass() of your own.
 * The lens it makes has `uniforms` { exposure, bloom, vignette, grain }: set their `value` while it runs.
 * For tools (the devtools): `passes` are its passes as made, each with its `kind`, and `glow` stands for the bloom.
 * A pass, or the glow, whose `off` a tool has set is stepped over: none of its work is done. `held`: a tool is
 * holding this moment still, and a pass that remembers the last picture keeps what it remembers.
 */
export function createLens({ exposure = 1, bloom = 0.5, threshold = 1, knee = 0.5, levels = 5, spread = 1, samples = 4, vignette = 0, grain = 0, tone = 'hill', passes = [] } = {}) {
  return (ctx) => {
    const { renderer, scene, camera, background = () => [0, 0, 0], reversed = false } = ctx;
    const glow = bloom ? createBloom(renderer, { levels, threshold, knee, spread }) : null;
    const u = { tColor: { value: null }, uExposure: { value: exposure }, uVignette: { value: vignette }, uGrain: { value: grain }, uTime: { value: 0 } };
    if (glow) { u.tBloom = { value: null }; u.uBloom = { value: Number(bloom) || 0 }; }
    const final = createPass(LENS(tone, !!glow), u), part = glow && { kind: 'bloom', off: false };
    let plain = null;                                  // the film curve with no glow in it: made when a tool first switches the glow off
    // the passes: those that work on light come before the glow, those that work on the finished colours after the film curve
    const made = passes.map((make) => make(ctx)), early = made.filter((p) => p.stage !== 'screen'), late = made.filter((p) => p.stage === 'screen'), deep = made.some((p) => p.depth);
    let rt = null, light = [], shown = [], w = 1, h = 1, dpr = 1;
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));      // the background is a colour as written; the lens works in light
    const free = () => { rt?.dispose(); for (const t of [...light, ...shown]) t.dispose(); };
    const alloc = () => {
      free();
      const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr));
      rt = renderer.target(W, H, { depth: deep ? 'texture' : true, samples, reversed });
      light = early.slice(0, 2).map(() => renderer.target(W, H)); shown = late.slice(0, 2).map(() => renderer.target(W, H, { format: 'rgba8' }));
      glow?.setSize(W, H);
      for (const p of made) p.setSize?.(W, H);
    };
    const lens = {
      uniforms: { exposure: u.uExposure, bloom: u.uBloom || { value: 0 }, vignette: u.uVignette, grain: u.uGrain },
      passes: made, glow: part, held: false,
      render(dt = 0) {
        if (!rt) alloc();
        const bg = background(), frame = { camera, dt, width: rt.width, height: rt.height, pixelRatio: dpr, depth: rt.depthTexture, reversed: rt.reversed, held: lens.held };
        renderer.setTarget(rt); renderer.clear(lin(bg[0]), lin(bg[1]), lin(bg[2]), 1);
        // a pass that adds pictures up over frames (taa()) has each drawn a fraction of a pixel aside: the projection is moved for the scene, and put back
        let aside = null; for (const p of made) if (!p.off && p.aside) { aside = p.aside(frame); break; }
        const put = aside ? moveAside(camera.projection, aside[0], aside[1], rt.width, rt.height) : null;
        renderer.render(scene, camera);
        put?.();
        let picture = rt.texture, k = 0, n = 0, i = 0;
        for (const p of early) if (!p.off) { p.render(picture, light[k % 2], frame); picture = light[k++ % 2].texture; }      // a pass that is off is stepped over: the next one reads what the one before it drew
        u.tColor.value = picture;
        const glows = glow && !part.off;
        if (glows) u.tBloom.value = glow.render(picture);
        u.uTime.value = (u.uTime.value + dt) % 64;
        for (const p of late) if (!p.off) n++;
        (glows || !glow ? final : (plain ||= createPass(LENS(tone, false), u))).render(renderer, n ? shown[0] : null);
        for (const p of late) if (!p.off) p.render(shown[i % 2].texture, ++i === n ? null : shown[i % 2], frame);
      },
      setSize(nw, nh) { w = nw; h = nh; alloc(); },
      setPixelRatio(r) { dpr = r; },
      dispose() { free(); glow?.dispose(); for (const p of made) p.dispose?.(); },
    };
    return lens;
  };
}

// Draw the next picture (x, y) pixels aside, of a picture w × h: the projection moved for it. → put it back.
// A lens that narrows with distance is moved through the third column (what is far moves as much as what is near);
// one that does not (orthographic) through the fourth: there the third would move things by how far away they are.
export function moveAside(P, x, y, w, h) {
  const flat = P[11] === 0, a = flat ? 12 : 8, b = a + 1, pa = P[a], pb = P[b], k = flat ? -1 : 1;
  P[a] = pa - k * (x * 2) / w; P[b] = pb - k * (y * 2) / h;
  return () => { P[a] = pa; P[b] = pb; };
}

/**
 * A texture that feeds back into itself: each step() runs `fragment` with the previous
 * state in `tPrev` and keeps the result. Use it for anything that leaves a trace.
 */
export function createFeedback(renderer, w, h, fragment, uniforms = {}, options = {}) {
  let a = renderer.target(w, h, options), b = renderer.target(w, h, options);
  const pass = createPass(fragment, { tPrev: { value: null }, uTexel: { value: [1 / w, 1 / h] }, ...uniforms });
  const out = { value: a.texture };
  return {
    uniforms: pass.uniforms,
    /** A uniform box that always holds the latest state: share it with materials. */
    uniform: out,
    get texture() { return a.texture; },
    step() { pass.uniforms.tPrev.value = a.texture; pass.render(renderer, b); const t = a; a = b; b = t; out.value = a.texture; },
    clear() { for (const t of [a, b]) { renderer.setTarget(t); renderer.clear(0, 0, 0, 0); } },
    dispose() { a.dispose(); b.dispose(); },
  };
}

/** Tileable 3D value noise as bytes (size³): hand it to renderer.texture3D and sample it twice at different scales. */
export function noise3D(size = 32, seed = 1) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const G = 8, lattice = new Float32Array(G * G * G);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rnd();
  const at = (x, y, z) => lattice[((z % G) * G + (y % G)) * G + (x % G)];
  const fade = (t) => t * t * (3 - 2 * t), l = (a, b, t) => a + (b - a) * t;
  const data = new Uint8Array(size * size * size);
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, amp = 0.6, f = 1;
    for (let o = 0; o < 2; o++) {                       // two octaves, both tile
      const px = (x / size) * G * f, py = (y / size) * G * f, pz = (z / size) * G * f;
      const x0 = Math.floor(px), y0 = Math.floor(py), z0 = Math.floor(pz), tx = fade(px - x0), ty = fade(py - y0), tz = fade(pz - z0);
      v += amp * l(
        l(l(at(x0, y0, z0), at(x0 + 1, y0, z0), tx), l(at(x0, y0 + 1, z0), at(x0 + 1, y0 + 1, z0), tx), ty),
        l(l(at(x0, y0, z0 + 1), at(x0 + 1, y0, z0 + 1), tx), l(at(x0, y0 + 1, z0 + 1), at(x0 + 1, y0 + 1, z0 + 1), tx), ty), tz);
      amp *= 0.66; f *= 2;
    }
    data[(z * size + y) * size + x] = Math.max(0, Math.min(255, Math.round(v * 255)));
  }
  return data;
}

/**
 * Keeps a scene smooth on devices that cannot afford it at full resolution. Call tick(dt)
 * once a frame; when it returns true, `scale` has dropped and your targets should be
 * re-made at (size × scale). It only ever steps down: a display that is in sync with the
 * screen cannot tell you how much headroom is left, so going back up would be a guess.
 */
export function createAutoScale({ fps = 45, min = 0.6, step = 0.86, settle = 1.5 } = {}) {
  let ema = 1 / 60, wait = settle * 1.5, slow = 0;
  const api = {
    scale: 1,
    tick(dt) {
      if (!(dt > 0) || dt > 0.25) return false;          // a paused tab is not a slow device
      ema += (dt - ema) * 0.06;
      if (wait > 0) { wait -= dt; return false; }
      slow = ema > 1 / fps ? slow + dt : 0;
      if (slow < 0.6 || api.scale <= min) return false;
      api.scale = Math.max(min, api.scale * step); slow = 0; wait = settle; ema = 1 / 60;
      return true;
    },
  };
  return api;
}
