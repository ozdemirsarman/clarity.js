/**
 * 0.12 — @clarity-js/three, the shared frame clock and input, run in jsdom.
 *
 * The package source is copied into tests/.tmp-three/ with the
 * `@ozsarman/clarityjs/*` imports pointed at this repo's src/ (the same module
 * URLs the compiled components use), so components, the package and the tests
 * share one runtime, one clock and one copy of three.js. A fake renderer records
 * render calls — jsdom has no WebGL — while every scene-graph assertion runs
 * against real three.js objects.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load, container, flush, assert, assertEqual, SRC, RUNTIME_URL } from './harness.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const PKG = path.join(ROOT, 'packages/clarity-three/src');
const TMP = path.join(ROOT, 'tests/.tmp-three');
const GAMELOOP_URL = pathToFileURL(path.join(SRC, 'game-loop.js')).href;
const INPUT_URL = pathToFileURL(path.join(SRC, 'input.js')).href;

let C3 = null;     // the package
let GL = null;     // src/game-loop.js
let IN = null;     // src/input.js
let THREE = null;  // the same three.js instance the package uses
let INDEX_URL = null;

async function setup() {
  if (C3) return;
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(TMP, { recursive: true });
  for (const f of fs.readdirSync(PKG)) {
    const src = fs.readFileSync(path.join(PKG, f), 'utf8')
      .replaceAll("'@ozsarman/clarityjs/runtime'", JSON.stringify(RUNTIME_URL))
      .replaceAll("'@ozsarman/clarityjs/game-loop'", JSON.stringify(GAMELOOP_URL));
    fs.writeFileSync(path.join(TMP, f), src);
  }
  INDEX_URL = pathToFileURL(path.join(TMP, 'index.js')).href;
  C3 = await import(INDEX_URL);
  GL = await import(GAMELOOP_URL);
  IN = await import(INPUT_URL);
  THREE = C3.THREE;
}

/** A renderer stand-in: counts renders, remembers what it drew. */
function fakeRenderer() {
  const r = {
    __c3backend: 'fake', renders: 0, disposed: false, size: null,
    shadowMap: { enabled: false, type: 0 }, toneMapping: 0,
    render(scene, camera) { r.renders++; r.scene = scene; r.camera = camera; },
    setSize(w, h) { r.size = [w, h]; },
    setPixelRatio() {},
    dispose() { r.disposed = true; },
  };
  return r;
}

let lastRenderer = null;
async function mountWith(source, props = {}) {
  await setup();
  GL._resetClock();
  GL.clock.pause();             // tests drive the clock by hand with clock.step()
  lastRenderer = null;
  C3.setRendererFactory(() => (lastRenderer = fakeRenderer()));
  const { mod } = await load(`import { Scene, Mesh, Group, Camera, Primitive, AmbientLight, DirectionalLight, describeScene, invalidate } from ${JSON.stringify(INDEX_URL)}\n` + source);
  const R = await import(RUNTIME_URL);
  const app = container();
  const unmount = R.mount(mod.default, app, props);
  await flush();
  await flush();
  const sceneEl = app.querySelector('clarity-3d[data-kind="scene"]');
  const scene = sceneEl?.__c3obj;
  return { mod, app, unmount, R, scene, sceneEl, renderer: () => lastRenderer, step: (dt = 1 / 60) => GL.clock.step(dt) };
}

const meshes = (scene) => {
  const out = [];
  scene.traverse((o) => { if (o.isMesh) out.push(o); });
  return out;
};

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// ─── Scene graph ─────────────────────────────────────────────────────────────

