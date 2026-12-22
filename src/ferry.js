import * as T from 'three'
import { yard } from './quay-mesh.js'

// Kobe day cruiser. Local axes run from stern to bow, waterline to masthead,
// and port to starboard. All of the solid fittings share one vertex-colour mesh.
export function makeFerry() {
  const root = new T.Group()
  const lights = yard(root)
  root.name = 'Harbour cruise • みなと'
  const p = [],
    rgb = [],
    palette = new Map()
  const white = 0xf9fcff,
    shell = 0xf4f8ff,
    lip = 0xe5eef6,
    shade = 0xb3c1ce,
    inox = 0x97acb8
  const black = 0x0b1824,
    navy = 0x063056,
    blue = 0x0c5e90,
    amber = 0xffab31,
    red = 0xe12822
  const glass = [0x0e273e, 0x143956, 0x1a465b, 0x112e40, 0x0a2035, 0x15384b]
  const up = new T.Vector3(0, 1, 0),
    vec = (a) => new T.Vector3(...a)
  function colour(c, n) {
    if (!palette.has(c)) palette.set(c, new T.Color(c).multiplyScalar(1.21))
    const v = palette.get(c)
    for (let i = 0; i < n; i++) rgb.push(v.r, v.g, v.b)
  }
  function quad(a, b, c, d, col) {
    p.push(...a, ...b, ...c, ...a, ...c, ...d)
    colour(col, 6)
  }
  const cube = new T.BoxGeometry().toNonIndexed(),
    tubes = {}
  function place(g, x, y, z, w, h, d, c, q) {
    const a = g.attributes.position,
      v = new T.Vector3()
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i)
      v.set(v.x * w, v.y * h, v.z * d)
      if (q) v.applyQuaternion(q)
      p.push(v.x + x, v.y + y, v.z + z)
    }
    colour(c, a.count)
  }
  function box(x, y, z, w, h, d, c, rz = 0, ry = 0, rx = 0) {
    const q = rx || ry || rz ? new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')) : null
    place(cube, x, y, z, w, h, d, c, q)
  }
  function rod(a, b, r, c, n = 6, cap = false) {
    const k = n + (cap ? 100 : 0)
    if (!tubes[k]) tubes[k] = new T.CylinderGeometry(1, 1, 1, n, 1, !cap).toNonIndexed()
    const delta = vec(b).sub(vec(a)),
      center = vec(a).lerp(vec(b), 0.5)
    place(
      tubes[k],
      center.x,
      center.y,
      center.z,
      r,
      delta.length(),
      r,
      c,
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
    )
  }
  const mast = (x, y, z, h, r, c, n = 8) => rod([x, y, z], [x, y + h, z], r, c, n, true)
  function rail(a, b, height = 0.64, r = 0.019, cols = 2) {
    const from = vec(a),
      to = vec(b),
      N = Math.ceil(from.distanceTo(to) / 0.83)
    for (let k = 0; k <= N; k++) {
      const v = from.clone().lerp(to, k / N)
      box(v.x, v.y + height * 0.5, v.z, 2 * r, height, 2 * r, lip)
    }
    for (let k = 1; k <= cols; k++) {
      const dh = (height * k) / cols
      rod([a[0], a[1] + dh, a[2]], [b[0], b[1] + dh, b[2]], k === cols ? r : r * 0.64, k === cols ? white : inox, 5)
    }
  }
  // Flared sides and raked stem. Sections are listed from keel up.
  const hull = [
    [-0.93, -12.5, 12.36, 2.26, 0x461b19],
    [-0.06, -13.7, 13.16, 2.64, navy],
    [0.17, -14, 13.43, 2.73, 0x061626],
    [0.32, -14.2, 13.55, 2.81, 0xd6e0e9],
    [0.59, -14.54, 13.81, 2.95, lip],
    [1.33, -15.26, 14.42, 3.07, shell],
    [2.06, -15.68, 14.9, 3.13, white],
    [2.18, -15.75, 14.98, 3.15, shell],
    [3.29, -16, 15.86, 3.17, white],
    [3.43, -16, 15.93, 3.17, shade],
    [3.49, -16, 16, 3.2, white],
    [3.6, -16, 16, 3.2, lip],
  ]
  const steps = [
    0, 0.004, 0.01, 0.02, 0.035, 0.05, 0.07, 0.09, 0.105, 0.12, 0.15, 0.22, 0.3, 0.4, 0.5, 0.6, 0.65, 0.7, 0.73, 0.76,
    0.79, 0.82, 0.85, 0.88, 0.91, 0.94, 0.97, 0.99, 1,
  ]
  function point(section, t, s) {
    const [y, a, b, r] = section
    let breadth = r
    if (t < 0.15) breadth *= Math.sqrt(1 - 0.77 * (1 - t / 0.15) ** 2)
    if (t > 0.68) breadth *= 1 - ((t - 0.68) / 0.32) ** 2
    return [a + (b - a) * t, y + Math.max(0, y / 3.6) * 0.8 * Math.max(0, (t - 0.7) / 0.3) ** 2, s * breadth]
  }
  for (let k = 0; k < hull.length - 1; k++) {
    const a = hull[k],
      b = hull[k + 1]
    for (const s of [-1, 1])
      for (let j = 1; j < steps.length; j++) {
        const u = steps[j - 1],
          v = steps[j]
        quad(point(a, u, s), point(a, v, s), point(b, v, s), point(b, u, s), a[4])
      }
    quad(point(a, 0, -1), point(a, 0, 1), point(b, 0, 1), point(b, 0, -1), a[4])
  }
  const cap = hull[hull.length - 1]
  for (let j = 1; j < steps.length; j++) {
    const u = steps[j - 1],
      v = steps[j]
    quad(point(cap, u, -1), point(cap, u, 1), point(cap, v, 1), point(cap, v, -1), 0xa19282)
    if (u < 0.075 || u > 0.82) for (const s of [-1, 1]) rail(point(cap, u, s), point(cap, v, s), 0.38, 0.017)
  }
  rail(point(cap, 0, -1), point(cap, 0, 1), 0.38)
  function windows(x, y, z, w, h, n, step, s) {
    for (let i = 0; i < n; i++) {
      const mid = x + i * step
      box(mid, y, s * z, w + 0.075, h + 0.09, 0.043, shade)
      box(mid, y, s * (z + 0.027), w, h, 0.038, glass[(n + i) % glass.length])
      box(mid, y + h * 0.36, s * (z + 0.051), w - 0.027, h * 0.085, 0.012, 0x436578)
      if ((i + n) % 4 && y < 6) {
        const edge = (u, v) => [mid + u * w, y + v * h, s * (z + 0.052)]
        lights.quad(
          edge(-0.47, -0.46),
          edge(0.47, -0.46),
          edge(0.47, 0.31),
          edge(-0.47, 0.31),
          i % 3 === 0 ? 0xcdc5b9 : 0xffecd5,
          'window',
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 26; k++) {
      const x = -10.95 + k * 0.68
      rod([x, 1.45, 3.06 * s], [x, 1.45, 3.095 * s], 0.11, inox, 10, true)
      rod([x, 1.45, 3.095 * s], [x, 1.45, 3.117 * s], 0.087, black, 10, true)
    }
    box(-2.81, 2.085, s * 3.156, 17.65, 0.046, 0.05, shade)
    windows(-10.46, 2.76, 3.177, 0.47, 0.64, 6, 0.725, s)
    windows(-4.97, 2.76, 3.177, 0.66, 0.66, 9, 0.845, s)
    windows(3.54, 2.76, 3.177, 0.6, 0.62, 4, 0.77, s)
    for (let i = 0; i < 4; i++)
      box(
        -13.9 + i * 0.52,
        2.74,
        s * (2.83 + 0.135 * i - 0.014 * i * i),
        0.34,
        0.52,
        0.054,
        glass[i],
        0,
        -s * (0.36 - 0.07 * i),
      )
    for (let i = 0; i < 4; i++)
      box(8.02 + i * 0.58, 3.04, s * (3.071 - 0.078 * i - 0.01 * i * i), 0.29, 0.133, 0.07, black, 0, s * 0.17)
    box(14.38, 3.56, 1.02 * s, 0.38, 0.185, 0.27, black, 0.095, s * 0.48)
    rod([14.27, 3.51, 1.11 * s], [14.05, 3.04, 1.22 * s], 0.052, black)
    rod([13.91, 3.11, 1.25 * s], [14.22, 3.015, 1.22 * s], 0.04, black)
    for (let i = 0; i < 2; i++) mast(12.2 + i * 0.55, 3.95, 0.88 * s, 0.33, 0.12, black)
  }

  // Promenade decks. Recesses and thin dark reveals read at long distance.
  box(-2.65, 4.262, 0, 22.5, 1.36, 5.63, shell)
  box(-2.84, 4.975, 0, 22.85, 0.165, 6.04, white)
  box(-2.77, 4.871, 0, 22.76, 0.053, 5.91, shade)
  box(-1.64, 5.56, 0, 20.82, 1.08, 5.28, white)
  box(-1.82, 6.15, 0, 21.3, 0.145, 5.64, white)
  box(-1.82, 6.034, 0, 21, 0.082, 5.54, shade)
  for (const s of [-1, 1]) {
    windows(-13.22, 4.302, 2.826, 0.37, 0.53, 3, 0.535, s)
    windows(-11.2, 4.302, 2.826, 0.46, 0.58, 5, 0.57, s)
    windows(-6.84, 4.302, 2.826, 0.67, 0.65, 14, 0.83, s)
    windows(5.69, 4.302, 2.826, 0.42, 0.62, 5, 0.553, s)
    windows(-11.49, 5.58, 2.646, 0.43, 0.54, 4, 0.564, s)
    windows(-8.33, 5.58, 2.646, 0.65, 0.58, 15, 0.78, s)
    windows(4.58, 5.58, 2.646, 0.45, 0.53, 4, 0.58, s)
    for (let i = 0; i < 16; i++) box(-13.75 + i * 1.46, 4.16, 2.984 * s, 0.038, 1.31, 0.038, white)
    rail([-14.3, 3.61, s * 3.095], [6.21, 3.61, s * 3.095], 0.47, 0.016)
    rail([-13.88, 5.064, s * 2.97], [-12.07, 5.064, s * 2.97], 0.46)
    rail([-12.16, 6.22, s * 2.756], [8.51, 6.22, s * 2.756], 0.49, 0.018)
    for (let i = 0; i < 3; i++) {
      const x = -12.95 + i * 5.82
      const life = new T.TorusGeometry(0.204, 0.047, 6, 20)
      place(life.toNonIndexed(), x, 4.04, 3.152 * s, 1, 1, 1, 0xe66124)
      life.dispose()
      for (let k = -1; k <= 1; k += 2) box(x + k * 0.208, 4.04, 3.152 * s, 0.102, 0.073, 0.101, white)
    }
    // Aft fin with blue compass rose
    box(-9.74, 6.033, 2.788 * s, 1.89, 3.16, 0.18, white, -0.15)
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4
      const x = -9.64,
        y = 6.82,
        z = 2.888 * s
      quad(
        [x, y, z],
        [x + 0.15 * Math.cos(t - 0.38), y + 0.18 * Math.sin(t - 0.38), z],
        [x + 0.32 * Math.cos(t), y + 0.54 * Math.sin(t), z],
        [x + 0.15 * Math.cos(t + 0.38), y + 0.18 * Math.sin(t + 0.38), z],
        i % 2 ? blue : navy,
      )
    }
  }
  rail([-14.26, 5.055, -2.94], [-14.26, 5.055, 2.94], 0.47)
  rail([-12.38, 6.22, -2.72], [-12.38, 6.22, 2.72], 0.48)
  // Recessed transom galleries
  for (let k = 0; k < 2; k++) {
    const x = k ? -12.07 : -13.918
    for (let i = -3; i <= 3; i++) box(x, k ? 5.59 : 4.31, i * 0.697, 0.052, 0.56, 0.556, glass[(i + 4) % 6])
  }

  // Bridge and forward windows
  box(9.35, 4.135, 0, 2.25, 1.07, 4.63, shell)
  box(9.03, 5.134, 0, 2.48, 1.053, 4.74, white)
  box(9.07, 5.74, 0, 3.64, 0.19, 5.21, white)
  box(7.67, 6.142, 0, 3.1, 0.62, 4.61, white)
  box(7.84, 6.796, 0, 3.42, 0.67, 4.45, 0x405262)
  box(7.83, 7.164, 0, 3.78, 0.155, 5.04, white)
  for (let j = -3; j <= 3; j++) {
    box(10.431, 4.35, j * 0.584, 0.132, 0.409, 0.428, glass[(j + 5) % 6], 0.27)
    box(10.241, 5.26, j * 0.588, 0.147, 0.438, 0.446, glass[(j + 5) % 6], 0.26)
    box(9.563, 6.802, j * 0.606, 0.196, 0.526, 0.511, glass[(j + 4) % 6], -0.17)
  }
  for (const s of [-1, 1]) {
    windows(9.04, 4.287, 2.324, 0.403, 0.41, 3, 0.526, s)
    windows(8.77, 5.347, 2.388, 0.404, 0.427, 3, 0.516, s)
    windows(6.56, 6.788, 2.249, 0.41, 0.516, 6, 0.529, s)
    box(8.48, 6.13, 2.481 * s, 1.882, 0.423, 0.392, shell)
    mast(9.21, 6.306, 2.54 * s, 0.146, 0.088, s === 1 ? 0x168657 : red)
    rail([9.77, 5.844, 2.48 * s], [10.773, 5.844, 2.48 * s], 0.379, 0.014)
    rail([10.532, 3.78, 2.24 * s], [12.82, 3.94, 1.58 * s], 0.42, 0.013)
  }
  rail([10.772, 5.844, -2.46], [10.772, 5.844, 2.46], 0.38, 0.014)
  rail([9.608, 7.25, -2.41], [9.608, 7.25, 2.41], 0.32, 0.014)
  // Funnel, rooftop vents, liferaft pods
  mast(-5.53, 6.18, 0, 1.83, 1.37, navy, 32)
  mast(-5.53, 7.883, 0, 0.171, 1.369, 0x06203d, 32)
  for (let k = 0; k < 5; k++) mast(-5.86 + 0.164 * k, 8.04, 0.07, 0.368, 0.074, black)
  mast(-7.2, 6.17, 0, 3.243, 0.074, navy)
  box(-7.036, 9.386, 0, 0.465, 0.16, 0.19, navy)
  for (let i = 0; i < 4; i++) {
    const x = -3.73 + i * 0.384
    box(x, 6.632, 0, 0.33, 0.882, 1.874, shade, 0.24)
    for (let s of [-1, 1]) box(x, 6.68, 0.948 * s, 0.26, 0.672, 0.048, 0x516571, 0.24)
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = -1.01 + i * 1.64
      rod([x - 0.658, 6.512, 1.941 * s], [x + 0.658, 6.512, 1.941 * s], 0.227, lip, 10, true)
      for (let q of [-1, 1])
        rod([x + 0.43 * q, 6.512, 1.941 * s], [x + 0.43 * q + 0.04, 6.512, 1.941 * s], 0.238, inox, 10)
    }
  }

  // Signal mast, running stays, scanning radar and navigation lights
  rod([7.3, 7.23, 0], [6.38, 9.513, 0], 0.113, white)
  box(6.51, 9.317, 0, 1.57, 0.092, 2.46, lip)
  mast(6.14, 9.32, 0, 1.411, 0.038, white)
  mast(6.14, 10.692, 0, 0.095, 0.055, red)
  mast(6.837, 9.336, 0, 0.285, 0.131, shade)
  box(6.84, 9.69, 0, 1.206, 0.159, 0.317, white)
  for (const s of [-1, 1]) {
    rod([6.39, 9.36, 1.01 * s], [7.067, 7.24, 1.33 * s], 0.039, white)
    rod([6.125, 9.933, 0], [9.015, 7.31, 1.991 * s], 0.012, inox)
    rod([6.144, 10.112, 0], [0.543, 6.263, 1.891 * s], 0.012, inox)
    mast(6.319, 9.36, 1.073 * s, 0.183, 0.068, amber)
    mast(8.066, 7.253, 1.824 * s, 0.96, 0.025, inox)
    mast(7.941, 7.253, 1.421 * s, 0.246, 0.117, white)
  }
  mast(15.47, 4.32, 0, 1.256, 0.03, inox)
  rod([15.47, 5.52, 0], [6.14, 10.52, 0], 0.01, inox)

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  root.add(mesh)
  cube.dispose()
  for (const g of Object.values(tubes)) g.dispose()
  // A tiny typography atlas adds the hand-painted names without external fonts.
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#09253a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 100px "Yu Gothic", "Microsoft YaHei", sans-serif'
  ctx.fillText('み な と 神 戸', 512, 64)
  ctx.font = 'bold 99px Georgia, serif'
  ctx.fillText('KOBE CRUISE', 512, 192)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const letters = new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  for (const s of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const plane = new T.PlaneGeometry(j ? 2.32 : 3.85, j ? 0.377 : 0.554)
      const uv = plane.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.5 + (1 - j) * 0.5)
      const name = new T.Mesh(plane, letters)
      name.rotation.y = (s < 0 ? Math.PI : 0) + (j ? 0 : s * 0.335)
      if (j) name.position.set(-9.653, 6.112, s * 2.916)
      else name.position.set(11.46, 3.28, s * 2.22)
      root.add(name)
    }
  lights.box(6.14, 10.52, 0, 0.15, 0.094, 0.15, 0xffab52, 0, true)
  root.userData.update = lights.flush()
  return root
}
