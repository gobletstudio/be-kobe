import * as T from 'three'
import { canvas, texture, randomize } from './surfaces.js'
import { makeLobby } from './lobby.js'
import { makeRestaurant } from './restaurant.js'
import { makeSuite } from './suite.js'
import { dinersAtDoor } from './hotel-people.js'
import { lobbyAngle, hotelPoint, insidePoint, floors, liftPlan } from './hotel-plan.js'

const { abs, hypot, PI } = Math
const { clamp, smootherstep: smooth, lerp } = T.MathUtils
function view(label, f, x, z, tx, tz, ty, scale) {
  const a = hotelPoint(x, z, floors[f] + 1.62),
    b = hotelPoint(tx, tz, floors[f] + ty)
  return [label, a.x, a.z, a.y, b.x, b.z, b.y, scale]
}
export const hotelViews = [
  view('酒店正门', 0, 4, 8.4, 4, -2, 1.45, 0.96),
  view('中庭大堂', 0, -7.4, -11, -7.4, -25, 2.8, 0.74),
  view('海景餐厅', 0, -4, -51.5, 0, -63, 1.76, 0.76),
  view('客房直梯', 0, 2.8, -24.85, 2.8, -27, 1.27, 0.82),
  view('12 楼走廊', 1, 3.2, -25.65, -6, -25.45, 1.44, 0.95),
  view('1206 客房', 1, -3.25, -21.02, -5.18, -17.58, 1.12, 0.8),
  parkView(),
  view('酒店前台', 0, 5, -11.58, 8.6, -7.9, 1.35, 0.85),
  view('看海露台', 0, -4, -73.6, 2, -79, 1.45, 0.85),
  lookout('餐厅俯瞰', 0, -49.9, 14.42, 0, -60.2, 9.45, 0.72),
  lookout('中突堤', -76, -158, 84, 0, -30, 13, 0.84),
  lookout('海侧立面', 0, -141, 13, 0, -60, 19.6, 0.96),
  lookout('客房阳台', -5, 2.4, 39, -4.4, -13, 35.9, 0.99),
  lookout('东侧泊位', -60, -1, 18, -32, -43, 6, 0.8),
  view('大堂沙发', 0, -7.25, -38.9, -5.29, -38.9, 0.65, 0.81),
  view('料理岛台', 0, 0, -53.16, 0, -54.64, 1.15, 0.88),
  view('餐厅看花火', 0, -4, -73.65, 0, -205, 23, 1.2),
  view('1206 浴室', 1, -5.48, -22.69, -7.1, -22.39, 1.32, 0.78),
  view('12 楼海湾长廊', 1, 10.445, -25.77, 10.46, -48.41, 1.46, 1.04),
  view('咖啡与果汁', 0, -13.49, -57.524, -15.01, -57.524, 1.35, 0.83),
  view('1206 电视', 1, -3.24, -19.35, -1.747, -19.35, 1.44, 1.34),
]
export const islandView = view('岛台全景', 0, 0, -50.6, 0, -55.2, 1.38, 1.14)
export const oceanView = view('1213 海景套房', 1, 12.23, -55.095, 14.29, -58.037, 1.137, 0.86)
function lookout(label, x, z, y, u, v, h, k) {
  const a = hotelPoint(x, z, y),
    b = hotelPoint(u, v, h)
  return [label, a.x, a.z, y, b.x, b.z, h, k]
}
function parkView() {
  const a = hotelPoint(-4.14, -11.57)
  return ['公园景阳台', a.x, a.z, floors[1] + 1.62, 46, 29, 10.5, 0.89]
}

