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
#ifdef COAT_MAP
uniform sampler2D tCoatMap; uniform vec2 uCoatMap;       // a picture of the coat: its red is how much (where x is 1), its green how rough (where y is 1)
#endif
#ifdef FILM_MAP
uniform sampler2D tFilmMap; uniform vec3 uFilmMap;       // a picture of the film: its red is how much (x), its green how thick, from z nanometres up (y)
#endif
#ifdef BRUSH_MAP
uniform sampler2D tBrushMap;                             // a picture of the brushing: red and green are its direction along the picture's u and v (0.5 is none), blue how much
#endif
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
// A film thinner than light is long (oil on water, a soap bubble, a beetle's back) throws light
// back from its top and from its bottom, and the two meet again a little out of step: by how
// much depends on the film's thickness, the angle, and the colour of the light, so some colours
// are strengthened and others cancelled. What comes back, for the three kinds of cell in the eye
// (each answers a band of colours, here a bell curve), summed over every time the light goes
// back and forth in the film (two times are enough): Belcour and Barla's sum (2017), as the glTF
// extension for iridescence uses it. cos1: how squarely the surface is seen; nm: the film's thickness.
const FILM_DECL = /* glsl */`
uniform vec4 uFilm;              // a film on the surface: how much · how it bends light · its thickness in nm
uniform vec4 uBrush;             // glints drawn out: how much · the direction they are drawn out along, as cos and sin of its turn from the picture's u
#ifdef GLINTS
// how much of one light a surface sends on to the eye as a glint, before the share it throws back:
// rougher along T (at) than along B (ab), or as rough both ways (then it is the round glint of glint())
float glintShare(vec3 L, vec3 N, vec3 V, vec3 T, vec3 B, float at, float ab) {
  float NdL = dot(N, L);
  if (NdL <= 0.0) return 0.0;
  vec3 H = normalize(L + V);
  float NdV = max(dot(N, V), 1e-4), NdH = max(dot(N, H), 0.0), TH = dot(T, H) / at, BH = dot(B, H) / ab, k = TH * TH + BH * BH + NdH * NdH;
  float vis = 0.5 / max(NdL * length(vec3(at * dot(T, V), ab * dot(B, V), NdV)) + NdV * length(vec3(at * dot(T, L), ab * dot(B, L), NdL)), 1e-5);
  return NdL * vis / (PI * at * ab * k * k);
}
// one light's glint as this surface gives it, less the round, bare one shade() has already put in.
// seen: what the film throws back (rgb) and how much of the surface it covers (a)
vec3 glintMore(vec3 L, vec3 light, vec3 N, vec3 V, vec3 T, vec3 B, vec3 f0, float at, float ab, vec4 seen) {
  float s = glintShare(L, N, V, T, B, at, ab);
  if (s <= 0.0) return vec3(0.0);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - max(dot(V, normalize(L + V)), 0.0), 5.0);
#ifdef ANISOTROPY
  return light * mix(F, seen.rgb, seen.a) * s - glint(L, light, N, V, vec3(0.0), f0, ab * ab);
#else
  return light * (seen.rgb - F) * (seen.a * s);
#endif
}
#endif
#ifdef IRIDESCENCE
// what the eye makes of light whose two reflections are this far out of step (nm), for red, green and blue
vec3 filmEye(float gap, vec3 turn) {
  float ph = 6.2831853 * gap * 1e-9;
  vec3 wide = vec3(4.3278e9, 9.3046e9, 6.6121e9);
  vec3 xyz = vec3(5.4856e-13, 4.4201e-13, 5.2481e-13) * sqrt(6.2831853 * wide) * cos(vec3(1.6810e6, 1.7953e6, 2.2084e6) * ph + turn) * exp(-ph * ph * wide);
  xyz.x += 9.7470e-14 * sqrt(6.2831853 * 4.5282e9) * cos(2.2399e6 * ph + turn.x) * exp(-4.5282e9 * ph * ph);
  xyz /= 1.0685e-7;
  return vec3(3.2404542 * xyz.x - 1.5371385 * xyz.y - 0.4985314 * xyz.z, -0.9692660 * xyz.x + 1.8760108 * xyz.y + 0.0415560 * xyz.z, 0.0556434 * xyz.x - 0.2040259 * xyz.y + 1.0572252 * xyz.z);
}
// the share of light a surface throws back with a thin film on it: light mirrored by the film's top meets
// light mirrored where the film ends, in step for some colours and out of step for others
vec3 filmColour(float cos1, float ior, float nm, vec3 f0) {
  float n2 = mix(1.0, ior, smoothstep(0.0, 0.03, nm)), sin2 = (1.0 - cos1 * cos1) / (n2 * n2);
  if (sin2 > 1.0) return vec3(1.0);
  float cos2 = sqrt(1.0 - sin2), r0 = (n2 - 1.0) / (n2 + 1.0);
  float top = r0 * r0 + (1.0 - r0 * r0) * pow(1.0 - cos1, 5.0), through = 1.0 - top;       // thrown back by the film's top, and let through it
  vec3 root = sqrt(clamp(f0, 0.0, 0.9999)), under = (1.0 + root) / (1.0 - root);                // how what is under the film bends light, from how much it throws back
  vec3 r1 = (under - n2) / (under + n2); r1 *= r1;
  vec3 bottom = r1 + (1.0 - r1) * pow(1.0 - cos2, 5.0);                                         // thrown back where the film meets what is under it
  vec3 turn = vec3(n2 < 1.0 ? 0.0 : 3.14159265) + vec3(under.x < n2 ? 3.14159265 : 0.0, under.y < n2 ? 3.14159265 : 0.0, under.z < n2 ? 3.14159265 : 0.0);
  vec3 both = clamp(top * bottom, 0.0, 0.9999), each = sqrt(both), back = through * through * bottom / (1.0 - both);
  vec3 sum = top + back, more = back - through;
  float gap = 2.0 * n2 * nm * cos2;
  more *= each; sum += more * 2.0 * filmEye(gap, turn);
  more *= each; sum += more * 2.0 * filmEye(2.0 * gap, 2.0 * turn);
  return clamp(sum, 0.0, 1.0);        // colours no screen can show come out of this: never less than nothing thrown back, nor more than arrives
}
#endif
`;
const FILM_USE = /* glsl */`
#ifdef GLINTS
  {
    vec3 f0g = mix(vec3(0.04) + uF0More, base.rgb, metal), T = normalize(cross(abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), N));
    float ab = max(rough, 0.0525); ab *= ab;
    float at = ab, NdVg = max(dot(N, V), 1e-4), brush = 0.0;
    vec4 seen = vec4(0.0);
#ifdef ANISOTROPY
    // which way the glints are drawn out: along the picture's u on the surface, turned as asked; with no picture laid on the shape, level round it
    vec3 q1 = dFdx(vW), q2 = dFdy(vW); vec2 e1 = dFdx(vUv), e2 = dFdy(vUv);
    vec3 Tu = cross(q2, N) * e1.x + cross(N, q1) * e2.x; Tu -= N * dot(N, Tu);
    if (dot(Tu, Tu) > 1e-14) T = normalize(Tu);
    vec2 way = uBrush.yz; brush = uBrush.x;
#ifdef BRUSH_MAP
    // a picture says which way at each place (red along its u, green along its v), then the turn asked for; its blue is how much
    vec3 bm = texture(tBrushMap, vUv).rgb; vec2 own = bm.rg * 2.0 - 1.0;
    if (dot(own, own) > 1e-4) { own = normalize(own); way = vec2(own.x * uBrush.y - own.y * uBrush.z, own.x * uBrush.z + own.y * uBrush.y); }
    brush *= bm.b;
#endif
    T = T * way.x + cross(N, T) * way.y;
    at = mix(ab, 1.0, brush * brush);
#endif
    vec3 B = cross(N, T);
#ifdef IRIDESCENCE
    vec2 film = vec2(uFilm.x, uFilm.z);
#ifdef FILM_MAP
    vec4 fm = texture(tFilmMap, vUv);
    film = vec2(film.x * mix(1.0, fm.r, uFilmMap.x), mix(film.y, mix(uFilmMap.z, film.y, fm.g), uFilmMap.y));
#endif
    seen = vec4(filmColour(NdVg, uFilm.y, film.y, f0g), film.x);
#endif
    c += glintMore(uSunDir, uSunLight * sunlit, N, V, T, B, f0g, at, ab, seen);
    for (int i = 0; i < ${POINT_LIGHTS}; i++) {
      vec3 light = lampLight(i, vW, N);
      if (light.r + light.g + light.b > 0.0) c += glintMore(normalize(uPointPos[i].xyz - vW), light, N, V, T, B, f0g, at, ab, seen);
    }
    // a metal mirrors the sky and the ground (shade() has put that in): the film colours it; on anything else it can only add
    c += max(seen.rgb - f0g, -f0g * metal) * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * mix(reflect(-V, N).y, N.y, rough)) * (seen.a * open / PI);
#ifdef ENV
    // the surroundings it mirrors: envLight()'s own fit says what share of them goes by what the surface throws back
    vec4 r4 = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
    vec2 fit = vec2(-1.04, 1.04) * (min(r4.x * r4.x, exp2(-9.28 * NdVg)) * r4.x + r4.y) + r4.zw;
    vec3 far = envMirror(reflect(-V, N), rough);
#ifdef ANISOTROPY
    // drawn out the same way: as if the surface leaned towards the eye across the brushing
    vec3 drawn = envMirror(reflect(-V, normalize(mix(N, cross(cross(B, V), B), brush * clamp(5.0 * rough, 0.0, 1.0)))), rough);
    c += (drawn - far) * (f0g * fit.x + fit.y) * (uEnv.x * open);
    far = drawn;
#endif
    c += far * (seen.rgb - f0g) * (seen.a * fit.x * uEnv.x * open);
#endif
  }
#endif
`;
const MORE_USE = FILM_USE + /* glsl */`
  if (uSheen.r + uSheen.g + uSheen.b > 0.0) c += uSheen * sheenGlint(N, vW, V, uCoat.z, sunlit);
  vec2 coat = uCoat.xy;
#ifdef COAT_MAP
  { vec4 cm = texture(tCoatMap, vUv); coat *= vec2(mix(1.0, cm.r, uCoatMap.x), mix(1.0, cm.g, uCoatMap.y)); }
#endif
  if (coat.x > 0.0) {
    float Fc = 0.04 + 0.96 * pow(1.0 - max(dot(Ng, V), 0.0), 5.0);
    c = c * (1.0 - coat.x * Fc) + coatGlint(Ng, vW, V, coat.y, sunlit) * coat.x;
    glow *= 1.0 - coat.x * Fc;
  }
`;

