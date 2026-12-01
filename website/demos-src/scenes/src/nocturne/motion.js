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
    waypoint: 1, sniffUntil: -1, sniff: 0,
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

function nearestIndex(s, path) {
  let best = 0
  for (let i = 1; i < path.length; i++) {
    if (distance(s, path[i]) < distance(s, path[best])) best = i
  }
  return best
}

function targetPath(s) {
  const path = s.route.length ? s.route : home
  s.mode = s.route.length ? 'trail' : 'wander'
  s.status = s.route.length ? 'Following trail' : 'Roaming'
  s.waypoint = nearestIndex(s, path)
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
    s.route = route; s.waypoint = 0; s.laps = 0; s.trailStarted = false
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

  const path = s.route.length ? s.route : home
  if (s.mode !== 'lure') {
    const next = (s.waypoint + 1) % path.length
    const tolerance = Math.min(.22, .29 * distance(path[s.waypoint], path[next]))
    if (distance(s, path[s.waypoint]) < tolerance) {
      if (s.mode === 'trail' && s.waypoint === 0) {
        if (s.trailStarted) s.laps++
        s.trailStarted = true
      }
      s.waypoint = next
    }
  }
  const aim = s.lure || path[s.waypoint]
  const gap = distance(s, aim)
  const desiredHeading = gap < .045 ? oldHeading : Math.atan2(aim.z - s.z, aim.x - s.x)
  const yaw = turn(desiredHeading - oldHeading)
  const maxTurn = dt * (2.35 + 1.6 * Math.min(1, Math.abs(yaw)))
  s.heading = turn(oldHeading + clamp(yaw, -maxTurn, maxTurn))

  if (s.mode === 'lure' && s.sniffUntil < 0 && gap < .88 && Math.abs(yaw) < .22) {
    s.status = 'Investigating'; s.sniffUntil = s.time + 2.65; s.found++; s.charge = .85
  }
  const sniffing = s.status === 'Investigating'
  const reach = s.mode === 'lure' ? clamp((gap - .81) * 2.8, .10, 1) : 1
  const alignment = Math.max(.035, Math.cos(yaw))
  const desiredSpeed = sniffing ? 0 : cruiseSpeed(s.pace) * reach * alignment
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
