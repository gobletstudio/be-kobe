// node mobile-test.cjs  (optional CHROME_PATH) or node mobile-test.cjs --webkit
// Touch emulation checks first-frame resources and controls. It can't
// reproduce iOS process limits. Canvas bytes exclude WebGL copies and mipmaps.
const assert = require('node:assert/strict')
const { existsSync, readFileSync } = require('node:fs')
const { chromium, webkit, devices } = require('playwright-core')
const { compile } = require('./build.cjs')
const read = file => readFileSync(file, 'utf8')

function measure() {
  const { scene, renderer, visit } = window.firstFrame
  const images = new Set()
  const buffers = new Set()
  function collect(texture) {
    if (texture?.isCanvasTexture && texture.image) images.add(texture.image)
  }
  scene.traverse(node => {
    const geometry = node.geometry
    if (geometry) {
      for (const attribute of [...Object.values(geometry.attributes), geometry.index]) {
        if (attribute?.array) buffers.add(attribute.array.buffer)
      }
    }
    for (const material of [node.material].flat()) {
      if (!material) continue
      Object.values(material).forEach(collect)
      for (const { value } of Object.values(material.uniforms || {})) {
        if (Array.isArray(value)) value.forEach(collect)
        else collect(value)
      }
    }
  })
  return {
    coarse: matchMedia('(pointer: coarse)').matches,
    frame: [renderer.domElement.width, renderer.domElement.height],
    canvases: images.size,
    canvasMiB: [...images].reduce((n, c) => n + c.width * c.height * 4, 0) / 1048576,
    geometryMiB: [...buffers].reduce((n, b) => n + b.byteLength, 0) / 1048576,
    textures: renderer.info.memory.textures,
    triangles: renderer.info.render.triangles,
    diningDetails: visit.restaurant.details.visible,
    contextLost: renderer.getContext().isContextLost(),
  }
}

async function run() {
  process.chdir(__dirname)
  const source = read('main.js')
  assert.ok(source.includes('render(prev)'), 'Update the first-frame test hook')
  const bundle = await compile('cn', source.replace('render(prev)', 'render(prev);window.firstFrame={scene,renderer,visit}'))
  const html = read('index.html').replace('/* GAMES */', () => read('games.css'))
  const executablePath = process.env.CHROME_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].find(existsSync)
  const useWebKit = process.argv.includes('--webkit')
  const browser = useWebKit ? await webkit.launch({ headless: true }) :
    await chromium.launch({ executablePath, headless: true, args: ['--enable-webgl', '--enable-gpu'] })
  try {
    const page = await browser.newPage(useWebKit ? devices['iPhone 13'] : {
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', message => { if (message.type() === 'error') console.error(message.text()) })
    await page.route('https://be-kobe.test/**', route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }))
    await page.goto('https://be-kobe.test/?seed=341')
    if (useWebKit) await page.evaluate(() => {
      delete Array.prototype.at
      delete Object.hasOwn
      delete CanvasRenderingContext2D.prototype.roundRect
    })
    const bar = page.locator('#loading [role="progressbar"]')
    assert.ok(await bar.isVisible(), 'The loader must appear before the scene script arrives')
    assert.equal(await bar.getAttribute('aria-valuemin'), '0')
    assert.equal(await bar.getAttribute('aria-valuemax'), '100')
    assert.equal(await bar.getAttribute('aria-valuenow'), null, 'Download progress should be indeterminate')
    await bar.evaluate(element => {
      window.loadSteps = []
      const observer = new MutationObserver(() => {
        window.loadSteps.push({
          value: Number(element.getAttribute('aria-valuenow')),
          text: document.getElementById('loadPercent').textContent.trim(),
          ready: document.body.classList.contains('ready'),
        })
      })
      observer.observe(element, { attributeFilter: ['aria-valuenow'] })
    })
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    await page.waitForFunction(() => window.firstFrame || document.querySelector('#loading button'), null, { timeout: 90000 })
    assert.deepEqual(errors, [])
    assert.ok(await page.locator('body.ready > canvas').first().isVisible(), 'Scene did not become ready')
    const stats = await page.evaluate(measure)
    console.log('Mobile seed=341', stats)
    assert.ok(stats.coarse && !stats.contextLost, 'Expected touch controls and an active WebGL context')
    assert.ok(stats.canvasMiB > 0 && stats.canvasMiB <= 100, 'Scene CanvasTexture budget exceeded or unavailable')
    assert.equal(stats.diningDetails, false, 'Close-up restaurant details should start hidden')
    assert.ok(stats.frame[0] * stats.frame[1] <= 640000, 'Drawing buffer budget exceeded')
    const steps = await page.evaluate(() => window.loadSteps)
    assert.equal(steps.length, 9, 'Expected eight loading stages and the first frame')
    let previous = -1
    for (const { value, text, ready } of steps) {
      assert.ok(value > previous && value <= 100, 'Loading progress must increase')
      assert.equal(text, value + '%')
      assert.equal(ready, value === 100, 'Completion must coincide with the first frame')
      previous = value
    }
    assert.equal(previous, 100)
    await page.locator('#dock #viewBtn').tap()
    await page.locator('#views').waitFor()
    await page.locator('#views [data-close]').tap()
    await page.locator('#views').waitFor({ state: 'hidden' })
    await page.locator('#dock #viewBtn').tap()
    await page.locator('#viewgrid button[data-place="47"]').tap()
    await page.waitForFunction(() => window.firstFrame.visit.restaurant.details.visible)
    await page.locator('#action').filter({ hasText: '鲜虾握寿司' }).waitFor()
    await page.setViewportSize({ width: 844, height: 390 })
    await page.waitForFunction(() => {
      const frame = document.querySelector('canvas')
      return frame.width > frame.height && frame.width * frame.height <= 640000
    })
    await page.evaluate(() => {
      document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    })
    await page.locator('#loading button').waitFor()
    assert.equal(await bar.count(), 0, 'The retry screen should replace the progress bar')
    assert.equal(await page.locator('body.ready').count(), 0)
    assert.deepEqual(errors, [])
    console.log('Touch toolbar, landscape resize and context loss UI OK')
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
