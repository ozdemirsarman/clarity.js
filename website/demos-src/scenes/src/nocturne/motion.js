const TAU = Math.PI * 2
const clamp = (v, low, high) => Math.min(high, Math.max(low, v))
const turn = angle => Math.atan2(Math.sin(angle), Math.cos(angle))
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt))

export const printLife = 7.5
export const PAWS = [
  { phase: .18, rest: .54, x: .76, z: .17 },
  { phase: .68, rest: .54, x: .76, z: -.17 },
  { phase: 0, rest: -.55, x: -.35, z: .18 },
  { phase: .5, rest: -.55, x: -.35, z: -.18 },
]
export const gaitLength = pace => .86 + .29 * pace
export const stanceFraction = pace => .62 - .08 * pace
const cruiseSpeed = pace => .44 + 1.10 * pace + .62 * pace * pace
const home = Array.from({length: 40}, (_, i) => {
  const a = TAU * i / 40
  return { x: 2.85 * Math.sin(a), z: 1.74 * (1 - Math.cos(a)) }
})

function printAt(x, z, heading, activity, foot, t, id) {
  const leg = PAWS[foot]
  const reach = leg.rest + activity * (leg.x - leg.rest)
  return {
    id, foot, t, heading,
    x: x + Math.cos(heading) * reach - Math.sin(heading) * leg.z,
    z: z + Math.sin(heading) * reach + Math.cos(heading) * leg.z,
  }
}

export function createWalk() {
  const pace = .44, velocity = cruiseSpeed(pace)
  const prints = []
  // The opening pose catches the cat already in motion. The first impressions
  // lie on the same ellipse, at the exact gait phases preceding this pose.
  const stride = 2.31
  for (let c = 0; c < 3; c++) {
    for (const foot of [2, 0, 3, 1]) {
      const elapsed = (c + PAWS[foot].phase - stride) * gaitLength(pace) / velocity
      if (elapsed > 0) continue
      const a = elapsed * velocity / 2.85
      const heading = Math.atan2(1.74 * Math.sin(a), 2.85 * Math.cos(a))
      prints.push(printAt(2.85 * Math.sin(a), 1.74 * (1 - Math.cos(a)), heading, 1, foot, elapsed, prints.length + 1))
    }
  }
  return {
    time: 0, x: 0, z: 0, heading: 0, stride, pace, velocity, activity: 1,
    charge: 0, palette: 0, look: .08, orbit: 0, tilt: 0, zoom: .5, view: 0,
    paused: false, mode: 'wander', status: 'Roaming', lure: null, route: [],
    prints, footfalls: prints.length, pulses: 0, found: 0, laps: 0, trailStarted: false,
    waypoint: 1, sniffUntil: -1, sniff: 0, along: 0, approach: false, spin: 0,
  }
}

function point(p) {
  return p && Number.isFinite(p.x) && Number.isFinite(p.z)
    ? { x: clamp(p.x, -6.5, 6.5), z: clamp(p.z, -6.5, 6.5) } : null
}

function tidyTrail(raw) {
  if (!Array.isArray(raw)) return []
  const ps = []
  for (const candidate of raw) {
    const p = point(candidate)
    if (p && (!ps.length || distance(ps.at(-1), p) >= .14)) ps.push(p)
  }
  if (ps.length > 2 && distance(ps[0], ps.at(-1)) < .16) ps.pop()
  if (ps.length <= 32) return ps
  // Preserve the entire gesture when a sampling device submits a dense stroke.
  const arc = [0]
  for (let i = 1; i < ps.length; i++) arc.push(arc[i - 1] + distance(ps[i - 1], ps[i]))
  let k = 1
  return Array.from({length: 32}, (_, i) => {
    const span = i * arc.at(-1) / 31
    while (arc[k] < span && k < arc.length - 1) k++
    const w = (span - arc[k - 1]) / (arc[k] - arc[k - 1])
    return {x: ps[k-1].x + (ps[k].x - ps[k-1].x)*w, z: ps[k-1].z + (ps[k].z - ps[k-1].z)*w}
  })
}

