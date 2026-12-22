// Check the shared seating geometry, including rotated corners and child eye level.
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
const code = buildSync({
  stdin: { contents: `export * from './viewing.js';export {makeLife} from './life.js'`, resolveDir: __dirname },
  platform: 'node',
  bundle: true,
  format: 'cjs',
  external: ['three'],
  write: false,
}).outputFiles[0].text
const mod = { exports: {} }
new Function('module', 'require', code)(mod, require)
const { makeLife, commons, mats, matInfo, footprints, burst } = mod.exports
const boxes = require('./boxes.json')
const overlap = ([x, X, z, Z], [a, A, b, B]) => x < A && X > a && z < B && Z > b
const lights = boxes.filter(([x, X, z, Z]) => z < -1 && Z > -1 && X - x < 0.81).map(([x, X]) => (x + X) / 2)
const concerns = []
for (const [i, rect] of footprints.entries()) {
  const [x, X, z, Z] = rect
  if (matInfo(i).west && !commons.some(([a, A, b, B]) => x > a + 0.2 && X < A - 0.2 && z > b + 0.2 && Z < B - 0.2))
    concerns.push([i, 'edge', rect])
  if (!matInfo(i).west && Z >= 7.72) concerns.push([i, 'jog', Z])
  for (const other of boxes) if (overlap(rect, other)) concerns.push([i, 'post', other])
  for (let j = 0; j < i; j++) if (overlap(rect, footprints[j])) concerns.push([i, 'mat', j])
}
const life = makeLife(341)
life.init(boxes, {
  rider() {},
  reset() {},
  trip() {
    return 2
  },
})
life.update({ hour: 20.5, seek: 1 }, 0.05)
const crowd = life.actors.filter((a) => a.kind === 'festival' && a.visible)
const seats = crowd.filter((a) => a.pose === 'mat')
const marker = ([x, z], X, Z) => x + ((-1 - z) * (X - x)) / (Z - z)
let minClear = 1000,
  worst,
  blocks = 0
for (const a of seats) {
  const { x, z, slot } = a
  const along = marker([x, z], ...burst)
  const pole = Math.min(...lights.map((v) => Math.abs(v - along)))
  minClear = Math.min(minClear, pole)
  if (pole < 0.18) concerns.push([slot.mat, 'light', slot.place, along])
  const faces = Math.atan2(Math.sin(a.yaw - slot.look), Math.cos(a.yaw - slot.look))
  assert(Math.abs(faces) < 0.36)
  // A conservative envelope for the shortest guest and a low shell.
  const targets = [-54, -32, -8, 0, 26, 42, 57]
  let clear = 0
  for (const u of targets) {
    const X = burst[0] + 0.96 * u,
      Z = burst[1] - 0.265 * u
    const p = marker([x, z], X, Z)
    if (lights.some((v) => Math.abs(v - p) < 0.12)) continue
    if (p > -7.25 && p < 7.25) continue
    const hidden = crowd.some((b) => {
      if (b === a || b.z >= z) return false
      const t = (b.z - z) / (Z - z),
        top = b.pose === 'mat' ? 1.08 : b.pose === 'benchView' ? 1.4 : 1.81
      return 0.59 + (26 - 0.59) * t < top && Math.abs(x + t * (X - x) - b.x) < 0.2
    })
    if (!hidden) clear++
  }
  if (!worst || clear < worst.clear) worst = { mat: slot.mat, place: slot.place, clear }
  if (clear < 4) blocks++
  if (!clear) concerns.push([slot.mat, 'crowd', slot.place])
}
console.log({
  mats: mats.length,
  seats: seats.length,
  groups: commons.length,
  lights,
  minClear,
  worst,
  blocks,
  concerns,
})
assert.equal(seats.length, 106)
assert.equal(blocks, 0)
assert.deepEqual(concerns, [])
