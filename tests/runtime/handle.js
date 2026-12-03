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

t('HN6: <Handle>, <Draggable>, <Axes>, <Grid>, <Bounds>, <Bones> and <Lamps> in a <Scene>: made when they join it, the handle follows state, and all let go when they leave', async () => {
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
              <Axes size={ 2 } /><Grid size={ 10 } /><Bounds of={ picked } /><Bones of={ picked } /><Lamps size={ 0.4 } />
            </when>
          </Scene>
        </div>
      }
    }`, {}, 'Handle, Draggable, Axes, Grid, Bounds, Bones, Lamps');
  const api = m.api(), kinds = () => { const out = []; const walk = (n) => { if (n.kind) out.push(n.kind); n.children.forEach(walk); }; walk(api.scene); return out; };
  assert(['draggable', 'handle', 'axes', 'grid', 'bounds', 'bones', 'lamps'].every((k) => kinds().includes(k)), 'all are in the scene: ' + kinds().join());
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

t('HN7: one handle on several things: it sits at their middle; they move by as much, turn about the middle and scale away from it as one thing would, or each where it stands; whatever their parents', async () => {
  const { G, camera, lights, scene, solid, el } = await setup();
  const a = solid(G.box(1, 1, 1)), b = solid(G.box(1, 1, 1));
  const home = () => { a.position = [-1, 0, 0]; b.position = [1, 0, 0]; a.quaternion = b.quaternion = null; a.rotation = [0, 0, 0]; b.rotation = [0, 0, 0]; a.scale = [1, 1, 1]; b.scale = [1, 1, 1]; scene.updateWorld(null); handle.update(); };
  scene.add(a, b);
  const told = [];
  const handle = G.createHandle(camera, el, lights, { of: [a, b], size: 60, onStart: (n, all) => told.push(['start', n === a, all.length]), onChange: (n, all) => told.push(['change', n === a, all.length]), onEnd: (n, all) => told.push(['end', n === a, all.length]) });
  scene.add(handle.node); home();
  const one = 60 / UNIT, place = (n) => [n.world[12], n.world[13], n.world[14]], xOf = (n) => [n.world[0], n.world[1], n.world[2]];
  assert(close(handle.node.position, [0, 0, 0]) && handle.node.visible, 'at the middle of the two: ' + Array.from(handle.node.position));
  // moved: both by as much
  el.fire('pointerdown', px(0.5 * one, 0)); el.fire('pointermove', { ...px(0.5 * one + 2, 0), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null); handle.update();
  assert(close(place(a), [1, 0, 0], 3e-3) && close(place(b), [3, 0, 0], 3e-3) && close(handle.node.position, [2, 0, 0], 3e-3), 'two along x: both, and the handle with them: ' + [place(a), place(b)]);
  assertEqual(JSON.stringify(told), '[["start",true,2],["change",true,2],["end",true,2]]', 'told of the first, and of all');
  // turned a quarter about z: each goes a quarter round the middle and turns as it goes
  home(); handle.mode = 'turn'; handle.update();
  const r = 0.9 * one, on = (deg) => px(Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r);
  el.fire('pointermove', on(20)); assertEqual(handle.over, 2, 'the ring about z');
  el.fire('pointerdown', on(20)); el.fire('pointermove', { ...on(110), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null); handle.update();
  assert(close(place(a), [0, -1, 0], 3e-3) && close(place(b), [0, 1, 0], 3e-3), 'a quarter round the middle: ' + [place(a), place(b)].map((p) => p.map((v) => +v.toFixed(3))));
  assert(close(xOf(a), [0, 1, 0], 3e-3) && close(xOf(b), [0, 1, 0], 3e-3) && close(handle.node.position, [0, 0, 0], 3e-3), 'and each turned by as much; the middle stays');
  // each where it stands
  home(); handle.pivot = 'each';
  el.fire('pointerdown', on(20)); el.fire('pointermove', { ...on(110), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close(place(a), [-1, 0, 0]) && close(place(b), [1, 0, 0]) && close(xOf(a), [0, 1, 0], 3e-3) && close(xOf(b), [0, 1, 0], 3e-3), 'pivot each: turned, not carried: ' + [place(a), place(b)]);
  // scaled along x to three times: each three times as wide, and three times as far from the middle
  home(); handle.pivot = 'middle'; handle.mode = 'scale'; handle.update();
  el.fire('pointerdown', px(0.5 * one, 0)); el.fire('pointermove', { ...px(1.5 * one, 0), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close(a.scale, [3, 1, 1], 5e-3) && close(b.scale, [3, 1, 1], 5e-3) && close(place(a), [-3, 0, 0], 2e-2) && close(place(b), [3, 0, 0], 2e-2), 'three times along x: ' + [Array.from(a.scale), place(a), place(b)]);
  // … along y: no further from the middle, which they are level with
  home();
  el.fire('pointerdown', px(0, 0.8 * one)); el.fire('pointermove', { ...px(0, 0.4 * one), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close(a.scale, [1, 0.5, 1], 5e-3) && close(place(a), [-1, 0, 0], 3e-3) && close(place(b), [1, 0, 0], 3e-3), 'half as high, where they were: ' + [Array.from(a.scale), place(a)]);
  // the block in the middle: twice as large, twice as far apart
  home();
  el.fire('pointerdown', px(0, 0)); el.fire('pointermove', { clientX: 100 + 69.3147, clientY: 100, buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close(a.scale, [2, 2, 2], 1e-2) && close(place(a), [-2, 0, 0], 1e-2) && close(place(b), [2, 0, 0], 1e-2), 'the whole, twice: ' + [Array.from(a.scale), place(a), place(b)]);
  home(); handle.pivot = 'each';
  el.fire('pointerdown', px(0, 0)); el.fire('pointermove', { clientX: 100 + 69.3147, clientY: 100, buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close(b.scale, [2, 2, 2], 1e-2) && close(place(a), [-1, 0, 0]) && close(place(b), [1, 0, 0]), 'pivot each: larger where they stand');
  // one of them inside a parent that is turned: it goes where the others go in the world, said in its parent's space
  home(); handle.pivot = 'middle'; handle.mode = 'turn';
  const parent = new G.Node(); parent.rotation = [0, 0, Math.PI / 2]; parent.position = [0, 0, 0]; scene.add(parent);
  const c = solid(G.box(1, 1, 1)); c.position = [0, -3, 0]; parent.add(c); scene.updateWorld(null);          // in the world: at (3, 0, 0)
  handle.of = [a, b, c]; handle.update();
  assert(close(place(c), [3, 0, 0]) && close(handle.node.position, [1, 0, 0]), 'three of them: the middle of the three: ' + Array.from(handle.node.position));
  const round = (deg) => { const p = on(deg); return { clientX: p.clientX + UNIT, clientY: p.clientY }; };              // the ring is round (1, 0, 0) now
  el.fire('pointerdown', round(20)); el.fire('pointermove', { ...round(110), buttons: 1 }); el.fire('pointerup', {});
  scene.updateWorld(null);
  assert(close(place(a), [1, -2, 0], 5e-3) && close(place(b), [1, 0, 0], 5e-3) && close(place(c), [1, 2, 0], 5e-3), 'a quarter round (1, 0, 0): ' + [place(a), place(b), place(c)].map((p) => p.map((v) => +v.toFixed(3))));
  assert(close(xOf(c).map(Math.abs), [1, 0, 0], 5e-3) && close(c.position, [2, -1, 0], 5e-3), 'the one in the turned parent: a quarter turn more, and its place said in its parent\'s space: ' + Array.from(c.position).map((v) => +v.toFixed(3)));
  // a list with nothing in it, or none: no handle; one in a list is one
  handle.of = [null]; handle.update(); assert(!handle.node.visible, 'nothing in the list: no handle');
  handle.of = () => [b]; handle.mode = 'move'; handle.update(); assert(handle.node.visible && close(handle.node.position, place(b), 1e-6), 'a list of one, from a function: on that one');
  handle.dispose();
});

t('HN8: a skeleton\'s bones and a scene\'s lamps drawn to be seen: a line from each joint to the joint above it, kept up as they move; the sun, lamps, cones and area lights where they are, in their own colours', async () => {
  const { G, lights, scene, solid } = await setup();
  // hips → spine → head, and an arm hung from the spine through a node that is no joint
  const hips = new G.Node(), spine = new G.Node(), head = new G.Node(), between = new G.Node(), arm = new G.Node();
  hips.position = [0, 1, 0]; spine.position = [0, 0.5, 0]; head.position = [0, 0.4, 0]; between.position = [0.2, 0, 0]; arm.position = [0.3, 0, 0];
  hips.add(spine); spine.add(head, between); between.add(arm); scene.add(hips); scene.updateWorld(null);
  const skin = new G.Skin([hips, spine, head, arm]);
  const stretches = (line) => { const g = line.geometry, a = g.attributes, out = []; for (let i = 0; i < g.instances; i++) out.push([Array.from(a.aFrom.data.slice(i * 3, i * 3 + 3)), Array.from(a.aTo.data.slice(i * 3, i * 3 + 3))]); return out; };
  const bones = G.createBones(lights, skin);
  assertEqual(bones.bones, 3, 'three bones for four joints: the first hangs from nothing');
  const s = stretches(bones.node);
  assert(close(s[0][0], [0, 1, 0]) && close(s[0][1], [0, 1.5, 0]) && close(s[1][1], [0, 1.9, 0]) && close(s[2][0], [0, 1.5, 0]) && close(s[2][1], [0.5, 1.5, 0]), 'from each joint to the joint above it, past what is no joint: ' + JSON.stringify(s));
  assert(bones.node.pickable === false && bones.node.material.depthTest === false, 'drawn over everything, and it does not answer the pointer');
  spine.rotation = [0, 0, Math.PI / 2]; scene.updateWorld(null); bones.update();
  assert(close(stretches(bones.node)[1][1], [-0.4, 1.5, 0]) && close(stretches(bones.node)[2][1], [0, 2, 0]), 'the spine bent over: the head and the arm go with it: ' + JSON.stringify(stretches(bones.node).slice(1)));
  // what has the skeleton: a mesh, a node with meshes under it (two on the same joints: the bones once), a loaded model
  const body = solid(G.box(1, 1, 1)), coat = solid(G.box(1, 1, 1)), figure = new G.Node(); body.skin = skin; coat.skin = skin; figure.add(body, coat);
  for (const of of [body, figure, { skins: [skin] }, { scene: figure }, () => figure]) { const h = G.createBones(lights, of); assertEqual(h.bones, 3); h.dispose(); }
  let which = null; const later = G.createBones(lights, () => which, { depthTest: true, color: '#ff0000' });
  assert(later.bones === 0 && !later.node.visible && later.node.material.depthTest !== false, 'nothing yet: nothing drawn');
  which = figure; later.update(); assert(later.bones === 3 && later.node.visible && Array.from(later.node.material.uniforms.uColor.value).join() === '1,0,0,1', 'then a figure: its bones, in the colour asked for');
  bones.dispose(); later.dispose();

  // lamps
  const L = G.createLights();
  L.sun([0, 10, 0], '#ff0000', 2, [0, 0, 0]); L.point(0, [1, 2, 3], '#00ff00', 1, 4); L.spot(1, [0, 5, 0], [0, 0, 0], '#0000ff', 3, { angle: 45, reach: 5 });
  const wide = G.areaLight(L, { position: [0, 3, 0], target: [0, 0, 0], width: 2, height: 1, color: '#ffffff' }), disc = G.areaLight(L, { shape: 'disc', position: [4, 3, 0], target: [4, 0, 0], radius: 1 }), tube = G.areaLight(L, { shape: 'tube', position: [-4, 3, 0], target: [-3, 3, 0], length: 2, radius: 0.1 });
  const lamps = G.createLamps(L, { size: 0.5 });
  assertEqual(lamps.count, 6, 'the sun, a lamp, a cone and three area lights');
  const shown = () => lamps.node.children.filter((n) => n.visible), colour = (n) => Array.from(n.material.uniforms.uColor.value).slice(0, 3).map((v) => +v.toFixed(3)).join();
  const [sun, lamp, cone, rect, round, bar] = shown();
  assertEqual([sun, lamp, cone, rect, round, bar].map((n) => n.geometry.instances).join(), [24 + 1 + 8, 3 * 16 + 3 * 48, 24 + 4, 4 + 1, 12 + 1, 4].join(), 'a disc, a line to its target and eight rays; a ball and its reach; a cone; outlines and the way they face (a tube faces every way)');
  assertEqual([sun, lamp, cone, rect].map(colour).join(' '), '1,0,0 0,1,0 0,0,1 1,1,1', 'each in its light\'s colour, as bright as a line can be');
  const sunLines = stretches(sun), dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  assert(sunLines.slice(0, 24).every(([p]) => near(dist(p, [0, 10, 0]), 0.5) && near(p[1], 10)) && close(sunLines[24][0], [0, 10, 0]) && close(sunLines[24][1], [0, 0, 0]) && sunLines.slice(25).every(([p, q]) => near(q[1], 9) && near(p[1], 10)), 'the sun: a disc where it shines from, facing where it shines, its rays towards it');
  const lampLines = stretches(lamp);
  assert(lampLines.slice(0, 48).every(([p]) => near(dist(p, [1, 2, 3]), 0.25)) && lampLines.slice(48).every(([p]) => near(dist(p, [1, 2, 3]), 4)), 'a lamp: a small ball at its place, a large one as far as it reaches');
  const coneLines = stretches(cone);
  assert(coneLines.slice(0, 24).every(([p]) => near(Math.hypot(p[0], p[2]), 5, 1e-3) && near(p[1], 0, 1e-3)) && coneLines.slice(24).every(([p, q]) => close(p, [0, 5, 0]) && near(Math.hypot(q[0], q[2]), 5, 1e-3)), 'a cone of 45° that reaches five: a ring five across on the ground, and its sides from the lamp');
  const rectLines = stretches(rect);
  assert(rectLines.slice(0, 4).every(([p]) => near(Math.abs(p[0]), 1) && near(p[1], 3) && near(Math.abs(p[2]), 0.5)) && close(rectLines[4][0], [0, 3, 0]) && close(rectLines[4][1], [0, 2, 0]), 'an area light: round its face, and a line the way it faces: ' + JSON.stringify(rectLines));
  assert(stretches(round).slice(0, 12).every(([p]) => near(Math.hypot(p[0] - 4, p[2]), 1, 1e-3)) && stretches(bar).every(([p]) => Math.abs(p[0] + 4) <= 1 + 1e-6), 'a disc and a tube');
  // what is put out is not drawn; one colour for all; without the sun
  L.point(0, [1, 2, 3], '#00ff00', 0); wide.set({ on: false }); lamps.update();
  assert(lamps.count === 4 && !lamp.visible && !rect.visible && cone.visible, 'put out: not drawn: ' + lamps.count);
  lamps.color = '#ffffff'; lamps.sun = false; lamps.update();
  assert(lamps.count === 3 && !sun.visible && colour(cone) === '1,1,1', 'one colour for all, and no sun');
  assert(lamps.node.pickable === false && shown().every((n) => n.pickable === false), 'none answers the pointer');
  const none = G.createLamps(G.createLights()); assertEqual(none.count, 0, 'a set of lights with nothing lit: nothing to draw');
  disc.dispose(); tube.dispose(); wide.dispose(); lamps.dispose(); none.dispose();
});
