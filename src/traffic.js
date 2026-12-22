// Traffic and walkers share the pier's (x,z) coordinates. Dimensions below
// are half-extents, including the bumpers, not the wheels' contact patch.
const { abs, max, min, hypot, sqrt } = Math
// A southbound booking counts forward along -Z. Obstacles, footprints
// and collision queries always use physical promenade coordinates.
const row = (b, z) => (b.reverse ? -z : z)
const crossings = [
  // centre, half depth, painted stop line, far kerb
  [26.55, 1.7, 23.6, 102.5],
  [76.98, 1.37, 74.36, 100.21],
  [112.42, 1.37, 109.8, 100.21],
]

export function vehicleBody(b) {
  const m = b.model
  if (b.isBike) return { halfWidth: 0.34 * b.riderHeight, halfLength: 0.93 * b.riderHeight }
  if (b.isBus) return { halfWidth: 1.26 * m.sx, halfLength: 5.18 * m.sz }
  return { halfWidth: m.hw + 0.06, halfLength: m.len + 0.06 }
}

function ease(a, b, z) {
  const t = min(1, max(0, (z - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Signed clearance to the actual rotated rectangle. Even along the curved
// approach, walking out of an overlap after a camera jump remains possible.
export function clearance(b, pose, x, z) {
  const dx = x - pose.x,
    dz = z - pose.z
  const side = abs(dx * pose.cos - dz * pose.sin) - b.halfWidth,
    end = abs(dx * pose.sin + dz * pose.cos) - b.halfLength
  return side > 0 && end > 0 ? hypot(side, end) : max(side, end)
}

export function roadTraffic(bookings, lane, lotCollision) {
  let actors, player, nudge, rate, radius
  const walkers = []
  function traffic(people, p, speed = 1, push, riding = false) {
    actors = people
    player = p
    nudge = push
    rate = max(1, speed)
    radius = riding ? 0.65 : 0.31
  }
  function prepare() {
    walkers.length = 0
    if (!actors) return
    for (const a of actors) {
      if (!a.visible || a.x < 85 || a.x > 111 || a.state === 'ride' || a.state === 'off') continue
      a.vehicleCollision = pedestrianCollision
      if (a.x >= 90 && !a.waitTraffic) walkers.push(a)
    }
  }
  function collides(x, z, r = 0.31, fromX, fromZ) {
    if (x < 89 || x > 112) return false
    for (const b of bookings) {
      const p = b.footprint
      if (!p || abs(z - p.z) > b.halfLength + b.halfWidth + r) continue
      const d = clearance(b, p, x, z)
      if (d < r && (fromX == null || d < clearance(b, p, fromX, fromZ) - 1e-7)) return true
    }
    return false
  }
  // Walkers yield only to vehicles already committed to the crossing.
  // Holding both sides for a predicted conflict can gridlock the junction.
  function committed() {
    return bookings.some((b) => {
      if (b.isBike || !b.footprint) return false
      const z = b.footprint.z
      return z + b.halfLength > 24.05 && z - b.halfLength < 28.95
    })
  }
  // A diagonal step or a turn at the last kerb waypoint can skip the
  // walker AI's narrow waiting strip. Check the attempted step as well.
  function pedestrianCollision(x, z, r, fromX, fromZ) {
    if (z > 23.8 && z < 29.2) {
      const entering = (x < fromX && fromX >= 102.05 && x <= 102.55) || (x > fromX && fromX <= 96 && x >= 95.4)
      if (entering && committed()) return true
    }
    return collides(x, z, r, fromX, fromZ) || lotCollision?.(x, z, r, fromX, fromZ)
  }
  function centre(b, z) {
    const x = lane(row(b, z), !b.isBike, b.isBus, b.reverse)
    const p = b.pass
    if (!p?.shift) return x
    return x + p.shift * ease(p.start, p.peak, z) * (1 - ease(p.back, p.end, z))
  }
  function pose(b, z) {
    const dx = row(b, centre(b, z + 0.5) - centre(b, z - 0.5))
    const cos = 1 / hypot(1, dx)
    return { x: centre(b, z), z: row(b, z), dx, cos, sin: dx * cos }
  }
  // The back corner of a turning coach may sweep further out than the
  // front axle. Project both sides across the player's row along the turn.
  function sweep(b) {
    const q = player.z
    if (b.sweep?.q === q && b.sweep.pass === b.pass && b.sweep.radius === radius) return b.sweep
    let left = Infinity,
      right = -Infinity
    for (let z = q - b.halfLength - 0.55; z <= q + b.halfLength + 0.55; z += 0.2) {
      const p = pose(b, row(b, z))
      const x = p.x + (q - z) * p.dx
      const half = (b.halfWidth + radius + 0.12) / p.cos
      left = min(left, x - half)
      right = max(right, x + half)
    }
    return (b.sweep = { q, pass: b.pass, radius, left, right })
  }
  // Check both overhangs against the hotel columns, kerb taper and bicycle
  // racks before committing to a detour. The inner lane remains clear.
  function fitsRoad(b) {
    for (let z = b.pass.start - 0.5; z < b.pass.end + 0.5; z += 0.24) {
      const p = pose(b, z)
      for (const sign of [-1, 1]) {
        const q = p.z + sign * b.halfLength * p.cos - b.halfWidth * p.sin
        const edge = b.isBike
          ? q > 30 && q < 37
            ? 109.94
            : Infinity
          : q < 17.3
            ? 99.61
            : 102.5 - 2.25 * min(1, max(0, (q - 59) / 3.66))
        if (p.x + b.halfWidth * p.cos + sign * b.halfLength * p.sin > edge - 0.03) return false
      }
    }
    return true
  }
  // A lane change starts at the actual stopped position and ends before
  // opening a door. Limit the angle on short approaches and in the tunnel.
  function bypass(b, z) {
    const q = player.z
    const { left, right } = sweep(b)
    // Opposing riders must agree on which edge of the cycle track is
    // nearer. Otherwise they can keep pushing a bystander back and forth.
    const centreLine = b.isBike ? (lane(q, false, false, true) + lane(q, false, false)) / 2 : (left + right) / 2
    const side = player.x < centreLine ? -1 : 1
    // If the player steps ahead and blocks the pass again, renew the
    // waiting interval without snapping the steering back to centre.
    if (b.pass) {
      Object.assign(b.pass, { q, side, stuck: 0, flipped: false })
      return
    }
    const start = z + 0.5
    const end = max(z + 0.1, min(row(b, q) + b.halfLength + 6, z < b.bay ? b.bay - 0.55 : Infinity))
    const peak = min(row(b, q), (start + end) / 2)
    const back = min(peak + b.halfLength, (peak + end) / 2)
    // Riders yield in their own lane instead of swerving into oncoming
    // traffic or the lamps at the edge of the two-way cycle path.
    const room = player.x < left || player.x > right || b.isBike ? 0 : 1.07
    const shift = -side * max(0, min(room, (peak - start) * 0.17, (end - back) * 0.17))
    b.pass = { start, peak, back, end, shift, side, q }
    while (b.pass.shift && !fitsRoad(b)) b.pass.shift = abs(b.pass.shift) < 0.04 ? 0 : b.pass.shift * 0.65
  }
  // Use steering first. Ask navigation for just the remaining clearance,
  // in small real-time steps, respecting static obstacles and other traffic.
  function makeRoom(b, dt) {
    const { side, q } = b.pass
    if (!player || !nudge || abs(player.z - q) > 1.1) return
    const { left, right } = sweep(b)
    if (player.x <= left + 0.001 || player.x >= right - 0.001) return false
    const need = side > 0 ? right - player.x : player.x - left
    const before = player.x
    nudge(side * min(need, (0.88 * dt) / rate), 0)
    if (abs(before - player.x) < 1e-5) {
      b.pass.stuck = (b.pass.stuck || 0) + dt / rate
      if (b.pass.stuck > 0.4 && !b.pass.flipped) {
        b.pass.side = -side
        b.pass.flipped = true
      }
    } else b.pass.stuck = 0
    return true
  }
  function stoppingPoint(b, z, p, r) {
    const front = z + b.halfLength
    const ahead = row(b, p.z)
    if (ahead < z - (p === player ? b.halfLength + 0.65 : 0) || ahead - front > 21) return Infinity
    if (!b.isBike) {
      for (const [line, half, stop, kerb] of crossings) {
        if (abs(p.z - line) > half + 0.42 || p.x < 95.1 || p.x > kerb + (p === player ? 0 : 0.5)) continue
        if (front < stop + 0.45) return stop - b.halfLength - 0.34
        if (p !== player && front > p.z + 0.9) return Infinity
      }
    }
    if (p === player) {
      if (abs(p.x - centre(b, ahead)) > 4) return Infinity
      const { left, right } = sweep(b)
      if (p.x < left + 0.01 || p.x > right - 0.01) return Infinity
    } else if (abs(p.x - centre(b, ahead)) > b.halfWidth + r + (b.isBike ? 0.055 : 0.24)) return Infinity
    return ahead - b.halfLength - r - (b.isBike ? 0.52 : 1.25)
  }
  function canStart(b, z, lead) {
    const p = lead?.footprint
    if (p && row(b, p.z) - z < b.halfLength + lead.halfLength + 1.2) return false
    return !player || clearance(b, pose(b, z), player.x, player.z) > radius
  }
  function advance(b, z, next, dt, lead) {
    if (!actors || !dt || next <= z) return next
    if (b.pass && z >= b.pass.end) b.pass = null
    let stop = lead ? row(b, lead.footprint.z) - lead.halfLength - b.halfLength - 1.35 : Infinity
    for (const a of walkers) {
      if (!b.ids.includes(a.id)) stop = min(stop, stoppingPoint(b, z, a, 0.32))
    }
    const hold = player && (!b.pass || abs(player.z - b.pass.q) > 1.1) ? stoppingPoint(b, z, player, radius) : Infinity
    if (hold <= z + 0.08 && stop > z + 0.08) {
      b.waited = (b.waited || 0) + dt / rate
      if (b.waited >= 4) bypass(b, z)
    } else b.waited = 0
    if (!b.pass || (player && abs(player.z - b.pass.q) > 1.1)) stop = min(stop, hold)
    else if (stop > z + 0.08 && makeRoom(b, dt)) stop = z
    // Cap movement by the braking distance as well as the gap, so large
    // time steps cannot carry the nose across the stop bar.
    const gap = max(0, stop - z)
    const limit = min(b.speed, sqrt(2 * (b.isBike ? 2.9 : 3.6) * gap), b.pass ? 1.35 : Infinity)
    b.velocity = min(limit, (b.velocity ?? b.speed) + 2.65 * dt)
    b.braking = limit < b.speed
    next = min(next, z + min(gap, b.velocity * dt))
    // A sudden step beside the nose, or the long overhang of a turning
    // coach, still gets a final body-space test before the pose is applied.
    if (player && abs(player.z - row(b, next)) < b.halfLength + radius + 1) {
      const d = clearance(b, pose(b, next), player.x, player.z)
      if (d < radius && d < clearance(b, pose(b, z), player.x, player.z)) {
        b.velocity = 0
        b.braking = true
        return z
      }
    }
    return next
  }
  return {
    traffic,
    collides,
    prepare,
    committed,
    pose,
    advance,
    canStart,
    get active() {
      return !!actors
    },
  }
}
