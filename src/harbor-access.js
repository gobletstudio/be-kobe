import * as T from 'three'
import { world } from './promenade.js'

// All limits are in promenade coordinates. The two openings end at the
// ramp abutments, not on the raised lanes or the covered hotel footbridge.
const underpass = { x0: 92.05, x1: 99.95, z: 11.95, direction: -1 }
export const watersideGate = { x0: 104.05, x1: 107.81, z: 11.95, direction: -1 }
const station = { x0: 89.95, x1: 105.65, z: 116, direction: 1 }
const stationSides = { z: 115, direction: 1 }

// Return the gate itself for feedback, or null for unrestricted movement.
// Keep enough depth behind each line for dismounts and interaction targets.
export function harborGate(x, z, margin = 0) {
  if (z > stationSides.z - margin) {
    if (x < station.x0 || x > station.x1) return stationSides
    if (z > station.z - margin) return station
  }
  if (z >= underpass.z + margin || z < -17) return null
  if (x >= underpass.x0 - margin && x <= underpass.x1 + margin) return underpass
  if (x >= watersideGate.x0 - margin && x <= watersideGate.x1 + margin) return watersideGate
  return null
}

export function beyondQuay(x, z, margin = 0) {
  return x > 167.38 - margin
}

// The cue lives on the interface, separate from reflections, scene lighting
// and clean photographs. Project a point just beyond the contact surface so
// it stays ahead of the walker when the camera retreats over the shoulder.
export function makeNoEntry(camera, icon) {
  const point = new T.Vector3()
  let gate = null,
    age = 0,
    remaining = 0
  function reset() {
    gate = null
    icon.style.display = 'none'
  }
  function bump(next, x) {
    if (next !== gate) age = 0
    gate = next
    remaining = 0.85
    point.set(x, 1.76, gate.z + gate.direction * 1.32)
  }
  function update(dt, pos) {
    if (!gate) return
    if (remaining <= 0 || Math.hypot(pos.x - point.x, pos.z - gate.z) > 2.5) return reset()
    age += dt
    camera.updateMatrixWorld()
    const p = world(point).project(camera)
    // Sidestepping or reversing into a gate still needs visible feedback.
    const visible = p.z > -1 && p.z < 1
    const x = visible ? T.MathUtils.clamp(50 + 50 * p.x, 22, 78) : 50
    let y = visible ? T.MathUtils.clamp(50 - 50 * p.y, 26, 46) : 40
    if (camera.userData.thirdPerson) {
      const head = world(pos)
      head.y += 0.18
      head.project(camera)
      if (head.z < 1) y = Math.min(y, Math.max(18, 39 - 50 * head.y))
    }
    const enter = T.MathUtils.smoothstep(age, 0, 0.115)
    icon.style.display = 'block'
    icon.style.left = x + '%'
    icon.style.top = y + '%'
    icon.style.opacity = 0.86 * enter * T.MathUtils.smoothstep(remaining, 0, 0.36)
    icon.style.transform =
      'translate(-50%, -50%) scale(' + (0.72 + 0.35 * enter - 0.07 * T.MathUtils.smoothstep(age, 0.115, 0.26)) + ')'
    remaining -= dt
  }
  return { bump, update, reset }
}