// A path is followed as one closed line, not as a string of points to reach: the cat aims at a point a little
// further along it (further at a trot, nearer where the line bends), so its heading and its speed change
// smoothly, and it slows before a bend instead of stopping at every point of a drawn trail.
const lengths = new WeakMap()
function arc(path) {
  let a = lengths.get(path)
  if (!a) {
    const at = [0]
    for (let i = 1; i < path.length; i++) at.push(at[i - 1] + distance(path[i - 1], path[i]))
    a = { at, total: Math.max(1e-6, at.at(-1) + distance(path.at(-1), path[0])) }
    lengths.set(path, a)
  }
  return a
}
const wrap = (d, total) => ((d % total) + total) % total
function segmentOf(path, a, d) {
  let i = path.length - 1
  while (i > 0 && a.at[i] > d) i--
  return i
}
function pointOn(path, d) {
  const a = arc(path); d = wrap(d, a.total)
  const i = segmentOf(path, a, d), p = path[i], q = path[(i + 1) % path.length]
  const span = (i + 1 < path.length ? a.at[i + 1] : a.total) - a.at[i]
  const f = span > 1e-9 ? (d - a.at[i]) / span : 0
  return { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f }
}
// Where the cat stands along the line: the nearest point a little behind or ahead of where it was, never a
// leap to another stretch that passes close by (an out-and-back trail runs over itself).
function project(s, path, from, back = .25, ahead = 1.2) {
  const a = arc(path)
  let best = null
  for (let i = 0; i < path.length; i++) {
    const p = path[i], q = path[(i + 1) % path.length], ex = q.x - p.x, ez = q.z - p.z
    const span = (i + 1 < path.length ? a.at[i + 1] : a.total) - a.at[i]
    const f = span > 1e-9 ? clamp(((s.x - p.x) * ex + (s.z - p.z) * ez) / (ex * ex + ez * ez), 0, 1) : 0
    const d = a.at[i] + f * span
    let forward = wrap(d - from, a.total)
    if (forward > a.total - back) forward -= a.total
    if (forward > ahead || forward < -back) continue
    const gap = Math.hypot(s.x - (p.x + ex * f), s.z - (p.z + ez * f)) + .05 * Math.max(0, forward)
    if (!best || gap < best.gap) best = { gap, forward }
  }
  return best ? Math.max(0, best.forward) : 0
}
function nearestAlong(s, path) {
  const a = arc(path)
  let best = 0, gap = Infinity
  for (let i = 0; i < path.length; i++) {
    const p = path[i], q = path[(i + 1) % path.length], ex = q.x - p.x, ez = q.z - p.z
    const f = ex || ez ? clamp(((s.x - p.x) * ex + (s.z - p.z) * ez) / (ex * ex + ez * ez), 0, 1) : 0
    const g = Math.hypot(s.x - (p.x + ex * f), s.z - (p.z + ez * f))
    if (g < gap) { gap = g; best = a.at[i] + f * ((i + 1 < path.length ? a.at[i + 1] : a.total) - a.at[i]) }
  }
  return best
}

// The line a drawn trail is walked along: the trail with a finger's small wobbles taken out (each point moved
// a little towards its neighbours), so a hand-drawn stroke is walked as the curve it was meant to be.
const eased = new WeakMap()
function followed(route) {
  if (route.length < 5) return route
  let line = eased.get(route)
  if (!line) {
    const n = route.length
    line = route.map((p, i) => {
      const a = route[(i - 1 + n) % n], b = route[(i + 1) % n]
      return { x: .5 * p.x + .25 * (a.x + b.x), z: .5 * p.z + .25 * (a.z + b.z) }
    })
    eased.set(route, line)
  }
  return line
}

function targetPath(s) {
  const path = s.route.length ? followed(s.route) : home
  s.mode = s.route.length ? 'trail' : 'wander'
  s.status = s.route.length ? 'Following trail' : 'Roaming'
  s.along = nearestAlong(s, path)
  s.waypoint = segmentOf(path, arc(path), s.along)
  s.approach = false
  s.lure = null
  s.sniffUntil = -1
}

export function walkAction(state, id, value) {
  const s = {...state}
  if (id === 'lure') {
    const aim = point(value)
    if (!aim) return state
    s.lure = aim; s.mode = 'lure'; s.status = 'Following light'
    s.sniffUntil = -1; s.charge = 1; s.pulses++
  } else if (id === 'route') {
    const route = tidyTrail(value)
    if (route.length < 2) return state
    s.route = route; s.waypoint = 0; s.along = 0; s.approach = true; s.laps = 0; s.trailStarted = false
    s.mode = 'trail'; s.status = 'Following trail'; s.sniffUntil = -1; s.lure = null
    s.charge = 1; s.pulses++
  } else if (id === 'clear') {
    s.route = []; s.laps = 0; s.trailStarted = false
    targetPath(s)
  } else if (id === 'pause') {
    s.paused = typeof value === 'boolean' ? value : !s.paused
  } else if (id === 'pulse') {
    s.charge = 1; s.pulses++
  } else if (Number.isFinite(value)) {
    if (id === 'pace' || id === 'zoom') s[id] = clamp(value, 0, 1)
    else if (id === 'view' || id === 'palette') s[id] = clamp(Math.round(value), 0, 2)
    else if (id === 'tilt') s.tilt = clamp(value, -1, 1)
    else if (id === 'orbit') s.orbit = turn(value)
    else return state
  } else return state
  return s
}

