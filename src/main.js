import './webkit-compat.js'
import { handheld as lite } from './raster.js'
import { setupLanguage, localizeTree, tr, lang } from './i18n.js'
import * as T from 'three'
import { makeFront, bearing, origin, local } from './promenade.js'
import { insidePoint } from './hotel-plan.js'
import { makeHotel } from './hotel.js'
import { makeHotelVisit } from './hotel-visit.js'
import { makeQuay50 } from './quay50.js'
import { makePark } from './park.js'
import { addBay, addSky, horizon, gulls } from './bay.js'
import { makeSkyline } from './skyline.js'
import { makePlay } from './play.js'
import { makeAlarm } from './bedtime.js'
import { makeDialogue } from './dialogue.js'
import { controls } from './nav.js'
import { createSound } from './sound.js'

import { makeResidents, installPortraits } from './residents.js'
import { makeOkura } from './okura.js'
import { makePier } from './waterside.js'
import { makeVehicles } from './vehicles.js'
import { makeQuays } from './quays.js'
import { makeDay } from './sun.js'
import { makeCity } from './city.js'
import { makeCafe } from './cafe.js'
import { makeLife } from './life.js'
import { makeCinema } from './cinema.js'
import { makeHanabi } from './hanabi.js'

import { makeYatai } from './yatai.js'
const frame = document.querySelector('canvas')
const loading = document.getElementById('loading')
const track = document.getElementById('loadTrack')
const steps = [
  '绘制天空与海岸',
  '准备港口交通',
  '搭建公园与街区',
  '生成行人',
  '布置码头与咖啡馆',
  '搭建夜市与天际线',
  '布置酒店内景',
  '渲染第一帧',
]
let failed = false
function error() {
  if (failed) return
  failed = true
  loading.setAttribute('role', 'alert')
  loading.innerHTML =
    '<strong>暂时无法启动 3D 画面</strong><span>请关闭其他标签页后重试。如果仍然打不开，请确认浏览器支持 WebGL 2。</span><button onclick="location.reload()">重新加载</button>'
  localizeTree(loading)
  document.body.classList.remove('ready')
}
frame.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  error()
})
// The document is the first completed task. Only a successful render earns 100%.
function progress(step) {
  const percent = Math.round(100 * step / (steps.length + 1))
  document.getElementById('loadLabel').textContent = tr(steps[step - 1] ?? '欢迎来到神户港')
  document.getElementById('loadPercent').textContent = percent + '%'
  track.setAttribute('aria-valuenow', percent)
  track.style.setProperty('--loaded', percent / 100)
}
async function stage(step) {
  if (failed) throw new Error('WebGL context lost')
  progress(step)
  // Give the browser a paint between synchronous scene builders.
  await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
  if (failed) throw new Error('WebGL context lost')
}
async function main() {
  setupLanguage()
  await stage(1)
  const renderer = new T.WebGLRenderer({
    canvas: frame,
    antialias: !lite,
    powerPreference: 'high-performance',
    alpha: false,
    preserveDrawingBuffer: false,
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.17, 1500)
  const sky = addSky(scene, renderer, lite)
  scene.background = new T.Color(0xa2d3fa)
  scene.fog = new T.FogExp2(0xc0d9ec, 0.00141)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.shadowMap.type = T.PCFShadowMap
  const ambient = new T.HemisphereLight(0xfffaff, 0xa5b4c8, 1.95)
  const sun = new T.DirectionalLight(0xfff6e2, 2.45)
  sun.target.position.copy(origin)
  sun.target.position.z += 4
  sun.position.copy(sun.target.position).add(new T.Vector3(-14.5, 35, -35))
  sun.castShadow = true
  const res = Math.min(renderer.capabilities.maxTextureSize, lite ? 1024 : 2048)
  sun.shadow.mapSize.set(res, res)
  const c = sun.shadow.camera
  Object.assign(c, { left: -24, right: 24, top: 21, bottom: -21, near: 1, far: 103 })
  c.updateProjectionMatrix()
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.000046
  sun.shadow.radius = 1.4
  scene.add(sun, ambient, sun.target)
  const front = makeFront()
  scene.add(front)
  await stage(2)
  const params = new URLSearchParams(location.search)
  const seed = params.has('seed') ? Number(params.get('seed')) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0]
  const life = makeLife(seed),
    vehicles = makeVehicles(seed)
  const fireworks = makeHanabi(lite)
  await stage(3)
  const park = makePark(lite),
    city = makeCity()
  await stage(4)
  const people = makeResidents(life, park.ground, fireworks.focus)
  await stage(5)
  const piers = makeQuays(),
    cafe = makeCafe()
  const quay = makeQuay50(vehicles)
  const extras = [quay, city, park, people, piers, cafe, vehicles, makePier(), makeOkura()]
  for (const o of extras) front.add(o.group)
  await stage(6)
  const obstacles = [[-7.23, 7.23, -0.94, 0.94], ...extras.flatMap((o) => o.obstacles)]
  const yatai = makeYatai(lite)
  obstacles.push(...yatai.obstacles)
  front.add(fireworks.group, yatai.group)
  const paths = [obstacles[0], ...park.obstacles, ...people.obstacles, ...cafe.obstacles, ...yatai.obstacles]
  life.init(paths, vehicles)
  const portraits = installPortraits(front)
  let lastNight = null
  const hotel = makeHotel()
  scene.add(hotel)

  const skyline = makeSkyline()
  scene.add(skyline.group)
  const hills = horizon(scene)
  const waves = addBay(scene, lite),
    birds = gulls(scene, life)
  const sound = createSound()
  const day = makeDay(scene, sun, ambient, renderer, camera, hotel, skyline.group, front)
  const walls = [...obstacles, ...(cafe.doorBounds || [])]
  await stage(7)
  const visit = makeHotelVisit(sound)
  life.visit = visit
  life.vehicles = vehicles
  front.add(visit.group)
  const nav = controls(camera, renderer, sound, day, walls, life, vehicles, visit, piers.lifts)
  life.nav = nav
  const space = { nav, life, vehicles, visit, camera, ground: park.ground }
  const dialogue = makeDialogue({ life, camera, front, obstacles: walls, seed, nav })
  const play = makePlay({
    openSleep: makeAlarm(day, nav),
    camera,
    front,
    renderer,
    nav,
    life,
    vehicles,
    dialogue,
    benches: [...park.benches, ...piers.benches, ...cafe.chairs],
    walls,
  })
  nav.bind(play)
  front.add(nav.avatar)
  const cinema = makeCinema(renderer, lite, front)
  const steer = new T.Vector3()
  let prev = performance.now(),
    elapsed = 0,
    low = 0,
    frames = 0
  let resolution = 1,
    fast = 0
  function resize() {
    const w = innerWidth,
      h = innerHeight
    const pixelRatio =
      Math.min(devicePixelRatio, lite ? 1.35 : 2, Math.sqrt((lite ? 640000 : 4400000) / Math.max(1, w * h))) * resolution
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(w, h, false)
    nav.resize(w, h)
  }
  resize()
  addEventListener('resize', resize)
  document.addEventListener('visibilitychange', () => {
    prev = performance.now()
    if (!document.hidden) nav.release()
  })
  function render(time) {
    if (failed) return
    const dt = Math.min(0.158, Math.max(0, (time - prev) / 1000))
    prev = time
    if (document.hidden) {
      requestAnimationFrame(render)
      return
    }
    elapsed += dt
    const t = elapsed
    nav.update(t, dt)
    const state = day.update(t, dt, lite)
    const flow = dt * state.speed
    vehicles.update(t, flow, state.day, camera, state.festival)
    const pedestrian = nav.following || nav.physicalPlayer?.y > 4.7 ? null : nav.physicalPlayer
    vehicles.traffic(life.actors, pedestrian, state.speed, nav.nudge, nav.riding)
    life.setPlayer(pedestrian)
    life.update(state, flow)
    nav.afterLife()
    const show = state.festival
    if (show !== lastNight) {
      lastNight = show
      renderer.shadowMap.needsUpdate = true
    }
    fireworks.update(dt, life.show, camera, sound)
    const stats = life.snapshot(),
      text =
        stats.visitors +
        tr(' 位游客') +
        (life.show ? ' · ' + stats.watching + tr(' 人观赏花火') :
          stats.kimono ? ' ' + tr('· 和服') + (lang === 'cn' ? ' ' : '') + stats.kimono + (lang === 'en' ? '' : ' 人') : '')
    const count = document.getElementById('attendance')
    if (count.textContent !== text) count.textContent = text
    portraits(t, state)
    yatai.update(t, dt, state.day, camera, show, life)
    sky(t, state)
    birds(t, show)
    skyline.update(t, state.day, state.hour)
    hills(state)
    for (const extra of extras) if (extra !== vehicles) extra.update(t, dt, state.day, camera, show, life)
    hotel.userData.update(state.day, state.night, camera)
    visit.updateDay(state.day, dt, state.hour)
    const eye = local(camera.position)
    camera.userData.spectator = !nav.player
    const room = insidePoint(eye.x, eye.z)
    if (lite) visit.restaurant.details.visible = Math.hypot(room.x, room.z + 59, eye.y - 10) < 65
    const clearance = Math.min(17.5 - Math.abs(room.x), 1 - room.z, room.z + 73, eye.y - 7.4, 39.5 - eye.y)
    state.interior = T.MathUtils.smoothstep(clearance, -0.5, 1.35)
    waves(t, state)
    quay.ferry.getWorldPosition(steer).sub(camera.position)
    const stand = steer.length()
    const pan = steer.normalize().applyQuaternion(camera.quaternion.clone().invert()).x
    if (sound.enabled) {
      Object.assign(space, { eye, room, state })
      sound.update(t, dt, stand * 0.55, nav.speed, pan, life.show, space)
    }
    dialogue.update(t, dt, state)
    play.update(t, dt, state)
    visit.suite.television.update(renderer, scene, camera, visit.group, fireworks, life.show, state, t, lite)
    cinema.render(scene, camera, state)
    play.draw(dt)
    nav.afterFrame()
    if (frames === 0) {
      if (renderer.getContext().isContextLost()) return error()
      progress(steps.length + 1)
      document.body.classList.add('ready')
      console.info('Kobe | WebGL 2', renderer.info.render.triangles, 'triangles', renderer.info.render.calls, 'draws')
    }
    frames++
    const minScale = lite ? 0.76 : 0.88
    if (dt > 0.045 && frames > 9 && resolution > minScale) {
      low++
      if (low > 21) {
        resolution = Math.max(minScale, resolution - 0.12)
        resize()
        low = 0
      }
    } else low = Math.max(0, low - 1)
    fast = dt < 0.023 && resolution < 1 ? fast + 1 : 0
    if (fast > 180) {
      resolution = Math.min(1, resolution + 0.12)
      fast = 0
      resize()
    }
    requestAnimationFrame(render)
  }
  await stage(8)
  render(prev)
}
main().catch((e) => {
  console.error(e)
  error()
})
