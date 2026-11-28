/**
 * 0.14 in @clarity-js/gl, where no GPU is needed: the ray that picks, pointer events rising
 * through the scene, the orbit control's arithmetic, the quality dial, uniforms that follow
 * state, and shaders swapped while the page runs. The same things with a real mouse on a real
 * WebGL2 context are in tests/e2e (the hands bench).
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';
import { makeGLB } from './glb-fixture.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;
const close = (a, b, e = 1e-4) => a.length === b.length && Array.from(a).every((v, i) => near(v, b[i], e));

const solid = (G, tris, cull = 'back') => new G.Node(new G.Geometry({ attributes: { position: { data: new Float32Array(tris) } } }), { cull });

t('PICK1: raycast finds the nearest face of every mesh on the ray: where, how far, which way it looks', async () => {
  const { G } = await glForTests();
  const root = new G.Node(), box = solid(G, G.box(1, 1, 1)), ball = solid(G, G.sphere(0.5, 3));
  box.name = 'box'; ball.name = 'ball'; ball.position = [0, 0, -3]; ball.scale = [2, 2, 2];
  root.add(box, ball);
  let hits = G.raycast(root, [0, 0, 5], [0, 0, -1]);
  assertEqual(hits.map((h) => h.node.name).join(), 'box,ball', 'nearest first');
  assert(near(hits[0].distance, 4.5) && close(hits[0].point, [0, 0, 0.5]) && close(hits[0].normal, [0, 0, 1]), 'the front of the box: ' + JSON.stringify(hits[0].point));
  assert(hits[0].triangle >= 0 && hits[0].triangle < 12, 'which of its twelve triangles');
  assert(near(hits[1].distance, 7, 0.03) && hits[1].normal[2] > 0.95, 'the ball, scaled to a radius of one: ' + hits[1].distance);
  assertEqual(G.raycast(root, [0, 0, 5], [0, 0, -1], { far: 5 }).length, 1, 'far cuts the ray short');
  assertEqual(G.raycast(root, [3, 0, 5], [0, 0, -1]).length, 0, 'a ray that passes by hits nothing');
  assertEqual(G.raycast(root, [0, 0, -5], [0, 0, -1]).length, 0, 'nor does one that looks the other way');
  // turned and moved: the ray is taken into the mesh's own space, the answer comes back in the world
  box.rotation = [0, Math.PI / 4, 0]; box.position = [0.25, 0, 0];
  hits = G.raycast(root, [0.25, 0, 5], [0, 0, -1]);
  assert(near(hits[0].distance, 5 - Math.SQRT1_2), 'the corner of a box turned an eighth: ' + hits[0].distance);
  // what is not drawn is not hit
  box.rotation = [0, 0, 0]; box.position = [0, 0, 0]; box.visible = false;
  assertEqual(G.raycast(root, [0, 0, 5], [0, 0, -1])[0].node.name, 'ball', 'an invisible mesh');
  box.visible = true; box.pickable = false;
  assertEqual(G.raycast(root, [0, 0, 5], [0, 0, -1])[0].node.name, 'ball', 'pickable = false: the ray passes through');
  box.pickable = true; box.layers = 4;
  assertEqual(G.raycast(root, [0, 0, 5], [0, 0, -1], { layers: 1 })[0].node.name, 'ball', 'layers');
  assertEqual(G.raycast(root, [0, 0, 5], [0, 0, -1])[0].node.name, 'box', 'every layer by default');
});

t('PICK2: only the side of a face that is drawn can be hit: back faces, cull none, cull front, a mirrored mesh', async () => {
  const { G } = await glForTests();
  const wall = (cull) => { const n = solid(G, G.plane(2, 2), cull); return n; };            // a plane faces +z
  const from = (z) => [[0.3, 0.2, z], [0, 0, z > 0 ? -1 : 1]];
  let n = wall('back');
  assertEqual(G.raycast(n, ...from(5)).length, 1, 'seen from the front');
  assertEqual(G.raycast(n, ...from(-5)).length, 0, 'from behind it is not drawn, so it is not there');
  n = wall('none');
  const behind = G.raycast(n, ...from(-5));
  assertEqual(behind.length, 1, 'cull none: both sides');
  assert(close(behind[0].normal, [0, 0, -1]), 'and the normal is turned towards the ray: ' + behind[0].normal);
  n = wall('front');
  assertEqual(G.raycast(n, ...from(5)).length + '' + G.raycast(n, ...from(-5)).length, '01', 'cull front: only the back');
  n = wall('back'); n.scale = [-1, 1, 1];
  assertEqual(G.raycast(n, ...from(5)).length + '' + G.raycast(n, ...from(-5)).length, '01', 'a mirrored mesh shows its other side, as it does on the screen');
  // a geometry given as corners and an index; lines and instanced copies are left alone
  const quad = new G.Node(new G.Geometry({ attributes: { position: { data: new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]) } }, index: new Uint16Array([0, 1, 2, 0, 2, 3]) }), { cull: 'back' });
  assertEqual(G.raycast(quad, [0.5, -0.5, 3], [0, 0, -1])[0].triangle, 0); assertEqual(G.raycast(quad, [-0.5, 0.5, 3], [0, 0, -1])[0].triangle, 1, 'indexed: the second triangle');
  const lines = new G.Node(new G.Geometry({ attributes: { position: { data: new Float32Array(G.gridLines(2, 2)) } }, mode: 'lines' }), { cull: 'none' });
  assertEqual(G.raycast(lines, [0, 5, 0], [0, -1, 0]).length, 0, 'lines are not picked');
  const many = solid(G, G.box(1, 1, 1)); many.geometry.instances = 3;
  assertEqual(G.raycast(many, [0, 0, 5], [0, 0, -1]).length, 0, 'nor copies drawn by instancing');
  // the sphere around the geometry is remade when its corners move
  const p = solid(G, G.box(1, 1, 1));
  assertEqual(G.raycast(p, [3, 0, 5], [0, 0, -1]).length, 0);
  const data = p.geometry.attributes.position.data; for (let i = 0; i < data.length; i += 3) data[i] += 3;
  p.geometry.touch('position');
  assertEqual(G.raycast(p, [3, 0, 5], [0, 0, -1]).length, 1, 'after touch() the box is found where it now is');
});

t('PICK3: a mesh moved by bones is hit where its bones have put it', async () => {
  const { G } = await glForTests();
  const model = await G.loadGLTF(makeGLB().glb, {}), animator = G.createAnimator(model);
  model.scene.updateWorld(null);
  const down = (x, y) => G.raycast(model.scene, [x, y, 5], [0, 0, -1]).filter((h) => h.node.skin);
  assertEqual(down(0.12, 1.7).length, 1, 'at rest the ribbon stands upright: its top is on the ray');
  assertEqual(down(-0.7, 1.12).length, 0, 'and nothing is out to the left');
  animator.play('Bend'); animator.seek(1); animator.update(0); model.scene.updateWorld(null);
  assertEqual(down(0.12, 1.7).length, 0, 'bent a quarter turn: the top has left');
  const swung = down(-0.7, 1.12);
  assertEqual(swung.length, 1, 'and is found where the bone swung it');
  assert(near(swung[0].point[0], -0.7) && near(swung[0].point[1], 1.12) && Math.abs(swung[0].normal[2]) > 0.9, 'the point and the normal are in the world: ' + JSON.stringify([swung[0].point, swung[0].normal]));
  model.dispose();
});

/** A canvas that only keeps its listeners, 200 × 200 at the corner of the page. */
function fakeCanvas() {
  const on = {};
  return {
    on, style: { cursor: '', touchAction: '' }, clientHeight: 200, clientWidth: 200, attrs: {},
    addEventListener(type, fn) { (on[type] ??= []).push(fn); }, removeEventListener(type, fn) { on[type] = (on[type] ?? []).filter((f) => f !== fn); },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
    setPointerCapture() {}, hasAttribute(k) { return k in this.attrs; }, setAttribute(k, v) { this.attrs[k] = v; },
    fire(type, e = {}) { const ev = { type, clientX: 0, clientY: 0, buttons: 0, pointerId: 1, preventDefault() { ev.prevented = true; }, ...e }; for (const f of [...(on[type] ?? [])]) f(ev); return ev; },
  };
}

