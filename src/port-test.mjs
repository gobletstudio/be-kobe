// node port-test.mjs
import assert from 'node:assert/strict'
import { Group } from 'three'
import { portCars } from './port-cars.js'
import { hotelPoint } from './hotel-plan.js'

let service
const jobs = [],
  group = new Group()
const sync = portCars(group, {
  makeUnit() {
    return {
      root: new Group(),
      animate(distance, open, count, phase, hold, j) {
        jobs[j.id] = j
        assert(Number.isFinite(distance + open))
        if (open > 0) {
          assert(!j.engine)
          assert.equal(j.pose.z, j.bay)
        }
      },
    }
  },
  setPierService(s) {
    service = s
  },
})
const drivers = Array.from({ length: 12 }, () => ({ visible: false, step: 0 }))
sync({ drivers })
const states = jobs.map(() => new Set())
const gates = group.children.filter((o) => o.name === 'Garage shutter')
for (let i = 0; i < 6000; i++) {
  service.step(0.05)
  for (const j of jobs) {
    const d = service.driver(6 + j.id)
    if (!j.unit.root.visible) continue
    if (j.engine) {
      assert(Number.isFinite(d.x + d.z + d.y))
      states[j.id].add('driving')
    }
    if (drivers[6 + j.id].visible) {
      assert(!d && !j.engine)
      states[j.id].add('walking')
    }
    if (Math.abs(Math.abs(j.pose.x) - 16.17) < j.halfLength + 0.02 && Math.abs(j.pose.z + 19) < 3)
      assert(gates[j.side].scale.y < 0.81, 'door closed on car')
    if (Math.abs(j.pose.x) < 13) states[j.id].add('garage')
    if (Math.abs(j.pose.x) === 19.91 && !j.engine) {
      const p = hotelPoint(j.pose.x, j.pose.z)
      assert(service.collides(p.x, p.z))
      states[j.id].add('parked')
    }
  }
}
for (const s of states) assert.equal(s.size, 4)
console.log('Port garages OK — six valet cycles, gates, driver handoff and parking collisions')
