import * as T from 'three'

const { sin, cos, PI, floor, max, min, sqrt } = Math
const { lerp, smoothstep, clamp } = T.MathUtils
const down = new T.Vector3(),
  front = new T.Vector3(),
  across = new T.Vector3(),
  basis = new T.Matrix4()
function orientation(fx, fy, fz, px, py, pz) {
  // Fingers run along local -Y, the palm faces +Z. Use the projected
  // palm normal to avoid pronation changing as the elbow bends.
  down.set(-fx, -fy, -fz).normalize()
  front.set(px, py, pz)
  across.crossVectors(down, front).normalize()
  front.crossVectors(across, down)
  return new T.Quaternion().setFromRotationMatrix(basis.makeBasis(across, down, front))
}
// Wrist position in torso space, direction of fingers and palm, grip, elbow pole.
// Mirroring here gives matching handedness and leaves left/right poses independent.
const targets = {
  fall: [214, -114, 52, 0.02, -1, 0.25, -1, 0, 0.1, 'relax', 0.22, -1, -0.98],
  side: [156, 149, 93, -0.45, -1, 0.12, -0.85, 0, -0.72, 'relax', 1, -0.2, -0.7],
  peace: [225, 512, 166, -0.1, 1, 0.06, -0.28, 0, 1, 'peace', 0.75, -1, 0.22],
  wave: [349, 608, 117, 0.28, 1, 0.01, -0.26, 0, 1, 'wave', 0.87, -1, 0.39],
  reach: [485, 864, 111, 0.5, 1, 0.14, -0.1, 0, 1, 'wave', 0.81, -1, 0.24],
  wing: [676, 328, 114, 1, -0.16, 0.12, 0.07, -1, 0.46, 'wave', 0.26, -0.5, -0.95],
  lift: [644, 651, 109, 0.83, 0.46, 0.14, -0.2, 0.21, 1, 'wave', 0.42, -1, 0.24],
  point: [277, 941, 151, 0.2, 1, 0.2, -0.68, 0.1, 0.58, 'point', 0.93, -1, 0.19],
  cheer: [303, 480, 206, 0.3, 1, 0.39, -0.76, 0.05, 0.3, 'grip', 0.35, -1, 0.18],
  punch: [182, 964, 102, 0.2, 1, 0.06, -0.67, -0.1, 0.9, 'grip', 0.81, -1, 0.25],
  cheek: [121, 492, 139, -0.47, 0.94, -0.34, -0.76, 0.01, -0.72, 'relax', 0.31, -1, 0.12],
  collar: [93, 368, 167, -0.68, 0.72, -0.13, -0.61, 0.1, -1, 'relax', 1, -1, 0.0],
  present: [323, 323, 253, 0.78, 0.09, 0.86, -0.18, 1, 0.09, 'wave', 0.75, -0.65, -0.38],
  lowV: [359, 176, 238, 0.84, -0.85, 0.38, 0.12, -0.1, 1, 'peace', 0.5, -1, -0.5],
  shade: [163, 723, 164, -1, 0.09, 0.01, -0.01, -1, 0.16, 'wave', 1, -0.13, 0.43],
  upV: [408, 908, 115, 0.46, 1, 0.1, -0.21, 0, 1, 'peace', 0.87, -1, 0.23],
  heart: [95, 398, 190, -0.78, 0.63, -0.06, -0.5, 0, -1, 'heart', 1, -1, 0.12],
  chin: [90, 476, 143, -0.88, 0.33, -0.23, -0.12, 1, 0.08, 'relax', 0.55, -1, 0.2],
  pointSide: [636, 528, 163, 1, 0.18, 0.3, 0.05, -0.83, 0.29, 'point', 0, -1, -0.3],
  salute: [184, 604, 158, -0.8, 0.69, -0.1, -0.12, -1, 0.45, 'wave', 1, -0.1, 0.32],
}
function target(side, [x, y, z, fx, fy, fz, px, py, pz, hand, ex, ey, ez]) {
  return {
    x: side * x * 0.001,
    y: y * 0.001,
    z: z * 0.001,
    rot: orientation(side * fx, fy, fz, side * px, py, pz),
    hand,
    ex,
    ey,
    ez,
  }
}
// Name, hands (-X, +X), weight shift, turn, tilt, chin, stance width,
// forward swing of the free foot and extra knee flexion.
const shots = [
  ['海风比耶', 'fall', 'peace', 0.039, 0.1, 0.134, 0.01, 0.108, 0.07, 0.002],
  ['双手比耶', 'peace', 'peace', -0.032, -0.05, -0.146, 0.012, 0.095, 0.09, 0.011],
  ['大步招手', 'wave', 'side', 0.088, 0.23, 0.052, -0.023, 0.176, 0.18, 0.021],
  ['展翅', 'wing', 'wing', 0.042, 0.07, 0.126, -0.065, 0.17, 0.133, 0.016],
  ['双手叉腰', 'side', 'side', -0.057, -0.31, 0.045, 0.057, 0.182, 0.06, 0.01],
  ['仰望天空', 'point', 'fall', 0.065, -0.16, 0.069, -0.28, 0.145, 0.14, 0.021],
  ['双拳打气', 'cheer', 'cheer', -0.044, -0.07, -0.118, 0.043, 0.13, 0.126, 0.036],
  ['托腮微笑', 'cheek', 'fall', -0.048, -0.22, -0.158, 0.078, 0.105, 0.099, 0.012],
  ['双手捧脸', 'cheek', 'cheek', 0.034, 0.04, 0.106, 0.098, 0.075, 0.07, 0.011],
  ['遮阳眺望', 'fall', 'shade', 0.057, 0.24, -0.025, -0.073, 0.162, 0.171, 0.028],
  ['迎风伸展', 'reach', 'reach', -0.028, -0.046, -0.089, -0.169, 0.135, 0.09, 0.004],
  ['捧出海港', 'present', 'collar', 0.028, 0.34, -0.102, 0.031, 0.141, 0.109, 0.015],
  ['高举胜利', 'upV', 'side', 0.083, 0.081, 0.125, -0.054, 0.16, 0.153, 0.025],
  ['胸前比心', 'heart', 'heart', -0.059, -0.289, -0.061, 0.068, 0.102, 0.098, 0.014],
  ['元气挥拳', 'punch', 'cheer', -0.072, -0.045, 0.168, -0.056, 0.166, 0.12, 0.012],
  ['俏皮敬礼', 'side', 'salute', -0.037, -0.124, 0.09, 0.018, 0.101, 0.13, 0.023],
  ['手指远方', 'collar', 'pointSide', 0.059, -0.342, -0.053, -0.041, 0.161, 0.136, 0.014],
  ['侧身低位耶', 'lowV', 'peace', -0.093, -0.31, -0.143, 0.06, 0.143, 0.191, 0.027],
  ['张开拥抱', 'lift', 'lift', 0.007, 0.161, -0.113, -0.094, 0.171, 0.074, 0.01],
  ['一手托下巴', 'chin', 'side', -0.045, 0.23, -0.158, 0.051, 0.08, 0.106, 0.018],
].map(([name, left, right, shift, yaw, tilt, chin, width, step, flex]) => ({
  name,
  arms: [target(-1, targets[left]), target(1, targets[right])],
  shift,
  yaw,
  tilt,
  chin,
  width,
  step,
  flex,
}))
export const photoNames = shots.map((s) => s.name)
export const defaultGait = { stride: 1, swing: 1, bob: 1, lean: 0, spread: 1 }