/**
 * A lit surface with more to it: everything textured() takes (colour, roughness, metalness, the
 * pictures) and
 *   clearcoat           how much of a clear layer lies over it, 0 … 1 (car paint, varnished wood, a wet stone)
 *   clearcoatRoughness  how smooth that layer is (0: a mirror's glint; default 0.05)
 *   sheen               the colour of the soft light at its edges ('#000000': none): velvet, felt, a peach
 *   sheenRoughness      how wide that light is (0.5)
 *   iridescence         how much of a film of colours lies on it, 0 … 1 (oil on water, a soap bubble, a beetle)
 *   iridescenceIOR      how strongly that film bends light (1.3)
 *   iridescenceThickness  how thick it is, in nanometres (400): the colours go round as it grows, and with the angle it is seen at
 *   anisotropy          how far its glints are drawn out one way, 0 … 1 (brushed metal, hair, a record)
 *   anisotropyRotation  which way: the angle from the direction of the picture's u, in radians (with no picture laid on the shape: from level)
 *   anisotropyMap       a picture of the brushing, for a direction that changes over the surface (a turned knob, a pan's bottom, combed hair):
 *                       its red and green are the direction along the picture's u and v (0.5 is none; both at 0.5: the direction above),
 *                       turned by anisotropyRotation; its blue is how much, times anisotropy. Not a picture of colours: load it with srgb: false
 *   ior                 how strongly the stuff bends light (1.5: glass, plastic, paint; water 1.33, diamond 2.4): what it throws back,
 *                       seen square on, follows from it (4 % at 1.5). A metal throws back its own colour whatever this says
 *   specular, specularColor  that share made weaker (0 … 1) and coloured ('#ffffff'): a surface with no shine of its own has specular 0
 *   clearcoatMap        a picture of the coat: its red is how much of it there is (times clearcoat). clearcoatRoughnessMap: its green is
 *                       how rough (times clearcoatRoughness). Give the same picture to both, or one of the two
 *   iridescenceMap      a picture of the film: its red is how much of it there is. iridescenceThicknessMap: its green is how thick, from
 *                       iridescenceThicknessMinimum (100) where it is black to iridescenceThickness where it is white. The same picture, or one
 * (The two pictures of a pair are read as one: where both are given and differ, the first is the one used.)
 */
