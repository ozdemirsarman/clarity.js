// @clarity-js/gl — the headset's own picture of depth: what walks into the room hides too.
//
//   import { Scene, immersive, XRDepth } from '@clarity-js/gl'
//   <Scene xr={ immersive }>
//     <XRDepth />                          a hand, a person, a chair that was moved: each hides what is behind it
//     <XRDepth show={ 0.5 } />             … and the depth is drawn over the view, to see what the headset sees
//   </Scene>
//
//   const depth = xrDepth(api.xr)          by hand: { active, usage, format, metres(x, y, eye), stop() }
//
// <XRRoom hides> hides behind what the headset was shown of the room: its walls, its floor, the
// furniture as it stood. This is the other half: in AR a headset (or a phone) that measures how
// far each pixel of the real world is hands that picture over every frame, and it is written into
// the depth buffer before anything is drawn. A virtual ball behind a real hand is then behind it,
// to the pixel, as the hand moves.
//
// The picture comes in one of two ways. Where the page may read it ('cpu-optimized') it is an
// array of numbers, copied into a texture each frame, and metres(x, y) answers from it. Where it
// stays on the GPU ('gpu-optimized', a WebGL2 scene) it is the browser's own texture, used as it
// is, and metres() has nothing to read. Its numbers are distances in the headset's units times
// `rawValueToMeters`; a headset that hands over a depth buffer of its own instead (it says which
// near and far it was made with) is read as that.
//
// Written from the WebXR depth sensing module and tried against a headset made up for the tests,
// on a real WebGL2 context and a real WebGPU one; it has not yet been in a real headset.

import { signal, effect, untrack, _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node, Geometry, Texture, material } from './gl.js';
import { element, read } from './components.js';

const VERTEX = `
in vec3 position;
out vec2 vAt;
void main() {
  vAt = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const fragment = (array) => `
