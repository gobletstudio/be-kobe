import * as T from 'three'
import { lawns as gameAreas } from './viewing.js'
import { seatMaker } from './seats.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { materialMap, planeUV, randomize } from './surfaces.js'

// Small changes in the bedding and quartz grains stay visible at walking height.
function graniteMap(lite) {
  const n = lite ? 256 : 512,
    rng = randomize(695)
  return materialMap(
    n,
    (c) => {
      c.fillStyle = '#e3e0d9'
      c.fillRect(0, 0, n, n)
      for (let i = 0; i < n * n * 0.096; i++) {
        const x = rng() * n,
          y = rng() * n,
          w = 0.45 + rng() * 1.37
        c.fillStyle = rng() > 0.44 ? 'rgba(86,78,68,.32)' : 'rgba(255,255,255,.64)'
        c.beginPath()
        c.ellipse(x, y, w * 1.26, w * 0.71, rng() * Math.PI, 0, 2 * Math.PI)
        c.fill()
      }
      for (let i = 0; i < n * 1.5; i++) {
        const x = rng() * n,
          y = rng() * n,
          w = 1 + rng() * 11
        c.fillStyle = rng() > 0.5 ? 'rgba(100,94,83,.082)' : 'rgba(255,255,255,.19)'
        c.fillRect(x, y, w, 0.7)
      }
    },
    22,
  )
}

// A small botanical atlas. Every cutout is a connected spray of twigs and
// individual leaves. Only the four silhouettes are shared between trees.
function canopyAtlas(r, lite) {
  const sheet = document.createElement('canvas')
  const k = lite ? 384 : 512
  sheet.width = sheet.height = k * 2
  const c = sheet.getContext('2d')
  c.scale(k / 512, k / 512)
  for (let tile = 0; tile < 4; tile++) {
    c.save()
    c.translate((tile & 1) * 512, (tile >> 1) * 512)
    c.beginPath()
    c.rect(4, 4, 504, 504)
    c.clip()
    const leaves = []
    function spray(x, y, angle, length, width, n, round) {
      let dx = Math.sin(angle) * length,
        dy = -Math.cos(angle) * length
      const curve = r(-0.14, 0.14) * length
      const px = (u) => x + dx * u - curve * Math.cos(angle) * u * (1 - u)
      const py = (u) => y + dy * u - curve * Math.sin(angle) * u * (1 - u)
      c.lineCap = 'round'
      c.strokeStyle = '#8f7852'
      c.lineWidth = width
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(
        x + dx * 0.5 - curve * Math.cos(angle) * 0.5,
        y + dy * 0.5 - curve * Math.sin(angle) * 0.5,
        x + dx,
        y + dy,
      )
      c.stroke()
      for (let j = 0; j < n; j++) {
        const u = 0.1 + (0.9 * (j + r(0, 0.55))) / n
        const side = j % 2 ? 1 : -1
        const a = angle + side * r(0.61, 1.46) * (1 - u * 0.25)
        if (round > 0) {
          const l = length * r(0.28, 0.51) * (1 - 0.5 * u * u)
          spray(px(u), py(u), a, l, width * 0.44, 9, round - 1)
        }
        const scale = r(21, 36) * (1 - 0.23 * u)
        leaves.push([px(u), py(u), a, scale, r(0.38, 0.68), r(0.56, 1.28)])
      }
      leaves.push([x + dx, y + dy, angle, r(27, 40), 0.51, r(0.8, 1.24)])
    }
    const length = tile % 2 === 0 ? 400 : 350
    spray(255, 503, r(-0.1, 0.1), length, 5.5, 12, 1)
    for (const dir of [-1, 1]) {
      spray(256, 439, dir * r(0.32, 0.52), r(263, 352), 4.6, 9, 1)
      spray(249, 425, dir * r(0.85, 1.21), r(177, 221), 3.7, 7, 1)
    }
    for (const [x, y, a, l, w, value] of leaves) {
      c.save()
      c.translate(x, y)
      c.rotate(a - Math.PI / 2)
      let lum = Math.min(255, 204 * value * (1.08 - y * 0.00031))
      c.beginPath()
      c.moveTo(-1, 0)
      c.bezierCurveTo(l * 0.25, -l * w * 0.69, l * 0.57, -l * w * 0.57, l, 0)
      c.bezierCurveTo(l * 0.69, l * w * 0.41, l * 0.29, l * w * 0.79, -1, 0)
      c.fillStyle = 'rgb(' + lum + ',' + Math.min(255, lum * 1.055) + ',' + lum * 0.88 + ')'
      c.fill()
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(l * 0.57, 0.84, l * 0.9, 0.3)
      for (let j = 1; j <= 3; j++)
        for (let s of [-1, 1]) {
          c.moveTo(l * j * 0.18, 0.18)
          c.lineTo(l * (j * 0.18 + 0.18), s * l * w * (0.29 - j * 0.042))
        }
      c.strokeStyle = 'rgba(255,255,201,.38)'
      c.lineWidth = 0.96
      c.stroke()
      c.restore()
    }
    c.restore()
  }
  // Extend the leaf colours into empty texels to avoid black mip-map fringes.
  const src = c.getImageData(0, 0, sheet.width, sheet.height)
  for (let i = 0; i < src.data.length; i += 4)
    if (!src.data[i + 3]) {
      src.data[i] = 169
      src.data[i + 1] = 181
      src.data[i + 2] = 141
    }
  c.putImageData(src, 0, 0)
  const t = new T.CanvasTexture(sheet)
  t.anisotropy = 4
  t.colorSpace = T.SRGBColorSpace
  return t
}