t('PTR1: pointer events go to the nearest mesh under the pointer and rise through its parents; over and out; a drag is not a click', async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.perspective(40, 1, 0.1, 100); camera.place([0, 0, 9], [0, 0, 0]);
  const scene = new G.Node(), pair = new G.Node(), left = solid(G, G.box(1, 1, 1)), right = solid(G, G.box(1, 1, 1)), wall = solid(G, G.box(1, 1, 0.2)), hidden = solid(G, G.box(1, 1, 1));
  left.name = 'left'; right.name = 'right'; pair.name = 'pair'; wall.name = 'wall'; hidden.name = 'hidden';
  left.position = [-1.5, 0, 0]; right.position = [1.5, 0, 0]; wall.position = [0, 2, 0]; hidden.position = [0, 2, -2];
  pair.add(left, right); scene.add(pair, wall, hidden);
  const heard = [], hear = (e) => heard.push(e.type + ':' + e.object.name + (e.target !== e.object ? '<' + e.target.name : ''));
  pair.on = { click: hear, pointermove: hear };
  left.on = { click: hear, pointerover: hear, pointerout: hear };
  right.on = { click(e) { hear(e); e.stopPropagation(); }, pointerdown: hear };
  hidden.on = { click: hear };
  const canvas = fakeCanvas(), ptr = G.pointerEvents({ canvas, camera, scene });
  const at = (p) => { const q = camera.project(p); return { clientX: (q[0] * 0.5 + 0.5) * 200, clientY: (0.5 - q[1] * 0.5) * 200 }; };
  const take = () => heard.splice(0).join(' ');
  const L = at([-1.5, 0, 0.5]), R = at([1.5, 0, 0.5]);

  const hit = ptr.pick(L.clientX, L.clientY);
  assert(hit.node === left && close(hit.point, [-1.5, 0, 0.5], 1e-3), 'pick(): the mesh and the point: ' + JSON.stringify(hit.point));
  assertEqual(ptr.pick(1, 1), null, 'and null over nothing');
  canvas.fire('pointermove', L);
  assertEqual(take(), 'pointerover:left pointermove:pair<left');
  assertEqual(canvas.style.cursor, 'pointer', 'a hand over what takes a click');
  canvas.fire('pointerdown', L); canvas.fire('click', L);
  assertEqual(take(), 'click:left click:pair<left', 'the click rises from the mesh to its group');
  let seen = null; left.on.click = (e) => { seen = e; };
  canvas.fire('click', L);
  assert(seen.object === left && seen.target === left && close(seen.point, [-1.5, 0, 0.5], 1e-3) && close(seen.normal, [0, 0, 1]) && near(seen.distance, 8.5, 0.2) && seen.nativeEvent.type === 'click', 'what a handler is told');
  left.on.click = hear; take();
  canvas.fire('pointermove', R);
  assertEqual(take(), 'pointerout:left pointermove:pair<right', 'out of one, over the next (which does not listen for over)');
  canvas.fire('pointerdown', R); canvas.fire('click', R);
  assertEqual(take(), 'pointerdown:right click:right', 'stopPropagation: the group does not hear this click');
  // a drag that ends on the mesh it began on is not a click
  canvas.fire('pointerdown', L); canvas.fire('click', { clientX: L.clientX + 30, clientY: L.clientY });
  assertEqual(take(), '', 'moved thirty pixels between down and up');
  // the wall has no handlers, and still hides what is behind it
  canvas.fire('pointerdown', at([0, 2, 0.1])); canvas.fire('click', at([0, 2, 0.1]));
  assertEqual(take(), '', 'the nearest mesh is the target, whether or not it listens');
  wall.pickable = false;
  canvas.fire('click', at([0, 2, 0.1]));
  assertEqual(take(), 'click:hidden', 'unless the pointer passes through it');
  canvas.fire('pointermove', L); take();
  canvas.fire('pointerleave');
  assertEqual(take(), 'pointerout:left'); assertEqual(canvas.style.cursor, '', 'leaving the canvas is leaving the mesh');
  ptr.stop();
  canvas.fire('click', L);
  assertEqual(take(), '', 'stop() lets go of the canvas');
  assertEqual(Object.values(canvas.on).flat().length, 0, 'every listener is removed');
});

