/**
 * 1.11 — reversed depth: the projection worked out for it, a far plane at Infinity, and what the WebGL2
 * renderer does with a target whose depth is reversed (on a recording stand-in for WebGL2; the real GPU
 * is in tests/e2e, "Reversed depth").
 */
import { assert, assertEqual } from './harness.js';
import { glForTests } from './scene.js';

const tests = [];
const t = (name, fn) => tests.push({ name, fn });
const close = (a, b, e = 1e-6) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
// depth of a point at view-space z through a projection (column-major), and how the GPU keeps it
const ndc = (m, z) => (m[10] * z + m[14]) / (m[11] * z + m[15]);

t('RD1: Camera.reversedProjection: the near plane at depth 1 and the far one at 0, exactly 1 minus the ordinary depth in between; for a perspective, a far plane at Infinity, an orthographic camera and a projection set by hand; x and y as the projection is now', async () => {
  const { G } = await glForTests();
  const cam = new G.Camera();
  cam.perspective(60, 1.5, 0.05, 20000);
  const p = cam.projection, r = cam.reversedProjection;
  assert(close(ndc(r, -0.05), 1) && Math.abs(ndc(r, -20000)) < 1e-9, 'near 1, far 0');
  for (const z of [-0.07, -1, -37.25, -4000, -19999]) assert(close(ndc(r, z), 1 - (ndc(p, z) * 0.5 + 0.5), 1e-5), `1 − d at ${z}`);
  for (const i of [0, 5, 8, 9, 11, 15]) assertEqual(r[i], p[i], 'x, y and w are the projection\'s: ' + i);
  // two walls half a metre apart four kilometres away: different depths as 32-bit floats when reversed
  const f32 = (v) => Math.fround(v);
  assert(f32(ndc(r, -4000)) !== f32(ndc(r, -4000.5)), 'reversed: the two walls have two depths');
  assert(Math.fround(ndc(p, -4000) * 0.5 + 0.5) === Math.fround(ndc(p, -4000.5) * 0.5 + 0.5) || Math.round((ndc(p, -4000) * 0.5 + 0.5) * 16777215) === Math.round((ndc(p, -4000.5) * 0.5 + 0.5) * 16777215), 'ordinary 24-bit depth: one');
  cam.projection[8] = 0.01; assertEqual(cam.reversedProjection[8], Math.fround(0.01), 'an upscaler moving it aside is followed');
  // Infinity
  cam.perspective(50, 1, 0.1, Infinity);
  assert(Number.isFinite(cam.projection[10]) && Number.isFinite(cam.projection[14]) && cam.projection[10] === -1, 'the ordinary projection with no far plane is finite: ' + Array.from(cam.projection));
  const ri = cam.reversedProjection;
  assert(close(ndc(ri, -0.1), 1) && ndc(ri, -1e12) > 0 && ndc(ri, -1e12) < 1e-12 && ri[10] === 0, 'reversed with no far plane: near 1, far things just above 0');
  const ray = cam.ray(0.3, -0.2), plain = new G.Camera(); plain.perspective(50, 1, 0.1, 1000); const ray2 = plain.ray(0.3, -0.2);
  assert(ray.direction.every((v, i) => close(v, ray2.direction[i], 1e-5)) && ray.origin.every(Number.isFinite), 'a ray through the screen with no far plane: ' + JSON.stringify(ray));
  // orthographic
  cam.ortho(-5, 5, -3, 3, 1, 101);
  const ro = cam.reversedProjection;
  assert(close(ndc(ro, -1), 1) && close(ndc(ro, -101), 0) && close(ndc(ro, -51), 0.5), 'orthographic: near 1, far 0, linear between');
  // set by hand (a headset gives its own): turned over as it is
  const hand = new G.Camera(); hand.perspective(60, 1, 0.1, 100); const made = Array.from(hand.projection);
  G.mat4.perspective(hand.projection, 1.2, 1, 0.2, 300);
  const rh = hand.reversedProjection;
  assert(close(ndc(rh, -0.2), 1, 1e-4) && close(ndc(rh, -300), 0, 1e-4), 'a projection replaced by hand is not mistaken for the lens it was made as: ' + JSON.stringify([made[10], rh[10]]));
});

t('RD2: the WebGL2 renderer: a target asked for reversed depth is one only where EXT_clip_control is there; into it, depth is cleared to 0, tested with GEQUAL, clip space is 0 … 1; anything else goes back to the ordinary way', async () => {
  const kit = await glForTests(), G = kit.G;
  const run = (withClip) => {
    const calls = [];
    const canvas = { width: 64, height: 64, addEventListener() {}, getContext() {
      const inner = kit.fakeGL(canvas);
      return new Proxy(inner, { get(o, k) {
        if (k === 'getExtension') return (n) => (n === 'EXT_clip_control' ? (withClip ? { LOWER_LEFT_EXT: 0x8CA1, ZERO_TO_ONE_EXT: 0x935F, NEGATIVE_ONE_TO_ONE_EXT: 0x935E, clipControlEXT: (a, b) => calls.push(['clip', b === 0x935F ? '0..1' : '-1..1']) } : null) : o.getExtension(n));
        if (k === 'clearDepth' || k === 'depthFunc') return (v) => calls.push([k, v === o.GEQUAL ? 'GEQUAL' : v === o.LEQUAL ? 'LEQUAL' : v]);
        if (k === 'uniformMatrix4fv') return (loc, tr, v) => calls.push(['matrix', Array.from(v)]);
        return o[k];
      } });
    } };
    const renderer = G.createRenderer(canvas), lights = G.createLights();
    const cam = new G.Camera(); cam.perspective(60, 1, 0.05, 1000); cam.place([0, 0, 0], [0, 0, -1]);
    const mesh = new G.Node(new G.Geometry({ attributes: { position: { data: G.plane(1, 1) } } }), G.basic(lights));
    mesh.cull = false;
    const root = new G.Node(); root.add(mesh);
    const rt = renderer.target(16, 16, { depth: true, reversed: true }), plain = renderer.target(16, 16, { depth: true });
    calls.length = 0;
    renderer.setTarget(rt); renderer.clear(); renderer.render(root, cam);
    const into = calls.splice(0);
    renderer.setTarget(plain); renderer.clear(); renderer.render(root, cam);
    return { can: renderer.reversedDepth, reversed: rt.reversed, into, after: calls.splice(0), cam };
  };
  const yes = run(true), no = run(false);
  assertEqual(yes.can + ' ' + yes.reversed + ' / ' + no.can + ' ' + no.reversed, 'true true / false false');
  const s = (list) => list.filter((c) => c[0] !== 'matrix').map((c) => c.join(' ')).filter((c, i, a) => c !== a[i - 1]).join(', ');      // a call said twice in a row counts once
  assertEqual(s(yes.into), 'clearDepth 0, clip 0..1, depthFunc GEQUAL', 'into the reversed target');
  assertEqual(s(yes.after), 'clearDepth 1, clip -1..1, depthFunc LEQUAL', 'and back for an ordinary one');
  assertEqual(s(no.into), 'clearDepth 1, depthFunc LEQUAL', 'no EXT_clip_control: an ordinary target, drawn the ordinary way');
});

export const depthTests = tests;
