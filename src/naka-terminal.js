import * as T from 'three'
import { yard } from './quay-mesh.js'
import { makeFerry } from './ferry.js'
import { canvas, texture } from './surfaces.js'
import { addClosed } from './door-signs.js'

const navy = 0x19324b,
  turquoise = 0x088c96,
  white = 0xf4f5ee,
  ash = 0xbdc9ca,
  steel = 0x657681,
  ink = 0x253644,
  warm = 0xffda93,
  gold = 0xd9a044
const right = Math.PI / 2

// A landing on each end of the elevated passage, a T junction, and a level
// entrance through the upper facade. The ground plaza remains continuous.
function gallery(yard, guard) {
  const { box, post, rod } = yard
  const head = 4.78,
    breadth = 1.68
  function span(turn, from, to, cross, columns) {
    const put = (u, h, v, w, H, d, c, light = false) =>
      turn ? box(cross + v, h, u, d, H, w, c, 0, light) : box(u, h, cross + v, w, H, d, c, 0, light)
    const point = (u, h, v) => (turn ? [cross + v, h, u] : [u, h, cross + v])
    const len = to - from,
      mid = (to + from) / 2
    put(mid, head - 0.137, 0, len, 0.206, breadth * 2, steel)
    const bays = Math.ceil(len / 1.18)
    for (let i = 0; i < bays; i++) {
      const u = from + ((i + 0.5) * len) / bays
      for (const s of [-1, 1])
        put(
          u,
          head - 0.014,
          s * 0.716,
          len / bays - 0.013,
          0.044,
          1.42,
          [0xc1b39c, 0xbeb39d, 0xc3b8a5][(i + s + 3) % 3],
        )
    }
    for (const s of [-1, 1]) {
      put(mid, head - 0.014, s * 1.56, len, 0.044, 0.24, ash)
      put(mid, head + 0.016, s * 1.455, len, 0.006, 0.064, 0x54747a)
      put(mid, head - 0.4, s * 1.26, len, 0.38, 0.29, 0x7c95a0)
      put(mid, head - 0.25, s * breadth, len, 0.46, 0.13, white)
      put(mid, head - 0.5, s * breadth, len, 0.079, 0.099, turquoise)
      const rail = (a, b) => {
        const count = Math.ceil((b - a) / 1.52),
          c = (a + b) / 2
        for (let i = 0; i <= count; i++)
          put(a + ((b - a) * i) / count, head + 0.54, s * breadth, 0.061, 1.092, 0.078, white)
        for (let i = 1; i < count; i += 3) {
          const u = a + ((b - a) * i) / count
          put(u, head + 0.33, s * 1.613, 0.37, 0.135, 0.074, steel)
          put(u, head + 0.328, s * 1.572, 0.285, 0.058, 0.021, warm, true)
        }
        put(c, head + 0.331, s * breadth, b - a, 0.5, 0.026, 0xb7c8cd)
        for (const y of [0.112, 0.575, 0.816, 1.091])
          put(c, head + y, s * breadth, b - a, y > 1 ? 0.074 : 0.04, 0.082, y > 1 ? steel : white)
      }
      if (!turn && s < 0) {
        rail(from, 149.5 - breadth)
        rail(149.5 + breadth, to)
      } else rail(from, to)
    }
    const beams = Math.round(len / 2.84)
    for (let i = 0; i < beams; i++) {
      const u = from + ((i + 0.5) * len) / beams
      put(u, head - 0.339, 0, 0.13, 0.2, 2.5, steel)
      put(u, head - 0.45, 0, 0.163, 0.047, 1.17, warm, true)
    }
    for (const u of columns) {
      const [x, , z] = point(u, 0, 0)
      guard(x, z, 0.79, 0.79)
      post(x, 0, z, 0.31, 0.414, ash, 12)
      post(x, 0.28, z, 3.65, 0.293, white, 14)
      for (const side of [-1, 1]) rod(point(u, 3.34, 0), point(u, 3.99, 1.14 * side), 0.125, ash, 8)
      put(u, 4.035, 0, 0.84, 0.26, 3.2, white)
      for (const k of [-1, 1]) put(u, 4.185, 1.26 * k, 0.52, 0.061, 0.39, ink)
    }
  }
  span(false, 115.41, 157.57, 95, [121, 130.5, 140, 149.5])
  span(true, 60.61, 95 - breadth, 149.5, [66.1, 75.77, 85.44])
}

