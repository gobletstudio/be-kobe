import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { drawPurchase } from './purchases.js'
import { quarters } from './bites.js'
import { handShape } from './hands.js'
import { cupHand, dishHand, rodHand, drinkLift } from './grip-hand.js'

// Every item uses the same physical scale as a purchase held by a visitor.
// Cache primitive shapes and materials, only rebuild the grip on item changes.
function primitives() {
  const geo = {
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 20),
    sleeve: new T.CylinderGeometry(0.8, 0.5, 1, 20),
    cone: new T.CylinderGeometry(0.1, 0.5, 1, 16),
    shell: new RoundedBoxGeometry(1, 1, 1, 2, 0.18),
    box: new T.BoxGeometry(),
    rim: new T.TorusGeometry(0.43, 0.07, 7, 28),
    ball: new T.SphereGeometry(0.5, 16, 10),
  }
  const materials = new Map()
  return (group, swap = {}) => {
    function part(k, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
      c = swap[c] ?? c
      if (!materials.has(c)) materials.set(c, new T.MeshLambertMaterial({ color: c }))
      const m = new T.Mesh(geo[k], materials.get(c))
      m.scale.set(w, h, d)
      m.position.set(x, y, z)
      m.rotation.set(rx, ry, rz)
      group.add(m)
      return m
    }
    const op = { part }
    for (const k of Object.keys(geo)) op[k] = (...args) => part(k, ...args)
    return op
  }
}
const skin = 0xf0bd98,
  navy = 0x233951,
  cream = 0xfff3d7
