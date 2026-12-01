// <Panel>: a part of the page's own interface on a surface of the 3D scene, and still a page.
//
//   <Scene>
//     <Panel width={ 1.6 } height={ 1 } pixels={ 480 } position={ [0, 1.4, -2] } rotation={ [0, 0.3, 0] }>
//       <div class="menu">
//         <h2>{ title }</h2>
//         <button on:click={ start() }>Start</button>
//       </div>
//     </Panel>
//   </Scene>
//
// Its children are Clarity markup like any other: state, events, focus, a screen reader and the
// devtools all see a real DOM. Where the browser can draw HTML into a canvas (Chrome's HTML-in-Canvas:
// <canvas content="drawable">), the panel's DOM lives inside the scene's canvas, is drawn onto a
// rectangle of the scene (hidden behind what stands in front of it, turned and lit as the scene
// is) and is told where it was drawn, so a click, a hover and the keyboard reach it there. Where the
// browser cannot, the same DOM stands in front of the scene, turned in CSS to where the rectangle
// would be: it is still there and still works, but nothing in the scene can hide it.
//
// width, height: its size in the scene (height: width × the aspect of `pixels` when not given).
// pixels: how wide its DOM is laid out, in CSS pixels (480); its height follows. resolution: texture
// pixels per CSS pixel (the screen's, at most 2). lit: lit by the scene's lights (false: its own
// colours, as on a screen). transparent: what its DOM leaves clear is see-through. mode: 'auto',
// 'canvas' (only HTML-in-Canvas: nothing where the browser has none) or 'overlay' (always the DOM
// in front). class, style: the panel's own element. onMode(mode): which way it is drawn, once it knows.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material } from './gl.js';
import { LIGHTS, textured } from './lit.js';
import { node3d, appendChildren, bind, read, callback } from './components.js';

const PANEL_V = /* glsl */`
in vec3 position; in vec2 uv;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec2 vUv; out float vDepth;
void main() {
  vec4 e = viewMatrix * modelMatrix * vec4(position, 1.0);
  vUv = uv; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}`;
