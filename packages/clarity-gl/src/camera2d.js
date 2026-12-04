// @clarity-js/gl — a camera for a flat world, and layers that lag behind it.
//
//   <Scene>
//     <Camera2D height={ 12 } follow={ hero } smooth={ 0.15 } bounds={ map } />        the picture is 12 units high and follows the hero
//     <Camera2D ppu={ 16 } zoom={ 3 } pixelPerfect follow={ hero } />                  every pixel of the art is 3 × 3 pixels of the screen, exactly
//     <Parallax map={ sky } factor={ 0 } />                                           a picture that stays with the camera
//     <Parallax map={ hills } factor={ [0.3, 0.1] } repeat="x" size={ 6 } position={ [0, -3, 0] } />
//     <Parallax factor={ 0.6 }> …anything: sprites, a tilemap… </Parallax>            things that move at 0.6 of the world's speed
//   </Scene>
//
//   const cam = camera2d(camera, canvas, options)      by hand: cam.update(dt) before each picture
//
// The camera looks straight down the z axis with no perspective: x is across, y is up, and z
// only says what is in front. pixelPerfect makes the art's pixels land on the screen's: the zoom
// is a whole number and the camera stands on whole pixels, so nothing shimmers as it scrolls.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node, material } from './gl.js';
import { LIGHTS, linear } from './lit.js';
import { SHOWN } from './sprite.js';
import { orthographic } from './controls.js';
import { element, node3d, bind, read, isDynamic, appendChildren } from './components.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// where something is: { x, y }, [x, y], a Node, or a function that says
const where = (t, out) => {
  let v = typeof t === 'function' ? t() : t;
  if (typeof v === 'function') v = v();                // () => hero, handed over wrapped
  if (!v) return false;
  const p = Array.isArray(v) ? v : v.position && !('x' in v) ? v.position : null;
  if (p) { out[0] = p[0]; out[1] = p[1]; } else { out[0] = v.x ?? 0; out[1] = v.y ?? 0; }
  return true;
};

/**
 * Make a camera a 2D one, and keep it so.
 * options:
 *   height            how many units the picture is high (10), or: ppu and zoom
 *   ppu, zoom         pixels of the art to a unit, and how many pixels of the screen each of them takes (1)
 *   pixelPerfect      the zoom is rounded to a whole number and the camera stands on whole pixels of the screen
 *   position [x, y]   where it starts
 *   follow            what it keeps in the picture: { x, y }, [x, y], a Node, or () => one of those
 *   deadzone [w, h]   a box in the middle that the thing may move about in before the camera moves
 *   smooth            seconds it takes to catch up (0: at once)
 *   bounds            { min: [x, y], max: [x, y] } the picture stays inside (or a tilemap: its tiles' extent)
 *   distance          how far along z the camera stands (100); near, far
 * → { position, height, zoom, moving, set(options), jump(x, y), shake(amount, seconds), update(dt), toWorld(clientX, clientY), toScreen(x, y), view(), dispose() }
 */
