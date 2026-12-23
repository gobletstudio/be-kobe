import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { sculptHead } from './portraits.js'
import { canvas, texture, randomize } from './surfaces.js'
import { tr } from './i18n.js'

const { PI, sin, cos, sqrt, max, min, abs } = Math
const { smoothstep, lerp } = T.MathUtils
const sea = 0x142f40,
  indigo = 0x243851,
  oak = 0xac6945,
  charcoal = 0x34242a,
  gold = 0xd5a867
const skin = 0xf3bd96,
  milk = 0xe9e5da,
  black = 0x25232c,
  wood = 0xdfb277
const Z = -55.75,
  counter = 0.928,
  pass = 0.972,
  riceY = 1.004,
  board = 0.97
const labels = [
  ['金枪鱼握寿司', '鮪', 'MAGURO', '#b43739'],
  ['鲜虾握寿司', '海老', 'EBI', '#cb5832'],
  ['海胆军舰寿司', '雲丹', 'UNI', '#995616'],
]
const v = (x, y, z) => new T.Vector3(x, y, z)
function node(parent, name, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}

// A single indexed mesh per moving joint or fixed assembly. Pre-light the small
// opaque details with the same warm, overhead key as the dining room.
export function counterKit() {
  const cube = new T.BoxGeometry(),
    soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.19)
  const oval = new T.SphereGeometry(0.5, 12, 8),
    detail = new T.SphereGeometry(0.5, 8, 5),
    grain = new T.IcosahedronGeometry(0.5, 0)
  const mat = new T.MeshBasicMaterial({ vertexColors: true })
  const shapes = new Map(),
    pigments = new Map()
  const point = new T.Vector3(),
    normal = new T.Vector3(),
    basis = new T.Matrix3()
  const q = new T.Quaternion(),
    e = new T.Euler(),
    up = v(0, 1, 0)
  function batch() {
    const xyz = [],
      rgb = [],
      idx = []
    function part(g, x, y, z, w, h, d, color, yaw = 0, pitch = 0, roll = 0) {
      const { position, normal: n } = g.attributes,
        at = xyz.length / 3
      const rot = yaw.isQuaternion ? yaw : q.setFromEuler(e.set(pitch, yaw, roll, 'YXZ'))
      const matrix = new T.Matrix4().compose(v(x, y, z), rot, v(w, h, d))
      basis.getNormalMatrix(matrix)
      if (!pigments.has(color)) pigments.set(color, new T.Color(color))
      const c = pigments.get(color)
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(matrix)
        normal.fromBufferAttribute(n, i).applyNormalMatrix(basis)
        const light = 0.71 + 0.28 * normal.y + 0.105 * normal.z - 0.095 * normal.x
        xyz.push(point.x, point.y, point.z)
        rgb.push(c.r * light, c.g * light, c.b * light)
      }
      if (g.index) for (const i of g.index.array) idx.push(at + i)
      else for (let i = 0; i < position.count; i++) idx.push(at + i)
    }
    function drum(x, y, z, r, h, color, ratio = 1, rz = r, n = 24) {
      const id = n + '-' + ratio
      if (!shapes.has(id)) shapes.set(id, new T.CylinderGeometry(ratio, 1, 1, n))
      part(shapes.get(id), x, y, z, r, h, rz, color)
    }
    function rod(a, b, r, c, tip = 1) {
      const u = b.clone().sub(a),
        p = a.clone().lerp(b, 0.5)
      const id = 'rod' + tip
      if (!shapes.has(id)) shapes.set(id, new T.CylinderGeometry(tip, 1, 1, 9))
      const h = u.length()
      part(shapes.get(id), p.x, p.y, p.z, r, h, r, c, q.setFromUnitVectors(up, u.normalize()))
    }
    function finish(g, name) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
      geo.setIndex(idx)
      const mesh = new T.Mesh(geo, mat)
      mesh.name = name
      g?.add(mesh)
      return mesh
    }
    return {
      // Index offsets let the kitchen animate sections of one baked serving.
      get count() { return idx.length },
      part,
      drum,
      rod,
      finish,
      box: (...args) => part(cube, ...args),
      round: (...args) => part(soft, ...args),
      ball: (...args) => part(args[3] < 0.05 ? detail : oval, ...args),
      grain: (...args) => part(grain, ...args),
    }
  }
  return { batch, mat }
}

function plate(b, x, z) {
  const profile = [
    [0, 0],
    [0.068, 0],
    [0.07, 0.005],
    [0.071, 0.009],
    [0.126, 0.018],
    [0.142, 0.033],
    [0.141, 0.038],
    [0.137, 0.04],
    [0.1, 0.033],
    [0.083, 0.032],
    [0, 0.032],
  ]
  b.part(
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      40,
    ),
    x,
    pass,
    z,
    1,
    1,
    0.92,
    0x345367,
  )
  for (const [r, y, c] of [
    [0.138, 0.04, gold],
    [0.122, 0.0378, 0x94c2bd],
    [0.102, 0.034, 0x94c2bd],
  ]) {
    b.part(new T.TorusGeometry(r, 0.0013, 5, 42), x, pass + y, z, 1, 0.92, 1, c, 0, PI / 2)
  }
  for (let j = 0; j < 20; j++) {
    const a = (j * PI) / 10
    b.grain(x + 0.113 * sin(a), pass + 0.0358, z + 0.104 * cos(a), 0.005, 0.0028, 0.013, 0xc3dbcb, a)
  }
  // Garnish occupies the outer rim, leaving two separate spots for service.
  for (let i = 0; i < 3; i++) {
    b.ball(
      x - 0.081 + i * 0.004,
      riceY + 0.01 + i * 0.005,
      z - 0.006 + i * 0.008,
      0.032,
      0.011,
      0.024,
      0xf5b4a5,
      0.28 * i,
    )
    b.grain(
      x + 0.081,
      riceY + 0.007 + i * 0.005,
      z,
      0.035 - i * 0.007,
      0.018,
      0.032 - i * 0.006,
      i === 2 ? 0xbccf61 : 0x91ac51,
      i,
    )
  }
}

