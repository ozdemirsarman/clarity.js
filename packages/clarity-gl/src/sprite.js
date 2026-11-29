// @clarity-js/gl — sprites: a picture or a patch of colour that always faces the eye.
//
//   <Sprite map={ leaf } size={ 0.6 } position={ [0, 2, 0] } />
//   <Sprite color="#ffcc00" size={ 0.04 } attenuate={ false } />        a marker: the same size on the screen wherever it is
//   const s = createSprite(lights, { map, size: [2, 1] })                by hand: s.node, s.set({ … })
//
// A health bar over a head, a lamp's glare, a tree far away, a mark on a map.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { node3d, bind, read } from './components.js';

// The node's place is taken to the eye's space and the corners are set out from it there, in the
// eye's own plane, turned by uTurn. uSize.z says the size is a part of the picture's height: the
// corner is then pushed out by how far away it is, which the picture divides away again.
const SPRITE_V = /* glsl */`
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec4 uSize; uniform vec3 uTurn;
out vec2 vUv; out float vDepth;
void main() {
  vec4 e = viewMatrix * vec4(modelMatrix[3].xyz, 1.0);
  vec2 c = (position.xy - uTurn.yz) * uSize.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  float co = cos(uTurn.x), si = sin(uTurn.x);
  c = vec2(c.x * co - c.y * si, c.x * si + c.y * co);
  if (uSize.z > 0.5) c *= 2.0 * (projectionMatrix[2][3] * e.z + projectionMatrix[3][3]) / projectionMatrix[1][1];
  e.xy += c;
  vUv = uv; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}`;
const SPRITE_F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vUv; in float vDepth; out vec4 o;
uniform vec4 uColor; uniform float uCut;
#ifdef MAP
uniform sampler2D tMap;
#endif
${LIGHTS}
void main() {
  vec4 c = uColor;
#ifdef MAP
  c *= texture(tMap, vUv);
#endif
  if (c.a <= uCut) discard;
  o = vec4(finish(c.rgb, vDepth), c.a);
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
 * It returns { node, material, set(changes), dispose() }.
 */
export function createSprite(lights, options = {}) {
  const p = { map: null, color: '#ffffff', opacity: 1, size: 1, attenuate: true, rotation: 0, center: [0.5, 0.5], alphaTest: 0, depthTest: true, ...options };
  // two triangles; the picture's first row is its top
  const geo = new Geometry({ attributes: { position: { data: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]) }, uv: { data: new Float32Array([0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]), size: 2 } } });
  const u = { ...lights.uniforms, uSize: { value: [1, 1, 0, 0] }, uTurn: { value: [0, 0.5, 0.5] }, uColor: { value: [1, 1, 1, 1] }, uCut: { value: 0 }, tMap: { value: null } };
  const mat = material({ vertex: SPRITE_V, fragment: SPRITE_F, uniforms: u, defines: p.map ? { MAP: 1 } : {}, cull: 'none', blend: 'alpha', depthWrite: false, depthTest: p.depthTest !== false });
  const node = new Node(geo, mat);
  node.pickable = false; node.order = 5;
  function set(next = {}) {
    Object.assign(p, next);
    const s = Array.isArray(p.size) ? p.size : [p.size * (p.map && p.map.height ? p.map.width / p.map.height : 1), p.size], c = linear(p.color);
    u.uSize.value = [s[0], s[1], p.attenuate === false ? 1 : 0, 0];
    u.uTurn.value = [Number(p.rotation) || 0, p.center[0], p.center[1]];
    u.uColor.value = [c[0], c[1], c[2], Number(p.opacity)];
    u.uCut.value = Number(p.alphaTest) || 0;
    u.tMap.value = p.map;
    // with a cut-off the sprite is solid where it is drawn: it writes depth and needs no sorting
    const solid = p.alphaTest > 0 && p.opacity >= 1;
    mat.blend = solid ? null : 'alpha'; mat.depthWrite = solid;
    return sprite;
  }
  const sprite = { node, material: mat, set, dispose() { geo.dispose(); } };
  return set();
}

/**
 * <Sprite map color opacity size attenuate rotation center alphaTest depthTest />
 *
 * A picture or a patch of colour that always faces the eye. All but map's presence and
 * depthTest may be state. It takes position and scale (rotation is the turn in the picture).
 */
export function Sprite(props = {}) {
  return _component(() => {
    const holder = new Node(), el = node3d('sprite', holder, { ...props, rotation: undefined }), now = {};
    let sprite = null;
    for (const k of ['map', 'color', 'opacity', 'size', 'attenuate', 'rotation', 'center', 'alphaTest']) if (props[k] !== undefined) bind(el, props[k], (v) => { now[k] = v; sprite?.set({ [k]: v }); }, k);
    el.__glonAttach = (c) => {
      if (sprite) return;
      sprite = createSprite(c.lights, { ...now, depthTest: read(props.depthTest) !== false });
      holder.add(sprite.node);
      c.invalidate('sprite');
    };
    onDispose(() => sprite?.dispose());
    return el;
  }, 'Sprite');
}