function step(s, dt) {
  const oldX = s.x, oldZ = s.z, oldHeading = s.heading, oldStride = s.stride
  s.time += dt
  s.charge *= Math.exp(-2.5 * dt)
  if (s.status === 'Investigating' && s.time >= s.sniffUntil) targetPath(s)

  const path = s.route.length ? followed(s.route) : home
  let aim = s.lure, bendLimit = Infinity
  if (s.mode !== 'lure') {
    const a = arc(path)
    if (s.approach) {
      // first to where the trail begins, then along it
      aim = path[0]
      if (distance(s, aim) < .3) { s.approach = false; s.along = 0; s.trailStarted = true }
    }
    if (!s.approach) {
      const was = s.along
      s.along = wrap(was + project(s, path, was), a.total)
      if (s.along < was - a.total / 2 && s.mode === 'trail') s.laps++
      s.waypoint = (segmentOf(path, a, s.along) + 1) % path.length
      // look further at a trot, nearer where the line bends hard
      const look = .3 + .45 * s.velocity
      const here = pointOn(path, s.along), mid = pointOn(path, s.along + look / 2), far = pointOn(path, s.along + look)
      const bend = Math.abs(turn(Math.atan2(far.z - mid.z, far.x - mid.x) - Math.atan2(mid.z - here.z, mid.x - here.x)))
      aim = pointOn(path, s.along + look * (1 - .65 * Math.min(1, bend / Math.PI)))
      // only as slow as the bend ahead needs: the speed at which it can still turn that sharply
      bendLimit = bend > 1e-3 ? 2.1 * (look / 2) / bend : Infinity
    }
  }
  const gap = distance(s, aim)
  const desiredHeading = gap < .045 ? oldHeading : Math.atan2(aim.z - s.z, aim.x - s.x)
  const yaw = turn(desiredHeading - oldHeading)
  // the turn itself eases in and out (a body has weight): no snap towards each new aim
  const most = 2.35 + 1.6 * Math.min(1, Math.abs(yaw))
  s.spin = ease(s.spin || 0, clamp(yaw * 6, -most, most), 16, dt)
  s.heading = turn(oldHeading + s.spin * dt)

  if (s.mode === 'lure' && s.sniffUntil < 0 && gap < .88 && Math.abs(yaw) < .22) {
    s.status = 'Investigating'; s.sniffUntil = s.time + 2.65; s.found++; s.charge = .85
  }
  const sniffing = s.status === 'Investigating'
  const reach = s.mode === 'lure' ? clamp((gap - .81) * 2.8, .10, 1) : 1
  // on a line the speed eases down before a bend too sharp to take at full pace; facing well away from where
  // it goes, it slows to turn
  const alignment = s.mode === 'lure' ? Math.max(.035, Math.cos(yaw)) : .3 + .7 * Math.max(0, Math.cos(yaw))
  const desiredSpeed = sniffing ? 0 : Math.min(cruiseSpeed(s.pace), Math.max(.35, bendLimit)) * reach * alignment
  s.velocity = ease(s.velocity, desiredSpeed, desiredSpeed < s.velocity ? 7.5 : 3.8, dt)
  s.activity = ease(s.activity, clamp(s.velocity / .35, 0, 1), 8, dt)
  s.sniff = ease(s.sniff, sniffing ? 1 : 0, 4, dt)
  const interest = s.lure ? clamp(yaw * 1.65, -1, 1) : .19 * Math.sin(.93 * s.time) + .07 * Math.cos(.46 * s.time)
  s.look = ease(s.look, interest, 5, dt)

  const moved = s.velocity * dt
  const mid = oldHeading + .5 * turn(s.heading - oldHeading)
  s.x += Math.cos(mid) * moved
  s.z += Math.sin(mid) * moved
  s.stride += moved / gaitLength(s.pace)
  // Contact time and pose are interpolated inside the step. Both fast turns
  // and slow frame deliveries therefore leave the impression under its paw.
  for (let i = 0; i < PAWS.length; i++) {
    const phase = PAWS[i].phase
    const crossing = Math.floor(oldStride - phase) + 1 + phase
    if (crossing > s.stride || s.activity < .13) continue
    const f = (crossing - oldStride) / (s.stride - oldStride)
    const stamp = printAt(oldX + f*(s.x-oldX), oldZ + f*(s.z-oldZ), oldHeading + f*turn(s.heading-oldHeading), s.activity, i, s.time - (1-f)*dt, ++s.footfalls)
    s.prints = [...s.prints, stamp]
  }
}

export function advanceWalk(state, dt) {
  if (state.paused || !Number.isFinite(dt) || dt <= 0) return state
  const s = {...state}
  // Discard tab suspension time. Small substeps keep steering and contacts
  // stable at both 30 Hz and 144 Hz, including narrow, sharply folded trails.
  const span = Math.min(.25, dt), slices = Math.max(1, Math.ceil(span * 120 - 1e-8))
  for (let i = 0; i < slices; i++) step(s, span / slices)
  if (s.prints[0]?.t < s.time - printLife) {
    s.prints = s.prints.filter(print => print.t >= s.time - printLife)
  }
  return s
}
