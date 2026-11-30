// @clarity-js/gl — shadows from a light with an area.
//
//   import { Scene, AreaLight, areaShadows } from '@clarity-js/gl'
//   <Scene>
//     <AreaLight position={ [0, 3, 0] } target={ [0, 0, 0] } width={ 2 } height={ 1 } intensity={ 4 } shadows={ areaShadows } />
//   </Scene>
//
//   areaShadows(lights, renderer, root, { which: [panel] })      by hand, before the scene is drawn
//
// (A page that never asks does not carry the code.) A light with a size throws a shadow with a
// soft edge: sharp where a thing touches what it shades, wider the further the thing stands from
// it and the larger the light. Each light that casts looks at the scene from its middle, to its
// front, and keeps how far the nearest thing is in every direction: a tile of one shared map, a
// tile a light. A surface then asks two things of that map, looking round itself along its own
// plane (so that it never mistakes itself for what stands in the way): of the things between me
// and the light, how far from the light are they, on average? From that and the light's size
// comes how wide the soft edge is here; and then: looking round by that width, how much of the
// light is left uncovered?
//
// It is an estimate, the one games use: the light sees the scene from its middle only, so a
// thing much smaller than the light throws a shadow somewhat too dark, and what is beside or
// behind the light, outside what its map sees (150° across), is not shaded by it.

import { Camera } from './gl.js';
import { depthMaterial } from './lit.js';
import { AREA_LIGHTS } from './arealight.js';

const kept = new WeakMap();
const decl = (taps) => /* glsl */`
uniform sampler2D tAreaShadow;                 // how far the nearest thing is from each light that casts: a tile each, side by side
uniform mat4 uAreaVP[${AREA_LIGHTS}];
uniform vec4 uAreaCast[${AREA_LIGHTS}];        // 1: it casts · how far to step off the surface before asking · the nearest its map sees · the furthest
uniform vec2 uAreaMap;                         // texels across a tile · how wide a tile sees at distance one
float areaFar(int i, vec4 c, vec4 k) {         // at a point as the light's map sees it: how far the nearest thing there is; nothing there: further than anything
  vec3 s = c.xyz / c.w * 0.5 + 0.5;
  if (c.w <= k.z || s.x <= 0.0 || s.x >= 1.0 || s.y <= 0.0 || s.y >= 1.0) return 1e9;
  float z = texture(tAreaShadow, vec2((float(i) + s.x) / ${AREA_LIGHTS}.0, s.y)).x;
  return 2.0 * k.z * k.w / (k.w + k.z - (z * 2.0 - 1.0) * (k.w - k.z));
}
float areaShade(int i, vec3 P, vec3 N) {
  vec4 k = uAreaCast[i];
  if (k.x < 0.5) return 1.0;
  vec3 Q = P + N * k.y, T = normalize(abs(N.y) < 0.99 ? cross(N, vec3(0.0, 1.0, 0.0)) : cross(N, vec3(1.0, 0.0, 0.0))), B = cross(N, T);
  float size = max(length(uAreaX[i].xyz), length(uAreaY[i].xyz)), here = (uAreaVP[i] * vec4(Q, 1.0)).w;
  if (here <= k.z) return 1.0;
  float turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum = 0.0, n = 0.0;
  // what stands between this point and the light, looked for as far round as the light is wide: how far from the light, on average
  for (int t = 0; t < ${taps}; t++) {
    float r = sqrt((float(t) + 0.5) / ${taps}.0) * size, a = float(t) * 2.3999632 + turn;
    vec4 c = uAreaVP[i] * vec4(Q + (T * cos(a) + B * sin(a)) * r, 1.0);
    float d = areaFar(i, c, k);
    if (d < c.w - k.y) { sum += d; n += 1.0; }
  }
  if (n < 0.5) return 1.0;
  // the soft edge: as wide as the light, times how far behind the thing this point is for how far the thing is from the light;
  // never narrower than a texel and a half of the map is here
  float block = sum / n, wide = clamp(size * (here - block) / block, 1.5 * here * uAreaMap.y / uAreaMap.x, size * 4.0), lit = 0.0;
  for (int t = 0; t < ${taps}; t++) {
    float r = sqrt((float(t) + 0.5) / ${taps}.0) * wide, a = float(t) * 2.3999632 + turn + 1.3;
    vec4 c = uAreaVP[i] * vec4(Q + (T * cos(a) + B * sin(a)) * r, 1.0);
    if (areaFar(i, c, k) >= c.w - k.y) lit += 1.0;
  }
  return lit / ${taps}.0;
}
`;
// where it goes into the area lights' own lines (arealight.js): declared before them, and each light's light dimmed by it
const BEFORE = 'vec3 areaLit(', FROM = 'vec3 light = uAreaLight[i].rgb;', TO = 'vec3 light = uAreaLight[i].rgb * areaShade(i, P, N);';

