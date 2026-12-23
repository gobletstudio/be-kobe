const { chromium } = require('playwright-core')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--enable-webgl', '--enable-gpu', '--use-angle=d3d11'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 864 }, offline: true })
    const errors = []
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    p.on('pageerror', (e) => errors.push(String(e)))
    await p.goto(pathToFileURL(join(__dirname, 'dist/BE-KOBE-v0.5.0-CN.html')).href + '?seed=341')
    await p.waitForSelector('body.ready')
    const visit = async (i) => {
      await p.keyboard.press('v')
      await p.locator('button[data-place="' + i + '"]').click()
      await p.waitForTimeout(480)
    }
    await visit(47)
    const action = p.locator('#action')
    console.log('counter', await action.innerText())
    assert.match(await action.innerText(), /鲜虾握寿司/)
    const money = await p.locator('#money').textContent()
    await p.keyboard.press('f')
    const use = p.locator('#use')
    await use.waitFor({ state: 'visible' })
    assert.match(await use.innerText(), /鲜虾握寿司/)
    for (const amount of [100,75,50,25]) {
      await use.filter({hasText:amount+'%'}).waitFor()
      await p.keyboard.press('e')
      await use.waitFor({ state: 'hidden' })
    }
    await p.waitForTimeout(1450)
    assert.equal(await p.locator('#money').textContent(), money)
    await visit(48)
    await visit(49)
    await action.filter({ hasText: '更换西装' }).waitFor()
    assert.doesNotMatch(await action.innerText(), /房门/, 'door interaction reaches through bathroom wall')
    await visit(50)
    console.log('Sushi, wallet, terrace, mirror and 12F locations passed.')
    await p.keyboard.press('v')
    await p.locator('button[data-place="38"]').click()
    await p.waitForTimeout(850)
    await p.keyboard.press('Tab')
    await p.waitForSelector('body.locked.flying')
    await p.mouse.move(722, 305)
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    await p.waitForFunction(() => document.querySelector('#flySpeed').textContent === '10×')
    await p.keyboard.up('w')
    await p.keyboard.up('Shift')
    await p.keyboard.press('Tab')
    await p.waitForSelector('body:not(.locked):not(.flying)')
    await p.keyboard.press('v')
    await p.locator('button[data-place="35"]').click()
    await p.waitForTimeout(650)
    await p.keyboard.press('f')
    await p.waitForFunction(() => document.querySelector('#toast').textContent.includes('1206'), null, {
      timeout: 25000,
    })
    await p.waitForTimeout(1590)
    await p.keyboard.press('Tab')
    await p.waitForSelector('body.flying', { timeout: 5500 })
    assert.deepEqual(errors, [])
    console.log('Final offline file OK • interactive balcony, 10×, return, using 3F lift to 12F, Tab after ride')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
