import { audio } from '@clarity-js/audio'

// Three layers follow pressure in the pipe, the bellows and the workshop floor.
// The finished vessel rings in a set of lightly inharmonic glass modes.
const furnace = { layers: [
  { wave: 'noise', freq: 1700, filter: 580, highpass: 46, time: 2.83, attack: 0.08, release: 0.08, seed: 229, volume: 0.36 },
  { wave: 'noise', freq: 130, filter: 220, time: 2.83, attack: 0.06, release: 0.08, seed: 71, volume: 0.16 },
  { wave: 'sine', freq: 52, time: 2.83, attack: 0.08, release: 0.08, volume: 0.028 }
] }
const breath = { layers: [
  { wave: 'noise', freq: 9600, filter: 1340, highpass: 280, time: 1.49, attack: 0.09, release: 0.10, seed: 913, volume: 0.36 },
  { wave: 'triangle', freq: [168, 166], filter: 460, time: 1.49, attack: 0.16, release: 0.12, volume: 0.045 }
] }
const iron = { layers: [
  { wave: 'noise', freq: [1620, 520], filter: [2300, 610], time: 0.16, attack: 0.004, release: 0.15, volume: 0.12, seed: 47 },
  { freq: 591, time: 0.19, release: 0.18, volume: 0.075 },
  { freq: 1686, time: 0.12, release: 0.115, volume: 0.035 }
] }
const roller = { layers: [
  { wave: 'noise', freq: [740, 95], filter: [810, 310], time: 0.31, attack: 0.02, release: 0.19, seed: 313, volume: 0.19 },
  { wave: 'triangle', freq: [218, 96], filter: 470, time: 0.19, attack: 0.012, release: 0.15, volume: 0.08 }
] }
const bellows = {
  wave: 'noise', freq: [800, 2400], filter: [280, 1150], time: 0.63, attack: 0.28, release: 0.31, seed: 819, volume: 0.26
}
const clink = { layers: [
  { freq: 895, time: 1.95, attack: 0.001, release: 1.91, volume: 0.20 },
  { freq: 2198, time: 1.04, attack: 0.001, release: 1.02, volume: 0.115 },
  { freq: 3371, time: 0.49, attack: 0.001, release: 0.48, volume: 0.058 },
  { freq: 4692, time: 0.19, attack: 0.001, release: 0.18, volume: 0.023 },
  { wave: 'noise', freq: 11000, filter: 2700, time: 0.024, release: 0.022, volume: 0.12, seed: 315 }
] }
const tea = { layers: [
  { wave: 'noise', freq: [2700, 6500], filter: [1080, 2160], highpass: 330, q: 1.1, time: 2.58, attack: 0.42, release: 0.86, seed: 31, volume: 0.20 },
  { wave: 'noise', freq: [390, 780], filter: [980, 1520], highpass: 170, time: 2.37, at: 0.20, attack: 0.19, release: 0.68, seed: 181, volume: 0.13 }
] }

export function createGlassSound() {
  const bus = audio.bus('glass-furnace')
  const make = (name, recipe) => audio.sound(recipe, { name: 'glass-' + name, bus: bus.name, gap: 0.045, voices: 4 })
  const bed = make('furnace', furnace), air = make('breath', breath)
  const tool = make('iron', iron), roll = make('roller', roller)
  const whoosh = make('bellows', bellows), glass = make('rim', clink), pour = make('tea', tea)
  const bank = [bed, air, tool, roll, whoosh, glass, pour]
  let hearth = null, pipe = null, live = false, closed = false
  let lastFloor = -1, lastBreath = -1

  return {
    unlock() {
      if (closed) return
      const unlocked = audio.unlock()
      if (live) return unlocked
      live = true
      hearth = bed.play({ loop: true, keep: true, volume: 0.25, fadeIn: 1.1, pan: -0.32 })
      pipe = air.play({ loop: true, keep: true, volume: 0, pan: 0.05 })
      return unlocked
    },
    setMuted(value) { bus.muted = Boolean(value) },
    update(s) {
      if (!live || closed) return
      const floor = s.status === 'finished' ? 0.10 : s.reheating ? 0.64 + s.heat * 0.06 : 0.24
      const pressure = s.blowing ? 0.50 + s.heat * 0.12 : 0
      if (Math.abs(floor - lastFloor) > 0.008) { hearth.volume = floor; lastFloor = floor }
      if (Math.abs(pressure - lastBreath) > 0.008) { pipe.volume = pressure; lastBreath = pressure }
    },
    event(e) {
      if (!live || closed) return
      if (e.type === 'pinch') tool.play({ rate: 0.88 + e.band * 0.13, volume: 0.73, pan: 0.27 })
      if (e.type === 'turn') roll.play({ rate: [0.92, 1.12], volume: 0.77, pan: 0.13 })
      if (e.type === 'heat') whoosh.play({ volume: 0.78, pan: -0.35 })
      if (e.type === 'start') roll.play({ volume: 0.46, rate: 0.92 })
      if (e.type === 'finished') {
        const pitch = 0.90 + e.score * 0.0018
        glass.play({ rate: pitch, volume: 0.74, pan: 0.10 })
        pour.play({ delay: 0.29, volume: 0.80, pan: 0.19 })
        glass.play({ rate: pitch * 1.006, delay: 2.92, volume: 0.20, pan: -0.16 })
      }
    },
    dispose() {
      if (closed) return
      closed = true
      for (const sound of bank) sound.stop(0.12)
    }
  }
}
