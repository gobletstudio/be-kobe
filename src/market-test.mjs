import assert from 'node:assert/strict'
import { Vector3, Ray } from 'three'
import { shops } from './shops.js'
import { counters, shopTarget, wallet } from './market.js'

function aim(from, to, id, k) {
  const o = new Vector3(...from),
    d = new Vector3(...to).sub(o).normalize()
  let choice,
    distance = Infinity
  shopTarget(new Ray(o, d), (t, { item }) => {
    if (t < distance) {
      choice = item
      distance = t
    }
  })
  assert.equal(choice, id == null ? undefined : counters[id][k])
}
for (const s of shops) {
  if (s.cafe) continue
  if (s.night) {
    const i = s.id - 4
    aim(
      [s.x, 1.64, 15],
      [s.x + ([0, 5].includes(i) ? 1.276 : -1.265), 1.718, [0, 3].includes(i) ? 18.002 : 17.586],
      s.id,
      0,
    )
  } else
    for (const k of [0, 1]) {
      aim([s.x, 1.61, 15], [s.x + (s.id === 2 ? -1.38 : 1.38), 1.221 - 0.144 * k, 17.658], s.id, k)
    }
}
for (let i = 0; i < 15; i++) {
  const x = 44.381 + 2.365 * Math.floor(i / 5)
  const y = 2.648 + (1.229 * (62 - 52 * (i % 5))) / 380
  aim([46.56, 1.871, 22.94], [x, y, 29.322], 3, i)
}
for (let i = 0; i < 4; i++) aim([48.7, 1.83, 25], [50.12, 1.54, 24.08 + (i - 1.5) * 0.544], 3, i + 15)
for (let i = 0; i < 2; i++) aim([49, 1.87, 25], [50.12, 1.54, 26.53 + (i - 1.5) * 0.544 + 0.16], 3, i + 19)
aim([-20, 1.62, 7], [-20, 1.05, 17.7])
aim([50, 1.62, 18], [50.288, 0.963, 19.52], 3, 5)
for (const item of counters.flat()) {
  const p = wallet()
  assert.equal(p.money, 5000)
  assert.equal(p.buy(item), '')
  assert(p.buy(item))
  assert.equal(p.held.name, item.name)
  assert.equal(p.money, 5000 - item.price)
  if (item.action === '收好') {
    p.use()
    assert.deepEqual(p.bag, [item.name])
  } else
    for (let left = item.action === '喝' ? 5 : 4; left > 0; left--) {
      assert.equal(p.held.portions, left)
      p.use()
    }
  assert.equal(p.held, null)
}
const w = wallet()
for (let i = 0; i < 10; i++) {
  assert.equal(w.buy(counters[1][0]), '')
  for (let j = 0; j < 4; j++) w.use()
}
assert(w.buy(counters[1][0]))
assert.equal(w.money, 0)
assert.equal(w.held, null)
console.log(counters.flat().length + ' products, menu rows, prices, servings, balance and non-food inventory OK')
