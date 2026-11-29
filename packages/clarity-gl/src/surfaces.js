// @clarity-js/gl — more surfaces: a coat of varnish and the sheen of cloth, a cartoon's bands of
// light, a surface lit by a picture of a ball, one that shows which way it faces, and a shape as
// its wires. (A page that uses none of them does not carry them.)
//
//   <Mesh material={ toon } params={ { steps: 3 } } color="#ff8800" />
//   const car = physical(lights, { color: '#b00020', roughness: 0.6, clearcoat: 1, clearcoatRoughness: 0.05 })
//   const clay = matcap(lights, { matcap: await loadTexture('/clay.png') })
//   <Mesh geometry={ wires(shape, 30) } material="basic" color="#ffffff" />

import { Geometry } from './gl.js';
import { LIGHTS, POINT_LIGHTS, standard, textured, linear } from './lit.js';

// ── a coat and a sheen ────────────────────────────────────────────────────────────────
// What the pictured shader is given more of (lit.js leaves three places for it). The coat is a
// second, thin layer over the surface: it glints on its own, as smooth as it is said to be, off
// the shape itself and not off the bumps of a normal map, and takes its share of the light away
// from what is under it. The sheen is the soft light at the edge of cloth (Charlie's curve).
const MORE_DECL = /* glsl */`
uniform vec4 uCoat;              // how much coat, how rough it is · how rough the sheen is
uniform vec3 uSheen;
vec3 coatGlint(vec3 N, vec3 P, vec3 V, float rough, float sunlit) {
  float a = max(rough, 0.0525); a *= a; float a2 = a * a;
  vec3 c = glint(uSunDir, uSunLight * sunlit, N, V, vec3(0.0), vec3(0.04), a2);
  for (int i = 0; i < ${POINT_LIGHTS}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += glint(normalize(uPointPos[i].xyz - P), light, N, V, vec3(0.0), vec3(0.04), a2);
  }
  float F = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
#ifdef ENV
  c += envMirror(reflect(-V, N), rough) * (F * uEnv.x);
#else
  c += mix(uGroundLight, uSkyLight, 0.5 + 0.5 * reflect(-V, N).y) * (F / PI);
#endif
  return c;
}
vec3 sheenOf(vec3 L, vec3 light, vec3 N, vec3 V, float r) {
  float NdL = dot(N, L);
  if (NdL <= 0.0) return vec3(0.0);
  float NdV = max(dot(N, V), 1e-4), NdH = max(dot(N, normalize(L + V)), 0.0), inv = 1.0 / max(r * r, 1e-3);
  float D = (2.0 + inv) * pow(max(1.0 - NdH * NdH, 0.0), inv * 0.5) / (2.0 * PI);
  return light * (NdL * D / (4.0 * (NdL + NdV - NdL * NdV)));
}
vec3 sheenGlint(vec3 N, vec3 P, vec3 V, float r, float sunlit) {
  vec3 c = sheenOf(uSunDir, uSunLight * sunlit, N, V, r);
  for (int i = 0; i < ${POINT_LIGHTS}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += sheenOf(normalize(uPointPos[i].xyz - P), light, N, V, r);
  }
  // from all round: the edge of the shape catches the sky
  return c + mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y) * (pow(1.0 - max(dot(N, V), 0.0), 3.0) / PI);
}
`;
const MORE_USE = /* glsl */`
  if (uSheen.r + uSheen.g + uSheen.b > 0.0) c += uSheen * sheenGlint(N, vW, V, uCoat.z, sunlit);
  if (uCoat.x > 0.0) {
    float Fc = 0.04 + 0.96 * pow(1.0 - max(dot(Ng, V), 0.0), 5.0);
    c = c * (1.0 - uCoat.x * Fc) + coatGlint(Ng, vW, V, uCoat.y, sunlit) * uCoat.x;
    glow *= 1.0 - uCoat.x * Fc;
  }
`;