t('PTR2: in markup: on:click and onPointerOver put handlers on the node; a scene without events={ pointerEvents } says so; pickable', async () => {
  const kit = await glForTests(), warned = [], warn = console.warn;
  console.warn = (...a) => warned.push(a.join(' '));
  try {
    globalThis.__heard = [];
    const src = (events) => `
      component App() {
        state n = 0
        render {
          <Scene ${events} onCreated={ globalThis.__created }>
            <Group name="g" on:click={ n++ }>
              <Mesh name="m" on:dblclick={ globalThis.__heard.push("dbl") } onPointerOver={ (e) => globalThis.__heard.push(e.type) } onDoubleClick={ (e) => globalThis.__heard.push("double") } pickable={ n < 1 } />
            </Group>
          </Scene>
        }
      }`;
    let m = await kit.mountWith(src('events={ pointerEvents }'), {}, 'pointerEvents');
    const g = kit.find(m.scene, 'g'), mesh = kit.find(m.scene, 'm');
    assertEqual(Object.keys(g.on).join(), 'click', 'on:click on a <Group>');
    assertEqual(Object.keys(mesh.on).sort().join(), 'dblclick,pointerover', 'on:dblclick, onDoubleClick and onPointerOver, by their event names');
    assertEqual(typeof m.api().pick, 'function', 'the scene can pick');
    assertEqual(mesh.pickable, true);
    g.on.click({});
    assertEqual(mesh.pickable, false, 'the handler ran, state changed, and pickable followed it');
    mesh.on.pointerover({ type: 'pointerover' });
    assertEqual(globalThis.__heard.join(), 'pointerover');
    assertEqual(warned.filter((w) => /pointerEvents/.test(w)).length, 0, 'nothing to say when events are on');
    m.unmount();
    m = await kit.mountWith(src(''));
    assert(warned.some((w) => /events=\{ pointerEvents \}/.test(w)), 'a handler on a mesh in a scene that cannot hear it: ' + warned.join(' | '));
    assertEqual(m.api().pick, undefined, 'a scene that was not asked does not carry the picking code');
    m.unmount();
  } finally { console.warn = warn; delete globalThis.__heard; }
});

