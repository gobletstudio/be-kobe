import assert from 'node:assert/strict'
import { Object3D, PerspectiveCamera } from 'three'
import { voices } from './voices.js'
import { exchanges } from './exchanges.js'
import { counterLines, duties } from './service-lines.js'
import { makeDialogue, period, topics } from './dialogue.js'
import { hotelGreetings, hotelRemarks, nightPeriod, deskX, reception } from './hotel-people.js'
import { hotelPoint, floors } from './hotel-plan.js'
import { shops } from './shops.js'
import { finale } from './viewing.js'

const lines = Object.values(voices).flatMap(({ ambient, answer }) => {
  assert.equal(ambient.length, 20)
  assert.equal(answer.length, 20)
  return ambient.concat(answer)
})
assert.equal(lines.length, 1000)
assert.equal(new Set(lines).size, 1000)
const pairs = Object.values(exchanges).flat()
assert.equal(pairs.length, 500)
assert.equal(Object.keys(exchanges).length, 20)
for (const [topic, records] of Object.entries(exchanges)) {
  assert.equal(records.length, 25, topic)
  for (const pair of records) {
    assert.equal(pair.length, 2, topic)
    assert.equal(pair[0].includes('家长'), ['family', 'familyEnd'].includes(topic), pair[0])
    assert(!pair[1].includes('家长'), pair[1])
  }
}
assert.equal(new Set(pairs.map(([cue]) => cue)).size, 500)
assert.equal(new Set(pairs.map(([, response]) => response)).size, 500)
assert.equal(new Set(pairs.flat()).size, 1000)
assert.equal(new Set(lines.concat(...pairs)).size, 2000)
assert.equal(new Set(pairs.map((p) => p.join('/'))).size, 500)
assert(lines.concat(...pairs).every((t) => t.trim() && t.length < 32))
for (const s of shops) {
  const store = counterLines[s.item]
  for (const key of ['call', 'aside', 'greeting', 'request', 'handoff']) assert(store[key].length >= 2)
}
for (const d of ['shelf', 'wipe', 'phone', 'stool', 'inbound', 'unlock', 'dress', 'outbound', 'lock'])
  assert(duties[d].length >= 2)
assert.equal(period(20.1, false), 'waiting')
assert.equal(period(20.1, true), 'show')
assert.equal(period(finale, false), 'after')
assert.equal(period(23, false), 'late')

