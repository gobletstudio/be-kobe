import * as T from 'three'

// Measured in metres. Shoulder height, distance between hips and shoulders,
// chest radius, cheek radius, muzzle, guard hair, undercoat and markings.
const breeds = [
  ['Shiba Inu', 0.388, 0.355, 0.111, 0.095, 0.062, 0xcb7436, 0xffedcc, 0xa34f2c, 'point', 'curl'],
  ['Welsh Corgi', 0.276, 0.383, 0.107, 0.093, 0.059, 0xe79d4b, 0xfff4dc, 0xc4672a, 'bat', 'bob'],
  ['Beagle', 0.382, 0.377, 0.114, 0.095, 0.081, 0xbe6836, 0xf8f3ea, 0x322521, 'drop', 'flag'],
  ['Golden Retriever', 0.568, 0.518, 0.179, 0.127, 0.105, 0xd9974c, 0xffdaa0, 0xba6d32, 'flap', 'brush'],
  ['Siberian Husky', 0.553, 0.483, 0.146, 0.118, 0.086, 0x636471, 0xf9f9f9, 0x303345, 'point', 'sickle'],
  ['Dachshund', 0.24, 0.414, 0.085, 0.072, 0.084, 0x6c3825, 0xca7643, 0x48241f, 'drop', 'whip'],
  ['Toy Poodle', 0.261, 0.236, 0.076, 0.076, 0.04, 0xb96539, 0xe5a873, 0x8c3f23, 'puff', 'pom'],
  ['Samoyed', 0.535, 0.469, 0.177, 0.128, 0.07, 0xfff4dc, 0xfffdfa, 0xe3c99e, 'small', 'curl'],
  ['Border Collie', 0.49, 0.47, 0.138, 0.11, 0.083, 0x292731, 0xfffbec, 0x191b25, 'flap', 'brush'],
  ['French Bulldog', 0.311, 0.269, 0.111, 0.103, 0.023, 0xe2b578, 0xffe3be, 0x473437, 'bat', 'bob'],
]
const { PI, sin, cos, max, min, acos, hypot, atan2 } = Math
const V = (...a) => new T.Vector3(...a)
const ink = 0x241c25,
  gold = 0xe5b857
const collars = [0xc43232, 0x156970, 0x236983, 0x244971, 0xf35437, 0x2a9087, 0xd55777, 0xc13e3b, 0xb13d3c, 0x28605a]

