// Toy Chest's room: the walls, the floor and the chest as bodies of Clarity's physics kit, the toys that
// are tipped out of it, a tower of blocks, a ball thrown at it, and a wind-up robot that walks where it
// is sent. Plain numbers; the picture is ToyChest.clarity, and every toy in it is a <Body>.

import { createPhysics } from '@ozsarman/clarityjs/physics'

export const PALETTE = ['#e9776b', '#f2c14e', '#7cc6a4', '#6ea8dc', '#b48fd8', '#f49fbc', '#f4ede0', '#ef9f5a']
export const KINDS = ['block', 'block', 'brick', 'ball', 'ball', 'peg']
export const ROOM = 4                                  // the room runs from -4 to 4 metres both ways
export const CHEST = { x: -2.35, z: -2.85, w: 1.7, h: 0.72, d: 1.05, t: 0.07 }
// groups of bodies: the room (walls, floor, chest) and the toys. A toy on its way home meets only the room.
export const ROOM_GROUP = 1, TOYS = 2

let seed = 23
const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const between = (a, b) => a + random() * (b - a)

/** The room as bodies: floor, walls (two of them seen, two that only keep toys in) and the open chest. */
export function makeRoom() {
  const world = createPhysics()
  world.body({ shape: 'plane', name: 'floor', friction: 0.7 })
  const wall = (x, z, w, d) => world.body({ shape: 'box', size: [w, 3, d], position: [x, 1.5, z], name: 'wall', restitution: 0.3 })
  wall(0, -ROOM - 0.1, 2 * ROOM + 0.4, 0.2); wall(-ROOM - 0.1, 0, 0.2, 2 * ROOM + 0.4)
  wall(0, ROOM + 0.1, 2 * ROOM + 0.4, 0.2); wall(ROOM + 0.1, 0, 0.2, 2 * ROOM + 0.4)
  const { x, z, w, h, d, t } = CHEST
  const part = (px, py, pz, sx, sy, sz) => world.body({ shape: 'box', size: [sx, sy, sz], position: [x + px, py, z + pz], name: 'chest', friction: 0.6 })
  part(0, t / 2, 0, w, t, d)                                                   // its floor
  part(0, h / 2, -d / 2 + t / 2, w, h, t); part(0, h / 2, d / 2 - t / 2, w, h, t)
  part(-w / 2 + t / 2, h / 2, 0, t, h, d); part(w / 2 - t / 2, h / 2, 0, t, h, d)
  const robot = world.character({ radius: 0.2, height: 0.74, position: [1.4, 0, 1.2], step: 0.1, mass: 25, name: 'robot' })
  return { world, robot }
}

/** One toy: a body of its kind, at `at`, moving at `velocity`. → { id, kind, colour, body } */
export function makeToy(world, id, kind, at, velocity = [0, 0, 0]) {
  const spin = [between(-6, 6), between(-6, 6), between(-6, 6)]
  const common = { position: at, velocity, angularVelocity: spin, rotation: [between(0, 3), between(0, 3), between(0, 3)], restitution: 0.25, friction: 0.55, name: kind, group: TOYS }
  let body
  if (kind === 'block') body = world.body({ ...common, shape: 'box', size: [0.34, 0.34, 0.34], mass: 0.4 })
  else if (kind === 'brick') body = world.body({ ...common, shape: 'box', size: [0.68, 0.17, 0.34], mass: 0.5 })
  else if (kind === 'ball') { const r = between(0.15, 0.24); body = world.body({ ...common, shape: 'sphere', radius: r, mass: r * 3, restitution: 0.55 }) }
  else body = world.body({ ...common, shape: 'capsule', radius: 0.09, height: 0.3, mass: 0.15 })
  return { id, kind, colour: PALETTE[(random() * PALETTE.length) | 0], body }
}

/** n toys tipped out of the chest: thrown up over its front rim, into the room. */
export function tipOut(world, n, first) {
  const out = []
  for (let i = 0; i < n; i++) {
    const at = [CHEST.x + between(-0.6, 0.6), between(1.0, 1.6) + i * 0.05, CHEST.z + between(-0.25, 0.3)]
    out.push(makeToy(world, first + i, KINDS[(random() * KINDS.length) | 0], at, [between(0.2, 1.9), between(1.2, 2.6), between(1.6, 3.2)]))
  }
  return out
}

