import * as T from 'three'
import { harborfront } from './harborfront.js'

export function makeSkyline() {
  const group = new T.Group()
  group.name = 'Harborland'
  const tau = 2 * Math.PI,
    up = new T.Vector3(0, 1, 0)
  let seed = 9339
  const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const cube = new T.BoxGeometry().toNonIndexed()
  const tube = new T.CylinderGeometry(1, 1, 1, 5, 1, true).toNonIndexed()
  const round = new T.CylinderGeometry(1, 1, 1, 24).toNonIndexed()
  let positions = [],
    colors = []
  const v = new T.Vector3(),
    n = new T.Vector3(),
    l = new T.Vector3(-0.52, 1, -0.7).normalize()
  function piece(g, col, x, y, z, w, h, d, q) {
    const pos = g.attributes.position,
      norm = g.attributes.normal,
      c = new T.Color(col)
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      v.set(v.x * w, v.y * h, v.z * d)
      n.fromBufferAttribute(norm, i)
      if (q) {
        v.applyQuaternion(q)
        n.applyQuaternion(q)
      }
      positions.push(v.x + x, v.y + y, v.z + z)
      const f = 0.67 + 0.22 * n.y + Math.max(n.dot(l), 0) * 0.41 - 0.135 * n.x
      colors.push(c.r * f, c.g * f, c.b * f * (1.05 - 0.088 * n.y))
    }
  }
  function box(c, x, y, z, w, h, d, a = 0) {
    piece(cube, c, x, y, z, w, h, d, a ? new T.Quaternion().setFromAxisAngle(up, a) : null)
  }
  function bar(c, p1, p2, r) {
    const a = new T.Vector3(...p1),
      b = new T.Vector3(...p2),
      d = b.clone().sub(a)
    a.lerp(b, 0.5)
    piece(tube, c, a.x, a.y, a.z, r, d.length(), r, new T.Quaternion().setFromUnitVectors(up, d.normalize()))
  }
  function finish(name) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    positions = []
    colors = []
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true }))
    m.name = name
    return m
  }
  const red = 0xe72c2e,
    rust = 0xb42025,
    cream = 0xffeac3,
    gold = 0xeaa348
  const wheel = new T.Group()
  wheel.position.set(118, 16.8, -181.3)
  wheel.rotation.y = -0.24
  group.add(wheel)
  const radius = 10.55,
    count = 32
  function axis(c, x, y, z, rad, len) {
    piece(round, c, x, y, z, rad, len, rad, new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2))
  }
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      bar(red, [0, 0, 1.19 * s], [j * 5.65, -15.4, s * 2.46], 0.39)
      box(rust, j * 5.65, -15.29, s * 2.46, 1.47, 0.63, 1.31)
    }
    bar(red, [-4.83, -12.9, 2.26 * s], [4.83, -12.9, 2.26 * s], 0.211)
    axis(rust, 0, 0, 1.21 * s, 1.09, 0.45)
    axis(red, 0, 0, 1.48 * s, 0.759, 0.19)
    axis(cream, 0, 0, 1.64 * s, 0.31, 0.18)
  }
  box(0x4e4746, 0, -15.06, 0, 14.9, 0.77, 7.22)
  box(0xf2e4ce, 0, -13.36, 0, 14.6, 2.7, 6.97)
  for (let i = 0; i < 18; i++) box(i % 2 ? 0xcabca6 : 0xe3d9c4, 0, -15.32 + i * 0.19, 8.32 - i * 0.27, 4.8, 0.24, 0.33)
  box(0x6f9eaf, 0, -12.68, 0, 14.65, 1.12, 7.01)
  box(red, 0, -11.976, 0, 15.04, 0.34, 7.35)
  wheel.add(finish('Scarlet wheel • piers'))
  const polar = (t, rad, z) => [Math.cos(t) * rad, Math.sin(t) * rad, z]
  for (let i = 0; i < count; i++) {
    const t = (i * tau) / count,
      next = ((i + 1) * tau) / count
    for (const s of [-1, 1]) {
      const z = 0.79 * s
      bar(gold, [0, 0, 0.51 * s], polar(t, radius, z), 0.052)
      for (const rad of [radius, 8.42, 5.41]) {
        bar(rad === radius ? red : cream, polar(t, rad, z), polar(next, rad, z), 0.058)
      }
      bar(gold, polar(t, 8.42, z), polar(next, radius, z), 0.032)
    }
    bar(red, polar(t, radius, -0.962), polar(t, radius, 0.962), 0.068)
  }
  const rim = finish('Rotating wheel')
  wheel.add(rim)
  // Place the bulbs on the outer faces of the revolving steelwork.
  const bulb = new T.OctahedronGeometry(1)
  for (let i = 0; i < count; i++) {
    const angle = (tau * i) / count
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const p = polar(angle + (k * tau) / (4 * count), radius, s * 0.91)
        piece(bulb, k === 0 ? cream : 0xff675a, ...p, 0.101, 0.101, 0.101)
      }
      for (let k = 0; k < 8; k++) {
        const p = polar(angle, 1.7 + k * 0.985, s * (0.61 + k * 0.033))
        piece(bulb, i % 2 ? 0xffad51 : cream, ...p, 0.078, 0.078, 0.078)
      }
    }
  }
  bulb.dispose()
  const bulbs = finish('Harborland · wheel lights')
  bulbs.material.userData.luminous = true
  rim.add(bulbs)
  box(0xc92229, 0, -0.239, 0, 1.059, 0.68, 1.097)
  box(0x163045, 0, -0.15, 0, 1.077, 0.48, 1.129)
  box(0xf83838, 0, 0.145, 0, 1.107, 0.15, 1.154)
  box(red, 0, -0.519, 0, 0.868, 0.298, 0.918)
  box(red, 0, -0.161, 0, 0.073, 0.489, 1.143)
  bar(red, [0, 0.21, 0], [0, 0.52, 0], 0.075)
  const gondola = finish('Cabin')
  const baskets = new T.InstancedMesh(gondola.geometry, gondola.material, count)
  baskets.name = 'Suspended gondolas'
  baskets.instanceMatrix.setUsage(T.DynamicDrawUsage)
  wheel.add(baskets)
  const matrix = new T.Matrix4()
  function update(seconds, daylight, hour) {
    lightQuay(daylight, hour)
    bulbs.visible = daylight < 0.68
    if (bulbs.visible) bulbs.material.color.setScalar(0.7 + 2.4 * (1 - T.MathUtils.smoothstep(daylight, 0.07, 0.68)))
    const angle = (seconds * tau) / 720
    rim.rotation.z = angle
    for (let i = 0; i < count; i++) {
      const t = (i * tau) / count + angle
      baskets.setMatrixAt(i, matrix.makeTranslation(radius * Math.cos(t), radius * Math.sin(t) - 0.5, 0))
    }
    baskets.instanceMatrix.needsUpdate = true
  }
  const lightQuay = harborfront({ group, box, bar, piece, finish, tube, round, cube })
  update(0, 1)
  // Receding shore, apartment blocks, and the striped tower behind the wheel
  const ivory = 0xe1ded6,
    glass = 0x314456,
    stone = 0xadb7c0
  box(0x929899, 174, -0.69, -236, 211, 4.24, 155)
  box(0xebe7da, 174, 1.47, -158.18, 211, 0.34, 1.2)
  box(0x899495, 264, -0.81, -64.2, 100, 4.52, 197)
  box(0xeae6dc, 214, 1.37, -64, 1.55, 0.54, 196)
  const X = 158.8,
    Z = -242
  box(glass, X, 32.8, Z, 15.42, 64.7, 22.18)
  for (let i = 0; i < 32; i++) {
    const y = 2 + i * 2.018
    box(i % 4 === 0 ? ivory : 0xc3ced4, X, y, Z, 18.4, 0.354, 24.18)
    box(0x6f8998, X, y + 0.43, Z, 18.21, 0.53, 24.01)
    box(0xc1cbd5, X, y + 0.764, Z, 18.24, 0.12, 24.08)
    box(0x1d2c3d, X, y - 0.23, Z, 17.76, 0.153, 23.49)
  }
  for (let i = 0; i <= 11; i++) {
    box(stone, X - 8.9, 32.83, Z - 10.64 + i * 1.94, 0.31, 62.32, 0.257)
    box(0x98afb7, X - 7.3 + i * 1.33, 32.87, Z + 11.22, 0.189, 62.1, 0.164)
  }
  box(ivory, X, 66.44, Z, 18.25, 0.431, 23.4)
  box(0x53616b, X, 67.61, Z, 12.77, 2.07, 15.36)
  box(0xbec7d0, X, 68.79, Z, 14.37, 0.24, 17.95)
  box(ivory, X + 5, 67.9, Z - 4, 6.16, 3.62, 8.7)

  const paints = [0xf1e8d9, 0xabb4c4, 0xcdd5d6, 0xe1c6b2, 0x869dad, 0x9d8b85]
  function building(x, z, w, d, h) {
    const c = paints[Math.floor(r() * paints.length)]
    box(c, x, h * 0.5 + 0.6, z, w, h, d)
    const wnd = r() > 0.36 ? 0x415564 : 0x657c8c
    const b = 1.6 + r() * 0.9
    for (let y = 3; y < h - 0.4; y += b) {
      box(wnd, x, y, z, w + 0.07, b * 0.46, d + 0.082)
    }
    for (let i = 0; i < 5; i++) {
      box(c, x - w * 0.5 - 0.05, h * 0.5 + 0.6, z + d * (i / 4 - 0.5), 0.25, h, d * 0.053)
      box(c, x + w * (i / 4 - 0.5), h * 0.5 + 0.6, z + d * 0.5 + 0.05, w * 0.046, h, 0.25)
    }
    box(0xc5cccc, x, h + 0.76, z, w + 0.79, 0.457, d + 0.741)
    box(stone, x, h + 1.83, z, w * 0.49, 2.13, d * 0.4)
    if (r() > 0.66) bar(glass, [x, h, z], [x, h + 5.56, z], 0.116)
  }
  for (let i = 0; i < 10; i++) {
    building(178 + 12 * i, -235 - r() * 27, 9 + r() * 3, 15, 12 + r() * 22)
    building(161 + 11.52 * i, -176 - r() * 8, 10.3, 11, 5 + r() * 16)
  }
  for (let i = 0; i < 15; i++) {
    building(242 + r() * 11, -160 + 12.13 * i, 12.2, 10.18, 7 + r() * 26)
    building(222.7, -157 + 12.31 * i, 10.2, 9.92, 5 + r() * 10)
  }

  group.add(finish('Harborland shore'))
  cube.dispose()
  tube.dispose()
  round.dispose()
  return { group, update }
}