in vec2 vAt;
out vec4 colour;
uniform ${array ? 'sampler2DArray' : 'sampler2D'} tDepth;
uniform float uDepthLayer;
uniform mat4 uDepthUV;
uniform vec4 uDepthPick;
uniform vec3 uDepthLens;
uniform vec2 uDepthClip;
uniform float uDepthShow;
void main() {
  // the view from its top left corner, as the headset counts it, to where that is in its picture
  vec2 uv = (uDepthUV * vec4(vAt.x, 1.0 - vAt.y, 0.0, 1.0)).xy;
  vec4 t = ${array ? 'texture(tDepth, vec3(uv, uDepthLayer))' : 'texture(tDepth, uv)'};
  float m = dot(t, uDepthPick);
  // a depth buffer of the headset's own: back to a distance, by the near and far it was made with
  if (uDepthLens.x > 0.5) m = uDepthLens.z > 0.0 ? uDepthLens.y * uDepthLens.z / (uDepthLens.z - t.r * (uDepthLens.z - uDepthLens.y)) : uDepthLens.y / max(1.0 - t.r, 1e-6);
  if (!(m > 0.0)) discard;                               // nothing was measured there: nothing hides
  float z = (uDepthClip.y - uDepthClip.x * m) / m;       // that distance, as this eye's own projection puts it
  gl_FragDepth = clamp(z * 0.5 + 0.5, 0.0, 1.0);
  float near = clamp(1.0 - m / 4.0, 0.0, 1.0);
  colour = vec4(mix(vec3(0.1, 0.2, 0.9), vec3(1.0, 0.85, 0.2), near), uDepthShow);
}`;

/** What a session is asked for so that it measures depth. On WebGL2 the picture may stay on the GPU; a WebGPU scene reads it. */
export const depthSensing = (gpuToo = true) => ({ depthSensing: { usagePreference: gpuToo ? ['gpu-optimized', 'cpu-optimized'] : ['cpu-optimized'], dataFormatPreference: ['luminance-alpha', 'unsigned-short', 'float32'] } });

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const NONE = [0, 0, 0, 0];

/**
 * Depth sensing for a scene in a headset: `xr` is the scene's (api.xr). Call it before the scene goes in:
 * the session has to be asked for it. hides (true): the real world hides what is behind it. show (0): how
 * strongly the depth is drawn over the view (0 … 1), near things yellow and far ones blue.
 * → { node, active (a signal: the headset is handing depth over), usage, format, width, height,
 *     metres(x, y, eye = 0) (how far the real world is at a point of an eye's view, 0 … 1 from its top left
 *     corner; null where the page cannot read it), show (set it), stop() }
 */
export function xrDepth(xr, { hides = true, show = 0 } = {}) {
  const gl = xr.renderer && xr.renderer.gl;
  xr.want('depth-sensing', depthSensing(!!gl));
  const active = signal(false);
  const eyes = new Map();                                // a view of this frame → what was measured for it
  const kept = [];                                       // a texture for each eye, where the numbers are copied in
  let binding = null, bound = null, level = show, array = false, node = null;
  const now = () => eyes.get(xr.view) || null;
  const uniforms = {
    tDepth: () => { const e = now(); return e ? e.texture : null; },
    uDepthLayer: () => { const e = now(); return e ? e.layer : 0; },
    uDepthUV: () => { const e = now(); return e ? e.uv : IDENTITY; },
    uDepthPick: () => { const e = now(); return e ? e.pick : NONE; },
    uDepthLens: () => { const e = now(); return e ? e.lens : NONE; },
    uDepthClip: () => { const p = xr.camera.projection; return [p[10], p[14]]; },
    uDepthShow: () => level,
  };
  const build = () => {
    const mat = material({ vertex: VERTEX, fragment: fragment(array), uniforms, depthTest: true, depthWrite: hides, cull: 'none', blend: level > 0 ? 'alpha' : null, colorWrite: level > 0 });
    if (!node) {
      node = new Node(new Geometry({ attributes: { position: { size: 3, data: new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]) } } }), mat);
      node.name = 'xr-depth'; node.cull = false; node.pickable = false; node.visible = false;
      node.order = -1e9 - 1;                              // before everything else, the room's own planes too
      xr.origin.add(node);
    } else node.material = mat;
  };
  build();
  const info = { usage: null, format: null, width: 0, height: 0 };

  const undo = xr.onFrame((frame) => {
    const session = xr.session, usage = session && session.depthUsage;
    eyes.clear();
    if (!usage) { node.visible = false; if (active.peek()) active.set(false); return; }
    const format = session.depthDataFormat || 'luminance-alpha', onGPU = usage === 'gpu-optimized';
    if (onGPU && gl && bound !== session && globalThis.XRWebGLBinding) { bound = session; try { binding = new globalThis.XRWebGLBinding(session, gl); } catch { binding = null; } }
    let any = false, i = 0;
    for (const view of xr.views) {
      const at = i++;
      let d = null;
      try { d = onGPU ? (binding ? binding.getDepthInformation(view) : null) : frame.getDepthInformation ? frame.getDepthInformation(view) : null; } catch { d = null; }   // not this frame
      if (!d) continue;
      const raw = d.rawValueToMeters ?? 1, own = typeof d.depthNear === 'number';
      const e = { texture: null, layer: 0, uv: d.normDepthBufferFromNormView ? d.normDepthBufferFromNormView.matrix : IDENTITY, pick: NONE, lens: own ? [1, d.depthNear, Number.isFinite(d.depthFar) ? d.depthFar : 0] : NONE, data: null };
      if (onGPU) {
        if (!d.texture) continue;
        const wants = d.textureType === 'texture-array';
        if (wants !== array) { array = wants; build(); }
        e.texture = { tex: d.texture }; e.layer = d.imageIndex ?? (wants ? at : 0);
        // two bytes of a number in the first and last channels, or one float in the first
        e.pick = own ? NONE : format === 'float32' ? [raw, 0, 0, 0] : [255 * raw, 0, 0, 255 * 256 * raw];
      } else {
        if (!d.data) continue;
        if (array) { array = false; build(); }
        const n = d.width * d.height;
        let k = kept[at];
        if (!k || k.width !== d.width || k.height !== d.height) { k?.dispose(); k = kept[at] = new Texture({ width: d.width, height: d.height, data: new Uint8Array(n * 2), format: 'rg8', filter: 'nearest', wrap: 'clamp' }); }
        if (format === 'float32') {
          // floats, in the headset's units: kept as millimetres in two bytes, which every GPU can read
          const f = new Float32Array(d.data, 0, n), out = k.data;
          for (let p = 0; p < n; p++) { const mm = Math.min(65535, Math.max(0, Math.round(f[p] * raw * 1000))); out[p * 2] = mm & 255; out[p * 2 + 1] = mm >> 8; }
          e.pick = [255 * 0.001, 255 * 256 * 0.001, 0, 0];
        } else {
          k.data.set(new Uint8Array(d.data, 0, n * 2));
          e.pick = [255 * raw, 255 * 256 * raw, 0, 0];
        }
        k.touch();
        e.texture = k; e.data = d;
      }
      info.width = d.width; info.height = d.height;
      eyes.set(view, e); any = true;
    }
    info.usage = usage; info.format = format;
    node.visible = any && (hides || level > 0);
    if (active.peek() !== any) active.set(any);
  });

  // out of the headset: nothing is measured, nothing hides
  const out = effect(() => { if (!xr.presenting.get()) untrack(() => { eyes.clear(); bound = null; binding = null; if (node) node.visible = false; if (active.peek()) active.set(false); }); });

  return {
    get node() { return node; },
    active,
    get usage() { return info.usage; }, get format() { return info.format; }, get width() { return info.width; }, get height() { return info.height; },
    get show() { return level; },
    set show(v) { const was = level > 0; level = Math.min(1, Math.max(0, Number(v) || 0)); if (was !== level > 0) build(); },
    /** How far the real world is at a point of an eye's view (0 … 1, from its top left corner), in metres; null where the page cannot read it. */
    metres(x, y, eye = 0) {
      const view = xr.views[eye], e = view && eyes.get(view);
      if (!e || !e.data || !e.data.getDepthInMeters) return null;
      try { return e.data.getDepthInMeters(x, y); } catch { return null; }
    },
    stop() { undo(); out(); eyes.clear(); for (const k of kept) k?.dispose(); kept.length = 0; if (node) { xr.origin.remove(node); node.geometry.dispose(); node = null; } if (active.peek()) active.set(false); },
  };
}

/**
 * `<XRDepth />` in a scene with `xr`: in AR, what the headset measures of the real world hides what is
 * behind it, every frame: a hand, a person who walks in, a chair that was moved. show: draw the depth over
 * the view as well (true, or how strongly: 0 … 1). hides={ false }: only shown. ref: the handle (see xrDepth).
 */
export function XRDepth(props = {}) {
  return _component(() => {
    const el = element('xr-depth', new Node());
    let depth = null;
    const strength = (v) => (v === true ? 0.5 : Number(v) || 0);
    el.__glonAttach = (ctx) => {
      if (!ctx.xr) return;
      ctx.xr((xr) => {
        if (!el.isConnected || depth) return;
        depth = xrDepth(xr, { hides: read(props.hides) !== false, show: strength(read(props.show)) });
        const ref = props.ref;
        if (typeof ref === 'function') ref(depth); else if (ref && ref._type === 'signal') ref.set(depth); else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = depth;
      });
    };
    onDispose(() => { depth?.stop(); depth = null; });
    return el;
  }, 'XRDepth');
}
