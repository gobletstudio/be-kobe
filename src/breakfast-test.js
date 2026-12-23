import { chromium } from 'playwright-core'
import { buildSync } from 'esbuild'
import { strict as assert } from 'node:assert'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
const source = buildSync({
  stdin: {
    contents: `
import * as T from 'three'
import {makeBreakfastIsland} from './breakfast.js'
import {makeDinnerIsland} from './dinner.js'
import {makeRestaurant} from './restaurant.js'
import {makeIsland, mealAt} from './island-service.js'
window.service=makeIsland
window.dinner=makeDinnerIsland
window.restaurant=makeRestaurant
window.atHour=mealAt
window.newIsland=makeBreakfastIsland
const island = window.island = makeBreakfastIsland()
const scene = new T.Scene(), camera = new T.PerspectiveCamera(45,1.5,.17,1500), r=new T.WebGLRenderer({antialias:true})
scene.background=new T.Color(0xd5c6ab)
r.setSize(1290,860)
document.body.appendChild(r.domElement)
scene.add(island.group)
island.group.position.z=0
const floor = new T.Mesh(new T.PlaneGeometry(22,22),new T.MeshBasicMaterial({color:0xc9b996}))
floor.rotation.x=-Math.PI/2
scene.add(floor)
window.shot=(dt,u=[0,1.53,2.1,0,1.26,.696,45])=>{
island.update(dt,1)
camera.position.set(...u.slice(0,3))
camera.lookAt(...u.slice(3,6))
camera.fov=u[6];camera.updateProjectionMatrix()
r.render(scene,camera)
return {image:r.domElement.toDataURL('image/png'),calls:r.info.render.calls,triangles:r.info.render.triangles}
}
`,
    resolveDir: fileURLToPath(new URL('.', import.meta.url)),
  },
  bundle: true,
  write: false,
  format: 'iife',
}).outputFiles[0].text
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  headless: true,
  args: ['--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-webgl'],
})
try {
  const errors = []
  const p = await b.newPage({ viewport: { width: 1290, height: 860 } })
  p.on('console', (m) => console.log(m.text().slice(0, 500)))
  p.on('pageerror', (err) => {
    errors.push(err.toString())
    console.log(err)
  })
  await p.setContent('<body style="margin:0"></body>')
  await p.addScriptTag({ content: source })
  const transitions = await p.evaluate(() => {
    const { group, foods, update } = window.service()
    const leaves = []
    const menus = []
    group.traverse((o) => {
      if (o.name === '組子') leaves.push(o)
      if (o.menu) menus.push(o.menu.material.map)
    })
    const check = (b, m) => {
      if (!b) throw Error(m)
    }
    check(leaves.length === 8, 'missing door leaves')
    check(menus.length === 3, 'missing counter menus')
    check(foods.length === 3, 'missing service slots')
    const move = (dt, h, visible, ready) => {
      update(dt, 1, window.atHour(h))
      check(
        leaves.every((o) => o.visible === visible && o.scale.toArray().every((v) => v === 1)),
        'screen state at ' + h,
      )
      const count = ready ? (h >= 17 && h < 21 ? 2 : 3) : 0
      foods.forEach((f, i) => {
        check(f.disabled === (i >= count), 'slot ' + i + ' at ' + h)
        if (f.disabled) check(!f.available() && !f.take(), 'served from an inactive slot')
      })
    }
    const positions = () => leaves.map((o) => o.position.x)
    move(4, 6.49, true, false)
    check(menus.every((m) => m.offset.y === 0), 'closed hours')
    const closed = positions()
    move(0.4, 6.5, true, false)
    check(menus.every((m) => m.offset.y > 0 && m.offset.y < 0.5), 'menu did not roll')
    move(0.54, 6.5, true, false)
    const mid = positions()
    check(
      mid.every((x, i) => Math.abs(x) > Math.abs(closed[i])),
      'leaf failed to slide',
    )
    move(0.94, 6.5, false, true)
    check(menus.every((m) => m.offset.y === 0.5), 'open menu')
    check(foods[0].name === '酱油拉面', 'wrong breakfast')
    move(0.94, 10.5, true, false)
    check(
      positions().every((x, i) => Math.abs(x - mid[i]) < 1e-5),
      'closing changed tracks',
    )
    move(0, 10.4, true, false)
    check(
      positions().every((x, i) => Math.abs(x - mid[i]) < 1e-5),
      'reversing jumped',
    )
    move(2, 10.5, true, false)
    move(2, 11, false, true)
    const lunch = ['金枪鱼握寿司', '鲜虾握寿司', '海胆军舰寿司']
    check(foods.every((f, i) => f.name === lunch[i]), 'wrong lunch')
    move(1.88, 14, true, false)
    move(1, 16.99, true, false)
    move(0.94, 17, true, false)
    move(0.94, 17, false, true)
    const dinner = ['神户牛排', '大阪烧']
    const plates = dinner.map((name, i) => {
      const f = foods[i]
      check(f.name === name && f.utensil === 'plate' && f.available(), 'wrong dinner ' + name)
      const serving = f.take()
      check(serving?.isGroup && serving.children.length >= 2, 'incomplete plate ' + name)
      check(!f.available() && !f.take(), 'duplicate dinner ' + name)
      return serving
    })
    move(16, 19, false, true)
    plates.forEach((plate, i) => {
      const refill = foods[i].take()
      check(refill?.isGroup && refill !== plate, 'dinner refill ' + dinner[i])
    })
    move(4, 12, false, true)
    check(foods.every((f, i) => f.name === lunch[i] && f.available()), 'lunch did not return')
    move(4, 20.99, false, true)
    check(dinner.every((name, i) => foods[i].name === name && foods[i].available()), 'late dinner')
    move(1.88, 21, true, false)
    move(1.88, 19, false, true)
    move(1.88, 7, true, false)
    move(1.88, 7, false, true)
    move(4, 21, true, false)
    return positions().every((x, i) => Math.abs(x - closed[i]) < 1e-5)
  })
  assert.equal(transitions, true)
  console.log('Island opening, closing, reversal and meal changes passed')
  const cooking = await p.evaluate(() => {
    const check = (ok, what) => { if (!ok) throw Error(what) }
    const dinner = window.dinner()
    const food = name => dinner.gear.getObjectByName(name)
    const fillet = food('神戸牛・霜降り')
    const hue = () => fillet.children[0].geometry.attributes.color.getX(1)
    const fresh = hue()
    dinner.foods.forEach(f => f.take())
    dinner.update(1.82)
    check(dinner.sizzle > 0 && food('生地').scale.x < 1 && !food('お好みソース').visible, 'fresh batter')
    dinner.update(1.26)
    check(hue() < fresh && fillet.rotation.x > 1 && fillet.rotation.x < 2, 'steak sear and flip')
    dinner.update(1.67)
    check(food('お好みソース').visible && !food('マヨネーズ').geometry.drawRange.count, 'sauce before mayo')
    dinner.update(2.51)
    check(fillet.children.every(m => !m.visible), 'uncut steak')
    check(food('マヨネーズ').geometry.drawRange.count && !food('かつお節・ねぎ').geometry.drawRange.count, 'mayo before toppings')
    dinner.update(0.67)
    check(dinner.foods[0].available() && !dinner.foods[1].available(), 'steak plating')
    check(dinner.foods[0].take() && !dinner.foods[0].take(), 'duplicate steak')
    dinner.update(3)
    check(!dinner.foods[0].available() && dinner.foods[1].available() && !dinner.sizzle, 'pancake plating')
    const hands = dinner.chef.children.filter(o => o.name === '手のひら')
    for (let frame = 0; frame < 1200; frame++) {
      const before = hands.map(h => h.position.clone())
      dinner.update(0.02)
      for (let i = 0; i < hands.length; i++)
        check(hands[i].position.distanceTo(before[i]) < 0.1, 'dinner hand jump at frame ' + frame)
      check(dinner.sizzle >= 0 && dinner.sizzle <= 1, 'invalid grill sound level')
    }
    const breakfast = window.newIsland()
    breakfast.foods[0].take()
    breakfast.update(8.6)
    const toppings = breakfast.gear.children.filter(o => o.name === '酱油拉面').at(-1).children[3]
    const egg = toppings.getObjectByName('目玉焼き')
    check(egg.visible && egg.position.x > 0.3 && breakfast.sizzle, 'egg must fry on the iron')
    breakfast.update(3)
    const placed = toppings.children.filter(o => o.position.length() < 0.001)
    check(placed.length === 2 && placed.every(o => o.name === '叉焼'), 'individual transfers')
    breakfast.update(5.4)
    check(egg.position.x < 0.1 && egg.position.y > 0.1 && !breakfast.sizzle, 'egg must land on noodles')
    const restaurant = window.restaurant()
    const all = new Set()
    for (const hour of [8, 12, 19]) {
      restaurant.update(1, 5, hour)
      const trays = restaurant.foods.filter(f => f.buffet)
      check(trays.length === 30 && new Set(trays.map(f => f.name)).size === 30, 'repeated tray')
      for (const tray of trays) {
        all.add(tray.name)
        for (let j = 0; j < 8; j++) {
          const meal = tray.take()
          check(meal?.children[0].geometry.attributes.position.count > 0, 'missing serving ' + tray.name)
        }
        check(!tray.available() && !tray.take(), 'overdraw ' + tray.name)
      }
      restaurant.update(1, 10, hour)
      check(!trays.some(f => f.available()), 'early buffet refill')
      restaurant.update(1, 1.1, hour)
      check(trays.every(f => f.available()), 'missing refill')
    }
    restaurant.update(1, 4, 22)
    check(!restaurant.sizzle && restaurant.foods.every(f => !f.available()), 'closed restaurant')
    return all.size
  })
  assert.equal(cooking, 90)
  console.log('Cooking stages, 90 buffet recipes, depletion and restocking passed')
  const shot = async (dt, name, view) => {
    await p.evaluate(
      ([dt, view]) => {
        const { calls, triangles } = window.shot(dt, view)
        console.log(calls + ' draws, ' + triangles + ' triangles')
      },
      [dt, view],
    )
    await p.screenshot({ path: path.join(tmpdir(), 'breakfast512-' + name + '.png') })
  }
  if (process.argv.includes('--gallery')) {
    const close = [0.13, 1.58, 1.74, 0, 1.035, 0.789, 41]
    await shot(0, 'trays', [0, 1.56, 1.7, 0, 1.03, 1.125, 56])
    await shot(0, 'wide', [0.65, 1.56, 5.9, 0, 1.25, 0.75, 39])
    let t = 0
    for (const [at, name] of [
      [0.64, 'pick'],
      [1.27, 'sieve'],
      [2.21, 'strain'],
      [4.21, 'broth'],
      [7.4, 'crack-ramen'],
      [11.6, 'topping'],
      [16.38, 'egg-ramen'],
      [18.6, 'deliver'],
      [41.51, 'tap'],
      [42.23, 'crack'],
      [44.36, 'season'],
      [45.7, 'spatula'],
      [46.48, 'plate'],
      [48.21, 'close'],
    ]) {
      await shot(at - t, name)
      await shot(0, name + '-detail', close)
      t = at
    }
  }
  const status = await p.evaluate(() => {
    const { group, foods, update, base, sign, gear, chef } = window.newIsland()
    const names = ['酱油拉面', '味噌拉面', '太阳煎蛋']
    const check = (b, m) => {
      if (!b) throw Error(m)
    }
    const take = (i) => {
      const f = foods[i],
        meal = f.take()
      check(meal?.name === names[i] && f.name === meal.name, 'incorrect meal')
      check(!f.available() && !f.take(), 'duplicated portion')
      check(meal.children.length === (i === 2 ? 3 : 4), 'incomplete serving')
    }
    check(
      group.children.includes(base) &&
        gear.parent === group &&
        sign.noren.parent === sign &&
        sign.plate.parent === sign,
      'split island',
    )
    const hands = chef.children.filter((o) => o.name === '手のひら')
    check(hands.length === 2, 'missing hand')
    foods.forEach((f, i) => take(i))
    const jumps = []
    for (let frame = 0; frame < 4400; frame++) {
      const before = hands.map((h) => h.position.clone())
      update(0.02, 0.8)
      const jump = Math.max(...hands.map((h, i) => h.position.distanceTo(before[i])))
      if (jump > 0.1) jumps.push([frame * 0.02, jump])
      group.updateMatrixWorld(true)
      group.traverseVisible((o) => {
        if (o.matrixWorld.elements.some((x) => !Number.isFinite(x))) throw Error('Bad matrix ' + o.name)
      })
      if (frame < 2480)
        foods.forEach((f, i) => {
          const t = [18.99, 39.05, 48.37][i]
          check(f.available() === (frame + 1) * 0.02 > t, 'early/late serving at ' + frame + ' for ' + f.name)
        })
    }
    foods.forEach((_, i) => take(i))
    update(90)
    check(
      foods.every((f) => f.available()),
      'long-frame refill failed',
    )
    return { jumps, refs: foods.map((f) => [f.name, f.x, f.y, f.z]) }
  })
  console.log(status)
  assert.deepEqual(status.jumps, [])
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
