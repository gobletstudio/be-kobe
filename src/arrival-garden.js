import * as T from 'three'
import { randomize } from './surfaces.js'

// Coping envelope in quay coordinates. The column and the parapet stay
// outside the stonework. Navigation follows the same rounded perimeter.
export const beds = [
  { x: 96.29, z: -70.34, w: 3.72, d: 6.05, r: 1.03, height: 0.452 },
  { x: 78.76, z: -67.79, w: 11.31, d: 0.918, r: 0.336, height: 0.324 },
]
export function insideBed(x, z, margin = 0) {
  return beds.some((b) => {
    const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2 + b.r)
    const dz = Math.max(0, Math.abs(z - b.z) - b.d / 2 + b.r)
    return dx * dx + dz * dz < (b.r + 0.285 + margin) ** 2
  })
}

const { cos, sin, PI, sqrt, abs } = Math
const v = (x, y, z) => new T.Vector3(x, y, z)
const up = v(0, 1, 0)
const light = (c, l) => new T.Color(c).multiplyScalar(l)
const polar = (a, r, h = 0) => v(cos(a) * r, h, sin(a) * r)
const rnd = randomize(393581)
const pick = (items) => items[Math.floor(rnd() * items.length)]

// Vertex tint darkens the roots of the planting and the recessed plinth.
// Precompute the falloff of the low brass lanterns in the bed's local space.
function batch(parent, name, lanterns) {
  const xyz = [],
    rgb = [],
    warmth = []
  function point(p, c) {
    xyz.push(p.x, p.y, p.z)
    rgb.push(c.r, c.g, c.b)
    let spill = 0
    for (const lamp of lanterns) spill += 0.089 / (0.117 + p.distanceToSquared(lamp))
    warmth.push(spill)
  }
  function tri(a, b, c, tint, end = tint, mid = tint) {
    point(a, tint)
    point(b, mid)
    point(c, end)
  }
  function quad(a, b, c, d, start, end = start) {
    tri(a, b, c, start, end)
    tri(c, d, a, end, start)
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geo.setAttribute('spill', new T.Float32BufferAttribute(warmth, 1))
    geo.computeVertexNormals()
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float spill; varying float lamp;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n lamp=spill;')
      shader.fragmentShader =
        'varying float lamp;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance *= diffuseColor.rgb * (.18 + vec3(1.25,.84,.5)*lamp);',
        )
    }
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    mesh.receiveShadow = true
    parent.add(mesh)
    return mat
  }
  return { tri, quad, finish }
}

function masonry(b, m) {
  const ring = (inset, y) => {
    const points = []
    for (let i = 0; i < 4; i++) {
      const corner = v((i === 0 || i === 3 ? 1 : -1) * (b.w / 2 - b.r), y, (i < 2 ? 1 : -1) * (b.d / 2 - b.r))
      for (let j = 0; j <= 10; j++) points.push(polar(((i + j / 10) * PI) / 2, b.r - inset).add(corner))
    }
    return points
  }
  const h = b.height
  let prev = ring(0.095, 0)
  // Chamfered limestone, two reveals, bronze inlay and a return into the soil.
  for (const [offset, y, color] of [
    [0.095, 0.06, 0x574436],
    [0.058, 0.063, 0xb99562],
    [0.036, 0.088, 0xd6c8a8],
    [0.036, h - 0.102, 0xc3b8a4],
    [0.036, h - 0.088, 0xa28157],
    [0.036, h - 0.069, 0x524334],
    [0.008, h - 0.069, 0x927d62],
    [0, h - 0.061, 0xebdaba],
    [0, h - 0.014, 0xe4dbc8],
    [0.014, h, 0xfff3df],
    [0.14, h, 0xf6ead5],
    [0.15, h - 0.014, 0xc4b399],
    [0.15, h - 0.063, 0x81674d],
  ]) {
    const next = ring(offset, y)
    for (let i = 0; i < prev.length; i++) {
      const j = (i + 1) % prev.length
      m.quad(prev[i], prev[j], next[j], next[i], light(color, y === h - 0.102 ? 0.67 : 0.92), light(color, 1))
    }
    prev = next
  }
  for (let i = 0; i < prev.length; i++)
    m.tri(prev[i], prev[(i + 1) % prev.length], v(0, h - 0.063, 0), light(0x4d3527, 0.9))
}

