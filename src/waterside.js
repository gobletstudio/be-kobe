import * as T from 'three'
import { insideBed, makeArrivalGarden } from './arrival-garden.js'
import { canvas, texture, materialMap, randomize } from './surfaces.js'
import { stops } from './transport.js'
import { addClosed } from './door-signs.js'
import { lang } from './i18n.js'
import { lobbyAngle, hotelPoint as hotelPosition, insidePoint } from './hotel-plan.js'
const V = (x, y, z) => new T.Vector3(x, y, z),
  up = V(0, 1, 0)
const stopAt = (x) => (-91.7 + 12.01 + x * Math.sin(0.407)) / Math.cos(0.407)
const slope = (z) => T.MathUtils.clamp((-2.3 - z) / 36, 0, 1)
const deck = (z) => 0.006 + 1.244 * slope(z)
const drive = (z) => 0.087 + 8.063 * T.MathUtils.clamp((17 - z) / 84, 0, 1)
// The outer footway and the two drop-off ramps cross above the through road.
// Only the last 50 m have headroom below. Choose the floor from the previous
// eye height there, so a sideways step under a bridge never jumps up onto it.
const pierTop = (z, eye) => z > -17 || eye > 1.6 + (drive(z) + deck(z)) / 2
const onRamp = (x) => (x >= 85.8 && x <= 92.09) || (x >= 99.91 && x <= 104.09)
export function isRampView({ x, y, z }) {
  return z >= -67 && z <= 17 && onRamp(x) && y >= drive(z) && y <= drive(z) + 3.2
}
const supports = [-21, -29, -37, -45, -53, -61]
// Each service gate joins an existing waterside stanchion to the abutment.
// The western gap takes one leaf and the wider eastern gap takes two.
const gateZ = -2.3
const gateClearance = 0.39
const serviceGates = [
  [84.19, 85.8, 1],
  [107.81, 104.05, 2],
]
const gateBounds = serviceGates.map(([post, wall]) => [
  Math.min(post, wall) - 0.29,
  Math.max(post, wall) + 0.29,
  gateZ - gateClearance,
  gateZ + gateClearance,
])
const apron = [
  [60.48, -73.38],
  [65, -68.3],
  [73, -67],
  [106.8, -67],
  [109, -70.5],
  [109, -87],
  [99, -91.6],
  [93, -91.6],
]
const hotelPoint = (x, z, h) => {
  const p = hotelPosition(x, z, h)
  return V(p.x, p.y, p.z)
}
const forecourtColumns = [
  [87.96, -69.21],
  [85.38, -80.72],
  [94, -68.6],
  [94, -80.72],
  [105.92, -68.6],
  [105.92, -80.72],
]
// Mount the ribs above the lobby fascia and drop below the car port
// before the glass reaches the first row of recessed lights.
const porticoAxis = (z) => 4 - z * 0.027
const porticoPosts = [6.5, 11, 15.5]
const postOffset = 1.75
const archHeight = (z, u) => 10.61 + T.MathUtils.clamp((11 - z) / 7.55, 0, 1) + 0.218 * (1 - u * u)
export function footing(x, z, eye = Infinity) {
  if (x > 40 && x < 56 && z >= 19 && z < 31) return 0.251
  if (x > 45.37 && x < 47.63 && z > 18.67 && z < 19) return 0.16
  if (z < 17 && (z <= -67 || onRamp(x)) && pierTop(z, eye)) return drive(z)
  if (z < 17.61 && z >= 17 && x >= 85.8 && x <= 87.91) return 0.007 + (17.61 - z) * (0.08 / 0.61)
  if (x < 82 || x > 108 || z > 59) return 0
  return (
    deck(z) + (x > 89.5 + 1.67 * T.MathUtils.clamp((z - 24.5) / 4.5, 0, 1) && x < 102.5 ? 0.067 * (1 - slope(z)) : 0)
  )
}
export function pierBlocked(x, z, margin = 0, eye = Infinity) {
  if (z <= -17 && pierTop(z, eye)) {
    const inLane = (x > 86.15 + margin && x < 87.57 - margin) || Math.abs(Math.abs(x - 96) - 6) < 1.61 - margin
    if (z > -67) return !inLane
    const { x: u, z: v } = insidePoint(x, z)
    if (v < 0.27 + margin && Math.abs(u - 4) > 1.5 - margin) return true
    for (let i = 0; i < apron.length - 1; i++) {
      if (i === 2 && inLane) continue // ramp mouths in the apron parapet
      const [a, b] = apron[i],
        [c, d] = apron[i + 1]
      if ((d - b) * (x - a) - (c - a) * (z - b) < (0.46 + margin) * Math.hypot(c - a, d - b)) return true
    }
    if (x > 84.2 - margin && z < -81.79 + margin) {
      const r = 0.24 + margin
      const entry = x > 88.93 + r && x < 90.24 - r && z > -86.16 + r
      const bend = x > 88.93 + r && x < 93.13 - r && z > -86.16 + r && z < -84.49 - r
      const hall = x > 91.38 + r && x < 93.13 - r && z > -88.12 + r && z < -84.49 - r
      return !(entry || bend || hall)
    }
    if (insideBed(x, z, margin)) return true
    for (const [cx, cz] of forecourtColumns) if (Math.hypot(cx - x, cz - z) < 0.5 + margin) return true
    for (const cv of porticoPosts)
      if (Math.hypot(Math.abs(u - porticoAxis(cv)) - postOffset, v - cv) < 0.39 + margin) return true
    return false
  }
  if ((x < 84.67 && z < -1.76) || (x > 107.32 && z < 23.74)) return true
  if (Math.abs(z - gateZ) < gateClearance + margin && gateBounds.some(([l, r]) => x > l - margin && x < r + margin))
    return true
  if (z > -17) return false
  if (z < -86.04 + margin || (z < -81 && insidePoint(x, z).z < 2.31 + margin)) return true
  // Walls of the tunnel built by vehicles.street, attached to the lower deck.
  if (z < -73.61 + margin && Math.abs(Math.abs(x - 97.955) - 1.945) < 0.65 + margin) return true
  if (z > -17.29 - margin && onRamp(x)) return true
  for (const cz of supports)
    for (const cx of [86.84, 90, 102])
      if (Math.hypot(cx - x, cz - z) < (cx === 86.84 ? 0.61 : 0.82) + margin) return true
  if (z < -73.61 + margin && Math.abs(x - 92.12) < 0.65 + margin) return true
  for (const cx of [86.24, 91.12, 105.6])
    for (const cz of [-68.35, -76.7]) if (Math.hypot(cx - x, cz - z) < 0.86 + margin) return true
  for (const cz of [-31.5, -41.2, -52.4, -64.3])
    if (Math.abs(Math.abs(x - 96) - 3.82) < 0.55 + margin && Math.abs(z - cz) < 1.7 + margin) return true
  return false
}
const frameMat = (color) => new T.MeshLambertMaterial({ color })
export function makePier() {
  const group = new T.Group(),
    // Include the gates in sight line checks too, so targeting a railing
    // behind a gate cannot move the player through the closed leaves.
    obstacles = [...gateBounds],
    bins = new Map()
  const metal = frameMat(0xe4e6e5),
    base = frameMat(0xffffff),
    rubber = frameMat(0x46525c)
  metal.side = T.DoubleSide
  const led = new T.MeshBasicMaterial()
  const cube = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(0.5, 0.5, 1, 12)
  function put(g, mat, p, w, h, d, c = 0xffffff, q = new T.Quaternion()) {
    const key = g.uuid + mat.uuid
    if (!bins.has(key)) bins.set(key, { g, mat, list: [] })
    bins.get(key).list.push([new T.Matrix4().compose(p, q, V(w, h, d)), new T.Color(c)])
  }
  const box = (x, y, z, w, h, d, c = 0xffffff, m = base) => put(cube, m, V(x, y, z), w, h, d, c)
  function rod(a, b, r, m = metal, c = 0xffffff) {
    const dir = b.clone().sub(a),
      h = dir.length(),
      q = new T.Quaternion().setFromUnitVectors(up, dir.normalize())
    put(pole, m, a.clone().lerp(b, 0.5), r, h, r, c, q)
  }
  const streams = new Map()
  function quad(m, a, b, c, d, s = 0.33, uv = null) {
    if (!streams.has(m)) streams.set(m, { p: [], tex: [] })
    let { p, tex } = streams.get(m)
    const vs = [a, b, c, d]
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const pt = vs[i]
      p.push(pt.x, pt.y, pt.z)
      tex.push(...(uv ? uv[i] : [pt.x * s, pt.z * s]))
    }
  }
  // The wharf ends at exactly the slanted shoreline of the terminal in world space.
  const rng = randomize(28)
  const pavers = materialMap(
    512,
    (c) => {
      c.fillStyle = '#7f7972'
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 8; i++)
        for (let j = -1; j < 4; j++) {
          let a = 158 + ((rng() * 19) | 0)
          c.fillStyle = 'rgb(' + (a + 6) + ',' + (a + 3) + ',' + a + ')'
          c.fillRect(128 * j + 64 * (i % 2) + 0.72, 64 * i + 0.72, 126.7, 62.7)
        }
    },
    28,
  )
  const paving = new T.MeshLambertMaterial({ map: pavers, side: T.DoubleSide })
  const road = materialMap(
    1024,
    (c) => {
      c.fillStyle = '#55585b'
      c.fillRect(0, 0, 1024, 1024)
      for (let i = 0; i < 3; i++) {
        let gr = c.createLinearGradient(i * 512 - 192, 0, i * 512 + 192, 0)
        gr.addColorStop(0, '#30333c00')
        gr.addColorStop(0.5, '#30333c33')
        gr.addColorStop(1, '#30333c00')
        c.fillStyle = gr
        c.fillRect(i * 512 - 192, 0, 384, 1024)
      }
    },
    31,
  )
  const asphalt = new T.MeshLambertMaterial({ map: road, side: T.DoubleSide })
  const concrete = new T.MeshLambertMaterial({ color: 0x827d78, side: T.DoubleSide })
  for (const [a, b] of [
    [82, 84],
    [84, 89.5],
    [89.5, 102.5],
    [102.5, 108],
  ]) {
    const lane = a === 89.5,
      knots = a === 82 ? [24.5, -2.45] : [...(lane ? [146, 62.66, 59, 29, 24.5] : [24.5]), -2.3, -38.3, null]
    const cut = (x, z) => (z === null ? stopAt(x) : z)
    const at = (x, z) =>
      V(
        lane && x === 89.5 && z >= 29 ? 91.17 : lane && x === 102.5 && z >= 62.66 ? 100.323 : x,
        deck(z) + (lane ? 0.067 * (1 - slope(z)) : 0),
        z,
      )
    for (let j = 1; j < knots.length; j++) {
      const u = knots[j - 1],
        v = knots[j]
      const l = at(a, u),
        r = at(b, u),
        R = at(b, cut(b, v)),
        L = at(a, cut(a, v))
      quad(
        lane ? asphalt : paving,
        l,
        r,
        R,
        L,
        0.315,
        lane ? [l, r, R, L].map((p, i) => [i === 1 || i === 2 ? 1 : 0, p.z / 14.4]) : null,
      )
      const wall = (a, b) => quad(concrete, a, b, b.clone().setY(-2.84), a.clone().setY(-2.84))
      if (a === 84 || lane) wall(l, L)
      if (b === 108 || lane) wall(R, r)
      if (a === 82 || (lane && v === null)) wall(L, R)
      if (lane && u === 146) wall(l, r)
    }
  }
  // Fill the dock apron under the arrival bridge. At the park it follows the
  // through road, at the berths it follows the hotel's perpendicular axes.
  const rim = [
    hotelPoint(-33, 0),
    hotelPoint(-33, 43),
    V(84, 0, -2.41),
    V(108, 0, -2.41),
    hotelPoint(33, 43),
    hotelPoint(33, 0),
  ]
  const quayLevel = (p, h = 0) => V(p.x, deck(p.z) - 0.028 + h, p.z)
  const apronCentre = hotelPoint(0, 29)
  for (let j = 0; j < rim.length; j++) {
    const a = rim[j],
      b = rim[(j + 1) % rim.length]
    // Split where the approach goes from level ground to a grade.
    for (const sign of [-1, 1]) {
      const cut = []
      let prev = b
      for (const q of [apronCentre, a, b]) {
        const inside = sign * (q.z + 38.3) >= 0
        if (inside !== sign * (prev.z + 38.3) >= 0) cut.push(prev.clone().lerp(q, (-38.3 - prev.z) / (q.z - prev.z)))
        if (inside) cut.push(q)
        prev = q
      }
      if (cut.length > 2) quad(paving, ...[cut[0], cut[1], cut[2], cut.at(-1)].map((q) => quayLevel(q)))
    }
    if (j !== 0 && j !== 1 && j !== 3) continue
    const length = Math.hypot(b.x - a.x, b.z - a.z),
      count = Math.ceil(length / 3.4)
    const p = (i, h) => quayLevel(a.clone().lerp(b, i / count), h)
    for (let i = 0; i < count; i++) {
      const l = p(i, 0),
        r = p(i + 1, 0)
      quad(concrete, l, r, r.clone().setY(-2.6), l.clone().setY(-2.6))
      rod(p(i, 0.084), p(i + 1, 0.084), 0.22, base, i % 2 ? 0x474849 : 0xffbd35)
      if (j === 0 && i % 3 === 1) {
        rod(p(i + 0.5, -1.65), p(i + 0.5, -0.188), 0.555, rubber)
        rod(p(i + 0.5, 0.135), p(i + 0.5, 0.49), 0.186, rubber)
        rod(p(i + 0.5, 0.483), p(i + 0.5, 0.576), 0.41, rubber)
      }
      if (j !== 0) {
        rod(p(i, 0.076), p(i, 1.08), 0.071, metal)
        if (i === count - 1) rod(p(count, 0.076), p(count, 1.08), 0.071, metal)
        for (const h of [0.53, 1.064]) rod(p(i, h), p(i + 1, h), 0.055, metal)
      }
    }
  }
  // A covered port passage along the edge of the eastern ship apron.
  const atDock = (x, z, h = 0) => quayLevel(hotelPoint(x, z), h)
  const roofSheet = new T.MeshLambertMaterial({ color: 0xe4e9e7, side: T.DoubleSide })
  const band = new T.MeshLambertMaterial({ color: 0x555e66, side: T.DoubleSide })
  const paintDock = new T.MeshLambertMaterial({ color: 0xf6f0dd, side: T.DoubleSide })
  function dockStrip(x, w, z, z1, h, m) {
    quad(m, atDock(x - w / 2, z, h), atDock(x + w / 2, z, h), atDock(x + w / 2, z1, h), atDock(x - w / 2, z1, h))
  }
  dockStrip(-23.35, 10.1, 0, 31, 0.044, band)
  for (const x of [-28.15, -18.55]) dockStrip(x, 0.113, 0, 31, 0.062, paintDock)
  for (let i = 0; i < 8; i++) dockStrip(-23.36, 0.135, i * 3.8, i * 3.8 + 1.86, 0.063, paintDock)
  for (let i = 0; i < 9; i++) {
    const z = 7 + i * 4
    for (const x of [-16.45, -11.38]) {
      rod(atDock(x, z, 0.025), atDock(x, z, 4.73), 0.203, metal)
      if (i === 8) continue
      quad(
        roofSheet,
        atDock(x, z, 4.67),
        atDock(x, z + 4, 4.67),
        atDock(-13.915, z + 4, 5.28),
        atDock(-13.915, z, 5.28),
      )
      rod(atDock(x, z, 4.69), atDock(x, z + 4, 4.69), 0.22, metal)
      rod(atDock(x, z, 4.73), atDock(-13.915, z, 5.3), 0.09, metal)
      rod(atDock(x, z, 4.22), atDock(x, z + 4, 4.22), 0.34, base, 0x657b82)
    }
    if (i === 8) continue
    // Suspended batten. Both hangers clamp to the central ridge and the
    // diffuser sits inside a metal channel instead of floating in the bay.
    const at = (v, h) => atDock(-13.915, z + v, h)
    const casing = (v, h, w, d, len, col) =>
      put(cube, base, at(v, h), w, d, len, col, new T.Quaternion().setFromAxisAngle(up, lobbyAngle))
    rod(at(0, 5.216), at(4, 5.216), 0.148, metal)
    for (const v of [0.94, 3.06]) {
      rod(at(v, 5.21), at(v, 4.858), 0.038, base, 0x546574)
      casing(v, 5.152, 0.15, 0.062, 0.098, 0x818f95)
      casing(v, 4.913, 0.12, 0.068, 0.08, 0x465966)
    }
    casing(2, 4.841, 0.171, 0.094, 2.81, 0x475b68)
    for (const v of [0.633, 3.367]) casing(v, 4.794, 0.172, 0.065, 0.074, 0x738393)
    rod(at(0.657, 4.784), at(3.343, 4.784), 0.089, led)
  }
  // Raised hotel approach, following the slope on both sides of the through road.
  const white = new T.MeshLambertMaterial({ color: 0xeeeae1, side: T.DoubleSide })
  const satin = new T.MeshLambertMaterial({ color: 0xd6dada, side: T.DoubleSide })
  const graphite = new T.MeshLambertMaterial({ color: 0x666568, side: T.DoubleSide })
  // Render the roadway and its paint as receivers only. The underside casts
  // onto the lower road, far enough below the surface to avoid PCF banding.
  const lanePaint = white.clone()
  const slab = satin.clone()
  graphite.name = 'hotel-ramp-road'
  lanePaint.name = 'hotel-ramp-paint'
  slab.name = 'hotel-deck-underside'
  const railFace = white.clone()
  const railBack = satin.clone()
  railFace.shadowSide = railBack.shadowSide = T.BackSide
  // Keep the horizontal apron out of its own shadow pass. It still receives
  // shadows from the hotel canopy, columns and vehicles at grazing sun angles.
  const arrival = new T.MeshLambertMaterial({
    map: materialMap(
      512,
      (c) => {
        c.fillStyle = '#69686a'
        c.fillRect(0, 0, 512, 512)
      },
      15,
    ),
    side: T.DoubleSide,
  })
  const glass = new T.MeshPhongMaterial({
    color: 0xb3d4dd,
    opacity: 0.54,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    shininess: 46,
  })
  const pearl = new T.MeshLambertMaterial({ color: 0xe2e2df, side: T.DoubleSide, emissive: 0xffedc9 })
  const lit = new T.MeshBasicMaterial({ color: 0x1ac7ff }),
    neon = new T.Color(0x25d6ff),
    ink = new T.Color(0x254059)
  const groove = new T.MeshBasicMaterial({
    color: 0xfff9ec,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const bulb = canvas(96)
  const warm = bulb.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [distance, alpha] of [
    [0, 1],
    [0.17, 0.96],
    [0.45, 0.63],
    [0.74, 0.19],
    [1, 0],
  ])
    warm.addColorStop(distance, 'rgba(255,255,255,' + alpha + ')')
  bulb.fillStyle = warm
  bulb.fillRect(0, 0, 96, 96)
  groove.map = texture(bulb.canvas)
  const fan = (a, b, c, d) =>
    quad(groove, a, b, c, d, 1, [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
  // Retaining plinths end in a closed abutment at the first full-height bay.
  // Floor, skirting and shoulders follow both slopes, including the plaza break.
  function abutment(l, r) {
    const knots = [17, 13, 9, 5, 1, -2.3, -5, -9, -13, -17]
    const wall = (x, z, h) => V(x, deck(z) - 0.04 + h, z)
    const top = (x, z) => V(x, Math.max(deck(z) + 0.1, drive(z) - 0.64), z)
    for (let i = 1; i < knots.length; i++) {
      const a = knots[i - 1],
        b = knots[i]
      for (const s of [-1, 1]) {
        const x = s < 0 ? l : r
        quad(satin, wall(x, a, 0), wall(x, b, 0), top(x, b), top(x, a))
        const w = x + s * 0.027
        quad(concrete, wall(w, a, 0), wall(w, b, 0), wall(w, b, 0.14), wall(w, a, 0.14))
        quad(white, wall(w, a, 0.14), wall(w, b, 0.14), wall(x, b, 0.14), wall(x, a, 0.14))
        if (a > 5) continue
        rod(wall(x, b, 0.14), top(x, b), 0.039, base, 0x808990)
        const z = (a + b) / 2
        box(x + s * 0.022, deck(z) + 0.32, z, 0.055, 0.16, 0.42, 0x49596a)
        box(x + s * 0.053, deck(z) + 0.31, z, 0.013, 0.068, 0.35, 0xffeabc, led)
        const glow = (u, v) => wall(x + s * u, z + v, 0.14)
        fan(glow(0, -1.3), glow(1.42, -1.3), glow(1.42, 1.3), glow(0, 1.3))
      }
    }
    const end = -17
    quad(white, wall(l, end, 0), wall(r, end, 0), top(r, end), top(l, end))
    box((l + r) / 2, deck(end) + 0.061, end, r - l + 0.055, 0.13, 0.07, 0x858482)
    box((l + r) / 2, drive(end) - 0.69, end, r - l, 0.18, 0.24, 0xa7adb0)
    const centre = (l + r) * 0.5,
      n = Math.ceil((r - l) / 1.59)
    for (let i = 1; i < n; i++) box(l + (i * (r - l)) / n, deck(end) + 1.11, end, 0.025, 1.98, 0.038, 0x9da4ab)
    box(centre, deck(end) + 1.89, end - 0.03, r - l - 0.42, 0.155, 0.063, 0x526375)
    box(centre, deck(end) + 1.86, end - 0.069, r - l - 0.73, 0.044, 0.019, 0xffe2b2, led)
  }
  abutment(85.8, 92.05)
  abutment(99.95, 104.05)
  // The gently rising lanes end flush with the forecourt platform at z = -67.
  for (let side of [-1, 1]) {
    const x = 96 + side * 6
    const ramp = (z, h, u) => V(x + side * u, drive(z) + h, z)
    for (let j = 0; j < 42; j++) {
      const a = 17 - 2 * j,
        b = a - 2
      const strip = (m, l, h, r, H = h) => quad(m, ramp(a, h, l), ramp(a, H, r), ramp(b, H, r), ramp(b, h, l))
      strip(graphite, -2.04, 0, 2.04)
      strip(slab, -2.03, -0.655, 2.03)
      for (let s of [-1, 1]) {
        strip(lanePaint, 1.66 * s, 0.012, 1.76 * s)
        // Keep outward normals on both mirrored ramps. Only the far face
        // of the parapet casts a shadow, leaving the sunlit face clean.
        const edge = (mat, u, h, v, H) =>
          side * s > 0 ? strip(mat, u * s, h, v * s, H) : strip(mat, v * s, H, u * s, h)
        edge(railFace, 1.9, -0.02, 1.9, 0.81)
        edge(railFace, 1.9, 0.81, 2.09, 0.81)
        edge(railBack, 2.09, 0.81, 2.09, -0.02)
        edge(railFace, 2.05, -0.02, 2.05, -0.655)
        strip(concrete, 2.065 * s, -0.074, 2.065 * s, -0.048)
        if (j % 2 === 0) {
          const v = ramp(a - 0.12, 0.365, 1.87 * s)
          box(v.x, v.y, v.z, 0.102, 0.226, 0.34, 0x566875)
          box(v.x - s * side * 0.054, v.y, v.z, 0.026, 0.135, 0.223, 0xfff9ec, led)
          const A = (w, z) => ramp(a + z, 0.029, w * s)
          fan(A(0.89, -0.91), A(0.89, 0.91), A(2.35, 0.91), A(2.35, -0.91))
          const B = (z, h) => ramp(a + z, h, 1.888 * s)
          fan(B(-0.66, -0.1), B(0.66, -0.1), B(0.66, 0.83), B(-0.66, 0.83))
        }
        if (j === 0 || j === 41) {
          const u = j === 0 ? a : b
          quad(
            white,
            ramp(u, -0.66, 1.9 * s),
            ramp(u, -0.66, 2.09 * s),
            ramp(u, 0.81, 2.09 * s),
            ramp(u, 0.81, 1.9 * s),
          )
        }
      }
      if (supports.includes(a)) {
        const y = deck(a),
          h = drive(a) - 0.649
        rod(V(x, y, a), V(x, h - 0.23, a), 0.9, metal)
        rod(V(x, y, a), V(x, y + 0.27, a), 1.04, base, 0x91979b)
        rod(V(x, h - 0.47, a), V(x, h - 0.23, a), 1.09, white)
        box(x, h - 0.133, a, 3.94, 0.36, 0.96, 0xc9ccca)
        for (const s of [-1, 1]) {
          box(x + s * 1.43, h - 0.319, a, 0.76, 0.025, 0.155, 0xffeecd, led)
          const at = (u, v) => V(x + u + s * 1.52, deck(a + v) + 0.08, a + v)
          fan(at(-2, -2.3), at(2, -2.3), at(2, 2.3), at(-2, 2.3))
        }
      }
    }
    for (const s of [-2, 2]) obstacles.push([x + s - 0.39, x + s + 0.39, -17, 17.28])
    for (const z of [12, -8, -28, -48]) {
      const f = side === -1 ? 1 : -1
      const A = (d, w) => ramp(z - d * f, 0.022, w)
      quad(lanePaint, A(-1, -0.084), A(1, -0.084), A(1, 0.084), A(-1, 0.084))
      for (let s of [-1, 1]) quad(lanePaint, A(1, 0), A(0.25, 0.54 * s), A(0.25, 0.33 * s), A(0.76, 0))
    }
  }
  // A continuous apron takes the lanes into the hotel porte-cochère.
  const terrace = apron
  const level = (i, h) => V(terrace[i][0], h, terrace[i][1])
  for (let j = 0; j < terrace.length; j++) {
    const b = (j + 1) % terrace.length
    quad(satin, level(j, 7.51), level(b, 7.51), level(b, 8.15), level(j, 8.15))
    if (j > 0 && b !== 0) {
      for (let h of [7.51, 8.15]) quad(h > 8 ? arrival : slab, level(0, h), level(j, h), level(b, h), level(0, h))
    }
  }
  for (const x of [70.5, 78.3, 86.24, 91.12, 105.6])
    for (const z of [-68.35, -76.7]) {
      if (x === 70.5 && z < -70) continue
      rod(V(x, 1.245, z), V(x, 7.53, z), 0.91, white)
      box(x, 7.29, z, 1.45, 0.47, 1.45, 0xd6d6d2)
      box(x, 1.47, z, 1.05, 0.44, 1.05, 0x99978d)
    }
  // Solid parapets around the suspended apron, with only the three approaches open.
  function parapet(a, b) {
    const d = b.clone().sub(a),
      n = Math.ceil(d.length() / 2.4)
    const q = new T.Quaternion().setFromAxisAngle(up, Math.atan2(-d.z, d.x))
    const mid = a.clone().lerp(b, 0.5)
    put(cube, base, mid.clone().addScaledVector(up, 0.34), d.length() + 0.08, 0.68, 0.21, 0xd0d2cf, q)
    put(cube, base, mid.clone().addScaledVector(up, 0.69), d.length() + 0.08, 0.046, 0.24, 0xfdf9ef, q)
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n)
      rod(p.clone().addScaledVector(up, 0.7), p.clone().addScaledVector(up, 1.1), 0.055)
    }
    for (const h of [0.88, 1.1]) rod(a.clone().addScaledVector(up, h), b.clone().addScaledVector(up, h), 0.062)
  }
  for (let i = 0; i < terrace.length - 1; i++) if (i !== 2) parapet(level(i, 8.15), level(i + 1, 8.15))
  for (const [a, b] of [
    [73, 85.8],
    [92.05, 99.95],
    [104.05, 106.8],
  ])
    parapet(V(a, 8.15, -67), V(b, 8.15, -67))

  // A covered pedestrian lane from grade all the way to the lobby. No dummy
  // lift or inaccessible segment across the footpath. The west railing leaves
  // a clear view of the port. The east side shares the adjacent ramp parapet.
  const brass = new T.MeshLambertMaterial({ color: 0xdcae6e, side: T.DoubleSide })
  const walk = (z, u, h = 0) => V(85.8 + u * 2.11, drive(z) + h, z)
  const roof = (z, u) => walk(z, u, 2.45 + 0.35 * Math.sin(u * Math.PI))
  obstacles.push([85.51, 86.15, -17, 17.28])
  quad(paving, V(85.8, 0.007, 17.61), V(87.91, 0.007, 17.61), walk(17, 1), walk(17, 0))
  for (let i = 0; i < 28; i++) {
    const a = 17 - 3 * i,
      b = a - 3
    const strip = (mat, u, h, v, H = h) => quad(mat, walk(a, u, h), walk(b, u, h), walk(b, v, H), walk(a, v, H))
    strip(paving, 0, 0, 1)
    strip(slab, 0, -0.655, 1)
    strip(white, 0, -0.655, 0, 0.21)
    strip(satin, 0, 0.21, 0.066)
    strip(satin, 0.066, 0, 0.066, 0.21)
    strip(concrete, -0.002, -0.56, -0.002, -0.493)
    strip(satin, 1, -0.655, 1, 0)
    for (const u of [0.13, 0.87]) strip(brass, u - 0.009, 0.009, u + 0.009)
    for (let k = 0; k < 6; k++) {
      const u = k / 6,
        v = (k + 1) / 6
      quad(glass, roof(a, u), roof(b, u), roof(b, v), roof(a, v))
      rod(roof(a, u), roof(a, v), 0.084)
      if (i === 27) rod(roof(b, u), roof(b, v), 0.084)
    }
    for (const u of [0, 0.333, 0.5, 0.667, 1]) rod(roof(a, u), roof(b, u), u % 1 ? 0.038 : 0.096)
    for (const h of [0.41, 0.62, 0.83, 1.07]) rod(walk(a, 0.034, h), walk(b, 0.034, h), h > 1 ? 0.069 : 0.031)
    rod(walk(a, 0.034, 0.21), walk(a, 0.034, 1.07), 0.064)
    rod(walk(a - 1.5, 0.034, 0.21), walk(a - 1.5, 0.034, 1.07), 0.047)
    for (const z of i === 27 ? [a, b] : [a]) {
      for (const u of [0.034, 0.966]) {
        rod(walk(z, u), roof(z, u), 0.088)
        rod(walk(z, u, 2.16), roof(z, u < 0.5 ? 0.19 : 0.81), 0.044)
        rod(walk(z, u, 0.18), walk(z, u, 0.32), 0.126, base, 0x52616a)
      }
    }
    if (i % 2 === 0) {
      rod(walk(a - 0.77, 0.5, 2.77), walk(a - 2.23, 0.5, 2.77), 0.091, base, 0x536471)
      rod(walk(a - 0.83, 0.5, 2.728), walk(a - 2.17, 0.5, 2.728), 0.061, led)
      const g = (z, u) => walk(z, u, 0.005)
      // Clip the spill at the slope break instead of shining through the ramp.
      const z0 = Math.min(17, a + 2.3)
      quad(groove, g(z0, 0.06), g(z0, 1), g(b - 2.3, 1), g(b - 2.3, 0.06), 1, [
        [0.25, (a + 2.3 - z0) / 7.6],
        [0.75, (a + 2.3 - z0) / 7.6],
        [0.75, 1],
        [0.25, 1],
      ])
    }
  }
  for (const z of [17, -67]) {
    quad(white, walk(z, 0, -0.655), walk(z, 1, -0.655), walk(z, 1), walk(z, 0))
    quad(white, walk(z, 0), walk(z, 0.066), walk(z, 0.066, 0.21), walk(z, 0, 0.21))
  }
  for (const z of supports) {
    const y = deck(z),
      h = drive(z) - 0.655
    rod(V(86.84, y, z), V(86.84, h - 0.15, z), 0.52)
    rod(V(86.84, y, z), V(86.84, y + 0.25, z), 0.665, base, 0x929898)
    box(86.84, h - 0.071, z, 1.98, 0.21, 0.64, 0xc9ccca)
  }

  // Stone threshold path continues on the hotel axes, ending at the doors.
  const portico = (z, u, h = 0) => hotelPoint(porticoAxis(z) + u, z, 8.15 + h)
  const pathEnd = (u) => (-67 - portico(0, u).z) / (Math.cos(lobbyAngle) + 0.027 * Math.sin(lobbyAngle))
  for (const [m, u, v] of [
    [paving, -1.53, 1.53],
    [brass, -1.57, -1.53],
    [brass, 1.53, 1.57],
  ])
    quad(m, portico(0, u, 0.009), portico(0, v, 0.009), portico(pathEnd(v), v, 0.009), portico(pathEnd(u), u, 0.009))
  const post = (z, s, y) => hotelPoint(porticoAxis(z) + postOffset * s, z, y)
  const arch = (z, t) => hotelPoint(porticoAxis(z) + t * 1.91, z, archHeight(z, t))
  const bearingHeight = (z) => archHeight(z, postOffset / 1.91)
  for (const z of porticoPosts) {
    const h = bearingHeight(z)
    for (const s of [-1, 1]) {
      rod(post(z, s, 8.15), post(z, s, h - 0.29), 0.2, white)
      rod(post(z, s, 8.15), post(z, s, 8.43), 0.285, metal)
      rod(post(z, s, 8.43), post(z, s, 8.48), 0.291, brass)
      rod(post(z, s, h - 0.29), post(z, s, h - 0.26), 0.244, brass)
      rod(post(z, s, h - 0.26), post(z, s, h - 0.112), 0.222, led)
      rod(post(z, s, h - 0.112), post(z, s, h - 0.081), 0.252, brass)
      rod(post(z, s, h - 0.081), post(z, s, h - 0.031), 0.288, white)
    }
  }
  const ribs = [3.45, 5, 6.5, 8, 9.5, 11, 12.5, 14, 15.5, 16.5]
  for (const s of [-1, 1]) {
    const z = ribs[0]
    rod(post(z, s, 11.44), post(z, s, 11.485), 0.268, brass)
    rod(post(z, s, 11.485), post(z, s, bearingHeight(z) - 0.026), 0.163, white)
  }
  for (const [i, z] of ribs.entries()) {
    const b = ribs[i + 1]
    for (let k = -6; k < 6; k++) {
      const t = k / 6,
        u = (k + 1) / 6
      rod(arch(z, t), arch(z, u), b && i ? 0.07 : 0.102)
      if (b) quad(glass, arch(z, t), arch(b, t), arch(b, u), arch(z, u))
    }
    if (b) for (const u of [-1, -1 / 3, 1 / 3, 1]) rod(arch(z, u), arch(b, u), Math.abs(u) === 1 ? 0.103 : 0.043)
  }
  function wayfinding(title, subtitle, x, z, y, yaw, width) {
    const c = canvas(1024, 224)
    c.fillStyle = '#143648'
    c.fillRect(0, 0, 1024, 224)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#f2d496'
    c.fillRect(0, 6, 1024, 6)
    c.fillRect(0, 212, 1024, 6)
    c.font = 'bold 68px Arial, sans-serif'
    c.fillText(title, 512, 82, 935)
    c.fillStyle = '#fff5dc'
    c.font = '45px Arial, sans-serif'
    c.fillText(subtitle, 512, 164, 945)
    const q = new T.Quaternion().setFromAxisAngle(up, yaw),
      h = (width * 224) / 1024
    const label = new T.Mesh(new T.PlaneGeometry(width, h), new T.MeshBasicMaterial({ map: texture(c.canvas) }))
    label.position.set(x, y, z)
    label.quaternion.copy(q)
    put(
      cube,
      base,
      label.position.clone().add(V(0, 0, -0.048).applyQuaternion(q)),
      width + 0.016,
      h + 0.02,
      0.088,
      0x284153,
      q,
    )
    group.add(label)
  }
  const approach = {
    cn: ['ホテル入口  ·  步行通道', 'メリケンパーク  ·  公园', 'フロント  ·  酒店大堂'],
    en: ['ホテル入口  ·  WALKWAY', 'メリケンパーク', 'フロント  ·  RECEPTION'],
    jp: ['ホテル入口  ·  歩行者通路', 'メリケンパーク', 'フロント  ·  ロビー'],
  }[lang]
  wayfinding('↑   HOTEL  LOBBY    3F', approach[0], 86.85, 17.106, 2.61, 0, 2.42)
  wayfinding('MERIKEN  PARK   ↑', approach[1], 86.85, -67.105, 10.675, Math.PI, 2.18)
  wayfinding('↖    LOBBY   3F', approach[2], 86.85, -66.895, 10.675, 0, 2.18)
  // Wide illuminated drop-off roof. Sign faces the divided approach from the park.
  box(95.8, 11.571, -74.9, 21.16, 0.93, 15.1, 0xedeee9)
  box(95.8, 11.054, -74.9, 20.98, 0.123, 14.89, 0xece6dd, pearl)
  box(95.8, 12.069, -67.44, 21.22, 0.114, 0.31, 0xf3f5f4)
  for (const [x, z] of forecourtColumns) {
    rod(V(x, 8.15, z), V(x, 11.7, z), 0.45, white)
    box(x, 10.3, z + 0.22, 0.169, 1.27, 0.072, 0xffe6b7, led)
  }
  for (let i = 0; i < 14; i++)
    for (let k = 0; k < 5; k++) {
      const x = 86 + i * 1.503,
        z = -68.47 - k * 2.77
      box(x, 10.972, z, 0.159, 0.061, 0.14, 0xfff5dc, led)
      box(x, 7.459, z, 0.129, 0.09, 0.13, 0xfff5dc, led)
    }
  const sign = canvas(2048, 142)
  sign.fillStyle = '#fff'
  sign.font = 'bold 96px Arial, sans-serif'
  sign.textAlign = 'center'
  sign.textBaseline = 'middle'
  sign.fillText('KOBE MERIKEN PARK ORIENTAL HOTEL', 1024, 71, 2016)
  lit.map = texture(sign.canvas)
  lit.transparent = true
  lit.depthWrite = false
  let logo = new T.Mesh(new T.PlaneGeometry(19.8, 1.11), lit)
  logo.position.set(95.8, 11.591, -67.294)
  group.add(logo)
  // The east service wing closes the far end of the drop-off only.
  // Two turns screen the end of the car-park passage from the hotel.
  const wing = (l, r, b, t, c = 0x534339) => box((l + r) / 2, 9.57, (b + t) / 2, r - l, 2.98, t - b, c)
  wing(84.525, 88.93, -88.97, -82.35, 0x293c4a)
  wing(93.13, 106.875, -88.97, -82.35, 0x293c4a)
  wing(90.24, 93.13, -84.49, -82.35)
  wing(88.93, 91.38, -88.97, -86.16)
  wing(91.38, 93.13, -88.97, -88.12, 0x243841)
  box(91.03, 8.14, -85.23, 4.2, 0.057, 5.79, 0xb4a596)
  for (const [x, z] of [
    [89.585, -83.38],
    [89.585, -85.34],
    [92.24, -85.34],
    [92.24, -87.06],
  ]) {
    box(x, 11.008, z, 0.69, 0.09, 0.24, 0xfff0d0, led)
    box(x, 8.171, z, 0.52, 0.004, 0.09, 0xdec293)
  }
  box(89.585, 10.76, -82.29, 1.31, 0.6, 0.19, 0x1c3441)
  wayfinding('P   PARKING', '駐車場  ·  B1', 89.585, -82.08, 10.76, 0, 1.28)
  wayfinding('P   →', '駐車場', 89.585, -86.07, 9.7, 0, 1.12)
  for (const side of [-1, 1]) {
    box(92.255 + side * 0.418, 9.285, -88.088, 0.83, 2.27, 0.05, 0x887a61)
    addClosed(group, 92.255 + side * 0.418, 9.6, -88.057)
    box(89.585 + side * 0.632, 9.33, -82.21, 0.064, 2.36, 0.19, 0xc2a074)
  }
  box(95.7, 11.57, -85.66, 22.38, 0.99, 6.66, 0xded9ce)
  for (const [l, r] of [
    [84.57, 88.93],
    [90.24, 106.83],
  ])
    box((l + r) / 2, 8.21, -81.88, r - l, 0.124, 1.26, 0xc9c4b8)
  for (let i = 0; i < 4; i++) {
    box(84.51, 9.58, -82.46 - i * 1.41, 0.084, 2.94, 0.12, 0x80644b)
    box(84.5, 10.59, -83.18 - i * 1.41, 0.082, 0.065, 1.29, 0xffebc3, led)
  }
  for (let i = 0; i < 17; i++) {
    const x = 85 + i * 1.31
    box(x, 9.58, -82.24, 0.083, 2.93, 0.16, 0x624f42)
    if (i !== 16 && i !== 3) {
      box(x + 0.65, 9.58, -82.287, 1.17, 2.65, 0.065, i % 4 === 1 ? 0x6f645d : 0x40372b, led)
      box(x + 0.65, 10.68, -82.172, 0.72, 0.07, 0.082, 0xffdda0, led)
    }
  }
  // A lower concrete arcade returns to the original inclined sidewall.
  for (let i = 0; i < 12; i++) {
    const x = 62.5 + i * 1.937,
      z = -73.75 - (x - 62.5) * 0.558
    box(x, 4.35, z, 2.2, 6.27, 1.56, 0x424c55)
    box(x, 4.35, z + 0.93, 0.52, 6.3, 0.68, 0xc2beb9)
    box(x + 0.89, 6.03, z + 0.815, 1.29, 0.062, 0.14, 0xffdc91, led)
  }
  const garden = makeArrivalGarden(group, rod, led)
  for (const s of [-1, 1]) box(96 + s * 6, 8.17, -77.3, 4.29, 0.031, 0.173, 0xebe6cc)
  // Low markers along the lower lanes.
  for (const x of [92.18, 99.82])
    for (const z of [-31.5, -41.2, -52.4, -64.3]) {
      const y = deck(z) + 0.11,
        h = 2.28
      box(x, y + 0.11, z, 0.54, 0.22, 2.85, 0xbeb7a4)
      rod(V(x, y, z), V(x, y + h, z), 0.095, rubber)
      rod(V(x, y + h - 0.34, z), V(x, y + h, z), 0.19, led)
      rod(V(x, y + h, z), V(x, y + h + 0.08, z), 0.264, rubber)
      const floor = (a, b) => V(x + a, y - 0.062, z + b)
      fan(floor(-2, -2), floor(2, -2), floor(2, 2), floor(-2, 2))
    }
  // Ground floor taxi arrival and kerb under the portico.
  // Carry the pedestrian paving over the slanted shoreline onto the flat
  // terminal. Its western edge ends in a short stone bed before the arcade.
  for (const [l, r] of [
    [84, 92.15],
    [99.85, 108],
  ]) {
    const edge = (x) => V(x, 1.259, stopAt(x))
    quad(paving, edge(l), edge(r), V(r, 1.259, -86.4), V(l, 1.259, -86.4))
  }
  for (const [y, h, d, color] of [
    [1.42, 0.34, 0.58, 0x9e9a94],
    [1.62, 0.08, 0.62, 0xe6dfd1],
    [1.78, 0.28, 0.51, 0x486131],
  ])
    put(cube, base, hotelPoint(12.68, 1.7, y), 6.08, h, d, color, new T.Quaternion().setFromAxisAngle(up, lobbyAngle))
  box(96, 1.252, -45.28, 7.71, 0.013, 3.16, 0x52575a)
  box(96, 1.264, -67.85, 7.71, 0.025, 45.0, 0x52575a)
  box(96, 3.41, -87.27, 22.24, 4.29, 1.78, 0x344b61)
  for (let i = 0; i <= 16; i++) {
    let x = 85.17 + i * 1.35
    box(x, 3.35, -86.37, 0.08, 4, 0.09, 0xc9d1dc)
    box(x, 4.97, -86.22, 1.23, 0.09, 0.14, 0xffe2ae, led)
  }
  box(96, 5.43, -86.27, 22.24, 0.38, 3.72, 0xb9bec2)
  box(96, 6.58, -86.96, 22.24, 2.06, 1.13, 0xa4aaaf)
  // Finish the service tunnel's portal and the side walls that become
  // visible when walking right under the hotel drop-off.
  wayfinding('↓   BUS  EXIT', '車両出口  ·  注意', 97.955, -73.72, 5.98, 0, 3.84)
  wayfinding('↑   EXIT', '出口  ·  神戸市街', 94.065, -73.72, 5.98, 0, 3.84)
  for (const x of [92.12, 96.01, 99.9]) {
    box(x, 3.58, -74.06, 0.59, 4.62, 0.34, 0xd6d4ca)
    for (let i = 0; i < 6; i++) {
      box(x, 1.6 + i * 0.21, -73.88, 0.33, 0.188, 0.029, i % 2 ? 0x384151 : 0xe8a44d)
      const z = -75.05 - i * 2.04
      for (const s of [-1, 1]) {
        if ((x === 92.12 && s < 0) || (x === 99.9 && s > 0)) continue
        box(x + 0.292 * s, 3.64, z, 0.055, 4.72, 0.109, 0x546271)
        box(x + 0.325 * s, 4.74, z, 0.056, 0.35, 0.132, 0xffe1a6, led)
        box(x + 0.304 * s, 1.61, z, 0.063, 0.107, 2.04, 0xd9cba9)
      }
    }
  }
  // Meriken's freestanding trellises. Both sets of diagonal webs follow a
  // single shallow, doubly-curved surface. The outer rows step along the eaves.
  const flared = new T.CylinderGeometry(0.55, 0.2, 0.73, 14)
  const soffit = new T.MeshLambertMaterial({ color: 0xd2d4d7, side: T.DoubleSide, emissive: 0xffe3aa })
  const cable = frameMat(0xbcbec3)
  for (const side of [-1, 1]) {
    const cx = 96 + side * 7.37,
      half = 5.09
    const start = side < 0 ? 8.5 : 11.2,
      bays = side < 0 ? 3 : 5
    const width = 18,
      length = 18 * bays,
      dz = 0.51
    const point = (i, j, h = 0) => {
      const sx = (2 * i) / width - 1,
        sz = j / length
      return V(
        cx + sx * half,
        7.19 + 0.33 * sz + 1.97 * Math.sin(sz * Math.PI * 0.815) - 0.81 * sx * sx + 2.0 * sz + h,
        start - dz * j,
      )
    }
    for (let i = 0; i < width; i++)
      for (let j = 0; j < length; j++) {
        // Rendering both sides and the top and bottom of each folded steel fin
        // retains a crisp open silhouette at grazing angles.
        const delta = (i + j) % 2
        const rib = (f, h) => point(i + f, j + (delta ? 1 - f : f), h)
        const s = delta ? 1 : -1
        const P = (a, b, c) => rib(a, b).add(V(s * 0.032 * c, 0, -0.035 * c))
        for (let k of [-1, 1]) quad(soffit, P(0, 0.245, k), P(1, 0.245, k), P(1, 0, k), P(0, 0, k))
        for (let k of [0.245, 0]) quad(pearl, P(0, k, -1), P(1, k, -1), P(1, k, 1), P(0, k, 1))
      }
    for (let k = 0; k <= bays; k++) {
      let j = k * 18
      for (let i of [2, 16]) {
        let c = point(i, j),
          z = c.z
        const x = c.x,
          y = deck(z),
          outer = Math.abs(x - 96) > 7.35
        const fx = outer ? (side < 0 ? 85.45 : 106.94) : 96 + side * 3.73
        const p = V(fx, y, z),
          q = V(fx, point(i, j).y - 0.59, z)
        rod(p, q, 0.35, pearl)
        rod(p, p.clone().addScaledVector(up, 0.45), 0.473, metal)
        rod(p, p.clone().addScaledVector(up, 0.091), 0.556, base, 0x828789)
        put(flared, pearl, q.clone().addScaledVector(up, 0.254), 1, 1, 1)
        rod(q.clone().addScaledVector(up, -0.092), q, 0.411, metal)
        for (let a of [-1, 1]) {
          const n = i + a
          for (let j1 of [j - 1, j + 1]) if (j1 >= 0 && j1 <= length) rod(q, point(n, j1), 0.093, pearl)
        }
        box(fx, q.y - 0.36, z + 0.191, 0.2, 0.13, 0.152, 0xb1b4ba)
        box(fx, q.y - 0.35, z + 0.284, 0.149, 0.098, 0.046, 0xfff4d4, led)
        obstacles.push([fx - 0.41, fx + 0.41, z - 0.407, z + 0.407])
        const badge = V(fx, q.y - 0.35, z + 0.32)
        const d = V(0.556, 0, 0),
          h = V(0, 0.556, 0)
        fan(
          badge.clone().sub(d).sub(h),
          badge.clone().add(d).sub(h),
          badge.clone().add(d).add(h),
          badge.clone().sub(d).add(h),
        )
      }
      for (let i = 0; i < width; i++) rod(point(i, j, -0.045), point(i + 1, j, -0.045), 0.069, pearl)
      if (k > 0) {
        for (let f of [-1, 1]) rod(point(9 + f * 7, j, -0.7), point(9 - f * 7, j - 18, -0.7), 0.022, cable)
      }
    }
    for (let i of [2, 16])
      for (let j = 0; j < length; j += 2) rod(point(i, j, -0.04), point(i, j + 2, -0.04), 0.067, pearl)
  }
  for (let side of [-1, 1]) {
    for (let z of [18.17, -27.2, -40.5, -55]) {
      const x = 96 + side * 3.75,
        y = deck(z)
      rod(V(x, y, z), V(x, y + 5.25, z), 0.132, rubber)
      rod(V(x, y + 5.2, z), V(x - side * 0.66, y + 5.54, z), 0.108, rubber)
      box(x - side * 0.94, y + 5.54, z, 0.69, 0.092, 0.296, 0x71848c)
      box(x - side * 0.96, y + 5.48, z, 0.53, 0.045, 0.22, 0xfff5da, led)
      obstacles.push([x - 0.27, x + 0.27, z - 0.27, z + 0.27])
    }
  }
  // Paint is flush with the carriageway. The grain repeats, the markings
  // do not. Clip each stripe to the road profile and to crossing clearances.
  const paint = (color) =>
    new T.MeshLambertMaterial({
      color,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  const chalk = paint(0xeeeadd),
    amber = paint(0xf9be42)
  const P = (x, z) => V(x, (z < -45.35 ? 1.2765 : deck(z) + 0.067 * (1 - slope(z))) + 0.0008, z)
  const stripe = (x, z, X, Z, w, m = chalk) => {
    const r = w / (2 * Math.hypot(X - x, Z - z)),
      dx = (Z - z) * r,
      dz = (x - X) * r
    quad(m, P(x - dx, z - dz), P(X - dx, Z - dz), P(X + dx, Z + dz), P(x + dx, z + dz))
  }
  // One broad continuous crossing covers both walking directions in
  // transferPath. Keep the hotel ramp mouths clear of the crossing.
  const crossings = [
    { z: 26.55, half: 1.7, left: 91.16, right: 102.19, count: 13 },
    { z: 76.98, half: 1.37, left: 91.69, right: 99.78, count: 10 },
    { z: 112.42, half: 1.37, left: 91.69, right: 99.78, count: 10 },
  ]
  const centre = (z) => 96 - 0.26 * T.MathUtils.clamp((z - 59) / 3.66, 0, 1)
  const westEdge = () => 91.67
  const eastEdge = (z) => 102.18 - 2.37 * T.MathUtils.clamp((z - 59) / 3.66, 0, 1)
  for (const { z, half, left, right, count } of crossings) {
    const w = (right - left) / (2 * count - 1)
    for (let j = 0; j < count; j++) {
      const x = left + (2 * j + 0.5) * w
      stripe(x, z - half, x, z + half, w)
    }
    // Stop bars only on the approaching half of each left-driving lane.
    const near = z - half - 1.25,
      far = z + half + 1.25
    stripe(centre(z) + 0.18, near, eastEdge(near) - 0.25, near, 0.25)
    stripe(centre(z) - 0.18, far, westEdge(far) + 0.25, far, 0.25)
  }
  function laneMark(xAt, z, Z, w, margin) {
    const cuts = [z, ...[-38.3, -2.3, 59, 62.66].filter((v) => z < v && v < Z), Z]
    for (let i = 1; i < cuts.length; i++) {
      let a = cuts[i - 1],
        b = cuts[i]
      for (const { z: c, half } of crossings) {
        const start = c - half - margin,
          end = c + half + margin
        if (b <= start || a >= end) continue
        if (start - a > 0.28) stripe(xAt(a), a, xAt(start), start, w)
        a = end
      }
      if (b - a > 0.28) stripe(xAt(a), a, xAt(b), b, w)
    }
  }
  for (let q = 0; q < 6; q++) stripe(96, -46.21 - 5 * q, 96, -48.87 - 5 * q, 0.12)
  for (let z = -43.76; z < 138; z += 4.8) {
    const end = z + 2.12
    // Remove short dash remnants altogether near crosswalks.
    if (crossings.some((c) => end > c.z - c.half - 1.5 && z < c.z + c.half + 1.5)) continue
    laneMark(centre, z, end, 0.12, 1.5)
  }
  laneMark(westEdge, 29, 138, 0.103, 0.48)
  laneMark(eastEdge, 17.26, 29, 0.103, 0.48)
  laneMark(eastEdge, 57.82, 138, 0.103, 0.48)
  laneMark(() => 89.82, 17.26, 24.37, 0.103, 0.48)
  for (const mode of ['car', 'bus', 'taxi']) {
    const z = stops[mode][1] + 1.092
    for (let k = -1; k <= 1; k++) stripe(102.18, z + 1.16 * k - 0.446, 102.18, z + 1.16 * k + 0.446, 0.141, amber)
  }
  for (const x of [93.66, 97.65]) {
    const s = x > 94 ? 1 : -1
    for (const z of [71.1, 99]) {
      stripe(x, z - s, x, z + 1.08 * s, 0.13)
      for (const side of [-1, 1])
        quad(
          chalk,
          P(x, z + 1.2 * s),
          P(x + 0.48 * side, z + 0.5 * s),
          P(x + 0.298 * side, z + 0.5 * s),
          P(x, z + 0.928 * s),
        )
    }
  }
  // One connected chain, uniform post spacing and a single shared stanchion at each bend.
  const chrome = new T.MeshPhongMaterial({ color: 0xd9d5ca, shininess: 39, specular: 0xdddacf })
  chrome.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 ref=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float h=ref.y;
 vec3 steel=mix(vec3(.34,.238,.167),vec3(.075,.09,.12),smoothstep(-.59,-.175,h));
 steel=mix(steel,vec3(.45,.68,.94),smoothstep(.01,.13,h));
 steel=mix(steel,vec3(.93,.97,1.),smoothstep(.42,.88,h));
 steel+=vec3(1.,.94,.89)*pow(1.-abs(h-.31)*.57,30.);
 outgoingLight=outgoingLight*.44+steel*.78*min(1.,length(outgoingLight)*1.45);
 #include <opaque_fragment>`,
    )
  }
  const curb = new T.MeshLambertMaterial({ color: 0x827972, side: T.DoubleSide }),
    cap = new T.MeshLambertMaterial({ color: 0xbeb9ae, side: T.DoubleSide })
  function rails(knots) {
    const posts = []
    for (let i = 1; i < knots.length; i++) {
      const a = knots[i - 1],
        b = knots[i],
        count = Math.ceil(a.distanceTo(b) / 2.02)
      for (let j = 0; j < count; j++) posts.push(a.clone().lerp(b, j / count))
    }
    posts.push(knots.at(-1))
    const offset = (p, v) => p.clone().addScaledVector(up, v)
    const cross = (a, b) => V(b.z - a.z, 0, a.x - b.x).normalize()
    const n = posts.map((p, i) => {
      const u = cross(posts[i - 1] || p, p),
        v = cross(p, posts[i + 1] || p)
      return u
        .clone()
        .add(v)
        .divideScalar(1 + u.dot(v))
    })
    for (let i = 0; i < posts.length; i++) {
      const a = posts[i],
        key = knots.some((k) => k.distanceTo(a) < 0.002)
      const r = key ? 0.158 : 0.103
      rod(offset(a, 0.17), offset(a, 1.34), r, chrome)
      rod(offset(a, 0.164), offset(a, 0.224), r + 0.089, rubber)
      rod(offset(a, 0.218), offset(a, 0.25), r + 0.061, chrome)
      rod(offset(a, 1.333), offset(a, 1.36), r + 0.014, chrome)
      if (i === posts.length - 1) continue
      const b = posts[i + 1]
      for (const [y, d] of [
        [0.321, 0.031],
        [0.643, 0.029],
        [0.962, 0.032],
        [1.282, 0.079],
      ])
        rod(offset(a, y), offset(b, y), d, chrome)
      const A = (j, w, y) => offset(posts[j], y).addScaledVector(n[j], w)
      for (const [m, w, y, h] of [
        [curb, 0.165, -0.015, 0.134],
        [cap, 0.173, 0.134, 0.171],
      ]) {
        quad(m, A(i, w, h), A(i + 1, w, h), A(i + 1, -w, h), A(i, -w, h))
        for (let s of [-w, w]) quad(m, A(i, s, y), A(i, s, h), A(i + 1, s, h), A(i + 1, s, y))
        for (let j of [i, i + 1])
          if (j === 0 || j === posts.length - 1) quad(m, A(j, -w, y), A(j, w, y), A(j, w, h), A(j, -w, h))
      }
    }
  }
  const K = (x, z) => V(x, deck(z), z)
  rails([V(-66.72, 0, 128), V(-66.72, 0, -2.3), V(84.19, 0, -2.3), K(84.19, -38.3), K(84.19, -84.85)])
  rails([K(107.81, -86.43), K(107.81, -38.3), K(107.81, -2.3), K(107.81, 23.21), K(167.81, 23.21), K(167.81, 62.85)])
  // Stainless access gates reuse the quay's posts, rail heights and finish.
  const warning = canvas(1024, 384)
  warning.fillStyle = '#f9faf5'
  warning.fillRect(0, 0, 1024, 384)
  warning.strokeStyle = '#263d4e'
  warning.lineWidth = 7
  warning.strokeRect(15, 15, 994, 354)
  warning.fillStyle = '#d4392b'
  warning.beginPath()
  warning.arc(185, 192, 124, 0, Math.PI * 2)
  warning.fill()
  warning.fillStyle = '#fff'
  warning.fillRect(95, 167, 180, 50)
  warning.fillStyle = '#1e3445'
  warning.textAlign = 'center'
  warning.font = 'bold 96px "Yu Gothic", "Microsoft YaHei", sans-serif'
  warning.fillText('関係者以外', 657, 132)
  warning.fillText('立入禁止', 657, 237)
  warning.font = 'bold 47px Arial, sans-serif'
  warning.fillText('CLOSED · STAFF ONLY', 657, 321, 592)
  const plate = new T.MeshBasicMaterial({ map: texture(warning.canvas) })
  for (const [post, wall, leaves] of serviceGates) {
    const s = Math.sign(wall - post)
    const jamb = wall - s * 0.145
    const at = (x, h, dz = 0) => V(x, deck(gateZ) + h, gateZ + dz)
    rod(at(jamb, 0), at(jamb, 1.35), 0.125, chrome)
    rod(at(jamb, 0), at(jamb, 0.066), 0.223, rubber)
    for (const y of [0.32, 1.14]) rod(at(jamb, y), at(wall, y), 0.071, metal)
    const latch = leaves === 1 ? jamb : (post + jamb) / 2
    for (const hinge of leaves === 1 ? [post] : [post, jamb]) {
      const dir = Math.sign(latch - hinge)
      const a = hinge + dir * 0.142
      const b = latch - dir * (leaves === 1 ? 0.134 : 0.059)
      for (const x of [a, b]) rod(at(x, 0.19), at(x, 1.321), 0.073, chrome)
      for (const y of [0.218, 0.435, 0.716, 0.994, 1.282]) rod(at(a, y), at(b, y), y > 1 ? 0.079 : 0.044, chrome)
      for (const y of [0.322, 1.173]) {
        rod(at(a, y - 0.054), at(a, y + 0.054), 0.099, rubber)
        rod(at(hinge, y), at(a, y), 0.068, metal)
      }
      for (const x of [a + dir * 0.137, b - dir * 0.137])
        rod(at(x - 0.061, 1.282), at(x + 0.061, 1.282), 0.082, base, 0xffba47)
    }
    const catchX = leaves === 1 ? jamb - s * 0.068 : latch
    box(catchX, deck(gateZ) + 0.91, gateZ + 0.042, 0.226, 0.084, 0.046, 0x354958)
    const cx = ((leaves === 1 ? post : jamb) + latch) / 2
    box(cx, deck(gateZ) + 0.864, gateZ + 0.036, 0.913, 0.351, 0.028, 0x46525c)
    const corner = (sx, sy) => at(cx + 0.448 * sx, 0.864 + 0.168 * sy, 0.052)
    quad(plate, corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), 1, [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
  }
  // Ladders are bolted to the seaward face at discrete access bays.
  for (let x of [-58, -29, 12, 41, 69]) {
    for (let s of [-0.23, 0.23]) {
      rod(V(x + s, -1.5, -2.76), V(x + s, 0.086, -2.76), 0.057, base, 0xf0a41a)
      rod(V(x + s, 0.075, -2.76), V(x + s, 0.075, -2.458), 0.054, base, 0xf0a41a)
    }
    for (let j = 0; j < 5; j++)
      rod(V(x - 0.23, -0.056 - 0.306 * j, -2.76), V(x + 0.23, -0.056 - 0.306 * j, -2.76), 0.042, base, 0xe49b1d)
  }
  for (const [m, { p, tex }] of streams) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
    g.computeVertexNormals()
    const obj = new T.Mesh(g, m)
    obj.name = m.name
    obj.receiveShadow = !m.transparent && m !== slab
    obj.castShadow =
      m === metal || m === pearl || m === soffit || m === white || m === slab || m === railFace || m === railBack
    group.add(obj)
  }
  for (const { g, mat, list } of bins.values()) {
    const o = new T.InstancedMesh(g, mat, list.length)
    list.forEach(([mt, c], i) => {
      o.setMatrixAt(i, mt)
      o.setColorAt(i, c)
    })
    o.castShadow = o.receiveShadow = mat !== led
    group.add(o)
  }
  return {
    group,
    obstacles,
    update(t, dt, day) {
      const hour = 1 - T.MathUtils.smoothstep(day, 0.08, 0.62)
      led.color.setScalar(0.66 + 1.24 * hour)
      plate.color.setScalar(0.82 - 0.53 * hour)
      lit.color.copy(ink).lerp(neon, hour)
      pearl.emissiveIntensity = 0.41 * hour
      soffit.emissiveIntensity = 0.43 * hour
      groove.opacity = hour * 0.135
      garden(hour)
    },
  }
}
