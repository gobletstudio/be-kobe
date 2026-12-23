// Run with node suite-test.cjs. Build only in memory. Exercise real meshes,
// interactions and render targets in both pointer and touch configurations.
const { chromium } = require('playwright-core')
const { buildSync } = require('esbuild')
const { existsSync } = require('node:fs')
const assert = require('node:assert/strict')

function exercise({ T, makeHotelVisit, makeWalker, hotelPoint, floors, wallet, makeHanabi, handheld }) {
  const check = (cond, message) => {
    if (!cond) throw Error(message)
  }
  const at = (x, z, h = 1.62) => new T.Vector3().copy(hotelPoint(x, z, floors[1] + h))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 16 / 9, 0.047, 800)
  const renderer = new T.WebGLRenderer()
  renderer.setSize(640, 360)
  const purse = wallet(),
    nav = { avatar: makeWalker().actor, toast() {} }
  const fireworks = makeHanabi(handheld)
  let bells = 0
  const visit = makeHotelVisit({
    ding() {
      bells++
    },
  })
  const { suite } = visit
  scene.add(visit.group, nav.avatar, fireworks.group)
  nav.avatar.visible = false
  scene.updateMatrixWorld()
  const advance = (p, n = 40) => {
    for (let i = 0; i < n; i++) visit.update(p, 1 / 30, () => {})
  }
  const blocked = (x, z) => {
    const p = at(x, z)
    return !!visit.blocked(p.x, p.z, p.y, false)
  }
  const walk = (...path) => {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, v] = path[i]
      for (let j = 0; j <= 70; j++) {
        const a = x + ((u - x) * j) / 70,
          b = z + ((v - z) * j) / 70
        check(!blocked(a, b), 'Blocked at ' + [a, b])
      }
    }
  }
  const aim = (p, x, y, z) => at(x, z, y).sub(p).normalize()
  const use = (p, x, y, z, label) => {
    const choice = visit.nearby(p, aim(p, x, y, z), p, purse.held)
    check(choice?.label === label, 'Expected ' + label + ', received ' + choice?.label)
    visit.use(p, choice, purse, nav)
    advance(p)
  }
  const render = (p, x, y, z, hour = 12) => {
    const show = hour >= 20 && hour < 21.2
    camera.position.copy(p)
    camera.lookAt(at(x, z, y))
    camera.updateMatrixWorld()
    suite.update(hour >= 18 ? 1 : 0, hour)
    suite.television.update(renderer, scene, camera, visit.group, fireworks, show, { hour }, hour * 100, handheld)
    check(!renderer.getRenderTarget() && visit.group.visible, 'TV did not restore main camera')
    renderer.render(scene, camera)
    check(!renderer.getContext().isContextLost(), 'WebGL context lost')
  }
  for (const [no, x, z, side] of [
    [1206, -4, -24.1, 1],
    [1213, 10.59, -52.1, -1],
  ]) {
    const p = at(x, z - side * 1.22)
    check(blocked(x, z), 'Entry was unlocked')
    visit.use(p, visit.nearby(p), purse, nav)
    advance(p)
    check(visit.roomNumber === no && !blocked(x, z), 'Room key ' + no)
    walk([x, z - side], [x, z + side * 2.01])
  }
  walk(
    [10.59, -54.34],
    [10.59, -57.2],
    [10.59, -59.69],
    [9.334, -59.69],
    [9.334, -64.019],
    [16.932, -64.019],
    [16.932, -53.015],
  )
  walk([10.59, -54.35], [10.59, -54.91], [12.671, -54.91], [12.671, -59.91], [13.83, -59.91], [13.83, -61.567])
  walk([10.59, -54.35], [8.673, -54.35])
  check(blocked(18.41, -60.01) && blocked(8, -64.865) && blocked(16.11, -58), 'Facade escape')
  check(suite.seats.filter((s) => s.bed).length === 4, 'Missing pillows')
  for (const [a, b, x, z] of [
    [10.596, -57.54, 8.72, -57.58],
    [-4.05, -19.62, -5.88, -19.589],
  ]) {
    const p = at(a, b)
    check(visit.seatAt(p, aim(p, x, 0.651, z))?.bed, 'Bed is not reachable')
  }
  visit.wake()
  check(bells === 1, 'Alarm did not ring')
  for (const seat of suite.seats.filter((s) => !s.bed && s.x > 0)) {
    const distance = seat.x === 13.993 ? 0 : 0.704
    const x = seat.x + (distance ? distance * Math.sin(seat.yaw) : -0.79)
    const z = seat.z + distance * Math.cos(seat.yaw)
    const p = at(x, z)
    check(!blocked(x, z), 'Obstructed seat approach at ' + [x, z])
    check(visit.seatAt(p, aim(p, seat.x, seat.cushion, seat.z))?.sofa, 'Missed seat at ' + [seat.x, seat.z])
  }
  for (const [x, z, side, edge] of [
    [-4, -15.65, 1, -6.805],
    [9.499, -60.55, -1, 7.85],
    [13.901, -60.55, -1, 12.15],
  ]) {
    const p = at(x, z - side * 1.051),
      sound = visit.seaSound(p)
    check(!blocked(x, z), 'Initial balcony door')
    use(p, x, 1.2, z, '关上阳台门')
    check(blocked(x, z) && visit.seaSound(p) < sound, 'Glass did not stop footsteps and attenuate sound')
    advance(at(x, z - side * 0.422))
    check(blocked(x, z), 'Door opened on approach')
    use(at(x, z + side * 1.01), x, 1.1, z, '打开阳台门')
    check(!blocked(x, z), 'Door cannot be opened from outside')
    use(p, edge, 1.15, z - side * 0.24, '拉上窗帘')
    check(blocked(x, z), 'Curtain collider')
    use(p, x, 1.36, z - side * 0.24, '拉开窗帘')
    check(!blocked(x, z), 'Curtain did not clear')
  }
  for (const [x, z] of [
    [-2.946, -21.905],
    [11.466, -53.227],
  ]) {
    const p = at(x - 1.053, z)
    use(p, x, 0.519, z, '打开冰箱')
    use(p, x + 0.122, 0.559, z, '取出柚子汽水')
    check(purse.held?.action === '喝' && purse.money === 5000, 'Minibar item')
    while (purse.held) purse.use()
  }
  for (const [x, z] of [
    [-7.036, -22.371],
    [7.564, -54.021],
  ]) {
    const p = at(x + 1.225, z - 0.269)
    const hair = nav.avatar.getObjectByName('People · reflected guest hair')
    const cloth = nav.avatar.children.find((o) => o.isSkinnedMesh).geometry.attributes.color
    const previous = hair.geometry,
      version = cloth.version
    use(p, x, 1.742, z, '整理发型')
    use(p, x, 1.345, z, '更换西装')
    check(previous !== hair.geometry && cloth.version > version, 'Mirror customization')
    render(p, x, 1.63, z)
    use(p, x, 1.482, z - 0.608, '关闭浴室灯')
    use(p, x, 1.482, z - 0.608, '打开浴室灯')
  }
  for (const [px, pz, x, y, z, label] of [
    [-4.356, -20.623, -6.687, 1.416, -20.622, '床头灯'],
    [10.114, -56.548, 7.913, 1.416, -56.548, '床头灯'],
    [14.21, -56.156, 15.319, 1.5, -56.092, '落地灯'],
  ]) {
    const p = at(px, pz)
    use(p, x, y, z, '关闭' + label)
    render(p, x, y, z, 23)
    use(p, x, y, z, '打开' + label)
  }
  const tv = at(14.281, -58.05)
  const next = (label, hour) => {
    use(tv, 11.891, 1.405, -58.05, label)
    render(tv, 11.891, 1.405, -58.05, hour)
  }
  for (let i = 0; i < 2; i++) {
    next('打开电视 · 港口实况', 11)
    next('换台 · 天气预报', 12)
    next('换台 · 花火频道', 20.3)
    next('关闭电视', 21.7)
  }
  const maps = new Set(),
    buffers = new Set()
  suite.group.traverse((o) => {
    const g = o.geometry
    if (g) for (const a of [...Object.values(g.attributes), g.index]) if (a) buffers.add(a.array.buffer)
    if (o.material?.map?.isCanvasTexture) maps.add(o.material.map.image)
    for (const { value } of Object.values(o.material?.uniforms || {})) if (value?.isCanvasTexture) maps.add(value.image)
  })
  const mib = (bytes) => Number((bytes / 1048576).toFixed(2))
  return {
    handheld,
    canvasMiB: mib([...maps].reduce((a, c) => a + c.width * c.height * 4, 0)),
    geometryMiB: mib([...buffers].reduce((a, b) => a + b.byteLength, 0)),
    seats: suite.seats.length,
  }
}
const contents = `
import * as T from 'three'
import {makeHotelVisit} from './hotel-visit.js'
import {makeWalker} from './mirror-guest.js'
import {hotelPoint,floors} from './hotel-plan.js'
import {wallet} from './market.js'
import {makeHanabi} from './hanabi.js'
import {handheld} from './raster.js'
window.test=()=> (${exercise.toString()})({T,makeHotelVisit,makeWalker,hotelPoint,floors,wallet,makeHanabi,handheld})
`
async function run() {
  const executablePath =
    process.env.CHROME_PATH ||
    [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/usr/bin/chromium',
      '/usr/bin/google-chrome',
    ].find(existsSync)
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-webgl', '--enable-gpu'] })
  try {
    const source = buildSync({
      stdin: { contents, resolveDir: __dirname },
      bundle: true,
      write: false,
      target: 'es2020',
    }).outputFiles[0].text
    const results = []
    for (const touch of [false, true]) {
      const page = await browser.newPage({
        hasTouch: touch,
        isMobile: touch,
        viewport: touch ? { width: 390, height: 844 } : { width: 1200, height: 720 },
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      await page.addScriptTag({ content: source })
      const stats = await page.evaluate(() => window.test())
      console.log('12F', stats)
      results.push(stats)
      assert.equal(stats.handheld, touch)
      assert.deepEqual(errors, [])
      await page.close()
    }
    assert.ok(results[1].canvasMiB < results[0].canvasMiB, 'Mobile textures should be smaller')
    console.log('Guest rooms, wraparound deck, fixtures, TV, wake chime and mirror passed')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
