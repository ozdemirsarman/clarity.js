// Reversed depth on a real GPU. Two walls far away, half a metre apart, with the near plane five
// centimetres from the eye: with ordinary 24-bit depth the far one shows through the near one; with
// reversed 32-bit float depth it does not. A wall at Infinity's edge is drawn with a far plane at
// Infinity. And a pass of the lens reads the depth back as distances, the same either way.
// tests/e2e/run.mjs reads window.__depth.

import { createRenderer, createLights, readPixels, basic, plane, normals, Node, Camera, Geometry, createLens, lensPass, LENS_DEPTH } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const out = {};
  try {
    const W = 200, H = 200, canvas = document.createElement('canvas');
    document.body.appendChild(canvas);
    const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
    renderer.setSize(W, H);
    out.backend = renderer.backend; out.can = !!renderer.reversedDepth;
    const lights = createLights(); lights.noShadows(renderer);
    const wall = (size, color, z) => { const p = plane(size, size); const n = new Node(new Geometry({ attributes: { position: { data: p }, normal: { data: normals(p) } } }), basic(lights, { color })); n.position = [0, 0, z]; return n; };      // a plane faces +z: the eye
    const root = new Node();
    root.add(wall(9000, '#ff0000', -4000), wall(9000, '#0000ff', -4000.5));
    const camera = new Camera(); camera.perspective(60, 1, 0.05, 20000); camera.place([0, 0, 0], [0, 0, -1]);
    const count = (px) => { let red = 0, blue = 0; for (let i = 0; i < px.length; i += 4) { if (px[i] > px[i + 2] + 60) red++; else if (px[i + 2] > px[i] + 60) blue++; } return { red, blue }; };      // through the lens's film curve a red is not pure
    const ctx = (reversed) => ({ renderer, scene: root, camera, canvas, lights, background: () => [0, 0, 0], reversed });
    const shot = async (lens) => { lens.setPixelRatio(1); lens.setSize(W, H); lens.render(0); renderer.flush(); return readPixels(renderer).data; };

    // the two walls, both ways
    const plainLens = createLens({ bloom: 0, samples: 0 })(ctx(false)), backLens = createLens({ bloom: 0, samples: 0 })(ctx(true));
    out.plain = count(await shot(plainLens));
    out.reversed = count(await shot(backLens));
    plainLens.dispose(); backLens.dispose();

    // a far plane at Infinity: a wall ten thousand kilometres away is drawn, and still in front of the one behind it
    root.children.length = 0; root.add(wall(4e7, '#ff0000', -1e7), wall(4e7, '#0000ff', -1.0001e7));
    camera.perspective(60, 1, 0.05, Infinity); camera.place([0, 0, 0], [0, 0, -1]);
    const inf = createLens({ bloom: 0, samples: 0 })(ctx(true));
    out.infinite = count(await shot(inf));
    inf.dispose();

    // the depth read back: a pass writes the distance (whole metres in red, the rest in green) and whether it is sky (blue)
    const SAY = /* glsl */`
in vec2 vUv; out vec4 o;
uniform sampler2D tColor;
${LENS_DEPTH}
void main() { if (skyAt(vUv)) { o = vec4(0.0, 0.0, 1.0, 1.0); return; } float d = -viewZ(vUv); o = vec4(floor(d) / 255.0, fract(d), 0.0, 1.0); }`;
    root.children.length = 0;
    const near = wall(10, '#ffffff', -10); near.position = [-2.5, 0, -10];
    const farther = wall(10, '#ffffff', -37.25); farther.position = [2.5 * 3.725, 0, -37.25];
    root.add(near, farther);
    camera.perspective(60, 1, 0.1, 1000); camera.place([0, 0, 0], [0, 0, -1]);
    const read = async (reversed) => {
      const lens = createLens({ bloom: 0, samples: 0, passes: [lensPass(SAY, { depth: true, stage: 'screen' })] })(ctx(reversed));
      const px = await shot(lens); lens.dispose();
      const at = (x, y) => { const i = (y * W + x) * 4; return px[i + 2] > 200 ? 'sky' : Math.round((px[i] + px[i + 1] / 255) * 100) / 100; };
      return { left: at(50, 100), right: at(150, 100), sky: at(100, 5) };
    };
    out.readPlain = await read(false);
    out.readReversed = await read(true);
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__depth = out;
})();