// A step phase is distance travelled, one revolution per stride. During
// support the contact point stays still as the pelvis passes over it.
// The swing foot returns on a longer arc, with a delayed heel recovery.
export function plantFeet(a, limbs, hip, gait, run, robe) {
  const amount = a.walk,
    angle = a.step
  const length =
    a.kind === 'staff'
      ? (2 * PI) / (5.41 * a.height * 0.76)
      : (run ? 1.87 : a.kind === 'festival' ? 0.99 : 1.4) * gait.stride
  const stance = run ? 0.36 : 0.57
  const phase = angle / (PI * 2)
  const width = (run ? 0.058 : robe ? 0.077 : 0.083) * gait.spread
  const yaw = hip.rotation.y,
    c = cos(yaw),
    s = sin(yaw)
  hip.position.x += amount * (run ? 0.012 : 0.027) * sin(angle + 0.06) * gait.spread
  const load = cos(2 * angle - (run ? 1.92 : 0.42))
  const level = run
    ? 0.842 - 0.032 * gait.bob * load
    : robe
      ? 0.872 - 0.016 * gait.bob * load
      : 0.861 - 0.025 * gait.bob * load
  hip.position.y = lerp(0.902, level, amount)
  for (const { side, thigh, plant } of limbs) {
    const f = (phase + (side < 0 ? 0.5 : 0)) % 1
    const u = max(0, (f - stance) / (1 - stance)),
      swing = sin(PI * u)
    const q = u - (run ? 0.106 : 0.032) * swing
    const advance = q * q * (3 - 2 * q)
    const heel = run ? -0.096 : robe ? -0.102 : -0.183
    const push = run ? 0.625 : robe ? 0.225 : 0.427
    const catchFoot = 1 - smoothstep(f, 0, run ? 0.044 : 0.088)
    const pitch =
      amount *
      (heel * (catchFoot + smoothstep(u, 0.68, 0.921)) +
        push * smoothstep(f, stance * 0.64, stance) * (1 - smoothstep(u, 0.33, 0.755)) +
        (run ? 0.483 : robe ? 0.075 : 0.19) * sin(PI * min(1, u * 1.43)))
    const lift =
      amount * gait.bob * (run ? 0.255 : robe ? 0.041 : 0.067) * swing ** 1.5 * (1 + (run ? 0.31 : 0.21) * cos(PI * u))
    // Roll over the heel and then the forefoot without driving the
    // toes through the path, even when the heel is already off the ground.
    const pivot = pitch < 0 ? -0.072 : 0.154
    const cp = cos(pitch),
      sp = sin(pitch)
    const rollZ = (pivot * (1 - cp) + 0.0826 * sp) * (1 - smoothstep(u, 0, 0.32) + smoothstep(u, 0.73, 1))
    const z = lerp(side * 0.038, length * (stance * 0.472 - f + advance), amount) + rollZ
    const x = side * lerp(0.106, width + 0.012 * swing, amount) - hip.position.x
    plant.x = x * c - z * s - thigh.position.x
    plant.z = x * s + z * c
    plant.y = 0.0826 * cp + pivot * sp + lift
    plant.pitch = pitch
    // Cap the pelvis once for both legs. Keep a little knee bend on
    // extension, rather than letting the later leg pull the earlier one up.
    hip.position.y = min(hip.position.y, plant.y + sqrt(max(0, 0.823 ** 2 - plant.x ** 2 - plant.z ** 2)))
  }
}

