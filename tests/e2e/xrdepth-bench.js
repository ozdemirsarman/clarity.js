// The depth bench: a red ball two metres from the eye, drawn on a real GPU into a picture cleared
// to nothing, as a headset's is in AR, with a headset made up here that says how far the real
// room is at each pixel: a metre in the top left quarter of the view (something real is in front
// of the ball there), five metres to the right (behind it), and nothing measured at the bottom
// left. tests/e2e/run.mjs reads window.__xrdepth: the ball must not be seen where the real thing
// is in front, and the picture must stay clear there. The depth comes each way a headset hands it
// over: numbers the page reads (two bytes each, or floats), and on WebGL2 the browser's own
// texture (two bytes in two channels; a layer for each eye holding a depth buffer of its own).

import { createRenderer, createLights, readPixels, basic, sphere, normals, Node, Camera, Geometry, xrDepth } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';
import { signal } from '@ozsarman/clarityjs/runtime';

(async () => {
  const W = 128, H = 128, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas, { alpha: true }) : createRenderer(canvas, { preserveDrawingBuffer: true, alpha: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend, runs: {} };
  try {
    const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false);
    const camera = new Camera(); camera.perspective(60, 1, 0.1, 50); camera.place([0, 1.2, 3], [0, 1.2, 0]);
    const root = new Node(), origin = new Node(); root.add(origin);
    const p = sphere(0.9, 3), ball = new Node(new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p, 180) } } }), basic(lights, { color: '#ff0000' }));
    ball.position = [0, 1.2, 1];                         // its middle two metres from the eye, its front 1.1
    root.add(ball);
    // how far the room is, column and row from the top left of an 8 × 8 picture
    const metres = (col, row) => (col < 4 && row < 4 ? 1 : col < 4 ? 0 : 5);
    const view = { eye: 'left', projectionMatrix: camera.projection };
    let hear = null;
    const session = { depthUsage: null, depthDataFormat: null };
    const xr = { origin, renderer, camera, scene: root, presenting: signal(true), wanted: [], want(f, init) { xr.wanted.push(f); xr.init = init; return xr; }, onFrame(fn) { hear = fn; return () => { hear = null; }; }, views: [view], view, session };
    const N = 8, IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const numbers = (format) => {
      if (format === 'float32') { const f = new Float32Array(N * N); for (let i = 0; i < N * N; i++) f[i] = metres(i % N, i / N | 0); return f; }
      const u = new Uint16Array(N * N); for (let i = 0; i < N * N; i++) u[i] = metres(i % N, i / N | 0) * 1000; return u;
    };
    const gl = renderer.gl;
    const WAYS = {
      'numbers, two bytes': { usage: 'cpu-optimized', format: 'luminance-alpha', info: () => ({ width: N, height: N, rawValueToMeters: 0.001, normDepthBufferFromNormView: { matrix: IDENTITY }, data: numbers('luminance-alpha').buffer, getDepthInMeters: (x, y) => metres(x * N | 0, y * N | 0) }) },
      'numbers, floats': { usage: 'cpu-optimized', format: 'float32', info: () => ({ width: N, height: N, rawValueToMeters: 1, normDepthBufferFromNormView: { matrix: IDENTITY }, data: numbers('float32').buffer }) },
    };
    if (gl) {
      // the browser's own texture: two bytes of each number in the first and last channels
      const la = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, la);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, N, N, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, new Uint8Array(numbers('luminance-alpha').buffer));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      WAYS['a texture, two bytes'] = { usage: 'gpu-optimized', format: 'luminance-alpha', info: () => ({ width: N, height: N, rawValueToMeters: 0.001, normDepthBufferFromNormView: { matrix: IDENTITY }, texture: la, textureType: 'texture-2d', imageIndex: null }) };
      // a layer for each eye, each a depth buffer made with a near of 10 cm and no far: this eye's is the second layer, the first says "nothing in front"
      const near = 0.1, arr = gl.createTexture(), layers = new Float32Array(N * N * 2);
      for (let i = 0; i < N * N; i++) { const m = metres(i % N, i / N | 0); layers[i] = 1 - near / 40; layers[N * N + i] = m > 0 ? 1 - near / m : 1 - near / 40; }
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R32F, N, N, 2, 0, gl.RED, gl.FLOAT, layers);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.bindTexture(gl.TEXTURE_2D, null);
      WAYS['a layer of a depth buffer'] = { usage: 'gpu-optimized', format: 'float32', info: () => ({ width: N, height: N, rawValueToMeters: 1, normDepthBufferFromNormView: { matrix: IDENTITY }, texture: arr, textureType: 'texture-array', imageIndex: 1, depthNear: near, depthFar: Infinity }) };
    }
    let way = null;
    globalThis.XRWebGLBinding = class { constructor(s, g) { out.boundTo = g === gl; } getDepthInformation() { return way.info(); } };
    const frame = { getDepthInformation: () => way.info() };
    const where = (q) => { const c = camera.project(q); return [Math.round((c[0] + 1) * W / 2), Math.round((1 - c[1]) * H / 2)]; };
    const look = () => {
      hear?.(frame, {}); root.updateWorld(null);
      renderer.setTarget(null); renderer.clear(0, 0, 0, 0); renderer.render(root, camera); renderer.flush();
      const px = readPixels(renderer).data, at = (q) => { const [x, y] = where(q), i = (y * W + x) * 4; return [px[i], px[i + 1], px[i + 2], px[i + 3]]; };
      // four points on the ball's face, one in each quarter of the view, and three beside the ball: where the room is near, far, and not measured
      return { topLeft: at([-0.35, 1.55, 1.7]), topRight: at([0.35, 1.55, 1.7]), bottomLeft: at([-0.35, 0.85, 1.7]), bottomRight: at([0.35, 0.85, 1.7]), beside: at([-1.0, 2.15, 1]), far: at([1.0, 0.25, 1]), unmeasured: at([-1.0, 0.25, 1]) };
    };
    out.open = look();                                   // no depth: the whole ball
    const depth = xrDepth(xr);
    out.wanted = xr.wanted.slice(); out.init = xr.init;
    out.before = look(); out.activeBefore = depth.active.peek();      // the session was not given depth: the whole ball still
    for (const [name, w] of Object.entries(WAYS)) {
      way = w; session.depthUsage = w.usage; session.depthDataFormat = w.format;
      const r = out.runs[name] = look();
      r.active = depth.active.peek(); r.usage = depth.usage; r.read = depth.metres(0.2, 0.2);
    }
    way = WAYS['numbers, two bytes']; session.depthUsage = way.usage; session.depthDataFormat = way.format;
    depth.show = 1;
    out.shown = look();                                  // drawn as well: it shows wherever nothing of the scene is in front of it
    depth.stop();
    session.depthUsage = null;
    out.gone = look();
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__xrdepth = out;
})();
