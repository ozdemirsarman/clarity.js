// The second surface bench: a video as a texture, and a scene that mirrors itself through a
// reflection probe, on a real GPU. tests/e2e/run.mjs reads window.__s2. The lights are told
// not to make the picture ready for a screen, so what is read back is light itself (up to 1).

import { createRenderer, createLights, readPixels, basic, standard, box, sphere, normals, Node, Camera, Geometry, createPass, videoTexture, reflectionProbe } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 384, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend };
  const frames = (n) => new Promise((done) => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : done()); step(); });

  // ── a video: a small canvas painted one colour, played as a stream ──
  {
    const paint = document.createElement('canvas'); paint.width = 64; paint.height = 48;
    const g = paint.getContext('2d'); let colour = '#ff0000', tick = 0;
    const repaint = () => { g.fillStyle = colour; g.fillRect(0, 0, 64, 48); g.fillStyle = tick++ % 2 ? '#000' : '#111'; g.fillRect(0, 0, 1, 1); };       // one pixel that changes, so that there is always a new frame
    repaint();
    const timer = setInterval(repaint, 30);
    const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = paint.captureStream(30);
    let told = 0;
    const film = videoTexture(video, { onFrame: () => told++ });
    const show = createPass('in vec2 vUv; out vec4 o; uniform sampler2D tFilm; void main() { o = vec4(texture(tFilm, vUv).rgb, 1.0); }', { tFilm: { value: film } });
    const middle = () => { show.render(renderer, null); renderer.flush(); const px = readPixels(renderer).data, i = ((H >> 1) * W + (W >> 1)) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    out.video = { before: { size: [film.width, film.height], ready: film.ready, colour: middle() } };
    try {
      await video.play();
      const until = async (test, ms = 8000) => { const t0 = performance.now(); while (!test() && performance.now() - t0 < ms) await frames(2); return test(); };
      out.video.played = await until(() => film.ready && told >= 2);
      out.video.red = { size: [film.width, film.height], colour: middle(), told };
      colour = '#00ff00'; const at = told;
      await until(() => told >= at + 4); await frames(4);
      out.video.green = { colour: middle(), more: told - at };
      film.dispose(); const stopped = told;
      await frames(12);
      out.video.after = told - stopped;
    } catch (e) { out.video.error = String(e && e.message || e); }
    clearInterval(timer); video.srcObject = null;
  }

  // ── a reflection probe: a mirror ball between a red wall, a blue wall and a bright ceiling ──
  {
    const lights = createLights(); lights.noShadows(renderer); lights.toScreen(false); lights.sky('#000000', '#000000', 0); lights.sun([0, 1, 0], '#ffffff', 0);
    const shape = (p) => new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p, 180) } } });
    const flat = (p, color, at) => { const n = new Node(new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } }), basic(lights, { color })); n.position = at; return n; };
    const root = new Node(), right = flat(box(0.2, 10, 10), [1, 0, 0], [5, 0, 0]);
    root.add(right, flat(box(0.2, 10, 10), [0, 0, 1], [-5, 0, 0]), flat(box(10, 0.2, 10), [3, 3, 3], [0, 5, 0]));
    const ball = new Node(shape(sphere(1, 4)), standard(lights, { color: '#ffffff', metalness: 1, roughness: 0.05 })); root.add(ball);
    const camera = new Camera(); camera.perspective(40, W / H, 0.5, 60); camera.place([0, 0, 4.5], [0, 0, 0]);
    const where = (p) => { const s = camera.project(p); return [(s[0] + 1) * W / 2, (1 - s[1]) * H / 2]; };
    const look = () => {
      renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
      const px = readPixels(renderer).data, at = (p) => { const [x, y] = where(p), i = ((y | 0) * W + (x | 0)) * 4; return [px[i], px[i + 1], px[i + 2]].map((v) => +(v / 255).toFixed(3)); };
      // points of the ball whose mirror picture, seen from the camera, lies to the right, to the left, and above
      const k = Math.SQRT1_2;
      return { right: at([k, 0, k]), left: at([-k, 0, k]), top: at([0, k, k]), wall: at([4.9, 0, -4.6]) };
    };
    const num = (c) => Array.from(c).map((v) => +v.toFixed(3));
    out.probe = { before: look() };
    const probe = reflectionProbe(lights, { position: [0, 0, 0] });
    const t0 = performance.now(), env = probe.capture(renderer, root);
    out.probe.took = Math.round(performance.now() - t0);
    out.probe.env = { right: num(env.at(1, 0, 0, 0)), left: num(env.at(-1, 0, 0, 0)), up: num(env.at(0, 1, 0, 0)), front: num(env.at(0, 0, 1, 0)) };
    out.probe.screen = lights.uniforms.uScreen.value;
    out.probe.mirror = look();
    ball.material.set({ metalness: 0, roughness: 1 });
    out.probe.matte = look();
    ball.material.set({ metalness: 1, roughness: 0.6 });
    out.probe.rough = look();
    // the red wall turns green: the ball knows when the probe has looked again
    right.material.set({ color: [0, 1, 0] }); ball.material.set({ metalness: 1, roughness: 0.05 });
    out.probe.stale = look();
    probe.capture(renderer, root);
    out.probe.again = look();
    probe.dispose();
    out.probe.gone = look();
    // ── several probes: two rooms with a wall between them (yellow on its west face, green on its east), a mirror ball and a probe in each ──
    {
      const rooms = new Node(), mirror = () => standard(lights, { color: '#ffffff', metalness: 1, roughness: 0.05 });
      rooms.add(flat(box(0.2, 10, 10), [1, 0, 0], [5, 0, 0]), flat(box(0.2, 10, 10), [0, 0, 1], [-5, 0, 0]), flat(box(0.1, 10, 10), [1, 1, 0], [-0.06, 0, 0]), flat(box(0.1, 10, 10), [0, 1, 0], [0.06, 0, 0]));
      const west = new Node(shape(sphere(0.6, 4)), mirror()), east = new Node(shape(sphere(0.6, 4)), mirror());
      west.position = [-1.6, 0, 0]; east.position = [1.6, 0, 0]; rooms.add(west, east);
      const see = () => {
        renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(rooms, camera); renderer.flush();
        const px = readPixels(renderer).data, at = (p) => { const [x, y] = where(p), i = ((y | 0) * W + (x | 0)) * 4; return [px[i], px[i + 1], px[i + 2]].map((v) => +(v / 255).toFixed(3)); };
        // on each ball: the point that mirrors the wall between the rooms, and the point that mirrors its room's outer wall
        const k = 0.6 * Math.SQRT1_2;
        return { westIn: at([-1.6 + k, 0, k]), westOut: at([-1.6 - k, 0, k]), eastIn: at([1.6 - k, 0, k]), eastOut: at([1.6 + k, 0, k]) };
      };
      const pw = reflectionProbe(lights, { position: [-1.6, 0, 0] }), pe = reflectionProbe(lights, { position: [1.6, 0, 0] });
      pw.capture(renderer, rooms); out.rooms = { one: see() };
      pe.capture(renderer, rooms); out.rooms.two = see();
      pe.dispose(); out.rooms.back = see();
      pw.dispose();
    }
    // the same on the GPU, with nothing read back: the wall red again, the same three balls, and then the wall green in the next look
    right.material.set({ color: [1, 0, 0] });
    const live = reflectionProbe(lights, { position: [0, 0, 0] }), L = out.probe.live = {};
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.flush();
    const before = readPixels(renderer).data.slice(0, 64).join();
    live.update(renderer, root);
    L.env = { live: live.env.live, levels: live.env.levels, rows: live.env.rows, width: live.env.width, high: live.env.texture.height, defines: Object.keys(ball.material.defines).sort().join() };
    renderer.setTarget(null); renderer.flush();
    L.untouched = readPixels(renderer).data.slice(0, 64).join() === before;       // the screen's corner is not drawn on
    L.mirror = look();
    ball.material.set({ metalness: 0, roughness: 1 }); L.matte = look();
    ball.material.set({ metalness: 1, roughness: 0.6 }); L.rough = look();
    right.material.set({ color: [0, 1, 0] }); ball.material.set({ metalness: 1, roughness: 0.05 });
    L.stale = look();
    const t1 = performance.now();
    for (let i = 0; i < 20; i++) live.update(renderer, root);
    renderer.flush(); L.took = +((performance.now() - t1) / 20).toFixed(2);
    L.again = look();
    // back to surroundings made in the page: the shaders read their nine numbers where those are kept
    const slow = reflectionProbe(lights, { position: [0, 0, 0] }); slow.capture(renderer, root);
    L.slowAfter = look(); L.definesAfter = Object.keys(ball.material.defines).sort().join();
    slow.dispose(); live.dispose();
    L.gone = look();
  }
  globalThis.__s2 = out;
})().catch((e) => { globalThis.__s2 = { error: String((e && e.stack) || e) }; });
