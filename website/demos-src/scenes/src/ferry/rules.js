import { createSim } from '@ozsarman/clarityjs/sim'

export const BERTH = Object.freeze({ x: 0, z: -7.35, edgeZ: -9, heading: 0 })
const cruise = [-0.46, -0.22, 0, 0.315, 0.88]
const DEG = 180 / Math.PI
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

function sailingConditions(rng, trip) {
  const wind = rng.range(-0.036, 0.036)
  return {
    trip, status: 'ready', elapsed: 0, x: -14, z: 0,
    heading: -0.50, speed: 0, gear: 0, rudder: 0, yaw: 0,
    wind, gustPhase: rng.range(0, 6.28), driftX: rng.range(-0.018, 0.018),
    windKn: Math.round(4 + Math.abs(wind) * 180),
    windFrom: wind > 0 ? 'NORTHERLY' : 'SOUTHWESTERLY',
    lastHorn: -10, score: 0, reason: '', mooringProgress: 0
  }
}

function checkBerth(s) {
  const dx = s.x - BERTH.x
  const dz = s.z - BERTH.z
  const angle = Math.abs(s.heading) * DEG
  return {
    range: Math.hypot(dx, dz), alignmentDeg: angle,
    canMoor: s.status === 'sailing' && Math.abs(dx) < 2.35 && Math.abs(dz) < 1.65
      && angle < 22 && Math.abs(s.speed) <= 0.29
  }
}

function pilotMessage(s, b) {
  if (s.status === 'ready') return 'Close in on the Karaköy quay, slow down and throw the line.'
  if (s.status === 'failed' || s.status === 'docked') return s.reason
  if (b.canMoor) return 'The pier is in reach. Throw the line.'
  if (s.x > 2.2) return 'You have passed the mooring point. Go astern to come back.'
  // Neutral coasts about speed / drag metres. Allow for that distance before
  // the berth, keeping the instruction alongside the hull rather than offshore.
  const coast = Math.abs(s.speed) / 0.31
  if (Math.abs(s.x) < 1.7 + coast && Math.abs(s.z - BERTH.z) < 1.8 && Math.abs(s.speed) > 0.29) {
    return 'Stop the engine. Let the ferry glide.'
  }
  if (b.range < 5.5 && b.alignmentDeg >= 22) return s.heading < 0
    ? 'Bring her bow to starboard. Lie parallel to the quay.' : 'Bring her bow to port. Lie parallel to the quay.'
  if (s.z > -4.6 && s.heading > -0.20) return 'Rudder to port. Close in on the yellow pier lights.'
  if (Math.abs(s.speed) < 0.09) return 'Slow ahead. Aim between the yellow lights.'
  return 'Close in between the yellow lights. In the last metres, turn parallel to the quay.'
}

function finish(s, ctx, reason) {
  s.status = 'failed'
  s.gear = 0
  s.speed = 0
  s.yaw = 0
  s.rudder = 0
  s.reason = reason
  ctx.emit({ type: 'failed', reason })
}

function integrate(s, dt, ctx) {
  if (s.status === 'docked') {
    s.mooringProgress = Math.min(1, s.mooringProgress + dt / 6)
    const pull = 1 - Math.exp(-dt * 1.1)
    s.heading *= 1 - pull
    s.z += (BERTH.z - s.z) * pull
    s.x += (BERTH.x - s.x) * pull * 0.65
    return
  }
  if (s.status !== 'sailing') return
  s.elapsed += dt
  const target = cruise[s.gear + 2]
  const inertia = s.gear === 0 ? 0.31 : 0.40
  s.speed += (target - s.speed) * (1 - Math.exp(-dt * inertia))
  // Propeller wash leaves steerage at slow speeds. The rudder reverses with sternway.
  const bite = 0.05 + Math.min(0.14, Math.abs(s.speed) * 0.28)
  const turn = s.rudder * bite * (s.speed < -0.045 ? -1 : 1)
  s.yaw += (turn - s.yaw) * (1 - Math.exp(-dt * 1.9))
  s.heading = Math.atan2(Math.sin(s.heading + dt * s.yaw), Math.cos(s.heading + dt * s.yaw))
  const drift = s.wind + Math.sin(s.elapsed * 0.17 + s.gustPhase) * 0.009
  s.x += (Math.cos(s.heading) * s.speed + s.driftX) * dt
  s.z += (Math.sin(s.heading) * s.speed + drift) * dt

  // Contact with the quay uses an elliptical waterline, so an angled bow makes contact first.
  const reach = Math.hypot(5.5 * Math.sin(s.heading), 1.4 * Math.cos(s.heading))
  if (Math.abs(s.x) < 28 && s.z - reach <= BERTH.edgeZ) {
    const impact = Math.abs(s.speed * Math.sin(s.heading) + drift) + Math.abs(s.yaw) * reach
    if (impact > 0.34 || (Math.abs(s.heading) > 0.32 && Math.abs(s.speed) > 0.65)) {
      finish(s, ctx, 'You hit the fenders hard. In the last metres, slow down and turn parallel to the quay.')
      return
    }
    s.z = BERTH.edgeZ + reach
    s.speed *= Math.exp(-dt * 0.22)
  }
  if (s.x > 19 || s.x < -33 || s.z > 20 || s.z < -10 || s.elapsed > 220) {
    finish(s, ctx, 'The berthing window has closed. Next crossing, follow the yellow pier lights.')
  }
}