// Shared strip of vector lettering. Mipmapped signs stay legible along the
// oblique quay approach, with a dim backlight after sunset.
function placards(group) {
  const c = canvas(2048, 2048),
    positions = [],
    uv = []
  let row = 0
  const sign = (text, x, y, z, w, h, angle, accent = '#11384e') => {
    const Y = row++ * 128
    const width = Math.min(2044, Math.round((w / h) * 126))
    c.fillStyle = accent
    c.fillRect(0, Y, width + 4, 128)
    c.fillStyle = '#fffbe8'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.font = 'bold 82px "Yu Gothic","Microsoft YaHei",Arial,sans-serif'
    c.fillText(text, width / 2 + 2, Y + 67, width - 24)
    const a = (Math.cos(angle) * w) / 2,
      b = (-Math.sin(angle) * w) / 2
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(x + u * a, y + (v * h) / 2, z + u * b)
      uv.push((u === 1 ? width + 2 : 2) / 2048, 1 - (Y + (v === 1 ? 2 : 126)) / 2048)
    }
  }
  const timetable = (x, y, z) => {
    const top = 1286
    c.save()
    c.translate(0, top)
    c.scale(1, 0.92)
    c.fillStyle = '#133749'
    c.fillRect(0, 0, 1360, 822)
    c.fillStyle = '#fff5de'
    c.textAlign = 'left'
    c.font = 'bold 73px Arial'
    c.fillText('KOBE     /     BAY   CRUISE', 54, 89)
    c.fillStyle = '#0b929f'
    c.fillRect(36, 155, 1281, 278)
    c.fillStyle = '#9cd8d0'
    c.beginPath()
    c.arc(939, 274, 96, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#eef2e1'
    for (let k = 0; k < 3; k++) c.fillRect(442 + k * 64, 365 - k * 54, 455 - k * 100, 37)
    c.beginPath()
    c.moveTo(390, 373)
    c.lineTo(1070, 345)
    c.lineTo(989, 418)
    c.lineTo(414, 418)
    c.fill()
    c.fillRect(687, 182, 8, 80)
    c.fillRect(655, 207, 72, 10)
    c.fillStyle = '#ffd782'
    c.fillRect(586, 209, 52, 50)
    c.fillRect(116, 227, 18, 152)
    c.fillRect(232, 258, 18, 121)
    c.fillRect(83, 307, 204, 9)
    for (let i = 0; i < 3; i++) {
      const y = 507 + 109 * i
      c.fillStyle = ['#196da0', '#ae4043', '#138881'][i]
      c.fillRect(53, y - 42, 159, 86)
      c.fillStyle = '#fff5de'
      c.font = 'bold 58px Arial'
      c.fillText('0' + (i + 1), 100, y)
      c.font = 'bold 46px "Yu Gothic",Arial'
      c.fillText(['みなと神戸', '港内遊覧船', '団体専用'][i], 256, y)
      c.font = 'bold 38px Arial'
      c.fillText(['MINATO KOBE', 'HARBOUR LAUNCH', 'CHARTER'][i], 794, y)
    }
    c.restore()
    for (const [u, v] of [
      [1, -1],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      positions.push(x + u * 1.35, y + v * 0.817, z)
      uv.push((u === -1 ? 1357 : 3) / 2048, 1 - (top + 0.92 * (v === 1 ? 3 : 819)) / 2048)
    }
  }
  const finish = () => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    const map = texture(c.canvas)
    const m = new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff })
    group.add(new T.Mesh(g, m))
    return (day) => {
      m.emissiveIntensity = 0.09 + 0.86 * (1 - day)
    }
  }
  return { sign, timetable, finish }
}

