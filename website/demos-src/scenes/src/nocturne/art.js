import { Node, makeVolume } from '@clarity-js/gl'
import { createCat } from './cat.js'
import { dustField, floorField, trackField } from './stage-field.js'
import { makeReflection } from './stage-reflection.js'

const colours = [
  [0.028, 1.0, 0.33],
  [1, 0.47, 0.08],
  [0.58, 0.23, 1],
]
const coloursOfMist = [
  [0.018, 0.26, 0.09],
  [0.32, 0.13, 0.032],
  [0.145, 0.07, 0.27],
]
const camera = { fov: 36, near: 0.045, far: 75, position: [2.5, 1.25, -2.7], lookAt: [0, 0.65, 0] }
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

function makeMist() {
  // A sampled density field folds a thin thermal plume around a larger hollow
  // pocket. Soft edges keep the two cubic support volumes out of the picture.
  const cloud = makeVolume([48, 32, 40], (x, y, z) => {
    const dx = (x - 0.5) * 2,
      dy = (y - 0.5) * 2,
      dz = (z - 0.5) * 2,
      edge = Math.max(0, 1 - dx * dx) * Math.max(0, 1 - dy * dy) * Math.max(0, 1 - dz * dz)
    const lift = 0.34 + 0.17 * Math.sin(5.7 * x + 1.6 * Math.sin(z * 5)) + 0.11 * Math.cos(z * 7 - x * 3.4)
    const fold = y - lift,
      wrap = dz + 0.27 * Math.sin(6 * x + 5 * fold)
    const wisp = Math.exp(-28 * fold * fold - 3.8 * wrap * wrap)
    const cells =
      0.64 +
      0.15 * Math.sin(12 * x + 3 * Math.cos(6 * z + 8 * y)) +
      0.13 * Math.cos(13 * z + 10 * x * x) +
      0.08 * Math.sin(20 * y + 3 * Math.sin(7 * x))
    const filaments =
      0.52 +
      0.48 *
        Math.sin(
          12 * x +
            11 * z +
            17 * y +
            2.7 * Math.sin(6.8 * z + 2 * Math.sin(x * 9)) +
            1.7 * Math.sin(13 * x - 7 * z),
        )
    const furrow = 0.25 + 0.75 * filaments * filaments
    return Math.max(0, edge * wisp * cells * furrow)
  })
  return {
    data: cloud,
    beams: [
      { id: 0, name: 'Laminar field mist' },
      { id: 1, name: 'Low phosphor vapour' },
    ],
    steps: 22,
    sunSteps: 0,
    density: 1.7,
    settings(p = {}) {
      const x = p.x || 0,
        z = p.z || 0,
        t = p.time || 0,
        colour = coloursOfMist[p.palette] || coloursOfMist[0]
      // The plumes occupy the field itself. A changing eye angle reveals the
      // space between the banks and the points drifting in front of them.
      return [
        {
          position: [x - 1.2, 0.17, z + 1.67],
          rotation: [0, 0.41, 0.03],
          offset: [-3.2, -0.6, -0.95],
          scale: [6.4, 2.28, 1.9],
          color: colour,
          opacity: 0.32 + 0.05 * Math.sin(t * 0.36),
        },
        {
          position: [x + 0.68, -0.03, z - 1.65],
          rotation: [0, -0.62, 0.04],
          offset: [-2.3, -0.36, -0.81],
          scale: [4.6, 1.2, 1.62],
          color: colour,
          opacity: 0.215 + 0.038 * Math.cos(t * 0.41),
        },
      ]
    },
  }
}