// All three toppings and the rice are separate, so the very same model moves
// from the board through the chef's fingers to the plate and into the hand.
function makeNigiri(batch) {
  const rng = randomize(275)
  const shari = batch()
  shari.round(0, 0.019, 0, 0.087, 0.037, 0.048, 0xebe1cf)
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4,
      y = 0.005 + rng() * 0.028,
      edge = 1 - 1300 * (y - 0.019) ** 2 * 0.38
    const x = 0.0418 * Math.sign(cos(a)) * sqrt(abs(cos(a))) * edge,
      z = 0.0228 * Math.sign(sin(a)) * sqrt(abs(sin(a))) * edge
    shari.grain(x, y, z, 0.009, 0.006, 0.0065, [0xf8edda, 0xe2d3bd, 0xfff4dc][i % 3], rng() * 3, 0, rng() - 0.5)
  }
  const rice = shari.finish(null, '酢飯')
  return labels.map(([name], i) => {
    const fish = batch()
    const band = i === 2 ? batch() : null
    if (!i) {
      // Bend the fillet down at the ends. Fine diagonal fat striations
      // follow that surface instead of intersecting a flat second slab.
      const a = new RoundedBoxGeometry(0.122, 0.022, 0.058, 3, 0.01)
      const pos = a.attributes.position
      for (let j = 0; j < pos.count; j++) pos.setY(j, pos.getY(j) - 0.011 * (pos.getX(j) / 0.061) ** 4)
      a.computeVertexNormals()
      fish.part(a, 0, 0.045, 0, 1, 1, 1, 0xe0364b)
      for (let j = -3; j <= 3; j++) {
        const p = (t) => {
          const x = j * 0.011 + t * 0.015
          return v(x, 0.056 - 0.012 * (x / 0.061) ** 4 - 0.002 * abs(t) ** 4, t * 0.0268)
        }
        for (let k = -4; k < 4; k++) fish.rod(p(k / 4), p((k + 1) / 4), 0.001, 0xf68b82)
      }
    } else if (i === 1) {
      for (let j = 0; j < 6; j++) {
        const x = -0.042 + 0.017 * j,
          w = 0.06 - 0.004 * j,
          y = 0.046 - 0.002 * (j - 2) ** 2
        fish.ball(x, y, 0, 0.038, 0.024, w, 0xffe7c3, 0, 0, 0.12 - j * 0.05)
        fish.ball(
          x + 0.006,
          y + 0.002,
          0,
          0.021,
          0.025,
          w + 0.0009,
          j === 0 ? 0xe74b27 : 0xfc6a3b,
          0,
          0,
          0.12 - j * 0.05,
        )
      }
      for (const s of [-1, 1]) {
        fish.ball(0.061, 0.044, s * 0.008, 0.049, 0.01, 0.019, 0xea4927, -s * 0.35, 0, 0.38)
        fish.ball(0.068, 0.049, s * 0.011, 0.028, 0.007, 0.006, 0xff9c53, -s * 0.35, 0, 0.38)
      }
    } else {
      // Gunkan. A dark, crinkled band of nori around the roe and cucumber.
      for (let j = 0; j < 36; j++) {
        const a = (j * PI) / 18,
          x = cos(a) * 0.055,
          z = sin(a) * 0.033
        band.box(
          x,
          0.024,
          z,
          0.005,
          0.047 + rng() * 0.004,
          0.012,
          [0x203333, 0x233d39, 0x1c3035, 0x324739][j % 4],
          Math.atan2(-sin(a) * 0.055, cos(a) * 0.033),
        )
      }
      fish.drum(0, 0.042, 0, 0.054, 0.011, 0x1e3230, 1, 0.032)
      for (let j = -1; j <= 1; j++) {
        fish.ball(j * 0.024, 0.05, 0, 0.035, 0.036, 0.051, 0xf89625)
        for (let n = 0; n < 18; n++) {
          const a = n * 2.4,
            r = sqrt(rng())
          fish.grain(
            j * 0.024 + cos(a) * r * 0.015,
            0.05 + 0.018 * sqrt(1 - r * r),
            sin(a) * r * 0.023,
            0.009,
            0.007,
            0.009,
            n % 3 ? 0xffb13b : 0xf6801b,
            a,
          )
        }
      }
      for (let j = 0; j < 2; j++) fish.ball(0.04, 0.058, j * 0.013 - 0.007, 0.008, 0.039, 0.021, 0x85bc42, 0, 0, -0.32)
    }
    const topping = fish.finish(null, name + ' · ネタ')
    const wrap = band?.finish(null, '海苔')
    function make() {
      const piece = node(null, name)
      piece.add(rice.clone(), topping.clone())
      if (wrap) piece.add(wrap.clone())
      return piece
    }
    return { make, rice, topping, wrap }
  })
}

function art(g, ctx, x, y, z, w, h, tilt = 0) {
  const map = texture(ctx.canvas)
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  panel.rotation.x = tilt
  panel.position.set(x, y, z)
  g.add(panel)
  return panel
}
function text(ctx, copy, x, y, size, color, family = 'Microsoft YaHei, Meiryo, sans-serif', maxWidth = ctx.canvas.width / ctx.getTransform().a) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold ' + size + 'px ' + family
  ctx.fillStyle = color
  ctx.fillText(copy, x, y, maxWidth)
}
const signs = {
  breakfast: {
    name: '神戸朝食処 · 现做早餐', cloth: '#732d25', wave: '#a74735', ground: '#6f291f',
    title: '神戸朝食処', jp: '港の朝食', jpX: 369, en: 'BREAKFAST', enX: 1004, size: 74,
  },
  lunch: {
    name: '鮨処 港 · 手握寿司', cloth: '#142f40', wave: '#2a4855', ground: '#162f40',
    title: '神戸鮨処港', jp: '握 り 寿 司', jpX: 510, en: 'S U S H I', enX: 1106, size: 84,
  },
  dinner: {
    name: '神戸鉄板焼 · 铁板晚餐', cloth: '#462035', wave: '#85414a', ground: '#422033',
    title: '神戸鉄板焼', jp: '鉄 板 焼', jpX: 338, en: 'TEPPANYAKI', enX: 971, size: 78,
  },
}

