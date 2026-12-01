/**
 * <Panel>: the page's own interface on a surface of the scene. Drawn into the canvas where the browser
 * has HTML-in-Canvas, in front of the scene as DOM where it has not; where a box of the DOM lands on
 * the canvas is the same matrix either way.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const near = (v, want, by, what) => assert(Math.abs(v - want) <= by, `${what}: ${v} (wanted ${want} ± ${by})`);

const SOURCE = `
  component App() {
    state count = 0
    render {
      <Scene camera={ { position: [0, 0, 5], lookAt: [0, 0, 0], fov: 50 } } onCreated={ globalThis.__created }>
        <Panel width={ 2 } height={ 1 } pixels={ 400 } name="menu" onMode={ globalThis.__mode }>
          <div class="menu">
            <p id="shown">{ "pressed " + count }</p>
            <button id="press" on:click={ count = count + 1 }>Press</button>
          </div>
        </Panel>
      </Scene>
    }
  }`;

t('PN1: panelTransform: the corners of a panel\'s DOM box land where the rectangle\'s corners are drawn, front and back are told apart, and a panel behind the eye is said to be', async () => {
  const { G } = await glForTests();
  const camera = new G.Camera(); camera.aspect = 2; camera.perspective(50, 2, 0.1, 100); camera.place([0, 0, 5], [0, 0, 0]);
  const node = new G.Node(); node.position = [0.5, 0.25, 0]; node.updateWorld();
  const { matrix, facing, inFront } = G.panelTransform(node.world, camera, [2, 1], [400, 200], 800, 400);
  const at = (x, y) => { const m = matrix, w = m[3] * x + m[7] * y + m[15]; return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]; };
  const project = (p) => { const v = camera.viewProjection, w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / w + 1) * 400, (1 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / w) * 200]; };
  for (const [bx, by, wx, wy] of [[0, 0, -0.5, 0.75], [400, 0, 1.5, 0.75], [0, 200, -0.5, -0.25], [400, 200, 1.5, -0.25]]) {
    const a = at(bx, by), b = project([wx, wy, 0]);
    near(a[0], b[0], 1e-6, `corner ${bx},${by} across`); near(a[1], b[1], 1e-6, `corner ${bx},${by} down`);
  }
  assert(facing && inFront, 'seen from the front, before the eye');
  const turned = new G.Node(); turned.rotation = [0, Math.PI, 0]; turned.updateWorld();
  assertEqual(G.panelTransform(turned.world, camera, [2, 1], [400, 200], 800, 400).facing, false, 'turned away: its back');
  const behind = new G.Node(); behind.position = [0, 0, 8]; behind.updateWorld();
  assertEqual(G.panelTransform(behind.world, camera, [2, 1], [400, 200], 800, 400).inFront, false, 'behind the eye');
  assert(matrix[10] === 1 && matrix[2] === 0 && matrix[6] === 0 && matrix[14] === 0, 'no depth: the browser flattens it, and the matrix stays invertible');
});

t('PN2: <Panel> where the browser cannot draw HTML into a canvas: the same DOM stands in front of the scene, turned to where the rectangle would be; its state and its buttons work; behind the eye it is hidden', async () => {
  const kit = await glForTests(), modes = [];
  globalThis.__mode = (m) => modes.push(m);
  const m = await kit.mountWith(SOURCE, {}, 'Panel');
  try {
    const canvas = m.app.querySelector('canvas');
    Object.defineProperty(canvas, 'clientWidth', { value: 800, configurable: true }); Object.defineProperty(canvas, 'clientHeight', { value: 400, configurable: true });
    m.api().render(); await flush(); m.api().render();
    const box = m.app.querySelector('.clarity-panels > .clarity-panel');
    assert(box, 'the panel stands in a layer over the canvas');
    assertEqual(modes.join(), 'overlay', 'and says so');
    assertEqual(box.dataset.panel, 'overlay');
    assertEqual([box.style.width, box.style.height].join(), '400px,200px', 'laid out at its size: 400 × 200 CSS pixels for 2 × 1');
    assert(/^matrix3d\(/.test(box.style.transform) && box.style.transformOrigin === '0 0', 'turned in CSS: ' + box.style.transform.slice(0, 60));
    box.querySelector('#press').click(); await flush();
    assertEqual(box.querySelector('#shown').textContent, 'pressed 1', 'a click on its button is the page\'s click, and state shows on it');
    const scene = m.scene, panel = scene.children.find((n) => n.name === 'menu');
    assert(panel && panel.panel.mode === 'overlay' && panel.panel.element === box, 'node.panel says which way it is drawn');
    assert(!panel.children[0].material, 'nothing is drawn in the scene for it: the DOM is the picture');
    panel.position[2] = 9; m.api().render(); m.api().render();
    assertEqual(box.style.visibility, 'hidden', 'behind the eye: hidden');
  } finally { m.unmount(); delete globalThis.__mode; }
  assertEqual(document.querySelector('.clarity-panel'), null, 'gone with the component');
});

t('PN3: <Panel> where the browser can (HTML-in-Canvas): the DOM goes inside the canvas, which takes content="drawable"; each paint draws it into the texture of a rectangle in the scene, and the canvas is told where it was drawn, in CSS pixels', async () => {
  const kit = await glForTests(), P = window.HTMLCanvasElement.prototype, told = [], painted = [];
  P.updateElementGeometry = function (el, o) { told.push({ el, o }); };
  P.clearElementGeometry = function () {};
  P.requestPaint = function () { this.dispatchEvent(Object.assign(new window.Event('paint'), { changedElements: [...this.querySelectorAll('[drawable]')] })); };
  globalThis.DOMMatrix ??= class { constructor(a) { this.m = Array.from(a); } };
  try {
    const m = await kit.mountWith(SOURCE, {}, 'Panel');
    try {
      const gl = m.gl();
      gl.texElementSubImage2D = (target, level, x, y, el, size) => painted.push({ el, size });
      const canvas = m.app.querySelector('canvas');
      canvas.width = 1600; canvas.height = 800;                      // two canvas pixels a CSS pixel
      Object.defineProperty(canvas, 'clientWidth', { value: 800, configurable: true }); Object.defineProperty(canvas, 'clientHeight', { value: 400, configurable: true });
      m.api().render(); await flush(); m.api().render();
      const box = canvas.querySelector('.clarity-panel');
      assert(box && box.hasAttribute('drawable'), 'the panel\'s DOM is inside the canvas, drawable');
      assertEqual(canvas.getAttribute('content'), 'drawable', 'the canvas lays out what is in it');
      assertEqual(box.dataset.panel, 'canvas');
      canvas.requestPaint(); m.api().render();
      assert(painted.length && painted.at(-1).el === box, 'a paint draws the panel into its texture');
      const { width, height } = painted.at(-1).size;
      assert(width === Math.round(height * 2) && width >= 400, 'at its aspect, at least a texel a CSS pixel: ' + width + ' × ' + height);
      const last = told.filter((x) => x.el === box).at(-1);
      assert(last, 'the canvas is told where the panel was drawn');
      const mx = last.o.canvasTransform.m, w = mx[3] * 200 + mx[7] * 100 + mx[15];
      near((mx[0] * 200 + mx[4] * 100 + mx[12]) / w, 400, 1e-6, 'the middle of its box is the middle of the canvas, in CSS pixels (800 across), as Chrome reads it');
      near((mx[1] * 200 + mx[5] * 100 + mx[13]) / w, 200, 1e-6, '… and down (400)');
      const panel = m.scene.children.find((n) => n.name === 'menu');
      assert(panel.children[0].material, 'a rectangle is drawn in the scene with the picture of it');
      box.querySelector('#press').click(); await flush();
      assertEqual(box.querySelector('#shown').textContent, 'pressed 1', 'and it is still the page: state and clicks');
    } finally { m.unmount(); }
  } finally { delete P.updateElementGeometry; delete P.clearElementGeometry; delete P.requestPaint; }
});

t('PN4: htmlInCanvas() asks the canvas and the renderer, WebGL2 and WebGPU', async () => {
  const { G } = await glForTests();
  const canvas = { updateElementGeometry() {} };
  assertEqual(G.htmlInCanvas(canvas, { backend: 'webgl2', gl: { texElementSubImage2D() {} } }), true);
  assertEqual(G.htmlInCanvas(canvas, { backend: 'webgl2', gl: {} }), false, 'a WebGL that cannot draw an element');
  assertEqual(G.htmlInCanvas(canvas, { backend: 'webgpu', device: { queue: { drawElementImageToTexture() {} } } }), true);
  assertEqual(G.htmlInCanvas({}, { backend: 'webgl2', gl: { texElementSubImage2D() {} } }), false, 'a canvas that cannot be told where things were drawn');
  assertEqual(G.htmlInCanvas(null, null), false);
});
