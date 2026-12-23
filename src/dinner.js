import * as T from 'three'
import { makeFoodStand, servingX } from './sushi.js'
import { makeSteam } from './breakfast.js'
import { makeFillet, makePancake, makeCondiments } from './griddle.js'
import { makeDinnerDishes } from './dinner-dishes.js'

const menu = [
  ['神户牛排', '牛', 'KOBE BEEF', '#893638'],
  ['大阪烧', '焼', 'OKONOMIYAKI', '#a95921'],
]
const v = (x, y, z) => new T.Vector3(x, y, z)
const { sin, cos, PI } = Math
const { lerp, smootherstep } = T.MathUtils
const grill = 0.965, workZ = 0.708, pass = 0.972, serveZ = 1.11, china = 0.018
const iron = 0x2b2b32, steel = 0xabb6c0, brass = 0xd9a560

function griddle(b) {
  b.box(0, 0.944, workZ, 1.56, 0.032, 0.36, iron)
  b.box(0, grill - 0.003, workZ, 1.548, 0.006, 0.349, 0x56565c)
  b.box(0, grill, 0.883, 1.56, 0.008, 0.01, steel)
  for (const side of [-1, 1]) {
    // The inner side of the warming shelf opens onto the hot plate.
    const x = side * 0.62
    b.box(x, 1.071, workZ, 0.306, 0.012, 0.332, steel)
    b.box(x, 1.015, 0.869, 0.306, 0.1, 0.01, iron)
    b.box(x, 1.015, 0.548, 0.306, 0.1, 0.01, iron)
    b.box(side * 0.767, 1.015, workZ, 0.012, 0.1, 0.312, iron)
    b.box(x, 1.055, 0.875, 0.254, 0.005, 0.003, brass)
    b.box(x + side * 0.091, 1.011, 0.875, 0.025, 0.009, 0.004, 0xff703b)
    // Outer telescoping guide for the spare plate's brass warmer.
    b.drum(side * 0.707, 1.039, serveZ, 0.015, 0.215, iron)
    b.drum(side * 0.707, 1.147, serveZ, 0.017, 0.012, brass)
    if (side === 1) {
      // Diced greens in the open corner pot, two squeeze bottles behind.
      b.drum(0.736, 1.104, 0.613, 0.033, 0.054, iron)
      b.drum(0.736, 1.132, 0.613, 0.03, 0.004, 0x75a33a)
      for (let j = 0; j < 8; j++) b.grain(0.736 + 0.02 * sin(j), 1.135, 0.613 + 0.017 * Math.cos(j),
        0.008, 0.006, 0.011, j % 2 ? 0x8eb340 : 0xd48954, j)
      continue
    }
    for (let i = -1; i <= 1; i++) {
      const u = x + i * 0.083
      b.drum(u, 1.114, workZ, 0.036, 0.074, [0x783120, 0xffe4ad, 0x503830][i + 1], 0.93)
      b.drum(u, 1.156, workZ, 0.035, 0.01, brass)
      b.drum(u, 1.169, workZ, 0.012, 0.017, iron)
    }
  }
}

function turner(batch, parent, side) {
  const b = batch()
  b.box(0, 0, 0, 0.124, 0.003, 0.135, steel)
  b.box(0, 0.0003, 0.066, 0.124, 0.003, 0.005, 0xece6dd)
  const handle = v(side * 0.028, 0.108, -0.19)
  b.rod(v(0, 0, -0.055), handle, 0.008, steel)
  b.rod(v(side * 0.018, 0.07, -0.143), v(side * 0.039, 0.151, -0.244), 0.017, 0x522f29)
  b.rod(v(side * 0.018, 0.07, -0.143), v(side * 0.019, 0.074, -0.148), 0.018, brass)
  return { blade: b.finish(parent, '鉄板ヘラ'), handle }
}

