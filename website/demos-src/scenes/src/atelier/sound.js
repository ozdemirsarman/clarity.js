import { audio, renderSound } from '@clarity-js/audio'
import { muted, setSound } from '../shared/exhibits.js'

const rate = 24000
const clips = new Map()
const slots = new Map()
let bus = null

function samples(recipe) {
  const id = JSON.stringify(recipe)
  if (clips.has(id)) return clips.get(id)
  const pcm = renderSound(recipe,rate)
  if (clips.size === 12) clips.delete(clips.keys().next().value)
  clips.set(id,pcm)
  return pcm
}

// A Clarity sound keeps its source for future plays. Share a reusable mono buffer per size
// so a continuously changing pitch or material never creates an ever-growing sound bank.
// Web Audio acquires a buffer's contents when each Clarity voice starts.
export function playTone(recipe, options = {}) {
  if (localStorage.getItem('clarity-sound') === null) setSound(true)
  if (muted.get()) return null
  audio.unlock()
  if (!audio.context) return null
  if (!bus) {
    bus = audio.bus('workshop')
    window.addEventListener('clarity-sound', () => { bus.muted = muted.get() })
  }

  const pcm = samples(Array.isArray(recipe) ? { layers:recipe } : recipe)
  const size = 2 ** Math.ceil(Math.log2(pcm.length))
  let slot = slots.get(size)
  if (!slot) {
    const buffer = audio.context.createBuffer(1,size,rate)
    const sound = audio.sound(buffer,{ name:'Workshop', bus:bus.name, gap:0, voices:8 })
    slot = { buffer, sound, pcm:null }
    slots.set(size,slot)
  }
  if (slot.pcm !== pcm) {
    const channel = slot.buffer.getChannelData(0)
    channel.set(pcm)
    channel.fill(0,pcm.length)
    slot.pcm = pcm
  }
  return slot.sound.play(options)
}
