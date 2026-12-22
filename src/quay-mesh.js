import * as T from 'three'
import { canvas, texture } from './surfaces.js'

const up = new T.Vector3(0, 1, 0),
  vector = (xyz) => new T.Vector3(...xyz)
const cube = new T.BoxGeometry().toNonIndexed()
const tubing = new Map(),
  colors = new Map()
const steel = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })

// Batch construction geometry in each vessel's frame. A separate page
// keeps glowing windows out of the daytime hull and superstructure.
export function yard(parent) {
  const surface = { points: [], rgb: [] },
    lamps = { points: [], rgb: [] },
    cabins = { points: [], rgb: [] }
  const page = (lit) => (lit === 'window' ? cabins : lit ? lamps : surface)
  const warm = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const interior = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const sunset = new T.Color(0xffe5c4).multiplyScalar(0.76),
    daylight = new T.Color(0x274d66)
  const cursor = new T.Vector3()
  function finish(c, count, lit) {
    if (!colors.has(c)) colors.set(c, new T.Color(c))
    const a = colors.get(c),
      rgb = page(lit).rgb
    for (let i = 0; i < count; i++) rgb.push(a.r, a.g, a.b)
  }
  function quad(a, b, c, d, col, lit = false) {
    const target = page(lit)
    target.points.push(...a, ...b, ...c, ...c, ...d, ...a)
    finish(col, 6, lit)
  }
  function solid(g, x, y, z, w, h, d, col, q, lit) {
    const attr = g.attributes.position,
      p = (lit ? lamps : surface).points
    for (let i = 0; i < attr.count; i++) {
      cursor.set(attr.getX(i) * w, attr.getY(i) * h, attr.getZ(i) * d)
      if (q) cursor.applyQuaternion(q)
      p.push(cursor.x + x, cursor.y + y, cursor.z + z)
    }
    finish(col, attr.count, lit)
  }
  function box(x, y, z, w, h, d, col, yaw = 0, lit = false, tilt = 0, roll = 0) {
    solid(
      cube,
      x,
      y,
      z,
      w,
      h,
      d,
      col,
      yaw || tilt || roll ? new T.Quaternion().setFromEuler(new T.Euler(tilt, yaw, roll, 'YXZ')) : null,
      lit,
    )
  }
  function rod(a, b, r, col, n = 6, lit = false, cap = false) {
    const key = n + (cap ? 100 : 0)
    if (!tubing.has(key)) tubing.set(key, new T.CylinderGeometry(1, 1, 1, n, 1, !cap).toNonIndexed())
    const dir = vector(b).sub(vector(a)),
      mid = vector(b).lerp(vector(a), 0.5)
    solid(
      tubing.get(key),
      mid.x,
      mid.y,
      mid.z,
      r,
      dir.length(),
      r,
      col,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
      lit,
    )
  }
  function post(x, y, z, h, r, col, n = 10, lit = false) {
    rod([x, y, z], [x, y + h, z], r, col, n, lit, true)
  }
  function rail(a, b, height = 0.94, r = 0.026, col = 0xf8fbff, spacing = 1.55) {
    const l = vector(a),
      d = vector(b)
    const n = Math.ceil(l.distanceTo(d) / spacing)
    for (let i = 0; i <= n; i++) {
      const p = l.clone().lerp(d, i / n)
      box(p.x, p.y + height / 2, p.z, 2 * r, height, 2 * r, col)
    }
    for (const u of [0.38, 0.67, 1])
      rod([a[0], a[1] + u * height, a[2]], [b[0], b[1] + u * height, b[2]], u === 1 ? r * 1.18 : r * 0.57, col, 4)
  }
  function label(text, x, y, z, w, h, yaw, color = '#163045', bg, flat = false) {
    const ctx = canvas(512, 128)
    if (bg) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, 512, 128)
    }
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 94px "Yu Gothic",Arial,sans-serif'
    ctx.fillText(text, 256, 68, 491)
    const pane = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshLambertMaterial({ map: texture(ctx.canvas), alphaTest: 0.25 }),
    )
    pane.position.set(x, y, z)
    pane.rotation.set(flat ? -Math.PI / 2 : 0, yaw, 0, 'YXZ')
    parent.add(pane)
  }
  function flush() {
    for (const p of [surface, lamps, cabins]) {
      if (!p.points.length) continue
      const mesh = new T.BufferGeometry()
      mesh.setAttribute('position', new T.Float32BufferAttribute(p.points, 3))
      mesh.setAttribute('color', new T.Float32BufferAttribute(p.rgb, 3))
      if (p === surface) mesh.computeVertexNormals()
      const o = new T.Mesh(mesh, p === surface ? steel : p === cabins ? interior : warm)
      o.receiveShadow = p === surface
      parent.add(o)
      p.points.length = p.rgb.length = 0
    }
    return (day) => {
      warm.color.setScalar(0.6 + 1.24 * (1 - day))
      interior.color.copy(sunset).lerp(daylight, T.MathUtils.smoothstep(day, 0.012, 0.48))
    }
  }
  return { box, post, rail, rod, quad, label, flush }
}