// the page's own colours: no light, and no tone curve where the scene draws straight to the screen
const PANEL_F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vUv; in float vDepth; out vec4 o;
uniform sampler2D tMap; uniform float uOpacity;
${LIGHTS}
void main() {
  vec4 c = texture(tMap, vUv);
  vec3 rgb = uScreen > 0.5 ? toSRGB(c.rgb) : c.rgb;
  float f = 1.0;
  if (uFog.y > 0.0) f = clamp((uFog.y - vDepth) / max(uFog.y - uFog.x, 1e-4), 0.0, 1.0);
  float d = uFog.z * vDepth;
  o = vec4(mix(uFogColor, rgb, f * exp(-d * d)), c.a * uOpacity);
}`)();

/** Whether this browser can draw HTML into this canvas with this renderer (WebGL2 or WebGPU). */
export function htmlInCanvas(canvas, renderer) {
  if (!canvas || typeof canvas.updateElementGeometry !== 'function') return false;
  if (renderer?.backend === 'webgpu') { const q = renderer.device?.queue; return !!q && (typeof q.drawElementImageToTexture === 'function' || typeof q.copyElementImageToTexture === 'function'); }
  const gl = renderer?.gl;
  return !!gl && (typeof gl.texElementSubImage2D === 'function' || typeof gl.texElementImage2D === 'function');
}

// a rectangle w × h, facing +z, its picture's first row at the top
function rectangle(w, h) {
  const x = w / 2, y = h / 2;
  return new Geometry({ attributes: {
    position: { data: new Float32Array([-x, -y, 0, x, -y, 0, x, y, 0, -x, -y, 0, x, y, 0, -x, y, 0]) },
    normal: { data: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]) },
    uv: { data: new Float32Array([0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0]), size: 2 },
  } });
}

// column-major 4 × 4 product
function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}

/**
 * Where a panel's DOM box lands on the canvas: the matrix that takes a point of its box (CSS pixels,
 * from its top left) to the canvas, `across` × `down` units in all (CSS pixels, or the canvas's own),
 * through the node's place in the world and the camera. → { matrix (column-major, for DOMMatrix and
 * CSS matrix3d), facing (true: its front is to the eye), inFront (every corner before the eye) }
 */
export function panelTransform(world, camera, size, box, across, down) {
  const [w, h] = size, [bw, bh] = box;
  const fromBox = [w / bw, 0, 0, 0, 0, -h / bh, 0, 0, 0, 0, 1, 0, -w / 2, h / 2, 0, 1];
  const toCanvas = [across / 2, 0, 0, 0, 0, -down / 2, 0, 0, 0, 0, 1, 0, across / 2, down / 2, 0, 1];
  const m = mul(toCanvas, mul(camera.viewProjection, mul(world, fromBox)));
  // its depth is not wanted (the browser flattens it): z out is z in, so the matrix stays invertible
  m[2] = 0; m[6] = 0; m[10] = 1; m[14] = 0;
  const wOf = (x, y) => m[3] * x + m[7] * y + m[15];
  const inFront = [[0, 0], [bw, 0], [0, bh], [bw, bh]].every(([x, y]) => wOf(x, y) > 1e-6);
  // its front faces the eye when the eye is on its +z side
  const eye = camera.position, n = [world[8], world[9], world[10]], o = [world[12], world[13], world[14]];
  const facing = n[0] * (eye[0] - o[0]) + n[1] * (eye[1] - o[1]) + n[2] * (eye[2] - o[2]) > 0;
  return { matrix: m, facing, inFront };
}

const OWN = ['width', 'height', 'pixels', 'resolution', 'lit', 'transparent', 'mode', 'class', 'style', 'children', 'opacity', 'onMode', 'color', 'roughness', 'metalness'];

export function Panel(props = {}) {
  return _component(() => {
    const node = new Node();
    const rest = {};
    for (const k in props) if (!OWN.includes(k)) rest[k] = props[k];
    const el = node3d('panel', node, rest);
    const pixels = Math.max(16, Number(read(props.pixels)) || 480);
    const width = Number(read(props.width)) || 1;
    const height = Number(read(props.height)) || width * 0.625;
    const boxH = Math.round(pixels * height / width);
    let want = read(props.mode) || 'auto';

    // the panel's own element: the page's DOM, laid out at its size
    const box = document.createElement('div');
    box.className = 'clarity-panel';
    box.setAttribute('drawable', '');
    Object.assign(box.style, { width: pixels + 'px', height: boxH + 'px', boxSizing: 'border-box', overflow: 'hidden' });
    bind(el, props.class, (v) => { box.className = 'clarity-panel' + (v ? ' ' + v : ''); });
    bind(el, props.style, (v) => { if (typeof v === 'string') box.style.cssText += ';' + v; else if (v) Object.assign(box.style, v); });
    appendChildren(box, props.children);
    // what happens on the panel is the panel's: the scene's own controls (an orbit, a click in 3D) do not hear it
    for (const type of ['pointerdown', 'pointerup', 'pointermove', 'click', 'dblclick', 'contextmenu', 'wheel', 'keydown', 'keyup']) box.addEventListener(type, (e) => e.stopPropagation());

    const surface = new Node(rectangle(width, height), null);
    surface.name = 'panel surface';
    node.add(surface);
    const opacity = { value: 1 };
    bind(el, props.opacity, (v) => { opacity.value = v == null ? 1 : Number(v); }, 'opacity');

    let ctx = null, mode = null, renderer = null, raw = null, dirty = true, stopBefore = null, overlay = null, last = '', shown = true;
    const res = () => Math.max(1, Math.min(2, Number(read(props.resolution)) || (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)));
    const told = callback(props.onMode);
    const setMode = (m) => { mode = m; if (box.dataset.panel !== m) { box.dataset.panel = m; el.dataset.panel = m; told?.(m); } };

    // HTML-in-Canvas: the DOM is drawn into a texture each time the browser paints it anew
    function paintInto() {
      if (!renderer || !raw) return;
      try {
        if (renderer.backend === 'webgpu') {
          const q = renderer.device.queue;
          if (q.drawElementImageToTexture) q.drawElementImageToTexture({ source: box }, { texture: raw.tex, size: [raw.width, raw.height] });
          else q.copyElementImageToTexture({ source: box }, { destination: { texture: raw.tex }, width: raw.width, height: raw.height });
        } else {
          const gl = renderer.gl;
          gl.bindTexture(gl.TEXTURE_2D, raw.tex);
          if (gl.texElementSubImage2D) gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, box, { width: raw.width, height: raw.height });
          else gl.texElementImage2D(gl.TEXTURE_2D, gl.RGBA8, box);
        }
        dirty = false;
      } catch (e) { dirty = true; }                  // no picture of it yet: the next paint brings one
    }
    const onPaint = (e) => {
      if (e.changedElements && !e.changedElements.includes(box)) return;
      dirty = true; paintInto();
      ctx?.invalidate(el, 'the panel\'s page changed');
    };

    function useCanvas(r) {
      const canvas = ctx.canvas;
      setMode('canvas');
      raw = r.texture({ width: Math.round(pixels * res()), height: Math.round(boxH * res()), format: 'srgb8', filter: 'linear' });
      const lit = !!read(props.lit), see = !!read(props.transparent);
      surface.material = lit
        ? textured(ctx.lights, { map: raw, transparent: see, color: read(props.color) ?? '#ffffff', roughness: read(props.roughness) ?? 0.8, metalness: read(props.metalness) ?? 0 })
        : material({ vertex: PANEL_V, fragment: PANEL_F, uniforms: { ...ctx.lights.uniforms, tMap: { value: raw }, uOpacity: opacity }, blend: see || opacity.value < 1 ? 'alpha' : null, depthWrite: !see });
      canvas.setAttribute('content', 'drawable');
      canvas.setAttribute('layoutsubtree', '');
      canvas.appendChild(box);
      canvas.addEventListener('paint', onPaint);
      canvas.requestPaint?.();
    }
    function useOverlay() {
      setMode('overlay');
      const wrap = ctx.canvas.parentElement;
      overlay = wrap.querySelector(':scope > .clarity-panels');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'clarity-panels';
        Object.assign(overlay.style, { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none' });
        wrap.appendChild(overlay);
      }
      Object.assign(box.style, { position: 'absolute', left: '0', top: '0', transformOrigin: '0 0', pointerEvents: 'auto', backfaceVisibility: 'hidden' });
      overlay.appendChild(box);
    }

    // back to no way at all (the mode changed, or the panel goes): the next picture chooses again
    function teardown() {
      if (mode === 'canvas' && ctx) { ctx.canvas.removeEventListener('paint', onPaint); ctx.canvas.clearElementGeometry?.(box); surface.material = null; raw?.dispose(); raw = null; }
      if (mode === 'overlay') { for (const k of ['position', 'left', 'top', 'transform', 'transformOrigin', 'pointerEvents', 'backfaceVisibility', 'visibility']) box.style[k] = ''; shown = true; }
      box.remove();
      mode = null; last = ''; dirty = true;
    }
    bind(el, props.mode, (v) => { const next = v || 'auto'; if (next === want) return; want = next; if (mode) { teardown(); ctx?.invalidate(el, 'the panel is drawn another way'); } });

    // every picture: where the panel is, for the pointer (and for the overlay, where it is drawn)
    function place(dt, r) {
      if (!mode || mode === 'none') {
        if (mode === 'none') mode = null;
        renderer = r;
        if (want !== 'overlay' && htmlInCanvas(ctx.canvas, r)) useCanvas(r);
        else if (want === 'canvas') { setMode('none'); return; }
        else useOverlay();
      }
      if (mode === 'canvas' && dirty) paintInto();
      if (mode === 'none') return;
      const canvas = ctx.canvas;
      const across = canvas.clientWidth, down = canvas.clientHeight;          // CSS pixels, for the canvas's geometry as for CSS (tried in Chrome 158)
      if (!across || !down) return;
      const visible = node.visible !== false && isShown(node);
      const t = panelTransform(surface.world, ctx.camera, [width, height], [pixels, boxH], across, down);
      const key = visible && t.inFront && t.facing ? t.matrix.map((v) => v.toFixed(4)).join(',') : 'hidden';
      if (key === last) return;
      last = key;
      if (mode === 'canvas') {
        if (key === 'hidden') { canvas.clearElementGeometry?.(box); return; }
        canvas.updateElementGeometry(box, { canvasTransform: new DOMMatrix(t.matrix) });
      } else {
        const on = key !== 'hidden';
        if (on !== shown) { shown = on; box.style.visibility = on ? '' : 'hidden'; }
        if (on) box.style.transform = 'matrix3d(' + t.matrix.join(',') + ')';
      }
    }
    const isShown = (n) => { for (let p = n; p; p = p.parent) if (p.visible === false) return false; return true; };

    el.__glonAttach = (c) => {
      ctx = c;
      stopBefore?.();
      stopBefore = c.beforeRender(place);
      c.invalidate(el, 'a panel');
    };
    onDispose(() => { stopBefore?.(); teardown(); });
    /** The panel's own element, and which way it is drawn ('canvas', 'overlay', or 'none' before the scene draws). */
    node.panel = { get element() { return box; }, get mode() { return mode || 'none'; } };
    return el;
  }, 'Panel');
}
