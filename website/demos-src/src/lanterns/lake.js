// Lantern Night's lake: where lanterns are released, how they rise and drift, and the houses on the shore.
// Plain numbers; the picture is LanternNight.clarity.

export const COLOURS = ['#ffb35c', '#ff8a4c', '#ffd28a', '#ff9f6b'];

let seed = 7;
const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/**
 * n lanterns, numbered from `first`, floating on the lake. spread: all over the water already (the opening
 * picture), or set down now at the end of the pier.
 */
export function launch(n, first, spread) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      id: first + i,
      x: spread ? (random() - 0.5) * 46 : (random() - 0.5) * 2.4,
      y: 0.22,
      z: spread ? -3.5 - random() * 38 : -4.4 - random() * 1.2,
      speed: 0.25 + random() * 0.3,
      phase: random() * 6.283,
      spin: random() * 6.283,
      hue: (random() * COLOURS.length) | 0,
      glow: 0.8 + random() * 0.35,
    });
  }
  return out;
}

/** The lanterns a moment later: carried out over the lake and along the wind, rocking a little; the ones far out are gone. */
export function drift(lanterns, dt, wind, t) {
  const out = [];
  for (const l of lanterns) {
    const z = l.z - l.speed * dt, x = l.x + (wind * 0.6 + Math.sin(l.phase + t * 0.4) * 0.12) * dt;
    if (z < -50 || Math.abs(x) > 34) continue;
    const fade = z < -42 ? Math.max(0, (z + 50) / 8) : 1;
    out.push({ ...l, x, z, y: 0.22 + Math.sin(l.phase + t * 1.3) * 0.03, spin: l.spin + dt * 0.15, glow: Math.min(l.glow, (0.8 + (l.id % 5) * 0.07) * fade) });
  }
  return out;
}

/** The houses on the far shore, and the posts under the pier. */
export const HOUSES = [
  { id: 0, x: -30, z: -55, w: 6, h: 4.5, d: 5, turn: 0.15, wall: '#2c2a2c' },
  { id: 1, x: -21, z: -57, w: 5, h: 6, d: 4.5, turn: -0.1, wall: '#332e2c' },
  { id: 2, x: -12, z: -54, w: 4.5, h: 3.8, d: 4.5, turn: 0.3, wall: '#2e2b2c' },
  { id: 3, x: 9, z: -55, w: 5, h: 4.2, d: 4.5, turn: -0.25, wall: '#302b28' },
  { id: 4, x: 18, z: -57, w: 6, h: 5.5, d: 5, turn: 0.1, wall: '#2f2a2a' },
  { id: 5, x: 28, z: -54, w: 5, h: 4, d: 4.5, turn: -0.2, wall: '#342e2b' },
];
export const POSTS = [];
for (let i = 0; i < 6; i++) for (const side of [-1, 1]) POSTS.push({ id: i * 2 + (side > 0 ? 1 : 0), x: side * 0.95, z: 7.5 - i * 2.3 });

/** The time a frame takes, averaged over the last second of frames. */
export function timing() {
  let last = 0, sum = 0, n = 0, shown = 0;
  return {
    tick() {
      const now = performance.now();
      if (last) { sum += now - last; n++; }
      last = now;
      if (sum > 1000) { shown = sum / n; sum = 0; n = 0; }
      return shown;
    },
  };
}
