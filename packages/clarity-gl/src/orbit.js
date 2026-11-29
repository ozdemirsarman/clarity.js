// @clarity-js/gl — an orbit control: drag to turn the camera about a point, wheel or pinch to
// come closer, right-drag (or two fingers, or shift-drag) to slide the point, arrow keys and
// + − for the keyboard.
//
//   <Scene camera={ { position: [4, 3, 6] } }>
//     <Orbit target={ [0, 1, 0] } minDistance={ 2 } maxDistance={ 20 } />
//     …
//   </Scene>
//
//   const orbit = createOrbit(camera, canvas, { target: [0, 1, 0] })    // by hand
//   frame(() => orbit.update(1 / 60))
//
// The camera starts where it stands. Nothing is drawn while it rests: a turn asks for pictures
// until it has eased to a stop (in real time: it still turns while the game's clock is paused). Changing target, azimuth, polar or distance from state moves it
// there the same way an input does.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node } from './gl.js';
import { element, bind, callback } from './components.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * @param camera   a Camera, already placed
 * @param el       what the pointer is over (the canvas)
 * @param options  target [x, y, z] · minDistance, maxDistance · minPolar, maxPolar (radians from straight up)
 *                 rotateSpeed, zoomSpeed · pan (true) · keys (true) · damping: about how many seconds a turn takes to settle (0: at once)
 *                 onChange(): something asked the camera to move
 * @returns {{ azimuth, polar, distance, target, enabled, moving, set(to, jump?), update(dt), dispose() }}
 */
export function createOrbit(camera, el, { target = [0, 0, 0], minDistance = 0.2, maxDistance = Infinity, minPolar = 0.02, maxPolar = Math.PI - 0.02, rotateSpeed = 1, zoomSpeed = 1, pan = true, keys = true, damping = 0.4, onChange = null } = {}) {
  const lim = { minDistance, maxDistance, minPolar, maxPolar, rotateSpeed, zoomSpeed, pan, damping };
  const p = camera.position, dx = p[0] - target[0], dy = p[1] - target[1], dz = p[2] - target[2], r0 = Math.hypot(dx, dy, dz) || 1;
  // where it is asked to be (goal) and where it is (now): azimuth, polar, distance, target x y z
  const goal = [Math.atan2(dx, dz), Math.acos(clamp(dy / r0, -1, 1)), r0, target[0], target[1], target[2]], now = goal.slice();
  const pointers = new Map(), eye = [0, 0, 0];
  let spread = 0, moving = false;
  const asked = () => {
    goal[1] = clamp(goal[1], lim.minPolar, lim.maxPolar); goal[2] = clamp(goal[2], lim.minDistance, lim.maxDistance);
    moving = true;
    if (!lim.damping) api.update(0);
    onChange?.();
  };
  const turn = (x, y) => { const k = (2 * Math.PI / (el.clientHeight || 1)) * lim.rotateSpeed; goal[0] -= x * k; goal[1] -= y * k; asked(); };
  const zoom = (factor) => { goal[2] *= factor; asked(); };
  const slide = (x, y) => {
    if (!lim.pan) return;
    const w = camera.world, k = (2 * now[2] * Math.tan(camera.fov * Math.PI / 360)) / (el.clientHeight || 1);
    for (let i = 0; i < 3; i++) goal[3 + i] += (-w[i] * x + w[4 + i] * y) * k;
    asked();
  };
  const on = (type, fn, opts) => { el.addEventListener(type, fn, opts); return () => el.removeEventListener(type, fn, opts); };
  const off = [
    on('pointerdown', (e) => { if (!api.enabled) return; pointers.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture?.(e.pointerId); spread = 0; }),
    on('pointermove', (e) => {
      const was = pointers.get(e.pointerId);
      if (!was || !api.enabled) return;
      const mx = e.clientX - was[0], my = e.clientY - was[1];
      was[0] = e.clientX; was[1] = e.clientY;
      if (pointers.size === 1) { if (e.buttons & 2 || e.shiftKey || e.ctrlKey || e.metaKey) slide(mx, my); else turn(mx, my); return; }
      // two fingers: the gap between them is the distance, their middle slides the point
      const [a, b] = [...pointers.values()], gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (spread && gap) zoom(spread / gap);
      spread = gap;
      slide(mx / 2, my / 2);
    }),
    ...['pointerup', 'pointercancel'].map((t) => on(t, (e) => { pointers.delete(e.pointerId); spread = 0; })),
    on('wheel', (e) => { if (!api.enabled) return; e.preventDefault(); zoom(Math.exp((e.deltaMode ? e.deltaY * 16 : e.deltaY) * 0.001 * lim.zoomSpeed)); }, { passive: false }),
    on('contextmenu', (e) => { if (lim.pan) e.preventDefault(); }),
    on('keydown', (e) => {
      if (!keys || !api.enabled) return;
      const k = e.key, step = (el.clientHeight || 1) / 24;
      if (k === 'ArrowLeft') turn(step, 0); else if (k === 'ArrowRight') turn(-step, 0); else if (k === 'ArrowUp') turn(0, step); else if (k === 'ArrowDown') turn(0, -step);
      else if (k === '+' || k === '=') zoom(0.9); else if (k === '-' || k === '_') zoom(1 / 0.9); else return;
      e.preventDefault();
    }),
  ];
  const touch = el.style.touchAction;
  el.style.touchAction = 'none';                        // a drag turns the camera instead of scrolling the page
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
      camera.fit?.(now[2]);                                 // a camera with no perspective follows the distance (controls.js)
      return moving;
    },
    dispose() { off.forEach((f) => f()); el.style.touchAction = touch; },
  };
  return api;
}

