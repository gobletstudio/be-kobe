// node camp-test.cjs — CPU verification of the same arm and instance
// matrices sent to WebGL. No browser or wall-clock waiting needed.
const assert = require('node:assert/strict')
const T = require('three')
const { buildSync } = require('esbuild')
const code = buildSync({
  stdin: {
    resolveDir: __dirname,
    contents: "export {makeLife,matInfo} from './life.js';export {makeResidents} from './residents.js'",
  },
  platform: 'node',
  bundle: true,
  format: 'cjs',
  external: ['three'],
  write: false,
}).outputFiles[0].text
const doc = {
  createElement() {
    const canvas = { getContext: () => ctx }
    const gradient = () => ({ addColorStop() {} })
    const ctx = new Proxy(
      {
        canvas,
        measureText: (s) => ({ width: s.length * 10 }),
        getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }),
        createLinearGradient: gradient,
        createRadialGradient: gradient,
      },
      { get: (t, k) => t[k] ?? (() => {}) },
    )
    return canvas
  },
}
const mod = { exports: {} }
new Function('module', 'require', 'document', 'Path2D', code)(mod, require, doc, class {})
const { makeLife, matInfo, makeResidents } = mod.exports
const life = makeLife(341)
life.init(require('./boxes.json'), { rider() {}, reset() {}, trip: () => 2 })
let seek = 0
const jump = (hour) => life.update({ hour, seek: ++seek }, 0.01)
// Booking one place must leave the adjacent place free even across time jumps.
const shared = { bench: true, x: 27.6, z: 12.44, yaw: Math.PI }
jump(12)
const right = life.benchSeat(shared, 0.48)
assert.equal(right.side, 1)
assert.equal(life.benchSeat(shared, -0.46), null)
assert(life.canSit(shared))
assert(life.setPlayerSeat(right))
const owner = life.benchNeighbor(right)
assert(owner?.pet && owner.slot.side === -1)
assert(Math.abs(owner.x - right.x) > 0.8)
owner.state = 'move'
owner.seat = 0
assert.equal(life.benchNeighbor(right), null, 'approaching visitors should not greet the player yet')
assert.equal(life.benchSeat(shared, -0.46), null, 'approaching visitor lost their reservation')
owner.rise = owner.slot
owner.slot = null
assert.equal(life.benchSeat(shared, -0.46), null, 'standing visitor lost their reservation too early')
owner.rise = null
assert(life.benchSeat(shared, -0.46))
assert(life.canSit(right))
assert(life.setPlayerSeat(null))
const quay = { bench: true, quay: true, x: 155.42, z: 32.07, yaw: Math.PI }
assert(life.benchSeat(quay, 0.6).x <= 155.5)
assert(life.benchSeat(quay, 0.6).x - life.benchSeat(quay, -0.6).x > 0.6)
// A daytime visitor or firework watcher may occupy only the adjacent place.
const front = { bench: true, x: 20.5, z: 12.44, yaw: Math.PI }
for (const side of [-1, 1]) {
  jump(16.6)
  const seat = life.benchSeat(front, side * 0.5)
  assert.equal(seat.side, side)
  assert(life.setPlayerSeat(seat))
  for (const h of [13, 20.5, 12]) {
    jump(h)
    assert(life.canSit(seat))
    assert.equal(life.benchNeighbor(seat)?.slot.side, -side)
    assert.equal(life.benchSeat(front, -side * 0.5), null)
  }
  assert(life.setPlayerSeat(null))
  jump(12)
  assert(!life.canSit(front) && !life.setPlayerSeat(front))
}
// Single café chairs and rail spots remain exclusive.
jump(3)
for (const seat of [
  { chair: true, x: 41.216, z: 20.711 },
  { rail: true, x: -12.5, z: -1.795 },
]) {
  if (seat.rail) jump(20.5)
  assert(life.setPlayerSeat(seat))
  for (const h of [13, 20.5, 12]) {
    jump(h)
    assert(life.canSit(seat), 'visitor occupied reserved player seat')
  }
  assert(life.setPlayerSeat(null))
  jump(12)
  assert(!life.canSit(seat) && !life.setPlayerSeat(seat), 'cannot occupy an NPC seat')
  jump(3)
}
jump(20.5)
assert.equal(life.party.length, 40)
for (const m of life.party) {
  assert(!m.host.child && m.host.matSeat.first)
  assert.equal(m.members.length, matInfo(m.i).count)
}
const parties = [1, 2, 3, 4].map((n) => life.party.find((m) => m.members.length === n))
const scene = { time: 0, seed: life.seed, actors: parties.map((m) => m.host), party: [] }
const people = makeResidents(scene, () => 0)
const meshes = people.group.children.filter((o) => o.name.startsWith('Picnic · '))
const count = (text) => meshes.filter((o) => o.name.startsWith('Picnic · ' + text)).reduce((n, o) => n + o.count, 0)
const position = (mesh, i) => {
  const m = new T.Matrix4()
  mesh.getMatrixAt(i, m)
  return new T.Vector3().setFromMatrixPosition(m)
}
for (const m of parties) {
  const a = m.host
  scene.party = []
  scene.party[m.i] = m
  m.since = 0
  a.yaw = a.slot.yaw
  a.hand = 'unpack'
  a.state = 'event'
  const render = (progress, reverse = false) => {
    scene.time = (reverse ? 2 - progress : progress) * m.openTime
    m.packing = reverse ? 1 - progress : 0
    a.seat = Math.min(1, progress / 0.092)
    people.update(0, 0.016, 0.4)
    assert(count('kit-round') > 0)
    assert.equal(count('blanket'), +(progress > 0.211))
    return count('shadow')
  }
  const counts = []
  const bag = people.group.getObjectByName('Picnic · kit-round')
  for (let j = 0; j <= 200; j++) {
    const n = render(j / 200)
    if (j) assert(n >= counts.at(-1), 'items vanished while unpacking')
    counts.push(n)
    if (j < 200) {
      assert(a.campWork)
      const { side, hand } = a.campWork
      const body = a.speechHead.parent
      const shoulder = body.children.find((o) => o.position.y === 0.436 && o.position.x * side > 0)
      const wrist = shoulder.children[0].children[0]
      const palm = new T.Vector3(0, -0.078, 0.035).applyMatrix4(wrist.matrixWorld)
      const reach = palm.distanceTo(hand)
      // On the handle, the palm wraps around its centre. The arms
      // separate as both hands steady opposite sides of wider parcels.
      assert(
        reach < (j <= 15 ? 0.01 : 0.11),
        'detached hand ' + JSON.stringify({ index: m.i, progress: j / 200, reach }),
      )
    }
  }
  const settled = position(bag, 0)
  assert(counts.at(-1) > m.members.length, 'no items placed')
  const x = a.x
  a.x += 4
  render(1)
  assert(settled.distanceTo(position(bag, 0)) < 0.001, 'visiting café moved the bag')
  a.x = x
  for (let j = 200; j >= 0; j--) {
    const n = render(j / 200, true)
    assert.equal(n, counts[j], 'pack and unpack differ')
  }
  a.x += 4
  render(0, true)
  assert(position(bag, 0).distanceTo(settled) > 3, 'departing guest left bag behind')
  a.visible = false
  people.update(0, 0.016, 0.4)
  assert.equal(count('kit-round'), 0)
  console.log({ size: m.members.length, pieces: counts.at(-1) - m.members.length })
}