const q = new T.Quaternion(),
  inverse = new T.Quaternion(),
  point = new T.Vector3()
function aimHand(l, r) {
  l.wrist.quaternion.copy(l.shoulder.quaternion).multiply(l.elbow.quaternion).invert().multiply(r)
}
// A seated neighbour lifts a fist before revealing rock, scissors or paper.
const signs = [-1,1].map(side => [
  orientation(side*.14,.79,.58,-side*.53,-.26,.68),
  orientation(side*.08,1,.23,side*.64,0,.68),
  orientation(side*.03,1,.18,side*.74,0,.65),
])
export function playSign(l, contact, t, reach) {
  const age = max(0,t-contact.thrown)
  const lift = sin(PI*min(1,age/.36))
  const open = smoothstep(age,.14,.33)
  const shape = signs[l.side>0?1:0]
  reach(l,l.side*(.31-.035*lift),.425+.09*lift+.009*sin(age*4),.267-.074*lift,0,.26,-1,-.18)
  aimHand(l,q.copy(shape[0]).slerp(shape[contact.sign],open))
  return open<.52?'grip':['grip','peace','wave'][contact.sign]
}
// A photographer dips the camera while the subject changes pose. Both actors
// sample the same event clock. At t=2s, photoPose selects a specific key pose.
export function shutter(age) {
  const x = age % 6.6
  return smoothstep(x, 0.22, 1.43) * (1 - smoothstep(x, 4.91, 6.34))
}
export function photoKey(a, t) {
  const age = max(0, a.photoAge ?? t - (a.handStart ?? t)),
    k = floor(age / 6.6)
  // Consecutive groups start seven slots apart. A three-slot advance
  // inside a session gives the next group a different set of poses.
  const index = ((a.photoPose ?? 0) + k * 3) % 20
  return { p: shots[k === 0 ? index : (index + 17) % 20], n: shots[index], blend: smoothstep(age % 6.6, 0, 1.07), age }
}
export function photoBody({ p, n, blend: b, age }, hip, body, head) {
  const breathe = sin(age * 2.2),
    sway = sin(age * 1.63),
    shift = lerp(p.shift, n.shift, b)
  const width = lerp(p.width, n.width, b),
    step = lerp(p.step, n.step, b)
  hip.position.x = shift + 0.004 * sway
  hip.position.y = 0.894 - 0.003 * breathe - lerp(p.flex, n.flex, b)
  hip.rotation.y = -0.049 * shift
  body.rotation.y = lerp(p.yaw, n.yaw, b) + 0.022 * sway
  body.rotation.x = 0.018 + 0.034 * lerp(p.chin, n.chin, b) + 0.008 * breathe
  body.rotation.z = shift * 0.53 + 0.014 * sway
  head.rotation.y = -body.rotation.y * 0.93 + 0.017 * sin(age * 2.36)
  head.rotation.x = lerp(p.chin, n.chin, b) + 0.011 * breathe
  head.rotation.z = lerp(p.tilt, n.tilt, b) + 0.019 * sin(age * 1.67)
  // Plant the bearing foot. The other leg flexes when weight moves across.
  for (let side of [-1, 1]) {
    const dx = side * width - hip.position.x - side * 0.077,
      dz = side * step * clamp(shift * 11, -1, 1)
    hip.position.y = min(hip.position.y, 0.083 + sqrt(0.826 ** 2 - dx * dx - dz * dz))
  }
  return { width, step: step * clamp(shift * 11, -1, 1) }
}
export function photoArm(l, { p, n, blend: b, age }, reach) {
  const j = l.side > 0 ? 1 : 0,
    from = p.arms[j],
    to = n.arms[j],
    hand = b < 0.5 ? from.hand : to.hand
  const x = lerp(from.x, to.x, b) + (hand === 'wave' ? 0.016 : 0.002) * sin(age * 3.86),
    y = lerp(from.y, to.y, b) + 0.004 * sin(age * 1.72 + l.side)
  // A forward arc keeps a rising wrist away from the torso and hair.
  const z = lerp(from.z, to.z, b) + 0.158 * 4 * b * (1 - b) * min(1, Math.abs(from.y - to.y) * 1.8)
  reach(l, x, y, z, 0, lerp(from.ex, to.ex, b), lerp(from.ey, to.ey, b), lerp(from.ez, to.ez, b))
  q.copy(from.rot).slerp(to.rot, b)
  if (hand === 'wave' && y > 0.5 && Math.abs(x) > 0.3)
    q.multiply(waveTurn.setFromAxisAngle(axisZ, 0.15 * sin(5 * age + l.side)))
  aimHand(l, q)
  return hand
}
const waveTurn = new T.Quaternion(),
  axisZ = new T.Vector3(0, 0, 1)

