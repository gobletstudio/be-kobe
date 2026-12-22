import { MathUtils } from 'three'
import { bearing } from './promenade.js'

const { smootherstep, lerp } = MathUtils
const level = 4.78
const landings = [
  { x: 113.8, z: 95, dx: 1, dz: 0 },
  { x: 149.5, z: 59, dx: 0, dz: 1 },
]

// Two overlapping lanes form the T junction. Only the upper floor ignores
// the support piers. Its end stops sit just short of the lift and hall doors.
export const onSkywalk = (p) => p.y > level && p.x > 110 && p.z > 55
export function onBridge(x, z, margin = 0) {
  return (
    (Math.abs(z - 95) < 1.34 - margin && x > 115.86 + margin && x < 156.78 - margin) ||
    (Math.abs(x - 149.5) < 1.34 - margin && z > 61.06 + margin && z <= 95)
  )
}

// Sweep the camera against the underside too. The ground itself is open to
// walkers except for the individual columns, which have ordinary footprints.
export function underRoof(x, y, z) {
  if (x < 110 || y < 2.38) return false
  if (x > 126.75 && x < 130.25 && z > 77.4 && z < 82.6 && y > 2.48 && y < 3.35) return true
  if (x > 156.36 && x < 167.85 && z > 84.91 && z < 88.2 && y > 2.99 && y < 3.9) return true
  if (landings.some(({ x: a, z: b }) => Math.abs(a - x) < 2.52 && Math.abs(b - z) < 2.52 && y < 3)) return true
  return (
    y > 3.72 &&
    y < 5.98 &&
    ((x > 115 && x < 158 && Math.abs(z - 95) < 1.93) || (z > 60.4 && z < 95 && Math.abs(x - 149.5) < 1.93))
  )
}

// Both lifts are through cars. The public entrance downstairs and the
// exit onto the gallery upstairs are on opposite sides of the same shaft.
export function makeSkywalk(cars, sound) {
  const heights = [0, 0]
  let ride = null
  function nearby(pos) {
    if (ride || pos.x < 109 || pos.z < 54) return null
    const up = !onSkywalk(pos)
    for (const l of landings) {
      const x = pos.x - l.x,
        z = pos.z - l.z
      const distance = (up ? -1 : 1) * (l.dx * x + l.dz * z)
      if (distance > 1.85 && distance < 4.85 && Math.abs(l.dz * x - l.dx * z) < 1.52) {
        const side = up ? -1.7 : 1.7
        return {
          lift: l,
          label: up ? '乘直梯去观景连廊' : '乘直梯回广场',
          anchor: { x: l.x + side * l.dx, y: (up ? 0 : level) + 1.35, z: l.z + side * l.dz },
        }
      }
    }
    return null
  }
  function start(pos, yaw, pitch) {
    const l = nearby(pos)?.lift
    if (!l) return
    const i = landings.indexOf(l),
      direction = onSkywalk(pos) ? -1 : 1
    const from = direction === 1 ? 0 : level
    const dx = l.dx * direction,
      dz = l.dz * direction
    const turn = bearing + Math.atan2(-dx, -dz) - yaw
    ride = {
      i,
      l,
      from,
      dx,
      dz,
      yaw,
      pitch,
      origin: pos.clone(),
      turn: Math.atan2(Math.sin(turn), Math.cos(turn)),
      wait: heights[i] === from ? 0 : 2.45,
      elapsed: 0,
    }
  }
  function reset() {
    if (ride) cars[ride.i].set(heights[ride.i], 0, 0)
    ride = null
  }
  function update(pos, dt, tilt) {
    const r = ride
    const { i, l, dx, dz, from, origin } = r
    const a = (r.elapsed += dt),
      t = a - r.wait
    const k = (start, end) => smootherstep(t, start, end)
    const align = smootherstep(a, 0, 0.58)
    const doorIn = k(0, 0.65) - k(1.96, 2.6)
    const doorOut = k(5.25, 5.9) - k(7.26, 7.9)
    const lift = k(2.68, 5.18)
    const y = r.wait && t < 0 ? lerp(heights[i], from, smootherstep(a, 0, r.wait)) : lerp(from, level - from, lift)
    cars[i].set(y, from ? doorOut : doorIn, from ? doorIn : doorOut)
    const along = -2.94 * (1 - k(0.61, 1.92)) + 3.16 * k(5.87, 7.22)
    // An empty car can approach from the opposite floor while the rider waits.
    pos.set(lerp(origin.x, l.x + dx * along, align), (t < 0 ? from : y) + 1.62, lerp(origin.z, l.z + dz * along, align))
    if (t >= 5.12 && t - dt < 5.12) sound.ding()
    if (t >= 7.9) {
      heights[i] = level - from
      reset()
    }
    // Look through the side window during the ride, forward again before
    // leaving. Align the centre ray for the game's off-axis projection.
    const glance = (k(2.12, 3.39) - k(4.06, 5.29)) * (i === 0 ? (from ? -1.32 : 1.19) : 1.32)
    return [r.yaw + r.turn * align + glance, lerp(r.pitch, -tilt - 0.062, align)]
  }
  return {
    nearby,
    start,
    update,
    reset,
    get moving() {
      return !!ride
    },
  }
}

export const skywalkFloor = level + 0.008
