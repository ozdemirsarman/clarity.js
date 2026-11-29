// @clarity-js/gl — passes: what a lens can do to a picture besides making it glow.
//
//   createLens({ passes: [ambientOcclusion(), depthOfField({ focus: 6 }), outline({ of: () => picked }), fxaa(), grade({ lut })] })
//
//   ambientOcclusion(options)     corners and creases a little darker, read from the depth of the picture
//   depthOfField(options)         sharp at one distance, soft nearer and further
//   outline(options)              a line round the meshes you name: what is picked, what the pointer is over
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

import { Texture } from './gl.js';
import { createPass, GLSL } from './fx.js';
import { depthMaterial, rgb } from './lit.js';
import { loadTexture } from './pack.js';

// a number or a colour as it is now: a function is asked, a signal is read
const now = (v) => (typeof v === 'function' ? v() : v && typeof v === 'object' && typeof v.get === 'function' ? v.get() : v);

/**
 * For a pass that reads depth (`depth: true`): paste into its fragment shader. It declares
 * `tDepth` and `uProj` (the lens fills them) and gives viewZ(uv), how far along the eye's own
 * axis the thing drawn at that point of the picture is (a negative number: −distance), and
 * viewAt(uv), where it is in the eye's space. Both work for a perspective and for an
 * orthographic camera.
 */
export const LENS_DEPTH = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uProj;
float viewZ(vec2 uv) { float n = texture(tDepth, uv).x * 2.0 - 1.0; return (uProj[3][2] - n * uProj[3][3]) / (n * uProj[2][3] - uProj[2][2]); }
vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3(((uv * 2.0 - 1.0) * (uProj[2][3] * z + uProj[3][3]) - uProj[2].xy * z - uProj[3].xy) / vec2(uProj[0][0], uProj[1][1]), z); }
`;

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
 */
export function lensPass(fragment, { uniforms = {}, stage = 'light', depth = false, defines = {}, update = null } = {}) {
  const make = ({ renderer }) => {
    const u = { ...uniforms, tColor: { value: null }, uPixel: { value: [1, 1] } };
    if (depth) { u.tDepth = { value: null }; u.uProj = { value: null }; }
    const pass = createPass(fragment, u, { defines });
    return {
      stage, depth,
      setSize(w, h) { u.uPixel.value = [1 / w, 1 / h]; },
      render(input, output, frame) {
        u.tColor.value = input;
        if (depth) { u.tDepth.value = frame.depth; u.uProj.value = frame.camera.projection; }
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
  if (texture(tDepth, vUv).x >= 1.0) { o = vec4(1.0); return; }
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
    const how = { value: [0.5, 0.03, 1] }, depth = { tDepth: { value: null }, uProj: { value: null } };
    const look = createPass(AO, { ...depth, uPixel: { value: [1, 1] }, uAO: how }, { defines: { TAPS: Math.max(1, samples | 0) } });
    const along = createPass(AO_BLUR, { ...depth, tAO: { value: null }, uStep: { value: [0, 0] }, uAO: how });
    const over = createPass(AO_BLUR, { ...depth, tAO: { value: null }, tColor: { value: null }, uStep: { value: [0, 0] }, uAO: how }, { defines: { LAST: only ? 2 : 1 } });
    let a = null, b = null;
    return {
      stage: 'light', depth: true,
      setSize(w, h) {
        a?.dispose(); b?.dispose();
        const W = Math.max(2, Math.round(w * scale)), H = Math.max(2, Math.round(h * scale));
        a = renderer.target(W, H, { format: 'rgba8' }); b = renderer.target(W, H, { format: 'rgba8' });
        look.uniforms.uPixel.value = [1 / w, 1 / h]; along.uniforms.uStep.value = [1 / W, 0]; over.uniforms.uStep.value = [0, 1 / H];
      },
      render(input, output, frame) {
        how.value = [now(radius), now(bias), now(strength)];
        depth.tDepth.value = frame.depth; depth.uProj.value = frame.camera.projection;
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
  return lensPass(DOF, { depth: true, uniforms: { uLens }, defines: { TAPS: Math.max(1, samples | 0) }, update() { uLens.value = [now(focus), now(aperture), now(most)]; } });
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
export function fxaa() { return lensPass(FXAA, { stage: 'screen' }); }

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
    const depth = { tDepth: { value: null }, uProj: { value: null } };
    const shape = depthMaterial();
    shape.fragment = MASK; shape.uniforms = { ...depth, uPixel: { value: [1, 1] } }; shape.polygonOffset = null; shape.cull = 'none';
    const edge = createPass(EDGE, { tColor: { value: null }, tMask: { value: null }, uPixel: shape.uniforms.uPixel, uLine: { value: [1, 1, 1, 0] }, uHidden: { value: [1, 1, 1, 0] }, uFill: { value: 0 } });
    let mask = null;
    return {
      stage: 'screen', depth: true,
      setSize(w, h) { mask?.dispose(); mask = renderer.target(w, h, { format: 'rgba8', depth: true, samples: 4 }); shape.uniforms.uPixel.value = [1 / w, 1 / h]; edge.uniforms.tMask.value = mask.texture; },
      render(input, output, frame) {
        const what = now(of), nodes = !what ? [] : what.children ? [what] : [...what], u = edge.uniforms;
        u.tColor.value = input; u.uLine.value[3] = 0;
        if (nodes.length) {
          depth.tDepth.value = frame.depth; depth.uProj.value = frame.camera.projection;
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
  return lensPass(GRADE, { stage: 'screen', uniforms: u, defines: lut ? { LUT: 1 } : {}, update() { u.uGrade.value = [now(brightness), now(contrast), now(saturation), now(strength)]; u.uTint.value = rgb(now(tint)); } });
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
