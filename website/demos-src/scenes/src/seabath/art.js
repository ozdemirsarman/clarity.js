import {Node, Geometry, material, fluid, sphere} from '@clarity-js/gl'
import {buildBath, buildBoat, buildFigure, buildSpray, piles} from './build.js'
import {paintVertex, paintFragment, surfaceVertex, surfaceFragment, sideVertex, sideFragment, figureVertex, backdropVertex, backdropFragment, bed} from './shade.js'
import {openBath, swimmer, HALF} from './bath.js'

const camera = {fov: 30, near: .05, far: 220, position: [12, 9, 14], lookAt: [0, -.4, 0]}
// yaw, tilt, distance, fov, look-at x, y, z
const frames = {
  bath: [.72, .46, 21.5, 30, 0, -.6, 0],
  board: [-.75, .36, 8.8, 36, .55, .6, 1.3],
  below: [.3, .03, 17.5, 30, 0, -1.3, .3],
  above: [.0, 1.32, 19, 32, 0, -.4, 0],
}
// light by the time of day: sun direction and strength, sun colour, sky, water, backdrop top and bottom
const MOODS = {
  morning: {sun: [-.55, .42, .72], sunColour: [1.25, 1.02, .82], sky: [.72, .82, .95], water: [.05, .42, .48], top: [.36, .56, .68], low: [.8, .86, .86]},
  noon: {sun: [.25, .92, .3], sunColour: [1.35, 1.28, 1.15], sky: [.7, .85, 1], water: [.02, .46, .54], top: [.3, .56, .76], low: [.78, .88, .92]},
  sunset: {sun: [.7, .2, -.68], sunColour: [1.45, .72, .4], sky: [.85, .6, .55], water: [.12, .3, .38], top: [.32, .3, .5], low: [.98, .62, .42]},
  night: {sun: [-.3, .7, -.6], sunColour: [.35, .42, .62], sky: [.16, .2, .32], water: [.03, .1, .16], top: [.03, .05, .1], low: [.1, .12, .2]},
}
const order = ['night', 'sunset', 'morning', 'noon']
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
function mood(sun) {
  // the sun's height picks the light: night (-.6) · sunset (.12) · morning (.28) · noon (1)
  const stops = [-.6, .12, .28, 1]
  let i = 0
  while (i < 2 && sun > stops[i + 1]) i++
  const t = Math.max(0, Math.min(1, (sun - stops[i]) / (stops[i + 1] - stops[i]))), a = MOODS[order[i]], b = MOODS[order[i + 1]]
  return Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]))
}
function sides() {
  // the four cut faces of the sea, from the bed to above the highest wave, facing out
  const pos = [], nor = [], idx = [], S = 96
  for (const [axis, sign] of [[0, -1], [0, 1], [2, -1], [2, 1]]) {
    const first = pos.length / 3
    for (let i = 0; i <= S; i++) {
      const u = -HALF + 2 * HALF * i / S, x = axis === 0 ? sign * HALF : u, z = axis === 0 ? u : sign * HALF
      const lo = Math.min(.3, bed(x, z))
      pos.push(x, lo - .02, z, x, .3, z)
      for (let k = 0; k < 2; k++) nor.push(axis === 0 ? sign : 0, 0, axis === 2 ? sign : 0)
    }
    for (let i = 0; i < S; i++) {
      const a = first + i * 2
      if ((axis === 0) === (sign > 0)) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  return new Geometry({attributes: {position: {data: new Float32Array(pos)}, normal: {data: new Float32Array(nor)}}, index: new Uint32Array(idx)})
}
function surfaceGrid(n = 200) {
  const pos = [], idx = []
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(-HALF + 2 * HALF * i / n, 0, -HALF + 2 * HALF * j / n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) }
  return new Geometry({attributes: {position: {data: new Float32Array(pos)}}, index: new Uint32Array(idx)})
}

export function sculpt() {
  const root = new Node(), geometries = []
  const time = {value: [0, 0, 0, 0]}, sunU = {value: [0, 1, 0, 1]}, sunColour = {value: [1, 1, 1]}, sky = {value: [.7, .8, .9]}, water = {value: [.1, .4, .5, 0]}
  const box = {value: [-HALF, -HALF, 2 * HALF, 2 * HALF]}, flat = {value: null}, splashU = {value: [0, 0, 9, 0]}
  const world = {uTime: time, uSun: sunU, uSunColour: sunColour, uSky: sky, uWater: water, tFluid: flat, uFluidBox: box, uSplash: splashU}
  const add = (geo, mat, name, order = 0) => { const n = new Node(geo, mat); n.name = name; n.order = order; n.cull = false; geometries.push(geo); root.add(n); return n }
  const paint = material({vertex: paintVertex, fragment: paintFragment, uniforms: world, cull: 'none'})
  // the backdrop, the bath and its sea bed, the rowboat
  const top = {value: [.6, .7, .8]}, low = {value: [.9, .9, .9]}
  const backdrop = add(new Geometry({attributes: {position: {data: new Float32Array(sphere(90, 3))}}}), material({vertex: backdropVertex, fragment: backdropFragment, uniforms: {uTop: top, uLow: low}, cull: 'none', depthWrite: false, depthTest: false}), 'Sky behind the block', -10)
  add(buildBath().geometry(), paint, 'The bathing house, its piles and the sea bed')
  add(buildSpray().geometry(), paint, 'Spray from the latest splash')
  const boat = add(buildBoat().geometry(), paint, 'A rowboat on its line')
  boat.scale = [.82, .82, .82]
  // the figures: three swimmers and the diver (who turns about his middle)
  const figure = (suit, cap, name) => { const pose = {value: [0, 0, 0, 0]}; const n = new Node(buildFigure(suit, cap).geometry(), material({vertex: figureVertex, fragment: paintFragment, uniforms: {...world, uPose: pose}, cull: 'none'})); n.name = name; geometries.push(n.geometry); return {node: n, pose} }
  const swimmers = [[[.2, .25, .55], [.9, .3, .25], 'A swimmer in a red cap'], [[.15, .15, .2], [.95, .95, .9], 'A swimmer in a white cap'], [[.55, .2, .3], [.95, .75, .25], 'A swimmer in a yellow cap']].map(([a, b, c]) => figure(a, b, c))
  for (const s of swimmers) root.add(s.node)
  const diver = figure([.12, .2, .38], null, 'The diver'), pivot = new Node()
  diver.node.position = [0, -.9, 0]; pivot.add(diver.node); root.add(pivot)
  // the water: its face from above, and its cut sides
  const surface = add(surfaceGrid(), material({vertex: surfaceVertex, fragment: surfaceFragment, uniforms: world, cull: 'none', blend: 'alpha', depthWrite: false}), 'The water, moving where it is touched', 10)
  const walls = add(sides(), material({vertex: sideVertex, fragment: sideFragment, uniforms: world, cull: 'back', blend: 'alpha', depthWrite: false}), 'The sea seen through the cut sides of the block', 9)
  void surface; void walls; void backdrop
  let pool = null, applied = 0, last = null, current, start, view, changed = 0
  const posts = piles()
  const solid = (x, z) => bed(x, z) > -.04 || posts.some(([px, pz]) => Math.hypot(px - x, pz - z) < .1)
  const initial = openBath()
  return {root, camera,
    lighting: {background: '#7aa9bf', sky: '#ffffff', ground: '#555555', sun: '#ffffff', intensity: 0, ambient: 0},
    lens: {bloom: .08, threshold: 1.1, exposure: 1, levels: 3, samples: 1, grain: 0},
    /** The water needs the renderer: it lives on the GPU. */
    attach(renderer) {
      pool?.dispose()
      pool = fluid(renderer, {size: 256, extent: [2 * HALF, 2 * HALF], speed: 1.35, calm: .55, rate: 120, solid})
      flat.value = pool.texture; world.tFluid = pool.uniform
      paint.uniforms.tFluid = pool.uniform
      for (const m of [surface.material, walls.material, ...swimmers.map((s) => s.node.material), diver.node.material]) m.uniforms.tFluid = pool.uniform
      applied = 0
    },
    update(p, clock, aspect, cam) {
      p = p?.diver ? p : initial
      const m = mood(p.sun), dt = last === null ? 0 : Math.max(0, Math.min(.1, p.time - last))
      if (last !== null && p.time < last) applied = 0
      last = p.time
      time.value = [p.time, p.wind, 0, 0]
      const l = Math.hypot(...m.sun); sunU.value = [m.sun[0] / l, m.sun[1] / l, m.sun[2] / l, Math.max(.12, Math.min(1, .35 + p.sun * .8))]
      sunColour.value = m.sunColour; sky.value = m.sky; water.value = [...m.water, p.lamps]; top.value = m.top; low.value = m.low
      // the swimmers, heads just out of the water, and their wakes
      swimmers.forEach((s, i) => {
        const w = swimmer(i, p.time)
        s.node.rotation = [Math.PI / 2, w.heading, 0]          // [about x, about y, about z]: lying face down, heading on
        s.node.position = [w.x - Math.sin(w.heading) * 1.55, -.1, w.z - Math.cos(w.heading) * 1.55]
        s.pose.value = [w.stroke, 2, 0, 0]
        if (pool && dt > 0) pool.wake(w.x, w.z, .2, .0035)
      })
      // the diver
      const d = p.diver, pose = d.phase === 'run' || d.phase === 'back' ? 1 : d.phase === 'swim' ? 2 : d.phase === 'air' && p.style === 'bomb' ? 3 : d.phase === 'air' && p.style === 'pike' ? 3 : 0
      const heading = d.phase === 'swim' ? Math.atan2(1.37 - d.x, .55 - d.z) : d.phase === 'back' ? Math.PI * .5 : Math.PI
      pivot.position = [d.x, d.phase === 'swim' || d.phase === 'under' ? d.y : d.y + .9, d.z]
      pivot.rotation = [d.phase === 'swim' ? Math.PI / 2 : d.tilt, heading, 0]
      diver.pose.value = [p.time * (pose === 1 ? 9 : 3), pose, 0, 0]
      if (pool && dt > 0 && (d.phase === 'swim' || d.phase === 'climb' && d.t < .4)) pool.wake(d.x, d.z, .22, .004)
      // the boat rides the swell, and rocks after a big splash
      const kick = p.splashes.filter((s) => p.time - s.at < 4).reduce((a, s) => a + Math.abs(s.h) * 6 * Math.exp(-(p.time - s.at) * 1.1) * Math.sin((p.time - s.at) * 5) / (1 + Math.hypot(s.x - 3.72, s.z + .4)), 0)
      boat.position = [3.72, .02 + .02 * Math.sin(p.time * 1.3) * (.5 + p.wind) + kick * .3, -.4]
      boat.rotation = [.02 * Math.sin(p.time * 1.1) * (.5 + p.wind), .05 + .03 * Math.sin(p.time * .4), .04 * Math.sin(p.time * 1.3 + .7) * (.5 + p.wind) + kick]
      const latest = p.splashes.at(-1)
      splashU.value = latest ? [latest.x, latest.z, p.time - latest.at, latest.kind === 'bomb' ? 1 : latest.kind === 'touch' ? .18 : .45] : [0, 0, 9, 0]
      if (pool) {
        for (const s of p.splashes) if (s.id > applied) { pool.drop(s.x, s.z, s.r, s.h); applied = s.id }
        if (p.wind > .05 && dt > 0) for (let k = 0; k < 3; k++) { const x = (Math.random() - .5) * 7.6, z = (Math.random() - .5) * 7.6; pool.wake(x, z, .3 + Math.random() * .3, (Math.random() - .5) * .006 * p.wind) }
        pool.step(p.paused ? 0 : dt)
        flat.value = pool.texture
      }
      if (!cam) return
      const goal = frames[p.view] || frames.bath
      if (p.view !== view) { start = current; view = p.view; changed = p.time }
      const k = start && !p.soft && !p.paused ? Math.min(1, (p.time - changed) / .8) : 1, e = k * k * (3 - 2 * k)
      current = k < 1 ? goal.map((n, i) => start[i] + (n - start[i]) * e) : goal
      const [yaw, tilt, distance, fov, x, y, z] = current, az = yaw + p.orbit
      const d2 = distance * Math.exp((.5 - p.zoom) * .9) * Math.max(1, 1.05 / Math.max(.3, aspect))
      cam.perspective(fov, aspect, .05, 220)
      cam.place([x + Math.sin(az) * d2 * Math.cos(tilt), y + d2 * Math.sin(tilt), z + Math.cos(az) * d2 * Math.cos(tilt)], [x, y, z])
      backdrop.position = cam.position ? [...cam.position] : [0, 0, 0]
    },
    dispose() { pool?.dispose(); for (const g of geometries) g.dispose() },
  }
}
