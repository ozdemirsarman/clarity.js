// The film bench: a film of colours and drawn-out glints on the physical material, on a real GPU.
// tests/e2e/run.mjs reads window.__film and holds every number to what the arithmetic of a thin
// film and of a surface rougher one way than the other gives (tests/runtime/film.js works that
// out with no GPU). The lights are told not to make the picture ready for a screen, so what is
// read back is light itself (up to 1); the lamp does not weaken with distance, so that what it
// sends is known everywhere.

import { createRenderer, createLights, readPixels, physical, plane, Node, Camera, Geometry, Texture, createEnvironment, useEnvironment } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 384, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend };
  const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false); lights.sky('#000000', '#000000', 0); lights.sun([0, 1, 0], '#ffffff', 0);

  // a sheet facing the camera; its picture's u runs along x (or, turned, along y; or it has none)
  const p = plane(4, 4), flat = [], u = [], v = [];
  for (let i = 0; i < p.length; i += 3) { flat.push(0, 0, 1); u.push(p[i] / 4 + 0.5, p[i + 1] / 4 + 0.5); v.push(p[i + 1] / 4 + 0.5, 1 - (p[i] / 4 + 0.5)); }
  const sheet = (uv) => new Geometry({ attributes: { position: { data: p }, normal: { data: flat }, ...(uv ? { uv: { data: uv, size: 2 } } : {}) } });
  const along = { x: sheet(u), y: sheet(v), none: sheet(null) };
  const steel = [0.56, 0.57, 0.58], eye = [0, 0, 10], lamp = [0, 0, 6];
  const camera = new Camera(); camera.perspective(20, W / H, 0.5, 60); camera.place(eye, [0, 0, 0]);
  out.eye = eye; out.lamp = lamp; out.steel = steel;

  const root = new Node(), node = new Node(along.x, null); root.add(node);
  const where = (q) => { const s = camera.project(q); return [(s[0] + 1) * W / 2, (1 - s[1]) * H / 2]; };
  const look = (material, shape = along.x, tilt = 0) => {
    node.geometry = shape; node.material = material; node.rotation = [tilt, 0, 0];
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data, at = (x, y) => { const i = ((y | 0) * W + (x | 0)) * 4; return [px[i], px[i + 1], px[i + 2]].map((c) => +(c / 255).toFixed(4)); };
    // how far the glint reaches along x and along y: pixels at least half as bright as its middle
    const mid = at(W / 2, H / 2)[1]; let wide = 0, high = 0;
    for (let x = 0; x < W; x++) if (at(x, H / 2)[1] >= mid / 2) wide++;
    for (let y = 0; y < H; y++) if (at(W / 2, y)[1] >= mid / 2) high++;
    return { middle: at(W / 2, H / 2), wide, high, at: (q) => at(...where(q)) };
  };
  const plain = ({ middle, wide, high }) => ({ middle, wide, high });

  try {
    // ── a film under even surroundings: every direction sends the same light ──
    {
      const L = 0.8, rough = 0.2;
      useEnvironment(lights, createEnvironment(() => [L, L, L], { size: 16, levels: 3, samples: 8 }));
      const m = physical(lights, { color: steel, metalness: 1, roughness: rough });
      const o = out.even = { L, rough, tilt: 0.9, bare: look(m).middle, films: [] };
      for (const nm of [250, 400, 550]) { m.set({ iridescence: 1, iridescenceIOR: 1.3, iridescenceThickness: nm }); o.films.push({ nm, straight: look(m).middle, aslant: look(m, along.x, o.tilt).middle }); }
      m.set({ iridescence: 0.5, iridescenceThickness: 400 }); o.half = look(m).middle;
      m.set({ iridescenceIOR: 1.8 }); o.denser = look(m).middle;
      m.set({ iridescence: 1, iridescenceIOR: 1.3, iridescenceThickness: 0 }); o.none = look(m).middle;
      m.set({ iridescence: 0, iridescenceThickness: 400 }); o.bareAslant = look(m, along.x, o.tilt).middle; o.off = look(m).middle;
      // a picture of the film: its green says how thick, from the least (black) to the most (white); its red how much of it there is
      {
        const flat = (r, g) => new Texture({ width: 1, height: 1, data: new Uint8Array([r, g, 0, 255]), format: 'rgba8', filter: 'nearest', wrap: 'repeat' });
        m.set({ iridescence: 1, iridescenceIOR: 1.3, iridescenceThickness: 250 }); const thin = look(m).middle;
        m.set({ iridescenceThickness: 550 }); const thick = look(m).middle;
        m.set({ iridescenceThicknessMinimum: 250, iridescenceThicknessMap: flat(0, 0) }); const black = look(m).middle;
        m.set({ iridescenceThicknessMap: flat(0, 255) }); const white = look(m).middle;
        m.set({ iridescenceThicknessMap: null, iridescenceMap: flat(0, 0) }); const none = look(m).middle;
        m.set({ iridescenceMap: flat(255, 0) }); const all = look(m).middle;
        o.pictured = { thin, thick, black, white, none, all };
        m.set({ iridescenceMap: null, iridescence: 0, iridescenceThickness: 400 });
        // … and of the coat: its red says how much, on a matte black sheet that has nothing else to show
        const c = physical(lights, { color: [0, 0, 0], metalness: 0, roughness: 1, specular: 0, clearcoat: 1, clearcoatRoughness: 0.1 }), coated = look(c).middle;
        c.set({ clearcoatMap: flat(0, 0) }); const bare = look(c).middle;
        c.set({ clearcoatMap: flat(255, 0) }); const whole = look(c).middle;
        // how strongly what is not a metal throws light back: a diamond's sheet against a plain one, and one told to throw back nothing
        const g = physical(lights, { color: [0, 0, 0], metalness: 0, roughness: rough }), usual = look(g).middle;
        g.set({ ior: 2.4 }); const diamond = look(g).middle; g.set({ ior: 1.5, specular: 0 }); const dull = look(g).middle;
        o.coat = { coated, bare, whole }; o.shine = { usual, diamond, dull };
      }
      // on something that is no metal the film is all there is to mirror with
      const d = physical(lights, { color: [0, 0, 0], metalness: 0, roughness: rough });
      o.dark = look(d).middle; d.set({ iridescence: 1, iridescenceIOR: 2, iridescenceThickness: 400 }); o.darkFilm = look(d).middle;
      useEnvironment(lights, null);
    }

    // ── a film under one lamp, straight above the middle of the sheet as the camera is ──
    {
      const rough = 0.5, strength = 0.5;
      lights.point(0, lamp, '#ffffff', strength, 0, 0);
      const m = physical(lights, { color: steel, metalness: 1, roughness: rough });
      const points = [[0, 0, 0], [0.7, 0, 0], [0, -1.1, 0]];
      const o = out.lamp1 = { rough, strength, points, bare: points.map(look(m).at), films: [] };
      for (const nm of [300, 500]) { m.set({ iridescence: 1, iridescenceThickness: nm }); const l = look(m); o.films.push({ nm, seen: points.map(l.at) }); }
      m.set({ iridescence: 0.25 }); o.quarter = look(m).middle;
      // with no surroundings a metal mirrors the sky: the film colours that too
      lights.point(0, lamp, '#ffffff', 0); lights.sky([0.9, 0.9, 0.9], [0.9, 0.9, 0.9], 1);
      m.set({ iridescence: 0 }); o.sky = look(m).middle; m.set({ iridescence: 1, iridescenceThickness: 400 }); o.skyFilm = look(m).middle;
      lights.sky('#000000', '#000000', 0);
    }

    // ── glints drawn out: a sheet rougher along one way than the other, under the same lamp ──
    {
      const rough = 0.3, strength = 0.15, amount = 0.5;
      lights.point(0, lamp, '#ffffff', strength, 0, 0);
      const m = physical(lights, { color: steel, metalness: 1, roughness: rough });
      const points = [[0, 0, 0], [0.5, 0, 0], [1.2, 0, 0], [0, 0.35, 0], [0.6, 0.2, 0]];
      const o = out.brush = { rough, strength, amount, points };
      let l = look(m); o.round = { ...plain(l), seen: points.map(l.at) };
      m.set({ anisotropy: amount }); l = look(m); o.alongU = { ...plain(l), seen: points.map(l.at) };
      m.set({ anisotropyRotation: Math.PI / 2 }); l = look(m); o.turned = { ...plain(l), seen: points.map(l.at) };
      m.set({ anisotropyRotation: 0 }); o.pictureTurned = plain(look(m, along.y));       // the picture's u runs along y: so do the glints
      o.noPicture = plain(look(m, along.none));                                           // no picture laid on the shape: level, which here is along x
      // a picture of the brushing: all of it pointing along the picture's v, the glints turn a quarter as the turn asked for does;
      // its blue at nothing, no brushing; a picture that names no direction, the one asked for
      const way = (r, g, b) => new Texture({ width: 1, height: 1, data: new Uint8Array([r, g, b, 255]), format: 'rgba8', filter: 'nearest' });
      m.set({ anisotropyMap: way(128, 255, 255) }); o.mapTurned = plain(look(m));
      m.set({ anisotropyMap: way(128, 255, 0) }); o.mapNone = plain(look(m));
      m.set({ anisotropyMap: way(128, 128, 255) }); o.mapPlain = plain(look(m));
      m.set({ anisotropyMap: null });
      m.set({ anisotropy: 0 }); o.back = plain(look(m));
      // drawn out and filmed at once
      m.set({ anisotropy: amount, iridescence: 1, iridescenceThickness: 300 }); l = look(m); o.both = { ...plain(l), seen: points.map(l.at) };
      // under even surroundings a brushed sheet seen straight on mirrors what a plain one does: there is nothing to draw out
      lights.point(0, lamp, '#ffffff', 0);
      useEnvironment(lights, createEnvironment(() => [0.8, 0.8, 0.8], { size: 16, levels: 3, samples: 8 }));
      m.set({ anisotropy: 0, iridescence: 0 }); o.evenRound = look(m).middle; m.set({ anisotropy: amount }); o.evenBrushed = look(m).middle;
      useEnvironment(lights, null);
    }
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__film = out;
})();
