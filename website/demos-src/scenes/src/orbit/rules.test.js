import assert from 'node:assert/strict'
import test from 'node:test'
import { recordSim, replaySim } from '@ozsarman/clarityjs/replay'
import { createOrbit, LEVELS, previewPath } from './rules.js'

const routes = [
  { angle: 26, power: 0.55 },
  { angle: -30, power: 0.50, at: 3.0 },
  { angle: 0, power: 0.60 },
  { angle: -12, power: 0.54, at: 4.8 },
  { angle: 4, power: 0.60, at: 4.6 }
]

function send(sim, route, offset = 0) {
  sim.aim(route.angle, route.power)
  assert.equal(sim.launch(), true)
  if (route.at) {
    sim.step(route.at + offset)
    const before = sim.report()
    assert.equal(sim.burn(), true)
    const after = sim.report()
    assert.ok(Math.hypot(before.vx - after.vx, before.vy - after.vy) > 0.03)
    assert.deepEqual([before.x, before.y], [after.x, after.y])
    assert.equal(sim.burn(), false)
  }
  sim.step(12)
}

test('five deliveries are reachable with the visible aim, launch, one burn and next actions', () => {
  const sim = createOrbit(24)
  const tape = recordSim(sim)
  sim.start()
  for (const [i, route] of routes.entries()) {
    assert.equal(sim.report().levelIndex, i)
    assert.equal(sim.report().status, 'aiming')
    send(sim, route)
    const r = sim.report()
    assert.equal(r.status, 'delivered', r.reason)
    assert.ok(r.score >= 75 && r.score <= 100)
    assert.equal(r.completed, i + 1)
    assert.ok(r.path.length > 35)
    sim.next()
  }
  assert.equal(sim.report().status, 'complete')
  assert.equal(replaySim(({ seed }) => createOrbit(seed), tape.stop()).report().totalScore, sim.report().totalScore)
  sim.start()
  assert.equal(sim.report().completed, 0)
  assert.equal(sim.report().levelIndex, 0)
})

test('a player has a reachable burn window, including a removal of arrival speed', () => {
  for (const i of [1, 3, 4]) {
    for (const offset of [-0.15, 0, 0.15]) {
      const sim = createOrbit()
      sim.selectLevel(i)
      send(sim, routes[i], offset)
      assert.equal(sim.report().status, 'delivered', 'leg ' + i + ' / offset ' + offset)
    }
  }
  const missed = createOrbit()
  missed.selectLevel(3)
  send(missed, { ...routes[3], at: 0 })
  assert.equal(missed.report().status, 'failed')
  assert.match(missed.report().reason, /too fast/)
})

test('preview matches actual gravity, receiver moves, and retry preserves a missed trail', () => {
  const sim = createOrbit()
  sim.start()
  const t = sim.report().target
  sim.step(0.40)
  assert.notEqual(sim.report().target.y, t.y)
  sim.aim(0, 0.45)
  const forecast = previewPath(sim.report())
  sim.launch()
  sim.step(0.45)
  const p = sim.report()
  assert.ok(Math.hypot(p.x - forecast[3].x, p.y - forecast[3].y) < 0.0001)
  sim.step(1.2)
  assert.ok(Math.abs(sim.report().vy) > 0.045, 'gravity curves the trajectory')
  sim.step(15)
  assert.equal(sim.report().status, 'failed')
  assert.match(sim.report().reason, /the surface/)
  const trace = sim.report().path
  sim.retry()
  assert.deepEqual(sim.report().lastPath, trace)
  assert.deepEqual(sim.report().path, [])
  assert.equal(sim.report().usedBurn, false)
  sim.selectLevel(2)
  assert.deepEqual(sim.report().lastPath, [])
  sim.selectLevel(0)
  assert.deepEqual(sim.report().lastPath, trace)
})

test('escape, capture speed, level boundaries and early campaign completion', () => {
  const sim = createOrbit()
  sim.start(); sim.aim(70, 0.9); sim.launch(); sim.step(15)
  assert.equal(sim.report().status, 'failed')
  assert.match(sim.report().reason, /left the mail route/)
  sim.selectLevel(1)
  sim.aim(-70, 0); sim.launch(); sim.step(16)
  assert.match(sim.report().reason, /window has closed/)
  sim.selectLevel(4)
  send(sim, routes[4])
  sim.next()
  assert.equal(sim.report().status, 'aiming')
  assert.notEqual(sim.report().completed, LEVELS.length)
  assert.equal(sim.selectLevel(5), false)
})

test('the tutorial bearing works throughout a full receiver cycle while the player reads', () => {
  for (let i = 0; i < 72; i++) {
    const sim = createOrbit(i)
    sim.start()
    sim.step(i * 0.16)
    sim.launch()
    sim.step(12)
    assert.equal(sim.report().status, 'delivered')
  }
})
