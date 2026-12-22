import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvas, texture, randomize } from './surfaces.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The boards are cut along the grain from a single sheet of weathered cedar.
function cedar() {
  const c = canvas(1024, 1024),
    rng = randomize(992)
  c.fillStyle = '#c68149'
  c.fillRect(0, 0, 1024, 1024)
  const knots = Array.from({ length: 20 }, () => [40 + rng() * 930, rng() * 1024, 6 + rng() * 11])
  for (let i = 0; i < 4300; i++) {
    const y = rng() * 1024,
      x = rng() * 1140 - 380,
      w = 35 + rng() * 660
    c.strokeStyle = rng() > 0.44 ? '#512504' : '#ffe6a9'
    c.lineWidth = 0.27 + rng() * 1.24
    c.globalAlpha = 0.043 + 0.187 * rng()
    c.beginPath()
    for (let j = x; j < x + w; j += 6) {
      let q = y + Math.cos(j * 0.014 + y * 0.13) * 2 + Math.sin(j * 0.031 + y * 0.89) * 0.72
      for (const [u, v, s] of knots) {
        if (Math.abs(u - j) < s * 6 && Math.abs(v - y) < s * 3)
          q += Math.sign(y - v) * s * 0.8 * Math.exp(-((j - u) ** 2 * 0.15 + (y - v) ** 2) / (s * s))
      }
      c.lineTo(j, q)
    }
    c.stroke()
  }
  for (const [x, y, r] of knots) {
    for (let j = 1; j <= 7; j++) {
      c.globalAlpha = 0.4 - j * 0.041
      c.fillStyle = j % 2 ? '#7b422a' : '#bb7040'
      c.beginPath()
      c.ellipse(x, y, (8 - j) * r * 0.29, (8 - j) * r * 0.103, 0, 0, Math.PI * 2)
      c.fill()
    }
  }
  return texture(c.canvas)
}
export function seatMaker(group, lite) {
  const teak = cedar()
  const timber = new T.MeshStandardMaterial({
    map: teak,
    bumpMap: teak,
    bumpScale: 0.003,
    vertexColors: true,
    roughness: 0.7,
  })
  const bronze = new T.MeshPhongMaterial({ vertexColors: true, shininess: 37, specular: 0x605854 })
  const planks = [],
    supports = [],
    all = []
  const V = (x, y, z) => new T.Vector3(x, y, z)
  function form(g, x, y, z, shade, list = supports, ax = 0) {
    if (g.index) g = g.toNonIndexed()
    g.rotateX(ax).translate(x, y, z)
    const c = new T.Color(shade),
      cols = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < cols.length; i += 3) c.toArray(cols, i)
    g.setAttribute('color', new T.BufferAttribute(cols, 3))
    list.push(g)
  }
  const iron = 0x303a40,
    edge = 0x49535b,
    stud = 0xd2ac6d
  function pipe(x, path, r, col = iron) {
    form(
      new T.TubeGeometry(new T.CatmullRomCurve3(path.map(([z, y]) => V(x, y, z))), path.length * 2, r, lite ? 6 : 9),
      0,
      0,
      0,
      col,
    )
  }
  function board(y, z, ang, j) {
    const g = new RoundedBoxGeometry(2.32, 0.047, 0.096, 1, 0.011)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++)
      g.attributes.uv.setXY(i, 0.5 + p.getX(i) / 2.42, (j + 0.5 + p.getZ(i) * 7.6 + p.getY(i) * 1.65) / 10)
    form(g, 0, y, z, [0xffead4, 0xfffaf1, 0xf7eadc, 0xf9efea][j % 4], planks, ang)
    for (const x of [-0.934, 0.934]) {
      form(
        new T.CylinderGeometry(0.009, 0.012, 0.005, 8),
        x,
        y + 0.025 * Math.cos(ang),
        z + 0.025 * Math.sin(ang),
        stud,
        supports,
        ang,
      )
    }
  }
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.108
    board(0.443 + 0.45 * z * z, z, -0.88 * z, i)
    board(0.538 + i * 0.105, 0.247 + 0.013 * i + 0.003 * i * i, Math.PI / 2 - 0.104 - i * 0.046, 5 + i)
  }
  form(new T.CylinderGeometry(0.025, 0.025, 1.94, 9).rotateZ(Math.PI / 2), 0, 0.311, 0.08, iron)
  for (const side of [-1, 1]) {
    const x = side * 0.934
    for (const s of [-1, 1]) {
      form(new RoundedBoxGeometry(0.132, 0.032, 0.165, 1, 0.013), x, 0.022, 0.214 * s, edge)
      for (const dx of [-1, 1])
        form(new T.CylinderGeometry(0.011, 0.011, 0.012, 6), x + dx * 0.042, 0.043, 0.247 * s, stud)
    }
    pipe(
      x,
      [
        [-0.217, 0.031],
        [-0.19, 0.112],
        [-0.15, 0.29],
        [-0.12, 0.345],
        [0, 0.377],
        [0.139, 0.347],
        [0.19, 0.12],
        [0.22, 0.032],
      ],
      0.036,
    )
    pipe(
      x,
      [
        [-0.246, 0.4],
        [-0.18, 0.397],
        [0, 0.383],
        [0.18, 0.396],
        [0.25, 0.412],
        [0.297, 0.51],
        [0.331, 0.72],
        [0.395, 0.975],
      ],
      0.032,
    )
    const sx = side * 1.055
    pipe(
      sx,
      [
        [-0.15, 0.472],
        [-0.22, 0.556],
        [-0.219, 0.622],
        [-0.151, 0.671],
        [0.017, 0.681],
        [0.149, 0.656],
        [0.186, 0.582],
        [0.14, 0.47],
      ],
      0.024,
    )
    form(new RoundedBoxGeometry(0.072, 0.032, 0.311, 2, 0.015), sx, 0.692, -0.016, edge, supports, 0.034)
    for (const z of [-0.16, 0.14]) {
      form(new T.CylinderGeometry(0.04, 0.04, 0.016, 12), sx, 0.475, z, edge)
      form(new T.CylinderGeometry(0.03, 0.03, 0.013, 12), sx, 0.489, z, stud)
    }
  }
  const place = (x, z, reverse) =>
    all.push(new T.Matrix4().makeRotationY(reverse ? Math.PI : 0).setPosition(x, 0.005, z))
  const finish = () => {
    for (const [list, mat] of [
      [planks, timber],
      [supports, bronze],
    ]) {
      const geo = mergeGeometries(list)
      const seats = new T.InstancedMesh(geo, mat, all.length)
      all.forEach((m, i) => seats.setMatrixAt(i, m))
      seats.name = 'Seafront bench'
      seats.castShadow = seats.receiveShadow = true
      group.add(seats)
    }
  }
  return { place, finish }
}