export function sculpt() {
  const root = new Node(),
    cat = createCat(),
    catAnchor = new Node()
  const uniforms = {
    uLab: { value: [0, 0, 0, 0] },
    uCat: { value: [0, 0, 0, 0.5] },
    uBeam: { value: colours[0] },
    uBeacon: { value: [0, 0, 0, 0] },
    uWave: { value: [0, 0, 0, 0] },
  }
  catAnchor.name = 'Living phosphor specimen'
  catAnchor.add(cat.node)
  const mirror = makeReflection(catAnchor),
    floor = floorField(uniforms),
    dust = dustField(uniforms),
    tracks = trackField(uniforms)
  root.add(floor, mirror.node, catAnchor, tracks.root, dust)
  let last = -1,
    filteredHeading = 0,
    lastPulse = 0
  function update(p = {}, clock = 0, aspect = 1, cam) {
    const time = p.time ?? clock,
      x = p.x ?? 0,
      z = p.z ?? 0,
      h = p.heading ?? 0
    const dt = clamp(time - last, 0, 0.1)
    if (last < 0 || time < last - 0.01) filteredHeading = h
    else
      filteredHeading +=
        Math.atan2(Math.sin(h - filteredHeading), Math.cos(h - filteredHeading)) * (1 - Math.exp(-dt * 5.4))
    last = time
    const palette = p.palette ?? 0,
      charge = p.charge ?? 0.48
    uniforms.uLab.value = [time, palette, p.activity || 0, p.pace || 0]
    uniforms.uCat.value = [x, z, h, charge]
    uniforms.uBeam.value = colours[palette] || colours[0]
    if (p.pulses !== undefined && p.pulses !== lastPulse) {
      uniforms.uWave.value = [x, z, time, 1]
      lastPulse = p.pulses
    }
    catAnchor.position = [x, 0, z]
    catAnchor.rotation = [0, -h, 0]
    const portraitAngle = filteredHeading - 0.63 + (p.orbit || 0)
    const relative = Math.atan2(Math.sin(h - portraitAngle), Math.cos(h - portraitAngle))
    const observerTurn =
      (p.view ?? 0) === 0 && p.mode !== 'lure'
        ? clamp(relative * 0.7, -0.34, 0.34) * Math.max(0, Math.cos(relative * 0.68))
        : 0
    cat.update({ ...p, time, observerTurn })
    tracks.update(p, time)
    if (cam && !p.drawing) {
      const view = p.view ?? 0,
        orbit = p.orbit || 0,
        zoom = clamp(p.zoom ?? 0.5, 0, 1),
        tilt = p.tilt || 0
      const slender = Math.max(1, 0.81 / Math.max(0.48, aspect))
      let distance,
        angle,
        elevation,
        targetX = x,
        targetZ = z,
        height,
        bias
      if (view === 2) {
        distance = (7.05 - 2.6 * zoom) * Math.max(1, 1 / aspect)
        angle = -0.61 + orbit
        elevation = 1.17 + tilt * 0.19
        height = 0.07
        bias = 0
        if (p.route?.length > 1) {
          const xs = [x, ...p.route.map((q) => q.x)],
            zs = [z, ...p.route.map((q) => q.z)]
          const extentX = Math.max(...xs) - Math.min(...xs),
            extentZ = Math.max(...zs) - Math.min(...zs)
          targetX = (Math.min(...xs) + Math.max(...xs)) * 0.5
          targetZ = (Math.min(...zs) + Math.max(...zs)) * 0.5
          distance = Math.max(
            distance,
            ((1 + 0.08 * (0.5 - zoom)) * (Math.hypot(extentX, extentZ) + 1.6)) / (0.85 * Math.min(1, aspect)),
          )
        } else if (p.lure) {
          targetX += (p.lure.x - x) * 0.16
          targetZ += (p.lure.z - z) * 0.16
        }
      } else if (view === 1) {
        distance = (5.5 - 2.1 * zoom) * slender
        angle = filteredHeading - 1.28 + orbit
        elevation = 0.29 + tilt * 0.24
        height = 0.63
        bias = 0.025
      } else {
        distance = (4.12 - 1.22 * zoom) * slender
        angle = portraitAngle
        elevation = 0.205 + tilt * 0.22
        height = 0.65
        bias = 0.067
      }
      if (view !== 2) {
        // In a square or upright frame the long tail needs more room when the
        // animal turns broadside. Preserve the chosen close-up at high zoom.
        const flank = Math.abs(Math.sin(angle - h)),
          front = Math.abs(Math.cos(angle - h))
        const projectedSpan = 3.06 * flank + 0.56 * front
        const fit = projectedSpan / (0.92 * aspect * 2 * Math.tan((36 * Math.PI) / 360))
        distance = Math.max(distance, fit * (1.12 - 0.29 * zoom))
        const recenter = 0.32 * flank * flank
        targetX -= recenter * Math.cos(h)
        targetZ -= recenter * Math.sin(h)
      }
      const horizontal = distance * Math.cos(elevation),
        fov = view === 2 ? 47 : 36
      const shift = aspect > 1.12 ? 2 * distance * Math.tan((fov * Math.PI) / 360) * aspect * bias : 0
      targetX -= Math.sin(angle) * shift
      targetZ += Math.cos(angle) * shift
      cam.perspective(fov, aspect, camera.near, camera.far)
      cam.place(
        [
          targetX + horizontal * Math.cos(angle),
          Math.max(0.28, height + distance * Math.sin(elevation)),
          targetZ + horizontal * Math.sin(angle),
        ],
        [targetX, height, targetZ],
      )
    }
    mirror.update(cam, time)
  }
  return {
    root,
    camera,
    volume: makeMist(),
    lighting: {
      background: '#02060a',
      sky: '#a7e9db',
      ground: '#122b2e',
      sun: '#b4ffee',
      ambient: 0.65,
      intensity: 1.45,
      position: [3, 5, -4],
    },
    lens: { bloom: 0.32, threshold: 0.69, levels: 4, exposure: 1.04, grain: 0 },
    update,
    dispose() {
      cat.dispose()
      floor.geometry.dispose()
      dust.geometry.dispose()
      tracks.dispose()
    },
  }
}
