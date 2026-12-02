import {audio, renderSound} from '@clarity-js/audio'
const sampleRate = 24000, busName = 'The Sea Bath', samples = new Map()
function sound(name, layers, loop) {
  if (!samples.has(name)) {
    let wave = renderSound({layers}, sampleRate)
    if (loop) {
      const n = 1600, len = wave.length - n, mix = wave.slice(0, len)
      for (let i = 0; i < n; i++) mix[i] = wave[len + i] * Math.cos(i / n * Math.PI / 2) + wave[i] * Math.sin(i / n * Math.PI / 2)
      wave = mix
    }
    samples.set(name, audio.sound(wave, {name, bus: busName, sampleRate}))
  }
  return samples.get(name)
}
const lap = [{wave: 'noise', time: 5, seed: 311, highpass: 60, filter: 900, volume: .55}, {wave: 'noise', time: 5, seed: 97, highpass: 1400, filter: 4200, volume: .06}]
const cicadas = [{wave: 'noise', time: 4, seed: 41, highpass: 4200, filter: 7600, volume: .25}, {wave: 'square', freq: 38, time: 4, volume: .0}]
const plop = [{wave: 'noise', time: .32, attack: .002, release: .3, filter: [2600, 500], volume: .7}, {wave: 'sine', freq: [520, 180], time: .12, attack: .002, release: .1, volume: .35}]
const splash = [{wave: 'noise', time: .9, attack: .004, release: .85, filter: [5200, 600], volume: .9}, {wave: 'noise', time: .5, attack: .002, release: .45, highpass: 2600, filter: 7000, volume: .25}, {wave: 'sine', freq: [140, 60], time: .3, attack: .003, release: .25, volume: .4}]
const gull = [{wave: 'triangle', freq: [1250, 1650, 1100], time: .42, attack: .03, release: .3, volume: .22}, {wave: 'sine', freq: [2500, 3200, 2200], time: .38, attack: .03, release: .28, volume: .06}]
const plank = [{wave: 'triangle', freq: [180, 120], time: .18, attack: .002, release: .15, volume: .35}, {wave: 'noise', time: .08, filter: 900, volume: .2}]
export function createSound() {
  const bus = audio.bus(busName), ones = new Set()
  let water, bugs, last, latest, unlocking, closed = false, nextGull = 4
  function halt() { water?.stop(.12); bugs?.stop(.12); water = bugs = null; for (const v of ones) v.stop(.1); ones.clear() }
  function ring(name, layers, volume = .6, rate = 1) { const v = sound(name, layers, false).play({volume, rate}); ones.add(v); v.ended.then(() => ones.delete(v)) }
  function update(s, mute) {
    if (closed) return
    latest = [s, mute]; const silent = mute || s.paused
    if (bus.muted !== silent) bus.muted = silent
    if (silent || audio.state !== 'running') {
      if (water) halt()
      if (!silent && navigator.userActivation?.hasBeenActive && audio.state === 'waiting') wake()
    } else {
      if (!water) { water = sound('Water among the piles', lap, true).play({loop: true, volume: .2}); bugs = sound('Cicadas on the shore', cicadas, true).play({loop: true, volume: 0}) }
      water.volume = .16 + .16 * s.wind + .03 * Math.sin(s.time * .7)
      bugs.volume = Math.max(0, Math.min(1, (s.sun - .2) / .6)) * .05
      if (last) for (const sp of s.splashes) if (sp.id > (last.seq || 0)) {
        if (sp.kind === 'touch') ring('A hand in the water', plop, .5, .9 + Math.random() * .25)
        else ring('A diver goes in', splash, sp.kind === 'bomb' ? 1 : .6, sp.kind === 'bomb' ? .8 : 1.1)
      }
      if (last && last.diver.phase === 'ready' && s.diver.phase === 'run') ring('The board', plank, .5)
      if (s.sun > .1 && s.time > nextGull) { ring('A gull', gull, .35, .9 + Math.random() * .3); nextGull = s.time + 9 + Math.random() * 14 }
    }
    last = s
  }
  function wake() { if (!closed && !unlocking) unlocking = audio.unlock().then(() => { if (latest && !closed) update(...latest) }).finally(() => { unlocking = null }); return unlocking }
  return {update, wake, dispose() { closed = true; halt() }}
}