export function physical(lights, params = {}) {
  const p = { clearcoat: 0, clearcoatRoughness: 0.05, sheen: '#000000', sheenRoughness: 0.5, iridescence: 0, iridescenceIOR: 1.3, iridescenceThickness: 400, iridescenceThicknessMinimum: 100, anisotropy: 0, anisotropyRotation: 0,
    ior: 1.5, specular: 1, specularColor: '#ffffff', clearcoatMap: null, clearcoatRoughnessMap: null, iridescenceMap: null, iridescenceThicknessMap: null, anisotropyMap: null, ...params };
  const mat = textured(lights, params), u = mat.uniforms, pictured = mat.set;
  u.uCoat = { value: [0, 0.05, 0.5, 0] }; u.uSheen = { value: [0, 0, 0] }; u.uFilm = { value: [0, 1.3, 400, 0] }; u.uBrush = { value: [0, 1, 0, 0] };
  u.uF0More = { value: [0, 0, 0] };                     // this surface's own: every other throws back 0.04
  u.tCoatMap = { value: null }; u.uCoatMap = { value: [0, 0] }; u.tFilmMap = { value: null }; u.uFilmMap = { value: [0, 0, 100] }; u.tBrushMap = { value: null };
  mat.fragment = mat.fragment.replace('/*more-decl*/', MORE_DECL + FILM_DECL).replace('/*more-normal*/', 'vec3 Ng = N;').replace('/*more-use*/', MORE_USE);
  mat._key = null;
  mat.set = (next = {}) => {
    pictured(next); Object.assign(p, next);
    u.uCoat.value = [Number(p.clearcoat), Number(p.clearcoatRoughness), Number(p.sheenRoughness), 0];
    u.uSheen.value = linear(p.sheen);
    // a film with no thickness is no film
    const film = Number(p.iridescenceThickness) > 0 ? Math.min(1, Math.max(0, Number(p.iridescence) || 0)) : 0;
    const brush = Math.min(1, Math.max(0, Number(p.anisotropy) || 0)), turn = Number(p.anisotropyRotation) || 0;
    u.uFilm.value = [film, Math.max(1, Number(p.iridescenceIOR) || 1), Math.max(0, Number(p.iridescenceThickness) || 0), 0];
    u.uBrush.value = [brush, Math.cos(turn), Math.sin(turn), 0];
    // what it throws back, seen square on: from how its stuff bends light, weakened and coloured as asked
    const n = Math.max(1, Number(p.ior) || 1.5), back = ((n - 1) / (n + 1)) ** 2 * Math.min(1, Math.max(0, Number(p.specular ?? 1))), tint = linear(p.specularColor);
    u.uF0More.value = [Math.min(1, back * tint[0]) - 0.04, Math.min(1, back * tint[1]) - 0.04, Math.min(1, back * tint[2]) - 0.04];
    // pictures of the coat and of the film
    const coatMap = p.clearcoatMap || p.clearcoatRoughnessMap, filmMap = p.iridescenceMap || p.iridescenceThicknessMap;
    u.tCoatMap.value = coatMap || null; u.uCoatMap.value = [p.clearcoatMap ? 1 : 0, p.clearcoatRoughnessMap ? 1 : 0];
    u.tFilmMap.value = filmMap || null; u.uFilmMap.value = [p.iridescenceMap ? 1 : 0, p.iridescenceThicknessMap ? 1 : 0, Math.max(0, Number(p.iridescenceThicknessMinimum) || 0)];
    // a film or a brushing that is there is lines in the shader: a surface with neither does not pay for them; nor for a picture it has not
    const brushMap = brush > 0 ? p.anisotropyMap || null : null;
    u.tBrushMap.value = brushMap;
    const d = { ...(mat.defines || {}) }, had = !!d.IRIDESCENCE + 2 * !!d.ANISOTROPY + 4 * !!d.COAT_MAP + 8 * !!d.FILM_MAP + 16 * !!d.BRUSH_MAP;
    delete d.IRIDESCENCE; delete d.ANISOTROPY; delete d.GLINTS; delete d.COAT_MAP; delete d.FILM_MAP; delete d.BRUSH_MAP;
    if (film > 0) d.IRIDESCENCE = d.GLINTS = 1;
    if (brush > 0) d.ANISOTROPY = d.GLINTS = 1;
    if (coatMap) d.COAT_MAP = 1;
    if (filmMap && film > 0) d.FILM_MAP = 1;
    if (brushMap) d.BRUSH_MAP = 1;
    if (had !== (film > 0) + 2 * (brush > 0) + 4 * !!coatMap + 8 * !!(filmMap && film > 0) + 16 * !!brushMap) { mat.defines = d; mat._key = null; }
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
