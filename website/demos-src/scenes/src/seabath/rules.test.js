import test from 'node:test'
import assert from 'node:assert/strict'
import {advance, command, openBath, openWater, swimmer, POOL, styles} from './bath.js'
function run(s, seconds) { for (let i = 0; i < Math.ceil(seconds * 60); i++) s = advance(s, 1 / 60); return s }

test('A dive runs the board, enters the water with a splash its style decides, and comes back by the ladder', () => {
  for (const style of styles.map((d) => d.id)) {
    let s = command(command(openBath(), 'style', style), 'dive')
    assert.equal(s.diver.phase, 'run')
    let seen = new Set(), splashAt = null, low = 9
    for (let i = 0; i < 60 * 16 && s.diver.phase !== 'ready'; i++) {
      s = advance(s, 1 / 60); seen.add(s.diver.phase); low = Math.min(low, s.diver.y)
      if (!splashAt && s.splashes.length) splashAt = s.splashes.at(-1)
    }
    assert.deepEqual([...seen], ['run', 'air', 'under', 'swim', 'climb', 'back', 'ready'], style)
    assert(splashAt && splashAt.kind === style && Math.abs(splashAt.x) < POOL && Math.abs(splashAt.z) < POOL, 'it goes in inside the pool: ' + JSON.stringify(splashAt))
    assert(low < -1, 'and under the water')
    assert.equal(s.dives, 1)
  }
  const big = (st) => { let s = command(command(openBath(), 'style', st), 'dive'); while (!s.splashes.length) s = advance(s, 1 / 60); return s.splashes[0] }
  assert(Math.abs(big('bomb').h) > 2 * Math.abs(big('swallow').h) && big('bomb').r > big('swallow').r, 'a bomb throws far more water than a swallow')
})
test('Touching the water makes rings only where there is open water; nothing happens while paused', () => {
  let s = openBath()
  s = command(s, 'touch', {x: 0, z: 0}); assert.equal(s.splashes.length, 1)
  s = command(s, 'touch', {x: 2.2, z: 0}); assert.equal(s.splashes.length, 1, 'not on the deck')
  s = command(s, 'touch', {x: -3.6, z: -3.6}); assert.equal(s.splashes.length, 1, 'not on the rocks')
  s = command(s, 'touch', {x: 3.4, z: 3.5}); assert.equal(s.splashes.length, 2, 'the open sea outside the bath')
  assert.equal(openWater(NaN, 0), false)
  const p = command(s, 'pause'); assert.equal(command(p, 'touch', {x: 0, z: 0}), p); assert.equal(run(p, 2), p)
  for (let i = 0; i < 20; i++) s = command(s, 'touch', {x: .1 * i - 1, z: 0})
  assert.equal(s.splashes.length, 12, 'only the latest twelve are kept'); assert.equal(s.splashes.at(-1).id, s.seq)
})
test('The light follows the time of day, the lanterns come on after sunset, the breeze rises and falls', () => {
  let s = run(command(openBath(), 'sky', 'night'), 6)
  assert(s.sun < -.4 && s.lamps > .9, JSON.stringify([s.sun, s.lamps]))
  s = run(command(s, 'sky', 'noon'), 6); assert(s.sun > .9 && s.lamps < .1)
  s = run(command(s, 'breeze'), 6); assert(s.breeze && s.wind > .9)
  s = run(command(s, 'breeze', false), 8); assert(s.wind < .05)
  assert.equal(command(s, 'sky', 'dusk'), s, 'no such time of day')
  assert.equal(command(command(s, 'dive'), 'style', 'bomb').style, s.style, 'the style is chosen before the dive, not during it')
})
test('Swimmers stay inside the pool, clear of its edge', () => {
  for (let i = 0; i < 3; i++) for (let t = 0; t < 200; t += .37) { const w = swimmer(i, t); assert(Math.abs(w.x) < POOL - .3 && Math.abs(w.z) < POOL - .3, JSON.stringify([i, t, w])) }
})