// A folded leaf has a raised midrib, one brighter edge and a curved tip.
function leaf(m, p, a, reach, rise, bow, width, tint, lean = 0) {
  let last
  const root = light(tint, 0.36),
    tip = light(tint, 1.21)
  for (let i = 0; i <= 5; i++) {
    const t = i / 5,
      w = width * (i === 5 ? 0.008 : 0.07 + 0.93 * sin(PI * t) ** 0.73)
    const center = polar(a, reach * t, rise * t + bow * 4 * t * (1 - t)).add(p)
    const tangent = polar(a + PI / 2, w, lean * w)
    const L = center.clone().sub(tangent),
      R = center.clone().add(tangent)
    center.y += w * 0.31
    const tone = root.clone().lerp(tip, t),
      shade = tone.clone().multiplyScalar(0.78)
    if (last) {
      m.quad(last.L, last.center, center, L, last.tone, tone)
      m.quad(last.center, last.R, R, center, last.shade, shade)
    }
    last = { L, R, center, tone, shade }
  }
}
function rosette(m, p, size, grass = false) {
  const colors = grass ? [0xa39546, 0xb0b54f, 0xc0bd59, 0x829239] : [0x32694e, 0x45814b, 0x569854, 0x267053, 0x779e40]
  const n = grass ? 23 : 15
  for (let i = 0; i < n; i++) {
    const f = i / n,
      a = i * 2.4 + rnd() * 0.29
    leaf(
      m,
      p,
      a,
      (0.27 + 0.69 * f) * size,
      (1.28 - f * 1.12) * size,
      (0.09 + f * 0.42) * size,
      size * (grass ? 0.034 : 0.185),
      pick(colors),
      rnd() - 0.5,
    )
  }
}
function hydrangea(m, p, r, palette) {
  const mid = p.clone()
  mid.y += r * 2.38
  // Four sepals and a contrasting eye on each individual floret.
  for (let j = 0; j < 35; j++) {
    const a = j * 2.4,
      y = 1 - j / 27,
      h = sqrt(1 - y * y),
      n = polar(a, h, y)
    const base = mid.clone().addScaledVector(n, r * (0.9 + rnd() * 0.15))
    const dir = polar(a + PI / 2, 1),
      other = dir.clone().cross(n)
    const c = light(pick(palette), 0.77 + y * 0.29)
    for (let k = 0; k < 4; k++) {
      const angle = a + (k * PI) / 2,
        u = dir.clone().multiplyScalar(cos(angle)).addScaledVector(other, sin(angle))
      const side = u
        .clone()
        .cross(n)
        .multiplyScalar(0.1 * r)
      const rim = base
        .clone()
        .addScaledVector(u, r * 0.164)
        .addScaledVector(n, 0.072 * r)
      const t = base
        .clone()
        .addScaledVector(u, r * 0.253)
        .addScaledVector(n, 0.096 * r)
      const edge = side.clone().add(rim),
        far = rim.sub(side)
      m.tri(base, edge, t, c, light(c, 1.24))
      m.tri(base, t, far, c, light(c, 1.13))
    }
    m.tri(
      base.clone().addScaledVector(dir, -r * 0.045),
      base.clone().addScaledVector(dir, r * 0.045),
      base.clone().addScaledVector(n, 0.073 * r),
      light(0xffe5a6, 1),
    )
  }
}
function palm(m, p, height) {
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      w = (0.27 + i * 0.036) * height,
      f = 1 - i / 14
    const curve = (t) => polar(a, w * t, (t * (1.34 + f * 0.67) - 0.94 * t * t) * height).add(p)
    const axis = polar(a + PI / 2, 0.012),
      hue = pick([0x2d7550, 0x34714a, 0x619038, 0x56903b])
    for (let j = 0; j < 17; j++) {
      const t = j / 17,
        b = curve(t),
        e = curve(t + 1 / 17)
      m.quad(b.clone().sub(axis), b.clone().add(axis), e.clone().add(axis), e.sub(axis), light(0x82974b, 0.88))
      if (j < 5) continue
      const l = height * (0.13 + 0.11 * sin((PI * (t - 0.3)) / 0.7))
      for (const s of [-1, 1])
        leaf(m, b, a + s * (1.32 - 0.69 * t), l, 0.137 * height * f - 0.12 * t, 0.071, 0.022 * height, hue, 0.29 * s)
    }
  }
}

