// Baked light on a real GPU: a floor and a box under the sun and the sky, baked in the page, then drawn
// with the lightmap. The box's shadow is on the floor; moving the sun afterwards changes nothing on the
// baked floor (mode all), while a mesh that was not baked still follows it. tests/e2e/run.mjs reads window.__bake.

import { createRenderer, createLights, readPixels, standard, box, ground, normals, Node, Camera, Geometry, bakeLighting } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const out = {};
  try {
    const W = 160, H = 160, canvas = document.createElement('canvas');
    document.body.appendChild(canvas);
    const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
    renderer.setSize(W, H);
    out.backend = renderer.backend;
    const lights = createLights(); lights.noShadows(renderer); lights.toScreen(true);
    lights.sky('#ffffff', '#000000', 0.5); lights.sun([-4, 10, 3], '#ffffff', 2);
    const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
    const root = new Node();
    const floor = new Node(shape(ground(10, 10)), standard(lights, { color: '#ffffff' }));
    const crate = new Node(shape(box(2, 2, 2)), standard(lights, { color: '#808080' })); crate.position = [0, 1, 0];
    const ball = new Node(shape(box(0.6, 0.6, 0.6)), standard(lights, { color: '#ffffff' })); ball.position = [-3, 0.3, 3]; ball.bake = false;      // a thing that moves: not baked
    root.add(floor, crate, ball);
    const camera = new Camera(); camera.perspective(50, 1, 0.1, 100); camera.place([0, 14, 0.01], [0, 0, 0]);
    const t0 = performance.now();
    const baked = await bakeLighting(root, { lights, texels: 8, samples: 48, bounces: 1 });
    out.ms = Math.round(performance.now() - t0); out.stats = baked.stats;
    baked.apply();
    const picture = () => { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush(); return readPixels(renderer).data; };
    // where a point of the floor lands on the screen
    const px = (x, z) => { const p = camera.project([x, 0, z]); return [Math.round((p[0] * 0.5 + 0.5) * W), Math.round((0.5 - p[1] * 0.5) * H)]; };
    const lum = (d, [x, y]) => { const i = (y * W + x) * 4; return d[i] + d[i + 1] + d[i + 2]; };
    const a = picture();
    out.open = lum(a, px(-3.5, -3.5)); out.shadow = lum(a, px(1.4, 0.2)); out.ballTop = lum(a, px(-3, 3));
    lights.sun([4, 10, -3], '#ffffff', 0.2);              // the sun moves and dims
    const b = picture();
    out.openAfter = lum(b, px(-3.5, -3.5)); out.shadowAfter = lum(b, px(1.4, 0.2)); out.ballTopAfter = lum(b, px(-3, 3));
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__bake = out;
})();