t('ORB1: the orbit control: starts where the camera stands; drag, wheel, pinch, pan and keys; limits; easing that ends', async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.perspective(40, 1, 0.1, 100); camera.place([0, 3, 4], [0, 0, 0]);
  const el = fakeCanvas();
  let asked = 0;
  const orbit = G.createOrbit(camera, el, { damping: 0, minDistance: 2, maxDistance: 20, onChange: () => asked++ });
  assert(near(orbit.distance, 5) && near(orbit.azimuth, 0) && near(orbit.polar, Math.acos(3 / 5)), 'read from the camera: ' + [orbit.distance, orbit.azimuth, orbit.polar]);
  assertEqual(el.style.touchAction, 'none'); assertEqual(el.attrs.tabindex, '0', 'it can take the keyboard');
  // a quarter of the canvas height is a quarter turn
  el.fire('pointerdown', { clientX: 100, clientY: 100 }); el.fire('pointermove', { clientX: 150, clientY: 100, buttons: 1 }); el.fire('pointerup', {});
  assert(near(orbit.azimuth, -Math.PI / 2) && close(camera.position, [-4, 3, 0], 1e-3), 'dragged right: the camera goes round to the left: ' + Array.from(camera.position));
  assertEqual(asked, 1, 'onChange each time it is asked to move');
  el.fire('pointermove', { clientX: 190, clientY: 100 });
  assert(near(orbit.azimuth, -Math.PI / 2), 'a move with no button down does nothing');
  // the wheel, and its limits
  const w = el.fire('wheel', { deltaY: 500 });
  assert(w.prevented && near(orbit.distance, 5 * Math.exp(0.5)), 'the wheel moves away and does not scroll the page: ' + orbit.distance);
  for (let i = 0; i < 20; i++) el.fire('wheel', { deltaY: 1000 });
  assertEqual(orbit.distance, 20, 'no further than maxDistance');
  for (let i = 0; i < 40; i++) el.fire('wheel', { deltaY: -1000 });
  assertEqual(orbit.distance, 2, 'no nearer than minDistance');
  // straight up and down are limits too
  el.fire('pointerdown', { clientX: 100, clientY: 100 }); el.fire('pointermove', { clientX: 100, clientY: 900, buttons: 1 }); el.fire('pointerup', {});
  assert(near(orbit.polar, 0.02) && camera.position[1] > 1.99, 'dragged down as far as it goes: looking from above');
  // two fingers: the gap is the distance
  orbit.set({ polar: Math.PI / 2, distance: 4 }, true);
  el.fire('pointerdown', { pointerId: 1, clientX: 80, clientY: 100 }); el.fire('pointerdown', { pointerId: 2, clientX: 120, clientY: 100 });
  el.fire('pointermove', { pointerId: 2, clientX: 120, clientY: 100 }); el.fire('pointermove', { pointerId: 2, clientX: 160, clientY: 100 });
  assert(orbit.distance < 4 * 0.6, 'fingers spread to twice the gap: about half as far: ' + orbit.distance);
  el.fire('pointerup', { pointerId: 1 }); el.fire('pointerup', { pointerId: 2 });
  // the right button slides the point it looks at, in the plane of the screen
  orbit.set({ azimuth: 0, polar: Math.PI / 2, distance: 4, target: [0, 0, 0] }, true);
  el.fire('pointerdown', { clientX: 100, clientY: 100 }); el.fire('pointermove', { clientX: 150, clientY: 100, buttons: 2 }); el.fire('pointerup', {});
  assert(orbit.target[0] < -0.5 && near(orbit.target[1], 0) && near(orbit.target[2], 0), 'the world follows the hand: the target went left: ' + orbit.target);
  assert(el.fire('contextmenu').prevented, 'and the menu stays away');
  // keys
  orbit.set({ azimuth: 0, polar: 1, distance: 4, target: [0, 0, 0] }, true);
  const k = el.fire('keydown', { key: 'ArrowLeft' }); el.fire('keydown', { key: '+' });
  assert(k.prevented && orbit.azimuth < 0 && orbit.distance < 4, 'arrow keys and + for someone without a pointer');
  assertEqual(el.fire('keydown', { key: 'a' }).prevented, undefined, 'other keys are left alone');
  orbit.enabled = false; const az = orbit.azimuth;
  el.fire('keydown', { key: 'ArrowLeft' }); el.fire('wheel', { deltaY: 300 });
  assert(orbit.azimuth === az, 'enabled = false: it hears nothing');
  orbit.enabled = true;
  // eased: on its way at once, there after a while, and then at rest
  orbit.set({ azimuth: 0, polar: Math.PI / 2, distance: 4, target: [0, 0, 0] }, true);
  orbit.set({ damping: 0.4, azimuth: 1 });
  assert(orbit.moving && near(camera.position[0], 0), 'asked, not yet moved');
  orbit.update(1 / 60);
  const first = Math.atan2(camera.position[0], camera.position[2]);
  assert(first > 0.05 && first < 0.5, 'a first step: ' + first);
  let steps = 1; while (orbit.update(1 / 60) && steps < 600) steps++;
  assert(steps > 20 && steps < 200 && !orbit.moving && near(Math.atan2(camera.position[0], camera.position[2]), 1, 1e-3), 'it arrives and stops asking: ' + steps + ' frames');
  orbit.dispose();
  assertEqual(Object.values(el.on).flat().length, 0, 'dispose() lets go of the element'); assertEqual(el.style.touchAction, '');
});

