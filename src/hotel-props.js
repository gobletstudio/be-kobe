import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { floors, lobbyAngle } from './hotel-plan.js'

const { PI, sin, cos } = Math
const { lerp } = T.MathUtils
const brass = 0xba935e,
  steel = 0x89999b,
  dark = 0x232b35,
  china = 0xf4eddd,
  ocean = 0x27565b
// Batch each rigid object separately. Cloning a place setting creates no new
// GPU buffers, and picking up a serving reuses the buffet's instanced recipe.
export function hotelProps(parent) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x37302c })
  let parts = []
  function piece(g, tint, x, y, z, tilt = 0) {
    const rgb = new T.Color(tint)
    const n = g.attributes.position.count,
      colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) rgb.toArray(colors, 3 * i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g.rotateZ(tilt).translate(x, y, z))
  }
  const box = (x, y, z, w, h, d, c) => piece(new T.BoxGeometry(w, h, d), c, x, y, z)
  const disk = (x, y, z, r, h, c, axis = 0) => piece(new T.CylinderGeometry(r, r, h, 18), c, x, y, z, axis)
  function merge(name) {
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    mesh.name = name
    parts = []
    return mesh
  }

  // Wheel rims, laundry compartment, folded towels and amenity bottles.
  box(0, 0.166, 0.82, 0.626, 0.073, 0.87, dark)
  for (const s of [-1, 1]) {
    for (const z of [0.49, 1.151]) {
      disk(s * 0.231, 0.071, z, 0.07, 0.046, dark, PI / 2)
      disk(s * 0.231, 0.071, z, 0.036, 0.052, steel, PI / 2)
      box(s * 0.231, 0.13, z, 0.026, 0.087, 0.027, steel)
    }
    box(s * 0.267, 0.56, 0.433, 0.032, 0.84, 0.034, brass)
    box(s * 0.267, 0.971, 0.372, 0.032, 0.035, 0.159, brass)
    box(s * 0.261, 0.461, 0.832, 0.024, 0.516, 0.73, ocean)
    for (let j = 0; j < 5; j++) box(s * 0.122, 0.249 + 0.102 * j, 0.682, 0.221, 0.096, 0.49, j % 2 ? china : 0xc2d2ce)
    for (let j = 0; j < 3; j++) {
      const z = 0.517 + j * 0.156
      disk(s * 0.139, 0.811, z, 0.054, 0.17, j % 2 ? 0x6c968c : 0xf4e5c1)
      disk(s * 0.139, 0.917, z, 0.031, 0.044, brass)
      disk(s * 0.139, 0.821, z, 0.055, 0.059, china)
    }
  }
  disk(0, 0.973, 0.307, 0.019, 0.56, dark, PI / 2)
  box(0, 0.72, 0.78, 0.576, 0.042, 0.736, ocean)
  box(0, 0.477, 1.112, 0.554, 0.581, 0.275, 0x806754)
  box(0, 0.772, 1.12, 0.58, 0.052, 0.301, brass)
  const cart = merge('Housekeeping • linen cart')
  box(0.366, 0.337, 0, 0.292, 0.542, 0.418, 0x235361)
  for (const s of [-1, 1]) {
    box(0.366, 0.342, 0.128 * s, 0.299, 0.549, 0.027, brass)
    box(0.365, 0.687, 0.07 * s, 0.02, 0.167, 0.017, steel)
    for (const x of [0.263, 0.476]) disk(x, 0.046, 0.137 * s, 0.044, 0.027, dark, PI / 2)
  }
  box(0.365, 0.784, 0, 0.044, 0.033, 0.172, dark)
  const suitcase = merge('Shuttle • overnight case')
  for (const o of [cart, suitcase]) {
    o.visible = false
    parent.add(o)
  }

  disk(0, 0.011, 0, 0.109, 0.021, china)
  disk(0, 0.019, 0, 0.129, 0.009, brass)
  disk(0, 0.026, 0, 0.132, 0.009, china)
  piece(new T.TorusGeometry(0.12, 0.003, 6, 28).rotateX(PI / 2), ocean, 0, 0.032, 0)
  const plate = merge('Minato • bone china')
  for (const i of [-1, 1]) {
    disk(0.01 * i, 0.007, 0.024 * i, 0.018, 0.015, i === 1 ? 0x5a8732 : 0xbb5133)
    box(0.019 * i, 0.006, -0.031 * i, 0.034, 0.012, 0.028, 0xd19a43)
  }
  const side = merge('Salad')
  box(0, 0.011, 0, 0.158, 0.02, 0.098, 0xdcece3)
  for (const x of [-0.054, -0.046]) box(x, 0.022, 0, 0.004, 0.003, 0.099, ocean)
  const cloth = merge('Service • cloth')
  function makePlate() {
    const group = new T.Group()
    group.visible = false
    group.add(plate.clone())
    for (const x of [-0.055, 0.055]) {
      const serving = new T.Group()
      serving.position.set(x, 0.031, 0)
      serving.add(side.clone())
      group.add(serving)
    }
    parent.add(group)
    return group
  }
  function fill(a, food) {
    const serving = a.plate.children[1]
    serving.clear()
    serving.add(food)
    a.plate.visible = true
    for (const part of a.plate.children) part.visible = true
  }
  function carry(plate, a, lower = 0) {
    const yaw = a.yaw - lobbyAngle
    const d = lerp(0.36, 0.495, lower)
    plate.position.set(a.u + sin(yaw) * d, a.floor + lerp(1.068 * a.height, 0.785, lower), a.v + cos(yaw) * d)
    plate.rotation.y = yaw
  }
  function table(a) {
    const { x, z, yaw } = a.cover
    a.plate.position.set(x + sin(yaw) * 0.495, floors[0] + 0.785, z)
    a.plate.rotation.y = yaw
  }
  function towel() {
    const wipe = cloth.clone()
    wipe.visible = false
    parent.add(wipe)
    return wipe
  }
  return { makePlate, fill, carry, table, cart, suitcase, towel }
}
