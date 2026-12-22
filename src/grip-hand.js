import * as T from 'three'

// Model the hand in millimetres relative to the object. Each piece of skin is
// swept along the joint centres. Fingernails are part of the surface itself.
const shapes = new Map(),
  skins = new Map()
const v = (x, y, z) => new T.Vector3(x, y, z)
const { sin, cos, PI } = Math

// Both camera views sample the same lift, sip and return on the meal clock.
export function drinkLift(timer = 0) {
  const elapsed = 1.08 - timer
  return T.MathUtils.smoothstep(elapsed, 0.13, 0.64) * (1 - T.MathUtils.smoothstep(elapsed, 0.75, 1.06))
}

function grip(key, wrist, color, build) {
  if (!shapes.has(key)) {
    const points = [],
      colors = [],
      triangles = [],
      roots = []
    let palmCount = 0
    function sweep(rows, axis, nail = false) {
      let right = axis.clone()
      const n = nail ? 24 : 14
      if (palmCount) {
        const start = points.length / 3
        for (let i = 0; i < n * (nail ? 5 : 3); i++) roots.push(start + i)
      } else palmCount = n * rows.length
      const path = rows.map(([x, y, z]) => v(x, y, z))
      for (let i = 0; i < path.length; i++) {
        const [, , , w, h = w, warmth = 1] = rows[i]
        const tangent = path[Math.min(i + 1, path.length - 1)]
          .clone()
          .sub(path[Math.max(i - 1, 0)])
          .normalize()
        const depth = tangent.clone().cross(right).normalize()
        right = depth.clone().cross(tangent).normalize()
        const start = points.length / 3
        for (let j = 0; j < n; j++) {
          const a = (2 * PI * j) / n,
            u = cos(a),
            d = sin(a)
          const q = path[i]
            .clone()
            .addScaledVector(right, w * u)
            .addScaledVector(depth, h * d)
            .sub(wrist)
          points.push(q.x * 0.001, q.y * 0.001, q.z * 0.001)
          const patch = nail && d < 0 ? ((i - rows.length + 4.8) / 2.8) ** 2 + ((u - 0.45) / 0.56) ** 2 : 2
          const k = T.MathUtils.smoothstep(1.3 - patch, 0, 0.53)
          colors.push(warmth + 0.18 * k, warmth * 0.962 + 0.23 * k, warmth * 0.953 + 0.46 * k)
          if (i === 0) continue
          const p = start + j,
            b = start + ((j + 1) % n)
          triangles.push(p - n, b - n, p, b - n, b, p)
        }
      }
    }
    build(sweep)
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setIndex(triangles)
    geometry.computeVertexNormals()
    // Blend each finger root into the nearest few millimetres of the palm.
    // This only runs once per grip, never while a drink is being lifted.
    const { position, normal } = geometry.attributes
    const root = v(),
      point = v(),
      direction = v(),
      surface = v()
    for (const i of roots) {
      root.fromBufferAttribute(position, i)
      let weight = 0
      surface.set(0, 0, 0)
      for (let j = 0; j < palmCount; j++) {
        const d = root.distanceToSquared(point.fromBufferAttribute(position, j))
        if (d >= 0.000144) continue
        const influence = (1 - d / 0.000144) ** 3
        surface.addScaledVector(direction.fromBufferAttribute(normal, j), influence)
        weight += influence
      }
      if (weight < 0.01) continue
      direction.fromBufferAttribute(normal, i).lerp(surface.normalize(), Math.min(0.93, weight)).normalize()
      normal.setXYZ(i, direction.x, direction.y, direction.z)
    }
    shapes.set(key, geometry)
  }
  if (!skins.has(color)) skins.set(color, new T.MeshLambertMaterial({ color, vertexColors: true }))
  const hand = new T.Mesh(shapes.get(key), skins.get(color))
  hand.position.copy(wrist).multiplyScalar(0.001)
  return hand
}

