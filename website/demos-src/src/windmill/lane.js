// Windmill Lane's world: a country lane with a cart to drive, a farm gate on hinges, a windmill whose sails a
// motor turns with the wind, washing on a line and a flag that the wind blows, a swing on a chain, and hay bales
// to knock over. All of it bodies, joints and cloth of Clarity's own physics kit; plain numbers, stepped by
// WindmillLane.clarity. Nothing here draws: every body is drawn there by a <Body>, every sheet by a <Cloth>.

import { createPhysics } from '@ozsarman/clarityjs/physics'
import { hinge, ballJoint, vehicle, cloth } from '@ozsarman/clarityjs/joints'

export const GATE = { x: -1.7, z: -1.5, width: 3.2, height: 1.15, gap: 0.2 }
/** Where the latch post stands: just clear of the shut gate's free end, so the gate swings without touching it. */
export const LATCH_X = GATE.x + GATE.gap + GATE.width + 0.15
export const MILL = { x: 4.6, z: -6.2, top: 5.2 }
export const LINE = { x: -4.6, z: -3.4, length: 4.2, height: 2.1 }
export const SWING = { x: -4.3, z: 3.6, top: 3.0 }
export const START = { position: [0, 0.75, 6.2] }

/** The lane as bodies. → { world, car, chassis, gate, gateHinge, hub, sails, washing, flag, swing, bales } */
export function makeLane() {
  const world = createPhysics()
  world.body({ shape: 'plane', name: 'ground', friction: 0.9 })
  // the lane's edges keep the cart on the map (low stone walls along both sides and at the far end)
  const wall = (x, z, w, d) => world.body({ shape: 'box', size: [w, 1.4, d], position: [x, 0.7, z], name: 'wall', friction: 0.6 })
  wall(-7.6, -1, 0.5, 18); wall(7.6, -1, 0.5, 18); wall(0, -10.2, 15.7, 0.5); wall(0, 8.2, 15.7, 0.5)

  // the cart: a chassis on four wheels (rays: they are drawn, not bodies)
  const chassis = world.body({ shape: 'box', size: [1.3, 0.32, 2.1], position: START.position, mass: 320, name: 'cart', friction: 0.5 })
  const wheel = (x, z, steer) => ({ at: [x, -0.12, z], radius: 0.3, rest: 0.26, stiffness: 26000, damping: 2800, steer, drive: !steer, grip: 1.25 })
  const car = vehicle(world, chassis, { wheels: [wheel(-0.7, -0.74, true), wheel(0.7, -0.74, true), wheel(-0.7, 0.74, false), wheel(0.7, 0.74, false)], engine: 2600, brake: 5200, lock: 34 })

  // the farm gate: a post in the ground, the gate on two hinges about it (one joint, the axis upright), far enough
  // off the post that its corner clears it as it swings
  const post = world.body({ shape: 'box', size: [0.22, 1.6, 0.22], position: [GATE.x, 0.8, GATE.z], name: 'gate post' })
  world.body({ shape: 'box', size: [0.22, 1.6, 0.22], position: [LATCH_X, 0.8, GATE.z], name: 'latch post' })
  const gate = world.body({ shape: 'box', size: [GATE.width, GATE.height, 0.09], position: [GATE.x + GATE.gap + GATE.width / 2, 0.72, GATE.z], mass: 28, name: 'gate', friction: 0.4 })
  const gateHinge = hinge(world, gate, post, { at: [GATE.x + GATE.gap, 0.72, GATE.z], axis: [0, 1, 0], limits: [-100, 100] })

  // the windmill: the hub turns on the tower's top about the lane's axis; its motor goes as the wind does
  const tower = world.body({ shape: 'box', size: [1.4, MILL.top, 1.4], position: [MILL.x, MILL.top / 2, MILL.z], name: 'mill tower' })
  const hub = world.body({ shape: 'box', size: [0.5, 0.5, 0.5], position: [MILL.x, MILL.top + 0.35, MILL.z + 1.15], mass: 60, name: 'sails' })
  const sails = hinge(world, hub, tower, { at: [MILL.x, MILL.top + 0.35, MILL.z + 1.15], axis: [0, 0, 1], motor: { speed: 0, most: 900 } })

  // washing on a line between two poles, and a flag by the mill: cloth, pinned along its top (the flag at its side)
  world.body({ shape: 'box', size: [0.12, LINE.height + 0.2, 0.12], position: [LINE.x, (LINE.height + 0.2) / 2, LINE.z - LINE.length / 2], name: 'pole' })
  world.body({ shape: 'box', size: [0.12, LINE.height + 0.2, 0.12], position: [LINE.x, (LINE.height + 0.2) / 2, LINE.z + LINE.length / 2], name: 'pole' })
  const sheet = (z, w, h) => cloth(world, { width: w, height: h, columns: 14, rows: 14, position: [LINE.x, LINE.height - h / 2, z], rotation: [0, Math.PI / 2, 0], mass: 0.4, pins: 'top', bend: 0.05, iterations: 6 })
  const washing = [sheet(LINE.z - 1.25, 1.1, 1.05), sheet(LINE.z + 0.05, 0.9, 1.25), sheet(LINE.z + 1.3, 1.0, 0.85)]
  world.body({ shape: 'box', size: [0.1, 3.4, 0.1], position: [MILL.x - 2.2, 1.7, MILL.z + 2.4], name: 'flagpole' })
  const flag = cloth(world, { width: 1.3, height: 0.8, columns: 18, rows: 11, position: [MILL.x - 2.2 + 0.68, 2.95, MILL.z + 2.4], mass: 0.25, pins: 'left', iterations: 6 })

  // a swing on a branch: a chain of four links on ball joints, and a seat
  const branch = world.body({ shape: 'box', size: [2.2, 0.22, 0.26], position: [SWING.x, SWING.top + 0.11, SWING.z], name: 'branch' })
  const links = []
  let above = branch, y = SWING.top
  for (let i = 0; i < 4; i++) {
    const link = world.body({ shape: 'capsule', radius: 0.035, height: 0.36, position: [SWING.x, y - 0.25, SWING.z], mass: 1.2, name: 'chain' })
    ballJoint(world, link, above, { at: [SWING.x, y, SWING.z] })
    links.push(link); above = link; y -= 0.5
  }
  const seat = world.body({ shape: 'box', size: [0.62, 0.08, 0.32], position: [SWING.x, y - 0.06, SWING.z], mass: 4, name: 'swing seat' })
  ballJoint(world, seat, above, { at: [SWING.x, y, SWING.z] })

  // hay bales by the gate, to knock over
  const bales = []
  for (let i = 0; i < 6; i++) {
    const row = i < 3 ? 0 : i < 5 ? 1 : 2, col = i < 3 ? i : i < 5 ? i - 3 + 0.5 : 1
    bales.push(world.body({ shape: 'box', size: [0.9, 0.5, 0.5], position: [2.3 + col * 0.95, 0.25 + row * 0.5, -4.4], mass: 18, friction: 0.8, name: 'bale' }))
  }
  return { world, car, chassis, gate, gateHinge, hub, sails, washing, flag, links, seat, bales }
}

