// Optional browser smoke test against the real offline build, with no scene hooks.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url')
;(async () => {
  const language = (process.env.DEMO_LANGUAGE || 'cn').toLowerCase()
  assert.ok(['cn', 'jp', 'en'].includes(language), 'DEMO_LANGUAGE must be cn, jp or en')
  const file = path.join(__dirname, 'dist', 'BE-KOBE-v0.5.0-' + language.toUpperCase() + '.html')
  const url = pathToFileURL(file)
  url.searchParams.set('seed', process.argv[2] || '347')
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--enable-gpu', '--use-angle=d3d11', '--enable-webgl'],
    headless: true,
  })
  try {
    const errors = []
    const { translator } = await import('./i18n.js')
    const tr = translator(language)
    for (const small of [false, true]) {
      const p = await b.newPage({
        viewport: small ? { width: 414, height: 854 } : { width: 1440, height: 900 },
        hasTouch: small,
        isMobile: small,
      })
      p.on('pageerror', (e) => {
        errors.push(String(e))
        console.error(e)
      })
      await p.context().setOffline(true)
      await p.goto(url.href, { timeout: 90000 })
      await p.waitForSelector('body.ready', { timeout: 60000 })
      p.setDefaultTimeout(24000)
      const key = async (k, dt = 300) => {
        await p.keyboard.press(k)
        await p.waitForTimeout(dt)
      }
      const shot = async (name) => {
        if (process.env.PICTURES) await p.screenshot({ path: (small ? 'touch-' : 'desktop-') + name + '.png' })
      }
      const hit = (sel) => (small ? p.locator(sel).first().tap() : p.locator(sel).first().click())
      await p.waitForTimeout(750)
      await key('v', 150)
      await hit('[data-activity="牌局"]')
      await p.waitForTimeout(650)
      console.log('table', await p.locator('#playbar').innerText())
      await shot('lawn')
      await p.locator('#action', { hasText: tr('加入德州扑克') }).waitFor()
      if (small) await hit('#action')
      else await key('f')
      const panel = p.locator('#minigame')
      await panel.waitFor()
      const words = p.locator('.game-words:visible').first()
      await words.waitFor()
      const names = await panel
        .locator('.opponent strong')
        .evaluateAll((nodes) => nodes.map((n) => n.lastChild.textContent))
      assert(names.every((n) => /^\S{1,3} \S{1,3}$/u.test(n)))
      assert.equal(names.length, new Set(names).size)
      assert(names.includes(await words.getAttribute('data-name')))
      assert.equal(await panel.locator('.table-say').count(), 0)
      await p.waitForTimeout(900)
      await shot('queue')
      let turns = 0
      for (let j = 0; j < 20; j++) {
        await p.locator('#minigame .summary, #minigame [data-game="fold"]').waitFor()
        const end = await p.locator('.summary').count()
        console.log((await panel.innerText()).replaceAll('\n', ' '))
        await shot(end ? 'result' : 'poker' + turns)
        if (end) break
        assert.equal(await panel.locator('.my-hand .playing-card:not(.empty)').count(), 2)
        assert.equal(await panel.locator('.opponent .playing-card').count(), 0)
        assert(await panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
        await hit('[data-game=call],[data-game=check]')
        turns++
      }
      assert(turns > 0)
      assert(await panel.locator('.summary').count())
      if (await panel.locator('[data-game=again]').count()) {
        await hit('[data-game=again]')
        await p.locator('#minigame .game-top', { hasText: tr('第 2 手') }).waitFor()
      }
      if (small) await hit('[data-game=exit]')
      else await key('Escape')
      assert(await panel.isHidden())
      assert.equal(await p.locator('.game-words:visible').count(), 0)
      assert.equal(await p.locator('#money').innerText(), '5,000')
      await p.close()
    }
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
