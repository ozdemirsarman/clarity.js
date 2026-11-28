// serpentine/nest.js — puts the knot together: simulation, eight snake bodies, the nest.
// The component owns state and UI; this owns the frame-by-frame work.

import { Node } from '@clarity-js/gl';
import { createSim } from './sim.js';
import { createSnake } from './snake.js';
import { createWorld } from './world.js';
import { createLight } from './light.js';
import { KNOT } from './knot.js';

// the baked knot: millimetres, little-endian Int16, base64 (see scripts/bake-serpentine.mjs)
function decodeKnot(b64) {
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Int16Array(u8.buffer);
}

export function createNest({ species, quality, seed = KNOT?.seed ?? 7, warmSeconds = 9 }) {
  const sim = createSim(species, { seed });
  // Start from the knot that was grown ahead of time, if it still fits these snakes;
  // otherwise drop them as loose coils and let them crawl into one while the page loads.
  let grown = false;
  try { grown = !!KNOT && KNOT.counts.join() === sim.snakes.map((s) => s.n).join() && sim.restore(decodeKnot(KNOT.q)); } catch { grown = false; }
  const light = createLight({ shadowSize: quality === 'high' ? 2048 : 1024 });
  const world = createWorld(light, { quality });
  const bodies = species.map((sp, k) => createSnake(sp, k, sim, { quality, light }));
  const root = new Node();
  root.add(world.root);
  for (const b of bodies) root.add(b.group);
  // what throws a shadow: the eight bodies, and nothing else
  const shadows = new Node();
  for (const b of bodies) shadows.add(b.shadow);

  // warm-up, in time-boxed slices so the page stays responsive: a moment to settle for the
  // grown knot, or the whole crawl-into-a-knot when there is none
  const warmSteps = grown ? 40 : Math.round(warmSeconds * 60);
  let warmed = 0;
  function warmSlice(budgetMs = 12) {
    const t0 = performance.now();
    while (warmed < warmSteps && performance.now() - t0 < budgetMs) { sim.step(); warmed++; }
    return warmed / warmSteps;
  }

  let activity = 0;
  const lastHead = species.map((_, k) => sim.headOf(k));
  function update(dt, time) {
    sim.update(dt);
    for (const b of bodies) b.update(time);
    // how much is moving right now (drives the rustle)
    let moved = 0;
    species.forEach((_, k) => {
      const h = sim.headOf(k);
      moved += Math.hypot(h.x - lastHead[k].x, h.y - lastHead[k].y, h.z - lastHead[k].z);
      lastHead[k] = h;
    });
    activity += (Math.min(1, moved / Math.max(dt, 1e-3) / 1.4) - activity) * Math.min(1, dt * 3);
  }

  function snapshot() {
    return species.map((sp, k) => {
      const h = sim.headOf(k), s = sim.snakes[k];
      return {
        id: sp.id, x: Math.round(h.x * 100) / 100, y: Math.round(h.y * 100) / 100, z: Math.round(h.z * 100) / 100,
        state: s.held >= 0 ? 'held' : s.pause > 0 ? 'resting' : s.curious > 0.2 ? 'curious' : 'crawling',
      };
    });
  }

  return {
    sim, world, bodies, root, shadows, light, grown,
    get warm() { return warmed >= warmSteps; },
    get activity() { return activity; },
    warmSlice, update, snapshot,
  };
}
