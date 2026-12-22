import * as T from 'three'
import { drinkLift } from './grip-hand.js'

const { sin, cos, exp, sqrt, hypot, abs, max, min, atan2, acos, PI } = Math
const { clamp, lerp, smoothstep } = T.MathUtils
const up = new T.Vector3(0, 1, 0)
const shin = 0.396,
  femur = 0.408,
  sole = 0.075

// Phase zero is touchdown. The shoe travels backwards at ground speed
// throughout stance. Match that velocity at both ends of the recovery arc.
function stride(t, contact, cycle, run, back) {
  if (t <= contact) return (0.433 * contact - t) * cycle
  const u = (t - contact) / (1 - contact)
  const v = u - 1.12 * run * (u * (1 - u)) ** 2
  const sweep = v * (1 - v) * (1 - 2 * v) * exp(-12 * (v + back) * v * (1 - v))
  return cycle * ((smoothstep(v, 0, 1) - 0.567) * contact - (1 - contact) * sweep)
}

// Forward running shoe path, from toe-off to the next contact. The columns
// are swing phase, distance in stance lengths, sole clearance (m) and pitch.
// Pull the heel up behind the hip first, then lead with the knee. The toe
// only reaches forward as the knee unfolds before touchdown.
const recovery = [
  [0, -0.715, 0, 0.84],
  [0.06, -0.906, 0.067, 1.213],
  [0.13, -0.94, 0.161, 1.286],
  [0.25, -0.773, 0.294, 1.27],
  [0.39, -0.475, 0.344, 0.998],
  [0.55, -0.063, 0.271, 0.538],
  [0.69, 0.279, 0.215, 0.176],
  [0.825, 0.479, 0.175, -0.068],
  [0.89, 0.49, 0.116, 0.003],
  [0.956, 0.412, 0.031, 0.152],
  [1, 0.285, 0, 0.11],
]

function curve(u, i, channel, edgeRate = 0, endRate = edgeRate) {
  const a = recovery[i],
    b = recovery[i + 1]
  const prev = recovery[i - 1],
    next = recovery[i + 2]
  const width = b[0] - a[0],
    f = (u - a[0]) / width
  const enter = prev ? (b[channel] - prev[channel]) / (b[0] - prev[0]) : edgeRate
  const leave = next ? (next[channel] - a[channel]) / (next[0] - a[0]) : endRate
  return lerp(a[channel], b[channel], f * f * (3 - 2 * f)) + width * f * (1 - f) * ((1 - f) * enter - f * leave)
}

// Solve in the rotating pelvis frame. The knee hinge bends forward while
// the ankle cancels the accumulated chain rotation to meet the ground.
function solve(limb, hips, foot, q) {
  const { thigh, knee, ankle } = limb
  const { x, y, z } = foot.relative
  const drop = hips.position.y - y
  const d = hypot(drop, x)
  const flex = acos(clamp((d * d + z * z - femur * femur - shin * shin) / (2 * femur * shin), -1, 1))
  const tilt = atan2(-z, d) - atan2(shin * sin(flex), femur + shin * cos(flex))
  thigh.rotation.set(tilt, 0, atan2(x, drop), 'ZXY')
  knee.rotation.x = flex
  q.copy(hips.quaternion).multiply(thigh.quaternion).multiply(knee.quaternion)
  ankle.quaternion.copy(q).invert().multiply(foot.rotation)
}

