import { lobbyAngle, hotelPoint } from './hotel-plan.js'
import { world, bearing } from './promenade.js'
import { buildFacade } from './balconies.js'
import * as T from 'three'

export function makeHotel() {
  const out = new T.Group()
  out.name = 'Oriental Hotel and Naka Pier'
  out.position.copy(world(new T.Vector3().copy(hotelPoint(0, 0, 0))))
  out.rotation.y = bearing + lobbyAngle
  const facade = buildFacade(out)
  const points = [],
    colors = [],
    cache = new Map()
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const plus = (v, dx, dy, dz) => V(v.x + dx, v.y + dy, v.z + dz)
  const mix = (a, b, u) => a.clone().lerp(b, u)
  const height = (v, y) => V(v.x, y, v.z)
  const color = (c) => {
    if (typeof c !== 'number') return c
    if (!cache.has(c)) cache.set(c, new T.Color(c))
    return cache.get(c)
  }
  const tint = (c, k) => color(c).clone().multiplyScalar(k)
  const lamps = [],
    emission = [],
    labelMaterials = []
  function radiance(a, b, c, d, low, high = low) {
    const lo = color(low),
      hi = color(high)
    for (const [v, rgb] of [
      [a, lo],
      [b, lo],
      [c, hi],
      [a, lo],
      [c, hi],
      [d, hi],
    ]) {
      lamps.push(v.x, v.y, v.z)
      emission.push(rgb.r, rgb.g, rgb.b)
    }
  }
  function halo(p, r, hue, strength = 1) {
    // Very small additive fans give lamp heads a luminous core and a
    // soft penumbra even when the camera is well across the harbour.
    const col = tint(hue, strength)
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI * 0.2,
        b = a + Math.PI * 0.2
      lamps.push(
        p.x,
        p.y,
        p.z,
        p.x + r * Math.cos(a),
        p.y + r * Math.sin(a),
        p.z,
        p.x + r * Math.cos(b),
        p.y + r * Math.sin(b),
        p.z,
      )
      emission.push(col.r, col.g, col.b, 0, 0, 0, 0, 0, 0)
    }
  }
  function pt(p, c) {
    points.push(p.x, p.y, p.z)
    const rgb = color(c)
    colors.push(rgb.r, rgb.g, rgb.b)
  }
  function tri(a, b, c, k, k2 = k, k3 = k) {
    pt(a, k)
    pt(b, k2)
    pt(c, k3)
  }
  function quad(a, b, c, d, l, h = l) {
    tri(a, b, c, l, l, h)
    tri(a, c, d, l, h, h)
  }
  function face(a, b, y0, y1, l, h = l) {
    quad(height(a, y0), height(b, y0), height(b, y1), height(a, y1), l, h)
  }
  function beam(a, b, r, col) {
    const dir = b.clone().sub(a).normalize()
    const v = dir
      .clone()
      .cross(Math.abs(dir.y) > 0.86 ? V(0, 0, 1) : V(0, 1, 0))
      .normalize()
      .multiplyScalar(r)
    const u = dir.clone().cross(v)
    const vs = [v, u, v.clone().negate(), u.clone().negate()]
    for (let j = 0; j < 4; j++) {
      const p = vs[j],
        q = vs[(j + 1) % 4]
      quad(a.clone().add(p), b.clone().add(p), b.clone().add(q), a.clone().add(q), tint(col, [1, 0.73, 0.49, 0.91][j]))
    }
  }
  function decal(a, b, c, d, str, w = 1024, h = 128) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.font = 'bold ' + h * 0.85 + 'px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffffff'
    ctx.fillText(str, w / 2, h * 0.53, w * 0.98)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const g = new T.BufferGeometry().setFromPoints([a, b, c, d])
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
    g.setIndex([0, 1, 2, 0, 2, 3])
    const m = new T.MeshBasicMaterial({
      color: 0x112632,
      map,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    })
    m.userData.luminous = true
    m.userData.accent = str.includes('KOBE MERIKEN')
    labelMaterials.push(m)
    out.add(new T.Mesh(g, m))
  }
  // Both gables and the entire arch share a centred extrusion.
  {
    const along = V(0, 0, 1),
      [a, b, c, d] = facade.roof
    const roof = (u, v) => {
      const p = mix(mix(a, b, u), mix(d, c, u), v)
      p.y += 0.29 + 4 * u * (1 - u) * 5.53
      return p
    }
    const sway = V(a.z - b.z, 0, b.x - a.x).normalize()
    const front = (u, h) => height(mix(a, b, u), a.y + h).addScaledVector(sway, 0.075)
    const N = 56
    for (let k = 0; k < N; k++) {
      const u = k / N,
        v = (k + 1) / N
      const p = roof(u, 0),
        q = roof(v, 0)
      const v1 = tint(0x9faec3, 0.91 + 0.12 * u + (k % 7 === 0 ? 0.03 : 0))
      const v2 = tint(0xcfd5df, 0.95 + 0.08 * u)
      quad(mix(a, b, u), mix(a, b, v), q, p, v2, v1)
      for (let n = 0; n < 6; n++) {
        const start = n / 6,
          end = (n + 1) / 6
        const shell = tint(0xa0aebf, 0.89 + 0.12 * Math.cos(u * Math.PI))
        quad(roof(u, start), roof(v, start), roof(v, end), roof(u, end), shell, tint(shell, 0.982))
      }
      beam(plus(p, 0, 0.01, 0), plus(q, 0, 0.01, 0), 0.069, 0xe3e6e7)
      if (k % 4 === 0) {
        for (let n = 0; n < 6; n++) beam(roof(u, n / 6), roof(u, (n + 1) / 6), 0.039, 0x939ea9)
      }
      quad(roof(v, 1), roof(u, 1), mix(d, c, u), mix(d, c, v), 0x92a6b2)
      quad(
        plus(p, 0, -0.065, 0).addScaledVector(sway, 0.02),
        plus(q, 0, -0.065, 0).addScaledVector(sway, 0.02),
        q,
        p,
        0x8b929e,
      )
      const arch = (s, h) => front(s, Math.max(0, h)).addScaledVector(sway, 0.044)
      radiance(
        arch(u, p.y - a.y - 0.151),
        arch(v, q.y - a.y - 0.151),
        arch(v, q.y - a.y),
        arch(u, p.y - a.y),
        0x7f7959,
        0xffe8bc,
      )
      if (k % 5 === 0) halo(arch(u, p.y - a.y - 0.076), 0.16, 0xffebb6, 1.4)
      if (k % 5 === 0)
        quad(front(u, 0), front(u + 0.0009, 0), front(u + 0.0009, q.y - a.y), front(u, p.y - a.y), 0xb8c0cd, 0x929eb2)
    }
    for (const u of [0, 1]) {
      const p = roof(u, 0),
        q = roof(u, 1)
      face(p, q, a.y, p.y, 0x8c969e, 0xe2e6ed)
      beam(p, q, 0.073, 0xe0e2e8)
      const sign = u === 1 ? 1 : -1
      const brow = mix(a, b, u).addScaledVector(along, 0.75 * sign)
      const back = mix(d, c, u).addScaledVector(along, 0.75 * sign)
      quad(p, q, height(back, p.y), height(brow, p.y), 0xe3e6e7)
      face(brow, back, a.y - 0.064, p.y, 0x8c969e, 0xe2e6ed)
      face(brow, p, a.y - 0.064, p.y, 0x8c969e, 0xe2e6ed)
      face(back, q, a.y - 0.064, p.y, 0x8c969e, 0xe2e6ed)
    }
    quad(front(0.11, 2.68), front(0.89, 2.68), front(0.89, 2.72), front(0.11, 2.72), 0x9fadb9)
    quad(front(0, -0.13), front(1, -0.13), front(1, 0), front(0, 0), 0x8d897e, 0xe1e0d8)
    const lip = (u, h) => front(u, h).addScaledVector(sway, 0.026)
    radiance(lip(0, -0.135), lip(1, -0.135), lip(1, -0.012), lip(0, -0.012), 0xfed69d, 0xffebbf)
    const logo = (u, h) => front(u, h).addScaledVector(sway, 0.15)
    decal(logo(0.335, 2.72), logo(0.665, 2.72), logo(0.665, 4.12), logo(0.335, 4.12), 'ORIENTAL HOTEL', 1024, 131)
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const model = new T.Mesh(geom, mat)
  model.name = 'Sail roof, balconies and cruise terminal'
  out.add(model)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(lamps, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(emission, 3))
  const lightMat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
  })
  lightMat.userData.luminous = true
  lightMat.forceSinglePass = true
  const lit = new T.Mesh(g, lightMat)
  lit.name = 'Oriental Hotel • guest rooms and lamps'
  lit.renderOrder = 1
  out.add(lit)
  const ink = color(0x112632),
    neon = color(0xfff5df)
  out.userData.update = (day, night, camera) => {
    const v = Math.max(night, 1 - T.MathUtils.smoothstep(day, 0.09, 0.62))
    facade.update(v, camera)
    lit.visible = v > 0.001
    lightMat.opacity = v * 0.86
    for (const m of labelMaterials) m.color.copy(ink).lerp(m.userData.accent ? color(0x27d5ff) : neon, v)
  }
  out.userData.update(1, 0)
  return out
}
