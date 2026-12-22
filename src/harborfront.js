import * as T from 'three'
import { canvas, texture, randomize } from './surfaces.js'

// Harborland is across the water, in world axes. Batch its static surfaces
// separately from the illuminated glass and signs so dusk needs no rebuild.
export function harborfront({ group, box, bar, piece, finish, tube, round, cube }) {
  const random = randomize(2505)
  const brick = 0xb35e47,
    cap = 0xefe1c8,
    iron = 0x294451,
    green = 0x186667,
    stone = 0xccc2ab,
    dark = 0x273340
  const lamps = []
  const pane = (...args) => lamps.push(args)
  const axisX = new T.Vector3(1, 0, 0)
  const tilt = (c, x, y, z, w, h, d, angle) =>
    piece(cube, c, x, y, z, w, h, d, new T.Quaternion().setFromAxisAngle(axisX, angle))
  const foliage = new T.IcosahedronGeometry(1, 0)
  function tree(x, z, h) {
    box(stone, x, 1.69, z, 3.45, 0.49, 3.45)
    box(0x5d803b, x, 1.99, z, 3.25, 0.34, 3.25)
    piece(tube, 0x69513c, x, 1.91 + h * 0.31, z, 0.174, h * 0.7, 0.174)
    const crown = h * 0.326
    for (let k = 0; k < 6; k++) {
      const a = k * 1.257
      const s = k === 5 ? 1.12 : 0.72 + 0.26 * random()
      piece(
        foliage,
        [0x386545, 0x4c803f, 0x577c3d, 0x365e36, 0x61883e, 0x759449][k],
        x + (k === 5 ? 0 : Math.sin(a) * crown * 0.64),
        1.98 + h * (k === 5 ? 0.81 : 0.59 + 0.08 * random()),
        z + (k === 5 ? 0 : Math.cos(a) * crown * 0.54),
        crown * s,
        crown * s * 1.07,
        crown * s,
      )
    }
  }
  // Each frontage has two levels, deep window reveals and a covered arcade.
  // Local u follows the storefront. Positive v projects towards the harbour.
  function arcade(x0, z0, side, bays, width, paint, awning, high) {
    function b(c, u, y, v, w, h, d, lit = false) {
      const add = lit ? pane : box
      if (side) add(c, x0 - v, y, z0 + u, d, h, w)
      else add(c, x0 + u, y, z0 + v, w, h, d)
    }
    const dx = width / bays
    b(0x6b4c39, 0, 1.61, 0.035, width, 0.34, 0.14)
    b(cap, 0, 4.77, 1.22, width, 0.27, 2.88)
    b(iron, 0, 4.589, 1.34, width, 0.132, 2.65)
    b(iron, 0, 5.84, 2.56, width, 0.116, 0.114)
    b(stone, 0, 5.27, 2.56, width, 0.068, 0.085)
    b(iron, 0, high - 0.07, 0.11, width, 0.33, 0.39)
    for (let j = 0; j < bays; j++) {
      const u = (j - (bays - 1) * 0.5) * dx
      for (let k = 0; k < 2; k++) {
        const y = k ? 6.57 : 3.14
        const w = dx - 0.48
        b(0x402f2d, u, y, 0.06, w + 0.14, k ? 2.28 : 2.78, 0.14)
        b(random() > 0.68 ? 0xffc875 : 0xffe4b3, u, y, 0.145, w, k ? 1.96 : 2.54, 0.048, true)
        b(iron, u, y + 0.45, 0.22, w, 0.111, 0.091)
        for (let n = -1; n <= 1; n++) b(k ? cap : iron, u + n * w * 0.264, y, 0.224, 0.077, k ? 2.02 : 2.61, 0.084)
        if (k) b(cap, u, 5.51, 0.187, w + 0.12, 0.111, 0.24)
      }
      b(0x987253, u, 4.13, 0.89, dx - 0.16, 0.136, 1.65)
      b(j % 3 === 1 ? 0xc2653c : awning, u, 3.96, 1.72, dx - 0.16, 0.39, 0.15)
      b(cap, u, 3.84, 1.803, dx - 0.16, 0.053, 0.029)
      for (let s = -1; s <= 1; s++) b(iron, u + (s * dx) / 3, 5.39, 2.55, 0.048, 0.95, 0.067)
      b(iron, u, 5.39, 2.55, 0.051, 0.95, 0.069)
      if (j % 2 === 0) {
        b(0x56382b, u, 5.07, 2.14, 1.68, 0.32, 0.43)
        b(0x4e8038, u, 5.32, 2.14, 1.76, 0.265, 0.56)
      }
    }
    for (let i = 0; i <= bays; i++) {
      const u = (i - bays * 0.5) * dx
      b(paint, u, (high + 1.45) / 2, 0.158, 0.391, high - 1.45, 0.32)
      b(iron, u, 3.06, 2.38, 0.19, 3.22, 0.19)
      b(cap, u, 1.72, 2.38, 0.38, 0.51, 0.38)
      b(iron, u, 5.38, 2.55, 0.093, 0.91, 0.091)
    }
  }
  // Brick warehouses with seam roofs, clerestories and a trussed end bay.
  const end = new T.BufferGeometry()
  end.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 0, 1, 0], 3))
  end.computeVertexNormals()
  for (let j = 0; j < 4; j++) {
    const x = 81.8 + (j % 2) * 1.53,
      z = -199.3 - j * 14.77
    const w = 14.68,
      h = [9.32, 8.62, 9.25, 8.7][j],
      peak = h + 2.42
    const length = 164 - x,
      mid = x + length / 2
    const paint = [brick, 0x925142, 0xcd7652, 0x944d3c][j]
    box(paint, mid, (h + 1.4) / 2, z, length, h - 1.4, w)
    piece(end, paint, x - 0.034, h - 0.21, z, 1, 2.68, w)
    for (const s of [-1, 1]) {
      tilt(j % 2 ? 0x394d5b : 0x455966, mid, h + 1.17, z + s * 3.72, length + 0.76, 0.28, 8.08, 0.317 * s)
      bar(cap, [x - 0.53, h - 0.12, z + s * 7.58], [x - 0.53, peak + 0.08, z], 0.147)
      for (let q = 0; q < 7; q++) tilt(0x7c98a0, x + 8 + q * 11, h + 1.395, z + s * 3.7, 5.4, 0.13, 2.75, 0.317 * s)
    }
    box(iron, mid, peak + 0.05, z, length + 0.76, 0.21, 0.42)
    arcade(x, z, true, 4, w, paint, j % 2 ? 0x243e54 : green, h)
    for (let k = -3; k <= 3; k++)
      box(cap, x - 0.16, h + 0.82 - 0.134 * Math.abs(k), z + k * 1.58, 0.12, 1.82 - 0.42 * Math.abs(k), 0.084)
    if (!j) arcade(mid, z + w / 2, false, 19, length, paint, green, h)
  }
  end.dispose()
  // Low wings and a varied back row close the receding edge of the pier.
  for (let i = 0; i < 4; i++) {
    const z = -258 - i * 14.45,
      h = 6.7 + (i % 3) * 1.6
    box(i % 2 ? 0xc39b7b : 0xc0c0ab, 105, h / 2 + 0.71, z, 43, h - 1.42, 13.92)
    box(0x6d7576, 105, h, z, 44, 0.5, 14.15)
    box(iron, 83.46, 3, z, 0.2, 2.44, 13.7)
    for (let k = 0; k < 5; k++) box(0x3d5a6e, 83.44, h - 1.33, z - 5.6 + k * 2.82, 0.22, 1.35, 1.99)
  }
  for (let i = 0; i < 8; i++) {
    const x = 137 + i * 18,
      h = 11 + random() * 14
    box(i % 3 ? 0xb5ac9f : 0x9ca8ae, x, h * 0.5, -282, 16.48, h, 24.45)
    for (let k = 4; k < h - 1; k += 2.76) box(0x445666, x, k, -282, 16.59, 1.37, 24.64)
    for (let k = -2; k <= 2; k++) box(0xcfc4b8, x - 8.29, h * 0.5, -282 + 5.5 * k, 0.31, h, 0.38)
    box(cap, x, h, -282, 16.8, 0.35, 24.68)
    box(0x889193, x - 1, h + 0.94, -282, 6, 1.66, 9.5)
  }
  // Stone seawall, timber perimeter walk, expansion joints and rubber
  // fenders. The two runs meet at the corner below the signal tower.
  for (const side of [true, false]) {
    const span = side ? 155 : 145
    function edge(c, u, y, v, w, h, d, lit = false) {
      const add = lit ? pane : box
      if (side) add(c, 68.5 + v, y, -158.5 - u, d, h, w)
      else add(c, 68.5 + u, y, -158.5 - v, w, h, d)
    }
    edge(0x455359, span / 2, -0.54, 0.01, span, 1.54, 0.27)
    edge(0x856f60, span / 2, 0.74, 0.02, span, 1.25, 0.29)
    edge(stone, span / 2, 1.42, -0.02, span, 0.32, 0.69)
    edge(0xb99671, span / 2, 1.455, 2.8, span, 0.075, 5.04)
    edge(0x6a685b, span / 2, 1.48, 5.38, span, 0.08, 0.19)
    for (const y of [1.97, 2.5]) edge(y === 2.5 ? iron : cap, span / 2, y, 0.5, span, 0.069, 0.067)
    for (let u = 0; u < span; u += 2.5) {
      edge(iron, u, 1.993, 0.5, 0.092, 1.025, 0.095)
      edge(0x846044, u, 1.498, 2.84, 0.059, 0.01, 4.77)
      if (u % 5 === 0) {
        edge(dark, u, 0.13, -0.27, 0.58, 2.16, 0.38)
        edge(0x3e4347, u, 0.18, -0.465, 0.26, 1.84, 0.036)
        edge(0x968675, u, 1.52, 0.21, 0.49, 0.46, 0.49)
        if (u % 15 === 0) {
          edge(iron, u, 3.38, 1.26, 0.119, 3.83, 0.112)
          edge(iron, u, 5.31, 1.26, 0.54, 0.135, 0.53)
          edge(0xffdaa1, u, 5.018, 1.26, 0.298, 0.447, 0.298, true)
          edge(iron, u, 4.76, 1.26, 0.44, 0.082, 0.44)
        }
      }
    }
  }
  box(0xb2a99d, 143, 1.437, -204, 137, 0.012, 79)
  box(0xc6ab8f, 112, 1.452, -177, 72, 0.028, 24)
  for (let i = 0; i < 13; i++) box(0xf4e2bf, 78 + i * 5.6, 1.47, -177, 0.12, 0.023, 24)
  for (let i = 0; i < 4; i++) box(0x897365, 112, 1.489, -166 - i * 7.3, 72, 0.012, 0.129)
  for (const x of [85, 96, 107, 129, 141, 153, 165, 177, 189, 201]) {
    tree(x, -168.2, 3.72 + random() * 1.64)
    if (x > 148) continue
    for (const s of [-1, 1]) box(iron, x + 3.68 + s, 1.74, -168, 0.16, 0.58, 0.52)
    box(0x865038, x + 3.68, 2.06, -168, 2.82, 0.138, 0.728)
    box(0x915e38, x + 3.68, 2.39, -168.34, 2.82, 0.32, 0.12)
  }
  for (let i = 0; i < 15; i++) tree(75.5, -181 - i * 8.42, 3.75 + random() * 2.55)
  for (let i = 0; i < 7; i++) {
    const x = [81, 89, 97, 105, 132, 141, 150][i]
    const z = -184 + (i % 2) * 2.6
    piece(round, cap, x, 2.86, z, 0.068, 2.95, 0.068)
    piece(round, iron, x, 2.44, z, 0.94, 0.121, 0.94)
    for (let k = 0; k < 4; k++)
      box(
        0x845339,
        x + 1.38 * Math.sin((k * Math.PI) / 2),
        1.88,
        z + 1.38 * Math.cos((k * Math.PI) / 2),
        0.61,
        0.84,
        0.56,
      )
    const parasol = new T.CylinderGeometry(0.18, 1, 0.36, 10).toNonIndexed()
    piece(parasol, i % 2 ? cap : green, x, 4.22, z, 2.29, 2.1, 2.29)
    parasol.dispose()
    piece(round, i % 2 ? green : cap, x, 3.8, z, 2.285, 0.135, 2.285)
  }
  // A riveted open tower gives the pier corner a silhouette from the hotel.
  const X = 77.3,
    Z = -170
  for (const s of [-1, 1])
    for (const u of [-1, 1]) {
      const at = (y) => [X + s * (2.35 - 0.084 * y), y, Z + u * (2.35 - 0.084 * y)]
      box(stone, X + 2.2 * s, 1.83, Z + 2.2 * u, 0.91, 0.78, 0.91)
      bar(cap, at(1.77), at(12), 0.164)
      for (const y of [2, 5.2, 8.4]) {
        const p = at(y + 3.2)
        bar(cap, at(y), [p[0], p[1], 2 * Z - p[2]], 0.064)
        bar(cap, at(y), [2 * X - p[0], p[1], p[2]], 0.064)
      }
    }
  for (const y of [5.2, 8.4, 10.46]) box(brick, X, y, Z, 5.31 - y * 0.156, 0.29, 5.31 - y * 0.156)
  box(cap, X, 12, Z, 3.39, 3.11, 3.39)
  const dial = canvas(256, 256)
  const clockMaterial = new T.MeshBasicMaterial({ map: texture(dial.canvas), transparent: true })
  clockMaterial.userData.luminous = true
  const clockFace = new T.PlaneGeometry(2.68, 2.68)
  for (let i = 0; i < 4; i++) {
    const face = new T.Mesh(clockFace, clockMaterial)
    face.rotation.y = (i * Math.PI) / 2
    face.position.set(X, 12, Z)
    face.translateZ(1.71)
    group.add(face)
  }
  dial.translate(128, 128)
  let lastMinute = -1
  function tellTime(minute) {
    if (minute === lastMinute) return
    lastMinute = minute
    const ink = '#163643'
    for (const [r, c] of [
      [126, ink],
      [113, '#cf9651'],
      [105, '#fff1ce'],
    ]) {
      dial.fillStyle = c
      dial.beginPath()
      dial.arc(0, 0, r, 0, 2 * Math.PI)
      dial.fill()
    }
    dial.fillStyle = ink
    dial.save()
    for (let i = 0; i < 12; i++) {
      dial.fillRect(-5, -99, 10, i % 3 ? 18 : 27)
      dial.rotate(Math.PI / 6)
    }
    dial.restore()
    for (const [period, w, h] of [
      [720, 15, 58],
      [60, 10, 79],
    ]) {
      dial.save()
      dial.rotate((minute * 2 * Math.PI) / period)
      dial.fillRect(-w / 2, -h, w, h + 10)
      dial.restore()
    }
    clockMaterial.map.needsUpdate = true
  }
  box(iron, X, 13.62, Z, 4.151, 0.226, 4.151)
  pane(0xffd087, X, 14.54, Z, 2.79, 1.73, 2.79)
  for (const s of [-1, 1]) for (const u of [-1, 1]) box(brick, X + 1.41 * s, 14.59, Z + 1.41 * u, 0.148, 1.86, 0.148)
  const roof = new T.ConeGeometry(2.92, 1.67, 4).toNonIndexed()
  piece(roof, 0xbd4736, X, 16.22, Z, 1, 1, 1, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 4))
  roof.dispose()
  bar(iron, [X, 16.71, Z], [X, 18.35, Z], 0.065)
  foliage.dispose()
  group.add(finish('Harborland · quay, signal tower and brick arcade'))

  for (const [c, ...dimensions] of lamps) {
    const tint = new T.Color(c)
    if (dimensions[3] > 1 || dimensions[5] > 1) tint.multiplyScalar(0.41 + 0.46 * random())
    box(tint, ...dimensions)
  }
  const glazing = finish('Harborland · lit windows')
  glazing.material.userData.luminous = true
  group.add(glazing)
  const logo = canvas(1536, 192)
  logo.fillStyle = '#143949'
  logo.fillRect(0, 0, 1536, 192)
  logo.fillStyle = '#ffe5b0'
  logo.font = 'bold 118px Georgia, serif'
  logo.textBaseline = 'middle'
  logo.textAlign = 'center'
  logo.fillText('KOBE   HARBORLAND', 768, 104, 1420)
  for (const y of [10, 179]) logo.fillRect(10, y, 1516, 4)
  const plate = new T.Mesh(
    new T.PlaneGeometry(12.64, 1.58).rotateY(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: texture(logo.canvas) }),
  )
  plate.position.set(81.16, 8.94, -199.3)
  plate.material.userData.luminous = true
  group.add(plate)

  const day = new T.Color(0.092, 0.234, 0.428),
    night = new T.Color(0.95, 0.77, 0.62)
  return (light = 1, hour = 12) => {
    tellTime(Math.floor(hour * 60))
    glazing.material.color.copy(night).lerp(day, T.MathUtils.smoothstep(light, 0.09, 0.85))
  }
}
