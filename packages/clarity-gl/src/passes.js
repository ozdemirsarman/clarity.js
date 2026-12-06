// @clarity-js/gl — passes: what a lens can do to a picture besides making it glow.
//
//   createLens({ passes: [ambientOcclusion(), depthOfField({ focus: 6 }), outline({ of: () => picked }), fxaa(), grade({ lut })] })
//
//   ambientOcclusion(options)     corners and creases a little darker, read from the depth of the picture
//   depthOfField(options)         sharp at one distance, soft nearer and further
//   outline(options)              a line round the meshes you name: what is picked, what the pointer is over
//   reflections(options)          a floor, a street, water show what stands on them: read from the picture itself
//   motionBlur(options)           the picture smeared along the way a moving camera has come
//   fxaa()                        smooths the stair-steps on the edges of the finished picture
//   grade(options)                brightness, contrast, saturation, a tint, and a colour table
//   lensPass(fragment, options)   a pass of your own
//   cubeLUT(text) · loadLUT(src)  a colour table (a .cube file, a strip picture) as a texture for grade()
//   LENS_DEPTH                    the shader chunk a pass reads the depth of the picture with
//
// Each of these gives a pass maker; hand them to createLens in `passes`, in the order they should
// run. A page carries only the ones it names. Where an option is a number or a colour it may also
// be a function or a signal: it is asked again for every picture (a focus that follows something,
// a line that pulses).

import { Texture, material } from './gl.js';
import { createPass, GLSL } from './fx.js';
import { depthMaterial, rgb, SKIN } from './lit.js';
import { mat4 } from './math.js';
import { loadTexture } from './pack.js';
import { halton } from './upscale.js';

// a number or a colour as it is now: a function is asked, a signal is read
const now = (v) => (typeof v === 'function' ? v() : v && typeof v === 'object' && typeof v.get === 'function' ? v.get() : v);

/**
 * For a pass that reads depth (`depth: true`): paste into its fragment shader. It declares
 * `tDepth`, `uProj` and `uDepthMap` (the lens fills them) and gives viewZ(uv), how far along the
 * eye's own axis the thing drawn at that point of the picture is (a negative number: −distance),
 * viewAt(uv), where it is in the eye's space, and skyAt(uv), whether nothing was drawn there. All
 * work for a perspective and for an orthographic camera, and for a picture whose depth is reversed
 * (1.11; uDepthMap says how the stored depth becomes clip-space depth for uProj; left unset, it is
 * read as an ordinary one).
 */
