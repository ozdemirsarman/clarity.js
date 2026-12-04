// Pictures for the flat bench (FlatBench.clarity), painted here so every pixel is known.
// The sheet: 4 × 2 frames of 16 × 16.
//   0 red, with a white 4 × 4 square in its upper left corner (so a mirrored one can be told)
//   1 green   2 blue   3 yellow
//   4 stripes one pixel wide, black and white
//   5 magenta   6 cyan   7 an orange disc on nothing

import { Texture } from '@clarity-js/gl';

export const COLOURS = { red: [220, 40, 40], white: [255, 255, 255], green: [40, 180, 60], blue: [40, 80, 220], yellow: [240, 220, 40], magenta: [200, 40, 200], cyan: [40, 200, 200], orange: [240, 140, 20], teal: [20, 90, 100], purple: [110, 40, 150] };

export function sheetPicture() {
  const W = 64, H = 32, d = new Uint8Array(W * H * 4), C = COLOURS;
  const put = (x, y, c, a = 255) => { const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; };
  const solid = [C.red, C.green, C.blue, C.yellow, null, C.magenta, C.cyan, null];
  for (let f = 0; f < 8; f++) {
    const ox = (f % 4) * 16, oy = Math.floor(f / 4) * 16;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (f === 4) put(ox + x, oy + y, x % 2 ? C.white : [0, 0, 0]);
      else if (f === 7) { if (Math.hypot(x - 7.5, y - 7.5) < 6) put(ox + x, oy + y, C.orange); }
      else put(ox + x, oy + y, f === 0 && x < 4 && y < 4 ? C.white : solid[f]);
    }
  }
  return new Texture({ width: W, height: H, data: d, format: 'srgb8', filter: 'nearest' });
}

/** Two pixels: teal, then purple. Repeated across, it is bands three units wide when the picture is six. */
export function skyPicture() {
  const C = COLOURS;
  return new Texture({ width: 2, height: 1, data: new Uint8Array([...C.teal, 255, ...C.purple, 255]), format: 'srgb8', filter: 'nearest', wrap: 'repeat' });
}

// For the slant bench (IsoBench.clarity). Two pictures:
//   the floor, 64 × 16: two diamonds of 32 × 16, green and sand
//   what stands, 64 × 48: two pillars 16 wide in frames of 32 × 48, red and brown
// and the people, 32 × 32: two figures of 16 × 32, magenta and cyan.
export const SLANT = { green: [40, 180, 60], sand: [210, 190, 120], red: [220, 40, 40], brown: [120, 70, 30], magenta: [200, 40, 200], cyan: [40, 200, 200] };
const picture = (W, H, paint) => {
  const d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = paint(x, y); if (c) { const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; } }
  return new Texture({ width: W, height: H, data: d, format: 'srgb8', filter: 'nearest' });
};
export const floorPicture = () => picture(64, 16, (x, y) => { const fx = x % 32; return Math.abs(fx + 0.5 - 16) / 16 + Math.abs(y + 0.5 - 8) / 8 <= 1 ? (x < 32 ? SLANT.green : SLANT.sand) : null; });
export const pillarPicture = () => picture(64, 48, (x) => { const fx = x % 32; return fx >= 8 && fx < 24 ? (x < 32 ? SLANT.red : SLANT.brown) : null; });
export const peoplePicture = () => picture(32, 32, (x) => (x < 16 ? SLANT.magenta : SLANT.cyan));

// For the block bench (BlockBench.clarity): four frames of 16 × 16 for the faces of blocks.
//   0 green, with a white 4 × 4 square in its upper left corner     1 yellow above, blue below
//   2 brown                                                          3 red on the left, cyan on the right
export function blockPicture() {
  const W = 64, H = 16, d = new Uint8Array(W * H * 4), C = COLOURS;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = x >> 4, fx = x & 15;
    const c = f === 0 ? (fx < 4 && y < 4 ? C.white : C.green) : f === 1 ? (y < 8 ? C.yellow : C.blue) : f === 2 ? [120, 70, 30] : fx < 8 ? C.red : C.cyan;
    const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  return new Texture({ width: W, height: H, data: d, format: 'srgb8', filter: 'nearest' });
}
