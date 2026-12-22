// node traffic-test.mjs
import assert from 'node:assert/strict'
import { Group } from 'three'
import { watersideGate } from './harbor-access.js'
import { fleetFlow, lane, stops } from './transport.js'

// Use real bookings, cabin transforms, curved paths and actor clocks.
// Only mesh drawing is replaced, to run without a browser.
function setup() {
  const group = new Group()
  const flow = fleetFlow(group, () => {
    const root = new Group()
    return {
      root,
      animate(distance, open, count, phase, hold, b) {
        root.job = b
        assert(Number.isFinite(root.position.x + root.position.z + root.rotation.y + distance + phase))
        if (b.isBike) {
          assert(root.position.z >= stops.bike[1] - 1e-6, 'bike passed the public rack toward the service gates')
          assert(root.position.z - b.halfLength > watersideGate.z, 'bike entered the closed service approach')
        }
        if (open > 0 && !b.isBike) assert(Math.abs(root.position.z - b.bay) < 1e-6, 'door opened in motion')
      },
    }
  })
  return { group, flow }
}

function crossing(mode, index) {
  const { group, flow } = setup()
  const a = { id: 77, x: 99.2, z: 26.55, state: 'move', visible: true }
  flow.traffic([a], null)
  flow.trip(mode, index, true, 1)
  flow.trip(mode, index, true, 2)
  flow.trip('taxi', 2, false, 3)
  const separation = flow.remaining(2) - flow.remaining(1)
  let transferred = false,
    waited = false
  for (let i = 0; i < 850; i++) {
    flow.tick(0.1)
    const [front, back] = group.children
    if (back) {
      const free = front.position.z - back.position.z - front.job.halfLength - back.job.halfLength
      assert(free > 1, 'following vehicle crossed the reserved gap')
    }
    if (i === 280) a.visible = false
    if (i >= 140 && i < 280) {
      assert(front.job.braking)
      assert(front.position.z + front.job.halfLength <= 23.6, 'front crossed stop line')
      assert(!flow.blocked(a, true), 'stopped driver also blocked pedestrian')
      assert(flow.remaining(1) > 0)
      assert(Math.abs(flow.remaining(2) - flow.remaining(1) - separation) < 1e-6)
      assert(flow.collides(front.position.x, front.position.z))
      const x = front.position.x + 0.08
      assert(!flow.collides(x, front.position.z, 0.31, front.position.x, front.position.z))
      waited = true
    }
    if (flow.remaining(1) < 0) transferred = true
  }
  assert(waited && transferred)
  assert.equal(group.children.length, 0)
  for (let id = 1; id <= 3; id++) assert(!flow.reserved(id))
}

function obstruction(mode, index, x, z, rate, riding, arrival = true) {
  const { group, flow } = setup()
  const p = { x, z }
  const r = riding ? 0.65 : 0.31
  let held = 0,
    shifted = false,
    pushed = false
  const dt = 0.1
  flow.traffic(
    [],
    p,
    rate,
    (dx, dz) => {
      assert(held >= 3.8 && Math.abs(dx) <= dt / rate)
      assert(!flow.collides(p.x + dx, p.z + dz, r, p.x, p.z))
      p.x += dx
      pushed = true
    },
    riding,
  )
  flow.trip(mode, index, arrival, 1)
  for (let i = 0; i < (80 + rate * 10) / dt; i++) {
    flow.tick(dt)
    const v = group.children[0]
    if (!v) break
    const b = v.job
    if (b.waited) held = Math.max(held, b.waited)
    if (b.pass?.shift) shifted = true
    assert(!flow.collides(p.x, p.z, r), 'occupied player position')
  }
  assert(held >= 3.8 && (shifted || pushed), 'driver did not wait before going around')
  assert.equal(group.children.length, 0)
  return { shifted, pushed }
}

