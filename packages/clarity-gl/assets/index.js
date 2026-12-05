// @clarity-js/gl/assets — the asset step of the build: models and pictures made small before
// they are sent, and named so the editor knows them.
//
//   // vite.config.js
//   import clarity from '@ozsarman/clarityjs/vite'
//   import assets from '@clarity-js/gl/assets'
//   export default { plugins: [clarity(), assets()] }
//
//   import ship from './ship.glb'                  // ship.url, ship.clips.Fly, ship.nodes.Hull …
//   <Model src={ ship } />
//   import wall from './wall.png?texture'          // ?texture&linear for numbers (normals, roughness)
//   const map = await loadTexture(wall)
//
// A model (.glb, or a .gltf with its files beside it) is packed (./model.js): about a fifth of its
// size is usual for the mesh itself, and its own pictures are packed for the GPU beside it. A picture (.png, .jpg) is packed twice, the way desktop GPUs keep pictures and the way phones do
// (./texture.js); the page fetches the one its GPU reads, or the picture itself where it reads
// neither. Beside each model a small TypeScript file is written (ship.d.glb.ts) with its nodes,
// materials and clips by name: a clip that is not in the file does not compile. For that, and
// for ?texture, the project's tsconfig needs "allowArbitraryExtensions": true and
// "types": ["@clarity-js/gl/assets/client"].
//
// While developing (vite dev) nothing is packed: the page gets the file as it is, with the same
// names. `pack: true` packs there too. It is a Rollup plugin as well; without a bundler, the
// functions are here to call: packModel(), packTexture(), modelTypes().

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { packModel, readGLB, writeGLB, gatherGLTF, describe, modelTypes, modelModule } from './model.js';
import { packTexture } from './texture.js';
import { decodePNG } from './png.js';
import { jpegSize } from './jpeg.js';

export { packModel, readGLB, writeGLB, gatherGLTF, describe, modelTypes, modelModule } from './model.js';
export { packTexture, encodeBlocks, resize, TEXTURE_TYPES } from './texture.js';
export { decodePNG, encodePNG } from './png.js';
export { decodeJPEG, jpegSize } from './jpeg.js';
export { solidGLB, solidPicture, solidPNG, solidSTL, solid3MF, solidSTEP, sectionSVG, sectionPicture, sectionPNG } from './solid.js';

const VERSION = 1;

/**
 * options: models (true), textures (true), types (true: write name.d.glb.ts beside each model),
 * pack (packs in a build and not while developing; true or false to say otherwise),
 * positionBits (14), uvBits (12), maxSize (4096: the longest side of a packed picture),
 * cache (a folder to keep packed pictures in between builds; default node_modules/.cache/clarity-gl-assets).
 */
