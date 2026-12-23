import { makeTelevision } from './tv.js'
import { makeRoomControls } from './room-life.js'
import { makeOceanSuite } from './ocean-suite.js'
import { installBath, reflectionLayer } from './bath.js'
import { hallLight, makeGuestFloor } from './guest-floor.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvas, texture, randomize } from './surfaces.js'

// 12F shares the lift axes with the lobby. The sliding doors and terrace
// are actual openings on the park side of the hotel, looking along +Z.
export function makeSuite() {
  const group = new T.Group(),
    blocks = [],
    seats = [],
    bins = new Map()
  group.name = '12F · Park View 1206 · Ocean Suite 1213'
  const { PI, cos, sin, exp, abs, min, max } = Math
  const rand = randomize(1206)
  const white = 0xfff6e5,
    brass = 0xd5a868,
    gold = 0xfde1a1,
    trim = 0x5e392a,
    navy = 0x173e4e,
    dark = 0x29201f
  const solid = new T.MeshBasicMaterial({ vertexColors: true })
  const glass = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.095,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const glow = new T.Color(0xffe3ac).multiplyScalar(0.94)
  const ivory = new T.Color(0xfff4d9).multiplyScalar(0.96)
  const cube = new T.BoxGeometry(),
    orb = new T.SphereGeometry(1, 10, 7)
  const V = (x, y, z) => new T.Vector3(x, y, z),
    p = V(),
    n = V(),
    rgb = new T.Color(),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    s = V()
  const colorCache = new Map()
  function paint(c) {
    if (typeof c !== 'number') return c
    if (!colorCache.has(c)) colorCache.set(c, new T.Color(c))
    return colorCache.get(c)
  }
  // Vertex lighting for solid models. More finely divided chamber walls
  // receive soft reflected light near the sconces and the bedside pendants.
  function light(x, y, z) {
    if (z < -52.15) return 0.89 + 0.17 * cos(x * 1.3) ** 2
    if (z < -24.01) return hallLight(x, y, z)
    if (z >= -15.65) return 0.96
    let k = 0.57 + 0.25 * exp(-0.43 * (z + 16) ** 2)
    if (y > 1.7) {
      for (const t of [-22.97, -21, -18.3, -16.44]) {
        k += 0.48 * exp(-1.52 * (z - t) ** 2 - 1.45 * (2.58 - y) ** 2) * (0.32 + 0.68 * cos((x + 2.64) * 1.08) ** 2)
      }
    }
    if (x < -5.9)
      for (const t of [-20.62, -17.58])
        k += 0.53 * exp(-2.15 * (z - t) ** 2 - 2.7 * (y - 1.34) ** 2 - 2.2 * (x + 6.98) ** 2)
    if (x > -2.52)
      for (const t of [-20.3, -17.3, -22.95]) k += 0.43 * exp(-1.34 * (z - t) ** 2 - 0.75 * (y - 1.13) ** 2)
    return k
  }
  function mesh(g, x, y, z, w, h, d, c, mat = solid, yaw = 0, roll = 0, pitch = 0, lit = false) {
    if (!bins.has(mat)) bins.set(mat, { xyz: [], colors: [], uv: [], idx: [] })
    const b = bins.get(mat),
      off = b.xyz.length / 3
    if (yaw?.isQuaternion) q.copy(yaw)
    else q.setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ'))
    m.compose(p.set(x, y, z), q, s.set(w, h, d))
    const a = g.attributes,
      luminous = c === glow || c === ivory
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(m)
      n.fromBufferAttribute(a.normal, i).applyQuaternion(q)
      const k = luminous
        ? 1
        : (0.76 + 0.24 * n.y + 0.095 * n.x + 0.052 * n.z) *
          (mat.map ? 1 : 0.62 + 0.38 * min(1, p.y * 1.54)) *
          (lit ? light(p.x, p.y, p.z) : 1)
      rgb.copy(paint(c)).multiplyScalar(k)
      if (lit) {
        rgb.b *= 0.9
        rgb.g *= 0.97
      }
      b.xyz.push(p.x, p.y, p.z)
      b.colors.push(rgb.r, rgb.g, rgb.b)
      if (mat.map) b.uv.push(a.uv.getX(i), a.uv.getY(i))
    }
    const count = g.index?.count || a.position.count
    for (let j = 0; j < count; j++) b.idx.push(off + (g.index ? g.index.getX(j) : j))
  }
  function block(x, z, w, d) {
    blocks.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
  }
  const box = (x, y, z, w, h, d, c, solidBox = false, yaw = 0, roll = 0, pitch = 0, m = solid) => {
    mesh(cube, x, y, z, w, h, d, c, m, yaw, roll, pitch)
    if (solidBox) block(x, z, w, d)
  }
  const soft = (x, y, z, w, h, d, r, c, yaw = 0, roll = 0, pitch = 0) =>
    mesh(new RoundedBoxGeometry(w, h, d, 2, r), x, y, z, 1, 1, 1, c, solid, yaw, roll, pitch)
  const egg = (x, y, z, w, h, d, c, yaw = 0, roll = 0, pitch = 0) =>
    mesh(orb, x, y, z, w, h, d, c, solid, yaw, roll, pitch)
  const tube = new T.CylinderGeometry(1, 1, 1, 10)
  const cylinder = (x, y, z, r, h, c, top = r, sides = 20, pitch = 0, roll = 0) =>
    mesh(new T.CylinderGeometry(top, r, h, sides), x, y, z, 1, 1, 1, c, solid, 0, roll, pitch)
  function line(a, b, r, c) {
    const A = V(...a),
      B = V(...b),
      dir = B.clone().sub(A),
      height = dir.length()
    const mid = A.lerp(B, 0.5),
      rot = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize())
    mesh(tube, mid.x, mid.y, mid.z, r, height, r, c, solid, rot)
  }
  const wall = (x, y, z, w, h, d, c, collision = true) => {
    mesh(
      new T.BoxGeometry(w, h, d, Math.ceil(w * 3.5), Math.ceil(h * 3.5), Math.ceil(d * 3.5)),
      x,
      y,
      z,
      1,
      1,
      1,
      c,
      solid,
      0,
      0,
      0,
      true,
    )
    if (collision) block(x, z, w, d)
  }
  const print = (w, h, draw, noise = 0) => {
    const a = canvas(w, h)
    draw(a, w, h)
    if (noise) {
      const data = a.getImageData(0, 0, a.canvas.width, a.canvas.height),
        ch = data.data
      for (let i = 0; i < ch.length; i += 4) {
        const k = (rand() - 0.5) * noise
        ch[i] += k
        ch[i + 1] += k
        ch[i + 2] += k
      }
      a.putImageData(data, 0, 0)
    }
    const map = texture(a.canvas)
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    return new T.MeshBasicMaterial({ map, vertexColors: true })
  }
  const plane = new T.PlaneGeometry()
  const panel = (mat, x, y, z, w, h, rot = 0, tint = 0xffffff, pitch = 0) =>
    mesh(plane, x, y, z, w, h, 1, tint, mat, rot, 0, pitch)
  function gradient(a, x, y, w, h, stops, horizontal = false) {
    const g = a.createLinearGradient(x, y, horizontal ? x + w : x, horizontal ? y : y + h)
    for (const [t, color] of stops) g.addColorStop(t, color)
    a.fillStyle = g
    a.fillRect(x, y, w, h)
  }
  function pool(a, x, y, w, h, start, end = 'transparent') {
    a.save()
    a.translate(x, y)
    a.scale(w, h)
    const g = a.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, start)
    g.addColorStop(1, end)
    a.fillStyle = g
    a.fillRect(-1, -1, 2, 2)
    a.restore()
  }
  const shadow = print(128, 128, (a) => pool(a, 64, 64, 64, 64, 'rgba(21,9,4,.57)'))
  shadow.transparent = true
  shadow.depthWrite = false
  function ao(x, z, w, d, y = 0.009) {
    panel(shadow, x, y, z, w, d, 0, 0xffffff, -PI / 2)
  }
  const oak = print(
    256,
    512,
    (a, w, h) => {
      gradient(
        a,
        0,
        0,
        w,
        h,
        [
          [0, '#b99572'],
          [0.2, '#f6ce95'],
          [0.49, '#e0b681'],
          [0.73, '#d0a272'],
          [1, '#f1cca2'],
        ],
        true,
      )
      for (let i = 0; i < 620; i++) {
        const x = rand() * w,
          k = rand() * 2 * PI
        a.strokeStyle = i % 2 ? '#ffdaa029' : '#5a361a15'
        a.beginPath()
        for (let y = 0; y <= h; y += 4) a.lineTo(x + 2 * cos(0.018 * y + k) + 3 * sin(0.007 * x + 0.027 * y), y)
        a.stroke()
      }
    },
    16,
  )
  const wood = (x, y, z, w, h, d, c = 0xa08476, hit = false) => box(x, y, z, w, h, d, c, hit, 0, 0, 0, oak)
  function label(a, txt, size, x, y, color, font = 'Georgia,serif') {
    a.textBaseline = 'middle'
    a.textAlign = 'center'
    a.font = size + 'px ' + font
    a.fillStyle = color
    a.fillText(txt, x, y)
  }
  // Layered landscape, echoing the harbour outside, ink and gold leaf.
  function seascape(sky, water, accent) {
    return print(
      1024,
      512,
      (a, w, h) => {
        gradient(a, 0, 0, w, 286, [
          [0, sky],
          [1, '#ffdfa1'],
        ])
        a.fillStyle = '#fff3ca'
        a.beginPath()
        a.arc(729, 184, 77, 0, PI * 2)
        a.fill()
        for (let i = 0; i < 3; i++) {
          a.fillStyle = ['#b59077', '#567a80', water][i]
          a.beginPath()
          for (let x = 0; x < w + 4; x += 3)
            a.lineTo(
              x,
              148 + i * 58 + 70 * sin(0.0034 * x - 0.74) + 21 * cos(x * 0.017 + i) + 5 * sin(x * 0.073) + rand() * 5,
            )
          a.lineTo(w, h)
          a.lineTo(0, h)
          a.fill()
        }
        gradient(a, 0, 273, w, 240, [
          [0, '#fad69c'],
          [0.14, sky],
          [1, water],
        ])
        for (let j = 0; j < 34; j++) {
          const x = rand() * 526,
            y = 212 + rand() * 56
          a.fillStyle = rand() > 0.5 ? '#29495a' : water
          a.fillRect(x, y, rand() * 35, 279 - y)
        }
        a.strokeStyle = accent
        a.lineWidth = 5
        for (let k = 0; k < 10; k++) {
          a.beginPath()
          a.moveTo(309 - 33 + 7 * k, 277)
          a.quadraticCurveTo(310, 202, 310 + 28 - k * 6, 124)
          a.stroke()
        }
        a.fillStyle = accent
        a.fillRect(279, 112, 62, 14)
        a.fillRect(309, 75, 2, 45)
        for (let j = 0; j < 2700; j++) {
          const x = rand() * w,
            y = 274 + rand() * 242
          a.fillStyle =
            abs(x - 718) < (y - 220) * rand() * 0.58 ? '#ffdfa3b0' : rand() > 0.5 ? '#f5e1b75a' : '#1d444935'
          a.fillRect(x, y, 3 + rand() * 46, rand() * 2.6)
        }
        for (let i = 0; i < 8; i++) {
          a.beginPath()
          const x = 397 + rand() * 211,
            y = 63 + rand() * 76
          a.moveTo(x - 12, y - 5)
          a.lineTo(x, y)
          a.lineTo(x + 13, y - 6)
          a.lineWidth = 2
          a.strokeStyle = water
          a.stroke()
        }
      },
      17,
    )
  }
  const sceneArt = seascape('#629794', '#0f4854', '#c45436')
  const roseArt = seascape('#cf826b', '#423749', '#a3442b')
  // Flush static geometry by room/lighting circuit. Matching rooms share
  // the expensive mesh and texture data, with independent tint uniforms.
  function flush(parent = group) {
    const out = new T.Group()
    parent?.add(out)
    for (const [mat, b] of bins) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.xyz, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
      if (mat.map) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      g.setIndex(b.idx)
      const tint = mat.clone()
      tint.userData.luminous = true
      const part = new T.Mesh(g, tint)
      part.layers.enable(reflectionLayer)
      out.add(part)
    }
    bins.clear()
    return out
  }
  const tools = {
    group,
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
    oak,
    glass,
    brass,
    trim,
    navy,
    sceneArt,
    roseArt,
    seats,
    block,
    flush,
  }
  const controls = makeRoomControls(tools)
  makeGuestFloor({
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
  })

  flush()
  // Room shell, woven floor, and evening cove lights.
  const floor = print(
    704,
    1024,
    (a, w, h) => {
      a.fillStyle = '#cfb796'
      a.fillRect(0, 0, w, h)
      for (let i = 0; i < 4200; i++) {
        a.fillStyle = i % 2 ? '#fbe7ce2e' : '#422d1326'
        a.fillRect(rand() * w, rand() * h, rand() * 3, rand() * 32)
      }
      for (let j = 0; j < 51; j++) {
        a.beginPath()
        a.strokeStyle = j % 3 ? '#fff6dc34' : '#a6775340'
        a.lineWidth = rand() * 2.3
        for (let x = 0; x <= w; x += 4)
          a.lineTo(x, j * 20 + 7 * sin(x * 0.028 + j * 0.21) + 12 * cos(x * 0.011 + j * 0.09))
        a.stroke()
      }
      pool(a, 341, 100, 121, 157, '#f3d19ba1')
      pool(a, 281, 872, 390, 346, '#dfe9e995')
      a.save()
      a.fillStyle = '#33211439'
      a.shadowColor = '#211003eb'
      a.shadowBlur = 39
      for (const [x, z, dx, dz] of [
        [-6.016, -19.09, 1.94, 1.88],
        [-6.16, -16.57, 1.714, 0.681],
        [-1.907, -19.107, 0.55, 3.74],
        [-2.23, -22.63, 1.33, 2.6],
        [-6.144, -22.745, 2.22, 2.72],
      ])
        a.fillRect(((x + 7.3 - dx / 2) * w) / 5.8, ((z + 24.1 - dz / 2) * h) / 8.45, (dx * w) / 5.8, (dz * h) / 8.45)
      a.restore()
      gradient(
        a,
        0,
        0,
        w,
        h,
        [
          [0, '#2b13089c'],
          [0.13, 'transparent'],
          [0.92, 'transparent'],
          [1, '#3b1e1145'],
        ],
        true,
      )
      gradient(a, 0, 0, w, h, [
        [0, '#381b077c'],
        [0.08, 'transparent'],
        [0.96, 'transparent'],
        [1, '#532f1f63'],
      ])
    },
    39,
  )
  panel(floor, -4.4, 0, -19.875, 5.8, 8.45, 0, 0xffffff, -PI / 2)
  box(-4.4, -0.076, -19.875, 5.8, 0.142, 8.45, trim)
  wall(-4.4, 2.62, -20, 5.8, 0.12, 8.1, 0xfff6e6, false)
  for (const x of [-7.245, -1.555]) {
    const dir = x < -4 ? 1 : -1
    wall(x, 1.285, -20, 0.11, 2.57, 8.1, 0xffefd6)
    box(x + dir * 0.07, 0.065, -19.87, 0.05, 0.13, 8.29, trim)
    box(x + dir * 0.075, 2.47, -19.15, 0.19, 0.12, 6.4, 0xeed9b8)
    box(x + dir * 0.168, 2.508, -19.15, 0.02, 0.035, 6.4, glow)
  }
  for (const z of [-22.97, -21, -18.3, -16.44]) {
    for (const x of [-5.55, -2.64]) {
      cylinder(x, 2.55, z, 0.091, 0.024, 0x826047)
      cylinder(x, 2.535, z, 0.068, 0.012, ivory)
    }
  }
  box(-4.4, 2.414, -21.35, 5.69, 0.307, 0.267, 0xead3b0)
  box(-4.4, 2.246, -21.35, 5.66, 0.036, 0.289, trim)
  box(-4.4, 2.225, -21.242, 5.69, 0.015, 0.033, glow)
  // Oak closet, linen shelf, slippers and a recessed minibar by the entrance.
  wood(-2.28, 1.27, -23.23, 1.34, 2.54, 1.56, 0x927054, true)
  for (const z of [-23.61, -22.85]) {
    wood(-2.971, 1.28, z, 0.058, 2.42, 0.737, 0xc1a282)
    box(-3.033, 1.11, z < -23 ? -23.32 : -23.14, 0.046, 0.57, 0.024, brass)
  }
  for (const z of [-21.41, -22.4]) wood(-2.277, 1.265, z, 1.31, 2.53, 0.06)
  wood(-2.037, 0.427, -21.905, 0.81, 0.854, 1, 0x997657, true)
  box(-2.302, 0.88, -21.905, 1.34, 0.064, 1.06, 0xebe0cb)
  wood(-2.277, 2.254, -21.905, 1.31, 0.56, 1.01, 0xba9b78)
  box(-2.677, 1.968, -21.905, 0.047, 0.027, 0.84, glow)
  function cup(x, y, z) {
    cylinder(x, y + 0.009, z, 0.085, 0.018, 0xf6efdc)
    cylinder(x, y + 0.056, z, 0.044, 0.085, 0xfff7e0, 0.056)
    cylinder(x, y + 0.1, z, 0.05, 0.005, 0x41271e)
    mesh(new T.TorusGeometry(0.026, 0.007, 7, 12), x + 0.055, y + 0.058, z, 1, 1, 1, white)
  }
  cup(-2.73, 0.912, -21.61)
  cup(-2.73, 0.912, -21.84)
  soft(-2.61, 1.06, -22.181, 0.34, 0.303, 0.205, 0.056, 0x383337)
  box(-2.81, 1.09, -22.18, 0.066, 0.177, 0.142, 0x938172)
  for (const z of [-23.265, -23.046]) {
    egg(-3.224, 0.031, z, 0.168, 0.022, 0.074, 0xecdece)
    egg(-3.301, 0.055, z, 0.096, 0.052, 0.08, white)
  }
  const park = controls.park,
    ocean = controls.ocean
  park.room.push(flush())
  const shared = (name, start, dz) => {
    const first = flush()
    park[name].push(first)
    const second = first.clone()
    second.children.forEach((o) => {
      o.material = o.material.clone()
    })
    second.position.set(14.6, 0, dz)
    ocean[name].push(second)
    group.add(second)
    for (const [l, r, b, t] of blocks.slice(start)) blocks.push([l + 14.6, r + 14.6, b + dz, t + dz])
  }
  const bathStart = blocks.length
  // Open washroom with divided shower, lit mirror and vanity.
  wall(-5.045, 1.274, -23.63, 0.111, 2.55, 0.78, 0xeacfb4)
  wall(-5.045, 1.274, -21.777, 0.111, 2.55, 0.806, 0xeacfb4)
  wall(-5.045, 2.35, -22.707, 0.111, 0.4, 1.066, 0xeacfb4, false)
  wood(-5.049, 2.178, -22.703, 0.163, 0.074, 1.125)
  wall(-6.143, 1.275, -21.368, 2.19, 2.55, 0.118, 0xf0dbb8)
  for (const z of [-23.23, -22.176]) wood(-5.049, 1.073, z, 0.163, 2.146, 0.071)
  installBath({ group, solid, glass, box, soft, mesh, cylinder, line, block, wood, panel, print, ao })

  shared('bath', bathStart, -31.65)
  const bedStart = blocks.length
  // Bed wall. The hand-drawn wave motif continues over the king bed,
  // echoed by bands in the bed runner and the lobby's blue-green fabrics.
  const wave = print(
    1280,
    480,
    (a, w, h) => {
      gradient(a, 0, 0, w, h, [
        [0, '#234652'],
        [0.56, '#48818a'],
        [1, '#a8beac'],
      ])
      a.fillStyle = '#ebd3a2'
      a.beginPath()
      a.arc(396, 189, 85, 0, PI * 2)
      a.fill()
      for (let j = 0; j < 88; j++) {
        a.beginPath()
        for (let t = 0; t <= w + 2; t += 2)
          a.lineTo(
            t,
            171 + 4.4 * j + 57 * cos(j * 0.039 + t * 0.008) + 29 * sin(t * 0.014 - j * 0.032) + 22 * cos(t * 0.019),
          )
        a.lineTo(w, h)
        a.lineTo(0, h)
        a.closePath()
        a.fillStyle = j % 21 === 0 ? '#476d74' : j < 37 ? '#265867' : '#174656'
        a.fill()
        a.strokeStyle = j % 9 === 0 ? '#ffdf95' : j % 8 === 0 ? '#bad9cb' : '#64aaac'
        a.lineWidth = j % 9 === 0 ? 3 : 1.2
        a.stroke()
      }
      for (const x of [193, 1096]) pool(a, x, 349, 241, 311, 'rgba(255,214,129,.27)')
    },
    19,
  )
  const bz = -19.09
  wood(-7.119, 1.263, bz, 0.128, 2.522, 4.157, 0x604336)
  panel(wave, -7.049, 1.778, bz, 4.105, 1.43, PI / 2)
  for (const y of [1.055, 2.496]) box(-7.043, y, bz, 0.014, 0.028, 4.14, brass)
  soft(-6.995, 0.804, bz, 0.147, 0.849, 2.53, 0.072, 0xbc9c77)
  for (let i = 0; i < 13; i++) soft(-6.945, 0.812, bz - 1.139 + i * 0.19, 0.091, 0.769, 0.182, 0.04, 0xd8bc93)
  ao(-5.989, bz, 3.854, 3.283)
  wood(-6.016, 0.171, bz, 1.951, 0.342, 1.886, 0x674f40)
  block(-5.92, bz, 2.245, 2.12)
  soft(-5.96, 0.27, bz, 2.019, 0.303, 1.985, 0.048, 0xa6866b)
  soft(-5.886, 0.495, bz, 2.153, 0.294, 2.077, 0.103, 0xfff3e2)
  soft(-5.737, 0.609, bz, 1.863, 0.178, 2.148, 0.079, 0xf9f4eb)
  soft(-6.348, 0.697, bz, 0.475, 0.112, 2.15, 0.054, white)
  soft(-5.186, 0.66, bz, 0.38, 0.107, 2.165, 0.034, 0x28656e)
  for (const z of [bz - 1.061, bz + 1.061]) soft(-5.186, 0.527, z, 0.383, 0.333, 0.049, 0.024, navy)
  for (const x of [-5.322, -5.24, -5.054]) box(x, 0.716, bz, 0.012, 0.006, 2.066, brass)
  for (const sd of [-1, 1]) {
    const z = bz + sd * 0.499
    // The two pillows support the back of the head. Leave the middle of
    // each clear and move the decorative cushions to the outer corners.
    seats.push({ x: -5.88, z, yaw: PI / 2, cushion: 0.698, bed: true, side: sd })
    seats.push({ ...seats.at(-1), x: 8.72, z: z - 38.99 })
    soft(-6.786, 0.851, z, 0.221, 0.63, 0.965, 0.105, 0xe6d6c2, 0, -0.154)
    soft(-6.521, 0.794, z, 0.185, 0.524, 0.911, 0.092, 0xfffbf2, 0, -1.326)
    soft(
      -6.544,
      0.963,
      z + sd * 0.36,
      0.15,
      0.344,
      0.298,
      0.07,
      sd > 0 ? 0xbc7344 : 0x265766,
      0.064 * sd,
      -0.33,
      0.08 * sd,
    )
    const lampZ = bz + sd * 1.532
    ao(-6.711, lampZ, 1.062, 1.167)
    block(-6.709, lampZ, 0.54, 0.54)
    cylinder(-6.709, 0.318, lampZ, 0.269, 0.511, 0x5a4134)
    cylinder(-6.709, 0.087, lampZ, 0.273, 0.052, brass)
    cylinder(-6.709, 0.58, lampZ, 0.315, 0.046, 0xfeebcc)
    cylinder(-6.709, 0.557, lampZ, 0.313, 0.017, brass)
    cylinder(-6.687, 2.032, lampZ, 0.009, 1.041, brass)
    cylinder(-6.687, 1.554, lampZ, 0.062, 0.188, brass)

    for (const k of [1.296, 1.538]) cylinder(-6.687, k, lampZ, 0.139, 0.018, brass)
    if (sd > 0) {
      box(-6.695, 0.628, lampZ, 0.258, 0.05, 0.176, navy)
      box(-6.695, 0.654, lampZ, 0.25, 0.019, 0.154, 0xbb855c, false, 0.194)
    } else {
      soft(-6.694, 0.64, lampZ, 0.15, 0.066, 0.189, 0.024, 0x282731)
      soft(-6.644, 0.676, lampZ, 0.067, 0.056, 0.212, 0.026, 0x393039)
    }
  }
  shared('room', bedStart, -38.99)
  // Opposite the bed are a slim TV and writing desk with a folio,
  // fresh flowers and a reading lamp. A clear centre line leads outside.
  const television = makeTelevision(group)
  for (let i = 0; i < 31; i++) wood(-1.652, 1.277, -20.966 + i * 0.095, 0.084, 2.531, 0.085, 0xae8b71)
  box(-1.712, 1.44, -19.35, 0.059, 0.802, 1.424, 0x1e1b1b)
  wood(-1.961, 0.711, -19.123, 0.623, 0.115, 3.935, 0xa2795b, true)
  wood(-1.953, 0.363, -20.698, 0.578, 0.657, 0.753, 0xb79472)
  wood(-1.953, 0.363, -17.48, 0.578, 0.657, 0.641, 0xb79472)
  for (const z of [-20.698, -17.48]) {
    for (const y of [0.237, 0.464]) {
      box(-2.246, y, z, 0.019, 0.012, 0.575, trim)
      box(-2.269, y + 0.074, z, 0.046, 0.018, 0.122, brass)
    }
  }
  box(-2.048, 0.777, -18.653, 0.38, 0.013, 0.255, navy, false, 0.18)
  box(-2.048, 0.786, -18.653, 0.35, 0.007, 0.235, white, false, 0.18)
  box(-2.124, 0.795, -18.633, 0.016, 0.011, 0.155, brass, false, 0.29)
  cylinder(-1.961, 0.785, -20.74, 0.124, 0.031, brass)
  cylinder(-1.961, 1.035, -20.74, 0.016, 0.508, brass)
  cylinder(-1.961, 1.252, -20.74, 0.176, 0.224, ivory, 0.118)
  function sprigs(x, y, z, k) {
    cylinder(x, y + 0.122 * k, z, 0.1 * k, 0.245 * k, 0x225666, 0.077 * k)
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        r = k * (j % 2 ? 0.16 : 0.113),
        p = x + r * sin(a),
        q = z + r * cos(a),
        h = y + k * (0.45 + 0.144 * rand())
      line([x, y + 0.184 * k, z], [p, h, q], 0.005 * k, 0x405a33)
      egg(
        (p + x) * 0.5,
        y + 0.304 * k,
        (q + z) * 0.5,
        0.035 * k,
        0.08 * k,
        0.022 * k,
        j % 2 ? 0x566a37 : 0x79954a,
        a,
        0,
        0.77,
      )
      egg(p, h, q, 0.044 * k, 0.042 * k, 0.04 * k, j % 4 ? white : 0xf2ad65)
    }
  }
  sprigs(-1.951, 0.769, -17.453, 0.831)
  const deskX = -2.76,
    deskZ = -18.626
  seats.push({ x: deskX + 0.022, z: deskZ, yaw: PI / 2, cushion: 0.52, desk: true })
  for (const dx of [-1, 1])
    for (const dz of [-1, 1])
      line([deskX + dx * 0.224, 0, deskZ + dz * 0.225], [deskX + dx * 0.175, 0.455, deskZ + dz * 0.176], 0.024, trim)
  soft(deskX, 0.463, deskZ, 0.511, 0.114, 0.522, 0.049, 0x38747a)
  soft(deskX - 0.227, 0.686, deskZ, 0.093, 0.482, 0.561, 0.045, 0x2b6368, 0, 0.117)
  block(deskX, deskZ, 0.584, 0.545)
  ao(deskX, deskZ, 1.28, 1.046)
  // Cushioned window seat, table and porcelain.
  // Angle away from the bedside lamp and leave the feet clear of its base.
  for (const x of [-6.44, -5.8])
    seats.push({ x, z: -16.72, yaw: x < -6 ? PI - 0.4 : PI, cushion: 0.552, windowSeat: true })
  wood(-6.16, 0.062, -16.584, 1.732, 0.124, 0.696, trim)
  soft(-6.16, 0.283, -16.584, 1.812, 0.478, 0.752, 0.092, 0xc59d70)
  soft(-6.16, 0.465, -16.642, 1.668, 0.173, 0.622, 0.072, 0x356673)
  soft(-6.16, 0.673, -16.302, 1.803, 0.475, 0.201, 0.085, 0x2b5059)
  for (const x of [-6.988, -5.332]) soft(x, 0.524, -16.578, 0.166, 0.373, 0.764, 0.073, 0xd6ba94)
  soft(-6.635, 0.751, -16.475, 0.402, 0.413, 0.156, 0.076, 0xd58b5b, -0.25, 0.12, 0.184)
  soft(-6.25, 0.69, -16.518, 0.379, 0.329, 0.157, 0.067, 0xe6d2a0, -0.13, -0.14, 0.184)
  block(-6.16, -16.577, 1.823, 0.753)
  ao(-6.16, -16.577, 2.661, 1.114)
  const table = (x, z) => {
    cylinder(x, 0.037, z, 0.216, 0.047, 0x3a342f)
    cylinder(x, 0.306, z, 0.035, 0.565, brass)
    cylinder(x, 0.589, z, 0.339, 0.042, brass)
    cylinder(x, 0.611, z, 0.336, 0.021, 0xfce5bf)
    block(x, z, 0.616, 0.616)
    ao(x, z, 0.872, 0.872)
  }
  table(-2.695, -16.742)
  cup(-2.785, 0.622, -16.732)

  // Recess the curtain track behind the lower balcony soffit. The two
  // open leaves stack on the fixed panes, leaving a clear 1.8 m doorway.
  box(-4.4, 2.31, -15.964, 5.8, 0.508, 0.175, 0xe6d7be)
  box(-4.4, 2.132, -16.065, 5.72, 0.019, 0.029, glow)
  for (const s of [-1, 1]) {
    const x = s < 0 ? -7.245 : -1.555
    box(x, 1.067, -15.796, 0.11, 2.14, 0.35, 0xeedecd, true)
  }
  const metal = 0xb9c8c9
  for (const [a, b] of [
    [-7.245, -4.9],
    [-3.1, -1.555],
  ]) {
    const c = (a + b) * 0.5
    box(c, 1.032, -15.648, b - a, 2.067, 0.025, 0xacd7e8, false, 0, 0, 0, glass)
    block(c, -15.654, b - a, 0.074)
    for (const x of [a, c, b]) box(x, 1.033, -15.656, 0.047, 2.068, 0.093, metal)
    for (const y of [0.036, 2.038]) box(c, y, -15.655, b - a, 0.058, 0.091, metal)
  }
  box(-4, 0.014, -15.651, 1.8, 0.028, 0.103, metal)
  box(-4, 2.042, -15.651, 1.8, 0.056, 0.103, metal)
  park.room.push(flush())
  // Outdoor wood deck, transparent safety rail and a pair of woven chairs.
  // Use the actual shelf above 11F for the projecting part of the terrace.
  box(-4.4, -0.035, -13.43, 5.8, 0.08, 4.425, 0x614037)
  for (let i = 0; i < 31; i++)
    wood(-4.4, 0.014, -15.575 + i * 0.1428, 5.8, 0.018, 0.136, rand() < 0.5 ? 0xcfa67f : 0xcba180)
  box(-4.4, 2.087, -14.703, 5.8, 0.052, 2.524, 0xeeecde)
  for (const x of [-7.248, -1.552]) {
    box(x, 1.045, -14.576, 0.104, 2.1, 2.146, 0xd4d4cb, true)
    box(x, 0.065, -14.569, 0.144, 0.13, 2.146, metal)
    box(x, 1.028, -13.524, 0.113, 2.07, 0.045, 0xfcf7e9)
    box(x, 0.54, -12.388, 0.021, 1.006, 2.24, 0x9dc2d0, false, 0, 0, 0, glass)
    box(x, 1.048, -12.388, 0.054, 0.036, 2.26, metal)
    box(x, 0.065, -12.388, 0.066, 0.13, 2.26, metal)
    box(x, 0.528, -11.274, 0.058, 1.05, 0.055, metal)
  }
  for (let i = 0; i < 6; i++) {
    const x = -7.2 + i * 1.12
    box(x, 0.526, -11.274, 0.028, 1.052, 0.042, metal)
    if (i < 5) box(x + 0.56, 0.511, -11.274, 1.11, 0.955, 0.013, 0x96c9da, false, 0, 0, 0, glass)
  }
  box(-4.4, 0.048, -11.27, 5.705, 0.096, 0.086, metal, true)
  box(-4.4, 1.051, -11.27, 5.705, 0.033, 0.047, 0x99acb1)
  for (const [x, dir] of [
    [-6.642, 1],
    [-5.336, -1],
  ]) {
    const z = -15.044
    seats.push({ x, z: z + 0.061, yaw: 0, cushion: 0.499 })
    ao(x, z, 1.263, 1.063)
    block(x, z, 0.666, 0.679)
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1])
        line([x + dx * 0.29, 0, z + dz * 0.309], [x + dx * 0.245, 0.45, z + dz * 0.245], 0.022, 0x503826)
      line([x + dx * 0.297, 0.406, z + 0.208], [x + dx * 0.297, 0.599, z + 0.198], 0.016, trim)
      box(x + dx * 0.297, 0.611, z - 0.047, 0.051, 0.046, 0.566, 0x926546)
    }
    soft(x, 0.372, z, 0.621, 0.082, 0.616, 0.035, trim)
    soft(x, 0.449, z, 0.57, 0.099, 0.57, 0.043, 0xeee0bc)
    for (let j = 0; j <= 16; j++) {
      const dx = j * 0.036 - 0.288
      line([x + dx, 0.391, z - 0.243], [x + dx, 0.921, z - 0.335], 0.014, j % 2 ? 0x966f50 : 0x865f42)
    }
    soft(x, 0.691, z - 0.252, 0.61, 0.449, 0.111, 0.045, 0xfaf3d8, 0, 0, -0.16)
    soft(x + 0.065 * dir, 0.609, z - 0.138, 0.348, 0.254, 0.131, 0.054, 0x397477, 0.061, -0.062, -0.174)
  }
  table(-5.99, -14.593)
  cup(-6.04, 0.622, -14.59)
  cup(-5.867, 0.622, -14.642)
  cylinder(-2.055, 0.237, -15.08, 0.202, 0.474, 0xe1dfce, 0.29, 24)
  cylinder(-2.055, 0.478, -15.08, 0.264, 0.019, 0x4e3924)
  ao(-2.055, -15.08, 0.858, 0.772)
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      k = i / 24
    egg(
      -2.055 + k * 0.282 * sin(a),
      0.689 + (1 - k) * 0.226,
      -15.08 + k * 0.282 * cos(a),
      0.061,
      0.28,
      0.03,
      i % 2 ? 0x51784b : 0x709454,
      a,
      0,
      0.12 + k * 0.976,
    )
  }
  controls.deck.push(flush())
  makeOceanSuite({ ...tools, controls, cup, sprigs, table })
  controls.install(television)
  return { group, blocks, seats, television, controls, update: controls.update }
}