// Minimal DOM so the same projection and scheduling code runs in Node.
let bubble
globalThis.document = {
  createElement: () => ({ dataset: {}, style: { setProperty() {} }, offsetWidth: 146, offsetHeight: 35 }),
  head: { append() {} },
  getElementById(id) {
    assert.equal(id, 'hud')
    return {
      append(el) {
        bubble = el
      },
    }
  },
}
globalThis.innerWidth = 960
globalThis.innerHeight = 720
const guest = (x = 0, z = 0, pose = 'stand', slot = {}) => ({
  x,
  z,
  kind: 'guest',
  state: 'event',
  pose,
  slot,
  height: 1,
  visible: true,
})
function setup(actors, hour = 12, { walls = [], x = 0, z = 4 } = {}) {
  const front = new Object3D(),
    camera = new PerspectiveCamera(62, 4 / 3, 0.1, 300)
  camera.position.set(x, 1.6, z)
  const life = { actors, show: hour >= 20 && hour < finale },
    state = { hour, seek: 0 }
  const system = makeDialogue({ life, camera, front, obstacles: walls, seed: 1234 })
  const tick = (t) => system.update(t, 0.02, state)
  tick(0)
  return { life, state, camera, front, tick, ...system }
}
// The same people stay in view across midnight. Generic harbor remarks
// must not drown out the quiet-hours dialogue, even with an active focus.
{
  const walker = guest(0, 0, 'walk')
  walker.attention = { scene: 'nightHarbor' }
  const clerk = { ...guest(0, 0, 'reception'), kind: 'hotel', desk: true }
  const room = setup([walker], 23.5)
  const replies = a => new Set(Array.from({ length: 80 }, () => room.talk(a)))
  let t = 0
  function at(hour, slot) {
    room.state.hour = hour
    room.tick(++t)
    assert.equal(nightPeriod(hour), slot)
    assert.deepEqual(replies(clerk), new Set(hotelGreetings(clerk, hour, false)))
  }
  assert.equal(nightPeriod(21.99), null)
  at(22, 'late')
  assert.deepEqual(replies(walker), new Set(voices.late.answer))
  assert(replies(clerk).has('已经很晚了，您还没休息吗？'))
  at(0, 'midnight')
  const midnight = replies(walker)
  assert(midnight.has('我有点睡不着，就出来走走。你呢？'))
  assert([...replies(clerk)].some(line => line.includes('还没休息吗')))
  assert.deepEqual(topics(guest(), guest(), 'late', 2), ['midnight'])
  walker.pose = 'rail'
  assert.deepEqual(replies(walker), midnight)
  walker.pose = 'dog'
  assert(replies(walker).has('我睡不着，就带它出来走走。'))
  walker.attention = null
  walker.pose = 'jog'
  assert([...replies(walker)].every(line => voices.run.answer.includes(line)))
  walker.pose = 'stand'
  at(4, 'firstLight')
  assert([...replies(walker)].some(line => line.includes('日出')))
  assert([...replies(clerk)].some(line => line.includes('早安')))
  at(5.4, null)
  assert([...replies(walker)].every(line => voices.dawn.answer.includes(line)))
  at(12, null)
  assert([...replies(walker)].every(line => voices.noon.answer.includes(line)))
  assert([...replies(clerk)].every(line => !/夜班|休息吗|早安/.test(line)))
}
{
  const room = setup([], 2)
  const desk = hotelPoint(deskX, reception[0])
  const eye = hotelPoint(deskX - 2, reception[0])
  const clerk = { ...guest(desk.x, desk.z, 'reception'), kind: 'hotel', floor: floors[0], desk: true }
  room.life.hotelPeople = [clerk]
  room.camera.position.set(eye.x, eye.y + 1.6, eye.z)
  room.camera.lookAt(desk.x, desk.y + 1.6, desk.z)
  room.tick(1)
  assert(!bubble.hidden && hotelRemarks.midnight.includes(bubble.textContent))
  room.talk(clerk)
  room.tick(1.1)
  assert(!bubble.hidden && hotelGreetings(clerk, 2, false).includes(bubble.textContent))
}
// Immediately hide behind the camera, on moving away, through a wall,
// and when reusing a visitor's slot for a new person.
{
  const a = guest(),
    room = setup([a])
  room.tick(1)
  assert.equal(bubble.hidden, false)
  assert(voices.noon.ambient.includes(bubble.textContent))
  room.camera.rotation.y = Math.PI
  room.tick(1.1)
  assert(bubble.hidden)
  room.camera.rotation.y = 0
  const answer = room.talk(a)
  room.tick(1.2)
  assert(!bubble.hidden && bubble.dataset.kind === 'reply')
  assert.equal(bubble.textContent, answer)
  a.generation = 1
  room.tick(1.3)
  assert(bubble.hidden)
  room.talk(a)
  room.camera.position.z = 7
  room.tick(1.4)
  assert(bubble.hidden)
  const w = setup([a], 13, { walls: [[-1, 1, 1, 3]] })
  w.tick(1)
  assert(bubble.hidden)
}
{
  const a = guest(0, 0, 'sit', { bench: true })
  a.seat = 1
  const room = setup([a])
  room.tick(0.5)
  assert(voices.bench.ambient.includes(bubble.textContent))
  for (let i = 0; i < 60; i++) assert(voices.bench.answer.includes(room.talk(a)))
  a.hand = 'snack'
  for (let i = 0; i < 30; i++) assert(voices.snack.answer.includes(room.talk(a)))
}
{
  const a = guest(-0.42, 0, 'mat', { mat: 0 }),
    b = guest(0.43, 0, 'mat', { mat: 0 })
  a.child = true
  a.seat = b.seat = 1
  b.female = true
  assert(!topics(a, b, 'show', 20.5).includes('family'))
  a.household = b.household = { surname: '山田', parents: [b.id] }
  const room = setup([b, a], 20.1)
  room.tick(0.7)
  const cue = bubble.textContent
  assert.match(cue, /妈妈/)
  room.tick(4.9)
  assert(exchanges.family.some(([q, r]) => q.replace('家长', '妈妈') === cue && r === bubble.textContent))
  room.state.hour = finale
  room.life.show = false
  room.state.seek++
  room.tick(5)
  assert(bubble.hidden)
  room.tick(5.8)
  assert(exchanges.familyEnd.some(([q]) => q.replace('家长', '妈妈') === bubble.textContent))
  b.female = false
  room.state.seek++
  room.tick(6)
  room.tick(6.8)
  assert(exchanges.familyEnd.some(([q]) => q.replace('家长', '爸爸') === bubble.textContent))
  b.child = true
  assert(!topics(a, b, 'after', finale).includes('familyEnd'))
  assert(!topics(a, b, 'show', 20.5).includes('family'))
  b.slot = { mat: 1 }
  assert.equal(topics(a, b, 'show', 20.5), undefined)
}
{
  const photo = guest(1.8, 0, 'photo', { place: 'park' }),
    subject = guest(-1.8, 0, 'pose', { place: 'park' })
  assert.deepEqual(topics(photo, subject, 'morning', 10), ['photo', 'pose'])
  subject.waitingForFriend = true
  assert.equal(topics(photo, subject, 'morning', 10), undefined)
  const a = guest(-0.42, 0, 'sit', { bench: true }),
    b = guest(0.43, 0, 'sit', { bench: true })
  a.seat = b.seat = 1
  assert(topics(a, b, 'noon', 12).includes('stocks'))
  b.child = true
  assert(!topics(a, b, 'noon', 12).includes('stocks'))
}
// Advance actual order stages independently of frame time. The customer must
// never speak the server's handoff line, even with both heads on the same pixel.
{
  const shop = shops[3],
    store = counterLines[shop.item]
  const order = { id: shop.id, item: shop.item, stage: 'ask' }
  const client = { ...guest(0, 1, 'order'), order, displayName:'木村 葵' }
  const cook = { ...guest(0, 0, 'clerk'), shop, kind: 'staff', onDuty: true, serving: order, welcomeAt: 0, displayName:'高橋 悠' }
  const room = setup([cook, client])
  room.tick(0.5)
  assert.equal(bubble.dataset.speaker, '顾客')
  assert.equal(bubble.dataset.name, client.displayName)
  assert(store.request.includes(bubble.textContent))
  order.stage = 'prepare'
  room.tick(0.9)
  assert.equal(bubble.dataset.speaker, '店员')
  assert.equal(bubble.dataset.name, cook.displayName)
  order.stage = 'offer'
  room.tick(1.3)
  assert(store.handoff.includes(bubble.textContent))
  assert.equal(bubble.dataset.speaker, '店员')
  order.stage = 'received'
  room.tick(1.7)
  assert.equal(bubble.dataset.speaker, '顾客')
  assert(!store.handoff.includes(bubble.textContent))
  cook.serving = null
  cook.welcomeAt = 2
  room.camera.position.z = 3
  room.tick(2.1)
  assert.equal(bubble.dataset.speaker, '店员')
  assert(store.greeting.includes(bubble.textContent))
  assert.match(room.purchase(3, '手摇磨豆机'), /手摇磨豆机/)
  cook.onDuty = false
  assert.equal(room.purchase(3, '手摇磨豆机'), '')
  assert(!store.greeting.includes(room.talk(cook)))
}
console.log(
  'Dialogue OK:',
  lines.length,
  'unique solo lines,',
  pairs.length,
  'unique exchanges,',
  shops.length,
  'stores. Projection, context, turn-taking, shop speakers, time and range passed.',
)
