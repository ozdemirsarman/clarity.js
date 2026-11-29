/**
 * Clarity.js — game input as signals
 *
 * Keyboard, pointer, gamepad and an on-screen touch joystick, exposed as
 * signals/computeds so the UI and game logic read input like any other state.
 *
 *   import { createInput } from '@ozsarman/clarityjs/input';
 *
 *   const input = createInput();                 // listens on window
 *   input.key('Space')                           // computed<boolean>
 *   input.axis('x')                              // computed<number> -1…1 (arrows, A/D, left stick, joystick)
 *   input.axis('y')                              // -1 up … +1 down (arrows, W/S, left stick, joystick)
 *   input.onPress('Space', () => jump())         // edge-triggered callback; returns an unsubscribe fn
 *   input.pointer.get()                          // { x, y, down, type } — x/y normalised -1…1 over the target
 *   input.joystick(el)                           // turn an element into a touch/mouse joystick
 *   input.gamepads.get()                         // snapshot of connected gamepads (polled each frame)
 *   input.touches.get()                          // every finger down now: [{ id, x, y, px, py, type }]
 *   input.pinch.get()                            // two fingers: { active, scale, rotation, x, y }
 *   const lean = createTilt(input); await lean.enable()   // from a tap: steer by tilting the phone (it joins the axes)
 *   input.tilt.get()                             // { x, y, active }, -1…1 from how it was held when it began
 *   vibrate(30)                                  // a short buzz: the phone, and gamepads that can
 *   input.press('Space'); input.release('Space') // the same change a real key makes (tests, agents, replays)
 *   input.listen((kind, ...data) => …)           // hear every change: 'key', 'pointer', 'stick', 'pads', 'touches', 'tilt'
 *   input.feed(kind, ...data)                    // make one: what a recording plays back
 *   input.dispose()
 *
 * Inside a component the listeners are removed when the component unmounts.
 * Keys are released on window blur, so a lost keyup never leaves a key stuck.
 *
 * Author: Özdemir Şarman
 */

import { signal, computed, getOwner, onDispose } from './runtime.js';
import { frame } from './game-loop.js';

const AXES = {
  x: { neg: ['ArrowLeft', 'KeyA'], pos: ['ArrowRight', 'KeyD'], pad: 0, stick: 'x', tilt: 'x' },
  y: { neg: ['ArrowUp', 'KeyW'], pos: ['ArrowDown', 'KeyS'], pad: 1, stick: 'y', tilt: 'y' },
};

// Keys whose default browser action (scrolling) a game almost never wants.
const DEFAULT_PREVENT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

const DEADZONE = 0.15;
const clamp1 = (v) => (v < -1 ? -1 : v > 1 ? 1 : v);
const dz = (v) => (Math.abs(v) < DEADZONE ? 0 : v);

/** Normalise 'a' → 'KeyA', '1' → 'Digit1', ' ' → 'Space'; codes pass through. */
function normCode(k) {
  if (typeof k !== 'string' || !k) return k;
  if (k === ' ') return 'Space';
  if (/^[a-z]$/i.test(k)) return 'Key' + k.toUpperCase();
  if (/^[0-9]$/.test(k)) return 'Digit' + k;
  return k;
}

/**
 * Create an input source.
 * @param {object} [opts]
 * @param {EventTarget} [opts.target=window]     keyboard/pointer listener target
 * @param {string[]|false} [opts.preventDefault] key codes whose default action is cancelled
 * @param {boolean} [opts.gamepad=true]          poll navigator.getGamepads() each frame
 * @param {object} [opts.axes]                   extra/override axes: { name: { neg:[codes], pos:[codes], pad?:index } }
 */
