// The sea end occupies two end bays and returns down the east face.
// All coordinates are in metres in the same frame as the guest gallery.
export function makeOceanSuite({
  box,
  soft,
  wood,
  wall,
  line,
  cylinder,
  egg,
  ao,
  panel,
  print,
  pool,
  glow,
  brass,
  trim,
  navy,
  sceneArt,
  roseArt,
  seats,
  block,
  flush,
  glass,
  controls,
  cup,
  sprigs,
  table,
}) {
  const { PI, sin, cos } = Math
  const cream = 0xf7e9d6,
    linen = 0xfaf5e8,
    walnut = 0x784e39,
    teal = 0x225762,
    blue = 0x307579
  const { ocean } = controls
  const height = 2.57
  // A continuous border, oak planks, and an inlaid strip between rooms.
  box(11.7, -0.067, -56.325, 8.8, 0.13, 8.45, walnut)
  for (let j = 0; j < 48; j++)
    wood(7.392 + j * 0.18325, -0.006, -56.325, 0.181, 0.025, 8.45, [0xb29270, 0xb59170, 0xb28d6a, 0xc1a17e][j % 4])
  wall(11.7, 2.611, -56.325, 8.82, 0.082, 8.46, cream, false)
  wall(7.353, 1.285, -56.325, 0.106, height, 8.45, cream)
  wall(14.0, 1.285, -52.2, 4.2, height, 0.16, cream)
  wall(8.52, 1.285, -55.724, 2.44, height, 0.115, cream)
  wall(11.408, 1.285, -55.724, 0.643, height, 0.115, cream)
  wall(10.415, 2.401, -55.724, 1.35, 0.338, 0.115, cream, false)
  for (const x of [9.739, 11.085]) wood(x, 1.127, -55.724, 0.081, 2.254, 0.207, walnut)
  wood(10.412, 2.242, -55.724, 1.439, 0.078, 0.207, walnut)
  box(10.412, 0.009, -55.724, 1.39, 0.016, 0.15, brass)
  wood(8.517, 1.275, -52.644, 2.127, 2.54, 0.838, walnut, true)
  for (const z of [-52.843, -52.439]) {
    wood(9.597, 1.28, z, 0.048, 2.47, 0.391, 0xc09e78)
    box(9.633, 1.12, z, 0.034, 0.438, 0.022, brass)
  }
  // TV partition, fluted walnut with a low stone shelf and a gold return.
  wall(11.69, 1.285, -58.12, 0.122, height, 4.82, cream)
  panel(roseArt, 11.618, 1.514, -58.064, 2.15, 1.075, -PI / 2)
  wood(11.756, 1.28, -58.071, 0.029, 2.56, 4.593, 0x5c3725)
  for (let i = 0; i < 45; i++) wood(11.777, 1.28, -60.3 + i * 0.101, 0.081, 2.56, 0.082, 0x956a4f)
  wood(11.958, 0.272, -58.05, 0.341, 0.357, 3.23, walnut, true)
  box(11.958, 0.473, -58.05, 0.379, 0.059, 3.31, cream)
  box(12.105, 0.092, -58.05, 0.019, 0.013, 3.19, glow)
  for (let i = -1; i <= 1; i++) {
    wood(12.139, 0.281, -58.05 + i * 1.06, 0.037, 0.305, 1.041, 0xc9a97b)
    box(12.163, 0.355, -58.05 + i * 1.06, 0.017, 0.019, 0.244, brass)
  }
  box(11.852, 1.405, -58.05, 0.067, 1.114, 1.953, 0x191e23)
  box(11.94, 0.553, -58.05, 0.141, 0.098, 1.143, 0x383235)
  sprigs(11.965, 0.502, -59.39, 1.21)
  // Perimeter cove, downlights and a floating brass pendant over the dining table.
  for (const x of [9.52, 13.921]) {
    for (const z of [-60.305, -55.995]) {
      box(x, 2.466, z, 4.28, 0.151, 0.226, cream)
      box(x, 2.405, z + (z < -58 ? 0.12 : -0.12), 4.272, 0.019, 0.021, glow)
    }
    for (const d of [-1, 1]) {
      box(x + d * 2.022, 2.466, -58.15, 0.214, 0.151, 4.104, cream)
      box(x + d * 1.909, 2.407, -58.15, 0.021, 0.019, 4.091, glow)
      for (const z of [-59.555, -56.67, -53.582]) {
        cylinder(x + d * 1.152, 2.554, z, 0.1, 0.024, walnut)
        cylinder(x + d * 1.152, 2.536, z, 0.081, 0.014, glow)
      }
    }
  }
  const dx = 13.993,
    dz = -54.038
  cylinder(dx, 2.529, dz, 0.182, 0.075, brass)
  for (let j = 0; j < 14; j++) {
    const a = (j * PI) / 7,
      x = dx + sin(a) * 0.41,
      z = dz + cos(a) * 0.41
    const h = 2.04 + 0.081 * cos(2 * a)
    line([dx + sin(a) * 0.132, 2.5, dz + cos(a) * 0.132], [x, h, z], 0.006, brass)
    cylinder(x, h, z, 0.027, 0.102, brass)
    egg(x, h - 0.079, z, 0.062, 0.088, 0.062, glow)
  }
  const rug = print(
    768,
    768,
    (c, w, h) => {
      c.fillStyle = '#183943'
      c.fillRect(0, 0, w, h)
      c.save()
      c.beginPath()
      c.rect(20, 20, 728, 728)
      c.clip()
      for (let j = 0; j < 39; j++) {
        c.beginPath()
        for (let x = 0; x <= w; x += 5) {
          const z = j * 26 - 70 + 65 * sin(x * 0.007 + j * 0.09) + 28 * cos(x * 0.015 - j * 0.09)
          c.lineTo(x, z)
        }
        c.lineWidth = j % 9 === 0 ? 3 : 12
        c.strokeStyle = j % 9 === 0 ? '#e8bd74' : ['#234a56', '#315b5d', '#3b666a'][j % 3]
        c.stroke()
      }
      c.restore()
      c.strokeStyle = '#deb778'
      c.lineWidth = 3
      c.strokeRect(13, 13, w - 26, h - 26)
      pool(c, 439, 326, 408, 344, '#fae4bf40')
    },
    32,
  )
  panel(rug, 13.784, 0.014, -58.012, 3.183, 3.313, 0, 0xffffff, -PI / 2)
  // Three independently selectable cushions. Leave a route behind the
  // table, and a clear path at the foot of the sofa to the opening.
  const sx = 15.105,
    sz = -58.05
  ao(sx, sz, 1.85, 3.95, 0.019)
  block(sx, sz, 0.985, 2.875)
  wood(sx, 0.127, sz, 0.842, 0.186, 2.773, walnut)
  soft(sx, 0.279, sz, 0.968, 0.246, 2.858, 0.087, 0xd8b48d)
  soft(sx + 0.39, 0.65, sz, 0.198, 0.732, 2.847, 0.077, cream, 0, -0.105)
  for (let i = -1; i <= 1; i++) {
    const z = sz + i * 0.851
    seats.push({ x: sx - 0.139, z, yaw: -PI / 2, cushion: 0.542 })
    soft(sx - 0.076, 0.45, z, 0.81, 0.195, 0.846, 0.083, linen)
    soft(sx + 0.228, 0.745, z, 0.212, 0.541, 0.84, 0.095, cream, 0, -0.193)
    if (i) {
      soft(sx, 0.514, sz + i * 1.361, 0.978, 0.497, 0.177, 0.076, cream)
      soft(sx + 0.047, 0.732, z + i * 0.113, 0.228, 0.447, 0.457, 0.089, teal, i * 0.103, -0.32, i * 0.126)
      soft(
        sx - 0.113,
        0.682,
        z + i * 0.239,
        0.159,
        0.306,
        0.342,
        0.082,
        i > 0 ? 0xc17854 : 0xdba860,
        i * 0.215,
        -0.323,
        i * 0.092,
      )
    }
  }
  const tx = 13.509
  ao(tx, sz, 1.755, 2.318, 0.02)
  block(tx, sz, 0.919, 1.311)
  soft(tx, 0.205, sz, 0.591, 0.351, 0.993, 0.125, walnut)
  soft(tx, 0.356, sz, 0.908, 0.032, 1.297, 0.015, brass)
  soft(tx, 0.398, sz, 0.92, 0.06, 1.309, 0.027, cream)
  for (let i = 0; i < 3; i++)
    box(tx, 0.444 + i * 0.038, sz + 0.296, 0.272, 0.037, 0.324, [teal, walnut, blue][i], false, 0.14 * i)
  sprigs(tx, 0.428, sz - 0.278, 0.72)
  cup(tx + 0.207, 0.428, sz - 0.096)
  // Stone-topped minibar, lit display niche and dining alcove.
  wood(12.193, 0.441, -53.234, 0.546, 0.882, 1.751, 0xbd9165, true)
  box(11.937, 0.902, -53.234, 1.151, 0.068, 1.808, cream)
  wood(12.445, 1.645, -53.234, 0.092, 1.431, 1.745, walnut)
  for (const z of [-54.092, -52.373]) wood(11.946, 1.642, z, 1.073, 1.471, 0.061, walnut)
  for (const y of [1.467, 2.253]) {
    wood(12.286, y, -53.23, 0.417, 0.066, 1.697, 0xa3734d)
    box(12.146, y - 0.043, -53.23, 0.043, 0.017, 1.678, glow)
  }
  for (const z of [-53.81, -53.63, -53.45, -53.27]) {
    cylinder(12.206, 1.663, z, 0.058, 0.315, teal, 0.036)
    cylinder(12.206, 1.667, z, 0.053, 0.107, cream)
    cylinder(12.206, 1.843, z, 0.036, 0.045, brass)
  }
  for (const z of [-53.041, -52.806]) cup(11.754, 0.936, z)
  sprigs(11.829, 0.936, -53.679, 0.81)
  panel(sceneArt, 14.184, 1.525, -52.293, 2.165, 1.08, PI)
  cylinder(dx, 0.031, dz, 0.341, 0.049, trim)
  cylinder(dx, 0.393, dz, 0.146, 0.68, brass, 0.065)
  cylinder(dx, 0.711, dz, 0.659, 0.037, brass, 0.659, 40)
  cylinder(dx, 0.753, dz, 0.666, 0.057, cream, 0.666, 40)
  block(dx, dz, 1.228, 1.205)
  ao(dx, dz, 2.118, 2.184)
  sprigs(dx, 0.783, dz, 0.81)
  for (const s of [-1, 1]) {
    const z = dz + s * 1.01
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        line([dx + i * 0.252, 0, z + j * 0.225], [dx + i * 0.212, 0.45, z + j * 0.188], 0.023, trim)
    soft(dx, 0.446, z, 0.582, 0.145, 0.556, 0.06, teal)
    soft(dx, 0.698, z + s * 0.233, 0.623, 0.52, 0.153, 0.067, blue, 0, 0, s * 0.149)
    block(dx, z, 0.581, 0.566)
    seats.push({ x: dx, z: z - s * 0.033, cushion: 0.52, yaw: s < 0 ? 0 : PI })
    cylinder(dx, 0.789, dz + s * 0.395, 0.162, 0.013, teal)
    cylinder(dx, 0.8, dz + s * 0.395, 0.142, 0.013, linen)
    cup(dx + s * 0.288, 0.783, dz + s * 0.31)
  }
  // Full-height glazing, fixed outer lights and open centres for sliders.
  const frame = 0x99816b
  for (const x of [9.499, 13.901]) {
    for (const s of [-1, 1]) {
      box(x + s * 1.5, 1.143, -60.551, 1.311, 2.282, 0.017, 0x8bc6dd, false, 0, 0, 0, glass)
      block(x + s * 1.5, -60.551, 1.311, 0.064)
      for (const u of [0.842, 2.161]) box(x + s * u, 1.14, -60.55, 0.054, 2.28, 0.102, frame)
    }
    for (const y of [0.033, 2.239]) box(x, y, -60.55, 4.39, 0.059, 0.109, frame)
  }
  box(11.703, 2.421, -60.435, 8.829, 0.309, 0.366, cream)
  box(16.066, 2.421, -56.351, 0.378, 0.309, 8.34, cream)
  for (let i = 0; i < 6; i++) {
    const z = -60.55 + (i + 0.5) * 1.384
    box(16.1, 1.146, z, 0.017, 2.286, 1.382, 0x97c8de, false, 0, 0, 0, glass)
    box(16.1, 1.146, z + 0.692, 0.095, 2.286, 0.051, frame)
  }
  block(16.1, -56.39, 0.079, 8.32)
  for (const y of [0.033, 2.239]) box(16.1, y, -56.39, 0.092, 0.059, 8.327, frame)
  ocean.room.push(flush())

  // One continuous deck around the corner. No privacy wall at the turn.
  box(12.846, -0.017, -62.74, 11.089, 0.026, 4.38, trim)
  box(17.256, -0.017, -56.061, 2.292, 0.026, 8.978, trim)
  for (let j = 0; j < 30; j++) wood(12.846, 0, -60.623 - j * 0.146, 11.092, 0.031, 0.143, 0xcca17b)
  for (let j = 0; j < 62; j++) wood(17.256, 0, -60.477 + j * 0.1448, 2.292, 0.031, 0.142, 0xcca17b)
  for (const [x, z, len, side] of [
    [12.844, -64.882, 11.085, 0],
    [18.385, -58.24, 13.279, 1],
  ]) {
    const count = Math.round(len / 1.121)
    for (let j = 0; j <= count; j++) {
      const at = (j / count - 0.5) * len,
        mid = at + len / count / 2
      box(side ? x : x + at, 0.556, side ? z + at : z, 0.042, 1.104, 0.047, frame)
      if (j < count)
        box(
          side ? x : x + mid,
          0.541,
          side ? z + mid : z,
          len / count - 0.039,
          0.993,
          0.017,
          0x98c9dd,
          false,
          (side * PI) / 2,
          0,
          0,
          glass,
        )
    }
    for (const y of [0.059, 1.087]) box(x, y, z, len, 0.062, 0.067, y < 1 ? trim : frame, false, (side * PI) / 2)
  }
  for (const x of [8.326, 10.103, 13.077, 14.53]) {
    const lounge = x < 11,
      z = lounge ? -62.252 : -61.889
    const len = lounge ? 1.806 : 0.684
    block(x, z, 0.739, len)
    ao(x, z, 1.25, len + 0.846, 0.023)
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) cylinder(x + s * 0.277, 0.186, z + t * (len * 0.5 - 0.119), 0.031, 0.331, trim)
      wood(x + s * 0.324, 0.581, z + len * 0.5 - 0.344, 0.071, 0.062, 0.569, walnut)
      line([x + s * 0.324, 0.348, z + len * 0.5 - 0.591], [x + s * 0.324, 0.578, z + len * 0.5 - 0.591], 0.024, brass)
    }
    wood(x, 0.333, z, 0.762, 0.087, len, walnut)
    soft(x, 0.43, z, 0.672, 0.124, len - 0.063, 0.057, linen)
    const rear = z + len * 0.5 - 0.139
    soft(x, 0.715, rear, 0.734, 0.603, 0.145, 0.057, cream, 0, 0, 0.229)
    soft(x, 0.632, rear - 0.132, 0.397, 0.29, 0.134, 0.048, teal, 0, 0, 0.314)
    seats.push({ x, z: lounge ? z - 0.58 : z - 0.019, yaw: PI, cushion: 0.496 })
  }
  table(13.803, -62.193)
  cup(13.773, 0.623, -62.226)
  for (const [x, z] of [
    [17.842, -64.299],
    [17.763, -52.739],
    [7.907, -64.236],
  ]) {
    cylinder(x, 0.31, z, 0.267, 0.602, cream, 0.358)
    cylinder(x, 0.599, z, 0.36, 0.04, brass)
    cylinder(x, 0.624, z, 0.348, 0.015, trim)
    block(x, z, 0.671, 0.671)
    for (let j = 0; j < 17; j++) {
      const a = j * 2.4,
        r = j * 0.024
      egg(
        x + r * sin(a),
        1.141 - r,
        z + r * cos(a),
        0.105,
        0.526,
        0.042,
        j % 2 ? 0x518566 : 0x386747,
        a,
        0,
        0.25 + 2 * r,
      )
    }
  }
  controls.deck.push(flush())
}
