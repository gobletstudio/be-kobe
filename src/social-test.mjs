// node social-test.mjs — exercise the real scheduler, speech and dog meshes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group, PerspectiveCamera } from 'three'
import { makeLife } from './life.js'
import { makeDogs } from './dogs.js'
import { makeDialogue } from './dialogue.js'
import { personalities, scenery } from './harbor-lines.js'
import { voices } from './voices.js'
import { activityLabel, chooseSite, harborFocus } from './temperament.js'
import { finale } from './viewing.js'

assert.equal(activityLabel({ pose: 'jog', hand: 'music' }), '跑步中')
assert.equal(activityLabel({ pose: 'walk' }), '散步中')
assert.equal(activityLabel({ pose: 'sit', hand: 'book' }), '读书中')
assert.equal(activityLabel({ pose: 'jog', waitTraffic: true }), '等待过街中')
assert.equal(activityLabel({ pose: 'review' }), '看照片中')

// Only the HUD is stubbed. Keep camera projection and bubble timing active.
let bubble
globalThis.document = {
  createElement: () => ({ dataset: {}, style: { setProperty() {} }, offsetWidth: 160, offsetHeight: 36 }),
  head: { append() {} },
  getElementById: () => ({
    append(el) {
      bubble = el
    },
  }),
}
globalThis.innerWidth = 960
globalThis.innerHeight = 720
const sunset = { seek: 1, hour: 17.75, height: 0.06, azimuth: -0.77 }
function chat(life, eye, seed, seat = null) {
  const camera = new PerspectiveCamera(62, 4 / 3, 0.1, 300)
  camera.position.set(eye.x, 1.5, eye.z)
  const nav = { seat, toast() {} }
  const system = makeDialogue({ life, camera, nav, front: new Group(), seed })
  const tick = (t) => system.update(t, 0.02, sunset)
  tick(0)
  return { ...system, tick, nav }
}

{
  const life = makeLife(1)
  life.init(JSON.parse(readFileSync(new URL('boxes.json', import.meta.url))), {
    rider() {},
    reset() {},
    trip: () => 2,
  })
  life.update(sunset, 0.02)
  const owner = life.actors.find((a) => a.visible && a.pet && a.state === 'move' && a.x < 82)
  assert(owner, 'no walker with a dog')
  owner.personality = 'friendly'
  const group = new Group()
  const render = makeDogs({ group })
  render([owner], life.time)
  const dog = group.children.find((o) => o.isSkinnedMesh)
  const lead = group.children.find((o) => o.name.endsWith('lead'))
  assert(dog && lead)
  const petName = owner.petName, ownerName = owner.displayName
  assert(petName && ownerName)
  const room = chat(life, { x: owner.x, z: owner.z + 3 }, 1)
  assert(voices.dog.answer.includes(room.talk(owner)))
  const { x, z } = owner
  function checkDog() {
    render([owner], life.time)
    assert(owner.dogHead && owner.petName === petName && owner.displayName === ownerName)
    assert(owner.dogPosition === dog.position && dog.parent === group && lead.parent === group)
    assert(dog.visible && lead.visible && lead.geometry.attributes.position.array.every(Number.isFinite))
    assert(Math.hypot(dog.position.x - owner.x, dog.position.z - owner.z) < 1.4)
  }
  life.update(sunset, 0.6)
  room.tick(0.6)
  assert(!bubble.hidden && bubble.dataset.kind === 'reply')
  assert.equal(bubble.dataset.name, ownerName)
  assert.deepEqual([owner.x, owner.z, owner.walk], [x, z, 0])
  checkDog()
  life.update(sunset, owner.conversation.end - life.time + 0.7)
  assert(Math.hypot(owner.x - x, owner.z - z) > 0.05, 'owner did not resume the route')
  checkDog()
  // On the way to a bench and at a pickup the pose changes, the lead stays.
  for (const pose of ['walk', 'wait', 'sit']) {
    owner.pose = pose
    checkDog()
  }
  owner.visible = false
  render([owner], life.time)
  assert(!owner.dogPosition && !owner.dogHead && !dog.parent && !lead.parent)

  const watcher = life.actors.find((a) => a.attention?.scene === 'sunset' && a.pose === 'rail')
  assert(watcher && watcher.glance > 0)
  watcher.personality = 'friendly'
  const view = chat(life, { x: watcher.x, z: watcher.z + 3 }, 1)
  const answer = view.talk(watcher)
  assert(scenery.sunset.answer.includes(answer))
  view.tick(0.1)
  assert.equal(bubble.textContent, answer)
  watcher.hand = 'phone'
  watcher.attention = harborFocus(watcher, sunset, false)
  view.tick(0.2)
  assert(!watcher.attention && bubble.hidden, 'stale sunset reply after attention changed')
}