// The two-storey glazing is recessed from the structural bays. Face u runs
// from left to right as seen from outdoors, with depth positive outwards.
function terminal(yard, guard, sign, timetable, port) {
  const { box, post, rod } = yard
  guard(173, 94, 31, 12)
  guard(169.75, 108, 24.5, 16)
  guard(165.21, 87.69, 3.95, 0.43)
  guard(157.21, 95, 0.53, 3.95)
  guard(160.8, 87.83, 2.84, 0.15)
  box(173, 4.25, 94, 30.76, 8.48, 11.76, ink)
  box(169.75, 3.25, 108, 24.5, 6.5, 16, white)
  box(169.75, 6.55, 108, 25.08, 0.28, 16.4, ash)
  box(169.75, 2.69, 108, 24.62, 2.46, 15.93, navy)
  box(169.75, 5.25, 108, 24.62, 0.82, 15.93, steel)
  for (let i = 0; i < 9; i++) box(157.39, 3.19, 100.4 + i * 1.85, 0.25, 6.38, 0.24, white)
  for (const y of [4.51, 8.4]) {
    box(173, y, 94, 31.85, 0.52, 12.8, white)
    box(173, y - 0.309, 94, 31.82, 0.115, 12.79, 0x627786)
    box(173, y + 0.036, 94, 31.9, 0.065, 12.84, ash)
  }
  const bay = (side, x, z, width, count) => {
    const part = width / count
    const face = (u, y, p, w, h, d, c, lit = false) =>
      box(
        x + u * Math.cos(side) + p * Math.sin(side),
        y,
        z - u * Math.sin(side) + p * Math.cos(side),
        w,
        h,
        d,
        c,
        side,
        lit,
      )
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * part - width / 2
      for (const y of [0, 4.78]) {
        const H = y ? 3.21 : 4.02
        face(u, y + H / 2, 0.02, part - 0.034, H, 0.054, [0x31556a, 0x466779, 0x3d5d70, 0x37586b][i % 4])
        face(u, y + 0.27 * H, 0.061, part - 0.03, 0.42 * H, 0.042, 0x244151)
        face(u, y + 0.53 * H, 0.056, part - 0.03, 0.128 * H, 0.045, 0x294757)
        face(u, y + 0.68 * H, 0.054, part - 0.03, 0.156 * H, 0.018, 0x3e6278)
        if (i % 3 === 1) {
          const pt = (s, t) => [
            x + (u + s * part) * Math.cos(side) + 0.092 * Math.sin(side),
            y + t * H,
            z - (u + s * part) * Math.sin(side) + 0.092 * Math.cos(side),
          ]
          for (const off of [-0.245, 0.245])
            yard.quad(
              pt(off - 0.211, 0.28),
              pt(off + 0.211, 0.28),
              pt(off + 0.211, 0.693),
              pt(off - 0.211, 0.693),
              i % 2 ? 0xa7907b : 0xcbc0a7,
              'window',
            )
        }
        if (i % 4 !== 0) face(u, y + 0.864 * H, 0.058, part * 0.87, 0.133, 0.034, 0xffdeb4, true)
        face(u, y + 0.718 * H, 0.087, part, 0.073, 0.066, ash)
        face(u, y + 0.4, 0.09, part, 0.365, 0.064, 0x536d7d)
      }
      face(u, 4.1, 0.12, 0.048, 8.2, 0.07, ash)
      face(u + part / 2, 4.1, 0.134, i % 3 === 0 ? 0.18 : 0.083, 8.2, 0.19, white)
    }
    face(-width / 2, 4.1, 0.134, 0.125, 8.2, 0.22, white)
  }
  bay(Math.PI, 173, 88.1, 31, 14)
  bay(-right, 157.61, 94, 12, 6)
  bay(right, 188.39, 94, 12, 6)
  bay(0, 173, 99.9, 31, 14)
  box(173, 0.164, 94, 31.23, 0.318, 12.27, ash)
  // A column-free edge along the waiting area is carried at the ticket
  // hall's glass line. Roof ribs run deep into the main slab above.
  box(173, 3.45, 86.67, 32.9, 0.28, 3.05, white)
  box(173, 3.284, 86.67, 32.67, 0.062, 2.98, 0x886c50)
  box(173, 3.47, 85.13, 32.9, 0.103, 0.14, turquoise)
  for (let i = 0; i < 14; i++) {
    const x = 158.6 + i * 2.215
    box(x, 3.21, 86.73, 0.145, 0.129, 2.8, ash)
    box(x + 0.92, 3.238, 86.62, 1.2, 0.039, 0.121, warm, 0, true)
    if (i % 2 === 0) {
      post(x, 0, 87.675, 3.2, 0.102, white)
      rod([x, 2.495, 87.675], [x, 3.203, 86.043], 0.047, ash)
      if (x < 168) guard(x, 87.675, 0.27, 0.27)
    }
  }
  // Public hall door pairs with flanking frame, transom and lower rails.
  function doors(x, y, z, angle) {
    const face = (u, h, p, w, H, d, col, lit = false) =>
      box(
        x + u * Math.cos(angle) + p * Math.sin(angle),
        y + h,
        z - u * Math.sin(angle) + p * Math.cos(angle),
        w,
        H,
        d,
        col,
        angle,
        lit,
      )
    face(0, 1.389, 0.047, 3.91, 2.763, 0.094, ink)
    for (let i = -1.5; i <= 1.5; i++) {
      const u = i * 0.913,
        leaf = Math.abs(i) === 0.5
      face(u, 1.211, 0.124, 0.889, 2.394, 0.067, ash)
      face(u, 1.249, 0.169, 0.814, 2.176, 0.037, leaf ? 0x365f71 : 0x274255)
      face(u, 1.03, 0.198, 0.824, 0.071, 0.017, 0x87cbd1)
      face(u, 2.119, 0.187, 0.774, 0.026, 0.017, warm, true)
      if (leaf)
        addClosed(
          port,
          x + u * Math.cos(angle) + 0.194 * Math.sin(angle),
          y + 1.55,
          z - u * Math.sin(angle) + 0.194 * Math.cos(angle),
          angle,
          0.41,
        )
    }
    face(0, 2.413, 0.166, 3.894, 0.18, 0.149, steel)
    face(0, 0.033, 0.223, 3.905, 0.063, 0.469, ash)
  }
  doors(165.21, 0, 87.82, Math.PI)
  doors(157.32, 4.78, 95, -right)
  doors(157.32, 0, 95, -right)
  sign('乗船券    •    TICKETS', 165.21, 2.66, 87.704, 3.77, 0.382, Math.PI)
  sign('中突堤   かもめりあ', 165.23, 4.537, 87.554, 9.69, 0.62, Math.PI)
  sign('KOBE    •    BAY    CRUISES', 178.33, 4.537, 87.554, 10.12, 0.62, Math.PI)
  sign('KAMOMERIA', 157.21, 2.658, 95, 3.647, 0.39, -right)
  sign('関係者専用    •    STAFF ONLY', 157.199, 7.438, 95, 3.647, 0.39, -right, '#702e2b')
  box(160.8, 1.493, 87.83, 2.833, 1.766, 0.14, ash)
  timetable(160.8, 1.493, 87.748)
  // Nautical rooftop lantern, solar shades and a service core.
  for (const [w, y, h, col] of [
    [3.23, 8.784, 0.276, steel],
    [2.887, 9.45, 1.2, 0x31576b],
    [3.18, 10.106, 0.234, white],
    [2.64, 10.36, 0.31, ash],
  ])
    post(173, y - h / 2, 94, h, w, col, 32)
  for (let i = 0; i < 20; i++) {
    const angle = (Math.PI * i) / 10
    post(173 + 2.89 * Math.sin(angle), 8.9, 94 + 2.89 * Math.cos(angle), 1.2, 0.059, white, 6)
  }
  for (const x of [163, 183]) {
    box(x, 8.92, 96.44, 5.33, 0.54, 3.16, ash)
    for (let j = 0; j < 8; j++) box(x - 2.22 + j * 0.636, 9.19, 96.44, 0.32, 0.094, 3.04, steel)
  }
  for (let i = 0; i < 4; i++) {
    const x = 161 + i * 6
    box(x, 6.98, 107.7, 3.62, 0.55, 5.27, steel)
    for (let j = 0; j < 3; j++) box(x - 1.224 + 1.224 * j, 7.38, 107.7, 1.14, 0.085, 5.19, 0x35566c, 0, false, 0.047)
  }
  // Tactile approach from the south lift to ticketing and the quay edge.
  const strip = (x, z, w, d) => {
    box(x, 0.02, z, w, 0.012, d, 0xdea848)
    for (let k = -2; k <= 2; k++)
      box(
        x + (d > w ? k * 0.068 : 0),
        0.03,
        z + (d < w ? k * 0.068 : 0),
        d > w ? 0.033 : w,
        0.008,
        d < w ? 0.033 : d,
        0xf1ca70,
      )
  }
  strip(149.5, 56.93, 0.37, 0.512)
  strip(156.102, 57.254, 12.78, 0.37)
  strip(162.76, 71.082, 0.37, 27.08)
  strip(163.975, 84.832, 2.04, 0.37)
  strip(165.21, 86.262, 0.37, 2.32)
  for (const [x, z] of [
    [149.5, 57.254],
    [162.76, 57.254],
    [162.76, 84.832],
    [165.21, 84.832],
    [165.21, 87.422],
  ]) {
    box(x, 0.034, z, 0.52, 0.012, 0.52, gold)
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) box(x + i * 0.095, 0.043, z + j * 0.095, 0.052, 0.012, 0.052, 0xffcf60)
  }
}