/**
 * Draw the shadow maps of the area lights in `which` (what areaLight() gave), and let their light be shaded by them. Call it
 * before the scene is drawn, every time something that casts has moved; a light left out of `which` casts none.
 *   size      a tile's width in texels (512); every light that casts has one
 *   layers    meshes whose `layers` share a bit cast (2, as the sun's and the lamps' shadows)
 *   bias      how far to step off a surface before asking, in the world's units (0.03)
 *   near, far how near and how far a light's map sees (0.05, 40)
 *   samples   how many places a surface looks at, twice over (16; fixed by the first call)
 */
export function areaShadows(lights, renderer, root, { which = [], size = 512, layers = 2, bias = 0.03, near = 0.05, far = 40, samples = 16 } = {}) {
  const area = lights._area;
  if (!area) return lights;                              // no area light was ever made with these lights
  let s = kept.get(lights);
  if (!s) {
    const boxes = { tAreaShadow: { value: null }, uAreaVP: { value: new Float32Array(AREA_LIGHTS * 16) }, uAreaCast: { value: new Float32Array(AREA_LIGHTS * 4) }, uAreaMap: { value: [size, 1] } }, lines = decl(Math.max(1, samples | 0));
    Object.assign(lights.uniforms, boxes);
    // the materials made with these lights, those there are and those still to be made, are given the lines (after the area lights' own)
    const add = (m) => {
      if (!m.fragment || m.fragment.includes('areaShade(') || !m.fragment.includes(BEFORE) || !m.fragment.includes(FROM)) return;
      m.fragment = m.fragment.replace(BEFORE, lines + BEFORE).replace(FROM, TO); m._key = null;
      Object.assign(m.uniforms, boxes);
    };
    const before = lights._env;
    lights._env = (m) => { before?.(m); add(m); };
    for (const ref of lights._lit) { const m = ref.deref(); if (m) add(m); }
    s = { boxes, size: 0, of: null, target: null, cameras: Array.from({ length: AREA_LIGHTS }, () => new Camera()), depth: depthMaterial(), dispose() { s.target?.dispose(); s.target = null; s.size = 0; boxes.uAreaCast.value.fill(0); } };
    kept.set(lights, s);
    lights._owned.add(s);
  }
  if (s.size !== size || s.of !== renderer) {
    s.target?.dispose();
    s.target = renderer.target(size * AREA_LIGHTS, size, { format: 'rgba8', depth: 'texture', filter: 'nearest' });
    s.size = size; s.of = renderer;
  }
  const { boxes } = s, cast = boxes.uAreaCast.value, at = area.boxes.uAreaAt.value, X = area.boxes.uAreaX.value, Y = area.boxes.uAreaY.value, angle = 150;
  cast.fill(0);
  renderer.setTarget(s.target); renderer.clear(0, 0, 0, 0);
  for (const light of which) {
    const slot = area.slots.indexOf(light), o = slot * 4;
    if (slot < 0 || at[o + 3] < 0.5) continue;           // not one of these lights' own, or dark
    // from its middle, to its front, its top up: the way its face looks (across × up)
    const p = [at[o], at[o + 1], at[o + 2]], f = [X[o + 1] * Y[o + 2] - X[o + 2] * Y[o + 1], X[o + 2] * Y[o] - X[o] * Y[o + 2], X[o] * Y[o + 1] - X[o + 1] * Y[o]], cam = s.cameras[slot];
    cam.perspective(angle, 1, near, far);
    cam.place(p, [p[0] + f[0], p[1] + f[1], p[2] + f[2]], [Y[o], Y[o + 1], Y[o + 2]]);
    renderer.viewport(slot * size, 0, size, size);
    renderer.render(root, cam, { override: s.depth, layers });
    boxes.uAreaVP.value.set(cam.viewProjection, slot * 16);
    cast.set([1, bias, near, far], o);
  }
  renderer.viewport();
  boxes.tAreaShadow.value = s.target.depthTexture;
  boxes.uAreaMap.value = [size, 2 * Math.tan(angle * Math.PI / 360)];
  return lights;
}
