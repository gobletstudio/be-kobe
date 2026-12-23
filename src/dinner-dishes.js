import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { PI, sin, cos } = Math

// The centre of both plates is 18 mm above the counter. Keep the garnish
// attached to the plate when the chef slides a serving off the griddle.
function dish(batch, beef) {
  const b = batch()
  const profile = [
    [0, 0], [64, 0], [69, 7], [98, 11], [125, 24],
    [126, 28], [123, 30], [94, 18], [0, 18],
  ].map(([r, y]) => new T.Vector2(r, y))
  b.part(new T.LatheGeometry(profile, 48), 0, 0, 0, 0.001, 0.001, 0.00091, beef ? 0xede6d4 : 0x25333b)
  for (const [r, y, color] of [[0.124, 0.03, 0xe2ae5c], [0.113, 0.026, beef ? 0x224364 : 0xc45a31]]) {
    b.part(new T.TorusGeometry(r, 0.0013, 5, 48), 0, y, 0, 1, 0.91, 1, color, 0, PI / 2)
  }
  if (beef) {
    // Grilled asparagus, cherry tomatoes and a few slivers of toasted garlic.
    for (let i = 0; i < 3; i++) {
      const x = -0.071 - i * 0.01, y = 0.023 + i * 0.001
      b.rod(new T.Vector3(x, y, 0.037), new T.Vector3(x, y, -0.029), 0.005, 0x7a992e)
      b.ball(x, y, -0.035, 0.013, 0.013, 0.025, 0x416530)
      for (let j = -1; j <= 1; j++) b.box(x, y + 0.0048, j * 0.016, 0.008, 0.001, 0.002, 0x543521, 0.5)
    }
    for (const [x, z] of [[0.076, -0.024], [0.086, 0.003]]) {
      b.ball(x, 0.033, z, 0.03, 0.03, 0.03, 0xd9391b)
      b.ball(x - 0.005, 0.045, z + 0.006, 0.007, 0.002, 0.004, 0xffb786, 0.5)
      for (let i = 0; i < 3; i++) b.grain(x, 0.048, z, 0.02, 0.003, 0.005, 0x466931, i)
    }
    for (let i = 0; i < 5; i++) {
      b.ball(0.066 + 0.01 * sin(i * 2), 0.02 + i * 0.001, 0.032 + i * 0.005, 0.018, 0.004, 0.014, 0xe3a14b, i, 0.22)
    }
  } else {
    // Beni shoga sits just outside the edge of the pancake.
    for (let i = 0; i < 12; i++) {
      b.box(0.083 + 0.006 * cos(i), 0.021 + i * 0.001, 0.022 + 0.01 * sin(i),
        0.023, 0.003, 0.004, i % 3 ? 0xd62f3e : 0xff6a68, i * 1.73, 0, 0.25 * sin(i))
    }
  }
  return b.finish(null, beef ? '白磁皿' : '黒釉皿')
}

function steak(batch) {
  const b = batch()
  // Bias-cut the slices while keeping the bottom of each one flat. The
  // exposed rose centres sit inside a thin rim of seared meat.
  const slice = new RoundedBoxGeometry(1, 1, 1, 1, 0.14)
  slice.applyMatrix4(new T.Matrix4().makeShear(0, 0, 0, -0.45, 0, 0))
  for (let i = 0; i < 5; i++) {
    const width = [0.081, 0.103, 0.115, 0.105, 0.084][i]
    const x = 0.003 * sin(i * 2), z = (i - 2) * 0.025, h = 0.025 + 0.002 * sin(i)
    const tilt = -Math.atan(0.00945 / h)
    b.part(slice, x, h / 2, z, width, h, 0.021, i % 2 ? 0x95421e : 0xa34b23)
    b.round(x, h / 2, z + 0.0105, width * 0.83, h * 0.71, 0.003, 0xd76a56, 0, tilt)
    b.ball(x + 0.004, h / 2, z + 0.0117, width * 0.63, h * 0.46, 0.002, 0xc84347, 0, tilt)
    b.grain(x + 0.002, h, z + 0.001, width * 0.78, 0.0018, 0.0035, 0xd87338)
    for (let j = -2; j <= 2; j++) {
      const u = j * width * 0.15
      b.grain(x + u, h / 2, z + 0.0123, 0.014, 0.002, 0.0018, 0xffaf82, 0, tilt, 0.8 + 0.3 * cos(j))
      b.ball(x + u, h, z - 0.0047, 0.004, 0.0016, 0.018, 0x4f231a, 0.52)
      b.grain(x + u + 0.004, h, z + 0.005 * cos(i + j) - 0.004, 0.005, 0.0018, 0.003, 0xefaa5b, i)
    }
  }
  return b.finish(null, '神戸牛ステーキ')
}

