// @clarity-js/gl — light that bounces: what a lit surface gives to the surfaces round it.
//
//   createLens({ passes: [bounce(), ambientOcclusion()] })
//   const probes = lightProbes({ bounds: { min: [-8, 0, -8], max: [8, 5, 8] }, grid: [5, 3, 5] })
//   createLens({ passes: [probes] })
//
//   bounce(options)        the light of what is in the picture on what is beside it: read from the picture itself
//   lightProbes(options)   the light that arrives at a grid of points in the scene, a few looked at again every
//                          frame: it also carries the light of what is out of sight
//
// Both are passes for createLens({ passes }) and both follow what moves: a wall that turns red
// reddens the floor beside it without anything being worked out beforehand. Both carry one
// bounce: light that left a lamp, met one surface and reached another; lightProbes({ further })
// lets the probes see each other's light, so it goes on from surface to surface. Neither knows what a
// surface is made of, only what it looks like lit, so the light they add takes the hue of the
// pixel it lands on (white stays white, red takes the red of it) and not its darkness: on
// surfaces that are dark by nature keep `strength` low.

import { Camera } from './gl.js';
import { createPass, GLSL } from './fx.js';
import { linear } from './lit.js';
import { LENS_DEPTH } from './passes.js';

const now = (v) => (typeof v === 'function' ? v() : v && typeof v === 'object' && typeof v.get === 'function' ? v.get() : v);

// where a pixel is and which way its surface faces, both from the depth of the picture (every look at the
// middle of a pixel, the facing from the smaller of the two steps either way: see the occlusion pass).
// Worked out at half the size, a look falls exactly on the corner between four pixels: the hundredth
// of a pixel added before rounding down keeps it on one side, so that a step to the next pixel is
// always a step and never none (which would leave a surface with no facing at all).
const FACING = /* glsl */`
vec3 at(vec2 uv) { return viewAt((floor(uv / uPixel + 0.01) + 0.5) * uPixel); }
vec3 facing(vec2 uv, vec3 P) {
  vec3 r = at(uv + vec2(uPixel.x, 0.0)) - P, l = P - at(uv - vec2(uPixel.x, 0.0));
  vec3 t = at(uv + vec2(0.0, uPixel.y)) - P, b = P - at(uv - vec2(0.0, uPixel.y));
  return normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
}`;
const HUE = /* glsl */`
vec3 hue(vec3 c) { return c / max(max(c.r, max(c.g, c.b)), 0.0001); }`;

