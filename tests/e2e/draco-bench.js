// The Draco bench: one model three times over, in files made by the test (tests/e2e/run.mjs
// writes them beside this page): plain, and with its mesh packed by Draco, the walk over its
// triangles told in each of the format's two ways. Each is read by loadGLTF() and drawn on a
// real GPU; tests/e2e/run.mjs reads window.__draco. The light comes evenly from everywhere, so
// what is read back is each square's own colour, and the packed models are held, pixel by
// pixel, against the plain one.

import { createRenderer, createLights, readPixels, Node, Camera, loadGLTF } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 256, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend };
  const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false); lights.sky('#000000', '#000000', 0); lights.sun([0, 1, 0], '#ffffff', 0); lights.ambient('#ffffff', Math.PI);
  const camera = new Camera(); camera.perspective(20, 1, 0.5, 60); camera.place([0, 0, 10], [0, 0, 0]);
  try {
    const shots = {};
    for (const name of ['plain', 'standard', 'valence', 'big']) {
      const t0 = performance.now(), model = await loadGLTF(`./${name}.glb`, { lights }), ms = Math.round(performance.now() - t0), g = model.find('squares').geometry, root = new Node();
      root.add(model.scene);
      renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
      const px = readPixels(renderer).data.slice(), at = (q) => { const p = camera.project(q), i = (((1 - p[1]) * H / 2) | 0) * W * 4 + (((p[0] + 1) * W / 2) | 0) * 4; return [px[i], px[i + 1], px[i + 2]]; };
      let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 24) lit++;
      // the middle of each of the eight by six squares
      const squares = []; if (name !== 'big') for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) squares.push(at([((i + 0.5) / 8) * 2.4 - 1.2, ((j + 0.5) / 6) * 1.8 - 0.9, 0]));
      shots[name] = px;
      out[name] = { ms, points: g.attributes.position.data.length / 3, triangles: g.index.data.length / 3, lit, squares };
      if (name !== 'plain' && name !== 'big') { let differ = 0, worst = 0; for (let i = 0; i < px.length; i += 4) { const d = Math.max(Math.abs(px[i] - shots.plain[i]), Math.abs(px[i + 1] - shots.plain[i + 1]), Math.abs(px[i + 2] - shots.plain[i + 2])); if (d > 6) differ++; if (d > worst) worst = d; } out[name].differ = differ; out[name].worst = worst; }
      model.dispose();
    }
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__draco = out;
})();
