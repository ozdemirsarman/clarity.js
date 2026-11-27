// serpentine/nest.js — puts the knot together: simulation, eight snake bodies, the nest.
// The component owns state and UI; this owns the frame-by-frame work.

import * as THREE from 'three';
import { createSim } from './sim.js';
import { createSnake } from './snake.js';
import { createWorld } from './world.js';

export function createNest({ species, quality, seed = 7, warmSeconds = 9 }) {
  const sim = createSim(species, { seed });
  const world = createWorld({ quality });
  const bodies = species.map((sp, k) => createSnake(sp, k, sim, { quality }));
  const root = new THREE.Group();
  root.add(world.root);
  for (const b of bodies) root.add(b.group);

  // warm-up: the snakes are dropped as loose coils and left to crawl into a knot
  // before anyone sees them; done in time-boxed slices so the page stays responsive
  const warmSteps = Math.round(warmSeconds * 60);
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
    sim, world, bodies, root,
    get warm() { return warmed >= warmSteps; },
    get activity() { return activity; },
    warmSlice, update, snapshot,
  };
}
