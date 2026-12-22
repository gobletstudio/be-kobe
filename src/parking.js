import { modelFor } from './transport.js'
import { ownerPose, carLayout } from './cabin.js'
import { vehicleBody, clearance } from './traffic.js'

// Private cars use the westbound lane from the city, separate from the
// hotel shuttles and taxis. Distances on the turn are rear-axle distances.
const { PI, sin, cos, min, max, abs } = Math
const half = PI / 2
const laneX = 93.72,
  bayX = 88.55,
  radius = 3.5
const ease = (a, b, t) => {
  const u = min(1, max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const layout = [46, 2, 34, 16, 52, 37, 6, 43, 18, 11, 30, 50]
const countFor = (h) => (h >= 23.5 || h < 6 ? 2 : h < 8 ? 5 : h >= 17 && h < 22 ? 10 : 8)
const transferTime = 2.7
function pose(x, z, yaw) {
  return { x, z, yaw, sin: sin(yaw), cos: cos(yaw) }
}
function at(job, distance) {
  const { axle } = job.model
  const straight = laneX - radius + axle - bayX
  if (distance <= straight) return pose(bayX + distance, job.bay, half)
  const turn = min(half, (distance - straight) / radius)
  return pose(
    laneX - radius + radius * sin(turn) + axle * cos(turn),
    job.bay - radius + radius * cos(turn) - axle * sin(turn),
    half + turn,
  )
}
function roadZ(job) {
  return job.bay - radius - job.model.axle
}
function road(x, z) {
  return pose(x + 0.345 * ease(-29, -70, z), z, PI)
}
export function makeParking(group, createUnit, seed = 0) {
  const cars = new Map(),
    pool = new Map()
  let time = 0,
    serial = 0,
    next = 0,
    visitors = [],
    player,
    shove,
    scale = 1,
    personal = 0.31
  // Only one vehicle at a time manoeuvres between the parking bays. Unlock
  // the aisle once a departing car has completely cleared the crossing.
  let active = null
  function traffic(actors, p, speed = 1, nudge, riding = false) {
    visitors = actors
    player = p
    scale = max(1, speed)
    shove = nudge
    personal = riding ? 0.65 : 0.31
  }
  function change(job, state) {
    job.state = state
    job.age = 0
  }
  function move(job, p) {
    job.pose = p
    const { root } = job.unit
    const y = 0.073 + 1.177 * min(1, max(0, (-2.3 - p.z) / 36)) + 0.026 * ease(-43.6, -45.3, p.z)
    root.position.set(p.x, 0.018 + (y - 0.018) * ease(90.3, 92.75, p.x), p.z)
    root.rotation.set(-0.03269 * ease(-0.8, -3.8, p.z) * (1 - ease(-37, -39.7, p.z)), p.yaw, 0, 'YXZ')
  }
  function render(job) {
    const { state, age } = job
    const boarding = state === 'board',
      leaving = state === 'unload'
    const open = boarding || leaving ? ease(0, 0.47, age) * (1 - ease(2.06, transferTime, age)) : 0
    job.engine = !(state === 'parked' || state === 'ready' || leaving || boarding)
    job.signalling = state === 'reverse' || state === 'depart' || (state === 'approach' && job.pose.z < job.bay + 6)
    job.braking = job.stalled > 0 || job.slowing || (state === 'approach' && job.pose.z < job.bay + 4)
    job.unit.animate(job.travel, open, 0, 0, false, job, time)
    if (state === 'parked') job.cabin = null
    else {
      const t = boarding ? age : leaving ? transferTime - age : 3
      job.cabin = ownerPose(job, min(2, max(0, t - 0.27)))
    }
  }
  function add(owner, slot, driving) {
    const variant = layout[serial % layout.length]
    const family = variant >= 45 ? 45 : variant >= 30 ? 30 : 0
    const index = family + ((variant - family + (seed >>> 0)) % (family === 45 ? 10 : family === 30 ? 15 : 30))
    const model = { ...modelFor('car', index), privateCar: true }
    const unit = pool.get(index) || createUnit(model)
    pool.delete(index)
    group.add(unit.root)
    const job = {
      unit,
      model,
      index,
      slot,
      bay: 32.39 + slot * 2.78,
      token: ++serial,
      owner,
      mode: 'car',
      arrival: driving,
      doorZ: carLayout(model).frontZ + 0.04,
      turnLength: laneX - radius + model.axle - bayX + radius * half,
      stalled: 0,
      travel: 0,
      velocity: 0,
      ...vehicleBody({ model }),
    }
    cars.set(owner.id, job)
    owner.arrival = 'driver'
    change(job, driving ? 'approach' : 'parked')
    move(job, driving ? road(laneX, 137) : at(job, 0))
    render(job)
    if (driving) active = job
  }
  function release(job) {
    cars.delete(job.owner.id)
    group.remove(job.unit.root)
    if (pool.has(job.index)) job.unit.root.traverse((o) => o.geometry?.dispose())
    else pool.set(job.index, job.unit)
  }
  function reset() {
    for (const job of cars.values()) release(job)
    active = null
    time = serial = 0
    next = 1.5
  }
  function populate(guests, hour) {
    // A time jump places owners already visiting the park. Subsequent
    // arrivals drive all the way in, park, then join the same activity pool.
    const owners = guests.filter(
      (a) =>
        a.visible && a.arrival === 'walk' && !a.street && !a.pet && !a.child && !a.sport && a.pack < 0 && a.id !== 0,
    )
    const bays = [2, 9, 4, 8, 5, 3, 10, 6]
    owners.slice(0, min(bays.length, countFor(hour) - 1)).forEach((a, i) => add(a, bays[i], false))
  }
  function wants(hour) {
    if (active || time < next || cars.size >= countFor(hour)) return false
    for (const j of cars.values()) if (j.state === 'board' || j.state === 'ready') return false
    return true
  }
  function arrive(a) {
    const used = new Set([...cars.values()].map((j) => j.slot))
    // Leave the first stall clear of the zebra crossing during backing.
    let slot = 1 + ((serial * 7 + (seed >>> 0)) % 10)
    while (used.has(slot)) slot = (slot % 10) + 1
    add(a, slot, true)
    next = time + 15
  }
  function path(id, returning = false) {
    const j = cars.get(id),
      z = j.bay + 1.39
    const bridge = (z < 44 ? 38.48 : z < 55.6 ? 49.82 : 61.15) + (returning ? -0.34 : 0.34)
    const aisle = returning ? 85.18 : 85.81
    const points = [
      [80, bridge],
      [aisle, bridge],
      [aisle, z],
      [bayX + j.doorZ, z],
    ]
    return returning ? points : points.reverse()
  }
  function depart(id) {
    const job = cars.get(id)
    job.arrival = false
    change(job, 'board')
    render(job)
  }
  function collides(x, z, r = 0.31, fromX, fromZ) {
    if (x < 85 || x > 98) return false
    for (const j of cars.values()) {
      if (abs(z - j.pose.z) > 4) continue
      const d = clearance(j, j.pose, x, z)
      if (d < r && (fromX == null || d < clearance(j, j.pose, fromX, fromZ) - 1e-7)) return true
    }
    return false
  }
  // Brake ahead of an occupied crossing. The final footprint test below
  // handles a sudden step into the road and the overhang during reversals.
  function safeSpeed(j) {
    const nose = j.pose.z - j.halfLength
    let gap = Infinity
    function watch(p, r) {
      if (nose - p.z > 13 || p.z > nose || abs(p.x - j.pose.x) > j.halfWidth + r + 0.31) return
      gap = min(gap, nose - p.z - r - 0.24)
    }
    if (player) watch(player, personal)
    for (const p of visitors) if (p.visible && p !== j.owner && !p.cabin) watch(p, 0.38)
    for (const b of cars.values())
      if (b.state === 'away' && b.pose.z < j.pose.z) gap = min(gap, nose - b.pose.z - b.halfLength - 1.1)
    return min(8.5, max(0.18, Math.sqrt(6.4 * max(0, gap))))
  }
  function blocked(j, candidate, dt) {
    const hits = (p, r) => {
      if (!p || abs(p.z - candidate.z) > 5 || p.x < 85 || p.x > 98) return false
      const d = clearance(j, candidate, p.x, p.z)
      return d < r && d < clearance(j, j.pose, p.x, p.z) - 1e-7
    }
    // Keep the yield timer while the player slides around a bumper corner.
    // A tiny forward step there must not start another four-second wait.
    if (
      j.held &&
      (!player ||
        abs(player.z - j.held.z) > 2 ||
        abs(player.x - j.held.x) > 2.3 ||
        clearance(j, j.pose, player.x, player.z) > personal + 1.05)
    ) {
      j.held = null
      j.stalled = 0
    }
    if (hits(player, personal + 0.28)) {
      j.held ??= { x: player.x, z: player.z }
      j.stalled += dt / scale
      if (j.stalled > 4 && shove) {
        const sign = player.x > j.pose.x ? 1 : -1
        const amount = (0.82 * dt) / scale
        if (j.pose.x < 93) shove(0, Math.sign(player.z - j.bay || 1) * amount)
        else shove(sign * amount, 0)
      }
      return true
    }
    for (const p of visitors) if (p.visible && p !== j.owner && !p.cabin && hits(p, 0.66)) return true
    for (const other of cars.values())
      if (other.state === 'away' && other.pose.z < j.pose.z && candidate.z - other.pose.z < 6) return true
    return false
  }
  function tick(dt) {
    time += dt
    for (const j of cars.values()) {
      if (j.state === 'parked') continue
      j.age += dt
      if (j.state === 'board' && j.age >= transferTime) change(j, 'ready')
      if (j.state === 'ready' && !active && j.age > 0.68) {
        active = j
        change(j, 'depart')
        j.progress = 0
      }
      if (j.state === 'approach' || j.state === 'away') {
        const arriving = j.state === 'approach',
          remaining = j.pose.z - roadZ(j)
        const desired = min(safeSpeed(j), arriving ? Math.sqrt(max(0, 4.36 * remaining)) : 8.5)
        j.slowing = desired < 8.5
        j.velocity = min(desired, j.velocity + dt * 2.72)
        const d = arriving ? min(remaining, j.velocity * dt) : j.velocity * dt
        const p = road(laneX, j.pose.z - d)
        if (blocked(j, p, dt)) j.velocity = 0
        else {
          move(j, p)
          j.travel += d
          if (arriving && d === remaining) {
            change(j, 'reverse')
            j.progress = j.turnLength
          }
          if (!arriving && p.z < 22 && active === j) active = null
          if (p.z < -83.48) {
            release(j)
            continue
          }
        }
      } else if (j.state === 'reverse' || j.state === 'depart') {
        j.slowing = false
        const reversing = j.state === 'reverse'
        const remaining = reversing ? j.progress : j.turnLength - j.progress
        const speed = min(2.25, max(0, (j.age - (reversing ? 0.66 : 0)) * 1.62), Math.sqrt(3.31 * remaining))
        const d = min(remaining, speed * dt) * (reversing ? -1 : 1)
        const p = at(j, j.progress + d)
        if (!blocked(j, p, dt)) {
          move(j, p)
          j.travel += d
          j.progress += d
          if (abs(d) === remaining) {
            change(j, reversing ? 'unload' : 'away')
            j.velocity = 0
          }
        }
      } else if (j.state === 'unload' && j.age >= transferTime) {
        change(j, 'parked')
        active = null
      }
      render(j)
    }
  }
  return {
    cars,
    tick,
    traffic,
    collides,
    reset,
    populate,
    wants,
    arrive,
    depart,
    path,
    owns: (id) => cars.has(id),
    cabin: (id) => cars.get(id)?.cabin,
    parked: (id) => cars.get(id)?.state === 'parked',
  }
}
