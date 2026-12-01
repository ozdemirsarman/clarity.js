import { audio } from '@clarity-js/audio'

// A ferry whistle has a slightly beating low triad. Its upper partials and air
// valve reach full pressure a fraction later than its fundamental.
const whistle = {
  layers: [
    { wave: 'triangle', freq: [121, 128], attack: 0.22, time: 1.65, release: 0.31, volume: 0.26 },
    { wave: 'saw', freq: [156, 161], filter: [330, 660], at: 0.065, attack: 0.30, time: 1.58, release: 0.34, volume: 0.17 },
    { wave: 'triangle', freq: [189, 192], at: 0.10, attack: 0.23, time: 1.60, release: 0.35, volume: 0.15, vibrato: [0.045, 2.2] },
    { wave: 'sine', freq: [251, 256.8], attack: 0.34, time: 1.77, release: 0.46, volume: 0.09 },
    { wave: 'noise', filter: [550, 880], highpass: 200, attack: 0.10, time: 1.78, release: 0.46, volume: 0.08, seed: 23 }
  ]
}

const bell = {
  layers: [
    { freq: 770, volume: 0.19, time: 0.76, release: 0.72 },
    { freq: 1558, volume: 0.11, time: 0.55, release: 0.52 },
    { freq: 2050, volume: 0.07, time: 0.34, release: 0.32 },
    { wave: 'noise', freq: 2900, filter: 2400, volume: 0.12, time: 0.022, release: 0.018 }
  ]
}
const lap = {
  layers: [
    { wave: 'noise', freq: 865, filter: [480, 280], highpass: 60, attack: 0.5, release: 1.7, time: 2.25, volume: 0.13, seed: 173 },
    { wave: 'noise', filter: [2000, 600], highpass: 455, attack: 0.25, release: 1.05, time: 1.46, volume: 0.07, at: 0.36, seed: 932 },
    { wave: 'noise', freq: 550, filter: [685, 260], highpass: 65, attack: 0.92, release: 1.1, time: 2.92, volume: 0.13, at: 1.52, seed: 429 }
  ]
}
const diesel = {
  layers: [
    { wave: 'sine', freq: 40, time: 1, attack: 0.004, release: 0.012, volume: 0.17 },
    { wave: 'triangle', freq: 72, time: 1, attack: 0.003, release: 0.016, filter: 180, volume: 0.075, vibrato: [0.05, 8] },
    { wave: 'noise', freq: 125, filter: 160, time: 1, attack: 0.02, release: 0.025, volume: 0.075, seed: 843 }
  ]
}
const rope = {
  layers: [
    { wave: 'noise', freq: [700, 120], filter: [1300, 350], time: 0.42, attack: 0.09, release: 0.27, volume: 0.32, seed: 427 },
    { wave: 'triangle', freq: [145, 57], at: 0.36, time: 0.25, release: 0.24, volume: 0.27 },
    { wave: 'noise', freq: [1500, 240], at: 0.37, time: 0.17, release: 0.13, volume: 0.13, seed: 519 }
  ]
}
const strike = {
  layers: [
    { wave: 'sine', freq: [130, 37], time: 0.75, release: 0.72, volume: 0.40 },
    { wave: 'noise', filter: [1400, 240], time: 0.77, release: 0.73, volume: 0.31, seed: 811 },
    { wave: 'saw', freq: [90, 49], filter: 320, at: 0.09, time: 0.52, release: 0.42, volume: 0.12 }
  ]
}
const gull = { layers: [
  { wave: 'sine', freq: [1240, 930], attack: 0.09, time: 0.46, release: 0.18, vibrato: [0.30, 13], noise: 0.035, filter: 2200, volume: 0.12 },
  { wave: 'sine', freq: [1100, 830], at: 0.55, time: 0.34, attack: 0.05, release: 0.18, vibrato: [0.32, 10], volume: 0.09 }
] }

export function createFerrySound() {
  const bus = audio.bus('karakoy')
  const make = (name, recipe) => audio.sound(recipe, { name: 'karakoy-' + name, bus: bus.name, voices: 3, gap: 0.03 })
  const horn = make('whistle', whistle)
  const chime = make('telegraph', bell)
  const water = make('water', lap)
  const motor = make('diesel', diesel)
  const mooring = make('rope', rope)
  const collision = make('contact', strike)
  const bird = make('gull', gull)
  const sounds = [horn, chime, water, motor, mooring, collision, bird]
  let live = false
  let closed = false
  let engineVoice = null
  let nextBird = 11
  let lastElapsed = 0

  return {
    unlock() {
      if (closed) return
      const unlocking = audio.unlock()
      if (live) return unlocking
      live = true
      water.play({ loop: true, keep: true, volume: 0.64, pan: -0.25, fadeIn: 0.9 })
      water.play({ loop: true, keep: true, rate: 0.78, volume: 0.42, pan: 0.48, delay: 1.6, fadeIn: 1.1 })
      engineVoice = motor.play({ loop: true, keep: true, volume: 0.25, pan: -0.08, fadeIn: 0.75 })
      return unlocking
    },
    setMuted(muted) { bus.muted = Boolean(muted) },
    update(r) {
      if (!live || closed || !engineVoice) return
      const load = Math.abs(r.gear) / 2
      const speed = Math.min(1, Math.abs(r.speed))
      engineVoice.volume = r.status === 'sailing' ? 0.32 + load * 0.45 : 0.13
      engineVoice.rate = 0.72 + load * 0.23 + speed * 0.50
      if (r.elapsed < lastElapsed) nextBird = 11
      lastElapsed = r.elapsed
      if (r.status === 'sailing' && r.elapsed >= nextBird) {
        bird.play({ rate: [0.94, 1.13], volume: 0.56, pan: Math.sin(nextBird) * 0.78 })
        nextBird += 15 + (r.trip % 4) * 0.8
      }
    },
    event(e) {
      if (closed || !live) return
      if (e.type === 'start' || e.type === 'telegraph') chime.play({ rate: [0.96, 1.04], pan: 0.16 })
      if (e.type === 'horn') {
        horn.play({ pan: 0.08 })
        horn.play({ volume: 0.16, rate: 0.982, delay: 0.52, pan: -0.67 })
      }
      if (e.type === 'docked') {
        mooring.play()
        chime.play({ delay: 0.70, volume: 0.54, pan: -0.3 })
        chime.play({ delay: 1.07, volume: 0.46, rate: 1.004, pan: -0.3 })
      }
      if (e.type === 'failed') collision.play()
    },
    dispose() {
      if (closed) return
      closed = true
      for (const sound of sounds) sound.stop(0.10)
    }
  }
}
