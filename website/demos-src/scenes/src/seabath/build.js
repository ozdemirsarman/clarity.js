// The Sea Bath: what it is made of. A block cut out of the sea (sand, rock, the earth below), a
// wooden bathing house on piles round a square of sea, the life under it, a rowboat and figures.
import {Batch, TAU, tube, profile, pebble, box} from '../seedpost/craftSolid.js'
import {K, bed} from './shade.js'
import {POOL, DECK, DECK_Y, HALF, board, ladders} from './bath.js'

const C = {
  sand: [.78, .69, .52], rock: [.5, .47, .43], wetRock: [.32, .33, .3], wood: [.6, .45, .31], grey: [.55, .52, .47], dark: [.24, .2, .17],
  white: [.9, .89, .84], blue: [.27, .48, .64], roof: [.5, .58, .62], lead: [.45, .5, .53], gilt: [.85, .66, .3], rope: [.72, .62, .45],
  grass: [.27, .45, .22], urchin: [.2, .1, .2], star: [.9, .45, .25], mussel: [.1, .14, .22], iron: [.25, .27, .3], red: [.72, .22, .2],
}
let seed = 7
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
/** Mark what was just built: spec.z (and spec.w) of every vertex from `from` on. */
function tag(b, from, z, w) { for (let i = from; i < b.pos.length / 3; i++) { if (z !== undefined) b.p[i * 4 + 2] = z; if (w !== undefined) b.p[i * 4 + 3] = w } }
const quad = (b, a, c, d, e, col, k, n) => b.face([a, c, d, e], col, k, 1, null, n)

function ground(b) {
  const N = 72, at = (i, j) => { const x = -HALF + 2 * HALF * i / N, z = -HALF + 2 * HALF * j / N; return [x, Math.min(.78, bed(x, z)), z] }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], y = (p[0][1] + p[2][1]) / 2
    const col = y > -.15 ? C.rock : y > -.9 ? C.wetRock.map((v, k) => v * .5 + C.sand[k] * .5) : C.sand
    b.face([p[0], p[3], p[2], p[1]], col, y > -.15 ? K.rock : K.sand, 1)
  }
  // the cut: four faces of earth from the bed down, and the underside
  const BOT = -3.7, S = 48
  for (const [axis, sign] of [[0, -1], [0, 1], [2, -1], [2, 1]]) {
    for (let i = 0; i < S; i++) {
      const u0 = -HALF + 2 * HALF * i / S, u1 = -HALF + 2 * HALF * (i + 1) / S
      const P = (u, y) => axis === 0 ? [sign * HALF, y, u] : [u, y, sign * HALF]
      const top = (u) => { const p = P(u, 0); return Math.min(.78, bed(p[0], p[2])) }
      const n = axis === 0 ? [sign, 0, 0] : [0, 0, sign]
      quad(b, P(u0, BOT), P(u1, BOT), P(u1, top(u1)), P(u0, top(u0)), C.sand, K.strata, n)
    }
  }
  quad(b, [-HALF, BOT, -HALF], [HALF, BOT, -HALF], [HALF, BOT, HALF], [-HALF, BOT, HALF], C.dark, K.strata, [0, -1, 0])
  // the rocks of the shore, and a few stones under the water
  for (let k = 0; k < 26; k++) {
    const a = rnd() * TAU, r = rnd() * 1.5, x = -4.8 + Math.cos(a) * r + .4, z = -4.8 + Math.sin(a) * r + .4
    if (Math.abs(x) > HALF - .15 || Math.abs(z) > HALF - .15) continue
    const s = .18 + rnd() * .35
    pebble(b, [x, bed(x, z) + s * .25, z], [s, s * .6, s * .9], bed(x, z) > -.1 ? C.rock : C.wetRock, K.rock, rnd() * 3)
  }
  for (let k = 0; k < 14; k++) {
    const x = (rnd() - .5) * 8.6, z = (rnd() - .5) * 8.6, s = .1 + rnd() * .22
    pebble(b, [x, bed(x, z) + s * .2, z], [s, s * .55, s * .8], C.wetRock, K.rock, rnd() * 3)
  }
}

/** Where the piles stand: round the pool and round the outside of the deck. */
export function piles() {
  const out = []
  for (const r of [POOL + .02, DECK - .04]) {
    const n = Math.round(2 * r / 1.12)
    for (let i = 0; i <= n; i++) {
      const u = -r + 2 * r * i / n
      for (const p of [[u, -r], [u, r], [-r, u], [r, u]]) if (!out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < .2)) out.push(p)
    }
  }
  return out
}