export function camera2d(camera, canvas, options = {}) {
  const o = { height: null, ppu: null, zoom: 1, pixelPerfect: false, follow: null, deadzone: null, smooth: 0, bounds: null, distance: 100, near: 0.1, far: 1000, ...options };
  const pos = [options.position?.[0] ?? camera.position[0] ?? 0, options.position?.[1] ?? camera.position[1] ?? 0], want = [pos[0], pos[1]], to = [0, 0], shown = [NaN, NaN];
  const flat = orthographic(camera, { height: 5, near: o.near, far: o.far });
  let half = 5, perPixel = 0, shakeFor = 0, shakeAll = 0, shakeBy = 0, seed = 1, moving = false, started = false;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
  // half the picture's height in units, and (with ppu) how many units one pixel of the screen is
  const size = () => {
    const ch = canvas ? canvas.height || canvas.clientHeight || 0 : 0;
    if (o.ppu && ch) {
      let z = Number(o.zoom) || 1;
      if (o.height != null) z = ch / (o.ppu * o.height);            // as near the asked height as a zoom gets
      if (o.pixelPerfect) z = Math.max(1, Math.round(z));
      perPixel = 1 / (o.ppu * z); half = ch * perPixel / 2; api.zoom = z;
    } else { half = (o.height ?? 10) / 2; perPixel = ch ? (half * 2) / ch : 0; }
    if (Math.abs(flat.height - half) > 1e-9) flat.height = half;
  };
  const limits = () => {
    const b = typeof o.bounds === 'function' ? o.bounds() : o.bounds;
    if (!b) return null;
    if (b.min && b.max) return b;
    if (b.extent !== undefined && b.tile) {                     // a tilemap: the cells that hold tiles
      const e = b.extent; if (!e) return null;
      const [tw, th] = b.tile, w = b.node ? b.node.position : [0, 0];
      const x0 = e[0] * tw + w[0], x1 = (e[2] + 1) * tw + w[0];
      return b.up ? { min: [x0, e[1] * th + w[1]], max: [x1, (e[3] + 1) * th + w[1]] } : { min: [x0, -(e[3] + 1) * th + w[1]], max: [x1, -e[1] * th + w[1]] };
    }
    return null;
  };
  const api = {
    /** Where the camera is, before any shake: [x, y]. */
    position: pos, zoom: Number(o.zoom) || 1,
    /** The picture's height in units. */
    get height() { return half * 2; },
    /** Whether it is still on its way (catching up, or shaking): the next picture will differ. */
    get moving() { return moving; },
    set(next = {}) { Object.assign(o, next); if (next.position) api.jump(next.position[0], next.position[1]); return api; },
    /** Stand there now, without the glide. */
    jump(x, y) { pos[0] = want[0] = x; pos[1] = want[1] = y; return api; },
    /** Go there, at the pace `smooth` sets (when nothing is followed). */
    moveTo(x, y) { want[0] = x; want[1] = y; return api; },
    /** Shake by up to `amount` units for `seconds`, dying away. */
    shake(amount = 0.2, seconds = 0.3) { shakeBy = amount; shakeFor = shakeAll = seconds; return api; },
    /** Move on by dt seconds and place the camera. → whether the picture changed */
    update(dt = 0) {
      size();
      const aspect = camera.aspect || 1, hw = half * aspect;
      if (o.follow && where(o.follow, to)) {
        if (!started) { want[0] = pos[0] = to[0]; want[1] = pos[1] = to[1]; }
        else if (o.deadzone) { const dw = o.deadzone[0] / 2, dh = o.deadzone[1] / 2; want[0] = clamp(want[0], to[0] - dw, to[0] + dw); want[1] = clamp(want[1], to[1] - dh, to[1] + dh); }
        else { want[0] = to[0]; want[1] = to[1]; }
      }
      started = true;
      const lim = limits();
      const hold = (p) => {
        if (!lim) return;
        // a world narrower than the picture is shown from its middle
        p[0] = lim.max[0] - lim.min[0] <= hw * 2 ? (lim.min[0] + lim.max[0]) / 2 : clamp(p[0], lim.min[0] + hw, lim.max[0] - hw);
        p[1] = lim.max[1] - lim.min[1] <= half * 2 ? (lim.min[1] + lim.max[1]) / 2 : clamp(p[1], lim.min[1] + half, lim.max[1] - half);
      };
      hold(want);
      const k = o.smooth > 0 && dt > 0 ? 1 - Math.exp(-dt / o.smooth) : 1;
      pos[0] += (want[0] - pos[0]) * k; pos[1] += (want[1] - pos[1]) * k;
      const near = Math.max(perPixel * 0.25, 1e-5);
      const gliding = Math.abs(want[0] - pos[0]) > near || Math.abs(want[1] - pos[1]) > near;
      if (!gliding) { pos[0] = want[0]; pos[1] = want[1]; }
      let x = pos[0], y = pos[1];
      if (shakeFor > 0) { const a = shakeBy * (shakeFor / shakeAll); x += rand() * a; y += rand() * a; shakeFor = Math.max(0, shakeFor - dt); }
      if (o.pixelPerfect && perPixel > 0) {
        // the middle of the picture is between two pixels when its size is even, and on one when it is odd
        const ox = canvas.width % 2 ? 0.5 : 0, oy = canvas.height % 2 ? 0.5 : 0;
        x = (Math.round(x / perPixel - ox) + ox) * perPixel; y = (Math.round(y / perPixel - oy) + oy) * perPixel;
      }
      moving = gliding || shakeFor > 0;
      const changed = x !== shown[0] || y !== shown[1] || half !== shown[2];
      shown[0] = x; shown[1] = y; shown[2] = half;
      if (changed) camera.place([x, y, o.distance], [x, y, 0]);
      return changed;
    },
    /** A point of the page → where that is in the world: [x, y]. */
    toWorld(clientX, clientY, out = [0, 0]) {
      const r = canvas.getBoundingClientRect(), aspect = camera.aspect || 1;
      out[0] = shown[0] + (((clientX - r.left) / r.width) * 2 - 1) * half * aspect; out[1] = shown[1] + (1 - ((clientY - r.top) / r.height) * 2) * half;
      return out;
    },
    /** A point of the world → where it is on the page: [clientX, clientY]. */
    toScreen(x, y, out = [0, 0]) {
      const r = canvas.getBoundingClientRect(), aspect = camera.aspect || 1;
      out[0] = r.left + ((x - shown[0]) / (half * aspect) * 0.5 + 0.5) * r.width; out[1] = r.top + (0.5 - (y - shown[1]) / half * 0.5) * r.height;
      return out;
    },
    /** What is in the picture: { min: [x, y], max: [x, y] }. */
    view() { const hw = half * (camera.aspect || 1); return { min: [shown[0] - hw, shown[1] - half], max: [shown[0] + hw, shown[1] + half] }; },
    dispose() { flat.dispose(); },
  };
  api.update(0);
  return api;
}

