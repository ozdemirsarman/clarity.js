// The asset step's bench: built by a real Vite build with @clarity-js/gl/assets (tests/e2e/run.mjs),
// then opened. A model the build packed is drawn beside the same model as plain .glb; pictures
// the build packed are drawn beside the same pictures as PNG, each packed kind this GPU reads.
// The result is left in window.__assets.

import { createRenderer, loadGLTF, loadTexture, textureSupport, readPixels, createLights, createPass, Node, Camera } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';
import knot from './knot.glb';
import plainKnot from './knot.glb?url';
import flag from './flag.glb';
import plainFlag from './flag.glb?url';
import wall from './wall.png?texture';
import leaf from './leaf.png?texture';

(async () => {
  const W = 256, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend, support: textureSupport(renderer), textures: {} };

  // the model: packed by the build, and as the file it came from
  const lights = createLights();
  lights.noShadows(renderer); lights.sky('#ffffff', '#404040', 0.9); lights.sun([3, 5, 4], '#ffffff', 2);
  const camera = new Camera();
  camera.perspective(40, 1, 0.1, 100); camera.place([0, 0, 11], [0, 0, 0]);
  const shot = async (src) => { const model = await loadGLTF(src, { lights }), root = new Node(); root.add(model.scene); renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush(); return readPixels(renderer).data; };
  const a = await shot(knot), b = await shot(plainKnot);
  let lit = 0, sum = 0;
  for (let i = 0; i < a.length; i += 4) { if (a[i] + a[i + 1] + a[i + 2] > 40) lit++; sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); }
  out.model = { packed: knot.packed, url: knot.url, names: [knot.nodes.Knot, knot.meshes.Tube, knot.materials.Rubber].join('|'), lit, difference: sum / (a.length / 4 * 3) };

  // a model with a picture inside: the build took the picture out and packed it for the GPU; the page fetches the kind this GPU reads
  const flagShot = async (src) => {
    const model = await loadGLTF(src, { lights, renderer }), root = new Node(), c = model.bounds.center, r = model.bounds.radius;
    root.add(model.scene);
    camera.place([c[0], c[1], c[2] + r * 2.6], c);
    renderer.setTarget(null); renderer.clear(0, 0, 0, 1); renderer.render(root, camera); renderer.flush();
    let map = null; (function walk(n) { const u = n.material && n.material.uniforms; if (u && u.tMap && u.tMap.value) map = u.tMap.value; for (const k of n.children) walk(k); })(model.scene);
    return { data: readPixels(renderer).data, format: map && map.format, levels: map && Array.isArray(map.data) ? map.data.length : 0 };
  };
  const fa = await flagShot(flag), fb = await flagShot(plainFlag);
  let flagLit = 0, err = 0;
  for (let i = 0; i < fa.data.length; i += 4) { if (fa.data[i] + fa.data[i + 1] + fa.data[i + 2] > 40) flagLit++; for (let k = 0; k < 3; k++) { const d = fa.data[i + k] - fb.data[i + k]; err += d * d; } }
  out.flag = { pictures: (flag.pictures || []).map((p) => (p ? [p.width, p.height, p.srgb].join() : 'inside')).join('|'), format: fa.format, levels: fa.levels, plain: fb.format, lit: flagLit, psnr: err ? 10 * Math.log10(255 * 255 / (err / (fa.data.length / 4 * 3))) : 99,
    fetched: performance.getEntriesByType('resource').map((e) => e.name.split('/').pop()).filter((n) => n.startsWith('flag')).map((n) => n.replace(/-[\w-]{8}\./, '.')).sort().join() };
  camera.place([0, 0, 11], [0, 0, 0]);

  // pictures: drawn over the whole canvas (near), and many times over at a sixth of the size (far: the smaller copies)
  const pass = createPass(/* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D tMap; uniform float uTimes;
    void main() { vec4 c = texture(tMap, vec2(vUv.x, 1.0 - vUv.y) * uTimes); o = vec4(c.rgb * c.a, 1.0); }`, { tMap: { value: null }, uTimes: { value: 1 } });
  const draw = (texture, times) => { pass.uniforms.tMap.value = texture; pass.uniforms.uTimes.value = times; renderer.setTarget(null); renderer.clear(0, 0, 0, 1); pass.render(renderer, null); renderer.flush(); return readPixels(renderer).data; };
  const psnr = (x, y) => { let e = 0; for (let i = 0; i < x.length; i += 4) for (let c = 0; c < 3; c++) { const d = x[i + c] - y[i + c]; e += d * d; } return e ? 10 * Math.log10(255 * 255 / (e / (x.length / 4 * 3))) : 99; };
  for (const [name, asset] of [['wall', wall], ['leaf', leaf]]) {
    const plain = await loadTexture(asset.src), near = draw(plain, 1), far = draw(plain, 6);
    for (const kind of ['bc', 'etc']) {
      if (!out.support[kind]) { out.textures[name + '.' + kind] = { skipped: true }; continue; }
      const t = await loadTexture({ ...asset, [kind === 'bc' ? 'etc' : 'bc']: undefined }, { renderer });
      out.textures[name + '.' + kind] = { format: t.format, levels: t.data.length, near: psnr(draw(t, 1), near), far: psnr(draw(t, 6), far) };
    }
  }
  out.chosen = (await loadTexture(wall, { renderer })).format;
  window.__assets = out;
})().catch((e) => { window.__assets = { failed: String(e && e.stack || e).slice(0, 900) }; });
