import * as T from 'three'
import { browning } from './griddle.js'
import { makeFoodStand, servingX } from './sushi.js'
import { canvas, texture, randomize } from './surfaces.js'

const { sin, cos, PI, max, sqrt } = Math
const { smoothstep, lerp } = T.MathUtils
const menu = [
  ['酱油拉面', '醤油', 'SHOYU', '#823b28'],
  ['味噌拉面', '味噌', 'MISO', '#935617'],
  ['太阳煎蛋', '玉子', 'FRIED EGG', '#a44923'],
]
const v = (x, y, z) => new T.Vector3(x, y, z)
const cream = 0xffedce,
  navy = 0x173c50,
  copper = 0xc88648,
  iron = 0x30323a
const silver = 0xb8c7c9,
  steel = 0x6e8287,
  brass = 0xe0b362
const board = 0.946,
  pass = 0.972,
  grillY = 0.966
const plateX = 0.036,
  workZ = 0.695,
  eggX = 0.38,
  waterX = -0.59,
  stockX = -0.259
const slotX = (i) => servingX(i, menu.length)

function ware(b, profile, color, x = 0, y = 0, z = 0) {
  b.part(
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      36,
    ),
    x,
    y,
    z,
    1,
    1,
    1,
    color,
  )
}
function ring(b, x, y, z, r, d, color, segments = 32) {
  b.part(new T.TorusGeometry(r, d, 5, segments), x, y, z, 1, 1, 1, color, 0, PI / 2)
}
function curve(b, points, radius, color, segments = 19) {
  b.part(new T.TubeGeometry(new T.CatmullRomCurve3(points), segments, radius, 5), 0, 0, 0, 1, 1, 1, color)
}
function bowl(b, i) {
  const tint = i ? 0xa23728 : 0x1c5363
  ware(
    b,
    [
      [0, 0],
      [0.051, 0],
      [0.052, 0.012],
      [0.071, 0.022],
      [0.098, 0.051],
      [0.116, 0.08],
      [0.126, 0.112],
      [0.126, 0.116],
      [0.12, 0.116],
      [0.11, 0.081],
      [0.067, 0.033],
      [0, 0.031],
    ],
    tint,
  )
  ware(
    b,
    [
      [0.1255, 0.112],
      [0.1263, 0.116],
      [0.124, 0.118],
      [0.119, 0.117],
      [0.109, 0.081],
      [0.068, 0.034],
      [0, 0.032],
    ],
    cream,
  )
  for (const [r, y] of [
    [0.052, 0.006],
    [0.118, 0.086],
    [0.1258, 0.111],
  ])
    ring(b, 0, y, 0, r, 0.00135, brass)
  for (let j = 0; j < 30; j++) {
    const a = (j * PI) / 15
    b.grain(0.121 * sin(a), 0.099, 0.121 * cos(a), 0.012, 0.015, 0.0035, j % 2 ? cream : brass, a, 0.3)
  }
}