/**
 * <Orbit target={ [0, 1, 0] } minDistance={ 2 } maxDistance={ 20 } />, inside <Scene>.
 * Every option of createOrbit is a prop and may be state; so are azimuth, polar and distance,
 * which move the camera when they change. enabled={ false } switches it off. ref gets the control.
 */
export function Orbit(props = {}) {
  return _component(() => {
    const el = element('orbit', new Node());
    const want = {};
    const raf = globalThis.requestAnimationFrame ?? ((f) => setTimeout(f, 16));
    let orbit = null, ctx = null, running = false, last = 0, gone = false;
    // ease in real time, so the camera still turns while the game's clock is paused
    const run = () => {
      running = false;
      if (gone) return;
      const now = performance.now(), on = orbit.update(last ? Math.min(0.1, (now - last) / 1000) : 0);
      last = on ? now : 0;
      ctx.invalidate('the orbit control'); callback(props.onChange)?.(orbit);
      if (on) { running = true; raf(run); }
    };
    const wake = () => { ctx.invalidate('the orbit control'); if (!running) { running = true; raf(run); } };
    for (const k of ['target', 'azimuth', 'polar', 'distance', 'minDistance', 'maxDistance', 'minPolar', 'maxPolar', 'rotateSpeed', 'zoomSpeed', 'pan', 'keys', 'damping'])
      bind(el, props[k], (v) => { if (v !== undefined) { want[k] = v; orbit?.set({ [k]: v }); } });
    bind(el, props.enabled, (v) => { want.enabled = v !== false; if (orbit) orbit.enabled = want.enabled; });
    el.__glonAttach = (c) => {
      if (orbit) return;
      ctx = c;
      orbit = createOrbit(c.camera, c.canvas, { ...want, onChange: wake });
      orbit.enabled = want.enabled !== false;
      orbit.set(want, true);                              // an angle or a distance given at the start: be there
      const ref = props.ref;
      if (typeof ref === 'function') ref(orbit); else if (ref && ref._type === 'signal') ref.set(orbit); else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = orbit;
    };
    onDispose(() => { gone = true; orbit?.dispose(); });
    return el;
  }, 'Orbit');
}
