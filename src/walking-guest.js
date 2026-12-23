import * as T from 'three'
import { drawPurchase } from './purchases.js'
import { quarters } from './bites.js'
import { bikeFit, pedalPoint } from './cycling.js'
import { handShape } from './hands.js'
import { cupHand, drinkLift } from './grip-hand.js'
import { makeGait } from './gait.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const { sin, cos, PI, atan2, acos, hypot, sqrt } = Math
const { smoothstep, clamp } = T.MathUtils

// Creased trousers and low leather shoes. All rings on a given shoe follow
// the ankle, including the projecting welt and the raised heel counter.
export function tailorLeg(loft, s) {
  const x = s * 0.092
  loft(
    0x303541,
    [
      [0.085, 0.05, 0.054, x, 0, 0.62],
      [0.094, 0.061, 0.068, x, 0.007, 0.87],
      [0.109, 0.062, 0.072, x, 0.011, 1],
      [0.13, 0.059, 0.061, x, 0.004, 0.72],
      [0.15, 0.057, 0.064, x, 0, 1],
      [0.267, 0.063, 0.073, x, -0.008],
      [0.354, 0.066, 0.074, x, -0.005],
      [0.421, 0.063, 0.068, x, 0.004],
      [0.459, 0.069, 0.071, x, 0.007, 0.78],
      [0.476, 0.068, 0.069, x, 0.009, 1],
      [0.492, 0.072, 0.075, x, 0.005],
      [0.536, 0.069, 0.074, x, 0],
      [0.677, 0.077, 0.084, x, 0],
      [0.758, 0.081, 0.091, x * 0.92, 0],
      [0.84, 0.074, 0.078, x * 0.81, 0],
      [0.896, 0.076, 0.079, x * 0.88, 0],
    ],
    32,
  )
}

export function tailorFeet(loft, s, socks) {
  const x = s * 0.092
  if (socks) {
    loft(0xd3d8df, [
      [0.013, 0.001, 0.001, x, 0.038],
      [0.016, 0.033, 0.107, x, 0.044, 0.79],
      [0.031, 0.045, 0.117, x, 0.054, 0.93],
      [0.044, 0.049, 0.119, x, 0.055],
      [0.055, 0.049, 0.114, x, 0.05],
      [0.063, 0.046, 0.095, x, 0.032],
      [0.078, 0.042, 0.071, x, 0.014],
      [0.1, 0.039, 0.049, x, 0.001],
      [0.128, 0.038, 0.042, x, 0],
    ])
    return
  }
  loft(
    0x241e21,
    [
      [0.001, 0.0001, 0.0001, x, 0.056],
      [0.002, 0.058, 0.128, x, 0.057],
      [0.019, 0.059, 0.131, x, 0.057],
      [0.028, 0.058, 0.129, x, 0.057],
    ],
    32,
  )
  loft(
    0x865b40,
    [
      [0.019, 0.0595, 0.1315, x, 0.057],
      [0.025, 0.0595, 0.1315, x, 0.057],
    ],
    32,
  )
  loft(
    0x432e2b,
    [
      [0.024, 0.057, 0.128, x, 0.057],
      [0.038, 0.057, 0.126, x, 0.056],
      [0.057, 0.056, 0.118, x, 0.049],
      [0.071, 0.052, 0.092, x, 0.026],
      [0.091, 0.051, 0.065, x, 0.002],
      [0.117, 0.05, 0.061, x, 0.001],
    ],
    32,
  )
}