function house(b) {
  // piles, wet and dark below the water, grey above, with mussels on them
  for (const [x, z] of piles()) {
    const foot = bed(x, z) - .1
    tube(b, [[x, foot, z], [x, -.02, z]], [.09, .088], C.wetRock.map((v) => v * .8), K.wood, 7)
    tube(b, [[x, -.02, z], [x, DECK_Y - .06, z]], [.088, .085], C.grey, K.wood, 7)
    for (let m = 0; m < 5; m++) { const a = rnd() * TAU, y = foot + .2 + rnd() * (-.4 - foot); pebble(b, [x + Math.cos(a) * .1, y, z + Math.sin(a) * .1], [.035, .05, .025], C.mussel, K.dark, a) }
  }
  // beams and the boards of the deck, all four sides
  const sides = [[-DECK, DECK, POOL, DECK, 'x'], [-DECK, DECK, -DECK, -POOL, 'x'], [-DECK, -POOL, -POOL, POOL, 'z'], [POOL, DECK, -POOL, POOL, 'z']]
  for (const [x0, x1, z0, z1, run] of sides) {
    box(b, [(x0 + x1) / 2, DECK_Y - .12, (z0 + z1) / 2], [x1 - x0, .12, z1 - z0], C.dark, K.wood)
    const across = run === 'x' ? z1 - z0 : x1 - x0, n = Math.round(across / .15)
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, w = across / n - .012, tint = .9 + .2 * rnd()
      if (run === 'x') box(b, [(x0 + x1) / 2, DECK_Y, z0 + t * across], [x1 - x0, .05, w], C.wood.map((v) => v * tint), K.wood)
      else box(b, [x0 + t * across, DECK_Y, (z0 + z1) / 2], [w, .05, z1 - z0], C.wood.map((v) => v * tint), K.wood)
    }
  }
  // lattice screens on three sides: under the deck down into the sea, and a low screen above it
  const lattice = (a, c, y0, y1) => {
    const L = Math.hypot(c[0] - a[0], c[2] - a[2]), H = y1 - y0, gap = .24, at = (t, y) => [a[0] + (c[0] - a[0]) * t, y, a[2] + (c[2] - a[2]) * t]
    const col = y0 < 0 ? C.grey.map((v) => v * .7) : C.white, dt = H / L
    for (let i = -Math.ceil(H / gap); i * gap < L; i++) for (const dir of [1, -1]) {
      // a slat at forty-five degrees, cut where it meets the ends of the screen
      let ta = i * gap / L, tb = ta + dt, ya = y0, yb = y1
      if (dir < 0) { [ya, yb] = [y1, y0] }
      const clip = (t, y, other, oy) => t < 0 ? [0, y + (oy - y) * (0 - t) / (other - t)] : t > 1 ? [1, y + (oy - y) * (1 - t) / (other - t)] : [t, y]
      const [sa, qa] = clip(ta, ya, tb, yb), [sb, qb] = clip(tb, yb, ta, ya)
      if (sb - sa < 1e-3) continue
      tube(b, [at(sa, qa), at(sb, qb)], [.014, .014], col, K.paint, 4)
    }
    tube(b, [at(0, y1), at(1, y1)], [.03, .03], y0 < 0 ? C.grey : C.white, K.paint, 5)
    tube(b, [at(0, y0), at(1, y0)], [.025, .025], y0 < 0 ? C.grey : C.white, K.paint, 5)
  }
  for (const [a, c] of [[[-DECK, 0, DECK], [DECK, 0, DECK]], [[-DECK, 0, -POOL], [-DECK, 0, DECK]], [[DECK, 0, -DECK], [DECK, 0, DECK]]]) {
    lattice(a, c, -1.05, DECK_Y - .14)
    if (a[0] === -DECK && c[2] === DECK) { lattice(a, [c[0], 0, 1.6], DECK_Y + .04, DECK_Y + .95) } else lattice(a, c, DECK_Y + .04, DECK_Y + .95)
  }
  // three cabins on the far side, white with blue doors, under one roof with a cut valance
  const Y = DECK_Y + .03, back = -DECK + .05, front = -POOL - .08, H = 2.05
  box(b, [0, Y + H / 2, back + .04], [5.3, H, .08], C.white, K.paint)
  for (const x of [-2.65, -.88, .88, 2.65]) box(b, [x, Y + H / 2, (back + front) / 2], [.08, H, front - back], C.white, K.paint)
  for (const x of [-1.77, 0, 1.77]) {
    box(b, [x - .55, Y + H / 2, front], [.5, H, .06], C.white, K.paint)
    box(b, [x + .55, Y + H / 2, front], [.5, H, .06], C.white, K.paint)
    box(b, [x, Y + .95, front + .01], [.62, 1.85, .05], C.blue, K.paint)
    box(b, [x, Y + 1.95, front + .01], [.62, .18, .05], C.white, K.paint)
    for (let k = 0; k < 4; k++) box(b, [x - .18 + k * .12, Y + 1.5, front + .045], [.05, .5, .02], C.white, K.paint)   // the door's slats
    box(b, [x + .22, Y + .95, front + .05], [.03, .03, .05], C.gilt, K.metal)
  }
  const ridge = Y + H + .62, eave = Y + H - .02
  const roof = (z0, z1, y0, y1) => quad(b, [-2.85, y0, z0], [2.85, y0, z0], [2.85, y1, z1], [-2.85, y1, z1], C.roof, K.paint, [0, 1, 0])
  roof(front + .35, (back + front) / 2, eave, ridge); roof(back - .3, (back + front) / 2, eave, ridge)
  for (let k = 0; k < 24; k++) { const x = -2.75 + k * .24; profile(b, [x, eave - .02, front + .36], [[-.09, .001, .01], [-.04, .09, .01], [0, .11, .01]], C.white, K.paint, 0, 8) }
  for (const x of [-2.85, 2.85]) b.face([[x, eave, front + .35], [x, ridge, (back + front) / 2], [x, eave, back - .3]], C.white, K.paint, 1, null, [Math.sign(x), 0, 0])
  // the kiosk on the near corner: eight posts, a ribbed roof, a small dome and a pennant
  const kx = -2.25, kz = 2.25, r = .55, top = Y + 1.95
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8; tube(b, [[kx + Math.cos(a) * r, Y, kz + Math.sin(a) * r], [kx + Math.cos(a) * r, top, kz + Math.sin(a) * r]], [.035, .035], C.white, K.paint, 6) }
  profile(b, [kx, top, kz], [[0, r + .12, r + .12], [.05, r + .12, r + .12], [.42, .26, .26], [.47, .2, .2], [.62, .21, .21], [.8, .14, .14], [.9, .02, .02]], C.lead, K.metal, 0, 16)
  tube(b, [[kx, top + .88, kz], [kx, top + 1.35, kz]], [.012, .01], C.gilt, K.metal, 5)
  pebble(b, [kx, top + .92, kz], [.04, .04, .04], C.gilt, K.metal)
  { const from = b.pos.length / 3, m = top + 1.3
    for (let i = 0; i < 6; i++) { const u0 = i / 6, u1 = (i + 1) / 6, h = (u) => .14 * (1 - u)
      quad(b, [kx + u0 * .55, m - h(u0), kz], [kx + u1 * .55, m - h(u1), kz], [kx + u1 * .55, m, kz], [kx + u0 * .55, m, kz], C.red, K.cloth, [0, 0, 1]) }
    for (let i = from; i < b.pos.length / 3; i++) b.p[i * 4 + 2] = (b.pos[i * 3] - kx) / .55 }
  // lantern posts at the corners of the pool
  for (const [x, z] of [[-1.78, 1.78], [1.78, 1.78], [-1.78, -1.78], [1.78, -1.78]]) {
    tube(b, [[x, Y, z], [x, 1.58, z]], [.028, .024], C.iron, K.metal, 6)
    box(b, [x, 1.75, z], [.16, .24, .16], [1, .86, .6], K.lamp)
    profile(b, [x, 1.86, z], [[0, .12, .12], [.08, .02, .02]], C.iron, K.metal, 0, 8)
  }
  // two ladders into the pool
  for (const [x, , z] of ladders) {
    const s = Math.sign(x), rail = (dz) => [[x + s * .12, Y + .7, z + dz], [x + s * .02, Y + .82, z + dz], [x - s * .05, Y + .5, z + dz], [x - s * .05, -1.0, z + dz]]
    for (const dz of [-.2, .2]) tube(b, rail(dz), [.022, .022, .022, .022], [.8, .82, .84], K.metal, 6)
    for (let k = 0; k < 6; k++) { const y = -.85 + k * .3; tube(b, [[x - s * .05, y, z - .2], [x - s * .05, y, z + .2]], [.016, .016], [.8, .82, .84], K.metal, 5) }
  }
  // the board: a plank on a stand over the pool
  const [bx, by, bz] = board.base, [, ty, tz] = board.tip
  const L = bz - tz
  for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, za = bz - L * t0, zb = bz - L * t1, ya = by + (ty - by) * t0, yb = by + (ty - by) * t1
    for (const [dy, n] of [[.03, [0, 1, 0]], [-.03, [0, -1, 0]]]) quad(b, [bx - .21, ya + dy, za], [bx + .21, ya + dy, za], [bx + .21, yb + dy, zb], [bx - .21, yb + dy, zb], k % 2 ? C.white : C.blue, K.paint, n) }
  box(b, [bx, (Y + by) / 2, bz + .1], [.36, by - Y, .12], C.white, K.paint)
  box(b, [bx, (Y + by - .25) / 2, bz - .45], [.3, by - .25 - Y, .1], C.white, K.paint)
  // a gangway down to the rocks of the shore
  for (let k = 0; k < 7; k++) { const t = k / 7, x = -2.75 - t * 1.1, z = -2.75 - t * 1.1, y = DECK_Y - t * .55
    box(b, [x, y, z], [.6, .05, .16], C.wood, K.wood, Math.PI / 4) }
  // towels on a line between the cabins and the lantern posts
  const line = [[-2.6, 1.55, -1.45], [-1.85, 1.5, -1.45]]
  tube(b, line, [.006, .006], C.rope, K.rope, 4)
  for (let k = 0; k < 2; k++) { const from = b.pos.length / 3, x = -2.5 + k * .35, col = k ? C.blue : C.red
    for (let i = 0; i < 4; i++) { const y0 = 1.5 - i * .14, y1 = y0 - .14
      quad(b, [x, y1, -1.45], [x + .26, y1, -1.45], [x + .26, y0, -1.45], [x, y0, -1.45], i % 2 ? C.white : col, K.cloth, [0, 0, 1]) }
    for (let i = from; i < b.pos.length / 3; i++) b.p[i * 4 + 2] = (1.5 - b.pos[i * 3 + 1]) * 1.4 }
}

