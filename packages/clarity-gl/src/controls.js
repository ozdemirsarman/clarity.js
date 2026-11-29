// @clarity-js/gl — more ways to hold the camera: one with no perspective, on foot, in flight, and
// over a map.
//
//   <Scene camera={ { position: [8, 8, 8] } }>
//     <Orthographic />                      no perspective: things keep their size however far away
//     <Orbit />                             (an Orbit's zoom makes the picture larger and smaller)
//   </Scene>
//
//   <Walk eye={ 1.7 } speed={ 4 } ground={ (x, z) => heightAt(x, z) } />     W A S D and a drag to look
//   <Fly speed={ 8 } />                                                       the same, off the ground
//   <MapControls target={ [0, 0, 0] } maxDistance={ 80 } />                   drag the ground, wheel towards the pointer
//
//   orthographic(camera) · createWalk(camera, canvas, options) · createFly(…) · createMap(…)   by hand
//
// Like the orbit control: the camera starts where it stands, nothing is drawn while it rests,
// and each has update(dt), which says whether it is still moving.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node } from './gl.js';
import { element, bind, callback } from './components.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const listen = (el) => (type, fn, opts) => { el.addEventListener(type, fn, opts); return () => el.removeEventListener(type, fn, opts); };

/**
 * Make a camera one with no perspective, and keep it so: from here on its perspective() (which
 * a scene calls when its size changes) sets a picture `height` units high from the middle up,
 * as wide as the aspect makes it. No height given: the picture is as large as it would be with
 * perspective for what stands at the distance a control last told it (an Orbit's or a map's
 * zoom then works as it always does), to begin with the camera's distance from the origin.
 * → { height (set it to change the size; null: follow the control), dispose(): perspective again }
 */
export function orthographic(camera, { height = null, near = null, far = null } = {}) {
  let half = height, fitted = Math.hypot(camera.position[0], camera.position[1], camera.position[2]) * Math.tan(camera.fov * Math.PI / 360) || 5;
  camera.perspective = function (fov = this.fov, aspect = this.aspect, n = this.near, f = this.far) {
    this.fov = fov; this.aspect = aspect;
    const h = half ?? fitted;
    return this.ortho(-h * aspect, h * aspect, -h, h, near ?? n, far ?? f);
  };
  camera.fit = (distance) => { const h = distance * Math.tan(camera.fov * Math.PI / 360); if (half == null && Math.abs(h - fitted) > 1e-7) { fitted = h; camera.perspective(); } };
  camera.perspective();
  return {
    get height() { return half ?? fitted; },
    set height(v) { half = v; camera.perspective(); },
    dispose() { delete camera.perspective; delete camera.fit; camera.perspective(); },
  };
}

// ── on foot, and in flight ───────────────────────────────────────────────────
const KEYS = { KeyW: [0, 0, 1], ArrowUp: [0, 0, 1], KeyS: [0, 0, -1], ArrowDown: [0, 0, -1], KeyA: [-1, 0, 0], ArrowLeft: [-1, 0, 0], KeyD: [1, 0, 0], ArrowRight: [1, 0, 0], Space: [0, 1, 0], KeyE: [0, 1, 0], KeyQ: [0, -1, 0], KeyC: [0, -1, 0] };

/**
 * A camera you walk with: W A S D or the arrows move, a drag looks round (or the mouse itself
 * with `lock`, after a click), Shift runs. On a touch screen the left half of the picture is a
 * stick to move with and the right half looks.
 *
 * @param options  speed (4 units a second) · fast (2.5: times faster with Shift) · look (1: how
 *   far a drag turns) · eye (1.6: the height of the eye over the ground) · ground: (x, z) → the
 *   height of the ground there (none: the ground is flat, where the camera stood) · limit:
 *   { min: [x, y, z], max: [x, y, z] }, a box it stays in · lock: true takes the pointer on a
 *   click (Esc gives it back) · fly: true moves the way it looks, with Space/E up and Q/C down ·
 *   keys (true) · damping (0.12: seconds to get up to speed) · onChange()
 * @returns {{ position, yaw, pitch, enabled, moving, set(to, jump?), update(dt), dispose() }}
 */