// The timber frame and lanterns stay in place as the kitchens change over.
function stand({ base, gear, sign }, utensils, batch, menu, service) {
  const style = signs[service]
  const frame = batch()
  let b = frame
  const rng = randomize(59)
  const plank = (x, z, w, d) => {
    b.box(x, 0.044, z, w - 0.07, 0.08, d - 0.06, charcoal)
    b.box(x, 0.464, z, w, 0.78, d, 0x633833)
    b.box(x, 0.829, z, w + 0.012, 0.026, d + 0.02, gold)
    b.box(x, 0.864, z, w + 0.03, 0.038, d + 0.035, sea)
    b.box(x, 0.904, z, w + 0.074, 0.048, d + 0.079, wood)
    const n = Math.round(w / 0.064)
    for (let j = 0; j < n; j++)
      b.box(
        x + ((j + 0.5) / n - 0.5) * w,
        0.447,
        z + d / 2 + 0.011,
        0.048,
        0.7,
        0.02,
        [0x9b5d43, 0xb3734e, 0xb67656, 0xbe7c56][j % 4],
      )
  }
  plank(0, 0.89, 4.724, 0.78)
  for (const s of [-1, 1]) {
    // Returns and rear store. Leave a gap behind the chef for access.
    plank(s * 2.01, -0.428, 0.66, 1.758)
    for (let i = 0; i < 8; i++) {
      b.box(2.344 * s, 0.45, -1.17 + i * 0.214, 0.025, 0.65, 0.197, [oak, 0xbc7754][i % 2])
      b.box(2.362 * s, 0.577, -1.17 + i * 0.214, 0.025, 0.022, 0.092, gold)
    }
    for (const z of [-1.15, 0.54]) {
      b.box(s * 2.124, 1.75, z, 0.086, 1.646, 0.095, charcoal)
      b.box(s * 2.124, 1.223, z, 0.094, 0.025, 0.105, gold)
      b.box(s * 2.124, 2.319, z, 0.094, 0.025, 0.105, gold)
    }
    b.box(2.124 * s, 2.476, -0.272, 0.105, 0.13, 2.027, oak)
  }
  b.box(0, 2.56, 0.555, 4.62, 0.092, 0.249, charcoal)
  b.box(0, 2.578, 0.682, 4.62, 0.012, 0.006, gold)
  b.box(0, 2.526, -1.145, 4.48, 0.078, 0.125, charcoal)
  for (let i = -10; i <= 10; i++) b.box(i * 0.2, 2.628, -0.36, 0.103, 0.047, 2.08, oak)
  // Continuous seigaiha wave print across a five-panel split noren.
  const cloth = canvas(2048, 256)
  cloth.fillStyle = style.cloth
  cloth.fillRect(0, 0, 2048, 256)
  cloth.lineWidth = 2.8
  cloth.strokeStyle = style.wave
  for (let j = 0; j < 5; j++)
    for (let i = -1; i < 26; i++) {
      const x = i * 85 + (j % 2) * 42.5,
        y = j * 32 + 181
      for (let r = 9; r <= 47; r += 9) {
        cloth.beginPath()
        cloth.arc(x, y, r, PI, 2 * PI)
        cloth.stroke()
      }
    }
  for (const [i, c] of [...style.title].entries()) {
    const u = 205 + i * 409.6
    text(cloth, c, u, 94, 119, '#f1d9ab', '"Yu Mincho","SimSun",serif')
    for (let j = -2; j <= 2; j++) {
      const a = cloth.createLinearGradient(u + j * 82 - 41, 0, u + j * 82 + 41, 0)
      a.addColorStop(0, 'rgba(0,0,0,.15)')
      a.addColorStop(0.55, 'rgba(255,255,255,.038)')
      a.addColorStop(1, 'rgba(0,0,0,.15)')
      cloth.fillStyle = a
      cloth.fillRect(u + j * 82 - 41, 0, 82, 256)
    }
  }
  const noren = new T.MeshBasicMaterial({ map: texture(cloth.canvas), side: T.DoubleSide })
  for (let j = -2; j <= 2; j++) {
    const geo = new T.PlaneGeometry(0.655, 0.406, 24, 4)
    const { position, uv } = geo.attributes
    for (let k = 0; k < position.count; k++) {
      const t = uv.getX(k),
        d = uv.getY(k)
      position.setZ(k, 0.008 * sin(t * 10 * PI) - 0.014 * (1 - d) ** 2)
      position.setY(k, position.getY(k) + 0.004 * cos(t * 10 * PI) * (1 - d))
      uv.setX(k, (j + 2 + t) / 5)
    }
    const sheet = new T.Mesh(geo, noren)
    sheet.position.set(j * 0.668, 2.325, 0.594)
    sign.noren.add(sheet)
  }
  for (const s of [-1, 1]) {
    b = frame
    const x = s * 1.881
    b.rod(v(x, 2.54, 0.659), v(x, 2.36, 0.659), 0.004, black)
    b.ball(x, 2.167, 0.659, 0.298, 0.464, 0.298, 0xffd395)
    for (let j = -6; j <= 6; j++) {
      const y = j * 0.029
      b.drum(x, 2.167 + y, 0.659, 0.15 * sqrt(1 - (y / 0.232) ** 2), 0.004, 0xc5723d, 1, undefined, 30)
    }
    for (const k of [-1, 1]) b.drum(x, 2.167 + k * 0.216, 0.659, 0.082, 0.047, charcoal)
    // Lacquered plate stacks, soy cruets and little tea bowls.
    b = utensils
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 5 + j; k++) {
        const y = 0.94 + k * 0.019
        b.drum(1.294 * s, y, 0.71 + 0.214 * j, 0.079, 0.017, sea, 1.18)
        b.drum(1.294 * s, y + 0.009, 0.71 + 0.214 * j, 0.094, 0.004, 0x89b4ae)
      }
    for (let i = 0; i < 3; i++) {
      const u = s * 1.64,
        z = 0.748 + i * 0.216
      b.drum(u, 0.989, z, 0.064, 0.12, 0x1c2934, 0.57)
      b.drum(u, 1.054, z, 0.048, 0.02, 0xaf3d32, 0.88)
      b.drum(u, 1.069, z, 0.02, 0.014, sea)
      b.rod(v(u, 1.014, z), v(u + s * 0.092, 1.073, z), 0.018, sea, 0.5)
    }
    const k = s * 0.972
    b.drum(k, 0.957, 0.799, 0.148, 0.058, oak, 0.97)
    b.drum(k, 0.976, 0.799, 0.15, 0.008, gold)
    for (let j = 0; j < 10; j++) {
      const a = j * 0.628
      b.ball(
        k + 0.078 * sin(a),
        1.019,
        0.799 + 0.078 * cos(a),
        0.057,
        0.162,
        0.029,
        j % 2 ? 0x476b44 : 0x789548,
        a,
        0.56,
      )
    }
    for (let j = 0; j < 7; j++) {
      const a = 2.4 * j,
        y = 1.16 + 0.052 * rng()
      b.rod(v(k, 0.99, 0.799), v(k + 0.079 * sin(a), y, 0.799 + 0.079 * cos(a)), 0.003, 0x55805d)
      b.ball(k + 0.079 * sin(a), y, 0.799 + 0.079 * cos(a), 0.039, 0.051, 0.039, j % 2 ? 0xf6977f : milk)
    }
    for (let j = 0; j < 4; j++) {
      const u = 1.971 * s,
        z = j * 0.316 - 0.855
      b.drum(u, 0.968, z, 0.133, 0.08, 0x865031, 1.01, 0.134)
      b.drum(u, 1.014, z, 0.135, 0.01, gold)
      b.drum(u, 1.029, z, 0.144, 0.022, 0xd5a06a)
      b.drum(u, 1.053, z, 0.029, 0.026, oak)
    }
    // Bound bamboo chopsticks.
    b.drum(1.979 * s, 1.003, 0.967, 0.073, 0.15, sea, 1.14)
    for (let j = 0; j < 33; j++) {
      const a = j * 2.4,
        r = 0.07 * sqrt(j / 33)
      b.rod(
        v(1.979 * s + r * 0.77 * cos(a), 1.062, 0.967 + r * 0.77 * sin(a)),
        v(1.979 * s + r * 1.22 * cos(a), 1.175 + rng() * 0.035, 0.967 + r * 1.22 * sin(a)),
        0.004,
        j % 3 ? oak : wood,
      )
    }
  }
  frame.finish(base, '檜の屋台・提灯')
  // Main sign, brass inlay and seal.
  const marque = canvas(1536, 256)
  marque.fillStyle = style.ground
  marque.fillRect(0, 0, 1536, 256)
  marque.strokeStyle = '#b08a54'
  marque.lineWidth = 3
  marque.strokeRect(14, 14, 1508, 228)
  text(marque, style.jp, style.jpX, 128, 131, '#f4ddb1', '"Yu Mincho", SimSun, serif')
  text(marque, style.en, style.enX, 128, style.size, '#f4ddb1', 'Georgia,serif')
  marque.fillStyle = '#a6372d'
  marque.fillRect(1344, 66, 83, 126)
  text(marque, '神', 1386, 101, 52, '#f7d7b5')
  text(marque, '戸', 1386, 155, 52, '#f7d7b5')
  sign.menu = art(sign.plate, marque, 0, 0.495, 1.35, 1.62, 0.27)
  const rim = batch()
  rim.box(0, 0.495, 1.32, 1.64, 0.29, 0.054, gold)
  rim.finish(sign.plate, '看板')
  if (service === 'lunch') cuttingBoard(b, rng)
  servicePass(gear, b, menu)
}