export function makeDinnerIsland() {
  const { shell, batch, fixed, mat, pose } = makeFoodStand(menu, true, 'dinner')
  const { gear } = shell
  griddle(fixed)
  fixed.finish(gear, '鉄板・保温棚')
  const tools = makeCondiments(batch, gear)
  const stations = makeDinnerDishes(batch).map(({ plate, food, garnish, cuts }, i) => {
    const x = servingX(i, menu.length), side = Math.sign(x)
    const portion = new T.Group()
    portion.name = menu[i][0]
    food.position.y = china
    portion.add(plate, food, garnish)
    const display = portion.clone()
    display.position.set(x, pass, serveZ)
    const cooking = new T.Group()
    // When no plate has been taken, the next helping goes under a cloche.
    // The cut at the end of the cycle is hidden by the closed dome.
    const spare = display.clone()
    spare.position.x = side * 0.52
    const lid = batch()
    lid.part(new T.SphereGeometry(1, 28, 10, 0, 2 * PI, 0, PI / 2), 0, 0.014, 0, 0.142, 0.117, 0.136, steel)
    lid.drum(0, 0.008, 0, 0.142, 0.016, iron, 1, 0.136)
    lid.drum(0, 0.016, 0, 0.143, 0.005, brass, 1, 0.137)
    lid.drum(0, 0.138, 0, 0.021, 0.018, brass)
    lid.drum(0, 0.15, 0, 0.029, 0.011, iron)
    lid.rod(v(0, 0.144, 0), v(side * 0.187, 0.144, 0), 0.007, brass)
    lid.drum(side * 0.187, 0.013, 0, 0.009, 0.284, steel)
    const dome = lid.finish(gear, '保温蓋')
    gear.add(display, spare, cooking)
    return {
      x, side, portion, plated: display.children[1], cooking, cuts, food, spare, dome,
      ...turner(batch, gear, side),
      palm: v(), steam: makeSteam(gear, 11, 705 + i), warmth: makeSteam(gear, 6, 127 + i),
    }
  })
  const foods = stations.map(({ x, plated, portion }) => ({
    x, y: pass + china + 0.02, z: shell.group.position.z + serveZ,
    // The counter preset looks between the two larger plates.
    aimRadius: 0.265,
    name: portion.name, utensil: 'plate',
    available: () => plated.visible,
    take() {
      if (!plated.visible) return null
      plated.visible = false
      return portion.clone()
    },
  }))

  const [beef, cake] = stations
  const fry = makeFillet(batch, beef)
  const bake = makePancake(cake)
  const { ladle, filling, batter, bottles, sprinkle } = tools
  const cycle = 11.6
  let elapsed = 0, time = 0, sizzle = 0
  const offset = v()
  function animate(t) {
    const s = (a, b) => smootherstep(t, a, b)
    const pulse = (a, b, c, d) => s(a, b) * (1 - s(c, d))
    const grip = (hand, utensil, x, y, z, amount) => {
      offset.set(x, y, z).applyQuaternion(utensil.quaternion).add(utensil.position)
      hand.lerp(offset, amount)
      hand.y += 0.062 * sin(PI * amount)
    }
    const r = beef.palm, l = cake.palm
    r.set(-0.25, 1.14 + 0.008 * sin(time * 3), 0.525)
    l.set(0.25, 1.14 + 0.008 * sin(time * 3 + 0.6), 0.525)

    // Right hand draws the raw fillet out from a refrigerated shelf.
    const load = s(0.39, 1.15)
    const retrieve = s(0.14, 0.39) * (1 - load)
    const lift = pulse(2.23, 2.76, 3.42, 3.75)
    const release = pulse(1.13, 1.51, 1.93, 2.23)
    const turn = T.MathUtils.clamp((t - 2.79) / 0.59, 0, 1)
    const cut = T.MathUtils.clamp((t - 4.07) / 0.55, 0, 4)
    const cutting = pulse(3.66, 4.03, 6.28, 6.71)
    const stroke = cut % 1
    const press = smootherstep(stroke, 0.1, 0.56) * (1 - smootherstep(stroke, 0.62, 1))
    const pitch = cutting * 1.28
    const tool = beef.blade
    const meatX = beef.x - 0.402 * (1 - load)
    const liftIn = 0.031 * sin(PI * load)
    tool.rotation.x = pitch - 0.21 * pulse(2.63, 2.87, 2.97, 3.29)
    // Pivot the leading edge, keeping it in contact during each cut.
    const incision = Math.min(3, Math.floor(cut) - 1 + smootherstep(stroke, 0, 0.25))
    tool.position.set(lerp(beef.x - 0.165, meatX, s(0.14, 0.39)) + release * 0.14,
      grill + 0.002 + liftIn + lift * 0.055 + cutting * (0.066 * sin(pitch) + 0.053 * (1 - press)),
      workZ + cutting * ((incision - 1.5) * 0.025 - 0.066 * cos(pitch)))
    beef.cooking.position.set(meatX, grill + 0.004 * (1 - release) + liftIn + 0.055 * lift
      + 0.171 * 4 * turn * (1 - turn), workZ)
    // The visible side changes slowly to rose-gold. The iron side sears
    // first, so its grill marks are ready when the fillet turns over.
    fry(0.74 * s(1.18, 2.8) + 0.26 * s(2.8, 3.13), turn, cut)

    // Left hand ladles the cabbage batter onto the other half of the iron.
    const pour = pulse(0.57, 1.25, 2.15, 2.87)
    const tilt = pulse(1.13, 1.42, 1.98, 2.21)
    ladle.position.set(lerp(0.606, cake.x + 0.054, pour), 1.105 + 0.118 * sin(PI * pour),
      lerp(0.788, workZ, pour))
    ladle.rotation.z = 1.27 * tilt
    const liquid = 1 - pulse(1.28, 2.08, 2.92, 3.57)
    filling.scale.setScalar(liquid)
    filling.position.y = 0.029 * liquid
    filling.visible = liquid > 0
    const collect = pulse(0.01, 0.56, 2.88, 3.34)
    grip(l, ladle, 0.088, 0.071, -0.158, collect)
    batter.visible = t > 1.28 && t < 2.1
    batter.position.set(-0.064, 0.029, 0).applyQuaternion(ladle.quaternion).add(ladle.position)
    batter.scale.y = batter.position.y - grill - 0.013
    batter.scale.x = batter.scale.z = pulse(1.28, 1.46, 1.94, 2.1)
    cake.cooking.position.set(cake.x, grill + 0.001, workZ)
    const glaze = s(4.25, 5.07)
    const drizzle = Math.min(1, Math.max(0, (t - 6.55) / 1.42))
    bake(s(1.34, 2.18), s(1.96, 4.34), glaze, drizzle, s(8.95, 9.37))

    let bottling = 0, atShelf = 0
    bottles.forEach(({ bottle, thread }, i) => {
      const a = i ? 6.55 : 4.25, b = i ? 7.97 : 5.07
      const held = pulse(a - 0.94, a - 0.59, b + 0.53, b + 0.84)
      const turn = pulse(a - 0.59, a, b, b + 0.53)
      const k = Math.min(8, Math.floor(9 * drizzle))
      const z = (k - 4) * 0.013
      const x = (9 * drizzle - k - 0.5) * 2 * Math.sqrt(0.062 ** 2 - z * z) * (k % 2 ? -1 : 1)
      const dx = i ? x : 0.042 * glaze * sin(PI * 4 * glaze)
      const dz = i ? z + 0.005 * sin(x * 139) : 0.042 * glaze * cos(PI * 4 * glaze)
      bottle.position.set(lerp(0.523 + i * 0.097, cake.x + dx, turn),
        1.137 - 0.026 * turn + 0.115 * sin(PI * turn), lerp(0.61, workZ + dz, turn))
      bottle.rotation.z = PI * turn
      thread.visible = t >= a && t < b
      thread.position.copy(bottle.position)
      thread.position.y -= 0.081
      thread.scale.y = thread.position.y - grill - 0.026
      grip(l, bottle, 0.026 * cos(PI * turn), -0.002, -0.037, held)
      bottling += held
      atShelf += held * (1 - turn)
    })
    const garnish = pulse(8.24, 8.54, 9.33, 9.66)
    const scatter = s(8.53, 8.96)
    grip(l, cake.cooking, lerp(0.53, 0.028 * sin(t * 27), scatter), 0.202, -0.067, garnish)
    sprinkle.visible = t > 8.91 && t < 9.4
    sprinkle.position.set(cake.x, 1.139 - 0.023 * ((t * 9) % 1), workZ)
    atShelf += garnish * (1 - scatter)

    // Each spatula carries the finished food, not the side dishes already
    // on the plate. Commit the destination before the cloche starts opening.
    let leaning = 0, shift = 0
    sizzle = 0
    for (const station of stations) {
      const { x, side, blade, handle, palm, cooking, steam, warmth, plated, dome, spare } = station
      const steak = station === beef
      const start = steak ? 7.04 : 9.96
      const fly = s(start, start + 0.82)
      const reach = fly * (1 - s(start + 0.87, start + 1.36))
      const scoop = pulse(start - 0.35, start, start + 0.92, start + 1.36)
      const pickup = steak ? pulse(0, 0.2, 8.43, 8.82) : pulse(9.36, 9.68, 11.33, cycle)
      if (t >= start - 0.45 && station.extra == null) station.extra = plated.visible
      const open = station.extra ? pulse(start - 0.45, start + 0.12, start + 1.09, start + 1.61) : 0
      dome.position.set(spare.position.x, pass + 0.279 * open, serveZ)
      const toX = station.extra ? spare.position.x : x
      if (t >= start || !steak) {
        const arc = 0.14 * sin(PI * fly) + 0.042 * sin(PI * s(start + 1.01, start + 1.36))
        blade.position.set(lerp(x - (steak ? 0.165 : 0.141) * (1 - scoop), toX, reach),
          lerp(grill + 0.002, pass + china - 0.002, reach) + arc, lerp(workZ, serveZ, reach))
        blade.rotation.x = 0
        if (fly === 1) {
          // Withdraw parallel to the plate before lifting the blade.
          blade.position.z -= 0.133 * pulse(start + 0.85, start + 1.04, start + 1.05, start + 1.32)
        }
        cooking.position.copy(blade.position)
        cooking.position.x = lerp(x, toX, reach)
        cooking.position.y += 0.002 * scoop
      }
      grip(palm, blade, handle.x, handle.y + 0.012, handle.z, pickup)
      const ready = fly === 1
      cooking.visible = !ready && (steak || t > 1.34)
      spare.children[1].visible = ready && station.extra === true
      if (ready && !station.served) {
        if (!station.extra) plated.visible = true
        station.served = true
      }
      const hot = steak
        ? pulse(1.06, 1.39, 6.7, 7.16) * (1 - 0.86 * lift - 0.31 * cutting)
        : pulse(1.42, 2.13, 9.16, 10.06) * (0.76 - 0.4 * glaze)
      sizzle = Math.max(sizzle, hot)
      steam(time, x, grill + 0.024, workZ, 0.78 * hot)
      warmth(time, x, pass + 0.046, serveZ, plated.visible ? 0.39 : 0)
      leaning += reach
      shift += 0.5 * toX * reach
    }
    const gaze = -0.63 * retrieve - 0.36 * lift - 0.24 * cutting + 0.39 * bottling + 0.54 * garnish + shift
    pose(time, gaze, 0.22 + 0.52 * leaning + 0.23 * cutting, shift - 0.24 * retrieve + 0.204 * atShelf,
      0.24 + 0.25 * press + 0.27 * leaning, r, l, 0.77, 0.16, 1)
  }
  function reset() {
    for (const station of stations) {
      station.extra = null
      station.served = false
    }
  }
  function update(dt = 0, sun = 1, ambient = dt) {
    if (!Number.isFinite(dt) || dt < 0) return
    time += ambient
    elapsed += dt
    while (elapsed >= cycle) {
      animate(cycle)
      elapsed -= cycle
      reset()
    }
    animate(elapsed)
    mat.color.setRGB(0.985 + 0.015 * sun, 0.926 + 0.074 * sun, 0.82 + 0.18 * sun)
  }
  function prepare() {
    elapsed = 0
    reset()
    for (const station of stations) station.plated.visible = true
    update()
  }
  prepare()
  return { ...shell, foods, update, prepare, get sizzle() { return sizzle } }
}
