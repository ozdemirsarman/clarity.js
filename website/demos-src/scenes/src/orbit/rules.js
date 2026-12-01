import { createSim } from '@ozsarman/clarityjs/sim'

const planet = (x, y, radius, mass, kind, color) => ({ x, y, radius, mass, kind, color })
const target = (x, y, dx, dy, rate, phase, radius) => ({ x, y, dx, dy, rate, phase, radius })

export const LEVELS = [
  {
    name: 'Ring Route', source: { x: -7.1, y: -1.45 },
    planets: [planet(-0.28, -0.61, 1.64, 4.0, 'ringed', '#dca876')],
    target: target(6.6, 0.94, 0.26, 0.42, 0.67, 0.48, 0.73),
    angle: 26, power: 0.55, arrivalSpeed: 2.85,
    brief: 'Pass over the ringed giant. Aim for the lit mouth of the receiver.'
  },
  {
    name: 'Blue Slingshot', source: { x: -7.22, y: 1.72 },
    planets: [planet(-1.2, 0.98, 1.48, 5.3, 'ice', '#66b6d2'), planet(3.95, 2.75, 0.48, 0.6, 'moon', '#bcbac6')],
    target: target(6.70, -1.25, 0.28, 0.50, 0.74, 1.16, 0.67),
    angle: -26, power: 0.50, arrivalSpeed: 2.84,
    brief: 'Go round under the blue world. Its pull bends the capsule upwards.'
  },
  {
    name: 'Twin Current', source: { x: -7.05, y: -0.50 },
    planets: [planet(-2.0, 1.48, 1.09, 3.8, 'rock', '#b99882'), planet(1.52, -1.41, 1.16, 4.2, 'ocean', '#5e9ca8')],
    target: target(6.65, 1.00, 0.29, 0.52, 0.87, -0.25, 0.62),
    angle: 6, power: 0.56, arrivalSpeed: 2.78,
    brief: 'Pass between the two pulls. The first world lifts you, the second bends your course.'
  },
  {
    name: 'Ember Pass', source: { x: -7.25, y: -1.75 },
    planets: [planet(0.06, 0.15, 1.69, 5.6, 'lava', '#df7052'), planet(3.15, 2.64, 0.57, 0.96, 'moon', '#9c8393')],
    target: target(6.72, -1.58, 0.38, 0.57, 0.83, -1.9, 0.58),
    angle: -12, power: 0.57, arrivalSpeed: 2.45,
    brief: 'Skirt the lower edge of the red giant. If you come at the receiver too fast, save your last burn.'
  },
  {
    name: 'Night Express', source: { x: -7.35, y: -0.65 },
    planets: [planet(-2.92, 2.30, 1.06, 3.60, 'ice', '#869bc9'), planet(0.24, -1.66, 1.33, 4.8, 'ringed', '#c99362'), planet(3.59, 2.08, 0.77, 2.2, 'rock', '#aa8b9d')],
    target: target(6.79, 0.48, 0.42, 0.67, 0.94, 1.76, 0.55),
    angle: 6, power: 0.60, arrivalSpeed: 2.48,
    brief: 'Find the mail route between three bodies. Keep one burn for the last straight.'
  }
]

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const rad = Math.PI / 180
const FLIGHT_LIMIT = 15
const STEP = 1 / 60
const SAMPLE_PERIOD = 0.10

function receiverAt(level, t) {
  const g = level.target, a = g.phase + g.rate * t
  return { x: g.x + g.dx * Math.cos(a), y: g.y + g.dy * Math.sin(a),
    vx: -g.dx * g.rate * Math.sin(a), vy: g.dy * g.rate * Math.cos(a), radius: g.radius }
}

function acceleration(level, x, y) {
  let ax = 0, ay = 0
  for (const p of level.planets) {
    const rx = p.x - x, ry = p.y - y
    const r2 = rx * rx + ry * ry + 0.16
    const f = p.mass / (r2 * Math.sqrt(r2))
    ax += rx * f
    ay += ry * f
  }
  return [ax, ay]
}

function velocity(angle, power) {
  const speed = 1.30 + 2.02 * power
  return { vx: speed * Math.cos(angle * rad), vy: speed * Math.sin(angle * rad) }
}

// Velocity Verlet keeps the high-curvature parts of a flyby stable. The preview
// and the actual capsule use this same integrator and softened gravity field.
function fly(body, level, dt) {
  const [ax, ay] = acceleration(level, body.x, body.y)
  body.x += body.vx * dt + ax * dt * dt / 2
  body.y += body.vy * dt + ay * dt * dt / 2
  const [bx, by] = acceleration(level, body.x, body.y)
  body.vx += (ax + bx) * dt / 2
  body.vy += (ay + by) * dt / 2
}

