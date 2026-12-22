// Optional Chrome integration check. Run npm run build first; requires playwright-core.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const file = process.argv[2] || path.join(__dirname, 'dist/BE-KOBE-v0.5.0-CN.html')
const url = pathToFileURL(file).href + '?seed=341'
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--enable-gpu', '--use-angle=d3d11', '--enable-webgl'],
  })
  try {
    const errors = []
    for (const mobile of [false, true]) {
      const p = await b.newPage({
        viewport: mobile ? { width: 430, height: 880 } : { width: 1340, height: 824 },
        hasTouch: mobile,
        isMobile: mobile,
      })
      p.on('pageerror', (e) => errors.push(String(e)))
      p.setDefaultTimeout(8000)
      await p.context().setOffline(true)
      await p.goto(url, { timeout: 55000 })
      await p.waitForSelector('body.ready', { timeout: 55000 })
      const key = (k) => p.keyboard.press(k)
      const until = async (text) =>
        p.waitForFunction(
          (text) =>
            document.querySelector('#playbar').innerText.includes(text) && !document.querySelector('#playbar').hidden,
          text,
        )
      const shot = async (name) => {
        if (process.env.PICTURES) await p.screenshot({ path: (mobile ? 'touch-' : 'desktop-') + name + '.png' })
      }
      const wait = (ms) => p.waitForTimeout(ms)
      const nearby = async (label, aimX, aimY) => {
        const prompt = p.locator('#action[data-side]:not([data-edge])')
        await prompt.filter({ hasText: label }).waitFor()
        const box = await prompt.boundingBox()
        assert(box && box.x >= 0 && box.x + box.width <= p.viewportSize().width)
        assert(box.x + box.width < aimX || box.x > aimX)
        assert(Math.abs(box.y + box.height / 2 - aimY) < 10)
      }
      const use = () => (mobile ? p.locator('#use').tap() : key('e'))
      const act = () => (mobile ? p.locator('#action').tap() : key('f'))
      const view = async (n, k) => {
        if (!mobile) return key(k)
        await p.locator('#viewBtn').tap()
        await p.locator('[data-place="' + n + '"]').tap()
      }
      const balance = async (amount) =>
        p.waitForFunction((s) => document.querySelector('#money').innerText === s, amount)
      await wait(650)
      const openViews = () => (mobile ? p.locator('#viewBtn').tap() : key('v'))
      await openViews()
      const shade = p.locator('[data-activity="撑伞"]')
      if (mobile) await shade.tap()
      else await shade.click()
      await p.waitForFunction(() => document.querySelector('#toast.show')?.innerText.includes('跟拍'))
      await shot('parasol')
      await view(31, "'")
      await p.waitForFunction(() => document.querySelector('#toast.show')?.innerText.includes('咖啡厅纪念伞'))
      await shot('souvenir')
      await view(27, ',')
      await until('¥500')
      await nearby('¥500', mobile ? 215 : 670, mobile ? 440 : 412)
      await balance('5,000')
      if (!mobile) {
        await p.mouse.move(670, 456)
        await until('¥650')
        await nearby('¥650', 670, 456)
        await p.mouse.move(670, 412)
        await until('¥500')
        const buy = await p.locator('#action').boundingBox()
        await p.mouse.move(buy.x + buy.width / 2, buy.y + buy.height / 2, { steps: 12 })
        assert(await p.locator('#action').evaluate((node) => node.matches(':hover')))
        await p.mouse.down()
        await p.mouse.up()
        await balance('4,500')
        await key('b')
      } else await act()
      await until('100%')
      await balance('4,500')
      await wait(1010)
      await shot('food')
      for (const c of [80, 60, 40, 20]) {
        await use()
        await until(c + '%')
        await wait(380)
      }
      await use()
      await p.locator('#use').waitFor({ state: 'hidden' })
      await balance('4,500')
      await view(29, ';')
      await until('坐在长椅上')
      await act()
      await until('起身')
      await wait(700)
      await act()
      await wait(640)
      await view(30, '/')
      await until('倚栏看海')
      await act()
      await until('离开栏杆')
      await wait(710)
      await shot('rail')
      await act()
      await wait(650)
      await view(28, '.')
      await until('骑自行车')
      await act()
      await until('下车')
      if (!mobile) {
        await p.keyboard.down('w')
        await wait(1060)
        await p.keyboard.up('w')
      }
      await wait(680)
      await shot('bike')
      await act()
      await until('骑自行车')
      await act()
      await until('下车')
      if (!mobile) {
        await key('t')
        await p.locator('[data-hour="12.76"]').click()
        await key('t')
        await key('u')
        await until('小狗')
        const dog = (await p.locator('#action span').innerText()).split(' · ')[1]
        assert(dog)
        await act()
        await p.locator('#hud .head-words[data-name="' + dog + '"]').waitFor()
        await wait(440)
        await shot('dog')
        await key('i')
        await until('打招呼')
        const greeting = p.locator('#action[data-side]')
        assert.equal(await greeting.locator('strong').textContent(), '按F打招呼')
        assert.match(await greeting.locator('small').innerText(), /^（当前正在：.+中）$/)
        const top = await greeting.locator('strong').boundingBox()
        const sub = await greeting.locator('small').boundingBox()
        assert(sub.y >= top.y + top.height - 1 && Math.abs(sub.x + sub.width / 2 - top.x - top.width / 2) < 1)
        const rect = await greeting.boundingBox()
        assert(rect && rect.x >= 0 && rect.x + rect.width <= 1340)
        assert(rect.y > 206 && rect.y + rect.height < 618)
        assert(rect.x + rect.width < 670 || rect.x > 670)
        await p.mouse.move(670, 412)
        await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2, { steps: 10 })
        assert(await greeting.evaluate((node) => node.matches(':hover')))
        await act()
        // This visitor can choose not to speak. A refusal must also identify them.
        await p.waitForFunction(
          () =>
            document.querySelector('#harborSpeech[data-kind=reply][data-name]:not([hidden])') ||
            /^\S+ \S+没有回应$/.test(document.querySelector('#toast.show')?.textContent || ''),
        )
        assert(
          !(await p
            .locator('#playbar')
            .innerText()
            .then((v) => v.includes('坐在长椅上'))),
        )
        await wait(470)
        await shot('chat')
        await key('/')
        await until('倚栏看海')
        await nearby('倚栏看海', 670, 412)
        assert.equal(await p.locator('#action small').textContent(), '')
        await p.locator('#harborSpeech').waitFor({ state: 'hidden' })
        await key('Enter')
        await wait(360)
        await p.mouse.move(684, 213)
        await until('¥580')
        await nearby('¥580', 684, 213)
        await key('b')
        await balance('3,920')
        await wait(1150)
        await shot('coffee')
        for (let i = 0; i < 5; i++) {
          await use()
          if (i < 4) await until((4 - i) * 20 + '%')
          else await p.waitForFunction(() => document.getElementById('toast').textContent.includes('已喝完'))
        }
        await key('g')
        await wait(370)
        await key(',')
        await until('未营业')
        await key('b')
        await wait(210)
        await balance('3,920')
      }
      console.log(
        mobile ? 'Touch actions passed' : 'Desktop aiming, buying, consuming, sitting, speech and riding passed',
      )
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