export const LENS_DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uProj; uniform vec2 uDepthMap;
float depthAt(vec2 uv) { vec2 m = uDepthMap.x == 0.0 ? vec2(2.0, -1.0) : uDepthMap; return texture(tDepth, uv).x * m.x + m.y; }
bool skyAt(vec2 uv) { float d = texture(tDepth, uv).x; return uDepthMap.x == 1.0 ? d <= 0.0 : d >= 1.0; }
float viewZ(vec2 uv) { float n = depthAt(uv); return (uProj[3][2] - n * uProj[3][3]) / (n * uProj[2][3] - uProj[2][2]); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) * (uProj[2][3] * z + uProj[3][3]) - uProj[2].xy * z - uProj[3].xy) / vec2(uProj[0][0], uProj[1][1]), z); }
`;

/**
 * @internal — the boxes LENS_DEPTH reads, and filling them for a picture (`frame` as the lens hands it):
 * its depth, the projection that depth was made with and how to read it (a reversed picture is read as it is).
 */
export const depthBoxes = () => ({ tDepth: { value: null }, uProj: { value: null }, uDepthMap: { value: [2, -1] } });
export function lensDepth(u, frame) {
  u.tDepth.value = frame.depth;
  u.uProj.value = frame.reversed ? frame.camera.reversedProjection || frame.camera.projection : frame.camera.projection;
  if (u.uDepthMap) u.uDepthMap.value = frame.reversed ? [1, 0] : [2, -1];
}
/** @internal — stored depth → the clip-space depth the camera's ordinary projection would have given (1 − d, when reversed). */
export const plainDepth = (frame) => (frame.reversed ? [-2, 1] : [2, -1]);

/**
 * A pass of your own for createLens({ passes }). The fragment shader gets `in vec2 vUv`, declares
 * its own `out vec4`, and reads the picture so far from `uniform sampler2D tColor`; `uniform vec2
 * uPixel` is one pixel of it.
 *
 * stage: 'light' (the default: before the glow, on linear light that can be brighter than 1) or
 * 'screen' (after the film curve, on the colours the screen will show).
 * depth: true to read the depth of the scene: paste LENS_DEPTH into the shader.
 * uniforms: your own boxes; set their `value` whenever you like. update(frame): called before
 * every picture, with { camera, dt, width, height, pixelRatio, depth }.
 * name: what tools call it (the devtools list a lens's passes, and can step over one).
 */
export function lensPass(fragment, { uniforms = {}, stage = 'light', depth = false, defines = {}, update = null, name = '', kind = 'pass' } = {}) {
  const make = ({ renderer }) => {
    const u = { ...uniforms, tColor: { value: null }, uPixel: { value: [1, 1] } };
    if (depth) Object.assign(u, depthBoxes());
    const pass = createPass(fragment, u, { defines });
    return {
      stage, depth, kind, name,
      setSize(w, h) { u.uPixel.value = [1 / w, 1 / h]; },
      render(input, output, frame) {
        u.tColor.value = input;
        if (depth) lensDepth(u, frame);
        update?.(frame);
        pass.render(renderer, output);
      },
    };
  };
  make.uniforms = uniforms;
  return make;
}

// ── ambient occlusion ────────────────────────────────────────────────────────
// How open each point is to the light from all round, judged from the picture's own depth: a
// handful of points around it within `radius`, on a spiral turned differently for every pixel;
// each one that rises above the surface there shuts a little of the light out, the more the
// steeper it rises, and less the further away it is. The surface's facing is worked out from
// the depth too (the smaller of the two steps either way, so an edge does not bend it). Every
// look is at the middle of a pixel of the depth picture: a point is where its own depth says,
// not half a pixel aside, which on a surface seen at a slant would read as a step.
// (At half the size a look falls on the corner between four pixels: a hundredth of a pixel is
// added before rounding down, so it stays on one side and a step to the next pixel is a step.)
const AO = /* glsl */`
in vec2 vUv; out vec4 o;
uniform vec2 uPixel; uniform vec3 uAO;
${LENS_DEPTH}${GLSL.ign}
vec3 at(vec2 uv) { return viewAt((floor(uv / uPixel + 0.01) + 0.5) * uPixel); }
void main() {
  if (skyAt(vUv)) { o = vec4(1.0); return; }
  vec3 P = at(vUv);
  vec3 r = at(vUv + vec2(uPixel.x, 0.0)) - P, l = P - at(vUv - vec2(uPixel.x, 0.0));
  vec3 t = at(vUv + vec2(0.0, uPixel.y)) - P, b = P - at(vUv - vec2(0.0, uPixel.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  vec2 reach = 0.5 * uAO.x * vec2(uProj[0][0], uProj[1][1]) / (uProj[2][3] * P.z + uProj[3][3]);
  reach *= min(1.0, 0.15 / reach.y);
  float turn = ign(gl_FragCoord.xy) * 6.2832, shut = 0.0;
  for (int i = 0; i < TAPS; i++) {
    float k = (float(i) + 0.5) / float(TAPS), a = turn + float(i) * 2.39996;
    vec3 v = at(vUv + vec2(cos(a), sin(a)) * reach * k) - P;
    float vv = dot(v, v);
    shut += max(dot(N, v) * inversesqrt(vv + 0.000001) - uAO.y, 0.0) * max(1.0 - vv / (uAO.x * uAO.x), 0.0);
  }
  o = vec4(clamp(1.0 - shut / float(TAPS) * 4.0 * uAO.z, 0.0, 1.0));
}`;
// Smoothing the speckle away, along one direction at a time, without letting it run over an
// edge: a neighbour counts for less the further its depth is from this pixel's. The second of
// the two (LAST) also lays the result over the picture (2: shows it alone, as greys).
const AO_BLUR = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tAO; uniform vec2 uStep; uniform vec3 uAO;
#ifdef LAST
uniform sampler2D tColor;
#endif
${LENS_DEPTH}
void main() {
  float z = viewZ(vUv), sum = 0.0, n = 0.0;
  for (int i = -4; i <= 4; i++) {
    vec2 q = vUv + uStep * float(i);
    float w = max(1.0 - abs(viewZ(q) - z) / (0.25 * uAO.x - 0.01 * z), 0.0) + 0.0001;
    sum += texture(tAO, q).x * w; n += w;
  }
#ifdef LAST
  vec4 c = texture(tColor, vUv);
  o = LAST == 2 ? vec4(vec3(sum / n), 1.0) : vec4(c.rgb * (sum / n), c.a);
#else
  o = vec4(sum / n);
#endif
}`;

/**
 * Corners, creases and the ground under things a little darker, as they are where less of the
 * sky reaches: createLens({ passes: [ambientOcclusion()] }). It reads the depth of the picture,
 * so it works with any material and costs the same however much is in the scene.
 *
 * radius (0.5): how far, in the scene's own units, a thing darkens what is near it.
 * strength (1) · bias (0.03: raise it if flat surfaces show speckle) · samples (12: looks per
 * pixel; 8 is cheaper, 16 smoother) · scale (1: 0.5 works it out at half the size, four times
 * cheaper and a little softer) · only: true shows the shading alone, as greys.
 * radius, strength and bias may be functions or signals.
 */
export function ambientOcclusion({ radius = 0.5, strength = 1, bias = 0.03, samples = 12, scale = 1, only = false } = {}) {
  return ({ renderer }) => {
    const how = { value: [0.5, 0.03, 1] }, depth = depthBoxes();
    const look = createPass(AO, { ...depth, uPixel: { value: [1, 1] }, uAO: how }, { defines: { TAPS: Math.max(1, samples | 0) } });
    const along = createPass(AO_BLUR, { ...depth, tAO: { value: null }, uStep: { value: [0, 0] }, uAO: how });
    const over = createPass(AO_BLUR, { ...depth, tAO: { value: null }, tColor: { value: null }, uStep: { value: [0, 0] }, uAO: how }, { defines: { LAST: only ? 2 : 1 } });
    let a = null, b = null;
    return {
      stage: 'light', depth: true, kind: 'ambientOcclusion',
      setSize(w, h) {
        a?.dispose(); b?.dispose();
        const W = Math.max(2, Math.round(w * scale)), H = Math.max(2, Math.round(h * scale));
        a = renderer.target(W, H, { format: 'rgba8' }); b = renderer.target(W, H, { format: 'rgba8' });
        look.uniforms.uPixel.value = [1 / w, 1 / h]; along.uniforms.uStep.value = [1 / W, 0]; over.uniforms.uStep.value = [0, 1 / H];
      },
      render(input, output, frame) {
        how.value = [now(radius), now(bias), now(strength)];
        lensDepth(depth, frame);
        look.render(renderer, a);
        along.uniforms.tAO.value = a.texture; along.render(renderer, b);
        over.uniforms.tAO.value = b.texture; over.uniforms.tColor.value = input; over.render(renderer, output);
      },
      dispose() { a?.dispose(); b?.dispose(); },
    };
  };
}

// ── depth of field ───────────────────────────────────────────────────────────
// Every point of the picture is as blurred as a lens would draw it: not at all at the distance
// in focus, more the nearer or further it is (never more than `most`). A pixel gathers the
// points around it whose own blur reaches it. What lies behind may not spread over what is in
// front of it further than that is blurred itself: a sharp thing keeps a clean edge against a
// soft background, while something soft in front spreads over what is sharp behind it. Each
// look is at the middle of a pixel, so its colour and its depth are the same pixel's: between
// two, the colour would be a mix and a sharp edge would leak a faint halo.
const DOF = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec3 uLens;
${LENS_DEPTH}${GLSL.ign}
float blurAt(vec2 uv) { float d = -viewZ(uv); return clamp(uLens.y * (d - uLens.x) / max(d, 0.0001), -uLens.z, uLens.z); }
void main() {
  float mine = blurAt(vUv), turn = ign(gl_FragCoord.xy) * 6.2832, n = 1.0;
  vec4 c = texture(tColor, vUv);
  vec3 sum = c.rgb;
  vec2 wide = vec2(uPixel.x / uPixel.y, 1.0);
  for (int i = 0; i < TAPS; i++) {
    float far = sqrt((float(i) + 0.5) / float(TAPS)) * uLens.z, a = turn + float(i) * 2.39996;
    vec2 q = (floor((vUv + vec2(cos(a), sin(a)) * far * wide) / uPixel) + 0.5) * uPixel;
    float theirs = blurAt(q);
    if (theirs > mine) theirs = min(abs(theirs), abs(mine) * 2.0);
    float w = smoothstep(far - uPixel.y, far + uPixel.y, abs(theirs));
    sum += texture(tColor, q).rgb * w; n += w;
  }
  o = vec4(sum / n, c.a);
}`;

/**
 * Sharp at one distance and soft nearer and further, as a camera with a wide lens draws:
 * createLens({ passes: [depthOfField({ focus: 6 })] }). Bright points out of focus spread into
 * discs.
 *
 * focus (5): the distance from the eye that is sharp, in the scene's units.
 * aperture (0.015): how soft the far distance is drawn: the width of its blur as a part of the
 * picture's height. most (0.02): the most blur anything gets (things close to the eye would
 * otherwise grow without end). samples (24: looks per pixel; more is smoother).
 * focus, aperture and most may be functions or signals: focus: () => distance(camera.position, hero.position).
 */
export function depthOfField({ focus = 5, aperture = 0.015, most = 0.02, samples = 24 } = {}) {
  const uLens = { value: [5, 0.015, 0.02] };
  return lensPass(DOF, { kind: 'depthOfField', depth: true, uniforms: { uLens }, defines: { TAPS: Math.max(1, samples | 0) }, update() { uLens.value = [now(focus), now(aperture), now(most)]; } });
}

// ── smooth edges ─────────────────────────────────────────────────────────────
// Fast approximate anti-aliasing: where the brightness of the finished picture steps sharply,
// the pixel is mixed with its neighbours along the edge (never across it), and only as far as
// that keeps it between the darkest and the brightest of what is around it.
const FXAA = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel;
float grey(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float greyAt(vec2 at) { return grey(texture(tColor, at).rgb); }
void main() {
  vec4 c = texture(tColor, vUv);
  float m = grey(c.rgb), nw = greyAt(vUv + vec2(-uPixel.x, uPixel.y)), ne = greyAt(vUv + uPixel), sw = greyAt(vUv - uPixel), se = greyAt(vUv + vec2(uPixel.x, -uPixel.y));
  float lo = min(m, min(min(nw, ne), min(sw, se))), hi = max(m, max(max(nw, ne), max(sw, se)));
  if (hi - lo < max(0.04, hi * 0.125)) { o = c; return; }
  vec2 along = vec2((sw + se) - (nw + ne), (nw + sw) - (ne + se));
  along = clamp(along / (min(abs(along.x), abs(along.y)) + max((nw + ne + sw + se) * 0.03125, 0.0078125)), -8.0, 8.0) * uPixel;
  vec3 near = 0.5 * (texture(tColor, vUv - along / 6.0).rgb + texture(tColor, vUv + along / 6.0).rgb);
  vec3 both = 0.5 * near + 0.25 * (texture(tColor, vUv - along * 0.5).rgb + texture(tColor, vUv + along * 0.5).rgb);
  float g = grey(both);
  o = vec4(g < lo || g > hi ? near : both, c.a);
}`;

/**
 * Smooths the stair-steps on edges, on the finished picture: createLens({ samples: 0, passes:
 * [fxaa()] }). One cheap pass whatever is in the scene; it also smooths edges that drawing with
 * several samples cannot reach (a line another pass drew, a bright glint). Put it last, or before grade().
 */
export function fxaa() { return lensPass(FXAA, { kind: 'fxaa', stage: 'screen' }); }

// ── edges smoothed over several frames ────────────────────────────────────────
// Each picture was drawn a fraction of a pixel aside, so a pixel's own sample is one look at some place inside
// it: the looks are averaged, every one counting the same. What is remembered is found where this point was in
// the last picture (through the depth that was drawn), and may not stray from what is round the pixel now.
const SETTLE = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tHistory;
uniform vec2 uSize; uniform mat4 uBack; uniform vec2 uShare; uniform vec2 uDepthMap;
void main() {
  ivec2 cell = ivec2(floor(vUv * uSize)), top = ivec2(uSize) - 1;
  vec3 cur = texelFetch(tScene, clamp(cell, ivec2(0), top), 0).rgb, lo = cur, hi = cur;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 n = texelFetch(tScene, clamp(cell + ivec2(x, y), ivec2(0), top), 0).rgb; lo = min(lo, n); hi = max(hi, n); }
  float depth = texelFetch(tDepth, clamp(cell, ivec2(0), top), 0).r;
  vec4 was = uBack * vec4(vUv * 2.0 - 1.0, depth * uDepthMap.x + uDepthMap.y, 1.0);
  vec2 prev = was.xy / was.w * 0.5 + 0.5;
  bool known = uShare.y < 0.5 && was.w > 0.0 && prev.x >= 0.0 && prev.x <= 1.0 && prev.y >= 0.0 && prev.y <= 1.0;
  if (!known) { o = vec4(cur, 1.0); return; }
  vec3 held = clamp(texture(tHistory, prev).rgb, lo, hi);
  o = vec4(mix(held, cur, uShare.x), 1.0);
}`;
/**
 * Smooths edges over several frames (temporal anti-aliasing): createLens({ passes: [taa()] }). Every
 * picture is drawn a fraction of a pixel aside (the lens moves the camera's projection for it), and the
 * pictures are added up in one that follows the camera through the depth of what was drawn. A still
 * view settles in `frames` pictures (8) to edges, thin lines and glints smoother than drawing with
 * several samples gives, and to detail finer than a pixel in what a shader draws; it asks for those
 * pictures itself in a scene that draws only on demand. What moves on its own leaves a faint trail
 * (there are no motion vectors; a moving camera is followed exactly). Put it first among the passes.
 * It works on light, before the glow; the upscaler's 'temporal' mode does the same on its own, without a lens.
 */
export function taa({ frames = 8 } = {}) {
  return ({ renderer, invalidate }) => {
    const settle = createPass(SETTLE, { tScene: { value: null }, tDepth: { value: null }, tHistory: { value: null }, uSize: { value: [1, 1] }, uBack: { value: mat4.create() }, uShare: { value: [1, 1] }, uDepthMap: { value: [2, -1] } });
    const show = createPass('in vec2 vUv; out vec4 o; uniform sampler2D tColor; void main() { o = textureLod(tColor, vUv, 0.0); }', { tColor: { value: null } });
    const before = mat4.create(), back = mat4.create(), every = Math.max(2, frames | 0);
    let history = [null, null], flip = 0, count = 0, left = 0, had = false, mine = false, W = 1, H = 1; const aside = [0, 0];
    return {
      stage: 'light', depth: true, kind: 'taa',
      setSize(w, h) { history[0]?.dispose(); history[1]?.dispose(); W = w; H = h; history = [renderer.target(w, h, { format: 'rgba16f' }), renderer.target(w, h, { format: 'rgba16f' })]; had = false; count = 0; left = 0; },
      /** Asked by the lens before it draws the scene: how far aside this picture is drawn, in pixels. */
      aside(frame) {
        if (frame.held) return aside;                       // a tool is holding this moment: the same picture again
        if (mine) mine = false; else left = every;          // a picture this pass asked for refines the view; any other is something new, to be followed by `frames` of them
        aside[0] = halton((count % every) + 1, 2) - 0.5; aside[1] = halton((count % every) + 1, 3) - 0.5;
        return aside;
      },
      render(input, output, frame) {
        const vp = frame.camera.viewProjection, u = settle.uniforms, to = history[flip], from = history[1 - flip];
        if (!had) before.set(vp);
        mat4.invert(back, vp); mat4.multiply(u.uBack.value, before, back);       // a point on the screen now → where it was in the last picture
        if (!frame.held) before.set(vp);
        u.tScene.value = input; u.tDepth.value = frame.depth; u.tHistory.value = from.texture; u.uSize.value = [W, H]; u.uDepthMap.value = plainDepth(frame);
        u.uShare.value = [1 / Math.min(count + 1, every), had ? 0 : 1];        // the first pictures of a view count alike; after them a new one counts as one of `frames`
        settle.render(renderer, to);
        show.uniforms.tColor.value = to.texture; show.render(renderer, output);
        if (frame.held) return;
        had = true; flip = 1 - flip; count++;
        if (--left > 0 && invalidate) { mine = true; invalidate('the lens', 'gathering frames'); }
      },
      /** For a test: how many pictures of this view have been added up. */
      get frames() { return count; },
      dispose() { history[0]?.dispose(); history[1]?.dispose(); history = [null, null]; },
    };
  };
}

// ── an outline ───────────────────────────────────────────────────────────────
// The named meshes are drawn once more into a small picture of their own: red where they are,
// green where nothing in the scene stands in front of them. A point of the finished picture
// that is not on them but has them within `width` pixels becomes part of the line.
const MASK = /* glsl */`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${LENS_DEPTH}
void main() {
  float behind = -viewZ(gl_FragCoord.xy * uPixel);
  o = vec4(1.0, vDepth <= behind + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0, 0.0, 1.0);
}`;
const EDGE = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tMask; uniform vec2 uPixel;
uniform vec4 uLine; uniform vec4 uHidden; uniform float uFill;
void main() {
  vec4 c = texture(tColor, vUv);
  if (uLine.w <= 0.0) { o = c; return; }
  vec2 m = texture(tMask, vUv).xy, near = vec2(0.0);
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 0.5236;
    vec2 d = vec2(cos(a), sin(a)) * uPixel * uLine.w;
    near = max(near, max(texture(tMask, vUv + d).xy, texture(tMask, vUv + d * 0.5).xy));
  }
  vec4 line = mix(uHidden, vec4(uLine.rgb, 1.0), near.x > 0.0 ? near.y / near.x : 1.0);
  c.rgb = mix(c.rgb, uLine.rgb, uFill * m.y);
  o = vec4(mix(c.rgb, line.rgb, near.x * (1.0 - m.x) * line.a), c.a);
}`;
const MARK = 1 << 20;                                    // the layer bit the named meshes wear while their picture is drawn
const mark = (node, on) => { node.layers = on ? node.layers | MARK : node.layers & ~MARK; for (const c of node.children) mark(c, on); };

/**
 * A line round the meshes you name, for what is picked or what the pointer is over:
 *
 *   const picked = signal(null);
 *   createLens({ passes: [outline({ of: picked, colour: '#ffb020' })] })
 *
 * of: a node, a list or a Set of them, or a signal or a function that gives one of these; nothing:
 * no line. A node stands for everything under it, and the line goes round them all together.
 * colour ('#ffaa00') · width (2, in CSS pixels) · hidden (0.35: how much of the line shows where
 * the thing is behind something else; 0: none) · hiddenColour (the same colour) · fill (0: how
 * much of the colour is laid over the thing itself, where it can be seen).
 * colour, width, hidden, hiddenColour and fill may be functions or signals. The shapes are drawn as the
 * standard materials place them (bones and copies included); a material that moves its own
 * corners in its shader is outlined where it would be without that.
 */
export function outline({ of = null, colour = '#ffaa00', width = 2, hidden = 0.35, hiddenColour = null, fill = 0 } = {}) {
  return ({ renderer, scene }) => {
    const depth = depthBoxes();
    const shape = depthMaterial();
    shape.fragment = MASK; shape.uniforms = { ...depth, uPixel: { value: [1, 1] } }; shape.polygonOffset = null; shape.cull = 'none';
    const edge = createPass(EDGE, { tColor: { value: null }, tMask: { value: null }, uPixel: shape.uniforms.uPixel, uLine: { value: [1, 1, 1, 0] }, uHidden: { value: [1, 1, 1, 0] }, uFill: { value: 0 } });
    let mask = null;
    return {
      stage: 'screen', depth: true, kind: 'outline',
      setSize(w, h) { mask?.dispose(); mask = renderer.target(w, h, { format: 'rgba8', depth: true, samples: 4 }); shape.uniforms.uPixel.value = [1 / w, 1 / h]; edge.uniforms.tMask.value = mask.texture; },
      render(input, output, frame) {
        const what = now(of), nodes = !what ? [] : what.children ? [what] : [...what], u = edge.uniforms;
        u.tColor.value = input; u.uLine.value[3] = 0;
        if (nodes.length) {
          lensDepth(depth, frame);
          for (const n of nodes) mark(n, true);
          renderer.setTarget(mask); renderer.clear(0, 0, 0, 0);
          renderer.render(scene, frame.camera, { override: shape, layers: MARK });
          for (const n of nodes) mark(n, false);
          const c = rgb(now(colour)), back = now(hiddenColour);
          u.uLine.value = [c[0], c[1], c[2], Math.max(0.5, now(width) * frame.pixelRatio)];
          u.uHidden.value = [...(back ? rgb(back) : c), now(hidden)];
          u.uFill.value = now(fill);
        }
        edge.render(renderer, output);
      },
      dispose() { mask?.dispose(); },
    };
  };
}

// ── reflections ──────────────────────────────────────────────────────────────
// What a shiny floor shows of the things standing on it, taken from the picture itself: from
// each point of a mirroring surface a ray leaves the way a mirror would send the eye's own, and
// is followed through the picture's depth until it goes behind something; the colour there is
// what the surface shows. The surface's facing is worked out from the depth (as the ambient
// occlusion does). A ray that leaves the picture, comes back towards the eye, or passes behind
// a thing without meeting its front finds nothing, and nothing is added: what is not in the
// picture cannot be mirrored from it.
const MIRRORS = /* glsl */`
in float vDepth; out vec4 o;
uniform vec2 uPixel;
${LENS_DEPTH}
void main() { o = vec4(vDepth <= -viewZ(gl_FragCoord.xy * uPixel) + fwidth(vDepth) * 2.0 + vDepth * 0.002 ? 1.0 : 0.0); }`;
const MIRROR = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec2 uPixel; uniform vec4 uMirror; uniform vec4 uRay;
#ifdef OF
uniform sampler2D tMask;
#endif
${LENS_DEPTH}${GLSL.ign}
vec3 at(vec2 uv) { return viewAt((floor(uv / uPixel + 0.01) + 0.5) * uPixel); }
vec2 seen(vec3 p) { vec4 c = uProj * vec4(p, 1.0); return c.xy / c.w * 0.5 + 0.5; }
void main() {
  vec4 c = texture(tColor, vUv);
  o = c;
  float on = uMirror.x;
#ifdef OF
  on *= texture(tMask, vUv).x;
#endif
  if (on <= 0.0 || skyAt(vUv)) return;
  vec3 P = at(vUv);
  vec3 r = at(vUv + vec2(uPixel.x, 0.0)) - P, l = P - at(vUv - vec2(uPixel.x, 0.0));
  vec3 t = at(vUv + vec2(0.0, uPixel.y)) - P, b = P - at(vUv - vec2(0.0, uPixel.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)), V = normalize(P), R = reflect(V, N);
  // how much a surface mirrors at this slant (more, the flatter it is looked along), and less for a ray that comes back towards the eye
  float facing = max(dot(-V, N), 0.0), mirrors = uMirror.y + (1.0 - uMirror.y) * pow(1.0 - facing, 5.0), back = smoothstep(0.25, -0.1, R.z);
  if (back <= 0.0) return;
  // along the ray, in steps that begin small and grow; the first step that is behind what the picture has there is where it went in
  float reach = uRay.x, far = 0.0, near = 0.0, found = 0.0, jitter = ign(gl_FragCoord.xy);
  vec3 from = P + N * (0.002 * -P.z + 0.01);
  for (int i = 0; i < STEPS; i++) {
    float k = (float(i) + jitter + 0.2) / float(STEPS);
    far = reach * k * k;
    vec3 p = from + R * far;
    if (p.z >= -uRay.z) break;                                  // it has come to the eye's own plane
    vec2 uv = seen(p);
    if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) break;
    float gap = viewZ(uv) - p.z;                                // how far behind what is drawn there the ray is
    if (gap > 0.0) { found = gap < uRay.y + 0.08 * (far - near) + 0.02 * -p.z ? 1.0 : 0.0; break; }
    near = far;
  }
  if (found < 0.5) return;
  // between the last step in front and the first behind: halved a few times
  for (int i = 0; i < 6; i++) {
    float mid = 0.5 * (near + far);
    vec3 p = from + R * mid;
    if (viewZ(seen(p)) - p.z > 0.0) far = mid; else near = mid;
  }
  vec2 hit = seen(from + R * far);
  if (skyAt(hit)) return;
  // a rough surface shows it blurred, more the further off the thing is
  vec3 shown = vec3(0.0);
  float blur = uMirror.z * far / max(-P.z, 0.001), turn = jitter * 6.2832;
  for (int i = 0; i < 6; i++) { float a = turn + float(i) * 2.39996, q = sqrt((float(i) + 0.5) / 6.0) * blur; shown += texture(tColor, hit + vec2(cos(a), sin(a)) * q * vec2(uPixel.y / uPixel.x, 1.0) * 0.5).rgb; }
  vec2 edge = min(hit, 1.0 - hit);
  float fade = smoothstep(0.0, uMirror.w, min(edge.x, edge.y)) * back * (1.0 - smoothstep(0.7, 1.0, far / reach));
  o = vec4(c.rgb + shown / 6.0 * (on * mirrors * fade), c.a);
}`;

/**
 * Reflections of what is in the picture, on the surfaces you name: a wet street, a polished floor, still water:
 *
 *   createLens({ passes: [reflections({ of: floor, strength: 0.8 })] })
 *
 * of: a node, a list or a Set of them, or a signal or a function that gives one of these (a node stands for
 * everything under it); not given: every surface mirrors. strength (1) · fresnel (0.04: how much it mirrors
 * looked at straight on; it mirrors more the flatter it is looked along, as water does; 1: a mirror) ·
 * roughness (0: sharp; more: blurred, the more the further off the mirrored thing is) · reach (20: how far a
 * ray is followed, in the scene's units) · thickness (0.4: how deep a thing is taken to be behind its front) ·
 * steps (32: looks along a ray; more is surer and costs more) · fade (0.1: the share of the picture, at its
 * edges, over which a reflection fades out). strength, fresnel and roughness may be functions or signals.
 * It is added to what the surface already shows. It mirrors only what the picture holds: nothing behind the
 * eye, off the picture's edge or hidden behind another thing.
 */
export function reflections({ of = null, strength = 1, fresnel = 0.04, roughness = 0, reach = 20, thickness = 0.4, steps = 32, fade = 0.1 } = {}) {
  return ({ renderer, scene }) => {
    const depth = depthBoxes(), uPixel = { value: [1, 1] }, named = of != null;
    const shape = named ? depthMaterial() : null;
    if (shape) { shape.fragment = MIRRORS; shape.uniforms = { ...depth, uPixel }; shape.polygonOffset = null; shape.cull = 'none'; }
    const mirror = createPass(MIRROR, { ...depth, tColor: { value: null }, tMask: { value: null }, uPixel, uMirror: { value: [1, 0.04, 0, 0.1] }, uRay: { value: [20, 0.4, 0.1, 0] } }, { defines: named ? { STEPS: Math.max(4, steps | 0), OF: 1 } : { STEPS: Math.max(4, steps | 0) } });
    let mask = null;
    return {
      stage: 'light', depth: true, kind: 'reflections',
      setSize(w, h) { mask?.dispose(); mask = named ? renderer.target(w, h, { format: 'rgba8', depth: true }) : null; uPixel.value = [1 / w, 1 / h]; mirror.uniforms.tMask.value = mask?.texture ?? null; },
      render(input, output, frame) {
        const what = named ? now(of) : null, nodes = !what ? [] : what.children ? [what] : [...what], u = mirror.uniforms;
        lensDepth(depth, frame);
        if (named) {
          for (const n of nodes) mark(n, true);
          renderer.setTarget(mask); renderer.clear(0, 0, 0, 0);
          if (nodes.length) renderer.render(scene, frame.camera, { override: shape, layers: MARK });
          for (const n of nodes) mark(n, false);
        }
        u.tColor.value = input;
        u.uMirror.value = [named && !nodes.length ? 0 : now(strength), now(fresnel), now(roughness) * 0.25, Math.max(1e-4, fade)];
        u.uRay.value = [reach, thickness, frame.camera.near, 0];
        mirror.render(renderer, output);
      },
      dispose() { mask?.dispose(); },
    };
  };
}

// ── the blur of a moving eye ─────────────────────────────────────────────────
// Where each point of the picture was in the picture before, were nothing in the scene to have
// moved: its place in the world from its depth, seen again through the eye as it was. The
// picture is smeared along the way from there to here, as a shutter left open would smear it.
// Things that move by themselves are not smeared for that: only the eye's own movement is known from
// depth. With `objects` the scene's meshes are drawn once more, each writing how far its own points
// have come since the picture before (where the mesh was then is kept), and the smear follows that:
// a ball thrown across a still room is smeared and the room is not. A point beside a fast thing,
// where the thing was or will be within this picture's time, takes the thing's way too, so the
// smear reaches a little past the thing's own outline.
const WAY_V = /* glsl */`
in vec3 position; in mat4 instanceMatrix;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform mat4 uWasMoved; uniform mat4 uWasVP;
${SKIN}
out vec4 vNow; out vec4 vWas;
void main() {
  vec4 w = skinned(modelMatrix * instanceMatrix) * vec4(position, 1.0);
  vNow = projectionMatrix * (viewMatrix * w);
  vWas = uWasVP * (uWasMoved * w);                 // where the mesh was, through the eye as it was (bones as they are now)
  gl_Position = vNow;
}`;
const WAY_F = /* glsl */`
in vec4 vNow; in vec4 vWas; out vec4 o;
void main() { o = vec4(vWas.w > 0.0 ? (vNow.xy / vNow.w - vWas.xy / vWas.w) * 0.5 : vec2(0.0), 0.0, 1.0); }`;
const SMEAR = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform mat4 uBefore; uniform vec2 uSmear; uniform vec2 uDepthMap;
#ifdef OBJECTS
uniform sampler2D tWay; uniform float uWide;
#endif
${GLSL.ign}
void main() {
  vec4 was = uBefore * vec4(vUv * 2.0 - 1.0, texture(tDepth, vUv).x * uDepthMap.x + uDepthMap.y, 1.0);
  vec2 way = was.w > 0.0 ? vUv - (was.xy / was.w * 0.5 + 0.5) : vec2(0.0);
#ifdef OBJECTS
  vec4 own = texture(tWay, vUv);
  if (own.a > 0.5) way = own.xy;                    // what is drawn here says itself how far it has come
  // … and a fast thing beside this point, whose way passes over it, smears over it
  float best = dot(way, way);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.78539816;
    vec2 off = vec2(cos(a) / uWide, sin(a)) * (uSmear.y * 0.5);
    vec4 by = texture(tWay, vUv + off);
    float l2 = dot(by.xy, by.xy);
    if (by.a < 0.5 || l2 <= best) continue;
    vec2 dir = by.xy * inversesqrt(l2);
    float along = dot(-off, dir), aside = abs(off.x * dir.y - off.y * dir.x);
    if (abs(along) <= sqrt(l2) * 0.5 + 1e-4 && aside < uSmear.y * 0.2) { best = l2; way = by.xy; }
  }
#endif
  way *= uSmear.x;
  float far = length(way);
  if (far < 1e-5) { o = texture(tColor, vUv); return; }
  way *= min(1.0, uSmear.y / far);
  vec4 sum = vec4(0.0);
  float start = ign(gl_FragCoord.xy) - 0.5;
  for (int i = 0; i < TAPS; i++) sum += texture(tColor, vUv - way * ((float(i) + 0.5 + start) / float(TAPS) - 0.5));
  o = sum / float(TAPS);
}`;

