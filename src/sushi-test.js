import { chromium } from 'playwright-core'
import { buildSync } from 'esbuild'
import { strict as assert } from 'node:assert'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
const source = buildSync({
  stdin: {
    contents: `
import * as T from 'three'
import {makeSushiIsland} from './sushi.js'
window.newIsland=makeSushiIsland
const island = window.island = makeSushiIsland()
const scene = new T.Scene(), camera = new T.PerspectiveCamera(45,1.5,.17,1500), r=new T.WebGLRenderer({antialias:true})
scene.background=new T.Color(0xd5c6ab)
r.setSize(1290,860)
document.body.appendChild(r.domElement)
scene.add(island.group)
island.group.position.z=0
const floor = new T.Mesh(new T.PlaneGeometry(22,22),new T.MeshBasicMaterial({color:0xc9b996}))
floor.rotation.x=-Math.PI/2
scene.add(floor)
window.shot=(dt,u=[0,1.53,2.1,0,1.26,.696,45])=>{
island.update(dt,1)
camera.position.set(...u.slice(0,3))
camera.lookAt(...u.slice(3,6))
camera.fov=u[6];camera.updateProjectionMatrix()
r.render(scene,camera)
return {image:r.domElement.toDataURL('image/png'),calls:r.info.render.calls,triangles:r.info.render.triangles}
}
`,
    resolveDir: fileURLToPath(new URL('.', import.meta.url)),
  },
  bundle: true,
  write: false,
  format: 'iife',
}).outputFiles[0].text
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  headless: true,
  args: ['--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-webgl'],
})
try {
  const errors = []
  const p = await b.newPage({ viewport: { width: 1290, height: 860 } })
  p.on('console', (m) => console.log(m.text().slice(0, 500)))
  p.on('pageerror', (err) => {
    errors.push(err.toString())
    console.log(err)
  })
  await p.setContent('<body style="margin:0"></body>')
  await p.addScriptTag({ content: source })
  const shot = async (dt, name, view) => {
    await p.evaluate(
      ([dt, view]) => {
        const { calls, triangles } = window.shot(dt, view)
        console.log(calls + ' draws, ' + triangles + ' triangles')
      },
      [dt, view],
    )
    await p.screenshot({ path: path.join(tmpdir(), 'sushi51-' + name + '.png') })
  }
  if (process.argv.includes('--gallery')) {
    await shot(0.79, 'chef')
    await shot(0, 'wide', [0.68, 1.55, 5.9, 0, 1.25, 0.75, 39])
    await shot(0, 'prep', [0.25, 1.6, 1.79, -0.013, 1.06, 0.743, 22])
    await shot(0, 'trays', [0, 1.56, 1.7, 0, 1, 1.125, 56])
    await shot(1.62, 'scoop')
    await shot(1.05, 'knead')
    await shot(1.96, 'dress')
    await shot(1.47, 'serve')
    await shot(0, 'side', [1.55, 1.49, 1.55, -0.104, 1.256, 0.678, 35])
    await shot(12.68, 'sheet')
    await shot(0.43, 'wrap')
    await shot(0.4, 'band')
    await shot(1.22, 'roes')
    await shot(0.72, 'uni')
    await shot(1.2, 'spare')
    await shot(0.62, 'reserve')
    await shot(0.54, 'bento')
    await shot(0.2, 'reset')
  }
  const ordered = await p.evaluate(() => {
    const { foods, update } = window.newIsland()
    const plated = () => foods.map((f) => f.available())
    const initial = foods.map((f) => f.take()?.name)
    const states = [plated()]
    for (let i = 0; i < 3; i++) {
      update(6.91)
      states.push(plated())
      update(0.02)
      states.push(plated())
      const bite = foods[i].take()
      if (!bite || bite.name !== initial[i]) throw Error('Missing or mismatched portion')
      update(0.4)
      if (foods[i].available() || foods[i].take()) throw Error('Duplicated portion while withdrawing hand')
      update(0.55)
    }
    update(65)
    return { states, final: plated() }
  })
  assert.deepEqual(ordered.states, [
    [false, false, false],
    [false, false, false],
    [true, false, false],
    [false, false, false],
    [false, true, false],
    [false, false, false],
    [false, false, true],
  ])
  assert.deepEqual(ordered.final, [true, true, true])
  const status = await p.evaluate(() => {
    const { foods, group, update } = window.island
    const finite = () => {
      group.updateMatrixWorld(true)
      group.traverseVisible((o) => {
        if (o.matrixWorld.elements.some((x) => !Number.isFinite(x))) throw Error('Invalid transform: ' + o.name)
      })
    }
    const count = []
    for (const f of foods) {
      let n = 0
      while (f.available() && n < 3) {
        const bite = f.take()
        if (!bite || bite.name !== f.name) throw Error('wrong bite')
        n++
      }
      if (f.take()) throw Error('took absent sushi')
      count.push(n)
    }
    const hands = group.children.filter((o) => o.name === '手のひら')
    if (hands.length !== 2) throw Error('Expected both hands')
    const jumps = []
    for (let j = 0; j < 4500; j++) {
      const before = hands.map((hand) => hand.position.clone())
      update(0.02, 0.62)
      finite()
      const jump = Math.max(...hands.map((hand, i) => hand.position.distanceTo(before[i])))
      if (jump > 0.1) jumps.push({ t: j * 0.02, jump })
    }
    if (jumps.length) throw Error('Hand discontinuity: ' + JSON.stringify(jumps))
    return { count, restocked: foods.map((f) => f.available()), refs: foods.map((f) => [f.name, f.x, f.y, f.z]) }
  })
  console.log(status)
  assert.deepEqual(status.restocked, [true, true, true])
  assert.ok(status.count.every((n) => n >= 1 && n <= 2))
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
