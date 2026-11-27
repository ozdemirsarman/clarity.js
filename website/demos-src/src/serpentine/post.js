// serpentine/post.js — a macro lens. The scene renders once, in HDR with a depth texture;
// then (high quality) a half-resolution ambient-occlusion pass darkens the crevices of the
// knot, and one full-screen pass does depth of field, tone mapping and the grade.
//
// The depth of field is a single-pass "scatter as gather" bokeh (after Dennis Gustafsson):
// samples on a golden-angle spiral, each contributing if its own circle of confusion
// reaches the pixel — so out-of-focus highlights on wet scales bloom into soft discs, and
// sharp foreground edges don't smear over the blurred background. Nothing here re-renders
// the scene with an override material, so the snakes' GPU-built bodies stay intact.

import * as THREE from 'three';

const FS_VERT = /* glsl */`
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const AO_FRAG = /* glsl */`
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D tDepth;
uniform mat4 uProjInv;
uniform vec2 uTexel;
uniform float uRadius;
uniform float uProjY;
vec3 viewPos(vec2 uv) {
  float d = texture(tDepth, uv).x;
  vec4 p = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float d = texture(tDepth, vUv).x;
  if (d >= 1.0) { outColor = vec4(1.0); return; }
  vec3 P = viewPos(vUv);
  vec3 N = normalize(cross(dFdx(P), dFdy(P)));
  float rPix = uRadius * uProjY / max(-P.z, 0.05) * 0.5;      // world radius → uv radius
  float occ = 0.0;
  float a0 = h12(gl_FragCoord.xy) * 6.2831;
  const int S = 12;
  for (int i = 0; i < S; i++) {
    float f = (float(i) + 0.5) / float(S);
    float a = a0 + float(i) * 2.39996;
    vec2 o = vec2(cos(a), sin(a)) * rPix * sqrt(f);
    vec3 Q = viewPos(vUv + o);
    vec3 v = Q - P;
    float dist = length(v);
    float c = max(0.0, dot(v / max(dist, 1e-4), N) - 0.08);
    occ += c * smoothstep(uRadius * 1.6, uRadius * 0.4, dist);
  }
  float ao = clamp(1.0 - occ / float(S) * 1.9, 0.0, 1.0);
  outColor = vec4(ao, ao, ao, 1.0);
}
`;

// Depth of field, at half resolution (4× cheaper, and the bilinear upsample smooths the
// sampling noise). Output: blurred HDR colour, and in alpha how blurred this pixel is.
const DOF_FRAG = /* glsl */`
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tAO;
uniform vec2 uTexel;          // full-resolution texel
uniform float uFocus;
uniform float uAperture;
uniform float uMaxR;          // full-resolution pixels
uniform float uNear;
uniform float uFar;
uniform float uUseAO;
float linZ(float d) { float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
float coc(float z) { return clamp(abs(1.0 / uFocus - 1.0 / z) * uAperture, 0.0, 1.0) * uMaxR; }
vec3 src(vec2 uv) {
  vec3 c = texture(tColor, uv).rgb;
  if (uUseAO > 0.5) c *= mix(1.0, texture(tAO, uv).r, 0.85);
  return min(c, vec3(24.0));
}
void main() {
  float cz = linZ(texture(tDepth, vUv).x);
  float cc = coc(cz);
  vec3 col = src(vUv);
  float tot = 1.0;
  float spill = 0.0;          // blur that spills over this pixel from something in FRONT of it
  // golden-angle spiral, evenly spread over the disc; interleaved-gradient rotation
  float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  for (int i = 0; i < TAPS; i++) {
    float radius = uMaxR * sqrt((float(i) + 0.5) / float(TAPS));
    vec2 tc = vUv + vec2(cos(ang), sin(ang)) * uTexel * radius;
    vec3 s = src(tc);
    float sz = linZ(texture(tDepth, tc).x);
    float sc = coc(sz);
    if (sz > cz) sc = clamp(sc, 0.0, cc * 2.0);
    float m = smoothstep(radius - 1.0, radius + 1.0, sc);
    col += mix(col / tot, s, m);
    tot += 1.0;
    if (sz < cz) spill = max(spill, sc * m);
    ang += 2.39996323;
  }
  outColor = vec4(col / tot, spill / max(uMaxR, 1.0));
}
`;

const FINAL_FRAG = /* glsl */`
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tAO;
uniform sampler2D tDof;
uniform float uFocus;
uniform float uAperture;
uniform float uMaxR;
uniform float uNear;
uniform float uFar;
uniform float uTime;
uniform float uUseAO;
uniform float uExposure;

float linZ(float d) { float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
float coc(float z) { return clamp(abs(1.0 / uFocus - 1.0 / z) * uAperture, 0.0, 1.0) * uMaxR; }
vec3 aces(vec3 x) {
  // ACES fitted (Stephen Hill)
  const mat3 m1 = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 m2 = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  vec3 v = m1 * x;
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return clamp(m2 * (a / b), 0.0, 1.0);
}
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 sharp = min(texture(tColor, vUv).rgb, vec3(24.0));
  if (uUseAO > 0.5) sharp *= mix(1.0, texture(tAO, vUv).r, 0.85);
  float cc = coc(linZ(texture(tDepth, vUv).x));
  vec4 d = texture(tDof, vUv);
  // the pixel's own circle of confusion at full resolution decides, plus any blur from
  // the foreground spilling over it; the half-resolution buffer is never used for sharp
  // pixels, so edges stay crisp instead of fraying
  float k = smoothstep(1.2, 3.2, max(cc, d.a * uMaxR));
  vec3 col = mix(sharp, d.rgb, k);

  col *= uExposure;
  vec3 c = aces(col);
  // grade: a touch of warmth in the mids, cool in the deep shadows
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, c * vec3(1.03, 1.0, 0.95), smoothstep(0.1, 0.6, l));
  c = mix(c, c * vec3(0.94, 0.98, 1.06), smoothstep(0.12, 0.0, l));
  vec2 q = vUv - 0.5;
  float vig = smoothstep(0.92, 0.28, length(q * vec2(1.05, 1.2)));
  c *= mix(0.55, 1.0, vig);
  c = toSRGB(c);
  c += (h12(vUv * 1931.0 + fract(uTime * 7.31)) - 0.5) * 0.018;
  outColor = vec4(c, 1.0);
}
`;

export function createLens({ quality }) {
  const hi = quality === 'high';
  return function makeEffects({ renderer, scene, camera }) {
    const fsGeo = new THREE.BufferGeometry();
    fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let rt = null, aoRT = null, dofRT = null;
    let w = 1, h = 1, dpr = 1;
    const aoMat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: 'in vec3 position;\n' + FS_VERT,
      fragmentShader: AO_FRAG,
      uniforms: { tDepth: { value: null }, uProjInv: { value: new THREE.Matrix4() }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: 0.09 }, uProjY: { value: 1 } },
      depthTest: false, depthWrite: false,
    });
    const lens = {
      uFocus: { value: 2 }, uAperture: { value: hi ? 1.5 : 1.3 }, uMaxR: { value: 20 },
      uNear: { value: 0.05 }, uFar: { value: 40 }, uUseAO: { value: hi ? 1 : 0 },
    };
    const dofMat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: 'in vec3 position;\n' + FS_VERT,
      fragmentShader: '#define TAPS ' + (hi ? 96 : 56) + '\n' + DOF_FRAG,
      uniforms: { tColor: { value: null }, tDepth: { value: null }, tAO: { value: null }, uTexel: { value: new THREE.Vector2() }, ...lens },
      depthTest: false, depthWrite: false,
    });
    const finalMat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: 'in vec3 position;\n' + FS_VERT,
      fragmentShader: FINAL_FRAG,
      uniforms: { tColor: { value: null }, tDepth: { value: null }, tAO: { value: null }, tDof: { value: null }, uTime: { value: 0 }, uExposure: { value: 1.3 }, ...lens },
      depthTest: false, depthWrite: false,
    });
    const aoQuad = new THREE.Mesh(fsGeo, aoMat); aoQuad.frustumCulled = false;
    const dofQuad = new THREE.Mesh(fsGeo, dofMat); dofQuad.frustumCulled = false;
    const finalQuad = new THREE.Mesh(fsGeo, finalMat); finalQuad.frustumCulled = false;
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;

    function alloc() {
      rt?.dispose(); aoRT?.dispose(); dofRT?.dispose();
      const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      const depthTexture = new THREE.DepthTexture(W, H);
      depthTexture.type = THREE.UnsignedIntType;
      rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture });
      dofRT = new THREE.WebGLRenderTarget(Math.ceil(W / 2), Math.ceil(H / 2), { type: THREE.HalfFloatType, depthBuffer: false });
      for (const m of [dofMat, finalMat]) {
        m.uniforms.tColor.value = rt.texture;
        m.uniforms.tDepth.value = rt.depthTexture;
      }
      dofMat.uniforms.uTexel.value.set(1 / W, 1 / H);
      finalMat.uniforms.tDof.value = dofRT.texture;
      // blur radius in device pixels, scaled with resolution so the look is the same everywhere
      lens.uMaxR.value = (hi ? 24 : 16) * Math.max(0.6, H / 900);
      if (hi) {
        aoRT = new THREE.WebGLRenderTarget(Math.ceil(W / 2), Math.ceil(H / 2), { type: THREE.UnsignedByteType, depthBuffer: false });
        aoMat.uniforms.tDepth.value = rt.depthTexture;
        aoMat.uniforms.uTexel.value.set(2 / W, 2 / H);
        dofMat.uniforms.tAO.value = aoRT.texture;
        finalMat.uniforms.tAO.value = aoRT.texture;
      } else {
        dofMat.uniforms.tAO.value = white;
        finalMat.uniforms.tAO.value = white;
      }
    }

    const api = {
      uniforms: lens,
      render(dt) {
        if (!rt) alloc();
        finalMat.uniforms.uTime.value += dt || 0.016;
        lens.uNear.value = camera.near;
        lens.uFar.value = camera.far;
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
        if (hi && aoRT) {
          aoMat.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
          aoMat.uniforms.uProjY.value = camera.projectionMatrix.elements[5];
          renderer.setRenderTarget(aoRT);
          renderer.render(aoQuad, fsCam);
        }
        renderer.setRenderTarget(dofRT);
        renderer.render(dofQuad, fsCam);
        renderer.setRenderTarget(null);
        renderer.render(finalQuad, fsCam);
      },
      setPixelRatio(r) { dpr = r; if (rt) alloc(); },
      setSize(W, H) { w = W; h = H; alloc(); },
      dispose() { rt?.dispose(); aoRT?.dispose(); dofRT?.dispose(); aoMat.dispose(); dofMat.dispose(); finalMat.dispose(); fsGeo.dispose(); white.dispose(); },
    };
    return api;
  };
}
