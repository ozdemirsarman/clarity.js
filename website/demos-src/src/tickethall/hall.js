// Ticket Hall's timetable and pictures: trains to a small city's stations, a clock that runs a minute
// every four seconds, the fares, and the posters pressed onto the hall's columns. Plain data; the hall
// itself is TicketHall.clarity.

export const STATIONS = [
  { name: 'Harbour', minutes: 9, fare: 2.4 },
  { name: 'Old Town', minutes: 6, fare: 1.8 },
  { name: 'Airport', minutes: 24, fare: 6.5 },
  { name: 'Riverside', minutes: 12, fare: 2.9 },
  { name: 'University', minutes: 15, fare: 3.1 },
  { name: 'Hill Park', minutes: 18, fare: 3.6 },
  { name: 'Lighthouse', minutes: 31, fare: 7.2 },
  { name: 'Market Square', minutes: 4, fare: 1.5 },
]

let seed = 41
const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

/** "23:07" for a minute of the day. */
export const hhmm = (m) => { const t = ((Math.floor(m) % 1440) + 1440) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') }

/** The next train after minute `after`: where to, when, from which platform. */
function train(id, after) {
  const s = STATIONS[(random() * STATIONS.length) | 0]
  return { id, to: s.name, at: after + 2 + Math.round(random() * 5), platform: 1 + ((random() * 4) | 0), late: random() < 0.18 ? 2 + ((random() * 6) | 0) : 0 }
}

/** The board at minute `now`: eight trains, and what each is doing. */
export function timetable(now) {
  const out = []
  let t = now - 1
  for (let i = 0; i < 8; i++) { const r = train(i, t); out.push(r); t = r.at }
  return out
}

/** A minute on: trains that left are gone, new ones are added at the end. → { rows, next } */
export function advance(rows, now, next) {
  const kept = rows.filter((r) => r.at + r.late > now - 1)
  let id = next, t = kept.length ? kept[kept.length - 1].at : now
  while (kept.length < 8) { const r = train(id++, t); kept.push(r); t = r.at }
  return { rows: kept, next: id }
}

/** What the board says of a train. */
export function status(r, now) {
  const due = r.at + r.late - now
  if (due <= 0) return 'Departing'
  if (due <= 2) return 'Boarding'
  if (r.late) return 'Delayed ' + r.late + ' min'
  return 'On time'
}

/** What a ticket costs. */
export function fare(to, kind, people) {
  const s = STATIONS.find((x) => x.name === to) || STATIONS[0]
  return Math.round(s.fare * (kind === 'Return' ? 1.8 : 1) * people * 100) / 100
}

/** The posters of the hall, drawn on canvases: a picture of colours as written. */
export function poster(kind, w = 512, h = 768) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d')
  if (kind === 'coast') {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.62)
    sky.addColorStop(0, '#1d2b5a'); sky.addColorStop(0.55, '#e0745a'); sky.addColorStop(1, '#f6c46a')
    g.fillStyle = sky; g.fillRect(0, 0, w, h)
    g.fillStyle = '#fbe2a0'; g.beginPath(); g.arc(w * 0.68, h * 0.5, w * 0.14, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#1f3d5c'; g.fillRect(0, h * 0.58, w, h * 0.42)
    g.strokeStyle = '#f2b46a'; g.lineWidth = 4
    for (let i = 0; i < 9; i++) { const y = h * 0.62 + i * 16; g.beginPath(); g.moveTo(w * 0.42 + i * 6, y); g.lineTo(w * 0.94 - i * 4, y); g.stroke() }
    g.fillStyle = '#10141f'; g.beginPath(); g.moveTo(w * 0.08, h * 0.6); g.lineTo(w * 0.3, h * 0.44); g.lineTo(w * 0.42, h * 0.52); g.lineTo(w * 0.5, h * 0.6); g.fill()
    g.fillStyle = '#10141f'; g.fillRect(w * 0.22, h * 0.36, w * 0.05, h * 0.1)
    g.fillStyle = '#fff4c8'; g.fillRect(w * 0.225, h * 0.37, w * 0.04, h * 0.02)
    g.fillStyle = '#f7efe0'; g.fillRect(0, h * 0.8, w, h * 0.2)
    g.fillStyle = '#1d2b5a'; g.font = `700 ${w * 0.11}px Georgia, serif`; g.fillText('Lighthouse', w * 0.07, h * 0.9)
    g.font = `500 ${w * 0.05}px system-ui, sans-serif`; g.fillText('31 minutes from this hall', w * 0.07, h * 0.96)
  } else {
    g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#2f6f5e'; g.fillRect(0, 0, w, h * 0.55)
    for (let i = 0; i < 7; i++) { g.fillStyle = ['#3f8a73', '#4f9c82', '#5fae90'][i % 3]; g.beginPath(); g.arc(w * (0.1 + i * 0.14), h * 0.55, w * (0.12 + (i % 3) * 0.04), Math.PI, 0); g.fill() }
    g.fillStyle = '#e9b949'; g.beginPath(); g.arc(w * 0.78, h * 0.16, w * 0.08, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#2f6f5e'; g.font = `700 ${w * 0.115}px Georgia, serif`; g.fillText('Hill Park', w * 0.07, h * 0.72)
    g.font = `500 ${w * 0.05}px system-ui, sans-serif`; g.fillText('Sundays: trains every ten minutes', w * 0.07, h * 0.8)
    g.fillStyle = '#c8553d'; g.fillRect(w * 0.07, h * 0.86, w * 0.3, h * 0.012)
  }
  return c
}
