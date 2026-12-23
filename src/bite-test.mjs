// Run with node bite-test.mjs. Only the texture painter and the GPU are
// stubbed. Build the actual counter, wallet, hand, utensils and sliced food.
import assert from 'node:assert/strict'
import { counters, wallet } from './market.js'
import { makeRestaurant } from './restaurant.js'
import { makeHand } from './held.js'

globalThis.innerWidth = 1280
globalThis.innerHeight = 720
globalThis.Path2D = class {}
globalThis.document = {
  createElement(tag) {
    assert.equal(tag, 'canvas')
    const canvas = { getContext: () => ctx }
    const ctx = new Proxy({
      canvas,
      getTransform: () => ({ a: 1 }),
      getImageData: () => ({ data: [] }),
      createLinearGradient: () => ctx,
      createRadialGradient: () => ctx,
    }, { get: (target, key) => target[key] ?? (() => {}) })
    return canvas
  },
}

let visible
const hand = makeHand({
  clearDepth() {},
  render(scene) {
    scene.traverseVisible(mesh => {
      if (mesh.name === 'bite') visible.push(mesh.geometry)
    })
  },
})
function inspect(item, remaining, time) {
  visible = []
  hand.render(item, 1, 0.02, 1, 0, time)
  const name = item?.name ?? 'empty hand'
  assert.equal(visible.length, remaining, name + ' visible pieces')
  assert.equal(new Set(visible).size, remaining, name + ' duplicated piece')
}

function eat(dish, hotel) {
  const purse = wallet()
  assert.equal(hotel ? purse.serve(dish) : purse.buy(dish), '', dish.name)
  const item = purse.held
  for (let n = 4; n > 0; n--) {
    assert.equal(purse.held.portions, n, dish.name)
    inspect(item, n, 0)
    if (n === 4) for (const geometry of visible) {
      const position = geometry.getAttribute('position')
      assert.ok(position.count >= 3 && position.count % 3 === 0, dish.name + ' missing triangles')
      assert.ok(position.array.every(Number.isFinite), dish.name + ' non-finite vertices')
      geometry.computeBoundingBox()
      const { min, max } = geometry.boundingBox
      assert.ok(max.x > min.x && max.y > min.y && max.z > min.z, dish.name + ' flat piece')
    }
    // The lifted mouthful vanishes just before the wallet commits the bite.
    inspect(item, n - 1, 0.1)
    purse.use()
  }
  assert.equal(purse.held, null, dish.name + ' still held')
  inspect(null, 0, 0)
}

const shops = counters.flat().filter(item => item.action === '吃')
assert.equal(shops.length, 14)
for (const item of shops) eat(item, false)
const restaurant = makeRestaurant()
const menu = new Set()
for (const hour of [8, 12, 19]) {
  restaurant.update(1, 5, hour)
  const dishes = restaurant.foods.filter(f => !f.disabled)
  assert.equal(dishes.length, hour === 19 ? 32 : 33)
  for (const dish of dishes) {
    menu.add(dish.name)
    eat(dish, true)
  }
}
assert.equal(menu.size, 98)
for (const name of ['酱油拉面', '味噌拉面', '神户牛排', '大阪烧']) assert.ok(menu.has(name), name)
console.log(shops.length, 'shop foods and', menu.size, 'hotel dishes passed all four bites')