/**
 * The blur of a moving eye: createLens({ passes: [motionBlur()] }). When the camera turns or travels, the picture
 * is smeared along the way each point has come since the picture before, as a film camera's shutter would.
 *
 * strength (1: the whole way since the last picture; 0.5: half of it, a faster shutter) · most (0.05: no point is
 * smeared further than this share of the picture's height) · samples (12: looks along the way). strength may be
 * a function or a signal.
 * objects (false): true smears things that move by themselves as well (a thrown ball, a spinning wheel, a car
 * that passes): the scene's meshes are drawn once more, small and plain, to say how far each has come. Without
 * it only the camera's movement is known, and a thing that moves by itself stays sharp. A mesh moved by its
 * bones is smeared by how the whole mesh moved, not by each bone.
 */
export function motionBlur({ strength = 1, most = 0.05, samples = 12, objects = false } = {}) {
  return ({ renderer, scene }) => {
    const u = { tColor: { value: null }, tDepth: { value: null }, uBefore: { value: mat4.create() }, uSmear: { value: [1, 0.05] }, uDepthMap: { value: [2, -1] } };
    if (objects) { u.tWay = { value: null }; u.uWide = { value: 1 }; }
    const smear = createPass(SMEAR, u, { defines: objects ? { TAPS: Math.max(2, samples | 0), OBJECTS: 1 } : { TAPS: Math.max(2, samples | 0) } }), before = mat4.create(), back = mat4.create();
    // where each mesh was in the picture before, and what has moved it since: asked for each mesh as it is drawn
    const was = new WeakMap(), moved = mat4.create(), inverse = mat4.create(), still = mat4.create();
    const ways = objects ? material({ vertex: WAY_V, fragment: WAY_F, cull: 'none', uniforms: {
      uWasVP: { value: before },
      uWasMoved: () => { const n = renderer.drawing, w = n && was.get(n); return w ? mat4.multiply(moved, w, mat4.invert(inverse, n.world)) : still; },
    } }) : null;
    const keep = (n) => { if (n.visible === false) return; if (n.geometry && n.material) { let w = was.get(n); if (!w) was.set(n, w = new Float32Array(16)); w.set(n.world); } for (const c of n.children) keep(c); };
    let first = true, way = null;
    return {
      stage: 'light', depth: true, kind: 'motionBlur',
      setSize(w, h) { way?.dispose(); way = objects ? renderer.target(w, h, { depth: true, filter: 'nearest' }) : null; if (objects) { u.tWay.value = way.texture; u.uWide.value = w / h; } },
      render(input, output, frame) {
        const now_ = frame.camera.viewProjection;
        // from where a point is in this picture to where it was in the last: back out through this eye, in through the one before
        if (first) { before.set(now_); first = false; }
        mat4.invert(back, now_); mat4.multiply(u.uBefore.value, before, back);
        if (way) {
          renderer.setTarget(way); renderer.clear(0, 0, 0, 0);
          renderer.render(scene, frame.camera, { override: ways, layers: 1 });
          if (!frame.held) keep(scene);
        }
        if (!frame.held) before.set(now_);                 // a tool is holding this moment: the picture before it stays the one before it
        u.tColor.value = input; u.tDepth.value = frame.depth; u.uDepthMap.value = plainDepth(frame); u.uSmear.value = [now(strength), most];
        smear.render(renderer, output);
      },
      dispose() { way?.dispose(); way = null; },
    };
  };
}