export function createInput(opts = {}) {
  const target = opts.target ?? (typeof window !== 'undefined' ? window : null);
  const prevent = new Set(opts.preventDefault === false ? [] : (opts.preventDefault ?? DEFAULT_PREVENT));
  const axesDef = { ...AXES, ...(opts.axes ?? {}) };

  const down = new Map();            // code → signal<boolean>
  const pressHandlers = new Map();   // code → Set<fn>
  const keySig = (code) => {
    let s = down.get(code);
    if (!s) { s = signal(false); down.set(code, s); }
    return s;
  };
  const stick = signal({ x: 0, y: 0, active: false });
  const pointer = signal({ x: 0, y: 0, down: false, type: 'mouse' });
  const gamepads = signal([]);
  const touches = signal([]);        // every finger (pen, mouse button) down now, in the order they came
  const pinch = signal({ active: false, scale: 1, rotation: 0, x: 0, y: 0 });
  const tilt = signal({ x: 0, y: 0, active: false });
  const disposers = [];
  let disposed = false;

  const on = (el, type, fn, o) => {
    if (!el || !el.addEventListener) return;
    el.addEventListener(type, fn, o);
    disposers.push(() => el.removeEventListener(type, fn, o));
  };

  const isTyping = (e) => {
    const t = e.target;
    if (!t || t === target) return false;
    const tag = t.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
  };

  // Every change goes through one of these four, whether a device made it or feed() did, and
  // whoever listens (a recorder) hears it either way.
  const taps = new Set();
  let muted = false;
  const tell = (kind, ...data) => { for (const f of [...taps]) f(kind, ...data); };
  const setKey = (code, isDown, e) => {
    const s = isDown ? keySig(code) : down.get(code);
    if (!s || s.peek() === isDown) return; // auto-repeat, or a key that was never down
    s.set(isDown);
    tell('key', code, isDown ? 1 : 0);
    const hs = isDown && pressHandlers.get(code);
    if (hs) for (const fn of [...hs]) { try { fn(e); } catch (err) { console.error('[Clarity input]', err); } }
  };
  const setPointer = (v) => { pointer.set(v); tell('pointer', v); };
  const setStick = (v) => { stick.set(v); tell('stick', v); };
  const setPads = (v) => { gamepads.set(v); tell('pads', v); };
  const setTilt = (v) => { tilt.set(v); tell('tilt', v); };
  // Two fingers are a gesture: how far apart they are now against when the second one landed (scale), how far the
  // line between them has turned (rotation, radians), and where their middle is. Worked out from the fingers, so a
  // replay that feeds the fingers gets the same gesture.
  let grip = null;
  const setTouches = (list) => {
    touches.set(list); tell('touches', list);
    if (list.length < 2) { grip = null; if (pinch.peek().active) pinch.set({ active: false, scale: 1, rotation: 0, x: 0, y: 0 }); return; }
    const a = list[0], b = list[1], dx = b.px - a.px, dy = b.py - a.py, dist = Math.hypot(dx, dy) || 1, angle = Math.atan2(dy, dx);
    if (!grip || grip.a !== a.id || grip.b !== b.id) grip = { a: a.id, b: b.id, dist, angle };
    let turn = angle - grip.angle; if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
    pinch.set({ active: true, scale: dist / grip.dist, rotation: turn, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  };

  on(target, 'keydown', (e) => {
    if (muted || isTyping(e)) return;
    const code = e.code || normCode(e.key);
    if (prevent.has(code)) e.preventDefault?.();
    setKey(code, true, e);
  });
  on(target, 'keyup', (e) => { if (!muted) setKey(e.code || normCode(e.key), false, e); });
  const releaseAll = () => { for (const code of down.keys()) setKey(code, false); };
  on(typeof window !== 'undefined' ? window : null, 'blur', () => { if (!muted) releaseAll(); });

  const pointerEl = target && target.getBoundingClientRect ? target : null;
  const toPointer = (e, isDown) => {
    const r = pointerEl ? pointerEl.getBoundingClientRect() : { left: 0, top: 0, width: (globalThis.innerWidth || 1), height: (globalThis.innerHeight || 1) };
    const x = r.width ? ((e.clientX - r.left) / r.width) * 2 - 1 : 0;
    const y = r.height ? ((e.clientY - r.top) / r.height) * 2 - 1 : 0;
    if (!muted) setPointer({ x: clamp1(x), y: clamp1(y), down: isDown, type: e.pointerType || 'mouse' });
  };
  // every pointer that is down, each under its own id: several fingers at once
  const finger = (e, alive) => {
    if (muted) return;
    const list = touches.peek(), i = list.findIndex((t) => t.id === e.pointerId);
    if (!alive) { if (i >= 0) setTouches(list.filter((t) => t.id !== e.pointerId)); return; }
    const r = pointerEl ? pointerEl.getBoundingClientRect() : { left: 0, top: 0, width: (globalThis.innerWidth || 1), height: (globalThis.innerHeight || 1) };
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const t = { id: e.pointerId ?? 0, x: clamp1(r.width ? (px / r.width) * 2 - 1 : 0), y: clamp1(r.height ? (py / r.height) * 2 - 1 : 0), px, py, type: e.pointerType || 'mouse' };
    if (i < 0) setTouches([...list, t]);
    else if (list[i].px !== px || list[i].py !== py) setTouches(list.map((o, k) => (k === i ? t : o)));
  };
  on(target, 'pointermove', (e) => { toPointer(e, pointer.peek().down); if (touches.peek().length) finger(e, touches.peek().some((t) => t.id === e.pointerId)); });
  on(target, 'pointerdown', (e) => { toPointer(e, true); finger(e, true); });
  on(target, 'pointerup', (e) => { toPointer(e, false); finger(e, false); });
  on(target, 'pointercancel', (e) => finger(e, false));

  // Gamepads: the Gamepad API has no change events for axes, so poll each frame —
  // but only once a pad is present, so pages without one keep an idle clock.
  const hasPads = typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function';
  let stopPoll = null;
  const poll = () => {
    const pads = [...navigator.getGamepads()].filter(Boolean).map((p) => ({
      index: p.index, id: p.id,
      axes: [...p.axes],
      buttons: p.buttons.map((b) => (typeof b === 'object' ? b.pressed : !!b)),
    }));
    const prev = gamepads.peek();
    if (!pads.length && !prev.length) return;
    const same = pads.length === prev.length && pads.every((p, i) =>
      p.axes.every((a, k) => Math.abs(a - (prev[i]?.axes[k] ?? 0)) < 1e-3) &&
      p.buttons.every((b, k) => b === prev[i]?.buttons[k]));
    if (!same && !muted) setPads(pads);
  };
  const startPoll = () => { if (!stopPoll && !disposed) stopPoll = frame(poll, { priority: -100 }); };
  if (opts.gamepad !== false && hasPads) {
    try { if ([...navigator.getGamepads()].some(Boolean)) startPoll(); } catch { /* insecure context */ }
    on(typeof window !== 'undefined' ? window : null, 'gamepadconnected', startPoll);
    on(typeof window !== 'undefined' ? window : null, 'gamepaddisconnected', () => {
      if ([...navigator.getGamepads()].some(Boolean)) return;
      setPads([]);
      stopPoll?.();
      stopPoll = null;
    });
    disposers.push(() => { stopPoll?.(); stopPoll = null; });
  }

  const keyCache = new Map();
  const axisCache = new Map();

  const api = {
    /** computed<boolean>: is this key (code or key name) held down? */
    key(k) {
      const code = normCode(k);
      let c = keyCache.get(code);
      if (!c) { const s = keySig(code); c = computed(() => s.get()); keyCache.set(code, c); }
      return c;
    },
    /** Non-reactive read of a key. */
    isDown(k) { return keySig(normCode(k)).peek(); },
    /** Call fn when the key goes down (not on auto-repeat). Returns unsubscribe. */
    onPress(k, fn) {
      const code = normCode(k);
      let set = pressHandlers.get(code);
      if (!set) { set = new Set(); pressHandlers.set(code, set); }
      set.add(fn);
      const off = () => set.delete(fn);
      if (getOwner()) onDispose(off);
      return off;
    },
    /** computed<number> in -1…1 combining keys, gamepad stick and the joystick. */
    axis(name) {
      let c = axisCache.get(name);
      if (c) return c;
      const def = axesDef[name];
      if (!def) throw new Error(`[Clarity input] unknown axis "${name}" — define it via createInput({ axes })`);
      const neg = (def.neg ?? []).map((k) => keySig(normCode(k)));
      const pos = (def.pos ?? []).map((k) => keySig(normCode(k)));
      c = computed(() => {
        let v = 0;
        if (neg.some((s) => s.get())) v -= 1;
        if (pos.some((s) => s.get())) v += 1;
        if (def.pad != null) {
          for (const p of gamepads.get()) {
            const a = dz(p.axes[def.pad] ?? 0);
            if (a) { v += a; break; }
          }
        }
        if (def.stick) {
          const st = stick.get();
          if (st.active) v += st[def.stick];
        }
        if (def.tilt) {
          const tl = tilt.get();
          if (tl.active) v += dz(tl[def.tilt]);
        }
        return clamp1(v);
      });
      axisCache.set(name, c);
      return c;
    },
    pointer,
    gamepads,
    /** signal { x, y, active } of the on-screen joystick (if any). */
    stick,
    /** signal: every finger (pen, mouse button) down now: [{ id, x, y, px, py, type }], x and y -1…1 over the target, px and py in its pixels. */
    touches,
    /** signal { active, scale, rotation, x, y }: two fingers, against when the second one landed. */
    pinch,
    /** signal { x, y, active }: how the device is tilted, -1…1, once createTilt(input).enable() has been called. It joins the x and y axes. */
    tilt,
    /**
     * Make `el` a joystick: drag (touch/mouse/pen) from its centre to steer the
     * x/y axes. `radius` (px) is the full-deflection distance. Returns detach fn.
     * @param {Element} el
     * @param {{ radius?: number }} [options]
     */
    joystick(el, { radius } = {}) {
      if (!el || !el.addEventListener) return () => {};
      let id = null;
      let cx = 0, cy = 0, rad = radius ?? 40;
      const offs = [];
      const listen = (node, type, fn) => { node.addEventListener(type, fn); offs.push(() => node.removeEventListener(type, fn)); };
      const move = (e) => {
        if (id !== e.pointerId) return;
        const dx = (e.clientX - cx) / rad;
        const dy = (e.clientY - cy) / rad;
        const len = Math.hypot(dx, dy);
        const k = len > 1 ? 1 / len : 1;
        if (!muted) setStick({ x: dx * k, y: dy * k, active: true });
        e.preventDefault?.();
      };
      const end = (e) => {
        if (id !== e.pointerId) return;
        id = null;
        if (!muted) setStick({ x: 0, y: 0, active: false });
      };
      listen(el, 'pointerdown', (e) => {
        const r = el.getBoundingClientRect();
        cx = r.left + r.width / 2;
        cy = r.top + r.height / 2;
        if (radius == null) rad = Math.max(20, Math.min(r.width, r.height) / 2);
        id = e.pointerId;
        el.setPointerCapture?.(e.pointerId);
        move(e);
      });
      listen(el, 'pointermove', move);
      listen(el, 'pointerup', end);
      listen(el, 'pointercancel', end);
      if (el.style) el.style.touchAction = 'none';
      const detach = () => { offs.forEach((f) => f()); offs.length = 0; setStick({ x: 0, y: 0, active: false }); };
      disposers.push(detach);
      return detach;
    },
    /** Release every key (e.g. when a game is paused). */
    releaseAll,
    /** Put a key down, as a real press would (its onPress handlers run). For tests, agents and replays. */
    press(k) { setKey(normCode(k), true); },
    release(k) { setKey(normCode(k), false); },
    /**
     * Hear every change of input as it happens: fn('key', code, 1 | 0), fn('pointer', { x, y, down, type }),
     * fn('stick', { x, y, active }), fn('pads', […]), fn('touches', […]), fn('tilt', { x, y, active }). Returns the
     * way to stop. This is what a recorder listens to.
     */
    listen(fn) { taps.add(fn); return () => taps.delete(fn); },
    /** Make a change of input by hand: the same arguments listen() hears. This is what a replay plays back. */
    feed(kind, a, b) {
      if (kind === 'key') setKey(normCode(a), !!b);
      else if (kind === 'pointer') setPointer(a);
      else if (kind === 'stick') setStick(a);
      else if (kind === 'pads') setPads(a);
      else if (kind === 'touches') setTouches(a);
      else if (kind === 'tilt') setTilt(a);
    },
    /** mute(true): stop hearing the real devices (a replay is playing); feed() still works. */
    mute(on = true) { muted = !!on; },
    get muted() { return muted; },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const d of disposers.splice(0)) { try { d(); } catch { /* ignore */ } }
      releaseAll();
      if (touches.peek().length) setTouches([]);
      pressHandlers.clear();
    },
  };

  if (getOwner()) onDispose(api.dispose);
  return api;
}