// Lean, tilt, foot separation, ankle stagger, feet ahead of seat,
// hand placement, and knee direction. Mirror once per occupant.
const rests = [
  [0.04, 0.025, 0.1, 0.026, 0.464, 0, 0],
  [0.205, -0.043, 0.171, 0.106, 0.429, 1, 0.034],
  [-0.142, 0.054, 0.089, 0.127, 0.517, 2, -0.053],
  [0.157, -0.052, 0.087, 0.076, 0.356, 3, 0.096],
  [-0.124, -0.035, 0.127, 0.154, 0.504, 0, 0.017],
  [0.164, 0.025, 0.079, 0.081, 0.427, 2, -0.124],
  [0.067, -0.046, 0.189, 0.053, 0.483, 3, 0.021],
  [0.006, 0.048, 0.076, 0.063, 0.53, 1, -0.074],
]
export function seatedBody(a, t, body, head, hip, seat, ground) {
  const ph = a.phase,
    elapsed = max(0, t - (a.start ?? 0)) + ph,
    span = 6.48 + ph * 0.39
  const stage = floor(elapsed / span),
    mix = smoothstep(elapsed % span, 0.24, 1.86)
  const id = (a.id * 5 + a.style + stage * 3) % rests.length
  const p = rests[stage ? (id + 5) % 8 : id],
    n = rests[id]
  const s = (a.id + a.style) % 2 ? 1 : -1
  const pitch = lerp(p[0], n[0], mix) * seat * (ground ? 0.56 : a.slot?.chair ? 0.58 : 1)
  const sw = sin(t * 0.91 + ph)
  body.rotation.x += pitch + 0.016 * sw * seat
  body.rotation.z += (lerp(p[1], n[1], mix) * s + 0.008 * sw) * seat
  head.rotation.x -= pitch * 0.69
  head.rotation.z -= body.rotation.z * 0.48
  if (!a.hand || a.hand === 'music') head.rotation.y += 0.115 * seat * sin(t * 0.56 + ph)
  hip.position.y += seat * (ground ? 0.004 : 0.015)
  // Lift the foot slightly while it changes its resting place.
  const transfer = 4 * mix * (1 - mix)
  const robe = a.kimono >= 0
  const rest = { p, n, mix, s, seat, ground, transfer, robe, mode: 0 }
  if (ground) {
    const slot = a.rise ?? a.slot
    const mode = floorStyle(a)
    rest.mode = mode
    if (mode !== 0) {
      const angle = [0, -0.01, 0.046, -0.105, -0.16, -0.094][mode]
      body.rotation.x += seat * angle
      head.rotation.x -= seat * angle * 0.87
      if (mode === 1) body.rotation.z += seat * s * 0.118
      if (mode === 3) body.rotation.y *= 0.78
      hip.position.y -= seat * 0.067
      if (slot?.kind === 'mat')
        hip.position.z -= seat * (mode === 4 ? 0.251 : mode === 5 ? 0.188 : robe && mode === 3 ? 0.173 : 0.047)
    }
    rest.height = hip.position.y
  }
  return rest
}
// Keep the arrangement stable throughout a visit and give neighbours
// different silhouettes. The centre of a poker game stays clear.
export function floorStyle(a) {
  const slot = a.rise ?? a.slot
  if (slot?.kind === 'cards') return [2, 1, 0, 2][(Math.round((slot.yaw * 2) / PI) + slot.mat) % 4]
  if (slot?.kind !== 'mat') return 0
  const base = slot.mat * 3 + floor(slot.mat / 2) + (a.generation ?? 0)
  // The host reaches over the tray in front. Keep shoes tucked away
  // throughout the visit so that resting feet never run into the dishes.
  if (slot.first) return [0, 2, 0, 1][base % 4]
  // Keep outstretched legs in the clear at the front of a four-person mat.
  const n =
    slot.groupSize === 4 ? (base % 2 ? [1, 2, 3, 4] : [0, 3, 4, 2])[slot.place] : (base + slot.place * 2 + 1) % 6
  return a.kimono >= 0 && n === 5 ? 1 : n
}
const axisDown = new T.Vector3(0, -1, 0),
  bend = new T.Quaternion(),
  sole = new T.Quaternion()
