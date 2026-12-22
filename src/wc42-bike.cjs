// node wc42-bike.cjs [model number] [height factor] [time offset] [file tag]
const fs = require('node:fs'),
  path = require('node:path')
const { chromium } = require('playwright-core')
const esbuild = require('esbuild')
function render(T, makeResidents, installPortraits, makeVehicles, makeLife, fit, { model, height, time }) {
  const life = { ...makeLife(341) }
  const a = life.actors.find((a) => !a.child && a.kind === 'guest' && a.id > 0 && a.female)
  Object.assign(a, {
    height,
    shirt: 0xf7b752,
    shoe: 0x4179a3,
    pants: 0x314568,
    shoes: 1,
    coat: -1,
    top: 7,
    bag: -1,
    pack: -1,
    hat: -1,
    watch: -1,
    necklace: -1,
    visible: false,
    step: 0,
    seat: 0,
    walk: 0,
    generation: 1,
    handStart: 0,
    start: 0,
    x: 0,
    z: 0,
    yaw: 0,
    style: 137,
    state: 'ride',
    pose: 'wait',
    hand: '',
  })
  life.actors = [a]
  const scene = new T.Scene(),
    light = new T.DirectionalLight(0xfff7eb, 2.24)
  light.position.set(-4, 7, 3)
  scene.background = new T.Color(0xeff5fc)
  const people = makeResidents(life, () => 0),
    vehicles = makeVehicles(341)
  for (const m of vehicles.group.children) m.visible = false
  scene.add(people.group, vehicles.group, light, new T.HemisphereLight(0xfffbff, 0xcedced, 2))
  const portraits = installPortraits(scene)
  const day = { day: 1, dusk: 0, night: 0, direction: new T.Vector3(-0.3, 0.83, 0.4) }
  const grid = new T.GridHelper(20, 80, 0x859bae, 0xd3dfe9)
  scene.add(grid)
  const W = 516,
    H = 466,
    gap = 4
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true })
  renderer.setSize(W, H)
  const cam = new T.OrthographicCamera((-1.05 * W) / H, (1.05 * W) / H, 1.05, -1.05, 0.02, 18)
  const out = document.createElement('canvas')
  out.width = 4 * (W + gap) - gap
  out.height = 2 * (H + gap) - gap
  const ctx = out.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, out.width, out.height)
  const dt = (fit.rollout * height * 2 * Math.PI) / (5.21 * 72)
  vehicles.trip('bike', model, true, a.id, height)
  const errors = { crankMm: 0, soleMm: 0, lateralMm: 0, gripMm: 0, rollMm: 0 }
  let first,
    last,
    readings = 0,
    grips = 0
  const m = new T.Matrix4(),
    inv = new T.Matrix4(),
    p = new T.Vector3()
  for (let j = 0; j <= 72; j++) {
    const t = time + j * dt
    life.time = t
    vehicles.update(t, j ? dt : time, 1)
    vehicles.step(j ? dt : time)
    a.bike = vehicles.rider(a.id)
    if (!a.bike) throw Error('rider missing')
    portraits(t, day)
    people.update(t, dt, 1)
    scene.updateMatrixWorld(true)
    const bike = vehicles.group.children.find((b) => b.name.startsWith('Meriken / bike'))
    const crank = bike.getObjectByName('pedals'),
      wheel = bike.getObjectByName('wheelBack')
    const L = bike.getObjectByName('pedalL'),
      R = bike.getObjectByName('pedalR')
    const phase = crank.rotation.x
    inv.copy(bike.matrixWorld).invert()
    for (const obj of [L, R]) {
      const side = obj === L ? 1 : -1
      p.set(side * fit.padX, 0, side * fit.radius).applyMatrix4(crank.matrix)
      const d = p.distanceTo(obj.position) * 1000
      errors.crankMm = Math.max(errors.crankMm, d)
    }
    const wh = wheel.rotation.x
    if (last) {
      if (phase <= last.phase || wh <= last.wh) throw Error('backward pedalling')
      const dd = last.pos.distanceTo(bike.position) / height
      errors.rollMm = Math.max(errors.rollMm, 1000 * Math.abs(dd - (wh - last.wh) * wheel.position.y))
    }
    last = { phase, wh, pos: bike.position.clone() }
    if (!first) first = last
    for (const mesh of people.group.children) {
      const sole = mesh.name === 'People · sole',
        grip = mesh.name.startsWith('People · handgrip')
      if (!mesh.isInstancedMesh || !mesh.visible || !(sole || grip)) continue
      for (let k = 0; k < mesh.count; k++) {
        mesh.getMatrixAt(k, m)
        m.premultiply(inv)
        if (grip) {
          p.set(0, -0.078, 0.035).applyMatrix4(m)
          const d = Math.hypot(Math.abs(p.x) - fit.barX, p.y - fit.barY, p.z - fit.barZ)
          errors.gripMm = Math.max(errors.gripMm, d * 1000)
          grips++
        } else {
          if (Math.abs(m.elements[5]) > 0.016) continue
          p.set(0, -0.5, 0).applyMatrix4(m)
          const pad = (p.x > 0 ? L : R).position
          errors.soleMm = Math.max(errors.soleMm, Math.abs(p.y - pad.y - fit.padHalf) * 1000)
          errors.lateralMm = Math.max(errors.lateralMm, Math.abs(p.x - pad.x) * 1000)
          if (Math.abs(p.z - pad.z) > 0.073) throw Error('shoe not covering pedal')
          readings++
        }
      }
    }
    if (j % 9 === 0 && j < 72) {
      const i = j / 9
      grid.position.copy(bike.position)
      grid.quaternion.copy(bike.quaternion)
      cam.position.set(-4, 1.245, 0.55).multiplyScalar(height).applyQuaternion(bike.quaternion).add(bike.position)
      cam.lookAt(new T.Vector3(0, 0.92 * height, 0).applyQuaternion(bike.quaternion).add(bike.position))
      cam.zoom = 1 / height
      cam.updateProjectionMatrix()
      renderer.render(scene, cam)
      ctx.drawImage(renderer.domElement, (i % 4) * (W + gap), Math.floor(i / 4) * (H + gap))
    }
  }
  people.group.visible = false
  for (const m of vehicles.group.children) m.visible = !m.isGroup
  grid.position.set(109.94, 0, 36.06)
  grid.quaternion.identity()
  renderer.setSize(1344, 840)
  cam.left = -0.72
  cam.right = 0.72
  cam.top = 0.45
  cam.bottom = -0.45
  cam.zoom = 1
  cam.updateProjectionMatrix()
  cam.position.set(111.1, 1.14, 37.29)
  cam.lookAt(109.94, 0.37, 36.06)
  renderer.render(scene, cam)
  return {
    jpg: out.toDataURL('image/jpeg', 0.96),
    parked: renderer.domElement.toDataURL('image/jpeg', 0.96),
    metrics: {
      errors,
      readings,
      grips,
      turns: (last.phase - first.phase) / (2 * Math.PI),
      wheelTurns: (last.wh - first.wh) / (2 * Math.PI),
    },
  }
}
;(async () => {
  const entry = await esbuild.build({
    stdin: {
      contents: `import * as T from 'three'; import {makeResidents,installPortraits} from './residents.js';import {makeLife} from './life.js';import {makeVehicles} from './vehicles.js';import {bikeFit} from './cycling.js';window.sample=config=>(${render.toString()})(T,makeResidents,installPortraits,makeVehicles,makeLife,bikeFit,config)`,
      resolveDir: __dirname,
    },
    bundle: true,
    format: 'iife',
    write: false,
  })
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-gpu', '--use-angle=d3d11', '--enable-webgl'],
  })
  try {
    const page = await browser.newPage()
    page.on('pageerror', console.error)
    page.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text())
    })
    await page.addScriptTag({ content: entry.outputFiles[0].text })
    const config = { model: +process.argv[2] || 0, height: +process.argv[3] || 1, time: +process.argv[4] || 2 }
    const { jpg, parked, metrics } = await page.evaluate((c) => window.sample(c), config)
    const file = path.join(__dirname, 'wc42-bike' + (process.argv[5] || '').replace(/[^A-Za-z0-9_-]/g, '') + '.jpg')
    fs.writeFileSync(file, Buffer.from(jpg.split(',')[1], 'base64'))
    if (!process.argv[5])
      fs.writeFileSync(path.join(__dirname, 'wc42-parked.jpg'), Buffer.from(parked.split(',')[1], 'base64'))
    console.log(file, JSON.stringify({ config, metrics }))
    if (metrics.readings !== 146 || metrics.grips !== 146 || Math.max(...Object.values(metrics.errors)) > 0.1)
      process.exitCode = 2
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