// ── colour ───────────────────────────────────────────────────────────────────
// The table is a strip of squares: blue runs from the first square to the last, and in each
// square red runs to the right and green from the first row on. A colour is looked up in the
// two squares its blue lies between.
const GRADE = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor; uniform vec4 uGrade; uniform vec3 uTint;
#ifdef LUT
uniform sampler2D tLut; uniform float uLutSize;
vec3 look(vec3 c) {
  float n = uLutSize, b = c.b * (n - 1.0), lo = floor(b), hi = min(lo + 1.0, n - 1.0);
  vec2 at = (c.rg * (n - 1.0) + 0.5) / vec2(n * n, n);
  return mix(textureLod(tLut, at + vec2(lo / n, 0.0), 0.0).rgb, textureLod(tLut, at + vec2(hi / n, 0.0), 0.0).rgb, b - lo);
}
#endif
void main() {
  vec4 c = texture(tColor, vUv);
  vec3 g = (c.rgb - 0.5) * uGrade.y + 0.5 + uGrade.x;
  g = clamp(mix(vec3(dot(g, vec3(0.2126, 0.7152, 0.0722))), g, uGrade.z) * uTint, 0.0, 1.0);
#ifdef LUT
  g = mix(g, look(g), uGrade.w);
#endif
  o = vec4(g, c.a);
}`;

/**
 * The look of the finished picture: createLens({ passes: [grade({ saturation: 1.15, lut: loadLUT('/looks/dusk.cube') })] }).
 *
 * brightness (0: added) · contrast (1: around mid grey) · saturation (1; 0: black and white) ·
 * tint ('#ffffff': every colour is multiplied by it) · lut: a colour table from cubeLUT() or
 * loadLUT(), or the promise of one (the picture is shown without it until it has come), with
 * strength (1: how much of the table's answer is taken). All but lut may be functions or signals.
 * The table is applied to the colours the screen will show, after the film curve, as tables made
 * for ordinary video expect.
 */
export function grade({ lut = null, strength = 1, brightness = 0, contrast = 1, saturation = 1, tint = '#ffffff' } = {}) {
  const u = { uGrade: { value: [0, 1, 1, 1] }, uTint: { value: [1, 1, 1] } };
  if (lut) {
    // until the table is here: one that changes nothing (two steps a side, the corners of the colour cube)
    u.tLut = { value: new Texture({ width: 4, height: 2, data: new Uint8Array([0, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255, 255, 0, 255, 255, 0, 255, 0, 255, 255, 255, 0, 255, 0, 255, 255, 255, 255, 255, 255, 255]) }) };
    u.uLutSize = { value: 2 };
    const take = (t) => { u.tLut.value = t; u.uLutSize.value = t.height; };
    if (typeof lut.then === 'function') lut.then(take, (e) => console.error('[clarity-gl] grade: the colour table did not load:', e?.message ?? e)); else take(lut);
  }
  return lensPass(GRADE, { kind: 'grade', stage: 'screen', uniforms: u, defines: lut ? { LUT: 1 } : {}, update() { u.uGrade.value = [now(brightness), now(contrast), now(saturation), now(strength)]; u.uTint.value = rgb(now(tint)); } });
}

/**
 * The colour table of a .cube file (the text of it) as a texture for grade({ lut }). Tables of
 * three dimensions, over colours from 0 to 1, which is how looks for ordinary video are written.
 */
export function cubeLUT(text) {
  let n = 0;
  const rows = [];
  for (const raw of String(text).split('\n')) {
    const w = raw.trim().split(/\s+/);
    if (w[0] === 'LUT_3D_SIZE') n = Number(w[1]);
    else if (w[0] === 'LUT_1D_SIZE') throw new Error('[clarity-gl] cubeLUT: this table has one dimension; grade() needs one of three (LUT_3D_SIZE)');
    else if (/^[-+.\d]/.test(w[0]) && w.length >= 3) rows.push(w);
  }
  if (!(n >= 2) || rows.length < n * n * n) throw new Error(`[clarity-gl] cubeLUT: not a whole table (LUT_3D_SIZE ${n || 'missing'}, ${rows.length} colours)`);
  const data = new Uint8Array(n * n * n * 4);
  // the file counts red fastest, then green, then blue
  for (let b = 0, i = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++, i++) {
    const at = (g * n * n + b * n + r) * 4;
    for (let k = 0; k < 3; k++) data[at + k] = Math.max(0, Math.min(255, Math.round(Number(rows[i][k]) * 255)));
    data[at + 3] = 255;
  }
  return new Texture({ width: n * n, height: n, data });
}

/**
 * Loads a colour table for grade({ lut }): a .cube file, or a strip picture (squares side by
 * side, blue from the first to the last; in each, red to the right and green downwards: 256×16,
 * 1024×32 …, as game engines write them).
 */
export async function loadLUT(src, { fetch: get = globalThis.fetch } = {}) {
  if (!/\.cube($|[?#])/i.test(src)) return loadTexture(src, { srgb: false, wrap: 'clamp', fetch: get });
  const res = await get(src);
  if (!res.ok) throw new Error(`[clarity-gl] could not load ${src}: ${res.status}`);
  return cubeLUT(await res.text());
}
