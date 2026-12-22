import * as T from 'three'
import { randomize } from './surfaces.js'

// Orthographic near side. The sky shader supplies limb darkening and phase.
export function makeLunar() {
  const size = 256,
    half = size / 2,
    rand = randomize(19690720)
  const field = new Float32Array(size * size),
    rock = new Uint8ClampedArray(field.length)
  const grit = Float32Array.from(field, () => rand() * 2 - 1)
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y)
    const row = (j & 255) << 8,
      next = ((j + 1) & 255) << 8,
      a = i & 255,
      b = (i + 1) & 255
    const u = x - i,
      v = y - j
    return (1 - v) * (grit[row + a] * (1 - u) + grit[row + b] * u) + v * (grit[next + a] * (1 - u) + grit[next + b] * u)
  }
  // Foreshorten surface features along the radial axis near the limb.
  function stamp(x, y, r, draw) {
    const z = Math.sqrt(Math.max(0.02, 1 - x * x - y * y)),
      s = 1 / (z * (1 + z))
    const a = (1 + x) * half - 0.5,
      b = (1 + y) * half - 0.5,
      w = r * half
    for (let j = Math.max(0, Math.ceil(b - w)); j <= b + w && j < size; j++) {
      for (let i = Math.max(0, Math.ceil(a - w)); i <= a + w && i < size; i++) {
        const dx = (i - a) / w,
          dy = (j - b) / w,
          k = (dx * x + dy * y) * s
        const u = dx + k * x,
          v = dy + k * y,
          d = u * u + v * v
        if (d < 1) draw(j * size + i, d, u, v)
      }
    }
  }
  // Overlapping basalt basins, from Procellarum and Imbrium to Crisium.
  for (const [x, y, r] of [
    [-0.76, 0.25, 0.29],
    [-0.72, 0.01, 0.235],
    [-0.55, 0.26, 0.235],
    [-0.31, 0.57, 0.3],
    [-0.04, 0.57, 0.09],
    [-0.22, 0.84, 0.055],
    [-0.1, 0.84, 0.069],
    [0.04, 0.84, 0.088],
    [0.21, 0.83, 0.057],
    [-0.32, 0.07, 0.195],
    [-0.47, -0.11, 0.15],
    [-0.27, -0.35, 0.171],
    [-0.62, -0.39, 0.15],
    [-0.64, -0.23, 0.08],
    [-0.15, -0.2, 0.09],
    [-0.083, 0.018, 0.065],
    [0.055, 0.22, 0.105],
    [0.27, 0.45, 0.196],
    [0.44, 0.18, 0.18],
    [0.56, 0.096, 0.13],
    [0.59, 0.23, 0.095],
    [0.8, 0.292, 0.129],
    [0.75, -0.11, 0.158],
    [0.64, -0.068, 0.08],
    [0.55, -0.272, 0.103],
  ]) {
    stamp(x, y, r * 1.55, (i, d) => {
      field[i] = Math.max(field[i], 1 - d)
    })
  }
  for (let y = 0, i = 0; y < size; y++)
    for (let x = 0; x < size; x++, i++) {
      const a = noise(x / 14, y / 14),
        b = noise(x / 5, y / 5),
        c = noise(x / 2.4, y / 2.4)
      const u = x + Math.round(7 * a + 3 * b + 1.7 * c)
      const v = y + Math.round(8 * noise(y / 13, x / 13) + 4 * noise(y / 4, x / 4))
      const basin = field[(u & 255) + ((v & 255) << 8)]
      const basalt = T.MathUtils.smoothstep(basin + 0.22 * a + 0.2 * b + 0.15 * c + 0.1 * grit[i], 0.37, 0.8)
      rock[i] = 193 - 101 * basalt + 12 * noise(x / 29, y / 29) + 9 * b + 10 * c + 16 * grit[i]
    }
  // Impact ejecta. Bright radial streaks are longest around Tycho.
  function crater(x, y, r, rays = 0) {
    for (let k = 0; k < rays; k++) {
      const angle = rand() * Math.PI * 2,
        dx = Math.cos(angle),
        dy = Math.sin(angle)
      const span = (1 + rand() ** 2 * rays * 0.7) * r * half
      for (let t = 0; t < span; t += 0.72) {
        const width = 0.8 + t * 0.034
        const side = (rand() - 0.5) * width
        const i = Math.floor((1 + x) * half + dx * t + dy * side),
          j = Math.floor((1 + y) * half + dy * t - dx * side)
        if (i >= 0 && i < size && j >= 0 && j < size) rock[j * size + i] += 66 * (1 - t / span) * rand()
      }
    }
    stamp(x, y, r * 1.8, (i, d, u, v) => {
      const rim = Math.max(0, 1 - 5 * Math.abs(d - 0.32))
      const relief = rock[i] < 145 && !rays ? 0.35 : 1
      rock[i] += relief * (rim * 52 + (1 - d) * (rays ? 35 : 8) + (d < 0.3 ? 95 * (u - v) - 26 : 0))
    })
  }
  for (let k = 0; k < 1400; k++) {
    const x = rand() * 2 - 1,
      y = rand() * 2 - 1
    if (x * x + y * y < 1) crater(x, y, 0.004 + rand() ** 6 * 0.021)
  }
  crater(-0.14, -0.69, 0.03, 42)
  crater(-0.34, 0.17, 0.035, 22)
  crater(-0.59, 0.14, 0.017, 17)
  crater(-0.71, 0.4, 0.018, 15)
  crater(-0.095, 0.79, 0.031)
  const map = new T.DataTexture(new Uint8Array(rock.buffer), size, size, T.RedFormat)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