/**
 * <Camera2D height={ 12 } follow={ hero } smooth={ 0.15 } deadzone={ [2, 1] } bounds={ map } />
 * <Camera2D ppu={ 16 } zoom={ 3 } pixelPerfect position={ [x, y] } />
 *
 * The scene's camera becomes a flat one (see camera2d() for every option; all may be state).
 * ref gets the camera's controls: shake(), toWorld(), jump(). With pixelPerfect the canvas is
 * also shown without smoothing, so a scene drawn small (dpr below 1) keeps hard pixels.
 */
export function Camera2D(props = {}) {
  return _component(() => {
    const el = element('camera2d', new Node()), now = {};
    let cam = null, ctx = null, stop = null;
    for (const k of ['height', 'ppu', 'zoom', 'pixelPerfect', 'position', 'deadzone', 'smooth']) if (props[k] !== undefined) bind(el, props[k], (v) => { now[k] = v; if (cam) { cam.set({ [k]: v }); ctx.invalidate(el, k); } }, k);
    // what is followed, and the edge of the world, are asked again before every picture (a thing that moves is not state);
    // state they read still asks for a picture when it changes
    for (const k of ['follow', 'bounds']) if (props[k] !== undefined) { now[k] = isDynamic(props[k]) ? () => read(props[k]) : props[k]; bind(el, props[k], () => {}, k); }
    el.__glonAttach = (c) => {
      if (cam) return;
      ctx = c;
      cam = camera2d(c.camera, c.canvas, { ...now, distance: read(props.distance) ?? 100, near: read(props.near) ?? 0.1, far: read(props.far) ?? 1000 });
      if (read(props.pixelPerfect) && c.canvas.style) c.canvas.style.imageRendering = 'pixelated';
      const ref = props.ref;
      if (typeof ref === 'function') ref(cam); else if (ref && ref._type === 'signal') ref.set(cam); else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = cam;
      stop = c.beforeRender((dt) => { cam.update(dt); if (cam.moving) (c.later || c.invalidate)(el, 'the camera is moving'); });
      c.invalidate(el, 'the camera');
    };
    onDispose(() => { stop?.(); cam?.dispose(); });
    return el;
  }, 'Camera2D');
}