// ── the picture's own light, bounced once ────────────────────────────────────
// First the facing of every pixel is written down (a pixel is asked for it many times). Then a
// pixel looks at a handful of points round it within `radius`, on the spiral the occlusion pass
// uses. Each is a small patch of lit surface: it gives its colour, by how squarely it faces this
// pixel, how squarely this pixel faces it, how large it is (a patch of the picture is a larger
// piece of surface the further away and the more aslant it is) and one over the distance squared:
// what a patch of that size and brightness sheds on a surface, not a guess that looks like it.
const WAYS = /* glsl */`
in vec2 vUv; out vec4 o;
uniform vec2 uPixel;
${LENS_DEPTH}${FACING}
void main() {
  if (texture(tDepth, vUv).x >= 1.0) { o = vec4(0.5, 0.5, 1.0, 0.0); return; }
  o = vec4(facing(vUv, at(vUv)) * 0.5 + 0.5, 1.0);
}`;
const GATHER = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tWays; uniform vec2 uPixel; uniform vec3 uGI;
${LENS_DEPTH}${GLSL.ign}
vec3 at(vec2 uv) { return viewAt((floor(uv / uPixel + 0.01) + 0.5) * uPixel); }
void main() {
  vec4 mine = texture(tWays, vUv);
  if (mine.a < 0.5) { o = vec4(0.0); return; }
  vec3 P = at(vUv), N = normalize(mine.xyz * 2.0 - 1.0);
  float wide = uProj[2][3] * P.z + uProj[3][3];
  vec2 reach = 0.5 * uGI.x * vec2(uProj[0][0], uProj[1][1]) / wide;
  float less = min(1.0, 0.25 / reach.y), R2 = uGI.x * uGI.x * less * less;
  reach *= less;
  float turn = ign(gl_FragCoord.xy) * 6.2832;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < TAPS; i++) {
    float k = (float(i) + 0.5) / float(TAPS), a = turn + float(i) * 2.39996;
    vec2 q = (floor((vUv + vec2(cos(a), sin(a)) * reach * k) / uPixel) + 0.5) * uPixel;
    vec4 theirs = textureLod(tWays, q, 0.0);
    vec3 S = viewAt(q), v = S - P;
    float vv = dot(v, v) + 0.000001;
    vec3 d = v * inversesqrt(vv), M = normalize(theirs.xyz * 2.0 - 1.0);
    vec3 toEye = uProj[3][3] > 0.5 ? vec3(0.0, 0.0, 1.0) : normalize(-S);
    float there = (uProj[2][3] * S.z + uProj[3][3]) / wide;
    float piece = 2.0 * k * R2 * there * there / max(dot(M, toEye), 0.2);
    float w = max(dot(N, d) - uGI.y, 0.0) * max(dot(M, -d), 0.0) * piece / (vv + 0.02 * R2) * max(1.0 - vv / R2, 0.0);
    w *= theirs.a * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
    sum += min(textureLod(tColor, q, 0.0).rgb, vec3(uGI.z)) * w;
  }
  o = vec4(sum / float(TAPS), 1.0);
}`;
// The speckle smoothed away along one direction at a time, not over an edge and not round a
// corner: a neighbour counts for less the further its depth is from this pixel's, and not at
// all where its surface faces another way (the floor's light is not the wall's). The second of
// the two lays the light over the picture, in the hue of what it lands on (LAST 2: shows it alone).
const SMOOTH = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tGI; uniform sampler2D tWays; uniform vec2 uStep; uniform vec3 uGI;
#ifdef LAST
uniform sampler2D tColor; uniform float uMuch;
${HUE}
#endif
${LENS_DEPTH}
void main() {
  float z = viewZ(vUv), n = 0.0;
  vec3 sum = vec3(0.0), N = textureLod(tWays, vUv, 0.0).xyz * 2.0 - 1.0;
  for (int i = -4; i <= 4; i++) {
    vec2 q = vUv + uStep * float(i);
    float w = max(1.0 - abs(viewZ(q) - z) / (0.15 * uGI.x - 0.01 * z), 0.0) * smoothstep(0.7, 0.95, dot(textureLod(tWays, q, 0.0).xyz * 2.0 - 1.0, N)) + 0.0001;
    sum += texture(tGI, q).rgb * w; n += w;
  }
#ifdef LAST
  vec4 c = texture(tColor, vUv);
  vec3 B = sum / n * uMuch;
  o = LAST == 2 ? vec4(B, 1.0) : vec4(c.rgb + B * hue(c.rgb), c.a);
#else
  o = vec4(sum / n, 1.0);
#endif
}`;

/**
 * The light of what is in the picture on what is beside it: a red wall in the sun reddens the
 * floor at its foot, a bright floor lights the underside of what stands on it. A pass for
 * createLens({ passes: [bounce()] }), before ambientOcclusion() if both are used. It reads the
 * picture and its depth, so it works with any material, costs the same however much is in the
 * scene, and follows everything that moves in the same frame.
 *
 * What it cannot know: anything out of the picture or hidden behind something sheds no light
 * here (lightProbes() carries that), and it is one bounce.
 *
 * radius (1.5): how far, in the scene's own units, a surface lights what is near it.
 * strength (1: what a patch of that brightness would really shed) · samples (16: looks per
 * pixel) · scale (0.5: worked out at half the size) · bias (0.05) · most (8: brighter things
 * count as this bright, so one glint does not sparkle) · only: true shows the bounced light
 * alone. radius, strength and bias may be functions or signals.
 */
