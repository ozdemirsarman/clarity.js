// sim.test.js — the rules, tested in Node in a few milliseconds:  node sim.test.js

import assert from 'node:assert'
import { createSim, ARENA } from './sim.js'

const play = (seed, steer) => { const s = createSim({ seed }); for (let i = 0; i < 60 * 31; i++) { steer?.(s); s.step(1 / 60) } return s }
// the same seed plays the same game
assert.deepEqual(play(3).report(), play(3).report())
// a bot that goes for the nearest gem scores; one that stands still does not
const nearest = (s) => { const p = s.player, g = [...s.gems].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; s.move(g.x - p.x, g.z - p.z) }
assert.ok(play(3, nearest).score >= 10)
assert.equal(play(3).score, 0)
// it ends, and stays inside the floor
const end = play(5, nearest)
assert.ok(end.over && Math.abs(end.player.x) <= ARENA && Math.abs(end.player.z) <= ARENA)
console.log('sim: ok')
