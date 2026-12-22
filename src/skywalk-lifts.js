import * as T from 'three'
import { addLiftHint } from './door-signs.js'
import { yard } from './quay-mesh.js'
import { canvas, texture } from './surfaces.js'

const white = 0xf4f5ee,
  silver = 0xbdc9ca,
  steel = 0x657681,
  blue = 0x244356,
  teal = 0x098f97,
  lamp = 0xffe2aa
const top = 4.78

// The jamb at each landing faces outwards. Inside the car the same signs
// face inwards, so the destination is always marked over the exit door.
function wayfinding() {
  const c = canvas(1024, 384)
  c.fillStyle = '#133749'
  c.fillRect(0, 0, 1024, 384)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const [i, text] of ['PLAZA  /  地上広場', 'SKYWALK  /  連絡通路'].entries()) {
    const y = i * 192
    c.fillStyle = '#097f87'
    c.fillRect(0, y, 226, 192)
    c.fillStyle = '#fff9ea'
    c.font = 'bold 117px Arial'
    c.fillText(i + 1 + 'F', 114, y + 102)
    c.font = 'bold 81px "Yu Gothic", "Microsoft YaHei", Arial, sans-serif'
    c.fillText(text, 624, y + 102, 742)
  }
  const map = texture(c.canvas)
  return new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x818181 })
}

// Batch the glass and the two face signs separately for the fixed shaft and
// for the moving car. None of the glass planes crosses an opening.
function glazing(group, glass, letters) {
  const panes = [],
    labels = [],
    uv = []
  function face(x, y, z, w, h, alongZ = false, floor) {
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const dx = a * w * 0.5
      const p = floor === undefined ? panes : labels
      p.push(x + (alongZ ? 0 : dx), y + b * h * 0.5, z + (alongZ ? dx : 0))
      if (p === labels) uv.push(0.5 + a * 0.499, 0.75 - floor * 0.5 + b * 0.246)
    }
  }
  function finish() {
    for (const p of [panes, labels]) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      if (p === labels) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.computeVertexNormals()
      group.add(new T.Mesh(g, p === labels ? letters : glass))
    }
  }
  return { face, finish }
}

function structure(glass, letters) {
  const shaft = new T.Group()
  const { box, flush } = yard(shaft)
  const { face, finish } = glazing(shaft, glass, letters)
  box(0, 7.96, 0, 3.64, 0.44, 3.64, white)
  box(0, 7.717, 0, 3.659, 0.075, 3.659, teal)
  box(0, 8.29, 0, 2.89, 0.23, 2.88, steel)
  for (const s of [-1, 1]) {
    const y = s === 1 ? top : 0
    // Split the spandrels and fixed glass around the two staggered entrances.
    const spare = s === 1 ? 0 : 2.54
    const high = s === 1 ? top - 0.18 : 7.67
    face(0, (high + spare) / 2, s * 1.595, 3.12, high - spare)
    for (const u of [-0.81, 0, 0.81]) box(u, (high + spare) / 2, s * 1.614, 0.056, high - spare, 0.067, silver)
    for (const h of [0.17, 2.58, 3.68, top - 0.18, 7.58]) {
      const depth = h === 0.17 || h === top - 0.18 ? 0.34 : 0.11
      box(s * 1.615, h, 0, 0.124, depth, 3.22, silver)
      if (h < y || h > y + 2.34) box(0, h, s * 1.615, 3.22, depth, 0.124, silver)
    }
    face(s * 1.595, 3.89, 0, 3.12, 7.53, true)
    for (const v of [-0.84, 0.84]) box(s * 1.614, 3.89, v, 0.074, 7.52, 0.059, silver)
    box(s * 1.51, 3.89, 0, 0.124, 7.78, 0.14, steel)
    box(s * 1.422, 3.89, 0, 0.054, 7.78, 0.072, silver)
    for (const k of [-1, 1]) {
      box(k * 1.62, 3.89, s * 1.62, 0.18, 7.78, 0.18, white)
      // A separate pocket behind each reveal conceals the sliding leaf.
      box(k * 1.114, y + 1.15, s * 1.628, 0.868, 2.3, 0.14, white)
      box(k * 1.093, y + 1.15, s * 1.419, 0.866, 2.3, 0.057, steel)
      box(k * 0.691, y + 1.15, s * 1.696, 0.062, 2.3, 0.061, blue)
      box(k * 1.107, y + 0.093, s * 1.704, 0.757, 0.183, 0.023, steel)
    }
    box(0, y + 2.464, s * 1.56, 3.11, 0.368, 0.31, white)
    box(0, y + 2.706, s * 1.846, 3.38, 0.144, 0.843, silver)
    box(0, y + 2.618, s * 1.985, 1.98, 0.026, 0.093, lamp, 0, true)
    face(0, y + 2.456, s * 1.722, s * 1.675, 0.314, false, s === 1 ? 1 : 0)
    box(0, y - 0.052, s * 1.571, 3.08, 0.133, 0.383, steel)
    for (const v of [1.47, 1.56, 1.65]) box(0, y + 0.016, s * v, 1.36, 0.005, 0.022, silver)
    box(s * 0.929, y + 1.135, s * 1.724, 0.179, 0.422, 0.046, blue)
    addLiftHint(shaft, s * 0.958, y + 1.504, s * 1.708, s === 1)
    for (let i = 0; i < 3; i++) box(s * 0.929, y + 1.25 - i * 0.024, s * 1.75, 0.098, 0.009, 0.008, steel)
    for (const k of [-1, 1])
      box(s * 0.929 + k * 0.021, y + 1.099, s * 1.751, 0.069, 0.021, 0.012, lamp, 0, true, 0, s * k * 0.75)
  }
  flush()
  finish()
  return shaft
}

