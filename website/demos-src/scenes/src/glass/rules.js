import { createSim } from '@ozsarman/clarityjs/sim'

export const TARGET_PROFILE = Object.freeze([0.345, 0.452, 0.515, 0.454, 0.347, 0.412, 0.544, 0.638, 0.651])
export const GLASS_COLORS = Object.freeze(['kehribar', 'turkuaz', 'yakut'])
const blank = [0.284, 0.313, 0.323, 0.315, 0.302, 0.313, 0.325, 0.324, 0.326]
const expansion = [0.012, 0.027, 0.040, 0.039, 0.035, 0.037, 0.049, 0.061, 0.064]
const bandIds = [2, 4, 7]
const partNames = ['foot', 'waist', 'rim']
const limits = [0.21, 0.85]
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const settle = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
const validColor = c => GLASS_COLORS.includes(c)
const validMode = v => v === 'free' ? 'free' : 'order'

function fresh(ctx, piece, mode = 'order', color = 'kehribar') {
  const offset = ctx.rng.range(-0.008, 0.008)
  return {
    status: 'ready', piece, mode: validMode(mode), color: validColor(color) ? color : 'kehribar',
    profile: blank.map((v, i) => v + offset * Math.sin(i / 8 * Math.PI)),
    elapsed: 0, heat: 0.77, band: 1, rotation: 0, spin: 0.51, spinBoost: 0,
    turns: 0, leanX: 0, leanZ: 0, blowing: false, reheating: false, pour: 0
  }
}

function likeness(s) {
  // Fit all nine radii. A convincing silhouette also needs an inward waist
  // between two fuller curves, which the four central samples capture.
  let square = 0
  for (let i = 0; i < TARGET_PROFILE.length; i++) square += (s.profile[i] - TARGET_PROFILE[i]) ** 2
  const bodyWaist = (s.profile[2] - s.profile[4]) - (TARGET_PROFILE[2] - TARGET_PROFILE[4])
  const lipWaist = (s.profile[7] - s.profile[4]) - (TARGET_PROFILE[7] - TARGET_PROFILE[4])
  const error = 267 * Math.sqrt(square / TARGET_PROFILE.length) + 50 * Math.abs(bodyWaist) + 36 * Math.abs(lipWaist)
  return Math.round(clamp(100 - error - 26 * Math.hypot(s.leanX, s.leanZ), 0, 100))
}

function guidance(s, score) {
  if (s.status === 'ready') return 'Blow a tulip glass for a fresh cup of tea.'
  if (s.status === 'finished') return s.mode === 'free' ? 'Your piece has cooled. Hold it to the light and look at its profile.' : 'The tea is pouring. Look at the outline of your glass.'
  if (s.reheating) return s.heat >= 0.86 ? 'The glass is soft again. Take it out of the furnace.' : 'The glass is warming. Wait for the amber glow.'
  if (s.heat < 0.34) return 'The glass has stiffened. Heat it in the furnace to keep working.'
  if (s.blowing) return 'The glass is swelling. Let your breath go when it is wide enough.'
  if (score >= 90) return 'A slim waist and a wide rim. Finish it and hold it to the light.'
  if (s.profile[7] < 0.52) return 'Keep blowing. Watch the outline as the rim opens.'
  if (s.profile[4] - TARGET_PROFILE[4] > 0.035) return 'Pick the waist and squeeze the tongs. A slim waist parts the two curves.'
  if (s.profile[7] < 0.61) return 'Pick the rim and open the tongs to widen the lip.'
  if (s.profile[2] < 0.48) return 'Pick the foot and widen the lower curve a little.'
  return 'Follow the dotted line. Give it its last shape with the tongs, or finish the glass.'
}

