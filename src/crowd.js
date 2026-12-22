// Per-person movement in metres and simulation seconds. Keep the action
// lottery independent of how often we sample an animation.
const { hypot, abs, max, min, sin, cos } = Math
export function walkingStyle(a) {
  const child = a.child,
    robe = a.kimono >= 0
  const p = a.style * 0.2146 + a.phase * 3.19
  return {
    stride: 0.978 + 0.099 * sin(p) + (child ? -0.038 : 0.028 * cos(2 * p)),
    bob: 0.91 + 0.23 * cos(3.17 * p),
    lean: 0.011 + 0.034 * sin(0.93 * p),
    spread: 1.015 + 0.259 * sin(2.8 * p),
    swing: (robe ? 0.75 : 0.9) + 0.2 * cos(1.37 * p) + (child ? 0.091 : 0),
    pace: robe ? 1.315 + 0.134 * cos(0.81 * p) : a.speed * (child ? 0.89 : 1),
    lane: sin(1.71 * p),
    gap: 0.84 + 0.13 * cos(4.07 * p),
  }
}
// Split the pier approach into two directions. Each passenger leaves
// the door before turning down the sidewalk, merging after the planters.
export function transferPath(a, [x, z], outbound = false) {
  const spread = a.gait.lane
  const lane = outbound ? 104.86 + spread * 0.14 : 104.08 + spread * 0.15
  const row = outbound ? 27.23 + spread * 0.32 : 25.92 + spread * 0.39
  const corners = [
    [lane, a.arrival === 'bike' ? z + (outbound ? 0.42 : -0.45) : z - 0.55],
    [lane, row + 1.48],
    [lane - 1.44, row],
    [88, row + spread * 0.31],
    [78, row + spread * 0.55],
  ]
  return outbound ? corners.reverse() : corners
}
// Steer before contact. Walkers pass on their own right in a head-on
// encounter, follow more slowly in a queue, and give seated people room.
// Park paths end at x=82.2. Enter the pier at the public crossing only,
// leaving room on either side of a walker for a dog on its lead.
const publicApproach = (x, z) => x <= 82.2 || z >= 24.5
export function avoid(a, others, router, u, v, d, speed, dt) {
  const { x, z, gait } = a
  const pier = x > 82
  let side = 0,
    pace = 1,
    nearest = Infinity
  const valid = (x, z) =>
    x > 82
      ? publicApproach(x, z) &&
        (z <= 28.05 || (x >= 103.32 && (x < 105.54 || (a.arrival === 'bike' && abs(z - 38.5) < 0.79 && x < 109.08))))
      : router.valid(x, z)
  for (const b of others) {
    if (b === a || (b.kind === 'staff' && b.pose !== 'walk') || abs(b.x - x) > 2.3 || abs(b.z - z) > 2.3) continue
    const dx = b.x - x,
      dz = b.z - z,
      lead = dx * u + dz * v
    if (lead < -0.15 || lead > 2.36) continue
    const offset = dx * v - dz * u
    if (abs(offset) > 1.32) continue
    const ahead = b.walk > 0 ? cos(a.yaw - b.yaw) : 0
    const gap = (a.kind === 'festival' || b.kind === 'festival' ? 0.88 : 0.79) + (a.pet || b.pet ? 0.11 : 0)
    const radius = ahead > 0.66 ? gait.gap + 0.26 : gap
    const directed = lead > 0 ? 1 : 0.45
    // Predict crossing traffic. Prefer a small sidestep well before impact.
    const predict = min(0.72, max(0, lead * 0.59))
    const across = offset + (b.vx * v - b.vz * u) * predict
    if (abs(across) > radius + 0.15 && abs(offset) > gap) continue
    const edge = abs(offset) < 0.105 ? 1 : Math.sign(-offset)
    const urgent = lead < 1.32 && abs(offset) < gap * 0.86
    const braking = lead < radius + 0.47 && abs(offset) < radius * 0.76
    const same = ahead > 0.66
    const pressure = max(0, 1 - min(abs(across), abs(offset)) / (radius + 0.1)) * max(0, 1 - lead / 2.27)
    if (same && braking) {
      pace = min(pace, max(0.05, (lead - 0.61) / 0.72))
      if (lead < 1.12 && a.stall < 0.5 && pier) continue
    }
    if (lead < nearest && (!same || a.stall > 0.23 || urgent)) {
      nearest = lead
      side = edge * pressure * (same ? 1.12 : 2.26) * directed
      if (braking && !same) pace = min(pace, 0.83)
    }
  }
  if (a.dodge > 0) {
    side = 0
    pace = 1
    a.dodge -= dt
  }
  if (d < 0.35 && a.route.length <= 1) side = 0
  const look = 0.41,
    shift = (sign) => valid(x + (u + 0.85 * v * sign) * look, z + (v - 0.85 * u * sign) * look)
  if (side && !shift(Math.sign(side))) side = shift(-Math.sign(side)) ? -side : 0
  const norm = hypot(1, side)
  let tx = (u + side * v) / norm,
    tz = (v - side * u) / norm
  let travel = min(d, speed * dt * pace)
  // Avoid deadlocks on a shared intermediate waypoint by accepting it
  // when abreast. A last, reserved seat always requires exact arrival.
  if (a.route.length > 1 && d < 0.53 && nearest < 1.03) {
    a.route.shift()
    a.stall = 0
    return false
  }
  if (side && !valid(x + tx * travel, z + tz * travel)) {
    tx = u
    tz = v
  }
  for (const b of others) {
    if (b === a || (b.kind === 'staff' && b.pose !== 'walk') || abs(b.x - x) > 1.2 || abs(b.z - z) > 1.2) continue
    const dx = b.x - x,
      dz = b.z - z,
      lead = dx * tx + dz * tz
    if (lead <= 0) continue
    const margin = a.kind === 'festival' || b.kind === 'festival' ? 0.665 : 0.585
    const sq = margin * margin - (dx * tz - dz * tx) ** 2
    if (sq <= 0) continue
    const free = lead - Math.sqrt(sq)
    if (free < travel) {
      // Slide around a fixed point, or take a step to the open side.
      const sg = dx * v - dz * u > 0.025 ? -1 : 1
      let du = v * sg,
        dv = -u * sg
      if (dx * du + dz * dv > 0.03 || !valid(x + du * 0.32, z + dv * 0.32)) {
        du = -du
        dv = -dv
      }
      if (
        (!b.walk || !pier || a.stall > 0.36) &&
        dx * du + dz * dv <= 0.03 &&
        valid(x + du * 0.33, z + dv * 0.33) &&
        a.stall < 1.7
      ) {
        tx = du
        tz = dv
        travel = min(travel, dt * 0.79)
      } else travel = max(0, free)
    }
  }
  a.stall = travel * (u * tx + v * tz) < dt * 0.32 ? a.stall + dt : max(0, a.stall - 2 * dt)
  if (a.stall > 1.55 && a.route.length > 1 && d < 1.09) {
    a.route.shift()
    a.stall = 0
    return false
  }
  // If the next grid corner is occupied, replan via a free shoulder.
  if (a.stall > 1.38) {
    // Rotate through directions away from the blockage, including a backstep
    // out of a narrow aisle. Only the last leg of a seat path is inside a box.
    const inside = !pier && (!valid(x, z) || a.stall > 2.33)
    for (let j = 0; j < 16; j++) {
      const angle = (j % 2 ? 1 : -1) * (3 + (j >> 1)) * 0.31
      const ux = u * cos(angle) + v * sin(angle),
        uz = v * cos(angle) - u * sin(angle)
      const px = x + ux * 0.93,
        pz = z + uz * 0.93
      if (!inside && (!valid(px, pz) || !valid(x + ux * 0.39, z + uz * 0.39))) continue
      if (
        others.some(
          (b) =>
            b !== a &&
            b.kind !== 'staff' &&
            (hypot(b.x - px, b.z - pz) < 0.7 ||
              (hypot(b.x - x, b.z - z) < 0.74 && (b.x - x) * ux + (b.z - z) * uz > 0)),
        )
      )
        continue
      a.route.unshift([px, pz])
      a.stall = 0
      a.dodge = dt + 0.73
      return false
    }
  }
  // A replanned leg or a missed waypoint must round the corner rather
  // than cutting diagonally down either service walk to a locked gate.
  if (!publicApproach(x + tx * travel, z + tz * travel)) {
    tx = x > 82.2 ? -1 : 0
    tz = tx ? 0 : 1
  }
  if (pier && a.vehicleCollision?.(x + tx * travel, z + tz * travel, 0.32, x, z)) {
    a.walk = a.vx = a.vz = 0
    return false
  }
  a.x += tx * travel
  a.z += tz * travel
  a.vx = (tx * travel) / (dt || 1)
  a.vz = (tz * travel) / (dt || 1)
  a.walk += (min(1, travel / (dt * speed * 0.81 || 1)) - a.walk) * min(1, dt * 8)
  const stride = a.pose === 'jog' ? 1.87 : a.kind === 'festival' ? 0.99 : 1.4
  a.step += (travel * Math.PI * 2) / (stride * a.height * gait.stride)
  return hypot(u * d - tx * travel, v * d - tz * travel) < 0.046
}