t('3D1: <Scene> renders a canvas and puts a <Mesh> into the three.js scene', async () => {
  const m = await mountWith(`
    component App() {
      render {
        <Scene background="#102030" camera={ { position: [0, 2, 6], fov: 60 } }>
          <AmbientLight intensity={ 0.5 } />
          <Mesh name="box" geometry="box" args={ [2, 1, 1] } color="tomato" position={ [1, 2, 3] } />
        </Scene>
      }
    }`);
  assert(m.app.querySelector('.clarity-scene canvas'), 'canvas rendered');
  assert(m.scene && m.scene.isScene, 'THREE.Scene behind the host element');
  const [box] = meshes(m.scene);
  assert(box, 'mesh added to the scene');
  assertEqual(box.name, 'box');
  assert(box.geometry.isBufferGeometry && box.geometry.type === 'BoxGeometry', 'box geometry');
  assertEqual(box.geometry.parameters.width, 2, 'args forwarded');
  assert(box.material.isMeshStandardMaterial, 'standard material by default');
  assertEqual(box.material.color.getHexString(), new THREE.Color('tomato').getHexString(), 'color');
  assertEqual(box.position.toArray().join(','), '1,2,3', 'position');
  assertEqual(m.scene.background.getHexString(), '102030', 'background');
  assert(m.scene.children.some((o) => o.isAmbientLight), 'light added');
  m.step();
  assert(m.renderer().renders >= 1, 'rendered once the renderer exists');
  assertEqual(m.renderer().scene, m.scene, 'renders that scene');
  m.unmount();
});

t('3D2: a signal bound to position/color updates only that three.js property and re-renders', async () => {
  const m = await mountWith(`
    component App() {
      state x = 0
      state hot = false
      render {
        <div>
          <button id="b" on:click={ x++, hot = true }>{ "go" }</button>
          <Scene><Mesh position-x={ x } color={ hot ? "red" : "blue" } /></Scene>
        </div>
      }
    }`);
  const [mesh] = meshes(m.scene);
  const geo = mesh.geometry, mat = mesh.material;
  m.step();
  const before = m.renderer().renders;
  m.step();
  assertEqual(m.renderer().renders, before, 'nothing changed → no render (render on demand)');
  m.app.querySelector('#b').click();
  assertEqual(mesh.position.x, 1, 'position-x follows the signal');
  assertEqual(mesh.material.color.getHexString(), new THREE.Color('red').getHexString(), 'color follows');
  assert(mesh.geometry === geo && mesh.material === mat, 'geometry and material are reused, not recreated');
  m.step();
  assertEqual(m.renderer().renders, before + 1, 'one render after the change');
  m.unmount();
});

t('3D3: <list> adds and removes meshes; removed meshes free their geometry and material', async () => {
  const m = await mountWith(`
    component App() {
      state items = [1, 2, 3]
      action drop() { items = items.slice(1) }
      action add() { items = [...items, 9] }
      render {
        <div>
          <button id="drop" on:click={ drop() }>{ "-" }</button>
          <button id="add" on:click={ add() }>{ "+" }</button>
          <Scene>
            <list items={ items }>
              <Mesh name={ "m" + item } position={ [item, 0, 0] } />
            </list>
          </Scene>
        </div>
      }
    }`);
  assertEqual(meshes(m.scene).map((o) => o.name).join(','), 'm1,m2,m3');
  const first = meshes(m.scene)[0];
  let freed = 0;
  first.geometry.addEventListener('dispose', () => freed++);
  first.material.addEventListener('dispose', () => freed++);
  m.app.querySelector('#drop').click();
  await flush();
  assertEqual(meshes(m.scene).map((o) => o.name).join(','), 'm2,m3', 'm1 removed from the scene');
  assertEqual(freed, 2, 'geometry + material of m1 disposed');
  m.app.querySelector('#add').click();
  await flush();
  assertEqual(meshes(m.scene).map((o) => o.name).join(','), 'm2,m3,m9', 'm9 added');
  assertEqual(meshes(m.scene)[2].position.x, 9);
  m.unmount();
});

t('3D4: <when> shows and hides a mesh; <Group> nests transforms', async () => {
  const m = await mountWith(`
    component App() {
      state on = true
      render {
        <div>
          <button id="t" on:click={ on = !on }>{ "t" }</button>
          <Scene>
            <Group name="g" position={ [10, 0, 0] }>
              <when cond={ on }>
                <Mesh name="child" position={ [1, 0, 0] } />
              </when>
            </Group>
          </Scene>
        </div>
      }
    }`);
  const g = m.scene.getObjectByName('g');
  const child = m.scene.getObjectByName('child');
  assert(g && g.isGroup, 'group in scene');
  assertEqual(child.parent, g, 'mesh is a child of the group object');
  const wp = new THREE.Vector3();
  child.getWorldPosition(wp);
  assertEqual(wp.x, 11, 'world position combines group + mesh');
  m.app.querySelector('#t').click();
  await flush();
  assertEqual(m.scene.getObjectByName('child'), undefined, 'hidden by <when>');
  m.app.querySelector('#t').click();
  await flush();
  assert(m.scene.getObjectByName('child')?.parent === g, 'back inside the group');
  m.unmount();
});

