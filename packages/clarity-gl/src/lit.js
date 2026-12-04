// @clarity-js/gl — light. One small set of lights that every lit surface shares, the GLSL that
// adds them up, and two ready-made materials (standard: lit; basic: its own colour).
//
//   const lights = createLights();
//   lights.sky('#7d92ff', '#0b0b18', 0.55);
//   lights.sun([7, 16, 9], '#ffffff', 1.7);
//   const m = standard(lights, { color: '#bff8ff', emissive: '#19c8ff', emissiveIntensity: 0.9, roughness: 0.25 });
//
// Your own shader can use the same lights: put ${LIGHTS} in its fragment, pass `lights.uniforms`
// along with your own, and call shade(albedo, N, P, V, roughness, metalness), then finish(colour, depth).
// shade() takes two more when you have them: how much of the sun reaches the point (sunShadow(P, N)), and
// how open the point is to the sky (1: all of it; less in a crease: what an occlusion map holds).
// <Scene> makes one set of lights itself and its <Mesh> and <…Light> components use it.

import { material, Camera } from './gl.js';
import { mat4 } from './math.js';
import { GLSL } from './fx.js';

/** How many lamps (point and spot lights) a set of lights has. */
export const POINT_LIGHTS = 8;
/** How many tiles the lamps' shadow map may have: a cone takes one, a lamp that shines all round takes six, and every lamp can have its own. */
export const LAMP_TILES = POINT_LIGHTS * 6;
/** The six ways a lamp that shines all round looks, the way that is up in each, and how wide each look is (a little over a quarter turn: a shadow's soft edge looks past the edge of its tile). */
export const LAMP_WAYS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const lampUp = (d) => (Math.abs(d[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0]);
export const LAMP_FOV = 94;
/**
 * Which of the six a point is seen by, and where in that look it is: `v` is from the lamp to the point. → [right, up,
 * how far along the look, which look]. The shader's own copy of this is written from the same table (below), so the
 * two cannot drift apart; lamps.js draws each look with a camera placed by the same ways and ups.
 */
const lampSides = LAMP_WAYS.map((d) => {
  const up = lampUp(d), z = [-d[0], -d[1], -d[2]];
  const x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return [x, y, d];
});
export function lampSide(v) {
  const a = [Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])];
  const f = a[0] >= a[1] && a[0] >= a[2] ? (v[0] > 0 ? 0 : 1) : a[1] >= a[2] ? (v[1] > 0 ? 2 : 3) : (v[2] > 0 ? 4 : 5), s = lampSides[f];
  return [s[0][0] * v[0] + s[0][1] * v[1] + s[0][2] * v[2], s[1][0] * v[0] + s[1][1] * v[1] + s[1][2] * v[2], s[2][0] * v[0] + s[2][1] * v[1] + s[2][2] * v[2], f];
}
const lampSideGLSL = /* @__PURE__ */ (() => {
  const term = (axis) => { const k = axis.findIndex((c) => Math.abs(c) > 0.5); return (axis[k] < 0 ? '-' : '') + 'v.' + 'xyz'[k]; };
  const one = lampSides.map((s, f) => `{ q = vec3(${term(s[0])}, ${term(s[1])}, ${term(s[2])}); f = ${f}.0; }`);
  return `if (a.x >= a.y && a.x >= a.z) { if (v.x > 0.0) ${one[0]} else ${one[1]} } else if (a.y >= a.z) { if (v.y > 0.0) ${one[2]} else ${one[3]} } else { if (v.z > 0.0) ${one[4]} else ${one[5]} }`;
})();

