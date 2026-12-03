// The shape bench: the newer shapes, lines with a width, sprites and cut surfaces, drawn on a
// real GPU and read back. tests/e2e/run.mjs reads window.__shape.

import {
  createRenderer, createLights, readPixels, basic, standard, normals, Node, Camera, Geometry, Texture,
  box, capsule, ring, disc, tube, torusKnot, tetrahedron, icosahedron, dodecahedron, polygon, extrude, rotateX, wires,
  catmullRom, createLine, createSprite, clip, textShape,
} from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 128, H = 128, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  const lights = createLights(); lights.noShadows(renderer); lights.sky('#ffffff', '#ffffff', 1);
  const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
  const mesh = (p, color = '#ffffff', at = [0, 0, 0]) => { const n = new Node(shape(p), basic(lights, { color })); n.position = at; return n; };
  // 32 pixels to a unit, seen from the front (or from behind)
  const front = new Camera(); front.ortho(-2, 2, -2, 2, 0.1, 50); front.place([0, 0, 10], [0, 0, 0]);
  const behind = new Camera(); behind.ortho(-2, 2, -2, 2, 0.1, 50); behind.place([0, 0, -10], [0, 0, 0]);
  const draw = (things, camera = front) => {
    const root = new Node(); for (const t of [].concat(things)) root.add(t);
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data;
    const at = (x, y) => { const i = ((y | 0) * W + (x | 0)) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    at.lit = (test = (r, g, b) => r + g + b > 300) => { let n = 0; for (let i = 0; i < px.length; i += 4) if (test(px[i], px[i + 1], px[i + 2])) n++; return n; };
    at.row = (y) => { const out = []; for (let x = 0; x < W; x++) out.push(px[(y * W + x) * 4] > 127 ? 1 : 0); return out; };
    at.col = (x) => { const out = []; for (let y = 0; y < H; y++) out.push(px[(y * W + x) * 4] > 127 ? 1 : 0); return out; };
    return at;
  };
  const sum = (a) => a.reduce((s, v) => s + v, 0), runs = (a) => a.reduce((s, v, i) => s + (v && !a[i - 1] ? 1 : 0), 0);
  const out = { backend: renderer.backend };

  // ── shapes: how much of the picture each covers, from the front and from behind (a solid is closed: the same) ──
  {
    const both = (p) => [draw(mesh(p)).lit(), draw(mesh(p), behind).lit()];
    const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hole = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], L = [[0, 0], [1.5, 0], [1.5, 0.5], [0.5, 0.5], [0.5, 1.5], [0, 1.5]];
    const holed = draw(mesh(polygon(sq, [hole]))), pushed = draw(mesh(extrude(sq, 1, { holes: [hole] })));
    out.shapes = {
      disc: draw(mesh(disc(1))).lit(), ring: draw(mesh(ring(0.5, 1))).lit(), half: draw(mesh(disc(1, 32, Math.PI))).lit(), discBack: draw(mesh(disc(1)), behind).lit(),
      flat: draw(mesh(rotateX(disc(1), -Math.PI / 2))).lit(),
      capsule: both(capsule(0.5, 1, 24, 8)), tetra: both(tetrahedron(1)), icosa: both(icosahedron(1)), dodeca: both(dodecahedron(1)),
      knot: both(torusKnot(0.8, 0.2)), pipe: both(tube([[-1.5, -1, 0], [-0.5, 1, 0.5], [0.5, -1, -0.5], [1.5, 1, 0]], 0.15)), curved: both(tube(catmullRom([[-1.5, 0, 0], [-0.5, 1, 0], [0.5, -1, 0], [1.5, 0, 0]]), (t) => 0.3 * (1 - t) + 0.05, { sides: 12 })),
      holed: holed.lit(), holeMiddle: holed(64, 64), holeEdge: holed(40, 64),
      pushed: [pushed.lit(), draw(mesh(extrude(sq, 1, { holes: [hole] })), behind).lit()], pushedMiddle: pushed(64, 64),
      L: draw(mesh(polygon(L))).lit(), Lturned: draw(mesh(polygon([...L].reverse()))).lit(),
    };
  }

  // ── lines ──
  {
    const line = (options) => createLine(lights, { canvas, ...options });
    const flat = draw(line({ points: [[-1, 0, 0], [1, 0, 0]], width: 8 }).node);
    const world = draw(line({ points: [[-1, 0, 0], [1, 0, 0]], width: 0.5, units: 'world' }).node);
    const dashed = draw(line({ points: [[-1, 0, 0], [1, 0, 0]], width: 4, dash: 0.25, gap: 0.25 }).node);
    const slid = draw(line({ points: [[-1, 0, 0], [1, 0, 0]], width: 4, dash: 0.25, gap: 0.25, offset: 0.25 }).node);
    const corner = draw(line({ points: [[-1, 1], [1, 1], [1, -1]], width: 8, color: '#ff0000' }).node);
    const closed = draw(line({ points: [[-1, 1], [1, 1], [1, -1]], width: 4, closed: true }).node), open = draw(line({ points: [[-1, 1], [1, 1], [1, -1]], width: 4 }).node);
    const pairs = draw(line({ points: [-1, 1, 0, 1, 1, 0, -1, -1, 0, 1, -1, 0], width: 4, pairs: true }).node);
    const curve = draw(line({ points: catmullRom([[-1.5, 0, 0], [-0.5, 1, 0], [0.5, -1, 0], [1.5, 0, 0]]), width: 4 }).node);
    const edges = draw(line({ points: wires(box(2, 2, 2), 1), width: 4 }).node);
    const l = line({ points: [[-1, 0, 0], [1, 0, 0]], width: 8 });
    l.set({ points: [[-1, 0, 0], [0, 0, 0]], color: '#00ff00', width: 4 });
    const changed = draw(l.node);
    // a line that runs from in front of the eye to behind it: the part in front is drawn, and nothing where the rest would be
    const eye = new Camera(); eye.perspective(60, 1, 0.1, 50); eye.place([0, 0, 0], [0, 0, -1]);
    const through = draw(line({ points: [[0, -0.5, -6], [0, -0.5, 6]], width: 6 }).node, eye);
    let upper = 0, lower = 0; for (let y = 0; y < H; y++) { const n = sum(through.row(y)); if (y < 64) upper += n; else lower += n; }
    // wider far away or not: the same line seen with perspective, near its start and far along it
    const away = draw(line({ points: [[-1, -1, -2], [-1, -1, -30]], width: 6 }).node, eye), awayWorld = draw(line({ points: [[-1, -1, -2], [-1, -1, -30]], width: 0.3, units: 'world' }).node, eye);
    const widths = (at) => [sum(at.row(108)), sum(at.row(76))];
    out.lines = {
      high: sum(flat.col(64)), long: sum(flat.row(64)), worldHigh: sum(world.col(64)),
      dashes: runs(dashed.row(64)), dashLit: sum(dashed.row(64)), firstDash: dashed.row(64).indexOf(1), slidFirst: slid.row(64).indexOf(1),
      cornerIn: corner(96, 32), cornerNear: corner(98, 30), cornerFar: corner(100, 28), cornerLit: corner.lit((r, g, b) => r > 200 && g < 60),
      closed: closed.lit(), open: open.lit(), diagonal: closed(64, 64), diagonalOpen: open(64, 64),
      pairs: [runs(pairs.col(64)), pairs.lit()], curve: curve.lit(), edges: edges.lit(), edgeMiddle: edges(64, 64), edgeCorner: edges(32, 32),
      changed: [changed(48, 64), changed(80, 64), sum(changed.col(48))],
      upper, lower, away: widths(away), awayWorld: widths(awayWorld),
    };
  }

  // ── sprites ──
  {
    const side = new Camera(); side.ortho(-2, 2, -2, 2, 0.1, 50); side.place([10, 0, 0], [0, 0, 0]);
    const above = new Camera(); above.ortho(-2, 2, -2, 2, 0.1, 50); above.place([0.001, 10, 0], [0, 0, 0]);
    const red = (r) => r > 200, patch = (options) => createSprite(lights, { color: '#ff0000', ...options }).node;
    const two = new Texture({ width: 2, height: 2, data: new Uint8Array([255, 0, 0, 255, 0, 0, 255, 255, 0, 255, 0, 255, 0, 0, 0, 0]), format: 'srgb8', filter: 'nearest' });   // red, blue / green, nothing
    const pic = draw(createSprite(lights, { map: two, size: 2 }).node), cut = draw(createSprite(lights, { map: two, size: 2, alphaTest: 0.5 }).node);
    const turned = draw(createSprite(lights, { map: two, size: 2, rotation: Math.PI / 2 }).node);
    const near = new Camera(); near.perspective(40, 1, 0.1, 100); near.place([0, 0, 4], [0, 0, 0]);
    const far = new Camera(); far.perspective(40, 1, 0.1, 100); far.place([0, 0, 16], [0, 0, 0]);
    const scaled = patch({ size: 1 }), holder = new Node(); holder.scale = [2, 1, 1]; holder.add(scaled);
    out.sprites = {
      front: draw(patch({ size: 1 })).lit(red), side: draw(patch({ size: 1 }), side).lit(red), above: draw(patch({ size: 1 }), above).lit(red),
      wide: draw(patch({ size: [2, 0.5] })).lit(red), scaled: draw(holder).lit(red),
      marker: [draw(patch({ size: 0.25, attenuate: false }), near).lit(red), draw(patch({ size: 0.25, attenuate: false }), far).lit(red), draw(patch({ size: 0.25, attenuate: false })).lit(red)],
      shrinks: [draw(patch({ size: 1 }), near).lit(red), draw(patch({ size: 1 }), far).lit(red)],
      footed: (() => { const at = draw(patch({ size: 1, center: [0.5, 0] })); return [at(64, 56), at(64, 72)]; })(),
      picture: { topLeft: pic(48, 48), topRight: pic(80, 48), bottomLeft: pic(48, 80), bottomRight: pic(80, 80) },
      turnedTopLeft: turned(48, 48), turnedBottomLeft: turned(48, 80),
      half: draw(patch({ size: 1, opacity: 0.5 }))(64, 64),
      cutHides: (() => { const back = mesh(box(3, 3, 0.1), '#ffffff', [0, 0, -1]), s = createSprite(lights, { map: two, size: 2, alphaTest: 0.5 }).node; s.position = [0, 0, 1]; const at = draw([s, back]); return [at(80, 80), at(48, 48)]; })(),
      cut: cut(80, 80),
    };
  }

  // ── a surface cut open ──
  {
    const lit = (c) => c[0] > 200;
    const cutBox = (planes, make = (l) => basic(l, { color: '#ffffff', side: 'double' })) => { const m = clip(make(lights), planes), n = new Node(shape(box(2, 2, 2)), m); return { n, m }; };
    const a = cutBox([[1, 0, 0, 0]]), first = draw(a.n);
    a.m.clip([[-1, 0, 0, 0]]); const moved = draw(a.n);
    const b = cutBox([{ normal: [0, 1, 0], point: [0, 0.5, 0] }]), byPoint = draw(b.n);
    const c = cutBox([[1, 0, 0, 0], [0, 1, 0, 0]]), two = draw(c.n);
    c.m.clip([[1, 0, 0, 0]]); const fewer = draw(c.n);
    const d = cutBox([[1, 0, 0, 0]], (l) => standard(l, { color: '#ffffff', side: 'double' })), litOne = draw(d.n);
    out.cut = {
      first: [lit(first(48, 64)), lit(first(80, 64))], moved: [lit(moved(48, 64)), lit(moved(80, 64))],
      byPoint: [lit(byPoint(64, 60)), lit(byPoint(64, 40))],
      two: [lit(two(80, 48)), lit(two(80, 80)), lit(two(48, 48))], fewer: [lit(fewer(80, 80)), lit(fewer(48, 48))],
      standard: [litOne(48, 64)[0] > 100, litOne(80, 64)[0] > 100],
      whole: draw(new Node(shape(box(2, 2, 2)), basic(lights, { color: '#ffffff' }))).lit(), cutLit: first.lit(),
    };
  }
  // ── edges cut back: a pushed-out outline with a bevel, and a letter of the browser's own font as a solid ──
  {
    // lit from the left and a little from the front: a face turned to the left is bright, the front dim, one turned right dark
    const side = createLights(); side.noShadows(renderer); side.sky('#000000', '#000000', 0); side.sun([-10, 0, 3], '#ffffff', 3);
    const seen = (p, camera = front) => draw(new Node(shape(p), standard(side, { color: '#ffffff', roughness: 1 })), camera);
    const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hole = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    const square = seen(extrude(sq, 1)), cut = seen(extrude(sq, 1, { bevel: 0.25 })), round = seen(extrude(sq, 1, { bevel: 0.25, bevelSegments: 4 }));
    const holed = extrude(sq, 1, { holes: [hole], bevel: 0.125 });
    const closed = (p) => { const key = (i) => [p[i], p[i + 1], p[i + 2]].map((v) => Math.round(v * 1e5)).join(), e = new Map(); for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const a = key(i + k * 3), b = key(i + ((k + 1) % 3) * 3); if (a !== b) e.set(a + '>' + b, (e.get(a + '>' + b) || 0) + 1); } for (const [k, n] of e) { const [a, b] = k.split('>'); if (e.get(b + '>' + a) !== n) return false; } return true; };
    // a letter: where it is, how much of the picture it covers from the front and from behind, and whether its middle is open
    const letter = (options) => {
      const p = textShape('O', { size: 2.4, depth: 0.5, weight: 800, font: 'sans-serif', ...options });
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
      for (let i = 1; i < p.length; i += 3) p[i] -= (y0 + y1) / 2;                 // stood in the middle of the picture
      const white = (camera) => draw(mesh(p), camera), f = white(front), lit = seen(p);
      const cx = Math.round(64 + (x0 + x1) / 2 * 32), left = Math.round(64 + x0 * 32);
      return { triangles: p.length / 9, closed: closed(p), box: [x1 - x0, y1 - y0, z1 - z0], covers: [f.lit(), white(behind).lit()], middle: f(cx, 64)[0], stroke: f(left + 6, 64)[0], edge: lit(left + 1, 64)[0], face: lit(left + 7, 64)[0] };
    };
    out.bevel = {
      square: [square(36, 64)[0], square(64, 64)[0], square(92, 64)[0]], cut: [cut(36, 64)[0], cut(64, 64)[0], cut(92, 64)[0]],
      round: [round(33, 64)[0], round(36, 64)[0], round(39, 64)[0], round(64, 64)[0]],
      covers: [draw(mesh(extrude(sq, 1))).lit(), draw(mesh(extrude(sq, 1, { bevel: 0.25 }))).lit(), draw(mesh(extrude(sq, 1, { bevel: 0.25 })), behind).lit()],
      holed: { closed: closed(holed), covers: [draw(mesh(holed)).lit(), draw(mesh(holed), behind).lit()], middle: draw(mesh(holed))(64, 64)[0] },
      letter: letter({}), letterCut: letter({ bevel: 0.06, bevelSegments: 2 }),
    };
  }
  globalThis.__shape = out;
})().catch((e) => { globalThis.__shape = { error: String((e && e.stack) || e) }; });