// Springy individual strands, sliced chashu, fried egg, narutomaki, nori,
// sweetcorn, butter and scallion rings share the same model in hand and on the pass.
function ramen(batch, i, sunny) {
  const rng = randomize(461 + i)
  const china = batch(),
    soup = batch(),
    noodles = batch()
  const garnishes = new T.Group()
  garnishes.name = '具材'
  let toppings = batch()
  function ingredient(name) {
    toppings.finish(garnishes, name)
    toppings = batch()
  }
  bowl(china, i)
  soup.drum(0, 0.089, 0, 0.111, 0.016, i ? 0xd7873a : 0x8b431e, 1.035, 0.111, 40)
  for (let j = 0; j < 27; j++) {
    const a = rng() * 6.28,
      r = 0.072 + rng() * 0.033
    soup.ball(r * cos(a), 0.0973, r * sin(a), 0.003 + rng() * 0.01, 0.0011, 0.005, i ? 0xffca57 : 0xee9637)
  }
  for (let j = 0; j < 12; j++) {
    const a = j * 2.4
    const points = Array.from({ length: 23 }, (_, k) => {
      const t = (k / 22) * 2 * PI,
        w = 0.072 + 0.008 * cos(5 * t + 2 * j)
      const x = w * cos(t) + 0.013 * sin(a),
        z = 0.034 * sin(t) + 0.01 * sin(6 * t + j) + 0.018
      return v(x * cos(a) - z * sin(a), 0.098 + 0.004 * sin(t * 5 + j) + 0.0004 * j, x * sin(a) + z * cos(a))
    })
    curve(noodles, points, 0.0023, j % 2 ? 0xffda78 : 0xffeba6, 34)
  }
  for (let k = 0; k < 2; k++) {
    const x = -0.06 + k * 0.042,
      z = 0.026 - 0.02 * k,
      h = 0.108 + 0.006 * k
    toppings.ball(x, h, z, 0.081, 0.011, 0.074, 0xa25734)
    toppings.ball(x, h + 0.003, z, 0.072, 0.009, 0.069, 0xf1a275)
    curve(
      toppings,
      Array.from({ length: 31 }, (_, j) => {
        const t = j * 0.49,
          r = 0.0018 + 0.00098 * j
        return v(x + r * cos(t), h + 0.0084 - r * 0.08, z + r * sin(t))
      }),
      0.0019,
      0xffdaa0,
      32,
    )
    ingredient('叉焼')
  }
  for (let k = -1; k <= 1; k++) {
    toppings.box(
      -0.052 + 0.036 * k,
      0.128,
      -0.058 - 0.018 * k,
      0.048,
      0.093,
      0.003,
      k === 0 ? 0x223c2d : 0x304532,
      -0.56,
      -0.3,
      0.18 * k,
    )
    for (let j = 0; j < 4; j++)
      toppings.grain(
        -0.052 + 0.036 * k + j * 0.008 - 0.014,
        0.145,
        -0.058 - 0.018 * k + j * 0.004 - 0.009,
        0.004,
        0.048,
        0.002,
        0x465739,
        -0.56,
        -0.3,
        0.1 * k,
      )
  }
  ingredient('海苔')
  if (!i) {
    const x = 0.058,
      z = -0.042
    toppings.drum(x, 0.109, z, 0.026, 0.012, 0xffeddb)
    for (let j = 0; j < 14; j++)
      toppings.ball(x + 0.024 * sin((j * PI) / 7), 0.109, z + 0.024 * cos((j * PI) / 7), 0.009, 0.012, 0.009, 0xffeddb)
    curve(
      toppings,
      Array.from({ length: 26 }, (_, j) => v(x + 0.0008 * j * cos(0.54 * j), 0.115, z + 0.0008 * j * sin(0.54 * j))),
      0.0019,
      0xfa7181,
      30,
    )
    ingredient('なると')
    for (let k = -1; k <= 1; k++)
      toppings.box(0.007 + 0.012 * k, 0.112 + 0.004 * k, -0.035, 0.011, 0.012, 0.056, 0xd89552, -0.36)
  } else {
    for (let j = 0; j < 30; j++) {
      const r = 0.031 * sqrt(j / 30)
      toppings.round(
        0.056 + r * sin(2.4 * j),
        0.12 - 0.54 * r,
        -0.041 + r * cos(2.4 * j),
        0.011,
        0.012,
        0.013,
        j % 2 ? 0xffbc0b : 0xffda39,
        1.7 * j,
      )
    }
    ingredient('コーン')
    toppings.round(0.004, 0.113, -0.034, 0.037, 0.015, 0.035, 0xffec8b, -0.35)
  }
  ingredient(i ? 'バター' : 'メンマ')
  for (let j = 0; j < 23; j++) {
    const r = 0.031 * sqrt(j / 23)
    ring(
      toppings,
      -0.009 + r * cos(2.4 * j),
      0.123 - 0.48 * r,
      0.064 + r * sin(2.4 * j),
      0.005,
      0.00185,
      [0x4f9b3e, 0x82b741, 0xadd55c][j % 3],
      10,
    )
  }
  const meal = new T.Group()
  meal.name = menu[i][0]
  china.finish(meal, '丼')
  soup.finish(meal, 'スープ')
  noodles.finish(meal, 'ちぢれ麺')
  ingredient('青ねぎ')
  const egg = sunny.clone()
  egg.position.set(0.054, 0.106, 0.038)
  egg.scale.set(0.54, 0.72, 0.54)
  garnishes.add(egg)
  meal.add(garnishes)
  return meal
}

function friedEgg(batch) {
  const meal = new T.Group()
  meal.name = menu[2][0]
  const china = batch(),
    egg = batch(),
    greens = batch()
  ware(
    china,
    [
      [0, 0],
      [0.07, 0],
      [0.072, 0.007],
      [0.099, 0.012],
      [0.118, 0.021],
      [0.114, 0.024],
      [0.078, 0.012],
      [0, 0.012],
    ],
    navy,
  )
  ring(china, 0, 0.023, 0, 0.115, 0.0016, brass)
  ring(china, 0, 0.0206, 0, 0.103, 0.0012, 0x8cbbae)
  china.finish(meal, '瑠璃皿')
  // Irregular crisp edge with a domed yolk, rather than a perfect white disc.
  const edge = new T.Shape()
  for (let j = 0; j <= 80; j++) {
    const a = (j * PI) / 40,
      r = 0.061 + 0.007 * cos(3 * a) + 0.003 * sin(7 * a) + 0.002 * cos(14 * a)
    const x = r * 1.2 * cos(a),
      z = r * sin(a)
    if (!j) edge.moveTo(x, z)
    else edge.lineTo(x, z)
  }
  const white = new T.ExtrudeGeometry(edge, { depth: 0.004, bevelSegments: 2, bevelThickness: 0.002, bevelSize: 0.002 })
  egg.part(white, 0, 0.003, 0, 1.028, 1.03, 0.65, 0xdb8532, 0, -PI / 2)
  egg.part(white, 0, 0.005, 0, 1, 1, 1, 0xfff2d5, 0, -PI / 2)
  egg.ball(-0.009, 0.011, 0, 0.096, 0.012, 0.081, 0xfffae7)
  egg.ball(-0.01, 0.014, 0, 0.059, 0.04, 0.057, 0xfca312)
  egg.ball(-0.009, 0.02, 0, 0.051, 0.031, 0.049, 0xffb516)
  egg.ball(-0.018, 0.033, 0.009, 0.015, 0.003, 0.007, 0xffe6a4, 0.4)
  const rng = randomize(318)
  for (let j = 0; j < 50; j++) {
    const a = 2.4 * j,
      r = 0.036 + rng() * 0.017
    egg.grain(r * cos(a) * 1.15, 0.011, r * sin(a), 0.003, 0.0019, 0.002, j % 3 ? 0x652e0e : 0xb35228, a)
  }
  egg.finish(meal, '目玉焼き').position.y = 0.012
  for (let j = 0; j < 6; j++)
    greens.ball(
      -0.066 + 0.013 * j,
      0.022,
      -0.076 - 0.013 * cos(j),
      0.031,
      0.016,
      0.055,
      j % 2 ? 0x72aa49 : 0x47934b,
      j * 0.61,
      0.28,
    )
  for (const x of [0.058, 0.081]) {
    greens.ball(x, 0.029, -0.051, 0.038, 0.035, 0.037, 0xe23e26)
    greens.ball(x - 0.006, 0.04, -0.04, 0.009, 0.008, 0.008, 0xff8768)
    greens.grain(x, 0.047, -0.052, 0.025, 0.007, 0.024, 0x628736)
  }
  greens.finish(meal, 'サラダ')
  return meal
}

