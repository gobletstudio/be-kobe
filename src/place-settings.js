// Use the same woodwork, linen and crockery on the sheltered tables and deck.
// All dimensions in metres. +Z is the diner's line of sight at yaw=0.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const { sin, cos, PI } = Math
const sides = [-1, 1]
// Keep alternating tables free for the player, including on the sea side.
const terraceTables = [-14.44, -10.59, -6.83, -1.72, 1.72, 6.83, 10.59, 14.44]
export const terraceSeats = terraceTables
  .filter((_, i) => i % 2)
  .flatMap((x) => sides.map((side) => ({ x: x + side * 0.885, z: -75.33, yaw: (-side * PI) / 2 })))

export function addTables({
  draw,
  box,
  disc,
  mat,
  body,
  deck,
  block,
  pool,
  seats,
  diningSeats,
  windowTables,
  seatOffset,
  repeat,
}) {
  const bronze = 0xb79058,
    edge = 0xcdad73,
    foot = 0x362022,
    timber = 0x683d31,
    wood = 0x50302b,
    silver = 0x9c9e9e,
    highlight = 0xc4c9c6,
    porcelain = 0xcfc9bd,
    evergreen = 0x275053
  const crystal = mat(null, { transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide })
  crystal.forceSinglePass = true
  function soft(x, y, z, w, h, d, r, tint, m = body, pitch = 0, yaw = 0) {
    draw(new RoundedBoxGeometry(w, h, d, 1, r), x, y, z, 1, 1, 1, tint, yaw, m, 0, pitch)
  }
  function turned(x, y, z, profile, col, m = body, n = 24) {
    const shape = new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      n,
    )
    draw(shape, x, y, z, 1, 1, 1, col, 0, m)
  }
  function chair(x, z, yaw, outside) {
    if (!reserved(x, z)) seats.push({ x, z, yaw })
    block(x, z, 0.548, 0.56)
    pool(x, z, 0.66, 0.67)
    for (const j of sides)
      for (const k of sides) {
        pool(x + 0.214 * (j * cos(yaw) + k * sin(yaw)), z + 0.214 * (k * cos(yaw) - j * sin(yaw)), 0.116, 0.116)
      }
    repeat(
      'chair' + outside,
      () => {
        const m = outside ? deck : body,
          upholstery = outside ? 0x376363 : 0x9b5843,
          welting = outside ? 0x89a598 : 0xd49669,
          frame = outside ? 0x534339 : wood
        for (const j of sides) {
          for (const k of sides) {
            box(0.205 * j, 0.202, 0.192 * k, 0.037, 0.375, 0.039, frame, false, 0, m, 0.075 * j, -0.09 * k)
            disc(0.219 * j, 0.018, 0.209 * k, 0.027, 0.033, 0.027, bronze, 0.91, 10, m)
          }
          box(0.193 * j, 0.349, 0, 0.044, 0.065, 0.391, frame, false, 0, m)
          box(0.195 * j, 0.608, -0.225, 0.041, 0.494, 0.043, frame, false, 0, m, 0, -0.118)
          if (outside) {
            box(0.243 * j, 0.531, 0.126, 0.033, 0.215, 0.033, frame, false, 0, m)
            soft(0.243 * j, 0.644, -0.015, 0.057, 0.042, 0.457, 0.018, frame, m, -0.025)
          }
        }
        soft(0, 0.384, 0, 0.505, 0.045, 0.484, 0.018, frame, m)
        soft(0, 0.431, 0.011, 0.505, 0.076, 0.47, 0.037, upholstery, m)
        for (const s of sides) {
          box(0, 0.425, 0.011 + s * 0.234, 0.427, 0.005, 0.005, welting, false, 0, m)
          box(s * 0.251, 0.425, 0.011, 0.005, 0.005, 0.391, welting, false, 0, m)
        }
        // Bend all layers of the back around the sitter. The backpad, wood
        // and welt have distinct outer faces, including at the ends.
        function bent(w, h, d, round, y, z, color) {
          const g = new RoundedBoxGeometry(w, h, d, 1, round),
            p = g.attributes.position
          for (let i = 0; i < p.count; i++) {
            const a = p.getX(i) / w
            p.setZ(i, p.getZ(i) + a * a * 0.224)
            p.setY(i, p.getY(i) - a * a * 0.09)
          }
          g.computeVertexNormals()
          draw(g, 0, y, z, 1, 1, 1, color, 0, m, 0, -0.127)
        }
        bent(0.521, 0.335, 0.054, 0.027, 0.751, -0.29, frame)
        bent(0.482, 0.285, 0.06, 0.029, 0.748, -0.249, upholstery)
        bent(0.483, 0.27, 0.028, 0.014, 0.751, -0.312, upholstery)
        // Follow the chord between the pad's rounded shoulders.
        box(0, 0.844, -0.187, 0.41, 0.006, 0.007, welting, false, 0, m, 0, -0.127)
      },
      x,
      0,
      z,
      yaw,
    )
  }
  function goblet(x, z, m) {
    turned(
      x,
      0,
      z,
      [
        [0, 0],
        [0.035, 0.001],
        [0.037, 0.003],
        [0.032, 0.005],
        [0.009, 0.008],
        [0.004, 0.015],
        [0.004, 0.067],
        [0.009, 0.074],
        [0.016, 0.077],
        [0, 0.078],
      ],
      silver,
      m,
      16,
    )
    turned(
      x,
      0,
      z,
      [
        [0, 0.074],
        [0.022, 0.076],
        [0.033, 0.082],
        [0.04, 0.099],
        [0.041, 0.12],
        [0.035, 0.17],
      ],
      0x97c7c7,
      crystal,
      16,
    )
    turned(
      x,
      0,
      z,
      [
        [0.035, 0.168],
        [0.036, 0.169],
        [0.036, 0.171],
        [0.034, 0.172],
        [0.033, 0.17],
        [0.034, 0.168],
      ],
      highlight,
      m,
      16,
    )
    turned(
      x,
      0,
      z,
      [
        [0.012, 0.077],
        [0.025, 0.081],
        [0.032, 0.087],
        [0.038, 0.102],
        [0.039, 0.119],
        [0.036, 0.121],
        [0, 0.121],
      ],
      0x994933,
      m,
      16,
    )
    turned(
      x,
      0,
      z,
      [
        [0.038, 0.117],
        [0.039, 0.12],
        [0.037, 0.122],
        [0.035, 0.122],
      ],
      0xd98647,
      m,
      16,
    )
    box(x - 0.026, 0.135, z + 0.027, 0.003, 0.036, 0.003, highlight, false, 0, m, 0, -0.08)
  }
  const reservations = diningSeats.concat(terraceSeats)
  const reserved = (x, z) => reservations.some((s) => s.x === x && s.z === z)
  function setting(x, y, z, yaw, outside, served = false) {
    repeat(
      'cover' + outside + served,
      () => {
        const m = outside ? deck : body
        // Fine inlaid placemat with centre shadow. Bone china has an open lip,
        // a pinstripe underglaze and its own foot. No overlapping filled discs.
        soft(0, 0.003, 0, 0.481, 0.005, 0.318, 0.002, 0x966849, m)
        box(0, 0.0062, 0, 0.469, 0.002, 0.308, outside ? 0x364b49 : 0x623b33, false, 0, m)
        for (const i of sides) box(0, 0.0076, 0.145 * i, 0.452, 0.001, 0.0015, 0xae815a, false, 0, m)
        // On reserved covers the real plate follows its owner, then the waiter.
        if (!served) {
          disc(0, 0.008, 0, 0.127, 0.001, 0.128, 0x372729, 1, 28, m)
          turned(
            0,
            0,
            0,
            [
              [0.077, 0.008],
              [0.081, 0.008],
              [0.085, 0.012],
              [0.108, 0.014],
              [0.132, 0.025],
              [0.134, 0.029],
              [0.131, 0.032],
              [0.126, 0.032],
              [0.111, 0.029],
              [0.1, 0.021],
              [0.088, 0.019],
              [0, 0.019],
            ],
            porcelain,
            m,
            26,
          )
          turned(
            0,
            0,
            0,
            [
              [0.134, 0.027],
              [0.135, 0.03],
              [0.132, 0.033],
              [0.127, 0.033],
              [0.126, 0.0325],
            ],
            bronze,
            m,
            26,
          )
          turned(
            0,
            0,
            0,
            [
              [0.118, 0.0314],
              [0.115, 0.0309],
              [0.114, 0.0304],
            ],
            evergreen,
            m,
            26,
          )
          soft(0, 0.031, 0, 0.086, 0.014, 0.167, 0.005, 0x356363, m, 0, 0.18)
          soft(0.009, 0.041, 0.003, 0.057, 0.01, 0.164, 0.005, 0x417478, m, 0, 0.18)
          soft(0, 0.048, 0, 0.093, 0.006, 0.026, 0.003, bronze, m, 0, 0.18)
          disc(0, 0.053, 0, 0.01, 0.006, 0.01, evergreen, 1, 12, m)
        }
        // Left fork and right knife. Handles taper towards the blade.
        for (const j of sides) {
          soft(j * 0.169, 0.013, -0.056, 0.018, 0.011, 0.112, 0.005, silver, m)
          box(j * 0.169, 0.019, -0.062, 0.003, 0.001, 0.087, highlight, false, 0, m)
          box(j * 0.169, 0.013, 0.018, 0.01, 0.009, 0.048, silver, false, 0, m)
          box(j * 0.169, 0.013, -0.007, 0.02, 0.014, 0.006, bronze, false, 0, m)
        }
        soft(0.169, 0.014, 0.047, 0.027, 0.009, 0.021, 0.004, silver, m)
        for (let i = 0; i < 4; i++)
          box(0.1795 - i * 0.007, 0.016, 0.078, 0.0035, 0.005, 0.046, highlight, false, 0, m, 0, -0.084)
        soft(-0.164, 0.014, 0.063, 0.021, 0.007, 0.096, 0.003, silver, m)
        box(-0.154, 0.018, 0.064, 0.004, 0.001, 0.08, highlight, false, 0, m)
        // Long handled dessert spoon.
        box(-0.202, 0.013, -0.021, 0.01, 0.007, 0.171, silver, false, 0, m)
        disc(-0.202, 0.014, 0.072, 0.016, 0.011, 0.025, highlight, 1.12, 16, m)
        disc(-0.202, 0.019, 0.072, 0.013, 0.003, 0.021, silver, 1, 16, m)
        goblet(-0.187, 0.184, m)
      },
      x,
      y,
      z,
      yaw,
    )
  }
  function candle(x, y, z, m) {
    repeat(
      'lamp' + (m === deck),
      () => {
        // A shaded cordless lamp, only its underside emits warm light.
        turned(
          0,
          0,
          0,
          [
            [0, 0],
            [0.054, 0],
            [0.057, 0.007],
            [0.055, 0.014],
            [0.029, 0.017],
            [0.011, 0.023],
            [0.007, 0.029],
            [0.007, 0.134],
            [0.023, 0.137],
            [0, 0.137],
          ],
          bronze,
          m,
        )
        turned(
          0,
          0,
          0,
          [
            [0.073, 0.135],
            [0.074, 0.139],
            [0.041, 0.193],
            [0, 0.194],
          ],
          evergreen,
          m,
        )
        disc(0, 0.132, 0, 0.067, 0.005, 0.067, 0xe3bd7c, 1, 24, m)
        disc(0, 0.139, 0, 0.075, 0.005, 0.075, edge, 1, 24, m)
        disc(0, 0.196, 0, 0.042, 0.005, 0.042, bronze, 1, 24, m)
      },
      x,
      y,
      z,
      0,
    )
  }
  function table(x, z, outside = false) {
    const m = outside ? deck : body
    pool(x, z, 1.19, 1.06)
    block(x, z, 1.21, 1.13)
    repeat(
      'round' + outside,
      () => {
        turned(
          0,
          0,
          0,
          [
            [0, 0.003],
            [0.311, 0.004],
            [0.325, 0.017],
            [0.302, 0.054],
            [0.122, 0.069],
            [0.066, 0.099],
            [0.065, 0.644],
            [0.121, 0.684],
            [0.191, 0.704],
            [0, 0.706],
          ],
          foot,
          m,
        )
        for (const y of [0.094, 0.633]) disc(0, y, 0, 0.069, 0.014, 0.069, bronze, 1, 24, m)
        disc(0, 0.71, 0, 0.593, 0.046, 0.593, wood, 1, 48, m)
        disc(0, 0.737, 0, 0.623, 0.021, 0.623, bronze, 1, 48, m)
        disc(0, 0.757, 0, 0.628, 0.038, 0.628, outside ? 0x82523a : 0x3a2725, 1, 48, m)
      },
      x,
      0,
      z,
      0,
    )
    for (const s of sides) {
      chair(x + seatOffset * s, z, (-s * PI) / 2, outside)
      setting(x + 0.39 * s, 0.776, z, (-s * PI) / 2, outside, reserved(x + seatOffset * s, z))
    }
    candle(x, 0.776, z, m)
  }
  for (const x of [-12.63, ...windowTables, 12.63]) table(x, -68)
  for (const x of terraceTables) table(x, -75.33, true)
  // The two bus stations sit flush against the long banquette. The
  // servers bring used crockery here without crossing the buffet queue.
  for (const s of sides) {
    const x = s * 1.72,
      z = -64.19
    block(x, z, 0.725, 0.702)
    pool(x, z, 0.85, 0.82)
    soft(x, 0.418, z, 0.685, 0.834, 0.659, 0.026, timber)
    box(x, 0.784, z, 0.689, 0.018, 0.665, bronze)
    soft(x, 0.834, z, 0.725, 0.06, 0.702, 0.014, wood)
    soft(x, 0.868, z, 0.676, 0.009, 0.651, 0.004, evergreen)
    for (let j = 0; j < 5; j++) {
      disc(x + s * 0.162, 0.888 + 0.022 * j, z, 0.129, 0.02, 0.129, porcelain, 1.05, 22)
      disc(x + s * 0.162, 0.894 + 0.022 * j, z, 0.136, 0.002, 0.136, bronze, 1, 22)
      soft(x - s * 0.164, 0.891 + 0.035 * j, z, 0.173, 0.033, 0.331, 0.014, j % 2 ? porcelain : 0x92aaab)
    }
    box(x, 0.407, z - 0.332, 0.578, 0.6, 0.015, wood)
    box(x, 0.409, z - 0.341, 0.537, 0.551, 0.011, timber)
    box(x, 0.629, z - 0.366, 0.166, 0.02, 0.044, bronze)
  }
  // Recessed toe kick, angled upholstered back, individually piped cushion
  // panels. The base stops below the seat instead of intersecting its lip.
  for (const [x, w] of [
    [-12.7, 3.16],
    [-8.12, 3.16],
    [0, 4.11],
    [8.12, 3.16],
    [12.7, 3.16],
  ]) {
    pool(x, -62.93, w * 0.82, 2.44)
    block(x, -63.36, w, 0.91)
    repeat(
      'banquette' + w,
      () => {
        const n = w > 4 ? 6 : 5
        box(0, 0.077, -0.096, w - 0.16, 0.154, 0.509, foot)
        soft(0, 0.251, -0.016, w - 0.04, 0.218, 0.658, 0.022, timber)
        soft(0, 0.335, -0.016, w - 0.032, 0.012, 0.665, 0.005, bronze)
        soft(0, 0.619, -0.388, w, 1.223, 0.144, 0.036, wood)
        soft(0, 1.201, -0.376, w + 0.017, 0.052, 0.195, 0.023, timber)
        soft(0, 1.164, -0.36, w + 0.003, 0.012, 0.178, 0.005, bronze)
        for (let i = 0; i < n; i++) {
          const xx = ((i - (n - 1) / 2) * (w - 0.052)) / n,
            ww = (w - 0.052) / n - 0.007
          soft(xx, 0.416, 0.036, ww, 0.117, 0.595, 0.054, 0xb57857)
          soft(xx, 0.413, 0.333, ww - 0.106, 0.009, 0.009, 0.004, 0xd9a276)
          soft(xx, 0.777, -0.21, ww, 0.71, 0.174, 0.074, 0x9d5e41, body, -0.142)
          soft(xx, 0.808, -0.155, ww - 0.028, 0.615, 0.098, 0.046, 0xb97650, body, -0.142)
          for (const j of sides)
            soft(xx + j * ww * 0.26, 0.82, -0.107, 0.007, 0.537, 0.009, 0.004, 0xd2966c, body, -0.142)
        }
      },
      x,
      0,
      -63.282,
      0,
    )
    for (const s of sides) {
      const u = x + s * (w / 2 - 0.631)
      block(u, -62.34, 1.245, 0.919)
      repeat(
        'booth table',
        () => {
          soft(0, 0.741, 0, 1.245, 0.071, 0.919, 0.022, 0x392524)
          soft(0, 0.71, 0, 1.24, 0.013, 0.916, 0.005, bronze)
          disc(0, 0.369, 0, 0.067, 0.674, 0.067, wood, 1, 20)
          disc(0, 0.04, 0, 0.278, 0.069, 0.278, foot, 0.8, 28)
          disc(0, 0.077, 0, 0.122, 0.011, 0.122, bronze, 1, 20)
        },
        u,
        0,
        -62.34,
        0,
      )
      for (const j of sides) {
        chair(u + j * 0.312, -61.497, PI, false)
        setting(u + j * 0.312, 0.7765, -62.087, PI, false)
        setting(u + j * 0.312, 0.7765, -62.595, 0, false)
        seats.push({ x: u + j * 0.312, z: -63.19, yaw: 0 })
      }
      candle(u, 0.7765, -62.34, body)
    }
  }
}