export function createWalk(camera, el, { speed = 4, fast = 2.5, look = 1, eye = 1.6, ground = null, limit = null, lock = false, fly = false, keys = true, damping = 0.12, onChange = null } = {}) {
  const w = camera.world, pos = [camera.position[0], camera.position[1], camera.position[2]], vel = [0, 0, 0], held = new Set(), pointers = new Map(), aim = [0, 0, 0];
  const how = { speed, fast, look, eye, damping };
  let yaw = Math.atan2(w[8], w[10]), pitch = Math.asin(clamp(-w[9], -1, 1)), base = pos[1] - eye, stick = null, turned = true, quick = false;
  const asked = () => { turned = true; onChange?.(); };
  const turn = (x, y) => { const k = (Math.PI / (el.clientHeight || 1)) * how.look; yaw -= x * k; pitch = clamp(pitch - y * k, -1.5, 1.5); asked(); };
  const on = listen(el), doc = el.ownerDocument;
  const off = [
    on('pointerdown', (e) => {
      if (!api.enabled) return;
      el.focus?.();
      if (lock && e.pointerType === 'mouse') { if (doc && doc.pointerLockElement !== el) el.requestPointerLock?.(); return; }
      const r = el.getBoundingClientRect?.() ?? { left: 0, width: el.clientWidth || 1 };
      const moves = e.pointerType === 'touch' && e.clientX - r.left < r.width / 2 && !stick;
      pointers.set(e.pointerId, [e.clientX, e.clientY, moves]); el.setPointerCapture?.(e.pointerId);
      if (moves) stick = [e.pointerId, 0, 0];
    }),
    on('pointermove', (e) => {
      if (!api.enabled) return;
      if (lock && doc && doc.pointerLockElement === el) { turn(e.movementX || 0, e.movementY || 0); return; }
      const was = pointers.get(e.pointerId);
      if (!was) return;
      if (was[2]) { stick[1] = clamp((e.clientX - was[0]) / 60, -1, 1); stick[2] = clamp((was[1] - e.clientY) / 60, -1, 1); asked(); return; }
      turn(e.clientX - was[0], e.clientY - was[1]); was[0] = e.clientX; was[1] = e.clientY;
    }),
    ...['pointerup', 'pointercancel'].map((t) => on(t, (e) => { if (stick && stick[0] === e.pointerId) stick = null; pointers.delete(e.pointerId); })),
    on('keydown', (e) => { if (!keys || !api.enabled) return; quick = e.shiftKey; if (KEYS[e.code]) { held.add(e.code); e.preventDefault(); asked(); } }),
    on('keyup', (e) => { quick = e.shiftKey; held.delete(e.code); }),
    on('blur', () => { held.clear(); stick = null; }),
  ];
  const touch = el.style.touchAction;
  el.style.touchAction = 'none';
  if (keys && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
  const api = {
    enabled: true,
    get position() { return pos; }, get yaw() { return yaw; }, get pitch() { return pitch; },
    get moving() { return turned || held.size > 0 || !!stick || Math.hypot(vel[0], vel[1], vel[2]) > 1e-3; },
    /** Put it somewhere, turn it, or change how it moves: { position, yaw, pitch, speed, fast, look, eye, damping }. jump: place the camera now. */
    set(to = {}, jump = false) {
      for (const k in how) if (to[k] !== undefined) how[k] = to[k];
      if (to.position) { pos[0] = to.position[0]; pos[1] = to.position[1]; pos[2] = to.position[2]; base = pos[1] - how.eye; }
      if (to.yaw !== undefined) yaw = to.yaw;
      if (to.pitch !== undefined) pitch = clamp(to.pitch, -1.5, 1.5);
      asked();
      if (jump) api.update(0);
      return api;
    },
    /** Move for `dt` seconds and place the camera. → true while it is still moving. */
    update(dt) {
      let x = stick ? stick[1] : 0, y = 0, z = stick ? stick[2] : 0;
      for (const k of held) { const d = KEYS[k]; x += d[0]; y += d[1]; z += d[2]; }
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = fly ? Math.cos(pitch) : 1, sp = fly ? Math.sin(pitch) : 0, run = how.speed * (quick ? how.fast : 1);
      const len = Math.hypot(x, z) > 1 ? Math.hypot(x, z) : 1;
      // forward is where it looks (on foot: flat along the ground), right is square to it
      const want = [(x * cy - z * sy * cp) / len * run, fly ? (z * sp / len + y) * run : 0, (-x * sy - z * cy * cp) / len * run];
      const k = how.damping > 0 ? 1 - Math.exp(-dt / how.damping) : 1;
      for (let i = 0; i < 3; i++) { vel[i] += (want[i] - vel[i]) * k; pos[i] += vel[i] * dt; }
      if (limit) for (let i = 0; i < 3; i++) pos[i] = clamp(pos[i], limit.min[i], limit.max[i]);
      if (!fly) pos[1] = (ground ? ground(pos[0], pos[2]) : base) + how.eye;
      const c = Math.cos(pitch);
      aim[0] = pos[0] - sy * c; aim[1] = pos[1] + Math.sin(pitch); aim[2] = pos[2] - cy * c;
      camera.place(pos, aim);
      turned = false;
      return api.moving;
    },
    dispose() { off.forEach((f) => f()); el.style.touchAction = touch; if (doc && doc.pointerLockElement === el) doc.exitPointerLock?.(); },
  };
  return api;
}

/** A camera you fly: createWalk with fly: true (it moves the way it looks; Space/E up, Q/C down). */
export const createFly = (camera, el, options = {}) => createWalk(camera, el, { speed: 8, ...options, fly: true });

// ── over a map ───────────────────────────────────────────────────────────────
/**
 * A camera over a map: a drag slides the ground (the point you took hold of stays under the
 * pointer), the wheel or a pinch comes closer to where the pointer is, a right-drag (or Shift
 * and a drag, or two fingers turning) turns and tilts, the arrow keys slide and + − zoom.
 *
 * @param options  target [x, y, z]: the point of the ground in the middle of the picture (its y
 *   is the height of the ground) · minDistance (1), maxDistance · minPolar (0.05), maxPolar
 *   (1.45): how far it tilts, in radians from straight down · rotate (true) · zoomSpeed (1) ·
 *   limit: { min: [x, z], max: [x, z] }, where the target may go · keys (true) · damping (0.25) ·
 *   onChange()
 * @returns {{ azimuth, polar, distance, target, enabled, moving, set(to, jump?), update(dt), dispose() }}
 */
export function createMap(camera, el, { target = [0, 0, 0], minDistance = 1, maxDistance = Infinity, minPolar = 0.05, maxPolar = 1.45, rotate = true, zoomSpeed = 1, limit = null, keys = true, damping = 0.25, onChange = null } = {}) {
  const lim = { minDistance, maxDistance, minPolar, maxPolar, rotate, zoomSpeed, damping };
  const p = camera.position, dx = p[0] - target[0], dy = p[1] - target[1], dz = p[2] - target[2], r0 = Math.hypot(dx, dy, dz) || 1;
  const goal = [Math.atan2(dx, dz), Math.acos(clamp(dy / r0, -1, 1)), r0, target[0], target[1], target[2]], now = goal.slice();
  const pointers = new Map(), eye = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0];
  let spread = 0, angle = 0, moving = false;
  const asked = () => {
    goal[1] = clamp(goal[1], lim.minPolar, lim.maxPolar); goal[2] = clamp(goal[2], lim.minDistance, lim.maxDistance);
    if (limit) { goal[3] = clamp(goal[3], limit.min[0], limit.max[0]); goal[5] = clamp(goal[5], limit.min[1], limit.max[1]); }
    moving = true;
    if (!lim.damping) api.update(0);
    onChange?.();
  };
  // a place on the element → the point of the ground under it, as the camera stands now
  const under = (x, y, out) => { const r = el.getBoundingClientRect?.() ?? { left: 0, top: 0, width: el.clientWidth || 1, height: el.clientHeight || 1 }; return camera.toGround(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2, now[4], out); };
  // the ground goes with the pointer: at once, not eased, or the point taken hold of would lag behind
  const slide = (x0, y0, x1, y1) => { if (!under(x0, y0, a) || !under(x1, y1, b)) return; for (const i of [0, 2]) { goal[3 + i] += a[i] - b[i]; now[3 + i] += a[i] - b[i]; } asked(); };
  const zoom = (factor, x, y) => {
    const d = clamp(goal[2] * factor, lim.minDistance, lim.maxDistance), f = d / goal[2];
    if (x != null && under(x, y, a)) { goal[3] += (a[0] - goal[3]) * (1 - f); goal[5] += (a[2] - goal[5]) * (1 - f); }
    goal[2] = d; asked();
  };
  const turn = (x, y) => { if (!lim.rotate) return; const k = (2 * Math.PI / (el.clientHeight || 1)); goal[0] -= x * k; goal[1] -= y * k; asked(); };
  const on = listen(el);
  const off = [
    on('pointerdown', (e) => { if (!api.enabled) return; pointers.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture?.(e.pointerId); spread = 0; }),
    on('pointermove', (e) => {
      const was = pointers.get(e.pointerId);
      if (!was || !api.enabled) return;
      const x0 = was[0], y0 = was[1];
      was[0] = e.clientX; was[1] = e.clientY;
      if (pointers.size === 1) { if (e.buttons & 2 || e.shiftKey || e.ctrlKey || e.metaKey) turn(e.clientX - x0, e.clientY - y0); else slide(x0, y0, e.clientX, e.clientY); return; }
      // two fingers: the gap between them zooms about their middle, the line between them turns
      const [q, r] = [...pointers.values()], gap = Math.hypot(q[0] - r[0], q[1] - r[1]), at = Math.atan2(r[1] - q[1], r[0] - q[0]);
      if (spread && gap) { zoom(spread / gap, (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); if (lim.rotate) { let t = at - angle; if (t > Math.PI) t -= 2 * Math.PI; else if (t < -Math.PI) t += 2 * Math.PI; goal[0] -= t; asked(); } }
      spread = gap; angle = at;
    }),
    ...['pointerup', 'pointercancel'].map((t) => on(t, (e) => { pointers.delete(e.pointerId); spread = 0; })),
    on('wheel', (e) => { if (!api.enabled) return; e.preventDefault(); zoom(Math.exp((e.deltaMode ? e.deltaY * 16 : e.deltaY) * 0.001 * lim.zoomSpeed), e.clientX, e.clientY); }, { passive: false }),
    on('contextmenu', (e) => { if (lim.rotate) e.preventDefault(); }),
    on('keydown', (e) => {
      if (!keys || !api.enabled) return;
      const k = e.key, step = goal[2] * 0.12, s = Math.sin(goal[0]), c = Math.cos(goal[0]);
      const go = (x, z) => { goal[3] += x * step; goal[5] += z * step; asked(); };
      if (k === 'ArrowLeft') go(-c, s); else if (k === 'ArrowRight') go(c, -s); else if (k === 'ArrowUp') go(-s, -c); else if (k === 'ArrowDown') go(s, c);
      else if (k === '+' || k === '=') zoom(0.85); else if (k === '-' || k === '_') zoom(1 / 0.85); else return;
      e.preventDefault();
    }),
  ];
  const touch = el.style.touchAction;
  el.style.touchAction = 'none';
  if (keys && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
  const api = {
    enabled: true,
    get azimuth() { return goal[0]; }, get polar() { return goal[1]; }, get distance() { return goal[2]; },
    get target() { return [goal[3], goal[4], goal[5]]; },
    get moving() { return moving; },
    /** Ask it to go somewhere: any of { azimuth, polar, distance, target } and the limits and speeds. jump: be there now. */
    set(to = {}, jump = false) {
      for (const k in lim) if (to[k] !== undefined) lim[k] = to[k];
      if (to.azimuth !== undefined) goal[0] = to.azimuth; if (to.polar !== undefined) goal[1] = to.polar; if (to.distance !== undefined) goal[2] = to.distance;
      if (to.target) { goal[3] = to.target[0]; goal[4] = to.target[1]; goal[5] = to.target[2]; }
      asked();
      if (jump) { for (let i = 0; i < 6; i++) now[i] = goal[i]; api.update(0); }
      return api;
    },
    /** Ease towards where it was asked to be, and place the camera. → true while it is still on its way. */
    update(dt) {
      const k = lim.damping > 0 ? 1 - Math.exp(-4 * dt / lim.damping) : 1;
      let far = 0;
      for (let i = 0; i < 6; i++) { now[i] += (goal[i] - now[i]) * k; far = Math.max(far, Math.abs(goal[i] - now[i])); }
      if (far < 1e-3) { for (let i = 0; i < 6; i++) now[i] = goal[i]; moving = false; }
      const s = Math.sin(now[1]) * now[2];
      eye[0] = now[3] + s * Math.sin(now[0]); eye[1] = now[4] + Math.cos(now[1]) * now[2]; eye[2] = now[5] + s * Math.cos(now[0]);
      camera.place(eye, [now[3], now[4], now[5]]);
      camera.fit?.(now[2]);
      return moving;
    },
    dispose() { off.forEach((f) => f()); el.style.touchAction = touch; },
  };
  return api;
}

// ── as components ────────────────────────────────────────────────────────────
// A control in a <Scene>: made when the scene is there, eased in real time (it still moves while
// the game's clock is paused), asking for pictures only while it moves.
function control(kind, name, make, options, props) {
  return _component(() => {
    const el = element(kind, new Node()), want = {}, raf = globalThis.requestAnimationFrame ?? ((f) => setTimeout(f, 16));
    let made = null, ctx = null, running = false, last = 0, gone = false;
    const run = () => {
      running = false;
      if (gone) return;
      const t = performance.now(), on = made.update(last ? Math.min(0.1, (t - last) / 1000) : 0);
      last = on ? t : 0;
      ctx.invalidate('the ' + kind + ' control'); callback(props.onChange)?.(made);
      if (on) { running = true; raf(run); }
    };
    const wake = () => { ctx.invalidate('the ' + kind + ' control'); if (!running) { running = true; raf(run); } };
    for (const k of options) bind(el, props[k], (v) => { if (v !== undefined) { want[k] = v; made?.set({ [k]: v }); } });
    bind(el, props.enabled, (v) => { want.enabled = v !== false; if (made) made.enabled = want.enabled; });
    el.__glonAttach = (c) => {
      if (made) return;
      ctx = c;
      made = make(c.camera, c.canvas, { ...want, ground: props.ground, limit: props.limit, lock: props.lock, keys: props.keys, onChange: wake });
      made.enabled = want.enabled !== false;
      made.set(want, true);
      const ref = props.ref;
      if (typeof ref === 'function') ref(made); else if (ref && ref._type === 'signal') ref.set(made); else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = made;
    };
    onDispose(() => { gone = true; made?.dispose(); });
    return el;
  }, name);
}
const WALK = ['position', 'yaw', 'pitch', 'speed', 'fast', 'look', 'eye', 'damping'], MAP = ['target', 'azimuth', 'polar', 'distance', 'minDistance', 'maxDistance', 'minPolar', 'maxPolar', 'rotate', 'zoomSpeed', 'damping'];
/** `<Walk eye={ 1.7 } speed={ 4 } ground={ (x, z) => y } />` inside a `<Scene>`: see createWalk. */
export function Walk(props = {}) { return control('walk', 'Walk', createWalk, WALK, props); }
/** `<Fly speed={ 8 } />` inside a `<Scene>`: see createFly. */
export function Fly(props = {}) { return control('fly', 'Fly', createFly, WALK, props); }
/** `<MapControls target={ [0, 0, 0] } maxDistance={ 80 } />` inside a `<Scene>`: see createMap. */
export function MapControls(props = {}) { return control('map', 'MapControls', createMap, MAP, props); }

/**
 * `<Orthographic />` inside a `<Scene>`: its camera has no perspective. height: half the height of
 * the picture in the scene's units (it may be state); without it the picture follows the zoom of
 * an `<Orbit>` or `<MapControls>` beside it. near, far: as the camera's.
 */
export function Orthographic(props = {}) {
  return _component(() => {
    const el = element('orthographic', new Node());
    let flat = null, ctx = null, height;
    bind(el, props.height, (v) => { height = v ?? null; if (flat) { flat.height = height; ctx.invalidate('the camera'); } });
    el.__glonAttach = (c) => { if (flat) return; ctx = c; flat = orthographic(c.camera, { height, near: props.near, far: props.far }); c.invalidate('the camera'); };
    onDispose(() => flat?.dispose());
    return el;
  }, 'Orthographic');
}