export function bounce({ radius = 1.5, strength = 1, bias = 0.05, samples = 16, scale = 0.5, most = 8, only = false } = {}) {
  return ({ renderer }) => {
    const how = { value: [1.5, 0.05, most] }, much = { value: 1 }, pixel = { value: [1, 1] }, depth = { tDepth: { value: null }, uProj: { value: null } };
    const ways = createPass(WAYS, { ...depth, uPixel: pixel });
    const gather = createPass(GATHER, { ...depth, uPixel: pixel, tColor: { value: null }, tWays: { value: null }, uGI: how }, { defines: { TAPS: Math.max(1, samples | 0) } });
    const along = createPass(SMOOTH, { ...depth, tGI: { value: null }, tWays: { value: null }, uStep: { value: [0, 0] }, uGI: how });
    const over = createPass(SMOOTH, { ...depth, tGI: { value: null }, tWays: { value: null }, tColor: { value: null }, uStep: { value: [0, 0] }, uGI: how, uMuch: much }, { defines: { LAST: only ? 2 : 1 } });
    let n = null, a = null, b = null;
    const free = () => { n?.dispose(); a?.dispose(); b?.dispose(); };
    return {
      stage: 'light', depth: true,
      setSize(w, h) {
        free();
        const W = Math.max(2, Math.round(w * scale)), H = Math.max(2, Math.round(h * scale));
        n = renderer.target(W, H, { format: 'rgba8', filter: 'nearest' }); a = renderer.target(W, H); b = renderer.target(W, H);
        pixel.value = [1 / w, 1 / h]; along.uniforms.uStep.value = [1 / W, 0]; over.uniforms.uStep.value = [0, 1 / H];
      },
      render(input, output, frame) {
        how.value = [now(radius), now(bias), most]; much.value = now(strength);
        depth.tDepth.value = frame.depth; depth.uProj.value = frame.camera.projection;
        ways.render(renderer, n);
        gather.uniforms.tColor.value = input; gather.uniforms.tWays.value = n.texture; gather.render(renderer, a);
        along.uniforms.tGI.value = a.texture; along.uniforms.tWays.value = n.texture; along.render(renderer, b);
        over.uniforms.tGI.value = b.texture; over.uniforms.tWays.value = n.texture; over.uniforms.tColor.value = input; over.render(renderer, output);
      },
      dispose: free,
    };
  };
}

