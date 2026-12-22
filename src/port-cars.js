import * as T from 'three'
import { modelFor } from './transport.js'
import { ownerPose, carLayout } from './cabin.js'
import { vehicleBody, clearance } from './traffic.js'
import { hotelPoint, insidePoint, lobbyAngle } from './hotel-plan.js'

const { PI, sin, cos, min, max, abs } = Math,
  half = PI / 2
const bayX = 19.91,
  lane = 25.4,
  r = 3.64,
  garage = 9.55,
  mouth = -19,
  turn = 4.45
const ease = (a, b, v) => T.MathUtils.smoothstep(v, a, b)
// The same car mesh, articulated operator and wheel rig as on the park
// side. Each half of the garage dispatches one moving car at a time.
export function portCars(group, vehicles) {
  const jobs = [],
    gates = [],
    clock = [14, 61]
  const period = 270
  let crew,
    player,
    push,
    scale = 1,
    margin = 0.31
  const door = new T.BoxGeometry(0.1, 1, 5.24),
    metal = new T.MeshLambertMaterial({ color: 0x7a868a })
  for (let side = 0; side < 2; side++) {
    const s = side ? 1 : -1
    const gate = new T.Mesh(door, metal)
    gate.name = 'Garage shutter'
    group.add(gate)
    gates.push(gate)
    for (let i = 0; i < 3; i++) {
      const id = i + side * 3,
        slot = [2, 8, 13, 1, 7, 14][id]
      const model = { ...modelFor('car', [6, 36, 46, 34, 3, 17][id]), privateCar: true }
      const unit = vehicles.makeUnit(model)
      group.add(unit.root)
      const bay = -28.1 - slot * 2.88
      const job = {
        s,
        side,
        id,
        slot,
        bay,
        unit,
        model,
        owner: { height: id % 3 === 1 ? 0.95 : 0.985 },
        mode: 'car',
        doorZ: carLayout(model).frontZ + 0.04,
        token: 9e4 + id,
        ...vehicleBody({ model }),
      }
      jobs.push(job)
    }
  }
  function place(j, x, z, yaw) {
    const angle = yaw * j.s
    j.pose = { x: x * j.s, z, yaw: angle, sin: sin(angle), cos: cos(angle) }
    j.unit.root.position.set(j.pose.x, 1.264, z)
    j.unit.root.rotation.y = angle
  }
  // Long straight, quarter-circle leaving the portal, then parallel to
  // the shore. Distance is reversed on return to the same garage.
  function roadPose(j, d, returning) {
    const straight = lane - turn - garage,
      q = max(0, min(half, (d - straight) / turn))
    place(
      j,
      min(d, straight) + garage + turn * sin(q),
      mouth - turn * (1 - cos(q)) - max(0, d - straight - half * turn),
      half + q + (returning ? PI : 0),
    )
  }
  function maneuver(j, d, departing) {
    const a = j.model.axle,
      u = lane - r + a - bayX,
      q = max(0, min(half, (d - u) / r))
    const side = departing ? 1 : -1
    place(
      j,
      bayX + min(d, u) + r * sin(q) + a * (cos(q) - 1),
      j.bay + side * (r * (1 - cos(q)) + a * sin(q)),
      half - side * q,
    )
  }
  function locate(j, time, dt) {
    const elapsed = (time + 90 * (j.id % 3)) % period
    const age = elapsed < 40 ? elapsed : elapsed < 220 ? 40 : elapsed - 180
    const turnLength = lane - r + j.model.axle - bayX + r * half
    const length = lane - turn - garage + turn * half + mouth - turn - j.bay
    const forward = age < 45
    const transfer = forward ? age - 30 : age - 47
    const opening = ease(0, 0.45, transfer) * (1 - ease(2.03, 2.67, transfer))
    const drive = forward ? age < 30 : age >= 50 && age < 80
    const lifting =
      age < 14
        ? ease(0, 2.45, age) * (1 - ease(11.3, 13.7, age))
        : age >= 64
          ? ease(64, 66.6, age) * (1 - ease(80, 83, age))
          : 0
    gates[j.side].opening = max(gates[j.side].opening, lifting)
    let distance = 0
    if (age < 23) {
      distance = (length + r + j.model.axle) * ease(2.6, 23, age)
      roadPose(j, distance, false)
    } else if (age < 30) {
      distance = turnLength * (1 - ease(23.44, 30, age))
      maneuver(j, distance, false)
    } else if (age < 50) place(j, bayX, j.bay, half)
    else if (age < 57) {
      distance = turnLength * ease(50, 57, age)
      maneuver(j, distance, true)
    } else if (age < 84) {
      distance = (length - r - j.model.axle) * (1 - ease(57, 80, age))
      roadPose(j, distance, true)
    } else place(j, bayX, j.bay, half)
    const inside = age >= 83.4
    j.unit.root.visible = !inside
    j.engine = drive && !inside
    j.braking = j.engine && ((age > 19 && age < 23.44) || (age > 28 && age < 30) || age > 76 || j.hold)
    j.signalling = j.engine && ((age > 19 && age < 30) || (age >= 50 && age < 57))
    j.arrival = forward
    const wheels =
      age < 23
        ? distance
        : age < 50
          ? length + r + j.model.axle - turnLength + distance
          : age < 57
            ? length + r + j.model.axle - turnLength + distance
            : 2 * length - distance
    j.unit.animate(wheels, opening, 0, 0, false, j, time)
    const operator = crew?.[6 + j.id]
    j.ride = null
    if (operator) operator.visible = false
    if (!inside && (age < 32.7 || age >= 47)) {
      const c = ownerPose(j, min(2, max(0, (forward ? 2.7 - transfer : transfer) - 0.27)))
      Object.assign(c, hotelPoint(c.x, c.z, c.y))
      c.yaw += lobbyAngle
      j.ride = c
    } else if (operator && age >= 32.7 && age < 47) {
      const h = age < 40 ? age - 32.7 : 47 - age
      const x = bayX + j.doorZ - h * 1.48
      operator.visible = x > 11.92
      Object.assign(operator, hotelPoint(x * j.s, j.bay + j.s * 1.39, 1.25))
      operator.pose = 'walk'
      operator.walk = 1
      operator.yaw = lobbyAngle + j.s * (age < 40 ? -half : half)
      operator.step += dt * 6.3
    }
  }
  function step(dt) {
    for (const gate of gates) gate.opening = 0
    for (let side = 0; side < 2; side++) {
      const current = clock[side],
        next = current + dt
      let blocked = false
      for (const j of jobs)
        if (j.side === side) {
          const prev = j.pose
          locate(j, next, dt)
          if (!player || !j.unit.root.visible || !prev || !j.engine) continue
          const { x, z } = insidePoint(player.x, player.z)
          const gap = clearance(j, j.pose, x, z)
          if (gap < margin + 0.26 && gap < clearance(j, prev, x, z) - 1e-6) {
            blocked = true
            j.hold = (j.hold || 0) + dt / scale
            if (j.hold > 4 && push) {
              const angle = j.pose.yaw + lobbyAngle
              const dir = Math.sign((x - j.pose.x) * j.pose.cos - (z - j.pose.z) * j.pose.sin) || 1
              push((dir * cos(angle) * 0.83 * dt) / scale, (-dir * sin(angle) * 0.83 * dt) / scale)
            }
          } else j.hold = 0
        }
      if (blocked) {
        for (const j of jobs) if (j.side === side) locate(j, current, 0)
      } else clock[side] = next
      const gate = gates[side]
      gate.scale.y = 3.06 - gate.opening * 2.98
      gate.position.set((side ? 1 : -1) * 16.17, 4.31 - gate.scale.y / 2, mouth)
    }
  }
  function collides(x, z, r = 0.31, fromX, fromZ) {
    if (z > -68) return false
    const p = insidePoint(x, z)
    if (p.z > -14 || p.z < -79 || abs(p.x) < 7 || abs(p.x) > 31) return false
    const before = fromX == null ? null : insidePoint(fromX, fromZ)
    for (const j of jobs) {
      if (!j.unit.root.visible) continue
      const d = clearance(j, j.pose, p.x, p.z)
      if (d < r && (!before || d < clearance(j, j.pose, before.x, before.z) - 1e-7)) return true
    }
    return false
  }
  const service = {
    step,
    collides,
    driver: (i) => jobs[i - 6]?.ride,
    traffic(actors, p, speed, nudge, riding) {
      player = p
      push = nudge
      scale = max(1, speed || 1)
      margin = riding ? 0.65 : 0.31
    },
  }
  vehicles.setPierService(service)
  step(0)
  return (life) => {
    crew = life?.drivers
  }
}
