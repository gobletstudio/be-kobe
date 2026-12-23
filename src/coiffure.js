import * as T from 'three'
import { handheld } from './raster.js'

// One shared head of hair per cut. Positions below are in millimetres.
// The locks are lenticular sweeps, with slim tapered strokes following
// each lock's own curvature. They batch into the scalp's geometry.
const cuts = new Map()
// Order matches the independent face selectors. The silhouette is controlled
// by nape length, exposed forehead, crown part, temple length, end wave,
// root volume and gathering. Dimensions in mm, except angular parameters.
const designs = [
  ['lob', 'classic', 161, 0, -14, 142, 0, 0],
  ['long', 'split', 218, 16, -5, 148, 5, 1],
  ['bob', 'blunt', 116, 5, 1, 105, -4, 2],
  ['part', 'arch', 0, 10, -13, 83, 1, 1, 'high'],
  ['long', 'side', 246, 5, 16, 154, 14, 4],
  ['sweep', 'pixie', 0, 14, -12, 51, 1, 1],
  ['bob', 'veil', 145, 1, 9, 121, 15, 5],
  ['part', 'split', 0, 23, 2, 80, 0, 1, 'knot'],
  ['long', 'blunt', 230, 9, -2, 162, -3, 0],
  ['part', 'wispy', 0, 4, 7, 97, 0, 1, 'low'],
  ['long', 'arch', 260, 14, 15, 116, 2, 4],
  ['bob', 'split', 101, 5, -4, 94, 12, 1],
  ['crop', 'side', 0, 8, 17, 65, 0, 0],
  ['part', 'veil', 0, 13, -6, 71, 0, 2, 'side'],
  ['long', 'wispy', 192, 2, -7, 148, 11, 2, 'half'],
  ['bob', 'side', 151, 8, -16, 140, -6, 1],
  ['part', 'blunt', 0, 11, 1, 74, 0, 1, 'twist'],
  ['part', 'pixie', 0, 6, 11, 93, 0, 3, 'roll'],
  ['long', 'split', 249, 6, 5, 174, 17, 5],
  ['bob', 'arch', 126, 23, -15, 87, 7, 0],
  // Men
  ['sweep', 'side', 0, 17, 13, 36, 0, 0],
  ['crop', 'lift', 0, 34, -12, 24, 0, 3],
  ['crop', 'rough', 0, 9, 4, 39, 0, 6],
  ['sweep', 'split', 0, 5, 3, 54, 0, 3],
  ['crop', 'blunt', 0, 16, 0, 36, 0, -1],
  ['sweep', 'arch', 0, 29, -19, 28, 0, 1],
  ['part', 'side', 0, 2, -13, 65, 0, 3],
  ['crop', 'crew', 0, 38, 0, 16, 0, -3],
  ['crop', 'pixie', 0, 24, 13, 30, 0, 4],
  ['part', 'veil', 0, 7, 4, 57, 0, 5],
  ['sweep', 'lift', 0, 23, 15, 43, 0, 5],
  ['bob', 'split', 87, 21, -3, 71, 5, 2],
  ['crop', 'rough', 0, 36, -6, 26, 0, 1],
  ['crop', 'arch', 0, 37, 18, 22, 0, -2],
  ['sweep', 'wispy', 0, 11, -9, 36, 0, 5],
  ['part', 'split', 0, 27, 5, 53, 0, 0, 'roll'],
  ['bob', 'pixie', 98, 3, -5, 58, 11, 3],
  ['crop', 'side', 0, 29, -11, 23, 0, -2],
  // Children
  ['part', 'blunt', 0, 8, 0, 58, 0, 1, 'tails'],
  ['crop', 'rough', 0, 13, 9, 35, 0, 3],
  ['bob', 'veil', 110, 4, -5, 96, 8, 2],
  ['crop', 'lift', 0, 29, 13, 25, 0, 2],
  ['part', 'split', 0, 13, 4, 62, 0, 1, 'twins'],
  ['crop', 'blunt', 0, 19, -2, 33, 0, 3],
  ['part', 'arch', 0, 17, -15, 67, 0, 2, 'high'],
  ['sweep', 'side', 0, 5, 11, 44, 0, 1],
  ['long', 'wispy', 163, 6, -3, 92, 5, 1],
  ['part', 'pixie', 0, 7, 8, 57, 0, 4],
  ['part', 'veil', 0, 12, 4, 74, 0, 1, 'braids'],
  ['crop', 'crew', 0, 28, -8, 24, 0, 1],
]
export function haircut(style = 'part') {
  const key = style
  if (cuts.has(key)) return cuts.get(key)
  if (key === 0) return haircut('lob')
  const design = Number.isInteger(key) ? designs[key] : null
  if (design) style = design[0]
  const [, mode, length, baseRise, part, temple, ripple = 0, volume = 0, gather] = design || []
  const { sin, cos, PI, sqrt, abs, pow, max, min, exp } = Math,
    TAU = PI * 2
  const { lerp, smoothstep: ss, clamp } = T.MathUtils
  const crop = style === 'crop',
    swept = style === 'sweep',
    hat = style === 'hat'
  const lob = style === 'lob',
    bob = style === 'bob',
    long = style === 'long'
  const tied = style === 'part',
    fall = design ? length : lob ? 161 : bob ? 111 : long ? 215 : 0
  const tucked = lob || tied || swept
  const mirror = bob || swept ? -1 : 1
  const points = [],
    rgb = [],
    idx = [],
    light = []
  const bend = (a, b, c, d, t) => {
    const s = 1 - t
    return s * s * (s * a + 3 * t * b) + t * t * (3 * s * c + t * d)
  }
  const gaussian = (s) => exp(-s * s)
  const shake = (n) => 0.5 + 0.5 * sin(n * 1487.73 + 731.429)
  function surface(n, m, get, flip = false) {
    // Only decimate along the lock. The cross section has a fixed sample table.
    if (handheld && n >= 10) n = max(8, Math.ceil(n * 0.55))
    const first = points.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [x, y, z, k, l = 0, hue = 0] = get(i / n, j / m, j)
        points.push(x * 0.001, y * 0.001, z * 0.001)
        rgb.push(k * (1 - 0.165 * hue), k * (1 + 0.05 * hue), k * (1 + 0.14 * hue))
        light.push(l)
        if (!i || !j) continue
        const b = first + i * (m + 1) + j,
          a = b - m - 1
        if (flip) idx.push(a - 1, b - 1, a, a, b - 1, b)
        else idx.push(a - 1, a, b - 1, a, b, b - 1)
      }
  }
  const shift = design ? part : lob ? -14 : bob ? -4 : swept ? -9 : 2
  const dome = (y) => sqrt(max(0, 1 - ((max(y, 4) - 12) / 122) ** 2))
  const polar = (a, y, r, c, l = 0, h = 0) => {
    // Spread the roots along a shallow diagonal part instead of pinching
    // all the strands into a single point at the top of the head.
    const part = ss(y, 90, 134),
      x = sin(a) * r,
      z = cos(a) * r * 1.099
    const dz = part * cos(a) * (fall ? 22 : 15)
    const dx = (lob ? -0.093 : 0.216) * dz
    const rise = (fall ? 4.4 : 2.8) * part * ss(abs(x), 0, 20)
    const scalp = y + rise - (dx * (2 * x + dx) + dz * (2 * z + dz)) * 0.0045
    return [x + dx + shift * ss(y, 82, 134), scalp, z + dz - 5, c, l, h]
  }
  // The roots show only where adjacent locks separate. The dark core is
  // kept inside the outer layers, leaving room to model a real part.
  surface(18, 52, (t, v) => {
    const a = (v - 0.5) * TAU
    const border =
      mode === 'lift'
        ? 85 - 158 * ss(abs(a), 0.254, 2.13)
        : lob
          ? 55 - 129 * ss(abs(a), 0.323, 1.94)
          : 45 - 126 * ss(abs(a), 0.41, 2.21)
    const h = (1 - t) * Math.acos((border - 12) / 120.45)
    const y = 12 + 120.45 * cos(h)
    const r = (95.5 + 0.81 * cos(a * 17 + 3 * t)) * sin(h) * (1 - 0.062 * (1 - ss(t, 0, 0.08)))
    return polar(a, y, r, 0.44 + 0.31 * ss(y, -6, 75) + 0.08 * cos(13 * a + 3 * t), 0, 0.1)
  })

  const normal = [
    1, 0.972, 0.84, 0.617, 0.379, 0.16, -0.089, -0.32, -0.534, -0.745, -0.91, -0.982, -1, -0.91, -0.2, 0.79, 1,
  ]
  const lightSection = [1, 0.906, 0.55, 0.061, -0.48, -0.88, -1, -0.62, 0.69, 1]
  const fineSection = [1, 0.51, -0.58, -1, 0, 1]
  const depth = (q) => pow(max(0.00001, 1 - q * q), 0.71) * (0.984 + 0.208 * q - 0.046 * cos(q * 6.7))
  let serial = 0
  // A lock runs from the crown to the nape, temple or forehead. Width,
  // curvature and radial lift are independent, so locks can pass over
  // each other and separate at their ends.
  function lock(path, tip, width, lift, opts = {}) {
    const id = serial++
    const {
      root = 133.8,
      thin = false,
      strand = false,
      fringe = false,
      side = false,
      back = false,
      bank = 0,
      facing = 1,
      curl = 0,
      flick = 0,
      ink = 1,
      spec = 1,
      stroke = 0,
      flare = 0,
      taper = fringe ? 2.43 : 4.26,
      flow = 0,
    } = opts
    const phase = 1.167 * id
    const section =
      strand || (design && thin) ? fineSection : design || thin || (!lob && !fringe) ? lightSection : normal
    const limit = section === normal ? 12 : section === lightSection ? 6 : 3
    const count = design
      ? ripple
        ? strand
          ? 18
          : thin
            ? 21
            : 23
        : strand
          ? 13
          : thin
            ? 14
            : 18
      : strand
        ? 24
        : thin
          ? 24
          : lob
            ? 31
            : 23
    const arc = fringe ? 1.48 : 1.62
    const hAt = (t) => lerp(root, tip, pow(t, arc))
    const rootOf = (h) => pow(clamp((root - h) / (root - tip), 0, 1), 1 / arc)
    const shineAt = 76 + 6 * sin(phase) + 5 * cos(path[2] * 3)
    const k = shake(id) * 0.273 + 0.849
    const form = (t, q, b, offset = 0) => {
      const y = hAt(t),
        under = ss(-y, 5, max(12, -tip))
      const slip = 1 - ss(y, 112, 134)
      const stem = ss(t, 0, 0.3)
      const spread =
        width *
        (0.55 + 0.45 * stem) *
        pow(max(0.000001, 1 - pow(t, taper)), lob && back ? 0.75 : lob && side ? 0.842 : thin ? 1.26 : 1.06)
      const wave = ripple && fall ? ss(-y, -14, 214) : 0
      const a =
        bend(...path, t) +
        facing * q * spread +
        flow * ss(t, 0.59, 1) +
        (side || back ? ripple * 0.004 * sin(wave * TAU) * sin(phase) : 0)
      const h = y + bank * q * spread * slip
      const lift0 = lerp(0.45, 1, slip) * (lift + volume) + 2.1 * sin(t * PI)
      const body = (strand ? 0.74 : thin ? 2.49 : fringe ? 5.28 : 6.28) * pow(max(0.00001, 1 - pow(t, 5)), 0.91)
      const twist = 0.34 * sin(phase + 5 * t)
      const ridges = body * (b + twist * q * (1 - q * q))
      const shape = (back || side) && fall ? under * (curl * under + flick * sin(PI * under)) : 0
      const tuck = (back || side) && !fall ? ss(-y, 0, 71) * -18 : 0
      let radius = (96.8 + lift0 + ridges + offset) * dome(h) + shape + tuck
      if ((side || back) && ripple) radius += ripple * (0.85 * under + 0.56 * sin(wave * TAU) * sin(phase * 0.278))
      if (side && h < 32) {
        // Keep the taper on top of the cheek, even near the ear.
        const skin = 97.8 - 0.0026 * pow(min(h + 12, 0), 2)
        radius += 0.5 * (skin - radius + sqrt((skin - radius) ** 2 + 6)) * ss(32 - h, 0, 30)
      }
      const bright = gaussian((h - shineAt + q * 2.7) / (lob ? 26 : 20))
      const shade =
        (0.58 + 0.24 * ss(y, -108, 59) + 0.25 * bright - 0.21 * ss(y, 98, 134)) * ink * k * (1 - 0.2 * ss(y, 117, 134))
      const top = (strand ? 0.9 : 0.34 + 0.68 * ss(b, -0.126, 0.686)) * (1 - 0.218 * pow(abs(q), 7))
      const shine = spec * (0.014 + 0.058 * bright) * ss(b, 0.22, 0.9)
      const p = polar(a, h, radius, shade * top, shine, bright)
      if (fall && (back || side)) {
        const sweep = long ? 0.205 : lob ? 0.114 : 0.076
        p[2] -= max(0, -h - (side ? 93 : 51)) * sweep
        p[0] += under * under * (flare + 5)
      }
      // A subtle line above the crown gives body to the side part.
      p[1] += ss(h, 102, 134) * sin(t * PI) * max(0, lift * 0.29 + b * 4.9)
      return p
    }
    surface(count, section.length - 1, (t, s, j) => {
      const q = section[j],
        b = j <= limit ? depth(q) : -0.43 * sqrt(max(0, 1 - q * q))
      return form(t + 0.57 * t * t * (1 - t), q, b)
    })
    if (strand || thin || hat || (design && back)) return
    // Tapered brush marks use the same coordinates as the underlying
    // lock. Their spacing and sizes are intentionally uneven.
    function thread(center, breadth, top, base, tilt, hue, energy, arch) {
      const ta = rootOf(top),
        tb = rootOf(base)
      if (tb - ta < 0.012) return
      surface(max(6, Math.ceil((tb - ta) * 32)), 2, (u, v) => {
        const t = lerp(ta, tb, u)
        const half = pow(max(0.00001, sin(u * PI)), 0.816) * breadth
        const q = clamp(center + (1 - 2 * v) * half + tilt * (u - 0.5) + arch * sin(PI * u), -0.987, 0.987)
        const p = form(t, q, depth(q), 0.56)
        p[3] *= hue
        p[4] = energy * (0.12 + 0.88 * sin(PI * u)) * (v === 0.5 ? 1 : 0.15)
        return p
      })
    }
    if (spec > 0) {
      const pivot = shineAt + 5.8 * sin(4 * path[1])
      const a = 0.32 * cos(phase)
      thread(a, 0.122 + 0.097 * shake(2.2 * id), pivot + 22, pivot - 26, 0.34, 1.27, 0.261 * spec, 0.094)
      thread(a - 0.24, 0.054, pivot + 11, pivot - 8, 0.096, 1.29, 0.39 * spec, 0.033)
      if (lob) thread(a + 0.32, 0.044, pivot + 16, pivot - 6, 0.15, 1.31, 0.202 * spec, 0.042)
    }
    if (stroke) {
      thread(0.69, 0.033, 109, tip + 12, -0.066, 0.65, 0.0, 0.073)
      thread(-0.52, 0.049, 119, max(tip + 22, -88), 0.18, 1.19, 0.049, -0.089)
      if (lob) thread(-0.74, 0.025, 77, tip + 4, 0.13, 0.59, 0, -0.024)
    }
  }
  // The long bob parts over the left brow. Both axes vary along each
  // sweep, so the tips can turn back up and slide over the temple.
  // Project a moving ribbon into the tangent plane of the scalp, keeping
  // the bent ends of the fringe round, even where they run horizontally.
  function brow(a, y, w, lift, ink = 1, gloss = 1, phase = 0) {
    const thread = w < 4
    const row = design ? (thread ? fineSection : lightSection) : thread ? lightSection : normal
    const count = design ? (thread ? 16 : 24) : thread ? 30 : 42
    const grad = ([a, b, c, d], t) => 3 * ((1 - t) ** 2 * (b - a) + 2 * (1 - t) * t * (c - b) + t * t * (d - c))
    function sample(t, q, b, offset = 0) {
      const cy = bend(...y, t),
        ca = bend(...a, t)
      const scale = max(0.24, dome(cy))
      const vx = grad(a, t) * 99 * scale,
        vy = grad(y, t) / scale
      const inv = 1 / max(0.001, Math.hypot(vx, vy))
      const width = w * (0.345 + 0.655 * ss(t, 0, 0.28)) * pow(max(0.000001, 1 - t * t * t), thread ? 0.81 : 0.873)
      const angle = ca - (q * vy * inv * width) / (99 * scale)
      const h = min(133.99, cy + q * vx * inv * width * scale)
      const root = ss(t, 0, 0.29)
      const tips = pow(max(0.00001, 1 - t * t * t * t), 0.844)
      const height = (thread ? 0.72 : min(7.95, w * 0.326)) * tips
      const convex = b - 0.167 * q * (1 - q * q)
      const radius = (94.6 + root * (lift + 0.8) + height * convex + offset - 4 * ss(t, 0.577, 0.965)) * dome(h)
      const highlight = gaussian((t - 0.448 + 0.074 * q + phase * 0.045) / 0.18)
      const border = ss(b, -0.04, 0.498)
      const k = ink * (0.56 + 0.24 * root + 0.286 * highlight + 0.096 * q) * (0.34 + 0.66 * border)
      const glow = gloss * (0.019 + 0.057 * highlight) * ss(b, 0.19, 0.83)
      const p = polar(angle, h, radius, k, glow, highlight)
      p[1] += sin(t * PI) * ss(h, 81, 132) * max(0, b * 7.41 + lift * 0.27)
      return p
    }
    surface(count, row.length - 1, (t, s, j) => {
      const q = row[j],
        b = j <= (row === normal ? 12 : row === lightSection ? 6 : 3) ? depth(q) : -0.42 * sqrt(max(0, 1 - q * q))
      return sample(t, q, b)
    })
    if (thread) return
    function stroke(ta, tb, q, width, drift, arc, shade, energy) {
      surface(design ? 12 : 24, design ? 2 : 4, (u, v) => {
        const t = lerp(ta, tb, u)
        const s = pow(max(0.00001, sin(u * PI)), 0.78)
        const k = q + drift * (u - 0.5) + arc * sin(u * PI) + (1 - 2 * v) * s * width
        const p = sample(t, k, depth(k), 0.46)
        p[3] *= shade
        p[4] = energy * gloss * s * (0.12 + 0.88 * sin(PI * v))
        return p
      })
    }
    const m = 0.032 * phase
    stroke(0.21 + m, 0.654 + m, 0.13, 0.079, 0.091, -0.087, 1.23, 0.225)
    stroke(0.321 + m, 0.563 + m, -0.096, 0.046, 0.074, -0.052, 1.24, 0.309)
    if (design) return
    stroke(0.362, 0.547 + m, 0.364, 0.062, 0.031, 0.037, 1.31, 0.211)
    stroke(0.26, 0.941, -0.59, 0.028, 0.15, -0.083, 0.627, 0.014)
    stroke(0.204, 0.889, 0.607, 0.035, -0.076, 0.05, 1.16, 0.05)
  }
  if (lob) {
    // Layers under the part remain dark where the broader strands overlap.
    brow([-1.16, -1.48, -0.96, -1.23], [133.8, 95, 41, -29], 30, 3, 0.86, 0.48)
    brow([-0.55, -0.94, -0.52, -0.94], [133, 87, 12, -3], 25, 5, 0.824, 0.51)
    brow([0.23, 0.125, 0.82, 1.52], [133.8, 71, 10, -15], 33, 4, 0.789, 0.48)
    brow([-0.49, -0.221, 0.349, 1.33], [133.8, 61, 8, 29], 21, 5, 0.867, 0.51)
    brow([0.46, 0.715, 1.08, 1.57], [133.8, 83, 31, -7], 31, 5, 0.855, 0.7, -0.65)
    // Soft crescent running rightward across the forehead, tucked at the ear.
    brow([-0.527, -0.21, 0.229, 1.204], [133.8, 73, 6, 36], 20.5, 8.6, 1.141, 0.94, 0.66)
    brow([-0.31, -0.427, 0.18, 1.49], [133.8, 73, 19, 25], 23.1, 10.3, 1.119, 1.12, 0.84)
    brow([-0.133, 0.115, 0.701, 1.369], [133.8, 98, 25, 18], 20.1, 9.2, 1.067, 0.93, -0.66)
    // Shorter, less voluminous section on the other side of the part.
    brow([-1.06, -1.411, -0.79, -1.093], [133.7, 93, 27, -23], 26, 6, 0.994, 0.672, -0.52)
    brow([-0.77, -0.824, -0.542, -1.05], [133.7, 85, 14, 1], 25.1, 10.7, 1.072, 0.921, 1.38)
    brow([-0.401, -0.353, -0.377, -0.845], [133.7, 85, 19, 1], 15.4, 9.4, 1.1, 1.25, -0.81)
    // Long loose wisps have some weight near their roots and taper at the ends.
    brow([-0.473, -0.269, -0.126, -0.665], [128, 70, 23, 5], 3.62, 9, 0.899, 0.62)
    brow([-0.521, -0.328, 0.038, 0.854], [132, 57, 0, 29], 2.39, 12.7, 0.842, 0.49)
    brow([-0.178, -0.492, 0.387, 1.157], [126, 49, 26, 4], 1.66, 13.5, 0.775, 0.51)
    brow([-0.159, -0.128, 0.374, 0.845], [127, 87, 34, 5], 1.19, 13.2, 0.788, 0.67)
    brow([-1.16, -0.871, -0.685, -0.721], [132, 83, 17, -13], 1.9, 14.9, 0.863, 0.72)
    // Loose face-framing strands peel away from the main sweep. Their
    // cross-sections are perpendicular to the projected tangent so each
    // reads as one unbroken, finely tapering line at the brow.
    function wisp(x, y, z, w, tone = 1) {
      const grad = ([a, b, c, d], t) => 3 * ((1 - t) ** 2 * (b - a) + 2 * (1 - t) * t * (c - b) + t * t * (d - c))
      surface(38, 8, (t, v) => {
        const dx = grad(x, t),
          dy = grad(y, t)
        const width = w * (0.61 + 0.39 * ss(t, 0, 0.34)) * pow(max(0.000001, 1 - t * t * t), 1.08)
        const q = (width * cos(TAU * v)) / max(0.001, Math.hypot(dx, dy))
        const b = sin(v * TAU)
        return [
          bend(...x, t) - q * dy,
          bend(...y, t) + q * dx,
          bend(...z, t) + width * b * 0.52,
          tone * (0.697 + 0.297 * b),
          0.054 * max(0, b) * sin(PI * t),
        ]
      })
    }
    wisp([-26, -17, -6, 64], [86, 23, 12, 22], [54, 131, 130, 76], 1.61, 1.06)
    wisp([64, 47, 27, 5], [52, 38, 31, 13], [57, 111, 119, 103], 1.27, 0.942)
    wisp([-21, -28, -12, -30], [86, 51, 42, 12], [56, 122, 122, 96], 1.23, 0.83)
    wisp([26, 41, 67, 83], [88, 52, 39, 10], [64, 114, 84, 58], 1.73, 1.078)
    wisp([65, 62, 55, 60], [35, -1, -36, -87], [69, 94, 79, 63], 1.17, 0.956)
    wisp([75, 57, 64, 49], [29, -25, -61, -101], [45, 95, 72, 64], 1.56, 1.089)
    wisp([-66, -66, -57, -71], [42, -18, -47, -81], [65, 85, 77, 52], 1.19, 0.921)
  }
  // The fringe parts on one side and turns up at the temple. Fine wisps
  // continue the arcs between the larger sections.
  // A lock may turn back towards the part, skim the brow, or be drawn
  // into a quiff. Arc profiles also set how much of the forehead shows.
  if (design) {
    const hand = shift > 0 ? -1 : 1
    const sweep = (curve, heights, w, l, shade, phase) =>
      brow(
        curve.map((v) => v * hand),
        heights,
        w,
        l,
        shade,
        1,
        phase,
      )
    const offset = abs(shift) * 0.01
    if (mode === 'arch' || mode === 'side') {
      for (let i = 0; i < 5; i++) {
        const t = i / 4
        const y0 = mode === 'arch' ? 29 : 22
        sweep(
          [-0.48 + 0.28 * i, -0.32 + 0.235 * i - offset, -0.11 + t * 1.36, 1.07 + t * 0.46],
          [133, 59 + t * 49 + y0 * 0.4, baseRise + y0 - 27 + t * 26, baseRise + 3 + 4 * sin(3 * i)],
          22 + 6 * sin(i * 0.86),
          5 + 6 * sin(i * 0.86),
          0.965 + 0.12 * sin(i * 5),
          t - 0.5,
        )
      }
      for (let i = 0; i < 3; i++)
        sweep(
          [-0.54 - 0.24 * i, -0.35 - 0.46 * i, -0.55 - 0.23 * i, -0.92 - 0.15 * i],
          [133, 92, baseRise + 16, baseRise - i * 24 - 4],
          17 + 5 * i,
          9 - 2 * i,
          1.03 - i * 0.1,
          i,
        )
      sweep([-0.61, -0.16, 0.027, 0.78], [127, 52, baseRise - 14, baseRise + 4], 2.51, 13, 0.83, 0.34)
      sweep([-0.61, -0.56, -0.32, -0.77], [123, 86, 22, baseRise - 4], 1.66, 13, 0.95, 0.21)
    } else if (mode === 'split' || mode === 'lift') {
      for (const s of [-1, 1]) {
        const lift = mode === 'lift',
          side = lift ? -0.352 : 0
        for (let j = 0; j < 5; j++) {
          const u = j / 4
          if (lift && j === 0 && s === 1) {
            sweep([-0.27, -0.291, -0.182, 0.656], [133, 109, baseRise + 6, baseRise + 21], 22.6, 9, 0.949, 0.67)
            sweep([-0.54, -0.394, -0.59, -0.966], [133, 85, baseRise + 20, baseRise - 12], 23, 13, 0.962, 0.79)
          }
          const a = s * (0.04 + u * 0.96) + side * (1 - u)
          const b = s * (0.145 + u * 1.08) + side * (1 - u)
          const c = s * (0.25 + u * 0.96) + side * 0.8 * (1 - u)
          const d = s * (0.933 + u * 0.45) + side * 0.52 * (1 - u)
          const y = baseRise - 10 + 4 * sin(3 * j + s) - 22 * u
          sweep(
            [a, b, c, d],
            [133, lift ? 112 : 79, baseRise + (lift ? 36 : 2) + j * 9, y],
            16 + u * 12,
            (lift ? 19 : 10) - u * 7,
            0.966 + 0.122 * sin(j + s),
            u,
          )
          if (j === 0 || j === 2)
            sweep(
              [a, b, c - s * 0.211, d - s * 0.17],
              [127, lift ? 102 : 81, baseRise + (lift ? 22 : -8) + j * 6, y + 3],
              2.72,
              14,
              0.931,
              0.21,
            )
        }
      }
    } else {
      const asymmetric = mode === 'pixie' || mode === 'wispy'
      const count = mode === 'crew' ? 16 : mode === 'rough' ? 14 : mode === 'blunt' ? 12 : 10
      const step = (n) => -0.99 + (1.98 * n) / (count - 1)
      const straight = mode === 'blunt',
        veil = mode === 'veil'
      for (let i = 0; i < count; i++) {
        const x = step(i)
        const r = sin(1.78 * i + key)
        const turn = asymmetric ? 0.38 : veil ? 0.21 : mode === 'rough' ? 0.175 : 0.057
        const spread = asymmetric ? 0.47 : veil ? 0.22 : 0.096
        const root = x + spread * (1 - x * x)
        const mid = x + turn * (i % 2 ? 1 : 0.634)
        const tip = x + 0.109 * r - (asymmetric ? 0.175 : 0)
        const y = baseRise + (straight ? 2.2 : 7.25) * r + (abs(x) > 0.81 ? -19 : 1)
        const low = abs(tip) < 0.605 ? max(4, y) : y
        const width = (straight ? 3.35 : 3.06) / count
        const bank = straight ? 0 : 12 * cos(i * 1.4)
        const stroke = mode === 'rough' ? 15 : 9
        const bend = veil ? 0.162 * x : asymmetric ? -0.216 : 0
        lock([root, mid, x + bend - 0.7 * r * turn, tip], low, width, stroke + 3 * r, {
          fringe: true,
          taper: straight ? 10 : 3.2,
          bank,
          ink: 1 + r * 0.1,
          spec: 0.86,
          stroke: i % 2,
        })
        if (i % 2 === 0 && mode !== 'crew')
          lock([root - 0.1, mid - 0.04, x + bend - 0.6 * r * turn + 0.08, tip - 0.08], low - 3, 0.051, stroke + 6, {
            fringe: true,
            ink: 0.83,
            thin: true,
          })
      }
    }
  }
  const bangs = crop
    ? [
        [-0.75, -0.85, -0.93, -1.11, -26, 0.412, 4],
        [-0.53, -0.63, -0.51, -0.59, 8, 0.353, 6],
        [-0.34, -0.04, -0.39, -0.32, 19, 0.31, 6],
        [-0.17, -0.06, -0.019, -0.08, 7, 0.22, 7],
        [0.35, 0.29, 0.09, 0.34, 15, 0.31, 5],
        [0.54, 0.55, 0.75, 0.72, 4, 0.36, 4],
        [0.79, 1.1, 1.19, 1.07, -22, 0.32, 3],
      ]
    : [
        [-0.76, -1.03, -0.86, -1.09, -28, 0.422, 2.5],
        [-0.47, -0.79, -0.61, -0.87, -6, 0.384, 4],
        [-0.13, -0.74, -0.31, -0.76, 7, 0.356, 6],
        [0.17, -0.41, -0.021, -0.614, 11, 0.331, 7],
        [0.34, -0.159, 0.228, -0.123, 5, 0.287, 8],
        [0.52, 0.118, 0.432, 0.076, 11, 0.226, 6],
        [0.71, 0.464, 0.298, 0.681, 11, 0.331, 5],
        [0.9, 0.81, 0.79, 1.036, -26, 0.415, 3],
        [1.19, 1.024, 1.22, 1.31, -7, 0.349, 1],
      ]
  const shiftB = tied ? -0.107 : bob ? 0.09 : long ? 0.04 : 0
  const raised = hat ? 21 : swept ? 18 : 0
  if (!lob && !design)
    for (const [i, [a, b, c, d, tip, width, layer]] of bangs.entries()) {
      const path = [a, b, c, d].map((a, j) => mirror * (a + shiftB * (j === 3 ? 0.56 : 1)))
      const light = [0.25, 0.74, 0.89, 1.1, 0.91, 0.49, 0.87, 0.79, 0.3][i]
      lock(path, tip + raised, width, layer, { fringe: true, bank: mirror * 19, spec: light, stroke: lob || i % 2 })
    }
  if (!crop && !hat && !lob && !design) {
    const ribbon = (a, b, c, d, tip, w, level, ink = 0.9) =>
      lock(
        [a, b, c, d].map((q) => q * mirror),
        tip + raised,
        w,
        level,
        { fringe: true, thin: true, ink, bank: mirror * 22, spec: 0.61, taper: 2.02 },
      )
    ribbon(0.027, -0.46, -0.16, -0.811, 3, 0.11, 9)
    ribbon(0.17, -0.17, 0.15, -0.366, 11, 0.079, 10, 1.05)
    ribbon(0.36, 0.15, 0.264, -0.069, -1, 0.044, 12, 0.94)
    ribbon(0.703, 0.19, 0.59, 0.377, 17, 0.083, 11)
    ribbon(0.86, 0.72, 0.93, 0.597, 8, 0.062, 9)
    ribbon(-0.49, -0.68, -0.6, -0.99, -19, 0.08, 7)
    for (const [a, b, c, d, h] of [
      [-0.707, -0.96, -0.83, -0.64, -5],
      [0.063, -0.53, 0.021, -0.619, 8],
      [0.33, 0.046, 0.205, -0.223, 9],
      [0.41, 0.22, 0.43, 0.113, 3],
      [0.67, 0.51, 0.75, 0.48, 12],
      [0.77, 0.83, 0.45, 0.747, -9],
    ])
      lock(
        [a, b, c, d].map((q) => q * mirror),
        h + raised,
        0.018,
        14,
        { strand: true, fringe: true, ink: 0.652, taper: 3.4, root: 121 },
      )
  }
  // Layered ends curve in different directions. The shorter layers tuck
  // in behind the right ear, with a few longer strands turning out again.
  const total = design ? (fall ? 15 : 12) : fall ? 17 : 13
  for (let i = 0; i < total; i++) {
    const a = 1.2 + ((TAU - 2.4) * i) / (total - 1),
      q = a > PI ? a - TAU : a
    const s = q < 0 ? -1 : 1
    const wave = 0.075 * sin(i * 2.83)
    const d = q + (tucked && s > 0 ? 0.63 * (1 - ss(q, 1.25, 2.89)) : 0)
    const tip = fall
      ? -fall +
        (lob
          ? 8 * sin(i * 3.73) + 6 * cos(i * 1.409)
          : (design ? 8 : 12) * sin(i * 3.73) + (design ? 7 : 11) * cos(i * 1.409))
      : -29 - 53 * ss(abs(q), 1.36, 2.97) + 7 * sin(i * 7.4)
    const path = [q * 0.838, q - s * 0.086 + wave, d - wave * 1.7, d + 0.1 * s + wave * 0.83]
    const buckle = design && fall ? -16 + 5 * sin(i * 3.48) : -19 + 8 * sin(i * 3.48)
    const clump = {
      back: true,
      curl: buckle,
      flick: 4 + 3 * cos(i),
      bank: s * 8,
      spec: 0.64,
      flare: 10 * cos(i * 2.81) + 6,
      stroke: lob && i % 2 === 0,
    }
    lock(path, tip, (design ? 0.323 : 0.29) + 0.041 * sin(i), 4 + 1.6 * cos(i), {
      ...clump,
      taper: (design && fall ? 7.51 : 4.66) + 1.61 * sin(i * 3.62),
    })
    if (fall) {
      if (i > 0) {
        const low = d - 0.131
        lock([q - 0.1, q - 0.14, low + 0.16, low + 0.08 * s], -fall + 3 + 8 * cos(i), 0.223, 1, {
          ...clump,
          curl: buckle - 6,
          ink: 0.67,
          stroke: 0,
          spec: 0,
          taper: 4.31,
          thin: true,
        })
      }
      const taper = 3 + 0.89 * cos(i * 4)
      lock([q * 0.89, q - 0.11 * s, d + 0.072, d + 0.037 * s + wave * 1.31], tip + 9 * sin(i * 0.85) - 5, 0.133, 9, {
        ...clump,
        taper,
        curl: buckle + 3,
        thin: true,
        ink: 0.952 + sin(i) * 0.188,
      })
      if (!lob && i % 2 === 1)
        lock([q, q + wave, d + wave, d + 0.034], tip - 3, 0.027, 15, {
          ...clump,
          curl: buckle + 5,
          flick: 8,
          strand: true,
          ink: 0.75,
        })
    }
  }
  for (const s of [-1, 1]) {
    const behind = tucked && s > 0
    const path = (...v) => v.map((q) => s * q)
    if (lob) {
      // The closer pair of side locks trace a smooth S from the part out
      // to the temple, back along the cheek and inwards below the jaw.
      function cheek(h, width, offset, layer, turn, k, glint) {
        const shape = width < 4 ? lightSection : normal
        const limit = width < 4 ? 6 : 12
        const form = (t, q, b, rise = 0) => {
          const y = lerp(98, h, t)
          const root = ss(t, 0, 0.285),
            end = ss(t, 0.61, 1)
          const w = width * (0.29 + 0.71 * ss(t, 0.0, 0.292)) * pow(max(0.000001, 1 - t ** 4.6), 0.73)
          const x = bend(38, 103, 60, 84, t) + offset * root + turn * end * end * 1.35 + 5 * sin(PI * end)
          const z = bend(51, 94, 46, 61, t) - offset * 0.85 * root + layer * ss(t, 0.02, 0.356) - end * 5
          const d = (b * (width < 4 ? 1.2 : 4.2) + rise) * ss(t, 0.005, 0.212) * (1 - ss(t, 0.796, 1))
          const gleam = gaussian((t - 0.614 + 0.036 * q) / 0.173)
          const shade = k * (0.58 + 0.226 * root + 0.35 * gleam) * (0.38 + 0.59 * ss(b, -0.16, 0.647))
          return [
            s * (x + 0.64 * d) + q * w * 0.749,
            y + q * w * 0.171,
            z + 0.75 * d - q * w * 0.669 * s,
            shade,
            0.084 * glint * gleam,
            gleam,
          ]
        }
        surface(40, shape.length - 1, (t, v, j) => {
          const q = shape[j]
          return form(t, q, j <= limit ? depth(q) : -0.446 * sqrt(max(0, 1 - q * q)))
        })
        if (width < 4) return
        for (const [mid, half, y1, y2, light] of [
          [0.08, 0.096, 0.392, 0.822, 0.214],
          [-0.198, 0.045, 0.49, 0.716, 0.255],
          [0.642, 0.046, 0.25, 0.881, 0.028],
        ]) {
          surface(
            16,
            2,
            (u, v) => {
              const q = mid + half * (2 * v - 1) * sin(u * PI) + 0.098 * (u - 0.5)
              const p = form(lerp(y1, y2, u), q, depth(q), 0.39)
              p[4] = glint * light * sin(PI * u) * (v === 0.5 ? 1 : 0.09)
              return p
            },
            true,
          )
        }
      }
      const h = behind ? -129 : -142
      cheek(h, 15.3, 4, 1, -12, 0.947, 0.84)
      cheek(h + 7, 9.8, -3, 4, -12, 1.15, 1.09)
      cheek(h + 19, 3.9, -8.1, 5, -16, 0.735, 0.52)
      cheek(h + 2, 1.61, 0.71, 8, -16, 0.719, 0.82)
      const arc = { side: true, bank: s * 9, curl: -22, flick: 0.8, stroke: true, spec: 0.79, flare: -4 }
      lock(path(1.05, 1.076, 1.196, behind ? 1.143 : 1.245), h + 9, 0.143, 4, { ...arc, taper: 4.7 })
      if (!behind) lock(path(1.28, 1.327, 1.311, 1.196), -154, 0.215, 6, { ...arc, taper: 5.83, curl: -14 })
      continue
    }
    const h = design
      ? -temple + (behind ? 10 : 0)
      : fall
        ? behind
          ? -73
          : bob
            ? -87
            : -112
        : crop || swept
          ? -29
          : -53
    const main = { side: true, bank: s * 7, curl: behind ? -17 : -24, flick: 0.5, stroke: lob, spec: 0.74 }
    lock(path(1.25, 0.956, behind ? 1.27 : 1.17, behind ? 1.023 : 0.87), h, 0.181, 5, main)
    lock(path(0.92, 0.88, 0.965, behind ? 1.14 : 0.686), h + 17, 0.133, 8, {
      ...main,
      taper: 3.3,
      curl: -25,
      thin: true,
    })
    if (fall || tied) {
      lock(path(0.81, 0.95, 0.932, 0.699), h + 30, 0.077, 9, { ...main, curl: -27, taper: 2.45, thin: true })
      lock(path(0.77, 0.99, 0.925, 0.615), h + 25, 0.026, 13, { ...main, curl: -23, taper: 2.61, strand: true })
      lock(path(0.9, 0.96, 1.11, 0.817), h - 6, 0.022, 12, { ...main, curl: -22, strand: true })
      if (!behind && fall) {
        lock(path(1.37, 1.14, 1.056, 0.96), -fall + 7, 0.119, 6, { ...main, curl: -19, taper: 3.8, thin: true })
        lock(path(1.1, 1.42, 1.53, 1.09), -fall - 14, 0.158, 9, { ...main, curl: -15, taper: 3.2, thin: true })
        lock(path(1.45, 1.221, 1.31, 0.96), -fall - 8, 0.037, 12, { ...main, curl: -21, strand: true, taper: 3 })
      }
    }
    if (!hat && !crop && !design) {
      for (let j = 0; j < 3; j++) {
        const start = 1.24 + j * 0.33 + (behind ? 0.46 : 0)
        lock(path(start, start + 0.44, start + 0.36, start - 0.02), -(fall || 58) + 12 * j, 0.0125, 14 + j, {
          ...main,
          root: 107 - j * 4,
          curl: -17,
          flick: 7,
          flare: -s * 12,
          strand: true,
          ink: 0.71,
        })
      }
    }
  }
  if (design && (mode === 'side' || mode === 'arch' || mode === 'split')) {
    // Short wisps soften the exposed temple and long pieces curl back
    // around the cheek, leaving both eyes visible even during a blink.
    const heavy = shift > 0 ? -1 : 1
    for (const side of [-1, 1]) {
      const edge = heavy === side
      const end = fall ? min(temple * 0.89, 134) : max(19, temple * 0.87)
      const h = (edge ? 1 : 0.73) * end
      const pt = (...q) => q.map((x) => x * side)
      lock(pt(1, 0.88, 1.02, 0.756), -h, 0.092, 9, {
        side: true,
        curl: -23,
        flick: 1,
        ink: 0.9,
        taper: 3.4,
        thin: true,
      })
      lock(pt(0.93, 0.79, 0.926, 0.721), -h + 10, 0.027, 14, { side: true, curl: -18, ink: 0.824, strand: true })
      if (fall) {
        lock(pt(0.91, 0.742, 0.954, 0.767), -h - 6, 0.04, 13, {
          side: true,
          curl: -13,
          flick: 2,
          ink: 1.07,
          thin: true,
        })
        lock(pt(1.09, 1.18, 1.012, 0.944), -h - 24, 0.074, 9, { side: true, ink: 0.83, curl: -27, thin: true })
      }
    }
  }
  // Chignons, tied ponytails and braids share the same material as their
  // roots. A helical cross-section catches the light along the twist.
  function bun(x, y, z, w, h, depth, turn) {
    surface(15, 32, (u, v) => {
      const a = v * TAU + taperTwist(u),
        r = sin(PI * u),
        ridge = sin(8 * v * TAU)
      const k = 1 + 0.052 * ridge
      return [
        x + w * r * cos(a) * k,
        y + h * cos(PI * u),
        z + depth * r * sin(a) * k,
        0.716 + 0.154 * ridge + 0.263 * (1 - u),
        0.193 * ss(ridge, 0.38, 0.96) * r,
      ]
    })
    function taperTwist(u) {
      return 1.57 * (u - 0.5) * turn
    }
  }
  function tie(x, y, z, r) {
    surface(8, 18, (t, v) => {
      const a = v * TAU,
        band = r * (0.93 + 0.079 * sin(t * 3 * PI))
      return [x + cos(a) * band, y + 7 - 14 * t, z + sin(a) * band, 0.31 + 0.12 * sin(3 * t * PI), 0.026, 0.25]
    })
  }
  function tail(side, x, y, z, length, flare, w) {
    tie(x, y, z, w * 0.83)
    for (let j = 0; j < 10; j++) {
      const a = (j * TAU) / 10,
        scale = j === 0 ? 0.928 : 0.5 - 0.11 * (j % 2)
      surface(17, 8, (t, v) => {
        const s = ss(t, 0.0, 0.52),
          e = ss(t, 0.42, 1)
        const loft = sin(t * PI)
        const diameter = w * (0.477 + 0.788 * loft) * (1 - e * 0.971)
        const phase = v * TAU
        const k = diameter * scale
        const d = j === 0 ? 0 : diameter * 0.8
        const tw = a + 0.29 * sin(t * 5)
        const x1 = x + side * (flare * s - 9 * e) + sin(a + 0.17) * 17 * e
        const z1 = z - (42 + 16 * cos(a)) * s + 17 * e
        return [
          x1 + d * cos(tw) + k * cos(phase),
          y - t * (length + 12 * sin(3.39 * j)),
          z1 + d * sin(tw) + k * sin(phase),
          0.57 + 0.145 * sin(phase) + 0.23 * loft + 0.11 * cos(a),
          0.169 * ss(sin(phase), 0.56, 0.96) * loft,
        ]
      })
    }
  }
  if (gather === 'knot') bun(0, 125, -61, 46, 39, 44, 1)
  if (gather === 'twins') for (const s of [-1, 1]) bun(s * 77, 91, -44, 42, 43, 40, s)
  if (gather === 'twist') bun(-34, -16, -97, 50, 49, 39, -1)
  if (gather === 'roll') bun(3, 43, -107, 41, 38, 45, 1)
  if (gather === 'half') bun(-8, 88, -93, 35, 34, 41, 1)
  if (gather === 'high') {
    bun(0, 92, -91, 37, 36, 48, 1)
    tail(1, 4, 81, -124, 239, 39, 31)
  }
  if (gather === 'low') tail(-1, -18, -24, -96, 197, 35, 36)
  if (gather === 'side') tail(1, 77, -12, -54, 174, 47, 31)
  if (gather === 'tails') for (const s of [-1, 1]) tail(s, s * 86, 39, -57, 181, 42, 25)
  if (gather === 'braids') {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        surface(56, 7, (t, v) => {
          const a = t * PI * 7 + (j * TAU) / 3,
            b = v * TAU
          const r = 10.7 - 4.3 * t
          const dx = r * (1.19 * cos(a) + cos(b))
          const dz = r * (0.77 * sin(a * 2) + sin(b))
          return [
            s * (79 + 26 * sin(t * 1.88)) + dx,
            -22 - t * 126,
            -57 + 63 * t + dz,
            0.67 + 0.112 * sin(a * 2) + 0.145 * sin(b),
            0.105 * ss(sin(b), 0.62, 0.98),
          ]
        })
      }
      tie(s * 104, -148, 6, 12)
      bun(s * 104, -169, 7, 12, 24, 12, s)
    }
  }
  // Add lift to the crown above the exposed part. Deform the full shell
  // together with its wisps to keep a clean contour in silhouette.
  if (design && (mode === 'lift' || mode === 'crew' || mode === 'rough' || mode === 'pixie')) {
    const lift = mode === 'lift',
      short = mode === 'crew',
      rough = mode === 'rough',
      f = shift < 0 ? -1 : 1
    const rise = lift ? 17 : short ? -8 : rough ? 7 : 5
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i] * 1000,
        y = points[i + 1] * 1000,
        z = points[i + 2] * 1000
      const top = ss(y, 34, 131)
      const roll = top * (0.42 + 0.58 * ss(z, -73, 59))
      const ripple = rough ? 3.8 * sin(x * 0.114) * roll : 0
      points[i + 1] += (rise * roll + ripple) * 0.001
      points[i] += roll * (lift ? -13 * f : rough ? 7 * cos(0.048 * z) : 5 * f) * 0.001
      points[i + 2] += roll * (short ? -7 : lift ? 6 : 1) * 0.001
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('reflection', new T.Float32BufferAttribute(light, 1))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.userData.coiffure = true
  cuts.set(key, g)
  return g
}
