import { audio, noteToHz, renderSound } from '@clarity-js/audio'
import { BEAT, DURATION } from './score.js'

const RATE = 24000
const BAR = 4 * BEAT
const HARMONY = [
  { bass: 'D2', pad: ['F3', 'A3', 'C4', 'E4'], melody: ['A4', 'C5', 'E5', 'F5'] },
  { bass: 'Bb1', pad: ['F3', 'A3', 'D4', 'F4'], melody: ['A4', 'D5', 'F5', 'C5'] },
  { bass: 'F2', pad: ['A3', 'C4', 'F4', 'G4'], melody: ['C5', 'G5', 'F5', 'A5'] },
  { bass: 'C2', pad: ['G3', 'A3', 'C4', 'E4'], melody: ['G4', 'A4', 'E5', 'C5'] },
  { bass: 'G1', pad: ['F3', 'Bb3', 'D4', 'A4'], melody: ['Bb4', 'D5', 'A5', 'F5'] },
  { bass: 'Bb1', pad: ['G3', 'Bb3', 'D4', 'F4'], melody: ['G4', 'Bb4', 'D5', 'F5'] },
  { bass: 'D2', pad: ['F3', 'A3', 'D4', 'E4'], melody: ['A4', 'D5', 'E5', 'A5'] },
  { bass: 'A1', pad: ['G3', 'A3', 'C4', 'E4'], melody: ['A4', 'C5', 'E5', 'G5'] }
]

const kick = { layers: [
  { freq: [118, 43], time: 0.25, attack: 0.002, release: 0.235, volume: 0.67 },
  { freq: [950, 71], time: 0.035, attack: 0.001, release: 0.034, volume: 0.19 }
] }
const snare = { layers: [
  { wave: 'noise', highpass: 1150, filter: [6900, 1700], seed: 483, time: 0.125, attack: 0.002, release: 0.12, volume: 0.32 },
  { wave: 'noise', highpass: 1700, filter: 4200, seed: 23, at: 0.016, time: 0.086, attack: 0.002, release: 0.082, volume: 0.19 },
  { freq: [193, 151], time: 0.11, attack: 0.002, release: 0.102, volume: 0.15 }
] }
const hat = {
  wave: 'noise', highpass: 4600, filter: [9000, 5200], seed: 143,
  time: 0.084, attack: 0.002, release: 0.08, volume: 0.38
}

function pad(freq) {
  return { layers: [
    { wave: 'triangle', freq, time: 3.98, attack: 0.34, release: 0.88, volume: 0.17, vibrato: [0.035, 0.81] },
    { freq: freq * 1.0029, time: 3.98, attack: 0.57, release: 0.85, volume: 0.075 },
    { freq: freq * 2.001, time: 3.77, attack: 0.72, release: 1.24, volume: 0.037 }
  ] }
}

function bass(freq) {
  return { layers: [
    { freq, time: 0.30, attack: 0.009, release: 0.19, volume: 0.45 },
    { wave: 'saw', freq, filter: [495, 110], time: 0.27, attack: 0.008, release: 0.23, volume: 0.21 }
  ] }
}

function pluck(freq) {
  return { layers: [
    { wave: 'triangle', freq, time: 0.29, attack: 0.004, release: 0.272, volume: 0.29 },
    { freq: freq * 2.007, time: 0.115, attack: 0.002, release: 0.112, volume: 0.13 },
    { freq: freq * 4.012, time: 0.049, attack: 0.001, release: 0.047, volume: 0.044 }
  ] }
}

let master = null