export default function assets({ models = true, textures = true, types = true, pack, positionBits = 14, uvBits = 12, maxSize = 4096, cache } = {}) {
  let vite = null, root = process.cwd();
  const packing = () => pack ?? (vite ? vite.command === 'build' : true);
  const hash = (...parts) => { const h = crypto.createHash('sha1'); for (const p of parts) h.update(p); return h.digest('hex'); };
  const served = (file) => { const rel = path.relative(root, file).split(path.sep).join('/'); return rel.startsWith('..') ? '/@fs/' + file.split(path.sep).join('/') : '/' + rel; };
  // a file for the page to fetch → the JavaScript that says where it is
  function emit(ctx, name, ext, source) {
    const stem = name.replace(/[^\w.-]+/g, '_');
    if (!vite) return `import.meta.ROLLUP_FILE_URL_${ctx.emitFile({ type: 'asset', name: `${stem}.${ext}`, source })}`;
    const fileName = path.posix.join(vite.build.assetsDir, `${stem}-${hash(source).slice(0, 8)}.${ext}`);
    ctx.emitFile({ type: 'asset', fileName, source });
    return JSON.stringify(vite.base + fileName);
  }
  function writeBeside(file, text) {
    try { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text); }
    catch (e) { console.warn(`[clarity-gl/assets] could not write ${file}: ${e.message}`); }
  }
  function model(ctx, file) {
    const bytes = fs.readFileSync(file), ext = /\.gltf$/i.test(file) ? 'gltf' : 'glb', name = path.basename(file).replace(/\.gl(b|tf)$/i, '');
    // a .gltf keeps its numbers and its pictures in files beside it: they are gathered into one, as a .glb has them
    const whole = ext === 'gltf' ? gatherGLTF(bytes, (uri) => { const f = path.resolve(path.dirname(file), uri); ctx.addWatchFile?.(f); return fs.readFileSync(f); }) : null;
    let info, url, outside = null;
    if (packing()) {
      // the model's own pictures are packed for the GPU too, each as a picture of its own that the page fetches in the kind its GPU reads
      const p = packModel(whole ?? bytes, { positionBits, uvBits, pictures: textures });
      info = p.info; url = emit(ctx, name, 'clm', p.bytes);
      if (p.pictures.length) {
        outside = [];
        for (const pic of p.pictures) outside[pic.index] = written(ctx, name + '.' + pic.name.replace(/[^\w-]+/g, '_'), pic.mime === 'image/jpeg' ? 'jpg' : 'png', pic.bytes, packedPicture(pic.bytes, pic.srgb), pic.srgb);
        outside = Array.from(outside, (x) => x ?? null);
      }
    } else { info = describe((whole ?? readGLB(bytes)).json, bytes.length, bytes.length); url = JSON.stringify(served(file)); }
    if (types) writeBeside(file.replace(/\.gl(b|tf)$/i, `.d.${ext}.ts`), modelTypes(info, path.basename(file)));
    return { code: modelModule(info, url, packing(), outside), map: null };
  }
  // a picture packed for the GPU, both kinds. Packing a large one takes seconds: what was packed before is kept
  function packedPicture(bytes, srgb) {
    const dir = cache ?? path.join(root, 'node_modules/.cache/clarity-gl-assets'), key = hash(bytes, JSON.stringify([VERSION, srgb, maxSize])), kept = path.join(dir, key);
    let p = null;
    try { if (fs.existsSync(kept + '.json')) p = { info: JSON.parse(fs.readFileSync(kept + '.json', 'utf8')), bc: fs.readFileSync(kept + '.bc'), etc: fs.readFileSync(kept + '.etc') }; } catch { p = null; }
    if (!p) {
      p = packTexture(bytes, { srgb, maxSize });
      try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(kept + '.bc', p.bc); fs.writeFileSync(kept + '.etc', p.etc); fs.writeFileSync(kept + '.json', JSON.stringify(p.info)); } catch { /* no place to keep it: it is packed again next time */ }
    }
    return p;
  }
  // the three files of a packed picture, written out: the picture as it was, and the two kinds a GPU reads → their addresses, as code
  function written(ctx, name, ext, bytes, p, srgb) {
    const { width, height, alpha } = p.info;
    return { src: emit(ctx, name, ext, bytes), bc: emit(ctx, name + '.bc', 'ctex', p.bc), etc: emit(ctx, name + '.etc', 'ctex', p.etc), width, height, alpha, srgb };
  }
  function texture(ctx, file, flags) {
    const bytes = fs.readFileSync(file), jpeg = /\.jpe?g$/i.test(file), name = path.basename(file).replace(/\.(png|jpe?g)$/i, ''), srgb = !flags.has('linear');
    if (!packing()) { const img = jpeg ? { ...jpegSize(bytes), alpha: false } : decodePNG(bytes); return { code: `export default ${JSON.stringify({ kind: 'texture', src: served(file), width: img.width, height: img.height, alpha: img.alpha, srgb })};\n`, map: null }; }
    const w = written(ctx, name, jpeg ? 'jpg' : 'png', bytes, packedPicture(bytes, srgb), srgb);
    return { code: `export default { kind: 'texture', src: ${w.src}, bc: ${w.bc}, etc: ${w.etc}, width: ${w.width}, height: ${w.height}, alpha: ${w.alpha}, srgb: ${srgb} };\n`, map: null };
  }
  return {
    name: 'clarity-gl-assets',
    enforce: 'pre',
    configResolved(config) { vite = config; root = config.root; },
    load(id) {
      const [file, query = ''] = id.split('?'), flags = new Set(query.split('&'));
      if (flags.has('url') || flags.has('raw') || flags.has('inline')) return null;
      if (models && /\.gl(b|tf)$/i.test(file) && fs.existsSync(file)) { this.addWatchFile?.(file); return model(this, file); }
      if (textures && /\.(png|jpe?g)$/i.test(file) && flags.has('texture') && fs.existsSync(file)) { this.addWatchFile?.(file); return texture(this, file, flags); }
      return null;
    },
  };
}
