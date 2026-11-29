// The morph bench: a face of four corners with other shapes (tests/runtime/glb-fixture.js) is
// drawn on a real GPU, its shape is changed by name and by a clip, and the picture is read back.
// The result is left in window.__morph.

import { createRenderer, loadGLTF, createAnimator, readPixels, createLights, basic, Node, Camera } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';
import { faceGLB } from '../runtime/glb-fixture.js';

(async () => {
  const W = 200, H = 200, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(), camera = new Camera();
  lights.noShadows(renderer);
  camera.ortho(-2, 2, -1, 3, 0.1, 20); camera.place([0, 0, 5], [0, 0, 0]);      // a unit is 50 pixels; the face stands from y = 0 (150 from the top) to y = 1 (100)
  const model = await loadGLTF(faceGLB(), { lights }), root = new Node(), face = model.find('Face');
  face.material = basic(lights, { color: '#ffffff', side: 'double' });
  root.add(face);
  // the rows and columns the face covers, from the top left
  const look = () => {
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data, at = (x, y) => px[(y * W + x) * 4] > 128;      // readPixels gives the top row first
    let top = -1, left = W, n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y)) { n++; if (top < 0) top = y; if (y === 149 && x < left) left = x; }
    return { top, left, n };
  };
  const out = { backend: renderer.backend, morphs: model.morphs.join() };
  model.morph('blink', 0);
  out.rest = look();
  model.morph('smile', 1); out.smile = look();                 // the top corners rise half a unit
  model.morph('smile', 0); model.morph('blink', 1); out.blink = look();      // the bottom left corner goes a unit to the left
  model.morph('blink', 0);
  const anim = createAnimator(model);
  anim.play('Grin', { loop: false, fade: 0 }); anim.update(2); out.grin = look();        // the clip ends at a whole smile and a quarter of a blink
  globalThis.__morph = out;
})().catch((e) => { globalThis.__morph = { error: String((e && e.stack) || e) }; });
