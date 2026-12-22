// node pier-test.mjs
import assert from 'node:assert/strict'
import { hotelPoint } from './hotel-plan.js'
import { footing, isRampView, pierBlocked } from './waterside.js'

for (const x of [86.85, 90, 102]) {
  for (const z of [12, -32, -40, -51, -67]) {
    const y = footing(x, z) + 1.62
    assert(isRampView({ x, y, z }))
    assert(!isRampView({ x, y: y + 10, z }))
    if (z < -17) assert(!isRampView({ x, y: footing(x, z, 2) + 1.62, z }))
  }
}

// Keep the previous eye height just as the navigation controller does.
// A bridge and the pavement beneath share coordinates in plan view.
function follow(points, y = 0) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1]
    const dx = points[i][0] - x,
      dz = points[i][1] - z
    const n = Math.ceil(Math.hypot(dx, dz) / 0.05)
    for (let j = 0; j <= n; j++) {
      const u = x + (dx * j) / n,
        v = z + (dz * j) / n
      const eye = y + 1.62
      assert(!pierBlocked(u, v, 0, eye), 'blocked at ' + [u, v, eye])
      const h = footing(u, v, eye)
      assert(Math.abs(h - y) < 0.09, 'vertical jump at ' + [u, v, eye, h])
      y = h
    }
  }
  return y
}

const lobby = hotelPoint(4, 0)
const ramp = [
  [86.85, 22],
  [86.85, -67],
  [lobby.x, lobby.z],
]
assert.equal(follow(ramp), lobby.y)
assert(follow(ramp.reverse(), lobby.y) < 0.01)
const porch = hotelPoint(3.85, 8.45)
assert.equal(
  follow(
    [
      [lobby.x, lobby.z],
      [porch.x, porch.z],
      [84.3, -79.06],
      [89.585, -79.06],
      [89.585, -85.34],
      [92.24, -85.34],
      [92.24, -87.63],
    ],
    lobby.y,
  ),
  lobby.y,
)
assert(pierBlocked(90.89, -83.5, 0, lobby.y + 1.62))
assert(pierBlocked(92.24, -88.11, 0, lobby.y + 1.62))
// Both lower walkways close flush with the quay turn. Test the full width
// including each jamb, not just the path through the middle of each gate.
for (const [l, r] of [[84.19, 85.8], [104.05, 107.81]]) {
  for (let x = l; x <= r; x += 0.035)
    for (const z of [-2.58, -2.3, -2.02]) assert(pierBlocked(x, z, 0, 1.62), 'open gate at ' + [x, z])
  const mid = (l + r) / 2
  assert(!pierBlocked(mid, -1.86, 0, 1.62))
  assert(pierBlocked(mid, -1.86, 0.09, 1.62), 'front wheel at gate')
}
for (const x of [86.16, 86.85, 90, 102, 103.6]) assert(!pierBlocked(x, -2.3, 0, 3.56), 'ramp blocked by gate')
assert.equal(
  follow([
    [96, 22],
    [96, -73],
  ]),
  1.25,
)
for (const z of [-17.8, -38.7, -55.2]) {
  const ground = footing(84.85, z, 2)
  assert.equal(
    follow(
      [
        [84.85, z],
        [107, z],
      ],
      ground,
    ),
    ground,
  )
}
assert(pierBlocked(86.84, -37, 0, 2.87), 'support must be solid on the lower floor')
assert(!pierBlocked(86.84, -37, 0, 6.89), 'the same column must not block the footbridge')
assert(pierBlocked(85.92, -37, 0, 6.89), 'upper railing')
assert(pierBlocked(96.01, -80, 0, 2.87), 'tunnel divider')
const wall = hotelPoint(1, 0.12)
assert(pierBlocked(wall.x, wall.z, 0, lobby.y + 1.62))
console.log('Pier routes OK — lobby and return, both quay gates, underpasses, guards and supports')
