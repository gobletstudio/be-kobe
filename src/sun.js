import { tr } from './i18n.js'
import * as T from 'three'
import { finale } from './viewing.js'
import { nightHours, trading } from './shops.js'
import { bearing, local, world } from './promenade.js'
import { isRampView } from './waterside.js'
import { hotelPoint } from './hotel-plan.js'
const { smoothstep, lerp } = T.MathUtils,
  PI = Math.PI
const tint = (c) => new T.Color(c)
function paint(c, a, b, k) {
  c.copy(a).lerp(b, k)
}
export function makeDay(scene, sun, hemi, renderer, camera, hotel, skyline, front) {
  const apron = hotelPoint(4, 9.5)
  const coveredWalk = world(new T.Vector3(apron.x, apron.y, apron.z))
  const button = (id) => document.getElementById(id)
  const slider = button('hours'),
    rate = button('rate'),
    clock = button('clock'),
    play = button('playTime')
  let sequenceEnd = null,
    hour = 12.76,
    running = true,
    scale = 60,
    prevMinute = -1
  const state = {
    seek: 0,
    speed: 1,
    direction: new T.Vector3(),
    day: 1,
    height: 1,
    dusk: 0,
    night: 0,
    hour: hour,
    light: new T.Color(),
    haze: new T.Color(),
  }
  const signEmissive = new Map(),
    coast = new Set()
  for (const obj of [hotel, skyline])
    obj.traverse((o) => {
      if (o.material?.isMeshBasicMaterial && !o.material.userData.luminous) coast.add(o.material)
    })
  front.traverse((o) => {
    if (o.name.startsWith('BE KOBE · ')) for (const m of o.material) signEmissive.set(m, m.emissive.clone())
  })
  const pad = (n) => String(n).padStart(2, '0')
  function refresh() {
    const min = Math.floor(hour * 60 + 1e-7)
    if (prevMinute === min) return
    prevMinute = min
    const on = hour >= 20 && hour < finale
    button('festivalName').textContent = tr(on ? '回到白天' : '花火大会')
    button('festival').classList.toggle('night', on)
    button('festival').title = tr(on ? '回到白天地标机位' : '海上花火 · K　夏祭夜市 · X')
    clock.textContent = button('timeOut').textContent = pad(Math.floor(min / 60)) + ':' + pad(min % 60)
    slider.value = min
    slider.style.setProperty('--cursor', (min / 1439) * 100 + '%')
    button('phase').textContent = tr(on
      ? '花火大会'
      : hour >= finale && hour < 23
        ? '散场'
        : hour >= 17.15 && hour < 18.55
          ? '海上日落'
          : hour >= 16.55 && hour < 20
            ? '夏祭入场'
            : hour < 5.42
              ? '深夜'
              : hour < 6.85
                ? '海上日出'
                : hour < 11
                  ? '上午'
                  : hour < 14
                    ? '正午'
                    : hour < 16.55
                      ? '午后'
                      : '夜间')
  }
  function run(v) {
    running = v
    play.textContent = tr(running ? '暂停' : '播放')
    play.setAttribute('aria-pressed', String(v))
    button('tempo').textContent = running ? '×' + (sequenceEnd == null ? scale : 60) : tr('已暂停')
  }
  function set(h, freeze = true, overnight = false) {
    hour = ((h % 24) + 24) % 24
    if (freeze) {
      sequenceEnd = null
      state.seek++
      state.overnight = overnight
      run(false)
    }
    refresh()
  }
  function segment(start, end) {
    set(start)
    sequenceEnd = end
    run(true)
  }
  function sequence(morning) {
    segment(morning ? 5.8 : 17.63, morning ? 6.37 : 18.2)
  }
  slider.oninput = () => set(+slider.value / 60)
  rate.onchange = () => {
    sequenceEnd = null
    scale = +rate.value
    run(true)
  }
  play.onclick = () => run(!running)
  for (const b of document.querySelectorAll('[data-hour]')) b.onclick = () => set(+b.dataset.hour)
  const c = {
    blush: tint(0xfcb9c0),
    amber: tint(0xfc8260),
    sun: tint(0xfff6e2),
    fire: tint(0xff8d46),
    moon: tint(0xa8bdff),
    sky: tint(0xfffaff),
    gr: tint(0xa5b4c8),
    rose: tint(0xffc4ac),
    silver: tint(0x879fef),
    gray: tint(0x7569a5),
    dust: tint(0x966575),
    haze: tint(0xc0d9ec),
    orange: tint(0xf9a779),
    blue: tint(0x142747),
    white: tint(0xffffff),
    carmine: tint(0xe6957a),
    cold: tint(0x405683),
  }
  const forward = new T.Vector3(),
    target = new T.Vector3(),
    dir = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  let last = -1,
    oldHour = -1
  function update(t, dt, lite) {
    if (running) {
      if (sequenceEnd == null) set(hour + (scale * dt) / 3600, false)
      else {
        set(Math.min(sequenceEnd, hour + dt / 60), false)
        if (hour >= sequenceEnd - 1e-7) {
          sequenceEnd = null
          run(false)
        }
      }
    }
    const phase = ((hour - 12) * PI) / 12,
      lat = (34.68 * PI) / 180
    const m = Math.cos(phase),
      alt = m * Math.cos(lat)
    const day = smoothstep(alt, -0.122, 0.42),
      dusk = smoothstep(alt, -0.135, -0.014) * (1 - smoothstep(alt, 0.04, 0.42)),
      night = 1 - smoothstep(alt, -0.157, 0.055)
    // Stage both ends of the arc within the visible bay. Use one world-space
    // light vector for the actual disc, its reflection and the long shadows.
    const dawn = 1 - smoothstep(hour, 9, 15)
    const azimuth = -0.38 - 0.4 * smoothstep(hour, 5.35, 18.65)
    const lunar = -2.81
    const az = lerp(lunar, azimuth, smoothstep(hour, 0, 5.3) * (1 - smoothstep(hour, 18.7, 24)))
    const horizontal = Math.sqrt(1 - alt * alt)
    state.direction.set(horizontal * Math.sin(az), alt, -horizontal * Math.cos(az)).applyAxisAngle(up, bearing)
    state.dawn = dawn
    Object.assign(state, {
      azimuth: az,
      day,
      dusk,
      night,
      height: alt,
      hour,
      speed: running && sequenceEnd == null ? Math.max(1, scale / 60) : 1,
      festival: trading(nightHours, hour),
    })
    paint(state.haze, c.blue, c.haze, day)
    state.haze.lerp(c.orange, dusk * 0.82)
    scene.fog.color.copy(state.haze).lerp(dawn > 0.5 ? c.blush : c.amber, dusk * 0.59)
    scene.fog.density = 0.00136 + 0.0006 * dusk + 0.00029 * night
    state.haze.lerp(dawn > 0.5 ? c.blush : c.amber, dusk * 0.59)
    scene.background.copy(state.haze)
    paint(hemi.color, c.silver, c.sky, day)
    hemi.color.lerp(c.rose, dusk * 0.55)
    paint(hemi.groundColor, c.gray, c.gr, day)
    hemi.groundColor.lerp(c.dust, dusk * 0.65)
    hemi.intensity = 0.78 + 1.21 * day + 0.48 * dusk
    paint(sun.color, c.fire, c.sun, smoothstep(alt, 0.052, 0.675))
    sun.color.lerp(c.moon, night)
    sun.intensity = (0.97 + 1.57 * smoothstep(alt, 0.021, 0.61)) * smoothstep(alt, -0.013, 0.08) + night * 0.28
    paint(state.light, c.cold, c.white, day)
    state.light.lerp(c.carmine, dusk * 0.6)
    for (const mat of coast) mat.color.copy(state.light)
    for (const [mat, base] of signEmissive) {
      mat.emissive.copy(base).multiplyScalar(0.24 + 0.76 * day + 0.42 * dusk)
      mat.emissive.r += night * 0.22
      mat.emissive.g += night * 0.31
      mat.emissive.b += night * 0.52
    }
    if (t - last > (lite ? 0.088 : 0.048) || Math.abs(oldHour - hour) > 0.055 || last < 0) {
      last = t
      oldHour = hour
      camera.getWorldDirection(forward)
      forward.y = 0
      forward.normalize()
      // The raised entrance is at pedestrian scale even though it is above
      // the aerial-view cutoff. Anchor the map here to resolve the slim
      // canopy rails and avoid shadow bands that swim when looking around.
      const forecourt = camera.position.y > 7 && camera.position.distanceToSquared(coveredWalk) < 19 * 19
      // Keep the same pedestrian-scale map along the slope. Otherwise the
      // 7 m aerial cutoff coarsens the canopy shadows halfway up the ramp.
      const ramp = isRampView(local(camera.position))
      const high = camera.position.y > 7 && !forecourt && !ramp
      if (forecourt) target.copy(coveredWalk)
      else if (ramp) target.copy(camera.position)
      else {
        target.copy(camera.position).addScaledVector(forward, high ? 68 : 9)
        target.y = 0
      }
      sun.shadow.radius = forecourt || ramp ? 0.82 : 1.4
      const span = forecourt ? 27 : high ? 94 : 36
      const shadow = sun.shadow.camera
      if (shadow.right !== span) {
        Object.assign(shadow, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 430 })
        shadow.updateProjectionMatrix()
      }
      target.x = Math.round(target.x * 4) / 4
      target.z = Math.round(target.z * 4) / 4
      dir.copy(state.direction)
      if (alt < -0.018) dir.negate()
      dir.y = Math.max(dir.y, 0.052)
      dir.normalize()
      sun.target.position.copy(target)
      sun.position.copy(target).addScaledVector(dir, 208)
      renderer.shadowMap.needsUpdate = true
    }
    return state
  }
  refresh()
  run(true)
  return {
    state,
    get running() {
      return running
    },
    update,
    set,
    run,
    sequence,
    segment,
    toggle() {
      run(!running)
    },
    step(h) {
      set(hour + h)
    },
  }
}
