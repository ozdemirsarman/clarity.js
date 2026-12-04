// @clarity-js/gl — sprites: a picture or a patch of colour that always faces the eye.
//
//   <Sprite map={ leaf } size={ 0.6 } position={ [0, 2, 0] } />
//   <Sprite color="#ffcc00" size={ 0.04 } attenuate={ false } />        a marker: the same size on the screen wherever it is
//   <Sprite sheet={ hero } play="run" flipX={ left } />                  a frame of a sheet (sheet.js), or one of its clips playing
//   <Sprite sheet={ hero } frame="idle0" upright />                      upright: it stands on the ground and turns only round its own height
//   const s = createSprite(lights, { map, size: [2, 1] })                by hand: s.node, s.set({ … })
//
// A health bar over a head, a lamp's glare, a tree far away, a mark on a map; with a sheet, a
// character drawn frame by frame. Many of them at once: <Sprites> (sprites.js), one draw call.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { node3d, bind, read, callback } from './components.js';

// The node's place is taken to the eye's space and the corners are set out from it there, in the
// eye's own plane, turned by uTurn. uSize.z says the size is a part of the picture's height: the
// corner is then pushed out by how far away it is, which the picture divides away again.
// uFrame is the part of the picture that is shown (a frame of a sheet); uHow.x: that frame lies on
// its side in the sheet; uHow.y: the sprite stands upright in the world and turns only round its height.
const SPRITE_V = /* glsl */`
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uSize; uniform vec3 uTurn; uniform vec4 uFrame; uniform vec2 uHow;
out vec2 vUv; out float vDepth;
void main() {
  vec4 e = viewMatrix * vec4(modelMatrix[3].xyz, 1.0);
  vec2 c = (position.xy - uTurn.yz) * uSize.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  float co = cos(uTurn.x), si = sin(uTurn.x);
  c = vec2(c.x * co - c.y * si, c.x * si + c.y * co);
  if (uSize.z > 0.5) c *= 2.0 * (projectionMatrix[2][3] * e.z + projectionMatrix[3][3]) / projectionMatrix[1][1];
  if (uHow.y > 0.5) {
    vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 side = cross(up, vec3(0.0, 0.0, 1.0));
    float l = length(side);
    if (l > 1e-4) side /= l; else side = vec3(1.0, 0.0, 0.0);
    e.xyz += side * c.x + up * c.y;
  } else e.xy += c;
  vec2 t = mix(uv, vec2(1.0 - uv.y, uv.x), uHow.x);
  vUv = uFrame.xy + t * (uFrame.zw - uFrame.xy);
  vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}`;
/**
 * GLSL: `shown(colour, depth, asDrawn)`, what a sprite or a tile writes. asDrawn 1: the colours of the picture as
 * they were painted (the film curve that lit surfaces go through is left out: pixel art keeps its palette); fog as ever.
 * It needs LIGHTS (or uFog, uFogColor, uScreen, acesHill and toSRGB) before it.
 */
export const SHOWN = /* glsl */`
vec3 shown(vec3 c, float depth, float asDrawn) {
  if (asDrawn < 0.5) return finish(c, depth);
  if (uScreen > 0.5) c = toSRGB(c);
  float f = 1.0;
  if (uFog.y > 0.0) f = clamp((uFog.y - depth) / max(uFog.y - uFog.x, 1e-4), 0.0, 1.0);
  float d = uFog.z * depth;
  return mix(uFogColor, c, f * exp(-d * d));
}`;
// For a shadow: the light's pass does not know where the camera is, so the corners are set out along the
// camera's own right and up, kept in uEyeSide and uEyeUp (see face()). Only what is solid in the picture is drawn.
const CAST_V = /* glsl */`
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uSize; uniform vec3 uTurn; uniform vec4 uFrame; uniform vec2 uHow; uniform vec3 uEyeSide; uniform vec3 uEyeUp;
out vec2 vUv;
void main() {
  vec2 c = (position.xy - uTurn.yz) * uSize.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  float co = cos(uTurn.x), si = sin(uTurn.x);
  c = vec2(c.x * co - c.y * si, c.x * si + c.y * co);
  vec2 t = mix(uv, vec2(1.0 - uv.y, uv.x), uHow.x);
  vUv = uFrame.xy + t * (uFrame.zw - uFrame.xy);
  gl_Position = projectionMatrix * (viewMatrix * vec4(modelMatrix[3].xyz + uEyeSide * c.x + uEyeUp * c.y, 1.0));
}`;
const CAST_F = /* glsl */`
in vec2 vUv; out vec4 o;
uniform vec4 uColor; uniform vec2 uCut; uniform vec4 uBox;
#ifdef MAP
uniform sampler2D tMap;
#endif
void main() {
  float a = uColor.a;
#ifdef MAP
  a *= texture(tMap, clamp(vUv, uBox.xy, uBox.zw)).a;
#endif
  if (a <= max(uCut.x, 0.5)) discard;
  o = vec4(0.0);
}`;
/**
 * The camera's right and up in the world, for sprites that must be found where they are drawn by something that is
 * not the camera (a light's shadow pass). upright: the sprite stands along the world's up. → side and up, into the two arrays
 */