function life(b) {
  // sea grass in clumps on the sand, outside the pool and in it
  for (let c = 0; c < 34; c++) {
    const x = (rnd() - .5) * 8.6, z = (rnd() - .5) * 8.6, y = bed(x, z)
    if (y > -1) continue
    for (let k = 0; k < 7; k++) {
      const a = rnd() * TAU, d = rnd() * .2, h = .45 + rnd() * .45, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d
      tube(b, [[px, y, pz], [px + .03, y + h * .4, pz], [px + .06, y + h * .75, pz + .02], [px + .08, y + h, pz + .03]], [.016, .014, .011, .004], C.grass.map((v) => v * (.8 + .4 * rnd())), K.grass, 3)
    }
  }
  // sea urchins, starfish
  for (let k = 0; k < 14; k++) {
    const x = (rnd() - .5) * 7, z = (rnd() - .5) * 7, y = bed(x, z)
    if (y > -.6) continue
    pebble(b, [x, y + .04, z], [.07, .05, .07], C.urchin, K.dark)
    for (let s = 0; s < 9; s++) { const a = s * TAU / 9 + rnd(), up = .3 + rnd() * .6; tube(b, [[x, y + .05, z], [x + Math.cos(a) * .13, y + .05 + up * .1, z + Math.sin(a) * .13]], [.008, .002], C.urchin, K.dark, 3) }
  }
  for (let k = 0; k < 5; k++) {
    const x = (rnd() - .5) * 6, z = (rnd() - .5) * 6, y = bed(x, z) + .015
    if (y > -.6) continue
    for (let s = 0; s < 5; s++) { const a = s * TAU / 5 + k; tube(b, [[x, y, z], [x + Math.cos(a) * .13, y, z + Math.sin(a) * .13]], [.03, .008], C.star, K.plain, 5) }
  }
  // three schools of small fish, each fish on a ring of its own (moved in the vertex shader)
  for (let school = 0; school < 3; school++) for (let f = 0; f < 14; f++) {
    const from = b.pos.length / 3, phase = school * 2.1 + f * .14 + rnd() * .1, ring = [1.0, 2.2, 3.2][school] + (rnd() - .5) * .35
    const col = [[.75, .78, .82], [.85, .7, .3], [.55, .65, .8]][school]
    pebble(b, [0, 0, 0], [.025, .03, .07], col, K.fish)
    b.face([[0, 0, -.06], [0, .035, -.12], [0, -.035, -.12]], col, K.fish, 1, null, [1, 0, 0])
    tag(b, from, phase, ring)
  }
}

