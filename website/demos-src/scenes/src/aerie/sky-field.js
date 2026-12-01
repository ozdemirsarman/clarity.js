import { Texture } from '@clarity-js/gl'

// Each cell stores a 3-D water density and two different paths through that
// density towards the sun. Terrain and camera are always in the same world space.
const width = 144,
  height = 48,
  period = 112,
  base = -10,
  top = 12
const cell = period / width,
  cellY = (top - base) / height
const wrap = (n) => ((n % width) + width) % width
const index = (x, y, z) => (z * height + y) * width + x

export function cloudWater() {
  const volume = new Float32Array(width * height * width)
  let seed = 406873
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function puff(cx, cy, cz, rx, ry, rz, turn) {
    const r = Math.max(rx, rz),
      sine = Math.sin(turn),
      cosine = Math.cos(turn)
    const startX = Math.floor((cx - r) / cell),
      endX = Math.ceil((cx + r) / cell)
    const startZ = Math.floor((cz - r) / cell),
      endZ = Math.ceil((cz + r) / cell)
    const startY = Math.max(0, Math.floor((cy - ry - base) / cellY)),
      endY = Math.min(height - 1, Math.ceil((cy + ry - base) / cellY))
    for (let iz = startZ; iz <= endZ; iz++) {
      const dz = (iz + 0.5) * cell - cz,
        z = wrap(iz)
      for (let ix = startX; ix <= endX; ix++) {
        const dx = (ix + 0.5) * cell - cx,
          x = wrap(ix)
        const a = (dx * cosine + dz * sine) / rx,
          b = (dz * cosine - dx * sine) / rz
        const horizontal = 1 - a * a - b * b
        if (horizontal <= 0) continue
        for (let iy = startY; iy <= endY; iy++) {
          const dy = (base + (iy + 0.5) * cellY - cy) / ry
          const d = Math.max(0, Math.min(1, (horizontal - dy * dy) * 1.53)),
            at = index(x, iy, z)
          // Soft union lets little turrets still grow into their neighbours.
          volume[at] = Math.max(volume[at], d) + Math.min(volume[at], d) * 0.012
        }
      }
    }
  }
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 7; i++) {
      const cx = ((i + 0.18 + 0.67 * random()) * period) / 7,
        cz = ((j + 0.13 + 0.74 * random()) * period) / 7
      const size = 5.7 + random() * 5.0,
        crown = -0.8 + 5.25 * Math.pow(random(), 1.4),
        turn = random() * 6.28
      puff(cx, -4.2, cz, size * 1.53, 5.0, size * 1.22, turn)
      puff(cx, crown - 2.8, cz, size * 0.82, 4.4 + random() * 1.5, size * 0.84, turn)
      const count = 6 + Math.floor(random() * 4)
      for (let k = 0; k < count; k++) {
        const a = (k * 6.283) / count + random() * 0.64,
          r = size * (0.41 + 0.43 * random())
        const s = size * (0.35 + 0.3 * random()),
          px = cx + Math.cos(a) * r,
          pz = cz + Math.sin(a) * r
        const cy = crown - 2.3 - (r / size) * 1.3 + random() * 2.1
        puff(px, cy, pz, s, 2.3 + s * 0.42, s * (0.8 + random() * 0.36), a)
        for (let l = 0; l < 4; l++) {
          const a2 = a + random() * 5.8,
            r2 = s * (0.36 + 0.42 * random()),
            w = s * (0.32 + 0.21 * random())
          puff(
            px + Math.cos(a2) * r2,
            cy + 1.23 + random() * s * 0.36,
            pz + Math.sin(a2) * r2,
            w,
            1.2 + w * 0.45,
            w * (0.8 + 0.31 * random()),
            a2,
          )
        }
      }
    }
  const pixels = new Uint8Array(volume.length * 4)
  const shade = (x, y, z, steps) => {
    let tau = 0
    for (const [dx, dy, dz, w] of steps) {
      if (y + dy >= height) continue
      tau += volume[index(wrap(x + dx), Math.max(0, y + dy), wrap(z + dz))] * w
    }
    return 255 * Math.exp(-tau * 0.21)
  }
  function path(direction) {
    const lengths = [0.82, 2.0, 3.8, 6.3, 10, 15.4, 23, 34]
    return lengths.map((d, i) => [
      Math.round((direction[0] * d) / cell),
      Math.round((direction[1] * d) / cellY),
      Math.round((direction[2] * d) / cell),
      d - (lengths[i - 1] || 0),
    ])
  }
  const dawn = path([-0.423, 0.158, -0.892]),
    noon = path([-0.41, 0.6, -0.684])
  for (let z = 0; z < width; z++)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const at = index(x, y, z),
          i = at * 4,
          density = volume[at]
        pixels[i] = Math.min(255, Math.round(density * 255))
        pixels[i + 1] = density > 0.004 ? shade(x, y, z, dawn) : 255
        pixels[i + 2] = density > 0.004 ? shade(x, y, z, noon) : 255
        pixels[i + 3] = 255
      }
  return new Texture({
    width,
    height,
    depth: width,
    data: pixels,
    format: 'rgba8',
    filter: 'linear',
    wrap: 'repeat',
  })
}

// Orthographic optical-depth maps of the archipelago seen from the low and
// high sun. Projecting cloud samples through the maps lets airborne rock cast
// its shadow across the cloud below and several island lengths downwind.
export function islandShadow(islands) {
  const n = 300,
    extent = 450,
    data = new Uint8Array(n * n * 4)
  const directions = [
    [-0.423, 0.158, -0.892],
    [-0.41, 0.6, -0.684],
  ]
  for (let band = 0; band < directions.length; band++) {
    const [lx, ly, lz] = directions[band]
    for (const site of islands) {
      const { x, y, z, r, aspect } = site
      for (let layer = 0; layer <= 15; layer++) {
        const q = layer / 15,
          h = y + r * (-1.27 + q * 1.41),
          cx = x + ((2 - h) * lx) / ly,
          cz = z + ((2 - h) * lz) / ly
        const radius = r * (0.17 + 0.83 * Math.pow(q, 0.62)),
          rz = radius * aspect,
          blur = 0.85 + (0.048 * Math.abs(h - 2)) / ly
        const x0 = Math.max(0, Math.floor((0.5 + (cx - radius - blur * 2) / extent) * n)),
          x1 = Math.min(n - 1, Math.ceil((0.5 + (cx + radius + blur * 2) / extent) * n))
        const z0 = Math.max(0, Math.floor((0.5 + (cz - rz - blur * 2) / extent) * n)),
          z1 = Math.min(n - 1, Math.ceil((0.5 + (cz + rz + blur * 2) / extent) * n))
        for (let iz = z0; iz <= z1; iz++)
          for (let ix = x0; ix <= x1; ix++) {
            const dx = ((ix + 0.5) / n - 0.5) * extent - cx,
              dz = ((iz + 0.5) / n - 0.5) * extent - cz
            const dist =
              (Math.sqrt((dx * dx) / (radius * radius) + (dz * dz) / (rz * rz)) - 1) * Math.min(radius, rz)
            const a = Math.max(0, Math.min(1, 0.56 - dist / (2.2 * blur))),
              k = (iz * n + ix) * 4 + band
            data[k] = Math.max(data[k], Math.round(a * a * (3 - 2 * a) * 255))
          }
      }
    }
  }
  return new Texture({ width: n, height: n, format: 'rgba8', filter: 'linear', wrap: 'clamp', data })
}