for (const mode of ['bus', 'car', 'taxi']) {
  for (const index of [0, 9, 29, 54]) crossing(mode, index)
  for (const rate of [1, 6, 24]) {
    const result = obstruction(mode, 9, 99.4, 26.55, rate, false)
    assert(result.shifted)
    assert(obstruction(mode, 9, 97.72, 76.98, rate, true).pushed)
    obstruction(mode, 9, 97.72, 112.42, rate, false)
  }
}
for (const arrival of [true, false]) {
  const z = 85
  const x = lane(z, false, false, arrival)
  for (const rate of [1, 6, 24]) {
    assert(obstruction('bike', 1, x, z, rate, false, arrival).pushed)
    assert(obstruction('bike', 1, x, z, rate, true, arrival).pushed)
  }
}
// The two directions share the rack, but must pass safely on distinct lanes.
{
  const { group, flow } = setup()
  flow.traffic([], null)
  flow.trip('bike', 0, false, 1)
  flow.trip('bike', 1, true, 2)
  let passed = false
  for (let i = 0; i < 800; i++) {
    flow.tick(0.05)
    const [outgoing, incoming] = group.children
    if (!incoming || Math.abs(outgoing.position.z - incoming.position.z) >= 1.2) continue
    assert(
      outgoing.position.x - incoming.position.x > outgoing.job.halfWidth + incoming.job.halfWidth,
      'bikes overlapped',
    )
    passed = true
  }
  assert(passed, 'opposing bikes never met')
  assert.equal(group.children.length, 0)
}
obstruction('bus', 9, 101.8, 33.6, 1, false)
// A rider or walker can step into the path twice. The second encounter
// must not strand the driver midway through the original detour.
{
  const { group, flow } = setup()
  const p = { x: 99.42, z: 26.55 }
  flow.traffic([], p, 1, (dx) => (p.x += dx))
  flow.trip('car', 9, true, 1)
  let moved = false
  for (let i = 0; i < 850; i++) {
    flow.tick(0.1)
    const b = group.children[0]?.job
    if (!b) break
    if (!moved && b.pass) {
      Object.assign(p, { x: 100.5, z: 29.55 })
      moved = true
    }
    assert(!flow.collides(p.x, p.z))
  }
  assert(moved && group.children.length === 0)
}
console.log('Passed vehicle yielding, queue spacing, transfer clocks, collision and detour tests.')

// Optional full-life regression, e.g. node traffic-test.mjs 3 8 341
for (const seed of process.argv.slice(2).map(Number)) {
  const { makeLife } = await import('./life.js')
  const { readFileSync } = await import('node:fs')
  const boxes = JSON.parse(readFileSync(new URL('./boxes.json', import.meta.url)))
  const { group, flow } = setup()
  const life = makeLife(seed)
  life.init(boxes, { ...flow, step: flow.tick })
  flow.traffic(life.actors, null)
  let trips = 0,
    minGap = Infinity,
    longest = 0
  for (let i = 1; i <= 9600; i++) {
    life.update({ hour: (12.76 + (i * 0.3) / 60) % 24, seek: 0, speed: 1 }, 0.3)
    let lead
    for (const v of group.children) {
      const b = v.job
      if (b.lastZ == null) trips++
      b.waitTime = b.lastZ === v.position.z ? b.waitTime + 0.3 : 0
      b.lastZ = v.position.z
      longest = Math.max(longest, b.waitTime)
      if (!b.isBike) {
        if (lead) minGap = Math.min(minGap, lead.lastZ - b.lastZ - lead.halfLength - b.halfLength)
        lead = b
      }
    }
    for (const a of life.actors)
      if (a.visible && a.x > 90 && a.state !== 'pickup')
        assert(!flow.collides(a.x, a.z, 0.24), 'walker ' + a.id + ' overlapping at sample ' + i)
  }
  assert(minGap > 1 && longest < 60 && trips > 100)
  console.log({ seed, trips, minGap, longest })
}