// A performance is mixed once. Seeking starts the same sampled performance at the playhead.
export function renderScore() {
  if (master) return master
  const mix = new Float32Array(RATE * DURATION)
  const bank = new Map()
  function place(at, key, recipe, level) {
    let samples = bank.get(key)
    if (!samples) {
      samples = renderSound(recipe, RATE)
      bank.set(key, samples)
    }
    const start = Math.round(at * RATE), count = Math.min(samples.length, mix.length - start)
    for (let i = 0; i < count; i++) mix[start + i] += samples[i] * level
  }

  for (let bar = 0; bar < DURATION / BAR; bar++) {
    const chord = HARMONY[Math.floor(bar / 2)]
    const start = bar * BAR, root = noteToHz(chord.bass)
    const breakdown = bar === 8 || bar === 9, coda = bar === 15
    if (bar % 2 === 0) {
      chord.pad.forEach((pitch, i) =>
        place(start + 0.025 * i, 'pad-' + pitch, pad(noteToHz(pitch)), breakdown ? 0.78 : 0.59))
    }
    const drumBeats = breakdown ? (bar === 8 ? [0] : []) : coda ? [0] : bar < 2 ? [0, 2] : [0, 1, 2, 3]
    for (const beat of drumBeats) place(start + beat * BEAT, 'kick', kick, beat === 0 ? 0.91 : 0.76)
    if (bar >= 2 && !breakdown && !coda) {
      for (const beat of [1, 3]) place(start + beat * BEAT + 0.009, 'snare', snare, 0.86)
      for (const beat of [0.5, 1.5, 2.5, 3.5]) place(start + beat * BEAT, 'hat', hat, 0.54)
      if (bar % 4 === 3) place(start + 3.75 * BEAT, 'hat', hat, 0.36)
    }
    const bassBeats = breakdown || coda ? [0] : bar < 2 ? [0, 2.5] : [0, 1.5, 2.5, 3.5]
    for (const beat of bassBeats) {
      const hz = beat === 3.5 ? root * 1.5 : root
      place(start + beat * BEAT + 0.055, 'bass-' + hz, bass(hz), beat === 0 ? 0.67 : 0.51)
    }
    const phrase = breakdown || coda ? [0, 2.5] : bar % 2 === 0 ? [0.5, 1.5, 2.75, 3.5] : [0, 1.75, 2.5]
    phrase.forEach((beat, i) => {
      const pitch = chord.melody[(i + bar % 2) % 4]
      const at = start + beat * BEAT, voice = pluck(noteToHz(pitch))
      const level = breakdown ? 0.36 : bar >= 12 ? 0.83 : 0.63
      place(at, 'pluck-' + pitch, voice, level)
      place(at + 0.75 * BEAT, 'pluck-' + pitch, voice, level * 0.27)
      place(at + 1.5 * BEAT, 'pluck-' + pitch, voice, level * 0.09)
    })
  }
  const tail = Math.round(RATE * 0.38)
  for (let i = 0; i < mix.length; i++) {
    const fade = Math.min(1, (mix.length - 1 - i) / tail)
    mix[i] = Math.tanh(mix[i] * 1.25) * 0.87 * fade
  }
  master = mix
  return mix
}

export function scoreWaveform(columns = 128) {
  const samples = renderScore(), count = Math.max(1, Math.min(4096, Math.round(columns) || 1))
  const peaks = Array.from({ length: count }, (_, column) => {
    const from = Math.floor(column * samples.length / count), to = Math.floor((column + 1) * samples.length / count)
    let energy = 0, peak = 0
    for (let i = from; i < to; i++) {
      energy += samples[i] * samples[i]
      peak = Math.max(peak, Math.abs(samples[i]))
    }
    return 0.75 * Math.sqrt(energy / (to - from)) + 0.25 * peak
  })
  const max = Math.max(...peaks) || 1
  return peaks.map(peak => peak / max)
}

export function createScoreAudio(system = audio) {
  const bus = system.bus('light-desk')
  let sound = null, voice = null, offsetAtZero = 0
  let wanted = false, disposed = false, requested = 0, wall = 0
  const now = () => performance.now() / 1000

  function align() {
    if (disposed || !wanted || system.state !== 'running') return
    if (!sound) sound = system.sound(renderScore(), { name: 'light-desk-score', bus: bus.name, sampleRate: RATE, gap: 0, voices: 1 })
    const time = Math.max(0, requested + now() - wall)
    if (time >= DURATION) return
    const clock = system.context.currentTime
    if (voice?.playing && Math.abs(offsetAtZero + clock - time) < 0.10) return
    voice?.stop(0.015)
    voice = sound.play({ offset: time, fadeIn: 0.018, keep: true })
    offsetAtZero = time - system.context.currentTime
  }

  return {
    sync(time, playing, muted) {
      if (disposed) return
      requested = Number(time) || 0
      wall = now()
      const audible = Boolean(playing && !muted && requested < DURATION)
      if (bus.muted !== Boolean(muted)) bus.muted = Boolean(muted)
      if (audible && !wanted) system.unlock().then(align)
      wanted = audible
      if (audible) align()
      else if (voice) { voice.stop(0.025); voice = null }
    },
    dispose() {
      disposed = true
      voice?.stop(0.025)
      voice = null
    }
  }
}