// Waterline is -1.1. Pontoons sit 0.71 m above it, independently of the
// fixed quay, with sloping transfer bridges and black rubber fenders.
function basin(yard, sign) {
  const { box, rod, rail, post } = yard
  box(179.89, -1.51, 97.5, 22.8, 3.027, 25, 0x8a8b8b)
  box(190.02, -1.52, 97.5, 4.68, 2.994, 25, 0x8a8b8b)
  box(180.42, 0.033, 86.47, 23.84, 0.082, 2.94, 0xbfb8ab)
  box(180.42, -0.095, 85.097, 23.84, 0.195, 0.23, ash)
  // Continue the existing waterside handrail from z=62.85 to the hall.
  box(167.81, 0.089, 75.43, 0.329, 0.17, 25.2, 0x837971)
  box(167.81, 0.162, 75.43, 0.346, 0.038, 25.2, 0xbeb9ae)
  for (let i = 1; i <= 12; i++) {
    const z = 62.85 + i * 2.092
    post(167.81, 0.159, z, 1.21, 0.068, ash)
    post(167.81, 0.161, z, 0.064, 0.123, ink)
  }
  for (const [y, r] of [
    [0.321, 0.017],
    [0.643, 0.016],
    [0.962, 0.017],
    [1.282, 0.042],
  ])
    rod([167.81, y, 62.85], [167.81, y, 88], r, ash, 8)
  for (let i = 0; i < 12; i++) {
    const z = 65.18 + i * 1.693
    box(168.55, -0.104, z, 0.153, 0.222, 1.691, i % 2 ? 0x2b3940 : gold)
    if (i % 3 === 1) box(168.55, -0.91, z, 0.241, 1.279, 0.412, ink)
  }
  const piers = [175.64, 185.69, 193.46]
  const end = [53, 57.52, 61.74]
  // Third spur narrows onto the end of the fixed quay.
  box(193.61, -1.54, 88.497, 2.66, 3.078, 7, 0x8a8b8b)
  box(193.64, 0.033, 86.47, 2.61, 0.082, 2.94, 0xbfb8ab)
  for (const [index, x] of piers.entries()) {
    const length = 78 - end[index]
    const mid = (78 + end[index]) * 0.5
    box(x, -0.159, 81.49, 1.934, 0.15, 7.08, steel, 0, false, -0.066)
    for (const s of [-1, 1]) {
      rail([x + s * 0.944, 0.074, 85.01], [x + s * 0.944, -0.39, 77.991], 0.96, 0.029, ash)
      box(x + s * 0.95, -0.73, mid, 0.231, 0.61, length, 0x414954)
      box(x + s * 1.15, -0.485, mid, 0.143, 0.27, length, ash)
      for (let z = end[index] + 1; z < 78; z += 2.375) {
        box(x + s * 1.207, -0.834, z, 0.218, 0.649, 0.243, ink)
        post(x + s * 1.048, -0.36, z, 0.15, 0.112, steel, 7)
      }
    }
    box(x, -0.889, mid, 2.27, 0.892, length, 0x334656)
    box(x, -0.416, mid, 2.33, 0.079, length, 0xb39170)
    for (let z = end[index] + 0.43; z < 78; z += 0.53) box(x, -0.372, z, 2.1, 0.012, 0.033, 0x896e52)
    rail([x + 1.055, -0.375, 77.926], [x + 1.055, -0.375, end[index] + 0.071], 0.915, 0.02)
    rail([x - 1.045, -0.375, end[index] + 0.1], [x + 1.055, -0.375, end[index] + 0.1], 0.915, 0.02)
    rail([x - 1.055, -0.375, end[index] + 0.1], [x - 1.055, -0.375, end[index] + length * 0.51], 0.915, 0.02)
    rail([x - 1.055, -0.375, end[index] + length * 0.71], [x - 1.055, -0.375, 78], 0.915, 0.02)
    for (const d of [end[index] + 1.45, 76.93]) {
      post(x + 1.678, -2.6, d, 4.43, 0.221, steel)
      post(x + 1.678, 1.52, d, 0.364, 0.229, white)
      post(x + 1.678, 1.85, d, 0.164, 0.204, index === 2 ? 0xff6666 : 0x78ddd1, 8, true)
      box(x + 1.42, -0.394, d, 0.99, 0.237, 0.694, steel)
    }
    const col = [0x116296, 0xb73c37, 0x0b9493][index]
    for (const u of [-1, 1]) post(x + u * 0.86, -0.386, 77.389, 2.938, 0.087, white)
    box(x, 2.328, 77.389, 2.15, 0.681, 0.14, col)
    sign('0' + (index + 1), x, 2.325, 77.303, 0.83, 0.57, Math.PI, ['#116296', '#b73c37', '#0b9493'][index])
    for (let i = 0; i < 3; i++) {
      const z = 80.08 + 2.295 * i
      post(x + 0.916, 0.08 - 0.066 * (85 - z), z, 2.76, 0.064, white)
      rod([x + 0.916, 2.144 - 0.066 * (85 - z), z], [x - 0.8, 2.678 - 0.066 * (85 - z), z], 0.048, white)
    }
    box(x, 2.55, 81.687, 2.257, 0.108, 6.948, white, 0, false, -0.066)
    box(x - 0.965, 2.48, 81.687, 0.213, 0.112, 6.941, col, 0, false, -0.066)
  }
  for (const [a, b] of [
    [168.58, 174.5],
    [176.75, 184.58],
    [186.8, 192.33],
    [194.56, 194.94],
  ])
    rail([a, 0.071, 85.28], [b, 0.071, 85.28], 0.99, 0.026)
  // Two catenary moorings per boat. The small heave stays within the ropes'
  // slack at the bollards.
  for (const [a, b, c] of [
    [175.64, 57.3, 74.8],
    [185.69, 61.6, 73.9],
  ]) {
    for (const [z, s] of [
      [b, -1],
      [c, 1],
    ]) {
      const h = a === 175.64 ? 1.88 : 0.156
      const half = [a - 1.819, h * 0.5 - 0.404, z + s * 1.41]
      rod([a - 1.05, -0.25, z + s * 2.905], half, 0.037, 0x998668)
      rod(half, [a - 2.331, h, z], 0.037, 0x998668)
    }
  }
}

