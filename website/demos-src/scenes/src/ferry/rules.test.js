import assert from 'node:assert/strict'
import test from 'node:test'
import { balance } from '@ozsarman/clarityjs/sim'
import { replaySim, recordSim } from '@ozsarman/clarityjs/replay'
import { advise, createVoyage } from './rules.js'

test('a careful helmsman reaches the berth in each of 96 winds through normal actions', () => {
  const { runs, summary } = balance(({ seed }) => createVoyage(seed), {
    seeds: 96, seconds: 96, every: 0.35, dt: 1 / 30, policy: advise,
    until: r => r.status === 'docked', measure: r => ({ score: r.score })
  })
  assert.equal(summary.rate, 1)
  assert.ok(summary.time.min >= 42 && summary.time.max < 75)
  assert.ok(runs.every(v => v.report.score > 75))
})

test('casting off, horn cooldown, premature line, collision and a fresh retry', () => {
  const sim = createVoyage(25)
  const weather = sim.snapshot().state.gustPhase
  assert.equal(sim.report().status, 'ready')
  assert.equal(sim.moor(), false)
  sim.start()
  assert.equal(sim.report().gear, 1)
  assert.equal(sim.moor(), false)
  assert.equal(sim.horn(), true)
  assert.equal(sim.horn(), false)
  sim.telegraph(2)
  sim.step(35)
  assert.equal(sim.report().status, 'failed')
  assert.match(sim.report().reason, /hard/)
  sim.retry()
  assert.equal(sim.report().status, 'sailing')
  assert.equal(sim.report().trip, 2)
  assert.notEqual(sim.snapshot().state.gustPhase, weather)
})

test('a captain’s successful voyage can be replayed and passengers reach the gangway', () => {
  const sim = createVoyage(8)
  const recording = recordSim(sim)
  for (let i = 0; i < 1800 && sim.report().status !== 'docked'; i++) {
    if (i % 4 === 0) for (const m of advise(sim.report())) sim.act(m.act, ...m.args)
    sim.step(1 / 20)
  }
  sim.step(7)
  const tape = recording.stop()
  assert.equal(sim.report().status, 'docked')
  assert.equal(sim.report().mooringProgress, 1)
  const replay = replaySim(({ seed }) => createVoyage(seed), tape)
  assert.equal(replay.report().score, sim.report().score)
})


test('a captain can coast into rope range after following the first stop instruction', () => {
  const sim = createVoyage(47)
  let instructed = false
  for (let i = 0; i < 300; i++) {
    const r = sim.report()
    if (r.hint.startsWith('Stop the engine')) {
      instructed = true
      sim.telegraph(0)
      break
    }
    for (const move of advise(r)) sim.act(move.act, ...move.args)
    sim.step(0.25)
  }
  assert.equal(instructed, true)
  for (let i = 0; i < 20 && !sim.report().canMoor; i++) sim.step(0.25)
  assert.equal(sim.moor(), true)
})
