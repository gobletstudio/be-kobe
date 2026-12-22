import * as T from 'three'
import { towerBase } from './port-tower.js'
import { addClosed } from './door-signs.js'

// A single promenade-local coordinate system is shared by the waterfront,
// the exhibition halls, the two expressway decks and the moving road traffic.
export function makeCity() {
  const group = new T.Group()
  group.name = 'Kobe • Naka pier, maritime museum & the city'
  const obstacles = []
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const up = V(0, 1, 0),
    pi = Math.PI,
    tau = pi * 2
  const sin = Math.sin,
    cos = Math.cos
  const mix = T.MathUtils.lerp
  let seed = 12992
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const ivory = 0xf7f6ed,
    pearl = 0xe7eef5,
    metal = 0x8696a0,
    white = 0xffffff
  const blue = 0x304858,
    graphite = 0x222d35,
    glass = 0x33596e,
    steel = 0x596772
  const red = 0xe52129,
    honey = 0xffc674
  const qYaw = (a) => new T.Quaternion().setFromAxisAngle(up, a)
  const identity = new T.Quaternion()
  const generic = new T.MeshLambertMaterial()
  const lit = new T.MeshLambertMaterial({ emissive: 0xfff4d8 })
  const vermilion = new T.MeshLambertMaterial({ emissive: 0xfe1709 })
  const lamp = new T.MeshLambertMaterial({ emissive: 0xffcb81 })
  const signal = new T.MeshLambertMaterial({ emissive: 0xff1904 })
  const meshes = {
    cube: new T.BoxGeometry(1, 1, 1),
    post: new T.CylinderGeometry(1, 1, 1, 5, 1, true),
    chord: new T.CylinderGeometry(1, 1, 1, 4, 1, true),
    barrel: new T.CylinderGeometry(1, 1, 1, 32),
    flat: new T.CylinderGeometry(1, 1, 1, 8),
  }
  const batches = new Map()
  function instance(type, col, x, y, z, w, h, d, q, mat = generic) {
    const key = type + '_' + mat.id
    if (!batches.has(key)) batches.set(key, { g: meshes[type], mat, list: [] })
    batches.get(key).list.push([new T.Matrix4().compose(V(x, y, z), q || identity, V(w, h, d)), new T.Color(col)])
  }
  const box = (c, x, y, z, w, h, d, q, m) => instance('cube', c, x, y, z, w, h, d, q, m)
  const cyl = (c, x, y, z, r, h, m) => instance('barrel', c, x, y, z, r, h, r, null, m)
  function bar(c, a, b, r, mat, type = 'chord') {
    const dir = b.clone().sub(a),
      length = dir.length()
    if (length < 0.0001) return
    const center = a.clone().lerp(b, 0.5)
    instance(
      type,
      c,
      center.x,
      center.y,
      center.z,
      r,
      length,
      r,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
      mat,
    )
  }
  function finish(name, shadows = false) {
    for (const { g, mat, list } of batches.values()) {
      const mesh = new T.InstancedMesh(g, mat, list.length)
      for (let i = 0; i < list.length; i++) {
        mesh.setMatrixAt(i, list[i][0])
        mesh.setColorAt(i, list[i][1])
      }
      mesh.name = name
      mesh.castShadow = mesh.receiveShadow = shadows
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
    batches.clear()
  }
  function canvas(w, h) {
    const node = document.createElement('canvas')
    node.width = w
    node.height = h
    return node.getContext('2d')
  }
  function map(c) {
    const t = new T.CanvasTexture(c.canvas)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  const labels = []
  function sign(str, x, y, z, w, h, fg, bg, yaw = pi, font = 'bold 96px Arial, sans-serif') {
    const c = canvas(1024, 128)
    c.fillStyle = bg
    c.fillRect(0, 0, 1024, 128)
    c.font = font
    c.fillStyle = fg
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(str, 512, 68, 972)
    const t = map(c)
    const m = new T.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, side: T.DoubleSide })
    labels.push(m)
    const o = new T.Mesh(new T.PlaneGeometry(w, h), m)
    o.name = str
    o.position.set(x, y, z)
    o.rotation.y = yaw
    group.add(o)
  }

  // The observation tower is a ruled hyperboloid. Its diagonal struts
  // stay straight and the radii of the stiffening rings follow those struts.
  {
    const x = 135,
      z = 80,
      count = 16
    const polar = (i, y, r) => V(x + r * sin((i * tau) / count), y, z + r * cos((i * tau) / count))
    function hoop(y, r, c, d, mat) {
      for (let j = 0; j < count; j++) bar(c, polar(j, y, r), polar(j + 1, y, r), d, mat)
    }
    const top = 65.2,
      r0 = 7.2,
      r1 = 5.24,
      turns = 6
    const radius = (f) =>
      Math.hypot((1 - f) * r0 + cos((tau * turns) / count) * f * r1, sin((tau * turns) / count) * f * r1)
    towerBase({ x, z, r0, r1, top, turns, count, group, obstacles, box, cyl, bar, canvas, map, labels, lit, vermilion, lamp })
    for (let j = 0; j < 6; j++) {
      const y = 50 + j * 2.27,
        r = radius((y - 0.05) / (top - 0.05)) - 0.21
      cyl(j % 2 ? blue : 0x2c465b, x, y + 0.95, z, r, 2.07)
      cyl(ivory, x, y + 1.94, z, r + 0.105, 0.51, lit)
      cyl(pearl, x, y + 0.19, z, r + 0.02, 0.16)
      for (let i = 0; i < 32; i++) {
        const v = polar(i * 0.5, y + 1, r)
        box(
          i % 7 === 0 ? honey : pearl,
          v.x,
          v.y,
          v.z,
          0.09,
          1.78,
          0.16,
          qYaw((i * tau) / 32),
          i % 7 === 0 ? lamp : generic,
        )
      }
    }
    cyl(metal, x, 64.3, z, 4.67, 1.07)
    cyl(ivory, x, 65.28, z, 5.35, 0.2, lit)
    const title = canvas(2048, 126)
    title.fillStyle = '#a21419'
    title.fillRect(0, 0, 2048, 126)
    title.textAlign = 'center'
    title.textBaseline = 'middle'
    title.font = 'bold 95px Arial Narrow, Arial, sans-serif'
    title.fillStyle = '#fff7ef'
    const text = 'PORT OF KOBE'
    for (let j = 0; j < 3; j++) title.fillText(text, 1024 / 3 + (j * 2048) / 3, 67, 634)
    const decal = map(title)
    const m = new T.MeshLambertMaterial({ map: decal, emissive: 0xffffff, emissiveMap: decal })
    labels.push(m)
    const crown = new T.Mesh(new T.CylinderGeometry(5.18, 5.04, 1.79, 64, 1, true), m)
    crown.position.set(x, 64.26, z)
    crown.rotation.y = 2.37
    group.add(crown)
    cyl(pearl, x, 65.77, z, 2.47, 0.96)
    cyl(steel, x, 66.34, z, 1.65, 0.44)
    bar(red, V(x, 66.34, z), V(x, 69.3, z), 0.095)
    for (let i = 0; i < 16; i++) bar(ivory, polar(i, 65.22, 4.16), polar(i, 66.54, 4.16), 0.041)
    hoop(66.48, 4.16, white, 0.054)
    cyl(red, x, 69.4, z, 0.15, 0.29, signal)
    finish('Port Tower • vermilion lattice', true)
  }

  // Maritime Museum. The sail canopies are double-curved triangulated
  // surfaces with daylight visible through the space frame and arch.
  {
    box(0xbcb6ae, 50, 0.195, 109, 60, 0.39, 39)
    box(0xdecfc1, 50, 0.38, 108.7, 59.75, 0.17, 39.3)
    box(pearl, 50, 3.77, 112.4, 59, 6.6, 29.4)
    box(0xb3b8b7, 50, 7.25, 112.4, 59.4, 0.41, 29.87)
    box(0xf6e9d6, 50, 5.67, 112.4, 59.8, 0.31, 30.4)
    box(0x364651, 50, 4.1, 97.32, 58.7, 2.7, 0.9)
    for (let i = 0; i < 38; i++) box(pearl, 21.4 + i * 1.54, 3.43, 96.78, 0.107, 4.9, 0.12)
    for (let i = 0; i < 8; i++) box(pearl, 22 + i * 8, 3.03, 96.82, 0.72, 5.86, 1.16)
    box(0x929897, 50, 1.18, 97.36, 58.6, 1.7, 1.52)
    for (let side of [-1, 1]) {
      for (let i = 0; i < 20; i++) box(0x263f4d, 50 + side * 29.56, 4.28, 99 + i * 1.39, 0.13, 1.45, 1.11)
      for (let i = 0; i < 4; i++) box(pearl, 50 + side * 29.56, 3.16, 99.5 + i * 8, 0.24, 6.02, 0.47)
    }
    for (let i = 0; i < 4; i++)
      box(i % 2 ? 0xb1ada5 : 0xd3cdc1, 50, 0.075 + i * 0.12, 88.37 + 0.62 * i, 25 - i * 0.32, 0.15, 1.22)
    obstacles.push([20, 80, 89, 128])
    // The copper seams share one mipmapped surface. Cylinders laid into the
    // roof used to shimmer as the sloping facets narrowed towards the apex.
    const seams = canvas(1024, 512)
    seams.fillStyle = '#9bbfa9'
    seams.fillRect(0, 0, 1024, 512)
    seams.strokeStyle = '#64867b'
    seams.lineWidth = 4
    for (let j = 1; j < 17; j++) {
      seams.beginPath()
      seams.moveTo(1024 * j / 17, 512)
      seams.lineTo(512, 0)
      seams.stroke()
    }
    seams.fillStyle = '#779e91'
    seams.fillRect(0, 255, 1024, 3)
    const copper = new T.MeshLambertMaterial({ map: map(seams), side: T.DoubleSide })
    function portico(x, z, w, h, d) {
      // Stack glass bands end-to-end instead of nesting nearly coincident walls.
      box(blue, x, h * 0.125, z, w, h * 0.25, d)
      box(0x567781, x, h * 0.32, z, w, h * 0.14, d)
      box(0xa5c6cd, x, h * 0.64, z, w, h * 0.50, d)
      box(blue, x, h * 0.945, z, w, h * 0.11, d)
      for (let j = 0; j <= 10; j++) {
        const xp = x - w / 2 + (j * w) / 10
        box(j % 5 === 0 ? pearl : metal, xp, h * 0.5, z - d / 2 - 0.09, j % 5 === 0 ? 0.26 : 0.085, h, 0.15)
      }
      for (const s of [-1, 1])
        for (let j = 0; j < 8; j++) box(metal, x + s * (w / 2 + 0.053), h * 0.5, z - d / 2 + (d * j) / 7, 0.12, h, 0.13)
      const p = V(x, h + 2.28, z + 0.56)
      for (let i = 0; i < 4; i++) {
        const corner = (k) =>
          V(x + (k === 0 || k === 3 ? -1 : 1) * (w / 2 + 0.64), h, z + (k < 2 ? -1 : 1) * (d / 2 + 0.67))
        const a = corner(i),
          b = corner((i + 1) % 4)
        const tri = new T.BufferGeometry().setFromPoints([a, p, b])
        tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0.5, 1, 1, 0], 2))
        tri.computeVertexNormals()
        group.add(new T.Mesh(tri, copper))
        bar(steel, a, b, 0.136)
        bar(steel, a, p, 0.126)
      }
      box(0x786456, x, h - 0.155, z, w + 1.33, 0.31, d + 1.37)
      box(0x2a3638, x, 1.88, z - d / 2 - 0.255, w * 0.3, 2.91, 0.38)
      box(pearl, x, 3.26, z - d / 2 - 0.44, w * 0.35, 0.42, 0.58)
      for (const s of [-1, 1]) {
        const doorX = x + s * w * 0.068
        box(0x74989a, doorX, 1.73, z - d / 2 - 0.48, w * 0.117, 2.6, 0.06)
        addClosed(group, doorX, 1.68, z - d / 2 - 0.54, pi, 0.52)
      }
    }
    portico(50, 93.39, 15.7, 5.73, 5.19)
    portico(28.25, 93.95, 10.4, 4.6, 4.08)
    portico(71.75, 93.95, 10.4, 4.6, 4.08)
    box(metal, 50, 4.21, 90.28, 14.22, 1.29, 1.25)
    sign('神 戸 海 洋 博 物 館', 50, 4.21, 89.58, 13.87, 1.06, '#fff', '#224251', pi, 'bold 84px sans-serif')
    for (let s of [-1, 1]) {
      box(pearl, 50 + s * 6.51, 1.97, 90.3, 0.29, 3.41, 0.36)
      box(blue, 50 + s * 10, 1.41, 89.57, 0.97, 2.51, 0.37)
      box(0x6baec2, 50 + s * 10, 1.7, 89.321, 0.78, 1.579, 0.13)
    }
    function sail(x, z, span, high, depth, sway) {
      const n = high > 20 ? 24 : 14,
        steps = high > 20 ? 22 : 14
      const curve = (i, j, k) => {
        const u = (2 * i) / n - 1,
          f = j / steps
        const rib = (1 - f) * (1 - 0.12 * sin(f * pi))
        const base = (high > 20 ? 6.2 : 5.73) + high * 0.255 * (1 - u * u)
        const yy = mix(base, high, f) - high * 0.055 * sin(f * pi) + k * 0.18
        return V(
          x + sway * f + span * u * 0.5 * rib * (1 + k * 0.044),
          yy,
          z + depth * (f * 0.72 + f * f * 0.28) + 1.8 * (1 - u * u) * (1 - f) + k * 0.475,
        )
      }
      for (let j = 0; j < steps; j++) {
        for (let i = 0; i <= n; i++) {
          const p = curve(i, j, 0),
            q = curve(i, j + 1, 0),
            end = i === 0 || i === n
          bar(i % 3 === 0 ? white : pearl, p, q, end ? 0.147 : 0.05, lit)
          if (i < n) {
            bar(white, p, curve(i + 1, j, 0), j === 0 ? 0.172 : 0.05, lit)
            if (j < steps - 1) bar(white, p, curve(i + 1, j + 1, 0), 0.042, lit)
            if (j < steps * 0.55) bar(ivory, curve(i + 1, j, 0), q, 0.032, lit)
          }
          if (i % 2 === 0) {
            bar(white, curve(i, j, 1), curve(i, j + 1, 1), end ? 0.13 : 0.048, lit)
            bar(pearl, p, curve(i, j + 1, 1), end ? 0.066 : 0.033, lit)
            if (j === 0 || end) bar(white, p, curve(i, j, 1), 0.087, lit)
            if (i < n && j % 2 === 0) bar(pearl, curve(i, j, 1), curve(i + 2, j, 1), 0.039, lit)
          }
        }
      }
      // A second set of spars fans out from the mast into the roof behind.
      const peak = curve(0, steps, 0)
      bar(pearl, peak, curve(0, steps, 1), 0.15, lit, 'flat')
      for (let i = -4; i <= 4; i++) {
        const foot = V(x + span * i * 0.105, 7.64, z + depth + 6.5 - 3 * (i / 4) ** 2)
        cyl(metal, foot.x, 7.54, foot.z, 0.23, 0.25)
        bar(pearl, peak, foot, Math.abs(i) === 4 ? 0.118 : 0.05, lit)
      }
      for (let s of [-1, 1]) {
        const b = curve(s === 1 ? n : 0, 0, 0)
        box(ivory, b.x, (b.y - 0.22) / 2, b.z + 0.16, 0.42, b.y - 0.22, 0.79)
        box(metal, b.x, b.y - 0.2, b.z + 0.16, 0.56, 0.18, 0.88)
        box(pearl, b.x + 0.14 * s, b.y - 0.072, b.z + 0.21, 0.84, 0.19, 1.03)
        const foot = curve(s === 1 ? n : 0, 0, 1)
        bar(white, foot, V(foot.x, b.y, foot.z), 0.13, lit, 'flat')
        box(steel, b.x, 0.55, b.z, 1.2, 1.09, 1.24)
      }
    }
    sail(50, 94.25, 28.2, 26.8, 14.97, -0.48)
    sail(28.32, 93.35, 14, 15.6, 12.38, -0.82)
    sail(71.68, 93.35, 14, 15.6, 12.38, 0.82)
    finish('Maritime Museum • white space frame', true)
  }

  // The north skyline has an atlas of custom day/night façades. Geometry
  // supplies the silhouette and genuine depth and the atlas preserves the
  // small balcony rails and window lighting all the way to the horizon.
  const offices = canvas(1536, 1536),
    windows = canvas(1536, 1536),
    cell = 256
  const facade = [],
    uv = [],
    windowHues = ['#ffd797', '#fff7da', '#b9d8ed', '#f3b95a', '#bfeaff']
  function paint(c, x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  windows.fillStyle = '#000'
  windows.fillRect(0, 0, 1536, 1536)
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 6; i++) {
      const x = i * cell,
        y = j * cell
      const stone = ['#dddbce', '#d7d6d1', '#c7d5de', '#959998', '#a69789', '#e4e2d7'][i]
      const style = [0, 1, 2, 2, 0, 1][i]
      paint(offices, x, y, cell, cell, stone)
      const rows = [4, 7, 11, 15, 20, 27][j],
        cols = [7, 8, 10, 9, 10, 12][j]
      const cw = 244 / cols,
        ch = 247 / rows
      for (let k = 0; k < rows; k++) {
        const yc = y + 4 + k * ch
        if (style === 1) paint(offices, x + 2, yc, 252, ch * 0.72, '#222e39')
        for (let l = 0; l < cols; l++) {
          const coverage = style === 0 ? 0.68 : style === 1 ? 0.9 : 0.96
          const wx = x + 6 + (l + 0.5 - coverage * 0.5) * cw,
            wy = yc + ch * 0.06
          const ww = cw * coverage,
            wh = ch * (style === 0 ? 0.62 : style === 1 ? 0.71 : 0.88)
          const base = pick(
            style === 2
              ? ['#3c5768', '#527381', '#738b9e', '#426171', '#5d7787']
              : ['#2b3943', '#2b3c47', '#4a5d68', '#596c76', '#617785', '#3f4e56', '#52636f'],
          )
          paint(offices, wx, wy, ww, wh, base)
          paint(offices, wx, wy, ww, wh * 0.28, 'rgba(22,24,29,.4)')
          if (rand() > 0.65) paint(offices, wx + ww * 0.55, wy, ww * 0.45, wh, 'rgba(241,230,213,.53)')
          paint(offices, wx + ww * 0.48, wy, Math.max(0.55, ww * 0.06), wh, 'rgba(22,31,39,.44)')
          if (rand() > 0.67) paint(windows, wx, wy, ww, wh, pick(windowHues))
        }
        if (style === 1) {
          paint(offices, x + 3, yc + ch * 0.58, 250, ch * 0.21, 'rgba(160,185,193,.68)')
          paint(offices, x, yc + ch * 0.75, 256, ch * 0.15, '#ecedea')
          paint(offices, x, yc + ch * 0.9, 256, ch * 0.09, '#a1a9af')
        }
        if (style === 2) paint(offices, x + 3, yc + ch * 0.93, 250, ch * 0.061, '#b9c8cf')
      }
      if (style === 2) for (let k = 0; k < 5; k++) paint(offices, x + k * 62.5, y + 1, 4, 254, '#d0d4d4')
      if (style === 0) for (let k = 0; k < 2; k++) paint(offices, x + 3 + 239 * k, y + 1, 9, 254, 'rgba(7,32,52,.1)')
    }
  function panel(a, b, h, i, j) {
    const l = (i * 256 + 2) / 1536,
      r = ((i + 1) * 256 - 2) / 1536,
      t = 1 - (j * 256 + 2) / 1536,
      d = 1 - ((j + 1) * 256 - 2) / 1536
    const g = (p, y, u, v) => {
      facade.push(p[0], y, p[1])
      uv.push(u, v)
    }
    g(a, 0, l, d)
    g(b, 0, r, d)
    g(b, h, r, t)
    g(b, h, r, t)
    g(a, h, l, t)
    g(a, 0, l, d)
  }
  function building(x, z, w, d, h, choice) {
    // Reserve a continuous corridor on the quays for the viaduct.
    if (x < -162 && z < 80 && z > -64) {
      const mid = x < -240 ? 10 : x < -193 ? 16 : 22
      if (Math.abs(z - mid) < 11 + d * 0.5 && x !== -194 && x !== -220) return
    }
    const a = [x + w * 0.5, z - d * 0.5],
      b = [x - w * 0.5, z - d * 0.5],
      c = [x - w * 0.5, z + d * 0.5],
      e = [x + w * 0.5, z + d * 0.5]
    const i = choice ?? Math.floor(rand() * 6)
    const j = h < 12 ? 0 : h < 21 ? 1 : h < 32 ? 2 : h < 44 ? 3 : h < 59 ? 4 : 5
    const masonry = pick([0xdadad1, 0xd6d5d1, 0xc6cbd0, 0xb2b4b2, 0x9f9b95])
    const eave = h - 0.495
    panel(a, b, eave, i, j)
    panel(b, c, eave, i, j)
    panel(c, e, eave, i, j)
    panel(e, a, eave, i, j)
    box(masonry, x, h + 0.155, z, w + 0.27, 0.33, d + 0.27)
    box(steel, x, h - 0.245, z, w + 0.06, 0.5, d + 0.06)
    box(masonry, x + w * (rand() - 0.5) * 0.45, h + 1.02, z - 0.17 * d, w * 0.39, 1.93, d * 0.34)
    if (h > 25) {
      box(0x8c96a0, x, h + 1, z + 0.24 * d, w * 0.52, 1.3, d * 0.21)
      bar(steel, V(x - 0.12 * w, h + 1, z + 0.24 * d), V(x - 0.12 * w, h + 4.72, z + 0.24 * d), 0.084)
      if (rand() > 0.44) box(0xff3111, x - 0.12 * w, h + 4.73, z + 0.24 * d, 0.29, 0.24, 0.29, null, signal)
    }
  }
  // Keep the fixed skyline seed stable when replacing the hotel lot.
  for (let i = 0; i < 220; i++) rand()
  // Paired residential towers and harbour landmarks on the east bank.
  for (let x of [-194, -220]) {
    building(x, 61, 20.4, 26.3, x === -194 ? 43 : 39, 1)
    box(pearl, x, 3.27, 61, 23, 6.54, 33)
    for (let k = 0; k < 6; k++) box(0x293946, x + 11.55, 3.53, 47.5 + k * 5.16, 0.25, 3.3, 3.95)
    for (let k = 0; k <= 3; k++) box(0xe4e6e2, x + 10.43, 23, 48.06 + k * 8.63, 0.56, 39, 0.35)
  }
  const towerX = -202,
    towerZ = 117
  building(towerX, towerZ, 16.2, 18.4, 24, 0)
  box(0x3c6483, towerX, 36.6, towerZ, 4.37, 24, 4.37)
  for (let s of [-1, 1]) box(metal, towerX + s * 2.22, 37, towerZ, 0.33, 25, 5)
  for (let i = 0; i < 5; i++) cyl(i % 2 === 0 ? blue : metal, towerX, 49 + i * 0.72, towerZ, 2.58, 0.645)
  bar(steel, V(towerX, 51.9, towerZ), V(towerX, 54.88, towerZ), 0.098)
  building(-177, 161, 23.02, 21.28, 37, 2)
  box(steel, -177, 38, 161, 13, 4.2, 15)
  box(0xa2abb0, -177, 40.76, 161, 21, 0.81, 24)
  // Open steel stair tower on the wharf.
  {
    const x = -162,
      z = 121
    for (let s of [-1, 1])
      for (let k of [-1, 1]) bar(0x87949d, V(x + s * 1.8, 0, z + k * 1.8), V(x + s * 1.8, 44, z + k * 1.8), 0.207)
    for (let i = 0; i < 10; i++) {
      const y = 4.17 * i + 1.4
      box(steel, x, y, z, 5.57, 0.431, 5.57)
      const s = i % 2 ? 1 : -1
      bar(metal, V(x + 1.76, y, z + s * 1.72), V(x + 1.76, y + 4.17, z - s * 1.72), 0.278)
      bar(ivory, V(x + 1.76, y + 1, z + s * 1.72), V(x + 1.76, y + 5.17, z - s * 1.72), 0.069)
    }
    box(steel, x, 43.2, z, 5.8, 1.44, 5.8)
    box(pearl, x, 44.15, z, 6, 0.29, 6)
  }
  // Piers extend under the harbour buildings and below the water line.
  box(0x7b7770, -230, -1.34, -81, 77, 2.65, 53)
  box(0xb0ada3, -230, 0.03, -107.4, 77, 0.27, 0.45)
  box(0x827d76, -184, -1.31, -61, 20, 2.58, 12.8)
  box(0x907f76, 0, -1.65, 279, 708, 3.24, 150)
  box(0x828890, -363, -1.59, 40, 180, 3.08, 133)
  box(0x798184, 300, -1.62, 180, 220, 3.13, 94)
  for (let i = 0; i < 6; i++) {
    building(-312 - i * 20, -3 - i * 3, 17, 17, 23 + (i % 3) * 8)
    building(298 + i * 20, 154, 18, 16, 24 + i * 2)
  }
  // Layered streets. The near banks leave openings down to the waterline.
  for (let j = 0; j < 3; j++) {
    let x = -310
    while (x < 306) {
      const w = 8 + rand() * 15,
        h = 8 + rand() * (j === 0 ? 26 : 41)
      const z = 213 + j * 38 + rand() * 9
      if (j !== 0 || ((x + w * 0.5 < 56 || x - w * 0.5 > 89) && x - w * 0.5 > -159))
        building(x, z, w, 15 + rand() * 9, h)
      x += w + 4.65
    }
  }
  for (let z = -88; z < 183; z += 21.5) {
    building(-252 + rand() * 8, z, 20, 15 + rand() * 5, 15 + 38 * rand())
    if (z < 36 || z > 143) building(-208 + rand() * 5, z, 19, 16, 14 + rand() * 29)
  }
  for (let z = -54; z <= 132; z += 17.12) {
    if (z > 0 && z < 96) continue
    building(-184, z, 15, 12, 8 + 22 * rand())
  }
  for (let x = -77; x < 229; x += 18.5) building(x, 148 + rand() * 5.5, 12 + 4 * rand(), 14, 5 + rand() * 10)
  for (let i = 0; i < 12; i++) building(-140 + i * 23.7, 314, 18, 21, 26 + rand() * 42)
  {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(facade, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    const m = new T.MeshLambertMaterial({ map: map(offices), emissiveMap: map(windows), emissive: 0xffecb4 })
    const city = new T.Mesh(geo, m)
    labels.push(m)
    city.name = 'Harbour city • offices and apartments'
    group.add(city)
  }
  finish('Kobe skyline • penthouses, windows & antennas')

  // Both levels follow the same civil alignment. Cross sections are joined at shared
  // stations all the way around the bend to the eastern wharves.
  const roads = new T.CatmullRomCurve3([
    V(-446, 0, 8),
    V(-260, 0, 10),
    V(-197, 0, 18),
    V(-158, 0, 30),
    V(-134, 0, 57),
    V(-121, 0, 100),
    V(-110, 0, 139),
    V(-85, 0, 166),
    V(-47, 0, 176),
    V(67, 0, 178),
    V(208, 0, 176),
    V(390, 0, 188),
  ])
  roads.arcLengthDivisions = 1100
  const curveLength = roads.getLength(),
    bays = Math.ceil(curveLength / 27),
    segments = bays * 8
  function roadAt(u, deck) {
    const p = roads.getPointAt(u),
      a = roads.getTangentAt(u)
    const normal = V(a.z, 0, -a.x)
    p.addScaledVector(normal, deck ? -2.42 : 2.9)
    p.y = deck ? 16.9 + 0.82 * sin(u * 7.2) : 8.25 + 0.52 * sin(u * 13.1)
    return { p, normal, yaw: Math.atan2(a.x, a.z) }
  }
  const girder = [],
    shading = []
  const point = (a, x, y) => a.p.clone().addScaledVector(a.normal, x).addScaledVector(up, y)
  const face = (a, b, c, d, hue) => {
    const col = new T.Color(hue)
    for (const p of [a, b, c, a, c, d]) {
      girder.push(p.x, p.y, p.z)
      shading.push(col.r, col.g, col.b)
    }
  }
  for (let deck = 0; deck < 2; deck++) {
    const row = Array.from({ length: segments + 1 }, (_, i) => roadAt(i / segments, deck))
    const w = deck ? 4.64 : 5.02
    for (let i = 0; i < segments; i++) {
      const a = row[i],
        b = row[i + 1],
        q = qYaw(a.yaw)
      const haunch = (i) => Math.max(0, 1 - Math.min(i % 8, 8 - (i % 8)) / 2.4) ** 2 * 0.72
      const sweep = (color, x, h, X, H, dy = 0) =>
        face(
          point(a, x, h),
          point(b, x, h),
          point(b, X, H - haunch(i + 1) * dy),
          point(a, X, H - haunch(i) * dy),
          color,
        )
      // Build lane markings into the deck and make the barrier a single
      // joined profile, so distant pixels never choose between two skins.
      const asphalt = 0x52595b
      sweep(i % 2 ? asphalt : 0xf9ead0, -0.067, 0, 0.067, 0)
      const B = (x, h, j = i) => point(row[j], x, h - haunch(j))
      face(B(-w + 0.38, -1.83), B(w - 0.38, -1.83), B(w - 0.38, -1.83, i + 1), B(-w + 0.38, -1.83, i + 1), 0x654e49)
      for (let s of [-1, 1]) {
        const x = s * w,
          L = (col, o, y, r, v, k = 0) => sweep(col, x - s * o, y, x - s * r, v, k)
        L(0xdec3a6, 0, -0.36, 0, 0.04)
        L(0x665d56, 0, -0.36, 0.55, -0.36)
        L(0xd3987a, 0.55, -0.36, 0.55, -1.72, 1)
        L(0xa96657, 0.39, -0.305, 0.39, -0.456)
        L(0xc9d0cb, 0, 0.04, 0, 0.98)
        L(0x889696, 0, 0.98, 0, 1.035)
        L(0x6f7a80, 0.0, 1.035, 0.0, 1.14)
        L(0x555959, 0.0, 1.14, 0.32, 1.14)
        L(0x6c6963, 0.32, 1.14, 0.32, 0)
        L(asphalt, 0.32, 0, 0.42, 0)
        L(0xececcd, 0.42, 0, 0.56, 0)
        sweep(asphalt, x - s * 0.56, 0, s * 0.067, 0)
        for (const f of [0, 1]) {
          const x1 = x - s * (0.38 + f * 0.4)
          face(B(x1, -1.71), B(x1, -1.71, i + 1), B(x1, -1.87, i + 1), B(x1, -1.87), 0x914f43)
        }
        if (i % 2 === 0) {
          const p = point(a, x, 0.54)
          box(0x899397, p.x, p.y, p.z, 0.137, 1.13, 0.096, q)
        }
        if (s === 1 && i % 6 === 0) {
          const p = point(a, x, 1.07),
            tip = point(a, x - 1.12, 5.43)
          bar(0x6c7275, p, point(a, x, 5.04), 0.065)
          bar(0x6c7275, point(a, x, 5.04), tip, 0.067)
          box(ivory, tip.x, tip.y, tip.z, 0.78, 0.15, 0.29, q)
          box(0xffd8ab, tip.x, tip.y - 0.114, tip.z, 0.72, 0.078, 0.258, q, lamp)
        }
      }
      if (i % 8 === 0) {
        const h = a.p.y - 2.55
        const footing = deck ? -4.31 : 2.0
        const at = (off, y) => point(a, off, 0).setY(y)
        const put = (c, off, y, W, H, D) => {
          const p = at(off, y)
          box(c, p.x, p.y, p.z, W, H, D, q)
        }
        put(0xa2acac, footing, h * 0.5 - 1.36, 2.19, h + 0.6, 2.47)
        put(0x848f92, footing, -0.59, 4.72, 2.98, 4.97)
        put(0xa4aaaa, footing, 0.93, 4.9, 0.32, 5.1)
        put(0x788384, footing, 1.16, 3.45, 0.22, 3.48)
        put(0xb6bec0, 0, h - 0.95, w * 1.97, 1.32, 2.76)
        put(0x96a5a7, 0, h - 1.67, w * 1.85, 0.15, 2.69)
        for (let s of [-1, 1]) {
          put(0x3a4447, 3.15 * s, h - 0.161, 1.54, 0.356, 1.7)
          const x = footing + 1.07 * s,
            d = 3.78 * s
          if ((d - x) * s > 0.1) {
            for (const dz of [1.19, -1.19]) {
              const P = (u, Y) => at(u, Y).addScaledVector(V(sin(a.yaw), 0, cos(a.yaw)), dz)
              face(P(x, h - 1.62), P(d, h - 1.62), P(d, h - 1.81), P(x, h - 3.39), 0xa3afb2)
            }
          }
        }
      }
    }
  }
  const girdGeo = new T.BufferGeometry()
  girdGeo.setAttribute('position', new T.Float32BufferAttribute(girder, 3))
  girdGeo.setAttribute('color', new T.Float32BufferAttribute(shading, 3))
  girdGeo.computeVertexNormals()
  const ribbon = new T.Mesh(girdGeo, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
  ribbon.name = 'Hamate waterfront • continuous double deck'
  group.add(ribbon)
  finish('Waterfront viaduct • bearings, bents and lamps')
  // Road vehicles are built once and instanced. Vehicle motion follows
  // distance along the curve so that the trucks do not speed up on bends.
  const vehicleParts = []
  function vehicle(c, x, y, z, w, h, d, truck = false) {
    vehicleParts.push({ c, p: V(x, y, z), size: V(w, h, d), truck })
  }
  vehicle(0x657784, 0, 0.58, 0, 1.81, 0.44, 4.19)
  vehicle(0x7e979e, 0, 1.07, -0.14, 1.66, 0.63, 2.92)
  vehicle(0xf7f7ed, 0, 1.46, -0.14, 1.73, 0.12, 2.86)
  vehicle(0xcad5dc, 0, 0.96, 1.673, 1.85, 0.24, 0.79)
  vehicle(0xa0161b, 0, 0.81, -2.08, 1.65, 0.192, 0.088)
  vehicle(0xedf9fa, 0, 0.84, 2.08, 1.65, 0.188, 0.122)
  for (let s of [-1, 1]) for (let a of [-1, 1]) vehicle(0x1d2525, 0.82 * s, 0.34, 1.39 * a, 0.29, 0.61, 0.61)
  vehicle(0x3e4548, 0, 0.73, 0, 2.12, 0.42, 8.29, true)
  vehicle(0xb9c7ce, 0, 1.91, -1.03, 2.27, 2.21, 6.46, true)
  vehicle(0x647d83, 0, 1.225, 3.243, 2.28, 0.89, 1.98, true)
  vehicle(0x243748, 0, 2.055, 3.28, 2.32, 0.77, 1.9, true)
  vehicle(ivory, 0, 2.545, 3.28, 2.38, 0.21, 1.96, true)
  vehicle(0xfff8b9, 0, 0.95, 4.23, 2.32, 0.24, 0.135, true)
  for (let s of [-1, 1]) for (let a of [-3.16, -2.04, 3.26]) vehicle(0x1f272a, s, 0.46, a, 0.39, 0.92, 0.91, true)
  const traffic = []
  const trafficPaint = [0xf3f9fa, 0xd7cfc0, 0xf8f7f1, 0x478380, 0xac483e, 0x7a909e, 0x596a77]
  let parts = 0
  for (let i = 0; i < 32; i++) {
    const truck = i % 5 === 1 || i % 7 === 3,
      deck = (i >> 1) % 2,
      sign = i % 2 === 0 ? 1 : -1
    const list = vehicleParts.filter((v) => v.truck === truck)
    traffic.push({ deck, sign, list, phase: i / 32, speed: 12.8 + deck * 1.63, color: pick(trafficPaint) })
    parts += list.length
  }
  const vehicles = new T.InstancedMesh(meshes.cube, generic, parts)
  vehicles.name = 'Local traffic • expressway'
  vehicles.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const trans = new T.Matrix4(),
    carPos = new T.Vector3()
  function drive(t, setup = false) {
    let idx = 0
    for (const { deck, sign, list, phase, speed, color } of traffic) {
      const u = T.MathUtils.euclideanModulo(phase + (t * speed * sign) / curveLength, 1)
      const a = roadAt(u, deck),
        q = qYaw(a.yaw + (sign < 0 ? pi : 0))
      a.p.addScaledVector(a.normal, sign * 1.995)
      for (const part of list) {
        carPos.copy(part.p).applyQuaternion(q).add(a.p)
        vehicles.setMatrixAt(idx, trans.compose(carPos, q, part.size))
        if (setup) vehicles.setColorAt(idx, new T.Color(part.c === 0x657784 || part.c === 0xb9c7ce ? color : part.c))
        idx++
      }
    }
    vehicles.instanceMatrix.needsUpdate = true
  }
  drive(0, true)
  vehicles.boundingSphere = new T.Sphere(V(-24, 12, 71), 531)
  group.add(vehicles)

  // The service wharf and a small flotilla are on the far side of the inlet.
  box(0x5f6564, -157.5, -0.84, 74, 1.37, 2.49, 115)
  box(0xb9b7ac, -157.5, 0.48, 74, 2.07, 0.236, 115)
  for (let i = 0; i < 36; i++) {
    const z = 18.55 + i * 3.12
    box(i % 2 === 0 ? 0xd1a045 : 0x1f292e, -156.51, 0.59, z, 0.38, 0.153, 3.14)
    box(0x283234, -156.65, -0.4, z, 0.51, 1.43, 0.55)
    if (i % 4 === 0) box(0x42464a, -156.85, 0.83, z, 0.417, 0.53, 0.39)
  }
  box(steel, -148, -0.5, 50, 17.7, 1.68, 2.36)
  box(0xb5c1c3, -148, 0.46, 50, 17.92, 0.23, 2.43)
  finish('Service quay')
  for (const [x, z, paint] of [
    [-152, 62, 0x1b3544],
    [-150.3, 84, 0x394656],
    [-143, 63.8, 0x9b3d31],
  ]) {
    box(0x263031, x, -0.79, z, 5.41, 0.87, 14.25)
    box(paint, x, -0.14, z, 5.28, 0.61, 14.65)
    box(ivory, x, 0.294, z, 5.41, 0.18, 14.71)
    box(pearl, x, 1.13, z - 0.77, 3.31, 1.63, 7.18)
    box(0x223f4b, x, 2.23, z - 1.99, 3.24, 1.47, 4.38)
    box(white, x, 2.98, z - 1.99, 3.72, 0.24, 4.85)
    box(white, x, 1.75, z - 2.01, 3.79, 0.17, 5.09)
    bar(metal, V(x, 3, z - 1.65), V(x, 6.39, z - 1.81), 0.098)
    box(white, x, 5.52, z - 1.77, 2.45, 0.122, 0.18)
    for (let s of [-1, 1]) {
      for (let j = -4; j <= 4; j++) {
        const a = V(x + s * 2.48, 0.33, z + j * 1.64)
        bar(pearl, a, a.clone().setY(1.04), 0.042)
        if (j < 4) bar(pearl, a.clone().setY(1.04), a.clone().add(V(0, 0.71, 1.64)), 0.05)
        if (j % 2 === 0) box(graphite, x + s * 2.75, -0.025, a.z, 0.35, 0.68, 0.62)
      }
      for (let j = 0; j < 4; j++) box(white, x + s * 1.66, 2.32, z - 4.1 + 1.38 * j, 0.17, 1.13, 0.11)
      box(blue, x + s * 1.66, 1.287, z - 0.77, 0.19, 0.486, 6.02)
    }
    box(0xb12b1d, x, 2.24, z + 1.867, 0.99, 1.5, 0.93)
  }
  finish('Pilot boats')
  function update(t, dt, day = 1) {
    const night = 1 - T.MathUtils.smoothstep(day, 0.04, 0.66)
    const dusk = 1 - T.MathUtils.smoothstep(day, 0.11, 0.87)
    vermilion.emissiveIntensity = 0.026 + 0.36 * night
    lit.emissiveIntensity = 0.04 + 0.42 * night
    lamp.emissiveIntensity = 0.013 + 1.55 * night
    signal.emissiveIntensity = 0.13 + 1.58 * dusk * (0.3 + 0.7 * (0.5 + 0.5 * sin(3.8 * t)) ** 4)
    for (const m of labels) m.emissiveIntensity = night * 0.973
    drive(t)
  }
  update(0, 0, 1)
  return { group, update, obstacles }
}