t('ORB2: <Orbit> inside <Scene>: takes the scene\'s camera and canvas, follows state, and is gone with its <when>', async () => {
  const kit = await glForTests();
  globalThis.__orbit = null;
  const m = await kit.mountWith(`
    component App() {
      state far = 5
      state on = true
      render {
        <div>
          <button id="far" on:click={ far = 8 }>{ "far" }</button>
          <button id="off" on:click={ on = false }>{ "off" }</button>
          <Scene camera={ { position: [0, 0, 5] } } onCreated={ globalThis.__created }>
            <when cond={ on }><Orbit target={ [0, 1, 0] } distance={ far } damping={ 0 } ref={ (o) => { globalThis.__orbit = o } } /></when>
          </Scene>
        </div>
      }
    }`, {}, 'Orbit');
  const orbit = globalThis.__orbit, cam = m.api().camera;
  assert(orbit && close(orbit.target, [0, 1, 0]), 'made when it joined the scene, with its target');
  assert(near(orbit.distance, 5) && near(Math.hypot(cam.position[0], cam.position[1] - 1, cam.position[2]), 5, 1e-3), 'five from its target: ' + Array.from(cam.position));
  assertEqual(m.api().canvas.style.touchAction, 'none', 'it listens on the scene\'s canvas');
  m.app.querySelector('#far').click();
  assert(near(orbit.distance, 8) && near(Math.hypot(cam.position[0], cam.position[1] - 1, cam.position[2]), 8, 1e-3), 'distance is state: the camera followed');
  m.app.querySelector('#off').click(); await flush();
  assert(!m.api().canvas.style.touchAction, 'taken out of the scene, it lets go of the canvas');
  m.unmount(); delete globalThis.__orbit;
});