// ── light kept at points in the scene ────────────────────────────────────────
// A probe is a point that remembers the light arriving at it from six sides (along +x, −x, +y,
// −y, +z, −z), each the average of everything on that side weighed by how squarely it comes,
// and how far it sees each way (the average distance in a narrow beam along that side: a wide
// one would read a wall straight ahead as twice as far as it is). Looking again at a probe is six small pictures of the lit scene
// from where it stands; each is added into the six colours of its row in a small table (one
// step of the table per picture; the first of the six starts the row afresh). The table is
// 6 × nx wide and ny × nz high: probe (x, y, z) keeps its six at (6x … 6x + 5, y + ny·z).
const TAKE = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tPrev; uniform sampler2D tFace; uniform vec2 uSize; uniform vec2 uMost; uniform vec3 uSpot; uniform vec3 uRight; uniform vec3 uUp; uniform vec3 uFwd;
${LENS_DEPTH}
void main() {
  vec4 was = textureLod(tPrev, vUv, 0.0);
  vec2 cell = floor(vUv * uSize);
  float side = cell.x - uSpot.x;
  if (cell.y != uSpot.y || side < 0.0 || side > 5.0) { o = was; return; }
  float s = 1.0 - 2.0 * mod(side, 2.0);
  vec3 A = side < 2.0 ? vec3(s, 0.0, 0.0) : side < 4.0 ? vec3(0.0, s, 0.0) : vec3(0.0, 0.0, s);
  vec4 sum = uSpot.z < 0.5 ? vec4(0.0) : was;
  for (int y = 0; y < HALF; y++) for (int x = 0; x < HALF; x++) {
    vec2 uv = (vec2(float(x), float(y)) + 0.5) / float(HALF), st = uv * 2.0 - 1.0;
    vec3 d = uFwd + uRight * st.x + uUp * st.y;
    float dd = dot(d, d), toward = max(dot(d, A), 0.0), tight = toward * toward / dd;
    vec2 w = vec2(toward / (dd * dd) * 1.2732395, tight * tight * tight * tight / (dd * sqrt(dd)) * 5.7295780) / float(HALF * HALF);
    sum += vec4(min(textureLod(tFace, uv, 0.0).rgb, vec3(uMost.x)) * w.x, min(-viewZ(uv) * sqrt(dd), uMost.y) * w.y);
  }
  o = sum;
}`;
// For every pixel: where it is in the world and which way it faces, the eight probes round it,
// each counted by how near it is, whether it stands on the side the surface faces, and whether
// it can see this far that way: what a probe sees along each side is taken for a wall across
// that side at that distance, and a pixel beyond the nearest of those walls is behind it (a
// probe on the other side of a wall counts for little). Then each one's light as it arrives on
// a surface facing this way: the three sides the surface faces, by its facing squared.
const APPLY = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tProbes; uniform vec2 uPixel; uniform vec3 uHow; uniform mat4 uWorld; uniform vec3 uFrom; uniform vec3 uCell; uniform vec3 uGrid;
${LENS_DEPTH}${FACING}${HUE}
vec4 kept(vec3 id, float side) { return textureLod(tProbes, vec2(id.x * 6.0 + side + 0.5, id.y + uGrid.y * id.z + 0.5) / vec2(6.0 * uGrid.x, uGrid.y * uGrid.z), 0.0); }
void main() {
  vec4 c = texture(tColor, vUv);
  if (texture(tDepth, vUv).x >= 1.0) { o = c; return; }
  vec3 P = at(vUv), N = normalize((uWorld * vec4(facing(vUv, P), 0.0)).xyz), W = (uWorld * vec4(P, 1.0)).xyz;
  vec3 g = clamp((W + N * uHow.z - uFrom) / uCell, vec3(0.0), uGrid - 1.0);
  vec3 g0 = min(floor(g), max(uGrid - 2.0, vec3(0.0))), f = g - g0;
  vec3 sum = vec3(0.0);
  float n = 0.0;
  for (int z = 0; z < 2; z++) for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
    vec3 k = vec3(float(x), float(y), float(z)), id = min(g0 + k, uGrid - 1.0);
    vec3 v = W - (uFrom + id * uCell);
    float away = length(v) + 0.0001;
    v /= away;
    vec3 tri = mix(1.0 - f, f, k);
    float toward = 0.5 - 0.5 * dot(v, N), w = tri.x * tri.y * tri.z * (toward * toward + 0.2);
    vec3 walls = vec3(kept(id, v.x > 0.0 ? 0.0 : 1.0).a, kept(id, v.y > 0.0 ? 2.0 : 3.0).a, kept(id, v.z > 0.0 ? 4.0 : 5.0).a) / max(abs(v), vec3(0.001));
    float open = min(walls.x, min(walls.y, walls.z)) * 1.2 + 0.05;
    w *= away < open ? 1.0 : pow(open / away, 8.0);
    sum += (N.x * N.x * kept(id, N.x > 0.0 ? 0.0 : 1.0).rgb + N.y * N.y * kept(id, N.y > 0.0 ? 2.0 : 3.0).rgb + N.z * N.z * kept(id, N.z > 0.0 ? 4.0 : 5.0).rgb) * w; n += w;
  }
  vec3 L = sum / max(n, 0.000001) * uHow.x;
  o = uHow.y > 0.5 ? vec4(L, 1.0) : vec4(c.rgb + L * hue(c.rgb), c.a);
}`;
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/**
 * The light that arrives at a grid of points in the scene, looked at again a few points a
 * frame, and laid on every surface from the points round it: what a lit wall, a bright floor
 * or a glowing thing sheds on the rest of the scene, also when it is behind the camera or
 * hidden. A pass for createLens({ passes: [lightProbes({ bounds })] }).
 *
 * bounds: { min: [x, y, z], max: [x, y, z] }, the box the grid fills (surfaces outside it take
 * the light of its nearest side). grid ([4, 2, 4]): how many probes along x, y and z; a probe
 * every two or three units of a room is plenty. perFrame (1): how many are looked at again
 * each frame (each is six small pictures of the scene); a change in the scene has reached every
 * probe after grid/perFrame frames. 0: only when asked: the maker has refresh(), which looks at
 * all of them again with the next picture (the first picture does so by itself).
 * size (16): the side of those small pictures, in pixels. strength (1) · reach (100: how far a
 * probe sees) · most (16: brighter things count as this bright) · sky: true to count the
 * scene's background as light from the sky too (then lower the lights' own ambient: it would be
 * counted twice), or a colour · only: true shows the probes' light alone.
 * strength and perFrame may be functions or signals.
 *
 * further (0): light that goes on bouncing. As it is, a probe sees the scene lit by its lamps:
 * one bounce. With further, a probe sees it lit by the probes too, as they were when last looked
 * at, so their light is carried on from surface to surface, each time this share of it (what a
 * surface sends on of what arrives: 0.5 is a fair guess for a room of middling colours; what
 * the surfaces are really made of is not known). In a closed room of one brightness the light
 * settles at 1 / (1 − further) times the first bounce. It settles over the looks that follow: a
 * fresh start looks at every probe three times, and a change takes a few rounds to arrive.
 *
 * What it is not: without `further` it is one bounce (the probes see the scene lit by its
 * lamps, not by the probes); between probes the light is mixed, so a thin wall between two of
 * them lets a little through; shadows that follow the camera (cascades) are not there for a
 * probe far from it.
 */
