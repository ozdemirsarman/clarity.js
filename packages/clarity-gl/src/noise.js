// @clarity-js/gl — noise: numbers that wander smoothly, the same every time for the same seed.
//
//   const n = createNoise(7)
//   n.noise2(x, z)                          −1 … 1, smooth; a unit is about one hill
//   n.fbm2(x, z, { octaves: 5 })            hills with smaller hills on them
//   n.noise3(x, y, z)  n.fbm3(…)            the same through space (caves, clouds)
//   n.ridged2(x, z)                         0 … 1 with sharp crests (mountain chains, rivers when turned over)
//   n.hash(x, y, z)                         0 … 1, not smooth: a throw of the dice for each cell
//
// Land for a world of blocks (voxel.js), for a height map (terrain.js), for anything that should
// look found rather than made. Gradient noise after Ken Perlin; no state but the seed.

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;

/** Noise from a seed (any number: the same seed gives the same land). */
export function createNoise(seed = 1) {
  // a table of 256 numbers in an order the seed decides, twice over
  const p = new Uint8Array(512);
  let s = (Math.floor(seed) ^ 0x9e3779b9) >>> 0;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s; };
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = next() % (i + 1), t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[256 + i] = p[i];
  const salt = next();
  const g2 = (h, x, y) => { const k = h & 7; return k < 4 ? ((k & 1) ? -x : x) + ((k & 2) ? -y : y) : k < 6 ? ((k & 1) ? -x : x) * 1.4142 : ((k & 1) ? -y : y) * 1.4142; };      // eight ways, all the same length
  const g3 = (h, x, y, z) => { const k = h & 15, u = k < 8 ? x : y, v = k < 4 ? y : k === 12 || k === 14 ? x : z; return ((k & 1) ? -u : u) + ((k & 2) ? -v : v); };
  const noise2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255, u = fade(xf), v = fade(yf);
    const a = p[X] + Y, b = p[X + 1] + Y;
    return lerp(lerp(g2(p[a], xf, yf), g2(p[b], xf - 1, yf), u), lerp(g2(p[a + 1], xf, yf - 1), g2(p[b + 1], xf - 1, yf - 1), u), v);
  };
  const noise3 = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, X = xi & 255, Y = yi & 255, Z = zi & 255, u = fade(xf), v = fade(yf), w = fade(zf);
    const a = p[X] + Y, aa = p[a] + Z, ab = p[a + 1] + Z, b = p[X + 1] + Y, ba = p[b] + Z, bb = p[b + 1] + Z;
    return lerp(
      lerp(lerp(g3(p[aa], xf, yf, zf), g3(p[ba], xf - 1, yf, zf), u), lerp(g3(p[ab], xf, yf - 1, zf), g3(p[bb], xf - 1, yf - 1, zf), u), v),
      lerp(lerp(g3(p[aa + 1], xf, yf, zf - 1), g3(p[ba + 1], xf - 1, yf, zf - 1), u), lerp(g3(p[ab + 1], xf, yf - 1, zf - 1), g3(p[bb + 1], xf - 1, yf - 1, zf - 1), u), v), w);
  };
  // several sizes added up: each octave twice as fine (lacunarity) and half as strong (gain)
  const sum = (f) => (x, y, z, o = z) => {
    const { octaves = 4, lacunarity = 2, gain = 0.5 } = (typeof o === 'object' && o) || {};
    let amp = 1, freq = 1, total = 0, norm = 0;
    for (let i = 0; i < octaves; i++) { total += f(x * freq, y * freq, (typeof z === 'number' ? z : 0) * freq) * amp; norm += amp; amp *= gain; freq *= lacunarity; }
    return total / norm;
  };
  const f2 = sum((x, y) => noise2(x, y)), f3 = sum(noise3), r2 = sum((x, y) => 1 - Math.abs(noise2(x, y)) * 2);
  return {
    seed,
    /** −1 … 1, smooth over the plane. */
    noise2,
    /** −1 … 1, smooth through space. */
    noise3,
    /** noise2 at several sizes added up. options: { octaves: 4, lacunarity: 2, gain: 0.5 }. −1 … 1 */
    fbm2: (x, y, options) => f2(x, y, options),
    /** noise3 at several sizes added up. −1 … 1 */
    fbm3: (x, y, z, options) => f3(x, y, z, options),
    /** Sharp crests where the noise crosses zero, at several sizes. About 0 … 1 */
    ridged2: (x, y, options) => Math.max(0, r2(x, y, options)),
    /** 0 … 1 for a cell, with no smoothness: whether a tree stands here, which of four stones this is. */
    hash(x, y = 0, z = 0) {
      let h = (Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x9e3779b1) ^ salt) >>> 0;
      h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    },
  };
}
