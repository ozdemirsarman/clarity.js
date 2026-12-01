import { audio } from '@clarity-js/audio'

const receiver = { layers: [
  { wave: 'sine', freq: 120, time: 4, attack: 0.14, release: 0.14, volume: 0.10 },
  { wave: 'sine', freq: 180, time: 4, attack: 0.15, release: 0.15, volume: 0.062 },
  { wave: 'triangle', freq: 268, time: 4, filter: 470, attack: 0.24, release: 0.24, volume: 0.024, vibrato: [0.06, 0.48] }
] }
const telemetry = { layers: [
  { freq: 422, time: 0.065, attack: 0.009, release: 0.035, volume: 0.10 },
  { freq: 628, time: 0.105, at: 0.105, attack: 0.015, release: 0.07, volume: 0.085 }
] }
const sling = { layers: [
  { wave: 'sine', freq: [190, 46], time: 0.58, attack: 0.005, release: 0.41, volume: 0.39 },
  { wave: 'saw', freq: [82, 410], filter: [230, 1320], at: 0.012, time: 0.44, attack: 0.055, release: 0.30, volume: 0.19 },
  { wave: 'noise', filter: [3400, 450], highpass: 155, time: 0.65, attack: 0.013, release: 0.60, volume: 0.20, seed: 412 }
] }
const thrust = { layers: [
  { wave: 'noise', freq: [14500, 1300], filter: [4000, 860], highpass: 170, time: 0.45, attack: 0.012, release: 0.36, volume: 0.39, seed: 615 },
  { wave: 'triangle', freq: [155, 82], time: 0.42, attack: 0.025, release: 0.33, volume: 0.22 },
  { freq: [1230, 1690], time: 0.10, attack: 0.008, release: 0.06, at: 0.015, volume: 0.10 }
] }
const dock = { layers: [
  { wave: 'triangle', freq: [220, 165], filter: 610, time: 0.24, release: 0.23, volume: 0.24 },
  ...[392, 493.88, 587.33, 783.99].map((freq, i) => ({
    freq, at: 0.08 + i * 0.11, time: 0.65 + i * 0.05, attack: 0.012, release: 0.60 + i * 0.05, volume: 0.16
  }))
] }
const lost = { layers: [
  { freq: [415, 326], time: 0.27, attack: 0.025, release: 0.15, volume: 0.17 },
  { wave: 'triangle', freq: [261, 196], filter: 710, at: 0.29, time: 0.50, attack: 0.022, release: 0.44, volume: 0.18 }
] }
const fanfare = { layers: [261.63, 329.63, 392.00, 523.25, 659.25].map((freq, i) => ({
  wave: i % 2 ? 'triangle' : 'sine', freq, at: i * 0.14, time: 1.05, attack: 0.04, release: 0.88, volume: i === 4 ? 0.21 : 0.14
})) }

export function createOrbitSound() {
  const bus = audio.bus('yorunge-postasi')
  const make = (name, recipe) => audio.sound(recipe, { name: 'yorunge-' + name, bus: bus.name, voices: 5, gap: 0.035 })
  const bed = make('receiver', receiver), chirp = make('telemetry', telemetry)
  const launch = make('rail', sling), engine = make('burn', thrust)
  const arrival = make('arrival', dock), miss = make('miss', lost), finish = make('complete', fanfare)
  const bank = [bed, chirp, launch, engine, arrival, miss, finish]
  let drone = null, active = false, disposed = false, nextPing = 0, prev = '', gain = 0
  return {
    unlock() {
      if (disposed) return
      const pending = audio.unlock()
      if (active) return pending
      active = true
      drone = bed.play({ loop: true, keep: true, volume: 0.19, fadeIn: 0.9, pan: -0.14 })
      return pending
    },
    setMuted(value) { bus.muted = Boolean(value) },
    update(r) {
      if (!active || disposed) return
      if (r.status !== prev) { prev = r.status; nextPing = r.elapsed + 0.37 }
      const near = 1 - Math.min(1, r.range / 12)
      const level = r.status === 'flying' ? 0.25 + 0.28 * near : 0.17
      if (Math.abs(level - gain) > 0.01) { drone.volume = level; gain = level }
      if (r.status === 'flying' && r.elapsed >= nextPing) {
        nextPing = r.elapsed + 0.27 + (1 - near) * 1.58
        chirp.play({ volume: 0.18 + 0.21 * near, rate: 0.75 + 0.5 * near, pan: 0.32 })
      }
    },
    event(e) {
      if (!active || disposed) return
      switch (e.type) {
        case 'start': case 'next': case 'retry': chirp.play({ volume: 0.60, pan: -0.15 }); break
        case 'launch': launch.play({ pan: -0.25 }); break
        case 'burn': engine.play({ pan: 0.08 }); break
        case 'delivered': arrival.play({ pan: 0.25 }); break
        case 'failed': miss.play({ volume: 0.86 }); break
        case 'complete': finish.play(); break
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      for (const s of bank) s.stop(0.10)
    }
  }
}