// A low, open-deck harbour launch, alongside the larger two-deck day cruiser.
function launch(group) {
  const { box, rail, post, rod, quad, flush } = yard(group)
  const skin = [
    [9, 1.7],
    [8, 2.17],
    [5, 2.28],
    [-4.5, 2.28],
    [-7, 1.89],
    [-8.5, 1.24],
    [-9.6, 0.02],
  ]
  const bands = [
    [-0.48, 0.736, 0x553331],
    [0.111, 0.913, 0x154471],
    [0.99, 0.981, white],
    [1.31, 1, 0x2082ad],
    [1.44, 1, 0x75472f],
  ]
  for (let i = 1; i < skin.length; i++) {
    const point = (s, j, k) => [s * skin[j][1] * bands[k][1], bands[k][0], skin[j][0]]
    for (const s of [-1, 1]) {
      for (let k = 1; k < bands.length; k++) {
        quad(point(s, i - 1, k - 1), point(s, i, k - 1), point(s, i, k), point(s, i - 1, k), bands[k - 1][2])
        if (i === 1 && s === 1)
          quad(point(1, 0, k - 1), point(-1, 0, k - 1), point(-1, 0, k), point(1, 0, k), bands[k - 1][2])
      }
      rail(point(s, i - 1, 4), point(s, i, 4), 0.75, 0.023)
    }
    quad(point(1, i, 4), point(-1, i, 4), point(-1, i - 1, 4), point(1, i - 1, 4), 0xb78e6f)
  }
  rail([-1.7, 1.44, 9], [1.7, 1.44, 9], 0.77, 0.023)
  box(0, 1.827, 0, 3.526, 0.77, 12.4, white)
  box(0, 2.667, 0, 3.56, 0.987, 12.23, 0x183d55)
  box(0, 3.234, 0, 3.96, 0.234, 12.93, white)
  box(0, 3.367, 0, 3.741, 0.046, 12.61, 0x4caac0)
  for (const s of [-1, 1]) {
    for (let k = -6; k <= 6; k++) box(s * 1.811, 2.65, k, 0.109, 1.031, 0.089, white)
    for (let j = 0; j < 5; j++) box(s * 1.795, 2.931, j * 2 - 3.46, 0.061, 0.102, 0.831, warm, 0, true)
    for (let k = 0; k < 6; k++) box(s * 2.259, 1.041, -4 + k * 1.872, 0.18, 0.59, 0.223, ink, 0, false, -0.2)
    rail([s * 1.786, 3.361, -6.11], [s * 1.786, 3.361, 6.11], 0.88, 0.024)
    for (let j = 0; j < 5; j++) {
      const z = -0.461 + 1.121 * j
      box(s * 0.941, 3.661, z, 1.148, 0.135, 0.474, white)
      box(s * 0.941, 3.849, z + 0.2, 1.148, 0.391, 0.12, 0x30537c)
    }
    for (let j = 0; j < 3; j++) box(s * (0.4 + j * 0.482), 2.679, -6.123, 0.051, 1.084, 0.071, white)
  }
  for (const z of [-6.11, 6.11]) rail([-1.786, 3.361, z], [1.786, 3.361, z], 0.88, 0.024)
  box(0, 3.698, -3.837, 2.76, 0.64, 3.193, white)
  box(0, 4.39, -3.887, 2.766, 0.782, 3.08, 0x183d55)
  box(0, 4.868, -3.887, 3.13, 0.15, 3.354, white)
  for (const k of [-1, 0, 1]) box(k * 1.32, 4.391, -5.434, 0.078, 0.784, 0.06, white)
  for (const y of [0, 0.4]) box(0, 5.445 + y, -3.5, 1.393, 0.082, 0.081, ash)
  post(0, 4.92, -3.5, 1.636, 0.06, white)
  post(0, 6.542, -3.5, 0.095, 0.078, warm, 7, true)
  post(0, 3.367, 3.871, 1.616, 0.674, 0xf7a43a, 16)
  post(0, 4.981, 3.871, 0.351, 0.724, navy, 16)
  return flush()
}

