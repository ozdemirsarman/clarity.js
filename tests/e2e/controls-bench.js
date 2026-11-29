// The controls bench: a camera with no perspective, and cameras held on foot, in flight and over
// a map, on a real canvas with a real mouse and keyboard (tests/e2e/run.mjs sends them and reads
// window.__ctl). The canvas is 300 × 300 at the top left of the page, one pixel a point.

import { createRenderer, createLights, readPixels, basic, box, ground, normals, Node, Camera, Geometry, orthographic, createOrbit, createWalk, createFly, createMap } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 300, H = 300, canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:300px;outline:none';
  document.body.style.margin = '0'; document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(); lights.noShadows(renderer);
  const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
  const mesh = (p, color, at = [0, 0, 0]) => { const n = new Node(shape(p), basic(lights, { color })); n.position = at; return n; };
  const camera = new Camera();
  // a white box two units wide, alone; and a ground with things standing on it
  const alone = new Node(); alone.add(mesh(box(2, 2, 2), '#ffffff'));
  const land = new Node(); land.add(mesh(ground(60), '#303840')); land.add(mesh(box(1, 2, 1), '#ff4040', [3, 1, -2])); land.add(mesh(box(1, 1, 1), '#40ff40', [-4, 0.5, 1])); land.add(mesh(box(1, 3, 1), '#4060ff', [0, 1.5, -8]));
  let root = alone, control = null, flat = null;
  const draw = () => { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush(); };
  // how many pixels of the middle row are white
  const width = () => { draw(); const px = readPixels(renderer).data; let n = 0; for (let x = 0; x < W; x++) if (px[((H >> 1) * W + x) * 4] > 200 && px[((H >> 1) * W + x) * 4 + 2] > 200) n++; return n; };
  const stand = (fov, eye, to) => { camera.perspective(fov, 1, 0.1, 500); camera.place(eye, to); };
  let last = 0;
  const loop = (t) => { const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; if (control) { control.update(dt); draw(); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const out = {
    backend: renderer.backend,
    // the camera with no perspective, by itself
    ortho() {
      const r = {};
      root = alone; control?.dispose(); control = null; flat?.dispose(); flat = null;
      stand(40, [0, 0, 10], [0, 0, 0]); r.near = width();
      camera.place([0, 0, 20], [0, 0, 0]); r.far = width();
      flat = orthographic(camera, { height: 4 });
      camera.place([0, 0, 10], [0, 0, 0]); r.flatNear = width();
      camera.place([0, 0, 30], [0, 0, 0]); r.flatFar = width();
      flat.height = 2; r.larger = width();
      camera.place([6, 6, 6], [0, 0, 0]); r.aslant = width();           // from a corner: the box is drawn, wider across its diagonal
      flat.dispose(); flat = null; camera.place([0, 0, 20], [0, 0, 0]); r.back = width();
      return r;
    },
    use(kind) {
      control?.dispose(); control = null; flat?.dispose(); flat = null; last = 0;
      if (kind === 'orbit') { root = alone; stand(40, [0, 0, 10], [0, 0, 0]); flat = orthographic(camera); control = createOrbit(camera, canvas, { damping: 0 }); }
      if (kind === 'map') { root = land; stand(40, [0, 14, 14], [0, 0, 0]); control = createMap(camera, canvas, { damping: 0, minDistance: 3, maxDistance: 80 }); }
      if (kind === 'walk') { root = land; stand(60, [0, 1.6, 5], [0, 1.6, 0]); control = createWalk(camera, canvas, { damping: 0, speed: 4 }); }
      if (kind === 'fly') { root = land; stand(60, [0, 5, 5], [0, 5, 0]); control = createFly(camera, canvas, { damping: 0, speed: 6 }); }
      control.update(0); draw();
      return kind;
    },
    width,
    state() { const c = control; return { at: Array.from(camera.position), yaw: c.yaw, pitch: c.pitch, azimuth: c.azimuth, polar: c.polar, distance: c.distance, target: c.target, moving: c.moving, flat: camera.isOrtho, now: performance.now(), focused: document.activeElement === canvas }; },
    // the point of the ground under a pixel, and the pixel a point of the world is drawn at
    under(x, y) { const p = camera.toGround(x / (W / 2) - 1, 1 - y / (H / 2), 0, [0, 0, 0]); return p && Array.from(p); },
    shown(p) { const s = camera.project(p); return [(s[0] + 1) * W / 2, (1 - s[1]) * H / 2]; },
    // what colour the middle of the picture is
    middle() { draw(); const px = readPixels(renderer).data, i = ((H >> 1) * W + (W >> 1)) * 4; return [px[i], px[i + 1], px[i + 2]]; },
  };
  globalThis.__ctl = out;
})().catch((e) => { globalThis.__ctl = { error: String((e && e.stack) || e) }; });