/** The most the cart goes, in metres a second (about 22 km/h): past it, the engine lets go. */
export const TOP_SPEED = 6.2

/** The cart driven: throttle −1 … 1 (back … on), steer −1 … 1 (left … right). Brakes when the throttle is against its way. */
export function driveCart(lane, throttle, steer) {
  const v = lane.car.speed
  const against = (throttle > 0 && v < -0.3) || (throttle < 0 && v > 0.3)
  const t = Math.abs(v) >= (throttle < 0 ? TOP_SPEED * 0.5 : TOP_SPEED) && Math.sign(throttle) === Math.sign(v) ? 0 : throttle
  // the faster it goes, the less the wheels turn (a cart on a lane does not roll over in a bend)
  lane.car.drive(against ? 0 : t, steer / (1 + Math.abs(v) / 2.5), against ? 1 : !throttle ? 0.15 : 0)
}

/** The wind (0 calm … 1 a gale) on the washing and the flag, and the mill's motor. */
export function setWind(lane, w) {
  const v = Math.max(0, Math.min(1, w))
  for (const s of [...lane.washing, lane.flag]) s.wind = [7 * v + 0.4, 0, -2.5 * v]
  lane.sails.motor = { speed: -(0.25 + 2.6 * v), most: 900 }
  return v
}

/** How far the gate is open, in degrees (0 shut; either way). */
export function gateAngle(lane) { const [c, s] = lane.gateHinge.angle; return Math.abs(Math.atan2(s, c)) * 180 / Math.PI }

/** The gate swings back shut by itself: a motor that pulls it to 0 as hard as it is open (unless it is held open). */
export function gateSpring(lane, open) {
  const [c, s] = lane.gateHinge.angle, a = Math.atan2(s, c)
  lane.gateHinge.motor = open ? { speed: (a >= 0 ? 1 : -1) * Math.max(0, 1.75 - Math.abs(a)) * 1.6, most: 220 } : { speed: -a * 1.2, most: 600 }
}

/** The sails' turns a minute. */
export function sailRpm(lane) { const w = lane.hub.angularVelocity; return Math.abs(w[2]) * 60 / (2 * Math.PI) }

/** The cart back at the start, standing still. */
export function resetCart(lane) {
  const b = lane.chassis
  b.position = [...START.position]; b.velocity = [0, 0, 0]; b.angularVelocity = [0, 0, 0]
  b.quaternion = [0, 0, 0, 1]
  lane.car.drive(0, 0, 1)
}

/** How many bales are no longer where they were stacked (moved more than 30 cm). */
export function balesDown(lane, start) { return lane.bales.filter((b, i) => Math.hypot(b.position[0] - start[i][0], b.position[1] - start[i][1], b.position[2] - start[i][2]) > 0.3).length }