/** '#rrggbb', 0xrrggbb, a CSS-style short hex, or [r, g, b] already in 0…1 → [r, g, b] as written (what a screen shows). */
export function rgb(c) {
  if (Array.isArray(c) || ArrayBuffer.isView(c)) return [c[0], c[1], c[2]];
  let n = c;
  if (typeof c === 'string') { let h = c.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; n = parseInt(h, 16); }
  n = Number(n) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
/** A colour as written → the linear light shaders add up. Arrays are taken as linear already (so lights can be brighter than 1). */
export function linear(c) {
  if (Array.isArray(c) || ArrayBuffer.isView(c)) return [c[0], c[1], c[2]];
  return rgb(c).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
}

/** The other way: a colour as it will show on a screen. Arrays are linear light and get encoded; anything else is already written that way. */
function written(c) {
  if (Array.isArray(c) || ArrayBuffer.isView(c)) return [c[0], c[1], c[2]].map((v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  return rgb(c);
}

/**
 * The lights in GLSL. shade() adds the sky, the sun (with its shadow), and the small lamps on a
 * surface: matte colour plus a GGX highlight. finish() fades the result into the fog and, when
 * the picture goes straight to the screen, tone-maps and encodes it.
 * (This and the two fragments below are built by calls marked pure, so a page that lights its
 * own surfaces does not carry them.)
 */
// The lamps (what the shader below is told, kept out of its text so that a page does not carry it):
//   uPointDir   the way a lamp shines, and the cosine of the edge of its cone (-2: it shines all round)
//   uPointCone  a cone: the cosine where it is at full strength; a lamp all round with a shadow: its near · its far ·
//               how many tiles it has (0: no shadow, 1: a cone, 6: all round) · how far to step off the surface
//   uLampVP     the world as a cone sees it, a lamp to each; uLampTile: a lamp's tile, its corner, width and height
//               (a lamp all round: the first of its six, three to a row, two rows);
//   uLampMap    how many texels a tile is across
// lampShadow(i, k, P, N): a lamp that shines all round has a tile for each of six ways; the one that looks the way
// the point lies from the lamp is asked, and where the point is in it is worked out from the lamp's place alone,
// so eight such lamps need no more numbers than eight cones do.
// lampLight(i, P, N): what lamp i sends to P (nothing when it is off, out of reach, outside its cone or in
// shadow); it comes from normalize(uPointPos[i].xyz - P).
export const LIGHTS = /* @__PURE__ */ (() => /* glsl */`
uniform vec3 uSkyLight;          // light from above and from below: colour × strength
uniform vec3 uGroundLight;
uniform vec3 uSunDir;            // towards the sun
uniform vec3 uSunLight;
uniform mat4 uSunVP[4];          // the world as the sun sees it: one for each cascade of its shadow (one, when there are none)
uniform vec4 uSunTile[4];        // the part of the map a cascade is drawn in: its corner and its width, and how much further to step off the surface there
uniform sampler2DShadow tSunShadow;
uniform vec3 uSunShadow;         // how many cascades (0: the sun casts no shadows) · one texel · how far to step off the surface
uniform vec4 uPointPos[${POINT_LIGHTS}];        // where a lamp is, and how far it reaches (0: no limit)
uniform vec4 uPointLight[${POINT_LIGHTS}];      // its colour × strength, and how fast it fades
uniform vec4 uPointDir[${POINT_LIGHTS}];
uniform vec4 uPointCone[${POINT_LIGHTS}];
uniform mat4 uLampVP[${POINT_LIGHTS}];           // what a cone sees of the scene, for its shadow
uniform vec4 uLampTile[${POINT_LIGHTS}];         // a lamp's tile in the shadow map; for a lamp all round, the first of its six (three to a row)
uniform vec3 uF0More;                           // a surface that is not a metal throws back 0.04 of the light, seen square on (glass, plastic, paint): this much more, or less (physical(): ior, specular)
uniform sampler2DShadow tLampShadow;
uniform float uLampMap;
uniform vec3 uFogColor;
uniform vec3 uFog;               // near, far (0: none), density
uniform float uScreen;           // 1: this picture goes straight to the screen
${GLSL.acesHill}
${GLSL.srgb}
const float PI = 3.14159265;
vec3 glint(vec3 L, vec3 light, vec3 N, vec3 V, vec3 matte, vec3 f0, float a2) {
  float NdL = dot(N, L);
  if (NdL <= 0.0) return vec3(0.0);
  vec3 H = normalize(L + V);
  float NdV = max(dot(N, V), 1e-4), NdH = max(dot(N, H), 0.0), VdH = max(dot(V, H), 0.0);
  float d = NdH * NdH * (a2 - 1.0) + 1.0;
  float D = a2 / (PI * d * d);
  float vis = 0.5 / max(NdL * sqrt(a2 + (1.0 - a2) * NdV * NdV) + NdV * sqrt(a2 + (1.0 - a2) * NdL * NdL), 1e-5);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - VdH, 5.0);
  return light * NdL * (matte / PI + F * D * vis);
}
float sunShadow(vec3 P, vec3 N) {
  int n = int(uSunShadow.x + 0.5);
  float t = uSunShadow.y * 0.75;      // four looks, each already smoothed by the GPU
  // the first cascade the point is inside is the sharpest one that has it (two texels in from the edge, where the next one's would be read);
  // in the last tenth before its edge it hands over to the next, so sharp does not turn soft along a line on the ground
  float shadow = 0.0, left = 1.0;
  for (int i = 0; i < 4; i++) {
    if (i < n && left > 0.0) {
      vec4 tile = uSunTile[i];
      vec4 c = uSunVP[i] * vec4(P + N * (uSunShadow.z * tile.w), 1.0);
      vec3 s = c.xyz / c.w * 0.5 + 0.5;
      float m = n > 1 ? 2.0 * uSunShadow.y / tile.z : 0.0;
      float edge = min(min(s.x - m, 1.0 - m - s.x), min(s.y - m, 1.0 - m - s.y));
      if (edge > 0.0 && s.z < 1.0) {
        vec2 at = tile.xy + s.xy * tile.z;
        float here = 0.25 * (texture(tSunShadow, vec3(at + vec2(-t, -t), s.z)) + texture(tSunShadow, vec3(at + vec2(t, -t), s.z))
                           + texture(tSunShadow, vec3(at + vec2(-t, t), s.z)) + texture(tSunShadow, vec3(at + vec2(t, t), s.z)));
        float w = i < n - 1 ? clamp(edge * 10.0, 0.0, 1.0) : 1.0;
        shadow += left * w * here; left *= 1.0 - w;
      }
    }
  }
  return shadow + left;               // what no cascade answers for is in the light
}
float lampShadow(int i, vec4 k, vec3 P, vec3 N) {
  int n = int(k.z + 0.5);
  if (n == 0) return 1.0;
  vec4 tile = uLampTile[i];
  vec3 s;
  if (n > 1) {
    // a lamp all round: which of its six looks the point is in, and where in it, from the lamp's place alone
    vec3 v = P + N * k.w - uPointPos[i].xyz, a = abs(v), q = vec3(0.0);
    float f = 0.0;
    ${lampSideGLSL}
    if (q.z <= 0.0) return 1.0;
    float span = k.y - k.x;                        // its near in x, its far in y
    s = vec3(q.xy * (${(1 / Math.tan(LAMP_FOV * Math.PI / 360)).toFixed(8)} / q.z), (k.y + k.x) / span - 2.0 * k.y * k.x / (span * q.z)) * 0.5 + 0.5;
    tile.xy += vec2(mod(f, 3.0), floor(f / 3.0)) * tile.zw;
  } else {
    vec4 c = uLampVP[i] * vec4(P + N * k.w, 1.0);
    if (c.w <= 0.0) return 1.0;
    s = c.xyz / c.w * 0.5 + 0.5;
  }
  if (s.z >= 1.0) return 1.0;
  vec2 e = tile.zw / uLampMap, at = clamp(tile.xy + s.xy * tile.zw, tile.xy + e, tile.xy + tile.zw - e);
  e *= 0.75;
  return 0.25 * (texture(tLampShadow, vec3(at + vec2(-e.x, -e.y), s.z)) + texture(tLampShadow, vec3(at + vec2(e.x, -e.y), s.z))
               + texture(tLampShadow, vec3(at + vec2(-e.x, e.y), s.z)) + texture(tLampShadow, vec3(at + e, s.z)));
}
vec3 lampLight(int i, vec3 P, vec3 N) {
  vec3 light = uPointLight[i].rgb;
  if (light.r + light.g + light.b <= 0.0) return vec3(0.0);
  vec3 l = uPointPos[i].xyz - P; float d = length(l), reach = uPointPos[i].w, fade = 1.0 / max(pow(d, uPointLight[i].a), 0.01);
  if (reach > 0.0) { float k = clamp(1.0 - pow(d / reach, 4.0), 0.0, 1.0); fade *= k * k; }
  vec4 dir = uPointDir[i];
  if (dir.w > -1.5) {
    float inside = dot(-l / d, dir.xyz);
    if (inside <= dir.w) return vec3(0.0);
    fade *= smoothstep(dir.w, uPointCone[i].x, inside);
  }
  return light * (fade * lampShadow(i, uPointCone[i], P, N));
}
/*env-decl*/
vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {
  vec3 matte = albedo * (1.0 - metalness), f0 = mix(vec3(0.04) + uF0More, albedo, metalness);
  float a = max(roughness, 0.0525); a *= a; float a2 = a * a;
  vec3 c = matte / PI * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * N.y);
  // a metal has no colour of its own to show: it shows the sky and the ground it mirrors (blurred as it gets rougher)
  if (metalness > 0.0) c += f0 * metalness / PI * mix(uGroundLight, uSkyLight, 0.5 + 0.5 * mix(reflect(-V, N).y, N.y, roughness));
  /*env-use*/
  c *= open;
  c += glint(uSunDir, uSunLight * shadowed, N, V, matte, f0, a2);
  for (int i = 0; i < ${POINT_LIGHTS}; i++) {
    vec3 light = lampLight(i, P, N);
    if (light.r + light.g + light.b > 0.0) c += glint(normalize(uPointPos[i].xyz - P), light, N, V, matte, f0, a2);
  }
  return c;
}
vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed) { return shade(albedo, N, P, V, roughness, metalness, shadowed, 1.0); }
vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness) { return shade(albedo, N, P, V, roughness, metalness, sunShadow(P, N), 1.0); }
vec3 finish(vec3 c, float depth) {
  if (uScreen > 0.5) c = toSRGB(acesHill(c));
  float f = 1.0;
  if (uFog.y > 0.0) f = clamp((uFog.y - depth) / max(uFog.y - uFog.x, 1e-4), 0.0, 1.0);
  float d = uFog.z * depth;
  return mix(uFogColor, c, f * exp(-d * d));
}
`)();

/** One set of lights. Change them with the methods; every material made with them follows. */
export function createLights() {
  const u = {
    uSkyLight: { value: [0, 0, 0] }, uGroundLight: { value: [0, 0, 0] },
    uSunDir: { value: [0.35, 0.8, 0.45] }, uSunLight: { value: [0, 0, 0] },
    uSunVP: { value: new Float32Array(64) }, uSunTile: { value: new Float32Array([0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1]) }, tSunShadow: { value: null }, uSunShadow: { value: [0, 0, 0] },
    uPointPos: { value: new Float32Array(POINT_LIGHTS * 4) }, uPointLight: { value: new Float32Array(POINT_LIGHTS * 4) },
    uPointDir: { value: new Float32Array(POINT_LIGHTS * 4).fill(-2) }, uPointCone: { value: new Float32Array(POINT_LIGHTS * 4) },
    uLampVP: { value: new Float32Array(POINT_LIGHTS * 16) }, uLampTile: { value: new Float32Array(POINT_LIGHTS * 4) }, tLampShadow: { value: null }, uLampMap: { value: 1 },
    uFogColor: { value: [0, 0, 0] }, uFog: { value: [0, 0, 0] },
    uScreen: { value: 1 }, uF0More: { value: [0, 0, 0] },
  };
  let fogAs = null, ambient = [0, 0, 0], sky = [0, 0, 0], ground = [0, 0, 0], shadow = null, blank = null, sunFrom = [5, 10, 5], sunTo = [0, 0, 0];
  const mix = () => { for (let i = 0; i < 3; i++) { u.uSkyLight.value[i] = sky[i] + ambient[i]; u.uGroundLight.value[i] = ground[i] + ambient[i]; } };
  const lamps = Array.from({ length: POINT_LIGHTS }, () => ({ on: false, cone: false, position: [0, 0, 0], dir: [0, -1, 0], angle: 0, reach: 0 }));
  // a depth texture of one texel that says "lit": what the shaders look at while a kind of shadow is not drawn
  const lit = (renderer) => { if (!blank || blank.of !== renderer) { blank?.tex.dispose(); blank = { of: renderer, tex: renderer.texture({ width: 1, height: 1, format: 'depth', compare: true }) }; } return blank.tex; };
  const lights = {
    uniforms: u,
    /** @internal — the lit materials made with these lights, and what to do to each (env.js: light from the surroundings). */
    _lit: [], _env: null,
    /** @internal — what other modules made for these lights and must be freed with them (cascade.js: its shadow maps). */
    _owned: new Set(),
    /** @internal — where each lamp is and what it is, for what draws their shadows (lamps.js). */
    _lamps: lamps,
    /** @internal — where the sun shines from and to, for what draws it (helpers.js). */
    get _sun() { return { from: sunFrom, to: sunTo }; },
    /** @internal — the lamps cast no shadows: nothing of theirs is read, and the shaders are given something harmless to look at. */
    _lampless(renderer) { const k = u.uPointCone.value; for (let i = 0; i < POINT_LIGHTS; i++) k[i * 4 + 1] = k[i * 4 + 2] = 0; u.tLampShadow.value = lit(renderer); return lights; },
    /** Light from the whole sky and, weaker, from the ground. */
    sky(colour = '#ffffff', groundColour = '#000000', strength = 1) { sky = linear(colour).map((v) => v * strength); ground = linear(groundColour).map((v) => v * strength); mix(); return lights; },
    /** The same light from everywhere. */
    ambient(colour = '#ffffff', strength = 0) { ambient = linear(colour).map((v) => v * strength); mix(); return lights; },
    /** A far light. `from`: a point it shines from, towards `target`. */
    sun(from = [5, 10, 5], colour = '#ffffff', strength = 1, target = [0, 0, 0]) {
      const d = [from[0] - target[0], from[1] - target[1], from[2] - target[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, c = linear(colour);
      u.uSunDir.value = [d[0] / l, d[1] / l, d[2] / l]; u.uSunLight.value = [c[0] * strength, c[1] * strength, c[2] * strength];
      sunFrom = [from[0], from[1], from[2]]; sunTo = [target[0], target[1], target[2]];
      return lights;
    },
    /** Lamp number i (0 … ${POINT_LIGHTS - 1}). reach 0: it fades but never ends. strength 0 turns it off. */
    point(i, position, colour = '#ffffff', strength = 1, reach = 0, decay = 2) {
      if (i < 0 || i >= POINT_LIGHTS) return lights;
      const c = linear(colour);
      u.uPointPos.value.set([position[0], position[1], position[2], reach], i * 4);
      u.uPointLight.value.set([c[0] * strength, c[1] * strength, c[2] * strength, decay], i * 4);
      u.uPointDir.value[i * 4 + 3] = -2;
      const l = lamps[i]; l.on = strength > 0; l.cone = false; l.reach = reach; l.position[0] = position[0]; l.position[1] = position[1]; l.position[2] = position[2];
      return lights;
    },
    /**
     * Lamp number i as a cone of light (a torch, a stage light): from `position` towards `target`.
     * angle: from the middle of the cone to its edge, degrees (30). penumbra: how much of that is a soft
     * edge, 0 … 1 (0.2). reach and decay as for point().
     */
    spot(i, position, target = [0, 0, 0], colour = '#ffffff', strength = 1, { angle = 30, penumbra = 0.2, reach = 0, decay = 2 } = {}) {
      if (i < 0 || i >= POINT_LIGHTS) return lights;
      lights.point(i, position, colour, strength, reach, decay);
      const d = [target[0] - position[0], target[1] - position[1], target[2] - position[2]], len = Math.hypot(d[0], d[1], d[2]) || 1;
      const edge = Math.min(89, Math.max(1, angle)) * Math.PI / 180, outer = Math.cos(edge), inner = Math.max(outer + 1e-4, Math.cos(edge * (1 - Math.min(1, Math.max(0, penumbra)))));
      u.uPointDir.value.set([d[0] / len, d[1] / len, d[2] / len, outer], i * 4);
      u.uPointCone.value[i * 4] = inner;
      const l = lamps[i]; l.cone = true; l.angle = edge * 180 / Math.PI; l.dir[0] = d[0] / len; l.dir[1] = d[1] / len; l.dir[2] = d[2] / len;
      return lights;
    },
    /** Fade into a colour with distance: between near and far, and/or by density (exp²). A colour given as an array is linear light. */
    fog(colour, { near = 0, far = 0, density = 0 } = {}) { fogAs = colour ?? null; u.uFog.value = colour == null ? [0, 0, 0] : [near, far, density]; return lights.toScreen(u.uScreen.value > 0.5); },
    /**
     * Draw the sun's shadow map: call before drawing the scene, every frame it may have changed.
     * Meshes whose `layers` share a bit with `layers` cast. extent: half the width of the square the map covers,
     * round the sun's target. (For a shadow that follows the camera, near and far: cascaded(), in cascade.js.)
     */
    castShadows(renderer, root, { size = 1024, extent = 10, near = 0.5, far = 200, layers = 2, bias = 0.04 } = {}) {
      if (!shadow || shadow.size !== size || shadow.of !== renderer) {
        shadow?.target.dispose();
        shadow = { size, of: renderer, target: renderer.target(size, size, { depth: 'shadow' }), camera: new Camera(), depth: depthMaterial() };
      }
      const d = u.uSunDir.value, cam = shadow.camera, dist = Math.hypot(sunFrom[0] - sunTo[0], sunFrom[1] - sunTo[1], sunFrom[2] - sunTo[2]) || 20;
      cam.ortho(-extent, extent, -extent, extent, near, far);
      cam.place([sunTo[0] + d[0] * dist, sunTo[1] + d[1] * dist, sunTo[2] + d[2] * dist], sunTo, Math.abs(d[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0]);
      renderer.setTarget(shadow.target); renderer.clear(0, 0, 0, 0);
      renderer.render(root, cam, { override: shadow.depth, layers });
      u.uSunVP.value.set(cam.viewProjection, 0); u.uSunTile.value.set([0, 0, 1, 1], 0);
      u.tSunShadow.value = shadow.target.depthTexture; u.uSunShadow.value = [1, 1 / size, bias];
      if (!u.tLampShadow.value) lights._lampless(renderer);
      return lights;
    },
    /** No shadows from the sun (also gives the shaders something harmless to look at). */
    noShadows(renderer) {
      const was = blank && blank.tex;
      u.tSunShadow.value = lit(renderer); u.uSunShadow.value = [0, 0, 0];
      if (!u.tLampShadow.value || u.tLampShadow.value === was) lights._lampless(renderer);
      return lights;
    },
    dispose() { shadow?.target.dispose(); blank?.tex.dispose(); shadow = blank = null; for (const o of [...lights._owned]) o.dispose(); lights._owned.clear(); },
    /** true: materials tone-map and encode for the screen themselves. false: they stay linear, for a lens that does it. */
    toScreen(on) { u.uScreen.value = on ? 1 : 0; if (fogAs != null) u.uFogColor.value = on ? written(fogAs) : linear(fogAs); return lights; },
  };
  return lights;
}

/**
 * Bones in GLSL, for a vertex shader of your own: paste it, then `mat4 m = skinned(modelMatrix);`
 * in place of modelMatrix. A corner with no weights (a mesh with no skin) keeps the matrix it was
 * given, so one shader draws rigid and skinned meshes alike. The renderer fills in tBones from
 * the mesh's `skin`; the geometry brings `skinIndex` and `skinWeight`.
 */
export const SKIN = /* glsl */`
in vec4 skinIndex; in vec4 skinWeight;           // the four bones that move this corner, and how much each
uniform sampler2D tBones;                        // a row of four texels for every bone: its matrix
mat4 bone(float i) { int r = int(i + 0.5); return mat4(texelFetch(tBones, ivec2(0, r), 0), texelFetch(tBones, ivec2(1, r), 0), texelFetch(tBones, ivec2(2, r), 0), texelFetch(tBones, ivec2(3, r), 0)); }
mat4 skinned(mat4 rigid) {
  float sum = skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w;
  if (sum <= 0.0) return rigid;
  return (bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w) * (1.0 / sum);
}
`;

const VERT = /* glsl */`
in vec3 position;
in vec3 normal;
in vec2 uv;                      // where this corner is on the material's pictures (none: the corner of them)
in vec3 color;                   // a colour at every corner (white when the shape has none)
in mat4 instanceMatrix;          // one per copy (a single mesh: none)
in vec3 instanceColor;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
${SKIN}
out vec3 vW; out vec3 vN; out vec3 vColor; out float vDepth; out vec2 vUv;
void main() {
  mat4 m = skinned(modelMatrix * instanceMatrix);
  vUv = uv;
  vec4 w = m * vec4(position, 1.0), e = viewMatrix * w;
  mat3 l = mat3(m);              // normals turn with the shape but stretch the other way: this keeps them square to a squashed surface
  vW = w.xyz; vN = mat3(cross(l[1], l[2]), cross(l[2], l[0]), cross(l[0], l[1])) * normal; vColor = color * instanceColor; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}
`;
const STANDARD_F = /* @__PURE__ */ (() => /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
${LIGHTS}
void main() {
  vec3 N = uSurface.z > 0.5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vN);
  if (!gl_FrontFacing && uSurface.z < 0.5) N = -N;
  vec3 c = shade(uColor * vColor, N, vW, normalize(cameraPosition - vW), uSurface.x, uSurface.y, uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0) + uEmissive;
  o = vec4(finish(c, vDepth), uOpacity);
}
`)();
const BASIC_F = /* @__PURE__ */ (() => /* glsl */`
in vec3 vColor; in float vDepth; out vec4 o;
uniform vec3 uColor; uniform float uOpacity;
${LIGHTS}
void main() { o = vec4(finish(uColor * vColor, vDepth), uOpacity); }
`)();
/** What a shadow pass draws everything with: depth only. (A mesh whose own material has a `cast` material is drawn with that in its place.) */
export const depthMaterial = () => { const m = material({ vertex: VERT, fragment: /* glsl */`out vec4 o; void main() { o = vec4(0.0); }`, polygonOffset: [1.5, 3] }); m.depthOnly = true; return m; };

// a lit material joins its lights' list, so light from the surroundings can be given to it later (or at once, when there is some already)
function joined(lights, mat) { lights._lit?.push(new WeakRef(mat)); lights._env?.(mat); return mat; }
function withParams(mat, set) {
  /** Change it later: set({ color, emissive, emissiveIntensity, roughness, metalness, flatShading, receiveShadow, opacity }). */
  mat.set = (p) => { set(p); return mat; };
  return mat;
}

/**
 * A lit surface. color, emissive: as written ('#ff8800'); roughness 0…1; metalness 0…1;
 * flatShading: facets; receiveShadow: the sun's shadows fall on it; opacity < 1 blends it.
 * A geometry's own `color` attribute multiplies the colour.
 */
export function standard(lights, params = {}) {
  const p = { color: '#ffffff', emissive: '#000000', emissiveIntensity: 1, roughness: 1, metalness: 0, flatShading: false, receiveShadow: false, opacity: 1, side: 'front', ...params };
  const u = { ...lights.uniforms, uColor: { value: [1, 1, 1] }, uEmissive: { value: [0, 0, 0] }, uSurface: { value: [1, 0, 0, 0] }, uOpacity: { value: 1 } };
  const mat = material({ vertex: VERT, fragment: STANDARD_F, uniforms: u, cull: p.side === 'double' ? 'none' : p.side === 'back' ? 'front' : 'back', blend: p.opacity < 1 ? 'alpha' : null, depthWrite: p.opacity >= 1 });
  mat.still = true;                                    // its corners stay where the geometry has them: a mesh off the screen is left out (Camera.sees)
  const apply = (next) => {
    Object.assign(p, next);
    u.uColor.value = linear(p.color);
    const e = linear(p.emissive), k = Number(p.emissiveIntensity ?? 1);
    u.uEmissive.value = [e[0] * k, e[1] * k, e[2] * k];
    u.uSurface.value = [Number(p.roughness), Number(p.metalness), p.flatShading ? 1 : 0, p.receiveShadow ? 1 : 0];
    u.uOpacity.value = Number(p.opacity);
    mat.blend = p.opacity < 1 ? 'alpha' : null; mat.depthWrite = p.opacity >= 1;
  };
  apply({});
  joined(lights, mat);
  return withParams(mat, apply);
}

/** A surface that shows its own colour, whatever the light (lines, glows, signs). Fog still applies. */
export function basic(lights, params = {}) {
  const p = { color: '#ffffff', opacity: 1, side: 'front', blend: null, ...params };
  const u = { ...lights.uniforms, uColor: { value: [1, 1, 1] }, uOpacity: { value: 1 } };
  const mat = material({ vertex: VERT, fragment: BASIC_F, uniforms: u, cull: p.side === 'double' ? 'none' : p.side === 'back' ? 'front' : 'back' });
  mat.still = true;
  const apply = (next) => {
    Object.assign(p, next);
    u.uColor.value = linear(p.color); u.uOpacity.value = Number(p.opacity);
    mat.blend = p.blend || (p.opacity < 1 ? 'alpha' : null); mat.depthWrite = !mat.blend;
  };
  apply({});
  return withParams(mat, apply);
}

const TEXTURED_F = /* @__PURE__ */ (() => /* glsl */`
in vec3 vW; in vec3 vN; in vec3 vColor; in float vDepth; in vec2 vUv; out vec4 o;
uniform vec3 cameraPosition;
uniform vec3 uColor; uniform vec3 uEmissive;
uniform vec4 uSurface;           // roughness, metalness, 1: faceted, 1: shadows fall on it
uniform float uOpacity;
uniform vec2 uMaps;              // how deep the normal map cuts, and below what alpha a pixel is not drawn
uniform sampler2D tMap; uniform sampler2D tNormalMap; uniform sampler2D tSurfaceMap; uniform sampler2D tEmissiveMap; uniform sampler2D tOcclusionMap; uniform float uOcclusion;
${LIGHTS}
/*more-decl*/
void main() {
  vec4 base = vec4(uColor * vColor, uOpacity);
#ifdef MAP
  base *= texture(tMap, vUv);
#endif
#ifdef ALPHA_TEST
  if (base.a < uMaps.y) discard;
#endif
  vec3 N = uSurface.z > 0.5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vN);
  if (!gl_FrontFacing && uSurface.z < 0.5) N = -N;
  /*more-normal*/
#ifdef NORMAL_MAP
  // no tangents needed: how the picture lies on the surface is read from the slopes of both
  vec3 p1 = dFdx(vW), p2 = dFdy(vW), a = cross(p2, N), b = cross(N, p1); vec2 d1 = dFdx(vUv), d2 = dFdy(vUv);
  vec3 T = a * d1.x + b * d2.x, B = a * d1.y + b * d2.y, n = texture(tNormalMap, vUv).xyz * 2.0 - 1.0;
  float s = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
  N = normalize(mat3(T * s, B * s, N) * vec3(n.xy * uMaps.x, n.z));
#endif
  float rough = uSurface.x, metal = uSurface.y;
#ifdef SURFACE_MAP
  vec3 sm = texture(tSurfaceMap, vUv).rgb; rough *= sm.g; metal *= sm.b;      // green: roughness, blue: metalness (as glTF packs them)
#endif
  vec3 glow = uEmissive;
#ifdef EMISSIVE_MAP
  glow *= texture(tEmissiveMap, vUv).rgb;
#endif
  float open = 1.0;
#ifdef OCCLUSION_MAP
  open += uOcclusion * (texture(tOcclusionMap, vUv).r - 1.0);
#endif
  vec3 V = normalize(cameraPosition - vW);
  float sunlit = uSurface.w > 0.5 ? sunShadow(vW, N) : 1.0;
  vec3 c = shade(base.rgb, N, vW, V, rough, metal, sunlit, open);
  /*more-use*/
  o = vec4(finish(c + glow, vDepth), base.a);
}
`)();

/**
 * A lit surface with pictures on it: everything standard() takes, and
 *   map          multiplies the colour and the opacity (a Texture with format 'srgb8'); the geometry needs `uv`
 *   normalMap    bumps and grooves, with normalScale (no tangents needed)
 *   surfaceMap   scales roughness by its green and metalness by its blue (as glTF packs them)
 *   emissiveMap  multiplies the glow ('srgb8')
 *   occlusionMap how open each point is to the light from all round, in its red (as glTF packs it); occlusionStrength 0 … 1
 *   alphaTest    pixels with less alpha than this are not drawn (leaves, hair, fences)
 *   transparent  blend by the picture's alpha
 * loadGLTF() uses it for materials that come with pictures. A page that uses none does not carry it.
 */
export function textured(lights, params = {}) {
  const p = { map: null, normalMap: null, normalScale: 1, surfaceMap: null, emissiveMap: null, occlusionMap: null, occlusionStrength: 1, alphaTest: 0, transparent: false, ...params };
  const mat = standard(lights, params), u = mat.uniforms, plain = mat.set;
  Object.assign(u, { uMaps: { value: [1, 0] }, tMap: { value: null }, tNormalMap: { value: null }, tSurfaceMap: { value: null }, tEmissiveMap: { value: null }, tOcclusionMap: { value: null }, uOcclusion: { value: 1 } });
  mat.fragment = TEXTURED_F; mat._env = false;            // another shader: light from the surroundings is given to it again, below
  let has = null;
  /** Change it later: everything standard's set() takes, and the pictures. */
  mat.set = (next = {}) => {
    plain(next); Object.assign(p, next);
    u.uMaps.value = [Number(p.normalScale), Number(p.alphaTest)];
    u.tMap.value = p.map; u.tNormalMap.value = p.normalMap; u.tSurfaceMap.value = p.surfaceMap; u.tEmissiveMap.value = p.emissiveMap;
    u.tOcclusionMap.value = p.occlusionMap; u.uOcclusion.value = Number(p.occlusionStrength);
    if (p.transparent) { mat.blend = 'alpha'; mat.depthWrite = false; }
    // a picture that is used is a line in the shader: another set of pictures is another program
    const defines = {};
    if (p.map) defines.MAP = 1;
    if (p.normalMap) defines.NORMAL_MAP = 1;
    if (p.surfaceMap) defines.SURFACE_MAP = 1;
    if (p.emissiveMap) defines.EMISSIVE_MAP = 1;
    if (p.occlusionMap) defines.OCCLUSION_MAP = 1;
    if (p.alphaTest > 0) defines.ALPHA_TEST = 1;
    const now = Object.keys(defines).join();
    if (now !== has) { has = now; mat.defines = mat._env ? (mat._envLive ? { ...defines, ENV: 1, ENV_LIVE: 1 } : { ...defines, ENV: 1 }) : defines; mat._key = null; }
    return mat;
  };
  mat.set({}); lights._env?.(mat);
  return mat;
}
