import * as T from 'three'
import { handShape } from './hands.js'

const { sin, cos, PI, max, min, abs } = Math
const TAU = PI * 2
const { lerp, clamp, smoothstep } = T.MathUtils
const V = (...c) => new T.Vector3(...c)
const hue = (c, amount = 1) => new T.Color(c).multiplyScalar(amount)

// Cloth, neck, fingers, legwear and satchels are parametrised in metres.
// Clothes are laid out as continuous surfaces. Stripes share the top's
// vertices and normals rather than projecting out of the shirt.
function surface(rows, steps, warp, paint = () => 1) {
  const xyz = [],
    rgb = [],
    indices = [],
    copies = []
  let rim = -1,
    prev = null
  for (let j = 0; j < rows.length - 1; j++) {
    const hue = paint(j, (rows[j][0] + rows[j + 1][0]) * 0.5)
    for (let k = j; k <= j + 1; k++) {
      if (k === j && prev === hue) continue
      const old = rim
      rim = xyz.length / 3
      if (j > 0 && k === j) copies.push([old, rim])
      for (let i = 0; i < steps; i++) {
        const a = (i * TAU) / steps
        let [x, y, z, l = 1] = warp(rows[k], a, k)
        xyz.push(x, y, z)
        if (typeof hue === 'number') rgb.push(hue * l, hue * l, hue * l)
        else rgb.push(hue.r * l, hue.g * l, hue.b * l)
        if (k > j) {
          const p = rim - steps + i,
            q = rim - steps + ((i + 1) % steps)
          indices.push(p, q, p + steps, q, q + steps, p + steps)
        }
      }
    }
    prev = hue
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const n = g.attributes.normal
  for (const [a, b] of copies)
    for (let i = 0; i < steps; i++) {
      const p = V()
        .fromBufferAttribute(n, a + i)
        .add(V().fromBufferAttribute(n, b + i))
        .normalize()
      n.setXYZ(a + i, p.x, p.y, p.z)
      n.setXYZ(b + i, p.x, p.y, p.z)
    }
  return g
}
function revolve(rows, steps = 16, paint) {
  return surface(rows, steps, ([y, w, d = w, z = 0, l = 1], a) => [w * sin(a), y, d * cos(a) + z, l], paint)
}

export const tops = [
  [-0.012, 0.133, 0.098, 0.002],
  [-0.011, 0.164, 0.115, 0.002],
  [-0.006, 0.17, 0.118, 0.002],
  [0.005, 0.17, 0.116, 0.002],
  [0.036, 0.164, 0.112, 0.005],
  [0.073, 0.157, 0.107, 0.005],
  [0.087, 0.156, 0.109, 0.006],
  [0.099, 0.154, 0.108, 0.007],
  [0.117, 0.15, 0.105, 0.008],
  [0.131, 0.148, 0.105, 0.006],
  [0.157, 0.145, 0.103, 0.005],
  [0.189, 0.143, 0.103, 0.006],
  [0.215, 0.143, 0.104, 0.006],
  [0.247, 0.145, 0.106, 0.009],
  [0.273, 0.148, 0.109, 0.011],
  [0.305, 0.152, 0.112, 0.012],
  [0.331, 0.154, 0.115, 0.012],
  [0.363, 0.159, 0.115, 0.01],
  [0.389, 0.164, 0.112, 0.008],
  [0.414, 0.169, 0.106, 0.005],
  [0.437, 0.174, 0.098, 0.002],
  [0.456, 0.175, 0.09, 0],
  [0.477, 0.164, 0.082, -0.002],
  [0.493, 0.136, 0.073, -0.004],
  [0.505, 0.102, 0.066, -0.005],
  [0.514, 0.082, 0.062, -0.005],
  [0.518, 0.081, 0.0625, -0.005],
  [0.523, 0.074, 0.0575, -0.005],
  [0.519, 0.068, 0.054, -0.005],
  [0.514, 0.065, 0.053, -0.005],
]
export function topPosition([y, rx, rz, dz], a, female) {
  const x = sin(a),
    z = cos(a),
    neck = smoothstep(y, 0.439, 0.527)
  const bust = smoothstep(y, 0.17, 0.33) * (1 - smoothstep(y, 0.38, 0.47))
  const high = smoothstep(y, 0.38, 0.48)
  const low = 1 - smoothstep(y, 0.22, 0.42)
  const hem = 1 - smoothstep(y, 0.025, 0.111)
  const side = abs(x)
  const w = rx * (female ? 1 - 0.098 * (1 - hem) + 0.051 * high : 1.062 + 0.031 * high)
  const d = rz * (female ? 1 - 0.13 * (1 - bust) * (1 - hem) : 1.022)
  // Directional folds follow the tuck at the waist and the sleeve seam.
  const fold =
    (0.00091 * sin(a * 13 + y * 9) + 0.00165 * sin(a * 8 - y * 5) + 0.0016 * sin(5 * a + y * 11)) * (low + 0.28 * side)
  const tucks = 0.0026 * sin(10 * a - 5 * y) * Math.exp(-(((y - 0.095) / 0.089) ** 2))
  const drape = fold + 0.0032 * cos(a * 15 - y * 21) * side * (1 - neck) * 0.6 + tucks
  const y2 =
    y -
    neck * (0.004 + 0.04 * max(z, 0) ** 2 + 0.007 * max(-z, 0) ** 2) +
    0.0028 * sin(5 * a + 9 * y) * low -
    0.0036 * z * bust
  const depth = (d + drape) * z + dz - (female ? 0.003 : 0)
  return [(w + drape) * x, y2, depth, 1 + min(0.055, drape * 12) - neck * 0.054]
}
function shirtShape(female, stripe, cheap = false) {
  const stripes = [0, 0x203659, 0x8394b2, 0xf6eee4]
  const bands = [
    [0.073, 0.099],
    [0.131, 0.157],
    [0.189, 0.215],
    [0.247, 0.273],
    [0.305, 0.331],
    [0.363, 0.389],
  ]
  const ink = hue(stripes[stripe] || 0xffffff)
  return surface(
    tops,
    cheap ? 11 : 44,
    (row, a) => topPosition(row, a, female),
    (i, y) => {
      if (i < 2) return 0.82
      if (i === 25 || i === 28) return 0.58
      if (i === 26 || i === 27) return stripe ? ink : 0.92
      if (stripe && bands.some(([lo, hi]) => y > lo && y < hi)) return ink
      return 1
    },
  )
}
// The open crew neck dips in front. The skin underneath narrows gently
// and carries a warm ambient shadow beneath the jaw.
function neckline(female) {
  const w = female ? 0.0348 : 0.0448
  return surface(
    [
      [0.483, 0.05, 0.037, -0.008, 1],
      [0.497, 0.066, 0.04, -0.008, 1],
      [0.501, 0.072, 0.043, -0.007, 1],
      [0.512, 0.068, 0.045, -0.006, 0.98],
      [0.521, 0.056, 0.042, -0.005, 0.938],
      [0.531, w * 1.15, w * 1.039, -0.004, 0.927],
      [0.553, w, w * 0.98, -0.004, 0.924],
      [0.565, w * 0.977, w, -0.005, 0.882],
      [0.58, w, w * 1.031, -0.005, 0.683],
      [0.6, w * 1.039, w * 1.07, -0.006, 0.661],
      [0.623, w * 1.15, w * 1.19, -0.006, 0.718],
      [0.648, w * 1.08, w, -0.005, 0.737],
    ],
    24,
    ([y, x, d, z, k], a) => {
      const drop = (0.041 * max(cos(a), 0) ** 2 + 0.014 * max(-cos(a), 0) ** 2) * (1 - smoothstep(y, 0.511, 0.553))
      return [sin(a) * x * (female ? 1 : 1.083), y - drop - 0.004, cos(a) * d * (female ? 1 : 1.137) + z, k]
    },
  )
}

function skirtShape() {
  const rows = [
    [-0.418, 0.223, 0.146],
    [-0.414, 0.266, 0.184],
    [-0.406, 0.269, 0.186],
    [-0.392, 0.265, 0.184],
    [-0.34, 0.25, 0.175],
    [-0.26, 0.224, 0.162],
    [-0.16, 0.203, 0.148],
    [-0.072, 0.185, 0.135],
    [0.031, 0.171, 0.126],
    [0.084, 0.16, 0.118],
    [0.088, 0.163, 0.121],
    [0.118, 0.157, 0.116],
    [0.12, 0.144, 0.102],
  ]
  return surface(
    rows,
    42,
    ([y, w, d], a) => {
      const drape = 0.5 + 0.5 * cos(13 * a + y * 1.2)
      const u = clamp((0.09 - y) / 0.52, 0, 1)
      const r = 0.004 * (0.5 + 0.5 * sin(a * 3)) + 0.019 * drape * u
      return [
        (w + r) * sin(a),
        y + u * u * (0.003 * sin(7 * a) + 0.009 * cos(3 * a)),
        (d + r) * cos(a),
        0.91 + 0.14 * drape * u,
      ]
    },
    (j) => (j < 1 ? 0.51 : j < 3 ? 0.824 : j >= 9 ? 0.638 : 1),
  )
}
function shirtBand(pointSpline, width, thickness) {
  const pts = pointSpline.map((p) => V(...p))
  const curve = new T.CatmullRomCurve3(pts, false, 'centripetal')
  const rows = Array.from({ length: 44 }, (_, i) => [i / 43])
  return surface(rows, 8, ([s], a) => {
    const p = curve.getPointAt(s),
      dir = curve.getTangentAt(s)
    const norm = V(0, 0.005, clamp(p.z / 0.043, -1, 1))
    if (p.y > 0.432) norm.y += smoothstep(p.y, 0.43, 0.515) * 1.92
    if (p.x < -0.09) norm.x -= smoothstep(-p.x, 0.09, 0.177)
    let axis = V().crossVectors(norm, dir).normalize()
    const span = V().crossVectors(dir, axis).normalize()
    p.addScaledVector(axis, (Math.sign(sin(a)) * Math.pow(abs(sin(a)), 0.296) * width) / 2)
    p.addScaledVector(span, (-Math.sign(cos(a)) * Math.pow(abs(cos(a)), 0.36) * thickness) / 2)
    return [p.x, p.y, p.z, 0.86 + 0.12 * abs(cos(a))]
  })
}

export function makeTailor({ shape, detailMats, simplified, fine, mat, group, part }) {
  const retain = mat.clone()
  retain.vertexColors = true
  retain.onBeforeCompile = mat.onBeforeCompile
  retain.customProgramCacheKey = mat.customProgramCacheKey
  function cloth(k, g, low, fineOnly = false) {
    if (!shape[k]) {
      shape[k] = typeof g === 'function' ? g() : g
      detailMats[k] = retain
      if (low) simplified[k] = low
      if (fineOnly) fine.add(k)
    }
    return k
  }
  for (let f = 0; f <= 1; f++) {
    cloth('neck' + f, neckline(f))
    cloth('shirt' + f, shirtShape(f, 0), 'shirtLite' + f)
    cloth('shirtLite' + f, shirtShape(f, 0, true))
  }
  cloth('summerSkirt', skirtShape(), 'skirt')
  cloth(
    'denimYoke',
    revolve(
      [
        [-0.033, 0.039, 0.032, 0.003],
        [-0.032, 0.082, 0.046, 0.004],
        [-0.027, 0.115, 0.066, 0],
        [-0.013, 0.133, 0.085, -0.003],
        [0.015, 0.134, 0.089, -0.002],
        [0.048, 0.127, 0.083],
        [0.059, 0.122, 0.075],
      ],
      20,
    ),
  )
  // Double-backed cotton edge, with a shaded, recessed sleeve lining. The
  // cloth folds toward the side seam and falls slightly lower on the outside.
  for (const side of [-1, 1])
    cloth(
      'shortSleeve' + side,
      surface(
        [
          [-0.121, 0.032, 0.032],
          [-0.137, 0.043, 0.045],
          [-0.164, 0.052, 0.05],
          [-0.179, 0.057, 0.055],
          [-0.18, 0.059, 0.058],
          [-0.18, 0.061, 0.059],
          [-0.177, 0.062, 0.06],
          [-0.171, 0.062, 0.06],
          [-0.169, 0.061, 0.059],
          [-0.167, 0.061, 0.059],
          [-0.163, 0.06, 0.058],
          [-0.143, 0.058, 0.057],
          [-0.115, 0.057, 0.057],
          [-0.085, 0.057, 0.058],
          [-0.055, 0.058, 0.06],
          [-0.033, 0.058, 0.061],
          [-0.011, 0.057, 0.06],
          [0.005, 0.055, 0.057],
          [0.018, 0.052, 0.054],
          [0.029, 0.047, 0.05],
          [0.038, 0.04, 0.046],
          [0.046, 0.034, 0.04],
          [0.052, 0.028, 0.034],
          [0.057, 0.018, 0.026],
          [0.06, 0, 0],
        ],
        28,
        ([y, w, d], a) => {
          const x = sin(a),
            z = cos(a),
            outside = x * side
          const hang = 1 - smoothstep(y, -0.176, -0.046)
          const cap = smoothstep(y, -0.026, 0.073)
          const seam = 0.55 + 0.45 * max(0, -outside)
          const folds =
            (0.0022 * cos(5 * a + y * 14) + 0.00139 * cos(8 * a - y * 3) + 0.0014 * sin(3 * a - y * 17)) *
            seam *
            (1 - cap)
          const hem = hang * (-0.008 * outside + 0.0022 * sin(a * 4 + y * 11) + 0.0013 * cos(7 * a))
          const inset = 0.0002 + 0.034 * cap + 0.005 * smoothstep(y, 0.017, 0.056)
          return [(w + folds) * x - side * inset, y + hem + 0.0021 * z * (1 - cap), (d + folds) * z, 1 + folds * 13]
        },
        (i) =>
          i === 0
            ? 0.3
            : i < 3
              ? 0.45
              : i === 3
                ? 0.68
                : i === 4
                  ? 0.84
                  : i === 7
                    ? 0.89
                    : i === 8
                      ? 0.805
                      : i === 9
                        ? 0.934
                        : 1,
      ),
    )
  cloth(
    'upperArm',
    revolve(
      [
        [-0.334, 0.001, 0.001],
        [-0.331, 0.013, 0.018],
        [-0.322, 0.023, 0.027],
        [-0.307, 0.031, 0.031],
        [-0.285, 0.0355, 0.035],
        [-0.236, 0.038, 0.041],
        [-0.201, 0.041, 0.043],
        [-0.16, 0.044, 0.045],
        [-0.125, 0.046, 0.048],
        [-0.102, 0.042, 0.041],
      ],
      16,
    ),
  )
  cloth(
    'lowerArm',
    revolve(
      [
        [-0.282, 0.002, 0.002],
        [-0.278, 0.0132, 0.013],
        [-0.273, 0.016, 0.016],
        [-0.267, 0.0184, 0.02],
        [-0.264, 0.0188, 0.0215],
        [-0.25, 0.0198, 0.024],
        [-0.234, 0.0203, 0.0239],
        [-0.217, 0.0206, 0.024],
        [-0.18, 0.0225, 0.026],
        [-0.15, 0.0247, 0.0293],
        [-0.114, 0.028, 0.0325],
        [-0.082, 0.0317, 0.035],
        [-0.059, 0.0338, 0.0361],
        [-0.032, 0.033, 0.034],
        [-0.019, 0.032, 0.0317],
        [-0.007, 0.0312, 0.0316],
        [0.008, 0.0303, 0.0295],
        [0.02, 0.022, 0.024],
        [0.029, 0.011, 0.012],
        [0.032, 0, 0],
      ],
      16,
    ),
  )
  cloth(
    'longUpper',
    revolve(
      [
        [-0.334, 0.038, 0.039],
        [-0.314, 0.045, 0.046],
        [-0.291, 0.046, 0.047],
        [-0.278, 0.044, 0.046],
        [-0.268, 0.047, 0.048],
        [-0.231, 0.047, 0.05],
        [-0.13, 0.053, 0.052],
        [-0.052, 0.063, 0.062],
        [0.009, 0.062, 0.059],
        [0.033, 0.05, 0.043],
        [0.056, 0.018, 0.017],
        [0.06, 0, 0],
      ],
      15,
    ),
  )
  cloth(
    'longLower',
    revolve(
      [
        [-0.257, 0.022, 0.025],
        [-0.254, 0.029, 0.029],
        [-0.247, 0.032, 0.033],
        [-0.217, 0.032, 0.034],
        [-0.21, 0.037, 0.038],
        [-0.193, 0.035, 0.036],
        [-0.171, 0.038, 0.039],
        [-0.155, 0.037, 0.038],
        [-0.122, 0.042, 0.043],
        [-0.085, 0.043, 0.045],
        [-0.025, 0.047, 0.049],
        [0, 0.045, 0.049],
        [0.021, 0.038, 0.042],
        [0.034, 0.024, 0.027],
        [0.04, 0, 0],
      ],
      15,
      (i) => (i < 4 ? 0.784 : 1),
    ),
  )
  cloth(
    'foreThigh',
    revolve(
      [
        [-0.457, 0.01, 0.009],
        [-0.45, 0.036, 0.041],
        [-0.437, 0.049, 0.051],
        [-0.41, 0.057, 0.06],
        [-0.375, 0.061, 0.064],
        [-0.293, 0.062, 0.069],
        [-0.238, 0.065, 0.071],
        [-0.176, 0.07, 0.077],
        [-0.107, 0.078, 0.085],
        [-0.04, 0.08, 0.09],
        [0, 0.076, 0.084],
        [0.018, 0.062, 0.064],
        [0.03, 0.046, 0.054],
      ],
      18,
    ),
  )
  cloth(
    'bareShin',
    revolve(
      [
        [-0.423, 0.027, 0.03],
        [-0.391, 0.032, 0.034, -0.004],
        [-0.354, 0.032, 0.035, -0.004],
        [-0.313, 0.0325, 0.034, -0.007],
        [-0.255, 0.036, 0.038, -0.01],
        [-0.209, 0.041, 0.046, -0.01],
        [-0.151, 0.047, 0.053, -0.007],
        [-0.116, 0.049, 0.055, -0.003],
        [-0.078, 0.048, 0.052, 0.002],
        [-0.04, 0.046, 0.047, 0.005],
        [0, 0.047, 0.049, 0.01],
        [0.018, 0.042, 0.046, 0.01],
        [0.039, 0.017, 0.019, 0.006],
        [0.046, 0, 0],
      ],
      16,
    ),
  )
  cloth(
    'denimShin',
    revolve(
      [
        [-0.389, 0.039, 0.04],
        [-0.39, 0.049, 0.057],
        [-0.381, 0.048, 0.055],
        [-0.367, 0.049, 0.055],
        [-0.354, 0.046, 0.05],
        [-0.324, 0.048, 0.049],
        [-0.286, 0.047, 0.048, -0.002],
        [-0.185, 0.054, 0.057, -0.003],
        [-0.142, 0.06, 0.064, -0.004],
        [-0.073, 0.057, 0.061, 0.002],
        [-0.035, 0.054, 0.058, 0.004],
        [0, 0.057, 0.059, 0.003],
        [0.021, 0.051, 0.053],
        [0.047, 0.025, 0.025],
        [0.05, 0, 0],
      ],
      16,
      (j) => (j === 1 ? 0.567 : j === 2 ? 1.35 : j === 3 ? 0.81 : 1),
    ),
  )
  cloth(
    'shortPants',
    revolve(
      [
        [-0.298, 0.036, 0.038],
        [-0.299, 0.08, 0.082],
        [-0.286, 0.081, 0.082],
        [-0.275, 0.078, 0.081],
        [-0.21, 0.081, 0.082],
        [-0.16, 0.082, 0.089],
        [-0.087, 0.087, 0.091],
        [-0.039, 0.083, 0.093],
        [0.025, 0.077, 0.09],
        [0.045, 0.048, 0.05],
      ],
      14,
      (j) => (j === 1 ? 0.756 : 1),
    ),
  )
  cloth(
    'shoe',
    revolve(
      [
        [-0.059, 0.045, 0.106, 0.043],
        [-0.053, 0.052, 0.114, 0.045],
        [-0.03, 0.054, 0.119, 0.046],
        [-0.014, 0.052, 0.115, 0.045],
        [0.005, 0.049, 0.089, 0.025],
        [0.028, 0.046, 0.072, 0.012],
        [0.045, 0.044, 0.056, 0.003],
        [0.053, 0.042, 0.047, -0.003],
        [0.052, 0.03, 0.032, -0.003],
      ],
      18,
    ),
  )
  // Each longitudinal contour has a circular fillet in the plane of the
  // elbow. The outer skin follows the bony tip, while the inside has a
  // short radius and begins its bend higher up the arm. This keeps the
  // inner contours from folding through one another in a tight pose.
  function flexArm(id, shoulder, skin, armW, side) {
    const steps = 28,
      arcCount = 14,
      foreCount = 14,
      upperCount = 10
    const rowCount = arcCount + foreCount + upperCount + 1
    const rows = Array.from({ length: rowCount }, (_, j) => [j / rowCount, 0.036, 0.036])
    const key = cloth('flexArm' + id + '_' + side, revolve(rows, steps))
    const arm = part(shoulder, key, skin, 0, -0.304, 0)
    const g = shape[key],
      p = g.attributes.position,
      n = g.attributes.normal
    p.setUsage(T.DynamicDrawUsage)
    n.setUsage(T.DynamicDrawUsage)
    const colors = g.attributes.color
    const down = V(0, -1, 0),
      fore = V(),
      across = V(),
      inner = V(),
      innerFore = V(),
      v = V()
    const unit = Array.from({ length: steps }, (_, i) => [sin((i * TAU) / steps), cos((i * TAU) / steps)])
    const arc = Array.from({ length: arcCount + 1 }, () => [0, 0])
    const uj = Array.from({ length: foreCount + 1 }, (_, j) => 1 - Math.pow(j / foreCount, 1.47))
    const up = Array.from({ length: upperCount + 1 }, (_, j) => j / upperCount)
    function store(j, i, w, t, d) {
      v.copy(across).multiplyScalar(w).addScaledVector(down, t).addScaledVector(inner, d)
      p.setXYZ(j * steps + i, v.x, v.y, v.z)
    }
    return (elbow) => {
      arm.position.y = elbow.position.y
      fore.copy(down).applyQuaternion(elbow.quaternion)
      across.crossVectors(fore, down)
      if (across.lengthSq() < 1e-9) across.set(1, 0, 0)
      across.normalize()
      inner.crossVectors(down, across)
      innerFore.crossVectors(fore, across)
      const bend = Math.acos(clamp(down.dot(fore), -1, 1))
      const half = Math.tan(bend * 0.5)
      const full = smoothstep(bend, 1.29, 2.65)
      for (let j = 0; j <= arcCount; j++) {
        const theta = bend * (1 - j / arcCount)
        arc[j][0] = sin(theta)
        arc[j][1] = 1 - cos(theta)
      }
      for (let i = 0; i < steps; i++) {
        const [u, f] = unit[i]
        const edge = max(0, f),
          back = max(0, -f)
        const w0 = (0.0318 + 0.0016 * full) * armW
        const d0 = (0.0325 + 0.0021 * full * edge) * armW
        const maxReach = 0.111 / max(0.01, half)
        const shift = min(maxReach, (0.0235 + 0.0212 * f + 0.168 * Math.exp(-((bend / 0.764) ** 2))) * armW)
        const contact = shift * half
        const radius = max(0.003, shift - f * d0)
        const depth = shift - radius
        for (let j = 0; j < foreCount; j++) {
          const t = lerp(contact, 0.278, uj[j])
          const ease = smoothstep(t - contact, 0, 0.053)
          const fullness = Math.exp(-((t - 0.079) ** 2) / 0.00182)
          const end = smoothstep(t, 0.255, 0.273)
          const w = lerp(w0, (0.0313 + 0.00211 * fullness - 0.012 * smoothstep(t, 0.088, 0.239)) * armW, ease)
          const d = lerp(d0, (0.0322 + 0.00336 * fullness - 0.01 * smoothstep(t, 0.089, 0.239)) * armW, ease)
          const taper = 1 - 0.077 * end - 0.913 * smoothstep(t, 0.264, 0.273)
          v.copy(across)
            .multiplyScalar(u * w * taper)
            .addScaledVector(fore, t)
            .addScaledVector(innerFore, lerp(depth, f * d, ease) * taper * (1 - 0.12 * end))
          p.setXYZ(j * steps + i, v.x, v.y, v.z)
        }
        for (let j = 0; j <= arcCount; j++) {
          const [s, c] = arc[j]
          store(foreCount + j, i, u * w0, radius * s - contact, depth + radius * c)
          const k = 1 - 0.079 * edge * full
          colors.setXYZ((foreCount + j) * steps + i, k, k * 0.982, k * 0.968)
        }
        for (let j = 1; j <= upperCount; j++) {
          const t = lerp(contact, 0.21, up[j]),
            rel = t - contact
          const w = w0 + (0.0133 - 0.002 * edge) * armW * smoothstep(rel, 0, 0.132 - 0.41 * contact)
          const d = depth + f * (0.014 + 0.0016 * back) * armW * smoothstep(rel, 0, 0.144 - 0.45 * contact)
          store(foreCount + arcCount + j, i, u * w, -t, d)
        }
      }
      p.needsUpdate = true
      colors.needsUpdate = true
      g.computeVertexNormals()
    }
  }
  function hand(w, skin, side, pose, female) {
    const fallback = cloth('handLite' + side, () =>
      revolve(
        [
          [-0.14, 0.006, 0.017, 0.019],
          [-0.117, 0.017, 0.027, 0.01],
          [-0.077, 0.019, 0.033, 0.002],
          [-0.04, 0.018, 0.031],
          [-0.017, 0.018, 0.026],
          [0.004, 0.017, 0.023],
        ],
        8,
      ),
    )
    const name = cloth('hand' + pose + side, () => handShape(side, pose, false), fallback)
    const m = female ? 0.956 : 1.034
    return part(w, name, skin, 0, 0, 0, m, m, m)
  }
  function shirt(body, opts, skin, shirt, skirt, female) {
    const f = +female
    const id = opts.stripes === 0x223047 ? 1 : opts.stripes === 0x909fbd ? 2 : opts.stripes ? 3 : 0
    const top = id ? cloth('stripe' + id + f, () => shirtShape(f, id)) : 'shirt' + f
    part(body, opts.printKey || top, shirt, 0, 0, 0)
    part(body, 'neck' + f, skin, 0, 0, 0)
  }
  function satchel(body, female) {
    const path = [
      [-0.041, 0.089, 0.182],
      [-0.042, 0.112, 0.159],
      [-0.04, 0.143, 0.131],
      [-0.022, 0.222, 0.117],
      [0.022, 0.304, 0.129],
      [0.061, 0.375, 0.124],
      [0.086, 0.429, 0.098],
      [0.107, 0.478, 0.057],
      [0.101, 0.506, 0.006],
      [0.093, 0.489, -0.043],
      [0.062, 0.45, -0.088],
      [0.024, 0.387, -0.107],
      [-0.046, 0.272, -0.104],
      [-0.111, 0.183, -0.078],
      [-0.152, 0.142, -0.045],
      [-0.171, 0.117, 0.018],
      [-0.183, 0.096, 0.067],
      [-0.187, 0.078, 0.113],
    ]
    if (!female)
      for (const p of path) {
        p[2] *= 1.098
        p[0] *= 1.042
      }
    const k = cloth('leatherCord' + +female, () => shirtBand(path, 0.022, 0.008))
    part(body, k, 0x644237, 0, 0, 0)
  }
  return { shirt, satchel, hand, flexArm }
}
