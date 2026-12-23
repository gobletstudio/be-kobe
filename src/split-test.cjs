// node split-test.cjs [https://gobletstudio.github.io/be-kobe/]
// The optional URL adds live navigation checks after the three isolated file tests.
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { existsSync } = require('node:fs')
const { copyFile, mkdtemp, rm, rmdir } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')

const editions = {
  cn: {
    tag: 'zh-CN', title: /^BE KOBE .*神户港.*一日漫游/,
    guide: '探索神户港', breakfast: '早餐 08:00', tower: '红色港塔', counter: '料理岛台', dish: '鲜虾握寿司',
    dinner: /神户牛排|大阪烧/,
  },
  jp: {
    tag: 'ja', title: /^BE KOBE .*神戸港の一日/,
    guide: '神戸港を歩く', breakfast: '朝食 08:00', tower: 'ポートタワー', counter: '料理カウンター', dish: 'エビの握り',
    dinner: /神戸牛ステーキ|お好み焼き/,
  },
  en: {
    tag: 'en', title: /^BE KOBE .*A Day at Kobe (Port|Harbor)/,
    guide: 'Explore Kobe Port', breakfast: 'Breakfast 08:00', tower: 'Port Tower', counter: 'Buffet counter', dish: 'Shrimp nigiri',
    dinner: /Kobe beef steak|Okonomiyaki/,
  },
}

async function checkEdition(page, code, live) {
  const expected = editions[code]
  await page.locator('body.ready').waitFor({ timeout: 90000 })
  assert.equal(await page.locator('html').getAttribute('lang'), expected.tag)
  assert.match(await page.title(), expected.title)
  assert.ok(await page.locator('body > canvas').first().isVisible(), 'Scene canvas is hidden')
  if (live) {
    for (const id of Object.keys(editions)) {
      const button = page.locator('[data-language="' + id + '"]')
      assert.ok(await button.isVisible(), 'Missing ' + id + ' switch')
      assert.equal(await button.getAttribute('aria-pressed'), String(id === code))
    }
  }
}

async function checkInterface(page, code) {
  const expected = editions[code]
  await page.locator('#guide').click()
  await page.locator('#guidebox[open]').waitFor()
  assert.equal(await page.locator('#guidebox header b').innerText(), expected.guide)
  await page.locator('#close').click()
  await page.keyboard.press('t')
  await page.locator('#timePanel').waitFor()
  assert.equal(await page.locator('#presets [data-hour="8"]').innerText(), expected.breakfast)
  await page.locator('#timePanel [data-close]').click()
  await page.locator('#timePanel').waitFor({ state: 'hidden' })

  async function visit(id, label) {
    await page.keyboard.press('v')
    await page.locator('#views').waitFor()
    const spot = page.locator('#viewgrid button[data-place="' + id + '"]')
    assert.ok((await spot.textContent()).includes(label), 'Missing viewpoint ' + label)
    await spot.click()
    await page.locator('#views').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('#toast').textContent(), label)
  }
  async function eat(hasText) {
    const prompt = page.locator('#action').filter({ hasText })
    await prompt.waitFor()
    const name = typeof hasText === 'string' ? hasText : (await prompt.innerText()).match(hasText)[0]
    await page.keyboard.press('f')
    await page.locator('#use').filter({ hasText: name }).waitFor()
    for (const percent of [100,75,50,25]) {
      await page.locator('#use').filter({ hasText:percent+'%' }).waitFor()
      await page.keyboard.press('e')
      await page.locator('#use').waitFor({ state: 'hidden' })
    }
    await page.locator('#toast').filter({ hasText: name }).waitFor()
  }
  await visit(7, expected.tower)
  await visit(47, expected.counter)
  await eat(expected.dish)
  await page.keyboard.press('t')
  await page.locator('#presets [data-hour="19"]').click()
  await page.locator('#timePanel [data-close]').click()
  await visit(47, expected.counter)
  await eat(expected.dinner)
}

async function exercise(browser, url, code, switchTo) {
  const offline = url.protocol === 'file:'
  const context = await browser.newContext({
    viewport: { width: 1440, height: 864 }, offline, serviceWorkers: 'block',
  })
  const errors = []
  try {
    if (offline) {
      // Permit only this exact document and inline data. Even a sibling file is a dependency.
      await context.route('**/*', route => {
        const request = route.request()
        if (request.url() === url.href || /^(data|blob):/.test(request.url())) return route.continue()
        errors.push('External request: ' + request.url())
        return route.abort()
      })
      await context.routeWebSocket(/.*/, socket => {
        errors.push('WebSocket: ' + socket.url())
        return socket.close()
      })
    }
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.setDefaultNavigationTimeout(90000)
    page.on('pageerror', e => errors.push(e.stack || e.message))
    page.on('crash', () => errors.push('Renderer crashed'))
    page.on('console', m => {
      if (m.type() !== 'error') return
      if (!offline && /\/favicon\.ico$/.test(m.location().url) && m.text().startsWith('Failed to load resource')) return
      errors.push(m.text())
    })
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    if (!offline) assert.ok(response?.ok(), 'HTTP ' + response?.status())
    await checkEdition(page, code, !offline)
    await checkInterface(page, code)
    if (switchTo) {
      await page.locator('[data-language="' + switchTo + '"]').click()
      // A redirect may resolve to a language-specific HTML filename.
      await page.locator('html[lang="' + editions[switchTo].tag + '"] body.ready').waitFor({ timeout: 90000 })
      await checkEdition(page, switchTo, true)
    }
    assert.deepEqual(errors, [])
    console.log(offline ? 'Offline ' + code : 'Live ?lang=' + code + ' → ' + switchTo, 'OK')
  } catch (e) {
    console.error(offline ? 'Offline ' + code : 'Live ?lang=' + code, errors)
    throw e
  } finally {
    await context.close()
  }
}

async function checkFile(browser, code) {
  const source = join(__dirname, 'dist', 'BE-KOBE-v0.5.0-' + code.toUpperCase() + '.html')
  const folder = await mkdtemp(join(tmpdir(), 'kobe-'))
  const copy = join(folder, randomUUID() + '.html')
  try {
    await copyFile(source, copy)
    await exercise(browser, pathToFileURL(copy), code)
  } finally {
    await rm(copy, { force: true })
    await rmdir(folder)
  }
}

async function main() {
  const site = process.argv[2] && new URL(process.argv[2])
  if (site) assert.match(site.protocol, /^https?:$/)
  const executablePath = process.env.CHROME_PATH || [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].find(existsSync)
  const browser = await chromium.launch({
    executablePath, headless: true,
    args: ['--enable-webgl', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])],
  })
  try {
    for (const code of Object.keys(editions)) await checkFile(browser, code)
    if (site) {
      for (const [code, next] of [['cn', 'en'], ['en', 'jp'], ['jp', 'cn']]) {
        site.searchParams.set('lang', code)
        await exercise(browser, site, code, next)
      }
    }
  } finally {
    await browser.close()
  }
}

main().catch(e => {
  console.error(e)
  process.exitCode = 1
})