t('3D5: unmounting the Scene disposes the renderer, geometries and materials and stops rendering', async () => {
  const m = await mountWith(`
    component App() {
      render { <Scene><Mesh /><Mesh geometry="sphere" /></Scene> }
    }`);
  let freed = 0;
  for (const o of meshes(m.scene)) {
    o.geometry.addEventListener('dispose', () => freed++);
    o.material.addEventListener('dispose', () => freed++);
  }
  const r = m.renderer();
  m.unmount();
  assert(r.disposed, 'renderer disposed');
  assertEqual(freed, 4, 'both meshes freed their geometry and material');
  const n = r.renders;
  C3.invalidate();
  m.step();
  assertEqual(r.renders, n, 'no renders after unmount');
});

t('3D6: reactive geometry swaps and disposes the old one; reactive material kind keeps its props', async () => {
  const m = await mountWith(`
    component App() {
      state round = false
      state flat = false
      render {
        <div>
          <button id="g" on:click={ round = true }>{ "g" }</button>
          <button id="m" on:click={ flat = true }>{ "m" }</button>
          <Scene><Mesh geometry={ round ? "sphere" : "box" } material={ flat ? "basic" : "standard" } color="#00ff00" opacity={ 0.5 } /></Scene>
        </div>
      }
    }`);
  const [mesh] = meshes(m.scene);
  const oldGeo = mesh.geometry;
  let freed = false;
  oldGeo.addEventListener('dispose', () => { freed = true; });
  m.app.querySelector('#g').click();
  assertEqual(mesh.geometry.type, 'SphereGeometry');
  assert(freed, 'box geometry disposed');
  assert(mesh.material.transparent, 'opacity < 1 makes the material transparent');
  m.app.querySelector('#m').click();
  assert(mesh.material.isMeshBasicMaterial, 'material kind swapped');
  assertEqual(mesh.material.color.getHexString(), '00ff00', 'color re-applied to the new material');
  assertEqual(mesh.material.opacity, 0.5, 'opacity re-applied');
  m.unmount();
});

t('3D7: clicking the canvas raycasts and calls the mesh onClick (with bubbling to its group)', async () => {
  const m = await mountWith(`
    component App() {
      state hits = 0
      state groupHits = 0
      render {
        <div>
          <p id="n">{ hits }</p><p id="g">{ groupHits }</p>
          <Scene camera={ { position: [0, 0, 5], lookAt: [0, 0, 0] } }>
            <Group on:click={ groupHits++ }>
              <Mesh name="target" on:click={ hits++ } />
            </Group>
          </Scene>
        </div>
      }
    }`);
  const canvas = m.app.querySelector('canvas');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100 });
  canvas.dispatchEvent(new window.MouseEvent('click', { clientX: 100, clientY: 50, bubbles: true }));
  assertEqual(m.app.querySelector('#n').textContent, '1', 'mesh handler ran');
  assertEqual(m.app.querySelector('#g').textContent, '1', 'event bubbled to the group');
  canvas.dispatchEvent(new window.MouseEvent('click', { clientX: 2, clientY: 2, bubbles: true }));
  assertEqual(m.app.querySelector('#n').textContent, '1', 'a miss calls nothing');
  m.unmount();
});

t('3D8: <Camera> becomes the active camera; describeScene() reports named objects in world space', async () => {
  const m = await mountWith(`
    component App() {
      render {
        <Scene>
          <Group position={ [0, 5, 0] }>
            <Mesh name="hero" position={ [1, 0, 0] } userData={ { ai: { hp: 3 } } } />
          </Group>
          <Mesh />
          <Camera name="cam" position={ [0, 10, 10] } fov={ 30 } />
        </Scene>
      }
    }`);
  m.step();
  const cam = m.scene.getObjectByName('cam');
  assertEqual(m.renderer().camera, cam, 'scene renders through <Camera>');
  assertEqual(cam.fov, 30);
  const d = C3.describeScene(m.scene);
  const hero = d.find((x) => x.name === 'hero');
  assert(hero, 'named mesh listed');
  assertEqual(hero.position.join(','), '1,5,0', 'world position');
  assertEqual(hero.data.hp, 3, 'userData.ai copied');
  assertEqual(d.filter((x) => x.type === 'Mesh').length, 1, 'unnamed objects skipped by default');
  m.unmount();
});

