// The virtual geometry bench: a bumpy ball of two hundred thousand triangles, cut into
// clusters in the page, drawn whole and drawn as virtual geometry from near and from far on a
// real GPU. The two pictures are compared and the number of triangles drawn is read back.
// tests/e2e/run.mjs reads window.__virtual.

import { createRenderer, createLights, readPixels, standard, sphere, Node, Camera, Geometry, buildClusters, cutOf, createVirtual, CLUSTER, packClusters, loadClusters } from '@clarity-js/gl';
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
  // ── the same mesh packed into a file and fetched piece by piece: a server made up here answers each request for a range of
  // bytes a moment later. From far it is whole with the first page alone; coming near, the pages the eye needs arrive and the
  // picture becomes the one the mesh in memory gives; what the eye does not need is never fetched ──
  {
    const t1 = performance.now(), file = packClusters(data), packed = Math.round(performance.now() - t1);
    let requests = 0, sent = 0;
    const fetch = (url, options) => new Promise((done) => { const m = /bytes=(\d+)-(\d+)/.exec(options.headers.Range), from = +m[1], to = Math.min(+m[2] + 1, file.length); requests++; sent += to - from; setTimeout(() => done({ ok: true, status: 206, arrayBuffer: async () => file.slice(from, to).buffer }), 4); });
    const streamed = await loadClusters('/rock.clusters', { fetch }), st = streamed.stream, sv = createVirtual(renderer, streamed, material), rootStream = new Node();
    rootStream.add(sv.node); rootStream.updateWorld(null);
    const o = out.stream = { file: file.length, packed, pages: st.pages, first: { requests, bytes: st.bytes, loaded: st.loaded } };
    const view = async (distance) => {
      camera.perspective(40, 1, 0.05, 400); camera.place([0, 0, distance], [0, 0, 0]);
      virt.error = sv.error = 1;
      virt.update(camera); const a = shot(rootVirt), want = (await virt.drawn()).triangles;
      // the first picture from here, with what has come so far; then pictures until nothing more comes
      sv.update(camera); const early = shot(rootStream), earlyDrawn = (await sv.drawn()).triangles, earlyLoaded = st.loaded, holes = compare(a, early);
      for (let i = 0; i < 4000; i++) { const had = st.loaded; sv.update(camera); await new Promise((r) => setTimeout(r, 6)); if (st.loaded === had && st.idle) break; }
      sv.update(camera); const b = shot(rootStream), drawn = (await sv.drawn()).triangles;
      return { distance, want, early: { drawn: earlyDrawn, loaded: earlyLoaded, holes: holes.holes, extra: holes.extra, covered: holes.covered }, drawn, loaded: st.loaded, bytes: st.bytes, requests, ...compare(a, b) };
    };
    o.far = await view(80); o.mid = await view(8); o.near = await view(1.6);
    await st.whole(); sv.update(camera); shot(rootStream);
    o.all = { loaded: st.loaded, bytes: st.bytes, sent };
    sv.dispose();
  }
  virt.dispose();
  globalThis.__virtual = out;
})().catch((e) => { globalThis.__virtual = { error: String((e && e.stack) || e) }; });
