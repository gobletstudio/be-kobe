import { MathUtils } from 'three'
import { modelFor, rearDoor } from './transport.js'
import { driverPose, passengerPose } from './cabin.js'
import { clearance, vehicleBody } from './traffic.js'
import { insidePoint } from './hotel-plan.js'

// A courtesy van shares the fleet rig (steering, sliding door and rear-seat
// transfer), but takes the two upper ramps and turns around the island. The
// signed distance is zero where it stops under the porte-cochère.
const { PI, min, max, abs, sin, cos, atan2, sqrt } = Math
const { smoothstep, clamp } = MathUtils
const stop = -71.55,
  arc = 6 * PI,
  length = 139 - stop
const elevation = (z) => 0.087 + 8.063 * clamp((17 - z) / 84, 0, 1)
function track(d) {
  const q = clamp(d / 6, 0, PI)
  const z = stop - min(d, 0) + max(0, d - arc) - 6 * sin(q)
  const x = 96 - 6 * cos(q) + (d < 0 ? 3.72 : -4.28) * smoothstep(z, 13, 29)
  return { x, z }
}
function pose(d) {
  const { x, z } = track(d),
    a = track(d - 0.2),
    b = track(d + 0.2)
  const yaw = atan2(b.x - a.x, b.z - a.z)
  const h = elevation(track(d - 1.28).z),
    k = elevation(track(d + 1.28).z)
  return { x, z, yaw, sin: sin(yaw), cos: cos(yaw), y: (h + k) / 2 + 0.011, pitch: atan2(h - k, 2.56) }
}

export function makeShuttle(life, driver) {
  const { vehicles } = life
  const model = { ...modelFor('car', 46), color: 0xece9df }
  const unit = vehicles.makeUnit(model)
  const { root } = unit
  root.name = 'Oriental Hotel • courtesy shuttle'
  vehicles.group.add(root)
  root.visible = false
  const doorZ = rearDoor(model).exit
  const job = { unit, model, mode: 'car', at: 0, out: 0, period: 1, doorZ, kerb: 1.47, ...vehicleBody({ model }) }
  const door = insidePoint(90 - job.kerb, stop - doorZ)
  let d, speed, dwell, boarding, rider, passenger, p, open
  function cancel() {
    for (const a of [driver, passenger, rider])
      if (a) {
        a.cabin = null
        a.visible = false
      }
    passenger = rider = null
    root.visible = false
  }
  function depart(a, early) {
    passenger = a
    d = early ? -36 : -length
    speed = 8
    p = pose(d)
    open = dwell = boarding = 0
    root.visible = true
  }
  function approach(other, next, r) {
    if (!other || abs(other.z - next.z) > 7) return false
    if (other.y != null && (other.y < next.y - 0.15 || other.y > next.y + 3.3)) return false
    const gap = clearance(job, next, other.x, other.z)
    return gap < r && gap < clearance(job, p, other.x, other.z)
  }
  function step(dt, waiting) {
    if (!root.visible) return null
    const player = life.nav?.physicalPlayer
    // Always stop at the kerb, even at the fastest time setting. The
    // passenger animation uses this same clock after a traffic delay.
    if (d === 0) {
      dwell += dt
      if (waiting && !rider && dwell > 3.7 && dwell < 13) rider = waiting
      if (rider) boarding += dt
      const close = rider ? boarding >= 2.15 : dwell > 13
      open = clamp(open + (close ? -1 : 1) * dt * 1.8, 0, 1)
      if (close && !open) d = 0.001
    }
    if (d !== 0) {
      const target = d < 0 ? min(9.7, sqrt(-4.7 * d)) : d < arc ? 3.4 : 9.7
      speed = min(target, speed + 2.25 * dt)
      const h = d + min(speed * dt, d < 0 ? -d : Infinity)
      const next = pose(h)
      const nose = { x: next.x + next.sin * 2.45, z: next.z + next.cos * 2.45 }
      const blocked =
        approach(player, next, 0.72) ||
        (next.z > 11 &&
          (vehicles.collides(nose.x, nose.z, 1.09) ||
            life.actors.some((a) => a.visible && !a.cabin && approach(a, next, 0.73))))
      if (blocked) speed = 0
      else {
        p = next
        d = h
      }
      if (d >= length + arc) {
        cancel()
        return null
      }
    }
    root.position.set(p.x, p.y, p.z)
    root.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    job.braking = speed < 0.1 || (d >= -10 && d <= 0)
    unit.animate(d, open, 0, 0, false, job, d === 0 ? -0.69 : d)
    driver.cabin = driverPose(job)
    driver.floor = driver.cabin.y
    const a = passenger || rider
    if (!a) return null
    job.arrival = !!passenger
    job.transfer = [passenger ? 2.8 : 0]
    job.heights = [a.height]
    a.cabin = passengerPose(job, 0, passenger ? dwell : boarding)
    if (a.cabin) a.floor = a.cabin.y
    if (passenger && !a.cabin) {
      passenger = null
      return a
    }
    return null
  }
  return {
    step,
    depart,
    cancel,
    door,
    get active() {
      return root.visible
    },
    get boarding() {
      return root.visible && d <= 0 && d >= -92 && dwell < 13 && !rider
    },
    blocks(x, z, pos) {
      if (!root.visible || abs(p.z - z) > 5 || pos.y < p.y || pos.y > p.y + 3.3) return false
      const gap = clearance(job, p, x, z)
      return gap < 0.32 && gap < clearance(job, p, pos.x, pos.z)
    },
  }
}
