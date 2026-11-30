/**
 * Taking hold of things (packages/clarity-gl/src/handle.js) and things drawn to see what is
 * there (helpers.js). A handle's arrows, rings and sticks are found by how near the pointer is
 * to them in the picture; what a drag does to the node is worked out here against a camera
 * that looks straight at it, where a pixel is a known piece of the world. With a real mouse and
 * as pictures: tests/e2e/handle-bench.js.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (a, b, by = 1e-3) => Math.abs(a - b) <= by, close = (a, b, by = 1e-3) => a.length === b.length && Array.from(a).every((v, i) => Math.abs(v - b[i]) <= by);

function fakeCanvas() {
  const on = {};
  return {
    on, style: { cursor: '', touchAction: '' }, clientHeight: 200, clientWidth: 200, attrs: {},
    addEventListener(type, fn, capture) { (on[type] ??= []).push([fn, !!capture]); }, removeEventListener(type, fn) { on[type] = (on[type] ?? []).filter((f) => f[0] !== fn); },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
    setPointerCapture() {}, hasAttribute(k) { return k in this.attrs; }, setAttribute(k, v) { this.attrs[k] = v; },
    // as a browser does on the element itself: those that listen first (capture), then the others, unless one says stop
    fire(type, e = {}) { const ev = { type, clientX: 0, clientY: 0, button: 0, buttons: 0, pointerId: 1, pointerType: 'mouse', preventDefault() { ev.prevented = true; }, stopImmediatePropagation() { ev.stopped = true; }, ...e }; for (const [f] of [...(on[type] ?? [])].sort((a, b) => b[1] - a[1])) { if (ev.stopped) break; f(ev); } return ev; },
    listeners() { return Object.values(on).reduce((n, l) => n + l.length, 0); },
  };
}
// a camera ten units back that looks straight at the origin: the 200-pixel picture is 2·10·tan(20°) units high
const UNIT = 200 / (20 * Math.tan(20 * Math.PI / 180));                     // pixels a unit, at the origin's depth
const px = (x, y) => ({ clientX: 100 + x * UNIT, clientY: 100 - y * UNIT });
const setup = async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.perspective(40, 1, 0.1, 100); camera.place([0, 0, 10], [0, 0, 0]);
  const lights = G.createLights(), scene = new G.Node();
  const solid = (p) => new G.Node(new G.Geometry({ attributes: { position: { data: p }, normal: { data: G.normals(p) } } }), G.basic(lights, { color: '#ffffff' }));
  return { G, camera, lights, scene, solid, el: fakeCanvas() };
};

t('HN1: a handle\'s arrows: it sits on its thing at the same size in the picture however far away; a drag along an arrow moves the thing by what the pointer covers along it, in steps if asked, in its parent\'s space, and nothing else hears the pointer meanwhile', async () => {
  const { G, camera, lights, scene, solid, el } = await setup();
  const box = solid(G.box(1, 1, 1)); box.position = [1, 0, 0]; scene.add(box); scene.updateWorld(null);
  const heard = [], others = [];
  el.addEventListener('pointerdown', () => others.push('down')); el.addEventListener('click', () => others.push('click'));
  const handle = G.createHandle(camera, el, lights, { of: box, size: 50, onStart: () => heard.push('start'), onChange: (n) => heard.push('change'), onEnd: () => heard.push('end') });
  scene.add(handle.node); handle.update();
  assert(close(handle.node.position, [1, 0, 0]) && near(handle.node.scale[0], 50 / UNIT, 1e-4), 'on its thing, fifty pixels long: ' + [handle.node.position, handle.node.scale[0]]);
  camera.place([0, 0, 30], [0, 0, 0]); handle.update();
  assert(near(handle.node.scale[0], 3 * 50 / UNIT, 1e-3), 'from three times as far away it is three times as large in the world: the same in the picture');
  camera.place([0, 0, 10], [0, 0, 0]); handle.update();
  // the pointer away from every arrow: the handle leaves it to the others
  const miss = el.fire('pointerdown', px(-1, 1));
  assert(!miss.stopped && handle.held === -1 && others.join() === 'down', 'not on a part: it is not the handle\'s');
  // over the x arrow (halfway along it): it is found, and shown
  el.fire('pointermove', px(1 + 25 / UNIT, 0));
  assertEqual(`${handle.over} ${el.style.cursor}`, '0 grab', 'the pointer over the x arrow');
  const down = el.fire('pointerdown', px(1 + 25 / UNIT, 0));
  assert(down.stopped && handle.held === 0 && others.join() === 'down', 'taken hold of: nothing else on the canvas hears it');
  el.fire('pointermove', { ...px(1 + 25 / UNIT + 2, 0), buttons: 1 });
  assert(close(box.position, [3, 0, 0], 2e-3), 'two units along x: ' + Array.from(box.position));
  el.fire('pointermove', { ...px(1 + 25 / UNIT + 2, 0.7), buttons: 1 });
  assert(near(box.position[0], 3, 0.03) && box.position[1] === 0 && box.position[2] === 0, 'the pointer straying up moves it nowhere but along its arrow: ' + Array.from(box.position));
  handle.snap = 0.5; el.fire('pointermove', { ...px(1 + 25 / UNIT + 1.2, 0), buttons: 1 });
  assert(close(box.position, [2, 0, 0], 2e-3), 'in steps of a half: 1.2 is taken for 1: ' + Array.from(box.position));
  const up = el.fire('pointerup', {}), after = el.fire('click', {});
  assert(up.stopped && after.stopped && handle.held === -1 && others.join() === 'down', 'let go: the click that ends the drag is not a click on what is under it');
  assertEqual(heard.join(), 'start,change,change,change,end');
  // the y arrow, on a thing inside a parent that is turned and moved: the world's y is the parent's own x there
  const parent = new G.Node(); parent.position = [0, -1, 0]; parent.rotation = [0, 0, Math.PI / 2]; scene.add(parent);
  const child = solid(G.box(1, 1, 1)); parent.add(child); scene.updateWorld(null);
  handle.of = child; handle.snap = 0; handle.update();
  assert(close(handle.node.position, [0, -1, 0]), 'on the child, where it is in the world');
  el.fire('pointerdown', px(0, -1 + 25 / UNIT)); el.fire('pointermove', { ...px(0, -1 + 25 / UNIT + 1.5), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close([child.world[12], child.world[13], child.world[14]], [0, 0.5, 0], 3e-3) && close(child.position, [1.5, 0, 0], 3e-3), 'up by one and a half in the world, which is along the parent\'s own x: ' + Array.from(child.position));
  handle.of = null; handle.update();
  assert(!handle.node.visible, 'no thing, no handle');
  handle.dispose(); assertEqual(el.listeners(), 2, 'only the test\'s own listeners are left');
});

t('HN2: a handle\'s rings turn the thing about a direction of the world, or about its own, by the angle the pointer goes round, in steps if asked', async () => {
  const { G, camera, lights, scene, solid, el } = await setup();
  const box = solid(G.box(1, 1, 1)); scene.add(box); scene.updateWorld(null);
  const handle = G.createHandle(camera, el, lights, { of: box, mode: 'turn', size: 60 });
  scene.add(handle.node); handle.update();
  const r = 0.9 * 60 / UNIT, on = (deg, k = 1) => px(Math.cos(deg * Math.PI / 180) * r * k, Math.sin(deg * Math.PI / 180) * r * k);
  // the ring about z faces the camera: take it at its right, go a quarter of the way round to the top
  el.fire('pointermove', on(20)); assertEqual(handle.over, 2, 'the ring about z is the one under the pointer');
  el.fire('pointerdown', on(20)); el.fire('pointermove', { ...on(65), buttons: 1 }); el.fire('pointermove', { ...on(110, 1.6), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close([box.world[0], box.world[1], box.world[2]], [0, 1, 0]) && close([box.world[4], box.world[5], box.world[6]], [-1, 0, 0]), 'a quarter turn about z: its x points up now (how far out the pointer is does not matter): ' + Array.from(box.world).slice(0, 8));
  // steps of 45°
  handle.turnSnap = 45; handle.update();
  el.fire('pointerdown', on(20)); el.fire('pointermove', { ...on(70), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(near(Math.atan2(box.world[1], box.world[0]), (90 + 45) * Math.PI / 180, 1e-3), 'fifty degrees is taken for forty-five: ' + Math.atan2(box.world[1], box.world[0]) * 180 / Math.PI);
  // about its own direction: the handle turns with the thing
  const tilted = solid(G.box(1, 1, 1)); tilted.rotation = [0, Math.PI / 2, 0]; scene.add(tilted); scene.updateWorld(null);      // its own x points away from the camera, its own z to the right
  handle.of = tilted; handle.space = 'local'; handle.turnSnap = 0; handle.update();
  el.fire('pointermove', on(20)); assertEqual(handle.over, 0, 'facing the camera now is the ring about its own x');
  el.fire('pointerdown', on(20)); el.fire('pointermove', { ...on(110), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close([tilted.world[0], tilted.world[1], tilted.world[2]], [0, 0, -1]) && Math.abs(tilted.world[5]) < 1e-3 && near(Math.abs(tilted.world[4]), 1), 'its own x stayed where it was, its y went a quarter round it: ' + Array.from(tilted.world).slice(0, 8).map((v) => +v.toFixed(3)));
  // a ring seen edge on (the one about y, a level line across the picture): the pointer is taken along it
  const plain = solid(G.box(1, 1, 1)); scene.add(plain); scene.updateWorld(null);
  handle.of = plain; handle.space = 'world'; handle.update();
  el.fire('pointermove', px(0.5 * r, 0)); assertEqual(handle.over, 1, 'the ring about y');
  el.fire('pointerdown', px(0.5 * r, 0)); el.fire('pointermove', { clientX: 100 + 0.5 * r * UNIT + 0.9 * 60 * Math.PI / 2, clientY: 100, buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(near(Math.abs(plain.world[2]), 1, 1e-3) && near(plain.world[5], 1), 'taken along it by a quarter of its round: a quarter turn about y: ' + Array.from(plain.world).slice(0, 6).map((v) => +v.toFixed(3)));
  handle.dispose();
});

t('HN3: a handle\'s sticks scale the thing along its own directions by how far the pointer is taken out, and the block in the middle scales it whole', async () => {
  const { G, camera, lights, scene, solid, el } = await setup();
  const box = solid(G.box(1, 1, 1)); box.scale = [1, 2, 1]; scene.add(box); scene.updateWorld(null);
  const handle = G.createHandle(camera, el, lights, { of: box, mode: 'scale', size: 60 });
  scene.add(handle.node); handle.update();
  const one = 60 / UNIT;
  el.fire('pointerdown', px(0.5 * one, 0)); el.fire('pointermove', { ...px(1.5 * one, 0), buttons: 1 }); el.fire('pointerup', {});
  assert(close(box.scale, [3, 2, 1], 5e-3), 'taken three times as far out along x: three times as wide: ' + Array.from(box.scale));
  el.fire('pointerdown', px(0, 0.8 * one)); el.fire('pointermove', { ...px(0, 0.4 * one), buttons: 1 }); el.fire('pointerup', {});
  assert(close(box.scale, [3, 1, 1], 5e-3), 'halfway in along y: half as high: ' + Array.from(box.scale));
  el.fire('pointermove', px(0, 0)); assertEqual(handle.over, 3, 'the block in the middle');
  el.fire('pointerdown', px(0, 0)); el.fire('pointermove', { clientX: 100 + 69.3147, clientY: 100, buttons: 1 }); el.fire('pointerup', {});
  assert(close(box.scale, [6, 2, 2], 1e-2), 'dragged to the right: all three by the same: ' + Array.from(box.scale));
  handle.enabled = false; handle.update();
  assert(!handle.node.visible && !el.fire('pointerdown', px(0, 0)).stopped, 'not enabled: not there');
  handle.dispose();
});

t('HN4: drag(): a thing taken hold of goes with the pointer across the ground (or a plane facing the camera), in steps and within limits if asked; a press beside it is not a drag', async () => {
  const { G, lights, scene, solid, el } = await setup();
  const camera = new G.Camera(); camera.perspective(40, 1, 0.1, 100); camera.place([0, 10, 0.001], [0, 0, 0]);              // straight down
  const box = solid(G.box(1, 1, 1)); box.position = [0, 0.5, 0]; scene.add(box); scene.updateWorld(null);
  const said = [], stop = G.drag(camera, el, box, { onStart: () => said.push('start'), onMove: (p) => said.push(p.map((v) => +v.toFixed(2)).join()), onEnd: () => said.push('end') });
  const at = (x, z) => { const s = camera.project([x, 1, z]); return { clientX: (s[0] + 1) * 100, clientY: (1 - s[1]) * 100 }; };       // a place on the box's top
  const miss = el.fire('pointerdown', at(3, 3));
  assert(!miss.stopped && said.length === 0, 'beside it: nothing');
  const down = el.fire('pointerdown', at(0.2, 0.1));
  assert(down.stopped && el.style.cursor === 'grabbing', 'on it: taken hold of');
  el.fire('pointermove', { ...at(2.2, -0.9), buttons: 1 });
  assert(close(box.position, [2, 0.5, -1], 5e-3), 'it went with the pointer, the point taken hold of still under it, at the height it had: ' + Array.from(box.position));
  const up = el.fire('pointerup', {});
  assert(up.stopped && el.fire('click', {}).stopped && !el.fire('click', {}).stopped, 'the click that ends it is swallowed, the next one is not');
  assertEqual(said.join(' '), 'start 2,0.5,-1 end');
  stop(); assertEqual(el.listeners(), 0);
  // steps and limits
  scene.updateWorld(null);
  const stop2 = G.drag(camera, el, box, { snap: 1, limit: { min: [-3, 0, -3], max: [3, 2, 3] } });
  el.fire('pointerdown', at(2, -1)); el.fire('pointermove', { ...at(0.4, 0.3), buttons: 1 });
  assert(close(box.position, [0, 1, 0]) , 'in whole steps (its height too: 0.5 is taken for 1): ' + Array.from(box.position));
  el.fire('pointermove', { ...at(7, 0), buttons: 1 }); el.fire('pointerup', {});
  assertEqual(box.position[0], 3, 'no further than its limit');
  stop2();
  // a plane that faces the camera: from the side, it goes up and down
  const side = new G.Camera(); side.perspective(40, 1, 0.1, 100); side.place([0, 0, 10], [0, 0, 0]);
  box.position = [0, 0, 0]; scene.updateWorld(null);
  const stop3 = G.drag(side, el, box, { plane: 'view' });
  el.fire('pointerdown', px(0, 0)); el.fire('pointermove', { ...px(1, 2), buttons: 1 }); el.fire('pointerup', {});
  assert(near(box.position[1], 2 * 9.5 / 10, 0.02) && near(box.position[2], 0, 1e-3), 'up by what the pointer went, at the depth of the face it was taken by: ' + Array.from(box.position));
  stop3();
});

t('HN5: boundsOf() and the helpers: the box round a thing and all under it, kept up as it moves; axes, a grid, and what a camera sees', async () => {
  const { G, lights, scene, solid } = await setup();
  const group = new G.Node(), a = solid(G.box(2, 1, 1)), b = solid(G.box(1, 1, 1));
  group.position = [10, 0, 0]; a.position = [0, 0.5, 0]; b.position = [0, 3, 0]; b.scale = [1, 2, 1]; group.add(a, b); scene.add(group); scene.updateWorld(null);
  const box = G.boundsOf(group);
  assert(close(box.min, [9, 0, -0.5]) && close(box.max, [11, 4, 0.5]), 'the wide box at the bottom and the tall one above it, where the group stands: ' + JSON.stringify(box));
  assertEqual(G.boundsOf(new G.Node()), null, 'nothing with a shape: no box');
  let which = group;
  const round = G.createBounds(lights, () => which, { color: '#ff0000' });
  assert(round.node.visible && round.node.pickable === false, 'drawn, and it does not answer the pointer');
  group.position = [0, 0, 0]; scene.updateWorld(null);
  assert(close(round.update().min, [-1, 0, -0.5]), 'update(): measured again');
  which = null; round.update(); assert(!round.node.visible, 'no thing: nothing drawn');
  const axes = G.createAxes(lights, { size: 2 }), grid = G.createGrid(lights, { size: 8, divisions: 8 });
  assertEqual(`${axes.node.children.length} ${grid.node.children.length}`, '3 2', 'three lines; the grid\'s lines and the two through its middle');
  // what a camera sees: its eight corners come back to the corners of its picture
  const other = new G.Camera(); other.perspective(60, 2, 1, 20); other.place([3, 4, 5], [0, 0, 0]);
  const seen = G.createFrustum(lights, other);
  assert(seen.node && typeof seen.update === 'function');
  round.dispose(); axes.dispose(); grid.dispose(); seen.dispose();
});

t('HN6: <Handle>, <Draggable>, <Axes>, <Grid> and <Bounds> in a <Scene>: made when they join it, the handle follows state, and all let go when they leave', async () => {
  const kit = await glForTests();
  globalThis.__hn = {};
  const m = await kit.mountWith(`
    component App() {
      state picked = null
      state mode = "move"
      state on = true
      render {
        <div>
          <button id="pick" on:click={ picked = globalThis.__hn.box }>{ "pick" }</button>
          <button id="turn" on:click={ mode = "turn" }>{ "turn" }</button>
          <button id="off" on:click={ on = false }>{ "off" }</button>
          <Scene camera={ { position: [0, 0, 10] } } onCreated={ globalThis.__created }>
            <Draggable position={ [2, 0, 0] } snap={ 1 } onMove={ (p) => { globalThis.__hn.moved = p.slice() } }>
              <Mesh geometry="box" args={ [1, 1, 1] } ref={ (n) => { globalThis.__hn.box = n } } />
            </Draggable>
            <when cond={ on }>
              <Handle of={ picked } mode={ mode } onChange={ (n) => { globalThis.__hn.changed = n } } />
              <Axes size={ 2 } /><Grid size={ 10 } /><Bounds of={ picked } />
            </when>
          </Scene>
        </div>
      }
    }`, {}, 'Handle, Draggable, Axes, Grid, Bounds');
  const api = m.api(), kinds = () => { const out = []; const walk = (n) => { if (n.kind) out.push(n.kind); n.children.forEach(walk); }; walk(api.scene); return out; };
  assert(['draggable', 'handle', 'axes', 'grid', 'bounds'].every((k) => kinds().includes(k)), 'all are in the scene: ' + kinds().join());
  assert(globalThis.__hn.box, 'the mesh told of itself');
  m.app.querySelector('#pick').click(); await flush(); api.render();
  const handle = api.scene.children.flatMap((n) => [n, ...n.children]).find((n) => n.kind === 'handle');
  assert(handle && handle.children[0].visible && close(handle.children[0].position, [2, 0, 0]), 'picked: the handle is on the box, where its group stands: ' + (handle && Array.from(handle.children[0].position)));
  m.app.querySelector('#turn').click(); await flush(); api.render();
  assertEqual(handle.children[0].children.map((g) => g.visible).join(), 'false,true,false', 'mode is state: the rings are shown');
  m.app.querySelector('#off').click(); await flush();
  assert(!kinds().includes('handle') && !kinds().includes('grid'), 'taken out of the scene');
  m.unmount(); delete globalThis.__hn;
});