function outside(p) {
  return p.x < -9.9 || p.x > 9.8 || p.y < -5.65 || p.y > 5.65
}
function solid(p, level) {
  return level.planets.some(a => Math.hypot(p.x - a.x, p.y - a.y) < a.radius + 0.12)
}

/** Predict free flight in world coordinates. Pass a report or a LEVELS entry. */
export function previewPath(report, angle = report.angle, power = report.power) {
  const level = report.source ? report : LEVELS[report.levelIndex ?? 0]
  const p = { ...level.source, ...velocity(angle, power) }
  const points = [{ ...level.source }]
  for (let i = 1; i <= FLIGHT_LIMIT * 60; i++) {
    fly(p, level, STEP)
    const end = solid(p, level) || outside(p)
    if (i % 9 === 0 || end) points.push({ x: p.x, y: p.y })
    if (end) break
  }
  return points
}

function assignLevel(s, index, status = 'aiming') {
  const level = LEVELS[index]
  Object.assign(s, {
    status, levelIndex: index, elapsed: 0, orbitalTime: 0, x: level.source.x, y: level.source.y,
    vx: 0, vy: 0, angle: level.angle, power: level.power, usedBurn: false, burnTime: -10,
    reason: '', score: 0, path: [], nextSample: SAMPLE_PERIOD, closePass: false
  })
}
function remember(s) {
  if (s.path.length > 1) s.histories[s.levelIndex] = s.path.map(p => ({ ...p }))
}
function stop(s, ctx, kind, reason) {
  s.status = kind
  s.reason = reason
  s.path.push({ x: s.x, y: s.y })
  remember(s)
  ctx.emit({ type: kind, score: s.score, levelIndex: s.levelIndex })
}

function advance(s, dt, ctx) {
  if (s.status === 'ready' || s.status === 'aiming') {
    // A pilot can wait for a different approach window before releasing.
    s.orbitalTime += dt
    return
  }
  if (s.status !== 'flying') return
  const level = LEVELS[s.levelIndex]
  s.elapsed += dt
  s.orbitalTime += dt
  fly(s, level, dt)
  if (s.elapsed + 1e-8 >= s.nextSample) {
    s.path.push({ x: s.x, y: s.y })
    s.nextSample += SAMPLE_PERIOD
  }
  if (solid(s, level)) {
    stop(s, ctx, 'failed', 'The capsule touched the surface. Follow its line and open your launch angle.')
    return
  }
  const r = receiverAt(level, s.orbitalTime)
  const gap = Math.hypot(s.x - r.x, s.y - r.y)
  const arrival = Math.hypot(s.vx - r.vx, s.vy - r.vy)
  if (gap <= r.radius) {
    if (arrival <= level.arrivalSpeed) {
      // Contact begins at the lip. Score the projected miss distance through its
      // centre rather than rewarding a lucky fractional step across the lip.
      const miss = Math.abs((s.x - r.x) * (s.vy - r.vy) - (s.y - r.y) * (s.vx - r.vx)) / Math.max(0.01, arrival)
      const grade = 100 - 16 * miss / r.radius - 7 * (arrival / level.arrivalSpeed) ** 2 + (s.usedBurn ? 0 : 3)
      s.score = Math.round(clamp(grade, 0, 100))
      s.bestScores[s.levelIndex] = Math.max(s.bestScores[s.levelIndex], s.score)
      stop(s, ctx, 'delivered', 'The magnetic ring caught the capsule. Delivered.')
      return
    }
    s.closePass = true
  }
  if (outside(s) || s.elapsed >= FLIGHT_LIMIT) {
    const why = s.closePass ? 'You came into the receiver too fast. Use less power, or use your last burn close to it.'
      : s.elapsed >= FLIGHT_LIMIT ? 'The delivery window has closed. Use the old line and try a new course.'
      : 'The capsule left the mail route. The last line stays in sight for your next aim.'
    stop(s, ctx, 'failed', why)
  }
}

function aim(s, _ctx, angle, power = s.power) {
  if (s.status !== 'aiming' || !Number.isFinite(angle) || !Number.isFinite(power)) return false
  s.angle = clamp(angle, -72, 72)
  s.power = clamp(power, 0, 1)
  return true
}

