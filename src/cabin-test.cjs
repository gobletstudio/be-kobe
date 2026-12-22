// Check fleet scheduling and the poses actually attached to a vehicle.
// Use empty groups to avoid a WebGL dependency, including on CI.
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
const T = require('three')
const code = buildSync({
  stdin: { resolveDir: __dirname, contents: "export * from './transport.js';export * from './cabin.js'" },
  bundle: true,
  platform: 'node',
  external: ['three'],
  format: 'cjs',
  write: false,
}).outputFiles[0].text
const mod = { exports: {} }
new Function('module', 'require', code)(mod, require)
const { fleetFlow, modelFor, stops } = mod.exports
const scene = new T.Group()
const fleet = fleetFlow(scene, () => ({ root: new T.Group(), animate() {} }))
let count = 0,
  checks = 0,
  passes = 0,
  peakStep = 0,
  peakKerbError = 0
for (const [mode, n] of [
  ['car', 55],
  ['taxi', 8],
  ['bus', 10],
])
  for (let i = 0; i < n; i++)
    for (const arrival of [true, false]) {
      fleet.reset()
      const ids = mode === 'bus' ? [3, 27, 8, 51] : [12, 24]
      const model = modelFor(mode, i)
      if (mode !== 'bus') {
        // At the driver's lateral position, include both the roof curvature
        // and the 34 mm diameter upper seal in the windscreen opening.
        const driver = mod.exports.driverPose({ model, mode, unit: { root: new T.Group() } })
        const halfWidth = model.hw - (model.van ? 0.109 : model.suv ? 0.125 : model.sport ? 0.204 : 0.17)
        const lintel = model.top - model.frontDrop - 0.05 * (driver.u / halfWidth) ** 2 - 0.017
        assert(lintel > driver.v + 0.818 + 0.02, mode + ' ' + i + ' cap meets windscreen frame')
        assert(driver.v + 0.60 > model.belt + 0.14, 'driver cannot see over the dashboard')
        assert(driver.drop > 0.19, 'driver hip too close to the footwell')
      }
      const heights = mode === 'bus' ? [0.93, 1.08, 0.71, 1] : i % 2 ? [1.08, 0.7] : [0.963, 1.035]
      const times = ids.map((id, j) => fleet.trip(mode, i, arrival, id, heights[j]))
      assert.equal(new Set(times).size, ids.length)
      const prev = ids.map(() => null),
        seenSeated = new Set(),
        seenDoor = new Set()
      let time = 0
      for (let k = 0; k < 690; k++) {
        const next = times[0] - 8 + k / 30
        fleet.tick(next - time)
        time = next
        if (!scene.children.length) break
        assert.equal(scene.children.length, 1)
        const driver = fleet.operator(0)
        assert(driver.driver && driver.wheel.r > 0)
        const places = new Set()
        for (let j = 0; j < ids.length; j++) {
          const id = ids[j],
            p = fleet.cabin(id)
          assert(fleet.reserved(id))
          assert.equal(!!p, arrival ? fleet.remaining(id) > 0 : fleet.remaining(id) <= 0)
          if (!p) continue
          assert.equal(p.index, j)
          assert.equal(p.token, driver.token)
          assert(p.seat >= 0 && p.seat <= 1 && Number.isFinite(p.x + p.y + p.z + p.yaw + p.drop))
          if (p.age < 0.034) {
            const [x, z] = stops[mode]
            peakKerbError = Math.max(peakKerbError, Math.hypot(p.x - x, p.z - z, p.y - 0.902 * heights[j]))
            seenDoor.add(id)
          }
          if (p.age > 6) {
            const key = [p.u, p.w].join(',')
            assert(!places.has(key), 'two visitors in one seat')
            places.add(key)
            assert.equal(p.seat, 1)
            assert(p.v + (0.79 * heights[j] * p.scale) / (model.sy || 1) < (model.top || 2.92))
            seenSeated.add(id)
          }
          if (prev[j]) {
            const q = prev[j]
            peakStep = Math.max(peakStep, Math.hypot(p.u - q.u, p.v - q.v, p.w - q.w))
          }
          prev[j] = p
          checks++
        }
      }
      assert.equal(seenDoor.size, ids.length)
      assert.equal(seenSeated.size, ids.length)
      fleet.tick(100)
      assert.equal(scene.children.length, 0)
      for (const id of ids) assert(!fleet.reserved(id) && !fleet.cabin(id))
      count++
      passes += ids.length
    }
assert(peakKerbError < 0.08)
assert(peakStep < 0.2)
fleet.trip('bus', 0, true, 26, 1)
fleet.tick(4)
assert(fleet.cabin(26))
fleet.reset()
assert(!fleet.cabin(26) && !fleet.operator(0) && !fleet.reserved(26))
console.log({ count, passes, checks, peakKerbError, peakStep })