function kitchen(b) {
  b.round(plateX, 0.937, workZ, 0.263, 0.018, 0.298, 0xb97b4b)
  // Twin induction pots. The basket and the ladle below follow the chef's hand.
  for (const x of [waterX, stockX]) {
    b.round(x, 0.949, workZ, 0.319, 0.042, 0.36, iron)
    b.drum(x, 1.029, workZ, 0.134, 0.125, steel, 1.022)
    b.drum(x, 1.032, workZ, 0.136, 0.08, silver)
    ring(b, x, 1.086, workZ, 0.138, 0.006, silver)
    ring(b, x, 1.09, workZ, 0.136, 0.004, 0xe7e3d8)
    b.drum(x, 1.094, workZ, 0.129, 0.006, x === waterX ? 0x9cb1ac : 0xc76b2d)
    b.box(x - 0.061, 0.953, workZ + 0.182, 0.086, 0.018, 0.005, 0x0f181b)
    for (let i = 0; i < 3; i++) b.box(x - 0.083 + 0.017 * i, 0.953, workZ + 0.185, 0.012, 0.008, 0.003, 0xef5527)
    for (const s of [-1, 1]) {
      b.rod(v(x + s * 0.063, 0.952, workZ + 0.174), v(x + s * 0.063, 0.952, workZ + 0.191), 0.013, silver)
      b.rod(v(x - 0.057, 1.052, workZ + s * 0.12), v(x - 0.057, 1.049, workZ + s * 0.16), 0.007, steel)
      b.rod(v(x + 0.057, 1.052, workZ + s * 0.12), v(x + 0.057, 1.049, workZ + s * 0.16), 0.007, steel)
      b.rod(v(x - 0.063, 1.049, workZ + s * 0.16), v(x + 0.063, 1.049, workZ + s * 0.16), 0.011, iron)
    }
  }
  b.round(eggX, 0.943, workZ, 0.4, 0.03, 0.354, silver)
  b.round(eggX, 0.96, workZ, 0.387, 0.012, 0.337, iron)
  b.box(eggX, 0.98, workZ + 0.17, 0.394, 0.053, 0.007, steel)
  for (const s of [-1, 1]) b.box(eggX + s * 0.195, 0.98, workZ, 0.006, 0.048, 0.33, steel)
  b.round(0.696, 0.951, 0.691, 0.198, 0.046, 0.335, 0x784327)
  b.round(0.696, 0.976, 0.69, 0.18, 0.01, 0.32, 0xc38041)
  for (let i = 2; i < 4; i++)
    b.ball(
      0.695 + 0.037 * (i % 2 ? 1 : -1),
      1.007,
      0.566 + 0.069 * (i >> 1),
      0.057,
      0.069,
      0.054,
      i % 2 ? 0xffe0b6 : 0xe5995b,
    )
  for (const s of [-1, 1]) {
    const x = s * 0.988
    b.drum(x, 0.944, 1.124, 0.124, 0.032, 0xab562a)
    for (let j = -1; j <= 1; j++) {
      const u = x + 0.064 * j
      b.drum(u, 1, 1.124, 0.031, 0.103, j === 0 ? 0xf3d3a3 : 0x5c2822, 0.96)
      b.drum(u, 1.057, 1.124, 0.033, 0.021, silver)
      b.drum(u, 1.004, 1.124, 0.032, 0.038, j ? 0xb34225 : navy)
      for (let i = 0; i < 6; i++)
        b.drum(u + 0.013 * sin(i), 1.068, 1.124 + 0.013 * cos(i), 0.002, 0.003, iron, 1, 0.002, 6)
    }
    // Telescoping stem and insulated return for uncovered extra servings.
    b.drum(s * 0.737, 0.943, 1.107, 0.144, 0.03, navy)
    ring(b, s * 0.737, 0.959, 1.107, 0.139, 0.002, brass)
    b.drum(s * 0.737, 1.061, 0.935, 0.019, 0.266, navy)
    b.drum(s * 0.737, 1.18, 0.935, 0.02, 0.021, brass)
  }
}

