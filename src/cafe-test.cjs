// node cafe-test.cjs [trials] [seed]
// Seek once, hold local time at 18:00, and continue the activity clock.
// Keep each receipt, chair and return tied to the same visitor and mat.
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const T = require('three')
const boxes = require('./boxes.json')
const game = { exports: {} }
const code = buildSync({
  stdin: {
    contents: "export {makeLife} from './life.js'; export {fleetFlow} from './transport.js'",
    resolveDir: __dirname,
  },
  format: 'cjs',
  platform: 'node',
  bundle: true,
  external: ['three'],
  write: false,
}).outputFiles[0].text
new Function('module', 'require', code)(game, require)
const { makeLife, fleetFlow } = game.exports
const trials = Number(process.argv[2] || 6)
let seed = Number(process.argv[3] || 341) >>> 0
assert(Number.isInteger(trials) && trials > 0, 'Use a positive trial count')
const seconds = 220
const paused = { hour: 18, seek: 1, speed: 1 }
const indoor = (a) => a.x > 42.5 && a.x < 50.2 && a.z > 22.8 && a.z < 26.8
const atMat = (a) => a.state === 'event' && a.slot?.kind === 'mat' && !a.outing
const atCounter = (a) => a.state === 'event' && a.slot?.shop?.cafe && a.order?.item === 'latte' && indoor(a)
const atChair = (a) => a.state === 'event' && a.slot?.inside && a.slot?.chair && indoor(a)

function simulate(seed) {
  const life = makeLife(seed)
  const flow = fleetFlow(new T.Group(), () => ({ root: new T.Group(), animate() {} }))
  life.init(boxes, { ...flow, step: flow.tick })
  const visitors = life.actors.filter((a) => a.kind === 'festival' && a.kimono >= 0)
  const visits = new Map(),
    completed = []
  const record = (a, home) => ({
    id: a.id,
    generation: a.generation,
    mat: home.mat,
    place: home.place,
    x: home.x,
    z: home.z,
  })
  for (let tick = 0; tick <= seconds * 10; tick++) {
    life.update(paused, tick ? 0.1 : 0)
    const t = tick / 10
    const occupied = new Set()
    for (const a of visitors) {
      if (!a.visible) continue
      if (atChair(a) || atCounter(a)) {
        assert(!occupied.has(a.slot), 'Shared café position at ' + JSON.stringify({ seed, t, id: a.id }))
        occupied.add(a.slot)
      }
      let v = visits.get(a)
      if (v && v.generation !== a.generation) {
        visits.delete(a)
        v = null
      }
      if (atMat(a)) {
        if (v?.sat != null && a.seat > 0.95) {
          assert(
            v.mat === a.slot.mat && v.place === a.slot.place && Math.hypot(v.x - a.x, v.z - a.z) < 0.08,
            'Returned to a different seat ' + JSON.stringify({ seed, t, v, mat: a.slot.mat, place: a.slot.place }),
          )
          completed.push({ ...v, back: t })
          visits.delete(a)
        } else if (!v || (v.sat == null && (v.entered != null || v.initial))) {
          visits.set(a, { ...record(a, a.slot), matSeen: t })
        }
        continue
      }
      // A seek may start partway through a visit. Report these separately,
      // without inventing a doorway crossing, order or handoff.
      if (!tick && a.matSeat && (atCounter(a) || atChair(a) || (a.outing && indoor(a)))) {
        const initial = atChair(a) ? 'chair' : atCounter(a) ? 'counter' : 'inside'
        v = { ...record(a, a.matSeat), initial }
        visits.set(a, v)
      }
      if (!v) continue
      if (v.entered == null && a.z >= 22.15 && a.z <= 22.9 && Math.abs(a.x - 46.56) < 0.85) v.entered = t
      if (v.ordered == null && (v.entered != null || v.initial) && atCounter(a)) v.ordered = t
      if (v.ordered != null && atCounter(a) && a.order.stage === 'received') {
        assert(a.goods === 'latte' && a.hand === 'carry', 'No latte after handoff ' + JSON.stringify({ seed, t, v }))
        v.received ??= t
      }
      if ((v.received != null || (v.initial && v.ordered == null)) && atChair(a) && a.seat > 0.95) v.sat ??= t
    }
  }
  const full = completed.filter((v) => !v.initial),
    partial = completed.filter((v) => v.initial)
  const pending = [...visits.values()].filter((v) => v.initial || v.entered != null)
  console.log(
    JSON.stringify({
      seed,
      full: full.length,
      fromSeek: partial.length,
      example: full[0] || partial[0],
      pending: completed.length ? undefined : pending.slice(0, 5),
    }),
  )
  return { seed, full: full.length, completed: completed.length }
}

const results = []
for (let i = 0; i < trials; i++) {
  if (trials > 1) seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  results.push(simulate(seed))
}
assert.deepEqual(
  results.filter((r) => !r.completed).map((r) => r.seed),
  [],
  'No kimono café visit and mat return in 220 seconds',
)
if (trials > 1)
  assert(
    results.some((r) => r.full),
    'Only partial visits at seek observed. No complete round trip.',
  )
