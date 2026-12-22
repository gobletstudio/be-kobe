import * as T from 'three'
const { sin, floor } = Math
const { smoothstep, lerp } = T.MathUtils

// Points are wrists in torso space, followed by finger and palm directions
// and the elbow pole. Each gesture can be reflected about the apron centre.
const keys = {
  down: [0.223, -0.106, 0.065, 0.06, -1, 0.16, -1, 0.04, 0.13, 0.28, -1, -1],
  fold: [0.078, 0.129, 0.208, -0.9, -0.43, 0.07, 0.04, 0.05, -1, 0.82, -1, -0.76],
  over: [0.074, 0.092, 0.245, -0.96, -0.21, -0.05, 0.19, -0.31, -1, 0.75, -1, -0.8],
  hip: [0.181, 0.081, 0.046, -0.32, -0.98, 0.12, -0.98, 0.28, -0.08, 1, -0.42, -0.88],
  bib: [0.092, 0.278, 0.195, -0.71, 0.73, 0.01, -0.22, 0.05, -1, 0.7, -1, -0.41],
  strap: [0.105, 0.337, 0.171, -0.24, 0.88, -0.12, -0.44, -0.25, -1, 0.69, -1, -0.47],
  wave: [0.32, 0.539, 0.213, 0.15, 0.98, 0.14, -0.09, -0.16, 1, 0.9, -1, -0.65],
  show: [0.346, 0.252, 0.326, 0.62, 0.14, 0.83, 0.1, 1, -0.13, 0.55, -1, -0.6],
  menu: [0.451, 0.348, 0.329, 0.81, 0.11, 0.42, -0.16, 1, 0.08, 0.68, -1, -0.72],
  low: [0.263, 0.167, 0.281, 0.42, -0.33, 0.8, 0.12, 1, 0.19, 0.82, -1, -0.7],
  high: [0.254, 0.409, 0.227, 0.29, 0.88, 0.48, -0.66, -0.24, 0.88, 0.6, -1, -0.6],
  chin: [0.086, 0.445, 0.223, -0.35, 0.91, -0.28, -0.68, -0.09, -0.75, 0.59, -1, -0.68],
  take: [0.123, 0.059, 0.294, -0.52, 0.71, 0.35, -0.7, -0.2, -0.46, 0.54, -1, -0.53],
  side: [0.207, 0.117, 0.027, -0.41, -0.54, -0.73, -0.9, 0.15, 0.07, 0.94, -0.53, 0.36],
  tie: [0.079, 0.13, -0.181, -0.86, -0.24, -0.33, -0.13, 0.13, 0.82, 0.87, -0.38, 0.22],
  pull: [0.173, 0.146, -0.181, -0.94, -0.19, -0.31, -0.18, 0.01, 0.96, 0.91, -0.41, 0.21],
  cap: [0.161, 0.132, 0.352, -0.51, 0.69, 0.27, -0.88, -0.24, -0.13, 0.85, -1, -0.42],
  lift: [0.163, 0.728, 0.327, -0.52, 0.55, -0.61, -0.85, 0.07, 0.25, 1, -0.63, -0.05],
  crown: [0.162, 0.81, 0.119, -0.42, 0.18, -0.85, -0.88, 0.08, 0.2, 1, -0.45, 0.48],
  brim: [0.151, 0.698, 0.11, -0.4, 0.23, -0.85, -0.83, 0.08, 0.3, 1, -0.68, 0.45],
}
const X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3(),
  M = new T.Matrix4()
function key(side, [x, y, z, fx, fy, fz, px, py, pz, ex, ey, ez]) {
  Y.set(-fx * side, -fy, -fz).normalize()
  Z.set(px * side, py, pz)
  X.crossVectors(Y, Z).normalize()
  Z.crossVectors(X, Y).normalize()
  return { x: x * side, y, z, ex, ey, ez, rot: new T.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)) }
}
const poses = [-1, 1].map((d) => Object.fromEntries(Object.entries(keys).map(([k, p]) => [k, key(d, p)])))
const qt = new T.Quaternion(),
  zw = new T.Quaternion(),
  axis = new T.Vector3(0, 0, 1)