/**
 * A lit surface with more to it: everything textured() takes (colour, roughness, metalness, the
 * pictures) and
 *   clearcoat           how much of a clear layer lies over it, 0 … 1 (car paint, varnished wood, a wet stone)
 *   clearcoatRoughness  how smooth that layer is (0: a mirror's glint; default 0.05)
 *   sheen               the colour of the soft light at its edges ('#000000': none): velvet, felt, a peach
 *   sheenRoughness      how wide that light is (0.5)
 */
export function physical(lights, params = {}) {
  const p = { clearcoat: 0, clearcoatRoughness: 0.05, sheen: '#000000', sheenRoughness: 0.5, ...params };
  const mat = textured(lights, params), u = mat.uniforms, pictured = mat.set;
  u.uCoat = { value: [0, 0.05, 0.5, 0] }; u.uSheen = { value: [0, 0, 0] };
  mat.fragment = mat.fragment.replace('/*more-decl*/', MORE_DECL).replace('/*more-normal*/', 'vec3 Ng = N;').replace('/*more-use*/', MORE_USE);
  mat._key = null;
  mat.set = (next = {}) => {
    pictured(next); Object.assign(p, next);
    u.uCoat.value = [Number(p.clearcoat), Number(p.clearcoatRoughness), Number(p.sheenRoughness), 0];
    u.uSheen.value = linear(p.sheen);
    return mat;
  };
  return mat.set({});
}

