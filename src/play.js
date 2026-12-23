import { tr, lang } from './i18n.js'
import * as T from 'three'
import { bearing, local } from './promenade.js'
import { hotelPoint, insidePoint, lobbyAngle, floors } from './hotel-plan.js'
import { shops, trading } from './shops.js'
import { footing } from './waterside.js'
import { watersideGate } from './harbor-access.js'
import { onSkywalk } from './skywalk.js'
import { shopTarget, wallet } from './market.js'
import { makeHand } from './held.js'
import { activityLabel } from './temperament.js'
import { makeGames } from './minigames.js'
import { makeHeadlines } from './headlines.js'

const { abs, PI, hypot, sin, cos } = Math
const up = new T.Vector3(0, 1, 0)
const el = (id) => document.getElementById(id)
// Match the food itself, the plate edge and its inclined menu card. Choose
// by angular proximity so neighbouring pieces on the sushi bar stay distinct.
export function aimDish(foods, o, d) {
  if (!foods?.length || o.y > floors[0] + 2.5 || o.y < floors[0]) return null
  const { x, z } = insidePoint(o.x, o.z)
  if (z > -47 || z < -68) return null
  const v = d.clone().applyAxisAngle(up, -lobbyAngle)
  let pick = null,
    best = Infinity
  for (const f of foods) {
    if (f.disabled) continue
    const dx = f.x - x,
      dy = f.y + floors[0] - o.y,
      dz = f.z - z
    const facing = f.utensil === 'cup' ? PI / 2 : f.yaw || 0
    const ux = sin(facing),
      uz = cos(facing)
    const serving = f.yaw == null
    if (hypot(dx, dz) > 2.18 || dx * ux + dz * uz > 0.08) continue
    if (f.utensil === 'cup') {
      for (const h of [0.18, 0, -0.17, -0.35]) {
        const t = dx * v.x + (dy + h) * v.y + dz * v.z
        const score = hypot(dx - t * v.x, dy + h - t * v.y, dz - t * v.z)
        if (t > 0.08 && score < 0.285 && score < best) {
          best = score
          pick = f
        }
      }
      continue
    }
    for (const shift of [0, serving ? 0.14 : 0.26]) {
      const a = dx + shift * ux,
        b = dz + shift * uz
      const t = a * v.x + dy * v.y + b * v.z
      if (t < 0.08) continue
      const dist = hypot(a - t * v.x, dy - t * v.y, b - t * v.z)
      const score = dist + 0.028 * t + 0.07 * shift
      if (dist < (f.aimRadius ?? (serving ? 0.184 : 0.274)) && score < best) {
        best = score
        pick = f
      }
    }
  }
  return pick
}
const rails = [
  ['z', -2.3, -66.72, 84.19, PI],
  ['x', -66.72, -2.3, 115, -PI / 2],
  ['x', 107.81, watersideGate.z, 23.21, PI / 2],
  ['z', 23.21, 107.81, 167.81, PI],
  ['x', 167.81, 23.21, 62.85, PI / 2],
]
function clearPath(p, s, walls) {
  const len = hypot(p.x - s.x, p.z - s.z)
  for (let i = 0.24; i < len - 0.36; i += 0.16) {
    const x = p.x + ((s.x - p.x) * i) / len,
      z = p.z + ((s.z - p.z) * i) / len
    if (
      walls.some(
        ([l, r, b, t]) =>
          x > l &&
          x < r &&
          z > b &&
          z < t &&
          !(s.x > l && s.x < r && s.z > b && s.z < t) &&
          !(p.x > l && p.x < r && p.z > b && p.z < t),
      )
    )
      return false
  }
  return true
}
export function makePlay({ camera, front, renderer, nav, life, vehicles, dialogue, benches, walls, openSleep }) {
  const purse = wallet(),
    games = makeGames(life, nav),
    heads = makeHeadlines(life, camera, front, dialogue),
    hand = makeHand(renderer),
    caster = new T.Raycaster(),
    mouse = new T.Vector2(),
    centre = new T.Vector2()
  const seats = benches
  const staff = life.actors.filter((a) => a.kind === 'staff')
  const button = el('action'),
    neighborButton = el('neighbor'),
    challenge = el('challenge'),
    use = el('use'),
    balance = el('money'),
    cargo = el('cargo')
  const canvas = renderer.domElement
  let mealTime = 0,
    aiming = false,
    choice = null,
    time = 0,
    state
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || document.body.classList.contains('locked')) {
      aiming = false
      return
    }
    // Freeze the hit while the mouse crosses the short gap to its prompt.
    if (button.dataset.side && !button.hidden && !button.hasAttribute('data-edge')) {
      const rect = button.getBoundingClientRect()
      const x = ((1 + (aiming ? mouse.x : 0)) * innerWidth) / 2
      const y = ((1 - (aiming ? mouse.y : 0)) * innerHeight) / 2
      const dx = rect.left + rect.width / 2 - x
      const dy = rect.top + rect.height / 2 - y
      const mx = e.clientX - x,
        my = e.clientY - y
      const along = mx * dx + my * dy
      const tolerance = (rect.height * abs(dx) + rect.width * abs(dy)) / 2
      if (along > 0 && along < dx * dx + dy * dy && abs(my * dx - mx * dy) < tolerance) return
    }
    aiming = true
    mouse.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight)
  })
  canvas.addEventListener('pointerleave', (e) => {
    if (button.dataset.side && button.contains(e.relatedTarget)) return
    aiming = false
  })
  document.addEventListener('pointerlockchange', () => {
    aiming = false
  })
  addEventListener('keydown', (e) => {
    if (!/^Key[FBE]$/.test(e.code)) aiming = false
  })
  function open(id) {
    return trading(shops[id], state.hour) && staff.some((a) => a.shop?.id === id && a.onDuty)
  }
  function target() {
    const player = nav.player
    if (!nav.active || !player) return null
    if (nav.riding) return { exit: true, label: '下车' }
    const lift = nav.skywalkLift
    if (lift || onSkywalk(player)) return lift
    caster.setFromCamera(aiming && !document.body.classList.contains('locked') ? mouse : centre, camera)
    const ray = caster.ray
    const o = ray.origin.copy(local(ray.origin)),
      d = ray.direction.applyAxisAngle(up, -bearing)
    // Cast through the crosshair, but measure reach from the walker.
    if (camera.userData.thirdPerson) {
      const reach = player.clone().sub(o).dot(d)
      if (reach > 0) o.addScaledVector(d, reach)
      if (o.distanceToSquared(player) > 1.6) return null
    }
    const focus = heads.aim(ray)
    if (nav.seat) return { exit: true, label: nav.seat.rail ? '离开栏杆' : '起身' }
    if (player.z < -67 && player.y > 6.5) {
      const direct = nav.visit.nearby(player, d, o, purse.held)
      if (direct || nav.visit.moving) return direct
      const machine = aimDish(nav.visit.restaurant.drinks, o, d)
      if (machine && !purse.held) {
        const full = machine.state === 'filling'
        const verb = full ? '出杯中' : machine.state === 'ready' ? '取走' : '制作'
        return { machine, full, label: verb + ' · ' + machine.name }
      }
      const dish = aimDish(nav.visit.foods, o, d)
      if (dish && !purse.held) {
        const full = !dish.available()
        return { dish, full, label: full ? dish.name + ' · 正在补餐' : '取餐 · ' + dish.name }
      }
      if (focus?.a.kind === 'hotel' && focus.distance <= (focus.a.desk ? 4.3 : 3.48))
        return { actor: focus.a, label: focus.a.desk ? '咨询前台' : '打招呼' }
      const cushion = nav.visit.seatAt(player, d, o)
      if (cushion) return { seat: cushion, label: cushion.bed ? '躺下' : '坐下' }
      let best = Infinity,
        guest = null
      for (const a of life.hotelPeople || []) {
        if (!a.visible || !dialogue.canSee(a, a)) continue
        const dx = a.x - o.x,
          dz = a.z - o.z,
          t = (dx * d.x + dz * d.z) / Math.max(0.0001, d.x * d.x + d.z * d.z)
        if (t <= 0 || t >= best || t > (a.desk ? 4.3 : 3.48) || hypot(dx - d.x * t, dz - d.z * t) > 0.31) continue
        const y = o.y + t * d.y - a.floor
        if (y < (a.desk ? 1 : 0.54) || y > (a.desk ? 1.73 : 1.35) * a.height) continue
        best = t
        guest = { actor: a, label: a.desk ? '咨询前台' : '打招呼' }
      }
      return guest
    }
    if (focus) {
      const { a, pet, distance } = focus
      if (pet && distance <= 3.2) return { dog: a, label: distance < 1.7 ? '摸摸小狗' : '招呼小狗' }
      if (!pet && a.visible && !a.cabin && !a.bike && distance <= (a.kind === 'staff' ? 4.1 : 3.48))
        return { actor: a, label: a.kind === 'staff' ? '和店员交谈' : '打招呼' }
      return null
    }
    let best = Infinity,
      result = null
    const hit = (distance, obj) => {
      if (distance <= 0 || distance >= best) return
      best = distance
      // The exact ray intersection distinguishes neighbouring menu rows.
      if (obj.item || obj.seat?.rail) obj.anchor = ray.at(distance, new T.Vector3())
      result = obj
    }
    function column(x, z, y, h, r, range, obj) {
      const dx = x - o.x,
        dz = z - o.z,
        dist = hypot(dx, dz)
      if (dist > range || dist < 0.06) return
      const a = d.x * d.x + d.z * d.z
      const t = (dx * d.x + dz * d.z) / Math.max(0.0001, a)
      if (t <= 0 || t > range + 1.4 || hypot(dx - t * d.x, dz - t * d.z) > r) return
      const height = o.y + t * d.y
      if (height >= y - r * 0.5 && height <= y + h + r * 0.5) hit(t, obj)
    }
    shopTarget(ray, hit)
    const table = life.table
    if (table && hypot(table.x - o.x, table.z - o.z) < 4.45 && clearPath(o, table, walls)) {
      const t = (footing(table.x, table.z) + 0.06 - o.y) / d.y
      if (t > 0 && hypot(o.x + d.x * t - table.x, o.z + d.z * t - table.z) < 1.47) {
        const full = table.seat < 0
        return {
          poker: table,
          full,
          label: full ? (table.players.length === 4 ? '德州扑克 · 已满座' : '德州扑克 · 本桌即将散场') : '加入德州扑克',
        }
      }
    }
    for (const a of life.actors) {
      if (!a.visible || a.cabin || a.bike || hypot(a.x - o.x, a.z - o.z) > 5.2) continue
      if (a.dogPosition) {
        const p = a.dogPosition
        column(p.x, p.z, p.y, a.dogSize * 1.32, 0.39, 2.98, {
          dog: a,
          label: hypot(p.x - o.x, p.z - o.z) < 1.32 ? '摸摸小狗' : '招呼小狗',
        })
      }
      const s = a.kind === 'staff'
      if (s && a.onDuty && !open(a.shop.id)) continue
      if (!s && !clearPath(o, a, walls)) continue
      if (s && !a.shop.cafe && a.z >= 17.34 && a.z < 20.68 && o.z > 17.33) continue
      const seated = (a.seat || 0) * (a.pose === 'mat' || a.pose === 'cards' ? 0.72 : 0.39)
      column(a.x, a.z, (a.floor || 0) + 0.14, (1.59 - seated) * a.height, 0.34, s ? 4.1 : 3.48, {
        actor: a,
        label: s ? '和店员交谈' : '打招呼',
      })
    }
    for (const b of vehicles.rentals) {
      const p = b.root.position,
        angle = b.root.rotation.y
      for (const m of [-0.54, 0, 0.51])
        column(p.x + sin(angle) * m, p.z + cos(angle) * m, p.y, 0.99, 0.322, 3.44, { bike: b, label: '骑自行车' })
    }
    for (const s of seats) {
      if (hypot(s.x - o.x, s.z - o.z) > 3.48) continue
      if (s.bench) {
        const t = (s.z - o.z) / d.z
        const offset = o.x + t * d.x - s.x
        if (
          t > 0 &&
          abs(offset) < (s.quay ? 1.55 : 1.15) &&
          o.y + t * d.y > 0.14 &&
          o.y + t * d.y < (s.quay ? 0.68 : 1.12)
        ) {
          const seat = life.benchSeat(s, offset)
          if (!seat || !clearPath(o, seat, walls)) continue
          const neighbor = life.benchNeighbor(seat)
          if (neighbor && result?.actor === neighbor) continue
          hit(t, { seat, label: neighbor ? '坐在长椅上 · 拼座' : '坐在长椅上' })
        }
      } else if (life.canSit(s) && clearPath(o, s, walls))
        column(s.x, s.z, footing(s.x, s.z) + 0.18, 0.74, 0.3, 2.35, { seat: s, label: '坐下休息' })
    }
    for (const [axis, q, lo, hi, yaw] of rails) {
      const t = (q - o[axis]) / d[axis]
      if (t <= 0 || t > 3.36) continue
      const px = o.x + t * d.x,
        pz = o.z + t * d.z,
        across = axis === 'x' ? pz : px
      const h = o.y + t * d.y - footing(px, pz)
      if (across < lo + 0.58 || across > hi - 0.58 || h < 0.2 || h > 1.32) continue
      const seat = { x: px - 0.73 * sin(yaw), z: pz - 0.73 * cos(yaw), yaw, rail: true }
      if (
        !life.canSit(seat) ||
        !clearPath(o, seat, walls) ||
        walls.some(([l, r, b, u]) => seat.x > l && seat.x < r && seat.z > b && seat.z < u)
      )
        continue
      hit(t, { seat, label: '倚栏看海' })
    }
    return result
  }
  function placeAction(c) {
    if (button.hidden) return
    const food = c.dish || c.machine
    const seat = c.seat || nav.seat
    const bike = c.bike || (nav.riding && vehicles.rentals.find((b) => b.ridden))
    let anchor = c.anchor,
      radius = c.item ? 0.32 : 0.08
    if (food) anchor = hotelPoint(food.x, food.z, floors[0] + food.y)
    else if (c.dog) {
      anchor = c.dog.dogHead || c.dog.dogPosition
      radius = 0.23
    } else if (bike) {
      anchor = new T.Vector3(0, 0.89, 0.47).applyQuaternion(bike.root.quaternion).add(bike.root.position)
      radius = 0.24
    } else if (c.poker) {
      const { x, z } = c.poker
      anchor = { x, y: footing(x, z) + 0.06, z }
      radius = 0.4
    } else if (seat && !anchor) {
      const { x, z, yaw, rail } = seat
      const reach = rail ? 0.73 : 0
      anchor = {
        x: x + reach * sin(yaw),
        y: (seat.y ?? footing(x, z)) + (rail ? 1.282 : seat.cushion ?? 0.51),
        z: z + reach * cos(yaw),
      }
      radius = 0.22
    }
    // Keep the pickup prompt outside the row of plated dishes.
    const side = c.dish && !food.buffet && food.x < 0 ? 'left' : 'right'
    heads.placePrompt(button, { actor: c.actor, anchor, radius, side })
    if (nav.seat?.bed) heads.placePrompt(el('companion'), { anchor, radius })
  }
  function act(key) {
    if (!nav.active || games.active) return
    if (nav.seat?.bed) {
      if (key === 'B') openSleep?.()
      if (key === 'F') nav.stand()
      return
    }
    if (key === 'J') return games.invite(life.benchNeighbor(nav.seat))
    if (key === 'E') {
      const item = purse.held
      if (!item) return
      if (nav.riding) return nav.toast('请先下车')
      if (item.action !== '收好') {
        if (!mealTime) mealTime = 1.08
        return
      }
      purse.use()
      nav.toast('已收好 · ' + item.name)
      return
    }
    const c = target()
    if (c?.actor?.desk && (key === 'B' || !nav.visit.roomNumber)) {
      const no = key === 'B' ? (nav.visit.roomNumber === 1213 ? 1206 : 1213) : 1206
      nav.visit.roomNumber = no
      nav.toast('已领取房卡 · ' + no, 2200)
      dialogue.talk(c.actor)
      return
    }
    if (c?.machine) {
      const { machine } = c
      if (machine.state === 'idle') machine.start()
      else if (machine.state === 'ready') {
        const error = purse.serve(machine)
        if (error) nav.toast(error)
      }
      return
    }
    if (c?.dish) {
      const error = purse.serve(c.dish)
      if (error) nav.toast(error)
      return
    }
    if (key === 'B' && nav.player?.z < -67 && nav.player.y > 6.5) {
      if (nav.seat?.sofa) return nav.stand()
      if (c?.seat?.sofa) return nav.settle(c.seat)
      return
    }
    if (key === 'B') {
      if (nav.seat?.bench) {
        const other = life.benchNeighbor(nav.seat)
        if (other) {
          nav.lookAtNeighbor(other)
          dialogue.talk(other)
        }
        return
      }
      if (!c?.item) return
      const p = c.item
      if (!open(p.id)) return nav.toast('还没有营业')
      const issue = purse.buy(p)
      if (issue) return nav.toast(issue)
      const clerk = staff.find((a) => a.shop?.id === p.id)
      if (clerk) clerk.attendUntil = life.time + 5.8
      dialogue.purchase(p.id, p.name)
      if (p.kind === 'latte') life.grindingUntil = life.time + 1.7
      nav.toast('已购买 ' + p.name + '　−¥' + p.price)
      return
    }
    if (!c) return
    if (c.lift) return nav.rideSkywalk()
    if (c.hotel) return nav.visit.use(nav.player, c, purse, nav)
    if (c.poker) return games.join(c.poker)
    if (c.exit) {
      nav.stand()
      choice = null
    } else if (c.seat) {
      if (c.seat.bed && mealTime) return nav.toast('用餐结束后可躺下')
      nav.settle(c.seat)
    }
    else if (c.bike) nav.mount(c.bike)
    else if (c.actor) dialogue.talk(c.actor)
    else if (c.dog) {
      Object.assign(c.dog, { petUntil: life.time + 3, petX: nav.player.x, petZ: nav.player.z })
      heads.pet(c.dog)
      nav.toast(c.dog.petName + '抬头朝你摇了摇尾巴', 1650)
    }
  }
  function show(b, key, txt) {
    b.hidden = !txt
    if (!txt) return
    txt = tr(txt)
    const row = b === button ? b.firstElementChild : b
    if (b.dataset.key !== key) {
      b.dataset.key = key
      row.querySelector('kbd').textContent = key
    }
    if (row.lastElementChild.textContent !== txt) row.lastElementChild.textContent = txt
  }
  for (const b of [button, use, neighborButton, challenge])
    b.addEventListener('click', () => {
      act(b.dataset.key)
      b.blur()
    })
  function update(t, dt, light) {
    time = t
    state = light
    if (mealTime) {
      mealTime = Math.max(0, mealTime - dt)
      if (!mealTime) {
        const { name, action } = purse.held
        purse.use()
        if (!purse.held) nav.toast(name + ' · 已' + action + '完', 1300)
      }
    }
    games.update()
    heads.update(games, nav.active && nav.player)
    if (games.active) return
    document.body.classList.toggle('mouseAim', aiming)
    const c = (choice = target()),
      item = nav.seat?.bed ? null : purse.held
    const money = purse.money.toLocaleString('en-US')
    if (balance.textContent !== money) balance.textContent = money
    const p = c?.item
    const closed = p && !open(p.id)
    const text =
      p && !item
        ? p.name +
          '　¥' +
          p.price +
          (closed ? ' · 未营业' : p.kind === 'fish' || p.kind === 'yoYo' ? ' · 玩一次' : ' · 购买')
        : c?.dog
          ? c.label + ' · ' + c.dog.petName
          : c?.label
    const desk = c?.actor?.desk
    show(button, p ? 'B' : 'F', desk && !nav.visit.roomNumber ? '入住 1206' : text)
    const greeting = c?.actor && c.actor.kind !== 'staff' && !c.actor.desk
    const status = greeting
      ? tr('（当前正在：') + tr(c.actor.kind === 'hotel' ? '用餐中' : activityLabel(c.actor)) + (lang === 'en' ? ')' : '）')
      : ''
    if (button.lastElementChild.textContent !== status) {
      button.lastElementChild.textContent = status
      button.toggleAttribute('data-greeting', !!greeting)
    }
    const neighbor = nav.active && nav.seat?.age > 0.55 && life.benchNeighbor(nav.seat)
    const bed = nav.active && nav.seat?.bed && openSleep
    show(neighborButton, 'B', desk ? (nav.visit.roomNumber === 1213 ? '入住 1206' : '入住 1213 海景套房') :
      bed ? '设定起床时间' : neighbor ? '和邻座聊聊' : '')
    show(challenge, 'J', neighbor ? '邀请猜拳' : '')
    el('companion').hidden = !neighbor && !bed && !desk
    button.disabled = !!closed || !!(p && item) || !!c?.full
    const progress = item?.action === '吃' ? '　' + item.portions * 25 + '%' :
      item?.action === '喝' && !item.portion ? '　' + item.portions * 20 + '%' : ''
    show(use, 'E', nav.active && item && !nav.riding && !mealTime ? item.action + '　' + item.name + progress : '')
    cargo.hidden = !purse.bag.length
    if (purse.bag.length) {
      const content = tr('已收好') + ' ' + purse.bag.length + (lang === 'en' ? '' : ' 件')
      if (cargo.textContent !== content) {
        cargo.textContent = content
        cargo.title = purse.bag.map(tr).join(lang === 'en' ? ', ' : '、')
      }
    }
    el('playbar').hidden = !nav.active || !(text || item)
    placeAction(c)
    if (neighbor) heads.placePrompt(el('companion'), { actor: neighbor })
    if (desk) heads.placePrompt(el('companion'), { actor: c.actor, side:'left' })
    document.body.classList.toggle('nearby', !el('playbar').hidden)
  }
  return {
    update,
    act,
    purse,
    get mealTime() {
      return mealTime
    },
    get choice() {
      return choice
    },
    draw(dt) {
      const clip = hand.render(
        nav.player && !nav.riding && !nav.seat?.bed && !games.active && !nav.avatar.visible ? purse.held : null,
        time,
        dt,
        state.day,
        nav.speed,
        mealTime,
        !games.active && !nav.avatar.visible ? nav.hands : 0,
      )
      if (!games.active && !use.hidden) {
        const anchor = nav.avatar.visible && nav.avatar.position.clone().addScaledVector(up, 1.08)
        heads.placePrompt(use, { clip, anchor, radius: 0.34 })
      }
    },
  }
}