const blue = [0x8eaefa, 0x6f9af0, 0x9abbfb, 0x748cdb, 0xa7bef9]
const lilac = [0xb18cea, 0xc49de1, 0xc1aeee, 0x9783de]
const white = [0xfffae9, 0xfffaf7, 0xffedcf, 0xe6ecca]
export function makeArrivalGarden(parent, rod, led) {
  const materials = []
  for (const [i, b] of beds.entries()) {
    const group = new T.Group()
    group.position.set(b.x, 8.15, b.z)
    parent.add(group)
    const y = b.height - 0.062
    const coords = i
      ? [
          [-4.3, 0],
          [0, 0],
          [4.3, 0],
        ]
      : [
          [-1.32, -1.41],
          [1.32, -1.41],
          [-1.32, 1.41],
          [1.32, 1.41],
        ]
    const lamps = coords.map(([x, z]) => v(x, y + (i ? 0.32 : 0.48), z))
    const m = batch(group, i ? 'Promenade · flowers' : 'Portico · garden', lamps)
    masonry(b, m)
    const stemMat = new T.MeshLambertMaterial({ color: 0x504237 })
    const brass = new T.MeshLambertMaterial({ color: 0xdca559 })
    for (const p of lamps) {
      const at = (dy) => p.clone().add(group.position).addScaledVector(up, dy)
      rod(at(y - p.y - 0.005), at(-0.12), 0.046, stemMat)
      rod(at(-0.12), at(-0.093), 0.152, stemMat)
      rod(at(-0.093), at(-0.082), 0.144, brass)
      rod(at(-0.082), at(0.081), 0.131, led, 0xffdc92)
      rod(at(0.081), at(0.096), 0.162, brass)
      rod(at(0.096), at(0.124), 0.19, stemMat)
      rod(at(0.124), at(0.139), 0.085, brass)
      for (let k = 0; k < 4; k++) {
        const offset = polar((k * PI) / 2, 0.067)
        rod(at(-0.091).add(offset), at(0.088).add(offset), 0.011, stemMat)
      }
    }
    // A pair of layered cycads, with the tallest fronds well below the roof.
    if (!i) {
      palm(m, v(-0.08, y, -0.63), 1.43)
      palm(m, v(0.12, y, 0.84), 1.12)
      for (let j = 0; j < 18; j++) {
        const t = (j * PI) / 9,
          p = v(0.915 * cos(t), y, 1.77 * sin(t))
        rosette(m, p, 0.49 + 0.14 * rnd())
        hydrangea(m, p, 0.163 + 0.052 * rnd(), j % 5 < 2 ? blue : j % 5 < 4 ? white : lilac)
      }
      for (let j = 0; j < 32; j++) {
        const t = (j * PI) / 16,
          x = 1.35 * Math.sign(cos(t)) * abs(cos(t)) ** 0.64,
          z = 2.42 * Math.sign(sin(t)) * abs(sin(t)) ** 0.62
        const p = v(x, y, z)
        if (lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 0.22)) continue
        rosette(m, p, 0.34 + 0.107 * rnd(), j % 3 === 2)
        if (j % 3 !== 2) hydrangea(m, p, 0.124 + 0.042 * rnd(), j % 8 < 4 ? blue : white)
      }
    } else {
      for (let j = 0; j < 36; j++) {
        const x = (j - 17.5) * 0.302,
          p = v(x, y, 0.018 * sin(j * 1.48))
        if (lamps.some((l) => abs(l.x - x) < 0.144)) continue
        rosette(m, p, 0.277 + 0.043 * rnd(), j % 4 === 0)
        if (j % 4) hydrangea(m, p, 0.108 + rnd() * 0.043, [white, blue, lilac][Math.floor(j / 4) % 3])
      }
    }
    materials.push(m.finish())
  }
  return (night) => {
    for (const m of materials) m.emissive.setScalar(0.24 + night * 0.82)
  }
}