t('3D9: <Primitive> inserts an existing object and swaps it reactively; frameloop="demand" renders only when invalidated', async () => {
  await setup();
  const a = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const b = new THREE.Mesh(new THREE.SphereGeometry(), new THREE.MeshBasicMaterial());
  a.name = 'A'; b.name = 'B';
  globalThis.__c3objs = { a, b };
  const m = await mountWith(`
    component App() {
      state which = "a"
      render {
        <div>
          <button id="s" on:click={ which = "b" }>{ "s" }</button>
          <Scene frameloop="demand"><Primitive object={ globalThis.__c3objs[which] } /></Scene>
        </div>
      }
    }`);
  assert(m.scene.getObjectByName('A'), 'object A in scene');
  m.app.querySelector('#s').click();
  assert(!m.scene.getObjectByName('A') && m.scene.getObjectByName('B'), 'swapped to B');
  m.step();
  const n = m.renderer().renders;
  GL.frame(() => {});            // an active frame callback does not force renders in demand mode
  m.step(); m.step();
  assertEqual(m.renderer().renders, n, 'demand: no render without invalidate');
  C3.invalidate();
  m.step();
  assertEqual(m.renderer().renders, n + 1, 'invalidate() → one render');
  m.unmount();
  delete globalThis.__c3objs;
});

t('3D10: effects={…} renders through the pipeline, gets resized and is disposed with the scene', async () => {
  const calls = [];
  globalThis.__fx = ({ renderer, scene, camera }) => {
    calls.push('create:' + (renderer.__c3backend) + ':' + scene.isScene + ':' + camera.isCamera);
    return { render: (dt) => calls.push('render'), setSize: (w, h) => calls.push('size'), dispose: () => calls.push('dispose') };
  };
  const m = await mountWith(`
    component App() { render { <Scene effects={ globalThis.__fx }><Mesh /></Scene> } }`);
  m.step();
  assert(calls[0] === 'create:fake:true:true', calls.join(','));
  assert(calls.includes('size'), 'resized');
  assert(calls.includes('render'), 'rendered through the pipeline');
  assertEqual(m.renderer().renders, 0, 'renderer.render not called directly');
  m.unmount();
  assertEqual(calls[calls.length - 1], 'dispose');
  delete globalThis.__fx;
});

// ─── Frame clock ─────────────────────────────────────────────────────────────

t('CLK1: frame(dt) runs on every clock step, inside a batch, and stops when its component unmounts', async () => {
  const m = await mountWith(`
    import { frame } from ${JSON.stringify(GAMELOOP_URL)}
    component App() {
      state x = 0
      state y = 0
      onMount { frame((dt) => { x += dt; y += 2 * dt; }) }
      render { <div><p id="x">{ x.toFixed(2) }</p><p id="y">{ y.toFixed(2) }</p></div> }
    }`);
  m.step(0.5);
  assertEqual(m.app.querySelector('#x').textContent, '0.50');
  assertEqual(m.app.querySelector('#y').textContent, '1.00');
  assertEqual(GL.clock.callbacks, 1, 'one registered callback');
  m.unmount();
  assertEqual(GL.clock.callbacks, 0, 'unregistered on unmount');
});

