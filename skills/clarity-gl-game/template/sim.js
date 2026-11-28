// sim.js — the rules, as plain numbers. No DOM, no renderer, no Math.random, no clock:
// the same file runs in the page, behind the AI contract, and in a Node test.

import { seeded } from '../recipes/random.js'

export const ARENA = 6          // half the width of the floor
const SPEED = 5, GEMS = 5, TIME = 30

export function createSim({ seed = 1 } = {}) {
  const rand = seeded(seed)
  const gem = (id) => ({ id, x: rand.range(-ARENA + 1, ARENA - 1), z: rand.range(-ARENA + 1, ARENA - 1) })
  const sim = {
    t: 0, left: TIME, score: 0, over: false,
    player: { x: 0, z: 0, vx: 0, vz: 0 }, want: { x: 0, z: 0 },
    gems: Array.from({ length: GEMS }, (_, i) => gem(i)), nextId: GEMS,
    events: [],
    /** Steer: −1 … 1 on each axis. */
    move(x, z) { const l = Math.max(1, Math.hypot(x, z)); sim.want.x = x / l; sim.want.z = z / l },
    step(dt) {
      if (sim.over) return
      dt = Math.min(dt, 0.05)
      sim.t += dt; sim.left = Math.max(0, sim.left - dt)
      const p = sim.player, k = 1 - Math.exp(-8 * dt)
      p.vx += (sim.want.x * SPEED - p.vx) * k; p.vz += (sim.want.z * SPEED - p.vz) * k
      p.x = Math.max(-ARENA, Math.min(ARENA, p.x + p.vx * dt)); p.z = Math.max(-ARENA, Math.min(ARENA, p.z + p.vz * dt))
      for (let i = 0; i < sim.gems.length; i++) {
        const g = sim.gems[i]
        if (Math.hypot(g.x - p.x, g.z - p.z) < 0.7) { sim.score++; sim.events.push({ type: 'gem', x: g.x, z: g.z, score: sim.score }); sim.gems[i] = gem(sim.nextId++) }
      }
      if (sim.left === 0) { sim.over = true; sim.events.push({ type: 'over', score: sim.score }) }
    },
    /** What the HUD and an agent read. */
    report() {
      const p = sim.player, r = (v) => Math.round(v * 100) / 100
      return { score: sim.score, left: Math.ceil(sim.left), over: sim.over, player: { x: r(p.x), z: r(p.z) }, gems: sim.gems.map((g) => ({ x: r(g.x), z: r(g.z) })) }
    },
  }
  return sim
}