/** Where a tower can stand: the first of a few spots on and round the rug with no toy near it (or null). */
export function freeSpot(world) {
  for (const [x, z] of [[0.6, -0.9], [-0.4, 0.2], [1.6, 0.4], [0.2, 1.4], [-1.4, 1.2], [2.2, -1.6], [-0.6, -1.8], [1.2, 2.2]]) {
    if (world.bodies.every((b) => !b.invMass || Math.hypot(b.position[0] - x, b.position[2] - z) > 0.55)) return [x, z]
  }
  return null
}
/** A tower of `n` blocks, one on another, at [x, z]. */
export function tower(world, n, first, [x, z]) {
  const out = []
  for (let i = 0; i < n; i++) {
    const toy = makeToy(world, first + i, 'block', [x, 0.17 + i * 0.341, z])
    toy.body.place([x, 0.17 + i * 0.341, z], [0, 0, 0, 1])
    out.push(toy)
  }
  return out
}

/** A ball thrown from the front of the room at a point: it gets there in an arc, as gravity has it. */
export function throwBall(world, id, target) {
  const from = [3.4, 1.3, 3.3], dx = target[0] - from[0], dy = target[1] - from[1], dz = target[2] - from[2]
  const T = Math.hypot(dx, dz) / 9
  const toy = makeToy(world, id, 'ball', from, [dx / T, (dy + 0.5 * 9.81 * T * T) / T, dz / T])
  return toy
}

/** Tidy up: every toy is tossed in an arc into the chest, one after another. → the moment each is tossed */
export function tossHome(toys, now) {
  const into = [CHEST.x, CHEST.h + 0.25, CHEST.z]
  return toys.map((toy, i) => ({ toy, at: now + i * 0.035, into: [into[0] + between(-0.5, 0.5), into[1], into[2] + between(-0.25, 0.25)] }))
}
export function toss(toy, into) {
  const b = toy.body, p = b.position, T = 0.75 + Math.hypot(into[0] - p[0], into[2] - p[2]) * 0.12
  b.place(p, b.quaternion, true)
  b.mask = ROOM_GROUP; toy.flying = T + 1.2                // through the other toys, until it lands
  b.velocity = [(into[0] - p[0]) / T, (into[1] - p[1] + 0.5 * 9.81 * T * T) / T, (into[2] - p[2]) / T]
  b.angularVelocity = [between(-5, 5), between(-5, 5), between(-5, 5)]
}
/** A toy that flew home and missed: it meets the other toys again once it has landed. */
export function land(toy, dt) {
  if (!toy.flying) return
  toy.flying -= dt
  if (toy.flying <= 0) { toy.flying = 0; toy.body.mask = -1; toy.body.impulse([0, 0, 0]) }
}
/** Whether a toy has come to rest in the chest (it is put away then). */
export const putAway = (toy) => {
  const b = toy.body, p = b.position, v = b.velocity
  return Math.abs(p[0] - CHEST.x) < CHEST.w / 2 - 0.05 && Math.abs(p[2] - CHEST.z) < CHEST.d / 2 - 0.05 && p[1] < CHEST.h + 0.3 && v[0] * v[0] + v[1] * v[1] + v[2] * v[2] < 1
}

/** The robot's mind: walk to where it was sent; with nowhere to go, now and then to somewhere of its own. */
export function robotMind(robot) {
  let target = null, idle = 2, facing = 0, phase = 0, best = Infinity, stuck = 0
  return {
    get target() { return target },
    send(x, z) { target = [Math.max(-ROOM + 0.4, Math.min(ROOM - 0.4, x)), Math.max(-ROOM + 0.4, Math.min(ROOM - 0.4, z))]; best = Infinity; stuck = 0 },
    /** One frame: tell the character where to go. → { facing, phase, walking } */
    think(dt) {
      let walking = false
      if (target) {
        const dx = target[0] - robot.position[0], dz = target[1] - robot.position[2], far = Math.hypot(dx, dz)
        // there, or no nearer for two seconds (toys in the way that it cannot push): it stops
        if (far < best - 0.02) { best = far; stuck = 0 } else stuck += dt
        if (far < 0.12 || stuck > 2) { target = null; idle = between(2, 5); robot.move([0, 0]) }
        else {
          robot.move([dx / far, dz / far], { speed: 1.3 })
          const want = Math.atan2(dx, dz); let turn = want - facing
          while (turn > Math.PI) turn -= 2 * Math.PI
          while (turn < -Math.PI) turn += 2 * Math.PI
          facing += turn * Math.min(1, dt * 8)
          walking = true
        }
      }
      if (!walking) { robot.move([0, 0]); idle -= dt; if (idle <= 0) this.send(between(-3, 3), between(-2.5, 3)) }
      if (walking) phase += dt * 11
      return { facing, phase, walking }
    },
  }
}

/** How long the steps take: an average over the last second, in milliseconds. */
export function stepTimer() {
  let sum = 0, n = 0, shown = 0
  return {
    add(ms) { sum += ms; n++ },
    read() { if (n) { shown = sum / n; sum = 0; n = 0 } return shown },
  }
}
