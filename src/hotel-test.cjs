// End-to-end offline check. The game is unchanged except for manual stepping and
// a test-only handle to the controls. Needs playwright-core and desktop Chromium.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const { buildSync } = require('esbuild')
const source = fs
  .readFileSync('main.js', 'utf8')
  .replaceAll('requestAnimationFrame(render)', 'void 0')
  .replace(
    'render(prev)',
    'window.qa={nav,camera,play,day,life,front,vehicles,scene,fireworks,renderer,T,visit};window.draw=(dt)=>render(prev+dt*1000);render(prev)',
  )
const program = buildSync({
  stdin: { contents: source, resolveDir: __dirname },
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
}).outputFiles[0].text
const html = fs
  .readFileSync('index.html', 'utf8')
  .replace('/* GAMES */', () => fs.readFileSync('games.css', 'utf8'))
  .replace('<!-- BUNDLE -->', () => '<script>' + program.replace(/<\/script/gi, '<\\/script') + '</script>')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--enable-webgl', '--enable-gpu', '--use-angle=d3d11'],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1200, height: 720 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('console', (m) => {
      if (m.type() === 'log') console.log(m.text())
    })
    await p.route('http://kobe.local/**', (r) => r.fulfill({ body: html, contentType: 'text/html' }))
    await p.goto('http://kobe.local/?seed=341')
    await p.waitForSelector('body.ready')
    // Keep the two sloped road surfaces out of the shadow map at every sun
    // angle, while preserving the shadow under both bridges.
    await p.evaluate(() => {
      for (const [name, cast] of [
        ['hotel-ramp-road', false],
        ['hotel-ramp-paint', false],
        ['hotel-deck-underside', true],
      ]) {
        const mesh = qa.front.getObjectByName(name)
        if (!mesh) throw Error('Missing mesh ' + name)
        const p = mesh.geometry.attributes.position
        if (mesh.castShadow !== cast || mesh.receiveShadow === cast) throw Error('Incorrect shadows on ' + name)
        for (const x of [90, 102]) {
          let covered = false
          for (let i = 0; i < p.count; i++) {
            if (Math.abs(p.getX(i) - x) < 2.1 && Math.abs(p.getZ(i) + 32) <= 1) covered = true
          }
          if (!covered) throw Error('Missing ' + name + ' at ramp x=' + x)
        }
      }
    })
    await p.keyboard.press('y')
    await p.evaluate(() => {
      draw(0.05)
      const { nav, camera } = qa
      let time = 0
      const theta = 0.51169714954,
        c = Math.cos(theta),
        s = Math.sin(theta)
      const local = () => {
        const { x, y, z } = nav.player
        return [(x - 74.753) * c - (z + 81.3815) * s, (x - 74.753) * s + (z + 81.3815) * c, y].map((v) => +v.toFixed(3))
      }
      const update = (t) => {
        for (let n = Math.ceil(t * 35), k = 0; k < n; k++) nav.update((time += t / n), t / n)
      }
      const send = (code, down = true) =>
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
      const hold = (a, t) => {
        send(a)
        update(t)
        send(a, false)
      }
      function move(key, d) {
        const [a, b, h] = local()
        hold('Key' + key, d / 2.95)
        update(0.25)
        const [x, z, y] = local()
        console.log('step', key, d, x, z, y)
        if (Math.hypot(x - a, z - b) < d - 0.055) throw Error('Stopped early at ' + [x, z, y] + ' on ' + key + ' ' + d)
      }
      const f = () => {
        console.log('act', nav.visit.nearby(nav.player)?.hotel)
        send('KeyF')
        send('KeyF', false)
        update(0.8)
      }
      console.log('start', nav.player.toArray())
      move('W', 90.4)
      hold('ArrowLeft', (theta * 0.93) / 1.42)
      update(0.75)
      const x = local()[0]
      console.log('turn', camera.rotation.y, x)
      move(x > 4 ? 'A' : 'D', Math.abs(x - 4))
      move('W', local()[1] + 15)
      move('A', 8)
      move('W', 62)
      move('S', 62)
      move('D', 6.8)
      move('W', 10.34)
      f()
      update(6.6)
      console.log('floor', local())
      move('W', 3.26)
      move('D', 6.8)
      f()
      move('W', 13.89)
      if (Math.abs(local()[2] - 36.84) > 0.02 || Math.abs(local()[1] + 11.62) > 0.03) throw Error('terrace not reached')
      const here = camera.position.clone(),
        rotation = camera.rotation.clone()
      hold('Tab', 0.01)
      const takeoff = camera.position.clone()
      hold('Space', 0.7)
      hold('ControlLeft', 0.7)
      if (camera.position.distanceTo(takeoff) > 0.01) throw Error('unexpected movement from Space or Ctrl')
      const flyAlongAim = (key, t) => {
        camera.updateMatrixWorld()
        const start = camera.position.clone()
        const aim = start.clone().set(0, 0, 0.5).unproject(camera).sub(start).normalize()
        hold(key, t)
        const delta = camera.position.clone().sub(start)
        if (delta.length() < 0.1 || delta.normalize().dot(aim) * (key === 'KeyW' ? 1 : -1) < 0.999999)
          throw Error('crosshair mismatch')
      }
      hold('ArrowUp', 0.99)
      update(1)
      send('ShiftLeft')
      flyAlongAim('KeyW', 2.4)
      console.log('flight', document.getElementById('flySpeed').textContent, camera.position.y)
      if (camera.position.y < 96 || document.getElementById('flySpeed').textContent !== '10×') throw Error('boost')
      send('ShiftLeft', false)
      update(0.5)
      hold('ArrowDown', 1.91)
      hold('ArrowRight', 0.52)
      update(1)
      const high = camera.position.y
      flyAlongAim('KeyW', 0.6)
      if (camera.position.y > high - 1) throw Error('downward aim')
      flyAlongAim('KeyS', 0.6)
      if (Math.abs(camera.position.y - high) > 0.001) throw Error('reverse')
      hold('Tab', 0.01)
      if (camera.position.distanceTo(here) > 0.04 || Math.abs(rotation.y - camera.rotation.y) > 0.001)
        throw Error('camera restore')
      move('S', 11.05)
      move('D', 2.1)
      if (nav.visit.nearby(nav.player)) throw Error('room door triggered in washroom')
      move('A', 2.1)
      f()
      move('S', 2.84)
      move('A', 6.8)
      f()
      update(6.75)
      move('W', 32.7)
      if (Math.abs(local()[2] - 9.77) > 0.02 || Math.abs(local()[1] - 3.93) > 0.04) throw Error('failed to leave lobby')
    })
    // Verify real keyboard events as well. Holding W across the transition
    // must not move the pedestrian after the camera returns.
    await p.waitForSelector('body:not(.locked):not(.flying)')
    await p.mouse.move(590, 360)
    const pose = () =>
      p.evaluate(() => [...qa.camera.position.toArray(), ...qa.camera.rotation.toArray().slice(0, 3), qa.camera.fov])
    const step = (n) =>
      p.evaluate((n) => {
        for (let i = 1; i < n; i++) qa.nav.update(0, 0.02)
        draw(0.02)
      }, n)
    const start = await pose()
    await p.keyboard.press('Tab')
    await p.waitForSelector('body.locked.flying')
    await step(2)
    const detached = await pose()
    await p.mouse.move(590, 50, { steps: 4 })
    await p.mouse.wheel(0, 270)
    await step(40)
    const up = await pose()
    assert(up[3] > detached[3] + 0.15)
    assert(Math.abs(detached[6] - up[6]) > 1)
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    await step(100)
    assert((await pose())[1] > start[1] + 5)
    assert.equal(await p.locator('#flySpeed').textContent(), '10×')
    await p.keyboard.press('Tab')
    await p.waitForSelector('body:not(.locked):not(.flying)')
    await p.keyboard.down('w')
    await step(17)
    const back = await pose()
    assert(
      start.every((v, i) => Math.abs(v - back[i]) < 0.01),
      'return from flight with W still held',
    )
    await p.keyboard.up('w')
    await p.keyboard.up('Shift')
    await p.mouse.click(600, 355)
    await p.waitForSelector('body.locked')
    await p.keyboard.press('Tab')
    await step(3)
    await p.keyboard.press('Tab')
    await p.waitForSelector('body.locked:not(.flying)')
    await p.evaluate(() => document.querySelector('[data-place="46"]').click())
    await step(15)
    for (const key of ['f', 'b']) {
      await p.evaluate(() => document.querySelector('[data-place="46"]').click())
      await step(24)
      await p.keyboard.press(key)
      await step(32)
      assert.ok(await p.evaluate(() => qa.nav.seat?.sofa && Math.abs(qa.nav.player.y - 9.31) < 0.01), 'sofa sit ' + key)
      await p.keyboard.press(key)
      await step(26)
      assert.ok(
        await p.evaluate(
          () =>
            !qa.nav.seat &&
            Math.abs(qa.nav.player.y - 9.77) < 0.02 &&
            !qa.nav.visit.blocked(qa.nav.player.x, qa.nav.player.z, qa.nav.player.y),
        ),
        'safe sofa exit',
      )
      assert.doesNotMatch(await p.locator('#toast').textContent(), /商品|菜单/)
    }
    console.log('Lobby sofa OK · F, B, seat height, exit clearance and no shopping toast')
    await p.evaluate(() => {
      document.querySelector('[data-place="47"]').click()
      draw(0.04)
      const { nav, play, camera, day, front } = qa
      const loaded = new Set()
      const money = play.purse.money
      const visitor = nav.player
      const origin = visitor.clone()
      const point = (x, y, z) => nav.visit.group.localToWorld(visitor.clone().set(x, 8.15 + y, z))
      let t = 0
      const step = (dt) => play.update((t += dt), dt, day.state)
      const sample = (plate) => {
        const { name, x, y, z, yaw = 0 } = plate
        if (loaded.has(name)) return
        let eye, pos
        for (const offset of [0,0.32,-0.32,0.62,-0.62]) {
          for (const r of [1.13,0.91,0.79,1.37]) {
            eye = point(x + r * Math.sin(yaw+offset), 1.62, z + r * Math.cos(yaw+offset))
            pos = front.worldToLocal(eye.clone())
            if (!nav.visit.blocked(pos.x, pos.z, pos.y, false)) break
            pos = null
          }
          if (pos) break
        }
        if (!pos) throw Error('unreachable ' + name)
        visitor.copy(pos)
        camera.position.copy(eye)
        camera.clearViewOffset()
        camera.updateProjectionMatrix()
        camera.lookAt(point(x, y, z))
        camera.updateMatrixWorld()
        step(0.03)
        if (play.choice?.dish !== plate) throw Error('hit test ' + name)
        play.act('F')
        if (play.purse.held?.name !== name || !play.purse.held.portion) throw Error('take ' + name)
        for (let remaining = 4; remaining > 0; remaining--) {
          if (play.purse.held?.portions !== remaining) throw Error('bite count ' + name)
          play.act('E')
          step(0.5)
          if (!play.purse.held) throw Error('portion disappeared before bite')
          play.draw(0.03)
          const cuts = play.purse.held.cuts
          if (cuts && cuts.some(m => !m.geometry.attributes.position.count)) throw Error('empty slice '+name)
          step(0.6)
        }
        if (play.purse.held || money !== play.purse.money) throw Error('finish ' + name)
        loaded.add(name)
      }
      nav.visit.foods.forEach(sample)
      visitor.copy(origin)
      if (loaded.size !== 33) throw Error('found only ' + loaded.size + ' food types')
      const buffet = nav.visit.foods[3]
      let taken = 0
      while (taken < 9 && buffet.take()) taken++
      if (taken !== 7 || buffet.available()) throw Error('buffet count')
      nav.visit.updateDay(day.state.day, 11.1)
      if (!buffet.available()) throw Error('buffet refill')
      nav.visit.updateDay(0.2, 4.1, 19)
      nav.visit.foods.filter((f) => !f.buffet && !f.disabled).forEach(sample)
      if (!loaded.has('神户牛排') || !loaded.has('大阪烧')) throw Error('missing dinner interaction')
      visitor.copy(origin)
      console.log('Hotel food OK · 33 lunch items and both dinner specials, aim, take, eat, refill and balance')
    })
    await p.evaluate(() => {
      const { nav, play, camera, front } = qa
      const { restaurant } = nav.visit
      const menu = new Set()
      const test = (check, label) => {
        if (!check) throw Error(label)
      }
      const service = (h, dt = 4.1) => nav.visit.updateDay(0.77, dt, h)
      for (const h of [6.49, 6.5, 10.5, 11, 14, 17, 21, 23.8]) {
        service(h)
        const closed = ![6.5, 11, 17].includes(h)
        const ready = restaurant.foods.filter((f) => f.available())
        test(ready.length === (closed ? 0 : h === 17 ? 32 : 33), 'opening hours ' + h)
        for (const f of ready) if (f.buffet) menu.add(f.name)
        if (closed)
          test(
            restaurant.foods.every((f) => f.disabled && f.take() === null),
            'closed meal',
          )
        else if (h === 17) {
          const specials = ready.filter((f) => !f.buffet)
          test(specials.map((f) => f.name).join() === '神户牛排,大阪烧', 'wrong dinner')
          test(specials.every((f) => f.utensil === 'plate'), 'missing dinner plates')
          test(!play.purse.serve(specials[0]), 'take steak before closing')
        } else test(ready[1].name === (h === 6.5 ? '味噌拉面' : '鲜虾握寿司'), 'wrong kitchen')
      }
      test(play.purse.held?.name === '神户牛排' && play.purse.held.portion, 'lost dinner on closing')
      for (let i=0;i<4;i++) play.purse.use()
      test(menu.size === 90, 'buffet rotation')
      service(8)
      test(!play.purse.serve(restaurant.foods[2]), 'egg')
      service(12, 0.17)
      test(restaurant.foods[2].disabled, 'during kitchen transition')
      service(12)
      test(play.purse.held?.utensil === 'plate', 'carry through service change')
      for (let i=0;i<4;i++) play.purse.use()
      service(8)
      test(restaurant.foods[2].available(), 'new breakfast supply')
      for (const m of restaurant.drinks) {
        test(!m.take() && m.start() && !m.start(), 'start ' + m.name)
        service(8, 0.33)
        test(!m.take() && m.state === 'filling', 'pour ' + m.name)
        service(8, 5)
        test(m.available() && !play.purse.serve(m) && play.purse.held.action === '喝', 'pickup ' + m.name)
        test(m.state === 'idle' && !m.take(), 'duplicate ' + m.name)
        play.act('E')
        play.update(3, 1.1, qa.day.state)
        test(!play.purse.held, 'drink ' + m.name)
      }
      const go = (i) => {
        document.querySelector('[data-place="' + i + '"]').click()
        draw(0.04)
      }
      const dial = (n) => {
        document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: n * 100, cancelable: true }))
        for (let j = 0; j < 48; j++) nav.update(j / 60, 1 / 60)
        draw(0.04)
        return camera.position.distanceTo(front.localToWorld(nav.player.clone()))
      }
      go(0)
      const home = nav.player.clone(),
        fov = camera.fov
      test(!nav.avatar.visible && !nav.hands, 'default FPS')
      test(dial(1) < 0.001 && nav.hands > 0.98 && !nav.avatar.visible, 'hands')
      const shoulder = dial(1)
      test(shoulder > 0.55 && shoulder < 1.3 && nav.avatar.visible, 'shoulder')
      const whole = dial(3),
        far = dial(5)
      test(whole > 2.7 && far > whole + 2, 'third-person range')
      test(dial(-10) < 0.01 && !nav.avatar.visible && nav.hands < 0.001, 'first-person return')
      dial(-4)
      test(camera.fov < fov - 10 && nav.player.distanceTo(home) < 0.01, 'magnification without translation')
      go(49)
      test(dial(10) < far - 1, 'constrained bathroom')
      go(51)
      dial(4)
      test(play.choice?.machine?.name === '拿铁咖啡', 'over-shoulder coffee aim')
      go(47)
      service(12)
      dial(2)
      test(play.choice?.dish?.name === '鲜虾握寿司', 'over-shoulder sushi aim')
      console.log('Breakfast, lunch, dinner, closing, eight dispensers, walker and camera OK')
    })
    await p.evaluate(() => {
      const { nav, camera, front, vehicles, play } = qa
      const assert = (ok, message) => {
        if (!ok) throw Error(message)
      }
      const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
      let t = 0
      function tick(n) {
        for (let i = 0; i < n; i++) nav.update((t += 1 / 60), 1 / 60)
      }
      function scroll(n) {
        document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: n * 100, cancelable: true }))
        tick(48)
        draw(1 / 60)
        return camera.position.distanceTo(front.localToWorld(nav.player.clone()))
      }
      document.querySelector('[data-place="28"]').click()
      draw(0.04)
      play.act('F')
      const bike = vehicles.rentals.find((b) => b.ridden)
      assert(bike && nav.riding, 'mount from rack with F')
      const pos = nav.player.clone()
      const rider = nav.avatar
      const head = rider.userData.head
      assert(scroll(0) < 0.5 && rider.visible && !head.visible && !nav.hands, 'riding FPS, no duplicate hands')
      const eyeFov = camera.fov
      const over = scroll(1),
        whole = scroll(3),
        far = scroll(4)
      assert(over > 0.7 && whole > 3 && far > 6 && head.visible, 'cannot pull away from the rack')
      assert(scroll(-8) < 0.5 && !head.visible, 'return to handlebars')
      scroll(-3)
      assert(camera.fov < eyeFov - 9 && pos.distanceTo(nav.player) < 0.001, 'bike magnification moved frame')
      assert(scroll(7) > 3 && head.visible, 'one sweep through FPS to TPS')
      const beforeFlight = camera.position.clone()
      key('Tab', true)
      key('Tab', false)
      tick(1)
      assert(
        !nav.player && rider.visible && head.visible && camera.position.distanceTo(beforeFlight) < 0.01,
        'rider lost on Tab',
      )
      document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: 300, cancelable: true }))
      tick(28)
      key('Tab', true)
      key('Tab', false)
      tick(36)
      assert(nav.riding && camera.position.distanceTo(beforeFlight) < 0.02, 'flight wheel changed bicycle camera')
      const bones = rider.children.find((child) => child.isSkinnedMesh).skeleton.bones
      const point = (obj, x, y, z) => obj.localToWorld(pos.clone().set(x, y, z))
      const start = bike.travel
      key('KeyW', true)
      for (let i = 0; i < 96; i++) {
        tick(1)
        for (const [s, k, name] of [
          [-1, 2, 'pedalR'],
          [1, 8, 'pedalL'],
        ]) {
          const shoe = point(bones[k + 5], 0, -0.076, 0.077)
          const pedal = point(bike.root.getObjectByName(name), 0, 0.014, 0)
          const palm = point(bones[k + 2], 0, -0.078, 0.035)
          const bar = point(bike.root, s * 0.268, 1.073, 0.396)
          assert(shoe.distanceTo(pedal) < 0.001, 'shoe off pedal ' + name + ' frame ' + i)
          assert(palm.distanceTo(bar) < 0.001, 'loose grip ' + name + ' frame ' + i)
        }
      }
      assert(bike.travel - start > 5, 'crank did not turn a full revolution')
      // Leave the marked cycle track through the open gap beyond the rack.
      // A dismount on the track would send the bicycle back to the dock.
      key('KeyA', true)
      tick(46)
      assert(bike.root.rotation.z < -0.05, 'rider did not lean into turn')
      key('KeyA', false)
      tick(58)
      key('KeyW', false)
      key('KeyS', true)
      tick(60)
      key('KeyS', false)
      const stopped = bike.travel
      scroll(3)
      assert(bike.travel === stopped && play.choice?.exit, 'failed braking or TPS exit')
      play.act('F')
      tick(60)
      draw(1 / 60)
      assert(!nav.riding && !bike.ridden && !bike.rack && nav.avatar.visible, 'TPS dismount')
      assert(play.choice?.bike === bike, 'lost parked bicycle when pulling back')
      play.act('F')
      assert(nav.riding && scroll(0) > 4.2, 'remount lost third-person setting')
      nav.stand()
      console.log('Rider FPS, shoulder, full bike, zoom, 96 paired pedal and grip samples, brake, remount OK')
    })
    await p.evaluate(() => {
      const { nav, play, vehicles } = qa
      const sign = document.getElementById('noEntry')
      const visible = () => sign.getBoundingClientRect().width > 0 && +sign.style.opacity > 0
      const go = (i) => document.querySelector('[data-place="' + i + '"]').click()
      const send = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
      const check = (ok, msg) => {
        if (!ok) throw Error(msg + ' ' + nav.player?.toArray())
      }
      let time = 0
      function step(duration) {
        const n = Math.ceil(duration * 15)
        for (let i = 0; i < n; i++) nav.update((time += duration / n), duration / n)
      }
      function sprint(dt) {
        for (const down of [true, false]) {
          send('ShiftLeft', down)
          send('KeyW', down)
          if (down) step(dt)
        }
      }

      // Both edges of each gap, including the pavement in the station arch.
      for (const [i, xs, z0, limit] of [
        [17, [92.54, 96, 99.43], 15, 11.95],
        [17, [104.46, 105.5, 107.23], 15, 11.95],
        [55, [90.32, 96, 102.56, 105.38], 113, 116],
        [55, [83.5, 85.95, 88.94, 106.4, 110.55], 112, 115],
      ]) {
        for (const x of xs) {
          go(i)
          nav.player.set(x, 1.62, z0)
          step(0.1)
          check(!visible(), 'a camera change must not show a warning')
          sprint(1.1)
          const left = (nav.player.z - limit) * Math.sign(z0 - limit)
          check(left >= -0.001 && left < 0.13 && visible(), 'missed gate or cue')
          check(+sign.style.opacity < 1, 'opaque cue')
          step(1.1)
          check(!visible(), 'stuck warning')
        }
      }
      go(17)
      nav.player.set(105.55, 1.62, 13)
      check(!nav.settle({ rail: true, x: 107.08, z: 11, yaw: Math.PI / 2 }), 'rail interaction bypass')
      go(55)
      nav.mount(vehicles.rentals.find((b) => b.rack))
      check(nav.riding, 'mount')
      sprint(2.7)
      check(nav.player.z < 115.2 && nav.player.z > 114.95 && visible(), 'front wheel at station')
      nav.stand()
      check(!nav.riding && nav.player.z <= 116, 'unsafe dismount')

      // Take one lift, traverse both arms of the bridge and call the other.
      go(56)
      play.act('F')
      step(3.9)
      check(!nav.active && !nav.player, 'free movement in lift')
      step(4.2)
      check(nav.player.y > 6.38 && nav.player.x > 116.5, 'west lift did not arrive')
      nav.nudge(32.54, 0)
      step(0.2)
      check(Math.abs(nav.player.x - 149.5) < 0.02, 'support blocking bridge')
      nav.nudge(0, -38)
      check(nav.player.z > 61 && nav.player.z < 61.22 && !visible(), 'upper door boundary')
      play.act('F')
      step(10.7)
      check(nav.player.y < 1.7 && nav.player.z < 56, 'south lift did not arrive')
      play.act('F')
      step(8.2)
      nav.nudge(3, 0)
      check(nav.player.y > 6.38 && nav.player.x < 150.85 && nav.player.x > 150.68, 'upper railing')
      go(53)
      nav.nudge(0, 9)
      nav.nudge(20, 0)
      check(nav.player.x < 130 && nav.player.x > 128, 'tower entrance')
      go(54)
      nav.nudge(8, 0)
      check(nav.player.x <= 167.38 && nav.player.x > 167.2, 'waterfront fence')
      console.log('Harbor limits, notices, cycling, skywalk lifts and pier fences OK')
    })
    await p.evaluate(() => {
      const { nav, play, camera, day } = qa
      const check = (ok, label) => {
        if (!ok) throw Error(label)
      }
      const press = (code, down = true, shiftKey = false) =>
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, shiftKey }))
      const tab = () => {
        press('Tab')
        press('Tab', false)
        draw(0.04)
      }
      const go = (i) => {
        document.querySelector('[data-place="' + i + '"]').click()
        draw(0.08)
      }
      go(55)
      nav.player.set(130, 1.62, 34)
      draw(0.1)
      const position = nav.player.clone(),
        eye = camera.position.clone()
      tab()
      const actor = nav.avatar,
        base = actor.position.clone(),
        yaw = actor.rotation.y
      check(
        actor.visible && !nav.player && !nav.active && camera.position.distanceTo(eye) > 1,
        'FPS flight did not reveal avatar',
      )
      press('ArrowRight')
      press('KeyS')
      for (let i = 0; i < 25; i++) nav.update(i / 60, 1 / 60)
      press('ArrowRight', false)
      press('KeyS', false)
      check(
        actor.visible && actor.position.distanceTo(base) < 1e-6 && Math.abs(actor.rotation.y - yaw) < 1e-6,
        'avatar followed camera',
      )
      tab()
      check(
        nav.player.distanceTo(position) < 0.01 && camera.position.distanceTo(eye) < 0.01 && !actor.visible,
        'FPS restore',
      )
      press('ShiftLeft')
      press('KeyE', true, true)
      press('KeyE', false, true)
      press('ShiftLeft', false)
      draw(0.1)
      check(
        !nav.following && nav.player?.distanceTo(position) < 0.01 && camera.position.distanceTo(eye) < 0.02,
        'Shift+E moved idle player',
      )
      play.purse.buy({ id: 3, kind: 'latte', name: '咖啡拿铁', action: '喝', price: 560, variant: 2 })
      document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: 500, cancelable: true }))
      for (let i = 0; i < 48; i++) nav.update(i / 60, 1 / 60)
      const hour = day.state.hour
      press('ShiftLeft')
      press('KeyW', true, true)
      press('KeyE', true, true)
      press('KeyE', false, true)
      draw(0.124)
      check(
        nav.speed > 5 && play.mealTime > 0 && !nav.following && Math.abs(day.state.hour - hour) < 0.1,
        'Shift+E during sprint',
      )
      press('KeyW', false)
      press('ShiftLeft', false)
      const tps = camera.position.clone()
      tab()
      check(actor.visible && camera.position.distanceTo(tps) < 0.01, 'TPS jumped to eyes')
      for (let j = 0; j < 10; j++) draw(0.11)
      check(play.purse.held?.portions === 4 && actor.visible, 'Tab lost drink or duplicated sip')
      tab()
      check(actor.visible && nav.player && camera.position.distanceTo(tps) < 0.04, 'TPS restore')
      while (play.purse.held) play.purse.use()
      go(29)
      play.act('F')
      for (let j = 0; j < 9; j++) draw(0.085)
      check(nav.seat, 'bench not occupied')
      tab()
      check(
        nav.seat && actor.visible && Math.hypot(nav.seat.x - actor.position.x, nav.seat.z - actor.position.z) < 0.01,
        'seat lost in flight',
      )
      tab()
      check(nav.seat && !actor.visible, 'bench camera restore')
      console.log('Free camera anchor, seat, cup, Shift+E and TPS return OK')
    })
    // Freeze everything except the particle layer. A real wall must hide
    // the effect, while the same method on the terrace must see a difference.
    await p.evaluate(() => {
      const { renderer, scene, camera, fireworks, day } = qa
      const go = (i) => {
        document.querySelector('[data-place="' + i + '"]').click()
        draw(0.14)
      }
      go(48)
      const group = fireworks.group
      if (group.children.length !== 2 || !group.visible) throw Error('Expected only the two airborne effects')
      const lights = group.children.filter((c) => c.isPoints || c.isLineSegments)
      if (lights.length !== 2 || lights.some((c) => !c.visible || !c.material.depthTest))
        throw Error('Fireworks bypass depth')
      const capture = (visible) => {
        for (const o of lights) o.visible = visible
        renderer.render(scene, camera)
        return renderer.domElement.toDataURL()
      }
      for (const i of [48, 60, 61, 62, 35, 47, 49]) {
        go(i)
        const off = capture(false),
          on = capture(true)
        if ((on !== off) !== [48, 60, 61, 62].includes(i)) throw Error('Unexpected firework visibility at view ' + i)
      }
      for (let i = 0; i < 246; i++) {
        fireworks.update(0.13, true, camera, { fire() {} })
        for (const o of lights) {
          const g = o.geometry
          if (!g.drawRange.count || g.drawRange.count >= g.attributes.position.count)
            throw Error('Spark allocation at ' + i)
        }
      }
      day.set(21.42)
      draw(0.1)
      if (group.visible) throw Error('Fireworks after the show')
      day.set(12)
      draw(0.1)
      if (group.visible) throw Error('Fireworks visible at noon')
      console.log('Four shorelines, occluded interiors and particle budget OK')
    })
    await checkLookControls()
    async function checkLookControls() {
      // A fresh page leaves both public lifts parked at ground level.
      await p.reload()
      await p.waitForSelector('body.ready')
      const key = (k) => p.keyboard.press(k)
      const check = (ok, message) => {
        if (!ok) throw Error(message)
      }
      const frame = async (t = 0.12) =>
        p.evaluate((dt) => {
          for (let i = 0; i < Math.ceil(dt / 0.15); i++) draw(dt / Math.ceil(dt / 0.15))
          return { look: qa.camera.rotation.toArray(), y: qa.camera.position.y, active: qa.nav.active }
        }, t)
      const go = async (view, player) =>
        p.evaluate(
          ([i, xyz]) => {
            document.querySelector('[data-place="' + i + '"]').click()
            if (xyz) qa.nav.player.set(...xyz)
            else
              qa.nav.player.copy(qa.front.worldToLocal(qa.visit.group.localToWorld(new qa.T.Vector3(2.8, 9.77, -25.5))))
            draw(0.21)
            return qa.nav.visit.nearby(qa.nav.player) || qa.nav.skywalkLift
          },
          [view, player],
        )
      const start = async () => {
        await key('f')
        check(!(await frame(0.11)).active, 'ride did not start')
      }
      const exercise = async (id) => {
        const a = await frame(2.98)
        await p.keyboard.down('ArrowRight')
        await p.keyboard.down('ArrowUp')
        const b = await frame(0.31)
        await p.keyboard.up('ArrowRight')
        await p.keyboard.up('ArrowUp')
        check(b.look[1] < a.look[1] - 0.11 && b.look[0] > a.look[0] + 0.09, id + ' arrow keys')
        await p.mouse.move(390, 256)
        await p.mouse.down()
        await p.mouse.move(505, 294, { steps: 5 })
        await p.mouse.up()
        const c = await frame(0.31)
        check(c.look[1] < b.look[1] - 0.07 && c.look[0] < b.look[0] - 0.021, id + ' unlocked drag')
        const cdp = await p.context().newCDPSession(p)
        for (const [type, x, y] of [['touchStart', 460, 242], ['touchMove', 290, 166], ['touchEnd']]) {
          await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] })
        }
        await cdp.detach()
        const d = await frame(0.26)
        check(d.look[1] > c.look[1] + 0.09 && d.look[0] > c.look[0] + 0.04, id + ' touch')
        await p.mouse.click(380, 250)
        await p.waitForFunction(
          () => document.pointerLockElement || document.body.classList.contains('locked'),
          undefined,
          { timeout: 3000 },
        )
        await p.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 135, movementY: 42 })))
        const e = await frame(0.28)
        check(e.look[1] < d.look[1] - 0.1 && e.look[0] < d.look[0] - 0.032, id + ' locked mouselook')
        await key('Escape')
        const f = await frame(4.83)
        const g = await frame(0.14)
        check(
          f.active && g.active && Math.abs(g.look[1] - e.look[1]) < 0.03 && Math.abs(g.look[0] - e.look[0]) < 0.03,
          id + ' heading reset on exit',
        )
        console.log(id, 'arrows, drag, touch, mouselook, arrival OK')
      }
      const nearby = await go(35)
      check(nearby?.hotel === 'lift', 'hotel position ' + JSON.stringify(nearby))
      const before = await p.evaluate(() => {
        const act = qa.play.act
        window.used = []
        qa.play.act = (key) => {
          used.push(key)
          return act(key)
        }
        return [qa.nav.player.toArray(), qa.day.state.hour]
      })
      await key('Shift+e')
      await key('e')
      check(await p.evaluate(() => used.join('') === 'EE'), 'Shift+E skipped item handling')
      const after = await p.evaluate(() => [qa.nav.player.toArray(), qa.day.state.hour])
      check(JSON.stringify(before) === JSON.stringify(after), 'Shift+E changed position or clock')
      check(
        await p.evaluate(
          () =>
            document.querySelector('[data-place="23"]').textContent.includes('面部特写') &&
            !document.querySelector('[data-place="23"]').textContent.includes('E'),
        ),
        'portrait menu changed',
      )
      console.log('Stationary Shift+E and portrait menu OK')
      await start()
      await exercise('Hotel')
      check((await frame(0.1)).y > 35, 'wrong hotel arrival floor')
      const near = await go(55, [149.5, 1.62, 55.91])
      check(near?.lift, 'skywalk position ' + JSON.stringify(near))
      await start()
      await exercise('Skywalk')
      check(Math.abs((await frame(0.1)).y - 6.4) < 0.2, 'wrong skywalk arrival floor')
      await go(55, [149.5, 1.62, 55.91])
      await start()
      check(Math.abs((await frame(1.12)).y - 1.62) < 0.1, 'camera followed car while waiting outside')
      const exit = await frame(9.71)
      check(exit.active && Math.abs(exit.y - 6.4) < 0.2, 'automatic ride failed after manual ride')
      console.log('Call from opposite floor and unattended ride OK')
    }
    await p.evaluate(() => {
      document.querySelector('[data-place="37"]').click()
      const { nav, day, life, visit, T, front } = qa
      day.set(23.75)
      draw(0.1)
      const point = (x, z, y) => front.worldToLocal(visit.group.localToWorld(new T.Vector3(x, 35.22 + y, z)))
      const approaches = [
        [-4.05, -19.6],
        [-4.05, -18.59],
        [-3.77, -18.5],
        [-5.95, -17.56],
        [-5.04, -17.62],
        [-6.56, -13.51],
        [-5.19, -13.21],
      ]
      const seats1206 = visit.suite.seats.filter(s=>s.x<0)
      if (seats1206.length !== 7) throw Error('missing room seats')
      for (const [i, s] of seats1206.entries()) {
        const from = point(...approaches[i], 1.62)
        const seat = visit.seatAt(from, point(s.x, s.z, s.cushion).sub(from).normalize())
        if (!seat || !!s.bed !== !!seat.bed || s.side !== seat.side || !!s.desk !== !!seat.desk)
          throw Error('missed room target ' + i)
        if (i === 0) {
          nav.player.copy(from)
          nav.settle(seat)
        }
      }
      window.beforeSleep = life.snapshot().day
    })
    await step(52)
    await p.keyboard.press('b')
    assert.equal(await p.locator('#alarm').isVisible(), true)
    await p.keyboard.press('f')
    await p.keyboard.press('Escape')
    await step(2)
    assert.ok(await p.evaluate(() => qa.nav.seat?.bed && qa.day.state.hour === 23.75 && !qa.day.running))
    await p.keyboard.press('b')
    await p.locator('[data-wake="360"]').click()
    await p.selectOption('#wakeMinute', '7')
    assert.match(await p.textContent('#alarmDuration'), /次日 06:07.*6 小时 22 分钟/)
    await p.click('#alarm button[type=submit]')
    await p.waitForSelector('#alarm', { state: 'hidden' })
    await step(5)
    assert.ok(
      await p.evaluate(
        () =>
          qa.life.snapshot().day === beforeSleep + 1 &&
          qa.nav.seat?.bed &&
          !qa.day.running &&
          Math.abs(qa.day.state.hour * 60 - 367) < 1e-6,
      ),
    )
    await p.keyboard.press('f')
    await step(50)
    assert.ok(
      await p.evaluate(
        () =>
          !qa.nav.seat &&
          Math.abs(qa.nav.player.y - 36.84) < 0.01 &&
          !qa.visit.blocked(qa.nav.player.x, qa.nav.player.z, qa.nav.player.y),
      ),
    )
    console.log('Suite seating, alarm input capture, overnight wake and safe exit OK')
    assert.deepEqual(errors, [])
    console.log(
      'Round trip from the bridge via dining, both lift rides, suite, balcony, 10x flight and camera restore passed',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
