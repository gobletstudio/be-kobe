import * as T from 'three'
import { hotelPoint, lobbyAngle } from './hotel-plan.js'
import { yard } from './quay-mesh.js'
import { liner, berths } from './liners.js'
import { materialMap } from './surfaces.js'
import { portCars } from './port-cars.js'

const { PI, sin, cos, abs } = Math
const pearl = 0xe5ecf0,
  white = 0xeee9d9,
  naval = 0x183148,
  grey = 0x75838b,
  chrome = 0xb0bdc0,
  rubber = 0x262c33,
  gold = 0xefba4c
export function makeQuay50(vehicles) {
  const group = new T.Group(),
    base = hotelPoint(0, 0, 0)
  group.name = 'Naka Pier • 中突堤旅客ターミナル'
  group.position.copy(base)
  group.rotation.y = lobbyAngle
  const { box, rod, rail, post, quad, label, flush } = yard(group)
  const concrete = materialMap(
    512,
    (c) => {
      c.fillStyle = '#b0ada4'
      c.fillRect(0, 0, 512, 512)
      c.strokeStyle = '#80817c'
      c.lineWidth = 2
      c.strokeRect(0, 0, 512, 512)
      c.strokeRect(0, 0, 256, 512)
      c.fillStyle = '#a5a49f'
      for (let i = 0; i < 44; i++) c.fillRect(0, (i * 41) % 512, 512, 0.5)
    },
    22,
  )
  const asphalt = materialMap(
    512,
    (c) => {
      c.fillStyle = '#696b6c'
      c.fillRect(0, 0, 512, 512)
      for (const x of [102, 398]) {
        const f = c.createLinearGradient(x - 55, 0, x + 55, 0)
        f.addColorStop(0, '#33364100')
        f.addColorStop(0.5, '#33364129')
        f.addColorStop(1, '#33364100')
        c.fillStyle = f
        c.fillRect(x - 55, 0, 110, 512)
      }
    },
    27,
  )
  const road = new T.MeshLambertMaterial({ map: asphalt }),
    stone = new T.MeshLambertMaterial({ map: concrete })
  function surface(l, r, a, b, h, m) {
    const geo = new T.PlaneGeometry(r - l, b - a)
    geo.rotateX(-PI / 2)
    const v = geo.attributes.position,
      uv = geo.attributes.uv,
      scale = m === stone ? 5.5 : 6.1
    for (let i = 0; i < v.count; i++) uv.setXY(i, (v.getX(i) + (l + r) / 2) / scale, (v.getZ(i) + (a + b) / 2) / scale)
    const mesh = new T.Mesh(geo, m)
    mesh.position.set((l + r) / 2, h, (a + b) / 2)
    mesh.receiveShadow = true
    group.add(mesh)
  }
  box(0, -0.96, -48, 66, 4.34, 96, 0x5c686e)
  box(24.6875, -0.96, 21.5, 16.625, 4.34, 43, 0x5c686e)
  surface(-33, 33, -96, 0, 1.25, stone)
  surface(16.375, 33, 0, 43, 1.245, stone)
  surface(-28.4, 28.4, -90, -76.2, 1.259, road)
  const ships = berths.map((s) => liner(group, s))
  // Jointed coping stones, rubber fenders, reflective edge blocks and
  // iron bollards. The compression faces meet the broadside 59 cm out.
  function coping(side, start, end) {
    const edge = (u, z) => (side ? [side * (33 + u), z] : [z, -96 - u])
    const place = (u, y, z, w, h, d, c, lit) => {
      const [x, Z] = edge(u, z)
      box(x, y, Z, side ? w : d, h, side ? d : w, c, 0, lit)
    }
    const n = Math.ceil((end - start) / 3.2),
      length = (end - start) / n
    for (let i = 0; i < n; i++) {
      const z = start + (i + 0.5) * length
      place(-0.02, 0.17, z, 0.15, 1.98, length - 0.018, 0x616c73)
      place(-0.17, 1.103, z, 0.426, 0.34, length - 0.016, 0x9b9e9e)
      place(-0.19, 1.305, z, 0.41, 0.094, length - 0.014, i % 2 ? gold : 0x393e41)
      if (i % 2 === 1) {
        place(0.174, 0.04, z, 0.31, 1.98, 0.9, rubber)
        place(0.404, 0.08, z, 0.322, 1.79, 0.704, 0x1c2226)
        place(0.565, 0.08, z, 0.041, 1.55, 0.54, 0x34383d)
      } else {
        place(0.072, 0.891, z, 0.047, 0.145, 0.349, 0xffd77b, true)
        if (i % 4 === 2) {
          const [x, Z] = edge(-0.87, z)
          place(-0.87, 1.32, z, 0.69, 0.14, 0.68, 0x5b6163)
          post(x, 1.39, Z, 0.36, 0.208, blackIron)
          post(x, 1.72, Z, 0.104, 0.304, gold)
        }
      }
      if (i % 8 === 4) {
        for (const d of [-0.28, 0.28]) {
          const [x, Z] = edge(0.24, z + d),
            [X, Q] = edge(-0.5, z + d)
          rod([x, -1.21, Z], [x, 1.84, Z], 0.04, white)
          rod([x, 1.84, Z], [X, 1.34, Q], 0.04, white)
        }
        for (let h = -0.95; h < 1.57; h += 0.331) place(0.24, h, z, 0.057, 0.057, 0.6, white)
      }
    }
  }
  const blackIron = 0x2c353d
  coping(-1, -96, 0)
  coping(1, -96, 43)
  coping(0, -33, 33)
  // Fenders and short spring lines share the side facing each vessel.
  for (const [i, { sign: s, bridge: z }] of berths.entries()) {
    for (const [k, [bx, by, bz]] of ships[i].bollards.entries()) {
      const d = k ? 1 : -1
      for (const end of [bz + 7.5 * d, bz - 5.32 * d]) {
        const endZ = Math.min(end, s === 1 ? 41.94 : -0.91),
          endX = s * 31.78
        box(endX, 1.325, endZ, 0.65, 0.15, 0.88, 0x61696c)
        post(endX, 1.391, endZ, 0.39, 0.227, blackIron)
        post(endX, 1.74, endZ, 0.106, 0.315, gold)
        for (const offset of [-0.063, 0.063]) {
          const at = (t) => [
            bx * (1 - t) + endX * t,
            by * (1 - t) + 1.615 * t - 0.46 * sin(t * PI),
            bz * (1 - t) + endZ * t + offset,
          ]
          for (let j = 1; j <= 9; j++) rod(at((j - 1) / 9), at(j / 9), 0.039, 0xc3b292)
        }
      }
    }
    // Glass passenger gallery with a moving joint at the ship's door.
    const span = (a, b, h, u, v, H, c, lit) => box((s * (a + b)) / 2, h, z + u, b - a, H, v, c, 0, lit)
    const h = 5.53
    span(16.31, 33.83, h - 0.145, 0, 2.54, 0.29, grey)
    for (const d of [-1, 1]) {
      span(16.31, 33.82, h + 0.336, d * 1.16, 0.159, 0.795, white)
      span(16.31, 33.82, h + 2.14, d * 1.17, 0.159, 0.36, white)
      span(16.31, 33.82, h - 0.106, d * 1.24, 0.065, 0.14, naval)
      for (let j = 0; j < 10; j++) {
        const x = 16.35 + j * 1.75
        span(x, x + 0.075, h + 1.333, d * 1.18, 0.16, 1.42, chrome)
        span(x + 0.08, x + 1.748, h + 1.342, d * 1.14, 0.071, 1.235, j % 3 === 2 ? 0x5c7e8c : 0x3f6675)
        span(x + 0.155, x + 1.642, h + 1.878, d * 1.196, 0.019, 0.058, 0xffdf98, true)
      }
      box(s * 29.95, 3.22, z + d * 0.915, 0.373, 3.96, 0.39, pearl)
    }
    span(16.31, 33.82, h + 2.377, 0, 2.63, 0.16, pearl)
    for (let j = 0; j < 6; j++)
      span(32.88 + j * 0.138, 32.98 + j * 0.138, h + 1.12, 0, 2.59, 2.29, j % 2 ? 0x848e91 : grey)
    label(i ? 'WEST   01' : 'EAST   02', s * 24.4, h + 0.346, z + 1.252, 4.08, 0.67, 0)
  }

  for (const s of [-1, 1]) {
    const mark = (x, z, w, l, c = white) => box(s * x, 1.265, z, w, 0.009, l, c)
    surface(s < 0 ? -28.4 : 16.43, s < 0 ? -16.43 : 28.4, -76.2, 0, 1.259, road)
    mark(28.17, -42.18, 0.107, 83.02)
    mark(16.74, -50, 0.104, 56.1)
    // Bay lines leave a pedestrian break at the passenger bridge and a
    // clear swept path to the 5.3 m garage portal centred at z = -19.
    for (let i = 0; i < 16; i++) {
      const z = -28.1 - i * 2.88
      if (s < 0 && abs(z + 43) < 3) continue
      mark(19.65, z - 1.441, 5.32, 0.097)
      mark(19.65, z + 1.441, 5.32, 0.097)
      mark(17.05, z, 0.101, 2.84)
      box(s * 17.95, 1.351, z, 0.154, 0.19, 1.53, 0xaca99f)
      mark(22.6, z, 0.24, 0.065)
    }
    for (const z of [-76.94, s === 1 ? -8 : -43]) for (let j = 0; j < 9; j++) mark(17.13 + j * 1.275, z, 0.65, 2.79)
    for (const z of [-15.12, -22.88]) mark(19.46, z, 5.54, 0.117)
    // Recessed portal. The garage is deep enough to conceal a whole car
    // behind the rolling shutter before it is dispatched again.
    box(11.18 * s, 4.47, -19, 10.77, 0.31, 5.42, grey)
    box(6.06 * s, 2.86, -19, 0.22, 3.19, 5.34, naval)
    for (const d of [-1, 1]) {
      box(11.24 * s, 2.86, -19 + 2.67 * d, 10.71, 3.24, 0.19, grey)
      box(16.52 * s, 2.86, -19 + 2.67 * d, 0.264, 3.24, 0.266, white)
      for (let k = 0; k < 6; k++)
        box(16.669 * s, 1.45 + k * 0.21, -19 + 2.67 * d, 0.052, 0.195, 0.27, k % 2 ? rubber : gold)
    }
    box(16.52 * s, 4.48, -19, 0.316, 0.42, 5.61, naval)
    label('P  •  VALET', 16.695 * s, 4.475, -19, 3.35, 0.46, s * PI * 0.5, '#fde8af')
    // Shadowed entrances behind the arcade conceal the valets' indoor leg.
    const doors = (s < 0 ? [13, 8, 2] : [14, 7, 1]).map((k) => -28.1 - k * 2.88 + s * 1.39)
    let wall = -72.7
    for (const z of doors) {
      box(14.25 * s, 3.27, (z - 0.83 + wall) / 2, 0.24, 4.03, z - 0.83 - wall, 0x6d767a)
      wall = z + 0.83
      box(14.25 * s, 4.55, z, 0.25, 1.47, 1.67, 0x657176)
      box(14.38 * s, 3.93, z, 0.045, 0.092, 1.53, 0xffdf95, 0, true)
      box(11.95 * s, 2.53, z, 0.158, 2.57, 1.71, 0x1b2c36)
      for (const d of [-1, 1]) box(13.094 * s, 2.53, z + 0.867 * d, 2.34, 2.57, 0.13, 0x384856)
    }
    box(14.25 * s, 3.27, (wall - 21.8) / 2, 0.24, 4.03, -21.8 - wall, 0x6d767a)
    for (let j = 0; j < 6; j++) {
      const z = -28.6 - j * 9.37
      if (s < 0 && abs(z + 43) < 3) continue
      mark(25.37, z, 0.094, 3.81)
    }
    for (const z of [-65.1, -35.64]) {
      mark(26.63, z, 0.149, 1.89)
      for (const q of [-1, 1])
        box(s * 26.63 + q * 0.254, 1.265, z - s * 0.682, 0.164, 0.009, 0.938, white, -s * q * 0.612)
    }
    mark(14.11, -89.51, 28.22, 0.119)
    for (let j = 0; j < 5; j++) mark(2.6 + 5.27 * j, -84.7, 2.36, 0.103)
    for (let j = 0; j < 4; j++) {
      const z = -27.66 - j * 17.84,
        x = s * 29.05
      post(x, 1.25, z, 0.299, 0.23, grey)
      post(x, 1.54, z, 4.81, 0.074, chrome)
      rod([x, 6.32, z], [x - s * 0.976, 6.5, z], 0.047, grey)
      box(x - s * 1.09, 6.525, z, 0.61, 0.114, 0.24, chrome)
      box(x - s * 1.09, 6.456, z, 0.53, 0.048, 0.205, 0xffecba, 0, true)
    }
  }
  // The end apron is kept clear for service vans. Hatched corners protect
  // the turning radius and a short loading zone serves the south arcade.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      box(s * (21.5 + 1.215 * i), 1.273, -87.53, 0.114, 0.012, 3.02, white, s * 0.71)
    }
    box(13.5 * s, 1.273, -79.44, 0.122, 0.012, 6.2, white)
    box(15.84 * s, 1.273, -82.56, 4.8, 0.012, 0.126, white)
    for (let i = 0; i < 4; i++) {
      const x = s * (2.24 + 3.18 * i)
      box(x, 1.273, -79.29, 0.111, 0.012, 5.78, white)
      box(x + s * 1.57, 1.355, -77.07, 1.55, 0.189, 0.152, 0xa3a19b)
    }
    for (let i = 0; i < 5; i++) {
      const x = s * (1.42 + 3.49 * i)
      post(x, 1.255, -76.01, 0.72, 0.102, rubber, 8)
      post(x, 1.956, -76.01, 0.14, 0.108, gold, 8)
      post(x, 2.097, -76.01, 0.08, 0.101, white, 8)
    }
  }
  // Narrow concrete spur and harbour light visible beyond the south end.
  const bx = 29.91
  box(bx, 0.16, -99.58, 1.23, 1.98, 7.16, 0x929ca0)
  for (const x of [bx - 0.54, bx + 0.54]) rail([x, 1.18, -96.1], [x, 1.18, -103], 0.91, 0.033, white)
  post(bx, -2.26, -104, 3.53, 1.25, grey, 16)
  post(bx, 1.25, -104, 0.26, 1.35, white, 16)
  for (let i = 0; i < 5; i++) post(bx, 1.51 + 0.84 * i, -104, 0.844, 0.69 - 0.053 * i, i % 2 ? white : 0xb93e32, 16)
  post(bx, 5.71, -104, 0.19, 1.05, white, 18)
  post(bx, 5.9, -104, 0.87, 0.33, naval, 12)
  post(bx, 6.77, -104, 0.51, 0.268, 0xff3b26, 12, true)
  post(bx, 7.28, -104, 0.12, 0.39, naval, 12)
  for (let j = 0; j < 14; j++) {
    const p = (k) => [bx + 0.946 * cos((k * PI) / 7), 6.79, -104 + 0.946 * sin((k * PI) / 7)]
    rod(p(j), p(j + 1), 0.034, white)
    const [x, , z] = p(j)
    post(x, 5.89, z, 0.9, 0.026, white, 5)
  }
  const daylight = flush(),
    operators = portCars(group, vehicles)
  return {
    group,
    obstacles: [],
    ferry: ships[0].root,
    update(t, dt, day, camera, show, life) {
      operators(life)
      daylight(day)
      for (const s of ships) s.update(t, day)
    },
  }
}
