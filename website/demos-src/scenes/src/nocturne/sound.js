import { audio, renderSound } from '@clarity-js/audio'

const sampleRate = 24000
const intervals = [293.66, 369.99, 220, 246.94]
const air = {layers:[
  {wave:'noise', seed:217, time:6, filter:510, highpass:130, attack:1.5, release:1.7, volume:.16},
  {wave:'sine', freq:73.416, time:6, attack:1.5, release:2.1, volume:.10},
  {wave:'sine', freq:110.10, time:6, attack:2, release:2, volume:.06},
]}

function pawSound(foot) {
  const hz = intervals[foot]
  return {layers:[
    {wave:'noise', seed:503+49*foot, freq:1450, time:.091, highpass:90, filter:[1460,210], attack:.006, release:.079, volume:.27},
    {wave:'sine', freq:[98 + 4*foot,48], time:.12, attack:.003, release:.108, volume:.33},
    {wave:'triangle', freq:hz, time:.29, filter:[1470,400], attack:.012, release:.25, volume:.125},
    {wave:'sine', freq:hz*2.995, time:.36, at:.013, attack:.016, release:.29, volume:.048},
  ]}
}

function lightSound(found) {
  const f = found ? 440 : 369.99
  return {layers:[
    {wave:'sine', freq:[f*.996,f], time:.78, attack:.015, release:.69, volume:.37},
    {wave:'triangle', freq:f*1.5, time:.86, at:.064, filter:[2700,770], attack:.032, release:.73, volume:.17},
    {wave:'sine', freq:f*2, time:.66, at:.113, attack:.044, release:.54, volume:.085},
    {wave:'noise', seed:721, time:.29, highpass:1900, filter:[4100,900], attack:.08, release:.17, volume:.054},
  ]}
}

function purr() {
  // Sound accepts native PCM. Slow breaths modulate the flutter of individual
  // pulses, including the brighter, grainier part of each exhalation.
  const seconds = 4, samples = new Float32Array(sampleRate * seconds)
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate
    const breath = .5 - .5 * Math.cos(2*Math.PI*t / seconds)
    const phase = 2*Math.PI * (27*t + .70*Math.sin(2*Math.PI*t / seconds))
    const burr = .44*Math.sin(phase) + .26*Math.sin(2*phase-.28) + .15*Math.sin(3*phase+.72) + .07*Math.sin(5*phase)
    const throat = .42 + .58*Math.pow(.5 + .5*Math.cos(phase-.5), 2)
    samples[i] = (.20 + .80*breath) * throat * burr
  }
  return samples
}

export function createSound() {
  const bus = audio.bus('Afterglow')
  const clips = new Map()
  let ready = false, pending = null, closed = false
  let room = null, rumble = null, latest = null, quiet = true
  let lastFoot = -1, lastPulse = -1, lastFound = -1
  function buffer(tag, recipe) {
    if (!clips.has(tag)) {
      const data = typeof recipe === 'function' ? recipe() : renderSound(recipe, sampleRate)
      clips.set(tag, audio.sound(data, {name:tag, bus:bus.name, sampleRate, gap:0}))
    }
    return clips.get(tag)
  }
  function sync(s, muted) {
    const audible = !muted && !s.paused && ready
    bus.muted = !!muted
    if (!audible) {
      if (room) { room.stop(.08); room = null }
      if (rumble) { rumble.stop(.10); rumble = null }
    } else {
      if (!room) room = buffer('Night air', air).play({loop:true,volume:.14,fadeIn:.35})
      if (!rumble) rumble = buffer('Purr',purr).play({loop:true,volume:0,fadeIn:.22})
      const gain = .025 + .43*s.sniff + .039*s.charge
      if (Math.abs(rumble.volume - gain) > .003) rumble.volume = gain
      if (lastFoot >= 0 && s.footfalls > lastFoot) {
        for (let i = s.prints.length - 1; i >= 0; i--) {
          const mark = s.prints[i]
          if (mark.id <= lastFoot || s.time - mark.t > .16) break
          const pan = mark.foot % 2 ? -.22 : .22
          buffer('Paw '+mark.foot, pawSound(mark.foot)).play({volume:.20 + .36*s.pace, pan, detune:12*Math.sin(mark.id*2.4)})
        }
      }
      if (lastPulse >= 0 && lastPulse !== s.pulses) buffer('Lure',lightSound(false)).play({volume:.44})
      if (lastFound >= 0 && lastFound !== s.found) buffer('Answer',lightSound(true)).play({volume:.33})
    }
    lastFoot = s.footfalls
    lastPulse = s.pulses
    lastFound = s.found
  }
  function update(s, muted = false) {
    if (closed || !s) return
    latest = s; quiet = muted
    sync(s, muted)
  }
  function wake() {
    if (closed) return Promise.resolve(false)
    if (ready && audio.state === 'running') return Promise.resolve(true)
    if (!pending) pending = audio.unlock().then(state => {
      if (closed) return false
      ready = state === 'running'
      if (latest) sync(latest, quiet)
      return ready
    }).catch(() => false).finally(() => {pending = null})
    return pending
  }
  function dispose() {
    closed = true
    for (const clip of clips.values()) clip.stop(.06)
    clips.clear()
    rumble = null; room = null; latest = null
  }
  return {update,wake,dispose}
}
