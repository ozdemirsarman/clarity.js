// engine.js — the picture: nodes, materials, effects and the camera. It reads the sim; it never touches the DOM.
// The recipes come from the other skills of this pack: change the paths to where you keep them.

import { Node, sphere, octahedron, ground, createLights, standard } from '@clarity-js/gl'
import { solid } from '../../clarity-gl-models/recipes/build.js'
import { createLens } from '../../clarity-gl-vfx/recipes/lens.js'
import { createParticles } from '../../clarity-gl-vfx/recipes/particles.js'
import { createShake, damp } from '../../clarity-gl-vfx/recipes/juice.js'
import { createSim, ARENA } from './sim.js'

export function createGame({ quality = 'high', seed = 1 } = {}) {
  let sim = createSim({ seed }), api = null, listener = null
  const lights = createLights(), world = new Node()

  const sun = new Node(); sun.position = [6, 12, 5]
  sun.light = { kind: 'sun', color: '#fff4e0', intensity: 2.2, target: [0, 0, 0], castShadow: true, mapSize: 1024, extent: ARENA + 2 }
  const sky = new Node(); sky.light = { kind: 'sky', color: '#7fa8ff', groundColor: '#20242e', intensity: 0.5 }

  const floor = new Node(solid(ground(ARENA * 2 + 2), 0), standard(lights, { color: '#27324a', roughness: 0.9, receiveShadow: true }))
  const ball = new Node(solid(sphere(0.4, 3), 60), standard(lights, { color: '#ffd166', roughness: 0.3 }))
  ball.layers = 1 | 2                                            // 2 = CASTS: it throws a shadow
  const gemGeo = solid(octahedron(0.3), 0), gemMat = standard(lights, { color: '#48d7ff', emissive: '#48d7ff', emissiveIntensity: 1.4, roughness: 0.2 })
  const gems = new Map()                                         // sim id → node
  const sparks = createParticles({ max: 200, look: 'streak', blend: 'add' })
  world.add(sun, sky, floor, ball, sparks.node)

  const lens = createLens({ quality, background: [0.01, 0.012, 0.02] })
  const shake = createShake({ amount: 0.08 }), eye = [0, 9, 9], aim = [0, 0, 0]

  function step(dt, aspect = 1) {
    sim.step(dt)
    for (const e of sim.events.splice(0)) {
      if (e.type === 'gem') {
        shake.add(0.25)
        for (let i = 0; i < 24; i++) { const a = Math.random() * 6.283, s = 1 + Math.random() * 3; sparks.emit({ position: [e.x, 0.5, e.z], velocity: [Math.cos(a) * s, 2 + Math.random() * 3, Math.sin(a) * s], life: 0.4 + Math.random() * 0.4, size: [0.03, 0.01], color: [2, 7, 9, 1], colorEnd: [0.2, 1, 3, 0], gravity: 9, drag: 1 }) }
      }
      listener?.(e)
    }
    ball.position[0] = sim.player.x; ball.position[1] = 0.4; ball.position[2] = sim.player.z
    // gems: make the nodes that are new, drop the ones that are gone, spin the rest
    const alive = new Set(sim.gems.map((g) => g.id))
    for (const [id, n] of gems) if (!alive.has(id)) { world.remove(n); gems.delete(id) }
    for (const g of sim.gems) {
      let n = gems.get(g.id)
      if (!n) { n = new Node(gemGeo, gemMat); gems.set(g.id, n); world.add(n) }
      n.position = [g.x, 0.6 + 0.1 * Math.sin(sim.t * 3 + g.id), g.z]; n.rotation[1] = sim.t * 2 + g.id
    }
    sparks.update(dt)
    // the camera follows, a little behind; an upright phone sees less to the sides, so there it stands further back
    const back = 9 * Math.max(1, 0.8 / aspect)
    aim[0] = damp(aim[0], sim.player.x * 0.8, 4, dt); aim[2] = damp(aim[2], sim.player.z * 0.8, 4, dt)
    eye[0] = aim[0]; eye[1] = back; eye[2] = aim[2] + back
    shake.update(dt)
    if (api) shake.apply(api.camera, eye, aim)
  }

  return {
    root: world, lights, lens, step,
    get sim() { return sim },
    reset(nextSeed = seed) { sim = createSim({ seed: nextSeed }) },
    attach(sceneApi) { api = sceneApi },
    listen(fn) { listener = fn },
    dispose() { sparks.dispose() },
  }
}
