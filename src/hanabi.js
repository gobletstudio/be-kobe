import * as T from 'three'
import { burst } from './viewing.js'
import { hotelPoint, lobbyAngle } from './hotel-plan.js'
import { randomize } from './surfaces.js'
import { world, local, bearing } from './promenade.js'

// All shells share one stream of additive sparks. Evaluating the trajectory
// analytically keeps the same length of trail at 20 and at 120 frames per second.
export function makeHanabi(lite) {
  const group = new T.Group(),
    rng = randomize(8245),
    tau = 2 * Math.PI
  const span = (a, b) => a + (b - a) * rng()
  const limit = lite ? 36000 : 82000,
    geom = new T.BufferGeometry()
  const positions = new Float32Array(3 * limit),
    rgba = new Float32Array(4 * limit)
  for (const [name, array, stride] of [
    ['position', positions, 3],
    ['light', rgba, 4],
  ])
    geom.setAttribute(name, new T.BufferAttribute(array, stride).setUsage(T.DynamicDrawUsage))
  const material = new T.ShaderMaterial({
    uniforms: { viewport: { value: 720 } },
    vertexShader: `attribute vec4 light;uniform float viewport;varying vec3 hue;
   void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     float s=.5*projectionMatrix[1][1]*viewport*light.w/max(1.,-p.z);
     hue=light.rgb*clamp(.29+s*.49,.35,1.);
     gl_PointSize=clamp(s,1.67,310.);
     gl_Position=projectionMatrix*p;
   }`,
    fragmentShader: `varying vec3 hue;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float h=max(0.,1.-length(uv));
    gl_FragColor=vec4(hue*pow(h,2.22)*mix(vec3(.25),vec3(1.),min(hue,vec3(1.))),1.);
   }`,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  // A continuous inner filament joins the more widely spaced particles
  // during the fast initial expansion, even on a large monitor.
  const wires = new T.BufferGeometry()
  const lines = lite ? 14000 : 30000
  const verts = new Float32Array(lines * 6),
    lum = new Float32Array(lines * 6)
  for (const [name, buffer] of [
    ['position', verts],
    ['color', lum],
  ])
    wires.setAttribute(name, new T.BufferAttribute(buffer, 3).setUsage(T.DynamicDrawUsage))
  const streaks = new T.LineSegments(
    wires,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  )
  streaks.frustumCulled = false
  group.add(streaks)
  const points = new T.Points(geom, material)
  points.frustumCulled = false
  points.renderOrder = 1
  points.name = 'みなと花火 · 海上連発'
  group.add(points)
  // The four displays are defined by bearings, independent of the marine traffic.
  function anchor({x,z},yaw) {
    return {x,z,ux:Math.cos(yaw),uz:-Math.sin(yaw)}
  }
  const bands = [
    [-53,-18,18,53].map(d=>anchor({x:burst[0]+.96*d,z:burst[1]-.265*d},.269)),
    [-89,-44,0,44,89].map((x,i)=>anchor(hotelPoint(x,i%2?-199:-212),lobbyAngle)),
    [-421,-266,-154].map(z=>anchor(local(new T.Vector3(342,0,z)),-Math.PI/2-bearing)),
    [[16,-32],[52,-24],[123,-7],[162,-19]].map(([x,z])=>anchor({x,z},-.09))
  ]
  const cameraRight = new T.Vector3(),
    view = new T.Vector3()
  let drawn = 0
  function spark(x, y, z, r, g, b, power, size) {
    if (drawn >= limit || power < 0.003) return
    let i = 3 * drawn,
      j = 4 * drawn++
    positions[i] = x
    positions[i + 1] = y
    positions[i + 2] = z
    rgba[j] = r * power
    rgba[j + 1] = g * power
    rgba[j + 2] = b * power
    rgba[j + 3] = size
  }
  const gold = [1, 0.56, 0.115],
    lemon = [1, 0.89, 0.48],
    pink = [1, 0.126, 0.37],
    aqua = [0.06, 0.91, 1],
    iris = [0.5, 0.27, 1],
    pearl = [0.85, 0.92, 1],
    green = [0.19, 1, 0.55],
    red = [1, 0.083, 0.08]
  const palettes = [
    [gold, lemon],
    [pink, pearl],
    [aqua, gold],
    [iris, pink],
    [green, iris],
    [red, gold],
    [lemon, red],
    [iris, lemon],
    [pearl, aqua],
  ]
  // Time, cross-shore offset, height, burst radius, colour, shell.
  const score = [
    [0, -54, 32, 19, 1, 'peony'],
    [0.28, 42, 39, 24, 2, 'ring'],
    [0.84, -8, 53, 31, 0, 'willow'],
    [1.83, -32, 22, 11, 3, 'star'],
    [2.07, 12, 20, 12, 4, 'star'],
    [2.32, 57, 33, 17, 5, 'peony'],
    [3.2, -49, 48, 28, 2, 'ring'],
    [3.68, 26, 57, 34, 1, 'peony'],
    [4.32, -9, 27, 15, 6, 'star'],
    [5.2, -64, 26, 15, 7, 'peony'],
    [5.47, 58, 23, 13, 8, 'peony'],
    [5.94, -17, 51, 32, 4, 'ring'],
    [6.7, 39, 43, 24, 0, 'willow'],
    [7.33, -41, 36, 21, 5, 'peony'],
    [8.32, -4, 48, 28, 3, 'peony'],
    [9.15, -59, 38, 24, 0, 'willow'],
    [9.39, 52, 42, 25, 0, 'willow'],
    [10, -26, 21, 13, 2, 'star'],
    [10.18, 23, 22, 14, 1, 'star'],
    [10.61, 0, 60, 34, 6, 'ring'],
    [11.73, -44, 37, 23, 7, 'peony'],
    [12, 36, 41, 22, 4, 'peony'],
    [12.68, -4, 30, 19, 1, 'star'],
    [13.45, -29, 59, 29, 0, 'willow'],
    [13.68, 28, 54, 26, 0, 'willow'],
  ]
  // A wide fan off the dining terrace. Interleave the high blooms with
  // paired low volleys. Offsets are in each display's local frame.
  const period = 15.15
  function cue(stage, time, origin, offset, y, r, tint, kind) {
    score.push([time % period, offset, y, r, tint, kind, stage, origin])
  }
  for (let i = 0; i < 6; i++) {
    const t = (i * period) / 6,
      k = i % 2,
      a = k ? 1 : 0,
      b = k ? 4 : 3
    cue(1, t, a, -9, 30 + 4 * k, 19, i + 1, 'peony')
    cue(1, t + 0.24, b, 7, 36 - 6 * k, 20, (i + 4) % 9, k ? 'ring' : 'peony')
    cue(1, t + 0.83, 2, k ? -11 : 9, 54 + 5 * k, 32, i + 2, ['willow', 'ring', 'dahlia'][i % 3])
    cue(1, t + 1.39, 3 - a, -12, 26, 14, 3 + i, 'star')
    cue(1, t + 1.63, 4 - b, 12, 27, 15, 6 + i, 'star')
    cue(1, t + 2.03, k ? 4 : 0, k ? 10 : -8, 50, 27, i, k ? 'dahlia' : 'willow')
  }
  // The far show is higher and slower to clear the Harborland skyline.
  // Near the tower use smaller flowers, alternately framing each bank.
  for (let i = 0; i < 8; i++) {
    const t = (i * period) / 8,
      left = i % 2
    cue(2, t + 0.17, left ? 2 : 0, 12 - left * 24, 86, 46, i, ['peony', 'ring', 'dahlia'][i % 3])
    cue(2, t + 0.96, 1, left ? 20 : -20, 99, 55, i + 5, i % 3 === 0 ? 'willow' : 'peony')
    cue(2, t + 1.47, left ? 0 : 2, left ? -34 : 34, 71, 32, i + 1, 'star')
    cue(3, t + 0.09, left, 7, 54 - 5 * left, 16, i + 2, i % 3 === 0 ? 'ring' : 'peony')
    cue(3, t + 0.52, 3 - left, -7, 54 + 4 * left, 17, 6 + i, i % 3 === 1 ? 'dahlia' : 'peony')
    cue(3, t + 1.17, 1 - left, 2 - left * 15, 57 - left * 6, 17, i + 4, left ? 'willow' : 'star')
    cue(3, t + 1.55, 2 + left, 5, 45, 12, i + 3, 'star')
  }
  score.sort((a, b) => a[0] - b[0])
  const shells = []
  function shell(index) {
    const pass = Math.floor(index / score.length)
    const [when, across, y, R, tint, kind, stage = 0, lane] = score[index % score.length]
    const row = bands[stage]
    const flip = pass % 2 ? -1 : 1
    const slot = stage ? lane : Math.min(3, Math.max(0, Math.floor((across + 70) / 35)))
    const origin = row[flip < 0 ? row.length - 1 - slot : slot]
    const lift = span(-4,4)
    const slide = (stage ? across : across - (slot - 1.5) * 35) * flip + span(-2, 2)
    const drift = stage === 3 ? span(2, 7) : span(-6, 6)
    const x = origin.x + origin.ux * slide - origin.uz * drift
    const z = origin.z + origin.uz * slide + origin.ux * drift
    const scale = stage === 2 ? 2.2 : stage === 3 ? 0.66 : 1
    const willow = kind === 'willow',
      ring = kind === 'ring'
    const [main, heart] = palettes[willow ? 0 : (tint + Math.abs(pass) * 3) % palettes.length]
    const count = Math.round(
      (kind === 'star' ? 107 : ring ? 237 : willow ? 171 : 212) *
        (lite ? 0.55 : 1) *
        (stage === 3 ? 0.64 : stage === 2 ? 0.84 : 1),
    )
    const trail = [],
      roll = span(0, tau)
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count,
        core = u > 0.737
      const flat = (ring || kind === 'dahlia') && !core
      const a = i * 2.39996 + roll
      const petal = kind === 'dahlia' ? 0.78 + 0.22 * Math.cos(8 * a) : 1
      const h = flat ? Math.sin(a) : 1 - 2 * ((core ? u - 0.737 : u) / (core ? 0.263 : 0.737))
      const side = Math.sqrt(Math.max(0, 1 - h * h)),
        rad = span(flat ? 0.983 : willow ? 0.7 : 0.84, 1.035) * (core ? 0.485 : petal) * R
      const cx = flat ? Math.cos(a) * origin.ux : side * Math.cos(a),
        cz = flat ? Math.cos(a) * origin.uz : side * Math.sin(a)
      const shade = core ? heart : i % 11 === 0 ? lemon : main
      const life = span(0.78, 1.18) * (willow ? 3.18 : kind === 'star' ? 1.5 : 2.14) * (core ? 0.84 : 1)
      trail.push([cx * rad, h * rad, cz * rad, life, shade, span(0, tau), span(0.68, 1.27)])
    }
    shells.push({
      offshore: stage !== 0,
      fromX:origin.x+origin.ux*lift,fromZ:origin.z+origin.uz*lift,
      scale,
      flight: 0.76 + Math.sqrt(y) * 0.094,
      x,
      y,
      z,
      R,
      detonate: pass * period + when,
      trail,
      willow,
      main,
      kind,
      base: world(new T.Vector3(x, y, z)),
      played: false,
    })
  }
  let lastBoom = -1,
    cursor = 0,
    clock = 1.53,
    wasOn = false
  const canvas = document.querySelector('canvas')
  function update(dt, active, camera, sound) {
    group.visible = active
    if (!active) {
      wasOn = false
      return
    }
    if (!wasOn) {
      lastBoom = -1
      cursor = 0
      clock = 1.53
      shells.length = 0
      wasOn = true
    } else clock += dt
    while (!shells.length || shells.at(-1).detonate < clock + 1.95) shell(cursor++)
    while (clock - shells[0].detonate > 4.4) shells.shift()
    material.uniforms.viewport.value = canvas.height
    cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion)
    let segments = 0
    drawn = 0
    for (let n = shells.length - 1; n >= 0; n--) {
      const s = shells[n],
        { x, y, z, R, willow, main, scale, fromX,fromZ, flight } = s
      const age = clock - s.detonate
      if (age < 0) {
        const elapsed = age + flight
        if (elapsed < 0) continue
        for (let j = 0; j < 59; j++) {
          const u = (elapsed - j * 0.009) / flight
          if (u < 0) break
          const sx = fromX + (x - fromX) * u,
            sz = fromZ + (z - fromZ) * u,
            sy = y * u * (1.72 - 0.72 * u)
          // Fade the ascending trail in above the horizon. No flash on the waterline.
          const gain=T.MathUtils.smootherstep(sy,4,Math.min(17,y*.45))
          if(gain<=0)break
          spark(sx, sy, sz, 1, 0.69, 0.28, gain * (j ? 0.99 : 4.6) * Math.exp(-j * 0.057), scale * (j ? 0.54 : 1.29))
          if (!j) spark(sx, sy, sz, 1, 0.41, 0.14, 0.51 * gain, scale * 5.5)
        }
        continue
      }
      if (!s.played) {
        view.copy(s.base).sub(camera.position)
        const distance = Math.max(1, view.length())
        const volume = Math.min(1, R / 29) * Math.min(1, 160 / distance)
        if (age <= Math.min(0.17, dt + 0.002) && volume > 0.22 && clock - lastBoom > 0.28) {
          sound.fire(view.dot(cameraRight) / distance, volume, distance)
          lastBoom = clock
        }
        s.played = true
      }
      const flash = Math.exp(-age * 6.9),
        fall = Math.exp(-age * (willow ? 0.81 : 1.23))
      spark(x, y, z, 1, 0.79, 0.47, flash * 3.2, scale * 10)
      spark(x, y, z, main[0], main[1], main[2], 0.35 * flash + 0.17 * fall, R * 2.55)
      const steps = lite ? 9 : 15,
        drag = willow ? 1.21 : 1.88,
        gravity = (willow ? 2.74 : 1.66) * scale
      const duration = willow ? 1.62 : s.kind === 'star' ? 0.53 : 0.92
      // Each star emits fine drifting cinders behind its leading point.
      for (const [dx, dy, dz, life, col, phase, brightness] of s.trail) {
        if (age > life + 0.21) continue
        const p = age / life,
          decay = Math.max(0, Math.min(1, (1.08 - p) * 2.68))
        const flicker = 0.81 + 0.19 * Math.cos(phase + age * 13)
        const light = brightness * decay * flicker,
          delay = Math.min(age, duration) / steps
        const shift = Math.max(0, Math.min(1, (p - 0.53) * 2))
        const r = col[0] + (1 - col[0]) * shift,
          g = col[1] + (0.62 - col[1]) * shift,
          b = col[2] + (0.16 - col[2]) * shift
        let ox, oy, oz
        for (let j = 0; j <= steps; j++) {
          const at = Math.max(0, age - j * delay)
          const f = 1 - Math.exp(-drag * at),
            tail = j / steps
          const px = x + dx * f + 0.83 * at * at,
            py = y + dy * f - gravity * at * at,
            pz = z + dz * f
          if (py < 0) break
          if (j > 0 && segments < lines && (j % 3 === 0 || j === steps)) {
            const q = segments++ * 6,
              power = light * (1 - tail * 0.935) * (willow ? 0.265 : 0.205) * Math.min(1, age * 3.5)
            verts[q] = ox
            verts[q + 1] = oy
            verts[q + 2] = oz
            verts[q + 3] = px
            verts[q + 4] = py
            verts[q + 5] = pz
            lum[q] = r * r * power
            lum[q + 1] = g * g * power
            lum[q + 2] = b * b * power
            lum[q + 3] = lum[q] * 0.84
            lum[q + 4] = lum[q + 1] * 0.84
            lum[q + 5] = lum[q + 2] * 0.84
          }
          if (j % 3 === 0) {
            ox = px
            oy = py
            oz = pz
          }
          if (!j) {
            spark(px, py, pz, r + 0.23, g + 0.21, b + 0.19, light * 2.14, scale * 0.94)
            spark(px, py, pz, r, g, b, light * 0.45, scale * 3.46)
          } else {
            const twinkle = willow ? 0.48 + 0.52 * Math.cos(j * 9 + phase + age * 17) : 0.88
            const k = (1 - tail) * light * twinkle * Math.min(1, age * 7)
            spark(px, py, pz, r, g, b, k * (willow ? 1.38 : 0.91), scale * (0.84 + 0.12 * tail))
          }
        }
      }
    }
    for (const a of Object.values(geom.attributes)) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, drawn * a.itemSize)
      a.needsUpdate = true
    }
    geom.setDrawRange(0, drawn)
    for (const a of Object.values(wires.attributes)) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, segments * 6)
      a.needsUpdate = true
    }
    wires.setDrawRange(0, segments * 2)
  }
  // A shallow response curve follows overlapping bursts without head snaps.
  // Different people react at different times and favour a side of the bay.
  const aim = { yaw: 0, pitch: 0 }
  function focus(a) {
    let x = burst[0] * 0.35,
      y = 37 * 0.35,
      z = burst[1] * 0.35,
      weight = 0.35
    const delay = 0.1 + 0.06 * (a.style % 7),
      side = Math.sin(a.phase) * 0.48
    for (const b of shells) {
      if (b.offshore) continue
      const elapsed = clock - b.detonate - delay
      if (elapsed <= 0 || elapsed > 2.8) continue
      const w =
        Math.min(1, elapsed * 3.1) ** 2 * Math.exp(-1.69 * elapsed) * b.R * 0.094 * (1 + (side * (b.x - burst[0])) / 65)
      x += b.x * w
      y += b.y * w
      z += b.z * w
      weight += w
    }
    const dx = x / weight - a.x,
      dz = z / weight - a.z
    aim.yaw = Math.atan2(dx, dz)
    aim.pitch = Math.atan2(y / weight - 1, Math.hypot(dx, dz))
    return aim
  }
  return { group, update, focus }
}
