// The handle bench: a handle on a box, a box to drag, and the helpers, on a real canvas with a
// real mouse (tests/e2e/run.mjs sends it and reads window.__hn). The canvas is 300 × 300 at the
// top left of the page, one pixel a point.

import {
  createRenderer, createLights, readPixels, basic, box, ground, normals, Node, Camera, Geometry,
  createOrbit, createHandle, drag, createAxes, createGrid, createBounds, createFrustum, createBones, createLamps, areaLight, Skin,
} from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 300, H = 300, canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:300px;outline:none';
  document.body.style.margin = '0'; document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const lights = createLights(); lights.noShadows(renderer);
  const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } });
  const mesh = (p, color, at = [0, 0, 0]) => { const n = new Node(shape(p), basic(lights, { color })); n.position = at; return n; };
  const camera = new Camera();
  let root = new Node(), thing = null, handle = null, orbit = null, stops = [], heard = [];
  const draw = () => { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush(); };
  const loop = () => { orbit?.update(0.016); handle?.update(); draw(); requestAnimationFrame(loop); };
  const clear = () => { handle?.dispose(); orbit?.dispose(); for (const s of stops) s(); handle = orbit = null; stops = []; heard = []; root = new Node(); };
  globalThis.__hn = {
    backend: renderer.backend,
    use(kind) {
      clear();
      if (kind === 'handle') {
        camera.perspective(40, 1, 0.1, 100); camera.place([0, 0, 10], [0, 0, 0]);
        thing = mesh(box(2, 1, 1), '#ffffff', [-1, 0, 0]); root.add(thing);
        orbit = createOrbit(camera, canvas, { damping: 0 });
        handle = createHandle(camera, canvas, lights, { of: thing, size: 60, onStart: () => heard.push('start'), onEnd: () => heard.push('end') });
        root.add(handle.node);
      }
      if (kind === 'drag') {
        camera.perspective(40, 1, 0.1, 100); camera.place([0, 9, 9], [0, 0, 0]);
        root.add(mesh(ground(40), '#203040')); thing = mesh(box(1.5, 1, 1.5), '#ff4040', [0, 0.5, 0]); root.add(thing);
        orbit = createOrbit(camera, canvas, { damping: 0 });
        stops.push(drag(camera, canvas, thing, { onStart: () => heard.push('start'), onEnd: () => heard.push('end') }));
      }
      if (kind === 'helpers') {
        camera.perspective(40, 1, 0.1, 100); camera.place([4, 5, 9], [0, 0.5, 0]);
        thing = mesh(box(2, 1, 1), '#303030', [0, 0.5, 0]); root.add(thing);
        const other = new Camera(); other.perspective(50, 1.5, 1, 4); other.place([-3, 1, 3], [-3, 1, 0]);
        const made = [createAxes(lights, { size: 2, width: 3, canvas }), createGrid(lights, { size: 8, divisions: 8, canvas, width: 2 }), createBounds(lights, thing, { color: '#ffd24a', width: 3, canvas }), createFrustum(lights, other, { color: '#ff9d2e', width: 3, canvas })];
        for (const m of made) { root.add(m.node); stops.push(() => m.dispose()); }
        root.updateWorld(null); made[2].update();
        globalThis.__hn.corners = { far: [-3 - 4 * Math.tan(25 * Math.PI / 180) * 1.5, 1, -1], top: [-3, 1 + 4 * Math.tan(25 * Math.PI / 180), -1] };
      }
      if (kind === 'several') {
        // two white boxes a unit either side of the middle, and one handle on both
        camera.perspective(40, 1, 0.1, 100); camera.place([0, 0, 10], [0, 0, 0]);
        thing = mesh(box(1, 1, 1), '#ffffff', [-1.5, 0, 0]); const other = mesh(box(1, 1, 1), '#ffffff', [1.5, 0, 0]); root.add(thing, other);
        globalThis.__hn.other = other;
        orbit = createOrbit(camera, canvas, { damping: 0 });
        handle = createHandle(camera, canvas, lights, { of: [thing, other], size: 60, onStart: (n, all) => heard.push('start' + all.length), onEnd: (n, all) => heard.push('end' + all.length) });
        root.add(handle.node);
      }
      if (kind === 'seen') {
        // a skeleton of three joints standing at the left, and one lamp of each kind
        camera.perspective(40, 1, 0.1, 100); camera.place([0, 2, 12], [0, 2, 0]);
        const hips = new Node(), spine = new Node(), head = new Node(); hips.position = [-4, 1, 0]; spine.position = [0, 1, 0]; head.position = [1, 1, 0]; hips.add(spine); spine.add(head); root.add(hips);
        const body = mesh(box(0.2, 0.2, 0.2), '#303030', [-4, 0.2, 0]); body.skin = new Skin([hips, spine, head]); root.add(body);
        const own = createLights(); own.noShadows(renderer);
        own.sun([3, 4, 0], '#ff0000', 2, [3, 1, 0]); own.point(0, [0, 3, 0], '#00ff00', 1, 1); own.spot(1, [-1.5, 4, 0], [-1.5, 0, 0], '#4a8cff', 2, { angle: 20, reach: 4 });
        const face = areaLight(own, { position: [0.5, 0.75, 0], target: [0.5, 0.75, 5], width: 1.5, height: 1, color: '#ffd24a' });
        root.updateWorld(null);
        const made = [createBones(lights, body, { width: 3, canvas }), createLamps(own, { size: 0.5, width: 3, canvas })];
        for (const m of made) { root.add(m.node); stops.push(() => m.dispose()); }
        stops.push(() => face.dispose());
        globalThis.__hn.seen = { bones: made[0].bones, lamps: made[1].count };
      }
      root.updateWorld(null); orbit?.update(0); handle?.update(); draw();
      return kind;
    },
    set(k, v) { handle[k] = v; handle.update(); draw(); },
    both() { root.updateWorld(null); const o = globalThis.__hn.other; return { a: [thing.world[12], thing.world[13], thing.world[14]], b: [o.world[12], o.world[13], o.world[14]], ax: [thing.world[0], thing.world[1], thing.world[2]], scale: [Array.from(thing.scale), Array.from(o.scale)], heard: heard.join(), handle: Array.from(handle.node.position) }; },
    state() { root.updateWorld(null); return { at: Array.from(thing.position), scale: Array.from(thing.scale), world: Array.from(thing.world).slice(0, 8), azimuth: orbit ? orbit.azimuth : 0, over: handle ? handle.over : -1, held: handle ? handle.held : -1, heard: heard.join(), cursor: canvas.style.cursor }; },
    where(p) { const s = camera.project(p); return [(s[0] + 1) * W / 2, (1 - s[1]) * H / 2]; },
    under(x, y) { const p = camera.toGround(x / (W / 2) - 1, 1 - y / (H / 2), 1, [0, 0, 0]); return p && Array.from(p); },
    // the colour at a pixel, or the most coloured of the pixels round it (a line is thin)
    pixel(x, y, round = 0) { draw(); const px = readPixels(renderer).data; let best = [0, 0, 0], most = -1; for (let j = -round; j <= round; j++) for (let i = -round; i <= round; i++) { const k = (((y | 0) + j) * W + (x | 0) + i) * 4, c = [px[k], px[k + 1], px[k + 2]], s = Math.max(...c) - Math.min(...c) + Math.max(...c) / 4; if (s > most) { most = s; best = c; } } return best; },
    // how many pixels of the picture are white, and how wide and high the white is
    white() { draw(); const px = readPixels(renderer).data; let x0 = W, x1 = -1, y0 = H, y1 = -1, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; if (px[k] > 200 && px[k + 1] > 200 && px[k + 2] > 200 && Math.abs(px[k] - px[k + 2]) < 12) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } return { n, wide: x1 - x0 + 1, high: y1 - y0 + 1, left: x0 }; },
  };
  requestAnimationFrame(loop);
})().catch((e) => { globalThis.__hn = { error: String((e && e.stack) || e) }; });
