// The KTX2 bench: files made by the test (tests/e2e/run.mjs writes them beside this page, their
// levels squeezed by Node's own Zstandard and zlib), read by loadKTX2() and drawn on a real GPU.
// tests/e2e/run.mjs reads window.__ktx. Each is a picture of four squares; what is read back
// from the middle of each square is held against a Texture made of the same bytes by hand.

import { createRenderer, readPixels, createPass, Texture, loadKTX2, textureSupport } from '@clarity-js/gl';
import { createGPURenderer } from '@clarity-js/gl/webgpu';

(async () => {
  const W = 256, H = 256, canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  const renderer = /[?&]gpu\b/.test(location.search) ? await createGPURenderer(canvas) : createRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  const out = { backend: renderer.backend, support: textureSupport(renderer) };
  const box = { value: null }, show = createPass('in vec2 vUv; out vec4 o; uniform sampler2D tPic; void main() { o = vec4(texture(tPic, vUv).rgb, 1.0); }', { tPic: box });
  // the middles of the four squares, as the page's corners: [left, right] × [one row, the other]
  const look = (texture) => {
    box.value = texture; show.render(renderer, null); renderer.flush();
    const px = readPixels(renderer).data, at = (x, y) => { const i = (y * W + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    return [at(64, 64), at(192, 64), at(64, 192), at(192, 192)];
  };
  try {
    const px = new Uint8Array(8 * 8 * 4);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) px.set(y < 4 ? (x < 4 ? [255, 0, 0, 255] : [0, 255, 0, 255]) : (x < 4 ? [0, 0, 255, 255] : [255, 255, 255, 255]), (y * 8 + x) * 4);
    out.byHand = look(new Texture({ width: 8, height: 8, data: px, format: 'srgb8', filter: 'linear', wrap: 'repeat', mipmap: true }));
    for (const name of ['colours', 'upside', 'grey', 'floats', 'bc1', 'etc2', 'uastc', 'etc1s', 'etc1sKept', 'etc1sOpen', 'bc7']) {
      try {
        // etc1sKept: an ETC1S picture with its levels in the file, kept packed where this GPU reads ETC2; etc1sOpen: the same file, opened to pixels
        const t0 = performance.now(), texture = await loadKTX2(`./${name === 'etc1sOpen' ? 'etc1sKept' : name}.ktx2`, { renderer, pixels: name === 'etc1sOpen' });
        out[name] = { format: texture.format, size: [texture.width, texture.height], mipmap: texture.mipmap, seen: look(texture), ms: Math.round(performance.now() - t0) };
        texture.dispose?.();
      } catch (e) { out[name] = { error: String(e && e.message || e) }; }
    }
    // a large one: a megabyte of pixels squeezed with Zstandard, opened in the page
    const t0 = performance.now(), big = await loadKTX2('./big.ktx2', { renderer });
    out.big = { size: [big.width, big.height], ms: Math.round(performance.now() - t0), seen: look(big) };
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__ktx = out;
})();