/** Drops of spray for the latest splash (thrown and pulled down in the vertex shader). */
export function buildSpray() {
  const b = new Batch()
  for (let k = 0; k < 90; k++) {
    const from = b.pos.length / 3
    pebble(b, [0, 0, 0], [.022, .03, .022], [.92, .97, 1], K.spray)
    tag(b, from, k * 2.399963 % TAU, ((k * 0.618034) % 1) * .9 + .1)
  }
  return b
}

export function buildBath() {
  seed = 7
  const b = new Batch()
  ground(b); house(b); life(b)
  return b
}

export function buildBoat() {
  const b = new Batch()
  // a clinker rowboat: a hull lofted from rings along its length, a stripe, thwarts and oars
  const rings = 12, L = 2.3
  let prev = null
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, z = (t - .5) * L, w = .55 * Math.sin(Math.PI * Math.min(1, t * 1.08 + .02)) ** .7 + .02, d = .32 * (.75 + .25 * Math.sin(Math.PI * t))
    const row = []
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI * k / 10, x = -Math.cos(a) * w, y = .22 - Math.sin(a) * d
      row.push(b.vertex([x, y, z], [-Math.cos(a), -Math.sin(a), 0], y > .14 ? C.blue : C.white, K.paint, 1, k / 10, t))
    }
    if (prev) for (let k = 0; k < 10; k++) b.index.push(prev[k], row[k], row[k + 1], prev[k], row[k + 1], prev[k + 1])
    prev = row
  }
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= rings; i++) { const t = i / rings, z = (t - .5) * L, w = .55 * Math.sin(Math.PI * Math.min(1, t * 1.08 + .02)) ** .7 + .02; pts.push([s * w, .23, z]) } tube(b, pts, pts.map(() => .022), C.wood, K.wood, 5) }
  for (const z of [-.45, .2, .7]) box(b, [0, .12, z], [.95, .04, .2], C.wood, K.wood)
  for (const s of [-1, 1]) tube(b, [[s * .3, .2, .15], [s * 1.05, .02, -.25]], [.018, .018], C.wood, K.wood, 5)
  tube(b, [[0, .24, -1.1], [0, .4, -1.6], [.0, .12, -2.4]], [.008, .008, .008], C.rope, K.rope, 4)
  return b
}