export function makeGait({ actor, hips, spine, head, limbs, hands, stamp, patches, carryItem, reach }) {
  const feet = limbs.map(() => ({
    relative: new T.Vector3(),
    rotation: new T.Quaternion(),
    planted: false,
  }))
  const normal = new T.Vector3(),
    tangent = new T.Vector3()
  const slope = new T.Quaternion(),
    q = new T.Quaternion(),
    local = new T.Quaternion()
  const lateral = new T.Vector3(1, 0, 0)
  let phase = 0,
    time = 0,
    pace = 0,
    along = 1,
    across = 0,
    heading = 0,
    lastYaw = 0

  function reset() {
    pace = phase = heading = across = 0
    along = 1
    hips.rotation.set(0, 0, 0)
    for (const foot of feet) foot.planted = false
    for (const limb of limbs) limb.hand.visible = true
  }

  function update(dt, speed, pitch, forward, side, held, mealTime = 0, groundDx = 0, groundDz = 0, raised = 0) {
    stamp.visible = head.visible = true
    dt = clamp(dt, 0, 0.158)
    time += dt
    const response = 1 - exp(-dt * 16)
    pace = lerp(pace, clamp(speed, 0, 6.4), response)
    const mag = hypot(forward, side)
    if (mag > 0.03) {
      along = lerp(along, forward / mag, response)
      across = lerp(across, -side / mag, response)
    }
    const gait = smoothstep(pace, 0.025, 1.12)
    const run = smoothstep(pace, 2.48, 5.95)
    const back = smoothstep(-along, 0, 0.61)
    const walk = gait * (1 - run) * smoothstep(along, 0, 0.7)
    const sprint = smoothstep(pace, 3, 6) * (1 - back)
    // Turn the lower body into a lateral stride; moving backwards uses
    // shorter, quicker steps with forefoot landings and lower recovery.
    const facing = atan2(across * (1 - 2 * back), max(0.25, abs(along)))
    heading = lerp(heading, facing * gait * (0.83 + 0.14 * sprint), 1 - exp(-dt * 21))
    const cadence = min(1.86 - 0.16 * sprint, 0.8 + 0.245 * pace) + (abs(across) * 0.08 + back * 0.12) * gait
    const cycle = pace / cadence
    const reachLength = 0.725 - 0.033 * run + 0.093 * sprint - 0.156 * back - 0.69 * hypot(groundDx, groundDz)
    const contact = min(0.59, reachLength / max(cycle, 0.01))
    phase = (phase + dt * cadence * gait) % 1
    const theta = 2 * PI * phase
    const drive = cos(theta + 0.26 + 1.37 * sprint)
    const weight = sin(theta + 0.42)
    const sway = -gait * (0.028 - 0.013 * run) * weight
    const sink = cos(2 * theta - lerp(0.39, 1.26, run))
    // The hips rise over the planted leg when walking. At running speeds
    // mid-stance absorbs the landing, with the high point in flight.
    const compression = 0.04 + 0.028 * run - 0.034 * sprint + (0.019 + 0.023 * run - 0.007 * sprint) * sink
    const drop =
      gait *
      (lerp(compression, 0.033 + 0.026 * cos(2 * theta + 0.74), walk) +
        (0.1 * walk + 0.126 * sprint) * hypot(groundDx, groundDz))
    hips.position.set(sway * cos(heading), 0.881 - drop, -sway * sin(heading))
    const twist = gait * drive * (1 - 2 * back)
    hips.rotation.y = heading + twist * (0.097 + 0.052 * run - 0.086 * sprint)

    const yaw = actor.rotation.y
    const turn = yaw - lastYaw
    lastYaw = yaw
    const gx = groundDx * cos(yaw) - groundDz * sin(yaw)
    const gz = groundDx * sin(yaw) + groundDz * cos(yaw)
    stamp.matrix.set(1, 0, 0, 0, gx, 1, gz, 0.009, 0, 0, 1, 0, 0, 0, 0, 1)
    stamp.matrixWorldNeedsUpdate = true
    normal.set(-gx, 1, -gz).normalize()
    slope.setFromUnitVectors(up, normal)
    q.copy(hips.quaternion).invert()
    for (let i = 0; i < 2; i++) {
      const foot = feet[i],
        limb = limbs[i],
        s = limb.s
      const t = (phase + i * 0.5) % 1
      const u = max(0, (t - contact) / (1 - contact))
      let travel = stride(t, contact, cycle, run, back)
      let section = 0
      if (sprint > 0) {
        while (u > recovery[section + 1][0]) section++
        const distance = u > 0 ? curve(u, section, 1, 1 - 1 / contact) * contact : 0.285 * contact - t
        travel = lerp(travel, distance * cycle, sprint)
      }
      const lane = s * (0.092 - 0.03 * gait + 0.015 * sprint + 0.053 * abs(across) * gait)
      let x = lane * cos(heading) + across * travel
      let z = -lane * sin(heading) + along * travel
      let angle = heading + s * (0.065 - 0.035 * gait)

      // Hold the planted contact point in world space, including while
      // turning. Release it on a sudden stop, teleport or direction change.
      const plant = t < contact && gait > 0.93 && mag > 0.1
      if (plant && foot.planted && t >= foot.t) {
        const px = foot.x * cos(turn) - foot.z * sin(turn) + side * dt
        const pz = foot.z * cos(turn) + foot.x * sin(turn) - forward * dt
        if (hypot(x - px, z - pz) < 0.135) {
          x = px
          z = pz
          angle = foot.angle - turn
        }
      }
      foot.planted = plant
      foot.x = x
      foot.z = z
      foot.t = t
      foot.angle = angle

      // Roll around the heel on arrival and the toe on departure. The
      // sole extends 71 mm behind and 185 mm in front of the ankle.
      const land = lerp(-0.151 + 0.18 * run, 0.31, back)
      const push = lerp(0.49 + 0.255 * run, -0.095, back)
      let roll =
        gait *
        (land * (1 - smoothstep(t / contact, 0, 0.29) + smoothstep(u, 0.67, 0.92)) +
          push * smoothstep(t / contact, 0.53 + 0.04 * walk, 1) * (1 - smoothstep(u, 0.24, 0.8)) +
          (0.13 + 0.29 * run) * smoothstep(u, 0, 0.25) * (1 - smoothstep(u, 0.39, 0.73)))
      let lift = gait * (0.103 + 0.228 * run) * (1 - 0.34 * back) * sin(PI * u) ** 1.3 * (1 + 0.24 * cos(PI * u))
      if (sprint > 0) {
        const stance = t / contact
        const runningRoll =
          u > 0
            ? curve(u, section, 3, 12, -4.2)
            : 0.11 * max(0, 1 - stance / 0.21) ** 2 + 0.84 * max(0, (stance - 0.3) / 0.7) ** 2.5
        roll = lerp(roll, runningRoll, sprint)
        lift = lerp(lift, curve(u, section, 2), sprint)
      }
      const pivot = roll > 0 ? 0.185 : -0.071
      const height = sole * cos(roll) + pivot * sin(roll)
      foot.rotation.copy(slope).multiply(local.setFromAxisAngle(up, angle))
      tangent.set(0, 0, 1).applyQuaternion(foot.rotation)
      const offset = pivot * (1 - cos(roll)) + sole * sin(roll)
      x += tangent.x * offset + normal.x * (height - sole)
      z += tangent.z * offset + normal.z * (height - sole)
      const y = height / normal.y + lift + gx * x + gz * z
      patches[i].set(x + tangent.x * 0.057, lift, z + tangent.z * 0.057)
      foot.rotation.multiply(local.setFromAxisAngle(lateral, roll))
      const v = foot.relative.set(x - hips.position.x, 0, z - hips.position.z).applyQuaternion(q)
      v.x -= limb.thigh.position.x
      v.y = y
      const limit = y + sqrt(max(0, 0.803 ** 2 - v.x ** 2 - v.z ** 2))
      // Ease into the leg's reach limit so the knee never snaps straight.
      const ease = 0.018 * gait
      const soften = ease > 0 ? max(0, ease - abs(limit - hips.position.y)) ** 2 / (4 * ease) : 0
      hips.position.y = min(hips.position.y, limit) - soften
    }

    const elapsed = 1.08 - mealTime
    const lift = drinkLift(mealTime)
    const bite = mealTime > 0 ? smoothstep(elapsed, 0.568, 0.745) : 0
    const chest = held ? -twist * 0.024 : (0.28 + 0.37 * run) * heading - twist * (0.093 + 0.049 * run)
    spine.rotation.set(
      0.008 * sin(2.54 * time) +
        gait * (held ? 0.028 : 0.064 + 0.122 * run - 0.069 * sprint) * lerp(along, 1, sprint) +
        0.079 * lift,
      chest - hips.rotation.y,
      gait * (0.026 * weight - across * (held ? 0.04 : 0.108 - 0.045 * sprint)),
      'YXZ',
    )
    head.rotation.set(
      -clamp(pitch, -0.85, 1) * (0.565 - 0.43 * sprint) - spine.rotation.x * (0.74 + 0.29 * sprint) + 0.156 * lift,
      -0.83 * chest,
      -spine.rotation.z * 0.79,
    )
    const cup = carryItem(held, hips.position.y - 0.881, hips.position.x, hands, lift, bite)
    for (let i = 0; i < 2; i++) {
      const limb = limbs[i]
      const { s, shoulder, elbow, wrist, hand } = limb
      solve(limb, hips, feet[i], q)
      hand.visible = true
      hand.geometry = limb.open
      if (cup && s < 0) {
        hand.visible = false
        reach(limb, cup.point, false, cup.rotation)
      } else if (raised > 0 && !held) {
        hands[i].set(s * 0.186, 0.827 + 0.48 * raised, 0.112 + 0.297 * raised)
        reach(limb, hands[i], false)
      } else if (held && !cup && !(s > 0 && (held.utensil === 'cup' || held.action === '喝'))) {
        reach(
          limb,
          hands[i],
          !['cup', 'bowl'].includes(held.utensil) && held.action !== '喝' && (s > 0 || !held.portion),
        )
      } else {
        if (run > 0.43) hand.geometry = limb.jog
        const swing = -s * twist * (1 - 0.19 * back)
        const bend = -s * gait * cos(theta - 0.11 + 1.37 * sprint) * (1 - 2 * back)
        shoulder.rotation.set(
          0.054 + gait * (0.044 + 0.065 * run - 0.03 * sprint) + (0.365 + 0.37 * run + 0.021 * sprint) * swing,
          -s * sprint * 0.21,
          s * (0.034 + 0.068 * gait - 0.045 * run + 0.098 * sprint - 0.04 * walk) +
            across * swing * (0.094 - 0.062 * sprint),
          'YXZ',
        )
        elbow.rotation.set(
          -0.113 - gait * (0.212 + 0.893 * run + 0.255 * sprint) + bend * (0.11 + 0.115 * run - 0.184 * sprint),
          -s * (0.026 + 0.282 * run - 0.068 * sprint),
          0,
        )
        wrist.rotation.set(
          0.072 - 0.125 * run - 0.137 * sprint - 0.156 * walk + bend * 0.042,
          -s * 0.09 * run,
          -s * 0.046,
        )
      }
    }
    actor.userData.blink()
  }
  return { update, reset }
}
