// A shop's counter, till, stool and stock shelf use the promenade's local frame.
const goods = ['ice', 'takoyaki', 'lemon', 'latte', 'apple', 'soba', 'fish', 'dango', 'corn', 'candy', 'yoYo']
// Local minutes. The arcade lights, shutters, signs and tills share these hours.
const cafeHours = { open: 420, close: 1335 }
const dayHours = { open: 540, close: 1350 }
export const nightHours = { open: 1050, close: dayHours.close }
export const shops = goods.map((item, id) => {
  const cafe = id === 3,
    x = cafe ? 46.56 : id < 3 ? -25.2 + 5.2 * id : -30.3 - 4.4 * (id - 4)
  return {
    id,
    x,
    item,
    cafe,
    night: id >= 4,
    ...(cafe ? cafeHours : id < 3 ? dayHours : nightHours),
    queue: cafe ? [x, 26.67] : [x + 0.09, 17.025],
    till: cafe ? [x, 27.86] : [x - 0.08, 18.24],
    stool: cafe ? [x + 0.8, 28.48] : [x + 0.68, 19.08],
    stock: cafe ? [x, 28.52] : [x - 0.56, 19.26],
  }
})
export function trading(shop, h) {
  // Use the same boundary tolerance as the clock display and runShift.
  const minute = h * 60 + 1e-7
  return minute >= shop.open && minute < shop.close
}
export const admitting = (shop, h, walk = 0) => trading(shop, h) && h * 60 + walk < shop.close - (shop.cafe ? 23 : 13)
const { hypot, sin, cos, atan2, min, max, PI } = Math
const turn = (a, y, dt) => (a.yaw += atan2(sin(y - a.yaw), cos(y - a.yaw)) * min(dt * 8, 1))
const duties = ['shelf', 'wipe', 'phone', 'stool', 'shelf', 'phone', 'wipe', 'stool']
function station(s, duty) {
  if (duty === 'stool' || duty === 'phone') return s.stool
  if (duty === 'shelf') return s.stock
  return s.till
}
export function openShop(a, shop, clock) {
  const offset = (a.style + shop.id * 5) % duties.length
  a.duty = duties[offset]
  a.cycle = offset
  const p = station(shop, a.duty)
  Object.assign(a, {
    shop,
    x: p[0],
    z: p[1],
    yaw: a.duty === 'shelf' ? 0 : PI,
    hand: '',
    seat: +(p === shop.stool),
    walk: 0,
    welcomeAt: -1,
    visits: 0,
    serving: null,
    tradeAge: 0,
    nextBreak: clock + 3.8 + (a.style % 9),
    alert: false,
    attendUntil: -1,
    actionTime: clock,
    goods: null,
    order: null,
  })
}
export function beginOrder(a, s, now) {
  a.order = { id: s.id, item: s.item, since: now, stage: 'ask' }
  a.goods = null
  a.hand = ''
  a.handEnd = Infinity
}
export function counterService(staff, visitors, player, clock, dt, hour) {
  for (const a of staff) {
    const s = a.shop
    if (!a.onDuty) continue
    const client = visitors.find((b) => b.visible && b.order?.id === s.id && b.state === 'event')
    const z = s.queue[1],
      dx = (player?.x ?? -100) - s.x,
      dz = (player?.z ?? 0) - z
    const near = dz < 0.44 && Math.abs(dx) < 1.76 && hypot(dx, dz) < (a.alert ? 2.38 : 1.92)
    if (client || near) a.attendUntil = clock + 1.35
    // Return from the stool or shelf in time to lower the shutter.
    const attend = clock < a.attendUntil || hour * 60 > s.close - 3
    if (attend || a.alert || clock > a.nextBreak) {
      if (!attend) {
        a.cycle = (a.cycle + 1) % duties.length
        a.nextBreak = clock + 8 + ((a.style + 7 * a.cycle) % 11)
      }
      const next = attend ? 'attend' : duties[a.cycle]
      if (next !== a.duty) {
        a.duty = next
        a.actionTime = clock
        a.handStart = clock
      }
    }
    a.alert = attend
    const p = station(s, a.duty),
      tx = p[0] - a.x,
      tz = p[1] - a.z,
      d = hypot(tx, tz)
    const resting = p === s.stool && d < 0.03
    a.seat = max(0, min(1, a.seat + dt * (resting ? 1.44 : -1.98)))
    a.goods = null
    if (d > 0.022 && a.seat <= 0.001) {
      const step = min(d, dt * (attend ? 1.34 : 0.82))
      a.x += (step * tx) / d
      a.z += (step * tz) / d
      a.step += step * 5.41
      a.walk = min(0.76, a.walk + dt * 5)
      turn(a, atan2(tx, tz), dt)
      a.hand = ''
    } else {
      a.walk = max(0, a.walk - dt * 6)
      turn(a, a.duty === 'shelf' ? 0 : attend && near && !client ? PI - atan2(dx, max(0.44, p[1] - z - dz)) : PI, dt)
      a.hand = a.duty === 'phone' && a.seat > 0.72 ? 'phone' : a.seat > 0.04 ? 'stool' : a.duty
    }
    // Start greeting on arrival at the counter. Hovering near the register
    // must not reset the greeting or keep a server permanently reaching.
    if (!attend) {
      a.welcomeAt = -1
      a.serving = null
    }
    if (!attend || d > 0.022 || a.seat > 0) continue
    const order = client?.order ?? null
    if (a.welcomeAt < 0 || order !== a.serving) {
      a.welcomeAt = clock
      a.serving = order
      if (order || near) a.visits++
    }
    if (!client) continue
    const o = client.order
    if (o.ready == null) {
      o.ready = clock
      // Keep each hand-off paired while individual orders run at different speeds.
      o.tempo = 0.87 + ((a.style + 13 * s.id + 7 * a.visits) % 26) * 0.01
      client.end = max(client.end, clock + 7.2 * o.tempo)
    }
    const age = (clock - o.ready) / o.tempo
    o.stage = age < 1.66 ? 'ask' : age < 3.6 ? 'prepare' : age < 5.7 ? 'offer' : 'received'
    if (age < 1.66) {
      a.hand = 'attend'
      client.hand = 'request'
    } else if (age < 3.6) {
      a.hand = 'wrap'
      a.goods = s.item
      client.hand = ''
    } else if (age < 5.7) {
      a.hand = 'offer'
      a.goods = s.item
      client.hand = 'receive'
    } else {
      if (!client.goods) {
        client.goods = s.item
        client.boughtAt = clock
        client.carryUntil = clock + 16 + (client.style % 18)
        client.handStart = clock
      }
      client.hand = 'carry'
      a.hand = 'thanks'
    }
    a.tradeAge = client.tradeAge = age
  }
}
export function addStools({ staticRoot, node, cyl, box, disc }) {
  for (const {
    stool: [x, z],
    cafe,
    id,
  } of shops) {
    const n = node(staticRoot, x, cafe ? 0.251 : 0, z)
    const dark = 0x312c30,
      seat = [0x215767, 0x963a32, 0x295349, 0x9d5734][id % 4]
    cyl(n, 0x91583b, 0, 0.416, 0, 0.382, 0.04, 0.382)
    cyl(n, seat, 0, 0.448, 0, 0.368, 0.032, 0.368)
    for (const side of [-1, 1])
      for (const d of [-1, 1]) {
        cyl(n, dark, side * 0.114, 0.205, d * 0.114, 0.032, 0.412, 0.032, -d * 0.125, 0, side * 0.125)
      }
    for (const s of [-1, 1]) {
      box(n, 0xaa7847, s * 0.121, 0.157, 0, 0.021, 0.023, 0.245)
      box(n, 0xaa7847, 0, 0.157, s * 0.121, 0.245, 0.023, 0.021)
    }
  }
}
