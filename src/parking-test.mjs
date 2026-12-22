// node parking-test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from 'three'
import { makeLife } from './life.js'
import { makeParking } from './parking.js'
import { fleetFlow } from './transport.js'

function model() {
  return {
    root: new Group(),
    animate(travel, open, count, phase, hold, job) {
      if (!job.model.privateCar) return
      this.open = open
      this.travel = travel
      if (open > 0) {
        assert.equal(job.engine, false)
        assert.equal(job.pose.z, job.bay)
      }
    },
  }
}

// Actual visitors, routes, timers and cabin animations with only drawing stubbed.
const seed = 347
const group = new Group(),
  lot = makeParking(group, model, seed)
const fleet = fleetFlow(group, model, lot.collides)
const life = makeLife(seed)
life.init(JSON.parse(readFileSync(new URL('boxes.json', import.meta.url))), {
  ...fleet,
  parking: lot,
  reset() {
    fleet.reset()
    lot.reset()
  },
  step(dt) {
    fleet.tick(dt)
    lot.tick(dt)
  },
  reserved: (id) => fleet.reserved(id) || lot.owns(id),
  cabin: (id) => lot.cabin(id) || fleet.cabin(id),
})
lot.traffic(life.actors, null)
fleet.traffic(life.actors, null)
let visit,
  name,
  sawPark = false,
  reversed = false,
  openedOut = false,
  openedIn = false
const states = new Set()
for (let i = 0; i < 5500; ++i) {
  life.update({ seek: 1, hour: 14, height: 0.6, azimuth: -1 }, 0.1)
  const places = new Set()
  for (const job of lot.cars.values()) {
    assert(!places.has(job.slot), 'two drivers booked the same bay')
    places.add(job.slot)
    assert.equal(job.owner.arrival, 'driver')
    assert.equal(job.engine, ['approach', 'reverse', 'depart', 'away'].includes(job.state))
    if (job.state === 'parked') {
      assert.equal(job.cabin, null)
      assert.equal(job.unit.open, 0)
      assert(lot.collides(job.pose.x, job.pose.z))
    } else {
      assert(Number.isFinite(job.cabin.x + job.cabin.y + job.cabin.z + job.cabin.yaw))
      assert(!job.owner.visible, 'owner should only appear inside the car during a transfer')
    }
    if (!visit && job.state === 'approach') {
      visit = job
      name = job.owner.displayName
    }
  }
  if (!visit) continue
  if (!lot.owns(visit.owner.id)) break
  assert.equal(visit.owner.displayName, name)
  states.add(visit.state)
  if (visit.state === 'parked' && visit.owner.visible && visit.owner.x < 80) sawPark = true
  if (visit.state === 'reverse' && visit.pose.x < 90) reversed = true
  if (visit.state === 'unload' && visit.unit.open > 0.9) openedOut = true
  if (visit.state === 'board' && visit.unit.open > 0.9) openedIn = true
}
assert(visit && name && reversed && openedOut && sawPark && openedIn)
assert.deepEqual([...states], ['approach', 'reverse', 'unload', 'parked', 'board', 'ready', 'depart', 'away'])
assert(!lot.owns(visit.owner.id))
assert(visit.pose.z < -83 && !visit.unit.root.parent)

// A pedestrian in the return lane gets priority. Only after a sustained stop
// is the player edged aside. Moving the car must release the parking space.
lot.reset()
const owner = { id: 22, height: 1 }
const player = { x: 93.72, z: 26.55 }
let nudges = 0,
  waited = 0
lot.traffic([], player, 1, (x, z) => {
  assert(waited > 3.8)
  player.x += x
  player.z += z
  nudges++
})
lot.arrive(owner)
const job = lot.cars.get(owner.id)
for (let i = 0; i < 600 && !lot.parked(owner.id); ++i) lot.tick(0.05)
assert(lot.parked(owner.id))
assert(lot.collides(88.55, job.bay))
lot.depart(owner.id)
for (let i = 0; i < 1100 && lot.owns(owner.id); ++i) {
  lot.tick(0.05)
  if (job.stalled > 0) waited += 0.05
  assert(!lot.collides(player.x, player.z))
}
assert(nudges && !lot.owns(owner.id))
assert(!lot.collides(88.55, job.bay))
console.log('Private cars OK — same visiting owner, transfers, dark parking, yielding and departure')