// One skinned mesh for the body, face, tail and articulated paws.
function dogGeometry(id) {
  const [breed, H, L, D, R, M, fur, bib, mark, ear, tail] = breeds[id]
  const positions = [],
    indices = [],
    colors = [],
    skinIndex = [],
    skinWeight = [],
    bones = []
  const X = D * 0.595,
    A = L * 0.5,
    C = H - D * 0.77
  const pale = id === 9 ? mark : bib
  let joint = 0
  function bone(parent, x, y, z) {
    const i = bones.length
    bones.push({ parent, x, y, z })
    return (joint = i)
  }
  // Sweep an ellipse along a spine in the YZ plane. The first axis across
  // the body stays fixed as the profile curves around ears and tails.
  function loft(rows, col, n = 10) {
    const base = positions.length / 3
    for (let i = 0; i < rows.length; i++) {
      const [x, y, z, w, h = w, c = col] = rows[i],
        a = rows[max(i - 1, 0)],
        b = rows[min(i + 1, rows.length - 1)]
      const tilt = atan2(b[1] - a[1], b[2] - a[2])
      for (let j = 0; j < n; j++) {
        const angle = (j * 2 * PI) / n,
          u = cos(angle),
          v = sin(angle)
        const color = new T.Color(typeof c === 'function' ? c(u, v, i) : c)
        positions.push(x + w * u, y + h * v * cos(tilt), z - h * v * sin(tilt))
        colors.push(color.r, color.g, color.b)
        skinIndex.push(joint, 0, 0, 0)
        skinWeight.push(1, 0, 0, 0)
        if (!i) continue
        const k = base + (i - 1) * n + j,
          m = base + (i - 1) * n + ((j + 1) % n)
        indices.push(k, m, k + n, m, m + n, k + n)
      }
    }
  }
  function oval(x, y, z, w, h, d, c, n = 10) {
    const rows = []
    for (let i = 0; i <= 6; i++) {
      const a = (PI * i) / 6
      rows.push([x, y, z - d * cos(a), w * sin(a), h * sin(a)])
    }
    loft(rows, c, n)
  }
  bone(-1, 0, 0, 0)
  const chest = (u, v, i) =>
    v < -0.58 || (i > 6 && v < 0.45) || (i > 5 && id === 8)
      ? bib
      : (id === 2 && i < 6 && v > -0.22) || (id === 4 && v > 0.5) || (id === 5 && v > -0.44) || (id === 8 && v > 0.2)
        ? mark
        : fur
  loft(
    [
      [0, C, -A - D * 0.74, 0],
      [0, C, -A - D * 0.49, D * 0.64, D * 0.7],
      [0, C, -A, D * 0.89, D * 0.94],
      [0, C + D * 0.1, -A * 0.46, D * 0.76, D * 0.79],
      [0, C, 0, D * 0.862, D * 0.94],
      [0, C, A * 0.46, 0.97 * D, 1.03 * D],
      [0, C, A, D, D * 1.08],
      [0, C, A + D * 0.64, D * 0.76, D * 0.92],
      [0, C, A + D, D * 0.16, D * 0.21],
      [0, C, A + D * 1.03, 0],
    ],
    chest,
    16,
  )
  const Y = H + R * 0.79,
    Z = A + D * 0.88
  loft(
    [
      [0, C, A, D * 0.975, D],
      [0, H - 0.25 * R, A + 0.32 * D, R * 1.12, R * 1.22],
      [0, Y, Z, 0.85 * R, 0.89 * R],
    ],
    (u, v) => (v < -0.13 ? bib : fur),
    14,
  )
  if ([3, 7, 8].includes(id)) {
    // Silhouette of the longer chest ruff, tapering to overlapping locks.
    oval(0, C + 0.125 * D, A + 0.474 * D, D * 1.017, D * 1.104, D * 0.749, bib, 16)
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.224,
        tip = 0.92 - 0.386 * Math.abs(a) + 0.077 * cos(2.71 * j)
      const tuft = (y, w, r, flair = 0) => [
        D * sin(a) * (r + flair),
        C + D * y,
        A + D * cos(a) * (r + 0.159),
        D * w,
        D * w * 0.72,
      ]
      loft(
        [
          tuft(0.75, 0.108, 0.613),
          tuft(0.225, 0.28, 0.905),
          tuft(-0.17, 0.207, 0.923, 0.057),
          tuft(-tip * 0.72, 0.128, 0.866, 0.153),
          tuft(-tip, 0.004, 0.855, 0.213),
        ],
        bib,
        8,
      )
    }
  }
  // The collar follows the neck, with a separate brass tag and dorsal ring.
  const cy = H + 0.082 * R,
    cz = A + 0.519 * D,
    cord = collars[id]
  const ring = R * (D / R > 1.31 ? 1.37 : 1.25)
  loft(
    [
      [0, cy - 0.131 * R, cz - 0.064 * R, R, ring * 0.878],
      [0, cy - 0.126 * R, cz - 0.062 * R, 1.163 * R, ring],
      [0, cy + 0.151 * R, cz + 0.077 * R, 1.156 * R, ring],
      [0, cy + 0.157 * R, cz + 0.08 * R, R, ring * 0.878],
    ],
    cord,
    24,
  )
  oval(0, cy - 0.599 * R, cz + 0.892 * ring, R * 0.077, R * 0.108, 0.063 * R, gold)
  oval(0, cy - 0.786 * R, cz + 0.89 * ring, R * 0.191, R * 0.218, 0.055 * R, gold)
  const anchor = V(0, cy + 0.586 * ring, cz - 0.964 * ring)
  oval(0, cy + 0.473 * ring, cz - 0.887 * ring, 0.145 * R, 0.175 * R, 0.126 * R, gold)
  oval(anchor.x, anchor.y, anchor.z, 0.084 * R, 0.138 * R, 0.094 * R, gold)
  const head = bone(0, 0, Y, Z)
  // Cheek and temple colours, muzzle blaze and short 3-D ears.
  const blaze = [1, 2, 4, 8].includes(id)
  const eye = id === 4 ? 0x7ec8dc : 0x553827
  const cheek = id === 9 ? mark : bib
  function skull(x, y, z, w, h, d, c, n = 12) {
    oval(x * R, Y + y * R, Z + z * R, w * R, h * R, d * R, c, n)
  }
  function earLoft(points, c) {
    loft(
      points.map(([x, y, z, w, d]) => [x * R, Y + y * R, Z + z * R, w * R, d * R]),
      c,
    )
  }
  skull(0, 0.08, 0, 1, 1.005, 0.947, fur, 16)
  skull(0, -0.295, 0.327, 0.919, 0.641, 0.709, cheek)
  if (blaze) skull(0, 0.331, 0.73, 0.203, 0.629, 0.257, bib)
  const nose = R * 0.84 + M
  for (const s of [-1, 1]) {
    // Pointed and rounded ears have an inset inner surface. Hanging ears
    // taper below the cheeks on hounds, with feathering on poodles.
    if (['point', 'bat', 'small'].includes(ear)) {
      const bat = ear === 'bat',
        h = bat ? 1.806 : ear === 'small' ? 1.476 : 1.633
      earLoft(
        [
          [s * 0.566, 0.449, 0, 0.451, 0.38],
          [s * 0.71, 1.023, -0.023, 0.373, 0.262],
          [s * 0.827, h - 0.313, -0.059, bat ? 0.343 : 0.179, 0.186],
          [s * 0.853, h - 0.124, -0.069, bat ? 0.265 : 0.108, 0.121],
          [s * 0.879, h, -0.068, 0.013, 0.018],
        ],
        fur,
      )
      earLoft(
        [
          [s * 0.645, 0.797, 0.296, 0.119, 0.035],
          [s * 0.723, 1.043, 0.22, 0.221, 0.058],
          [s * 0.836, h - 0.315, 0.109, bat ? 0.192 : 0.096, 0.054],
          [s * 0.852, h - 0.188, 0.073, 0.013, 0.018],
        ],
        id === 4 ? bib : 0xbb7566,
      )
    } else {
      const long = ear === 'drop' ? 1.32 : ear === 'puff' ? 1.04 : 0.837
      earLoft(
        [
          [s * 0.575, 0.621, -0.176, 0.203, 0.32],
          [s * 0.916, 0.605, -0.21, 0.21, 0.475],
          [s, 0.142, -0.037, 0.22, 0.572],
          [s * 1.057, -0.59 * long, 0.112, 0.238, 0.514],
          [s * 0.969, -long, 0.132, 0.056, 0.081],
        ],
        id === 8 ? mark : id === 5 ? mark : fur,
      )
      if (id === 6)
        for (let i = 0; i < 5; i++)
          skull(s * 1.04, -0.626 + 0.298 * sin(i * 1.26), 0.09 + 0.251 * cos(i * 1.26), 0.31, 0.321, 0.314, fur, 8)
    }
    skull(s * 0.513, 0.183, 0.578, 0.43, 0.43, 0.308, id === 4 || id === 9 ? mark : fur)
    skull(s * 0.451, 0.374, 0.819, 0.172, 0.086, 0.077, id === 6 ? fur : bib)
    skull(s * 0.431, 0.132, 0.852, 0.158, 0.157, 0.101, ink)
    skull(s * 0.43, 0.139, 0.917, 0.125, 0.138, 0.053, eye)
    skull(s * 0.426, 0.164, 0.95, 0.093, 0.101, 0.031, ink)
    skull(s * 0.391, 0.21, 0.981, 0.036, 0.041, 0.018, 0xffffff, 7)
    if (id === 6)
      for (let j = 0; j < 4; j++)
        skull(
          s * (0.129 + 0.21 * j),
          0.947 - 0.071 * j,
          0.296 + 0.069 * sin(j * 4.24),
          0.341,
          0.362 + 0.065 * cos(j * 2.52),
          0.405,
          fur,
          9,
        )
    if (id === 7)
      for (let j = 0; j < 3; j++) skull(s * (0.15 + 0.22 * j), 0.812 - 0.063 * j, 0.196, 0.312, 0.254, 0.318, fur, 9)
  }
  // Jaw, open dark mouth, tongue, nose leather and nostrils.
  oval(0, Y - 0.651 * R, Z + R * 0.68 + 0.415 * M, 0.4 * R, 0.212 * R, 0.297 * R + M * 0.511, pale)
  oval(0, Y - 0.539 * R, Z + R * 0.7 + 0.447 * M, 0.444 * R, 0.201 * R, 0.3 * R + 0.516 * M, ink)
  oval(0, Y - 0.711 * R, Z + nose - 0.096 * R, 0.193 * R, 0.274 * R, 0.128 * R, 0xe5737e)
  oval(0, Y - 0.125 * R, Z + R * 0.723 + 0.277 * M, 0.449 * R, 0.334 * R, 0.36 * R + 0.516 * M, id === 5 ? fur : pale)
  for (const s of [-1, 1]) {
    oval(s * 0.174 * R, Y - 0.295 * R, Z + R * 0.689 + 0.414 * M, 0.339 * R, 0.275 * R, 0.347 * R + 0.539 * M, pale)
    for (let j = 0; j < 3; j++) {
      const x = 0.129 + 0.073 * j,
        y = 0.054 * (j % 2)
      const z = R * 0.689 + 0.414 * M + (0.347 * R + 0.539 * M) * Math.sqrt(1 - (x / 0.339) ** 2 - (y / 0.275) ** 2)
      oval(s * R * (0.174 + x), Y - R * (0.295 + y), Z + z - 0.011 * R, R * 0.024, R * 0.02, R * 0.023, 0x795547, 6)
    }
  }
  oval(0, Y - 0.117 * R, Z + nose + 0.1 * R, R * 0.266, R * 0.177, R * 0.168, ink, 12)
  oval(0, Y - 0.036 * R, Z + nose + 0.207 * R, 0.124 * R, 0.033 * R, 0.034 * R, 0x706270)
  for (const s of [-1, 1])
    oval(s * R * 0.133, Y - 0.126 * R, Z + nose + 0.244 * R, 0.063 * R, 0.041 * R, 0.03 * R, 0x090812)
  const tailJoint = bone(0, 0, C + 0.308 * D, -A - 0.472 * D)
  const paths = {
    curl: [
      [0, 0, 0.296],
      [0.79, -0.389, 0.373],
      [1.21, -0.186, 0.369],
      [1.529, 0.362, 0.358],
      [1.318, 0.944, 0.328],
      [0.869, 1.089, 0.315],
      [0.658, 0.669, 0.263],
      [0.751, 0.408, 0.103],
    ],
    bob: [
      [0, 0, 0.28],
      [0.264, -0.312, 0.23],
      [0.336, -0.432, 0],
    ],
    whip: [
      [0, 0, 0.177],
      [0.08, -0.744, 0.152],
      [0.58, -1.621, 0.098],
      [1.26, -1.883, 0],
    ],
    flag: [
      [0, 0, 0.201],
      [0.8, -0.436, 0.182],
      [1.653, -0.511, 0.154],
      [2.02, -0.567, 0.126],
      [2.35, -0.776, 0],
    ],
    pom: [
      [0, 0, 0.19],
      [0.533, -0.238, 0.157],
      [0.93, -0.392, 0.336],
      [1.21, -0.468, 0.31],
      [1.382, -0.474, 0],
    ],
    brush: [
      [0, 0, 0.207],
      [-0.08, -0.622, 0.299],
      [-0.61, -1.354, 0.413],
      [-1.21, -1.964, 0.324],
      [-1.347, -2.419, 0.22],
      [-1.146, -2.836, 0],
    ],
    sickle: [
      [0, 0, 0.237],
      [0.72, -0.682, 0.336],
      [1.397, -0.662, 0.351],
      [1.982, -0.243, 0.32],
      [2.22, 0.434, 0.265],
      [2.112, 0.868, 0],
    ],
  }
  const path = paths[tail]
  const smooth = new T.CatmullRomCurve3(path.map(([y, z]) => V(0, C + D * (0.308 + y), -A + D * (z - 0.472))))
  const tailRows = []
  for (let j = 0; j <= (path.length - 1) * 4; j++) {
    const i = Math.floor(j / 4),
      u = (j % 4) / 4
    const p = smooth.getPoint(j / (4 * path.length - 4)),
      r = D * ((1 - u) * path[i][2] + u * (path[i + 1]?.[2] || 0))
    tailRows.push([0, p.y, p.z, r, r, i > path.length - 3 ? bib : fur])
  }
  loft(tailRows, fur, 12)
  const legs = [],
    hip = C + 0.046 * D,
    pad = D * 0.217,
    len = (hip - pad) * 0.535
  for (const front of [-1, 1])
    for (const side of [-1, 1]) {
      const x = X * side,
        z = A * front,
        y = hip - len,
        bottom = y - len
      const high = bone(0, x, hip, z)
      loft(
        [
          [x, hip + 0.59 * D, z, 0.016 * D],
          [x, hip + 0.34 * D, z, 0.308 * D, 0.416 * D],
          [x, hip, z, 0.383 * D, 0.539 * D],
          [x, hip - 0.48 * len, z, 0.345 * D, 0.413 * D],
          [x, y, z, 0.251 * D, 0.246 * D],
          [x, y - 0.168 * D, z, 0.175 * D],
          [x, y - 0.239 * D, z, 0],
        ],
        fur,
      )
      const low = bone(high, x, y, z)
      loft(
        [
          [x, y + 0.133 * D, z, 0.109 * D],
          [x, y, z, 0.232 * D, 0.241 * D],
          [x, y - 0.336 * len, z, 0.196 * D, 0.213 * D],
          [x, y - 0.635 * len, z - (front < 0 ? 0.109 * D : 0), 0.178 * D, 0.177 * D, bib],
          [x, bottom, z, 0.164 * D, 0.183 * D, bib],
        ],
        fur,
      )
      if (id === 6) oval(x, bottom + 0.206 * D, z, 0.284 * D, 0.329 * D, 0.289 * D, fur)
      const foot = bone(low, x, bottom, z)
      oval(x, bottom, z + 0.081 * D, 0.219 * D, pad, 0.291 * D, bib)
      for (const j of [-1, 0, 1])
        oval(x + j * 0.121 * D, bottom - 0.086 * D, z + 0.292 * D, 0.091 * D, 0.118 * D, 0.12 * D, bib, 7)
      legs.push({ high, low, foot, front, side })
    }
  const mesh = new T.BufferGeometry()
  mesh.setIndex(indices)
  mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndex, 4))
  mesh.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWeight, 4))
  mesh.computeVertexNormals()
  return { mesh, bones, head, tailJoint, legs, anchor, hip, pad, len, H, L, D, breed, cord }
}

