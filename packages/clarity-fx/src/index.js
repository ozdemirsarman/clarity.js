// @clarity-js/fx — the pieces a lens is made of.
//
// <Scene effects={…}> hands you the renderer, the scene and the camera and asks for
// { render(dt), setSize(w, h), dispose() }. These are the building blocks for that:
//
//   createPass(fragment, uniforms)    a full-screen shader pass
//   createTarget(w, h, options)       an HDR render target, optionally with a depth texture / MSAA
//   createBloom(options)              a wide, stable bloom (mip chain, 13-tap down, tent up)
//   createFeedback(w, h, fragment)    a texture that remembers: trails, wakes, ink, heat
//   noiseTexture3D(size)              tileable 3D noise for fog and smoke
//   createAutoScale(options)          watches the frame time and lowers the render scale on slow devices
//   GLSL                              small shader chunks: tone mapping, sRGB, dither noise
//
// Everything is plain three.js (WebGL2); nothing here knows about Clarity components.

import * as THREE from 'three';

const FS_VERT = /* glsl */`
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

let triGeo = null, triCam = null;
function triangle() {
  if (!triGeo) {
    triGeo = new THREE.BufferGeometry();
    triGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    triCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  return triGeo;
}

/** Shader chunks. Paste into a fragment shader: `${GLSL.aces}`. */
export const GLSL = {
  /** ACES filmic tone mapping (Narkowicz fit). */
  aces: /* glsl */`
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
`,
  /** Linear → sRGB. A raw pass writes to the screen as-is, so the last pass must do this. */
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
 * A full-screen pass. `fragment` gets `in vec2 vUv` and must declare its own `out vec4`.
 * render(renderer, target) draws it into a render target (null = the screen).
 */
export function createPass(fragment, uniforms = {}, { defines = {}, blending = THREE.NoBlending } = {}) {
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FS_VERT,
    fragmentShader: 'precision highp float;\nprecision highp sampler3D;\n' + fragment,
    uniforms, defines, blending,
    depthTest: false, depthWrite: false, transparent: blending !== THREE.NoBlending,
  });
  const mesh = new THREE.Mesh(triangle(), material);
  mesh.frustumCulled = false;
  return {
    material, uniforms: material.uniforms,
    render(renderer, target = null) {
      renderer.setRenderTarget(target);
      renderer.render(mesh, triCam);
    },
    dispose() { material.dispose(); },
  };
}

/** An HDR (half-float) render target. `depth: true` adds a depth texture you can sample. */
export function createTarget(w, h, { depth = false, samples = 0, type = THREE.HalfFloatType, filter = THREE.LinearFilter, wrap = THREE.ClampToEdgeWrapping, format = THREE.RGBAFormat } = {}) {
  const options = { type, format, samples, minFilter: filter, magFilter: filter, wrapS: wrap, wrapT: wrap, depthBuffer: !!depth };
  if (depth) {
    options.depthTexture = new THREE.DepthTexture(w, h);
    options.depthTexture.type = THREE.UnsignedIntType;
  }
  return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), options);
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
 * Bloom. render(renderer, hdrTexture) returns a half-resolution texture to add to the image.
 * levels: how wide the glow reaches (each level doubles it). threshold/knee are in scene
 * (linear, HDR) units: 1 = paper white.
 */
export function createBloom({ levels = 5, threshold = 1.0, knee = 0.5, spread = 1.0 } = {}) {
  const down = createPass(BLOOM_DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: threshold }, uKnee: { value: knee }, uFirst: { value: 0 } });
  const up = createPass(BLOOM_UP, { tLow: { value: null }, tHigh: { value: null }, uTexel: { value: new THREE.Vector2() }, uSpread: { value: spread } });
  let downs = [], ups = [], srcW = 1, srcH = 1;
  const free = () => { for (const t of [...downs, ...ups]) t.dispose(); downs = []; ups = []; };
  return {
    uniforms: { threshold: down.uniforms.uThreshold, knee: down.uniforms.uKnee, spread: up.uniforms.uSpread },
    setSize(w, h) {
      free(); srcW = w; srcH = h;
      for (let i = 0; i < levels; i++) {
        const W = Math.max(2, w >> (i + 1)), H = Math.max(2, h >> (i + 1));
        downs.push(createTarget(W, H));
        if (i < levels - 1) ups.push(createTarget(W, H));
      }
    },
    render(renderer, texture) {
      if (!downs.length) return texture;
      for (let i = 0; i < downs.length; i++) {
        const src = i === 0 ? texture : downs[i - 1].texture;
        const sw = i === 0 ? srcW : downs[i - 1].width, sh = i === 0 ? srcH : downs[i - 1].height;
        down.uniforms.tSrc.value = src; down.uniforms.uTexel.value.set(1 / sw, 1 / sh); down.uniforms.uFirst.value = i === 0 ? 1 : 0;
        down.render(renderer, downs[i]);
      }
      let low = downs[downs.length - 1];
      for (let i = downs.length - 2; i >= 0; i--) {
        up.uniforms.tLow.value = low.texture; up.uniforms.tHigh.value = downs[i].texture; up.uniforms.uTexel.value.set(1 / low.width, 1 / low.height);
        up.render(renderer, ups[i]);
        low = ups[i];
      }
      return low.texture;
    },
    dispose() { free(); down.dispose(); up.dispose(); },
  };
}

/**
 * A texture that feeds back into itself: each step() runs `fragment` with the previous
 * state in `tPrev` and keeps the result. Use it for anything that leaves a trace.
 */
export function createFeedback(w, h, fragment, uniforms = {}, { type = THREE.HalfFloatType, filter = THREE.LinearFilter, wrap = THREE.ClampToEdgeWrapping } = {}) {
  let a = createTarget(w, h, { type, filter, wrap }), b = createTarget(w, h, { type, filter, wrap });
  const pass = createPass(fragment, { tPrev: { value: null }, uTexel: { value: new THREE.Vector2(1 / w, 1 / h) }, ...uniforms });
  const out = { value: a.texture };
  return {
    uniforms: pass.uniforms,
    /** A uniform object ({ value }) that always holds the latest state: share it with materials. */
    uniform: out,
    get texture() { return a.texture; },
    step(renderer) {
      pass.uniforms.tPrev.value = a.texture;
      pass.render(renderer, b);
      const t = a; a = b; b = t;
      out.value = a.texture;
    },
    clear(renderer) {
      const prev = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 0);
      for (const t of [a, b]) { renderer.setRenderTarget(t); renderer.clear(); }
      renderer.setClearColor(prev, alpha);
    },
    dispose() { a.dispose(); b.dispose(); pass.dispose(); },
  };
}

/** Tileable 3D value noise (R8, trilinear, repeating): sample it twice at different scales for fog. */
export function noiseTexture3D(size = 32, seed = 1) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const G = 8, lattice = new Float32Array(G * G * G);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rnd();
  const at = (x, y, z) => lattice[((z % G) * G + (y % G)) * G + (x % G)];
  const fade = (t) => t * t * (3 - 2 * t);
  const data = new Uint8Array(size * size * size);
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, amp = 0.6, f = 1;
    for (let o = 0; o < 2; o++) {                       // two octaves, both tile
      const px = (x / size) * G * f, py = (y / size) * G * f, pz = (z / size) * G * f;
      const x0 = Math.floor(px), y0 = Math.floor(py), z0 = Math.floor(pz);
      const tx = fade(px - x0), ty = fade(py - y0), tz = fade(pz - z0);
      const l = (a, b2, t) => a + (b2 - a) * t;
      v += amp * l(
        l(l(at(x0, y0, z0), at(x0 + 1, y0, z0), tx), l(at(x0, y0 + 1, z0), at(x0 + 1, y0 + 1, z0), tx), ty),
        l(l(at(x0, y0, z0 + 1), at(x0 + 1, y0, z0 + 1), tx), l(at(x0, y0 + 1, z0 + 1), at(x0 + 1, y0 + 1, z0 + 1), tx), ty), tz);
      amp *= 0.66; f *= 2;
    }
    data[(z * size + y) * size + x] = Math.max(0, Math.min(255, Math.round(v * 255)));
  }
  const tex = new THREE.Data3DTexture(data, size, size, size);
  tex.format = THREE.RedFormat; tex.type = THREE.UnsignedByteType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
  tex.unpackAlignment = 1; tex.needsUpdate = true;
  return tex;
}

/**
 * Keeps a scene smooth on devices that cannot afford it at full resolution. Call tick(dt)
 * once a frame; when it returns true, `scale` has dropped and your render targets should be
 * re-allocated at (size × scale). It only ever steps down: a display that is in sync with
 * the screen cannot tell you how much headroom is left, so going back up would be a guess.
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