// Buffet plates stay independent of the first-person eating animation. Only
// the source geometry and materials are shared. World units remain in metres.
function serving(actor) {
  const tray = new T.Group()
  actor.add(tray)
  const geo = {
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 20),
    cone: new T.CylinderGeometry(0.1, 0.5, 1, 12),
    shell: new RoundedBoxGeometry(1, 1, 1, 1, 0.17),
    box: new T.BoxGeometry(),
    rim: new T.TorusGeometry(0.43, 0.07, 6, 24),
    ball: new T.SphereGeometry(0.5, 12, 8),
  }
  const cache = new Map()
  let destination = tray
  function part(k, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!cache.has(color)) cache.set(color, new T.MeshLambertMaterial({ color }))
    const o = new T.Mesh(geo[k], cache.get(color))
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz)
    destination.add(o)
    return o
  }
  const draw = { part }
  for (const key of Object.keys(geo)) draw[key] = (...args) => part(key, ...args)
  const { cyl, shell, rim, ball, box } = draw
  let previous,
    grip,
    portions,
    plate = false,
    cup = false,
    bowl,
    food, portionPiece,
    rods = []
  const up = new T.Vector3(0, 1, 0),
    v = new T.Vector3()
  const contact = { point: new T.Vector3(), rotation: tray.quaternion }
  return (item, dy, sway, hands, lift, bite) => {
    if (previous !== item || portions !== item?.portions) {
      tray.clear()
      food = null
      portionPiece = null
      rods = []
      previous = item
      portions = item?.portions
      if (!item) return
      const { kind, portion, variant } = item
      const cream = 0xf1e5c8,
        teal = 0x316157
      bowl = item.utensil === 'bowl'
      plate = !!portion || ['croissant', 'tart', 'chocolate', 'pudding', 'toast', 'takoyaki', 'soba'].includes(kind)
      cup = item.utensil === 'cup' || ['mug', 'mill', 'latte', 'lemon', 'ice', 'beans'].includes(kind)
      if (portion) {
        const model = portion.clone()
        model.scale.setScalar(1)
        model.visible = true
        tray.add(model)
        portionPiece = quarters(item, model)
        if (!cup && !bowl) {
          food = portionPiece
          const wood = item.utensil === 'chopsticks'
          for (const s of wood ? [-1, 1] : [0]) {
            const rod = new T.Group()
            tray.add(rod)
            destination = rod
            const steel = 0xb1bcbe
            if (wood) {
              cyl(0xa06a42, 0, 0.058, 0, 0.005, 0.116, 0.005)
              cyl(0x552820, 0, 0.178, 0, 0.007, 0.124, 0.007)
              for (const t of [0.117, 0.124, 0.226]) cyl(0xd7b474, 0, t, 0, 0.008, 0.002, 0.008)
            } else {
              shell(steel, 0, 0.086, 0, 0.007, 0.135, 0.011)
              shell(0x30495a, 0, 0.18, 0, 0.011, 0.107, 0.017)
              box(0xd8ad76, 0, 0.131, 0, 0.012, 0.006, 0.018)
              if (item.utensil === 'spoon') {
                ball(steel, 0, 0.007, 0, 0.011, 0.065, 0.045)
                ball(0xe6ede8, 0.004, 0.008, 0, 0.006, 0.052, 0.035)
              } else {
                shell(steel, 0, 0.033, 0, 0.006, 0.025, 0.029)
                for (let i = 0; i < 4; i++) shell(steel, 0, 0.006, 0.008 * (i - 1.5), 0.005, 0.04, 0.004)
              }
            }
            destination = tray
            rods.push({ s, rod })
          }
        }
      }
      if (portion && !cup && !bowl && item.utensil !== 'plate') {
        cyl(0x214454, 0, -0.011, 0, 0.155, 0.012, 0.155)
        cyl(cream, 0, -0.003, 0, 0.211, 0.011, 0.211)
        rim(teal, 0, 0.002, 0, 0.218, 0.218, 0.086, PI / 2)
        rim(0xd7ae65, 0, 0.005, 0, 0.187, 0.187, 0.033, PI / 2)
      } else if (!portion) {
        if (kind === 'beans') {
          shell(teal, 0, 0, 0, 0.118, 0.171, 0.063)
          box(cream, 0, 0.01, 0.032, 0.078, 0.067, 0.003)
        } else if (kind === 'mug' || kind === 'mill') {
          cyl(teal, 0, 0, 0, 0.097, 0.128, 0.097)
          cyl(cream, 0, 0.061, 0, 0.103, 0.012, 0.103)
          if (kind === 'mug') rim(teal, 0.051, 0, 0, 0.068, 0.089, 0.073)
          else box(0xb18246, 0, 0.083, 0, 0.143, 0.017, 0.017)
        } else if (plate && kind !== 'takoyaki' && kind !== 'soba') {
          shell(cream, 0, -0.015, 0, 0.21, 0.021, 0.16)
          if (kind === 'croissant') {
            for (let i = -3; i <= 3; i++)
              ball(
                i % 2 ? 0xba7438 : 0xeb9a45,
                i * 0.022,
                0.017,
                0.005 * i * i - 0.022,
                0.043,
                0.062 - 0.011 * Math.abs(i),
                0.095 - 0.022 * Math.abs(i),
                0,
                -0.22 * i,
              )
          } else if (kind === 'toast' || kind === 'chocolate') {
            for (let i = 0; i < 4; i++)
              shell(
                kind === 'toast' ? (i % 2 ? 0xe9ac6e : 0xffdc88) : i % 2 ? 0x623c29 : 0x956052,
                0,
                0.006 + i * 0.016,
                0,
                0.123,
                0.017,
                0.081,
              )
            ball(kind === 'toast' ? 0xfad269 : 0xc3313a, 0, 0.074, 0, 0.037, 0.031, 0.029)
          } else {
            cyl(0xcb853c, 0, 0.008, 0, 0.11, 0.021, 0.11)
            cyl(0xffce90, 0, 0.024, 0, 0.098, kind === 'tart' ? 0.016 : 0.057, 0.098)
          }
        } else if (kind === 'dango') {
          for (const side of [-1,1]) {
            destination = new T.Group()
            tray.add(destination)
            destination.position.x = side*0.012
            destination.rotation.z = -side*0.113
            drawPurchase(draw, { goods: kind, phase: 0 }, 0)
          }
          destination = tray
        } else drawPurchase(draw, { goods: kind, phase: 0, pieces: variant === 1 ? 8 : 6 }, 0)
        portionPiece = quarters(item, tray)
      }
      if (cup) {
        // The view model faces -Z. The full guest faces +Z, with the
        // same wrist origin and fingers fixed to the moving drink.
        grip = cupHand(item, 0xffc8ad)
        grip.rotation.y = PI
        grip.position.x *= -1
        grip.position.z *= -1
        tray.add(grip)
      }
    }
    if (!item) return
    const [right, left] = hands
    const y = 1.17,
      z = 0.327
    const raise = cup || bowl || (portionPiece && !food) ? lift : 0
    if (portionPiece) portionPiece.visible = bite < 0.94
    const h = y + raise * (bowl ? 0.31 : 0.28)
    const reach = z - raise * (bowl ? 0.098 : 0.148)
    const cupSide = cup ? -0.142 * (1 - raise) : 0
    tray.position.set(sway + cupSide, h + dy, reach)
    tray.rotation.x = -(cup ? 0.54 : 0.33) * raise
    if (cup) {
      contact.point.copy(grip.position).applyQuaternion(tray.quaternion).add(tray.position)
      return contact
    }
    if (food) {
      const rise = 0.371 * lift + 0.039 * sin(PI * lift)
      const lean = -0.196 * lift
      food.position.set(0, rise, lean)
      food.scale.setScalar(1 - bite)
      right.set(-0.146, y + 0.102 + 0.265 * lift, z - 0.083 - 0.048 * lift)
      left.set(0.046, y - 0.046, z)
      for (const { s, rod } of rods) {
        const tip = rise + (s ? 0.023 : 0.008)
        v.set(right.x, right.y - y - tip, right.z - z - lean - s * 0.015)
        rod.position.set(0, tip, lean + s * 0.015)
        rod.quaternion.setFromUnitVectors(up, v.normalize())
      }
    } else {
      const r = bowl ? 0.097 : cup ? 0.061 : plate ? 0.073 : 0.023
      const ht = h + (cup ? (item.portion ? 0.054 : 0) : bowl ? 0.007 : plate ? -0.058 : 0)
      left.set(r, ht, reach)
      right.set(cupSide - r, ht, reach)
    }
  }
}
// The sun map is static. Draw a single translucent contact patch, sheared
// onto the actual ramp plane, with two sharp footprints fading as feet rise.
function footfall(actor) {
  const patches = [new T.Vector3(), new T.Vector3()]
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { feet: { value: patches } },
    vertexShader: `varying vec2 local;
      void main(){
        local=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 local;
      uniform vec3 feet[2];
      void main(){
        vec2 base=local*vec2(3.32,2.6);
        float k=.19*exp(-dot(base,base));
        for(int i=0;i<2;i++){
          vec2 d=(local-feet[i].xz)*vec2(12.,6.8);
          k+=.52*exp(-dot(d,d)-feet[i].y*18.);
        }
        gl_FragColor=vec4(.023,.013,.009,k);
        #include <colorspace_fragment>
      }`,
  })
  const stamp = new T.Mesh(new T.PlaneGeometry(1.65, 1.87).rotateX(-PI / 2), material)
  stamp.matrixAutoUpdate = false
  actor.add(stamp)
  return { patches, stamp }
}
export function rigWalker(actor, body, head, regions, shoes, uniform, socks) {
  const bones = []
  function joint(parent, x, y, z) {
    const bone = new T.Bone()
    bone.position.set(x, y, z)
    parent.add(bone)
    bones.push(bone)
    return bone
  }
  const hips = joint(body, 0, 0.881, 0)
  const spine = joint(hips, 0, 0.167, 0)
  const limbs = []
  const skin = new T.MeshLambertMaterial({ color: 0xffc8ad, vertexColors: true })
  const indices = [],
    weights = [],
    points = body.geometry.attributes.position
  function weight(a, b, t) {
    indices.push(a, b, 0, 0)
    weights.push(1 - t, t, 0, 0)
  }
  for (const s of [-1, 1]) {
    const start = bones.length
    const shoulder = joint(spine, s * 0.182, 0.321, 0)
    const elbow = joint(shoulder, s * 0.035, -0.254, -0.01)
    const wrist = joint(elbow, s * 0.013, -0.229, 0.054)
    const thigh = joint(hips, s * 0.092, 0, 0)
    const knee = joint(thigh, 0, -0.408, 0)
    const ankle = joint(knee, 0, -0.396, 0)
    const open = handShape(s).rotateY(-s * 1.42)
    const jog = handShape(s, 'run').rotateY(-s * 1.52)
    const grip = handShape(s, 'grip')
    const hand = new T.Mesh(open, skin)
    wrist.add(hand)
    limbs.push({
      s,
      anklePoint: new T.Vector3(),
      start,
      shoulder,
      elbow,
      wrist,
      thigh,
      knee,
      ankle,
      open,
      jog,
      grip,
      hand,
    })
  }
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i),
      part = regions[i]
    if (!part) {
      weight(0, 1, smoothstep(y, 0.886, 1.16))
      continue
    }
    const { start: k } = limbs[part < 0 ? 0 : 1]
    if (Math.abs(part) === 1) {
      if (y > 1.28) weight(k, 1, 0.93 * smoothstep(y, 1.364, 1.445))
      else if (y > 0.99) weight(k + 1, k, smoothstep(y, 1.049, 1.179))
      else weight(k + 2, k + 1, smoothstep(y, 0.859, 0.911))
    } else {
      if (y > 0.68) weight(k + 3, 0, smoothstep(y, 0.732, 0.851))
      else if (y > 0.24) weight(k + 4, k + 3, smoothstep(y, 0.408, 0.544))
      else weight(k + 5, k + 4, smoothstep(y, 0.087, 0.169))
    }
  }
  const g = body.geometry
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  body.bind(new T.Skeleton(bones))
  body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.859, 0), 1.16)
  spine.add(head)
  head.position.y -= 1.048
  const carryItem = serving(actor)
  const { patches, stamp } = footfall(actor)
  actor.name = '1206 · hotel guest'

  // Inverse kinematics keeps the two palms on the same dish even while the
  // torso is rotating. Bend the elbows outward and down, away from the ribs.
  const hands = [new T.Vector3(), new T.Vector3()]
  const aim = new T.Vector3(),
    bend = new T.Vector3(),
    upper = new T.Vector3(),
    lower = new T.Vector3()
  const inverse = new T.Quaternion(),
    q = new T.Quaternion(),
    wristRotation = new T.Euler()
  function reach(limb, point, palmUp, orientation) {
    const { s, shoulder, elbow, wrist } = limb
    if (orientation)
      aim.copy(point).sub(hips.position).applyQuaternion(inverse.copy(hips.quaternion).invert()).sub(spine.position)
    else
      aim
        .set(point.x + s * 0.028, point.y - 1.048 + (palmUp ? 0.018 : -0.012), point.z - 0.06)
        .applyQuaternion(inverse.copy(hips.quaternion).invert())
    aim.applyQuaternion(inverse.copy(spine.quaternion).invert()).sub(shoulder.position)
    inverse.multiplyQuaternions(hips.quaternion, spine.quaternion).invert()
    const a = elbow.position.length(),
      b = wrist.position.length()
    const d = clamp(aim.length(), 0.058, a + b - 0.002)
    const k = (a * a + d * d - b * b) / (2 * d)
    aim.normalize()
    if (orientation) bend.set(0.51 * s, -0.87, -0.32)
    else bend.set(0.465 * s, -0.86, -0.21)
    bend.addScaledVector(aim, -aim.dot(bend)).normalize()
    upper
      .copy(aim)
      .multiplyScalar(k)
      .addScaledVector(bend, sqrt(Math.max(0, a * a - k * k)))
    lower.copy(aim).multiplyScalar(d).sub(upper).normalize()
    shoulder.quaternion.setFromUnitVectors(bend.copy(elbow.position).normalize(), upper.normalize())
    q.setFromUnitVectors(bend.copy(wrist.position).normalize(), lower)
    elbow.quaternion.copy(shoulder.quaternion).invert().multiply(q)
    // The drink already carries the hand mesh. End the shirt sleeve
    // perpendicular to the forearm, avoiding a twist through the wrist.
    if (orientation && orientation !== handleOrientation) {
      wrist.quaternion.identity()
      return
    }
    if (palmUp) wristRotation.set(-0.08, s * 0.74, -s * 1.42, 'YZX')
    else wristRotation.set(-1.279, -s * 0.331, 0, 'YXZ')
    wrist.quaternion.copy(q).invert().multiply(inverse)
    wrist.quaternion.multiply(orientation || q.setFromEuler(wristRotation))
  }
  // Aim the same two-link leg at either a moving pedal or a point on the floor.
  function plant(limb, rx, ry, rz) {
    const { thigh, knee, ankle } = limb
    const { x: reachX, z: dz, y } = limb.anklePoint
    const dy = hips.position.y - y
    const vertical = hypot(dy, reachX)
    const distance = clamp(hypot(vertical, dz), 0.16, 0.804)
    const roll = atan2(reachX, dy)
    const flex = acos(clamp((distance * distance - 0.408 ** 2 - 0.396 ** 2) / (2 * 0.408 * 0.396), -1, 1))
    const hip = atan2(-dz, vertical) - atan2(0.396 * sin(flex), 0.408 + 0.396 * cos(flex))
    thigh.rotation.set(hip, 0, roll, 'ZXY')
    knee.rotation.x = flex
    ankle.quaternion
      .copy(thigh.quaternion)
      .multiply(knee.quaternion)
      .invert()
      .multiply(q.setFromEuler(wristRotation.set(rx, ry, rz)))
  }
  const holdAngle = new T.Euler(0.39 - PI / 2, PI, 0)
  const handleOrientation = new T.Quaternion().setFromEuler(holdAngle)
  const handleOffset = new T.Vector3(0, -0.078, 0.035).applyEuler(holdAngle)
  const contact = new T.Vector3()
  function ride(bike, pitch, showHead) {
    const { root, travel } = bike
    const crank = travel / bikeFit.rollout
    // The frame already casts a contact shadow. Suppress the footprints,
    // carried dish and near-camera face, keeping the actual sleeves and legs.
    actor.position.copy(root.position)
    actor.quaternion.copy(root.quaternion)
    actor.visible = true
    stamp.visible = false
    head.visible = showHead
    carryItem(null)
    reset()
    const rock = sin(crank)
    hips.position.set(0.005 * rock, bikeFit.saddleY + 0.06, bikeFit.hipZ)
    spine.rotation.set(0.601 + 0.013 * cos(2 * crank), 0.03 * cos(crank), 0.017 * rock, 'YXZ')
    head.rotation.set(-spine.rotation.x - 0.45 * clamp(pitch, -0.84, 0.78), -spine.rotation.y, -spine.rotation.z)
    for (const limb of limbs) {
      const { s } = limb
      const pedal = pedalPoint(s, crank)
      // The ball of the shoe is forward of the ankle. The bottom of this
      // guest's sole is 76 mm below the joint, flush with the pedal top.
      limb.anklePoint.set(
        pedal.x - limb.thigh.position.x - hips.position.x,
        pedal.y + bikeFit.padHalf + 0.076,
        pedal.z - hips.position.z - bikeFit.shoeLead,
      )
      plant(limb, 0, 0, 0)
      limb.hand.geometry = limb.grip
      contact.set(s * bikeFit.barX, bikeFit.barY, bikeFit.barZ).sub(handleOffset)
      reach(limb, contact, false, handleOrientation)
    }
    if (showHead) actor.userData.blink()
  }
  const gait = makeGait({ actor, hips, spine, head, limbs, hands, patches, stamp, carryItem, reach })
  function reset() {
    g.setDrawRange(0, shoes + uniform)
    gait.reset()
  }
  function update(...args) {
    g.setDrawRange(0, shoes + uniform)
    gait.update(...args)
  }
  // Keep the seat contact fixed when the camera leaves. The leg chain
  // reaches down to the floor and the free hand rests above the knee.
  function sit(dt, pitch, held, timer, cushion = 0.463) {
    reset()
    update(dt, 0, pitch, 0, 0, held, timer)
    stamp.visible = false
    hips.position.set(0, cushion + 0.067, 0)
    spine.rotation.x += 0.068
    const elapsed = 1.08 - timer
    const lift = drinkLift(timer)
    const cup = carryItem(
      held,
      hips.position.y - 0.881,
      0,
      hands,
      lift,
      timer > 0 ? smoothstep(elapsed, 0.568, 0.745) : 0,
    )
    for (const [i, limb] of limbs.entries()) {
      const s = limb.s
      limb.anklePoint.set(0.037 * s, 0.076, 0.402 + 0.021 * s)
      plant(limb, 0, 0.099 * s, 0)
      if (cup && s < 0) reach(limb, cup.point, false, cup.rotation)
      else if (!held || cup) {
        hands[i].set(s * 0.14, 0.941, 0.287)
        reach(limb, hands[i], false)
      } else reach(limb, hands[i], held.utensil !== 'bowl' && (s > 0 || !held.portion))
    }
  }
  // The actor is on his back here, so local +Z lifts a joint away from the
  // duvet. Keep the heels down and support the neck on the sloped pillow.
  function recline(showHead) {
    gait.reset()
    g.setDrawRange(shoes, uniform + socks)
    stamp.visible = false
    head.visible = showHead
    carryItem(null)
    hips.position.set(0, 0.881, 0)
    spine.rotation.set(0.315, 0, 0)
    head.rotation.set(0.41, 0.035, 0)
    for (const { s, hand, open, shoulder, elbow, wrist, thigh, knee, ankle } of limbs) {
      hand.geometry = open
      shoulder.rotation.set(0.11, -s * 0.073, s * 0.125, 'YXZ')
      elbow.rotation.set(-0.206, s * 0.09, -s * 0.19)
      wrist.rotation.set(-0.168, -s * 0.33, -s * 0.23)
      thigh.rotation.set(-0.074, 0, 0.06 * s, 'ZXY')
      knee.rotation.x = 0.19
      ankle.rotation.set(0.12, s * 0.28, 0)
    }
    if (showHead) actor.userData.blink()
  }
  return { actor, update, ride, reset, sit, recline }
}