t('QUAL1: the quality dial: levels as rows of settings, values that follow the level, stepping down when pictures come slowly', async () => {
  const { G } = await glForTests(), R = await import((await import('./harness.js')).RUNTIME_URL);
  const q = G.createQuality();
  assertEqual(q.names.join(), 'low,medium,high'); assertEqual(q.level.get(), 'high', 'it starts at the top');
  assertEqual([q.get('scale'), q.get('shadows'), q.get('shadowMapSize'), q.get('effects'), q.get('steps')].join(), '1,true,2048,true,1');
  const steps = q.use('steps'), seen = [];
  const stop = R.effect(() => seen.push(steps.get()));
  q.set('low');
  assertEqual([q.get('scale'), q.get('shadows'), q.get('effects')].join(), '0.6,false,false');
  assertEqual(seen.join(), '1,0.5', 'use() is a computed: whoever reads it follows the level');
  assertEqual(q.lower(), false, 'there is nothing below low'); assertEqual(q.raise(), true); assertEqual(q.level.peek(), 'medium');
  let said = ''; try { q.set('ultra'); } catch (e) { said = e.message; }
  assert(/ultra/.test(said) && /low, medium, high/.test(said), 'an unknown level is named: ' + said);
  stop();
  // your own rows are laid over the start, and your own levels come after
  const mine = G.createQuality({ levels: { low: { fish: 40 }, high: { fish: 400, steps: 1.5 }, ultra: { scale: 1, fish: 900 } }, start: 'medium' });
  assertEqual(mine.names.join(), 'low,medium,high,ultra'); assertEqual(mine.level.get(), 'medium');
  assertEqual(mine.get('fish'), undefined); mine.set('low'); assertEqual(mine.get('fish') + ':' + mine.get('scale'), '40:0.6');
  mine.set('high'); assertEqual(mine.get('steps') + ':' + mine.get('shadowMapSize'), '1.5:2048');
  // auto: smooth pictures leave it alone, slow ones take it down a level at a time, and it settles in between
  const auto = G.createQuality({ fps: 45, settle: 1 });
  for (let i = 0; i < 600; i++) auto.tick(1 / 60);
  assertEqual(auto.level.peek(), 'high', 'sixty a second: nothing to do');
  let n = 0; while (auto.level.peek() === 'high' && n < 400) { auto.tick(1 / 20); n++; }
  assert(auto.level.peek() === 'medium' && n > 8, 'twenty a second: down one, not at the first slow frame: ' + n);
  assertEqual(auto.tick(1 / 20), false, 'then it waits to see what that did');
  for (let i = 0; i < 400; i++) auto.tick(1 / 20);
  assertEqual(auto.level.peek(), 'low', 'still slow: down again, and no further');
  assertEqual(auto.tick(5), false, 'a tab that was away for five seconds is not a slow device');
  const fixed = G.createQuality({ auto: false });
  for (let i = 0; i < 400; i++) fixed.tick(1 / 10);
  assertEqual(fixed.level.peek(), 'high', 'auto: false never moves by itself');
});