export function nakaTerminal(parent, guard) {
  const port = new T.Group()
  port.name = 'Naka Pier • Kamomeria cruise terminal and skywalk'
  parent.add(port)
  const tools = yard(port)
  const { sign, timetable, finish } = placards(port)
  gallery(tools, guard)
  terminal(tools, guard, sign, timetable, port)
  basin(tools, sign)
  const light = tools.flush(),
    backlight = finish()
  port.children.forEach((mesh) => {
    if (mesh.material?.vertexColors && mesh.material.isMeshLambertMaterial) {
      // The standard yard material is shared with the fleet. Only the
      // closed bridge slabs need back-face-only shadows to avoid striping.
      mesh.material = mesh.material.clone()
      mesh.material.shadowSide = T.BackSide
      mesh.castShadow = true
    }
  })
  const cruiser = makeFerry()
  cruiser.scale.setScalar(0.812)
  cruiser.rotation.y = right
  cruiser.position.set(171.64, -1.1, 66.35)
  const tender = new T.Group()
  tender.position.set(181.91, -1.1, 67.811)
  const running = launch(tender)
  port.add(cruiser, tender)
  return (t, day) => {
    light(day)
    backlight(day)
    running(day)
    cruiser.userData.update(day)
    cruiser.position.y = -1.1 + 0.025 * Math.sin(t * 0.865)
    cruiser.rotation.x = 0.004 * Math.sin(t * 0.645)
    tender.position.y = -1.1 + 0.029 * Math.sin(t * 1.16 + 0.7)
    tender.rotation.z = 0.006 * Math.sin(t * 0.913 + 0.18)
  }
}
