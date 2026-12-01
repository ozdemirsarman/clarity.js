// The many-lamps bench: lamps over a floor, on a real GPU. tests/e2e/run.mjs reads window.__many.
// The same lamps are drawn twice, once as the eight lamps every lit surface adds up and once from
// the cells (many.js): the two pictures must be the same. Then 256 lamps on a grid: every one of
// them lights the floor under it, and the floor between their reaches stays dark. The lights are
// told not to make the picture ready for a screen, so what is read back is light itself.

import { createRenderer, createLights, readPixels, standard, textured, physical, Node, Camera, Geometry, manyLamps } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 384, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend };
  const lights = createLights(); lights.noShadows(renderer); lights._lampless(renderer); lights.toScreen(false); lights.sky('#000000', '#000000', 0); lights.sun([0, 1, 0], '#ffffff', 0);

  // a floor, 40 by 40, facing up
  const s = 20, floor = new Geometry({ attributes: { position: { data: [-s, 0, -s, -s, 0, s, s, 0, s, -s, 0, -s, s, 0, s, s, 0, -s] }, normal: { data: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0] } } });
  const eye = [0, 14, 16], camera = new Camera(); camera.perspective(50, W / H, 0.5, 80); camera.place(eye, [0, 0, 0]);
  const root = new Node(), node = new Node(floor, null); root.add(node);
  const where = (q) => { const p = camera.project(q); return [(p[0] + 1) * W / 2, (1 - p[1]) * H / 2]; };
  const look = (material) => {
    node.material = material;
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data, at = (x, y) => { const i = ((y | 0) * W + (x | 0)) * 4; return [px[i], px[i + 1], px[i + 2]].map((c) => +(c / 255).toFixed(4)); };
    return { at: (q) => at(...where(q)), px };
  };

  try {
    const matte = standard(lights, { color: [0.8, 0.8, 0.8], roughness: 1, metalness: 0 });
    const shiny = standard(lights, { color: [0.6, 0.6, 0.6], roughness: 0.35, metalness: 0 });
    out.none = look(matte).at([0, 0, 0]);
    const many = manyLamps(lights, { most: 300 });

    // ── the same eight lamps, among the eight and from the cells ──
    const eight = [
      ['point', [-6, 1.2, -4], [1, 0.6, 0.3], 3, 5],
      ['point', [-2, 0.8, 2], [0.3, 0.6, 1], 2, 4],
      ['point', [3, 1.5, -1], [1, 1, 1], 4, 6],
      ['point', [7, 1, 5], [0.4, 1, 0.4], 2.5, 0],
      ['spot', [-4, 4, 6], [-4, 0, 6], [1, 0.9, 0.7], 30, 9],
      ['spot', [6, 5, -6], [5, 0, -5], [0.7, 0.8, 1], 40, 10],
      ['point', [0, 2, -9], [1, 0.3, 0.6], 6, 8],
      ['point', [-9, 0.6, 1], [1, 1, 0.5], 1.5, 3],
    ];
    const points = [[-6, 0, -4], [-5, 0, -3], [-2, 0, 2], [-1, 0, 3], [3, 0, -1], [4.5, 0, 0], [7, 0, 5], [-4, 0, 6], [-3.2, 0, 6.5], [5, 0, -5], [0, 0, -9], [1.5, 0, -8], [-9, 0, 1], [0, 0, 0], [9, 0, -8]];
    const put = (to, i, l) => (l[0] === 'spot' ? to.spot(i, l[1], l[2], l[3], l[4], { angle: 28, penumbra: 0.3, reach: l[5] }) : to.point(i, l[1], l[2], l[3], l[4]));
    eight.forEach((l, i) => put(lights, i, l));
    many.count = 0; many.update(camera);
    const asEight = { matte: look(matte), shiny: look(shiny) };
    out.eight = { matte: points.map(asEight.matte.at), shiny: points.map(asEight.shiny.at) };
    for (let i = 0; i < 8; i++) lights.point(i, [0, 0, 0], '#000000', 0);
    eight.forEach((l, i) => put(many, i, l));
    many.count = 8; many.update(camera);
    const asCells = { matte: look(matte), shiny: look(shiny) };
    out.cells = { matte: points.map(asCells.matte.at), shiny: points.map(asCells.shiny.at), stats: many.stats };
    // the whole picture, pixel by pixel: the largest difference
    let most = 0;
    for (let i = 0; i < asEight.matte.px.length; i += 4) for (let k = 0; k < 3; k++) most = Math.max(most, Math.abs(asEight.matte.px[i + k] - asCells.matte.px[i + k]), Math.abs(asEight.shiny.px[i + k] - asCells.shiny.px[i + k]));
    out.mostApart = most;
    out.textured = look(textured(lights, { color: [0.8, 0.8, 0.8], roughness: 1, metalness: 0 })).at(points[4]);
    out.physical = look(physical(lights, { color: [0.8, 0.8, 0.8], roughness: 1, metalness: 0 })).at(points[4]);
    out.matteAt = asCells.matte.at(points[4]);
    out.points = points;

    // ── 256 lamps on a grid of 16 by 16, two apart, each reaching 1.2 ──
    const grid = [];
    for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) grid.push([x * 2 - 15, 0.5, z * 2 - 15]);
    grid.forEach((p, i) => many.point(i, p, i % 3 === 0 ? [1, 0.5, 0.2] : i % 3 === 1 ? [0.2, 0.6, 1] : [1, 1, 1], 1.2, 1.2));
    many.count = grid.length;
    const t0 = performance.now(); many.update(camera); out.binMs = +(performance.now() - t0).toFixed(2);
    const g = look(matte);
    out.grid = { stats: many.stats, under: grid.map((p) => g.at([p[0], 0, p[2]])), between: grid.filter((p, i) => i % 16 < 15 && i < 240 && p[2] >= -5).map((p) => [p[0] + 1, 0, p[2] + 1]).filter((q) => { const c = camera.project(q); return Math.abs(c[0]) < 0.98 && Math.abs(c[1]) < 0.98; }).map(g.at) };      // between: near the eye (far off, a pixel covers more floor than the gap)
    // what a frame of it costs, drawn 30 times
    const f0 = performance.now();
    for (let i = 0; i < 30; i++) { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); }
    renderer.flush(); readPixels(renderer);
    out.frameMs = +((performance.now() - f0) / 30).toFixed(2);
    out.onScreen = grid.map((p) => { const c = camera.project([p[0], 0, p[2]]); return Math.abs(c[0]) < 0.98 && Math.abs(c[1]) < 0.98; });
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__many = out;
})();
