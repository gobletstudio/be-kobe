// Run the real guest schedules, including a transition with no clock seek.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from 'three'
import { makeLife } from './life.js'
import { fleetFlow } from './transport.js'
const boxes = JSON.parse(readFileSync(new URL('./boxes.json', import.meta.url)))
const paper = (a) => ['book', 'news'].includes(a.hand)
for (const seed of [341, 347]) {
  const life = makeLife(seed)
  const flow = fleetFlow(new Group(), () => ({ root: new Group(), animate() {} }))
  life.init(boxes, { ...flow, step: flow.tick })
  let seek = 0
  function tick(hour, dt = 0) {
    if (!dt) seek++
    life.update({ hour, seek, speed: 1 }, dt)
    const people = life.actors.filter((a) => a.visible)
    for (const a of people) {
      if (hour < 6.25 || hour >= 18) assert(!paper(a) || a.slot?.inside, 'Reading in the dark')
      if (a.hand === 'laptop') assert(a.slot?.inside && a.pose === 'coffee' && a.seat >= 0.99)
      if (hour < 7 || hour >= 22.25) assert(!a.slot?.inside, 'Cafe closed')
    }
    return people
  }
  const readers = tick(17.99).filter((a) => !a.slot?.inside && paper(a))
  assert(readers.some((a) => a.slot?.bench))
  assert(readers.some((a) => a.hand === 'news'))
  tick(18, 0.1)
  assert(readers.every((a) => !paper(a)))
  for (const hour of [18, 20, 21.8]) {
    const customers = tick(hour).filter((a) => a.slot?.inside && a.slot?.chair)
    assert(customers.some((a) => a.hand === 'book'))
    assert(customers.some((a) => a.hand === 'laptop'))
    assert.equal(new Set(customers.map((a) => a.slot)).size, customers.length)
  }
  for (let i = 0; i <= 260; i++) tick(21.8 + i / 500, 0.1)
  for (const hour of [23, 0, 4, 6]) tick(hour)
  tick(20)
  for (let i = 0; i < 100; i++) tick(20, 0.8)
}
console.log('Outdoor reading, indoor study and cafe closing OK')