function okonomiyaki(batch) {
  const b = batch()
  b.drum(0, 0.012, 0, 0.068, 0.024, 0xcb7927, 1.04, 0.068, 40)
  // Crisp, uneven cabbage edge under the dark sauce.
  for (let i = 0; i < 44; i++) {
    const a = i * PI / 22, r = 0.066 + 0.002 * sin(7 * a)
    b.grain(r * sin(a), 0.012, r * cos(a), 0.025, 0.021 + 0.003 * sin(i), 0.015,
      [0xe9aa48, 0xd98834, 0xf0be64, 0xad5320][i % 4], a, 0, 0.2 * cos(i))
  }
  b.drum(0, 0.024, 0, 0.068, 0.005, 0x75301a, 0.975, 0.068, 40)
  // Drag a skewer through the mayo in alternating directions.
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.013, limit = Math.sqrt(0.062 ** 2 - z * z)
    const points = []
    for (let j = -5; j <= 5; j++) {
      const x = j * limit / 5
      points.push(new T.Vector3(x, 0.027, z + 0.005 * Math.sin(x * 139)))
    }
    const line = new T.TubeGeometry(new T.CatmullRomCurve3(points), 18, 0.002, 5)
    b.part(line, 0, 0, 0, 1, 1, 1, 0xffedbd)
  }
  // Scatter aonori and curled bonito shavings towards the centre.
  for (let i = 0; i < 52; i++) {
    const r = 0.008 * Math.sqrt(i), a = 2.4 * i
    const x = r * sin(a), z = r * cos(a)
    b.grain(x, 0.028, z, 0.008, 0.004, 0.004, i % 2 ? 0x426431 : 0x7d983d, a)
    if (i < 15) b.grain(x, 0.03, z, 0.024, 0.005, 0.011, i % 3 ? 0xeead77 : 0xce7845, a, i, 0.58 * sin(i))
  }
  const scallion = new T.TorusGeometry(0.0046, 0.0014, 4, 9)
  for (let i = 0; i < 7; i++) {
    const r = 0.007 * Math.sqrt(i)
    b.part(scallion, 0.031 + r * sin(i * 2.4), 0.029, 0.023 + r * cos(i * 2.4),
      1, 0.86, 1, i % 2 ? 0x7db02d : 0xb9cd53, i, 1.3)
  }
  return b.finish(null, 'お好み焼き')
}

// A bite at fork scale, tucked inside the serving until the fork lifts.
function forkful(batch, beef) {
  const b = batch()
  b.round(0, 0.01, 0, 0.037, 0.02, 0.024, beef ? 0x94401d : 0xe4a24f)
  if (beef) {
    b.round(0, 0.01, 0.012, 0.031, 0.014, 0.003, 0xcf5752)
    for (const x of [-0.008, 0.008]) b.ball(x, 0.02, 0, 0.004, 0.0015, 0.017, 0x552817, 0.52)
  } else {
    b.round(0, 0.02, 0, 0.036, 0.003, 0.023, 0x75301a)
    for (const x of [-0.009, 0, 0.009]) b.ball(x, 0.022, 0, 0.003, 0.002, 0.02, 0xffedbd, 0.38)
    b.grain(0, 0.023, 0, 0.014, 0.004, 0.009, 0x658935)
  }
  const bite = b.finish(null, 'forkful')
  bite.visible = false
  return bite
}

export function makeDinnerDishes(batch) {
  return [
    { plate: dish(batch, true), food: steak(batch), bite: forkful(batch, true) },
    { plate: dish(batch, false), food: okonomiyaki(batch), bite: forkful(batch, false) },
  ]
}
