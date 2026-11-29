// The compute bench: steps run on the GPU and checked against the same arithmetic in JavaScript,
// on WebGL2 (transform feedback) and, with ?gpu, on WebGPU (a compute pass). One GLSL source each.
// Bundled and opened by tests/e2e/run.mjs; the result is left in window.__compute.

import { createRenderer, compute, readPixels, Node, Camera, material } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 200, H = 200, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const f = Math.fround, out = { backend: renderer.backend };
  const worst = (a, b) => { let m = 0; for (let i = 0; i < b.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]) / (1 + Math.abs(b[i]))); return m; };

  // 1 · every element on its own: weights on springs (where it is, how fast it moves)
  {
    const N = 300, K = 12, DT = 1 / 60, STEPS = 120, uDt = { value: DT };
    const start = (i) => [Math.sin(i) * 2, Math.cos(i * 0.7), 0, 0.5];
    const sim = compute(renderer, { count: N, state: { s: { size: 4, data: start } }, uniforms: { uDt, uK: { value: K } }, step: /* glsl */`
      uniform float uDt; uniform float uK;
      void main() { vec2 v = s.zw - uK * s.xy * uDt; s = vec4(s.xy + v * uDt, v); }` });
    sim.run(STEPS);
    const want = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      let [x, y, vx, vy] = start(i).map(f);
      for (let n = 0; n < STEPS; n++) { vx = f(vx - f(f(f(K) * x) * f(DT))); vy = f(vy - f(f(f(K) * y) * f(DT))); x = f(x + f(vx * f(DT))); y = f(y + f(vy * f(DT))); }
      want.set([x, y, vx, vy], i * 4);
    }
    const got = await sim.read('s');
    out.springs = { n: got.length, error: worst(got, want), moved: Math.abs(got[4] - start(1)[0]) };
    sim.dispose();
  }

  // 2 · elements that read their neighbours by number: heat going round a ring (more than one row of a texture's worth)
  {
    const N = 1500, STEPS = 40, start = (i) => (i % 50 === 0 ? 100 : 0);
    const sim = compute(renderer, { count: N, state: { heat: { size: 1, data: start } }, uniforms: { uMix: { value: 0.5 } }, step: /* glsl */`
      uniform float uMix;
      void main() { int l = (index + count - 1) % count, r = (index + 1) % count; heat = mix(heat, 0.5 * (at_heat(l) + at_heat(r)), uMix); }` });
    sim.run(STEPS);
    let a = new Float32Array(N), b = new Float32Array(N);
    for (let i = 0; i < N; i++) a[i] = start(i);
    for (let n = 0; n < STEPS; n++) { for (let i = 0; i < N; i++) { const m = f(0.5 * f(a[(i + N - 1) % N] + a[(i + 1) % N])); b[i] = f(a[i] + f(f(m - a[i]) * 0.5)); } const t = a; a = b; b = t; }
    const got = await sim.read('heat');
    let sum = 0; for (let i = 0; i < N; i++) sum += got[i];
    out.ring = { n: got.length, error: worst(got, a), sum, last: got[N - 1], spread: got[1] };
    // numbers put in from JavaScript are what the next step starts from
    const flat = new Float32Array(N).fill(7);
    sim.write('heat', flat); sim.run(3);
    const after = await sim.read('heat');
    out.written = { first: after[0], middle: after[777], last: after[N - 1] };
    sim.dispose();
  }

  // 3 · every element reads every other: bodies that pull on each other, and are drawn from the same buffers
  {
    const N = 64, STEPS = 30, DT = 0.01, uDt = { value: DT };
    const P = (i) => [Math.cos(i * 2.4) * (1 + (i % 5) * 0.4), Math.sin(i * 1.7) * 1.5, Math.sin(i * 2.4) * (1 + (i % 7) * 0.3)], M = (i) => 0.5 + (i % 4) * 0.25;
    const sim = compute(renderer, { count: N, state: { position: { size: 3, data: P }, velocity: { size: 3 }, mass: { size: 1, data: M } }, uniforms: { uDt }, step: /* glsl */`
      uniform float uDt;
      void main() {
        vec3 a = vec3(0.0);
        for (int j = 0; j < count; j++) {
          if (j == index) continue;
          vec3 d = at_position(j) - position; float r2 = dot(d, d) + 0.05;
          a += d * (at_mass(j) / (r2 * sqrt(r2)));
        }
        velocity += a * uDt;
        position += velocity * uDt;
      }` });
    // the same, by hand
    let p = new Float32Array(N * 3), v = new Float32Array(N * 3), q = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) p.set(P(i), i * 3);
    for (let n = 0; n < STEPS; n++) {
      for (let i = 0; i < N; i++) {
        let ax = 0, ay = 0, az = 0;
        for (let j = 0; j < N; j++) {
          if (j === i) continue;
          const dx = f(p[j * 3] - p[i * 3]), dy = f(p[j * 3 + 1] - p[i * 3 + 1]), dz = f(p[j * 3 + 2] - p[i * 3 + 2]);
          const r2 = f(f(f(f(dx * dx) + f(dy * dy)) + f(dz * dz)) + f(0.05)), k = f(f(M(j)) / f(r2 * f(Math.sqrt(r2))));
          ax = f(ax + f(dx * k)); ay = f(ay + f(dy * k)); az = f(az + f(dz * k));
        }
        v[i * 3] = f(v[i * 3] + f(ax * f(DT))); v[i * 3 + 1] = f(v[i * 3 + 1] + f(ay * f(DT))); v[i * 3 + 2] = f(v[i * 3 + 2] + f(az * f(DT)));
        q[i * 3] = f(p[i * 3] + f(v[i * 3] * f(DT))); q[i * 3 + 1] = f(p[i * 3 + 1] + f(v[i * 3 + 1] * f(DT))); q[i * 3 + 2] = f(p[i * 3 + 2] + f(v[i * 3 + 2] * f(DT)));
      }
      const t = p; p = q; q = t;
    }
    sim.run(STEPS);
    const got = await sim.read('position'), mass = await sim.read('mass');
    out.bodies = { n: got.length, error: worst(got, p), mass: mass[5], moved: Math.hypot(got[0] - P(0)[0], got[1] - P(0)[1], got[2] - P(0)[2]) };

    // drawn: a square for every body, then a point for every body
    const camera = new Camera(), root = new Node();
    camera.perspective(40, W / H, 0.1, 100); camera.place([0, 0, 12], [0, 0, 0]);
    const lit = () => { const px = readPixels(renderer).data; let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 60) n++; return n; };
    const show = () => { renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush(); return lit(); };
    const squares = sim.node({ attributes: { corner: { data: new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), size: 2 } }, count: 6 }, material({
      vertex: /* glsl */`in vec2 corner; in vec3 at; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; void main() { vec4 e = viewMatrix * vec4(at, 1.0); e.xy += corner * 0.12; gl_Position = projectionMatrix * e; }`,
      fragment: /* glsl */`out vec4 o; void main() { o = vec4(1.0, 0.6, 0.2, 1.0); }`, cull: 'none' }), { position: 'at', velocity: 'unusedV', mass: 'unusedM' });
    root.add(squares);
    const before = show();
    sim.run(40);
    const after = show();
    out.squares = { before, after, calls: renderer.stats.calls };
    root.remove(squares);
    // points with a size: 9 pixels across, round
    const dots = sim.points(material({
      vertex: /* glsl */`in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position * 3.0, 1.0); gl_PointSize = 9.0; }`,
      fragment: /* glsl */`out vec4 o; void main() { if (length(gl_PointCoord - 0.5) > 0.5) discard; o = vec4(0.4, 0.8, 1.0, 1.0); }`, depthTest: false }));
    root.add(dots);
    out.points = { lit: show() };
    sim.dispose();
  }
  window.__compute = out;
})().catch((e) => { window.__compute = { failed: String(e && e.stack || e).slice(0, 900) }; });