// Right hand in the cup's frame, with the drinker on +Z. The wrist is the
// mesh origin, so first and third person can use the same elbow target.
export function cupHand(item, skin = 0xf0bd98) {
  const machine = item.utensil === 'cup'
  const juice = machine && item.name.endsWith('汁')
  const espresso = machine && item.name === '意式浓缩'
  const pack = item.kind === 'beans'
  const r = machine
    ? juice
      ? 42
      : espresso
        ? 43
        : 58
    : pack
      ? 62
      : item.kind === 'ice'
        ? 53
        : ['mug', 'mill'].includes(item.kind)
          ? 49.5
          : 42.5
  const y = machine ? (juice ? 64 : espresso ? 37 : 50) : item.kind === 'ice' ? -6 : -10
  const wrist = v(r + 36, y - 13, 54)
  return grip('cup' + r, wrist, skin, (sweep) => {
    const axis = v(0, 1, 0)
    sweep(
      [
        [r + 52, y - 24, 74, 23, 18],
        [r + 44, y - 19, 66, 23, 18],
        [r + 36, y - 13, 54, 23, 18],
        [r + 30, y - 9, 45, 24, 18],
        [r + 23, y - 5, 34, 28, 18],
        [r + 18, y - 2, 22, 31, 17],
        [r + 15, y, 11, 34, 15.5],
        [r + 14, y, 0, 36, 14],
        [r + 13, y, -10, 35, 13.5],
        [r + 11, y, -17, 33, 11],
        [r + 10, y, -22, 25, 8],
        [r + 10, y, -25, 9, 3],
        [r + 10, y, -26, 0.05],
      ],
      axis,
    )
    // Four fingers curl round the far wall and the thumb opposes them.
    for (let i = 0; i < 4; i++) {
      const h = y + 26 - i * 17
      const len = [74, 81, 76, 63][i]
      const width = [9.3, 9.55, 8.9, 7.9][i]
      const taper = juice ? (h - 64) * 0.06 : machine ? Math.min(1.8, (h - y) * 0.079) : 0
      const rows = [
        [r + 14, y + (h - y) * 0.78, 4, 7],
        [r + 13, h, -6, width * 1.14, 10],
      ]
      for (const [u, k] of [
        [0, 1.1],
        [0.15, 1],
        [0.33, 0.956],
        [0.41, 0.987],
        [0.5, 0.93],
        [0.65, 0.86],
        [0.72, 0.9],
        [0.81, 0.83],
        [0.9, 0.8],
        [0.95, 0.69],
        [0.982, 0.47],
        [1, 0.01],
      ]) {
        const arc = 17 + u * len,
          a = arc / (r + 9),
          w = width * k
        const radius = r + taper + 0.92 * w + 2 * (1 - u) ** 4
        const bend = Math.min(PI / 2, Math.max(0, (arc - 25) / 16))
        rows.push([
          pack ? r - 6 + (6 + w) * cos(bend) - Math.max(0, arc - 50) : radius * cos(a),
          h + (i - 1.5) * 1.4 * u - 3.5 * u,
          pack ? -Math.min(25, arc) - (6 + w) * sin(bend) : -radius * sin(a),
          w,
          w * 0.91,
          u < 0.1 ? 0.94 : 1,
        ])
      }
      sweep(rows, axis)
    }
    const thumb = [
      [r + 31, y - 8, 46, 11, 10],
      [r + 24, y + 1, 38, 15, 13],
      [r + 17, y + 9, 34, 16, 14],
      [r + 10, y + 14, 33, 14.5, 14],
    ]
    for (const [u, w] of [
      [0, 13],
      [0.19, 11.6],
      [0.37, 10.2],
      [0.48, 10.7],
      [0.56, 10.5],
      [0.64, 10],
      [0.72, 9.7],
      [0.8, 9.5],
      [0.88, 9],
      [0.94, 7.4],
      [0.981, 4.4],
      [1, 0.03],
    ]) {
      const a = 0.64 + (51 * u) / (r + 10)
      const radius = r + 10.2 + 3.6 * (1 - u) ** 2
      thumb.push([
        pack ? r - u * 51 : radius * cos(a),
        y + 16 + 8.7 * u + 1.7 * sin(PI * u),
        pack ? 43 : radius * sin(a),
        w,
        w * 0.94,
        u < 0.25 ? 0.965 : 1,
      ])
    }
    sweep(thumb, axis, true)
  })
}

// A rolled grip around a skewer, handle or loop. Rotate the whole mesh for
// cutlery so the handle stays inside the fingers through the eating action.
export function rodHand(radius, skin = 0xf0bd98) {
  const r = radius
  return grip('rod' + r, v(r + 44, -12, 49), skin, (sweep) => {
    const axis = v(0, 1, 0)
    sweep(
      [
        [r + 60, -23, 69, 23, 18],
        [r + 52, -18, 59, 23, 18],
        [r + 44, -12, 49, 24, 18],
        [r + 36, -7, 39, 27, 18],
        [r + 26, -4, 27, 33, 17],
        [r + 18, -1, 14, 35, 16],
        [r + 14, 0, 2, 36, 14],
        [r + 13, 0, -9, 36, 13],
        [r + 12, 0, -15, 33, 10],
        [r + 11, 0, -18, 27, 7],
        [r + 10, 0, -20, 0.03],
      ],
      axis,
    )
    for (let i = 0; i < 4; i++) {
      const y = 26 - 17 * i
      const rows = [
        [r + 14, y * 0.78, 4, 7],
        [r + 13, y, -6, 10],
      ]
      const length = [66, 71, 68, 57][i]
      const radius = r + 9.5
      for (const t of [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42, 0.49, 0.56, 0.63, 0.7, 0.77, 0.84, 0.9, 0.95, 0.983, 1]) {
        const a = 0.79 + t * Math.min(3.77, length / radius)
        const w = (9.35 - 0.36 * i) * (1 - t * 0.21) * (t === 1 ? 0.01 : t > 0.98 ? 0.5 : t > 0.94 ? 0.84 : 1)
        const d = radius + 5 * (1 - t) ** 4
        rows.push([d * cos(a), y - t * 4, -d * sin(a), w, w * 0.93])
      }
      sweep(rows, axis)
    }
    const z = r + 21
    sweep(
      [
        [r + 32, 0, 37, 12],
        [r + 26, 10, 33, 15],
        [r + 20, 18, z + 2, 15],
        [r + 14, 24, z, 12],
        [r + 6, 27, z, 11],
        [r - 1, 28, z, 10],
        [r - 9, 27, z, 10],
        [r - 14, 25, z, 10.2],
        [r - 18, 23, z, 9.8],
        [r - 22, 21, z, 9.6],
        [r - 26, 19, z - 1, 9],
        [r - 29, 17, z - 2, 8],
        [r - 32, 15, z - 3, 6],
        [r - 34, 14, z - 4, 4],
        [r - 35, 13, z - 5, 0.03],
      ],
      axis,
      true,
    )
  })
}