function lawnTexture(r, lite) {
  const size = lite ? 512 : 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const field = new Float32Array(size * size)
  // Periodic value noise in several bands gives a mottled, uneven lawn.
  for (const [n, weight] of [
    [5, 18],
    [14, 12],
    [47, 9],
    [100, 11],
    [236, 14],
  ]) {
    const grid = Float32Array.from({ length: n * n }, () => r(-1, 1) * weight)
    for (let y = 0; y < size; y++) {
      let v = (y * n) / size,
        iy = v | 0
      v -= iy
      v = v * v * (3 - 2 * v)
      let y0 = iy * n,
        y1 = ((iy + 1) % n) * n
      for (let x = 0; x < size; x++) {
        let u = (x * n) / size,
          i = u | 0
        u -= i
        u = u * u * (3 - 2 * u)
        const j = (i + 1) % n
        field[y * size + x] +=
          (1 - v) * ((1 - u) * grid[y0 + i] + u * grid[y0 + j]) + v * ((1 - u) * grid[y1 + i] + u * grid[y1 + j])
      }
    }
  }
  const img = ctx.createImageData(size, size)
  const d = img.data
  for (let p = 0; p < field.length; p++) {
    const n = field[p],
      v = n + r(-18, 18),
      k = Math.max(0, n)
    d[p * 4] = 118 + v * 1.05 + k * 0.55
    d[p * 4 + 1] = 143 + v * 0.87
    d[p * 4 + 2] = 76 + v * 0.64
    d[p * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  for (const color of ['#2f4a17', '#d8d698', '#afbd5d', '#445623']) {
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.37
    ctx.lineWidth = 0.75
    for (let j = 0; j < 16; j++) {
      ctx.beginPath()
      for (let i = 0; i < (lite ? 490 : 1600); i++) {
        const x = r(0, size),
          y = r(0, size)
        ctx.moveTo(x, y)
        ctx.lineTo(x + r(-3, 3), y + r(-3, 3))
      }
      ctx.stroke()
    }
  }
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}

function radial() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, v] of [
    [0, 1],
    [0.22, 0.78],
    [0.53, 0.34],
    [0.85, 0.05],
    [1, 0],
  ])
    g.addColorStop(p, 'rgba(255,255,255,' + v + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}

function treeBark() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const ctx = c.getContext('2d')
  const im = ctx.createImageData(128, 256)
  const p = im.data
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 128; x++) {
      const u = x * 0.0490873852,
        v = y * 0.0245436926
      const d = u + 0.055 * Math.sin(v * 2 + u * 4) + 0.034 * Math.cos(v * 3 - u * 9) + 0.018 * Math.sin(v * 4 + u * 8)
      const val =
        213 +
        16 * Math.cos(d * 9) +
        22 * Math.sin(d * 23) +
        15 * Math.cos(d * 33 + v * 3) +
        21 * Math.sin((y * 131 + x * 74) * 0.234)
      const i = (y * 128 + x) * 4
      p[i] = val
      p[i + 1] = val
      p[i + 2] = val
      p[i + 3] = 255
    }
  ctx.putImageData(im, 0, 0)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  t.wrapT = t.wrapS = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    vertexColors: true,
    color: 0xfffdfb,
    map: t,
    bumpMap: t,
    bumpScale: 0.008,
    roughness: 0.91,
  })
}

