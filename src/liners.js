import * as T from 'three'
import { yard } from './quay-mesh.js'

const { PI, cos, sin, abs, max, min } = Math
const white = 0xf4f7f9,
  pearl = 0xe5ecf1,
  silver = 0xabbac4,
  navy = 0x102d46,
  black = 0x172433,
  red = 0xc23b29
const glass = [0x132e45, 0x294e63, 0x183950, 0x1f485f, 0x193b56, 0x38617b, 0x183042]

// Both bows point towards the park (+Z). Dimensions are in the same
// compressed harbour scale as Naka Pier. No separate vertical stretch.
// The restaurant liner retains Luminous Kobe 2's 106:16 hull proportions.
export const berths = [
  { name: 'LUMINOUS KOBE 2', sign: -1, z: -37, length: 71.02, width: 10.72, bridge: -43 },
  { name: 'KOBE   MERIDIAN', sign: 1, z: 8, length: 72, width: 12, bridge: -8 },
]
export function liner(quay, spec) {
  const { name, sign, z, length, width, bridge } = spec,
    green = sign > 0
  const root = new T.Group()
  root.name = name
  root.position.set(sign * (33.59 + width / 2), -1.1, z)
  quay.add(root)
  const { box, rod, post, rail, quad, label, flush } = yard(root)
  const half = length / 2,
    w = width / 2
  const stripe = green ? 0x145946 : 0x125882,
    deck = green ? 0x389374 : 0x448cc2
  const shift = (a, v) => [a[0], a[1] + v, a[2]]
  // Waterplane and sheer line, from the square transom to the flared stem.
  const stations = [
    [-1, 0.72],
    [-0.992, 0.82],
    [-0.967, 0.95],
    [-0.912, 0.986],
    [-0.79, 1],
    [-0.23, 1],
    [0.14, 1],
    [0.42, 1],
    [0.562, 0.982],
    [0.673, 0.919],
    [0.784, 0.767],
    [0.885, 0.534],
    [0.948, 0.287],
    [0.981, 0.107],
    [1, 0.004],
  ]
  function widthAt(u) {
    const k = stations.findIndex(([v]) => v >= u)
    if (k <= 0) return k === 0 ? stations[0][1] * w : 0
    const [a, A] = stations[k - 1],
      [b, B] = stations[k]
    return w * (A + ((B - A) * (u - a)) / (b - a))
  }
  const sheer = (u) => 3.4 + max(0, (u - 0.52) / 0.48) ** 2 * 1.1 + max(0, -u - 0.82) ** 2 * 6
  const hull = (s, u, h) => [
    s * widthAt(u) * (1 - min(1, max(0, (0.7 - h) / 3.1)) * (0.034 + 0.44 * abs(u) ** 5)),
    h,
    u * half -
      max(0, 3.4 - h) * max(0, (u - 0.67) / 0.33) ** 3 * 0.48 +
      max(0, 2.25 - h) * max(0, (-u - 0.73) / 0.27) ** 2 * 0.68,
  ]
  for (let j = 1; j < stations.length; j++) {
    const u = stations[j - 1][0],
      v = stations[j][0],
      a = sheer(u),
      b = sheer(v)
    const bands = [
      [-2.2, -2.2, red],
      [0.095, 0.095, 0x162837],
      [0.335, 0.335, white],
      [a - 0.59, b - 0.59, stripe],
      [a - 0.46, b - 0.46, white],
      [a - 0.34, b - 0.34, stripe],
      [a - 0.16, b - 0.16, white],
      [a, b, white],
    ]
    for (const s of [-1, 1]) {
      for (let i = 1; i < bands.length; i++) {
        const [l, r, c] = bands[i - 1],
          [L, R] = bands[i]
        quad(hull(s, u, l), hull(s, v, r), hull(s, v, R), hull(s, u, L), c)
      }
      const cap = (q, h) => [s * max(0, widthAt(q) - 0.18), h, q * half]
      quad(hull(s, u, a), hull(s, v, b), cap(v, b), cap(u, a), white)
      if (u > 0.43 || v < -0.78) rail(hull(s, u, a), hull(s, v, b), 0.82, 0.023, pearl)
    }
    quad(
      hull(-1, u, a - 0.018),
      hull(1, u, a - 0.018),
      hull(1, v, b - 0.018),
      hull(-1, v, b - 0.018),
      green && u < -0.66 ? 0x91a39e : deck,
    )
    if (j === 1)
      for (let i = 1; i < bands.length; i++) {
        const [h, , c] = bands[i - 1],
          [H] = bands[i]
        quad(hull(-1, u, h), hull(1, u, h), hull(1, u, H), hull(-1, u, H), c)
      }
  }
  rail(hull(-1, -1, sheer(-1)), hull(1, -1, sheer(-1)), 0.88, 0.023)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 33; j++) {
      const u = -0.85 + 0.047 * j,
        x = widthAt(u) + 0.014
      const port = (r, col, offset) =>
        rod([s * (x - 0.08), 1.94, half * u], [s * (x + offset), 1.94, half * u], r, col, 10, false, true)
      port(0.239, silver, 0.02)
      port(0.19, black, 0.036)
    }
    label(name, s * (w + 0.027), 1.01, -2, 11.4, 0.81, (s * PI) / 2)
    for (let i = 0; i < 2; i++) {
      const u = 0.842 + i * 0.036
      rod(
        [s * (widthAt(u) - 0.3), 2.55, half * u],
        [s * (widthAt(u) + 0.016), 2.55, half * u],
        i ? 0.17 : 0.32,
        black,
        12,
        false,
        true,
      )
    }
    for (const u of [-0.902, 0.795]) {
      const x = s * (widthAt(u) - 0.42),
        Z = u * half,
        H = sheer(u)
      box(x, H + 0.068, Z, 0.55, 0.135, 1.33, black)
      for (const k of [-0.35, 0.35]) {
        post(x, H + 0.11, Z + k, 0.38, 0.145, navy)
        post(x, H + 0.46, Z + k, 0.079, 0.189, black)
      }
    }
    post(s * 1.07, 3.75, half * 0.823, 0.68, 0.43, silver)
    post(s * 1.07, 4.34, half * 0.823, 0.14, 0.5, white)
    rod([s * 1.07, 4.06, half * 0.824], [s * 0.7, 4.22, half * 0.902], 0.065, black)
  }
  // A rounded polygonal aft salon, slightly canted side windows and a
  // segmented wraparound windscreen. Each floor has its own edge offsets.
  function salon(y, h, aft, fore, beam, options = {}) {
    const { rake = 0, win = 0.49, stripeColor = stripe, full = false, tint = 0, open = false } = options
    const arc = min(beam * 0.43, (fore - aft) * 0.19)
    const poly = []
    for (const s of [1, -1]) {
      const points = []
      for (let k = 0; k <= 5; k++) {
        const a = (0.5 * PI * k) / 5
        points.push([s * (beam - arc + arc * sin(a)), aft + arc * (1 - cos(a))])
      }
      const n = max(1, Math.round((fore - 1.04 - aft - arc) / (full ? 1.43 : 1.75)))
      for (let i = 1; i <= n; i++) points.push([s * beam, aft + arc + ((fore - 1.04 - aft - arc) * i) / n])
      points.push([s * beam * 0.88, fore - 0.47], [s * beam * 0.56, fore - 0.13], [s * beam * 0.26, fore])
      poly.push(...(s > 0 ? points : points.reverse()))
    }
    const low = 0.27,
      high = 0.27 + win
    function vertex(pt, t, k = 1) {
      const f = (pt[1] - aft) / (fore - aft)
      return [pt[0] * k, y + t * h, pt[1] + rake * t * max(0, (f - 0.61) / 0.39)]
    }
    const centre = [0, y + h, (fore + aft) * 0.5]
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length]
      const A = (t, k) => vertex(a, t, k),
        B = (t, k) => vertex(b, t, k)
      const width = Math.hypot(a[0] - b[0], a[1] - b[1])
      const stripe = (lo, hi, col, lit = false, scale = 1) =>
        quad(A(lo, scale), B(lo, scale), B(hi, scale), A(hi, scale), col, lit)
      stripe(0, 0.061, stripeColor)
      stripe(0.061, low, white)
      const c = (i * i * 23 + i * 17 + tint * 127) % 79
      const side = abs(a[0]) >= beam * 0.998 && abs(b[0]) >= beam * 0.998
      const door =
        side &&
        a[0] * sign < 0 &&
        bridge - z > min(a[1], b[1]) - 0.03 &&
        bridge - z < max(a[1], b[1]) + 0.03 &&
        y === 6.63
      if (door) stripe(0, 0.93, 0x172e3b, false, 1.006)
      else if (open && side && i % 11 < 2) stripe(low, high, white)
      else {
        const glowing = full && c < 41
        stripe(
          low,
          high,
          glowing ? [0xffebc9, 0xf4f5ef, 0xeedfce][i % 3] : glass[(i + tint) % 7],
          glowing ? 'window' : false,
        )
        const postWidth = min(0.24, (full ? 0.055 : 0.115) / max(0.19, width))
        const edge = (t, f) => A(t).map((v, j) => v + (B(t)[j] - v) * f)
        quad(A(low, 1.002), edge(low, postWidth), edge(high, postWidth), A(high, 1.002), full ? pearl : white)
      }
      stripe(high, 0.924, white)
      stripe(0.924, 0.964, silver, false, 1.004)
      stripe(0.964, 1, pearl, false, 1.009)
      quad(A(1), B(1), centre, centre, deck)
    }
  }
  const terrace = (y, a, b, width, depth = 0.18, surface = deck) => {
    const r = width * 0.46,
      start = a + r
    const edge = (s, i) => [s * (width - r + r * sin((i * PI) / 12)), y, a + r * (1 - cos((i * PI) / 12))]
    box(0, y - depth / 2, (start + b) / 2, width * 2, depth, b - start, white)
    box(0, y - 0.002, (start + b) / 2, width * 2, 0.009, b - start, surface)
    for (const s of [-1, 1]) {
      const base = [0, y, start]
      for (let i = 0; i < 6; i++) {
        const p = edge(s, i),
          q = edge(s, i + 1)
        quad(p, q, base, base, surface)
        quad(p, q, shift(q, -depth), shift(p, -depth), white)
        rail(p, q, 0.82, 0.021, white)
      }
      const p = edge(s, 0)
      quad(p, [0, y, a], base, base, surface)
      quad(p, shift(p, -depth), [0, y - depth, a], [0, y, a], white)
      rail(p, [0, y, a], 0.82, 0.021)
      rail(edge(s, 6), [s * width, y, b], 0.82, 0.024)
      for (let i = start + 0.15; i < b - 0.5; i += 2.4) post(s * (width - 0.18), y - 2.86, i, 2.74, 0.067, white)
    }
  }
  const bridgeZ = green ? 16.55 : 18.25
  const lowAft = green ? -21.2 : -30.45,
    topAft = green ? -17.6 : -24.34
  salon(3.4, 3.23, lowAft, 22.5, w - 0.06, { full: true, tint: 1 })
  salon(6.63, 2.76, lowAft + 2.84, 20.92, w - 0.21, { win: 0.565, tint: 2, full: !green, rake: -0.72, open: green })
  salon(9.39, 2.58, topAft, bridgeZ + 1.26, w - 0.69, { win: 0.44, tint: 4, rake: -0.86, open: green })
  salon(11.97, 2.05, bridgeZ - 6.8, bridgeZ + 0.13, w - 1.1, { rake: 0.58, win: 0.466, tint: 5, stripeColor: navy })
  terrace(6.626, lowAft - 2.21, lowAft + 5.6, w - 0.08)
  terrace(9.386, lowAft + 0.64, topAft + 4, w - 0.26)
  for (const s of [-1, 1]) {
    box(s * (w - 0.49), 11.999, bridgeZ - 1.5, 1.48, 0.19, 4.4, white)
    rail([s * (w + 0.22), 12.03, bridgeZ - 3.6], [s * (w + 0.22), 12.03, bridgeZ + 0.53], 0.82, 0.025)
    rail([s * (w - 1.14), 12.03, bridgeZ + 0.53], [s * (w + 0.22), 12.03, bridgeZ + 0.53], 0.82, 0.025)
    box(s * (w + 0.12), 12.65, bridgeZ + 0.47, 0.155, 0.22, 0.15, s < 0 ? 0x13b770 : 0xff3824, 0, true)
    rail([s * (w - 0.39), 9.4, topAft + 4], [s * (w - 0.39), 9.4, bridgeZ], 0.85, 0.021)
    rail([s * (w - 0.94), 11.98, topAft + 2], [s * (w - 0.94), 11.98, bridgeZ - 5.4], 0.86, 0.022)
    rail([s * (w - 0.31), 6.64, 19.8], [s * (w - 0.31), 6.64, 21.7], 0.83, 0.02)
    // Lifeboat davits, survival canisters and a sloping external companionway.
    const boat = (Z, Y) => {
      const x = s * (w - 0.58)
      for (const k of [-1.71, 1.71]) {
        rod([s * (w - 1.31), Y - 0.28, Z + k], [x, Y + 1.57, Z + k], 0.073, pearl)
        rod([x, Y + 1.57, Z + k], [x, Y + 0.81, Z + k], 0.018, navy)
      }
      for (let i = 1; i < 9; i++) {
        const a = (i - 5) / 4,
          b = (i - 4) / 4
        const hull = (u, q, h) => [x + q * 0.6 * Math.sqrt(max(0.01, 1 - u * u)), Y + h + 0.22 * u * u, Z + 2.44 * u]
        for (const d of [-1, 1]) {
          quad(hull(a, d, 0.32), hull(b, d, 0.32), hull(b, d * 0.31, 0.03), hull(a, d * 0.31, 0.03), white)
          quad(hull(a, d, 0.32), hull(b, d, 0.32), hull(b, d * 0.61, 0.92), hull(a, d * 0.61, 0.92), 0xef6925)
        }
        quad(hull(a, -0.61, 0.92), hull(b, -0.61, 0.92), hull(b, 0.61, 0.92), hull(a, 0.61, 0.92), 0xff8a26)
      }
    }
    if (green) {
      boat(-11.4, 11.98)
      boat(-5.69, 11.98)
    }
    // Small bulwark lights and a thin metal return below each glazing band.
    for (const [level, from, to, beam] of [
      [6.36, lowAft + 2.3, 21, w - 0.06],
      [9.13, lowAft + 5.5, 19, w - 0.21],
      [11.7, topAft + 2.3, 17, w - 0.69],
    ]) {
      box(s * (beam + 0.059), level, (from + to) / 2, 0.135, 0.093, to - from, silver)
      for (let u = from + 0.57; u < to - 0.3; u += 2.71)
        box(s * (beam + 0.127), level - 0.005, u, 0.045, 0.08, 0.245, 0xffdf94, 0, true)
    }
    for (let n = 0; n < 5; n++) {
      const Z = 2.1 + n * 1.32
      box(s * (w - 1.46), 12.09, Z, 0.72, 0.22, 1.04, navy)
      rod([s * (w - 1.46), 12.46, Z - 0.52], [s * (w - 1.46), 12.46, Z + 0.52], 0.3, pearl, 10, false, true)
    }
    const x = s * (w - 1.24),
      start = lowAft - 4.84
    for (let k = 0; k < 14; k++) box(x, 3.5 + k * 0.212, start + k * 0.277, 1.08, 0.16, 0.285, pearl)
    for (const a of [-0.5, 0.5]) rail([x + a, 3.58, start], [x + a, 6.55, start + 3.89], 0.78, 0.024)
  }
  if (green) {
    // Open stern working deck. Recessed centre, bollards, non-slip edge.
    box(0, 3.417, -27.64, 7.33, 0.043, 10.58, 0x426c64)
    for (const s of [-1, 1]) {
      box(s * 3.52, 3.451, -27.62, 0.095, 0.02, 10.23, pearl)
      box(0, 3.451, -27.62 + s * 5.11, 7, 0.02, 0.095, pearl)
      rail([s * (w - 0.27), 3.43, -29.3], [s * (w - 0.27), 3.43, -21.3], 0.8)
      box(s * 2.42, 6.15, -21.91, 1.72, 0.7, 1.73, pearl)
      rod([s * 2.4, 6.43, -22.44], [s * 1.95, 7.86, -26.3], 0.144, silver)
    }
  } else {
    terrace(11.975, -25.41, -17.3, w - 1.12, 0.18, 0x75afcf)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        box(s * 2.31, 12.16, -23.55 + 1.31 * i, 1.02, 0.33, 0.64, 0xe0e3da)
        box(s * 2.31, 12.47, -23.84 + 1.31 * i, 1.02, 0.3, 0.09, 0x94aabb)
      }
  }
  // Raked funnel with a contrasting collar, capped uptakes, and route badge.
  const stack = green ? -1 : -11.32
  for (let i = 0; i < 24; i++) {
    const part = (k, dy, scale = 1) => [
      1.57 * scale * cos((k * PI) / 12),
      11.96 + dy,
      stack + 2.44 * scale * sin((k * PI) / 12) - dy * 0.25,
    ]
    for (const [l, h, c] of [
      [0, 0.55, pearl],
      [0.55, 3.81, green ? 0xdfb05b : navy],
      [3.81, 4.08, green ? black : stripe],
      [4.08, 4.4, black],
    ]) {
      quad(part(i, l), part(i + 1, l), part(i + 1, h), part(i, h), c)
    }
    quad(part(i, 4.4), part(i + 1, 4.4), part(i + 1, 4.4, 0), part(i, 4.4, 0), 0x2f3742)
  }
  for (const s of [-1, 1]) {
    rod(
      [s * 1.44, 14.24, stack - 0.59],
      [s * 1.61, 14.24, stack - 0.59],
      0.88,
      green ? navy : 0xdec08b,
      20,
      false,
      true,
    )
    rod(
      [s * 1.59, 14.24, stack - 0.59],
      [s * 1.65, 14.24, stack - 0.59],
      0.53,
      green ? 0xdec08b : navy,
      20,
      false,
      true,
    )
    post(s * 0.52, 16.33, stack - 1.07, 0.47, 0.31, black)
    for (const u of [3.25, 7.56]) {
      box(s * 1.31, 12.34, u, 1.87, 0.72, 2.78, silver)
      for (let k = 0; k < 6; k++) box(s * 1.31, 12.71, u - 1.12 + 0.46 * k, 1.69, 0.06, 0.173, pearl)
    }
  }
  // Navigation mast, radar, lamps and stay cables.
  const mast = bridgeZ - 3.18
  post(0, 14.02, mast, 4.83, 0.098, white)
  for (const s of [-1, 1]) {
    rod([s * 1.16, 14.01, mast], [0, 17.68, mast], 0.077, white)
    rod([s * 2.29, 14.04, mast - 2], [0, 18.8, mast], 0.016, navy, 4)
    post(s * 2.67, 14.02, mast - 0.23, 0.78, 0.204, pearl)
    post(s * 2.67, 14.77, mast - 0.23, 0.5, 0.373, white)
    post(s * 1.61, 16.64, mast, 0.21, 0.074, 0xffe6aa, 8, true)
  }
  box(0, 16.58, mast, 3.47, 0.11, 0.14, pearl)
  const points = [
    [0, 5.64, -half + 0.34],
    [0, 15.95, stack],
    [0, 18.63, mast],
    [0, 8.52, half * 0.92],
  ]
  for (let k = 1; k < points.length; k++) {
    const A = points[k - 1],
      B = points[k]
    const p = (t) => [0, A[1] * (1 - t) + B[1] * t - 0.62 * sin(PI * t), A[2] * (1 - t) + B[2] * t]
    const n = Math.ceil((B[2] - A[2]) / 1.08)
    for (let j = 0; j < n; j++) {
      const a = p(j / n),
        b = p((j + 1) / n)
      rod(a, b, 0.014, navy, 4)
      box(0, a[1] - 0.074, a[2], 0.104, 0.137, 0.104, 0xffebad, 0, true)
    }
  }
  box(0, 17.81, mast, 2.02, 0.175, 0.33, white)
  post(0, 18.8, mast, 0.18, 0.091, 0xff7f58, 8, true)
  post(0, 4.09, half * 0.92, 4.54, 0.071, white)
  post(0, sheer(-1), -half + 0.34, 5.64 - sheer(-1), 0.051, white)
  const daylight = flush()
  function update(t, day) {
    // Mooring lines have enough slack for this small swell.
    root.position.y = -1.1 + 0.034 * sin(t * 0.97 + sign)
    root.rotation.z = 0.0027 * sin(t * 0.67 + sign)
    root.rotation.x = 0.0012 * sin(t * 0.54 + sign)
    daylight(day)
  }
  const bollards = [-0.902, 0.795].map((u) => [
    root.position.x - sign * (widthAt(u) - 0.42),
    sheer(u) - 0.71,
    z + u * half,
  ])
  return { root, update, bollards }
}
