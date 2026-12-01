import assert from 'node:assert/strict'
import test from 'node:test'
import { BEAT, BPM, DURATION, TRACKS, evaluateShow, initialCues, normalizeCues } from './score.js'
import { createScoreAudio, renderScore, scoreWaveform } from './sound.js'

test('the 16-bar score has four independent, populated channels and a settled opening look', () => {
  const cues = initialCues()
  assert.equal(BPM, 120)
  assert.equal(DURATION, BEAT * 4 * 16)
  assert.equal(TRACKS.length, 4)
  assert.deepEqual(cues, normalizeCues(cues))
  assert.equal(new Set(cues.map(c => c.id)).size, cues.length)
  assert.ok(cues.every((c, i) => i === 0 || cues[i - 1].time <= c.time))
  const look = evaluateShow(cues, 6)
  assert.ok(look.every(lamp => lamp.intensity > 0.7))
  assert.equal(new Set(look.map(lamp => lamp.color)).size, 4)
  assert.notDeepEqual(look, evaluateShow(cues, 18))
  assert.deepEqual(look, evaluateShow([...cues].reverse(), 6))
  cues[0].color = '#000000'
  assert.notEqual(initialCues()[0].color, cues[0].color)
})

test('changes and seeks reproduce the same stage, including an interrupted fade', () => {
  const first = { id: 'a', track: 'fan', time: 4, color: '#ff0000', intensity: 1, angle: -10, fade: 4 }
  const second = { id: 'b', track: 'fan', time: 6, color: '#0000ff', intensity: 0, angle: 30, fade: 2 }
  const cues = [first, second]
  assert.equal(evaluateShow(cues, 3.99)[0].intensity, 0)
  assert.deepEqual(evaluateShow(cues, 6)[0], { color: '#ff0000', intensity: 0.5, angle: -10 })
  assert.deepEqual(evaluateShow(cues, 7)[0], { color: '#800080', intensity: 0.25, angle: 10 })
  assert.deepEqual(evaluateShow(cues, 9)[0], { color: '#0000ff', intensity: 0, angle: 30 })
  const edited = [{ ...first, time: 7, color: '#facd12', angle: 43, fade: 0 }]
  assert.equal(evaluateShow(edited, 6.99)[0].intensity, 0)
  assert.deepEqual(evaluateShow(edited, 7)[0], { color: '#facd12', intensity: 1, angle: 43 })
  assert.ok(evaluateShow(edited, 7).slice(1).every(group => group.intensity === 0))
})

test('an empty saved show stays empty and damaged cue fields normalize independently', () => {
  assert.deepEqual(normalizeCues(null), [])
  assert.ok(evaluateShow(normalizeCues([]), 12).every(group => group.intensity === 0))
  const saved = [
    { id: 'c', track: 'wash', time: 90, color: ['#ffffff'], intensity: '2', angle: -99, fade: -3 },
    { id: 'd', track: 'cross', time: '4.25', color: '#bCd', intensity: 0, angle: 18, fade: 1.25 },
    null, { id: 'c', track: 'spot', time: 4 }, { id: 'x', track: 'unsupported' }
  ]
  assert.deepEqual(normalizeCues(saved), [
    { id: 'd', track: 'cross', time: 4.25, color: '#bbccdd', intensity: 0, angle: 18, fade: 1.25 },
    { id: 'c', track: 'wash', time: DURATION, color: TRACKS[2].color, intensity: 1, angle: -60, fade: 0 }
  ])
})

test('the Clarity audio render spans the timeline, has headroom, and the waveform follows the breakdown', () => {
  const samples = renderScore()
  assert.equal(samples.length, DURATION * 24000)
  assert.equal(samples.at(-1), 0)
  let peak = 0
  for (const value of samples) peak = Math.max(peak, Math.abs(value))
  assert.ok(peak > 0.5 && peak < 0.9)
  const bars = scoreWaveform(16)
  assert.ok(bars.every(bar => bar > 0 && bar <= 1))
  assert.ok(bars[9] < bars[6] * 0.8)
  assert.deepEqual(scoreWaveform(16), bars)
})

test('scrubbing, pausing and muting stop the previous voice and resume from the playhead', async () => {
  const offsets = [], voices = [], bus = { name: 'desk', muted: false }
  const system = {
    context: { currentTime: 0 }, state: 'waiting',
    bus: () => bus,
    unlock() { this.state = 'running'; return Promise.resolve(this.state) },
    sound() {
      return { play({ offset }) {
        offsets.push(offset)
        const voice = { playing: true, stop() { this.playing = false } }
        voices.push(voice)
        return voice
      } }
    }
  }
  const player = createScoreAudio(system)
  player.sync(6, false, false)
  assert.equal(offsets.length, 0)
  player.sync(6, true, false)
  assert.ok(Math.abs(offsets[0] - 6) < 0.1)
  system.context.currentTime += 0.25
  player.sync(6.25, true, false)
  assert.equal(offsets.length, 1)
  player.sync(14, true, false)
  assert.equal(voices[0].playing, false)
  assert.ok(Math.abs(offsets[1] - 14) < 0.1)
  player.sync(14.25, true, true)
  assert.equal(bus.muted, true)
  assert.equal(voices[1].playing, false)
  player.sync(18, true, false)
  assert.ok(Math.abs(offsets[2] - 18) < 0.1)
  player.sync(18.1, false, false)
  assert.equal(voices[2].playing, false)
  player.sync(20, true, false)
  player.dispose()
  await Promise.resolve()
  assert.equal(voices.at(-1).playing, false)
  player.sync(8, true, false)
  assert.equal(voices.length, 4)
})
