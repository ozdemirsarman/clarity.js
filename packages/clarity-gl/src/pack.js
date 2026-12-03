// @clarity-js/gl — what the build's asset step packs, opened again in the page.
//
//   import ship from './ship.glb'                 // with the asset step in the build (@clarity-js/gl/assets)
//   <Model src={ ship } />                        // the packed model is fetched and opened for you
//   const wall = await loadTexture(wallPicture)   // import wallPicture from './wall.png?texture'
//
// A packed model is the same glTF with its numbers stored small: positions and texture
// coordinates as steps from one corner to the next on a fine grid, normals as two bytes,
// indices as short codes, the lot deflated. Opening it gives back ordinary glTF in memory, which
// loadGLTF() reads as it reads any other. A packed texture holds the picture the way the GPU
// keeps it (BC on desktops, ETC2 on phones), smaller copies included, so it takes a quarter to
// an eighth of the memory and nothing has to be worked out when it arrives.

import { Texture, _packed } from './gl.js';

// The unpacker is a file of its own, fetched when something packed arrives (a page with nothing packed never asks for it).
/** A packed model's bytes → { json, bin }: ordinary glTF, as parseGLB() gives it. loadGLTF() does this by itself. */
export const unpackModel = (bytes) => import('./unpack.js').then((m) => m.unpackModel(bytes));
/** A packed picture's bytes → { width, height, format: 'bc1' | 'bc3' | 'etc2' | 'etc2a', srgb, alpha, levels: [bytes, …] }. */
export const unpackTexture = (bytes) => import('./unpack.js').then((m) => m.unpackTexture(bytes));

// what the WebGL2 renderer needs to take a packed picture: the extension that reads each kind, its code for numbers and for colours
const FORMATS = { bc1: ['WEBGL_compressed_texture_s3tc', 0x83f0, 0x8c4c], bc3: ['WEBGL_compressed_texture_s3tc', 0x83f3, 0x8c4f], etc2: ['WEBGL_compressed_texture_etc', 0x9274, 0x9275], etc2a: ['WEBGL_compressed_texture_etc', 0x9278, 0x9279], astc4: ['WEBGL_compressed_texture_astc', 0x93b0, 0x93d0], bc7: ['EXT_texture_compression_bptc', 0x8e8c, 0x8e8d],
  // one number and two (no colours of their own: the same code either way), and light brighter than white
  bc4: ['EXT_texture_compression_rgtc', 0x8dbb, 0x8dbb], bc5: ['EXT_texture_compression_rgtc', 0x8dbd, 0x8dbd], bc6h: ['EXT_texture_compression_bptc', 0x8e8f, 0x8e8f] };
/** ASTC's blocks, in the order every list of them is kept (WebGL's codes, Vulkan's numbers): the first is four by four. */
export const ASTC_BLOCKS = [[4, 4], [5, 4], [5, 5], [6, 5], [6, 6], [8, 5], [8, 6], [8, 8], [10, 5], [10, 6], [10, 8], [10, 10], [12, 10], [12, 12]];
for (let i = 1; i < ASTC_BLOCKS.length; i++) FORMATS['astc' + ASTC_BLOCKS[i][0] + 'x' + ASTC_BLOCKS[i][1]] = ['WEBGL_compressed_texture_astc', 0x93b0 + i, 0x93d0 + i];
const reads = (gl) => ({ bc: !!(gl.getExtension('WEBGL_compressed_texture_s3tc') && gl.getExtension('WEBGL_compressed_texture_s3tc_srgb')), etc: !!gl.getExtension('WEBGL_compressed_texture_etc'), astc: !!gl.getExtension('WEBGL_compressed_texture_astc'), bc7: !!gl.getExtension('EXT_texture_compression_bptc'), rgtc: !!gl.getExtension('EXT_texture_compression_rgtc') });
let ready = false;
function enable() {
  if (ready) return;
  ready = true;
  _packed({
    formats: FORMATS,
    upload(gl, [extension, plain, coloured], { width, height, format, srgb, levels }) {
      if (!gl.getExtension(extension) || (srgb && extension.endsWith('s3tc') && !gl.getExtension(extension + '_srgb'))) throw new Error(`[clarity-gl] this GPU does not read ${format} pictures (loadTexture() asks first and fetches a kind it does read)`);
      levels.forEach((bytes, i) => gl.compressedTexImage2D(gl.TEXTURE_2D, i, srgb ? coloured : plain, Math.max(1, width >> i), Math.max(1, height >> i), 0, bytes));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, levels.length - 1);
    },
  });
}