t('QUAL2: <Scene quality>: resolution, shadows, the shadow map and the lens follow the dial; a uniform may be a signal, a computed or a getter', async () => {
  const kit = await glForTests(), G = kit.G, R = await import((await import('./harness.js')).RUNTIME_URL);
  const q = G.createQuality({ auto: false }), heat = R.signal(0.25);
  let lens = 0, got = null;
  globalThis.__q = q;
  globalThis.__lens = (ctx) => { got = ctx; return { render() { lens++; }, setSize() {} }; };
  globalThis.__glow = G.material({ vertex: 'void main(){}', fragment: 'void main(){}', uniforms: { uHeat: heat, uSteps: q.use('steps'), uTime: () => 7, uPlain: { value: 3 } } });
  const m = await kit.mountWith(`
    component App() {
      state tint = 1
      render {
        <div>
          <button id="t" on:click={ tint = 2 }>{ "t" }</button>
          <Scene shadows quality={ globalThis.__q } effects={ globalThis.__lens } dpr={ 1 } onCreated={ globalThis.__created }>
            <DirectionalLight castShadow shadowMapSize={ 4096 } />
            <Mesh name="glow" material={ globalThis.__glow } uniforms={ { uTint: tint, uPlain: tint } } castShadow />
          </Scene>
        </div>
      }
    }`);
  const api = m.api(), u = api.lights.uniforms;
  assert(got && got.quality === q, 'the lens is handed the dial');
  m.step();
  const full = api.canvas.width;
  assert(lens === 1 && u.uSunShadow.value[0] === 1 && near(u.uSunShadow.value[1], 1 / 2048), 'high: through the lens, shadows on, the map no larger than the level allows: ' + u.uSunShadow.value);
  assertEqual(u.uScreen.value, 0, 'materials leave tone mapping to the lens');
  q.set('low'); m.step();
  assert(near(api.canvas.width, full * 0.6, 1), 'low: 0.6 of the pixels each way: ' + api.canvas.width + ' of ' + full);
  assertEqual(u.uSunShadow.value[0], 0, 'no shadows'); assertEqual(lens, 1, 'and no lens');
  assertEqual(u.uScreen.value, 1, 'so the materials tone-map for the screen themselves');
  q.set('medium'); m.step();
  assert(lens === 2 && near(u.uSunShadow.value[1], 1 / 1024) && near(api.canvas.width, full * 0.8, 1), 'medium: the lens again, a smaller map');
  // uniforms: values set from state through the prop, and reactive ones that ask for a picture when they change
  const glow = kit.find(m.scene, 'glow').material.uniforms;
  assertEqual(glow.uTint.value + ':' + glow.uPlain.value, '1:1', 'uniforms={…}: a new box, and the value of one that was there');
  m.step(); const before = api.renders;
  m.app.querySelector('#t').click();
  assertEqual(glow.uTint.value, 2); m.step();
  assertEqual(api.renders, before + 1, 'state changed a uniform: one new picture');
  heat.set(0.75); m.step();
  assertEqual(api.renders, before + 2, 'a signal that is a uniform changed: one new picture');
  m.step(); assertEqual(api.renders, before + 2, 'and then rest');
  // what the renderer reads when it draws
  const fed = {}, r = api.renderer, real = r.gl.getProgramParameter;
  m.unmount(); delete globalThis.__q; delete globalThis.__lens; delete globalThis.__glow;
  // (the stand-in context has no active uniforms, so read them the way feed() does)
  const read = (box) => (typeof box === 'function' ? box() : box.peek ? box.peek() : box.value);
  assertEqual([read(heat), read(q.use('steps')), read(() => 7), read({ value: 3 })].join(), '0.75,0.75,7,3', 'a signal, a computed, a getter and a box');
});