function cuttingBoard(b, rng) {
  // Hinoki cutting board on a dark stone surface, with knife rest and hangiri.
  b.box(0, 0.944, 0.69, 0.81, 0.032, 0.38, 0xf2cd92)
  b.box(0, 0.965, 0.69, 0.802, 0.01, 0.371, 0xeac489)
  for (let j = 0; j < 60; j++)
    b.box(rng() * 0.46 - 0.23, 0.97038, 0.519 + rng() * 0.34, 0.12 + rng() * 0.21, 0.00064, 0.00135, 0xd9b57d)
  b.box(-0.363, 0.987, 0.581, 0.03, 0.034, 0.089, oak)
  b.box(-0.153, 0.977, 0.581, 0.03, 0.014, 0.089, oak)
  b.drum(-0.682, 0.989, 0.693, 0.132, 0.122, 0xbb824e, 1.09)
  for (const y of [0.951, 1.032]) b.drum(-0.682, y, 0.693, y > 0.99 ? 0.145 : 0.136, 0.009, 0x735041)
  b.ball(-0.682, 1.047, 0.693, 0.264, 0.05, 0.264, milk)
  for (let i = 0; i < 86; i++) {
    const a = i * 2.4,
      r = sqrt(rng())
    b.grain(
      -0.682 + 0.128 * r * sin(a),
      1.047 + 0.025 * sqrt(1 - r * r),
      0.693 + 0.128 * r * cos(a),
      0.01,
      0.007,
      0.007,
      0xf7ecd5,
      a,
    )
  }
  // Fresh fish, shrimp and sea urchin in separate compartments.
  for (let i = 0; i < 3; i++) {
    const x = 0.537 + i * 0.095
    b.box(x, 0.943, 0.686, 0.093, 0.03, 0.267, sea)
    for (let k = 0; k < 5; k++)
      b.round(x, 0.973, 0.592 + k * 0.045, 0.079, 0.034, 0.043, [0xce3641, 0xfc773f, 0xf7a72f][i])
  }
}

export const servingX = (i, count) => (i - (count - 1) / 2) * 0.414

function servicePass(group, b, menu) {
  b.box(0, 0.949, 1.08, 1.346, 0.046, 0.35, charcoal)
  for (const [i, [name, jp, latin, hue]] of menu.entries()) {
    const x = servingX(i, menu.length)
    if (menu === labels) plate(b, x, 1.11)
    const placard = canvas(768, 208)
    placard.fillStyle = '#f2deb8'
    placard.fillRect(0, 0, 768, 208)
    placard.fillStyle = hue
    placard.fillRect(13, 12, 153, 184)
    text(placard, jp, 89, 106, jp.length === 1 ? 101 : 60, '#fdf3dc', '"Yu Mincho", SimSun, serif')
    text(placard, tr(name), 452, 78, 86, '#302327', '"Yu Gothic","Microsoft YaHei",sans-serif', 530)
    text(placard, latin.split('').join(' '), 452, 158, latin.length > 8 ? 35 : 45, hue, 'Georgia,serif', 530)
    b.box(x, 0.944, 1.286, 0.249, 0.032, 0.054, oak)
    b.box(x, 0.971, 1.292, 0.334, 0.1, 0.014, gold, 0, -0.78)
    art(group, placard, x, 0.978, 1.299, 0.322, 0.087, -0.78)
  }
}

// The face shares the same sculpted profile as other guests. Painting on the
// curved UV surface lets the eyes blink without placing decals in the air.
function portrait(closed) {
  const c = canvas(1024, 512)
  const line = (color, width, x, y, m, n, u, w) => {
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(m, n, u, w)
    c.lineCap = 'round'
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  const patch = (x, y, rx, ry, col) => {
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, 2 * PI)
    c.fillStyle = col
    c.fill()
  }
  const shade = c.createRadialGradient(512, 268, 22, 512, 268, 229)
  shade.addColorStop(0, '#f7c89f')
  shade.addColorStop(0.45, '#eeb58d')
  shade.addColorStop(1, '#b87759')
  c.fillStyle = shade
  c.fillRect(0, 0, 1024, 512)
  for (const s of [-1, 1]) {
    c.save()
    c.translate(512, 0)
    c.scale(s, 1)
    const blush = c.createRadialGradient(93, 319, 1, 93, 319, 42)
    blush.addColorStop(0, '#c458433f')
    blush.addColorStop(1, '#d55f4500')
    c.fillStyle = blush
    c.fillRect(44, 266, 100, 100)
    line('#583735', 8, 29, 253, 68, 231, 105, 251)
    line('#71483d', 4, 29, 258, 66, 235, 99, 250)
    if (closed) line('#442c2d', 5, 34, 289, 64, 300, 91, 284)
    else {
      patch(62, 289, 27, 11, '#ffefd9')
      patch(60, 290, 12.5, 11, '#39252a')
      patch(60, 292, 8.5, 8.5, '#231e27')
      patch(65, 286, 3.5, 3, '#fff4cf')
      line('#442c2d', 5.5, 35, 287, 63, 267, 92, 286)
      line('#9f5843', 2, 43, 300, 75, 303, 86, 297)
      line('#bd7853', 2.5, 44, 271, 67, 262, 86, 272)
    }
    line('#a26951', 2, 6, 350, 10, 346, 13, 349)
    c.restore()
  }
  line('#a05142', 3, 479, 381, 513, 394, 546, 381)
  line('#9f6246', 2, 498, 399, 512, 402, 527, 398)
  return texture(c.canvas)
}

