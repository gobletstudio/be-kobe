import { cabinFit, driverPose, passengerPose } from './cabin.js'
import { bikeFit } from './cycling.js'
import { roadTraffic, vehicleBody } from './traffic.js'

// Coordinates in the local frame of the promenade, immediately next to the kerbside door.
export const stops = { car: [102.53, 31.7], taxi: [102.53, 54], bus: [102.32, 45.5], bike: [109.48, 38.5] }
export const fleetSize = { sedan: 30, suv: 15, mpv: 10, bus: 10, bike: 10 }
const { sin, cos, PI, min, max, abs, atan2 } = Math
const sat = (x) => min(1, max(0, x))
function ease(a, b, x) {
  let u = sat((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const wrapped = (n, d) => ((Math.floor(n) % d) + d) % d

// Six saloon platforms, five 4x4 platforms and five people carriers.
// Dimensional inputs are half-length, half-width, roofline, waist, wheel
// radius, axle offset, boot, rear angle run, bonnet and windscreen run.
const bodies = [
  [1.965, 0.861, 1.465, 0.918, 0.298, 1.226, 0.378, 0.67, 1.023, 0.751],
  [2.078, 0.865, 1.494, 0.943, 0.315, 1.267, 0.425, 0.722, 1.071, 0.763],
  [2.166, 0.878, 1.452, 0.914, 0.32, 1.326, 0.44, 0.812, 1.123, 0.842],
  [2.244, 0.916, 1.421, 0.907, 0.327, 1.38, 0.33, 0.966, 1.225, 0.855],
  [2.327, 0.923, 1.479, 0.946, 0.34, 1.426, 0.515, 0.794, 1.213, 0.789],
  [2.372, 0.936, 1.54, 0.971, 0.345, 1.482, 0.529, 0.711, 1.214, 0.744],
  [1.992, 0.904, 1.637, 1.0, 0.339, 1.289, 0.18, 0.427, 1.017, 0.737],
  [2.105, 0.92, 1.733, 1.036, 0.352, 1.344, 0.149, 0.219, 1.022, 0.523],
  [2.22, 0.946, 1.678, 1.025, 0.361, 1.409, 0.21, 0.615, 1.104, 0.731],
  [2.308, 0.956, 1.784, 1.058, 0.377, 1.445, 0.15, 0.333, 1.208, 0.632],
  [2.373, 0.967, 1.854, 1.114, 0.39, 1.486, 0.116, 0.186, 1.273, 0.476],
  [2.077, 0.87, 1.731, 0.968, 0.311, 1.352, 0.103, 0.201, 0.822, 0.746],
  [2.125, 0.901, 1.832, 0.982, 0.313, 1.395, 0.106, 0.132, 0.678, 0.637],
  [2.233, 0.91, 1.758, 0.99, 0.321, 1.462, 0.133, 0.204, 0.844, 0.805],
  [2.308, 0.929, 1.922, 1.031, 0.327, 1.511, 0.099, 0.141, 0.603, 0.558],
  [2.38, 0.946, 1.873, 1.055, 0.339, 1.544, 0.129, 0.179, 0.769, 0.698],
]
const liveries = [
  0xf2f3ee, 0x2d455f, 0x949fa5, 0x215f65, 0xc6cbd2, 0xf3eede, 0x43404e, 0xf5f4ef, 0xc42b2e, 0xb77737, 0x27302f,
  0x3b4e79, 0x862e4a, 0x3f5b44, 0x48545e, 0xd9d4c9,
]
export function modelFor(mode, n) {
  n = Math.abs(Math.floor(n) || 0)
  if (mode === 'bike') return { type: 'bike', id: n % 10, color: liveries[(n * 5 + 3) % 16] }
  if (mode === 'bus') {
    const id = n % 10
    return {
      type: 'bus',
      id,
      rows: [9, 10, 11, 11, 12, 12, 13, 13, 14, 14][id],
      sx: [0.969, 0.977, 0.988, 0.99, 1, 1, 1.008, 1.01, 1.02, 1.02][id],
      sy: [0.973, 1.018, 0.99, 1.085, 1.034, 1.09, 1.039, 1.111, 1.109, 1.159][id],
      sz: [0.878, 0.943, 0.983, 1.002, 1.044, 1.067, 1.093, 1.124, 1.146, 1.159][id],
      color: [0x07585a, 0x543c42, 0x2d3757, 0x273433, 0x1d3764, 0x681f39, 0x196063, 0x363659, 0x4e3a32, 0x153943][id],
      trim: [0x1ca8a6, 0xd98d4d, 0x1876a5, 0x85a85a, 0x628ede, 0xd54c43, 0x67bdab, 0xa38fcb, 0xcf993e, 0x22a5b0][id],
    }
  }
  const taxi = mode === 'taxi'
  const id = taxi ? [0, 6, 11, 22, 25, 46, 49, 52][n % 8] : n % 55
  const suv = id >= 30 && id < 45,
    van = id >= 45,
    trim = suv ? (id - 30) % 3 : van ? (id - 45) % 2 : id % 5
  const base = suv ? 6 + Math.floor((id - 30) / 3) : van ? 11 + Math.floor((id - 45) / 2) : Math.floor(id / 5)
  const [L, W, H, B, R, A, tail, slant, hood, slope0] = bodies[base]
  const sport = !van && !suv && (trim === 3 || trim === 4)
  const add = trim * 0.012
  const belt = B + 0.008 * trim
  const slope = slope0 + 0.8 * add
  const height = H + (suv ? 0.043 * trim : van ? 0.076 * trim : -0.016 * trim)
  return {
    type: van ? 'mpv' : suv ? 'suv' : 'sedan',
    taxi,
    id,
    base,
    trim,
    suv,
    van,
    sport,
    color: taxi ? [0x182233, 0x2b3034, 0xf8f6ea, 0xf2bd38][n % 4] : liveries[wrapped(n * 7 + base, 16)],
    len: L + add,
    hw: W + 0.004 * trim,
    ...cabinFit(height, belt, slope),
    belt,
    r: R + 0.005 * trim,
    axle: A + 0.008 * trim,
    tail,
    slant: slant + add,
    hood: hood + 0.71 * add,
    slope,
  }
}

// Keep the pedestrian transfer aligned with the actual rear door aperture.
export function rearDoor(m) {
  const tail = m.tail - m.len,
    front = tail + (m.len - m.hood - tail) * (m.van ? 0.575 : 0.542)
  const back = -m.axle + m.r + 0.067
  return { front, back, exit: back + (front - back) * (m.van ? 0.5 : 0.41) }
}
// Drivers approach in order on the hotel's lower road, service one kerb,
// then carry on through the north underpass. Each booking reserves its
// braking, dwell, acceleration and clearance time before the next launch.
const runSpeed = 9.65,
  brake = 2.5
const dwell = { taxi: 5.92, bus: 10.87, car: 5.92 },
  capacity = { bus: 14, car: 2, taxi: 2 }
const entry = -80,
  exit = 138
const distance = (elapsed, speed, period) =>
  speed * (elapsed < period ? (elapsed * elapsed) / (2 * period) : elapsed - period / 2)
// Invert the approach curve, including the part where a car is braking.
function reaches(b, z) {
  const d = abs(b.bay - z) / b.speed
  const duration = d > b.period * 0.5 ? d + b.period * 0.5 : Math.sqrt(2 * b.period * d)
  return z <= b.bay ? b.at - duration : b.out + duration
}
function position(b, time) {
  if (time < b.at && (!b.isBike || b.arrival)) return b.bay - distance(b.at - time, b.speed, b.period)
  if (time > b.out) return b.bay + distance(time - b.out, b.speed, b.period)
  return b.bay
}
// Delay only the unfinished part of the booking. Boarding, doors and
// cabin poses must stay on the same clock, including after a traffic stop.
function delay(b, wait, approaching) {
  if (approaching) {
    b.at += wait
    for (let i = 0; i < b.transfer.length; i++) b.transfer[i] += wait
  }
  b.out += wait
  b.finish += wait
}
const camber = (z) => 0.073 + 1.177 * sat((-2.3 - z) / 36) + 0.026 * ease(-43.6, -45.3, z)
export function lane(z, road, bus, inbound = false) {
  // Both directions use the station cycle tunnel. Stay between the beds
  // and lamp posts, merging only at the rack, clear of the hotel gates.
  if (!road) {
    const x = inbound ? 108.94 : 109.84
    return stops.bike[0] + (x - stops.bike[0]) * ease(39, 44, z) + ((inbound ? 101.62 : 103.36) - x) * ease(101, 117, z)
  }
  // The long front overhang swings out before the coach reaches the stop.
  if (bus) return 97.72 + 2.68 * (ease(18.6, 39, z) - ease(42.5, 59, z))
  return 97.72 + 3.13 * (ease(18.6, 31.5, z) - ease(54.92, 62, z))
}
export function fleetFlow(group, renderModel, lotCollision) {
  const bookings = [],
    riders = new Map(),
    pool = new Map()
  const road = roadTraffic(bookings, lane, lotCollision)
  // Book a visitor until the vehicle clears the map. The hidden walker and
  // the seated passenger share an identity, including on multi-person trips.
  const tickets = new Map(),
    cabins = new Map(),
    operators = new Map()
  function reserve(b, id, height, transfer) {
    b.ids.push(id)
    b.heights.push(height)
    b.transfer.push(transfer)
    tickets.set(id, { b, index: b.transfer.length - 1 })
    return transfer - now
  }
  const laneFree = { bike: 0, motor: 0 },
    bikeDock = { at: 0 }
  let now = 0,
    token = 0
  function obtain(job) {
    const key = job.key
    const template = pool.get(key)
    if (template) {
      pool.delete(key)
      return template
    }
    return renderModel(job.model)
  }
  function release(job) {
    for (const id of job.ids) if (tickets.get(id)?.b === job) tickets.delete(id)
    if (!job.unit) return
    group.remove(job.unit.root)
    if (pool.size >= 9 || pool.has(job.key)) {
      const k = pool.has(job.key) ? job.key : pool.keys().next().value
      pool.get(k).root.traverse((o) => o.geometry?.dispose())
      pool.delete(k)
    }
    pool.set(job.key, job.unit)
    job.unit = null
  }
  function reset() {
    for (const job of bookings) release(job)
    bookings.length = 0
    riders.clear()
    tickets.clear()
    cabins.clear()
    operators.clear()
    laneFree.motor = laneFree.bike = now = bikeDock.at = 0
  }
  // Hold walkers at the edge when their crossing interval overlaps
  // an approach. Include the vehicle overhang and time to turn the corner.
  function blocked(a, east) {
    if (road.active) return road.committed()
    const { x, z } = a,
      speed = a.gait.pace
    for (const b of bookings) {
      if (b.isBike) continue
      const centre = b.isBus ? 98.7 : 100.1
      const span = b.isBus ? 2.44 : 2.02
      const length = b.isBus ? 6.88 : 3.08
      const dx = east ? centre - x : x - centre
      const near = now + max(0, (dx - span) / speed - 0.43),
        far = now + (dx + span) / speed + 1.36
      if (near < reaches(b, z + length) && far > reaches(b, z - length)) return true
    }
    return false
  }
  function trip(mode, modelIndex, arrival, visitorID, riderHeight = 1) {
    if (!Object.hasOwn(stops, mode)) return 0
    const isBike = mode === 'bike',
      isBus = mode === 'bus'
    const model = modelFor(mode, modelIndex)
    const speed = isBike ? 5.21 : runSpeed,
      hold = isBike ? 0.51 : dwell[mode]
    const period = isBike ? 1.81 : brake
    // Longitudinal progress always increases, even for southbound riders.
    const reverse = isBike && arrival
    const bay = reverse
      ? -stops.bike[1]
      : stops[mode][1] - (isBus ? 4.29 * model.sz : isBike ? 0 : rearDoor(model).exit)
    const board = arrival ? (isBus ? 2.51 : 2.14) : 0.88
    const clear = arrival ? 1.06 : isBus ? 2.44 : 2.37
    const line = isBike ? 'bike' : 'motor'
    if (!isBike) {
      for (const b of bookings) {
        if (b.mode !== mode || b.arrival !== arrival || b.count >= capacity[mode] || b.at < now - 0.18) continue
        const t = b.at + board + b.count * (isBus ? 1.54 : 1.92)
        if (t + clear > b.at + dwell[mode]) continue
        b.count++
        b.out = t + clear
        b.finish = b.out + (exit - b.bay) / speed + period * 0.5
        return reserve(b, visitorID, riderHeight, t)
      }
    }
    let start = max(now, laneFree[line]),
      at = start + (bay - (reverse ? -exit : entry)) / speed + period * 0.5
    if (isBike && !arrival) {
      at = max(now + 0.42, bikeDock.at)
      start = at - 0.42
    } else if (isBike && at < bikeDock.at) {
      start += bikeDock.at - at
      at = bikeDock.at
    }
    const out = at + (isBike ? hold : board + clear)
    const finish = isBike && arrival ? out : out + (exit - bay) / speed + period * 0.5
    const transfer = at + (isBike ? 0.19 : board)
    if (isBike) {
      bikeDock.at = out + 4.4
      if (arrival) laneFree.bike = start + 2.41
    } else laneFree.motor = start + hold + period + 1.62
    const key = mode + '/' + model.id + '/' + model.color
    const job = {
      key,
      mode,
      isBike,
      reverse,
      isBus,
      model,
      bay,
      start,
      at,
      out,
      finish,
      speed,
      period,
      count: 1,
      arrival,
      visitorID,
      riderHeight,
      ids: [],
      heights: [],
      transfer: [],
      unit: null,
      token: token++,
      kerb: stops[mode][0] - lane(bay, true, isBus),
      doorZ: stops[mode][1] - bay,
    }
    Object.assign(job, vehicleBody(job))
    bookings.push(job)
    return reserve(job, visitorID, riderHeight, transfer)
  }
  function tick(dt) {
    now += max(0, dt)
    riders.clear()
    cabins.clear()
    operators.clear()
    road.prepare()
    // Front to back, so followers see the leader's corrected position.
    let incoming = null,
      cycleLead = null,
      motorLead = null
    let rackBusy = false,
      cycleHeld = false,
      motorHeld = false
    for (let i = 0; i < bookings.length; i++) {
      const b = bookings[i]
      if (now < b.start) continue
      const { isBike, arrival, bay } = b
      const lead = b.reverse ? incoming : isBike ? cycleLead : motorLead
      const elapsed = min(dt, now - b.start)
      const old = position(b, now - elapsed)
      const waitingForRack = isBike && !arrival && incoming
      if (!b.unit && (waitingForRack || (isBike ? cycleHeld : motorHeld) || !road.canStart(b, old, lead))) {
        // A smaller following vehicle must not jump a larger one waiting
        // for room to enter. This matters during accelerated time.
        if (isBike) {
          cycleHeld = true
          if (!arrival) rackBusy = true
        } else motorHeld = true
        delay(b, elapsed, true)
        b.start += elapsed
        continue
      }
      const desired = position(b, now)
      // Keep the single-width fan clear if a departing rider has been
      // delayed at the rack by a pedestrian or parked bicycle.
      const limit = b.reverse && rackBusy ? max(old, -45.5) : Infinity
      const progressZ = road.advance(b, old, min(desired, limit), elapsed, lead)
      if (progressZ < desired) {
        const time = progressZ === bay && old >= bay ? b.out : reaches(b, progressZ)
        delay(b, now - time, old < bay)
      }
      if (now >= b.finish) {
        release(b)
        bookings.splice(i--, 1)
        continue
      }
      if (b.reverse) incoming = b
      else if (isBike) cycleLead = b
      else motorLead = b
      if (!b.unit) {
        b.unit = obtain(b)
        group.add(b.unit.root)
        if (!isBike) {
          let slot = 0
          while (bookings.some((other) => other !== b && other.unit && other.driver === slot)) slot++
          b.driver = slot
        }
      }
      const { root, animate } = b.unit
      const stopped = now >= b.at && now <= b.out
      b.footprint = road.pose(b, progressZ)
      const { x, dx, z } = b.footprint
      if (isBike && !arrival && z < 45.5) rackBusy = true
      const yaw = atan2(dx, 1) + (b.reverse ? PI : 0)
      const trackY = (q) => camber(q) - (isBike ? 0.067 * (1 - sat((-2.3 - q) / 36)) : 0)
      const y = trackY(z),
        slope = (trackY(z + 1.2) - trackY(z - 1.2)) / (2.4 * Math.hypot(1, dx))
      root.position.set(x, y, z)
      root.rotation.set(-Math.atan(slope), yaw, 0, 'YXZ')
      let progress = ease(b.at, b.at + 0.66, now) * (1 - ease(b.out - 0.82, b.out - 0.14, now))
      const count = b.transfer.filter((t) => (arrival ? now < t : now >= t)).length
      // Use actual distance along the bend so pedals and wheels follow both
      // braking and acceleration without running backwards at the stop.
      if (isBike) {
        if (b.prevZ == null) b.travel = (progressZ - bay) / b.riderHeight
        else b.travel += Math.hypot(z - b.prevZ, x - b.prevX, y - b.prevY) / b.riderHeight
        b.prevX = x
        b.prevY = y
        b.prevZ = z
      }
      const phase = isBike ? b.travel / bikeFit.rollout : 0
      if (b.isBus) b.aperture = progress
      animate(isBike ? b.travel : z, progress, count, phase, stopped, b, now)
      if (isBike) {
        const mounted = arrival ? now < b.transfer[0] : now >= b.transfer[0]
        if (mounted) riders.set(b.visitorID, { x, y, z, yaw, phase, pitch: root.rotation.x })
        const scale = arrival ? 1 - ease(b.transfer[0] + 0.05, b.finish, now) : ease(b.start, b.at, now)
        root.scale.setScalar(scale * b.riderHeight)
      } else {
        operators.set(b.driver, driverPose(b))
        for (let j = 0; j < b.ids.length; j++) {
          const pose = passengerPose(b, j, now)
          if (pose) cabins.set(b.ids[j], pose)
        }
      }
    }
  }
  return {
    trip,
    fleet: bookings,
    traffic: road.traffic,
    collides: road.collides,
    rider: (id) => riders.get(id) ?? null,
    blocked,
    reset,
    tick,
    cabin: (id) => cabins.get(id),
    operator: (i) => operators.get(i),
    reserved: (id) => tickets.has(id),
    remaining(id) {
      const t = tickets.get(id)
      return t ? t.b.transfer[t.index] - now : null
    },
  }
}