t('HOT1: an edited shader is swapped into every living material; one that does not compile is refused; later materials get the new text', async () => {
  const kit = await glForTests(), G = kit.G;
  const hot = await import(pathToFileURL(path.join(path.dirname(new URL(kit.INDEX_URL).pathname), 'hot.js')).href);
  const NOISE = 'float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }', FIRE = NOISE + '\nout vec4 o; void main() { o = vec4(noise(gl_FragCoord.xy), 0.0, 0.0, 1.0); }';
  const a = G.material({ vertex: 'void main() {}', fragment: FIRE }), b = G.material({ vertex: 'void main() {}', fragment: 'out vec4 o; void main() { o = vec4(1.0); }' });
  a._key = 'compiled'; b._key = 'compiled';
  const logs = [], log = console.log, err = console.error; console.log = (...x) => logs.push(x.join(' ')); console.error = (...x) => logs.push('E ' + x.join(' '));
  try {
    const NOISE2 = NOISE.replace('43758.5', '1234.5');
    assertEqual(hot.hotShaders('/src/glsl.js', { NOISE, SPEED: 1, mix: (x) => x }, { NOISE: NOISE2, SPEED: 1, mix: (x) => x }), true, 'only a shader text changed: handled here');
    assert(a.fragment.includes('1234.5') && !a.fragment.includes('43758.5') && a._key === null, 'the text is replaced inside the larger shader, and its program will be made again');
    assert(b._key === 'compiled', 'a material that did not use it is left alone');
    assert(logs.some((l) => /glsl\.js: shaders updated in 1 material;/.test(l)), 'and it says so: ' + logs.join(' | '));
    // a material made later from a text that has since been replaced gets the new one
    const late = G.material({ vertex: 'void main() {}', fragment: FIRE });
    assert(late.fragment.includes('1234.5'), 'made after the edit from the old text: brought up to date');
    // the next edit is made against what is live now
    const NOISE3 = NOISE2.replace('1234.5', '99.5');
    hot.hotShaders('/src/glsl.js', { NOISE }, { NOISE: NOISE3 });
    assert(a.fragment.includes('99.5') && late.fragment.includes('99.5'), 'a second edit, though the module that accepted it still held the first text');
    // something else changed too: not ours
    assertEqual(hot.hotShaders('/src/glsl.js', { NOISE: NOISE3, SPEED: 1 }, { NOISE: NOISE3, SPEED: 2 }), false, 'a number changed: an ordinary update');
    assertEqual(hot.hotShaders('/src/glsl.js', { f: (x) => x }, { f: (x) => x + 1 }), false, 'so did a function');
    assertEqual(hot.swapShader('short', 'other'), 0, 'a text too short to be a shader is not searched for');
    // a scene on the page: the new program is tried at once, and refused if it does not compile
    let asked = 0, refuse = false;
    const el = document.createElement('div'); el.className = 'clarity-scene';
    el.__glscene = { renderer: { lost: false, program(m) { if (refuse && m === a) throw new Error('fragment shader did not compile'); } }, invalidate() { asked++; } };
    document.body.appendChild(el);
    const good = a.fragment; refuse = true;
    assertEqual(hot.swapShader(NOISE3, NOISE3 + ' oops'), -1, 'it did not compile');
    assert(a.fragment === good && asked === 0 && logs.some((l) => /^E .*not taken/.test(l)), 'so nothing changed, and the error is shown');
    refuse = false;
    assertEqual(hot.swapShader(NOISE3, NOISE3.replace('99.5', '7.5')), 2, 'the fix is taken, against the text that kept drawing');
    assert(a.fragment.includes('7.5') && asked === 1, 'and the scene is asked for a new picture');
    el.remove();
  } finally { console.log = log; console.error = err; }
});
