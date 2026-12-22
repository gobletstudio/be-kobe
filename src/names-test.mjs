import assert from 'node:assert/strict'
import { Group, Object3D, PerspectiveCamera, Ray, Vector3 } from 'three'
import { family, female, male } from './names-data.js'
import { makeLife } from './life.js'
import { makeHeadlines } from './headlines.js'
import { makeDialogue } from './dialogue.js'
import { gulls } from './bay.js'

function park(seed) {
  const world = makeLife(seed)
  for (let i = 0; i < 6; i++) world.registerDriver({ female: i % 3 === 1, kind: 'driver' })
  return world
}
const life = park(347)
const people = (s) => s.actors.concat(s.drivers)
const names = (s) => people(s).map((a) => a.displayName)
assert.deepEqual(names(life), names(park(347)))
assert.notDeepEqual(names(life), names(park(346)))
assert.equal(new Set(names(life)).size, 239)
for (const a of people(life)) {
  const [last, first] = a.displayName.split(' ')
  assert(family.includes(last) && (a.female ? female : male).includes(first))
}

const tags = []
const mount = {
  append(node) {
    tags.push(node)
  },
}
globalThis.document = {
  createElement: () => ({
    dataset: {},
    style: { setProperty() {} },
    classList: { toggle() {} },
    offsetWidth: 120,
    offsetHeight: 28,
  }),
  getElementById: () => mount,
  head: { append() {} },
  body: mount,
  querySelector: () => ({ getBoundingClientRect: () => ({ bottom: 68 }) }),
}
globalThis.innerWidth = 1280
globalThis.innerHeight = 800
const camera = new PerspectiveCamera(60, 1.6, 0.05, 200)
const front = new Group()
camera.position.set(0, 1.56, 4)
const birds = gulls(new Group(), life)
birds(1, true)
assert.equal(new Set(life.birds.map((b) => b.displayName)).size, 14)
const dialogue = makeDialogue({ life, camera, front, obstacles: [[-1, 1, -3, -1]] })
dialogue.update(0, 0, { hour: 14, seek: 1 })
const controller = makeHeadlines(life, camera, front, dialogue)
const label = tags.find((t) => t.className === 'head-label')
const ray = new Ray(camera.position, new Vector3(0, 0, -1))
const [a, b] = life.actors
for (const [i, p] of [a, b, life.drivers[0]].entries()) {
  p.speechHead = new Object3D()
  p.speechHead.matrixWorld.makeTranslation(0, 1.56, i)
  p.height = 1
  p.visible = i !== 2
}
life.drivers[0].cabin = { mode: 'bus' }
assert.equal(controller.aim(ray).a, life.drivers[0])
assert.equal(label.textContent, life.drivers[0].displayName)
life.drivers[0].cabin = null
assert.equal(controller.aim(ray).a, b)
b.visible = false
a.bike = {}
assert.equal(controller.aim(ray).a, a)
assert.equal(label.textContent, a.displayName)
a.bike = null
a.speechHead.matrixWorld.makeTranslation(0, 1.56, -4)
assert(!controller.aim(ray) && label.hidden, 'name behind solid wall')
a.dogHead = new Vector3(0, 0.4, 2)
a.dogSize = 0.44
a.petName = 'モモ'
ray.direction.subVectors(a.dogHead, ray.origin).normalize()
assert(controller.aim(ray).pet && label.textContent === 'モモ')
a.dogHead = null
assert(!controller.aim(ray) && label.hidden)
birds(1, false)
const gull = life.birds[0]
const at = gull.head.getWorldPosition(new Vector3())
camera.position.copy(at).add(new Vector3(0, 0, 5))
camera.updateMatrixWorld()
ray.direction.set(0, 0, -1)
const view = makeHeadlines(life, camera, front, { canSee: () => true })
assert.equal(view.aim(ray).a, gull)
birds(1, true)
assert(!view.aim(ray))

camera.position.set(0, 1.56, 4)
camera.updateMatrixWorld()
a.speechHead.matrixWorld.makeTranslation(-1, 1.56, 0)
b.speechHead.matrixWorld.makeTranslation(1, 1.56, 0)
b.visible = true
const games = {
  active: true,
  lines: [b, a].map((actor) => ({ a: actor, generation: actor.generation, text: '回见！', time: 0 })),
}
controller.update(games)
const speech = tags.filter((t) => t.className?.includes('game-words'))
assert.deepEqual(
  speech.map((t) => t.dataset.name),
  [a.displayName, b.displayName],
)
a.generation = 2
controller.update(games)
assert.equal(speech[0].dataset.name, b.displayName)
assert(speech[1].hidden)
games.lines[0].time = -5
controller.update(games)
assert(speech.every((t) => t.hidden))
console.log('Names, live head tracking, nearest target, walls, birds, pets and simultaneous farewells passed')

const { readFileSync } = await import('node:fs')
const boxes = JSON.parse(readFileSync(new URL('./boxes.json', import.meta.url), 'utf8'))
let families = 0
for (const seed of [0, 341, 347, 489, 643, 862, 988, 9235]) {
  const visitors = park(seed)
  visitors.init(boxes, { rider() {}, reset() {}, trip: () => 2 })
  for (const [seek, hour] of [20.13, 12.5, 20.52].entries()) {
    visitors.update({ hour, seek: seek + 1 }, 0.01)
    const all = names(visitors)
    assert.equal(new Set(all).size, all.length)
    const groups = new Map()
    for (const a of visitors.actors.filter((a) => a.pose === 'mat' && a.visible)) {
      if (!groups.has(a.slot.mat)) groups.set(a.slot.mat, [])
      groups.get(a.slot.mat).push(a)
    }
    for (const group of groups.values()) {
      if (!group.some((a) => a.child)) continue
      const { household } = group.find((a) => a.child)
      assert(household)
      assert(group.every((a) => a.household === household && a.displayName.startsWith(household.surname + ' ')))
      assert(household.parents.length >= 1 && household.parents.length <= 2)
      for (const id of household.parents)
        assert(!visitors.actors[id].child && visitors.actors[id].household === household)
      families++
    }
  }
}
assert(families > 0)
console.log(families + ' festival families share surnames, with distinct full names and explicit parent roles')