function castOff(s, ctx) {
  if (s.status === 'sailing') return false
  if (s.status !== 'ready') Object.assign(s, sailingConditions(ctx.rng, s.trip + 1))
  s.status = 'sailing'
  s.gear = 1
  s.speed = 0.10
  ctx.emit({ type: 'start', gear: 1 })
  return true
}

/** x and z are metres, heading is radians from +X towards +Z, speed is signed m/s. */
export function createVoyage(seed = 1) {
  return createSim({
    seed,
    setup: ({ rng }) => sailingConditions(rng, 1),
    step(s, dt, ctx) {
      // Keep a large clock step from tunnelling through the hull contact test.
      const pieces = Math.ceil(dt * 30)
      for (let i = 0; i < pieces; i++) integrate(s, dt / pieces, ctx)
    },
    actions: {
      start: castOff,
      retry: castOff,
      telegraph(s, ctx, value) {
        if (s.status !== 'sailing' || !Number.isFinite(value)) return false
        const level = clamp(Math.round(value), -2, 2)
        if (level === s.gear) return false
        s.gear = level
        ctx.emit({ type: 'telegraph', gear: level })
        return true
      },
      steer(s, _ctx, value) {
        if (s.status !== 'sailing' || !Number.isFinite(value)) return false
        s.rudder = clamp(value, -1, 1)
        return true
      },
      horn(s, ctx) {
        if (s.status === 'failed' || ctx.t - s.lastHorn < 2.4) return false
        s.lastHorn = ctx.t
        ctx.emit({ type: 'horn' })
        return true
      },
      moor(s, ctx) {
        if (s.status !== 'sailing') return false
        const berth = checkBerth(s)
        if (!berth.canMoor) {
          ctx.emit({ type: 'out-of-reach', reason: pilotMessage(s, berth) })
          return false
        }
        s.status = 'docked'
        s.score = Math.round(clamp(100 - Math.hypot(s.x, s.z - BERTH.z) * 4
          - berth.alignmentDeg * 0.35 - Math.abs(s.speed) * 17, 0, 100))
        s.gear = 0
        s.speed = 0
        s.rudder = 0
        s.yaw = 0
        s.reason = 'The line is ashore. The passengers are in Karaköy.'
        ctx.emit({ type: 'docked', score: s.score })
        return true
      }
    },
    report(s) {
      const berth = checkBerth(s)
      return {
        status: s.status, trip: s.trip, x: s.x, z: s.z, heading: s.heading,
        gear: s.gear, rudder: s.rudder, speed: s.speed, speedKn: Math.abs(s.speed) * 1.94384,
        windKn: s.windKn, windFrom: s.windFrom, elapsed: s.elapsed, ...berth,
        hint: pilotMessage(s, berth), reason: s.reason, score: s.score, mooringProgress: s.mooringProgress
      }
    }
  })
}

/** Helmsman for repeatable playtests; uses the same public controls as the player. */
export function advise(r) {
  if (r.status === 'ready') return [{ act: 'start', args: [] }]
  if (r.status !== 'sailing') return []
  if (r.canMoor) return [{ act: 'moor', args: [] }]
  const guide = x => BERTH.z * (1 - Math.pow(1 - clamp((x + 14) / 14, 0, 1), 1.65))
  const lookAhead = 2.5
  const desired = Math.atan2(guide(r.x + lookAhead) - r.z, lookAhead)
  const rudder = clamp((desired - r.heading) * 4.3, -1, 1)
  const gear = r.x < -1.5 ? 1 : 0
  const moves = []
  if (gear !== r.gear) moves.push({ act: 'telegraph', args: [gear] })
  if (Math.abs(r.rudder - rudder) > 0.008) moves.push({ act: 'steer', args: [rudder] })
  return moves
}
