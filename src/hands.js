import * as T from 'three'

// Wrist at the origin. Fingers point down the local Y axis. Palm faces +Z.
// The thumb is on the +X edge of the left hand (side +1), mirrored on the right.
// Cup/handle cylinders lie on X, centred at (0,-.078,.056) / (0,-.078,.035).
// Dimensions below in millimetres. One geometry per pose can serve many people.
export function handShape(side = 1, pose = 'relax', coarse = false, thumbOffset = [0, 0, 0]) {
  const positions = [],
    indices = [],
    colors = []
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const pi = Math.PI,
    { sin, cos } = Math
  const peace = pose === 'peace',
    run = pose === 'run',
    rest = run || pose === 'rest',
    grip = pose === 'grip',
    cup = pose === 'cup',
    wave = pose === 'wave'
  const point = pose === 'point',
    heart = pose === 'heart'
  const hand = side < 0 ? -1 : 1
  // Sweep oblate cross sections along the skeleton. The frame is transported
  // around the folded fingers to avoid the shading creases of separate joints.
  function loft(rows, n, axis = V(1, 0, 0), digits = false) {
    const id = positions.length / 3
    let right = axis
    const points = rows.map(([x, y, z]) => V(x, y, z))
    for (let i = 0; i < rows.length; i++) {
      const [x, y, z, w, h = w, k = 1] = rows[i]
      const delta = points[Math.min(i + 1, rows.length - 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize()
      const depth = delta.clone().cross(right).normalize()
      right = depth.clone().cross(delta).normalize()
      for (let j = 0; j < n; j++) {
        let a = (j * pi * 2) / n,
          u = cos(a),
          v = sin(a)
        if (!digits) {
          // flatter over the metacarpals
          u = Math.sign(u) * Math.pow(Math.abs(u), 0.801)
          v = Math.sign(v) * Math.pow(Math.abs(v), 0.8)
        }
        const q = points[i]
          .clone()
          .addScaledVector(right, w * u)
          .addScaledVector(depth, h * v)
        positions.push(q.x * hand * 0.001, q.y * 0.001, q.z * 0.001)
        const blush = digits ? 0.031 : 0.012
        const tint = digits && i === rows.length - 3 && v < -0.65 ? 0.048 : 0
        colors.push(k + 0.028 + tint, k * (1 - blush) + tint * 0.32, k * (1 - blush * 0.77) + tint)
        if (i === 0) continue
        const p = id + (i - 1) * n + j,
          b = id + (i - 1) * n + ((j + 1) % n)
        if (hand > 0) indices.push(p, b, p + n, b, b + n, p + n)
        else indices.push(p, p + n, b, b, p + n, b + n)
      }
    }
  }
  const flex = grip || cup || point || heart
  // The raised hand is seen from both sides. Fit the two folded fingertips
  // against the heel of the palm, with the thumb resting on the ring finger.
  // Rings trace the joint centres and the soft pads on either side of them.
  function peaceCurve(rows) {
    if (coarse) return rows
    const curve = []
    for (let k = 0; k < rows.length - 1; k++) {
      const a = rows[Math.max(0, k - 1)],
        b = rows[k],
        c = rows[k + 1],
        d = rows[Math.min(k + 2, rows.length - 1)]
      curve.push(
        b,
        b.map((value, j) => (9 * (value + c[j]) - a[j] - d[j]) / 16),
      )
    }
    curve.push(rows[rows.length - 1])
    return curve
  }
  loft(
    peace
      ? peaceCurve([
          [0, 12, 0, 10, 9, 1],
          [0, 7, 0, 19, 14, 1],
          [0, 1, 0, 21.6, 16.4, 0.98],
          [0, -7, 0, 21.8, 16.4, 1],
          [0, -17, 0, 24.3, 16.6, 1],
          [0.8, -29, 0.7, 28.7, 16.3, 1],
          [0.3, -43, 0.7, 31.4, 15.2, 0.98],
          [-0.5, -56, 0.1, 33.5, 13.7, 0.95],
          [-0.5, -65, -0.2, 34.1, 12.9, 0.925],
          [-0.6, -71, -0.2, 33, 11, 0.92],
          [-0.8, -76, -0.2, 30, 9.3, 0.914],
          [-1.3, -79, -0.2, 22, 6.9, 0.938],
          [-1.5, -81, -0.2, 12, 4, 0.94],
          [-1.5, -81.8, -0.2, 0.05, 0.05, 0.94],
        ])
      : [
          [0, 14, 0, 10, 9],
          [0, 6, 0, 19.5, 15],
          [0, 2, 0, 22.9, 16.5],
          [0, -11, 0, 24.2, 15.9],
          [1, -29, 1, 29.4, 15.8],
          [0.5, -46, 1, 33.1, 14.2],
          [0, -62, flex ? 3 : 0, 35.1, 12.1],
          [0.4, -73, flex ? 4.4 : 0.6, 34, 10.4, 0.99],
          [1, -80, flex ? 6 : 1.3, 30, 8.2, 0.974],
          [1, -85, flex ? 7 : 1.55, 18, 4.1, 0.938],
          [1, -86, flex ? 8 : 1.8, 0.02, 0.02, 0.95],
        ],
    coarse ? 8 : peace ? 24 : 16,
  )
  const restAngles = run ? [0.83, 2.27, 3.45] : [0.43, 1.52, 2.33]
  const gesture = peace
    ? [
        // Proximal phalanges fan out before the distal joints relax toward
        // the viewer. The middle and index have different tip lengths and axes.
        [
          [21.5, -61, 0, 6.8, 6, 0.93],
          [23.8, -70, 0, 9.6, 9.2, 0.97],
          [25.7, -80, 0.3, 8.8, 8.5, 0.99],
          [29.5, -92, 0.22, 7.7, 7.1, 1],
          [32.6, -100, 0.2, 7.4, 6.9, 0.987],
          [34, -104, 0.85, 7.7, 7.2, 0.984],
          [35.4, -108, 1.7, 7.2, 6.55, 1],
          [38.9, -117, 4.5, 6.6, 6.1, 1],
          [40, -121, 5.8, 6.8, 6.2, 0.986],
          [41, -125, 7.6, 6.3, 5.8, 1],
          [42.6, -132, 10, 6, 5.7, 1.01],
          [42.9, -135, 10.8, 5.5, 5.15, 1.01],
          [43.1, -137.5, 11.4, 4.2, 4, 1],
          [43.2, -139, 11.8, 2.5, 2.3, 1],
          [43.3, -139.6, 12, 0.06, 0.06, 1],
        ],
        [
          [7.1, -63, 0, 6.3, 6.4, 0.935],
          [7.5, -73, 0.2, 9.25, 9.1, 0.977],
          [6.6, -83, 0.1, 8.9, 8.45, 0.989],
          [4.1, -94, 0.4, 8.2, 7.6, 1],
          [0.8, -105, 0.8, 7.4, 7.2, 0.981],
          [-0.7, -110, 1.1, 7.78, 7.4, 0.986],
          [-2.1, -114, 1.7, 7.3, 6.9, 1],
          [-5.4, -125, 3.5, 6.8, 6.36, 1],
          [-6.7, -129.3, 4.3, 6.95, 6.4, 0.988],
          [-7.7, -133, 5.2, 6.54, 6.1, 1],
          [-9.4, -140, 7, 6.1, 5.7, 1.01],
          [-10.1, -143, 7.8, 5.65, 5.3, 1.01],
          [-10.6, -145.6, 8.4, 4.2, 4, 1],
          [-10.9, -147.2, 8.8, 2.6, 2.5, 1],
          [-11, -147.9, 9, 0.05, 0.05, 1],
        ],
        [
          [-9, -63, -2, 7.2, 7, 0.89],
          [-9.6, -72, -1, 8.5, 8.2, 0.94],
          [-10.5, -78, 4, 8.6, 8.3, 0.98],
          [-11, -81, 11, 8.15, 8, 1],
          [-11, -82, 16, 8.06, 7.9, 1],
          [-10, -80, 21, 8, 7.7, 0.99],
          [-8.5, -76, 23.6, 7.5, 7, 0.95],
          [-7, -69, 24.7, 7, 6.7, 0.89],
          [-6, -62, 24.7, 6.85, 6.52, 0.88],
          [-5.8, -57, 22, 6.35, 6.2, 0.89],
          [-6, -54, 16, 5.7, 5.9, 0.87],
          [-6, -53, 12, 3.6, 4, 0.85],
          [-6, -53, 10, 0.06, 0.06, 0.85],
        ],
        [
          [-24, -56, -2, 6.1, 6.7, 0.89],
          [-25, -65, -1, 7.6, 7.5, 0.94],
          [-26, -72, 5, 7.75, 7.6, 0.98],
          [-26.6, -74, 10, 7.36, 7.2, 1],
          [-26.8, -74, 14, 7.2, 7.1, 1],
          [-26, -72, 17.8, 7.1, 6.8, 0.99],
          [-24.4, -68, 19.2, 6.8, 6.5, 0.985],
          [-22.1, -62.6, 19.6, 6.4, 6.2, 0.97],
          [-20.9, -57, 19.6, 6.43, 6.35, 0.985],
          [-19.9, -53, 18.4, 6, 5.9, 0.97],
          [-19.4, -50, 15.8, 5.53, 5.6, 0.91],
          [-19.2, -48, 12, 4.25, 4.3, 0.87],
          [-19, -47, 9.6, 0.04, 0.04, 0.85],
        ],
      ]
    : null
  for (let i = 0; i < 4; i++) {
    // index, middle, ring, little
    const x = [25.3, 8.1, -9.6, -25.4][i],
      y = [-72, -75, -73, -66][i]
    const L = [76, 83, 78, 64][i],
      R = [8.83, 9, 8.18, 7.48][i]
    let path
    if (peace) {
      path = peaceCurve(gesture[i])
    } else if (point && i === 0) {
      path = [
        [24, -66, 4, 10],
        [26, -79, 6, 9],
        [27, -99, 7, 8],
        [28, -112, 8, 7.6],
        [28, -130, 10, 7],
        [28, -143, 12, 6.7],
        [28, -150, 13, 4.9],
        [28, -152, 14, 0.08],
      ]
    } else if (heart && i === 0) {
      path = [
        [24, -66, 4, 10],
        [25, -77, 6, 9],
        [23, -92, 7, 8],
        [16, -106, 8, 7.6],
        [5, -118, 10, 7],
        [-5, -123, 12, 6.7],
        [-10, -125, 13, 4.9],
        [-13, -125, 14, 0.08],
      ]
    } else if (flex) {
      // At the end of the palm the fingers wrap around the handle.
      const r = cup ? 44.5 : 23
      const ang = (L * 0.79) / r
      path = [[x * 0.92, y + 9, 2, R * 1.22, R * 1.05, 0.926]]
      for (const u of [0.0, 0.14, 0.36, 0.5, 0.68, 0.83, 0.94, 0.985, 1]) {
        const theta = u * ang
        const radius = R * (1.04 - u * 0.264) * (u <= 0.87 ? 1 : u < 0.96 ? 0.873 : u < 1 ? 0.602 : 0.013)
        path.push([
          x * (1 + u * 0.08),
          -78 - r * sin(theta),
          r + 7 - r * cos(theta),
          radius,
          radius * 0.844,
          u < 0.17 ? 0.936 : 1,
        ])
      }
    } else {
      const tilt = wave ? [0.203, 0.04, -0.149, -0.337][i] : [0.031, 0.01, -0.013, -0.058][i]
      const curl = wave ? 0.183 : [0.38, 0.47, 0.61, 0.765][i]
      path = []
      for (const [u, k] of [
        [-0.11, 1.203],
        [0.04, 1.055],
        [0.228, 0.977],
        [0.389, 0.899],
        [0.432, 0.923],
        [0.54, 0.852],
        [0.684, 0.799],
        [0.747, 0.821],
        [0.882, 0.74],
        [0.94, 0.676],
        [0.981, 0.443],
        [1, 0.016],
      ]) {
        if (rest) {
          // Three phalanges, with progressively more flexion towards the little
          // finger. Rings on either side of each joint soften the bend.
          const lengths = [Math.min(u, 0.42), Math.max(0, Math.min(u, 0.73) - 0.42), Math.max(0, u - 0.73)]
          let py = y,
            pz = 1.5
          for (let j = 0; j < 3; j++) {
            const angle = restAngles[j] + 0.073 * i
            py -= L * lengths[j] * cos(angle)
            pz += L * lengths[j] * sin(angle)
          }
          path.push([x * (1 - 0.14 * u), py, pz, R * k, R * k * 0.91, u < 0.055 ? 0.954 : 1])
          continue
        }
        const theta = curl * (u + 0.075)
        const bend = wave ? 0.052 : 0.235 + i * 0.022
        const arc = Math.max(0.01, curl)
        const o = (L * (sin(theta) - sin(curl * 0.075))) / arc
        const z = (L * (cos(curl * 0.075) - cos(theta))) / arc + 1.5 + L * bend * u
        path.push([
          x + o * sin(tilt),
          y - o * cos(tilt),
          z,
          R * k,
          R * k * (u < 0.5 ? 0.89 : 0.831),
          u < 0.055 ? 0.954 : u > 0.72 ? 1.031 : 1,
        ])
      }
    }
    if (coarse) path = path.filter((v, j) => j % 2 === 0 || j === path.length - 1)
    loft(path, coarse ? 5 : peace ? 16 : 9, V(1, 0, 0), true)
  }
  // Ball of the thumb blends into the palm, then the thumb opposes the grip.
  let thumb = [
    [12, -14, 3, 12, 11],
    [19, -26, 7, 15.45, 12.4],
    [25, -41, 9.6, 14.9, 11.4],
  ]
  if (peace)
    thumb = [
      [10, -12, 2, 8.25, 8.1, 0.97],
      [15, -21, 5, 11.4, 9.9, 0.98],
      [20, -29, 8.8, 13.3, 11.7, 0.99],
      [22, -37, 13, 13, 11.2, 1],
      [22, -44, 19, 11.5, 10.7, 1],
      [19, -49, 24, 10.4, 9.96, 0.99],
      [14.3, -54, 29, 9.4, 9.3, 1],
      [9, -58.6, 33.4, 9, 8.9, 1],
      [4.7, -62, 36.1, 9.1, 9, 1],
      [-0.4, -65, 37.5, 8.38, 8.09, 0.99],
      [-6.8, -67.7, 38.6, 7.79, 7.5, 1],
      [-10.5, -68.8, 38.6, 6.94, 6.8, 1],
      [-13, -69.3, 38.4, 5.4, 5.3, 1],
      [-14.7, -69.6, 38.2, 3.1, 3, 1],
      [-15.4, -69.7, 37.9, 0.04, 0.04, 1],
    ]
  else if (heart) {
    thumb.push(
      [35, -48, 12, 12],
      [46, -54, 13, 10],
      [58, -62, 14, 9],
      [65, -69, 14, 8],
      [70, -75, 14, 7],
      [72, -78, 14, 4.3],
      [73, -79, 14, 0.05],
    )
  } else if (run) {
    // Soft fist: the thumb lies over the middle joint of the index finger.
    thumb.push(
      [31, -48, 18, 12.2, 11.3],
      [33, -54, 27, 10.8, 10.1],
      [32, -61, 37, 9.7, 9.2],
      [30, -67, 46, 9.7, 9.3],
      [25, -73, 52, 8.7, 8.4],
      [19, -78, 55, 8.3, 8.1],
      [15, -80, 56, 6.9, 6.5],
      [12, -81, 56, 4.1, 3.8],
      [11, -81, 56, 0.06],
    )
  } else if (rest) {
    thumb.push(
      [31, -52, 15, 12.2, 11.3],
      [35, -62, 21, 10.7, 10.1],
      [36, -71, 28, 9.7, 9.2],
      [35, -76, 32, 9.1, 8.9],
      [32, -84, 37, 8.2, 7.8],
      [30, -88, 39, 6.1, 5.7],
      [29, -90, 40, 3.9, 3.6],
      [28, -91, 41, 0.06],
    )
  } else if (flex) {
    const dz = cup ? 12 : 0
    thumb.push(
      [27, -48, 18, 12],
      [24, -49 + dz * 0.7, 30, 11],
      [17, -47 + dz * 0.8, 40 + dz, 9.7],
      [12, -47 + dz, 49 + dz, 9.8],
      [9, -51 + dz, 56 + dz, 8.8],
      [9, -54 + dz, 61 + dz, 5.2],
      [10, -57 + dz, 63 + dz, 0.02],
    )
  } else {
    const m = wave ? 13 : 0
    thumb.push(
      [33, -52, 12.7, 12.3, 11.9],
      [40 + m * 0.4, -64, 15.4, 10.7, 10.2],
      [45 + m * 0.7, -74, 18.4, 9.7, 9],
      [47 + m, -81, 19.6, 9.06, 8.7],
      [49 + m, -92 + m * 0.35, 20.8, 8.18, 7.5],
      [49 + m, -97 + m * 0.35, 21.2, 5.34],
      [49 + m, -99 + m * 0.35, 21.7, 0.12],
    )
  }
  for (let j = 2; j < thumb.length; j++) {
    const f = (j - 2) / (thumb.length - 3)
    for (let q = 0; q < 3; q++) thumb[j][q] += thumbOffset[q] * f
  }
  loft(peace ? peaceCurve(thumb) : thumb, coarse ? 6 : peace ? 18 : 10, V(0.8, 0.55, 0), true)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}
