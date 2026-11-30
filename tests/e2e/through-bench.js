// The see-through bench: panes of glass over a white wall, drawn through
// createLens({ passes: [transparency()] }) on a real GPU and read back. tests/e2e/run.mjs reads
// window.__through. Colours are plain (given as light), the film curve is off, and what is read
// back is turned into light again: a red pane of opacity 0.5 over white is [1, 0.5, 0.5].

import { createRenderer, createLights, readPixels, basic, standard, box, plane, normals, Node, Camera, Geometry, createLens, transparency } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 128, H = 128, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false);
  const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
  const mesh = (p, color, at, more = {}) => { const n = new Node(shape(p), basic(lights, { color, side: 'double', ...more })); n.position = at; return n; };
  const light = (v) => { const c = v / 255; return +(c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)).toFixed(4); };
  const camera = new Camera(); camera.perspective(40, 1, 0.5, 60); camera.place([0, 0, 6], [0, 0, 0]);
  const where = (p) => { const m = camera.viewProjection, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * W, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * H]; };
  // pictures of a scene through a lens: with the pass, the first picture (things are taken over after it) and the third; without, one
  const look = (root, points, on, pictures = 3) => {
    const lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes: on ? [transparency({ range: 12 })] : [] })({ renderer, scene: root, camera, lights, background: () => [0, 0, 0] });
    lens.setPixelRatio(1); lens.setSize(W, H);
    const read = () => { renderer.flush(); const px = readPixels(renderer).data, out = { bytes: 0 }; for (let i = 0; i < px.length; i += 4) out.bytes = (out.bytes * 31 + px[i] * 65536 + px[i + 1] * 256 + px[i + 2]) >>> 0; for (const k in points) { const [x, y] = where(points[k]), j = ((y | 0) * W + (x | 0)) * 4; out[k] = [light(px[j]), light(px[j + 1]), light(px[j + 2])]; } return out; };
    lens.render(0); const first = read();
    for (let i = 1; i < pictures; i++) lens.render(0);
    const last = read(); last.first = first;
    lens.dispose();
    return last;
  };
  const wall = () => mesh(box(12, 12, 0.2), [1, 1, 1], [0, 0, -5]);
  const out = { backend: renderer.backend, float: renderer.floatTargets };

  // ── one pane, and two that overlap: red further, blue nearer, each covering half ──
  {
    const build = (redFirst) => { const root = new Node(), red = mesh(plane(3, 3), [1, 0, 0], [-0.6, 0, -3], { opacity: 0.5 }), blue = mesh(plane(3, 3), [0, 0, 1], [0.6, 0, -1.5], { opacity: 0.5 }); red.order = redFirst ? 0 : 1; blue.order = redFirst ? 1 : 0; root.add(wall(), red, blue); return { root, red, blue }; };
    const points = { red: [-1.7, 0, -3], both: [0, 0, -1.5], blue: [1.3, 0, -1.5], wall: [3.2, 2.4, -5] };
    out.plain = { rightOrder: look(build(true).root, points, false), wrongOrder: look(build(false).root, points, false) };
    out.sums = { rightOrder: look(build(true).root, points, true), wrongOrder: look(build(false).root, points, true) };
    // a pane's opacity changed between pictures is there in the next one; made solid, it is a solid thing again
    const s = build(true), lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes: [transparency({ range: 12 })] })({ renderer, scene: s.root, camera, lights, background: () => [0, 0, 0] });
    lens.setPixelRatio(1); lens.setSize(W, H); lens.render(0); lens.render(0);
    const at = (p) => { renderer.flush(); const px = readPixels(renderer).data, [x, y] = where(p), j = ((y | 0) * W + (x | 0)) * 4; return [light(px[j]), light(px[j + 1]), light(px[j + 2])]; };
    s.red.material.set({ opacity: 0.25 }); lens.render(0); const fainter = at(points.red);
    s.red.material.set({ opacity: 1 }); lens.render(0); lens.render(0); const solid = at(points.red);
    out.changed = { fainter, solid, layers: s.red.layers };
    lens.dispose(); out.after = { layers: s.blue.layers };
  }

  // ── a solid box in front of part of a pane, another behind it ──
  {
    const root = new Node();
    root.add(wall(), mesh(plane(4, 3), [1, 0, 0], [0, 0, -2], { opacity: 0.5 }), mesh(box(1, 1, 1), [0, 1, 0], [-1, 0, -0.5]), mesh(box(1, 1, 1), [0, 0, 1], [1, 0, -3.5]));
    out.solid = look(root, { front: [-1, 0, 0], behind: [1, 0, -2], pane: [0, 1, -2] }, true);
  }

  // ── two panes that cross: each is in front of the other on one side ──
  {
    const build = () => { const root = new Node(), red = mesh(plane(4, 2.4), [1, 0, 0], [0, 0, -1], { opacity: 0.6 }), blue = mesh(plane(4, 2.4), [0, 0, 1], [0, 0, -1], { opacity: 0.6 }); red.rotation = [0, 0.5, 0]; blue.rotation = [0, -0.5, 0]; red.order = 0; blue.order = 1; root.add(wall(), red, blue); return root; };
    const points = { left: [-1.2, 0, -1], right: [1.2, 0, -1] };
    out.crossing = { plain: look(build(), points, false), sums: look(build(), points, true) };
  }

  // ── with the package's own lights: a lit pane is the colour it was, and light that is added stays ──
  {
    const lamps = createLights(); lamps.noShadows(renderer); lamps.toScreen(false); lamps.sky('#ffffff', '#ffffff', 0.4); lamps.sun([2, 3, 6], '#ffffff', 1.5);
    const build = () => { const root = new Node(), back = new Node(shape(box(12, 12, 0.2)), standard(lamps, { color: '#ffffff', roughness: 1 })), pane = new Node(shape(plane(3, 3)), standard(lamps, { color: '#ff3020', roughness: 0.6, opacity: 0.5, side: 'double' })), glow = new Node(shape(plane(1, 1)), basic(lamps, { color: [0.2, 0.2, 0.2], blend: 'add', side: 'double' })); back.position = [0, 0, -5]; pane.position = [-0.5, 0, -2]; glow.position = [1.6, 1.4, -1]; root.add(back, pane, glow); return root; };
    const through = (on) => { const lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes: on ? [transparency()] : [] })({ renderer, scene: build(), camera, lights: lamps, background: () => [0, 0, 0] }); lens.setPixelRatio(1); lens.setSize(W, H); lens.render(0); lens.render(0); lens.render(0); renderer.flush(); const px = readPixels(renderer).data, at = (p) => { const [x, y] = where(p), j = ((y | 0) * W + (x | 0)) * 4; return [light(px[j]), light(px[j + 1]), light(px[j + 2])]; }; const r = { pane: at([-1.2, 0, -2]), glow: at([1.6, 1.4, -1]), wall: at([2.6, -2, -5]) }; lens.dispose(); return r; };
    out.lit = { plain: through(false), sums: through(true) };
  }
  globalThis.__through = out;
})().catch((e) => { globalThis.__through = { error: String((e && e.stack) || e) }; });
