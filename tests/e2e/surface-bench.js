// The surface bench: flat squares facing the eye, each wearing a material, drawn on a real GPU
// and read back. tests/e2e/run.mjs asks for one square at a time through window.__surface.

import { createRenderer, createLights, readPixels, textured, standard, Texture, Node, Camera, Geometry } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 128, H = 128, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const camera = new Camera();
  camera.ortho(-1, 1, -1, 1, 0.1, 20); camera.place([0, 0, 5], [0, 0, 0]);
  // a square of two triangles facing +z, with picture coordinates from 0 to 1 (the left half of a picture is its first column)
  const square = () => new Geometry({ attributes: { position: { data: new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]) }, normal: { data: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]) }, uv: { data: new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), size: 2 } } });
  // a picture of two columns: the left one `a`, the right one `b` (red, green, blue, alpha as bytes)
  const halves = (a, b, format = 'rgba8') => new Texture({ width: 2, height: 1, data: new Uint8Array([...a, ...b]), format, filter: 'nearest' });
  const lightsOf = ({ sky = 0, sun = 0 } = {}) => { const l = createLights(); l.noShadows(renderer); l.sky('#ffffff', '#ffffff', sky); l.sun([0, 0, 5], '#ffffff', sun); return l; };
  // how bright the left and the right half are drawn (0 … 255, the middle of each)
  const look = (mat) => {
    const root = new Node(); root.add(new Node(square(), mat));
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data, at = (x, y) => { const i = (y * W + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    return { left: at(32, 64), right: at(96, 64) };
  };
  const out = { backend: renderer.backend };
  // how open a point is to the light from all round: the left half of the map says "a crease" (0), the right half "open" (255)
  {
    const map = halves([0, 0, 0, 255], [255, 0, 0, 255]), sky = lightsOf({ sky: 1 }), sun = lightsOf({ sun: 2 });
    out.occlusion = {
      sky: look(textured(sky, { color: '#ffffff', occlusionMap: map })),
      half: look(textured(sky, { color: '#ffffff', occlusionMap: map, occlusionStrength: 0.5 })),
      none: look(textured(sky, { color: '#ffffff', occlusionMap: map, occlusionStrength: 0 })),
      sun: look(textured(sun, { color: '#ffffff', occlusionMap: map })),
      plain: look(standard(sky, { color: '#ffffff' })),
    };
  }
  globalThis.__surface = out;
})().catch((e) => { globalThis.__surface = { error: String((e && e.stack) || e) }; });
