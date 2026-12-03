// The area light bench: glowing rectangles over a floor, on a real GPU. tests/e2e/run.mjs reads
// window.__area and holds every reading to the arithmetic of such a light
// (tests/runtime/area-math.js works it out with no GPU). The lights are told not to make the
// picture ready for a screen, so what is read back is light itself (up to 1).

import { createRenderer, createLights, readPixels, standard, textured, physical, Node, Camera, Geometry, areaLight, areaShadows } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 384, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend };
  const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false); lights.sky('#000000', '#000000', 0); lights.sun([0, 1, 0], '#ffffff', 0);

  // a floor, 12 by 12, facing up
  const s = 6, floor = new Geometry({ attributes: { position: { data: [-s, 0, -s, -s, 0, s, s, 0, s, -s, 0, -s, s, 0, s, s, 0, -s] }, normal: { data: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0] } } });
  const eye = [0, 6, 8], camera = new Camera(); camera.perspective(45, W / H, 0.5, 60); camera.place(eye, [0, 0, 2]);
  const root = new Node(), node = new Node(floor, null); root.add(node);
  const where = (q) => { const p = camera.project(q); return [(p[0] + 1) * W / 2, (1 - p[1]) * H / 2]; };
  const look = (material) => {
    node.material = material;
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    const px = readPixels(renderer).data, at = (x, y) => { const i = ((y | 0) * W + (x | 0)) * 4; return [px[i], px[i + 1], px[i + 2]].map((c) => +(c / 255).toFixed(4)); };
    return { at: (q) => at(...where(q)), px: at };
  };
  out.eye = eye;
  // what the shader is told of the first light: where it is, half its width and its height as vectors, the light its face shows
  const told = () => { const u = lights.uniforms, three = (b) => Array.from(b.value.slice(0, 3)); return { at: three(u.uAreaAt), X: three(u.uAreaX), Y: three(u.uAreaY), shows: three(u.uAreaLight) }; };

  try {
    const matte = standard(lights, { color: [0.8, 0.8, 0.8], roughness: 1, metalness: 0 });
    out.none = look(matte).at([0, 0, 0]);

    // ── a level panel over a matte floor ──
    {
      const panel = areaLight(lights, { position: [0, 3, 0], target: [0, 0, 0], width: 2, height: 1, intensity: 6 });
      const points = [[0, 0, 0], [1.5, 0, 0.5], [-3, 0, 1], [0, 0, -2.5], [2.5, 0, 3.5]];
      const o = out.level = { light: told(), points, corners: panel.corners() };
      let l = look(matte); o.seen = points.map(l.at);
      // the other makers of lit surfaces are lit by it just so
      o.textured = look(textured(lights, { color: [0.8, 0.8, 0.8], roughness: 1, metalness: 0 })).at([0, 0, 0]);
      o.physical = look(physical(lights, { color: [0.8, 0.8, 0.8], roughness: 1, metalness: 0 })).at([0, 0, 0]);
      // a coloured one beside it: light adds up
      panel.set({ color: [1, 0.2, 0.1] }); const red = look(matte).at([0.5, 0, 0.5]);
      const other = areaLight(lights, { position: [2, 2, 1], target: [2, 0, 1], width: 1, height: 1, color: [0.1, 0.3, 1], intensity: 5 });
      const both = look(matte).at([0.5, 0, 0.5]);
      panel.set({ on: false }); const blue = look(matte).at([0.5, 0, 0.5]);
      o.adds = { red, blue, both };
      other.dispose(); o.out = look(matte).at([0.5, 0, 0.5]);
      panel.dispose();
    }

    // ── an upright panel that stands a third below the floor: the floor sees only what is above its horizon ──
    {
      const panel = areaLight(lights, { position: [0, 0.5, -2], target: [0, 0.5, 5], width: 2, height: 3, intensity: 3 });
      const points = [[0, 0, 0], [1, 0, -1], [-2, 0, 1], [0, 0, 2.5]];
      const o = out.upright = { light: told(), points, corners: panel.corners() };
      const l = look(matte); o.seen = points.map(l.at); o.behind = l.at([0, 0, -4]);
      panel.dispose();
    }

    // ── a light that fills the sky: a white floor is as bright as its face ──
    {
      const panel = areaLight(lights, { position: [0, 0.5, 0], target: [0, 0, 0], width: 400, height: 400, intensity: 0.7 });
      const white = standard(lights, { color: [1, 1, 1], roughness: 1, metalness: 0 });
      out.sky = { light: told(), seen: look(white).at([0, 0, 0]) };
      panel.dispose();
    }

    // ── other shapes: a disc, then the same light turned into a tube, over a matte floor and a satin one ──
    {
      const points = [[0, 0, 0], [1.5, 0, 0.5], [-3, 0, 1], [0, 0, -2.5]], satin = standard(lights, { color: [0.8, 0.8, 0.8], roughness: 0.35, metalness: 0 });
      const light = areaLight(lights, { shape: 'disc', position: [0, 3, 0], target: [0, 0, 0], radius: 1, intensity: 6 });
      out.disc = { light: told(), kind: lights.uniforms.uAreaAt.value[3], points, corners: light.corners().length, seen: points.map(look(matte).at), satin: points.map(look(satin).at) };
      light.set({ width: 3, height: 1, radius: null });                                  // an ellipse
      out.ellipse = { light: told(), kind: lights.uniforms.uAreaAt.value[3], points, seen: points.map(look(matte).at) };
      light.set({ shape: 'tube', position: [0, 2, 0], target: [1, 2, 0], length: 3, radius: 0.05, intensity: 40 });
      out.tube = { light: told(), kind: lights.uniforms.uAreaAt.value[3], points, corners: light.corners().length, seen: points.map(look(matte).at), satin: points.map(look(satin).at) };
      // a tube shines all round: a ceiling over it is lit as the floor under it is
      light.set({ position: [0, -2, 0], target: [1, -2, 0] });
      out.tube.under = look(matte).at([0, 0, 0]);                                         // the floor faces up, the tube is below it: dark
      light.dispose();
    }

    // ── a mirror: the panel is seen in a polished steel floor, where it is and as bright as it is ──
    {
      const panel = areaLight(lights, { position: [0, 3, 0], target: [0, 0, 0], width: 2, height: 1, intensity: 0.9 });
      const steel = standard(lights, { color: [0.56, 0.57, 0.58], roughness: 0, metalness: 1 });
      // the picture of the panel in the floor: where the lines from the eye to the panel's corners, turned under the floor, come through it
      const under = panel.corners().map((c) => { const t = eye[1] / (eye[1] + c[1]); return [eye[0] + (c[0] - eye[0]) * t, 0, eye[2] + (c[2] - eye[2]) * t]; });
      const xs = under.map((p) => p[0]), zs = under.map((p) => p[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), zm = (z0 + z1) / 2;
      const inside = [[0, 0, zm], [x1 - 0.15, 0, zm], [x0 + 0.15, 0, zm], [0, 0, z0 + 0.1], [0, 0, z1 - 0.1]], outside = [[x1 + 0.15, 0, zm], [x0 - 0.15, 0, zm], [0, 0, z0 - 0.15], [0, 0, z1 + 0.15], [3, 0, 0]];
      const l = look(steel), mid = where([0, 0, zm]), half = l.px(...mid)[1] / 2;
      let wide = 0, high = 0;
      for (let x = 0; x < W; x++) if (l.px(x, mid[1])[1] >= half) wide++;
      for (let y = 0; y < H; y++) if (l.px(mid[0], y)[1] >= half) high++;
      out.mirror = { light: told(), picture: [x0, x1, z0, z1], inside, outside, in: inside.map(l.at), out: outside.map(l.at),
        wide, high, wideWorked: where([x1, 0, zm])[0] - where([x0, 0, zm])[0], highWorked: where([0, 0, z1])[1] - where([0, 0, z0])[1] };
      panel.dispose();
    }

    // ── rough steel under a small panel far above: a lamp of its size ──
    {
      const panel = areaLight(lights, { position: [0, 8, 0], target: [0, 0, 0], width: 0.4, height: 0.4, intensity: 300 });
      const rough = standard(lights, { color: [0.56, 0.57, 0.58], roughness: 0.5, metalness: 1 });
      const points = [[0, 0, 32 / 7], [0.8, 0, 4.2], [0, 0, 3.4], [-1.5, 0, 5]];
      const l = look(rough);
      out.far = { light: told(), rough: 0.5, points, seen: points.map(l.at) };
      // and smoother: between a lamp and a mirror
      const smooth = standard(lights, { color: [0.56, 0.57, 0.58], roughness: 0.25, metalness: 1 });
      panel.set({ width: 1.5, height: 1.5, intensity: 4 });
      const l2 = look(smooth), points2 = [[0, 0, 32 / 7], [0.8, 0, 4.2], [0.5, 0, 4.4], [0, 0, 3.4], [0, 0, 4], [-0.9, 0, 4.8]];
      out.between = { light: told(), rough: 0.25, points: points2, seen: points2.map(l2.at) };
      panel.dispose();
      out.dark = look(rough).at([0, 0, 32 / 7]);
    }

    // ── shadows: a plate between a level panel and the floor, which casts and is not itself drawn. Its edge lies along x = 0,
    // straight under the panel's middle; the floor is read along a line across that edge ──
    {
      const panel = areaLight(lights, { position: [0, 3, 0], target: [0, 0, 0], width: 1, height: 1, intensity: 6 });
      const plateAt = (h) => new Geometry({ attributes: { position: { data: [-4, h, -3, -4, h, 3, 0, h, 3, -4, h, -3, 0, h, 3, 0, h, -3] }, normal: { data: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0] } } });
      const plate = new Node(plateAt(1.5), matte); plate.layers = 2; root.add(plate);
      const xs = []; for (let x = -2; x <= 2.0001; x += 0.05) xs.push(+x.toFixed(2));
      // (each reading is the mean of five places along the edge: a surface looks round itself in a pattern turned by chance from pixel to pixel)
      const line = () => { const l = look(matte); return xs.map((x) => +([0.3, 0.4, 0.5, 0.6, 0.7].reduce((sum, z) => sum + l.at([x, 0, z])[1], 0) / 5).toFixed(4)); };
      const o = out.shadow = { xs, open: line() };                       // no shadows asked for: the plate changes nothing
      areaShadows(lights, renderer, root, { which: [panel], size: 1024 });
      o.high = line();                                                   // the plate half way up: a wide soft edge
      plate.geometry = plateAt(0.2); areaShadows(lights, renderer, root, { which: [panel], size: 1024 });
      o.low = line();                                                    // the plate just over the floor: a narrow one
      panel.set({ width: 2.4, height: 2.4, intensity: 6 }); plate.geometry = plateAt(1.5);
      const wideOpen = (() => { areaShadows(lights, renderer, root, { which: [] }); return line(); })();
      areaShadows(lights, renderer, root, { which: [panel], size: 1024 });
      o.large = line(); o.largeOpen = wideOpen;                          // a larger light: a wider edge still
      // the other makers of lit surfaces are shaded just so; and a light left out of `which` casts none again
      panel.set({ width: 1, height: 1 }); areaShadows(lights, renderer, root, { which: [panel], size: 1024 });
      o.makers = [look(matte).at([-1.5, 0, 0.5]), look(textured(lights, { color: [0.8, 0.8, 0.8], roughness: 1, metalness: 0 })).at([-1.5, 0, 0.5]), look(physical(lights, { color: [0.8, 0.8, 0.8], roughness: 1, metalness: 0 })).at([-1.5, 0, 0.5])];
      o.patched = /areaShade\(/.test(matte.fragment);
      areaShadows(lights, renderer, root, { which: [] });
      o.none = look(matte).at([-1.5, 0, 0.5]);
      root.remove(plate); panel.dispose();
    }
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__area = out;
})();
