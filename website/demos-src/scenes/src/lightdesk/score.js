export const BPM = 120
export const BEAT = 60 / BPM
export const DURATION = 32

export const TRACKS = [
  { id: 'fan', name: 'Fan', short: 'Fan', color: '#aa84ff' },
  { id: 'cross', name: 'Crosslights', short: 'Cross', color: '#93caff' },
  { id: 'wash', name: 'Wash', short: 'Wash', color: '#58d9cc' },
  { id: 'spot', name: 'Centre spot', short: 'Spot', color: '#ffc486' }
]

// Each row is a cue's start in seconds, gel, intensity, angle and fade length.
const PARTS = {
  fan: [
    [0, '#844efe', 0.64, -11, 0],
    [4, '#ad79ff', 0.97, 32, 1.5],
    [8, '#ff8263', 0.90, -26, 1],
    [12, '#ef79ce', 0.98, 39, 2],
    [16, '#5069d5', 0.20, -18, 1.5],
    [20, '#45d9cb', 0.82, 22, 2.5],
    [24, '#9872ff', 1, 45, 0.5],
    [28, '#ffb978', 0.96, -15, 1.5],
    [30.5, '#a189fa', 0.36, 12, 1.5]
  ],
  cross: [
    [0, '#6655d4', 0.48, -23, 0],
    [3, '#678dff', 0.85, 26, 1.5],
    [8, '#ffb882', 1, -34, 0.75],
    [13, '#b29cff', 0.82, 42, 1.5],
    [16, '#2ba9b5', 0.14, 8, 1],
    [21, '#a0e9f0', 0.80, -30, 2],
    [24, '#e8bcff', 0.95, 36, 1],
    [30, '#a49aef', 0.32, -10, 2]
  ],
  wash: [
    [0, '#403cbb', 0.48, 2, 0],
    [4, '#6351df', 0.74, -18, 2],
    [10, '#9a4177', 0.80, 25, 2.5],
    [16, '#248e94', 0.55, -28, 1.5],
    [20, '#326caf', 0.68, 12, 2],
    [24, '#8a64da', 0.86, 27, 1.5],
    [30, '#433c8d', 0.42, -4, 2]
  ],
  spot: [
    [0, '#ffe0c8', 0.56, 0, 0],
    [4, '#ffd29f', 0.88, -12, 1],
    [8, '#ffe8bd', 0.93, 21, 1],
    [14, '#dca4eb', 0.70, -37, 1],
    [16, '#aff8f3', 0.79, 2, 2],
    [23, '#d9faff', 0.96, 16, 1],
    [26, '#ffd9a4', 1, -21, 1],
    [30, '#f4bf98', 0.24, 0, 2]
  ]
}

export function initialCues() {
  return TRACKS.flatMap(({ id: track }) =>
    PARTS[track].map(([time, color, intensity, angle, fade], index) => ({
      id: track + '-' + (index + 1), track, time, color, intensity, angle, fade
    }))
  ).sort((a, b) => a.time - b.time)
}

function bounded(value, min, max, fallback) {
  const number = value == null || value === '' ? NaN : Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}

function hex(value, fallback) {
  if (typeof value !== 'string') return fallback
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase()
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    return '#' + value.slice(1).toLowerCase().split('').map(c => c + c).join('')
  }
  return fallback
}

export function normalizeCues(input) {
  if (!Array.isArray(input)) return []
  const result = [], used = new Set()
  for (const cue of input) {
    const track = TRACKS.find(item => item.id === cue?.track)
    if (!track || typeof cue.id !== 'string' || !cue.id.trim() || used.has(cue.id)) continue
    used.add(cue.id)
    result.push({
      id: cue.id, track: track.id, time: bounded(cue.time, 0, DURATION, 0),
      color: hex(cue.color, track.color), intensity: bounded(cue.intensity, 0, 1, 1),
      angle: bounded(cue.angle, -60, 60, 0), fade: bounded(cue.fade, 0, DURATION, 0)
    })
  }
  return result.sort((a, b) => a.time - b.time)
}

function mixColor(a, b, amount) {
  if (a === b) return a
  let color = '#'
  for (const i of [1, 3, 5]) {
    const start = parseInt(a.slice(i, i + 2), 16)
    const end = parseInt(b.slice(i, i + 2), 16)
    const value = Math.round(start + (end - start) * amount)
    color += value.toString(16).padStart(2, '0')
  }
  return color
}

function transition(source, target, time) {
  const progress = target.fade > 0 ? Math.min(1, Math.max(0, (time - target.time) / target.fade)) : 1
  if (progress === 0) return source
  if (progress === 1) return { color: target.color, intensity: target.intensity, angle: target.angle }
  const eased = progress * progress * (3 - 2 * progress)
  return {
    color: mixColor(source.color, target.color, eased),
    intensity: source.intensity + (target.intensity - source.intensity) * eased,
    angle: source.angle + (target.angle - source.angle) * eased
  }
}

export function evaluateShow(cues, time) {
  const position = bounded(time, 0, DURATION, 0)
  return TRACKS.map(track => {
    const channel = cues.filter(cue => cue.track === track.id && cue.time <= position)
      .sort((a, b) => a.time - b.time)
    if (!channel.length) return { color: track.color, intensity: 0, angle: 0 }
    const first = channel[0]
    let source = { color: first.color, intensity: 0, angle: first.angle }
    for (let i = 0; i < channel.length - 1; i++) {
      // If another cue cuts a fade short, its starting value is exactly what was on stage.
      source = transition(source, channel[i], channel[i + 1].time)
    }
    return transition(source, channel[channel.length - 1], position)
  })
}