/** A figure standing at the origin, facing +z; limbs tagged for the figure shader (1, 2 arms · 3, 4 legs). */
export function buildFigure(suit, cap, skin = [.78, .55, .42]) {
  const b = new Batch()
  profile(b, [0, .88, 0], [[0, .14, .1], [.12, .16, .11], [.3, .15, .1], [.5, .19, .11], [.58, .12, .09]], suit, K.plain, 0, 14)
  pebble(b, [0, 1.6, 0], [.1, .12, .11], skin, K.plain)
  if (cap) pebble(b, [0, 1.65, -.01], [.105, .08, .115], cap, K.plain)
  tag(b, 0, 0)                                          // the body and head do not swing
  for (const [limb, s] of [[1, -1], [2, 1]]) { const from = b.pos.length / 3; tube(b, [[.19 * s, 1.42, 0], [.22 * s, 1.15, .02], [.21 * s, .86, .03]], [.05, .042, .038], skin, K.plain, 6); tag(b, from, limb) }
  for (const [limb, s] of [[3, -1], [4, 1]]) { const from = b.pos.length / 3; tube(b, [[.09 * s, .92, 0], [.1 * s, .5, .02], [.1 * s, .06, 0]], [.068, .052, .04], skin, K.plain, 6); pebble(b, [.1 * s, .03, .05], [.045, .03, .09], skin, K.plain); tag(b, from, limb) }
  return b
}