function tools(batch, gear) {
  const sieve = batch(),
    scoop = batch(),
    turner = batch(),
    lid = batch()
  ring(sieve, 0, 0, 0, 0.108, 0.005, silver)
  for (let j = 0; j < 11; j++) ring(sieve, 0, -j * 0.008, 0, 0.106 - 0.002 * j, 0.00125, silver)
  for (let j = 0; j < 34; j++) {
    const a = (2 * PI * j) / 34
    sieve.rod(v(0.106 * sin(a), 0, 0.106 * cos(a)), v(0.086 * sin(a), -0.08, 0.086 * cos(a)), 0.0011, silver)
  }
  sieve.drum(0, -0.081, 0, 0.086, 0.003, steel)
  ware(
    scoop,
    [
      [0, -0.032],
      [0.026, -0.03],
      [0.046, -0.023],
      [0.062, -0.007],
      [0.069, 0.011],
      [0.07, 0.023],
      [0.065, 0.024],
      [0.061, 0.009],
      [0.05, -0.01],
      [0, -0.024],
    ],
    silver,
  )
  scoop.drum(0, 0.014, 0, 0.063, 0.01, 0xd78b3d)
  const handle = v(-0.102, 0.078, -0.152)
  for (const b of [sieve, scoop]) {
    b.rod(v(-0.033, 0, -0.042), handle, 0.009, steel)
    b.rod(handle.clone().multiplyScalar(0.78), handle.clone().multiplyScalar(1.39), 0.015, 0x9a5632)
    b.rod(handle.clone().multiplyScalar(0.8), handle.clone().multiplyScalar(0.85), 0.016, brass)
  }
  turner.round(0, 0.002, 0, 0.125, 0.004, 0.129, silver)
  for (let j = -2; j <= 2; j++) turner.round(0.018 * j, 0.0041, 0, 0.005, 0.001, 0.071, steel)
  turner.rod(v(0, 0.002, -0.05), v(0.049, 0.083, -0.19), 0.008, steel)
  turner.rod(v(0.035, 0.06, -0.153), v(0.076, 0.125, -0.267), 0.014, 0x643021)
  ware(
    lid,
    [
      [0.137, 0],
      [0.14, 0.006],
      [0.138, 0.06],
      [0.131, 0.117],
      [0.11, 0.155],
      [0.084, 0.175],
      [0.04, 0.19],
      [0, 0.191],
    ],
    0x925130,
  )
  for (const y of [0.007, 0.05, 0.088, 0.113]) ring(lid, 0, y, 0, 0.14 - y * 0.067, 0.0028, brass)
  lid.drum(0, 0.198, 0, 0.029, 0.029, brass)
  lid.rod(v(0, 0.208, 0), v(0, 0.208, -0.172), 0.009, brass)
  lid.drum(0, -0.007, -0.172, 0.011, 0.445, silver)
  const covers = [-1, 1].map((s) => {
    const o = lid.finish(gear, '保温蓋')
    o.position.set(s * 0.737, 0.959, 1.107)
    return o
  })
  const halves = [-1, 1].map((s) => {
    const b = batch()
    b.part(new T.SphereGeometry(0.5, 16, 9, (s * PI) / 2, PI), 0, 0, 0, 0.072, 0.055, 0.056, 0xde9054)
    b.part(new T.CylinderGeometry(0.027, 0.027, 0.001, 20), 0, 0, 0, 1, 1, 1, 0xffdfbf, 0, 0, PI / 2)
    return b.finish(gear, '卵殻')
  })
  const stream = batch()
  stream.drum(0, -0.5, 0, 0.007, 1, 0xf69a36, 0.63)
  const dripping = batch()
  for (let j = 0; j < 10; j++) {
    const a = j * 2.4
    curve(
      dripping,
      Array.from({ length: 13 }, (_, k) => {
        const f = k / 12
        return v(
          0.022 * cos(a) + 0.008 * sin(11 * f + a),
          -f * (1 + 0.06 * sin(a)),
          0.028 * sin(a) + 0.006 * cos(12 * f + a),
        )
      }),
      0.002,
      j % 2 ? 0xffd77d : 0xffeda5,
      18,
    )
  }
  return {
    covers,
    halves,
    handle,
    sieve: sieve.finish(gear, 'てぼ'),
    ladle: scoop.finish(gear, 'お玉'),
    spatula: turner.finish(gear, 'フライ返し'),
    stream: stream.finish(gear, 'かえし'),
    strands: dripping.finish(gear, '湯切り'),
  }
}