function makeChef(group, batch) {
  const hips = node(group, '板前 · 姿勢', 0, 0.936, 0.255),
    head = node(hips, '板前 · 視線', 0, 0.693, 0.018)
  const torso = batch(),
    face = batch(),
    base = batch()
  const blazer = 0xe7e5de,
    collar = 0xf1f1e7
  for (const s of [-1, 1]) {
    base.round(s * 0.142, 0.47, 0, 0.192, 0.907, 0.208, indigo)
    base.round(s * 0.145, 0.065, 0.052, 0.185, 0.13, 0.317, black)
    face.ball(s * 0.085, -0.024, 0, 0.035, 0.053, 0.032, skin)
    face.ball(s * 0.09, -0.022, 0.013, 0.017, 0.03, 0.01, 0xd58a65)
    face.ball(s * 0.082, 0.016, -0.005, 0.02, 0.048, 0.032, black)
  }
  base.round(0, 0.718, 0.125, 0.386, 0.418, 0.025, sea)
  base.box(0, 0.525, 0.138, 0.352, 0.008, 0.009, 0x52748a)
  const legs = base.finish(group, '板前 · 前掛け')
  torso.drum(0, 0.547, 0.003, 0.067, 0.168, skin, 0.92, 0.066)
  torso.round(0, 0.249, 0, 0.415, 0.552, 0.281, blazer)
  torso.round(0, 0.39, 0, 0.467, 0.253, 0.269, blazer)
  torso.round(0, 0.068, 0, 0.431, 0.124, 0.302, sea)
  torso.round(0, 0.115, 0.002, 0.435, 0.013, 0.308, 0x526779)
  torso.round(-0.024, 0.074, 0.166, 0.07, 0.048, 0.043, indigo)
  for (const s of [-1, 1]) {
    torso.round(0.038 * s - 0.024, 0.079, 0.167, 0.067, 0.04, 0.029, indigo, 0, 0, s * 0.4)
    torso.round(0.034 * s - 0.024, 0.018, 0.166, 0.025, 0.119, 0.017, indigo, 0, 0, s * 0.33)
    torso.round(0.04 * s, 0.404, 0.141 + s * 0.013, 0.062, 0.308, 0.021, indigo, 0, 0, -0.68 * s)
    torso.round(0.052 * s, 0.396, 0.146 + s * 0.013, 0.052, 0.308, 0.023, collar, 0, 0, -0.68 * s)
    torso.rod(v(0.13 * s, 0.52, 0.138), v(0.068 * s, 0.548, -0.034), 0.03, collar)
  }
  torso.round(0.148, 0.363, 0.143, 0.07, 0.036, 0.007, indigo)
  torso.box(0.148, 0.362, 0.147, 0.044, 0.004, 0.003, gold)
  torso.finish(hips, '板前 · 白衣')
  const openMap = portrait(false),
    shutMap = portrait(true)
  const skinMat = new T.MeshBasicMaterial({ map: openMap })
  head.add(new T.Mesh(sculptHead(), skinMat))
  face.part(sculptHead(true), 0, 0, 0, 1, 1, 1, black)
  face.drum(0, 0.035, 0, 0.105, 0.036, indigo, 0.993, 0.119, 36)
  face.drum(0, 0.082, 0, 0.107, 0.079, collar, 1.004, 0.12, 40)
  face.drum(0, 0.118, 0, 0.108, 0.014, 0xe3decf, 0.999, 0.121, 40)
  face.drum(0, 0.154, 0, 0.108, 0.068, blazer, 0.942, 0.121, 40)
  face.ball(0, 0.188, 0, 0.205, 0.018, 0.228, blazer)
  face.ball(0, 0.085, 0.12, 0.032, 0.032, 0.005, indigo)
  face.ball(-0.002, 0.085, 0.1225, 0.015, 0.008, 0.003, 0xf9d19d)
  face.grain(0.0065, 0.085, 0.1225, 0.008, 0.011, 0.003, 0xf9d19d)
  face.finish(head, '板前 · 和帽子')
  head.scale.setScalar(1.11)

  function limb(s) {
    const upper = batch(),
      fore = batch(),
      palm = batch(),
      fingers = batch()
    upper.drum(0, 0.45, 0, 0.073, 0.91, blazer, 1.22, 0.071, 18)
    upper.ball(0, 0.904, 0, 0.179, 0.48, 0.178, blazer)
    upper.drum(0, 0.063, 0, 0.081, 0.187, collar, 1, 0.082, 20)
    upper.drum(0, 0.102, 0, 0.083, 0.013, 0xbbc6c5)
    fore.drum(0, 0.5, 0, 0.036, 1, skin, 1.53, 0.038, 18)
    fore.ball(0, 1, 0, 0.116, 0.317, 0.119, skin)
    fore.ball(0, 0, 0, 0.078, 0.19, 0.081, skin)
    // Rig the hand at the center of the palm. The four fingers tuck over
    // the portion while the thumb closes from its opposite side.
    palm.ball(0, 0, 0, 0.088, 0.054, 0.102, skin)
    palm.ball(-s * 0.039, -0.019, 0.005, 0.028, 0.048, 0.066, skin, 0, -0.24, -s * 0.27)
    for (let j = 0; j < 4; j++) {
      const x = s * (j - 1.5) * 0.0189,
        h = 0.049 - 0.004 * abs(j - 1)
      fingers.ball(x, 0, h * 0.368, 0.021, 0.022, h, skin, 0, 0.21)
      fingers.ball(x, -0.02, h * 0.78, 0.018, 0.044, 0.019, skin, 0, -0.23)
      fingers.ball(x, -0.034, h * 0.7, 0.018, 0.019, 0.025, skin, 0, 0.33)
      fingers.ball(x, -0.026, h * 0.999, 0.013, 0.016, 0.004, 0xf3cfb2, 0, -0.19)
    }
    const a = upper.finish(group, '割烹着'),
      b = fore.finish(group, '前腕')
    const hand = node(group, '手のひら')
    palm.finish(hand, '掌')
    const tips = fingers.finish(hand, '指')
    tips.position.set(0, 0, 0.028)
    const shoulder = v(0.211 * s, 0.453, 0),
      axis = v(0, 1, 0),
      wrist = v(),
      top = v(),
      elbow = v(),
      dir = v(),
      bend = v()
    function aim(mesh, from, to) {
      dir.subVectors(to, from)
      mesh.position.copy(from)
      mesh.scale.y = dir.length()
      mesh.quaternion.setFromUnitVectors(axis, dir.normalize())
    }
    return (target, curl, turn = 0, roll = 0) => {
      hand.position.copy(target)
      hand.rotation.set(0.17, turn, roll, 'YXZ')
      tips.rotation.x = 0.03 + curl * 0.71
      wrist.set(0, 0, -0.042).applyQuaternion(hand.quaternion).add(target)
      top.copy(shoulder).applyQuaternion(hips.quaternion).add(hips.position)
      dir.subVectors(wrist, top)
      const d = dir.length(),
        l = 0.326,
        r = 0.303
      dir.normalize()
      const reach = min(d, l + r - 0.001)
      const mid = (reach ** 2 + l * l - r * r) / (2 * reach)
      // Reach over the pot rims to the pass with the elbow out. Keeping
      // the working bend down here drove the sleeve through the broth.
      const across = smoothstep(target.z, 0.74, 0.98)
      bend.set(s * (0.62 + 0.58 * across), -1 + 1.17 * across, -0.61)
      bend.addScaledVector(dir, -bend.dot(dir)).normalize()
      elbow
        .copy(top)
        .lerp(wrist, mid / reach)
        .addScaledVector(bend, sqrt(max(0, l * l - mid * mid)))
      aim(a, elbow, top)
      aim(b, wrist, elbow)
    }
  }
  const right = limb(-1),
    left = limb(1)
  const welcomeRight = v(),
    welcomeLeft = v()
  return (t, gaze, lean, dx, bow, r, l, grip, squeeze, holding) => {
    // Each shift greets the guest with empty hands, then reaches for the tools.
    const { welcome = 0, bow: dip = 0 } = group.userData
    if (welcome > 0) {
      gaze *= 1 - welcome
      dx *= 1 - welcome
      lean = lerp(lean, 0.48 * dip, welcome)
      bow = lerp(bow, -2.55 + 4.25 * dip, welcome)
      grip = lerp(grip, 0.1, welcome)
      squeeze *= 1 - welcome
      holding *= 1 - welcome
      r = welcomeRight.set(-0.092, 1.13 - 0.044 * dip, 0.471).lerp(r, 1 - welcome)
      l = welcomeLeft.set(0.092, 1.13 - 0.044 * dip, 0.471).lerp(l, 1 - welcome)
    }
    hips.position.set(dx, 0.936 - 0.059 * lean + 0.004 * sin(3.1 * t), 0.255 + 0.096 * lean)
    hips.rotation.set(0.11 + 0.39 * lean, 0.267 * gaze, -0.047 * dx, 'YXZ')
    legs.position.set(dx * 0.78, 0, 0.255 + 0.076 * lean)
    head.rotation.set(0.325 + 0.099 * bow - 0.182 * lean + 0.022 * sin(4.6 * t), 0.36 * gaze, 0.035 * sin(3 * t), 'YXZ')
    skinMat.map = t % 3.29 < 0.118 ? shutMap : openMap
    right(r, grip, 0.55 * (1 - holding), 0.17 + squeeze * 0.42)
    left(l, grip, -0.62, -0.16 - squeeze * 0.58)
  }
}

