import assert from 'node:assert/strict'
import test from 'node:test'
import { recordSim, replaySim } from '@ozsarman/clarityjs/replay'
import { createGlass } from './rules.js'

// An artisan working by eye uses the same discrete controls as the page.
function shapeCup(sim) {
  sim.start('order', 'kehribar')
  sim.turn()
  sim.blow(true)
  sim.step(3)
  sim.blow(false)
  sim.heat(true)
  sim.step(1)
  sim.heat(false)
  sim.turn()
  sim.blow(true)
  sim.step(1.6)
  sim.blow(false)
  sim.selectBand(1)
  sim.pinch(1)
  sim.pinch(1)
  if (sim.report().profile[7] < 0.62) {
    sim.selectBand(2)
    sim.pinch(-1)
  }
  sim.finish()
  sim.step(4)
}

test('a shaped order scores above 90 in a range of hand-gathered blanks and serves tea', () => {
  for (let i = 1; i <= 100; i++) {
    const sim = createGlass(i)
    const blankScore = sim.report().score
    shapeCup(sim)
    const cup = sim.report()
    assert.equal(cup.status, 'finished')
    assert.ok(cup.score >= 90, 'seed ' + i + ': ' + cup.score)
    assert.ok(cup.score > blankScore + 50)
    assert.equal(cup.pour, 1)
    assert.ok(cup.heat < 0.15)
    assert.ok(cup.profile[4] < cup.profile[2] && cup.profile[4] < cup.profile[7])
  }
})

test('a cooled piece can be heated and shaped again; rim and waist respond locally', () => {
  const sim = createGlass(17)
  sim.start('free', 'yakut')
  sim.step(65)
  assert.equal(sim.pinch(1), false)
  const cold = sim.report()
  sim.heat(true)
  assert.equal(sim.blow(true), false)
  sim.step(3)
  sim.heat(false)
  sim.selectBand(2)
  assert.equal(sim.pinch(-1), true)
  const hot = sim.report()
  assert.equal(hot.color, 'yakut')
  assert.ok(hot.heat > cold.heat + 0.5)
  assert.ok(hot.profile[7] - cold.profile[7] > 0.04)
  assert.ok(hot.profile[7] - cold.profile[7] > 100 * (hot.profile[0] - cold.profile[0]))
  assert.equal(sim.setColor('turkuaz'), true)
  sim.finish()
  assert.equal(sim.setColor('kehribar'), false)
  const completed = sim.report().profile
  sim.retry('free', 'kehribar')
  assert.equal(sim.report().piece, 2)
  assert.notDeepEqual(sim.report().profile, completed)
})

test('bounded resizing, immutable snapshots, immediate finish and a native Clarity replay', () => {
  const sim = createGlass(8)
  const recording = recordSim(sim)
  shapeCup(sim)
  const tape = recording.stop()
  assert.equal(replaySim(({ seed }) => createGlass(seed), tape).report().score, sim.report().score)
  const peek = sim.report().profile
  peek[0] = 19
  assert.notEqual(sim.report().profile[0], 19)
  sim.retry('free', 'yakut')
  sim.selectBand(1)
  for (let i = 0; i < 100; i++) sim.pinch(1)
  assert.ok(sim.report().profile.every(v => v >= 0.21))
  for (let i = 0; i < 100; i++) sim.pinch(-1)
  assert.ok(sim.report().profile.every(v => v <= 0.85))
  sim.finish()
  assert.equal(sim.report().status, 'finished')
})