export function makeHand(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1, 0.01, 2)
  const hand = new T.Group(),
    day = new T.HemisphereLight(0xfff6ee, 0xffd7ba, 1.6),
    key = new T.DirectionalLight(0xffecce, 2)
  key.position.set(-0.7, 1, 0.6)
  scene.add(hand, day, key)
  const draw = primitives()
  let last,
    count,
    age = 0,
    tilt = 0,
    y0 = 0,
    pitch = 0
  let chop, grip, morsel
  const empty = { kind: 'hands' }
  const prompt = new T.Vector3()
  const wrists = []

  function cuff(wrist, bare = false) {
    const p = draw(wrist)
    if (bare) p.cyl(skin, 0, 0.014, 0, 0.044, 0.029, 0.032)
    p.cyl(cream, 0, 0.026, 0, 0.067, 0.019, 0.054)
    p.sleeve(navy, 0, 0.167, 0, 0.08, 0.27, 0.07)
    p.cyl(0x1a2b42, 0, 0.036, 0, 0.084, 0.009, 0.074)
    for (const y of [0.052, 0.068, 0.084])
      p.cyl(0xc89d58, 0, y, -0.035 - 0.078 * (y - 0.032), 0.009, 0.003, 0.009, Math.PI / 2)
  }
  function wear(group, fingers, side = 1) {
    const wrist = new T.Group()
    wrist.position.copy(fingers.position)
    wrist.rotation.set(Math.PI / 2 + 0.45, side * 0.67, side * 0.05, 'YXZ')
    cuff(wrist)
    group.add(fingers, wrist)
  }
  // Keep one pair across changes of view or held item. The same hand as the
  // walker has its wrist at the origin, fingers along -Y and palm facing +Z.
  let stridePhase = 0,
    motion = 0
  function arms() {
    if (!wrists.length) {
      const complexion = new T.MeshLambertMaterial({ color: skin, vertexColors: true })
      for (const side of [-1, 1]) {
        const w = new T.Group()
        wrists.push(w)
        const fingers = new T.Mesh(handShape(-side, 'rest'), complexion)
        fingers.rotation.set(-0.18, -side * 0.055, side * 0.04)
        w.add(fingers)
        cuff(w, true)
      }
    }
    hand.add(...wrists)
    motion = 0
  }
  function vessel(item) {
    if (item.utensil === 'cup') {
      // Keep the ceramic handle opposite the gripping hand without rotating
      // the shared serving used by the mirror / third-person actor.
      const model = item.portion.clone()
      if (!item.name.endsWith('汁')) model.rotation.y = Math.PI
      hand.add(model)
      wear(hand, cupHand(item, skin))
    } else {
      const model = item.portion.clone()
      hand.add(model)
      morsel = quarters(item, model)
      for (const side of [-1, 1]) wear(hand, dishHand('bowl', side, skin), side)
    }
    y0 = -0.197
    pitch = item.utensil === 'cup' ? 0.16 : 0.29
    tilt = 0
  }
  function dinner(item) {
    // Arita-style saucer in the left hand. The chopsticks and serving share
    // a pivot so that the tips stay together through the lift to the mouth.
    const p = draw(hand)
    const plated = item.utensil === 'plate'
    const model = item.portion.clone()
    hand.add(model)
    morsel = quarters(item, model)
    if (!plated) {
      p.cyl(0x234758, 0, -0.011, 0, 0.142, 0.012, 0.142)
      p.cyl(0xe9e1d0, 0, -0.002, 0, 0.198, 0.011, 0.198)
      p.rim(0x315968, 0, 0.002, 0, 0.206, 0.206, 0.09, Math.PI / 2)
      p.rim(0xdab075, 0, 0.005, 0, 0.182, 0.182, 0.034, Math.PI / 2)
    }
    wear(hand, dishHand(plated ? 'plate' : 'saucer', -1, skin), -1)
    chop = new T.Group()
    grip = new T.Group()
    hand.add(chop)
    chop.add(grip, morsel)
    const wood = item.utensil === 'chopsticks'
    if (!wood) {
      const cutlery = new T.Group()
      cutlery.rotation.set(0, -0.49, 0.44)
      cutlery.position.set(0.005, 0.008, 0)
      grip.add(cutlery)
      const p = draw(cutlery)
      const steel = 0xb1bcbe
      p.shell(steel, 0.096, 0.003, 0, 0.136, 0.007, 0.01)
      p.shell(0x344d56, 0.161, 0.003, 0, 0.109, 0.011, 0.018)
      p.shell(0xc6a061, 0.119, 0.003, 0, 0.006, 0.012, 0.019)
      if (item.utensil === 'spoon') {
        p.ball(steel, 0.006, -0.001, 0, 0.078, 0.01, 0.049, 0, 0, -0.3)
        p.ball(0xd1dce2, 0.005, 0.002, 0, 0.064, 0.009, 0.04, 0, 0, -0.31)
      } else {
        p.shell(steel, 0.031, 0.005, 0, 0.021, 0.005, 0.029)
        for (let i = 0; i < 4; i++) p.shell(steel, 0.003, 0.009, (i - 1.5) * 0.008, 0.038, 0.004, 0.004, 0, 0, -0.19)
      }
    } else
      for (const k of [-1, 1]) {
        const root = new T.Group()
        root.rotation.set(0, -0.45 + k * 0.065, 0.48)
        root.position.set(-0.007, 0.026, k * 0.014)
        grip.add(root)
        const lacquer = draw(root)
        lacquer.cyl(0x9b6834, 0.052, 0, 0, 0.005, 0.111, 0.005, 0, 0, Math.PI / 2)
        lacquer.cyl(0x472120, 0.177, 0, 0, 0.007, 0.14, 0.007, 0, 0, Math.PI / 2)
        for (const x of [0.116, 0.121, 0.231]) lacquer.cyl(0xe1b760, x, 0, 0, 0.0076, 0.002, 0.0076, 0, 0, Math.PI / 2)
      }
    const fingers = rodHand(wood ? 9 : 8, skin)
    const shaft = new T.Quaternion().setFromEuler(new T.Euler(0, wood ? -0.45 : -0.49, wood ? 0.48 : 0.44))
    fingers.rotation.set(1.2, 0, Math.PI / 2)
    fingers.position.applyQuaternion(fingers.quaternion)
    fingers.quaternion.premultiply(shaft)
    fingers.position.x += wood ? 0.176 : 0.161
    fingers.position.applyQuaternion(shaft)
    fingers.position.add(wood ? new T.Vector3(-0.007, 0.026, 0) : new T.Vector3(0.005, 0.011, 0))
    wear(grip, fingers)
    y0 = -0.159
    pitch = 0.36
    tilt = 0
  }
  function build(item) {
    hand.clear()
    if (item === empty) return arms()
    if (item.utensil === 'bowl' || item.utensil === 'cup') return vessel(item)
    if (item.portion) return dinner(item)
    const { kind: g, variant: k } = item
    const tray = ['takoyaki', 'soba', 'croissant', 'tart', 'chocolate', 'pudding', 'toast'].includes(g)
    const hanging = ['fish', 'yoYo'].includes(g)
    const cup = ['mug', 'mill', 'latte', 'lemon', 'ice', 'beans'].includes(g)
    const color = [0x1c605a, 0xb45230, 0x376881, 0x664e60][(k + 1) % 4]
    const p = draw(hand, {
      [0xf95167]: k ? 0x77aa46 : 0xf95167,
      [0xffd646]: k === 1 || k === 9 ? 0xa6c356 : 0xffd646,
      [0x145144]: k === 7 ? 0x709b49 : k === 5 ? 0xae6641 : k === 8 ? 0x794737 : 0x145144,
    })
    const { ball, shell, cyl, box, rim } = p
    const packed = g === 'beans'
    if (packed) {
      shell(color, 0, 0, 0, 0.124, 0.179, 0.063)
      box(navy, 0, 0.089, 0, 0.131, 0.013, 0.054)
      box(cream, 0, 0.016, 0.032, 0.088, 0.081, 0.003)
      ball(0xe69b3d, 0, 0.031, 0.034, 0.033, 0.033, 0.003)
      for (let i = 0; i < 3; i++) box(color, 0, 0.003 - i * 0.007, 0.034, 0.067 - 0.009 * i, 0.002, 0.002)
    } else if (g === 'mill' || g === 'mug') {
      cyl(g === 'mill' ? 0x956536 : color, 0, 0, 0, 0.099, 0.121, 0.099)
      cyl(cream, 0, 0.059, 0, 0.102, 0.009, 0.102)
      if (g === 'mug') {
        cyl(0x263c41, 0, 0.064, 0, 0.088, 0.001, 0.088)
        rim(color, -0.052, 0.006, 0, 0.069, 0.087, 0.081)
      } else {
        cyl(navy, 0, 0.076, 0, 0.103, 0.023, 0.103)
        box(0xbb9d68, -0.04, 0.093, 0, 0.096, 0.009, 0.016)
        ball(navy, -0.084, 0.112, 0, 0.034, 0.038, 0.034)
      }
    } else if (tray && !['soba', 'takoyaki'].includes(g)) {
      shell(cream, 0, -0.02, 0, 0.193, 0.022, 0.142)
      if (g === 'croissant') {
        for (let j = -3; j <= 3; j++)
          ball(
            j % 2 ? 0xd48232 : 0xf0ad54,
            j * 0.022,
            0.015,
            0.005 * j * j - 0.022,
            0.04,
            0.063 - 0.011 * Math.abs(j),
            0.092 - 0.02 * Math.abs(j),
            0,
            -0.23 * j,
          )
      } else if (g === 'toast' || g === 'chocolate') {
        const dark = g === 'chocolate'
        for (let i = 0; i < 4; i++)
          shell(
            i % 2 ? (dark ? 0x532319 : 0xfcdb98) : dark ? 0x935240 : 0xc57633,
            0,
            0.001 + i * 0.017,
            0,
            0.121,
            0.018,
            0.083,
          )
        if (dark) ball(0xc92732, 0, 0.083, 0, 0.03, 0.035, 0.031)
        else shell(0xffeb8b, 0, 0.069, 0, 0.036, 0.013, 0.031, 0, 0.29)
      } else {
        cyl(0xc88740, 0, 0.005, 0, 0.11, 0.031, 0.11)
        cyl(0xffdf8a, 0, 0.024, 0, 0.094, g === 'tart' ? 0.015 : 0.067, 0.094)
        if (g === 'pudding') cyl(0xad521d, 0, 0.059, 0, 0.096, 0.009, 0.096)
      }
    } else if (g === 'dango') {
      for (const s of [-1, 1]) {
        const stick = new T.Group()
        hand.add(stick)
        stick.position.x = s * 0.012
        stick.rotation.z = -s * 0.113
        drawPurchase(draw(stick), { goods: g, phase: 0 }, 0)
      }
    } else drawPurchase(p, { goods: g, phase: 0, pieces: k === 1 ? 8 : 6 }, 0)
    morsel = quarters(item, hand)
    if (g === 'lemon' && k === 6) ball(cream, 0.012, 0.098, 0, 0.076, 0.064, 0.074)
    if (cup) wear(hand, cupHand(item, skin))
    else if (tray) wear(hand, dishHand(g === 'soba' || g === 'takoyaki' ? 'carton' : 'board', 1, skin))
    else {
      const fingers = rodHand(g === 'dango' ? 15 : 5, skin)
      fingers.position.y += hanging ? -0.04 : -0.018
      wear(hand, fingers)
    }
    pitch = tray ? 0.38 : 0.105
    y0 = hanging ? -0.003 : tray ? -0.149 : cup ? -0.158 : -0.179
    tilt = 0.14
  }
  return {
    render(item, t, dt, light, speed, mealTime, peek = 0) {
      if (!item && peek > 0.002) item = empty
      if (!item) {
        last = null
        return
      }
      if (item !== last) {
        build(item)
        age = t
        last = item
        count = item.portions
      }
      if (count !== item.portions) {
        count = item.portions
        if (item.action === '吃') build(item)
      }
      camera.aspect = innerWidth / innerHeight
      camera.updateProjectionMatrix()
      const bitePhase = mealTime ? 1 - mealTime / 1.08 : 0
      const lift = item.action === '吃' && !item.portion ? drinkLift(mealTime) : 0,
        enter = T.MathUtils.smootherstep(t - age, 0, 0.38)
      if (item.action === '吃') morsel.visible = bitePhase < 0.56
      day.intensity = 1.06 + light * 0.97
      key.intensity = 0.93 + light * 1.3
      day.color.setRGB(0.47 + 0.5 * light, 0.56 + 0.42 * light, 0.84 + 0.14 * light)
      const fit = T.MathUtils.clamp(camera.aspect / 0.76, 0.56, 1)
      hand.scale.setScalar(fit)
      let gripX = Math.min(0.286, camera.aspect * 0.144 * fit * 0.9)
      hand.position.set(
        gripX * (1 - lift * 0.84),
        y0 -
          0.245 * (1 - enter) +
          0.006 * Math.sin(t * 2.56) +
          0.006 * Math.min(1, speed) * Math.sin(t * 7) +
          0.058 * lift,
        -0.58 + 0.243 * lift,
      )
      hand.rotation.set(pitch + tilt * lift, -0.25, 0.036 * Math.sin(t * 1.87) + lift * 0.093)
      if (item === empty) {
        hand.rotation.set(0, 0, 0)
        const pace = Math.min(speed, 6.4)
        motion = T.MathUtils.lerp(motion, Math.min(1, pace / 4), 1 - Math.exp(-dt * 10))
        stridePhase += Math.min(11.8, pace * 3.15) * dt
        const breath = Math.sin(t * 1.94)
        hand.position.set(0, -0.245 - 0.17 * (1 - peek) + 0.003 * breath, -0.58)
        const span = Math.min(0.35, (camera.aspect * 0.183) / fit)
        wrists.forEach((w, i) => {
          const side = i * 2 - 1
          const swing = side * motion * Math.sin(stridePhase)
          const lag = side * motion * Math.sin(stridePhase - 0.38)
          w.position.set(side * (span - 0.021 * swing), 0.018 * swing + 0.004 * side, -0.046 * swing - 0.009 * side)
          w.rotation.set(
            Math.PI / 2 + 0.168 + 0.085 * lag + 0.017 * breath,
            side * (0.3 + 0.083 * lag),
            side * (0.2 + 0.086 * swing) + 0.06,
            'YZX',
          )
        })
      } else if (item.utensil === 'bowl' || item.utensil === 'cup' || item.action === '喝') {
        const phase = mealTime ? 1 - mealTime / 1.08 : 0
        const ease = T.MathUtils.smootherstep
        const bowl = item.utensil === 'bowl'
        const up = bowl ? ease(phase, 0, 0.58) - ease(phase, 0.7, 1) : drinkLift(mealTime)
        const shop = !item.portion
        const straw = item.kind === 'lemon'
        gripX = bowl ? 0 : Math.min(camera.aspect * 0.12, 0.196) * fit
        hand.position.x = gripX * (1 - 0.94 * up)
        hand.position.y += up * (bowl ? 0.045 : straw ? 0.021 : shop ? 0.066 : 0.077)
        if (item.portions === 1) hand.position.y -= 0.23 * ease(phase, 0.72, 1)
        hand.position.z += up * (bowl ? 0.336 : shop ? 0.302 : 0.341)
        hand.rotation.set(
          pitch + up * (bowl ? 0.29 : straw ? 0.21 : 0.59),
          bowl ? 0 : -0.5 + 0.25 * up,
          0.011 * Math.sin(t * 2.1),
        )
        day.intensity = 1.72
        key.intensity = 1.18
        day.color.setHex(0xfff6eb)
      } else if (item.portion) {
        const phase = mealTime ? 1 - mealTime / 1.08 : 0
        const ease = T.MathUtils.smootherstep
        const up = ease(phase, 0.15, 0.62) - ease(phase, 0.68, 1)
        const bite = ease(phase, 0.48, 0.7)
        const lower = ease(phase, 0.72, 1)
        grip.position.set(0.061 * (1 - ease(phase, 0, 0.2)), 0.037 * (1 - ease(phase, 0, 0.2)), 0)
        gripX = -0.068 * fit
        hand.position.x = gripX
        if (item.portions === 1) hand.position.y -= lower * 0.225
        hand.rotation.y = -0.08
        chop.position.set(0.089 * up, 0.258 * up, 0.31 * up)
        grip.position.addScaledVector(morsel.geometry.boundingSphere.center, 1 - bite)
        chop.rotation.z = -0.1 * up
        morsel.scale.setScalar(1 - bite)
        morsel.visible = bite < 0.998
        day.intensity = 1.85
        key.intensity = 1.26
        day.color.setHex(0xfff6eb)
      }
      const clear = renderer.autoClear
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(scene, camera)
      renderer.autoClear = clear
      // Anchor usage to the resting grip so successive bites stay tappable.
      if (item !== empty) return prompt.set(gripX, y0 + 0.045 * fit, -0.58).project(camera)
    },
  }
}
