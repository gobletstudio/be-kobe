import { Vector3, MathUtils } from 'three'

const { PI, abs, sin, cos, min, max } = Math
const { lerp, smoothstep } = MathUtils
const ease = (a, b, t) => smoothstep(t, a, b)

// Dimensions are in the vehicle frame. The mesh builder, wheel grip and
// the traveller animation must all agree on the same cushion and floor.
export function cabinFit(height, belt, slope) {
  // Keep the seat rails and steering wheel tied to the original chassis.
  // A capped driver reaches 0.818 m above the hip. A long, raked screen
  // places its thick upper seal directly over the crown, below the peak.
  const driverY = min(belt - 0.097, height - 0.713)
  const guestY = min(belt - 0.111, height - 0.723)
  const sealDrop = 0.058 + 0.042 * ease(0.78, 0.865, slope)
  const crown = driverY - 0.136 + 0.818
  const top = max(height, crown + sealDrop + 0.04)
  // Keep the cap visible through the screen after the transverse curvature
  // and 17 mm rubber seal take up the first 35 mm of the opening.
  const frontDrop = min(0.073, top - crown - 0.058)
  return { driverY, guestY, top, frontDrop }
}

export function carLayout(m) {
  const wind = m.len - m.hood
  const frontZ = wind - 0.964
  const backZ = m.van ? frontZ - 0.86 : max(m.tail - m.len + m.slant + 0.149, frontZ - 0.859)
  const { driverY, guestY } = m
  const base = m.suv ? 0.24 + m.trim * 0.012 : m.van ? 0.199 : 0.196
  return { frontZ, backZ, driverY, guestY, floor: base + 0.12 }
}
export const busRow = (m, i) => 3.002 - (7.474 * i) / (m.rows - 1)
export const busColumns = (id) => ([1, 5, 9].includes(id) ? [-0.887, -0.413, 0.686] : [-0.879, -0.414, 0.414, 0.879])
export function helm(m) {
  if (m.type === 'bus') return [-0.607, 1.351, 4.457, 0.198]
  return [-0.375, carLayout(m).driverY + 0.045, m.len - m.hood - 0.524, 0.165]
}

const anchor = new Vector3()
function locate(job, pose) {
  const { root } = job.unit
  const { sx = 1, sy = 1, sz = 1 } = job.model
  const { u, v, w } = pose
  anchor
    .set(u * sx, v * sy, w * sz)
    .applyQuaternion(root.quaternion)
    .add(root.position)
  pose.x = anchor.x
  pose.y = anchor.y
  pose.z = anchor.z
  pose.yaw = root.rotation.y + (pose.turn || 0)
  pose.pitch = root.rotation.x
  pose.mode = job.mode
  pose.token = job.token
  pose.arrival = job.arrival
  pose.bay = job.bay
  pose.vehicleZ = root.position.z
  return pose
}

export function driverPose(job) {
  const m = job.model,
    bus = job.isBus
  const { driverY, frontZ, floor } = bus ? {} : carLayout(m)
  const v = bus ? 1.231 : driverY - 0.136
  const w = bus ? 4.09 : frontZ + 0.043
  const [u, cy, cz, r] = helm(m)
  return locate(job, {
    u,
    v,
    w,
    driver: true,
    seat: 1,
    side: -1,
    duck: 0,
    walk: 0,
    scale: bus ? min(1.05, m.sy) : 1,
    drop: bus ? (v - 0.773) * m.sy : v - floor,
    wheel: { y: (cy - v) * (m.sy || 1), z: (cz - w) * (m.sz || 1), r, sx: m.sx || 1, sy: m.sy || 1, sz: m.sz || 1 },
  })
}

// An owner uses the right-hand front door, keeping the same rig throughout
// parking, getting out, walking in the park and returning to the wheel.
export function ownerPose(job, age) {
  const m = job.model, height = job.owner.height
  const seated = driverPose(job)
  const scale = min(1, (m.top - seated.v - 0.08) / (0.85 * height))
  if (age >= 1.6) return { ...seated, scale }
  const slide = ease(0.34, 1.38, age), turn = ease(0.84, 1.59, age)
  const tuck = ease(0.14, 0.96, age), duck = ease(0.03, 0.48, age) * (1 - ease(1.03, 1.51, age))
  const v = lerp(0.902 * height - 0.018, seated.v, tuck) - 0.026 * duck
  return locate(job, {
    age, side: -1, seat: tuck, duck, walk: 0, drop: v + 0.018, threshold: carLayout(m).floor + 0.018,
    u: lerp(-1.39, seated.u, slide), v, w: lerp(job.doorZ, seated.w, turn),
    scale: lerp(1, scale, tuck),
    turn: (job.arrival ? -Math.PI : Math.PI * 0.24) * (1 - turn),
  })
}