/**
 * Steer by tilting the device: what it reads joins the x and y axes of `input` (and is told to
 * whoever listens, so a replay plays it back). max: the lean, in degrees, that counts as full (30).
 * → { enable(), disable(), calibrate() }. Call enable() from a tap, because iOS asks the person
 * first; it resolves to false where there is no such sensor or the person said no. How the device
 * is held at the first reading is "level"; calibrate() makes the next reading level.
 */
export function createTilt(input, { max = 30 } = {}) {
  let rest = null, stop = null;
  // gamma is the lean to the sides, beta the lean to and fro; which of them is "sideways" depends on how the screen is turned
  const read = (e) => {
    if (input.muted || e.gamma == null || e.beta == null) return;
    const turned = ((globalThis.screen?.orientation?.angle ?? globalThis.orientation ?? 0) + 360) % 360;
    const side = turned === 90 ? e.beta : turned === 270 ? -e.beta : turned === 180 ? -e.gamma : e.gamma;
    const fro = turned === 90 ? -e.gamma : turned === 270 ? e.gamma : turned === 180 ? -e.beta : e.beta;
    if (!rest) rest = { side, fro };
    const x = clamp1((side - rest.side) / max), y = clamp1((fro - rest.fro) / max), was = input.tilt.peek();
    if (!was.active || Math.abs(x - was.x) > 0.01 || Math.abs(y - was.y) > 0.01) input.feed('tilt', { x, y, active: true });
  };
  const api = {
    async enable() {
      if (stop) return true;
      const DOE = globalThis.DeviceOrientationEvent, win = typeof window !== 'undefined' ? window : null;
      if (!DOE || !win) return false;
      if (typeof DOE.requestPermission === 'function') {
        let answer = 'denied';
        try { answer = await DOE.requestPermission(); } catch { /* not from a tap */ }
        if (answer !== 'granted') return false;
      }
      win.addEventListener('deviceorientation', read);
      stop = () => { win.removeEventListener('deviceorientation', read); stop = null; rest = null; if (input.tilt.peek().active) input.feed('tilt', { x: 0, y: 0, active: false }); };
      return true;
    },
    disable() { stop?.(); },
    calibrate() { rest = null; },
  };
  if (getOwner()) onDispose(api.disable);
  return api;
}

/**
 * Shake what can be shaken: the phone (milliseconds, or a pattern [on, off, on, …]) and the
 * gamepads (as hard as `strength`, 0…1, for as long as the pattern is on). → true when something
 * could. iPhones do not let a page vibrate; a game should never need it to be felt.
 */
export function vibrate(pattern = 30, { strength = 1 } = {}) {
  if (typeof navigator === 'undefined') return false;
  let did = false;
  try { if (typeof navigator.vibrate === 'function') did = navigator.vibrate(pattern) !== false; } catch { /* not allowed here */ }
  const duration = Array.isArray(pattern) ? pattern.reduce((sum, ms, i) => sum + (i % 2 === 0 ? ms : 0), 0) : Number(pattern) || 0;
  try {
    for (const p of (typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [])) {
      const motor = p && p.vibrationActuator;
      if (motor && typeof motor.playEffect === 'function' && duration > 0) { motor.playEffect('dual-rumble', { duration, strongMagnitude: clamp1(strength), weakMagnitude: clamp1(strength) }); did = true; }
    }
  } catch { /* insecure context */ }
  return did;
}