function cabin(glass, letters) {
  const car = new T.Group()
  const { box, rod, flush } = yard(car)
  const { face, finish } = glazing(car, glass, letters)
  box(0, -0.073, 0, 2.73, 0.161, 2.73, blue)
  box(0, 0.006, 0, 2.6, 0.014, 2.6, 0xd0c7b4)
  box(0, 2.549, 0, 2.73, 0.166, 2.73, silver)
  box(0, 2.447, 0, 2.39, 0.042, 2.39, white)
  for (const s of [-1, 1]) {
    face(s * 1.312, 1.388, 0, 2.396, 2.062, true)
    box(s * 1.303, 0.192, 0, 0.111, 0.378, 2.59, blue)
    box(s * 1.289, 0.378, 0, 0.13, 0.05, 2.55, teal)
    box(s * 1.303, 2.347, 0, 0.111, 0.275, 2.59, blue)
    box(s * 0.918, 2.42, 0, 0.104, 0.02, 1.99, lamp, 0, true)
    for (const k of [-1, 1]) {
      box(s * 1.3, 1.227, k * 1.16, 0.106, 2.456, 0.094, silver)
      rod([s * 1.141, 0.914, k * 1.08], [s * 1.31, 0.914, k * 1.08], 0.025, steel)
      box(k * 0.952, 1.15, s * 1.161, 0.568, 2.3, 0.095, steel)
      box(k * 0.695, 1.15, s * 1.11, 0.072, 2.3, 0.041, silver)
      box(k * 1.017, 1.15, s * 1.345, 0.653, 2.3, 0.038, blue)
    }
    rod([s * 1.141, 0.914, -1.08], [s * 1.141, 0.914, 1.08], 0.034, silver, 10)
    box(0, 2.363, s * 1.21, 2.722, 0.166, 0.29, blue)
    face(0, 2.351, s * 1.058, -s * 0.737, 0.138, false, s === 1 ? 1 : 0)
    box(-s * 0.933, 1.183, s * 1.096, 0.207, 0.536, 0.049, blue)
    for (const k of [-1, 1]) {
      box(-s * 0.933, 1.191 + k * 0.092, s * 1.064, 0.118, 0.112, 0.02, k === s ? lamp : silver, 0, k === s)
    }
    box(0, 0.013, s * 1.263, 1.38, 0.012, 0.218, silver)
  }
  flush()
  finish()
  return car
}

function doorPanel() {
  const leaf = new T.Group()
  const { box, flush } = yard(leaf)
  // The painted band and kick plate end at the stiles. Overlays sharing
  // their depth caused bright dotted seams on both faces of every leaf.
  const width = 0.622
  box(0, 1.155, 0, width, 2.268, 0.065, 0x9baeb5)
  for (const s of [-1, 1]) {
    box(0, 0.124, s * 0.035, width, 0.145, 0.009, steel)
    box(0, 1.473, s * 0.035, 0.367, 0.908, 0.01, silver)
    box(0, 1.473, s * 0.042, 0.321, 0.859, 0.01, blue)
    box(0, 0.854, s * 0.036, width, 0.061, 0.009, teal)
    box(s * 0.321, 1.155, 0, 0.02, 2.268, 0.087, steel)
  }
  flush()
  return leaf
}

export function makeSkywalkLifts(parent, guard) {
  const glass = new T.MeshPhongMaterial({
    color: 0x8fc9d7,
    opacity: 0.16,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    shininess: 69,
  })
  const letters = wayfinding()
  const tower = structure(glass, letters),
    car = cabin(glass, letters),
    panel = doorPanel()
  function make(x, z, yaw) {
    guard(x, z, 3.44, 3.44)
    const shaft = tower.clone(),
      lift = car.clone(),
      doors = []
    shaft.position.set(x, 0, z)
    shaft.rotation.y = yaw
    parent.add(shaft)
    shaft.add(lift)
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        const outer = panel.clone(),
          inner = panel.clone()
        outer.position.set(0, s === 1 ? top : 0, s * 1.503)
        inner.position.z = s * 1.267
        shaft.add(outer)
        lift.add(inner)
        doors.push({ s, k, outer, inner })
      }
    function set(height, lower, upper) {
      lift.position.y = height
      for (const { s, k, outer, inner } of doors) {
        const opening = s === 1 ? upper : lower
        inner.position.x = outer.position.x = k * (0.331 + opening * 0.673)
      }
    }
    set(0, 0, 0)
    return { set }
  }
  return [make(113.8, 95, Math.PI / 2), make(149.5, 59, 0)]
}
