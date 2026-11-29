// The virtual geometry bench: a bumpy ball of two hundred thousand triangles, cut into
// clusters in the page, drawn whole and drawn as virtual geometry from near and from far on a
// real GPU. The two pictures are compared and the number of triangles drawn is read back.
// tests/e2e/run.mjs reads window.__virtual.

import { createRenderer, createLights, readPixels, standard, sphere, Node, Camera, Geometry, buildClusters, cutOf, createVirtual, CLUSTER } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 256, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(); lights.noShadows(renderer); lights.sky('#bcd4ff', '#50463c', 0.6); lights.sun([3, 5, 4], '#ffffff', 2.2);
  // a ball with bumps: every corner pushed in or out by where it is
  const rock = sphere(1, 100);
  for (let i = 0; i < rock.length; i += 3) {
    const x = rock[i], y = rock[i + 1], z = rock[i + 2], r = 1 + 0.08 * Math.sin(5 * x) * Math.sin(4 * y + 1) * Math.sin(6 * z + 2) + 0.03 * Math.sin(17 * x + 3 * y) * Math.cos(13 * z);
    rock[i] = x * r; rock[i + 1] = y * r; rock[i + 2] = z * r;
  }
  const t0 = performance.now(), data = buildClusters(rock), built = performance.now() - t0;
  const out = { backend: renderer.backend, triangles: data.triangles, corners: data.position.length / 3, clusters: data.count, levels: data.levels.map((l) => l.triangles), built: Math.round(built) };

  const material = standard(lights, { color: '#9aa0a8', roughness: 0.8 });
  // the whole mesh, from the same corners: the triangles of the finest clusters
  const whole = new Uint32Array(data.clusters.buffer), fine = data.levels[0].clusters, last = (fine - 1) * CLUSTER;
  const full = new Node(new Geometry({ attributes: { position: { data: data.position }, normal: { data: data.normal } }, index: data.indices.subarray(0, whole[last + 14] + whole[last + 15]) }), material);
  const virt = createVirtual(renderer, data, material);
  const rootFull = new Node(), rootVirt = new Node(); rootFull.add(full); rootVirt.add(virt.node); rootVirt.updateWorld(null);
  const camera = new Camera();
  const shot = (root) => { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush(); return readPixels(renderer).data; };
  const lum = (p, i) => (p[i] + p[i + 1] + p[i + 2]) / 3;
  const compare = (a, b) => {
    let both = 0, holes = 0, extra = 0, sum = 0, worst = 0;
    for (let i = 0; i < a.length; i += 4) {
      const ina = lum(a, i) > 4, inb = lum(b, i) > 4;
      if (ina && inb) { both++; const d = Math.abs(lum(a, i) - lum(b, i)); sum += d; if (d > worst) worst = d; } else if (ina) holes++; else if (inb) extra++;
    }
    return { covered: both + holes, holes, extra, mean: both ? Math.round(sum / both * 100) / 100 : 0, worst: Math.round(worst) };
  };
  // what the page itself would choose for this eye (the question in clusters.js), to hold the GPU's answer against
  const asked = (pixels) => { let n = 0; cutOf(data, camera.position, { pixels, scale: camera.projection[5] * H / 2, near: camera.near, visit: (i) => { n += whole[i * CLUSTER + 15] / 3; } }); return n; };
  const look = async (distance, pixels = 1, aim = [0, 0, 0]) => {
    camera.perspective(40, 1, 0.05, 400); camera.place([0, 0, distance], aim);
    virt.error = pixels;
    const a = shot(rootFull);
    virt.update(camera);
    const b = shot(rootVirt), drawn = (await virt.drawn()).triangles;
    return { distance, pixels, drawn, asked: asked(pixels), ...compare(a, b) };
  };
  out.views = [];
  for (const d of [1.6, 3, 8, 24, 80]) out.views.push(await look(d));
  out.loose = await look(3, 4);
  out.tight = await look(3, 0.25);
  // half of it out of the picture: the clusters that are not in it are not drawn
  out.aside = await look(1.6, 1, [1.4, 0, 0]);
  // looking away: nothing
  camera.place([0, 0, 3], [0, 0, 10]); virt.update(camera); shot(rootVirt);
  out.away = (await virt.drawn()).triangles;
  // the node moved, turned and made larger: the same cut for an eye that keeps its place beside it
  virt.node.position = [50, 0, 0]; virt.node.scale = [2, 2, 2]; virt.node.rotation = [0.7, 0.3, 0]; rootVirt.updateWorld(null);
  camera.place([50, 0, 6], [50, 0, 0]); virt.error = 1; virt.update(camera); shot(rootVirt);
  out.moved = (await virt.drawn()).triangles;
  virt.node.position = [0, 0, 0]; virt.node.scale = [1, 1, 1]; virt.node.rotation = [0, 0, 0]; rootVirt.updateWorld(null);
  // a camera with no perspective: one level of detail all over, by how large the picture draws it
  camera.ortho(-1.5, 1.5, -1.5, 1.5, 0.1, 100); camera.place([0, 0, 5], [0, 0, 0]);
  { const a = shot(rootFull); virt.update(camera); const b = shot(rootVirt); out.flat = { drawn: (await virt.drawn()).triangles, ...compare(a, b) }; }
  camera.ortho(-15, 15, -15, 15, 0.1, 100); camera.place([0, 0, 5], [0, 0, 0]);
  virt.update(camera); shot(rootVirt); out.flatFar = (await virt.drawn()).triangles;
  virt.dispose();
  globalThis.__virtual = out;
})().catch((e) => { globalThis.__virtual = { error: String((e && e.stack) || e) }; });