export function makePark(lite = false) {
  const group = new T.Group(),
    obstacles = []
  group.name = 'Meriken Park • coastal lawns and groves'
  const tau = Math.PI * 2,
    V = (x, y, z) => new T.Vector3(x, y, z)
  let seed = 9768657
  const r = (a = 0, b = 1) => a + (b - a) * ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const choose = (a) => a[Math.floor(r(0, a.length))]
  const clock = { value: 0 }
  const ao = radial(),
    grassMap = lawnTexture(r, lite)
  const solid = new T.MeshLambertMaterial()
  const lawnMat = new T.MeshLambertMaterial({ map: grassMap })
  const shadow = new T.MeshBasicMaterial({
    map: ao,
    color: 0x1d200e,
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
  })
  const glow = new T.MeshBasicMaterial({
    map: ao,
    transparent: true,
    blending: T.AdditiveBlending,
    color: 0xffb45b,
    depthWrite: false,
    opacity: 0,
  })
  const glass = new T.MeshLambertMaterial({ color: 0xfff2d6, emissive: 0xffcc76, emissiveIntensity: 0 })
  const halo = new T.MeshBasicMaterial({
    map: ao,
    transparent: true,
    blending: T.AdditiveBlending,
    color: 0xffc878,
    depthWrite: false,
    opacity: 0,
  })
  halo.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x, instanceMatrix[1].y);
      gl_Position=projectionMatrix*mvPosition;
    `,
    )
  }
  const batches = {}
  function make(key, geometry, material = solid, cast = true, receive = true) {
    batches[key] = { geometry, material, cast, receive, arr: [] }
  }

  make('lamp', new T.CylinderGeometry(1, 1, 1, 9, 1, true))
  make('branch', new T.CylinderGeometry(1, 1, 1, 10))
  make('bulb', new T.SphereGeometry(1, 10, 7), glass, false, false)
  make('shade', new T.PlaneGeometry(), shadow, false, false)
  make('glow', new T.PlaneGeometry(), glow, false, false)
  make('halo', new T.PlaneGeometry(), halo, false, false)
  make('pavement', new T.BoxGeometry(), solid, false, true)
  const obj = new T.Object3D(),
    up = V(0, 1, 0)
  function part(k, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    obj.position.set(x, y, z)
    obj.scale.set(sx, sy, sz)
    if (rx.isVector3) obj.quaternion.setFromUnitVectors(up, rx)
    else obj.rotation.set(rx, ry, rz)
    obj.updateMatrix()
    batches[k].arr.push(obj.matrix.clone(), new T.Color(col))
  }

  function pole(x, y, z, r, h, color) {
    part('lamp', color, x, y, z, r, h, r)
  }
  function stick(a, b, radius, col, kind = 'branch') {
    const d = b.clone().sub(a),
      l = d.length(),
      m = a.clone().lerp(b, 0.5)
    part(kind, col, m.x, m.y, m.z, radius, l, radius, d.normalize())
  }
  function shade(x, z, w, d, top = 0.069) {
    part('shade', 0xffffff, x, top, z, w, d, 1, -Math.PI / 2)
  }
  function block(x, z, w, d) {
    obstacles.push([x - w * 0.5 - 0.27, x + w * 0.5 + 0.27, z - d * 0.5 - 0.27, z + d * 0.5 + 0.27])
  }
  const granite = graniteMap(lite)
  const lawns = [],
    edging = []
  function lawn(x0, x1, z0, z1, radius = 2.2) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    const rect = (w, d, R, y, grass) => {
      const s = new T.Shape(),
        a = w * 0.5,
        b = d * 0.5
      s.moveTo(-a + R, -b)
      s.lineTo(a - R, -b)
      s.quadraticCurveTo(a, -b, a, -b + R)
      s.lineTo(a, b - R)
      s.quadraticCurveTo(a, b, a - R, b)
      s.lineTo(-a + R, b)
      s.quadraticCurveTo(-a, b, -a, b - R)
      s.lineTo(-a, -b + R)
      s.quadraticCurveTo(-a, -b, -a + R, -b)
      const base = grass ? 0.026 : -0.026
      const g = new T.ExtrudeGeometry(s, { depth: y - base, bevelEnabled: false, curveSegments: 8 })
      g.rotateX(-Math.PI / 2)
      g.translate(x, base, z)
      if (grass) {
        const { uv, position: p } = g.attributes
        for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 7.4, p.getZ(i) / 7.4)
      }
      if (grass) lawns.push(g)
      else edging.push(planeUV(g, 0.76))
    }
    rect(x1 - x0, z1 - z0, radius, 0.044, false)
    rect(x1 - x0 - 0.34, z1 - z0 - 0.34, radius - 0.17, 0.051, true)
  }
  const edgeMat = new T.MeshLambertMaterial({ color: 0xe8dfcc, map: granite })
  const zones = [
    [-40, 14, 24, 46, 3.5],
    [-40, -17, 49, 69, 3],
    [-13.6, -6.6, 49, 69, 1.95],
    [-1.4, 14, 49, 69, 2.1],
    [17, 30.5, 14, 35, 1.75],
    [38.5, 69, 14, 35, 3.2],
    [-59, -45, 24, 67, 2.4],
    [-60, -32, 80, 100, 3.2],
    [-26, 10, 88, 108, 4],
    [19, 29, 49, 65, 2.4],
    [47, 72, 50, 64, 2.4],
  ]
  for (const a of zones) lawn(...a)
  for (const [shapes, material] of [
    [lawns, lawnMat],
    [edging, edgeMat],
  ]) {
    const mesh = new T.Mesh(mergeGeometries(shapes), material)
    mesh.receiveShadow = true
    group.add(mesh)
    for (const g of shapes) g.dispose()
  }
  // Cut the first and last stones parallel to the kerb. The short transition
  // at either end removes protruding triangular corners on diagonal trails.
  const trail = [],
    stones = []
  function slabs(x, z, X, Z, n, width, startGap = 0.205, endGap = 0.205) {
    const len = Math.hypot(X - x, Z - z),
      dx = (X - x) / len,
      dz = (Z - z) / len
    const horizontal = Math.abs(dx) > Math.abs(dz)
    const skew = horizontal ? -dz / dx : dx / dz
    const stretch = 1 / (horizontal ? Math.abs(dx) : Math.abs(dz))
    const a = startGap * stretch,
      b = len - endGap * stretch
    const pitch = (b - a) / n,
      gap = Math.min(0.105, pitch * 0.14)
    const half = width * 0.5
    trail.push({ x, z, dx, dz, half, len })
    function vertex(j, side, inset) {
      const blend = Math.max(0, 1 - Math.min(j, n - j) * 0.5)
      const s = side * half,
        u = a + j * pitch + inset + s * skew * blend
      return new T.Vector2(x + u * dx + s * dz, -z - u * dz + s * dx)
    }
    for (let j = 0; j < n; j++) {
      const front = j === 0 ? 0 : gap / 2,
        rear = j === n - 1 ? 0 : -gap / 2
      const shape = new T.Shape([
        vertex(j, -1, front),
        vertex(j, 1, front),
        vertex(j + 1, 1, rear),
        vertex(j + 1, -1, rear),
      ])
      const stone = new T.ExtrudeGeometry(shape, {
        depth: 0.041,
        bevelThickness: 0.008,
        bevelSize: 0.009,
        bevelSegments: 2,
      })
      stone.rotateX(-Math.PI / 2)
      stone.translate(0, 0.018, 0)
      planeUV(stone, 0.82)
      const { position: p } = stone.attributes
      const rgb = new Float32Array(p.count * 3)
      const color = new T.Color(choose([0xe4daca, 0xe7dfd5, 0xd7d2c5, 0xdcd6cb, 0xf0e9dd]))
      for (let i = 0; i < p.count; i++) {
        const k = 0.62 + 0.38 * T.MathUtils.smoothstep(p.getY(i), 0.047, 0.067)
        rgb[3 * i] = k * color.r
        rgb[3 * i + 1] = k * color.g
        rgb[3 * i + 2] = k * color.b
      }
      stone.setAttribute('color', new T.BufferAttribute(rgb, 3))
      stones.push(stone)
    }
  }
  slabs(-30.5, 24, -17.2, 46, 29, 1.38)
  slabs(-13.6, 52, -6.6, 55.55, 9, 1.18)
  slabs(-1.4, 58.19, 14, 66, 19, 1.18)
  slabs(21.4, 14, 28.3, 35, 24, 1.28)
  slabs(46.5, 14, 46.5, 19, 8, 2.17, 0.205, 0.065)
  for (let i = 0; i < 6; i++) r(0, 1) // Keep planting variations independent of the retired path.
  slabs(38.5, 26.8, 40, 26.8, 2, 1.92, 0.205, 0.065)
  const slabsMesh = new T.Mesh(
    mergeGeometries(stones),
    new T.MeshStandardMaterial({
      map: granite,
      bumpMap: granite,
      bumpScale: 0.004,
      roughness: 0.93,
      vertexColors: true,
    }),
  )
  slabsMesh.name = 'Park cut granite stepping stones'
  slabsMesh.receiveShadow = true
  group.add(slabsMesh)
  for (const shape of stones) shape.dispose()
  const seats = seatMaker(group, lite)
  const benches = []
  function bench(x, z, flip = false) {
    block(x, z, 2.35, 0.68)
    shade(x, z, 3.45, 1.47)
    benches.push({ x, z, bench: true, yaw: flip ? 0 : Math.PI })
    seats.place(x, z, flip)
    for (let i = 0; i < 8; i++) r() // Keep the original planting seed.
  }
  function lamp(x, z) {
    block(x, z, 0.25, 0.25)
    const white = 0xf6f3e8,
      iron = 0x59656b
    pole(x, 0.323, z, 0.134, 0.646, white)
    pole(x, 2.171, z, 0.057, 3.134, white)
    pole(x, 3.66, z, 0.087, 0.27, iron)
    pole(x, 3.858, z, 0.256, 0.082, white)
    pole(x, 3.805, z, 0.152, 0.084, white)
    pole(x, 0.066, z, 0.184, 0.122, iron)
    pole(x, 0.654, z, 0.148, 0.063, iron)
    shade(x, z, 1.43, 1.38)
    part('bulb', 0xffffff, x, 4.053, z, 0.207, 0.269, 0.207)
    part('halo', 0xffffff, x, 4.054, z, 2.25, 2.25, 1)
    part('glow', 0xffffff, x, 0.078, z, 9.8, 9.8, 1, -Math.PI / 2)
    for (const sign of [-1, 1]) {
      stick(V(x, 3.19, z), V(x + sign * 0.375, 3.673, z), 0.036, white)
      stick(V(x + sign * 0.375, 3.673, z), V(x + sign * 0.25, 3.876, z), 0.027, white)
    }
  }
  for (const x of [-60, -45, -30, -15.8, 16.25, 31.5, 47, 62, 76.25]) lamp(x, -1)
  for (const z of [22.94, 47.36, 69.9, 83.6]) {
    for (const x of [-43.15, -16, 15.8, 38.15, 73.61]) lamp(x, z)
  }
  for (const [x, z, flip] of [
    [-34, 22.9],
    [-8.8, 22.7],
    [7.65, 22.7],
    [20.5, 12.44],
    [27.6, 12.44],
    [41.82, 12.44],
    [56, 12.44],
    [68.3, 12.44],
    [-50, 22.7],
    [-39, 47.4, true],
    [-22, 47.4, true],
    [5, 47.4, true],
    [10, 47.4, true],
    [19.2, 47.6],
    [56.3, 48.5],
    [-34, 70.7, true],
    [-23, 70.7, true],
    [1.4, 70.7, true],
    [9.2, 70.7, true],
    [-39, 75.7],
    [52.3, 66.45],
    [59.5, 66.45],
  ])
    bench(x, z, flip)
  seats.finish()
  const foliage = canopyAtlas(r, lite)
  const sprays = { p: [], uv: [], idx: [], n: [], col: [], wind: [] }
  const tuft = { p: [], idx: [], n: [], col: [], wind: [] }
  const trees = []
  function foliageCard(base, dir, normal, color, w, phi) {
    const tile = Math.floor(r(0, 4)),
      u = (tile & 1) * 0.5,
      v = 0.5 - (tile >> 1) * 0.5
    const d = dir.clone().normalize()
    const tangent = V(Math.cos(phi), 0.25 * Math.sin(phi), Math.sin(phi))
    tangent.addScaledVector(d, -d.dot(tangent))
    if (tangent.lengthSq() < 0.001) tangent.set(1, 0, 0)
    tangent.normalize().multiplyScalar(w)
    const i = sprays.p.length / 3
    const q = r(0, tau)
    for (const b of [0, 1])
      for (const a of [-1, 1]) {
        const vertex = base
          .clone()
          .addScaledVector(dir, b)
          .addScaledVector(tangent, a * 0.5)
        const nn = normal
          .clone()
          .addScaledVector(tangent, a * 0.22)
          .addScaledVector(d, b * 0.22)
          .normalize()
        sprays.p.push(...vertex.toArray())
        sprays.n.push(...nn.toArray())
        sprays.col.push(
          ...color
            .clone()
            .multiplyScalar(0.72 + 0.41 * b)
            .toArray(),
        )
        sprays.wind.push((b * 0.93 + 0.25) * w, q)
        sprays.uv.push(u + (a < 0 ? 0.002 : 0.498), v + (b ? 0.498 : 0.002))
      }
    sprays.idx.push(i, i + 1, i + 3, i, i + 3, i + 2)
  }
  const palettes = [
    [0x5e8922, 0x739c34, 0x93b148, 0xb1cd57],
    [0x517737, 0x709449, 0x82a74e, 0x99b552],
    [0x416337, 0x588039, 0x80a644, 0x9cae39],
    [0x7c7f2c, 0x9e9735, 0xcdb33e, 0xddbf57],
    [0x923d1b, 0xb4571d, 0xdf6b20, 0xf09c34],
  ]
  // Each trunk has one continuous skin. Parallel transport avoids twisting
  // the grain when the next branch segment changes direction.
  const bark = { pos: [], norm: [], uv: [], index: [], rgb: [] }
  function limb(controls, col, sides, subdiv) {
    const curve = new T.CatmullRomCurve3(controls.map((p) => p[0]))
    const count = (controls.length - 1) * subdiv
    const dir = curve.getTangent(0),
      basis = V(0, 0, 1)
    if (Math.abs(dir.z) > 0.91) basis.set(1, 0, 0)
    let right = basis.cross(dir).normalize(),
      length = 0,
      last,
      first = bark.pos.length / 3
    const paint = new T.Color(col)
    for (let k = 0; k <= count; k++) {
      const t = k / count,
        j = Math.min(controls.length - 2, Math.floor(k / subdiv))
      const c = curve.getPoint(t),
        axis = curve.getTangent(t)
      if (last) length += last.distanceTo(c)
      last = c
      right.applyQuaternion(new T.Quaternion().setFromUnitVectors(dir, axis))
      dir.copy(axis)
      const around = V(0, 0, 0).crossVectors(axis, right).normalize()
      const rad = T.MathUtils.lerp(controls[j][1], controls[j + 1][1], k / subdiv - j)
      for (let i = 0; i <= sides; i++) {
        const a = (i * tau) / sides,
          grain = 1 + 0.042 * Math.sin(3 * a + length * 1.4) + 0.022 * Math.cos(a * 5 - length)
        const n = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(around, Math.sin(a))
        bark.pos.push(
          ...c
            .clone()
            .addScaledVector(n, rad * grain)
            .toArray(),
        )
        bark.norm.push(...n.addScaledVector(dir, 0.045).normalize().toArray())
        bark.uv.push(i / sides, length / Math.max(0.32, controls[0][1] * 6))
        const f = (0.67 + 0.33 * T.MathUtils.smoothstep(c.y, 0, 0.37)) * (0.88 + 0.12 * grain)
        bark.rgb.push(paint.r * f, paint.g * f, paint.b * f)
        const b = bark.pos.length / 3 - 1
        if (i && k) bark.index.push(b - sides - 2, b - sides - 1, b, b - sides - 2, b, b - 1)
      }
    }
    const end = first + count * (sides + 1)
    for (let i = 1; i < sides - 1; i++) bark.index.push(first, first + i + 1, first + i, end, end + i, end + i + 1)
  }
  function finishTrunks() {
    const g = new T.BufferGeometry()
    for (const [attr, data, stride] of [
      ['position', bark.pos, 3],
      ['normal', bark.norm, 3],
      ['uv', bark.uv, 2],
      ['color', bark.rgb, 3],
    ])
      g.setAttribute(attr, new T.Float32BufferAttribute(data, stride))
    g.setIndex(bark.index)
    const trunks = new T.Mesh(g, treeBark())
    trunks.castShadow = trunks.receiveShadow = true
    trunks.name = 'Sycamores · continuous trunks and boughs'
    group.add(trunks)
  }
  function tree(x, z, h, typ = 0, close = false) {
    const palette = palettes[typ],
      trunk = choose([0x655142, 0x594835, 0x514131, 0x695643])
    const root = V(x, 0.018, z),
      bend = r(-0.053, 0.053) * h
    block(x, z, h * 0.065, h * 0.065)
    shade(x, z, h * 0.69, h * 0.66)
    trees.push({ x, z, h })
    const crotch = V(x + bend * 0.48, h * 0.31, z + r(-0.014, 0.014) * h)
    const spine = [
      [root, h * 0.041],
      [root.clone().lerp(crotch, 0.08), h * 0.033],
      [root.clone().lerp(crotch, 0.52), h * 0.027],
      [crotch, h * 0.024],
    ]
    for (let j = 0; j < 4; j++) {
      const a = (j * tau) / 4 + r(-0.23, 0.23)
      limb(
        [
          [root.clone().lerp(crotch, 0.136), h * 0.019],
          [V(x + Math.cos(a) * h * 0.033, 0.082, z + Math.sin(a) * h * 0.033), h * 0.012],
          [V(x + Math.cos(a) * h * 0.064, 0.021, z + Math.sin(a) * h * 0.064), 0.008],
        ],
        trunk,
        7,
        2,
      )
    }
    const first = r(0, tau),
      n = close ? 10 : 8
    const sway = (r) => Math.sin(r * 4.8 + first) * 0.009 * h
    for (let j = 0; j < n; j++) {
      const f = j / (n - 1),
        az = first + 2.39 * j + r(-0.23, 0.23)
      const node = V(
        x + bend * (0.54 + f) + sway(f) + r(-0.005, 0.005) * h,
        h * (0.361 + f * 0.41),
        z + (crotch.z - z) + sway(f + 0.45) + r(-0.004, 0.004) * h,
      )
      spine.push([node, h * (0.023 - 0.018 * f)])
      const radius = h * r(0.16, 0.225) * (1 - 0.51 * f * f)
      const elbow = node.clone().add(V(Math.cos(az) * radius * 0.57, h * r(0.047, 0.106), Math.sin(az) * radius * 0.57))
      const baseRadius = h * (0.0135 - 0.008 * f)
      const tip = node.clone().add(V(Math.cos(az) * radius, h * r(0.104, 0.191), Math.sin(az) * radius))
      limb(
        [
          [node, baseRadius * 1.12],
          [node.clone().lerp(elbow, 0.38), baseRadius * 0.87],
          [elbow, baseRadius * 0.71],
          [tip, h * 0.0047],
        ],
        trunk,
        close ? 10 : 7,
        lite ? 1 : 2,
      )
      for (let k = -1; k <= 1; k++) {
        const a = az + k * r(0.78, 1.35)
        const len = h * r(0.047, 0.107) * (1 - 0.35 * f)
        const end = tip.clone().add(V(Math.cos(a) * len, h * r(0.008, 0.069), Math.sin(a) * len))
        limb(
          [
            [tip, h * 0.0041],
            [end, 0.004],
          ],
          trunk,
          5,
          1,
        )
        const num = close ? (lite ? 8 : 11) : lite ? 5 : 8
        for (let arm = 0; arm < num; arm++) {
          const angle = a + arm * 2.399
          const scale = h * r(0.172, 0.291),
            pitch = r(-0.54, 1.36)
          const horizontal = Math.cos(pitch) * scale
          const offset = V(Math.cos(angle) * horizontal, Math.sin(pitch) * scale, Math.sin(angle) * horizontal)
          const start = end.clone().lerp(tip, r(0, 0.9))
          const norm = V(
            Math.cos(angle) * 0.5 + 0.23 * Math.cos(az),
            0.84 + r(-0.2, 0.21),
            Math.sin(angle) * 0.5 + 0.23 * Math.sin(az),
          ).normalize()
          const tint = new T.Color(choose(palette)).multiplyScalar((0.82 + f * 0.51) * r(0.9, 1.32))
          if (pitch < 0) tint.multiplyScalar(0.8)
          foliageCard(start, offset, norm, tint, scale * r(0.94, 1.23), angle + r(0.76, 2.18))
        }
      }
    }
    limb(spine, trunk, close ? 16 : 11, lite ? 2 : 3)
  }
  for (const [x, z, h, kind] of [
    [-10.31, 14.86, 5.3, 2],
    [13.55, 15.74, 6.43, 1],
    [-36.94, 22.36, 5.86, 0],
    [19, 17.4, 5.42, 0],
    [-36.8, 27.7, 7.12, 1],
    [-23.1, 25.32, 5.1, 3],
    [-17.38, 26.85, 6.54, 0],
    [-10.81, 25.38, 4.48, 2],
    [2.78, 26.21, 5.93, 0],
    [10.44, 25.89, 7.17, 1],
    [11.77, 39.9, 6.19, 2],
    [28.48, 28.4, 6.89, 1],
    [-18.4, 40.7, 6.78, 1],
    [43, 15.4, 4.91, 1],
    [55.5, 16.55, 5.14, 0],
    [67.42, 22.97, 6.45, 1],
  ]) {
    if (z < 24 && x < 17) {
      // Narrow flush grilles let pedestrians walk over the roots.
      const b = 0x665142
      part('pavement', b, x, 0.015, z, 1.64, 0.03, 1.64)
      for (let j = -8; j <= 8; j++) part('pavement', 0x897e6e, x + j * 0.089, 0.032, z, 0.049, 0.008, 1.49)
    }
    tree(x, z, h, kind, true)
  }
  for (const [z, xs] of [
    [51.6, [-37, -30, -22, -10, 3.4, 10.7, 22.8, 27.9, 50.4, 61, 69]],
    [66.2, [-36, -29.2, -18.9, -9.9, 3.4, 8.26]],
    [90.8, [-22, -13, -4, 6]],
    [102, [-16, -11, 7.1]],
  ]) {
    for (const x of xs) tree(x, z + r(-1.03, 1.1), r(4.35, 7.72), choose([0, 0, 1, 1, 2, 3, 4]))
  }
  for (let i = 0; i < 6; i++) tree(r(-56, -49), 27 + i * 7.31, r(5.2, 7.2), i % 3)
  for (const [x, z] of [
    [-57, 81],
    [-51, 83],
    [-47, 94],
    [-36, 89],
    [20, 33],
    [29, 22],
    [57.5, 32.05],
    [66, 33],
    [54, 61],
    [67, 61],
    [-35, 39],
  ]) {
    tree(x, z, r(4.63, 7.23), choose([0, 1, 1, 2, 3]))
  }

  // Test the whole swept tuft, including its maximum wind displacement.
  function onTurf(x, z, margin) {
    if (
      !zones.some(([x0, x1, z0, z1, R]) => {
        const a = Math.max(x0 + R - x, x - x1 + R, 0),
          b = Math.max(z0 + R - z, z - z1 + R, 0)
        return a * a + b * b < (R - 0.17 - margin) ** 2
      })
    )
      return false
    if (x >= 39.8 - margin && x <= 56.2 + margin && z >= 18.8 - margin && z <= 31.75 + margin) return false
    if (Math.hypot((x - 63) / (4.91 + margin), (z - 26) / (2.78 + margin)) < 1) return false
    if (obstacles.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)) return false
    for (const t of trail) {
      const u = x - t.x,
        v = z - t.z,
        along = u * t.dx + v * t.dz
      if (Math.abs(u * t.dz - v * t.dx) <= t.half + margin && along >= -1 && along <= t.len + 1) return false
    }
    return true
  }
  function clump(x, z, s) {
    if (gameAreas.some(([a, b]) => Math.abs(a - x) < 1.65 && Math.abs(b - z) < 1.65)) return
    if (!onTurf(x, z, 0.079 + 0.124 * s)) return
    const col = new T.Color(choose([0x8b983b, 0x5f8033, 0x698b3c, 0x829e44, 0x91a547, 0x93a95d, 0x8c952d]))
    for (let blade = 0; blade < 4; blade++) {
      const a = (blade * tau) / 4 + r(0, 1),
        d = Math.sin(a),
        e = Math.cos(a)
      const h = r(0.046, 0.127) * s,
        w = r(0.0038, 0.009) * s
      const i = tuft.p.length / 3,
        xx = x + r(-0.029, 0.029),
        zz = z + r(-0.029, 0.029)
      tuft.p.push(
        xx - e * w,
        0.049,
        zz - d * w,
        xx + e * w,
        0.049,
        zz + d * w,
        xx - e * w * 0.55 + d * h * 0.12,
        0.05 + h * 0.62,
        zz - d * w * 0.55 - e * h * 0.12,
        xx + e * w * 0.55 + d * h * 0.12,
        0.05 + h * 0.62,
        zz + d * w * 0.55 - e * h * 0.12,
        xx + d * h * 0.5,
        h + 0.05,
        zz - e * h * 0.5,
      )
      tuft.idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3, i + 2, i + 3, i + 4)
      for (let j = 0; j < 5; j++) {
        const nn = V(d * 0.35, 0.88, -e * 0.35).normalize()
        tuft.n.push(...nn.toArray())
        tuft.col.push(
          ...col
            .clone()
            .multiplyScalar(j === 4 ? 1.66 : j > 1 ? 1.12 : 0.56)
            .toArray(),
        )
        tuft.wind.push(j === 4 ? h * 1.58 : j > 1 ? h * 0.43 : 0, a)
      }
    }
  }
  for (const [x0, x1, z0, z1] of zones) {
    const n = (x1 - x0) * (z1 - z0) * (lite ? 0.46 : 1.2)
    for (let i = 0; i < n; i++) clump(r(x0 + 0.4, x1 - 0.4), r(z0 + 0.4, z1 - 0.4), r(0.44, 1.03))
  }
  for (const tree of trees) {
    for (let j = 0; j < 26; j++) {
      const a = r(0, tau),
        d = r(0.22, 0.67)
      clump(tree.x + d * Math.cos(a), tree.z + d * Math.sin(a), r(0.8, 1.67))
    }
  }

  // A travelling gust bends whole boughs, while tips react more quickly.
  // The cutout depth pass runs the same vertex code as the visible canopy.
  function wind(shader) {
    shader.uniforms.parkSeconds = clock
    shader.vertexShader =
      `uniform float parkSeconds;
    attribute vec2 windData;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=vec3(position);
      float phase=parkSeconds*2.64-position.x*.82-position.z*.21;
      float gust=.65+.35*sin(phase*.33-parkSeconds*.37);
      float ripple=sin(phase+windData.y*.65+position.y*.62);
      float tip=windData.x*(.6+.4*gust);
      float branch=clamp((position.y-1.)*.031,0.,.18)*sin(parkSeconds*1.84-position.x*.22-position.z*.135);
      transformed.x+=branch+tip*(.112*ripple+.035*sin(6.75*parkSeconds+windData.y));
      transformed.z+=branch*.42+tip*.074*sin(phase+.63*windData.y+1.);
      transformed.y+=tip*.052*cos(phase*1.25+windData.y);
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      normal*=faceDirection;
    `,
    )
  }
  function vegetation(buffer, isTree) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(buffer.p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(buffer.n, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(buffer.col, 3))
    g.setAttribute('windData', new T.Float32BufferAttribute(buffer.wind, 2))
    if (isTree) g.setAttribute('uv', new T.Float32BufferAttribute(buffer.uv, 2))
    g.setIndex(buffer.idx)
    const mat = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      map: isTree ? foliage : null,
      alphaTest: isTree ? 0.295 : 0,
    })
    mat.onBeforeCompile = wind
    const out = new T.Mesh(g, mat)
    out.name = isTree ? 'Windblown canopy' : 'Meadow tussocks'
    out.castShadow = isTree
    out.receiveShadow = true
    if (isTree) {
      const depth = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        alphaTest: 0.35,
        map: foliage,
        side: T.DoubleSide,
      })
      depth.onBeforeCompile = wind
      out.customDepthMaterial = depth
    }
    group.add(out)
  }
  vegetation(sprays, true)
  vegetation(tuft, false)
  for (const [name, { geometry, material, cast, receive, arr }] of Object.entries(batches)) {
    const mesh = new T.InstancedMesh(geometry, material, arr.length / 2)
    mesh.name = 'Park ' + name
    for (let i = 0; i < arr.length; i += 2) {
      mesh.setMatrixAt(i / 2, arr[i])
      mesh.setColorAt(i / 2, arr[i + 1])
    }
    mesh.castShadow = cast
    mesh.receiveShadow = receive
    group.add(mesh)
  }
  finishTrunks()
  const leaf = new T.BufferGeometry()
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0.076, 0, -0.038, 0.02, 0, -0.03, -0.033, 0, 0, -0.067, 0, 0.032, -0.033, 0, 0.038, 0.018, 0, 0, 0, 0.018],
      3,
    ),
  )
  leaf.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6])
  leaf.computeVertexNormals()
  const flyers = Array.from({ length: lite ? 78 : 155 }, (_, i) => ({
    base: trees[i % trees.length],
    u: r(),
    offset: r(-1.7, 1.5),
    depth: r(-1.04, 1.2),
    speed: r(0.048, 0.093),
    amp: r(0.73, 1.12),
    scale: r(0.72, 1.16),
  }))
  const floating = new T.InstancedMesh(leaf, new T.MeshLambertMaterial({ side: T.DoubleSide }), flyers.length)
  floating.name = 'Airborne leaves'
  floating.instanceMatrix.setUsage(T.DynamicDrawUsage)
  floating.frustumCulled = false
  for (let i = 0; i < flyers.length; i++)
    floating.setColorAt(i, new T.Color(choose([0xae962a, 0x87a044, 0xcb8838, 0xe8b53b, 0xa5ad40])))
  group.add(floating)
  function update(t, dt, day = 1) {
    clock.value = t
    const night = 1 - T.MathUtils.smoothstep(day, 0.12, 0.71)
    glass.emissiveIntensity = night * 2.75 + 0.05
    halo.opacity = night * 0.64
    glow.opacity = night * 0.39
    for (let i = 0; i < flyers.length; i++) {
      const f = flyers[i],
        p = (t * f.speed + f.u) % 1
      const life = T.MathUtils.smoothstep(p, 0.01, 0.14) * (1 - T.MathUtils.smoothstep(p, 0.75, 0.91))
      const u = Math.min(p / 0.8, 1),
        a = t * (2.9 + f.u) + i * 17.7
      obj.position.set(
        f.base.x + f.offset + u * 3 * f.amp + Math.cos(a) * 0.39,
        Math.max(0.092, (1 - u) * f.base.h * 0.77 + 0.065 * Math.sin(a * 1.72) + 0.115),
        f.base.z + f.depth + Math.sin(a * 0.72) * 0.38 + u * 0.81,
      )
      obj.rotation.set(a * 0.79, Math.sin(a * 0.83) * 1.37, a * 0.8)
      obj.scale.setScalar(Math.max(0.0001, life) * f.scale)
      obj.updateMatrix()
      floating.setMatrixAt(i, obj.matrix)
    }
    floating.instanceMatrix.needsUpdate = true
  }
  update(0, 0, 1)
  function ground(x, z) {
    return zones.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) ? 0.052 : 0
  }
  return { group, update, obstacles, ground, benches }
}
