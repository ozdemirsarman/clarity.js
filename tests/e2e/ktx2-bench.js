// The KTX2 bench: files made by the test (tests/e2e/run.mjs writes them beside this page, their
// levels squeezed by Node's own Zstandard and zlib), read by loadKTX2() and drawn on a real GPU.
// tests/e2e/run.mjs reads window.__ktx. Each is a picture of four squares; what is read back
// from the middle of each square is held against a Texture made of the same bytes by hand.

import { createRenderer, readPixels, createPass, Texture, loadKTX2, openKTX2, readKTX2, bc7UASTC, textureSupport } from '@clarity-js/gl';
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
    for (const name of ['colours', 'upside', 'grey', 'floats', 'bc1', 'etc2', 'bc7', 'astc', 'astc6', 'uastc', 'etc1s', 'etc1sKept', 'etc1sOpen', 'bc4', 'bc5', 'bc4Open', 'eleven', 'nine']) {
      try {
        // etc1sKept: an ETC1S picture with its levels in the file, kept packed where this GPU reads ETC2; etc1sOpen: the same file, opened to pixels
        // bc4Open: the BC4 file opened to bytes, as on a GPU that does not read it
        const t0 = performance.now(), texture = await loadKTX2(`./${name === 'etc1sOpen' ? 'etc1sKept' : name === 'bc4Open' ? 'bc4' : name}.ktx2`, { renderer, pixels: name === 'etc1sOpen' || name === 'bc4Open', ...(/^bc[45]/.test(name) ? { filter: 'nearest' } : null) });
        out[name] = { format: texture.format, size: [texture.width, texture.height], mipmap: texture.mipmap, seen: look(texture), ms: Math.round(performance.now() - t0) };
        texture.dispose?.();
      } catch (e) { out[name] = { error: String(e && e.message || e) }; }
    }
    // every kind of UASTC block in one picture, kept packed where this GPU reads ASTC (the same picture) or, failing that, BC7 (near it), and opened to pixels: drawn texel for texel, the two are held against one another
    const showAlpha = createPass('in vec2 vUv; out vec4 o; uniform sampler2D tPic; void main() { o = vec4(vec3(texture(tPic, vUv).a), 1.0); }', { tPic: box });
    const texels = (texture, pass = show) => {
      box.value = texture; pass.render(renderer, null); renderer.flush();
      const px = readPixels(renderer).data, seen = [];
      for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const i = ((y * 8 + 4) * W + x * 4 + 2) * 4; seen.push(px[i], px[i + 1], px[i + 2]); }
      return seen;
    };
    const held = (a, b, limit) => { let differ = 0, worst = 0; for (let i = 0; i < b.length; i += 3) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > limit) differ++; if (d > worst) worst = d; } return { differ, worst }; };
    for (const name of ['uastcKept', 'uastcNumbers']) {
      const kept = await loadKTX2(`./${name}.ktx2`, { renderer, filter: 'nearest' }), open = await loadKTX2(`./${name}.ktx2`, { renderer, filter: 'nearest', pixels: true }), seen = texels(open), colours = new Set();
      for (let i = 0; i < seen.length; i += 3) colours.add(`${seen[i]},${seen[i + 1]},${seen[i + 2]}`);
      // (a GPU reads a block of colours by a rule a hair apart from the one for numbers, and the screen stretches that hair: 5 of 255 is allowed for colours, 2 for numbers;
      // where it is BC7 the picture was kept as, BC7's coarser ends are allowed for as they are below)
      const loose = kept.format === 'bc7';
      out[name] = { kept: kept.format, open: open.format, texels: seen.length / 3, ...held(texels(kept), seen, name === 'uastcKept' ? (loose ? 20 : 5) : loose ? 10 : 2), colours: colours.size };
      // the same picture as the nearest BC7 blocks, where this GPU reads BC7: made here and given to a Texture. BC7 is near, not exact: 20 of 255 is allowed for colours, 10 for numbers
      if (out.support.bc7) {
        const file = await readKTX2(new Uint8Array(await (await fetch(`./${name}.ktx2`)).arrayBuffer()));
        out[name + 'BC7'] = held(texels(new Texture({ width: 64, height: 32, format: 'bc7', srgb: name === 'uastcKept', data: [bc7UASTC(file.data[0], 64, 32)], filter: 'nearest', wrap: 'repeat', mipmap: false })), seen, name === 'uastcKept' ? 20 : 10);
      }
    }
    // an ETC1S picture of many colours with every shade in its blocks: kept packed where this GPU reads ETC2 (the same picture) or,
    // failing that, BC (the nearest BC1 blocks), and opened to pixels; and where it reads BC, the BC1 blocks the loader makes for a
    // GPU that reads BC alone (a stand-in answers the loader's question; the blocks are drawn by this GPU). BC1 is near, not exact:
    // by its own layout these blocks are within 14 of 255 of the opened pixels, and the screen stretches that; 40 is allowed
    {
      const kept = await loadKTX2('./etc1sShades.ktx2', { renderer, filter: 'nearest' }), open = await loadKTX2('./etc1sShades.ktx2', { renderer, filter: 'nearest', pixels: true }), seen = texels(open);
      out.etc1sShades = { kept: kept.format, open: open.format, ...held(texels(kept), seen, kept.format === 'bc1' ? 40 : 4) };
      if (out.support.bc) {
        const k = await openKTX2(new Uint8Array(await (await fetch('./etc1sShades.ktx2')).arrayBuffer()), { renderer: { compressed: { bc: true, etc: false } } });
        out.etc1sShadesBC1 = { format: k.format, levels: k.data.length, ...held(texels(new Texture({ width: k.width, height: k.height, format: k.format, srgb: k.srgb, data: k.data, filter: 'nearest', wrap: 'repeat', mipmap: false })), seen, 40) };
      }
    }
    // the same with alpha: kept packed in blocks of sixteen bytes, ETC2's where this GPU reads ETC2 (the colours the same, the alpha
    // the nearest ETC2 can say) or BC3's where it reads BC and not ETC2; and, where it reads BC, the BC3 blocks the loader makes for a
    // GPU that reads BC alone. The alpha is looked at as a grey
    {
      const kept = await loadKTX2('./etc1sAlpha.ktx2', { renderer, filter: 'nearest' }), open = await loadKTX2('./etc1sAlpha.ktx2', { renderer, filter: 'nearest', pixels: true }), seen = texels(open), seenA = texels(open, showAlpha), loose = kept.format === 'bc3';
      const alphas = new Set(); for (let i = 0; i < seenA.length; i += 3) alphas.add(seenA[i]);
      out.etc1sAlpha = { kept: kept.format, open: open.format, alphas: alphas.size, colours: held(texels(kept), seen, loose ? 40 : 4), alpha: held(texels(kept, showAlpha), seenA, loose ? 20 : 10) };
      if (out.support.bc) {
        const k = await openKTX2(new Uint8Array(await (await fetch('./etc1sAlpha.ktx2')).arrayBuffer()), { renderer: { compressed: { bc: true, etc: false } } });
        const blocks = new Texture({ width: k.width, height: k.height, format: k.format, srgb: k.srgb, data: k.data, filter: 'nearest', wrap: 'repeat', mipmap: false });
        out.etc1sAlphaBC3 = { format: k.format, colours: held(texels(blocks), seen, 40), alpha: held(texels(blocks, showAlpha), seenA, 20) };
      }
    }
    // a large one: a megabyte of pixels squeezed with Zstandard, opened in the page
    const t0 = performance.now(), big = await loadKTX2('./big.ktx2', { renderer });
    out.big = { size: [big.width, big.height], ms: Math.round(performance.now() - t0), seen: look(big) };
  } catch (e) { out.error = String(e && e.stack || e); }
  window.__ktx = out;
})();