function blend(l, reach, from, to, k, t = 0, arc = 0.29) {
  const mirror = poses[l.side > 0 ? 1 : 0],
    a = mirror[from],
    b = mirror[to]
  const x = lerp(a.x, b.x, k),
    y = lerp(a.y, b.y, k)
  const wave = to === 'wave' ? k * sin(10 * t) : 0
  // Arc the moving hand out around the apron and keep a soft elbow.
  reach(
    l,
    x + 0.017 * wave,
    y,
    lerp(a.z, b.z, k) + arc * k * (1 - k),
    0,
    lerp(a.ex, b.ex, k),
    lerp(a.ey, b.ey, k),
    lerp(a.ez, b.ez, k),
  )
  qt.copy(a.rot).slerp(b.rot, k)
  if (wave) qt.multiply(zw.setFromAxisAngle(axis, 0.24 * wave))
  l.wrist.quaternion.copy(l.shoulder.quaternion).multiply(l.elbow.quaternion).invert().multiply(qt)
  return to === 'wave' && k > 0.5 ? 'wave' : 'relax'
}

// One entrance cue, then a quiet stance with occasional changes. Each
// server has a lead hand and a different rhythm. Never wave on a loop.
const greeting = ['wave', 'bow', 'menu', 'bib', 'high', 'show', 'wave', 'bib', 'show', 'high', 'menu']
const waiting = [
  ['down', 'hip'],
  ['over', 'fold'],
  ['bib', 'down'],
  ['fold', 'over'],
  ['hip', 'down'],
  ['down', 'strap'],
  ['fold', 'down'],
  ['down', 'down'],
]
const moveSide = [1, -1, 1, 1, -1, 1, -1, 1, 1, -1, 1]
const envelope = (t, a, b, c, d) => smoothstep(t, a, b) * (1 - smoothstep(t, c, d))
// Reverse the same cloth and hand sequence when leaving. Negative arcs
// keep the wrists behind the waist while the bow is being tightened.
const changing = [
  [0, 'down'],
  [0.09, 'take'],
  [0.24, 'strap', 0.09],
  [0.31, 'bib', 0.06],
  [0.37, 'side', 0.08],
  [0.43, 'tie', -0.14],
  [0.49, 'pull', -0.1],
  [0.55, 'side', -0.16],
  [0.63, 'cap', 0.06],
  [0.765, 'lift', 0.05],
  [0.825, 'crown', 0.04],
  [0.89, 'brim', 0],
  [0.917, 'brim', 0],
  [1, 'down', 0.48],
]
export const changingClothes = (h) => h === 'dress' || h === 'undress'
export const atDoor = (h) => h === 'unlock' || h === 'lock' || h === 'opening' || h === 'closing' || h === 'shutter'
const turning = (h) => h === 'unlock' || h === 'lock'
const inverse = new T.Quaternion(),
  offset = new T.Vector3()
