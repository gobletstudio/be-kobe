// node night-test.cjs [seed...]  Real parking, transit, and guest routing, no vehicle meshes.
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const T = require('three')
const mod = { exports: {} }
const source = buildSync({
  stdin: {
    contents:
      "export {makeLife} from './life.js'; export {fleetFlow} from './transport.js'; export {makeParking} from './parking.js'",
    resolveDir: __dirname,
  },
  platform: 'node',
  format: 'cjs',
  external: ['three'],
  bundle: true,
  write: false,
}).outputFiles[0].text
new Function('module', 'require', source)(mod, require)
function create(seed) {
  const life = mod.exports.makeLife(seed)
  const g = new T.Group()
  const make = (model) => ({ root: Object.assign(new T.Group(), { model }), animate() {} })
  const parking = mod.exports.makeParking(g, make, seed)
  const fleet = mod.exports.fleetFlow(g, make, parking.collides)
  life.init(require('./boxes.json'), {
    ...fleet,
    parking,
    reset() {
      parking.reset()
      fleet.reset()
    },
    step(dt) {
      parking.tick(dt)
      fleet.tick(dt)
    },
    reserved: (id) => parking.owns(id) || fleet.reserved(id),
    cabin: (id) => parking.cabin(id) || fleet.cabin(id),
  })
  parking.traffic(life.actors, null)
  return life
}

function trial(seed) {
  const life = create(seed)
  function census() {
    const { visitors, cityBound, kimono } = life.snapshot()
    assert(kimono <= visitors, 'kimono count exceeds visitors')
    const visible = life.actors.filter((a) => a.visible && a.kind !== 'staff')
    const outbound = visible.filter((a) => a.state === 'leave' && a.arrival === 'walk' && a.z >= 85.6)
    assert.equal(visible.length, visitors + cityBound)
    assert(cityBound <= outbound.length)
    return visitors
  }
  const samples = {}
  for (let tick = (16 * 60 + 29) * 4; tick <= 32 * 240; tick++) {
    const hour = (tick / 240) % 24
    life.update({ hour, speed: 1, seek: 0 }, 0.25)
    if (tick % 240) continue
    const count = (samples[hour] = census())
    if (hour === 20) assert(life.show && life.snapshot().watching >= 130)
    if (hour === 23) assert(count <= 18, 'crowd at 23:00 ' + count)
    if (hour < 5) assert(count <= 7, 'overnight crowd ' + count)
    if (hour === 8) assert(count >= 28, 'morning arrivals missing')
  }
  for (const [hour, expected] of [
    [23, 8],
    [0, 3],
    [2, 2],
    [4, 3],
    [5, 3],
    [6, 13],
    [23.5, 6],
  ]) {
    life.update({ hour, speed: 1, seek: hour + 1 }, 0.06)
    assert.equal(census(), expected, 'jump to ' + hour)
  }
  console.log(seed, samples)
}
for (const seed of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [341, 98771, 2277018077]) trial(seed)