export function makeSteam(parent, count, seed) {
  const rand = randomize(seed)
  const c = canvas(64)
  const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,248,220,.61)')
  grad.addColorStop(0.53, 'rgba(255,250,235,.19)')
  grad.addColorStop(1, 'rgba(255,255,235,0)')
  c.fillStyle = grad
  c.fillRect(0, 0, 64, 64)
  const geo = new T.BufferGeometry()
  const xyz = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', xyz)
  const colors = new T.BufferAttribute(new Float32Array(count * 4).fill(1), 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('color', colors)
  const mat = new T.PointsMaterial({
    map: texture(c.canvas),
    size: 0.151,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  })
  const steam = new T.Points(geo, mat)
  steam.name = '湯気'
  steam.frustumCulled = false
  parent.add(steam)
  const p = Array.from({ length: count }, () => [rand(), rand() * PI * 2, rand() * 0.068])
  return (t, x, y, z, strength = 1) => {
    steam.visible = strength > 0
    if (!steam.visible) return
    steam.position.set(x, y, z)
    mat.opacity = 0.47 * strength
    for (let i = 0; i < p.length; i++) {
      const [phase, a, r] = p[i],
        f = (phase + t * (0.5 + 0.12 * sin(a))) % 1
      colors.setW(i, sin(PI * f))
      xyz.setXYZ(
        i,
        (r + 0.026 * f) * cos(a) + 0.03 * f * sin(a + t * 3),
        0.03 + f * 0.26,
        r * sin(a) + 0.023 * f * cos(a + 1.8 * t),
      )
    }
    xyz.needsUpdate = true
    colors.needsUpdate = true
  }
}