// The catenary approximation is updated in promenade space. Both ends
// stay attached, including on a seated person's lowered wrist.
function lead(color) {
  const n = 26,
    loop = 12,
    m = 5,
    geo = new T.BufferGeometry(),
    p = new T.Float32BufferAttribute(new Float32Array((n + 1) * m * 3), 3),
    indices = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * m + j,
        b = i * m + ((j + 1) % m)
      indices.push(a, b, b + m, a, b + m, a + m)
    }
  geo.setIndex(indices)
  geo.setAttribute('position', p)
  const cord = new T.Mesh(geo, new T.MeshBasicMaterial({ color, side: T.DoubleSide }))
  cord.frustumCulled = false
  const right = V(),
    up = V(),
    dir = V(),
    pos = V(),
    axis = V(0, 1, 0)
  function drape(a, b, yaw) {
    const sag = min(0.193, 0.07 + max(0, 1.07 - a.distanceTo(b)) * 0.3, 0.025 + max(0, a.y - b.y) * 0.224)
    right.subVectors(b, a).cross(axis).normalize()
    for (let i = 0; i <= n; i++) {
      if (i < loop) {
        const angle = (i * 2 * PI) / loop,
          s = sin(angle),
          c = cos(angle)
        pos.set(a.x + 0.042 * sin(yaw) * s, a.y - 0.068 * (1 - c), a.z + 0.042 * cos(yaw) * s)
        right.set(cos(yaw), 0, -sin(yaw))
        up.set(s * sin(yaw), c, s * cos(yaw))
      } else {
        const u = (i - loop) / (n - loop)
        dir.subVectors(b, a)
        dir.y -= 4 * sag * (1 - 2 * u)
        right.crossVectors(dir, axis).normalize()
        up.crossVectors(dir, right).normalize()
        pos.lerpVectors(a, b, u)
        pos.y -= 4 * sag * u * (1 - u)
      }
      for (let j = 0; j < m; j++) {
        const angle = (j * 2 * PI) / m,
          x = 0.006 * cos(angle),
          y = 0.006 * sin(angle)
        p.setXYZ(
          i * m + j,
          pos.x + right.x * x + up.x * y,
          pos.y + right.y * x + up.y * y,
          pos.z + right.z * x + up.z * y,
        )
      }
    }
    p.needsUpdate = true
  }
  return { drape, cord }
}

