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
    // every kind of UASTC block in one picture, kept packed where this GPU reads ASTC, and opened to pixels: drawn texel for texel, the two are held against one another
    for (const name of ['uastcKept', 'uastcNumbers']) {
      const grid = async (pixels) => {
        const texture = await loadKTX2(`./${name}.ktx2`, { renderer, filter: 'nearest', pixels });
        box.value = texture; show.render(renderer, null); renderer.flush();
        const px = readPixels(renderer).data, seen = [];
        for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const i = ((y * 8 + 4) * W + x * 4 + 2) * 4; seen.push(px[i], px[i + 1], px[i + 2]); }
        return { format: texture.format, seen };
      };
      const kept = await grid(false), open = await grid(true), colours = new Set();
      let differ = 0, worst = 0;
      for (let i = 0; i < open.seen.length; i += 3) { const d = Math.max(Math.abs(kept.seen[i] - open.seen[i]), Math.abs(kept.seen[i + 1] - open.seen[i + 1]), Math.abs(kept.seen[i + 2] - open.seen[i + 2])); if (d > (name === 'uastcKept' ? 5 : 2)) differ++; if (d > worst) worst = d; colours.add(`${open.seen[i]},${open.seen[i + 1]},${open.seen[i + 2]}`); }
      // (a GPU reads a block of colours by a rule a hair apart from the one for numbers, and the screen stretches that hair: 5 of 255 is allowed for colours, 2 for numbers)
      out[name] = { kept: kept.format, open: open.format, texels: open.seen.length / 3, differ, worst, colours: colours.size };
    }
    // a large one: a megabyte of pixels squeezed with Zstandard, opened in the page
    const t0 = performance.now(), big = await loadKTX2('./big.ktx2', { renderer });
    out.big = { size: [big.width, big.height], ms: Math.round(performance.now() - t0), seen: look(big) };
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__ktx = out;
})();
