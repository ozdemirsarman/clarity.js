// The Sea Bath: the rules, in plain JavaScript (no GPU). What the diver is doing, where the
// swimmers are, the time of day, the wind, and every splash the water has to answer.

export const POOL = 1.7, DECK = 2.8, DECK_Y = .9, HALF = 4.6
export const board = {base: [.55, 1.02, 2.55], tip: [.55, 1.08, 1.25]}
export const ladders = [[-POOL + .08, 0, -.35], [POOL - .08, 0, .55]]
export const skies = [{id: 'morning', label: 'Morning'}, {id: 'noon', label: 'Noon'}, {id: 'sunset', label: 'Sunset'}, {id: 'night', label: 'Night'}]
export const styles = [{id: 'swallow', label: 'Swallow'}, {id: 'pike', label: 'Pike'}, {id: 'bomb', label: 'Bomb'}]
export const views = [{id: 'bath', label: 'Bath'}, {id: 'board', label: 'Board'}, {id: 'below', label: 'Below'}, {id: 'above', label: 'Above'}]
const SUN = {morning: .28, noon: 1, sunset: .12, night: -.6}
const ENTRY = {swallow: {r: .22, h: -.05}, pike: {r: .2, h: -.06}, bomb: {r: .48, h: -.16}}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (a, b, dt, k) => b + (a - b) * Math.exp(-dt * k)

