// A deterministic test pilot. It supplies ordinary controls to the same physics as a player.
import { clamp } from './world.js';
export function pilot(g) {
  const p = g.player;
  const eligible = g.enemies
    .filter((e) => e.hp > 0 && e.y < p.y - 12)
    .sort((a, b) => Math.abs(a.x - p.x) * 0.5 - a.y - (Math.abs(b.x - p.x) * 0.5 - b.y));
  const target = eligible[0],
    goalX = target ? target.x : 160;
  let bestCost = Infinity,
    chosen = { x: 0, y: 0 },
    imminent = false;
  for (const b of g.bad) {
    if (!b.turned && b.y > p.y - 68 && b.y < p.y + 25 && Math.abs(b.x - p.x) < 42) imminent = true;
  }
  for (const [dx, dy] of [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1]
  ]) {
    const unit = Math.hypot(dx, dy) || 1;
    let cost = 0;
    for (const t of [0.13, 0.3, 0.52]) {
      const x = clamp(p.x + (dx / unit) * 143 * t, 13, 307),
        y = clamp(p.y + (dy / unit) * 143 * t, 30, 343);
      cost += (Math.abs(x - goalX) * 0.046 + Math.abs(y - 279) * 0.085) * t;
      if (x < 22 || x > 298 || y > 331) cost += 0.5;
      for (const b of g.bad) {
        if (b.turned) continue;
        const dist = Math.hypot(x - b.x - b.vx * t, y - b.y - b.vy * t);
        if (dist < 30) cost += ((30 - dist) ** 2 * 0.18) / (t + 0.14);
      }
      for (const e of g.enemies) {
        const n = Math.hypot(x - e.x, y - e.y - t * 30);
        if (n < e.r + 24) cost += (e.r + 24 - n) ** 2 * 0.2;
      }
    }
    if (cost < bestCost) {
      bestCost = cost;
      chosen = { x: dx, y: dy };
    }
  }
  return { ...chosen, fire: true, pulse: imminent };
}
