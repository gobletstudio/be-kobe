// node dispersal-test.cjs [additional seeds...]
// Keep real visitor scheduling, routing and traffic. Only omit vehicle meshes.
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const T = require('three')
const mod = { exports: {} }
const source = buildSync({
  stdin: {
    contents: "export {makeLife} from './life.js'; export {fleetFlow} from './transport.js'",
    resolveDir: __dirname,
  },
  platform: 'node',
  format: 'cjs',
  external: ['three'],
  bundle: true,
  write: false,
}).outputFiles[0].text
new Function('module', 'require', source)(mod, require)

function trial(seed) {
  const life = mod.exports.makeLife(seed)
  const fleet = mod.exports.fleetFlow(new T.Group(), () => ({ root: new T.Group(), animate() {} }))
  life.init(require('./boxes.json'), { ...fleet, step: fleet.tick })
  const count = () => life.party.reduce((n, m) => n + m.attendees, 0)
  const samples = {}
  const check = (condition, reason) => assert(condition, JSON.stringify({ seed, reason, samples }))
  const spans = new Map()
  const onFoot = new Map()
  const entered = new Set(), departed = new Set(), paths = new Set()
  function checkWalkers() {
    for (const a of life.actors) {
      if (a.kind !== 'festival' || a.arrival !== 'walk') continue
      const last = onFoot.get(a.id)
      if (a.visible) {
        if (!last) {
          check(a.z > 161, 'walking guest appeared in park ' + a.id)
          entered.add(a.id)
        }
        if (a.z > 89 && a.z < 128)
          check(a.x < 20 || a.x > 80, 'walk through museum ' + a.id)
        if (a.z > 141 && a.z < 160.5)
          check(Math.abs(a.x - a.street.gap) < 1, 'walk through city facade ' + a.id)
        if (a.state === 'leave' && a.z > 115) paths.add(a.street.path)
        onFoot.set(a.id, { x: a.x, z: a.z })
      } else if (last) {
        check(last.z > 161 && Math.abs(last.x - a.street.gap) > 3, 'vanished in walkway ' + a.id)
        onFoot.delete(a.id)
        departed.add(a.id)
      }
    }
  }
  let initial = 0,
    firstPacking = 0,
    maxSpan = 0
  // Default speed advances the game clock one minute per simulation second.
  // Start before the first arrivals so no evening crowd is inserted by a seek.
  const finale = 21 * 60 + 12
  for (let tick = (16 * 60 + 29) * 4; tick <= 23 * 60 * 4; tick++) {
    const minute = tick / 4
    life.update({ hour: minute / 60, seek: 0, speed: 1 }, 0.25)
    checkWalkers()
    if (minute < finale - 1) continue
    if (minute === finale - 1) {
      initial = count()
      check(life.show && initial > 0, 'missing audience before finale')
      for (const m of life.party) spans.set(m.i, { previous: m.attendees })
    }
    if (minute >= finale && minute < finale + 1) {
      check(!life.show, 'show still running at 21:12')
      const packing = life.actors.filter((a) => a.visible && a.matSeat && a.hand === 'unpack')
      firstPacking = Math.max(firstPacking, new Set(packing.map((a) => a.matSeat.mat)).size)
    }
    // An outing temporarily changes members. Only an actual departure
    // decrements attendees, so it is the correct signal for standing up.
    for (const m of life.party) {
      const span = spans.get(m.i)
      check(m.attendees >= 0 && m.attendees <= span.previous, 'invalid attendance on mat ' + m.i)
      if (m.attendees === span.previous) continue
      span.first ??= life.time
      span.previous = m.attendees
      maxSpan = Math.max(maxSpan, life.time - span.first)
      check(life.time - span.first <= 5 + 1e-6, 'departures more than five seconds apart on mat ' + m.i)
    }
    if (minute >= 21 * 60 && minute < 22 * 60 && [11, 12, 18, 24, 32, 45].includes(minute - 21 * 60)) {
      samples['21:' + String(minute - 21 * 60)] = count()
    }
  }
  check(firstPacking > 0, 'no group packing at 21:12')
  check(samples['21:18'] > 0 && samples['21:18'] < initial, 'no gradual departure by 21:18')
  check(samples['21:32'] > 0 && samples['21:32'] < initial / 2, 'expected a minority still seated at 21:32')
  check(samples['21:45'] === 0, 'visitors still on mats at 21:45')
  // The blanket takes 7/4 simulation seconds to fold after its last guest.
  check(
    life.party.every(
      (m) => !m.attendees && !m.members.length && (!Number.isFinite(m.since) || life.time >= m.until + 7 / 4),
    ),
    'mat still present at 23:00',
  )
  for (let tick = 1; tick <= 480; tick++) {
    life.update({ hour: (23 + tick / 240) % 24, seek: 0, speed: 1 }, 0.25)
    checkWalkers()
  }
  check(entered.size > 100 && paths.size >= 3, 'missing pedestrian routes')
  assert.deepEqual(departed, entered, 'pedestrians stranded after fireworks')
  samples.walkers = departed.size
  life.update({ hour: 21 + 24 / 60, seek: 1, speed: 1 }, 0.05)
  samples.seek2124 = count()
  check(samples.seek2124 > 0 && samples.seek2124 < initial, 'seek to 21:24 missed dispersal')
  console.log({ seed, firstPacking, maxSpan: +maxSpan.toFixed(2), samples })
}
for (const seed of new Set([341, 2277018077, 98771, ...process.argv.slice(2).map(Number)])) trial(seed)