/** Where swimmer i is at time t: a slow loop inside the pool, the head just out of the water. */
export function swimmer(i, t) {
  const loops = [[.95, .7, .21, 0], [.55, 1.05, -.17, 2.1], [1.05, .45, .13, 4.2]]
  const [rx, rz, w, p] = loops[i], a = t * w + p
  const x = Math.cos(a) * rx - .15 * i, z = Math.sin(a) * rz + .1
  const heading = Math.atan2(Math.cos(a) * rz * w, -Math.sin(a) * rx * w)
  return {x, z, heading, stroke: t * (1.6 + .2 * i) + i}
}
export function openBath(dives = 0, soft = false) {
  return {time: 0, sky: 'noon', sun: SUN.noon, lamps: 0, wind: 0, breeze: false, view: 'bath', orbit: 0, zoom: .5, paused: false, soft: !!soft,
    style: 'swallow', diver: {phase: 'ready', t: 0, x: board.base[0], y: board.base[1], z: board.base[2] + .2, turn: 0, tilt: 0}, dives: Number.isInteger(dives) && dives >= 0 ? dives : 0,
    splashes: [], seq: 0, rings: 0}
}
function splash(s, x, z, r, h, kind) {
  const seq = s.seq + 1
  return {...s, seq, splashes: [...s.splashes.slice(-11), {id: seq, x, z, r, h, kind, at: s.time}]}
}
/** Can (x, z) be touched: open water inside the block, not under the deck. */
export function openWater(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > HALF - .1 || Math.abs(z) > HALF - .1) return false
  const deck = Math.max(Math.abs(x), Math.abs(z)) > POOL && Math.max(Math.abs(x), Math.abs(z)) < DECK
  const rocks = Math.hypot(x + 4.8, z + 4.8) < 1.7
  return !deck && !rocks
}
export function command(s, id, v) {
  switch (id) {
  case 'sky': return SUN[v] !== undefined && v !== s.sky ? {...s, sky: v} : s
  case 'breeze': return {...s, breeze: v === undefined ? !s.breeze : !!v}
  case 'style': return styles.some((d) => d.id === v) && s.diver.phase === 'ready' ? {...s, style: v} : s
  case 'dive': return s.diver.phase === 'ready' && !s.paused ? {...s, diver: {...s.diver, phase: 'run', t: 0}} : s
  case 'touch': return v && openWater(v.x, v.z) && !s.paused ? {...splash(s, v.x, v.z, .3, -.045, 'touch'), rings: s.rings + 1} : s
  case 'view': return views.some((d) => d.id === v) ? {...s, view: v, orbit: 0} : s
  case 'orbit': return Number.isFinite(v) ? {...s, orbit: clamp(v, -3.2, 3.2)} : s
  case 'zoom': return Number.isFinite(v) ? {...s, zoom: clamp(v)} : s
  case 'pause': return {...s, paused: !s.paused}
  default: return s
  }
}
const along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
/** The diver's day: run out along the board, fly, enter the water, swim to the ladder, climb out, walk back. */
function dive(s, dt) {
  const d = {...s.diver, t: s.diver.t + dt}
  let n = s
  const entry = [board.tip[0], 0, board.tip[2] - (s.style === 'bomb' ? .75 : 1.05)]
  switch (d.phase) {
  case 'ready': d.t = 0; Object.assign(d, {x: board.base[0], y: board.base[1], z: board.base[2] + .2, turn: 0, tilt: 0}); break
  case 'run': {
    const k = clamp(d.t / 1.1), p = along([board.base[0], board.base[1], board.base[2] + .2], board.tip, k)
    Object.assign(d, {x: p[0], y: p[1] + .05 * Math.abs(Math.sin(k * 9)), z: p[2], turn: 0, tilt: 0})
    if (k >= 1) { d.phase = 'air'; d.t = 0 }
    break
  }
  case 'air': {
    const T = s.style === 'bomb' ? .78 : .92, k = clamp(d.t / T), y0 = board.tip[1] + .1
    const up = s.style === 'bomb' ? .55 : .8
    d.x = board.tip[0]; d.z = board.tip[2] + (entry[2] - board.tip[2]) * k
    d.y = y0 + up * 4 * k * (1 - k) - (y0 + .9) * k * k          // the feet; the body's middle meets the water at the end
    d.tilt = s.style === 'swallow' ? Math.PI * .95 * k * k : s.style === 'pike' ? Math.PI * k : 0
    d.turn = s.style === 'bomb' ? 1 : 0
    if (k >= 1) {
      const e = ENTRY[s.style]
      n = splash(n, entry[0], entry[2], e.r, e.h, s.style)
      d.phase = 'under'; d.t = 0
    }
    break
  }
  case 'under': {
    const k = clamp(d.t / 1.3)
    d.x = entry[0]; d.z = entry[2]; d.y = -1.25 * Math.sin(k * Math.PI) - .1; d.tilt = Math.PI * (1 - k * .5); d.turn = 0   // the middle, under water
    if (k >= 1) { d.phase = 'swim'; d.t = 0 }
    break
  }
  case 'swim': {
    const k = clamp(d.t / 4.2), to = ladders[1]
    d.x = entry[0] + (to[0] - .25 - entry[0]) * k; d.z = entry[2] + (to[2] - entry[2]) * k; d.y = -.12; d.tilt = Math.PI / 2
    if (k >= 1) { d.phase = 'climb'; d.t = 0 }
    break
  }
  case 'climb': {
    const k = clamp(d.t / 1.6), to = ladders[1]
    d.x = to[0] - .22; d.z = to[2]; d.y = -.5 + (DECK_Y + .5) * k; d.tilt = 0
    if (k >= 1) { d.phase = 'back'; d.t = 0 }
    break
  }
  case 'back': {
    const k = clamp(d.t / 2.4), from = [ladders[1][0] + .4, DECK_Y, ladders[1][2]], to = [board.base[0], board.base[1], board.base[2] + .2]
    const corner = [from[0], DECK_Y, to[2]], p = k < .5 ? along(from, corner, k * 2) : along(corner, to, k * 2 - 1)
    Object.assign(d, {x: p[0], y: p[1], z: p[2], tilt: 0})
    if (k >= 1) { d.phase = 'ready'; d.t = 0; n = {...n, dives: n.dives + 1} }
    break
  }
  }
  return {...n, diver: d}
}
export function advance(s, delta) {
  if (!Number.isFinite(delta) || delta <= 0 || s.paused) return s
  const dt = Math.min(delta, .1), time = s.time + dt
  let n = {...s, time, sun: ease(s.sun, SUN[s.sky], dt, s.soft ? 9 : 1.4), wind: ease(s.wind, s.breeze ? 1 : 0, dt, .8)}
  n.lamps = ease(s.lamps, n.sun < .05 ? 1 : 0, dt, 1.6)
  n = dive(n, dt)
  return n
}
export function bestDives(value) { return Number.isInteger(value) && value >= 0 && value < 1e6 ? value : 0 }
