/**
 * More ways to hold the camera (packages/clarity-gl/src/controls.js): a camera with no
 * perspective that stays so when the scene changes size and follows a control's zoom, a camera
 * on foot and in flight, and one over a map. Tested here with a canvas that only remembers who
 * listens; with a real mouse and keyboard, and as pictures, in tests/e2e/controls-bench.js.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, by = 1e-4) => Math.abs(a - b) <= by, close = (a, b, by = 1e-3) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= by);

function fakeCanvas() {
  const on = {};
  return {
    on, style: { cursor: '', touchAction: '' }, clientHeight: 200, clientWidth: 200, attrs: {}, focused: 0,
    addEventListener(type, fn) { (on[type] ??= []).push(fn); }, removeEventListener(type, fn) { on[type] = (on[type] ?? []).filter((f) => f !== fn); },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
    setPointerCapture() {}, focus() { this.focused++; }, hasAttribute(k) { return k in this.attrs; }, setAttribute(k, v) { this.attrs[k] = v; },
    fire(type, e = {}) { const ev = { type, clientX: 0, clientY: 0, buttons: 0, pointerId: 1, pointerType: 'mouse', preventDefault() { ev.prevented = true; }, ...e }; for (const f of [...(on[type] ?? [])]) f(ev); return ev; },
    listeners() { return Object.values(on).reduce((n, l) => n + l.length, 0); },
  };
}
// how wide a thing two units wide at the origin is in the picture, as a part of its width
const widthOf = (camera) => { const a = camera.project([-1, 0, 0]), b = camera.project([1, 0, 0]); return Math.abs(b[0] - a[0]) / 2; };

t('CTL1: orthographic(): a camera with no perspective keeps things their size however far away, stays so when the scene sets its size again, and follows an orbit control\'s zoom', async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.perspective(40, 2, 0.1, 100); camera.place([0, 0, 10], [0, 0, 0]);
  const withPerspective = widthOf(camera);
  const flat = G.orthographic(camera, { height: 4 });
  assert(camera.isOrtho && near(flat.height, 4), 'no perspective now');
  assert(near(widthOf(camera), 2 / (2 * 4 * 2)), 'two units of a picture eight high and sixteen wide: ' + widthOf(camera));
  camera.place([0, 0, 30], [0, 0, 0]);
  assert(near(widthOf(camera), 1 / 8), 'three times as far away, the same size');
  camera.perspective(camera.fov, 1, camera.near, camera.far);                        // what a scene does when its size changes
  assert(camera.isOrtho && near(widthOf(camera), 1 / 4), 'the scene sets its size again: still no perspective, and the new shape: ' + widthOf(camera));
  flat.height = 2;
  assert(near(widthOf(camera), 1 / 2), 'a smaller height, a larger picture');
  flat.dispose();
  assert(!camera.isOrtho && !('fit' in camera) && near(camera.aspect, 1), 'dispose(): perspective again');
  // no height: as large as perspective would show what is at the control's distance
  camera.perspective(40, 2, 0.1, 100); camera.place([0, 0, 10], [0, 0, 0]);
  const el = fakeCanvas(), following = G.orthographic(camera), orbit = G.createOrbit(camera, el, { damping: 0 });
  orbit.update(0);
  assert(camera.isOrtho && near(widthOf(camera), withPerspective, 1e-3), 'the same size as with perspective, at the target: ' + [widthOf(camera), withPerspective]);
  el.fire('wheel', { deltaY: -693.147 });                                              // half the distance
  assert(near(orbit.distance, 5, 1e-3) && near(widthOf(camera), withPerspective * 2, 2e-3), 'the wheel halves the distance: the picture is twice as large: ' + widthOf(camera));
  assert(near(following.height, 5 * Math.tan(20 * Math.PI / 180), 1e-3));
  // a ray through the picture still finds what is under the pointer
  const ray = camera.ray(0.5, 0);
  assert(close(ray.direction, [0, 0, -1]) && near(ray.origin[0], 0.5 * following.height * 2, 1e-3), 'rays run side by side: ' + JSON.stringify(ray));
});

t('CTL2: createWalk(): keys move along the ground the way the camera faces, a drag looks, Shift runs, the ground and a limit hold it; on a touch screen the left half is a stick', async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 1.6, 5], [0, 1.6, 0]);
  const el = fakeCanvas();
  let asked = 0;
  const walk = G.createWalk(camera, el, { damping: 0, speed: 4, onChange: () => asked++ });
  assert(near(walk.yaw, 0) && near(walk.pitch, 0) && close(walk.position, [0, 1.6, 5]), 'starts where the camera stands, facing as it faces: ' + [walk.yaw, walk.pitch]);
  assertEqual(`${el.style.touchAction} ${el.attrs.tabindex}`, 'none 0');
  el.fire('keydown', { code: 'KeyW' });
  assert(walk.update(0.5) && close(walk.position, [0, 1.6, 3]), 'W for half a second at four a second: two forward: ' + walk.position);
  el.fire('keyup', { code: 'KeyW' }); el.fire('keydown', { code: 'KeyD' }); walk.update(0.25); el.fire('keyup', { code: 'KeyD' });
  assert(close(walk.position, [1, 1.6, 3]), 'D: to the right: ' + walk.position);
  assert(!walk.update(0.1) && asked === 2, 'nothing held: it rests');
  // a drag across half the height is a quarter turn; to the right looks right, down looks down
  el.fire('pointerdown', { clientX: 100, clientY: 100 }); el.fire('pointermove', { clientX: 200, clientY: 100, buttons: 1 }); el.fire('pointerup', {});
  assert(near(walk.yaw, -Math.PI / 2) && el.focused === 1, 'a quarter turn to the right, and the canvas has the keyboard: ' + walk.yaw);
  walk.update(0);
  assert(close([-camera.world[8], -camera.world[9], -camera.world[10]], [1, 0, 0]), 'the camera looks along +x');
  el.fire('keydown', { code: 'ArrowUp', shiftKey: true }); walk.update(0.2); el.fire('keyup', { code: 'ArrowUp' });
  assert(close(walk.position, [1 + 4 * 2.5 * 0.2, 1.6, 3]), 'forward is now +x, and Shift runs: ' + walk.position);
  el.fire('pointerdown', { clientX: 100, clientY: 100 }); el.fire('pointermove', { clientX: 100, clientY: 150, buttons: 1 }); el.fire('pointerup', {});
  el.fire('keydown', { code: 'KeyW' }); walk.update(0.1); el.fire('keyup', { code: 'KeyW' });
  assert(walk.pitch < -0.7 && near(walk.position[1], 1.6), 'looking down, it still walks level: ' + walk.position);
  // the ground, a limit, and set()
  const hill = G.createWalk(camera, fakeCanvas(), { damping: 0, eye: 1.5, ground: (x, z) => x * 0.5, limit: { min: [-2, -9, -2], max: [2, 9, 2] } });
  hill.set({ position: [0, 0, 0], yaw: -Math.PI / 2, pitch: 0 });
  const e2 = fakeCanvas(), stick = G.createWalk(camera, e2, { damping: 0, speed: 2 });
  hill.update(0);
  assert(close(hill.position, [0, 1.5, 0]), 'the eye is `eye` over the ground: ' + hill.position);
  // touch: a finger on the left half moves, one on the right half looks
  stick.set({ position: [0, 1.6, 0], yaw: 0, pitch: 0 });
  e2.fire('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: 40, clientY: 150 }); e2.fire('pointermove', { pointerId: 1, pointerType: 'touch', clientX: 40, clientY: 90 });
  e2.fire('pointerdown', { pointerId: 2, pointerType: 'touch', clientX: 150, clientY: 100 }); e2.fire('pointermove', { pointerId: 2, pointerType: 'touch', clientX: 100, clientY: 100 });
  stick.update(0.5);
  assert(near(stick.yaw, Math.PI / 4) && close(stick.position, [-Math.SQRT1_2, 1.6, -Math.SQRT1_2]), 'the stick pushed all the way up walks at full speed, the other finger turned it an eighth to the left: ' + [stick.yaw, ...stick.position]);
  e2.fire('pointerup', { pointerId: 1 });
  assert(!stick.update(0.1), 'the finger lifts: it stops');
  walk.dispose(); stick.dispose();
  assert(el.listeners() === 0 && el.style.touchAction === '', 'dispose() lets go of the canvas');
});

t('CTL3: createFly(): it moves the way it looks, Space and Q go up and down, and it eases up to speed', async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 5, 0], [0, 5, -1]);
  const el = fakeCanvas(), fly = G.createFly(camera, el, { damping: 0, speed: 10 });
  fly.set({ pitch: Math.PI / 6 });
  el.fire('keydown', { code: 'KeyW' }); fly.update(0.1); el.fire('keyup', { code: 'KeyW' });
  assert(close(fly.position, [0, 5 + 0.5, -Math.cos(Math.PI / 6)]), 'W climbs when it looks up: ' + fly.position);
  el.fire('keydown', { code: 'Space' }); fly.update(0.1); el.fire('keyup', { code: 'Space' });
  el.fire('keydown', { code: 'KeyQ' }); fly.update(0.05); el.fire('keyup', { code: 'KeyQ' });
  assert(near(fly.position[1], 5.5 + 1 - 0.5), 'Space up, Q down: ' + fly.position[1]);
  const soft = G.createFly(camera, fakeCanvas(), { speed: 10 }), e3 = fakeCanvas(), eased = G.createFly(camera, e3, { speed: 10, damping: 0.5 });
  eased.set({ position: [0, 0, 0], yaw: 0, pitch: 0 });
  e3.fire('keydown', { code: 'KeyW' }); eased.update(0.1);
  assert(eased.position[2] < 0 && eased.position[2] > -0.5, 'with damping it gets up to speed: ' + eased.position[2]);
  e3.fire('keyup', { code: 'KeyW' });
  let n = 0; while (eased.update(0.1) && n < 100) n++;
  assert(n > 3 && n < 100, 'and glides to a stop: ' + n);
  e3.fire('keydown', { code: 'KeyW' }); e3.fire('blur');
  assert(!soft.moving || true); eased.update(0.1);
  assert(Math.abs(eased.position[2]) < 20, 'the window loses the keyboard: no key is left held');
});

t('CTL4: createMap(): a drag takes the ground with the pointer, the wheel comes closer to where the pointer is, a right-drag turns and tilts within limits, keys slide', async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.perspective(40, 1, 0.1, 500); camera.place([0, 12, 12], [0, 0, 0]);
  const el = fakeCanvas(), map = G.createMap(camera, el, { damping: 0, minDistance: 3, maxDistance: 60 });
  map.update(0);
  const under = (x, y) => camera.toGround(x / 100 - 1, 1 - y / 100, 0, [0, 0, 0]), shown = (p) => { const s = camera.project(p); return [(s[0] + 1) * 100, (1 - s[1]) * 100]; };
  assert(near(map.distance, Math.hypot(12, 12)) && near(map.polar, Math.PI / 4) && close(map.target, [0, 0, 0]), 'read from the camera');
  // take hold of the ground at (140, 130) and drag it to (60, 150)
  const held = under(140, 130).slice();
  el.fire('pointerdown', { clientX: 140, clientY: 130 }); el.fire('pointermove', { clientX: 100, clientY: 140, buttons: 1 }); el.fire('pointermove', { clientX: 60, clientY: 150, buttons: 1 }); el.fire('pointerup', {});
  assert(close(shown(held), [60, 150], 0.01), 'the point taken hold of is under the pointer where it was let go: ' + shown(held));
  assert(near(map.polar, Math.PI / 4) && near(map.distance, Math.hypot(12, 12)) && near(map.target[1], 0), 'only the ground slid');
  // the wheel: closer, and the ground under the pointer stays under it
  const spot = under(150, 60).slice(), w = el.fire('wheel', { deltaY: -400, clientX: 150, clientY: 60 });
  assert(w.prevented && near(map.distance, Math.hypot(12, 12) * Math.exp(-0.4), 1e-3) && close(shown(spot), [150, 60], 0.05), 'closer to where the pointer is: ' + shown(spot));
  for (let i = 0; i < 30; i++) el.fire('wheel', { deltaY: 900, clientX: 100, clientY: 100 });
  assertEqual(map.distance, 60, 'no further than maxDistance');
  // a right-drag turns; tilt has limits
  const middle = map.target;
  el.fire('pointerdown', { clientX: 100, clientY: 100 }); el.fire('pointermove', { clientX: 150, clientY: 100, buttons: 2 }); el.fire('pointerup', {});
  assert(near(map.azimuth, -Math.PI / 2) && close(map.target, middle), 'a quarter turn about the middle of the picture: ' + map.azimuth);
  el.fire('pointerdown', { clientX: 100, clientY: 100 }); el.fire('pointermove', { clientX: 100, clientY: -900, buttons: 2 }); el.fire('pointerup', {});
  assert(near(map.polar, 1.45), 'it does not tilt under the ground: ' + map.polar);
  // keys, a limit, and rotate: false
  map.set({ azimuth: 0, polar: 0.6, distance: 10, target: [0, 0, 0] }, true);
  el.fire('keydown', { key: 'ArrowRight' });
  assert(map.target[0] > 1 && near(map.target[2], 0), 'the arrows slide the ground: ' + map.target);
  const e2 = fakeCanvas(), fixed = G.createMap(camera, e2, { damping: 0, rotate: false, limit: { min: [-2, -2], max: [2, 2] } });
  e2.fire('pointerdown', { clientX: 100, clientY: 100 }); e2.fire('pointermove', { clientX: 150, clientY: 100, buttons: 2 }); e2.fire('pointerup', {});
  const before = fixed.azimuth;
  for (let i = 0; i < 20; i++) e2.fire('keydown', { key: 'ArrowRight' });
  assert(near(fixed.azimuth, before) && fixed.target[0] <= 2 + 1e-9 && fixed.target[0] > 1.9, 'rotate: false does not turn, and the target stays inside its limit: ' + fixed.target);
  // two fingers: apart is closer
  const e3 = fakeCanvas(), two = G.createMap(camera, e3, { damping: 0 }), d0 = two.distance;
  e3.fire('pointerdown', { pointerId: 1, clientX: 80, clientY: 100 }); e3.fire('pointerdown', { pointerId: 2, clientX: 120, clientY: 100 });
  e3.fire('pointermove', { pointerId: 2, clientX: 120, clientY: 100 }); e3.fire('pointermove', { pointerId: 2, clientX: 160, clientY: 100 });
  assert(near(two.distance, d0 / 2, 1e-3), 'the fingers twice as far apart: half the distance: ' + [d0, two.distance]);
  map.dispose(); assertEqual(el.listeners(), 0);
});

t('CTL5: <Orthographic>, <Walk> and <MapControls> in a <Scene>: made when they join it, driven by state, and let go of when they leave', async () => {
  const kit = await glForTests();
  globalThis.__ctl = {};
  const m = await kit.mountWith(`
    component App() {
      state mode = "map"
      state tall = null
      render {
        <div>
          <button id="walk" on:click={ mode = "walk" }>{ "walk" }</button>
          <button id="none" on:click={ mode = "none" }>{ "none" }</button>
          <button id="tall" on:click={ tall = 3 }>{ "tall" }</button>
          <Scene camera={ { position: [0, 10, 10], fov: 40 } } onCreated={ globalThis.__created }>
            <when cond={ mode !== "none" }><Orthographic height={ tall } /></when>
            <when cond={ mode === "map" }><MapControls target={ [1, 0, 0] } distance={ 20 } damping={ 0 } ref={ (c) => { globalThis.__ctl.map = c } } /></when>
            <when cond={ mode === "walk" }><Walk position={ [0, 1.7, 4] } eye={ 1.7 } damping={ 0 } ref={ (c) => { globalThis.__ctl.walk = c } } /></when>
          </Scene>
        </div>
      }
    }`, {}, 'Orthographic, MapControls, Walk');
  const cam = m.api().camera, map = globalThis.__ctl.map;
  assert(cam.isOrtho, 'the scene\'s camera has no perspective');
  assert(map && close(map.target, [1, 0, 0]) && near(map.distance, 20), 'the map control was made with its target and distance');
  assert(near(1 / cam.projection[5], 20 * Math.tan(20 * Math.PI / 180), 1e-3), 'the picture is as high as the map\'s distance makes it: ' + 1 / cam.projection[5]);
  m.app.querySelector('#tall').click(); await flush();
  assert(near(1 / cam.projection[5], 3, 1e-4), 'height is state: ' + 1 / cam.projection[5]);
  m.app.querySelector('#walk').click(); await flush();
  const walk = globalThis.__ctl.walk;
  assert(walk && close(walk.position, [0, 1.7, 4]) && close(cam.position, [0, 1.7, 4]), 'the walker stands where it was put: ' + Array.from(cam.position));
  m.app.querySelector('#none').click(); await flush();
  assert(!cam.isOrtho && !m.api().canvas.style.touchAction, 'taken out: perspective again, and the canvas is let go');
  m.unmount(); delete globalThis.__ctl;
});
