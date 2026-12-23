import * as T from 'three'
import { liftPlan } from './hotel-plan.js'
import { addClosed } from './door-signs.js'

// The two end halls follow the seven park and sea window bays. The six
// middle bays on each long face open onto galleries around the service core.
// At the corners two windows form a larger suite with one door on the end hall.
const { PI, sin, cos, exp, abs } = Math
const endDoors = [-10.59, -8.1, -4, 0.7, 4.9, 8.1, 10.59]
const seaDoors = endDoors.map((x) => -x).reverse()
const wingDoors = [-27.79, -31.365, -35.855, -40.345, -44.835, -48.41]
const sideX = 11.9,
  coreX = 8.95,
  front = -24.1,
  rear = -52.1
const walls = [
  { x: 0, z: front, angle: PI, centers: endDoors, start: 1202, label: 'P A R K', width: sideX * 2 },
  { x: 0, z: rear, angle: 0, centers: seaDoors, start: 1201, label: 'O C E A N', width: sideX * 2 },
  { x: -sideX, z: -38.1, angle: PI / 2, centers: wingDoors, start: 1215, label: 'H A R B O R', width: 28.16 },
  { x: sideX, z: -38.1, angle: -PI / 2, centers: wingDoors, start: 1216, label: 'B A Y', width: 28.16 },
]
const rooms = walls.flatMap(({ x, z, angle, centers, start, label }, side) =>
  centers.map((u, i) => ({
    x: side < 2 ? u : x,
    z: side < 2 ? z : u,
    angle,
    no: start + i * 2,
    label,
  })),
)
// Sconces and indirect ceiling light baked into the subdivided walls. The
// art lights cast a softer and wider pool on the opposite side of the hall.
export function hallLight(x, y, z) {
  const eastWest = z >= -27 || z <= -49.2
  const u = eastWest ? x : z
  const distance = eastWest ? 14 - abs(z + 38.1) : sideX - abs(x)
  let k = 0.58 + 0.11 * Math.min(1, y)
  const side = eastWest ? (z < -38 ? 1 : -1) : x < 0 ? -1 : 1
  for (const v of eastWest ? (z < -38.1 ? seaDoors : endDoors) : wingDoors) {
    const dx = u - v
    if (abs(dx) > 3.3) continue
    k += 0.32 * exp(-0.75 * dx * dx - 0.88 * (2.4 - y) ** 2)
    k += 0.73 * exp(-3.2 * (dx - 0.96 * side) ** 2 - 1.85 * (y - 1.77) ** 2 - 1.4 * distance ** 2)
    k += 0.32 * exp(-1.42 * dx * dx - 0.9 * (y - 1.7) ** 2 - 1.6 * (distance - 2.92) ** 2)
  }
  return k
}