// A picture that fills the view and slides by the camera's place: its corners are set out round the
// camera each picture, and each pixel asks where in the (repeated) picture it is.
const V = /* glsl */`
in vec3 position;
uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec2 vAt; out float vDepth;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec4 e = viewMatrix * w;
  vAt = w.xy; vDepth = -e.z;
  gl_Position = projectionMatrix * e;
}`;
const F = /* @__PURE__ */ (() => /* glsl */`
in vec2 vAt; in float vDepth; out vec4 o;
uniform sampler2D tMap; uniform vec4 uTint; uniform vec4 uBox; uniform vec4 uHow;
${LIGHTS}
${SHOWN}
void main() {
  vec2 p = (vAt - uBox.xy) / uBox.zw;                 // in pictures: 0 … 1 is one of them, y up
  if (uHow.x > 0.5) p.x = fract(p.x); else if (p.x < 0.0 || p.x > 1.0) discard;
  if (uHow.y > 0.5) p.y = fract(p.y); else if (p.y < 0.0 || p.y > 1.0) discard;
  vec4 c = texture(tMap, vec2(p.x, 1.0 - p.y)) * uTint;
  if (c.a <= 0.0) discard;
  o = vec4(shown(c.rgb, vDepth, uHow.z), c.a);
}`)();

/**
 * A backdrop, by hand. map: the picture · factor: how much of the camera's movement it shows (0: it stays with
 * the camera, like the sky; 1: it is part of the world; a number or [x, y]) · repeat: 'x' | 'y' | 'both' | false ·
 * size: its height in units (none: it fills the picture's height), or [w, h] · scroll: [x, y] units a second it
 * drifts by itself (clouds) · color, opacity · tone.
 * → { node, set(changes), update(camera, dt), dispose() }: call update before each picture. The node's position is
 * where the picture's lower left corner stands when the camera is at the origin (z: how far back).
 */