// Static architectural detailing is grouped by transform and finish. Moving
// leaves, lift and landing doors remain independent when the vertex data is batched.
export function makeHotelVisit(sound) {
  const group = new T.Group()
  group.name = 'Meriken Park · Oriental Hotel'
  group.position.copy(hotelPoint(0, 0, 0))
  group.rotation.y = lobbyAngle
  const lobby = makeLobby(),
    restaurant = makeRestaurant(),
    suite = makeSuite()
  lobby.group.add(restaurant.group)
  lobby.blocks.push(...restaurant.blocks)
  const areas = [lobby, suite]
  for (const [i, a] of areas.entries()) {
    a.group.position.y = floors[i]
    group.add(a.group)
  }
  const sub = (p, x = 0, y = 0, z = 0) => {
    const g = new T.Group()
    p.add(g)
    g.position.set(x, y, z)
    return g
  }
  const gold = 0xceaa70,
    bronze = 0x78563d,
    ivory = 0xe6d6b8,
    ocean = 0x15343d,
    dark = 0x392620
  const warm = new T.Color(0xffe6ae).multiplyScalar(1.05)
  const glass = new T.MeshBasicMaterial({ transparent: true, opacity: 0.14, color: 0xbadbef, depthWrite: false })
  const solid = new T.MeshBasicMaterial({ vertexColors: true })
  const cube = new T.BoxGeometry().toNonIndexed(),
    bins = new Map()
  const rnd = randomize(3214)
  function finish(colors, grains = 0) {
    const c = canvas(512),
      g = c.createLinearGradient(0, 0, 512, 0)
    for (const [i, n] of colors.entries()) g.addColorStop(i / (colors.length - 1), n)
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < grains; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(253,232,189,.045)' : 'rgba(20,3,0,.065)'
      c.fillRect(rnd() * 512, rnd() * 800 - 400, 0.4 + 1.15 * rnd(), 256 + 420 * rnd())
    }
    const shade = c.createLinearGradient(0, 0, 0, 512)
    for (const [y, t] of [
      [0, 0.33],
      [0.09, 0],
      [0.66, 0.09],
      [1, 0.46],
    ])
      shade.addColorStop(y, 'rgba(31,13,2,' + t + ')')
    c.fillStyle = shade
    c.fillRect(0, 0, 512, 512)
    return new T.MeshBasicMaterial({ map: texture(c.canvas), vertexColors: true })
  }
  const oak = finish(['#754130', '#9a5e42', '#965738', '#80442b'], 1950)
  const steel = finish(['#947965', '#e6d6bb', '#bfaa8c', '#ede3cb', '#b8a489', '#998169'], 460)
  function box(p, x, y, z, w, h, d, color, mat = solid) {
    if (!bins.has(p)) bins.set(p, new Map())
    const m = bins.get(p)
    if (!m.has(mat)) m.set(mat, { xyz: [], rgb: [], uv: [] })
    const { xyz, rgb, uv } = m.get(mat),
      c = color.isColor ? color : new T.Color(color)
    const a = cube.attributes
    for (let i = 0; i < 36; i++) {
      const k = 1 - 0.2 * Math.abs(a.normal.getX(i)) + 0.13 * a.normal.getY(i)
      xyz.push(x + w * a.position.getX(i), y + h * a.position.getY(i), z + d * a.position.getZ(i))
      rgb.push(c.r * k, c.g * k, c.b * k)
      uv.push(a.uv.getX(i), a.uv.getY(i))
    }
  }
  const lettering = new Map()
  function panel(p, x, y, z, w, h, copy, fg = '#f6d79e', bg = '#172e35', rot = 0) {
    let mat = lettering.get(copy)
    if (!mat) {
      const width = w >= 5 ? 4096 : w >= 3 ? 2048 : w >= 1.5 ? 1536 : w > 0.55 ? 1024 : 256
      const height = Math.min(768, Math.max(96, Math.ceil((width * h) / w)))
      const c = canvas(width, height)
      c.fillStyle = bg
      c.fillRect(0, 0, width, height)
      c.fillStyle = fg
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold ' + Math.round(height * 0.59) + 'px Georgia, "Microsoft YaHei",sans-serif'
      c.fillText(copy, width / 2, height * 0.53, width * 0.94)
      mat = new T.MeshBasicMaterial({ map: texture(c.canvas) })
      lettering.set(copy, mat)
    }
    const s = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    p.add(s)
    s.position.set(x, y, z)
    s.rotation.y = rot
    return s
  }
  const entry = sub(group, 4, floors[0], 0)
  box(entry, 0, 3.17, 1.74, 6.86, 0.24, 3.75, ivory)
  box(entry, 0, 2.987, 1.74, 6.55, 0.14, 3.6, bronze)
  box(entry, 0, 3.095, 3.6, 6.99, 0.418, 0.134, ocean)
  panel(entry, 0, 3.085, 3.675, 5.94, 0.364, 'KOBE  MERIKEN  PARK   ORIENTAL  HOTEL')
  box(entry, 0, 3.285, 3.67, 6.95, 0.015, 0.014, gold)
  box(entry, 0, 2.901, 3.67, 6.95, 0.015, 0.014, gold)
  box(entry, 0, 2.874, 3.56, 6.94, 0.024, 0.17, warm)
  box(entry, 0, 0.008, 0.84, 3.65, 0.015, 1.62, ocean)
  box(entry, 0, 0.018, 0.11, 3.63, 0.014, 0.094, gold)
  for (let i = -2; i < 3; i++) for (const z of [1, 2.63]) box(entry, i * 1.28, 2.91, z, 0.129, 0.032, 0.129, warm)
  for (const s of [-1, 1]) {
    box(entry, 3.03 * s, 1.49, 3.04, 0.29, 3.02, 0.29, ivory)
    box(entry, 3.03 * s, 0.23, 3.04, 0.338, 0.46, 0.338, bronze)
    box(entry, 3.03 * s, 1.72, 3.19, 0.092, 1.31, 0.034, warm)
    box(entry, 1.835 * s, 1.3, 0, 0.11, 2.64, 0.222, bronze)
  }
  box(entry, 0, 2.65, 0, 3.79, 0.129, 0.2, gold)
  const leaves = [-1, 1].map((s) => {
    const p = sub(entry, 0, 0, 0.065)
    box(p, 0, 1.3, 0, 1.756, 2.56, 0.018, 0xffffff, glass)
    for (const j of [-1, 1]) box(p, j * 0.875, 1.29, 0, 0.05, 2.57, 0.06, gold)
    for (const y of [0.075, 1.07, 2.56]) box(p, 0, y, 0, 1.7, y === 0.075 ? 0.12 : 0.05, 0.058, gold)
    box(p, -s * 0.672, 1.14, 0.035, 0.042, 0.57, 0.052, bronze)
    return p
  })
  const door = sub(group, -4, floors[1], -24.1)
  box(door, 0, 1.074, 0, 1.278, 2.148, 0.064, 0xffffff, oak)
  for (const s of [-1, 1]) {
    box(door, 0, 1.077, s * 0.035, 1.095, 1.924, 0.01, bronze)
    box(door, 0, 1.077, s * 0.042, 1.069, 1.898, 0.01, 0xffffff, oak)
    box(door, 0.482, 1.021, s * 0.05, 0.096, 0.309, 0.02, dark)
    box(door, 0.482, 1.12, s * 0.063, 0.069, 0.043, 0.012, 0xa8d5aa)
    box(door, 0.482, 0.977, s * 0.063, 0.039, 0.039, 0.017, gold)
    box(door, 0.403, 0.977, s * 0.069, 0.193, 0.033, 0.013, gold)
    box(door, 0, 1.5, s * 0.05, 0.024, 0.024, 0.014, gold)
  }
  // Each leaf has one exposed leading edge. Lay the bronze and steel
  // side by side, so their end faces never coincide as the doors slide.
  const halfLeaf = 0.351
  function slidingLeaf(parent, side, inside) {
    const leaf = sub(parent, 0, 0, inside ? -0.159 : -0.107)
    // Tuck the outer panel past the jamb to close the diagonal sightline
    // into the empty shaft from the far end of the guest corridor.
    const rim = 0.014,
      overlap = inside ? 0 : 0.052
    const width = 2 * halfLeaf - rim + overlap
    box(leaf, (side * (rim + overlap)) / 2, 1.109, 0, width, 2.214, 0.039, inside ? 0xffffff : 0xeee9e0, steel)
    box(leaf, -side * (halfLeaf - rim / 2), 1.109, 0, rim, 2.214, 0.045, bronze)
    return leaf
  }
  const cars = liftPlan.centers.map((center, index) => {
    const name = 'ABC'[index]
    const cab = sub(group, center, floors[0], liftPlan.front)
    cab.name = 'Guest lift ' + name + ' · 3F ↔ 12F'
    const indicators = []
    const landing = areas.map((_, i) => {
      const p = sub(group, center, floors[i], liftPlan.front)
      const h = i ? 2.57 : 3.81
      for (const side of [-1, 1]) {
        box(p, side * 1.1075, h / 2, 0, 0.745, h, 0.158, 0xe4d6c6, oak)
        box(p, side * 0.729, 1.095, 0.016, 0.068, 2.19, 0.195, gold)
        box(p, side * 0.766, 1.095, 0.096, 0.012, 2.19, 0.048, bronze)
        box(p, side * 1.395, h / 2, 0.088, 0.023, h, 0.026, gold)
        box(p, side * 1.35, h / 2, 0.089, 0.012, h, 0.024, bronze)
        box(p, side * 1.12, 0.062, 0.099, 0.69, 0.124, 0.04, dark)
        box(p, side * 1.12, 0.134, 0.099, 0.69, 0.012, 0.04, gold)
      }
      box(p, 0, (h + 2.19) * 0.5, 0, 1.47, h - 2.19, 0.158, 0xe4d6c6, oak)
      box(p, 0, 2.206, 0.025, 1.556, 0.052, 0.21, gold)
      box(p, 0, 2.391, 0.084, 1.472, 0.243, 0.017, bronze)
      panel(p, 0, 2.391, 0.101, 1.45, 0.221, name + '    /    ' + (i ? '12F   GUEST  ROOMS' : '3F   GUEST  LIFT'))
      if (!i) {
        for (const y of [2.765, 3.578]) box(p, 0, y, 0.091, 2.55, 0.018, 0.02, gold)
        if (index === 1) {
          box(p, 0, 3.17, 0.114, 4.74, 0.49, 0.042, bronze)
          panel(p, 0, 3.17, 0.141, 4.71, 0.464, '客室   •   G U E S T   L I F T S   /   12F')
        } else {
          for (let k = -1; k < 2; k++)
            box(p, (index === 0 ? -0.64 : 0.64) + k * 0.067, 3.166, 0.086, 0.031, 0.415 - 0.13 * abs(k), 0.014, gold)
        }
      }
      box(p, 0, 0.003, -0.042, 1.415, 0.012, 0.224, bronze)
      for (const z of [-0.019, -0.057]) box(p, 0, 0.011, z, 1.4, 0.003, 0.02, gold)
      box(p, 1.064, 1.24, 0.101, 0.175, 0.482, 0.045, 0xffffff, steel)
      panel(p, 1.064, 1.326, 0.128, 0.134, 0.128, i ? '▼' : '▲', '#f5d796', '#1d2131')
      box(p, 1.064, 1.15, 0.13, 0.086, 0.086, 0.023, dark)
      const indicator = new T.Mesh(new T.BoxGeometry(0.068, 0.068, 0.018), new T.MeshBasicMaterial({ color: 0xb49670 }))
      indicator.position.set(1.064, 1.15, 0.149)
      p.add(indicator)
      indicators.push(indicator)
      return [-1, 1].map((side) => slidingLeaf(p, side, false))
    })
    box(cab, 0, -0.048, -1.44, 2.72, 0.092, 2.55, bronze)
    box(cab, 0, 0.001, -1.45, 2.49, 0.007, 2.31, ivory)
    box(cab, 0, 0, -0.197, 1.392, 0.009, 0.115, gold)
    box(cab, 0, 0.006, -1.45, 2.26, 0.005, 2.11, ocean)
    for (const side of [-1, 1]) {
      box(cab, side * 1.082, 0.009, -1.45, 0.013, 0.003, 2.012, gold)
      box(cab, 0, 0.009, -1.45 + side * 0.999, 2.153, 0.003, 0.013, gold)
    }
    box(cab, 0, 2.464, -1.44, 2.72, 0.1, 2.55, bronze)
    box(cab, 0, 2.403, -1.44, 2.57, 0.024, 2.4, ivory)
    for (let i = -1; i <= 1; i++) box(cab, i * 0.732, 2.384, -1.44, 0.642, 0.023, 1.97, warm)
    box(cab, 0, 1.217, -2.705, 2.72, 2.44, 0.1, 0xffffff, oak)
    box(cab, 0, 1.51, -2.641, 1.92, 0.761, 0.055, gold)
    panel(cab, 0, 1.51, -2.608, 1.876, 0.719, 'ORIENTAL  HOTEL')
    box(cab, 0, 0.92, -2.548, 2.59, 0.036, 0.046, gold)
    box(cab, 0, 2.305, -0.234, 2.72, 0.235, 0.1, bronze)
    for (const s of [-1, 1]) {
      box(cab, s * 1.37, 1.205, -1.44, 0.061, 2.414, 2.54, dark)
      for (let j = 0; j < 4; j++) {
        box(cab, s * 1.339, 1.205, -0.544 - j * 0.603, 0.096, 2.41, 0.597, 0xffffff, oak)
        box(cab, s * 1.288, 1.205, -0.242 - j * 0.603, 0.016, 2.41, 0.021, gold)
      }
      box(cab, s * 1.236, 0.92, -1.46, 0.042, 0.042, 2.193, gold)
      box(cab, s * 1.033, 1.092, -0.232, 0.674, 2.19, 0.085, 0xffffff, steel)
      box(cab, s * 1.047, 1.3, -0.282, 0.275, 0.893, 0.029, dark)
      for (const y of [1.04, 1.556]) box(cab, s * 1.047, y, -0.299, 0.211, 0.01, 0.01, bronze)
      for (let i = 0; i < 2; i++)
        panel(cab, s * 1.047, 1.19 + i * 0.201, -0.302, 0.138, 0.119, i ? '12' : '3', '#493527', '#f4d197', PI)
    }
    const inner = [-1, 1].map((side) => slidingLeaf(cab, side, true))
    const display = canvas(512, 116)
    const led = new T.Mesh(new T.PlaneGeometry(0.851, 0.167), new T.MeshBasicMaterial({ map: texture(display.canvas) }))
    led.position.set(0, 2.296, -0.287)
    led.rotation.y = PI
    cab.add(led)
    let lastText = ''
    function setDisplay(n, direction) {
      const next = direction + '   ' + n + ' F'
      if (next === lastText) return
      lastText = next
      display.fillStyle = '#17292d'
      display.fillRect(0, 0, 512, 116)
      display.fillStyle = '#ffdfa3'
      display.textAlign = 'center'
      display.font = 'bold 84px Arial'
      display.fillText(next, 256, 89)
      led.material.map.needsUpdate = true
    }
    return { cab, name, center, landing, inner, indicators, setDisplay, open: 0, floor: 0 }
  })
  function nearest(x) {
    return cars.reduce((a, b) => (abs(a.center - x) <= abs(b.center - x) ? a : b))
  }
  for (const [p, m] of bins)
    for (const [mat, b] of m) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.xyz, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.rgb, 3))
      if (mat.map) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      p.add(new T.Mesh(g, mat))
    }
  bins.clear()
  cube.dispose()
  const oceanDoor = door.clone()
  oceanDoor.rotation.y = PI
  oceanDoor.position.set(10.59, floors[1], -52.1)
  group.add(oceanDoor)
  const doors = [
    { leaf: door, no: 1206, x: -4, z: -24.1, side: 1, open: 0, wanted: false },
    { leaf: oceanDoor, no: 1213, x: 10.59, z: -52.1, side: -1, open: 0, wanted: false },
  ]

  // Circulation uses the same local frame and door positions as the rendering.
  let entryOpen = 0,
    roomNumber = null,
    ride = null
  function blocked(X, Z, eye, riding) {
    if (eye < 6.5 || Z > -68) return
    const { x, z } = insidePoint(X, Z)
    const r = 0.229,
      car = nearest(x),
      dx = abs(x - car.center),
      top = eye > 23
    if (!top && z > 0) {
      if (abs(x - 4) < 2.06 && z < 0.282 && (riding || abs(x - 4) + r > 1.78 * entryOpen)) return true
      if (hypot(abs(x - 4) - 3.03, z - 3.04) < 0.426) return true
      return
    }
    if (riding) return true
    if (z < liftPlan.front + 0.36 && z > liftPlan.back - r && x > liftPlan.left - r && x < liftPlan.right + r) {
      if (z < -29.32 || dx > 1.02) return true
      if (car.floor !== +top || (z > -27.55 && dx + r > 0.69 * car.open)) return true
      return false
    }
    if (top) {
      if (z < -52.1) {
        if (x < 7.3 + r || x > 18.42 - r || z < -64.93 + r) return true
      } else if (z > -11.546 || abs(x) > 11.9 - r) return true
      if (abs(x) < 8.95 + r && z < -27 + r && z > -49.2 - r) return true
      if (z > -24.08 && (x < -7.04 || x > -1.76)) return true
      for (const d of doors) {
        const u = d.side * (x - d.x)
        if (abs(z - d.z) < 0.306 && (u < -0.64 + r + 1.29 * (1 - d.open) || u > 0.64 - r)) return true
      }
      if (suite.controls.blocked(x, z, r)) return true
    } else {
      if (abs(x) > (z < -71 ? 17.4 : 16.375) - r || z < -79 + r) return true
      if (z > -0.32 && abs(x - 4) + r > 1.78 * entryOpen) return true
    }
    return areas[+top].blocks.some(([l, h, b, t]) => x > l - r && x < h + r && z > b - r && z < t + r)
  }
  // Give each cushion its own target and facing. Only seats on the player's
  // floor and on the near side of any furniture can be selected.
  const seats = [[...lobby.seats, ...restaurant.seats], suite.seats].map((row, i) =>
    row.map((s) => ({
      ...s,
      ...hotelPoint(s.x, s.z, floors[i]),
      yaw: lobbyAngle + s.yaw,
      sofa: !s.bed,
    })),
  )
  const ray = new T.Ray(), hit = new T.Vector3(), bounds = new T.Box3(), up = new T.Vector3(0, 1, 0)
  function seatAt(p, d, eye = p) {
    if (ride || !p || p.y < 6.5) return null
    const i = +(p.y > 23),
      { x, z } = insidePoint(p.x, p.z)
    if (i) {
      if (z < -24.08 && z > -52.1) return null
      // Aim through the actual camera, including the shoulder offset in TPS.
      const origin = insidePoint(eye.x, eye.z)
      ray.origin.set(origin.x, eye.y - floors[i], origin.z)
      ray.direction.copy(d).applyAxisAngle(up, -lobbyAngle)
    }
    let best = Infinity,
      found = null
    for (const s of seats[i]) {
      const dx = s.x - p.x,
        dz = s.z - p.z,
        distance = hypot(dx, dz)
      if (distance > (s.bed ? 3.46 : 2.65) || d.y > 0.17) continue
      const goal = insidePoint(s.x, s.z)
      let score
      if (i) {
        // The desk chair is only reachable from the back. The bed has two
        // adjacent hit volumes, selectable from the foot as well as either side.
        const w = s.bed ? 1.08 : 0.36, depth = s.bed ? 0.5 : 0.35
        bounds.min.set(goal.x - w, 0.14, goal.z - depth)
        bounds.max.set(goal.x + w, s.bed ? 0.84 : 0.97, goal.z + depth)
        if (!ray.intersectBox(bounds, hit)) continue
        score = ray.origin.distanceTo(hit)
      } else {
        if (dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw) > 0.31) continue
        const along = (dx * d.x + dz * d.z) / Math.max(0.01, hypot(d.x, d.z))
        const miss = abs(dx * d.z - dz * d.x) / Math.max(0.01, hypot(d.x, d.z))
        if (along < 0.16 || miss > 0.46 + distance * 0.13) continue
        score = miss + 0.16 * distance
      }
      if (score >= best) continue
      const hidden = areas[i].blocks.some(([l, r, b, t]) => {
        if (goal.x >= l && goal.x <= r && goal.z >= b && goal.z <= t) return false
        const X = goal.x - x || 1e-9,
          Z = goal.z - z || 1e-9
        const a = (l - x) / X,
          c = (r - x) / X,
          e = (b - z) / Z,
          f = (t - z) / Z
        return Math.max(0, Math.min(a, c), Math.min(e, f)) < Math.min(0.85, Math.max(a, c), Math.max(e, f))
      })
      if (!hidden) {
        found = s
        best = score
      }
    }
    return found
  }
  function nearby(p, direction, eye = p, held) {
    if (!p || p.z > -67 || p.y < 6.5 || ride) return null
    const { x, z } = insidePoint(p.x, p.z)
    const car = nearest(x)
    if (z < (p.y > 23 ? -25.05 : -24.28) && z > -29.42 && abs(x - car.center) <= 1.48)
      return {
        hotel: 'lift',
        label: car.name + (p.y > 23 ? ' 梯下楼 · 3F 大堂' : ' 梯上楼 · 12F 客房'),
        anchor: hotelPoint(car.center, liftPlan.front, floors[+(p.y > 23)] + 1.35),
      }
    if (p.y > 23) {
      if (direction && (z > -24.08 || z < -52.1)) {
        const origin = insidePoint(eye.x, eye.z)
        ray.origin.set(origin.x, eye.y - floors[1], origin.z)
        ray.direction.copy(direction).applyAxisAngle(up, -lobbyAngle)
        const fixture = suite.controls.target(ray, held, x, z)
        if (fixture) return fixture
      }
      for (const d of doors) {
        if (abs(z - d.z) >= 1.85 || abs(x - d.x) > 1 || abs(z - d.z) < 0.32) continue
        return {
          hotel: 'room', door: d,
          label: d.wanted ? '关上房门' : (z - d.z) * d.side > 0 ? '打开房门 · 走廊' :
            d.no === 1206 ? '打开 1206 房门' : '打开 1213 海景套房',
          anchor: hotelPoint(d.x, d.z, floors[1] + 1.35),
        }
      }
    }
    return null
  }
  function use(p, q = nearby(p), purse, nav) {
    if (!q) return
    if (q.hotel === 'fixture') return q.act(purse, nav)
    if (q.hotel === 'room') {
      const d = q.door
      d.wanted = !d.wanted
      if (d.wanted && roomNumber !== d.no) {
        roomNumber = d.no
        nav?.toast('已领取房卡 · ' + roomNumber)
      }
      return
    }
    const { x, z } = insidePoint(p.x, p.z)
    ride = { age: 0, x, z, from: +(p.y > 23), car: nearest(x), ring: false }
    ride.car.from = ride.from
  }
  function reset() {
    ride = null
    entryOpen = 0
    for (const d of doors) {
      d.wanted = false
      d.open = 0
      d.leaf.position.x = d.x
    }
    for (const car of cars) car.open = 0
  }
  const approach = (v, t, d) => v + clamp(t - v, -d, d)
  function update(p, dt, toast) {
    const { x, z } = insidePoint(p.x, p.z)
    const top = p.y > 23
    // A direct room preset skips the entrance lock. Keep the same check-in
    // status as a visitor who walked through the gallery.
    if (top && x > 7.3 && x < 18.42 && z < -52.41 && z > -64.93) roomNumber = 1213
    if (top && x > -7.3 && x < -1.5 && z > -23.79 && z < -11.27) roomNumber = 1206
    const entrance = dinersAtDoor || (p.y > 6.5 && !top && abs(x - 4) < 2.6 && abs(z) < 3.2)
    entryOpen = approach(entryOpen, entrance ? 1 : 0, dt * 2.1)
    for (const d of doors) {
      if (!top || hypot(x - d.x, z - d.z) > 3.2) d.wanted = false
      if (top && abs(z - d.z) < 0.325 && abs(x - d.x) < 0.75) d.wanted = true
      d.open = approach(d.open, d.wanted ? 1 : 0, dt * 1.92)
      d.leaf.position.x = d.x - d.side * 1.294 * smooth(d.open, 0, 1)
    }
    suite.controls.step(dt, x, z, top)
    leaves.forEach((v, i) => (v.position.x = (2 * i - 1) * (0.9 + 1.81 * smooth(entryOpen, 0, 1))))
    let travel = 0,
      turn = null
    // Finish boarding on the current floor before accepting a second
    // call. The player keeps the queued ride without pressing the key again.
    const active = ride?.age === 0 && ride.car.npcCall ? null : ride?.car
    if (active) {
      const { cab, center, open } = active
      active.floor = ride.from
      const a = (ride.age += dt),
        from = ride.from,
        to = 1 - from
      // Guide the last steps across the threshold, turn towards the door,
      // close both doors, then lift the actual camera with the cabin.
      const align = smooth(a, 0.08, 0.61),
        walk = smooth(a, 0.54, 1.44)
      const at = hotelPoint(lerp(ride.x, center, align), lerp(ride.z, -28.77, walk))
      p.x = at.x
      p.z = at.z
      travel = smooth(a, 2.31, 6.07)
      cab.position.y = lerp(floors[from], floors[to], travel)
      p.y = cab.position.y + 1.62
      turn = smooth(a, 1.17, 2.48)
      active.open = a < 1.54 ? Math.max(open, smooth(a, 0, 0.54)) : 1 - smooth(a, 1.54, 2.25) + smooth(a, 6.15, 6.92)
      if (a >= 6.07) {
        active.floor = to
        if (!ride.ring) {
          ride.ring = true
          sound.ding()
          toast(to ? (roomNumber === 1213 ? '12F　·　左转沿海湾长廊前往 1213' : '12F　·　出梯右转，前往 1206') : '3F　·　大堂与海景餐厅', 2450)
        }
      }
      if (a >= 6.93) ride = null
    }
    const closest = nearest(x)
    for (const car of cars) {
      if (car !== active) {
        // A small release margin avoids reversing the leaves on every
        // step when moving along the edge of a call zone.
        const hold = car.floor === +top && car.open > 0
        const margin = hold ? 0.12 : 0
        const call =
          !ride &&
          !(car.npcCall && car.floor !== +top && car.open > 0) &&
          p.y > 6.5 &&
          (car === closest || hold) &&
          abs(x - car.center) <= 1.48 + margin &&
          z < (top ? -24.86 : -23.74) + margin &&
          z > -29.6
        // Reposition idle cars only behind closed doors. Neighbouring cars
        // never show their leaves moving with the car that was summoned.
        const destination = call ? +top : (car.npcFloor ?? 0)
        if ((call || car.npcCall) && car.floor !== destination) {
          car.floor = destination
          car.open = 0
        }
        car.open = approach(car.open, call || car.npcCall ? 1 : 0, dt * 1.67)
        car.cab.position.y = floors[car.floor]
      }
      const { cab, inner, landing, open, floor, setDisplay } = car
      const moving = ride && car === active
      cab.visible = !!(moving || open)
      const amount = moving ? lerp(ride.from, 1 - ride.from, travel) : floor
      setDisplay(Math.round(3 + 9 * amount), moving && travel < 1 ? (ride.from ? '▼' : '▲') : '')
      for (let i = 0; i < 2; i++) {
        car.indicators[i].material.color.setHex(i === floor && open > 0 ? 0x92efcf : 0xd3b586)
        const offset = (2 * i - 1) * halfLeaf
        inner[i].position.x = offset * (1 + 2.02 * open)
        for (let j = 0; j < 2; j++) landing[j][i].position.x = offset * (1 + (floor === j ? 2.02 * open : 0))
      }
    }
    return turn
  }
  return {
    group,
    restaurant,
    foods: restaurant.foods,
    suite,
    cars,
    get lift() { return ride?.age ? ride.car : null },
    get roomNumber() { return roomNumber },
    set roomNumber(no) { roomNumber = no },
    seaSound(p) {
      if (!p || p.y < 35 || p.y > 38.1) return 1
      const { x, z } = insidePoint(p.x, p.z)
      return suite.controls.seaSound(x, z)
    },
    wake() {
      suite.controls.restock()
      sound.ding()
    },
    updateDay(day, dt, hour) {
      restaurant.update(day, dt, hour)
      suite.update(1 - day, hour)
    },
    seatAt,
    blocked,
    nearby,
    use,
    update,
    reset,
    get moving() {
      return !!ride
    },
  }
}