export function eyeBasis(camera, upright, side, up) {
  const w = camera.world;
  if (upright) {
    const x = w[10], z = -w[8], l = Math.hypot(x, z);
    if (l > 1e-4) { side[0] = x / l; side[1] = 0; side[2] = z / l; } else { side[0] = 1; side[1] = 0; side[2] = 0; }
    up[0] = 0; up[1] = 1; up[2] = 0;
  } else { side[0] = w[0]; side[1] = w[1]; side[2] = w[2]; up[0] = w[4]; up[1] = w[5]; up[2] = w[6]; }
}
const SPRITE_F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vUv; in float vDepth; out vec4 o;
uniform vec4 uColor; uniform vec2 uCut; uniform vec4 uFlash; uniform vec4 uBox;
#ifdef MAP
uniform sampler2D tMap;
#endif
${LIGHTS}
${SHOWN}
void main() {
  vec4 c = uColor;
#ifdef MAP
  c *= texture(tMap, clamp(vUv, uBox.xy, uBox.zw));      // never outside the frame: its neighbour in the sheet does not show at the edge
#endif
  if (c.a <= uCut.x) discard;
  o = vec4(shown(mix(c.rgb, uFlash.rgb, uFlash.a), vDepth, uCut.y), c.a);
}`)();

/**
 * A sprite, by hand. map: a texture (colours: format 'srgb8', or loadTexture()); none: a patch
 * of `color`. size: its height in the scene's units, or [width, height] (the node's scale
 * multiplies it). attenuate: false makes `size` a part of the picture's height instead, the
 * same wherever the sprite is. rotation: turned in the picture, in radians. center: the point
 * of it that sits on the node, [0.5, 0.5] its middle, [0.5, 0] the middle of its lower edge.
 * opacity; alphaTest: pixels of the map no more solid than this are left out (a leaf, a
 * fence: they then hide what is behind them properly); depthTest: false draws it over everything.
 *
 * sheet: a sheet (sheet.js) in place of map, with frame: which of its frames (a number or a name).
 * size and center then default to what the sheet says (its ppu, the frame's pivot). flipX, flipY:
 * mirrored about the pivot. upright: it stands along the world's up and turns only round it (a
 * character in a 3D world, seen from above at a slant). flash: 0 … 1, how far towards flashColor
 * (white) every pixel goes (something was hit). tone: false leaves the picture's colours as they
 * were painted; true sends them through the film curve like lit surfaces (default: false with a sheet).
 *
 * castShadow: what is solid in the picture throws a shadow (call face(camera) before each picture: <Sprite> does).
 *
 * It returns { node, material, set(changes), face(camera), dispose() }.
 */
export function createSprite(lights, options = {}) {
  const p = { map: null, sheet: null, frame: 0, color: '#ffffff', opacity: 1, size: null, attenuate: true, rotation: 0, center: null, alphaTest: 0, depthTest: true, flipX: false, flipY: false, upright: false, flash: 0, flashColor: '#ffffff', tone: null, castShadow: false, ...options };
  // two triangles; the picture's first row is its top
  const geo = new Geometry({ attributes: { position: { data: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]) }, uv: { data: new Float32Array([0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]), size: 2 } } });
  const u = { ...lights.uniforms, uSize: { value: [1, 1, 0, 0] }, uTurn: { value: [0, 0.5, 0.5] }, uColor: { value: [1, 1, 1, 1] }, uCut: { value: [0, 0] }, uFrame: { value: [0, 0, 1, 1] }, uBox: { value: [-1, -1, 2, 2] }, uHow: { value: [0, 0] }, uFlash: { value: [1, 1, 1, 0] }, tMap: { value: null } };
  const mat = material({ vertex: SPRITE_V, fragment: SPRITE_F, uniforms: u, defines: p.map || p.sheet ? { MAP: 1 } : {}, cull: 'none', blend: 'alpha', depthWrite: false, depthTest: p.depthTest !== false });
  const node = new Node(geo, mat), box = [0, 0, 0, 0];
  node.pickable = false; node.order = 5;
  function set(next = {}) {
    Object.assign(p, next);
    const map = p.map ?? (p.sheet ? p.sheet.texture : null), c = linear(p.color), fl = linear(p.flashColor);
    let fr = null;
    if (p.sheet) { fr = p.sheet.frame(p.frame ?? 0); p.sheet.place(fr, p.size, p.center, box); }
    else {
      const size = p.size ?? 1, ce = p.center ?? [0.5, 0.5];
      if (Array.isArray(size)) { box[0] = size[0]; box[1] = size[1]; } else { box[0] = size * (map && map.height ? map.width / map.height : 1); box[1] = size; }
      box[2] = ce[0]; box[3] = ce[1];
    }
    u.uSize.value = [p.flipX ? -box[0] : box[0], p.flipY ? -box[1] : box[1], p.attenuate === false ? 1 : 0, 0];
    u.uTurn.value = [Number(p.rotation) || 0, box[2], box[3]];
    u.uColor.value = [c[0], c[1], c[2], Number(p.opacity)];
    u.uCut.value = [Number(p.alphaTest) || 0, (p.tone ?? !p.sheet) ? 0 : 1];
    u.uFrame.value = fr ? [fr.u0, fr.v0, fr.u1, fr.v1] : [0, 0, 1, 1];
    // half a pixel inside the frame is as far out as the picture is read
    if (fr) { const hx = 0.5 / p.sheet.width, hy = 0.5 / p.sheet.height; u.uBox.value = [fr.u0 + hx, fr.v0 + hy, fr.u1 - hx, fr.v1 - hy]; } else u.uBox.value = [-1, -1, 2, 2];
    u.uHow.value = [fr && fr.rotated ? 1 : 0, p.upright ? 1 : 0];
    u.uFlash.value = [fl[0], fl[1], fl[2], Math.min(1, Math.max(0, Number(p.flash) || 0))];
    u.tMap.value = map;
    // with a cut-off the sprite is solid where it is drawn: it writes depth and needs no sorting
    const solid = p.alphaTest > 0 && p.opacity >= 1;
    mat.blend = solid ? null : 'alpha'; mat.depthWrite = solid;
    // a shadow: the same picture, drawn for the light with the same numbers
    if (p.castShadow && !mat.cast) { u.uEyeSide = { value: [1, 0, 0] }; u.uEyeUp = { value: [0, 1, 0] }; mat.cast = material({ vertex: CAST_V, fragment: CAST_F, uniforms: u, defines: mat.defines, cull: 'none', polygonOffset: [1.5, 3] }); }
    node.layers = p.castShadow && p.attenuate !== false ? node.layers | 2 : node.layers & ~2;
    return sprite;
  }
  const sprite = {
    node, material: mat, set,
    /** Tell a sprite that casts a shadow where the camera looks from (before each picture). */
    face(camera) { if (mat.cast) eyeBasis(camera, p.upright, u.uEyeSide.value, u.uEyeUp.value); return sprite; },
    dispose() { geo.dispose(); },
  };
  return set();
}

const PROPS = ['map', 'sheet', 'frame', 'color', 'opacity', 'size', 'attenuate', 'rotation', 'center', 'alphaTest', 'flipX', 'flipY', 'upright', 'flash', 'flashColor', 'tone', 'castShadow'];
/**
 * <Sprite map color opacity size attenuate rotation center alphaTest depthTest />
 * <Sprite sheet frame flipX flipY upright flash flashColor tone />
 * <Sprite sheet play="run" speed={ 1 } paused={ false } onEnd={ (clip) => … } />
 * <Sprite sheet upright alphaTest={ 0.5 } castShadow />     a character in a lit 3D world: it hides by depth and throws a shadow
 *
 * A picture or a patch of colour that always faces the eye. All but whether there is a picture and
 * depthTest may be state. It takes position and scale (rotation is the turn in the picture).
 * play: one of the sheet's clips, played on the scene's clock (the scene draws while it plays; a
 * clip that does not loop stops on its last frame and calls onEnd). frame is then left alone.
 */
export function Sprite(props = {}) {
  return _component(() => {
    const holder = new Node(), el = node3d('sprite', holder, { ...props, rotation: undefined }), now = {};
    let sprite = null, ctx = null, runner = null, stop = null, clip = null, facing = null;
    const end = callback(props.onEnd);
    // the clip that plays: its player moves the frame on before each picture, and asks for the next one
    const playing = () => {
      if (!sprite || !now.sheet || clip == null) { stop?.(); stop = null; runner = null; return; }
      if (!runner || runner.of !== now.sheet) { runner = now.sheet.player({ onEnd: (name) => end?.(name) }); runner.of = now.sheet; }
      runner.play(clip);
      sprite.set({ frame: runner.frame });
      stop ??= ctx.beforeRender((dt) => {
        if (!runner) return;
        if (!read(props.paused) && runner.update(dt * (Number(read(props.speed) ?? 1)))) sprite.set({ frame: runner.frame });
        if (runner.playing && !read(props.paused)) (ctx.later || ctx.invalidate)(el, 'a sprite is playing');
      });
    };
    for (const k of PROPS) if (props[k] !== undefined) bind(el, props[k], (v) => { now[k] = v; sprite?.set({ [k]: v }); if (k === 'sheet') playing(); }, k);
    if (props.play !== undefined) bind(el, props.play, (v) => { clip = v ?? null; playing(); }, 'play');
    if (props.paused !== undefined) bind(el, props.paused, () => {}, 'paused');
    el.__glonAttach = (c) => {
      if (sprite) return;
      ctx = c;
      sprite = createSprite(c.lights, { ...now, depthTest: read(props.depthTest) !== false });
      holder.add(sprite.node);
      playing();
      if (props.castShadow !== undefined) facing = c.beforeRender(() => sprite.face(c.camera));
      c.invalidate('sprite');
    };
    onDispose(() => { stop?.(); facing?.(); sprite?.dispose(); });
    return el;
  }, 'Sprite');
}