export function createBackdrop(lights, options = {}) {
  const p = { map: null, factor: 0, repeat: 'x', size: null, scroll: null, color: '#ffffff', opacity: 1, tone: false, ...options };
  const pos = new Float32Array(18), geo = new Geometry({ attributes: { position: { data: pos, dynamic: true } } });
  const u = { ...lights.uniforms, tMap: { value: p.map }, uTint: { value: [1, 1, 1, 1] }, uBox: { value: [0, 0, 1, 1] }, uHow: { value: [1, 0, 1, 0] } };
  const mat = material({ vertex: V, fragment: F, uniforms: u, cull: 'none', blend: 'alpha', depthWrite: false });
  const node = new Node(geo, mat);
  node.order = -10; node.pickable = false; node.cull = false;
  let drift = [0, 0];
  const back = {
    node, material: mat,
    set(next = {}) {
      Object.assign(p, next);
      const c = linear(p.color);
      u.tMap.value = p.map; u.uTint.value = [c[0], c[1], c[2], Number(p.opacity)];
      u.uHow.value = [p.repeat === 'x' || p.repeat === 'both' || p.repeat === true ? 1 : 0, p.repeat === 'y' || p.repeat === 'both' || p.repeat === true ? 1 : 0, p.tone ? 0 : 1, 0];
      return back;
    },
    /** Lay the picture out for where the camera is now. → whether it drifts by itself (the next picture differs) */
    update(camera, dt = 0) {
      if (!camera || !p.map) return false;
      // what the camera sees at the backdrop's depth: half its width and height
      const w = node.world, z = w[14], far = Math.abs(camera.position[2] - z);
      const hh = camera.isOrtho ? 1 / camera.projection[5] : far * Math.tan(camera.fov * Math.PI / 360), hw = camera.isOrtho ? 1 / camera.projection[0] : hh * camera.aspect;
      const cx = camera.position[0], cy = camera.position[1];
      const fx = Array.isArray(p.factor) ? p.factor[0] : p.factor, fy = Array.isArray(p.factor) ? p.factor[1] : p.factor;
      const ph = Array.isArray(p.size) ? p.size[1] : p.size ?? hh * 2, pw = Array.isArray(p.size) ? p.size[0] : ph * (p.map.width / p.map.height);
      if (p.scroll) { drift[0] += p.scroll[0] * dt; drift[1] += p.scroll[1] * dt; }
      // the picture's lower left corner in the world: the node's place, carried along by what the camera does not show of its own movement
      u.uBox.value = [w[12] + cx * (1 - fx) + drift[0], w[13] + cy * (1 - fy) + drift[1], pw, ph];
      // two triangles over the view, in the node's own space (the node may stand anywhere; it is not turned)
      const x0 = cx - hw - w[12], x1 = cx + hw - w[12], y0 = cy - hh - w[13], y1 = cy + hh - w[13];
      pos.set([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0]);
      geo.touch('position');
      return !!(p.scroll && (p.scroll[0] || p.scroll[1]));
    },
    dispose() { geo.dispose(); },
  };
  return back.set();
}

/**
 * <Parallax map={ picture } factor={ 0.3 } repeat="x" size={ 6 } scroll={ [0.2, 0] } color opacity tone position renderOrder />
 * <Parallax factor={ 0.6 }> …children… </Parallax>
 *
 * With a map: a backdrop (see createBackdrop()), drawn behind everything that blends (renderOrder −10).
 * Without: a group whose children lag behind the camera, so they seem far away (factor below 1) or
 * near (above 1). factor is a number or [x, y]. Either way it follows the scene's camera by itself.
 */
export function Parallax(props = {}) {
  return _component(() => {
    const holder = new Node(), el = node3d('parallax', holder, props), now = {}, base = [0, 0];
    let back = null, stop = null;
    const picture = props.map !== undefined;
    for (const k of ['map', 'factor', 'repeat', 'size', 'scroll', 'color', 'opacity', 'tone']) if (props[k] !== undefined) bind(el, props[k], (v) => { now[k] = v; back?.set({ [k]: v }); }, k);
    if (!picture) appendChildren(el, props.children);
    el.__glonAttach = (ctx) => {
      if (stop) return;
      if (picture) {
        back = createBackdrop(ctx.lights, now);
        if (props.renderOrder !== undefined) back.node.order = Number(read(props.renderOrder)) || 0;
        holder.add(back.node);
        stop = ctx.beforeRender((dt) => { holder.updateWorld(holder.parent ? holder.parent.world : null); if (back.update(ctx.camera, dt)) (ctx.later || ctx.invalidate)(el, 'a backdrop drifts'); });
      } else {
        base[0] = holder.position[0]; base[1] = holder.position[1];
        const given = props.position;
        stop = ctx.beforeRender(() => {
          const f = now.factor ?? 1, fx = Array.isArray(f) ? f[0] : f, fy = Array.isArray(f) ? f[1] : f, at = given !== undefined ? read(given) : null;
          if (at) { base[0] = at[0] ?? 0; base[1] = at[1] ?? 0; }
          holder.position[0] = base[0] + ctx.camera.position[0] * (1 - fx); holder.position[1] = base[1] + ctx.camera.position[1] * (1 - fy);
        });
      }
      ctx.invalidate(el, 'added');
    };
    onDispose(() => { stop?.(); back?.dispose(); });
    return el;
  }, 'Parallax');
}
