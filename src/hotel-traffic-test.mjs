import assert from 'node:assert/strict'
import { Group } from 'three'
import { makeHotelPeople, updateHotelPeople, dinersAtDoor } from './hotel-people.js'
import { floors, liftPlan } from './hotel-plan.js'

// Pure simulation, no WebGL. Drive the same doors and service clock from a
// test fixture; no snapshots or timer sleeps and no dependence on frame rate.
const cars = liftPlan.centers.map((center) => ({ center, floor: 0, cab: new Group(), open: 0 }))
let taken = 0,
  opened = false
const life = {
  actors: [],
  drivers: [],
  seed: 341,
  visit: {
    cars,
    group: new Group(),
    restaurant: {
      foods: [{ buffet: false }, ...Array.from({ length: 16 }, () => ({
        buffet: true,
        available: () => true,
        sample: () => new Group(),
        take() {
          taken++
          return new Group()
        },
      }))],
    },
  },
  vehicles: {
    group: new Group(),
    collides: () => false,
    makeUnit: () => ({
      root: new Group(),
      animate(_, open) {
        if (open > 0.92) opened = true
      },
    }),
  },
}
const people = makeHotelPeople(life)
let clock = 0
function tick(hour, dt = 0.05) {
  for (const car of cars) {
    if (life.visit.lift === car) continue
    car.open = Math.min(1, Math.max(0, car.open + (car.npcCall ? 1 : -1) * dt * 1.67))
    car.cab.position.y = floors[car.floor]
  }
  clock += dt
  updateHotelPeople(people, hour, clock, dt)
}
const events = new Set(),
  origins = new Map(),
  finished = new Set()
let cartMin = 0,
  cartMax = -100,
  minTerrace = 8
for (let i = 0; i < 6800; i++) {
  tick(12)
  if (dinersAtDoor) events.add('entrance')
  let outside = 0
  for (const a of people) {
    if (a.cabin && a.cover) origins.set(a, 'van')
    if (a.cabin && a.hotelRole === 'shuttle') events.add('depart')
    if (!a.visible || a.cabin) continue
    assert.ok(Number.isFinite(a.x + a.z + a.yaw + a.floor + a.seat))
    events.add(a.activity)
    if (a.serviceWork) events.add(a.serviceWork.kind)
    if (a.hotelRole === 'housekeeping') {
      cartMin = Math.min(cartMin, a.v)
      cartMax = Math.max(cartMax, a.v)
      assert.equal(a.floor, floors[1])
    }
    if (!a.cover) continue
    if (a.activity === 'alight') origins.set(a, 'lift')
    if (a.activity === 'eat') {
      assert.ok(a.plate.visible && a.seat === 1)
      assert.equal(a.v, a.cover.z)
      if (a.v < -71) outside++
      if (origins.has(a)) finished.add(origins.get(a))
    }
    if (a.activity === 'route' && a.next === 'sit') assert.ok(a.plate.visible)
  }
  minTerrace = Math.min(minTerrace, outside)
}
for (const event of [
  'wait',
  'depart',
  'entrance',
  'checkIn',
  'boardLift',
  'collect',
  'carry',
  'eat',
  'rise',
  'clear',
  'wipe',
  'deposit',
  'cart',
])
  assert.ok(events.has(event), event)
assert.ok(opened && taken >= 8)
assert.ok(cartMax - cartMin > 20)
assert.deepEqual([...finished].sort(), ['lift', 'van'])
assert.ok(minTerrace >= 1, 'empty terrace during lunch')
const b = (life.visit.lift = cars[1])
b.open = 1
tick(12)
const rider = people.find((a) => a.hotelRole === 'rider')
assert.ok(rider.visible)
for (let i = 0; i < 120; i++) {
  b.cab.position.y = floors[0] + ((floors[1] - floors[0]) * i) / 119
  b.open = 0
  tick(12)
  assert.equal(rider.floor, b.cab.position.y)
}
b.floor = 1
b.open = 1
life.visit.lift = null
tick(12)
assert.equal(rider.next, 'floorWalk')
// Closing time and clock scrubbing must not leave visible equipment or
// passengers in yesterday's positions.
for (let i = 0; i < 1400; i++) tick(20.59 + i / 1200)
assert.ok(!people.some((a) => a.pose === 'dining'))
tick(1.25)
assert.deepEqual(
  people.filter((a) => a.visible || a.cabin).map((a) => a.hotelRole),
  ['desk'],
)
assert.ok(people.filter((a) => a.cover).every((a) => !a.plate.visible))
tick(8)
assert.ok(people.filter((a) => a.pose === 'dining' && a.v < -71).length >= 5)
console.log('Hotel dining • shuttle and lift, service, 12F cart, closing and night shift OK', { taken, minTerrace })