t('CLK2: clock pause/resume/timeScale/step; frame priority order; errors do not stop other callbacks', async () => {
  await setup();
  GL._resetClock();
  const order = [];
  const stopA = GL.frame(() => order.push('a'), { priority: 5 });
  const stopB = GL.frame(() => { order.push('b'); throw new Error('boom'); }, { priority: -1 });
  const stopC = GL.frame((dt) => order.push('c' + dt));
  const errs = [];
  const orig = console.error;
  console.error = (...a) => errs.push(a);
  try { GL.clock.step(0.25); } finally { console.error = orig; }
  assertEqual(order.join(','), 'b,c0.25,a', 'priority order, errors isolated');
  assertEqual(errs.length, 1, 'error reported once');
  GL.clock.pause();
  assert(GL.clock.paused, 'paused');
  GL.clock.timeScale = 0.5;
  assertEqual(GL.clock.timeScale, 0.5);
  GL.clock.timeScale = -3;
  assertEqual(GL.clock.timeScale, 1, 'invalid time scale resets to 1');
  const before = GL.clock.elapsed;
  GL.clock.step(0.1);
  assert(Math.abs(GL.clock.elapsed - before - 0.1) < 1e-9, 'step advances time while paused');
  stopA(); stopB(); stopC();
  assertEqual(GL.clock.callbacks, 0);
  let ticks = 0, renders = 0;
  const stopD = GL.frame(() => ticks++);
  const off = GL._addRenderer({ needsFrame: () => false, render: () => renders++ });
  assertEqual(GL.clock.advance(1, 1 / 60), 60, 'advance(1s) runs 60 fixed steps');
  assertEqual(ticks, 60);
  assertEqual(renders, 1, '…and renders once');
  stopD(); off();
  GL._resetClock();
});

// ─── Input ───────────────────────────────────────────────────────────────────

const key = (type, code, target = window) => target.dispatchEvent(new window.KeyboardEvent(type, { code, bubbles: true, cancelable: true }));

t('IN1: key() and axis() are reactive; onPress ignores auto-repeat; blur releases keys; typing is ignored', async () => {
  await setup();
  const input = IN.createInput();
  const left = input.key('ArrowLeft');
  const ax = input.axis('x');
  let presses = 0;
  input.onPress('Space', () => presses++);
  key('keydown', 'ArrowLeft');
  assertEqual(left.get(), true);
  assertEqual(ax.get(), -1, 'left arrow → -1');
  key('keydown', 'KeyD');
  assertEqual(ax.get(), 0, 'left + right cancel out');
  key('keyup', 'ArrowLeft');
  assertEqual(ax.get(), 1, 'D → +1');
  key('keydown', 'Space'); key('keydown', 'Space'); key('keyup', 'Space'); key('keydown', 'Space');
  assertEqual(presses, 2, 'auto-repeat keydown is not a new press');
  const ev = new window.KeyboardEvent('keydown', { code: 'ArrowUp', bubbles: true, cancelable: true });
  window.dispatchEvent(ev);
  assert(ev.defaultPrevented, 'arrow keys do not scroll the page');
  window.dispatchEvent(new window.Event('blur'));
  assertEqual(ax.get(), 0, 'blur releases every key');
  const field = document.createElement('input');
  document.body.appendChild(field);
  field.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'KeyA', bubbles: true }));
  assertEqual(input.isDown('a'), false, 'keys typed into a text field are not game input');
  field.remove();
  input.dispose();
  key('keydown', 'KeyD');
  assertEqual(ax.get(), 0, 'disposed input no longer listens');
});

t('IN2: joystick(el) drives the axes; gamepads are polled on the clock only when present', async () => {
  await setup();
  GL._resetClock();
  const pad = { index: 0, id: 'pad', axes: [0.8, -0.05], buttons: [{ pressed: false }] };
  const saved = navigator.getGamepads;
  navigator.getGamepads = () => [pad];
  const input = IN.createInput();
  try {
    assertEqual(GL.clock.callbacks, 1, 'a connected pad starts polling');
    GL.clock.step();
    assertEqual(input.axis('x').get(), 0.8, 'left stick x');
    assertEqual(input.axis('y').get(), 0, 'deadzone');
    pad.axes = [0, 0];
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
    document.body.appendChild(el);
    input.joystick(el);
    const pe = (type, x, y) => {
      const e = new window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
      Object.defineProperty(e, 'pointerId', { value: 7 });
      el.dispatchEvent(e);
    };
    GL.clock.step();
    pe('pointerdown', 50, 50);
    pe('pointermove', 100, 50);
    assertEqual(input.axis('x').get(), 1, 'drag right to the edge → +1');
    pe('pointermove', 50, 0);
    assertEqual(input.axis('y').get(), -1, 'drag up → -1');
    pe('pointerup', 50, 0);
    assertEqual(input.axis('y').get(), 0, 'release recentres');
    el.remove();
  } finally {
    input.dispose();
    navigator.getGamepads = saved;
    GL._resetClock();
  }
  assertEqual(GL.clock.callbacks, 0, 'polling stopped on dispose');
});

export { tests };