export function shiftPose(a, held, hip, body, head) {
  if (changingClothes(a.hand)) {
    const u = a.uniform,
      pick = envelope(u, 0, 0.09, 0.1, 0.23) + envelope(u, 0.51, 0.63, 0.64, 0.76)
    const tie = envelope(u, 0.29, 0.4, 0.5, 0.58),
      fit = envelope(u, 0.73, 0.82, 0.895, 0.965)
    body.rotation.x += 0.153 * pick + 0.069 * tie + 0.062 * fit
    body.rotation.y += 0.078 * tie * sin(u * 42)
    head.rotation.x = 0.062 + 0.362 * pick + 0.219 * tie + 0.136 * fit
    head.rotation.y = 0.086 * sin(u * 20) * tie
    // The work cap travels up in front of the face before it settles.
    const lift = smoothstep(u, 0.63, 0.765),
      back = smoothstep(u, 0.765, 0.825),
      fitHead = smoothstep(u, 0.825, 0.89)
    held.position.set(0, 0.058 + 0.593 * lift + 0.115 * back, 0.325 - 0.269 * back).lerp(head.position, fitHead)
    held.rotation.x = -0.18 + 0.18 * lift
    held.quaternion.slerp(head.quaternion, fitHead)
    return
  }
  const lock = turning(a.hand),
    shutter = a.hand === 'shutter',
    u = a.progress,
    h = a.handle
  const y = (h.y - a.floor) / a.height
  const touch = lock
    ? envelope(u, 0.04, 0.32, 0.72, 0.96)
    : shutter
      ? envelope(a.shift === 'lower' ? 1 - u : u, 0, 0.12, 0.56, 0.98)
      : a.shop.cafe
        ? envelope(u, 0, 0.13, 0.18, 0.43)
        : envelope(u, 0, 0.13, 0.86, 1) * (1 - smoothstep(a.openness, 0.5, 0.65))
  const c = Math.cos(a.yaw),
    s = sin(a.yaw),
    dx = h.x - a.x,
    dz = h.z - a.z
  const x = c * dx - s * dz,
    z = s * dx + c * dz
  const turn = lock ? (a.hand === 'unlock' ? -1 : 1) * envelope(u, 0.37, 0.51, 0.57, 0.69) : 0
  body.rotation.x += touch * (lock ? 0.116 : shutter ? 0.14 * (1.56 - y) : 0.069)
  body.rotation.y += touch * (shutter ? 0 : x * 0.48 + 0.119)
  head.rotation.x += shutter
    ? Math.max(-0.58, Math.min(0.26, 1.44 - y)) * envelope(u, 0, 0.17, 0.84, 1)
    : touch * (lock ? 0.26 : 0.129)
  head.rotation.y = touch * (Math.atan2(x, z) * 0.72 - body.rotation.y)
  // The origin is in the palm, with the key blade on its +Z axis.
  // Transform from the door into torso space after crouching and turning.
  inverse.copy(body.quaternion).invert()
  held.position.set(x / a.height, shutter ? Math.min(y, 1.68) : y, z / a.height).sub(hip.position)
  held.position.z -= lock ? 0.064 : 0
  held.position.applyQuaternion(inverse)
  offset.set(shutter ? 0 : -0.22, -0.159, 0.073)
  held.position.lerp(offset, 1 - touch)
  held.position.z += 0.26 * touch * (1 - touch)
  // After the spring takes the shutter, lower the open hand gradually.
  const lift = shutter ? smoothstep(y, 1.11, 1.74) : 0
  held.userData.contact = touch
  held.rotation.set(lerp(1.23, -1.12 * lift, touch), 0, turn * 1.13)
  held.quaternion.premultiply(inverse)
}
export function shiftArm(a, l, held, reach) {
  if (changingClothes(a.hand)) {
    const u = a.uniform + 0.009 * l.side * envelope(a.uniform, 0.28, 0.4, 0.51, 0.59)
    for (let i = 1; i < changing.length; i++) {
      const [end, to, arc] = changing[i],
        [start, from] = changing[i - 1]
      if (u > end) continue
      blend(l, reach, from, to, smoothstep(u, start, end), 0, arc)
      // Preserve the palm's roll, limiting the bend relative to this
      // forearm as the hands go around the hips and then past the ears.
      Y.set(0, -1, 0).applyQuaternion(l.wrist.quaternion)
      const bend = Math.acos(T.MathUtils.clamp(-Y.y, -1, 1))
      if (bend > 0.94) {
        qt.setFromUnitVectors(Y, Z.set(0, -1, 0))
        l.wrist.quaternion.premultiply(zw.identity().slerp(qt, 1 - 0.94 / bend))
      }
      return 'relax'
    }
  }
  const shutter = a.hand === 'shutter'
  if (!shutter && l.side > 0) return blend(l, reach, 'down', 'hip', 0.61 * sin(a.progress * Math.PI))
  const m = a.female ? 0.956 : 1.034,
    touch = held.userData.contact
  // Rotate the two grips around the horizontal rail rather than gripping
  // the sides of an invisible vertical handle.
  zw.setFromAxisAngle(axis, shutter ? -l.side * touch * Math.PI * 0.5 : 0)
  offset.set(l.side * 0.035 * m, 0, -0.078 * m).applyQuaternion(zw)
  if (shutter) offset.x += l.side * 0.16
  offset.applyQuaternion(held.quaternion).add(held.position)
  reach(l, offset.x, offset.y, offset.z, 0, 0.4, -1, -0.91)
  qt.copy(l.shoulder.quaternion).multiply(l.elbow.quaternion)
  l.wrist.quaternion.premultiply(qt).premultiply(zw).premultiply(held.quaternion).premultiply(qt.invert())
  return turning(a.hand) || (touch > 0.62 && (!shutter || a.handle.y / a.height < 1.68)) ? 'grip' : 'relax'
}
export function reception(a, body, head, t) {
  const id = a.shop.id,
    age = a.tradeAge,
    thanks = a.hand === 'thanks',
    customer = !!a.serving
  const s = thanks ? age - 5.7 : customer ? age : Math.max(0, t - a.welcomeAt)
  const lead = moveSide[id]
  const kind = thanks ? 'bow' : greeting[id]
  const intensity = envelope(s, 0, 0.4, kind === 'wave' ? 1.15 : 0.91, 1.6)
  const bow = kind === 'bow' ? (thanks ? 0.192 : 0.24) : kind === 'bib' ? 0.116 : 0.053
  const period = 4.2 + a.phase * 0.48
  const u = Math.max(0, s - 1.62) / period,
    stage = floor(u),
    k = smoothstep(u - stage, 0.01, 0.23)
  const row = (id + stage * 3 + 2 * Math.max(0, a.visits - 1)) % waiting.length
  const prior = stage ? (row + 5) % waiting.length : row
  const linger = !thanks && !customer && stage % 3 === 1 ? envelope(u - stage, 0.27, 0.41, 0.57, 0.75) : 0
  const action = linger ? ['chin', 'show', 'low'][id % 3] : kind
  const cue = linger || intensity
  const direction = (kind === 'menu' || kind === 'show' ? 0.255 : kind === 'wave' ? 0.083 : 0) * lead
  body.rotation.x += bow * intensity + 0.019 * sin(1.15 * t + a.phase)
  body.rotation.y += direction * cue
  body.rotation.z += lead * (0.03 * sin(t * 0.83 + a.phase) - 0.027 * cue)
  head.rotation.x = 0.016 + 0.046 * sin(0.92 * t + a.phase) + intensity * (kind === 'bow' ? 0.11 : 0.067)
  head.rotation.y = 0.072 * sin(1.18 * t + a.phase) + direction * cue * 0.68
  head.rotation.z = -lead * (0.042 * cue + 0.017 * sin(t * 1.5))
  a.reception = { row, prior, k, lead, action, cue, s }
}
export function serverArm(a, l, reach) {
  const { row, prior, k, lead, action, cue, s } = a.reception
  const slot = l.side === lead ? 0 : 1
  const neutral = waiting[row][slot]
  if (cue && action !== 'bow' && slot === 0) return blend(l, reach, neutral, action, cue, s)
  return blend(l, reach, waiting[prior][slot], neutral, k)
}
export function spareArm(a, l, reach) {
  const pose = a.shop.id % 3 === 0 ? 'hip' : a.shop.id % 3 === 1 ? 'fold' : 'down'
  return blend(l, reach, 'down', pose, 1)
}