// Age measures time from the kerb in either direction. During a transfer
// only this pose owns the rig. Passenger indices never change on a late join.
function saloon(job, index, age, height) {
  const m = job.model,
    { backZ, guestY, floor } = carLayout(m)
  const side = (job.arrival ? index : 1 - index) === 0 ? 1 : -1
  const tuck = ease(0.2, 0.87, age),
    slide = ease(0.67, side < 0 ? 1.86 : 1.39, age)
  const swivel = ease(0.76, side < 0 ? 1.44 : 1.31, age)
  const duck = ease(0.04, 0.61, age) * (1 - ease(0.88, 1.35, age))
  const startTurn = job.arrival ? PI * 0.58 : -1.81
  const turn = lerp(
    lerp(startTurn, job.arrival ? 1.49 : 1.49 - 2 * PI, ease(0.01, 0.52, age)),
    job.arrival ? 0 : -2 * PI,
    swivel,
  )
  const atDoor = lerp(job.kerb - m.hw, 0.074, ease(0, 0.82, age)) + m.hw
  const u = lerp(atDoor, side * 0.375, slide)
  const w = lerp(job.doorZ - (m.van ? 0 : 0.125) * sin(PI * ease(0, 1.33, age)), backZ + 0.061, swivel)
  const scale = lerp(1, min(1, (m.top - guestY + 0.13) / (0.89 * height)), tuck)
  const v = lerp(0.902 * height - 0.073, guestY - 0.234 + 0.079 * height, tuck) - 0.03 * duck
  return { u, v, w, side, turn, seat: tuck, duck, scale, walk: 0, drop: v + 0.073, threshold: floor + 0.073, swivel }
}

// The same treads drive the mesh and the feet. Index 1 is the extension
// deployed when the doors open. The two feet alternate planted phases.
export const stairs = [
  [1.91, 0],
  [1.394, 0.163],
  [1.088, 0.365],
  [0.815, 0.552],
  [0.542, 0.738],
  [0.269, 0.922],
  [-0.004, 1.099],
]
function stepToBus(job, age, height) {
  const m = job.model,
    interval = 0.293
  const phase = min(6, age / interval)
  function tread(i) {
    if (i <= 0) return [job.kerb / m.sx, -0.073 / m.sy]
    return stairs[min(6, i)]
  }
  const feet = [-1, 1].map((s) => {
    const on = s < 0 ? 0 : 1
    const swing = max(0, Math.floor((phase - on) / 2))
    const start = on + 2 * swing
    const [x, y] = tread(start - 1),
      [X, Y] = tread(start + 1)
    const f = ease(start, start + 1, phase)
    return [lerp(x, X, f), lerp(y, Y, f) + 0.136 * sin(PI * f)]
  })
  const step = Math.floor(phase),
    f = phase - step
  const [x, y] = tread(step - 1),
    [X, Y] = tread(step)
  const [nx, ny] = tread(step + 1)
  const u = 0.5 * (lerp(x, X, f) + lerp(X, nx, f))
  const ground = 0.5 * (lerp(y, Y, f) + lerp(Y, ny, f))
  // Lower the hips as the trailing foot pushes away, preserving heel contact.
  let v = ground + ((0.902 - 0.115 * min(1, phase) * min(1, 6 - phase)) * height) / m.sy
  for (const [px, py] of feet) {
    const dx = ((px - u) * m.sx) / height
    v = min(v, py + (height * (0.0826 + Math.sqrt(max(0.13, 0.826 ** 2 - dx ** 2)))) / m.sy)
  }
  return {
    feet: feet.map(([px, py]) => ({
      z: ((px - u) * m.sx * (job.arrival ? 1 : -1)) / height,
      drop: ((v - py) * m.sy) / height - 0.0826,
    })),
    u,
    v,
    phase,
  }
}
function coach(job, index, age, height) {
  const m = job.model
  const row = Math.floor(index / 2)
  const col = busColumns(m.id)[index % 2 ? 1 : 2]
  const wSeat = busRow(m, row) + 0.036,
    along = (4.29 - wSeat) * m.sz
  // Step through the door, turn into the aisle, then move sideways to the seat.
  const passage = 1.63 + along / 1.4
  const stairsPose = age < 1.83 ? stepToBus(job, age, height) : null
  const stairWeight = 1 - ease(1.48, 1.82, age)
  const walk = ease(1.69, passage + 0.21, age)
  const across = ease(passage, passage + 0.74, age)
  const seat = ease(passage + 0.36, passage + 1.03, age)
  const u = lerp((stairsPose?.u || 0) * stairWeight, col, across)
  const w = lerp(4.29, wSeat, walk) + 0.18 * across * (1 - seat)
  const floor = 1.099
  const scale = height > 1 ? 1 - 0.04 * seat : 1
  const v = lerp(
    lerp(floor + (0.902 * height) / m.sy, stairsPose?.v || 0, stairWeight),
    1.474 + (0.077 * height * scale) / m.sy,
    seat,
  )
  const facing = job.arrival ? 0 : -PI
  const turn = lerp(
    lerp(job.arrival ? PI * 0.58 : -1.81, facing, ease(1.57, 1.99, age)),
    0,
    ease(passage - 0.16, passage + 0.56, age),
  )
  const step = (job.arrival ? -1 : 1) * age * 7.1
  return {
    u,
    v,
    w,
    turn,
    seat,
    stairWeight,
    feet: stairsPose?.feet,
    side: Math.sign(col),
    scale,
    swivel: seat,
    step,
    walk: ease(0, 0.28, age) * (1 - ease(passage - 0.13, passage + 0.39, age)),
    duck: 0.18 * ease(0, 0.62, age) * (1 - ease(0.92, 1.65, age)),
    drop: lerp((v - floor) * m.sy, 0.902 * height, stairWeight),
  }
}

export function passengerPose(job, index, now) {
  const age = (job.transfer[index] - now) * (job.arrival ? 1 : -1)
  if (age < 0 || (job.arrival && age === 0)) return null
  const height = job.heights[index]
  const p = (job.isBus ? coach : saloon)(job, index, age, height)
  p.index = index
  p.age = age
  return locate(job, p)
}
