import * as T from 'three'
import { makeFoodStand, servingX } from './sushi.js'
import { makeSteam } from './breakfast.js'
import { makeDinnerDishes } from './dinner-dishes.js'

const menu = [
  ['神户牛排', '牛', 'KOBE BEEF', '#893638'],
  ['大阪烧', '焼', 'OKONOMIYAKI', '#a95921'],
]
const v = (x, y, z) => new T.Vector3(x, y, z)
const { sin, PI } = Math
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
  const stations = makeDinnerDishes(batch).map(({ plate, food, bite }, i) => {
    const x = servingX(i, menu.length), side = Math.sign(x)
    const portion = new T.Group()
    portion.name = menu[i][0]
    food.position.y = china
    portion.add(plate, food)
    const display = portion.clone()
    portion.add(bite)
    display.position.set(x, pass, serveZ)
    const cooking = food.clone()
    gear.add(display, cooking)
    return {
      x, side, portion, plated: display.children[1], cooking,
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

  // Keep both sides hot. At the end of each sear the chef either plates an
  // order or keeps it on the griddle. Only food on the pass is selectable.
  const cycle = 5.4
  let elapsed = 0, time = 0, target = 0, delivering = null, served = false
  function animate(t) {
    const s = (a, b) => smootherstep(t, a, b)
    const active = stations[target]
    // Decide once before lifting. A later pickup waits for the next cycle.
    if (t >= 1.8 && delivering === null) delivering = !active.plated.visible
    if (delivering && t >= 3.15 && !served) {
      active.plated.visible = true
      served = true
    }
    const grab = s(0, 0.49) * (1 - s(4.91, cycle))
    const turn = s(0.79, 1.36) * (1 - s(1.38, 1.92)) +
      (delivering ? 0 : 0.68 * s(2.4, 3.23) * (1 - s(3.27, 4.27)))
    const lift = delivering ? s(2.04, 3.15) : 0
    const reach = lift * (1 - s(3.15, 4.03))
    // Withdraw flat under the serving before lifting clear of the plate rim.
    const arc = served ? 0.041 * sin(PI * s(3.34, 4.03)) : 0.137 * sin(PI * lift)
    const refill = delivering ? s(3.76, 4.23) * (1 - s(4.27, 4.88)) : 0
    for (const station of stations) {
      const { x, side, blade, handle, palm, cooking, steam, warmth, plated } = station
      const working = station === active
      const grip = working ? grab : 0
      const scoop = working ? s(0.46, 0.89) * (1 - s(4.64, 5.06)) : 0
      const carry = working ? reach : 0
      const heat = working ? turn : 0
      const restX = x - side * 0.141
      blade.position.set(
        lerp(restX, x, scoop) + side * (0.029 * heat + (working ? 0.406 * refill : 0)),
        grill + 0.002 + 0.048 * heat + (pass + china - grill - 0.004) * carry + (working ? arc : 0),
        lerp(workZ, serveZ, carry),
      )
      blade.rotation.y = side * 0.52 * heat
      palm.copy(handle).applyQuaternion(blade.quaternion).add(blade.position)
      palm.x = lerp(side * 0.247, palm.x, grip)
      palm.y = lerp(1.15 + 0.009 * sin(time * 3), palm.y, grip) + 0.043 * sin(grip * PI)
      palm.z = lerp(0.534, palm.z, grip)
      if (working && delivering && served) {
        // Slide the next helping out from under the warming shelf.
        cooking.position.set(x + side * 0.406 * (1 - s(4.27, 4.88)), grill + 0.004 * scoop, workZ)
      } else {
        cooking.position.set(x + side * 0.029 * heat, blade.position.y - 0.002 + 0.004 * scoop, blade.position.z)
      }
      cooking.rotation.y = blade.rotation.y
      steam(time, x, grill + 0.034, workZ, 0.72 * (1 - carry) * (working && served && delivering ? s(4.3, 4.9) : 1))
      warmth(time, x, pass + 0.046, serveZ, plated.visible ? 0.39 : 0)
    }
    const side = active.side
    pose(time, side * 0.39 * grab, 0.14 * grab + 0.56 * reach, side * (0.087 * grab + 0.2 * refill),
      0.2 * grab + 0.23 * reach, stations[0].palm, stations[1].palm, 0.44 + 0.43 * grab, 0.16, grab)
  }
  function update(dt = 0, sun = 1, ambient = dt) {
    if (!Number.isFinite(dt) || dt < 0) return
    time += ambient
    elapsed += dt
    while (elapsed >= cycle) {
      animate(cycle)
      elapsed -= cycle
      const other = 1 - target
      if (!foods[other].available() || foods[target].available()) target = other
      delivering = null
      served = false
    }
    animate(elapsed)
    mat.color.setRGB(0.985 + 0.015 * sun, 0.926 + 0.074 * sun, 0.82 + 0.18 * sun)
  }
  function prepare() {
    elapsed = target = 0
    delivering = null
    served = false
    for (const station of stations) station.plated.visible = true
    update()
  }
  prepare()
  return { ...shell, foods, update, prepare }
}
