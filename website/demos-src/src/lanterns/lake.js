// Lantern Night's lake: where lanterns are released, how they rise and drift, and the houses on the shore.
// Plain numbers; the picture is LanternNight.clarity.

export const COLOURS = ['#ffb35c', '#ff8a4c', '#ffd28a', '#ff9f6b'];

let seed = 7;
const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/**
 * n lanterns, numbered from `first`. Released from the end of the pier; spread: already in the air at every
 * height (the opening picture), or setting off from the pier now.
 */
export function launch(n, first, spread) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const height = spread ? 0.8 + Math.pow(random(), 1.5) * 12 : 0.7 + random() * 0.4;      // (more of them low: the ones near the water light it)
    out.push({
      id: first + i,
      x: (random() - 0.5) * (spread ? 26 : 3) + (spread ? (random() - 0.5) * height : 0),
      y: height,
      z: -8.5 + (random() - 0.5) * (spread ? 22 : 2),
      rise: 0.38 + random() * 0.3,
      phase: random() * 6.283,
      spin: random() * 6.283,
      hue: (random() * COLOURS.length) | 0,
      glow: 0.75 + random() * 0.4,
    });
  }
  return out;
}

/** The lanterns a moment later: up, along the wind, a little side to side; the ones that have risen out of sight are gone. */
export function drift(lanterns, dt, wind, t) {
  const out = [];
  for (const l of lanterns) {
    const y = l.y + l.rise * dt;
    if (y > 17) continue;
    const fade = y > 13 ? Math.max(0, 1 - (y - 13) / 4) : 1;
    out.push({ ...l, y, x: l.x + (wind * 0.9 + Math.sin(l.phase + t * 0.7) * 0.12) * dt * Math.min(1, y / 2), z: l.z + Math.cos(l.phase + t * 0.5) * 0.08 * dt, spin: l.spin + dt * 0.3, glow: Math.min(l.glow, (0.75 + (l.id % 5) * 0.08) * fade) });
  }
  return out;
}

/** The houses along the shore, and the posts under the pier. */
export const HOUSES = [
  { id: 0, x: -15, z: 6, w: 3.4, h: 2.6, d: 3, turn: 0.2, wall: '#3c3330' },
  { id: 1, x: -10.5, z: 8.5, w: 2.8, h: 3.2, d: 2.6, turn: -0.1, wall: '#463a32' },
  { id: 2, x: -6.5, z: 5.5, w: 2.4, h: 2.2, d: 2.4, turn: 0.35, wall: '#3a3534' },
  { id: 3, x: 6.5, z: 5.8, w: 2.6, h: 2.4, d: 2.5, turn: -0.3, wall: '#41372f' },
  { id: 4, x: 11, z: 8, w: 3.2, h: 3, d: 2.8, turn: 0.1, wall: '#3b3230' },
  { id: 5, x: 16, z: 5.2, w: 2.8, h: 2.3, d: 2.6, turn: -0.25, wall: '#453b35' },
];
export const POSTS = [];
for (let i = 0; i < 6; i++) for (const side of [-1, 1]) POSTS.push({ id: i * 2 + (side > 0 ? 1 : 0), x: side * 1.05, z: 3.5 - i * 2.4 });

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