export function createOrbit(seed = 1) {
  return createSim({
    seed,
    setup: () => {
      const s = { attempts: LEVELS.map(() => 0), histories: LEVELS.map(() => []), bestScores: LEVELS.map(() => 0) }
      assignLevel(s, 0, 'ready')
      return s
    },
    step(s, dt, ctx) {
      const parts = Math.ceil(dt / STEP)
      for (let i = 0; i < parts; i++) advance(s, dt / parts, ctx)
    },
    actions: {
      start(s, ctx) {
        if (s.status === 'complete') {
          s.histories = LEVELS.map(() => [])
          s.attempts = LEVELS.map(() => 0)
          s.bestScores = LEVELS.map(() => 0)
          assignLevel(s, 0)
        } else if (s.status === 'ready') assignLevel(s, s.levelIndex)
        else return false
        ctx.emit({ type: 'start' })
        return true
      },
      aim,
      launch(s, ctx) {
        if (s.status !== 'aiming') return false
        Object.assign(s, velocity(s.angle, s.power))
        s.status = 'flying'
        s.attempts[s.levelIndex]++
        s.path = [{ x: s.x, y: s.y }]
        ctx.emit({ type: 'launch' })
        return true
      },
      burn(s, ctx) {
        if (s.status !== 'flying' || s.usedBurn) return false
        const level = LEVELS[s.levelIndex]
        const current = receiverAt(level, s.orbitalTime)
        const range = Math.hypot(current.x - s.x, current.y - s.y)
        const eta = clamp(range / Math.max(1.4, Math.hypot(s.vx, s.vy)), 0.62, 3.2)
        const goal = receiverAt(level, s.orbitalTime + eta)
        const [gx, gy] = acceleration(level, s.x, s.y)
        const brake = clamp((2.1 - range) / 1.7, 0, 0.72)
        const desiredVx = (1 - brake) * ((goal.x - s.x) / eta - 0.5 * gx * eta) + brake * goal.vx
        const desiredVy = (1 - brake) * ((goal.y - s.y) / eta - 0.5 * gy * eta) + brake * goal.vy
        const dx = desiredVx - s.vx, dy = desiredVy - s.vy
        const factor = Math.min(1, 1.02 / Math.max(1e-12, Math.hypot(dx, dy)))
        s.vx += dx * factor
        s.vy += dy * factor
        s.usedBurn = true
        s.burnTime = s.elapsed
        ctx.emit({ type: 'burn' })
        return true
      },
      retry(s, ctx) {
        if (s.status === 'ready' || s.status === 'complete') return false
        remember(s)
        const lastAngle = s.angle, lastPower = s.power
        assignLevel(s, s.levelIndex)
        s.angle = lastAngle
        s.power = lastPower
        ctx.emit({ type: 'retry' })
        return true
      },
      next(s, ctx) {
        if (s.status !== 'delivered') return false
        const unfinished = s.bestScores.findIndex(v => v === 0)
        if (unfinished < 0) { s.status = 'complete'; s.reason = 'All five deliveries arrived. The mail route is complete.' }
        else assignLevel(s, s.levelIndex + 1 < LEVELS.length ? s.levelIndex + 1 : unfinished)
        ctx.emit({ type: s.status === 'complete' ? 'complete' : 'next' })
        return true
      },
      selectLevel(s, ctx, i) {
        if (!Number.isInteger(i) || i < 0 || i >= LEVELS.length) return false
        remember(s)
        assignLevel(s, i)
        ctx.emit({ type: 'next' })
        return true
      }
    },
    report(s) {
      const l = LEVELS[s.levelIndex], t = receiverAt(l, s.orbitalTime)
      return {
        levelIndex: s.levelIndex, levelName: l.name, status: s.status, launchPoint: { ...l.source },
        planets: l.planets.map(p => ({ ...p })), target: t, angle: s.angle, power: s.power, elapsed: s.elapsed,
        x: s.x, y: s.y, vx: s.vx, vy: s.vy, usedBurn: s.usedBurn, burnTime: s.burnTime,
        score: s.score, launches: s.attempts[s.levelIndex], totalScore: s.bestScores.reduce((a,b) => a + b, 0),
        completed: s.bestScores.filter(v => v > 0).length, range: Math.hypot(s.x - t.x, s.y - t.y),
        hint: s.reason || (s.status === 'flying' ? s.usedBurn ? 'Burn used. The capsule glides on gravity.' : 'You have one correction burn. Use it as the receiver comes close.' : l.brief),
        reason: s.reason, path: s.path.map(p => ({ ...p })), lastPath: s.histories[s.levelIndex].map(p => ({ ...p }))
      }
    }
  })
}
