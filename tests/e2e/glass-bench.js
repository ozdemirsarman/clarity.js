// The glass bench: a wall that is white on the left and black on the right, and a pane of glass
// in front of it, drawn through createLens({ passes: [refraction()] }) on a real GPU and read
// back. tests/e2e/run.mjs reads window.__glass. Colours are plain (given as light), the film
// curve is off, and what is read back is turned into light again.

import { createRenderer, createLights, readPixels, basic, standard, box, plane, normals, Node, Camera, Geometry, createLens, glass, refraction, transparency } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 256, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false);
  const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
  const mesh = (p, mat, at = [0, 0, 0]) => { const n = new Node(shape(p), mat); n.position = at; return n; };
  const light = (v) => { const c = v / 255; return +(c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)).toFixed(4); };
  const camera = new Camera(); camera.perspective(40, 1, 0.5, 60); camera.place([0, 0, 0], [0, 0, -1]);
  const F = (H / 2) / Math.tan(20 * Math.PI / 180);                                  // pixels a unit, one unit away
  // the wall: its edge is at x = 0.5, eight units away
  const build = (pane, more = []) => { const root = new Node(); root.add(mesh(box(12, 12, 0.2), basic(lights, { color: [1, 1, 1] }), [-5.5, 0, -8.1]), mesh(box(12, 12, 0.2), basic(lights, { color: [0, 0, 0] }), [6.5, 0, -8.1]), ...more); if (pane) root.add(pane); return root; };
  // glass with nothing of its own to show: only what is seen through it
  const clear = (more) => glass(basic(lights, { color: [0, 0, 0], opacity: 0, side: 'double' }), { edge: 0, ...more });
  const sheet = (mat, turn = 0) => { const n = mesh(plane(2, 1.2), mat, [0, 0, -3]); n.rotation = [0, turn, 0]; return n; };
  const shoot = (root, passes, pictures = 3) => {
    const lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes })({ renderer, scene: root, camera, lights, background: () => [0, 0, 0] });
    lens.setPixelRatio(1); lens.setSize(W, H);
    const read = () => { renderer.flush(); const px = readPixels(renderer).data; const at = (x, y) => { const i = ((y | 0) * W + (x | 0)) * 4; return [light(px[i]), light(px[i + 1]), light(px[i + 2])]; };
      // along a row: where white gives way to black (the first pixel under a half), and how many pixels are neither
      at.edge = (y, x0 = 0, x1 = W, channel = 1) => { let e = -1, soft = 0; for (let x = x0; x < x1; x++) { const v = at(x, y)[channel]; if (e < 0 && v < 0.5) e = x; if (v > 0.06 && v < 0.94) soft++; } return { at: e, soft }; };
      return at; };
    lens.render(0); const first = read();
    for (let i = 1; i < pictures; i++) lens.render(0);
    const last = read(); last.first = first; lens.dispose();
    return last;
  };
  // where the edge is seen outside the pane (a row above it) and through it (a row across its middle)
  const edges = (at) => ({ outside: at.edge(40).at, through: at.edge(128, 60, 196).at, soft: at.edge(128, 60, 196).soft });
  // what the pass says it does, in numbers: for each pixel of the row across the pane's middle, a ray bent once at the
  // surface and gone `thickness` on, and where that is in the picture. → the first pixel through which the black is seen
  const due = (turn, ior, thickness, edge) => {
    const n = [Math.sin(turn), 0, Math.cos(turn)], eta = 1 / ior;
    for (let s = 60; s < 196; s++) {
      const d = [(s + 0.5 - W / 2) / F, 0, -1], l = Math.hypot(d[0], d[2]), v = [d[0] / l, 0, d[2] / l], t = (-3 * n[2]) / (v[0] * n[0] + v[2] * n[2]), P = [v[0] * t, 0, v[2] * t];
      const ci = -(v[0] * n[0] + v[2] * n[2]), k = 1 - eta * eta * (1 - ci * ci), m = eta * ci - Math.sqrt(k), R = [eta * v[0] + m * n[0], 0, eta * v[2] + m * n[2]];
      const x = W / 2 + F * (P[0] + R[0] * thickness) / -(P[2] + R[2] * thickness);
      if (x >= edge) return s;
    }
    return -1;
  };
  const out = { backend: renderer.backend };

  out.plain = edges(shoot(build(null), []));
  // a pane square to the camera: what is behind it is where it was
  out.square = edges(shoot(build(sheet(clear({ ior: 1.5, thickness: 0.6 }))), [refraction()]));
  // turned: what is behind is shifted sideways, by what the bending says; the other way when turned the other way; not at all with glass that does not bend
  out.turned = { ...edges(shoot(build(sheet(clear({ ior: 1.5, thickness: 0.6 }), 0.6)), [refraction()])), due: due(0.6, 1.5, 0.6, out.plain.outside) };
  out.other = { ...edges(shoot(build(sheet(clear({ ior: 1.5, thickness: 0.6 }), -0.6)), [refraction()])), due: due(-0.6, 1.5, 0.6, out.plain.outside) };
  out.thicker = { ...edges(shoot(build(sheet(clear({ ior: 1.5, thickness: 1.2 }), 0.6)), [refraction()])), due: due(0.6, 1.5, 1.2, out.plain.outside) };
  out.denser = { ...edges(shoot(build(sheet(clear({ ior: 2.4, thickness: 0.6 }), 0.6)), [refraction()])), due: due(0.6, 2.4, 0.6, out.plain.outside) };
  out.none = edges(shoot(build(sheet(clear({ ior: 1, thickness: 0.6 }), 0.6)), [refraction()]));
  // a tint, frost, and the glass's own surface
  { const at = shoot(build(sheet(clear({ tint: [1, 0.5, 0.25] }))), [refraction()]); out.tint = { white: at(100, 128), black: at(180, 128), beside: at(100, 40) }; }
  out.frost = edges(shoot(build(sheet(clear({ frost: 0.6 }))), [refraction()]));
  { const at = shoot(build(sheet(glass(basic(lights, { color: [0, 0, 1], opacity: 0.25, side: 'double' }), { edge: 0 }))), [refraction()]); out.own = { white: at(100, 128), black: at(180, 128), first: at.first(100, 128) }; }
  // the glass's own surface shows more where it is seen at a slant: square on a twenty-fifth of it (glass of 1.5), turned far round much more
  { const mat = () => glass(basic(lights, { color: [0, 0, 1], opacity: 0, side: 'double' }), { ior: 1.5, thickness: 0 }); out.slant = { square: shoot(build(sheet(mat())), [refraction()])(100, 128), turned: shoot(build(sheet(mat(), 1.25)), [refraction()])(124, 128) }; }
  // a solid box in front of part of the pane; and the pass for see-through things beside this one
  { const front = mesh(box(0.5, 0.5, 0.5), basic(lights, { color: [0, 1, 0] }), [-0.5, 0, -2]); const at = shoot(build(sheet(clear({ tint: [1, 0.5, 0.25] })), [front]), [refraction()]); out.solid = { box: at(...[W / 2 - 0.5 / 1.75 * F, 128]), pane: at(110, 128) }; }
  { const fog = mesh(plane(0.4, 0.4), basic(lights, { color: [1, 0, 0], opacity: 0.5, side: 'double' }), [-0.6, 0.6, -2.5]); const pane = sheet(clear({ tint: [1, 0.5, 0.25] })); const at = shoot(build(pane, [fog]), [transparency(), refraction()], 4); out.both = { glass: at(100, 128), fog: at(...[W / 2 - 0.6 / 2.5 * F, 128 - 0.6 / 2.5 * F]), layers: pane.layers }; }
  // without the pass: the material as it is (see-through by its opacity, nothing bent)
  out.without = edges(shoot(build(sheet(clear({ ior: 1.5, thickness: 0.6 }), 0.6)), []));
  // glass seen through glass: a small pane (it turns what is behind it green) in front of a large one (orange), the near one put in the scene first.
  // Through both the wall is both colours, one over the other; with one go for all the glass (layers: 1) the near pane shows the wall alone
  {
    const A = [1, 0.5, 0.25], B = [0.5, 1, 0.5];
    const two = () => { const back = mesh(plane(2, 1.2), clear({ tint: A }), [0, 0, -5]), front = mesh(plane(0.8, 0.5), clear({ tint: B }), [-0.3, 0, -3]); const root = build(null, [front, back]); return root; };
    const read = (at) => ({ both: at(100, 128), front: at(52, 128), back: at(100, 92), neither: at(20, 20), black: at(180, 128) });
    out.through = { A, B, layered: read(shoot(two(), [refraction()])), flat: read(shoot(two(), [refraction({ layers: 1 })])) };
    // three panes and two goes: the two furthest share a go (they do not show each other), the nearest sees both
    const three = () => { const root = two(); root.add(mesh(plane(0.4, 0.3), clear({ tint: [0.5, 0.5, 1] }), [-0.2, 0, -2])); return root; };
    out.through.three = shoot(three(), [refraction({ layers: 3 })])(100, 128);
    out.through.twoGoes = shoot(three(), [refraction({ layers: 2 })])(100, 128);
  }
  // the colours part: red is bent less than green and blue more, so the wall's edge is seen in three places through a turned pane
  {
    const at = shoot(build(sheet(clear({ ior: 1.5, thickness: 0.6, dispersion: 8 }), 0.6)), [refraction()]), edge = out.plain.outside;
    out.parted = { red: at.edge(128, 60, 196, 0).at, green: at.edge(128, 60, 196, 1).at, blue: at.edge(128, 60, 196, 2).at, due: { red: due(0.6, 1.4, 0.6, edge), green: due(0.6, 1.5, 0.6, edge), blue: due(0.6, 1.6, 0.6, edge) } };
    const plain = shoot(build(sheet(clear({ ior: 1.5, thickness: 0.6 }), 0.6)), [refraction()]);
    out.parted.without = { red: plain.edge(128, 60, 196, 0).at, blue: plain.edge(128, 60, 196, 2).at };
    // frosted as well: each colour is blurred round its own place
    const frosted = shoot(build(sheet(clear({ ior: 1.5, thickness: 0.6, dispersion: 8, frost: 0.3 }), 0.6)), [refraction()]);
    out.parted.frosted = { red: frosted.edge(128, 60, 196, 0), blue: frosted.edge(128, 60, 196, 2) };
  }
  globalThis.__glass = out;
})().catch((e) => { globalThis.__glass = { error: String((e && e.stack) || e) }; });