function advance(s, dt) {
  if (s.status === 'ready') return
  if (s.status === 'finished') {
    s.heat = settle(s.heat, 0.07, 0.92, dt)
    s.pour = Math.min(1, s.pour + dt / 3.2)
    s.rotation += dt * 0.16
    return
  }
  s.elapsed += dt
  s.spinBoost *= Math.exp(-dt * 0.47)
  s.spin = 0.51 + s.spinBoost
  s.rotation = (s.rotation + dt * s.spin) % (Math.PI * 2)
  if (s.reheating) s.heat = settle(s.heat, 1, 0.44, dt)
  else s.heat = Math.max(0.15, s.heat - dt * (s.blowing ? 0.043 : 0.013))
  // A hot gather sags towards the floor while the pipe turns. Sustained
  // rotation distributes the deformation; reheating makes it recoverable.
  const plasticity = clamp((s.heat - 0.29) / 0.54, 0, 1)
  const damping = 0.14 + Math.abs(s.spin) * 0.45 + (s.reheating ? 0.65 : 0)
  const gravity = (s.blowing ? 0.045 : 0.013) / (1 + Math.abs(s.spin))
  s.leanX = settle(s.leanX, gravity * Math.cos(s.rotation), plasticity * damping, dt)
  s.leanZ = settle(s.leanZ, gravity * Math.sin(s.rotation), plasticity * damping, dt)
  if (!s.blowing || s.reheating || s.heat < 0.27) return
  const softness = clamp((s.heat - 0.2) / 0.52, 0, 1.17)
  for (let i = 0; i < s.profile.length; i++) {
    // The closed base has more material than the rim; it inflates more slowly.
    const stretch = Math.min(1, (limits[1] - s.profile[i]) / 0.15)
    s.profile[i] = Math.min(limits[1], s.profile[i] + expansion[i] * softness * stretch * dt)
  }
}

function begin(s, ctx, mode = s.mode, color = s.color) {
  if (s.status === 'working') return false
  if (s.status === 'finished') Object.assign(s, fresh(ctx, s.piece + 1, mode, color))
  s.status = 'working'
  s.mode = validMode(mode)
  if (validColor(color)) s.color = color
  ctx.emit({ type: 'start' })
  return true
}

/** Nine radii at equally spaced heights Y=0…2.15, in world units. */
export function createGlass(seed = 1) {
  return createSim({
    seed,
    setup: ctx => fresh(ctx, 1),
    step(s, dt) {
      const n = Math.ceil(dt * 30)
      for (let i = 0; i < n; i++) advance(s, dt / n)
    },
    actions: {
      start: begin,
      retry: begin,
      blow(s, ctx, held) {
        if (s.status !== 'working') return false
        const next = Boolean(held) && !s.reheating
        if (s.blowing === next) return false
        s.blowing = next
        if (next) ctx.emit({ type: 'blow' })
        return true
      },
      heat(s, ctx, held) {
        if (s.status !== 'working') return false
        const next = Boolean(held)
        if (s.reheating === next) return false
        s.reheating = next
        if (next) { s.blowing = false; ctx.emit({ type: 'heat' }) }
        return true
      },
      selectBand(s, _ctx, value) {
        if (s.status !== 'working' || !Number.isInteger(value) || value < 0 || value > 2) return false
        s.band = value
        return true
      },
      pinch(s, ctx, amount = 1) {
        if (s.status !== 'working' || s.reheating || s.heat < 0.30 || !Number.isFinite(amount) || !amount) return false
        const center = bandIds[s.band], width = s.band === 1 ? 0.88 : 1.20
        const strength = 0.050 * clamp(amount, -1, 1) * clamp((s.heat - 0.16) / 0.48, 0.25, 1)
        for (let i = 0; i < s.profile.length; i++) {
          const falloff = Math.exp(-0.5 * ((i - center) / width) ** 2)
          s.profile[i] = clamp(s.profile[i] - strength * falloff, ...limits)
        }
        ctx.emit({ type: 'pinch', band: s.band, amount: Math.sign(amount) })
        return true
      },
      turn(s, ctx, direction = 1) {
        if (s.status !== 'working' || !Number.isFinite(direction) || !direction) return false
        s.spinBoost = clamp(s.spinBoost + Math.sign(direction) * 1.35, -3.0, 3.0)
        s.spin = 0.51 + s.spinBoost
        s.turns++
        ctx.emit({ type: 'turn' })
        return true
      },
      setColor(s, _ctx, color) {
        if (s.status === 'finished' || !validColor(color)) return false
        s.color = color
        return true
      },
      finish(s, ctx) {
        if (s.status !== 'working') return false
        s.status = 'finished'
        s.blowing = false
        s.reheating = false
        s.pour = 0
        ctx.emit({ type: 'finished', score: likeness(s) })
        return true
      }
    },
    report(s) {
      const score = likeness(s)
      return {
        status: s.status, piece: s.piece, mode: s.mode, color: s.color, band: s.band,
        bandName: partNames[s.band], profile: s.profile.slice(), targetProfile: [...TARGET_PROFILE],
        heat: s.heat, spin: s.spin, rotation: s.rotation, leanX: s.leanX, leanZ: s.leanZ, elapsed: s.elapsed,
        blowing: s.blowing, reheating: s.reheating, pour: s.pour, turns: s.turns,
        score, hint: guidance(s, score)
      }
    }
  })
}