function knifeModel(batch, group) {
  const blade = batch()
  blade.rod(v(-0.081, 0, 0), v(0.07, 0, 0), 0.016, 0x4a3028, 0.83)
  blade.rod(v(0.042, 0, 0), v(0.075, 0, 0), 0.015, black)
  blade.rod(v(0.05, 0, 0), v(0.055, 0, 0), 0.0155, gold)
  const outline = new T.Shape()
  outline.moveTo(0.069, 0.006)
  outline.lineTo(0.345, 0.002)
  outline.quadraticCurveTo(0.327, -0.032, 0.244, -0.036)
  outline.lineTo(0.085, -0.036)
  outline.lineTo(0.085, -0.005)
  outline.lineTo(0.069, -0.005)
  outline.closePath()
  blade.part(new T.ExtrudeGeometry(outline, { bevelEnabled: false, depth: 0.004 }), 0, 0, -0.002, 1, 1, 1, 0xc6d0d4)
  blade.box(0.172, -0.031, 0.002, 0.174, 0.006, 0.002, 0xf2f1e6)
  blade.box(0.193, 0.003, 0.002, 0.226, 0.003, 0.002, 0x758996)
  return blade.finish(group, '柳刃包丁')
}

export function makeFoodStand(menu, split = true, service = 'breakfast') {
  const { batch, mat } = counterKit()
  const group = node(null, signs[service].name, 0, 0, Z)
  const blocks = [[-2.4, 2.4, Z - 1.35, Z + 1.35]]
  const base = node(group, '屋台')
  const sign = node(group, '屋号')
  sign.noren = node(sign, 'のれん')
  sign.plate = node(sign, '銘板')
  const gear = node(group, '調理台')
  const chef = split ? node(group, '料理人') : group
  const fixed = batch()
  const shell = { group, blocks, base, sign, gear, chef }
  stand(shell, fixed, batch, menu, service)
  return { shell, fixed, batch, mat, pose: makeChef(chef, batch) }
}