// Fingertips support the base, thumb over the rim. The ramen bowl needs the
// thumb against the outside of the sloping wall instead of on top.
export function dishHand(style, side, skin = 0xf0bd98) {
  const bowl = style === 'bowl'
  const [r, base, rim] = {
    bowl: [104, 0, 68],
    plate: [118, 0, 24],
    saucer: [103, -17, 5],
    carton: [116, -34, 17],
    board: [97, -31, -9],
  }[style]
  const mesh = grip(style, v(r + 41, base - 30, 53), skin, (sweep) => {
    const axis = v(0, 0, 1)
    sweep(
      [
        [r + 57, base - 41, 73, 23, 18],
        [r + 49, base - 36, 61, 23, 18],
        [r + 41, base - 30, 53, 24, 18],
        [r + 33, base - 26, 44, 26, 18],
        [r + 22, base - 22, 32, 29, 17],
        [r + 10, base - 19, 20, 32, 16],
        [r - 4, base - 17, 10, 34, 15],
        [r - 19, base - 15, 5, 35, 13],
        [r - 28, base - 13, 3, 34, 11],
        [r - 36, base - 12, 2, 29, 8],
        [r - 41, base - 11, 2, 0.05],
      ],
      axis,
    )
    for (let i = 0; i < 4; i++) {
      const z = 28 - i * 17,
        l = [73, 80, 76, 62][i]
      const path = []
      for (const t of [-0.1, 0.01, 0.26, 0.4, 0.53, 0.68, 0.76, 0.88, 0.94, 0.98, 1]) {
        const w = (9.15 - 0.32 * i) * (1 - t * 0.2) * (t === 1 ? 0.02 : t > 0.97 ? 0.52 : t > 0.9 ? 0.83 : 1)
        path.push([r - 30 - l * t, base - 8 - 4 * (1 - t) ** 2, z - 3 * t, w, w * 0.94])
      }
      sweep(path, axis)
    }
    if (bowl) {
      sweep(
        [
          [136, -21, 45, 13],
          [132, -10, 43, 15],
          [128, 0, 42, 14],
          [126, 12, 40, 13],
          [123, 25, 37, 12],
          [120, 34, 35, 11],
          [118, 43, 32, 10.4],
          [117, 48, 30, 10],
          [117, 53, 28, 10],
          [118, 58, 26, 9.7],
          [119, 62, 24, 9.4],
          [120, 66, 22, 8.6],
          [121, 69, 20, 6],
          [122, 71, 19, 4],
          [123, 72, 18, 0.02],
        ],
        v(0, 0, -1),
        true,
      )
      return
    }
    const x = r - 8
    sweep(
      [
        [r + 32, base - 21, 45, 12],
        [r + 27, base - 12, 43, 14.5],
        [r + 23, base, 42, 14],
        [r + 19, (base + rim) / 2, 39, 13.5],
        [r + 15, rim, 37, 11.5],
        [x + 18, rim + 6, 35, 10.3],
        [x + 13, rim + 9, 32, 10.2],
        [x + 8, rim + 10, 30, 10.1],
        [x + 3, rim + 10, 28, 9.7],
        [x, rim + 10, 26, 9.4],
        [x - 4, rim + 10, 24, 9],
        [x - 7, rim + 9, 22, 8],
        [x - 9, rim + 9, 20, 6],
        [x - 11, rim + 9, 19, 4],
        [x - 12, rim + 9, 18, 0.02],
      ],
      v(0, 0, -1),
      true,
    )
  })
  mesh.position.x *= side
  mesh.scale.x = side
  return mesh
}
