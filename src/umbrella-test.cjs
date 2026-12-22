// A paused sky keeps the crowd moving. Run with node umbrella-test.cjs [seed].
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const T = require('three')
const mod = { exports: {} }
const source = buildSync({
  stdin: {
    contents: "export {makeLife} from './life.js'; export {fleetFlow} from './transport.js'; export {parasolKinds} from './parasol-styles.js'",
    resolveDir: __dirname,
  },
  platform: 'node',
  format: 'cjs',
  external: ['three'],
  bundle: true,
  write: false,
}).outputFiles[0].text
new Function('module', 'require', source)(mod, require)
const seed = Number(process.argv[2] ?? 341) >>> 0
const life = mod.exports.makeLife(seed)
const kinds = new Set(mod.exports.parasolKinds)
assert.equal(kinds.size, 8)
const shown = new Set()
const fleet = mod.exports.fleetFlow(new T.Group(), () => ({ root: new T.Group(), animate() {} }))
life.init(require('./boxes.json'), { ...fleet, step: fleet.tick })
let seek = 0,
  checked = 0,
  closed = 0
const step = 0.25
function sample(hour) {
  life.update({ hour, seek, speed: 1 }, step)
  checked++
  const umbrellas = life.actors.filter((a) => a.visible && [a.pose, a.hand, a.slot?.kind].includes('umbrella'))
  for (const a of umbrellas) if (a.hand === 'umbrella') {
    assert(kinds.has(a.umbrellaKind))
    shown.add(a.umbrellaKind)
  }
  if (hour < 9 || hour >= 16.5) {
    closed++
    assert.deepEqual(
      umbrellas.map((a) => [a.id, a.pose, a.hand, a.slot?.kind]),
      [],
      JSON.stringify({ seed, hour, time: life.time }),
    )
  }
  return umbrellas.some((a) => a.hand === 'umbrella')
}
function jump(hour) {
  seek++
  return sample(hour)
}
assert(jump(12.76), 'No sunshade at midday')
for (let i = 0; i < 6; i++) jump(11 + i / 4)
assert.deepEqual(shown, kinds, 'All eight styles should be assigned across daytime visits')
for (const hour of [20.5, 23, 0, 5.8, 8 + 59 / 60, 16.5]) {
  jump(hour)
  for (let i = 0; i < 90 / step; i++) sample(hour)
}
assert(jump(9), 'Morning boundary should allow sunshades')
assert(jump(16 + 29 / 60), 'Expected an open sunshade before closing')
// One simulation second per game minute. Include precisely 16:30 and midnight.
for (let tick = 1; tick <= (24 * 60 + 9 * 60 + 1 - (16 * 60 + 29)) / step; tick++) {
  sample(((16 * 60 + 29 + tick * step) % 1440) / 60)
}
console.log({ seed, checked, closed, day: life.snapshot().day })