export function makeSushiIsland({ split = false } = {}) {
  const { shell, fixed, batch, mat, pose: chef } = makeFoodStand(labels, split, 'lunch')
  const group = shell.gear
  const knife = knifeModel(batch, group)
  const portions = makeNigiri(batch)
  // A separate takeaway box gets the surplus from untouched displays.
  for (const x of [-0.802, 0.802]) {
    fixed.box(x, 0.955, 1.109, 0.224, 0.054, 0.174, sea)
    fixed.box(x, 0.982, 1.109, 0.212, 0.004, 0.161, 0xb94b38)
  }
  const lidBits = batch()
  lidBits.box(0, 0.038, 0.086, 0.227, 0.076, 0.176, charcoal)
  lidBits.box(0, 0.075, 0.086, 0.228, 0.011, 0.177, gold)
  lidBits.box(0, 0.084, 0.086, 0.221, 0.01, 0.17, sea)
  lidBits.box(0, 0.091, 0.086, 0.044, 0.005, 0.046, 0xbe4f31, PI / 4)
  const lid = lidBits.finish(group, '折詰 · 蓋')
  lid.position.set(0.802, 0.981, 1.023)
  const leftLid = lid.clone()
  leftLid.position.x = -0.802
  group.add(leftLid)
  fixed.finish(group, '檜カウンター · 手元・器具・食器')
  const slots = portions.map(({ make }, i) =>
    [0, 1].map((j) => {
      const piece = make()
      piece.position.set(servingX(i, labels.length), riceY, 1.11 + (j ? -0.041 : 0.041))
      piece.rotation.y = -0.05
      piece.visible = j === 0
      group.add(piece)
      return piece
    }),
  )
  const foods = slots.map((pair, i) => ({
    x: servingX(i, labels.length),
    y: riceY + 0.03,
    z: Z + 1.11,
    name: labels[i][0],
    available: () => pair.some((item) => item.visible),
    take() {
      const item = pair.find((item) => item.visible)
      if (!item) return null
      item.visible = false
      return portions[i].make()
    },
  }))
  // Each piece follows one physical path. No serving is selectable while in
  // the chef's hand. An empty plate is prioritised on the next cycle.
  const rice = portions[0].rice.clone()
  const tops = portions.map((p) => p.topping.clone())
  group.add(rice, ...tops)
  // Keeping each sector of the nori intact as it curls avoids stretching
  // the corners of the strip across the mouth of a half-formed gunkan.
  const wrap = portions[2].wrap.clone()
  wrap.geometry = wrap.geometry.clone()
  group.add(wrap)
  const position = wrap.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const noriRest = position.array.slice()
  const perSector = position.count / 36
  let noriCurl = 1
  function curlNori(amount) {
    if (amount === noriCurl) return
    noriCurl = amount
    const radius = max(0.0001, amount)
    const normal = (a) => Math.atan2(-0.033 * sin(a), 0.055 * cos(a))
    for (let j = 0; j < 36; j++) {
      const a = ((j > 27 ? j - 36 : j) * PI) / 18 - PI / 2
      const b = a * radius
      const turn = normal(b) - normal(a),
        c = cos(turn),
        s = sin(turn)
      const cx = (-(0.043 + radius * 0.012) * sin(b)) / radius,
        cz = 0.033 + (0.033 * (cos(b) - 1)) / radius
      for (let k = j * perSector; k < (j + 1) * perSector; k++) {
        const x = noriRest[k * 3] + 0.055 * sin(a),
          z = noriRest[k * 3 + 2] - 0.033 * cos(a)
        position.setXYZ(k, cx + x * c + z * s, noriRest[k * 3 + 1], cz + z * c - x * s)
      }
    }
    position.needsUpdate = true
  }
  wrap.frustumCulled = false
  const stock = portions.map((_, i) => {
    const b = batch()
    if (!i) {
      b.round(-0.067, 0.025, 0, 0.16, 0.05, 0.088, 0xd63148)
      for (let j = -3; j <= 3; j++) b.box(-0.067 + j * 0.016, 0.0502, 0, 0.002, 0.001, 0.069, 0xf57870, 0.34)
    } else if (i === 1) {
      for (let j = -1; j <= 1; j++) {
        b.ball(-0.068 + j * 0.043, 0.023, 0, 0.044, 0.045, 0.077, 0xf8d9b1)
        for (let k = -1; k <= 1; k++) b.ball(-0.068 + j * 0.043, 0.023, k * 0.02, 0.045, 0.047, 0.012, 0xef6b36)
      }
    } else {
      for (let j = 0; j < 5; j++) b.box(-0.064, 0.002 + j * 0.004, 0, 0.14, 0.003, 0.087, j % 2 ? 0x324a40 : 0x1e3539)
    }
    const tray = b.finish(group, 'まな板 · ' + labels[i][2])
    tray.position.set(0, board, 0.669)
    return tray
  })
  const right = v(),
    left = v(),
    middle = v(),
    cut = v(-0.066, board - 0.032, 0.743),
    rest = v(-0.324, 1.02, 0.581)
  const homeRight = v(-0.339, 1.056, 0.549),
    homeLeft = v(0.274, 1.1, 0.624)
  const forming = v(0.051, 1.162, 0.703),
    tub = v(-0.682, 1.088, 0.694)
  const reach = (p, to, f, lift = 0) => {
    p.lerp(to, f)
    p.y += sin(PI * f) * lift
    return p
  }
  const tmp = v()
  let target = 0,
    elapsed = 0,
    time = 0.25,
    choice = 0,
    plated = false,
    spare = null,
    serve = null
  function begin() {
    const order = [choice, (choice + 1) % 3, (choice + 2) % 3]
    // Keep one sushi on every plate before filling the second spot.
    target = order.find((i) => !foods[i].available()) ?? order.find((i) => slots[i].some((o) => !o.visible)) ?? choice
    choice = (target + 1) % 3
    spare = slots[target].every((o) => o.visible) ? slots[target][1] : null
    if (spare) {
      spare.visible = false
      elapsed = -1.38
    } else elapsed = 0
    plated = false
    serve = slots[target].find((o) => !o.visible)
  }
  function animate(t) {
    const top = tops[target]
    for (let i = 0; i < 3; i++) {
      tops[i].visible = i === target && t >= 0 && !plated
      stock[i].visible = i === target
    }
    right.copy(homeRight)
    left.copy(homeLeft)
    knife.position.copy(rest)
    knife.rotation.set(0, 0, 0)
    lid.rotation.x = leftLid.rotation.x = 0
    rice.visible = false
    wrap.visible = target === 2 && !plated
    // Clear one excess piece into the takeout box while the second one
    // stays available. The old serving is removed only once the lid shuts.
    if (t < 0) {
      const hand = target === 0 ? right : left
      const close = smoothstep(t, -1.38, -1.06)
      const carry = smoothstep(t, -1.06, -0.39)
      const retreat = smoothstep(t, -0.39, -0.06)
      const lean = close * (1 - retreat)
      const boxLid = target === 0 ? leftLid : lid
      const x = lerp(spare.position.x, boxLid.position.x, carry)
      middle.set(x, lerp(riceY, 0.986, carry) + 0.166 * sin(carry * PI), lerp(spare.position.z, 1.109, carry))
      top.visible = rice.visible = t < -0.07
      rice.scale.set(1, 1, 1)
      rice.rotation.set(0, 0, 0)
      top.position.copy(middle)
      top.rotation.set(0, 0, 0)
      rice.position.copy(middle)
      if (wrap.visible) {
        curlNori(1)
        wrap.position.copy(middle)
        wrap.rotation.set(0, 0, 0)
        wrap.visible = rice.visible
      }
      boxLid.rotation.x = -1.47 * smoothstep(t, -1.21, -0.7) * (1 - smoothstep(t, -0.3, -0.07))
      reach(hand, tmp.copy(middle).add(v(target === 0 ? -0.029 : 0.029, 0.067, -0.035)), lean, 0.121)
      if (target === 0) left.lerp(v(0.189, 1.15, 0.684), lean)
      else right.lerp(v(-0.186, 1.15, 0.684), lean)
      chef(time, x * lean, lean, 0.41 * x * lean, lean, right, left, 0.72 + 0.22 * lean, lean, 1 - lean)
      return
    }
    const s = (a, b) => smoothstep(t, a, b)
    const knifeGrip = 1 - s(1.89, 2.09)
    const uni = target === 2
    const press = s(2.96, 3.24) * (1 - (uni ? s(3.42, 3.76) : s(4.18, 4.52)))
    const knead = (1 - cos((t - 2.99) * 4.96 * PI)) * 0.5 * press
    const boardGrab = uni ? s(4.36, 4.76) : s(4.2, 4.74)
    const dress = s(4.79, 5.43)
    const seal = (1 - cos((t - 5.43) * PI * 6.28)) * 0.5 * s(5.39, 5.54) * (1 - s(5.89, 6.09))
    const plate = s(6.07, 6.92)
    const withdraw = s(6.96, 7.84)
    const reachPlate = plate * (1 - withdraw)
    // Draw the blade down and back twice. The strip stays on the board.
    const slice = (a) => s(a, a + 0.31) * (1 - s(a + 0.31, a + 0.56))
    const push = s(0.02, 0.476) * (1 - s(1.53, 1.92))
    const draw = slice(0.476) + slice(1.05)
    knife.position.lerp(tmp.set(-0.245 - draw * 0.116, 1.117 - draw * 0.11, 0.716 + 0.003 * s(1, 1.15)), push)
    knife.rotation.z = 0.08 * push * (1 - draw)
    top.position.copy(cut)
    if (uni) top.position.y = board - 0.033
    top.position.z += 0.036 * s(1.31, 1.71)
    top.rotation.set(0, 0, 0)
    const stabilise = s(0.01, 0.45) * (1 - s(1.55, 2.18))
    left.lerp(tmp.set(0.029, 1.064, 0.598), stabilise)
    right.lerp(tmp.copy(knife.position).add(v(-0.015, 0.036, -0.032)), knifeGrip)
    // Scoop rice, roll and press it between the palm and two fingers.
    const scoop = s(1.94, 2.42),
      gather = s(2.42, 3.07)
    middle.copy(tub)
    reach(middle, forming, gather, 0.103)
    middle.y += 0.028 * knead + 0.014 * seal
    middle.z += 0.017 * sin((t - 3) * PI * 4.96) * press
    rice.visible = t >= 2.41 && !plated
    rice.scale.set(
      0.7 + 0.3 * gather + 0.064 * knead,
      1.28 - 0.28 * gather - 0.132 * knead - 0.06 * seal,
      1 + 0.15 * (1 - gather),
    )
    rice.rotation.set(0.21 * knead, 0.15 * sin((t - 3) * PI * 3) * press, -0.16 * press)
    reach(right, tmp.copy(middle).add(v(-0.028, 0.052, -0.03)), scoop, 0.146)
    reach(left, tmp.copy(forming).add(v(0.059, 0.041, -0.027)), s(2, 2.93), 0.124)
    left.y += 0.027 * knead
    right.x -= 0.036 * (1 - knead) * press
    right.y += 0.058 * (1 - knead) * press
    // For gunkan, pick up a sheet of nori and curl it around the rice
    // before the sea urchin is lifted onto the wrapped piece.
    if (uni && !plated) {
      const grasp = s(3.43, 3.81),
        lift = s(3.83, 4.23),
        roll = s(4.12, 4.5)
      wrap.position.set(-0.066, board - 0.01, 0.685)
      reach(wrap.position, middle, lift, 0.062)
      wrap.rotation.set((-PI / 2) * (1 - lift), 0, 0)
      curlNori(roll)
      reach(right, tmp.copy(wrap.position).add(v(-0.018, 0.09 - 0.042 * lift, -0.055 + 0.043 * lift)), grasp, 0.071)
    }
    // Retrieve the topping and settle it on the rice.
    if (t >= 4.2) {
      reach(top.position, middle, dress, 0.103)
      reach(right, tmp.copy(top.position).add(v(-0.029, 0.078, -0.038)), boardGrab, 0.052)
      right.y += 0.032 * seal
      left.y += 0.014 * seal
    }
    if (t >= 6.07) {
      reach(middle, serve.position, plate, 0.052)
      top.rotation.y = rice.rotation.y = -0.05 * plate
      top.position.copy(middle)
      if (uni) {
        wrap.position.copy(middle)
        wrap.rotation.y = rice.rotation.y
      }
      const supporting = target === 0 ? right : left,
        free = target === 0 ? left : right
      const side = target === 0 ? -1 : 1
      supporting.lerp(tmp.copy(middle).add(v(side * 0.034, 0.066, -0.034)), s(6.07, 6.2))
      free.lerp(target === 0 ? homeLeft : homeRight, s(6.07, 6.49))
      reach(supporting, target === 0 ? homeRight : homeLeft, withdraw, 0.112)
      if (t >= 6.92 && !plated) {
        serve.visible = true
        rice.visible = top.visible = wrap.visible = false
        plated = true
      }
    }
    rice.position.copy(middle)
    const latter = s(4.14, 4.73) * (1 - s(4.79, 5.45))
    const fetch = scoop * (1 - gather)
    const gaze = -0.155 * push - 0.6 * fetch - 0.215 * latter + (target - 1) * 0.59 * reachPlate
    const lean = 0.2 * push + 0.265 * fetch + 0.25 * latter + 0.948 * reachPlate
    const dx = (target - 1) * 0.179 * reachPlate - 0.213 * fetch
    chef(
      time,
      gaze,
      lean,
      dx,
      draw + 0.43 * knead + reachPlate,
      right,
      left,
      0.18 + knifeGrip * 0.54 + 0.68 * knead + 0.45 * latter + 0.43 * seal + 0.43 * reachPlate + 0.54 * s(7.2, 7.84),
      0.52 * gather * (1 - withdraw) + 0.24 * knead,
      knifeGrip + s(7.2, 7.84),
    )
  }
  function update(dt = 0, sun = 1, ambient = dt) {
    // Account for long frame steps and simulated time skips. Completing
    // the last animation frame first commits the dish exactly once.
    if (!Number.isFinite(dt) || dt < 0) return
    time += ambient
    elapsed += dt
    while (elapsed >= 7.88) {
      const remainder = elapsed - 7.88
      animate(7.88)
      begin()
      elapsed += remainder
    }
    animate(elapsed)
    mat.color.setRGB(0.985 + 0.015 * sun, 0.926 + 0.074 * sun, 0.82 + 0.18 * sun)
  }
  function prepare() {
    choice = 0
    for (const [first, reserve] of slots) {
      first.visible = true
      reserve.visible = false
    }
    begin()
    update()
  }
  prepare()
  return { ...shell, foods, update, prepare }
}