// ── a cartoon ─────────────────────────────────────────────────────────────────────────
const TOON_F = /* @__PURE__ */ (() => /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;
uniform float uOpacity;
uniform vec3 uToon;              // how many bands · how bright the rim is · how far in the rim reaches
${LIGHTS}
float bands(float x) {
  float s = x * uToon.x, f = floor(s), e = abs(dFdx(s)) + abs(dFdy(s));       // the step between two bands is one pixel wide: no stairs along it
  return (f + smoothstep(0.5 - e, 0.5 + e, s - f)) / uToon.x;
}
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vW), paint = uColor * vColor / PI;
  vec3 c = paint * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y);
  float sunlit = uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0;
  c += paint * uSunLight * bands(max(dot(N, uSunDir), 0.0) * sunlit);
  for (int i = 0; i < ${POINT_LIGHTS}; i++) {
    vec3 light = lampLight(i, vW, N);
    if (light.r + light.g + light.b > 0.0) c += paint * light * bands(max(dot(N, normalize(uPointPos[i].xyz - vW)), 0.0));
  }
  float rim = 1.0 - max(dot(N, V), 0.0);
  c += paint * uSunLight * (uToon.y * step(1.0 - uToon.z, rim));
  o = vec4(finish(c + uEmissive, vDepth), uOpacity);
}
`)();

/**
 * A surface drawn like a cartoon: light falls on it in flat bands with a clean step between them.
 * Everything standard() takes but roughness and metalness, and
 *   steps   how many bands from dark to lit (3)
 *   rim     a line of light round the edge of the shape, as bright as this times the sun (0: none)
 *   rimWidth how far in from the edge it reaches, 0 … 1 (0.25)
 * <Mesh material={ toon } params={ { steps: 2 } } />
 */
export function toon(lights, params = {}) {
  const p = { steps: 3, rim: 0, rimWidth: 0.25, ...params };
  const mat = standard(lights, params), u = mat.uniforms, plain = mat.set;
  u.uToon = { value: [3, 0, 0.25] };
  mat.fragment = TOON_F; mat._env = true;             // its light is its own: the surroundings are not added to it
  mat.set = (next = {}) => { plain(next); Object.assign(p, next); u.uToon.value = [Math.max(1, Number(p.steps)), Number(p.rim), Number(p.rimWidth)]; return mat; };
  return mat.set({});
}

// ── lit by a picture, and showing its normals ─────────────────────────────────────────
const FACING = /* glsl */`
in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform mat4 viewMatrix;
uniform vec3 uColor; uniform float uOpacity;
`;
const MATCAP_F = /* @__PURE__ */ (() => /* glsl */`${FACING}
uniform sampler2D tMatcap;
${LIGHTS}
void main() {
  vec3 n = normalize(mat3(viewMatrix) * normalize(vN));
  if (!gl_FrontFacing) n = -n;
  vec3 c = texture(tMatcap, n.xy * 0.495 + 0.5).rgb * uColor * vColor;
  o = vec4(uScreen > 0.5 ? toSRGB(c) : c, uOpacity);
}
`)();
const NORMAL_F = /* glsl */`${FACING}
void main() {
  vec3 n = normalize(mat3(viewMatrix) * normalize(vN));
  if (!gl_FrontFacing) n = -n;
  o = vec4(n * 0.5 + 0.5, uOpacity);
}
`;

/**
 * A surface lit by a picture: `matcap` is a picture of a ball lit the way everything should be
 * (clay, chrome, jade), a Texture with format 'srgb8'. Each point takes the colour the ball has
 * where it faces the same way. No lights are needed and none are used; fog does not touch it.
 * color multiplies it.
 */
export function matcap(lights, params = {}) {
  const p = { matcap: null, ...params };
  const mat = standard(lights, params), u = mat.uniforms, plain = mat.set;
  u.tMatcap = { value: null };
  mat.fragment = MATCAP_F; mat._env = true;
  mat.set = (next = {}) => { plain(next); Object.assign(p, next); u.tMatcap.value = p.matcap; return mat; };
  return mat.set({});
}

/** A surface that shows which way it faces: red to the right, green up, blue towards the eye. For looking at a shape's normals. */
export function normalMaterial(lights, params = {}) {
  const mat = standard(lights, params);
  mat.fragment = NORMAL_F; mat._env = true;
  return mat;
}

// ── a shape as its wires ──────────────────────────────────────────────────────────────
/**
 * The edges of a shape, as a geometry of lines: every edge (a wireframe), or only those where
 * two faces meet at more than `angle` degrees (the outline of a box, not the diagonal across each
 * side). An edge with a face on one side only is always kept. source: a triangle list, or a Geometry.
 * <Mesh geometry={ wires(box(1, 1, 1), 1) } material="basic" />
 */
export function wires(source, angle = 0) {
  const geo = source instanceof Geometry ? source : null, p = geo ? geo.attributes.position.data : source, index = geo && geo.index ? geo.index.data : null;
  const n = index ? index.length : p.length / 3, limit = Math.cos((angle * Math.PI) / 180);
  // corners in the same place are one corner, whatever the shape's own list says
  const places = new Map(), place = (i) => { const k = p[i * 3] + ',' + p[i * 3 + 1] + ',' + p[i * 3 + 2]; let v = places.get(k); if (v === undefined) places.set(k, v = places.size); return v; };
  const edges = new Map();
  for (let t = 0; t + 2 < n; t += 3) {
    const c = [index ? index[t] : t, index ? index[t + 1] : t + 1, index ? index[t + 2] : t + 2];
    const ax = p[c[1] * 3] - p[c[0] * 3], ay = p[c[1] * 3 + 1] - p[c[0] * 3 + 1], az = p[c[1] * 3 + 2] - p[c[0] * 3 + 2], bx = p[c[2] * 3] - p[c[0] * 3], by = p[c[2] * 3 + 1] - p[c[0] * 3 + 1], bz = p[c[2] * 3 + 2] - p[c[0] * 3 + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const l = Math.hypot(nx, ny, nz);
    if (!l) continue;                                  // a triangle with no area has no edges worth drawing
    nx /= l; ny /= l; nz /= l;
    for (let e = 0; e < 3; e++) {
      const a = c[e], b = c[(e + 1) % 3], ia = place(a), ib = place(b);
      if (ia === ib) continue;
      const key = ia < ib ? ia * 4294967296 + ib : ib * 4294967296 + ia, had = edges.get(key);
      if (!had) edges.set(key, { a, b, nx, ny, nz, keep: true });
      else had.keep = angle <= 0 || had.nx * nx + had.ny * ny + had.nz * nz < limit;
    }
  }
  const out = [];
  for (const e of edges.values()) if (e.keep) out.push(p[e.a * 3], p[e.a * 3 + 1], p[e.a * 3 + 2], p[e.b * 3], p[e.b * 3 + 1], p[e.b * 3 + 2]);
  return new Geometry({ attributes: { position: { data: new Float32Array(out) } }, mode: 'lines' });
}