// Use identical samples for each personality rather than expecting one
// specific visitor or a single hard-coded random draw to greet or ignore us.
function share(personality) {
  const life = makeLife(2)
  const bench = { x: 28, z: 12, bench: true }
  const slot = life.benchSeat(bench, 0.45)
  const actor = {
    ...slot,
    kind: 'guest',
    pose: 'sit',
    state: 'event',
    height: 1,
    visible: true,
    slot,
    seat: 1,
    personality,
    yaw: Math.PI,
    generation: 1,
  }
  actor.attention = harborFocus(actor, sunset, false)
  life.actors.push(actor)
  const seat = life.benchSeat(bench)
  assert(seat.side === -slot.side && life.setPlayerSeat(seat) && life.benchNeighbor(seat) === actor)
  assert(!life.benchSeat(bench, 0.45))
  let greetings = 0,
    replies = 0,
    ignored = 0
  for (let i = 1; i <= 48; i++) {
    const seed = Math.imul(i, 2654435761)
    seat.age = 0
    const room = chat(life, seat, seed, seat)
    seat.age = 1.6
    room.tick(1.6)
    if (!bubble.hidden) {
      assert.equal(bubble.dataset.side, 'right')
      assert(scenery.sunset.greeting.includes(bubble.textContent))
      greetings++
      room.nav.seat = null
      room.tick(1.7)
      assert(bubble.hidden, 'greeting stayed pinned after standing up')
    }
    const direct = chat(life, seat, seed)
    const line = direct.talk(actor)
    if (!line) ignored++
    else if (scenery.sunset.answer.includes(line)) replies++
    else assert(personalities[personality].decline.includes(line))
    assert.equal(direct.talk(actor), '', 'repeated input bypassed cooldown')
  }
  return { greetings, replies, ignored }
}
const friendly = share('friendly'),
  quiet = share('quiet')
assert(quiet.greetings < friendly.greetings && friendly.greetings < 48)
assert(quiet.ignored > 0 && quiet.replies > 0 && quiet.replies < friendly.replies)

const viewer = { state: 'event', pose: 'rail', x: 36, z: 3, yaw: Math.PI }
for (const [hour, height, scene] of [
  [6.2, 0.07, 'sunrise'],
  [13, 0.8, 'daylight'],
  [17.7, 0.06, 'sunset'],
  [18.3, -0.07, 'afterglow'],
  [20, -0.5, 'fireworks'],
  [finale, -0.6, 'finale'],
]) {
  const attention = harborFocus(viewer, { ...sunset, hour, height }, scene === 'fireworks')
  assert.equal(attention?.scene, scene)
  assert(scenery[scene].answer.length && scenery[scene].ambient.length)
  if (scene === 'sunset') assert.match(activityLabel({ ...viewer, attention }), /落日/)
}
assert.equal(harborFocus({ ...viewer, yaw: 0 }, sunset, false), null)
assert.equal(harborFocus({ ...viewer, x: 0 }, sunset, false), null, 'sign blocks low sun')
const night = { hour: 23, height: -0.7, azimuth: -2.81 }
assert.equal(harborFocus(viewer, night, false)?.scene, 'moon')
assert.equal(harborFocus(viewer, { ...night, azimuth: -0.77 }, false)?.scene, 'nightHarbor')
const options = [{ kind: 'sit' }, { kind: 'rail' }]
const prefersSea = (personality, hour) => chooseSite({ personality }, options, () => 0.5, hour).kind === 'rail'
assert(prefersSea('artistic', 12) && !prefersSea('quiet', 12))
assert(!prefersSea('friendly', 12) && prefersSea('friendly', 17.75))
console.log('Social OK: dog and lead, shared seating, replies, attention and seat preferences', {
  friendly,
  quiet,
})