export function makeDogs({ group }) {
  const geometry = [],
    active = new Map(),
    pool = breeds.map(() => [])
  const coat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  // A soft contact patch survives the limited range of the scene's shadow map.
  const pixels = new Uint8Array(32 * 32 * 4),
    matrix = new T.Matrix4()
  for (let i = 0; i < 32 * 32; i++) {
    const x = ((i % 32) - 15.5) / 15.5,
      y = (Math.floor(i / 32) - 15.5) / 15.5
    pixels.set([255, 255, 255, Math.round(255 * max(0, 1 - x * x - y * y) ** 2)], 4 * i)
  }
  const map = new T.DataTexture(pixels, 32, 32)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const soft = new T.MeshBasicMaterial({ map, color: 0x321e22, transparent: true, opacity: 0.34, depthWrite: false })
  const shadows = new T.InstancedMesh(new T.PlaneGeometry().rotateX(-PI / 2), soft, 64)
  shadows.frustumCulled = false
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shadows.count = 0
  group.add(shadows)
  function build(id) {
    const g = (geometry[id] ??= dogGeometry(id)),
      { cord, drape } = lead(g.cord)
    const dog = new T.SkinnedMesh(g.mesh, coat),
      bones = []
    for (const { parent, x, y, z } of g.bones) {
      const b = new T.Bone(),
        p = g.bones[parent]
      b.position.set(x - (p?.x ?? 0), y - (p?.y ?? 0), z - (p?.z ?? 0))
      ;(bones[parent] ?? dog).add(b)
      bones.push(b)
    }
    dog.bind(new T.Skeleton(bones))
    dog.castShadow = true
    dog.receiveShadow = true
    dog.name = g.breed
    dog.boundingSphere = new T.Sphere(V(0, 0.37, 0), 1.42)
    cord.name = g.breed + ' • lead'
    return { id, dog, cord, g, bones, drape }
  }
  const end = V(),
    wrist = V()
  function move({ dog, bones, drape, g }, a, t) {
    const walk = a.walk || 0,
      angle = a.yaw,
      seed = a.style * 0.781,
      phase = t + seed,
      sit = T.MathUtils.smoothstep(a.seat || 0, 0, 1)
    const across = 0.674 + sit * 0.054 + 0.083 * sin(phase * 1.79),
      forward = 0.525 + sit * 0.191 + 0.088 * cos(phase * 1.23)
    const x = a.x + across * cos(angle) + forward * sin(angle),
      z = a.z + forward * cos(angle) - across * sin(angle)
    dog.position.set(x, a.floor || 0, z)
    a.dogPosition = dog.position
    a.dogSize = g.H
    const pet =
      T.MathUtils.smoothstep((a.petUntil ?? -1) - t, 0, 0.6) *
      T.MathUtils.smoothstep(t - (a.petUntil ?? -1) + 3, 0, 0.24)
    dog.rotation.y = angle + 0.145 * sin(phase * 2) - sit * 0.776
    if (pet) {
      const turn = atan2(a.petX - x, a.petZ - z) - dog.rotation.y
      dog.rotation.y += atan2(sin(turn), cos(turn)) * pet * (1 - walk * 0.6)
    }
    const stride = ((a.step || 0) * 1.4 * a.height) / (g.H * 1.544)
    const bounce = g.H * (0.013 * walk * cos(stride * 2) + 0.007 * sin(phase * 3.82))
    bones[0].position.y = bounce
    const glance = max(pet, max(0, cos(phase * 0.97)) ** 3)
    bones[g.head].rotation.set(
      0.089 * sin(phase * 2.44) - 0.36 * glance - sit * 0.16,
      0.132 * sin(phase * 1.858) - 0.492 * glance,
      0.081 * cos(phase * 2.671),
    )
    bones[g.tailJoint].rotation.set(0.117 * sin(phase * 8.31), 0.42 * sin(phase * 9.1), 0.369 * sin(phase * 9.1))
    if (pet) {
      bones[g.head].rotation.y *= 1 - pet
      bones[g.head].rotation.z += pet * 0.19 * cos(phase * 4)
      bones[g.tailJoint].rotation.y += pet * 0.71 * sin(phase * 17)
    }
    for (const { high, low, foot, front, side } of g.legs) {
      const q = stride + (front * side < 0 ? PI : 0) + front * 0.147
      const h = g.hip + bounce - g.pad - max(0, -cos(q)) ** 1.24 * walk * g.H * 0.142
      const dz = g.H * 0.244 * walk * sin(q)
      const half = front * acos(min(1, hypot(h, dz) / (2 * g.len)))
      const theta = atan2(-dz, h) + half
      bones[high].rotation.x = theta
      bones[low].rotation.x = -2 * half
      bones[foot].rotation.x = 2 * half - theta
    }
    dog.updateMatrix()
    a.dogHead ??= new T.Vector3()
    a.dogHead.copy(bones[g.head].position).add(bones[0].position).applyMatrix4(dog.matrix)
    if (shadows.count < shadows.instanceMatrix.count) {
      matrix.makeScale(g.D * 5.2, 1, g.L * 2.394)
      matrix.elements[13] = 0.014
      shadows.setMatrixAt(shadows.count++, matrix.premultiply(dog.matrix))
    }
    end.copy(g.anchor)
    end.y += bounce
    end.applyMatrix4(dog.matrix)
    if (a.leash && hypot(a.leash.x - a.x, a.leash.z - a.z) < 0.77 && a.leash.y > 0.13) wrist.copy(a.leash)
    else wrist.set(a.x + 0.32 * cos(angle), (a.floor || 0) + (0.928 - 0.278 * sit) * a.height, a.z - 0.32 * sin(angle))
    drape(wrist, end, angle)
  }
  // Walking to a reserved bench uses 'walk', and waiting for a lift uses
  // 'wait'. The lead stays in the hand throughout both transitions.
  const visible = (a) => a.visible && a.hand === 'dog' && !a.cabin && !a.bike
  return function updateDogs(actors, t) {
    shadows.count = 0
    for (const [a, rig] of active)
      if (!visible(a) || a.style % 10 !== rig.id || !actors.includes(a)) {
        group.remove(rig.dog, rig.cord)
        pool[rig.id].push(rig)
        a.dogPosition = null
        a.dogHead = null
        a.petUntil = -1
        active.delete(a)
      }
    for (const a of actors) {
      if (!visible(a)) continue
      let rig = active.get(a)
      if (!rig) {
        const id = a.style % 10
        rig = pool[id].pop() || build(id)
        active.set(a, rig)
        group.add(rig.dog, rig.cord)
      }
      move(rig, a, t)
    }
    shadows.visible = shadows.count > 0
    if (shadows.visible) shadows.instanceMatrix.needsUpdate = true
  }
}
