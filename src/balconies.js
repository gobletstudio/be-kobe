import * as T from 'three'
import { canvas, texture, randomize } from './surfaces.js'
import { floors, besideLift } from './hotel-plan.js'

const V = (x, y, z) => new T.Vector3(x, y, z)
const { sin, cos, PI } = Math

// A façade bay has its own right/out/up basis. Build once in the hotel's
// orthogonal frame, instancing like finishes across the four elevations.
export function buildFacade(parent) {
  const rand = randomize(7293)
  const solid = new T.MeshBasicMaterial()
  const clear = new T.MeshBasicMaterial({ transparent: true, opacity: 0.216, depthWrite: false, side: T.DoubleSide })
  clear.forceSinglePass = true
  const light = new T.MeshBasicMaterial(),
    suite = new T.MeshBasicMaterial(),
    unlit = new T.MeshBasicMaterial()
  for (const m of [light, suite, unlit]) m.userData.luminous = true
  const cube = new T.BoxGeometry(),
    post = new T.CylinderGeometry(0.5, 0.5, 1, 10),
    pot = new T.CylinderGeometry(0.5, 0.376, 1, 10)
  const bulb = new T.IcosahedronGeometry(0.5, 0),
    pane = new T.PlaneGeometry()
  const pearl = 0xf1f2ef,
    alum = 0xc4d1d4,
    shadow = 0x636a6e,
    brass = 0xa48254,
    ivory = 0xf3ebd9
  const bins = new Map(),
    smallDetails = []
  let detail = false
  const grain = canvas(512, 512)
  grain.fillStyle = '#b17247'
  grain.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 16; j++) {
    grain.fillStyle = j % 3 ? '#be8356' : '#bb7a4f'
    grain.fillRect(0, j * 32 + 1, 512, 30)
    for (let k = 0; k < 80; k++) {
      grain.fillStyle = rand() < 0.6 ? 'rgba(245,200,153,.095)' : 'rgba(99,46,15,.09)'
      grain.fillRect(rand() * 720 - 210, j * 32 + rand() * 31, 90 + rand() * 110, 0.65)
    }
  }
  const teak = new T.MeshBasicMaterial({ map: texture(grain.canvas) })
  const cloth = canvas(512, 256)
  for (let u = 0; u < 512; u++) {
    const w = 215 + 20 * sin((u * PI) / 16) + 9 * sin((u * PI) / 8) + 7 * sin((u * PI) / 32)
    cloth.fillStyle = 'rgb(' + w + ',' + (w - 5) + ',' + (w - 15) + ')'
    cloth.fillRect(u, 0, 1, 256)
  }
  const fade = cloth.createLinearGradient(0, 0, 0, 256)
  fade.addColorStop(0, '#21252f5e')
  fade.addColorStop(0.31, '#eac78616')
  fade.addColorStop(1, '#31262766')
  cloth.fillStyle = fade
  cloth.fillRect(0, 0, 512, 256)
  const curtains = new T.MeshBasicMaterial({ map: texture(cloth.canvas) })
  curtains.userData.luminous = true
  const body = [cube, post, pot, bulb]
  for (const g of body) {
    const n = g.attributes.normal,
      colors = []
    for (let i = 0; i < n.count; i++) {
      const k = 0.85 + 0.16 * n.getY(i) - 0.15 * Math.abs(n.getX(i)) + 0.04 * n.getZ(i)
      colors.push(k, k, k)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  }
  // A plane is the actual pane, not an opaque box behind the furniture.
  pane.setAttribute('color', new T.Float32BufferAttribute(Array(12).fill(1), 3))
  for (const mat of [solid, teak, clear, light, suite, unlit, curtains]) mat.vertexColors = true
  let origin = V(0, 0, 0),
    angle = 0
  function basis(x, y, z, a = 0) {
    origin = V(x, y, z)
    angle = a
  }
  const stack = new T.Object3D()
  function add(x, y, z, w, h, d, color, m = solid, g = cube, ry = 0, rx = 0, rz = 0) {
    stack.position.set(
      origin.x + cos(angle) * x + sin(angle) * z,
      origin.y + y,
      origin.z + cos(angle) * z - sin(angle) * x,
    )
    stack.rotation.set(rx, angle + ry, rz, 'YXZ')
    stack.scale.set(w, h, d)
    stack.updateMatrix()
    const key = g.id + '|' + m.id + '|' + detail
    if (!bins.has(key)) bins.set(key, { g, m, parts: [], detail })
    bins.get(key).parts.push([stack.matrix.clone(), new T.Color(color)])
  }
  const cyl = (x, y, z, w, h, c, m = solid) => add(x, y, z, w, h, w, c, m, post)
  const windowPane = (x, y, z, w, h, rot = 0) => add(x, y, z, w, h, 1, 0x88cce4, clear, pane, rot)
  function bush(x, z, y = 0, k = 1) {
    add(x, y + 0.24 * k, z, 0.42 * k, 0.47 * k, 0.42 * k, 0xf1e8d9, solid, pot)
    cyl(x, y + 0.477 * k, z, 0.365 * k, 0.016, 0x453929)
    detail = true
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4,
        r = k * (0.04 + j * 0.017)
      add(
        x + r * sin(a),
        y + (0.79 - j * 0.019) * k,
        z + r * cos(a),
        0.156 * k,
        0.61 * k,
        0.098 * k,
        j % 2 ? 0x456c42 : 0x75904c,
        solid,
        bulb,
        a,
        0.22 + j * 0.094,
      )
    }
    detail = false
    add(x, y + 0.671 * k, z, 0.49 * k, 0.442 * k, 0.446 * k, 0x51734b, solid, bulb)
  }
  function chair(x, z) {
    detail = true
    for (const a of [-1, 1]) {
      for (const b of [-1, 1])
        add(x + a * 0.255, 0.23, z + b * 0.262, 0.041, 0.45, 0.041, 0x513929, solid, cube, 0, b * 0.11, -a * 0.08)
      add(x + a * 0.295, 0.602, z - 0.04, 0.046, 0.049, 0.55, 0x936f51)
      add(x + a * 0.295, 0.5, z + 0.194, 0.027, 0.2, 0.03, 0x634134)
    }
    detail = false
    add(x, 0.381, z, 0.625, 0.075, 0.615, 0x674332)
    add(x, 0.465, z, 0.577, 0.097, 0.571, 0xeadabf)
    add(x, 0.687, z - 0.265, 0.618, 0.481, 0.112, 0xf5ebd0, solid, cube, 0, -0.135)
    add(x, 0.63, z - 0.143, 0.372, 0.267, 0.116, 0x317880, solid, cube, 0, -0.195)
  }
  function patio(w, depth) {
    const x = -w / 2 + 1.34,
      z = -depth + 0.72
    for (const dx of [-0.643, 0.643]) chair(x + dx, z)
    cyl(x, 0.044, z + 0.33, 0.432, 0.048, 0x46322b)
    cyl(x, 0.308, z + 0.33, 0.05, 0.53, brass)
    cyl(x, 0.582, z + 0.33, 0.68, 0.055, brass)
    cyl(x, 0.619, z + 0.33, 0.669, 0.024, 0xfaebca)
    detail = true
    for (const a of [-1, 1]) {
      cyl(x + a * 0.121, 0.68, z + 0.33, 0.092, 0.097, pearl)
      cyl(x + a * 0.121, 0.731, z + 0.33, 0.08, 0.006, 0x573422)
    }
    detail = false
    bush(w / 2 - 0.54, -depth + 0.64)
  }
  function rail(x, z, w, rotation = 0) {
    const n = Math.max(1, Math.round(w / 1.12))
    const at = (u, y, d, h, c, depth = 0.046) =>
      add(x + u * cos(rotation), y, z - u * sin(rotation), d, h, depth, c, solid, cube, rotation)
    for (let i = 0; i < n; i++) {
      const a = (i / n - 0.5) * w,
        mid = a + w / n / 2
      windowPane(x + cos(rotation) * mid, 0.544, z - sin(rotation) * mid, w / n - 0.022, 0.982, rotation)
      at(a, 0.54, 0.029, 1.068, alum)
    }
    at(w * 0.5, 0.54, 0.029, 1.068, alum)
    at(0, 1.06, w, 0.039, alum, 0.058)
    at(0, 0.069, w, 0.097, shadow, 0.058)
  }
  function bedroom(x, z, w, h, lamp) {
    const m = lamp ? suite : unlit
    add(x, h * 0.5, z - 3.76, w, h, 0.09, 0xbfa480, m)
    for (const a of [-1, 1]) add(x + a * (w / 2 - 0.044), h * 0.5, z - 1.89, 0.082, h, 3.75, 0xe3d3b8, m)
    add(x, 0.018, z - 1.9, w, 0.048, 3.78, 0xc4ad92, m)
    add(x, h - 0.03, z - 1.9, w, 0.065, 3.79, ivory, m)
    const bed = x - w * 0.125
    add(bed, 0.82, z - 3.65, 2.34, 1.16, 0.091, 0x70503e, m)
    add(bed, 0.26, z - 2.55, 1.92, 0.41, 2.07, 0x795c4b, m)
    add(bed, 0.564, z - 2.55, 1.93, 0.226, 2.07, 0xfff8e3, m)
    add(bed, 0.687, z - 1.824, 1.94, 0.04, 0.5, 0x366e79, m)
    for (const a of [-1, 1]) {
      add(bed + a * 0.454, 0.744, z - 3.22, 0.803, 0.153, 0.491, 0xfff9ef, m, cube, 0, -0.17)
      cyl(bed + a * 0.43, h - 0.073, z - 2.55, 0.109, 0.031, 0xffeece, lamp ? light : m)
    }
    add(bed + 1.31, 0.286, z - 3.32, 0.508, 0.54, 0.583, 0x7f5438, m)
    cyl(bed + 1.31, 0.688, z - 3.32, 0.04, 0.278, brass, m)
    add(bed + 1.31, 0.945, z - 3.32, 0.366, 0.324, 0.366, 0xffe2ad, lamp ? light : m, pot)
    add(bed, 1.92, z - 3.69, 1.51, 0.63, 0.061, 0x6e4e35, m)
    add(bed, 1.92, z - 3.65, 1.422, 0.56, 0.02, 0x618188, m)
    add(bed, 1.83, z - 3.637, 1.422, 0.106, 0.014, 0xf0bc83, m)
  }
  function bay(a, b, depth, h, closed, skip, omitLeft = false, omitRight = false) {
    if (skip) return // Both accessible rooms provide their own glazing, decks and rails.
    const w = b - a,
      mid = (a + b) / 2
    add(mid, 0.005, -depth / 2, w - 0.016, 0.025, depth, 0xffffff, teak)
    const offset = origin
    origin = V(offset.x + cos(angle) * mid, offset.y, offset.z - sin(angle) * mid)
    patio(w, depth)
    origin = offset
    rail(mid, 0, w - 0.026)
    for (const side of [-1, 1]) {
      if ((side === -1 && omitLeft) || (side === 1 && omitRight)) continue
      const x = mid + side * (w * 0.5 - 0.036),
        r = Math.max(0.64, depth * 0.51)
      add(x, h / 2, -depth + r / 2, 0.067, h, r, 0xe3e1d7)
      add(x, h * 0.44, -depth + r, 0.071, h * 0.88, 0.034, pearl)
      rail(x, (-depth + r) * 0.5, depth - r, PI / 2)
    }
    for (let i = 0; i <= 4; i++) add(a + (i * w) / 4, h / 2, -depth, i % 4 === 0 ? 0.117 : 0.043, h, 0.082, alum)
    for (const y of [0.059, h - 0.071]) add(mid, y, -depth, w, 0.107, 0.112, alum)
    windowPane(mid, h / 2, -depth + 0.014, w - 0.013, h - 0.11)
    add(mid, h - 0.105, -depth + 0.25, w, 0.17, 0.65, ivory)
    cyl(mid, h - 0.208, -depth + 0.394, 0.134, 0.046, 0xffe7be, light)
    add(mid, h - 0.085, -depth + 0.562, w - 0.07, 0.044, 0.066, 0xfde3bd, light)
    const lit = rand() < 0.64
    if (!closed) bedroom(mid, -depth - 0.073, w, h, lit)
    const coverage = closed ? 0.5 : 0.103 + 0.105 * rand()
    for (const edge of [-1, 1]) {
      const width = w * coverage,
        x = mid + (edge * (w - width)) / 2
      add(x, h / 2, -depth - 0.087, width, h, 0.048, lit ? 0xf5e0b7 : 0xb8c0c4, curtains)
    }
  }

  // Paired setbacks keep the seaward end centred directly below the ridge.
  const stairs = [0, 1.55, 3.27, 5.12, 7.02, 9.08, 11.27, 13.52, 15.96, 18.58]
  const top = [19.82, 22.38, 24.95, 27.52, 30.09, 32.65, floors[1], 38.21, 40.82, 43.46]
  const bays = [-16.1, -11.7, -7.3, -1.5, 2.9, 7.3, 11.7, 16.1]
  const half = 18.42,
    span = 76.2
  for (let i = 0; i < stairs.length; i++) {
    const z = stairs[i],
      len = span - 2 * z,
      y = top[i]
    basis(0, y, -span / 2)
    // A cutout through the slab AND soffit keeps the moving car clear on
    // every intermediate storey. The roof above 12F remains continuous.
    for (const [gap, overhang, level, thick, color] of [
      [0.04, 0.08, -0.153, 0.25, pearl],
      [-0.065, -0.015, -0.302, 0.06, 0xb3b7bc],
    ]) {
      const bounds = [-half - gap, half + gap, -span + z - overhang, -z + overhang]
      for (const [a, b, c, d] of y <= floors[1] ? besideLift(...bounds) : [bounds])
        add((a + b) / 2, level, (c + d + span) / 2, b - a, thick, d - c, color)
    }
    if (i === stairs.length - 1) break
    const h = top[i + 1] - y - 0.32
    for (const sign of [1, -1]) {
      const depth = 4.38
      // Front and rear share the same private balconies. A suite sized bay
      // takes the place of the standard module on the 12th floor.
      basis(0, y, sign === 1 ? -z : -span + z, sign === 1 ? 0 : PI)
      for (let j = 0; j < bays.length - 1; j++) {
        const real = i === 6 && sign === 1,
          ocean = i === 6 && sign === -1
        const hidden = rand() < 0.47 || j === 0 || j === 6
        bay(
          bays[j],
          bays[j + 1],
          depth,
          h,
          hidden,
          (real && j === 2) || (ocean && j < 2),
          j === 0 || (real && j === 3),
          j === 6 || (real && j === 1),
        )
      }
      for (const s of [1, -1]) {
        if (i === 6 && sign === -1 && s === -1) continue
        rail(s * (half + 16.1) * 0.5, 0, half - 16.1)
        rail(s * half, -depth / 2, depth, PI / 2)
        add(s * (half + 16.1) * 0.5, 0.005, -depth * 0.5, half - 16.1, 0.025, depth, 0xffffff, teak)
        bush(s * (half - 0.61), -0.61, 0, 1.24)
        add(s * half, 1.055, 0, 0.073, 0.064, 0.073, alum)
      }
      const n = Math.max(5, Math.round((len - depth * 2) / 4.62))
      const step = (len - depth * 2) / n
      basis(sign * half, y, -span / 2, (sign * PI) / 2)
      for (let j = 0; j < n; j++) {
        const a = (j - n * 0.5) * step
        const end = -span / 2 - sign * (a + step * 0.5)
        const closed = rand() < 0.45 || j === 0 || j === n - 1 || (i === 6 && sign === -1 && end > -30)
        bay(a, a + step, half - 16.1, h, closed, i === 6 && sign === 1 && j >= n - 2, j === 0, j === n - 1)
      }
    }
  }
  // Recessed galleries and a planted promenade above the public terrace.
  function screen(w, h, n, base) {
    add(0, h / 2, 0, w, h, 0.12, base)
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n
      add(x, h / 2, 0.079, w / n - 0.077, h - 0.28, 0.046, rand() < 0.33 ? 0x667681 : 0x405b6c)
      add(x, h / 2, 0.116, 0.033, h - 0.2, 0.045, alum)
      add(x + w / n / 2, h / 2, 0.14, 0.08, h, 0.14, pearl)
    }
    add(0, 0.511, 0.15, w, 0.086, 0.095, alum)
  }
  function cable(w, z) {
    for (let k = 0; k <= 6; k++) add(0, 0.147 + k * 0.148, z, w, k === 6 ? 0.042 : 0.018, 0.041, alum)
    const n = Math.ceil(w / 1.58)
    for (let i = 0; i <= n; i++) add(w * (i / n - 0.5), 0.532, z, 0.038, 1.06, 0.043, alum)
  }
  for (const s of [-1, 1]) {
    basis(s * 16.47, 12.01, -24.46, (s * PI) / 2)
    screen(49.04, 4.14, 19, pearl)
    add(0, 0.003, 0.42, 49.15, 0.29, 1.1, pearl)
    cable(49.1, 0.91)

    basis(s * 16.493, 8.15, -60, (s * PI) / 2)
    // Return the exterior mullions past the solid piers carrying the murals.
    for (const level of [0, 3.94]) {
      add(0, level + 1.98, 0.009, 22, 3.91, 0.108, 0x49637a)
      for (let k = 0; k < 9; k++) {
        const x = (k - 4) * 2.438
        add(x, level + 1.95, 0.098, 2.376, 3.49, 0.04, k % 3 === 1 ? 0x607c91 : 0x4e697e)
        add(x, level + 1.95, 0.139, 0.039, 3.51, 0.057, alum)
        add(x - 1.21, level + 1.95, 0.24, 0.112, 3.91, 0.36, pearl)
        cyl(x, level + 3.68, 0.478, 0.129, 0.049, 0xffd694, light)
      }
      add(0, level + 3.946, 0.404, 22.11, 0.312, 1.02, pearl)
      if (level === 0) cable(22, 0.823)
    }
    basis(s * 16.49, 16.25, -36.04, (s * PI) / 2)
    screen(72.15, 3.29, 26, pearl)
    cable(74.77, 1.85)
    for (let j = 0; j < 18; j++) cyl((j - 8.5) * 4, 3.2, 1.06, 0.175, 0.075, 0xffd399, light)
    basis(0, 16.25, s === 1 ? 0.01 : -72.13, s === 1 ? 0 : PI)
    screen(32.92, 3.27, 13, pearl)
    cable(36.62, s === 1 ? 1.28 : 2.46)
  }
  basis(0, 12.02, 0.04)
  screen(32.9, 4.11, 13, 0x979d9f)
  add(0, 0.665, 0.312, 33.1, 1.395, 0.23, 0xf2f0e7)
  add(0, -0.04, 0.375, 34.02, 0.337, 0.98, pearl)
  const letters = canvas(2048, 104)
  letters.fillStyle = '#123646'
  letters.font = 'bold 88px Arial'
  letters.textAlign = 'center'
  letters.fillText('KOBE   MERIKEN   PARK   ORIENTAL   HOTEL', 1024, 85, 2000)
  const sign = new T.Mesh(
    new T.PlaneGeometry(27.5, 1.36),
    new T.MeshBasicMaterial({ map: texture(letters.canvas), transparent: true, depthWrite: false }),
  )
  sign.position.set(0, 12.708, 0.443)
  parent.add(sign)
  basis(0, 16.25, -36.63)
  // No slab through the middle of the double gallery.
  for (const s of [-1, 1]) {
    add(s * 17.57, -0.152, 0, 2.0, 0.303, 76.12, pearl)
    add(0, -0.158, s * 37.23, 33.16, 0.316, 1.65, pearl)
  }
  add(0, -0.074, -24.513, 33.16, 0.151, 26.23, pearl)
  basis(0, 16.25, -72.3, PI)
  for (let i = -3; i <= 3; i++) {
    const x = i * 4.8
    add(x, 0.276, 1, 0.63, 0.54, 0.63, ivory, solid, pot)
    cyl(x, 1.24, 1, 0.125, 1.55, 0x786044)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4
      add(
        x + 0.46 * sin(a),
        2.05 + 0.125 * sin(a * 3),
        1 + 0.46 * cos(a),
        0.238,
        1.23,
        0.14,
        j % 2 ? 0x58814c : 0x446b42,
        solid,
        bulb,
        a,
        1.23 + 0.27 * sin(a * 7),
      )
    }
  }
  basis(0, 8.15, -39.48)
  add(0, -0.325, 0, 34.85, 0.594, 79.1, pearl)
  add(0, -0.646, 0, 34.72, 0.074, 79, 0xbfc1bd)
  // Service floor, terminal and open parking arcade. Keep the passenger bridges
  // and the return drives in distinct bays, with clear openings into the building.
  basis(0, 0, 0)
  add(0, 5.42, -36.7, 32.85, 0.218, 73.4, 0xb0b5b9)
  add(0, 5.375, -36.7, 32.63, 0.118, 73.1, 0x737780)
  for (const s of [1, -1]) {
    const opening = s < 0 ? -43 : -8
    for (const [a, b] of [
      [-73.45, opening - 1.65],
      [opening + 1.65, 0],
    ]) {
      basis(s * 16.272, 5.53, (a + b) / 2, (s * PI) / 2)
      screen(b - a, 1.95, Math.ceil((b - a) / 3.26), 0x878a87)
    }
    basis(s * 16.15, 1.25, -36.9, (s * PI) / 2)
    for (let j = 0; j < 13; j++) {
      const z = -0.43 - j * 6.19
      const x = (-36.9 - z) * s
      if (Math.abs(z + 19) < 2.88) continue
      cyl(x, 2.06, 0, 0.685, 4.12, pearl)
      cyl(x, 0.275, 0, 0.756, 0.55, 0xb2b3ad)
      cyl(x, 3.862, 0, 0.87, 0.455, 0xc3c5c0)
    }
    for (const x of [-33, -27, -21, -15, -9, -3, 3, 9, 15, 21, 27, 33]) {
      add(x, 3.99, -1.63, 1.95, 0.057, 0.149, 0xffe0b6, light)
      add(x, 6.12, 0.02, 1.3, 0.072, 0.25, 0xffe2ac, light)
    }
  }
  basis(0, 5.53, -0.08)
  screen(32.73, 1.95, 12, 0x999b99)
  basis(0, 5.53, -73.34, PI)
  screen(32.73, 1.95, 12, 0x999b99)
  basis(0, 1.25, -74.77, PI)
  // A deep open arcade with a second row of columns and a warm, recessed stair
  // behind either circular window, as seen looking up from the south apron.
  add(0, 2.71, -68.17, 31.94, 5.41, 0.21, 0x515960)
  add(0, 2.14, -15.7, 31.9, 4.19, 0.29, 0x636364)
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.54
    cyl(x, 3.1, 0, 0.51, 6.2, pearl)
    cyl(x, 0.275, 0, 0.634, 0.55, 0xa2a3a0)
    cyl(x, 5.89, 0, 0.782, 0.582, 0xd9d9cd)
    cyl(x, 2.06, -9.95, 0.566, 4.12, 0xd3d4ca)
    cyl(x, 6.15, 2.93, 0.18, 0.052, 0xffdda0, light)
    add(x, 4.002, -4.16, 1.584, 0.066, 0.116, 0xffe1ab, light)
    if (i !== 3) {
      add(x + 1.77, 0.478, 0.088, 3.007, 0.956, 0.27, 0xb2b2a8)
      add(x + 1.77, 0.958, 0.094, 3.066, 0.085, 0.329, 0xe6e0d2)
    }
  }
  for (const s of [-1, 1]) {
    add(13.62 * s, 3.107, -1.211, 5.16, 6.214, 0.311, ivory)
    add(12.07 * s, 3.413, -1.021, 1.175, 0.14, 1.175, 0xb59c76, solid, post, 0, PI / 2)
    add(12.07 * s, 3.413, -0.937, 1.03, 0.068, 1.03, 0x2c4046, solid, post, 0, PI / 2)
    add(12.07 * s, 3.413, -0.892, 0.034, 0.92, 0.036, alum)
    add(12.07 * s, 3.413, -0.892, 0.93, 0.034, 0.036, alum)
    for (let i = 0; i < 19; i++) {
      const h = (i + 1) * 0.211,
        x = s * (11.39 + 0.262 * i)
      add(x, h / 2, -0.121, 0.267, h, 1.51, 0xd9d5c7)
      add(x, h, 0.017, 0.269, 0.047, 1.28, 0xb1ada6)
      if (i % 3 === 0) add(x, h + 0.48, 0.635, 0.045, 1, 0.047, alum)
    }
    for (let j = 0; j < 4; j++)
      add(13.749 * s, 2.36 + j * 0.236, 0.635, 6.22, 0.041, 0.054, alum, solid, cube, 0, 0, s * 0.678)
    add(s * 16.36, 3.103, -0.056, 0.476, 6.2, 2.51, pearl)
    cyl(s * 13.54, 6.157, 0.123, 0.251, 0.046, 0xffdea4, light)
    for (let i = 0; i < 6; i++) add(s * (0.72 + i * 2.74), 6.161, 3.528, 0.16, 0.052, 0.164, 0xffdea1, light)
  }
  for (const { g, m, parts, detail } of bins.values()) {
    const mesh = new T.InstancedMesh(g, m, parts.length)
    for (const [i, [matrix, color]] of parts.entries()) {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    }
    if (m === clear) mesh.renderOrder = 2
    if (detail) smallDetails.push(mesh)
    parent.add(mesh)
  }
  bins.clear()
  const end = stairs.at(-1) + 0.8,
    h = top.at(-1)
  const roof = [V(-half, h, -span + end), V(-half, h, -end), V(half, h, -end), V(half, h, -span + end)]
  const local = V(0, 0, 0)
  return {
    roof,
    update(t, camera) {
      if (camera) {
        const p = parent.worldToLocal(local.copy(camera.position))
        const dx = Math.max(0, Math.abs(p.x) - half),
          dz = Math.max(0, Math.abs(p.z + span * 0.5) - span * 0.5)
        const near = dx * dx + dz * dz < 95 * 95 && !(Math.abs(p.x) < 16 && p.z < 0 && p.z > -70 && p.y < 19.5)
        for (const mesh of smallDetails) mesh.visible = near
      }
      light.color.setRGB(0.72 + 1.64 * t, 0.76 + 1.48 * t, 0.78 + 1.06 * t)
      suite.color.setRGB(0.92, 0.92 - 0.18 * t, 0.92 - 0.39 * t)
      unlit.color.setRGB(0.76 - 0.71 * t, 0.76 - 0.69 * t, 0.8 - 0.69 * t)
      curtains.color.setRGB(0.925 - 0.275 * t, 0.946 - 0.438 * t, 0.975 - 0.616 * t)
    },
  }
}
