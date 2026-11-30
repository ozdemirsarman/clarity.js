// The bounce bench: small scenes drawn through createLens({ passes: [bounce() | lightProbes()] })
// on a real GPU and read back. tests/e2e/run.mjs reads window.__bounce. Where a test needs to
// know exactly how bright a thing is, its colour is plain (unlit, given as light): a surface of
// colour [1, 0, 0] is a red light of brightness 1 whatever shines on it. The film curve is off
// and what is read back is turned into light again, so the numbers are light, 0 … 1.

import {
  createRenderer, createLights, readPixels, basic, standard, box, ground, normals, Node, Camera, Geometry,
  createLens, bounce, lightProbes,
} from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 128, H = 128, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false);
  const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
  const mesh = (p, color, at = [0, 0, 0], more = {}) => { const n = new Node(shape(p), basic(lights, { color, ...more })); n.position = at; return n; };
  const light = (v) => { const c = v / 255; return +(c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)).toFixed(4); };
  const reader = () => {
    renderer.flush();
    const px = readPixels(renderer).data;
    // the light at a pixel (x from the left, y from the top): the mean of a 3 × 3 patch round it
    return (x, y) => { const s = [0, 0, 0]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (((y | 0) + j) * W + (x | 0) + i) * 4; for (let c = 0; c < 3; c++) s[c] += light(px[k + c]) / 9; } return s.map((v) => +v.toFixed(4)); };
  };
  const open = (root, camera, passes, background = [0, 0, 0]) => { const lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes })({ renderer, scene: root, camera, lights, background: () => background }); lens.setPixelRatio(1); lens.setSize(W, H); return lens; };
  const shot = (root, camera, passes, background) => { const lens = open(root, camera, passes, background); lens.render(0); const at = reader(); lens.dispose(); return at; };
  const where = (camera, p) => {
    const m = camera.viewProjection, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * W, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * H];
  };
  const out = { backend: renderer.backend };

  // ── bounce(): a grey floor (0.2) and a red wall of brightness 1 standing on it, 8 wide and 4 high ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.5, 60); camera.place([0, 5, 6.5], [0, 0.6, -0.4]);
    const root = new Node(), floor = mesh(ground(30), [0.2, 0.2, 0.2]), wall = mesh(box(8, 4, 0.4), [1, 0, 0], [0, 2, -1.2]);
    root.add(floor); root.add(wall);
    // the floor 0.3 from the wall, 1.2 from it, and 3.2 from it (further than the pass reaches)
    const look = (at, c = camera) => ({ foot: at(...where(c, [0, 0, -0.7])), near: at(...where(c, [0, 0, 0.2])), away: at(...where(c, [0, 0, 2.2])), wall: at(...where(c, [0, 2, -1])) });
    out.plain = look(shot(root, camera, []));
    out.full = look(shot(root, camera, [bounce({ radius: 2, scale: 1, samples: 32 })]));
    out.half = look(shot(root, camera, [bounce({ radius: 2 })]));
    out.strong = look(shot(root, camera, [bounce({ radius: 2, scale: 1, samples: 32, strength: 2 })]));
    out.only = look(shot(root, camera, [bounce({ radius: 2, scale: 1, samples: 32, only: true })], [0.3, 0.3, 0.3]));
    // what the floor 0.3 from the wall ought to get: every piece of the wall gives its brightness × how squarely each faces the other
    // ÷ (π × distance²). Once with nothing limiting it (`whole`), once with the limits the pass states: its reach (never more
    // than a quarter of the picture's height), fading towards the end of it, and its bias
    const due = (c, radius) => {
      const P = [0, 0, -0.7], v = c.view, z = v[2] * P[0] + v[6] * P[1] + v[10] * P[2] + v[14], wide = c.isOrtho ? 1 : -z;
      const R = radius * Math.min(1, 0.25 / (0.5 * radius * c.projection[5] / wide)), R2 = R * R, n = 800;
      let whole = 0, limited = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = -4 + 8 * (i + 0.5) / n, y = 4 * (j + 0.5) / n, dA = (8 / n) * (4 / n), vv = x * x + y * y + 0.09, d = Math.sqrt(vv), cr = y / d, cs = 0.3 / d;
        whole += cr * cs / (Math.PI * vv) * dA;
        limited += Math.max(cr - 0.05, 0) * cs / Math.PI * dA / (vv + 0.02 * R2) * Math.max(1 - vv / R2, 0);
      }
      return { whole: +whole.toFixed(4), limited: +limited.toFixed(4), reach: +R.toFixed(3) };
    };
    out.due = due(camera, 2);
    // a camera with no perspective
    const flat = new Camera(); flat.ortho(-5, 5, -5, 5, 0.5, 60); flat.place([0, 5, 6.5], [0, 0.6, -0.4]);
    out.flat = look(shot(root, flat, [bounce({ radius: 2, scale: 1, samples: 32 })]), flat); out.dueFlat = due(flat, 2);
    // one lens kept: the wall goes dark, then lights up green, then stands far back: each picture is this moment's
    const lens = open(root, camera, [bounce({ radius: 2, scale: 1, samples: 32 })]);
    lens.render(0); const first = look(reader());
    wall.material.set({ color: [0, 0, 0] }); lens.render(0); const dark = look(reader());
    wall.material.set({ color: [0, 1, 0] }); lens.render(0); const green = look(reader());
    wall.material.set({ color: [1, 0, 0] }); wall.position = [0, 2, -9]; lens.render(0); const moved = look(reader());
    lens.dispose(); wall.position = [0, 2, -1.2];
    out.kept = { first, dark, green, moved };
    // a wall that faces away sheds nothing this way: a red sheet lying on the floor does not light the floor beside it
    const lying = new Node(); lying.add(mesh(ground(30), [0.2, 0.2, 0.2])); lying.add(mesh(box(4, 0.02, 4), [1, 0, 0], [-2.6, 0.01, 0]));
    const l = shot(lying, camera, [bounce({ radius: 2, scale: 1, samples: 32 })]);
    out.lying = { beside: l(...where(camera, [-0.3, 0, 0])), sheet: l(...where(camera, [-2, 0.02, 0])) };
  }

  // ── bounce() with the package's own lights: a red wall in the sun over a white floor; then the sun goes out ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.5, 60); camera.place([0, 5, 6.5], [0, 0.6, -0.4]);
    const lamps = createLights(); lamps.noShadows(renderer); lamps.toScreen(false); lamps.sky('#ffffff', '#ffffff', 0.15); lamps.sun([0, 0.2, 8], '#ffffff', 3);
    const root = new Node(), solid = (p, color, at) => { const n = new Node(shape(p), standard(lamps, { color, roughness: 1, metalness: 0 })); n.position = at; root.add(n); return n; };
    solid(ground(30), '#ffffff', [0, 0, 0]); solid(box(8, 4, 0.4), '#ff2010', [0, 2, -1.2]);
    const look = (at) => ({ foot: at(...where(camera, [0, 0, -0.7])), away: at(...where(camera, [0, 0, 2.2])), wall: at(...where(camera, [0, 2, -1])) });
    const lens = createLens({ bloom: 0, tone: 'none', samples: 0, passes: [bounce({ radius: 2, scale: 1, samples: 32 })] })({ renderer, scene: root, camera, lights: lamps, background: () => [0, 0, 0] });
    lens.setPixelRatio(1); lens.setSize(W, H);
    const bare = createLens({ bloom: 0, tone: 'none', samples: 0 })({ renderer, scene: root, camera, lights: lamps, background: () => [0, 0, 0] });
    bare.setPixelRatio(1); bare.setSize(W, H);
    bare.render(0); const without = look(reader());
    lens.render(0); const sun = look(reader());
    lamps.sun([0, 0.2, 8], '#ffffff', 0); lens.render(0); const night = look(reader());
    bare.render(0); const nightWithout = look(reader());
    lens.dispose(); bare.dispose();
    out.lit = { without, sun, night, nightWithout };
  }

  // ── lightProbes(): a room of one brightness all round (0.5), a small dark box (0.1) in the middle of it ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.2, 60); camera.place([0, 0.4, 2.6], [0, 0, 0]);
    const root = new Node();
    root.add(mesh(box(6, 6, 6), [0.5, 0.5, 0.5], [0, 0, 0], { side: 'back' })); root.add(mesh(box(0.5, 0.5, 0.5), [0.1, 0.1, 0.1]));
    const probes = () => lightProbes({ bounds: { min: [-2, -2, -2], max: [2, 2, 2] }, grid: [2, 2, 2] });
    const look = (at) => ({ box: at(...where(camera, [0, 0, 0.25])), top: at(...where(camera, [0, 0.25, 0.1])), room: at(8, 64) });
    out.room = { plain: look(shot(root, camera, [])), on: look(shot(root, camera, [probes()])), only: look(shot(root, camera, [lightProbes({ bounds: { min: [-2, -2, -2], max: [2, 2, 2] }, grid: [2, 2, 2], only: true })])), half: look(shot(root, camera, [lightProbes({ bounds: { min: [-2, -2, -2], max: [2, 2, 2] }, grid: [2, 2, 2], strength: 0.5 })])) };
    // one probe only, and a table of another size
    out.room.one = look(shot(root, camera, [lightProbes({ bounds: { min: [-1, -1, -1], max: [1, 1, 1] }, grid: [1, 1, 1], size: 8 })]));
    // the sky counted as light: no room, a background of 0.25
    const bare = new Node(); bare.add(mesh(box(0.5, 0.5, 0.5), [0.1, 0.1, 0.1]));
    const sky = (v) => shot(bare, camera, [lightProbes({ bounds: { min: [-2, -2, -2], max: [2, 2, 2] }, grid: [2, 2, 2], sky: v })], [0.5371, 0.5371, 0.5371]);       // 0.5371 as written is 0.25 as light
    out.sky = { off: sky(false)(...where(camera, [0, 0, 0.25])), on: sky(true)(...where(camera, [0, 0, 0.25])), colour: sky([0.25, 0, 0])(...where(camera, [0, 0, 0.25])) };
  }

  // ── lightProbes({ further }): light that goes on bouncing. A closed room of one brightness all round (0.2) and the dark box in it.
  // The first bounce gives every surface 0.2; if a share f of what arrives is sent on each time, the light settles at 0.2 / (1 − f) ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.2, 60); camera.place([0, 0.4, 2.6], [0, 0, 0]);
    const root = new Node();
    root.add(mesh(box(6, 6, 6), [0.2, 0.2, 0.2], [0, 0, 0], { side: 'back' })); root.add(mesh(box(0.5, 0.5, 0.5), [0.1, 0.1, 0.1]));
    // the box's front after so many pictures, every probe looked at again for each
    const settle = (further, pictures, more = {}) => { const lens = open(root, camera, [lightProbes({ bounds: { min: [-2, -2, -2], max: [2, 2, 2] }, grid: [2, 2, 2], perFrame: 8, further, ...more })]); const seen = []; for (let i = 0; i < pictures; i++) { lens.render(0); if (i === 0 || i === pictures - 6 || i === pictures - 1) seen.push(reader()(...where(camera, [0, 0, 0.25]))[1]); } lens.dispose(); return seen; };
    out.further = { none: settle(0, 12), quarter: settle(0.25, 30), half: settle(0.5, 30), weak: settle(0.5, 30, { strength: 0.5 }) };
    // nothing round it: no room, a black sky. There is no light to carry on
    const bare = new Node(); bare.add(mesh(box(0.5, 0.5, 0.5), [0.1, 0.1, 0.1])); bare.add(mesh(box(4, 0.1, 4), [0.6, 0.6, 0.6], [0, -1, 0]));
    const alone = (further) => { const lens = open(bare, camera, [lightProbes({ bounds: { min: [-2, -2, -2], max: [2, 2, 2] }, grid: [2, 2, 2], perFrame: 8, further })]); for (let i = 0; i < 12; i++) lens.render(0); const v = reader()(...where(camera, [0, 0, 0.25]))[1]; lens.dispose(); return v; };
    out.further.open = [alone(0), alone(0.5)];
  }

  // ── lightProbes(): a grey box in front of the camera, and behind the camera, out of the picture, a green wall of brightness 1 ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.5, 60); camera.place([0, 1.2, 6], [0, 1, 0]);
    const root = new Node(), wall = mesh(box(14, 9, 0.4), [0, 1, 0], [0, 4, 9.2]);
    root.add(mesh(ground(30), [0.05, 0.05, 0.05])); root.add(mesh(box(2, 2, 2), [0.2, 0.2, 0.2], [0, 1, 0])); root.add(wall);
    const look = (at) => ({ front: at(...where(camera, [0, 1, 1])), floor: at(...where(camera, [0, 0, 1.6])) });
    const make = lightProbes({ bounds: { min: [-3, 0.5, -3], max: [3, 3.5, 3] }, grid: [3, 2, 3], perFrame: 2 });
    out.hidden = { probes: make.probes, bounced: look(shot(root, camera, [bounce({ radius: 3, scale: 1 })])) };
    const lens = open(root, camera, [make]);
    lens.render(0); out.hidden.first = look(reader());                                   // the first picture looks at all of them
    wall.material.set({ color: [1, 0, 0] }); lens.render(0); out.hidden.oneFrame = look(reader());   // two of eighteen have seen the wall turn red
    for (let i = 0; i < 9; i++) lens.render(0); out.hidden.red = look(reader());          // all of them have
    root.remove(wall); make.refresh(); lens.render(0); out.hidden.gone = look(reader());  // the wall taken away, and all asked to look at once
    lens.dispose();
  }

  // ── lightProbes(): a wall between. A green light on the left of a dark wall, the floor on its right ──
  {
    const camera = new Camera(); camera.perspective(40, 1, 0.5, 60); camera.place([2.2, 5, 5], [1.2, 0, 0]);
    const build = (divided) => {
      const root = new Node();
      root.add(mesh(ground(30), [0.2, 0.2, 0.2])); root.add(mesh(box(0.4, 6, 8), [0, 1, 0], [-4.2, 3, 0]));
      if (divided) root.add(mesh(box(0.2, 4, 12), [0.01, 0.01, 0.01], [0, 2, 0]));
      return root;
    };
    const probes = () => lightProbes({ bounds: { min: [-3, 0.6, -3], max: [3, 2.6, 3] }, grid: [4, 2, 4] });
    const look = (at) => ({ near: at(...where(camera, [0.7, 0, 0])), far: at(...where(camera, [2.6, 0, 0])) });
    out.between = { open: look(shot(build(false), camera, [probes()])), divided: look(shot(build(true), camera, [probes()])) };
  }
  globalThis.__bounce = out;
})().catch((e) => { globalThis.__bounce = { error: String((e && e.stack) || e) }; });