// Noodles and broth, then six transfers while the egg fries beside the bowl.
const soupTime = 5.34, garnishTime = 5.4, ramenSteps = soupTime + garnishTime
export function makeBreakfastIsland() {
  const { shell, fixed, batch, mat, pose } = makeFoodStand(menu)
  const { gear, group } = shell
  kitchen(fixed)
  fixed.finish(gear, '朝食厨房')
  const { sieve, ladle, spatula, halves, handle, stream, strands, covers } = tools(batch, gear)
  const strainerSteam = makeSteam(gear, 14, 842)
  const cookingSteam = makeSteam(gear, 12, 823)
  const brothSteam = makeSteam(gear, 11, 472)
  const steam = [makeSteam(gear, 7, 945), makeSteam(gear, 7, 701)]
  const sunny = friedEgg(batch)
  const eggSteam = makeSteam(gear, 8, 295)
  const models = [ramen(batch, 0, sunny.children[1]), ramen(batch, 1, sunny.children[1]), sunny]
  const slots = models.map((model, i) => {
    const item = model.clone()
    item.position.set(slotX(i), pass, 1.11)
    gear.add(item)
    return item
  })
  const foods = slots.map((slot, i) => ({
    x: slotX(i),
    y: 1.034,
    z: group.position.z + 1.11,
    name: menu[i][0],
    breakfast: true,
    utensil: i === 2 ? 'plate' : 'bowl',
    available: () => slot.visible,
    take() {
      if (!slot.visible) return null
      slot.visible = false
      return models[i].clone()
    },
  }))
  const active = models.map((m) => m.clone())
  // One colour buffer serves all three egg animations. The player and
  // display portions share only the untouched finished geometry.
  const pan = sunny.children[1].geometry.clone()
  for (const meal of active) meal.getObjectByName('目玉焼き').geometry = pan
  const setWhite = browning(active[2].children[1], (c, y) =>
    y < 0.012 ? c.set(0xb79254).multiplyScalar(0.72 + 13 * y) : c.multiplyScalar(0.88))
  gear.add(...active)
  const preload = models[0].children[2].clone()
  sieve.add(preload)
  preload.position.y = -0.122
  const spoon = batch()
  spoon.drum(0, 0, 0, 0.099, 0.005, 0x784528)
  spoon.rod(v(0.07, 0, -0.043), v(0.115, 0.051, -0.139), 0.012, copper)
  const garnishTray = spoon.finish(gear, '薬味皿')
  const bamboo = batch()
  for (const side of [-1, 1])
    bamboo.rod(v(0.012 * side, 0, 0), v(-0.073 + side * 0.005, 0.166, -0.078), 0.0021, 0xd9974b, 1.51)
  const chopsticks = bamboo.finish(gear, '盛り箸')
  const drip = batch()
  for (let j = 0; j < 16; j++) {
    const a = j * 2.4
    drip.ball(0.056 * cos(a), 0, 0.062 * sin(a), 0.005, 0.015, 0.005, 0x9ac6d8)
  }
  const drain = drip.finish(gear, '水滴')
  const seasoning = batch()
  seasoning.drum(0, 0, 0, 0.022, 0.088, 0x804428)
  seasoning.drum(0, 0.012, 0, 0.023, 0.019, cream)
  seasoning.drum(0, -0.049, 0, 0.024, 0.018, silver)
  const shaker = seasoning.finish(gear, '胡椒')
  const dust = batch()
  for (let i = 0; i < 17; i++) dust.grain(0.02 * sin(i), -i * 0.009, 0.025 * cos(i * 2.4), 0.003, 0.005, 0.003, iron)
  const spice = dust.finish(gear, '粗挽き')
  const oil = batch()
  for (let j = 0; j < 30; j++) {
    const a = j * 2.4
    oil.ball(0.07 * sin(a), 0, 0.059 * cos(a), 0.005 + 0.002 * sin(j * 1.71), 0.004, 0.004, 0xffcf7b)
  }
  const bubbles = oil.finish(gear, '鉄板')
  const right = v(),
    left = v(),
    homeR = v(-0.184, 1.177, 0.555),
    homeL = v(0.188, 1.175, 0.54)
  const served = 8.25
  let cycle, sizzle = 0
  let elapsed = 0,
    time = 0,
    target = 0,
    next = 0,
    plated = false,
    destination
  function begin() {
    const order = [next, (next + 1) % 3, (next + 2) % 3]
    target = order.find((i) => !slots[i].visible) ?? next
    next = (target + 1) % 3
    cycle = 9.32 + (target === 2 ? 0 : ramenSteps)
    plated = false
    destination = null
    elapsed = 0
    active.forEach((o, i) => {
      o.visible = i === target
    })
  }
  function animate(t) {
    const s = (a, b) => smoothstep(t, a, b)
    const pulse = (a, b, c, d) => s(a, b) * (1 - s(c, d))
    const arc = (p, to, f, h) => {
      p.lerp(to, f)
      p.y += sin(PI * f) * h
    }
    const palm = (p, tool, offset, f, lift = 0.05) => {
      arc(p, offset.applyQuaternion(tool.quaternion).add(tool.position), f, lift)
    }
    const egg = target === 2
    const meal = active[target]
    meal.position.set(plateX, board, workZ)
    const baseF = s(0, 0.4) * (1 - s(6.39 + (egg ? 0 : ramenSteps), 6.94 + (egg ? 0 : ramenSteps)))
    let dx = 0,
      lean = 0.16,
      bow = 0.34,
      gaze = 0,
      grip = 0.23
    right.copy(homeR)
    left.copy(homeL)
    sieve.position.set(waterX, 1.106, workZ)
    sieve.rotation.z = 0
    ladle.position.set(stockX, 1.087, workZ)
    ladle.rotation.z = 0
    spatula.position.set(eggX + 0.112, grillY + 0.002, workZ)
    shaker.position.set(0.602, 1.012, 0.549)
    preload.visible = !egg && t < 2.35
    halves.forEach((o) => {
      o.visible = false
    })
    stream.visible = strands.visible = garnishTray.visible = spice.visible = drain.visible = bubbles.visible = false
    chopsticks.visible = false
    if (!egg) {
      const [, soup, noodles] = meal.children
      const grab = pulse(0, 0.62, 2.85, 3.29)
      const rise = pulse(0.62, 1.13, 2.38, 2.85)
      const shake = pulse(0.94, 1.07, 1.53, 1.73)
      const transfer = pulse(1.58, 2.01, 2.34, 2.79)
      const tip = pulse(1.96, 2.19, 2.32, 2.52)
      const held = grab * (1 - transfer)
      sieve.position.set(
        waterX + 0.643 * transfer,
        1.106 + 0.211 * rise + 0.039 * shake * sin((t - 0.96) * 24),
        workZ + 0.015 * shake,
      )
      sieve.rotation.z = -1.93 * tip
      preload.visible = t < 2.33
      preload.scale.setScalar(max(0.001, 1 - s(2.13, 2.33)))
      preload.position.x = 0.024 * tip
      drain.visible = t > 1 && t < 1.71
      drain.position.copy(sieve.position)
      drain.position.y -= 0.088 + 0.085 * ((t * 6) % 1)
      strands.visible = t > 2.066 && t < 2.389
      strands.position.set(plateX, 1.227 - 0.114 * s(2.27, 2.4), workZ)
      strands.scale.set(1, max(0.001, strands.position.y - 1.014), 1)
      noodles.visible = t > 2.08
      noodles.scale.setScalar(max(0.001, s(2.08, 2.42)))
      noodles.position.y = -0.02 * (1 - s(3.96, 4.66))
      palm(right, sieve, handle.clone().add(v(0, 0.018, -0.014)), grab, 0.089)
      arc(left, v(0.174, 1.056, 0.658), pulse(0.22, 0.73, 4.19, 4.81), 0.075)

      const dip = pulse(3.12, 3.51, 4.94, 5.34)
      const lift = pulse(3.51, 3.86, 4.58, 4.94)
      const pour = pulse(3.87, 4.13, 4.46, 4.73)
      ladle.position.set(stockX + 0.241 * lift, 1.087 + 0.152 * lift, workZ)
      ladle.rotation.z = -1.17 * pour
      palm(right, ladle, handle.clone().add(v(0, 0.021, -0.011)), dip)
      stream.visible = t > 3.977 && t < 4.59
      stream.position.set(0.064, 0.018, 0).applyQuaternion(ladle.quaternion).add(ladle.position)
      stream.scale.set(1, stream.position.y - 1.015 - 0.023 * s(3.97, 4.53), 1)
      soup.visible = t > 3.97
      const filled = s(3.97, 4.62)
      soup.scale.set(0.64 + 0.36 * filled, 1, 0.64 + 0.36 * filled)
      soup.position.y = -0.052 * (1 - filled)
      dx = -0.362 * held - 0.083 * dip
      gaze = -0.76 * held - 0.16 * dip
      lean += 0.18 * held + 0.15 * dip
      bow += 0.16 * shake + 0.21 * tip + 0.34 * pour
      grip += 0.43 * grab + 0.36 * dip
    }
    cookingSteam(time, plateX, 1.057, workZ, egg ? 0 : pulse(2.2, 2.55, 6.87 + ramenSteps, 7.17 + ramenSteps))
    // Both ramen varieties use a small egg, cracked and fried on the same
    // iron as the standalone breakfast plate. The soup steams beside it.
    if (!egg) t -= soupTime
    const eggWhite = meal.getObjectByName('目玉焼き')
    const finish = models[target].getObjectByName('目玉焼き')
    eggWhite.visible = t > 1.947
    const collect = pulse(0.08, 0.65, 2.99, 3.53)
    const lift = pulse(0.66, 1.19, 2.57, 3.04)
    const tap = pulse(1.22, 1.385, 1.4, 1.59)
    const crack = s(1.63, 2.028)
    const x = lerp(0.695, eggX, lift)
    for (let i = 0; i < 2; i++) {
      const o = halves[i], side = i ? 1 : -1
      o.visible = t < 3.11
      o.position.set(
        x + side * 0.056 * crack,
        1.014 + 0.179 * lift - 0.194 * tap + 0.015 * crack,
        0.55 + 0.145 * lift - 0.091 * s(2.57, 3.04),
      )
      o.rotation.z = -0.87 * side * crack
      const p = i ? left : right
      arc(p, o.position.clone().add(v(0.052 * side, 0.038, -0.049)), collect, 0.122)
    }
    const fall = s(1.947, 2.211), spread = s(2.21, 3.02)
    const width = 0.25 + 0.75 * spread
    eggWhite.position.set(eggX - plateX, 0.23 - 0.209 * fall, 0)
    eggWhite.scale.copy(finish.scale).multiply(v(width, 1.102 + 0.47 * sin(fall * PI) - 0.102 * spread, width))
    setWhite(s(2.43, egg ? 4.5 : 7.23))
    if (t > 1.956 && t < 2.33) {
      stream.visible = true
      stream.position.set(eggX, 1.2 - 0.22 * s(2.16, 2.33), workZ)
      stream.scale.set(1, max(0.001, stream.position.y - board - eggWhite.position.y), 1)
    }
    dx += 0.278 * collect + 0.173 * collect * (1 - lift)
    gaze += 0.51 * collect
    lean += 0.226 * collect
    bow += 0.245 * tap + 0.27 * crack * (1 - s(2.68, 3))
    grip += 0.183 * collect
    if (!egg) {
      // Bring over the topping tray. The tips visit each actual ingredient,
      // carry it on an arc, then return empty for the next pickup.
      garnishTray.visible = true
      const hold = pulse(3.31, 3.74, 9.26, 9.72)
      const reach = pulse(3.74, 4.36, 8.75, 9.26)
      garnishTray.position.set(0.698, 0.984, 0.773)
      arc(garnishTray.position, v(0.254, 1.163, 0.639), reach, 0.134)
      palm(left, garnishTray, v(0.098, 0.065, -0.118), hold, 0.095)
      const group = meal.children[3]
      const pickups = [[-0.06, 0.026], [-0.018, 0.006], [-0.05, -0.057], [0.058, -0.042], [0.006, -0.035], [-0.009, 0.064]]
      const step = (t - 4.42) / 0.72
      const resting = v(0.142, 1.118, workZ - 0.082)
      const next = index => {
        const [x, z] = pickups[index]
        return v(x, index === 2 ? 0.056 : 0.015, z).add(garnishTray.position)
      }
      chopsticks.position.copy(resting)
      const take = pulse(3.77, 4.42, 8.73, 9.38)
      chopsticks.visible = take > 0
      if (step < 0) arc(chopsticks.position, next(0), take, 0.036)
      for (let j = 0; j < pickups.length; j++) {
        const layer = group.children[j], progress = step - j
        const move = smoothstep(progress, 0.08, 0.57)
        layer.position.copy(garnishTray.position).sub(meal.position)
        layer.position.y -= 0.095
        arc(layer.position, v(), move, 0.091)
        if (progress < 0 || progress >= 1) continue
        const [x, z] = pickups[j]
        chopsticks.position.copy(layer.position).add(meal.position)
        chopsticks.position.add(v(x, j === 2 ? 0.151 : 0.11, z))
        const go = j === 5 ? resting : next(j + 1)
        arc(chopsticks.position, go, smoothstep(progress, 0.59, 1), 0.086)
      }
      palm(right, chopsticks, v(-0.06, 0.125, -0.057), take)
      dx += 0.379 * hold * (1 - reach) + 0.128 * reach
      gaze += 0.74 * hold * (1 - reach) + 0.07 * reach
      lean += 0.19 * hold
      bow += 0.21 * reach
      grip += 0.28 * hold
    } else {
      const salt = pulse(3.37, 3.75, 4.82, 5.17)
      const dusting = pulse(3.79, 4.12, 4.51, 4.8)
      shaker.position.set(
        0.602 - 0.218 * dusting,
        1.012 + 0.195 * dusting + 0.024 * dusting * sin(31 * t),
        0.549 + 0.144 * dusting,
      )
      palm(left, shaker, v(0.027, 0.02, -0.02), salt, 0.065)
      spice.visible = t > 4.03 && t < 4.64
      spice.position.copy(shaker.position)
      spice.position.y -= 0.068
      dx += 0.225 * salt
      gaze += 0.28 * salt
      lean += 0.186 * salt
      bow += 0.314 * dusting
      grip += 0.287 * salt
    }
    const realTime = t
    if (!egg) t -= garnishTime
    sizzle = smoothstep(realTime, 2.27, 3.01) * (1 - s(5.29, 5.63))
    bubbles.visible = sizzle > 0
    bubbles.position.set(eggX, grillY + 0.005 + 0.002 * sin(45 * realTime), workZ)
    bubbles.scale.setScalar(finish.scale.x * (0.91 + 0.08 * sin(realTime * 22)))
    eggSteam(time, eggX, grillY, workZ, sizzle * 0.66)
    const gripTool = pulse(4.26, 4.89, 6.57, 6.98)
    const scoop = pulse(4.91, 5.32, 5.995, 6.51)
    const serve = s(5.31, 6.03)
    spatula.position.set(eggX + 0.112 - 0.112 * scoop, grillY + 0.002, workZ)
    const landing = finish.position.clone().add(meal.position)
    landing.y -= 0.003
    arc(spatula.position, landing, serve, 0.137)
    if (t > 5.31 && t < 6.03) {
      eggWhite.position.copy(spatula.position).sub(meal.position)
      eggWhite.position.y += 0.003
    }
    if (t >= 6.03) {
      eggWhite.position.copy(finish.position)
      // Slide to the open side before raising the spatula over the rim.
      spatula.position.copy(landing)
      spatula.position.x += 0.131 * s(6.03, 6.24)
      arc(spatula.position, v(eggX + 0.112, grillY + 0.002, workZ), s(6.24, 6.62), 0.116)
    }
    palm(left, spatula, v(0.06, 0.114, -0.223), gripTool, 0.073)
    dx += 0.281 * gripTool * (1 - serve)
    gaze += 0.249 * gripTool
    lean += 0.12 * gripTool
    bow += 0.277 * scoop
    grip += 0.438 * gripTool

    // If the pass is still occupied, hold this extra helping under a
    // warming cover. Never replace a dish that the player just collected.
    if (!destination && t >= 6.9) destination = slots[target].visible ? 'warmer' : 'pass'
    const side = target === 0 ? -1 : 1
    const spare = destination === 'warmer'
    const toX = spare ? side * 0.737 : slotX(target)
    const height = spare ? 0.96 : pass
    const plate = s(7.26, served)
    const retract = s(served + 0.03, 9.25)
    const hold = s(6.83, 7.25) * (1 - retract)
    const reach = plate * (1 - retract)
    if (t >= 6.83) {
      arc(meal.position, v(toX, height, 1.11), plate, spare ? 0.197 : 0.115)
      const guide = side < 0 ? right : left,
        free = side < 0 ? left : right
      const support = meal.position.clone().add(v(side * (egg ? 0.12 : 0.142), egg ? 0.044 : 0.093, -0.041))
      arc(guide, support, hold, 0.128)
      arc(free, v(-side * 0.208, 1.16, 0.61), hold, 0.08)
      dx += 0.53 * toX * reach
      gaze += 0.59 * side * reach
      lean += 0.57 * reach
      bow += 0.43 * reach
      grip += 0.234 * hold
    }
    for (let i = 0; i < 2; i++) {
      const open = spare && i === (side < 0 ? 0 : 1) ? pulse(6.97, 7.61, 8.83, 9.31) : 0
      covers[i].position.y = 0.959 + 0.379 * open
      steam[i](time, slotX(i), 1.074, 1.11, slots[i].visible ? 0.55 : 0)
    }
    if (t >= served && !plated) {
      if (!spare) slots[target].visible = true
      plated = true
    }
    meal.visible = !plated || spare
    strainerSteam(time, waterX, 1.104, workZ, 0.82)
    brothSteam(time, stockX, 1.103, workZ, 0.61)
    pose(time, gaze, lean, dx, bow, right, left, grip, 0.26 * baseF, 0.79)
  }
  function update(dt = 0, sun = 1, ambient = dt) {
    if (!Number.isFinite(dt) || dt < 0) return
    time += ambient
    elapsed += dt
    while (elapsed >= cycle) {
      const remaining = elapsed - cycle
      animate(cycle)
      begin()
      elapsed = remaining
    }
    animate(elapsed)
    mat.color.setRGB(0.985 + 0.015 * sun, 0.926 + 0.074 * sun, 0.82 + 0.18 * sun)
  }
  function prepare() {
    next = 0
    for (const slot of slots) slot.visible = true
    begin()
    update()
  }
  prepare()
  return { ...shell, foods, update, prepare, get sizzle() { return sizzle } }
}