export function lightProbes({ bounds, grid = [4, 2, 4], perFrame = 1, size = 16, strength = 1, reach = 100, most = 16, sky = false, only = false, further = 0 } = {}) {
  let again = () => {};
  const n = [0, 1, 2].map((i) => Math.max(1, grid[i] | 0)), total = n[0] * n[1] * n[2];
  const make = ({ renderer, scene, background = () => [0, 0, 0] }) => {
    const lo = bounds.min ?? bounds[0], hi = bounds.max ?? bounds[1];
    const cell = n.map((c, i) => (c > 1 ? (hi[i] - lo[i]) / (c - 1) : 1)), from = n.map((c, i) => (c > 1 ? lo[i] : (lo[i] + hi[i]) / 2));
    const steps = cell.filter((c, i) => n[i] > 1), far = Math.hypot(...cell.map((c, i) => (n[i] > 1 ? c : 0))) * 2 || reach;
    const eye = new Camera(); eye.perspective(90, 1, 0.05, reach);
    const half = Math.max(1, size >> 1), face = renderer.target(half * 2, half * 2, { depth: 'texture', samples: 4 });
    const sheet = () => { const t = renderer.target(6 * n[0], n[1] * n[2], { filter: 'nearest' }); renderer.setTarget(t); renderer.clear(0, 0, 0, 0); return t; };
    let a = sheet(), b = sheet(), next = 0, fresh = true, owed = 0;
    const take = createPass(TAKE, {
      tPrev: { value: null }, tFace: { value: face.texture }, tDepth: { value: face.depthTexture }, uProj: { value: eye.projection },
      uSize: { value: [6 * n[0], n[1] * n[2]] }, uMost: { value: [most, far] }, uSpot: { value: [0, 0, 0] }, uRight: { value: [1, 0, 0] }, uUp: { value: [0, 1, 0] }, uFwd: { value: [0, 0, -1] },
    }, { defines: { HALF: half } });
    const lay = createPass(APPLY, {
      tColor: { value: null }, tProbes: { value: null }, tDepth: { value: null }, uProj: { value: null }, uPixel: { value: [1, 1] },
      uHow: { value: [1, only ? 1 : 0, steps.length ? 0.2 * Math.min(...steps) : 0] }, uWorld: { value: null }, uFrom: { value: from }, uCell: { value: cell }, uGrid: { value: n },
    });
    // light that goes on bouncing: what a probe sees is first lit by the probes as they were before this one was looked at again
    // (kept aside in a sheet of its own, since this probe's row is built up over its six pictures), then taken
    const far2 = Number(further) || 0, lit = far2 > 0 ? renderer.target(half * 2, half * 2) : null, kept = far2 > 0 ? sheet() : null;
    const onward = far2 > 0 ? createPass(APPLY, {
      tColor: { value: face.texture }, tProbes: { value: null }, tDepth: { value: face.depthTexture }, uProj: { value: eye.projection }, uPixel: { value: [0.5 / half, 0.5 / half] },
      uHow: { value: [0, 0, lay.uniforms.uHow.value[2]] }, uWorld: { value: eye.world }, uFrom: lay.uniforms.uFrom, uCell: lay.uniforms.uCell, uGrid: lay.uniforms.uGrid,
    }) : null;
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    const above = () => (sky === true ? background().map(lin) : sky ? linear(sky) : [0, 0, 0]);
    // one probe: six pictures of the scene from where it stands, each added into its row of the table
    const look = (i) => {
      const x = i % n[0], y = ((i / n[0]) | 0) % n[1], z = (i / (n[0] * n[1])) | 0, p = [from[0] + x * cell[0], from[1] + y * cell[1], from[2] + z * cell[2]], bg = above();
      if (onward) { const u = take.uniforms; u.uSpot.value = [0, -1, 0]; u.tPrev.value = a.texture; take.render(renderer, kept); onward.uniforms.tProbes.value = kept.texture; onward.uniforms.uHow.value[0] = now(strength) * far2; }       // no row is this one's: every cell is copied as it is
      for (let f = 0; f < 6; f++) {
        const s = SIDES[f];
        eye.place(p, [p[0] + s[0], p[1] + s[1], p[2] + s[2]], s[1] ? [0, 0, 1] : [0, 1, 0]);
        renderer.setTarget(face); renderer.clear(bg[0], bg[1], bg[2], 1);
        renderer.render(scene, eye);
        const m = eye.world, u = take.uniforms;
        if (onward) { onward.render(renderer, lit); u.tFace.value = lit.texture; }
        u.uRight.value = [m[0], m[1], m[2]]; u.uUp.value = [m[4], m[5], m[6]]; u.uFwd.value = [-m[8], -m[9], -m[10]];
        u.uSpot.value = [x * 6, y + n[1] * z, f]; u.tPrev.value = a.texture;
        take.render(renderer, b);
        const t = a; a = b; b = t;
      }
    };
    again = () => { fresh = true; };
    return {
      stage: 'light', depth: true,
      setSize(w, h) { lay.uniforms.uPixel.value = [1 / w, 1 / h]; },
      render(input, output, frame) {
        owed = Math.min(owed + Math.max(0, Number(now(perFrame)) || 0), total);
        let count = fresh ? total * (onward ? 3 : 1) : Math.floor(owed);
        owed = fresh ? 0 : owed - count; fresh = false;
        for (; count > 0; count--) { look(next); next = (next + 1) % total; }
        const u = lay.uniforms;
        u.tColor.value = input; u.tProbes.value = a.texture; u.tDepth.value = frame.depth; u.uProj.value = frame.camera.projection; u.uWorld.value = frame.camera.world;
        u.uHow.value = [now(strength), only ? 1 : 0, u.uHow.value[2]];
        lay.render(renderer, output);
      },
      dispose() { face.dispose(); a.dispose(); b.dispose(); lit?.dispose(); kept?.dispose(); },
    };
  };
  /** Look at every probe again with the next picture (after the scene has changed all at once: a level loaded, the lights switched). */
  make.refresh = () => again();
  /** How many probes there are. */
  make.probes = total;
  return make;
}