const leg = new T.Vector3(),
  reachFoot = new T.Vector3(),
  kneeWorld = new T.Vector3(),
  ankleWorld = new T.Euler()
export function floorLeg(l, rest) {
  const { s, mode, seat } = rest
  const { side, thigh, knee, ankle } = l
  const j = side * s,
    d = j > 0 ? 1 : 0
  // The thigh and shin have fixed lengths. The direction of the knee
  // and the foot's final attitude are solved separately in pelvis space.
  let tx,
    ty,
    kx,
    ky,
    kz,
    pitch = 0,
    yaw = 0,
    roll = 0
  if (mode === 0) {
    tx = side * (rest.robe ? 0.013 : 0.049)
    ty = -0.098
    kx = -side * (rest.robe ? 0.011 : 0.033)
    ky = 0.055
    kz = -1
    yaw = side * 0.18
    pitch = 2.155
  } else if (mode === 1) {
    tx = (rest.robe ? 0.112 : 0.147) * s
    ty = -0.016 + d * 0.008
    kx = -s * (rest.robe ? 0.227 : 0.265)
    ky = 0.005 - ty
    kz = -1
    yaw = -s * (rest.robe ? 2.93 : 2.59)
    pitch = -0.064
    roll = s * 0.84
  } else if (mode === 2) {
    // One shin passes in front of the other. Each shoe rests on its
    // outer edge with the instep towards its own knee.
    tx = side * (rest.robe ? (d ? 0.197 : 0.171) : d ? 0.263 : 0.241)
    ty = rest.robe ? (d ? 0.031 : 0.073) : d ? 0.124 : 0.193
    kz = rest.robe ? (d ? 0.065 : -0.133) : d ? 0.162 : -0.082
    ky = -0.001 - ty
    kx = -side
    yaw = -side * (d ? (rest.robe ? 2.16 : 2.43) : 0.688)
    pitch = -0.068
    roll = side * (d ? 1.24 : -1.115)
  } else if (mode === 3) {
    tx = side * 0.019
    ty = rest.robe ? 0.212 + j * 0.035 : 0.352 + j * 0.019
    kx = side
    kz = 1
    ky = -0.013 - ty
    yaw = side * 0.079
    if (rest.robe) pitch = d ? -0.132 : -0.376
  } else {
    // A braced knee, or both feet resting forward with heels on the mat.
    tx = side * 0.024
    ty = d ? (mode === 5 ? 0.339 : 0.094) : 0.017
    ky = 0.012 - ty
    kx = side
    kz = 1
    yaw = side * 0.183
    pitch = mode === 5 && d ? -0.28 : -1.21
  }
  const tz = sqrt(0.415 ** 2 - tx * tx - ty * ty)
  if (mode <= 2) {
    if (mode <= 1) kz = -sqrt(0.412 ** 2 - kx * kx - ky * ky)
    else kx = -side * sqrt(0.412 ** 2 - kz * kz - ky * ky)
  } else {
    kx = side * 0.014
    kz = sqrt(0.412 ** 2 - kx * kx - ky * ky)
  }
  // Blend the ankle target, not independent bone rotations. This keeps
  // the shoes close to the ground as the pelvis rises from a folded pose.
  leg.set(tx, ty, tz)
  reachFoot.set(tx + kx, ty + ky, tz + kz)
  if (seat < 1) {
    const ease = smoothstep(seat, 0.06, 0.98),
      support = mode === 0 ? 0.168 : 0.101
    pitch *= ease
    yaw = lerp(side * 0.107, yaw, ease)
    roll *= ease
    const soleY =
      0.0826 * max(0, cos(roll) * cos(pitch)) +
      0.055 * Math.abs(sin(roll) * cos(pitch)) +
      (pitch < 0 ? -0.072 : 0.154) * sin(pitch)
    const lift = 0.011 * sin(PI * seat)
    reachFoot.set(
      lerp(side * 0.106 - thigh.position.x, reachFoot.x, ease),
      max(lerp(0.0826, support + reachFoot.y, ease), soleY) + lift - rest.height,
      lerp(side * 0.038, reachFoot.z, ease),
    )
    const len = clamp(reachFoot.length(), 0.008, 0.82699)
    const mid = (len * len + 0.415 ** 2 - 0.412 ** 2) / (2 * len)
    reachFoot.setLength(len)
    leg.set(tx * ease, ty * ease, lerp(0.415, tz, ease))
    leg
      .addScaledVector(reachFoot, -leg.dot(reachFoot) / (len * len))
      .setLength(sqrt(max(0, 0.415 ** 2 - mid * mid)))
      .addScaledVector(reachFoot, mid / len)
  }
  reachFoot.sub(leg)
  thigh.quaternion.setFromUnitVectors(axisDown, leg.normalize())
  bend.setFromUnitVectors(axisDown, reachFoot.normalize())
  bend.premultiply(sole.copy(thigh.quaternion).invert())
  knee.quaternion.copy(bend)
  sole.copy(thigh.quaternion).multiply(knee.quaternion).invert()
  bend.setFromEuler(ankleWorld.set(pitch, yaw, roll, 'YXZ')).premultiply(sole)
  ankle.quaternion.copy(bend)
}
export function lapProp(rest, held, hand) {
  if (rest.mode === 2 && hand === 'cards') held.position.y += 0.054 * rest.seat
  if (rest.mode !== 3 && rest.mode !== 5) return
  if (rest.mode === 3 && rest.robe) {
    held.position.y += rest.seat * max(0, 0.411 - held.position.y)
    return
  }
  const y = hand === 'cards' ? 0.35 : hand === 'book' || hand === 'news' ? 0.543 : 0.498
  held.position.y += rest.seat * max(0, y - held.position.y)
}
export function seatedFoot(rest, l, size) {
  const { p, n, mix: b, s, transfer, robe } = rest
  const j = l.side * s
  const x = l.side * lerp(p[2], n[2], b) + s * lerp(p[6], n[6], b)
  const z = lerp(p[4] + j * p[3], n[4] + j * n[3], b)
  const ankleY = max(0.0826, 0.458 / size - 0.403) + 0.029 * transfer * (j > 0 ? b : 1 - b)
  const factor = robe ? 0.47 : 1
  const shoeX = lerp(0.086 * l.side, x, factor),
    shoeZ = lerp(0.462, z, factor)
  return {
    x: shoeX,
    z: shoeZ,
    y: ankleY,
    turn: l.side * 0.093 + s * lerp(p[6], n[6], b) * 1.4 * factor,
    yaw: 0.72 * Math.atan2(shoeX - l.thigh.position.x, shoeZ),
  }
}
const flat = orientation(0, 0.112, 1, 0, -1, 0.05)
const typingPalm = [-1, 1].map((d) => orientation(-0.23 * d, 0.018, 1, 0, -1, 0))
// The key bed stays fixed on the cafe table. Convert the wrist target back
// into torso space after the guest has leaned in or looked up to reply.
export function typingArm(l, a, hip, body, reach, t) {
  const s = l.side, size = a.height
  const beat = t * (s < 0 ? 17.6 : 21.1) + a.phase
  const pause = a.conversation?.end > t ? 1 : smoothstep(sin(t * 1.27 + a.phase), .48, .83)
  const tap = (1 - pause) * (.5 + .5 * cos(beat))
  const track = s < 0 ? pause : 0
  inverse.copy(body.quaternion).invert()
  point.set(
    s * (.095 + .012 * sin(beat * .19) - .034 * track),
    1.046 - a.floor + (.052 - .011 * tap) * size,
    .48 - .138 * size + .014 * cos(.12 * beat) - .068 * track,
  ).divideScalar(size).sub(hip.position).applyQuaternion(inverse)
  reach(l, point.x, point.y, point.z, 0, .34, -.9, -.58)
  aimHand(l, q.copy(typingPalm[s > 0 ? 1 : 0]).premultiply(inverse))
}
const leftPalm = [-1, 1].map((d) => orientation(-0.29 * d, 0.071, 0.97, -0.14 * d, -1, 0.14))
const folded = [-1, 1].map((d) => orientation(-0.96 * d, 0.126, 0.24, -0.09 * d, -1, 0.14))
function handRest(row, s, ground, side, knee) {
  const set = row[5],
    j = side * s,
    base = side > 0 ? 1 : 0
  // Both hands may rest across the lap, one folded over the other.
  if (set === 2 || (set === 1 && j < 0)) {
    return {
      x: side * 0.088,
      y: (ground ? 0.118 : 0.103 + knee.y * 0.59) + (set === 2 && j < 0 ? 0.039 : 0),
      z: 0.215,
      r: folded[base],
    }
  }
  const x = ground ? side * 0.121 : lerp(side * 0.081, knee.x, 0.69) + (set === 3 ? 0.031 * side : 0)
  const z = set === 3 && j > 0 ? 0.14 : 0.218
  return { x, y: ground ? 0.108 : 0.094 + (knee.y * (z + 0.062)) / 0.414, z, r: set === 3 ? leftPalm[base] : flat }
}
const kneePos = new T.Vector3()
const oldArm = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
export function seatedArm(l, rest, body, reach) {
  const { p, n, mix: b, s, seat, ground, transfer } = rest
  kneePos.copy(l.knee.position).applyQuaternion(l.thigh.quaternion).add(l.thigh.position)
  kneePos.y = clamp(kneePos.y, -0.135, 0.045)
  const a = handRest(p, s, ground, l.side, kneePos),
    z = handRest(n, s, ground, l.side, kneePos)
  inverse.copy(body.quaternion).invert()
  point.set(
    lerp(a.x, z.x, b),
    lerp(a.y, z.y, b) + 0.025 * transfer + (rest.robe && !ground ? 0.033 : 0),
    lerp(a.z, z.z, b),
  )
  q.copy(a.r).slerp(z.r, b)
  if (ground && rest.robe && rest.mode === 0) point.y -= 0.033
  if (ground && rest.mode) {
    kneeWorld.copy(l.knee.position).applyQuaternion(l.thigh.quaternion).add(l.thigh.position)
    const braced = (rest.mode === 4 || rest.mode === 1) && l.side * s < 0
    if (rest.mode === 3 && rest.robe) {
      const tuck = l.side * s > 0
      point.set(l.side * (tuck ? 0.124 : 0.148), kneeWorld.y + 0.103, kneeWorld.z - (tuck ? 0.036 : 0.045))
      q.copy((tuck ? folded : leftPalm)[l.side > 0 ? 1 : 0])
    } else if (rest.mode === 3) {
      point.set(l.side * 0.147, kneeWorld.y + 0.081, kneeWorld.z + 0.008)
      q.copy(folded[l.side > 0 ? 1 : 0])
    } else if (braced) {
      point.set(l.side * 0.309, -0.06, rest.robe ? -0.212 : -0.164)
      q.copy(support[l.side > 0 ? 1 : 0])
    } else {
      point.set(
        kneeWorld.x * 0.766 + l.side * 0.018,
        0.097 + 0.68 * kneeWorld.y + (rest.robe && rest.mode !== 1 ? 0.034 : 0),
        kneeWorld.z * 0.627,
      )
      if (rest.mode === 2 && rest.robe) {
        point.x *= 0.83
        point.z += 0.024
      }
      if (rest.mode === 5 && l.side * s > 0) point.set(kneeWorld.x + 0.035 * l.side, kneeWorld.y + 0.082, kneeWorld.z)
      q.copy(leftPalm[l.side > 0 ? 1 : 0])
    }
    if (!braced) {
      // Shift one relaxed hand at a time while the other stays supported.
      const step = clamp(2 * b - (s * l.side > 0 ? 1 : 0), 0, 1)
      const move = lerp(p[5], n[5], step) / 3
      const offset = move - 0.5
      point.x += offset * 0.049 * l.side
      point.y += 0.084 * step * (1 - step)
      point.z += offset * 0.064 * s * l.side
      q.slerp(folded[l.side > 0 ? 1 : 0], 0.52 * move)
    }
  }
  point.applyQuaternion(inverse)
  if (seat < 1) {
    oldArm[0].copy(l.shoulder.quaternion)
    oldArm[1].copy(l.elbow.quaternion)
    oldArm[2].copy(l.wrist.quaternion)
  }
  if (rest.mode === 3 || (rest.mode === 5 && l.side * s > 0)) reach(l, point.x, point.y, point.z, 0, 0.52, -1, 0.22)
  else reach(l, point.x, point.y, point.z, 0, 0.56, -0.56, -1)
  aimHand(l, q.premultiply(inverse))
  if (seat < 1) {
    l.shoulder.quaternion.slerp(oldArm[0], 1 - seat)
    l.elbow.quaternion.slerp(oldArm[1], 1 - seat)
    l.wrist.quaternion.slerp(oldArm[2], 1 - seat)
  }
}
const support = [-1, 1].map((d) => orientation(0.42 * d, 0.097, -1, 0, -1, 0))