let can = null;
/**
 * Which packed pictures this device's GPU reads: { bc, etc, astc (every block size), bc7 (and BC6H), rgtc (BC4 and BC5) }. Of the renderer that will draw,
 * when you hand it over; otherwise asked once, of a WebGL2 context made for the question.
 * (Calling it also lets the WebGL2 renderer take packed pictures you make a Texture of yourself.)
 */
export function textureSupport(renderer = null) {
  enable();
  if (renderer && renderer.compressed) return renderer.compressed;               // WebGPU
  if (renderer && renderer.gl) return reads(renderer.gl);
  if (can) return can;
  can = { bc: false, etc: false, astc: false, bc7: false, rgtc: false };
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (gl) { can = reads(gl); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  } catch { /* no page, or no WebGL2: nothing packed is read, the plain picture is */ }
  return can;
}

/**
 * A picture for materials. src: an address, or what `import wall from './wall.png?texture'` gives
 * with the asset step in the build. The packed kind this GPU reads is fetched; where it reads
 * neither, or the build did not pack, the plain picture is.
 * options: filter 'linear' | 'nearest', wrap 'repeat' | 'clamp', srgb (colours: true; numbers such
 * as normals or roughness: false), renderer (the one that will draw it, if you have it), anisotropy
 * (1 … 16: how sharp it stays on a surface seen at a low angle).
 */
export async function loadTexture(src, { filter = 'linear', wrap = 'repeat', srgb, renderer = null, fetch: get = globalThis.fetch, anisotropy = 1 } = {}) {
  const asset = typeof src === 'string' ? { src } : src, colours = srgb ?? asset.srgb ?? true;
  const bytes = async (url) => { const res = await get(url); if (!res.ok) throw new Error(`[clarity-gl] could not load ${url}: ${res.status}`); return new Uint8Array(await res.arrayBuffer()); };
  const support = asset.bc || asset.etc ? textureSupport(renderer) : {};
  const packed = support.bc && asset.bc ? asset.bc : support.etc && asset.etc ? asset.etc : null;
  if (packed) {
    const t = await unpackTexture(await bytes(packed));
    return new Texture({ width: t.width, height: t.height, data: t.levels, format: t.format, srgb: t.srgb, filter, wrap, mipmap: t.levels.length > 1, anisotropy });
  }
  const res = await get(asset.src);
  if (!res.ok) throw new Error(`[clarity-gl] could not load ${asset.src}: ${res.status}`);
  const picture = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  return new Texture({ width: picture.width, height: picture.height, data: picture, format: colours ? 'srgb8' : 'rgba8', filter, wrap, mipmap: true, anisotropy });
}

/**
 * Opens one of the pictures a build took out of a model and packed (the asset step): the kind this GPU reads, as
 * { packed: { width, height, levels, format, srgb } }, or, where it reads neither, the picture itself through decodeImage.
 * What importing such a model gives carries this function, and loadGLTF() calls it: you rarely do.
 * ref: { src, bc, etc }. options: renderer (the one that will draw), fetch, decodeImage.
 */
export async function openPicture(ref, { renderer = null, fetch: get = globalThis.fetch, decodeImage = null } = {}) {
  const can = textureSupport(renderer), packed = can.bc && ref.bc ? ref.bc : can.etc && ref.etc ? ref.etc : null;
  const res = await get(packed || ref.src);
  if (!res.ok) throw new Error(`could not load ${packed || ref.src}: ${res.status}`);
  if (packed) return { packed: await unpackTexture(new Uint8Array(await res.arrayBuffer())) };
  return decodeImage ? decodeImage(await res.blob()) : null;
}