export function makeGuestFloor({
  group,
  wall,
  box,
  block,
  mesh,
  cylinder,
  panel,
  print,
  label,
  gradient,
  pool,
  oak,
  roseArt,
  sceneArt,
}) {
  const brass = 0xd1a260,
    cream = 0xf4e2c4,
    trim = 0x5c3528,
    lamp = 0xffefc1
  // A woven wave motif at a fixed scale, with a compass rose every 4 m.
  const carpet = print(
    1024,
    768,
    (a, w, h) => {
      gradient(a, 0, 0, w, h, [
        [0, '#18202f'],
        [0.16, '#203349'],
        [0.5, '#345164'],
        [0.84, '#203349'],
        [1, '#18202f'],
      ])
      for (let j = 0; j < 18; j++)
        for (let i = -1; i < 17; i++) {
          const x = (i + 0.5 * (j % 2)) * 64,
            y = j * 43
          for (let r = 7; r < 33; r += 6) {
            a.beginPath()
            a.arc(x, y, r, Math.PI, Math.PI * 2)
            a.lineWidth = 1.5
            a.strokeStyle = '#a3c1bc44'
            a.stroke()
          }
        }
      for (const s of [1, -1]) {
        for (const [y, d, col] of [
          [0, 26, '#352a32'],
          [24, 4, '#846044'],
          [28, 30, '#62372e'],
          [58, 5, '#bf975a'],
          [72, 2, '#c9a965'],
          [101, 3, '#a77d50'],
        ]) {
          a.fillStyle = col
          a.fillRect(0, s > 0 ? y : h - y - d, w, d)
        }
        for (let i = 0; i < 32; i++) {
          a.save()
          a.translate(i * 32 + 16, s > 0 ? 43 : h - 43)
          a.rotate(PI / 4)
          a.fillStyle = i % 2 ? '#c79c60' : '#a97e55'
          a.fillRect(-6, -6, 12, 12)
          a.restore()
        }
      }
      a.save()
      a.translate(512, 384)
      for (const [r, c] of [
        [177, '#192d3a'],
        [171, '#c39c63'],
        [167, '#233b48'],
        [148, '#906f4e'],
        [145, '#233848'],
      ]) {
        a.fillStyle = c
        a.beginPath()
        a.arc(0, 0, r, 0, 2 * PI)
        a.fill()
      }
      for (let i = 0; i < 32; i++) {
        a.rotate(PI / 16)
        a.fillStyle = '#ddb884'
        a.fillRect(-2, 151, 4, 10)
        if (i % 4) continue
        a.beginPath()
        a.moveTo(0, 0)
        a.lineTo(-33, -54)
        a.lineTo(0, i % 8 ? -112 : -143)
        a.closePath()
        a.fillStyle = '#9e6c48'
        a.fill()
        a.beginPath()
        a.moveTo(0, 0)
        a.lineTo(33, -54)
        a.lineTo(0, i % 8 ? -112 : -143)
        a.closePath()
        a.fillStyle = '#e0bd7d'
        a.fill()
      }
      a.restore()
      pool(a, 512, 384, 513, 392, '#ffd89832')
    },
    39,
  )
  carpet.map.wrapS = T.RepeatWrapping
  carpet.map.repeat.x = 6
  carpet.map.anisotropy = 8
  function hall(x, z, w, d, side = false) {
    panel(carpet, x, 0, z, side ? d : w, side ? w : d, side ? PI / 2 : 0, 0xffffff, -PI / 2)
    box(x, -0.062, z, w, 0.11, d, trim)
    wall(x, 2.61, z, w, 0.08, d, 0xfff0d9, false)
  }
  hall(0, -25.55, 2 * sideX, 2.9)
  hall(0, -50.65, 2 * sideX, 2.9)
  for (const s of [-1, 1]) hall((s * (coreX + sideX)) / 2, -38.1, sideX - coreX, 22.2, true)

  // Wall-local coordinates put the signs, handles and brass inlay on
  // the hall side of every door. Rotate the collision boxes as well.
  function frame(x, z, angle) {
    const nx = Math.round(sin(angle)),
      nz = Math.round(cos(angle))
    const pt = (u, v) => [x + nz * u + nx * v, z - nx * u + nz * v]
    const part = (u, y, v, w, h, d, c, material) => {
      const [X, Z] = pt(u, v)
      box(X, y, Z, w, h, d, c, false, angle, 0, 0, material)
    }
    const slab = (u, y, w, h, solid = true) => {
      const [X, Z] = pt(u, 0)
      wall(X, y, Z, nx ? 0.16 : w, h, nx ? w : 0.16, cream, solid)
    }
    const segment = (a, b) => {
      if (b - a <= 0.001) return
      const w = b - a,
        t = (a + b) / 2
      slab(t, 1.285, w, 2.57)
      part(t, 0.083, 0.092, w, 0.166, 0.035, trim)
      part(t, 0.17, 0.095, w, 0.012, 0.04, brass)
      part(t, 2.484, 0.1, w, 0.11, 0.069, 0xd6b78f)
      part(t, 2.423, 0.121, w, 0.017, 0.048, brass)
      part(t, 2.539, 0.126, w, 0.015, 0.041, lamp)
    }
    const plaque = (mat, u, y, v, w, h) => {
      const [X, Z] = pt(u, v)
      panel(mat, X, y, Z, w, h, angle)
    }
    return { nx, nz, pt, part, slab, segment, plaque }
  }
  // All room numbers are printed on a single high-resolution atlas.
  const signs = print(1536, 1176, (a) => {
    for (const [i, { no, label: wing }] of rooms.entries()) {
      const x = (i % 4) * 384,
        y = Math.floor(i / 4) * 168
      a.fillStyle = no === 1206 || no === 1213 ? '#12605b' : '#1e3540'
      a.fillRect(x, y, 384, 168)
      a.strokeStyle = '#deb875'
      a.lineWidth = 2
      a.strokeRect(x + 9, y + 9, 366, 150)
      label(a, no, 99, x + 192, y + 71, '#fff1ca')
      label(a, no === 1213 ? 'O C E A N   S U I T E' : wing, 23, x + 192, y + 132, '#eaca92', 'Arial')
    }
  })
  for (const { x, z, angle, width, centers } of walls) {
    const { nx, nz, segment, slab, part } = frame(x, z, angle)
    let from = -width / 2
    const cuts = centers.map((u) => (nz ? u * nz : (z - u) * nx)).sort((a, b) => a - b)
    for (const u of cuts) {
      if (z === rear && u === 8.1) continue // 1213 spans both end bays.
      segment(from, u - 0.676)
      slab(u, 2.4, 1.352, 0.34, false)
      part(u, 2.484, 0.1, 1.352, 0.11, 0.069, 0xd6b78f)
      part(u, 2.423, 0.121, 1.352, 0.017, 0.048, brass)
      part(u, 2.539, 0.126, 1.352, 0.015, 0.041, lamp)
      from = u + 0.676
    }
    segment(from, width / 2)
  }
  const port = new T.CylinderGeometry(0.021, 0.021, 0.029, 12)
  for (const [i, { x, z, angle, no }] of rooms.entries()) {
    if (no === 1211) continue
    const { nx, pt, part } = frame(x, z, angle)
    for (const s of [-1, 1]) {
      const [X, Z] = pt(0.687 * s, 0)
      block(X, Z, nx ? 0.224 : 0.094, nx ? 0.094 : 0.224)
      part(0.687 * s, 1.115, 0, 0.094, 2.23, 0.224, 0x875e49, oak)
      part(0.665 * s, 1.09, 0.118, 0.012, 2.18, 0.015, brass)
    }
    part(0, 2.195, 0, 1.28, 0.09, 0.224, 0x875e49, oak)
    part(0, 0.008, 0.01, 1.28, 0.016, 0.199, brass)
    if (no !== 1206 && no !== 1213) {
      block(x, z, nx ? 0.104 : 1.28, nx ? 1.28 : 0.104)
      part(0, 1.075, -0.018, 1.28, 2.15, 0.08, 0x946e58, oak)
      for (const [y, h] of [
        [1.278, 1.454],
        [0.298, 0.329],
      ]) {
        part(0, y, 0.029, 1.044, h, 0.015, 0xb68968, oak)
        for (const side of [-1, 1]) {
          part(0.536 * side, y, 0.045, 0.012, h + 0.034, 0.012, brass)
          part(0, y + (side * (h + 0.022)) / 2, 0.045, 1.06, 0.012, 0.012, brass)
        }
      }
      part(-0.46, 1.04, 0.058, 0.102, 0.29, 0.042, 0x463e39)
      part(-0.46, 1.107, 0.083, 0.061, 0.054, 0.014, 0x111b20)
      part(-0.46, 0.987, 0.102, 0.036, 0.036, 0.078, brass)
      part(-0.39, 0.987, 0.14, 0.175, 0.025, 0.03, brass)
      const [X, Z] = pt(0, 0.05)
      mesh(port, X, 1.48, Z, 1, 1, 1, brass, undefined, angle, 0, PI / 2)
      const [labelX, labelZ] = pt(0, 0.042)
      addClosed(group, labelX, 1.278, labelZ, angle, 0.36)
    }
    part(0.96, 1.45, 0.103, 0.413, 0.187, 0.05, no === 1206 ? 0xf6d08c : brass)
    const face = new T.PlaneGeometry(),
      uv = face.attributes.uv
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, ((i % 4) + uv.getX(j)) / 4, 1 - (Math.floor(i / 4) + 1 - uv.getY(j)) / 7)
    const [X, Z] = pt(0.96, 0.132)
    mesh(face, X, 1.45, Z, 0.401, 0.175, 1, 0xffffff, signs, angle)
    part(0.96, 1.766, 0.095, 0.124, 0.16, 0.055, brass)
    const [sx, sz] = pt(0.96, 0.173)
    cylinder(sx, 1.777, sz, 0.078, 0.232, lamp, 0.078, 14)
    for (const y of [1.661, 1.893]) cylinder(sx, y, sz, 0.083, 0.015, brass, 0.083, 14)
    part(0, 2.552, 1.45, 0.328, 0.036, 0.86, 0x96775b)
    for (const t of [1.2, 1.7]) {
      const [X, Z] = pt(0, t)
      cylinder(X, 2.522, Z, 0.097, 0.03, trim)
      cylinder(X, 2.501, Z, 0.075, 0.013, lamp)
    }
  }

  const north = frame(0, -27, 0)
  north.segment(-coreX, liftPlan.left)
  north.segment(liftPlan.right, coreX)
  frame(0, -49.2, PI).segment(-coreX, coreX)
  for (const s of [-1, 1]) frame(s * coreX, -38.1, (s * PI) / 2).segment(-11.02, 11.02)

  function artwork(x, z, angle, art) {
    const { part, plaque, pt, nx } = frame(x, z, angle)
    const [cx, cz] = pt(0, 0.149)
    block(cx, cz, nx ? 0.121 : 1.75, nx ? 1.75 : 0.121)
    part(0, 1.393, 0.124, 1.75, 0.975, 0.102, trim)
    part(0, 1.393, 0.182, 1.686, 0.91, 0.019, brass)
    part(0, 1.393, 0.196, 1.64, 0.869, 0.018, 0xfff5e3)
    plaque(art, 0, 1.393, 0.211, 1.492, 0.747)
    part(0, 1.923, 0.143, 0.1, 0.206, 0.079, trim)
    part(0, 2.01, 0.225, 0.62, 0.042, 0.157, brass)
    part(0, 1.98, 0.231, 0.58, 0.015, 0.13, lamp)
  }
  artwork(-4, -27, 0, roseArt)
  artwork(8.1, rear, 0, sceneArt)
  artwork(-7.42, -27, 0, sceneArt)
  for (const x of [-7.5, 7.5, -3.86, 3.86]) artwork(x, -49.2, PI, x < 0 ? sceneArt : roseArt)
  for (const s of [-1, 1]) {
    // The corners are visible all the way from the opposite end of the
    // cross-hall. Frame each vista and soften the turn around the core.
    for (const z of [-25.5, -50.7]) {
      const angle = (-s * PI) / 2
      artwork(s * sideX, z, angle, s < 0 ? sceneArt : roseArt)
      const { part } = frame(s * sideX, z, angle)
      for (const side of [-1, 1]) {
        part(side * 0.991, 1.288, 0.099, 0.115, 2.258, 0.051, 0x916e57, oak)
        part(side * 0.991, 1.288, 0.13, 0.018, 2.258, 0.017, brass)
      }
    }
    for (const [i, z] of wingDoors.entries()) {
      if (!i || i === 5) continue
      artwork(s * coreX, z, (s * PI) / 2, i % 2 ? sceneArt : roseArt)
      const { part } = frame(s * coreX, z, (s * PI) / 2)
      for (const t of [-1, 1]) {
        part(t * 1.66, 1.288, 0.092, 0.255, 2.26, 0.059, 0x84634d, oak)
        part(t * 1.66, 1.288, 0.129, 0.024, 2.26, 0.019, brass)
      }
    }
  }
  function sign(x, z, angle, title, subtitle) {
    const { part, plaque, pt, nx } = frame(x, z, angle)
    const [cx, cz] = pt(0, 0.108)
    block(cx, cz, nx ? 0.065 : 1.35, nx ? 1.35 : 0.065)
    const mat = print(768, 300, (a, w, h) => {
      a.fillStyle = '#133342'
      a.fillRect(0, 0, w, h)
      a.strokeStyle = '#e5c285'
      a.lineWidth = 3
      a.strokeRect(11, 11, w - 22, h - 22)
      label(a, title, 69, 384, 95, '#ffe8bb')
      label(a, subtitle, 56, 384, 213, '#e6c795', 'Arial,sans-serif')
    })
    part(0, 1.51, 0.108, 1.351, 0.537, 0.065, brass)
    plaque(mat, 0, 1.51, 0.146, 1.33, 0.519)
  }
  sign(2.8, front, PI, '12 F   /   PARK', '← 1213    •    1206 →')
  sign(0, -49.2, PI, '12 F   /   OCEAN', '←   SUITE   1213')
  for (const s of [-1, 1]) {
    sign(
      s * coreX,
      -28.77,
      (s * PI) / 2,
      s < 0 ? '1215 – 1225' : '1216 – 1226',
      s < 0 ? 'LIFTS    →' : 'SUITE 1213    →',
    )
    sign(s * coreX, -47.43, (s * PI) / 2, '12 F   /   LIFTS', s < 0 ? 'PARK    →' : '←    PARK')
  }
}
