// The culling bench: four thousand boxes drawn in copies round an eye, half of them behind it,
// and a wall that hides the left of what is in front. Drawn on a real GPU with and without
// culling; the pictures are compared and the number of copies drawn is read back.
// tests/e2e/run.mjs reads window.__cull.

import { createRenderer, createLights, readPixels, basic, box, normals, Node, Camera, Geometry, cullCopies, occluders } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 160, H = 160, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(); lights.noShadows(renderer);
  const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
  // the copies: a grid of 64 × 64 small boxes at the height of the eye, two apart across and four apart in depth
  const SIDE = 64, N = SIDE * SIDE, places = new Float32Array(N * 16), at = [];
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const k = (j * SIDE + i) * 16, x = (i - 31.5) * 2, z = (j - 31.5) * 4;
    places[k] = places[k + 5] = places[k + 10] = places[k + 15] = 1; places[k + 12] = x; places[k + 13] = 1; places[k + 14] = z;
    at.push([x, 1, z]);
  }
  const small = box(0.5, 0.5, 0.5), copiesGeo = new Geometry({ attributes: { position: { data: small }, normal: { data: normals(small) }, instanceMatrix: { data: places, size: 16, instanced: true } }, instances: N });
  const copies = new Node(copiesGeo, basic(lights, { color: '#ffcc00' }));
  const wall = new Node(shape(box(40, 20, 1)), basic(lights, { color: '#2255ff' })); wall.position = [-20.5, 1, -10];
  const root = new Node(); root.add(copies); root.add(wall);
  const camera = new Camera(); camera.perspective(60, 1, 0.1, 300); camera.place([0, 1, 0], [0, 1, -1]);
  const picture = (cam = camera) => { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, cam); renderer.flush(); return readPixels(renderer).data; };
  const yellow = (px) => { let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 180 && px[i + 1] > 140 && px[i + 2] < 90) n++; return n; };
  const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++; return n; };
  // the same test the culling makes, worked out here: the ball round a copy against the six sides of the picture
  const inside = (cam) => {
    const m = cam.viewProjection, r = Math.hypot(0.25, 0.25, 0.25); let n = 0, right = 0;
    for (const p of at) {
      let ok = true;
      for (let s = 0; s < 6 && ok; s++) { const k = s >> 1, g = s & 1 ? -1 : 1, x = m[3] + g * m[k], y = m[7] + g * m[4 + k], z = m[11] + g * m[8 + k], w = m[15] + g * m[12 + k], l = Math.hypot(x, y, z); if ((x * p[0] + y * p[1] + z * p[2] + w) / l < -r) ok = false; }
      if (ok) { n++; if (p[0] > 1) right++; }
    }
    return [n, right];
  };
  const out = { backend: renderer.backend, copies: N };

  const plain = picture();
  out.plain = { yellow: yellow(plain) };
  [out.inside, out.insideRight] = inside(camera);

  // only what is in the picture
  const cull = cullCopies(renderer, copies);
  cull.update(camera);
  const framed = picture();
  out.framed = { drawn: await cull.drawn(), differs: differ(plain, framed), count: cull.count() };

  // and not what the wall hides
  const hides = occluders(renderer);
  hides.draw(root, camera); cull.update(camera, hides);
  const hidden = picture();
  out.hidden = { drawn: await cull.drawn(), differs: differ(plain, hidden), ready: hides.ready };
  // the wall named as the one thing that hides
  hides.draw(root, camera, [wall]); cull.update(camera, hides);
  out.named = { drawn: await cull.drawn(), differs: differ(plain, picture()) };
  // the wall gone: nothing hides anything
  wall.visible = false;
  hides.draw(root, camera); cull.update(camera, hides);
  const open = picture();
  out.open = { drawn: await cull.drawn(), yellow: yellow(open) };
  wall.visible = true;

  // twice in one frame with two eyes, each its own count: the second does not undo the first
  const second = new Camera(); second.perspective(60, 1, 0.1, 300); second.place([0, 1, 0], [1, 1, 0]);
  cull.update(camera); renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera);
  cull.update(second);
  renderer.flush();
  out.twice = { first: differ(plain, readPixels(renderer).data), second: await cull.drawn(), secondInside: inside(second)[0] };

  // an eye that looks where there is nothing
  const away = new Camera(); away.perspective(60, 1, 0.1, 300); away.place([0, 1, 200], [0, 1, 300]);
  cull.update(away);
  out.away = { drawn: await cull.drawn(), yellow: yellow(picture(away)) };

  // the whole mesh moved far aside: its node's own place counts
  copies.position = [5000, 0, 0]; root.updateWorld(null);
  cull.update(camera);
  out.moved = { drawn: await cull.drawn() };
  copies.position = [0, 0, 0]; root.updateWorld(null);

  // put back as it was
  cull.dispose(); hides.dispose();
  out.after = { differs: differ(plain, picture()), layers: copies.layers, children: copies.children.length };

  // a shape with an index, and copies of other sizes: one big enough to reach into the picture from outside it
  {
    const quad = new Geometry({ attributes: { position: { data: new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]) }, normal: { data: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]) }, instanceMatrix: { data: new Float32Array(4 * 16), size: 16, instanced: true } }, index: new Uint16Array([0, 1, 2, 0, 2, 3]), instances: 4 });
    const put = (k, x, z, s) => { const d = quad.attributes.instanceMatrix.data, o = k * 16; d[o] = d[o + 5] = d[o + 10] = s; d[o + 15] = 1; d[o + 12] = x; d[o + 13] = 1; d[o + 14] = z; };
    put(0, 0, -5, 1); put(1, 0, 5, 1); put(2, 30, -5, 1); put(3, 30, -5, 60);        // in front; behind; far to the side; far to the side but sixty wide
    const flags = new Node(quad, basic(lights, { color: '#ffcc00', side: 'double' })), stage = new Node(); stage.add(flags);
    const draw = () => { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(stage, camera); renderer.flush(); return readPixels(renderer).data; };
    const before = draw(), c = cullCopies(renderer, flags);
    c.update(camera);
    const after = draw();
    out.indexed = { drawn: await c.drawn(), differs: differ(before, after), yellow: yellow(after) };
    c.dispose();
  }
  globalThis.__cull = out;
})().catch((e) => { globalThis.__cull = { error: String((e && e.stack) || e) }; });
