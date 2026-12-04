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
