import { reception, serverArm, spareArm, atDoor, changingClothes, shiftPose, shiftArm } from './service.js'
import * as T from 'three'
const { sin, cos, PI } = Math
const { smoothstep, lerp } = T.MathUtils
const inverse = new T.Quaternion(),
  target = new T.Vector3()
const gripTurn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -0.79)
const cupGrip = new T.Quaternion()
const tray = (item) => item === 'soba' || item === 'takoyaki'
const sip = (item) => item === 'latte' || item === 'lemon'
const hang = (item) => item === 'fish' || item === 'yoYo'
// Match the end of the server's reach with the start of the guest's
// reach in counter space, even when their heights differ.
export function shopPose(a, held, hip, body, head, t) {
  const age = a.tradeAge || 0,
    h = a.hand,
    clerk = a.kind === 'staff',
    p = held.position
  const g = a.goods || a.order?.item,
    cycle = t * 1.94 + a.phase
  if (clerk) {
    if (changingClothes(h) || (atDoor(h) && a.handle)) return shiftPose(a, held, hip, body, head)
    if (h === 'phone' || h === 'stool') {
      body.rotation.x += a.seat * (h === 'phone' ? 0.169 : 0.081)
      head.rotation.x = h === 'phone' ? 0.38 : 0.06 + 0.12 * sin(cycle * 0.51)
    }
    if (h === 'attend' || h === 'thanks') reception(a, body, head, t)
    if (h === 'shelf') {
      body.rotation.y += 0.18 * sin(cycle)
      head.rotation.x = 0.082 + 0.24 * cos(cycle * 0.88)
    }
    if (h === 'wipe') {
      body.rotation.x += 0.193
      head.rotation.x = 0.31
    }
    if (h === 'wrap') {
      const prep = (age - 1.66) / 1.94,
        work = sin(PI * prep)
      body.rotation.x += work * 0.155
      head.rotation.x = 0.195 + work * 0.194
      body.rotation.y += work * (0.138 * sin(cycle) + 0.078)
      head.rotation.y *= 0.24
    }
  }
  if (a.order && h === 'request') {
    head.rotation.x += 0.104 * sin(cycle * 1.93)
    body.rotation.x += 0.036
  }
  if (h === 'wipe') {
    p.set(0.156 + 0.181 * sin(cycle * 1.9), 0.082 + 0.061 * (1 - a.height), 0.384 + 0.07 * cos(cycle * 1.9))
    p.y = (a.shop.cafe ? 0.99 : 0.973) / a.height - hip.position.y
    p.applyQuaternion(inverse.copy(body.quaternion).invert())
  }
  if (h !== 'offer' && h !== 'carry' && h !== 'receive' && h !== 'wrap') return
  const pass =
    h === 'offer'
      ? smoothstep(age, 3.6, 5.14)
      : h === 'receive'
        ? smoothstep(age, 4.41, 5.68)
        : h === 'carry'
          ? 1 - smoothstep(t - a.boughtAt, 0, 1.12)
          : 0
  const s = a.shop || a.slot?.shop
  const lift = sip(g) && !a.walk && t - a.boughtAt > 2 ? smoothstep(sin((t - a.boughtAt) * 0.72), 0.51, 0.97) : 0
  if (tray(g)) p.set(0, 0.228 + 0.011 * sin(cycle), 0.355)
  else if (hang(g)) p.set(0.246, 0.137 + 0.02 * cos(cycle), 0.314)
  else p.set(0.154 - 0.132 * lift, 0.233 + 0.274 * lift, 0.319 - 0.11 * lift)
  if (sip(g) && a.slot?.chair) {
    // Keep the bottom of the cup above the fixed tabletop even when a
    // short guest leans forward. Lift it towards the mouth in torso space.
    target
      .set(0.144, 0.921, 0.263)
      .divideScalar(a.height)
      .sub(hip.position)
      .applyQuaternion(inverse.copy(body.quaternion).invert())
    p.lerp(target, smoothstep(a.seat, 0, 1) * (1 - lift))
  }
  held.rotation.x = -lift * (g === 'latte' ? 0.62 : 0.27) - body.rotation.x * 0.76
  if (h === 'wrap') {
    const f = 1 - smoothstep(age, 2.96, 3.6),
      motion = sin((PI * (age - 1.66)) / 1.94)
    p.z += motion * 0.063
    p.y -= f * (tray(g) ? 0.046 : sip(g) ? 0.058 : 0.018)
    held.rotation.x = -body.rotation.x
  }
  if (pass > 0 && s) {
    body.rotation.x += pass * 0.16
    head.rotation.x += pass * 0.26
    const y = (s.cafe ? 1.19 : 1.2) + (hang(g) ? 0.202 : 0)
    target
      .set((s.x - a.x) * (clerk ? -1 : 1), y, Math.abs((s.cafe ? 27.26 : 17.664) - a.z))
      .divideScalar(a.height)
      .sub(hip.position)
      .applyQuaternion(inverse.copy(body.quaternion).invert())
    p.lerp(target, pass)
    held.rotation.x = lerp(held.rotation.x, -body.rotation.x, pass)
  }
}
export function shopArm(a, l, held, reach, t) {
  const h = a.hand,
    side = l.side,
    w = t * 2.1 + a.phase,
    p = held.position
  if (h === 'carry' || h === 'offer' || h === 'receive') {
    const g = a.goods || a.order?.item
    if (tray(g)) {
      reach(l, p.x + 0.119 * side, p.y - 0.038, p.z - 0.046)
      return 'grip'
    }
    if (side > 0) {
      const cup = sip(g) || g === 'ice'
      if (sip(g) && a.slot?.chair && a.kimono >= 0) {
        // Grasp the side of the tilted cup. Turn the loose sleeve away
        // from the table edge while preserving the grip in torso space.
        cupGrip.copy(held.quaternion).multiply(gripTurn)
        target.set(0.046, -0.01, -0.075).applyQuaternion(cupGrip).add(p)
        reach(l, target.x, target.y, target.z, 0, 0.68, -0.27, -0.48)
        inverse.copy(l.shoulder.quaternion).multiply(l.elbow.quaternion)
        l.wrist.quaternion.premultiply(inverse).premultiply(cupGrip)
        l.elbow.rotateY(1.42)
        inverse.copy(l.shoulder.quaternion).multiply(l.elbow.quaternion).invert()
        l.wrist.quaternion.premultiply(inverse)
        return 'cup'
      }
      reach(l, p.x + (cup ? 0.046 : 0.025), p.y - 0.022, p.z - 0.075, -0.18)
      return cup ? 'cup' : 'grip'
    }
  }
  if (a.kind === 'staff' && h !== 'phone') {
    if (changingClothes(h) || (atDoor(h) && a.handle)) return shiftArm(a, l, held, reach)
    if (h === 'shelf') {
      const u = 0.5 + 0.5 * sin(w * 1.09 + side * 1.82)
      reach(l, side * (0.193 + 0.082 * sin(w)), 0.16 + 0.39 * u, 0.362 + 0.149 * sin(u * PI))
      return u > 0.74 ? 'grip' : 'relax'
    }
    if (h === 'wipe' && side > 0) {
      reach(l, p.x, p.y + 0.066, p.z - 0.062, 0.87)
      return 'relax'
    }
    if (h === 'stool') {
      reach(l, side * 0.107, 0.127, 0.286, 0.41)
      return 'relax'
    }
    if (h === 'attend' || h === 'thanks') return serverArm(a, l, reach)
    if (h === 'offer' || h === 'wipe') return spareArm(a, l, reach)
    if (h === 'wrap') {
      const age = a.tradeAge,
        work = 1 - smoothstep(age, 2.88, 3.6)
      if (tray(a.goods)) {
        const stir = side > 0 ? work : 0
        reach(
          l,
          p.x + side * 0.119 - 0.106 * stir,
          p.y - 0.038 + stir * (0.159 + 0.022 * cos(6 * w)),
          p.z - 0.046 + stir * 0.019 * sin(3 * w),
        )
        return 'grip'
      }
      if (side > 0) {
        reach(l, p.x + 0.039, p.y - 0.022, p.z - 0.075, -0.18)
        return sip(a.goods) || a.goods === 'ice' ? 'cup' : 'grip'
      }
      const height = sip(a.goods) || a.goods === 'ice' ? 0.124 : hang(a.goods) ? 0.039 : 0.151
      reach(
        l,
        p.x - 0.051 - 0.132 * (1 - work),
        p.y + height * work + 0.019 * sin(w * 5),
        p.z - 0.074 + 0.039 * cos(2 * w),
      )
      return 'relax'
    }
  }
  if (h === 'request' && side > 0) {
    reach(l, 0.108, 0.267 + 0.044 * cos(w * 2), 0.361 + 0.091 * sin(w))
    return 'relax'
  }
  return null
}
export function drawPurchase({ part, cyl, box, shell, ball }, a, t) {
  const g = a.goods
  const white = 0xfff9e5,
    paper = 0xf3d49f,
    red = 0xb73335,
    leaf = 0x488443,
    wood = 0xc98c50
  const stick = (h = 0.24) => cyl(wood, 0, 0.052, 0, 0.008, h, 0.008)
  if (a.hand === 'wipe') {
    shell(0xc5dfdd, 0, 0.008, 0, 0.171, 0.034, 0.115)
    return
  }
  if (tray(g)) {
    shell(paper, 0, -0.018, 0, 0.213, 0.031, 0.127)
    for (const d of [-1, 1]) {
      box(white, 0, -0.004, d * 0.061, 0.223, 0.045, 0.008, d * 0.28)
      box(white, d * 0.106, -0.004, 0, 0.008, 0.044, 0.128, 0, 0, -d * 0.37)
    }
    if (g === 'takoyaki') {
      const columns = a.pieces === 8 ? 4 : 3
      const remaining = Math.ceil((2 * columns * (a.portions ?? 5)) / 5)
      for (let i = 0; i < remaining; i++) {
        const x = ((i % columns) - (columns - 1) * 0.5) * (columns === 4 ? 0.05 : 0.059),
          z = i < columns ? -0.029 : 0.029
        ball(0xcd7834, x, 0.021, z, 0.056, 0.048, 0.056)
        ball(0x7c3422, x, 0.038, z, 0.048, 0.016, 0.042)
        for (const s of [-1, 1]) box(white, x + 0.009 * s, 0.047, z, 0.003, 0.002, 0.035, 0, 0.38, 0)
        ball(leaf, x, 0.049, z, 0.016, 0.004, 0.016)
      }
      cyl(wood, 0.08, 0.081, 0, 0.003, 0.128, 0.003, 0.29, 0, -0.38)
    } else {
      for (let i = 0; i < (22 * (a.portions ?? 5)) / 5; i++)
        part(
          'rim',
          i % 3 ? 0xba6421 : 0xe09646,
          0.059 * sin(5 * i),
          0.012 + 0.001 * i,
          0.032 * cos(i),
          0.091,
          0.041,
          0.064,
          PI * 0.5,
          i,
          0,
        )
      for (let i = 0; i < (6 * (a.portions ?? 5)) / 5; i++)
        box(i % 2 ? red : leaf, 0.058 * sin(i), 0.04, 0.03 * cos(i), 0.021, 0.005, 0.011, 0, i, 0)
      for (let i = 0; i < 2; i++) cyl(wood, -0.058 + i * 0.008, 0.079, 0, 0.005, 0.165, 0.005, -0.38, 0, 0.51)
    }
  } else if (g === 'ice') {
    cyl(white, 0, 0, 0, 0.105, 0.095, 0.105)
    cyl(0x2584b7, 0, 0.005, 0, 0.106, 0.041, 0.106)
    cyl(white, 0, 0.044, 0, 0.121, 0.012, 0.121)
    ball(0xffeee6, 0, 0.066, 0, 0.123, 0.102, 0.123)
    ball(0xf95167, 0, 0.094, 0, 0.11, 0.062, 0.112)
    cyl(0xf9d142, 0.043, 0.101, 0, 0.009, 0.158, 0.009, 0, 0, -0.29)
  } else if (sip(g)) {
    const latte = g === 'latte'
    cyl(latte ? white : 0xffd646, 0, 0, 0, 0.084, 0.144, 0.084)
    cyl(latte ? 0x145144 : 0xf7f1c9, 0, -0.002, 0, 0.085, 0.053, 0.085)
    cyl(latte ? 0x342c32 : white, 0, 0.072, 0, 0.095, 0.014, 0.095)
    for (const s of [-1, 1]) cyl(latte ? paper : 0xffb829, 0, 0, s * 0.044, 0.032, 0.004, 0.032, PI / 2)
    if (!latte) {
      cyl(0x24775d, -0.015, 0.123, 0, 0.007, 0.114, 0.007, 0, 0, 0.09)
      cyl(0xefac12, 0.034, 0.078, 0, 0.053, 0.009, 0.053, PI / 2)
      cyl(0xfff3a6, 0.034, 0.078, 0.005, 0.042, 0.003, 0.042, PI / 2)
    } else cyl(0x342c32, 0, 0.082, 0, 0.085, 0.01, 0.085)
  } else if (g === 'fish' || g === 'yoYo') {
    const dx = 0.033 * sin(4 * t + a.phase)
    cyl(red, dx * 0.5, -0.073, 0, 0.004, 0.152, 0.004, 0, 0, dx * 6.6)
    if (g === 'fish') {
      part('cone', 0x96dfe4, dx, -0.192, 0, 0.128, 0.12, 0.092)
      ball(0x50b7cd, dx, -0.236, 0, 0.124, 0.072, 0.088)
      for (const s of [-1, 1]) {
        ball(0xfc542c, dx - 0.009, -0.23, 0.042 * s, 0.055, 0.027, 0.012)
        part('cone', 0xf5794f, dx + 0.024, -0.23, 0.041 * s, 0.03, 0.029, 0.013, 0, 0, PI * 0.5)
      }
      cyl(red, dx, -0.155, 0, 0.035, 0.008, 0.032)
    } else {
      ball(0x447dca, dx, -0.218, 0, 0.152, 0.158, 0.152)
      for (let k = -1; k <= 1; k++)
        part(
          'rim',
          k ? 0xffdc70 : 0xef81ab,
          dx,
          -0.218 + k * 0.027,
          0,
          k ? 0.148 : 0.158,
          k ? 0.148 : 0.158,
          0.075,
          1.41,
          0.216 * k,
          0.37,
        )
    }
  } else {
    stick()
    if (g === 'apple') {
      ball(0xc9162c, 0, 0.109, 0, 0.105, 0.122, 0.107)
      ball(0xfff5de, -0.023, 0.133, 0.041, 0.018, 0.031, 0.009)
    }
    if (g === 'dango')
      for (let j = 0; j < (3 * (a.portions ?? 5)) / 5; j++)
        ball([0x95b46e, white, 0xffa3a7][j], 0, 0.065 + j * 0.045, 0, 0.049, 0.05, 0.049)
    if (g === 'corn') {
      cyl(0xe79918, 0, 0.136, 0, 0.066, 0.174, 0.066)
      for (let i = 0; i < 12; i++) cyl(i % 4 ? 0xffc330 : 0xffaa21, 0, 0.059 + i * 0.014, 0, 0.071, 0.012, 0.071)
      ball(0xffcb40, 0, 0.218, 0, 0.066, 0.052, 0.065)
    }
    if (g === 'candy')
      for (let i = 0; i < 7; i++)
        ball(
          i % 3 ? 0xffb8df : 0xffdef3,
          0.034 * sin(i * 3),
          0.115 + i * 0.019,
          0.033 * cos(i * 3),
          0.133,
          0.147,
          0.117,
        )
  }
}
