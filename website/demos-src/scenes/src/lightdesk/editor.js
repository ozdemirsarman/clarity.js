import { DURATION, TRACKS, initialCues, normalizeCues } from './score.js'

export const storageKey = 'clarity.light-desk.show.1'
export const palette = [
  { name: 'Violet', hex: '#9c68ff' }, { name: 'Lilac', hex: '#d0b3ff' },
  { name: 'Turquoise', hex: '#52e5d6' }, { name: 'Amber', hex: '#ffb76f' },
  { name: 'Rose', hex: '#fc739d' },
]
export const tickTimes = Array.from({length: DURATION / 4 + 1}, (_, i) => i * 4)
export const channelIcons = ['fan','crosslight','wash','spot']
export const clampTime = value => Math.max(0, Math.min(DURATION, Number(value) || 0))
export const snapTime = value => Math.round(clampTime(value) * 4) / 4
export const seconds = value => Number(value.toFixed(2)).toLocaleString('en-GB')
export function timecode(value) {
  const centis = Math.round(clampTime(value) * 100)
  return '00:' + String(Math.floor(centis / 100)).padStart(2, '0') + '.' + String(centis % 100).padStart(2, '0')
}
export function loadShow() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved?.version === 1 && Array.isArray(saved.cues)) return normalizeCues(saved.cues)
  } catch {}
  return initialCues()
}
export function saveShow(cues) {
  try { localStorage.setItem(storageKey, JSON.stringify({version: 1, cues})); return true } catch { return false }
}
export function previewTime(cue, cues) {
  const next = cues.filter(c => c.track === cue.track && c.time > cue.time).sort((a,b) => a.time-b.time)[0]
  return clampTime(Math.min(cue.time + cue.fade, next ? next.time - .01 : DURATION))
}
export function freeTime(cues, track, proposed, exceptId) {
  const used = new Set(cues.filter(c => c.track === track && c.id !== exceptId).map(c => c.time))
  const snapped = Math.min(DURATION - .25, snapTime(proposed))
  for (let distance = 0; distance < DURATION; distance += .25) {
    for (const candidate of [snapped + distance, snapped - distance]) {
      if (candidate >= 0 && candidate < DURATION && !used.has(candidate)) return candidate
    }
  }
  return null
}
export function laneClips(cues, trackId) {
  const list = cues.filter(c => c.track === trackId).sort((a,b) => a.time-b.time)
  return list.map((cue,i) => {
    const length = (list[i+1]?.time ?? DURATION) - cue.time
    const ramp = Math.min(100, 100 * cue.fade / Math.max(.01,length))
    const height = 20 - 16 * cue.intensity
    return {...cue, length, profile: 'M 0 22 L ' + ramp.toFixed(2) + ' ' + height + ' H 100 V 24 H 0 Z'}
  })
}
export function bootSelection(cues, time) {
  return [...cues].filter(c => c.track === TRACKS[0].id && c.time <= time)
    .sort((a,b) => b.time-a.time)[0] || cues[0]
}
