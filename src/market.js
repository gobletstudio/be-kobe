import { shops } from './shops.js'

// Prices in yen. Keep the ordering identical to the printed panels in daylight, yatai and cafe.
function goods(id, entries) {
  return entries.map(([name, price, kind = shops[id].item], variant) => ({
    id,
    name,
    price,
    kind,
    variant,
    action: ['fish', 'yoYo', 'beans', 'mug', 'mill'].includes(kind)
      ? '收好'
      : ['latte', 'lemon'].includes(kind)
        ? '喝'
        : '吃',
  }))
}
export const counters = [
  goods(0, [
    ['草莓刨冰', 400],
    ['抹茶刨冰', 450],
  ]),
  goods(1, [
    ['章鱼烧 · 6 颗', 500],
    ['章鱼烧 · 8 颗', 650],
  ]),
  goods(2, [
    ['柠檬苏打', 350],
    ['柚子汽水', 400],
  ]),
  goods(3, [
    ['招牌拼配', 450],
    ['港湾烘焙', 520],
    ['咖啡拿铁', 560],
    ['意式浓缩', 410],
    ['冷萃咖啡', 540],
    ['海盐焦糖拿铁', 580],
    ['柠檬冰淇淋苏打', 590, 'lemon'],
    ['抹茶拿铁', 620],
    ['香料奶茶', 580],
    ['柚子苏打', 550, 'lemon'],
    ['牛角包', 340, 'croissant'],
    ['芝士挞', 490, 'tart'],
    ['巧克力蛋糕', 450, 'chocolate'],
    ['厚吐司套餐', 710, 'toast'],
    ['神户布丁', 540, 'pudding'],
    ['港湾拼配豆', 1280, 'beans'],
    ['哥伦比亚豆', 1420, 'beans'],
    ['埃塞俄比亚豆', 1380, 'beans'],
    ['苏门答腊豆', 1440, 'beans'],
    ['港湾马克杯', 880, 'mug'],
    ['手摇磨豆机', 1980, 'mill'],
  ]),
  ...[
    ['苹果糖', 400],
    ['日式炒面', 600],
    ['捞金鱼', 300],
    ['三色团子 · 两串', 400],
    ['烤玉米', 500],
    ['棉花糖', 300],
    ['水气球', 300],
  ].map((row, i) => goods(i + 4, [row])),
]
export function wallet() {
  let money = 5000,
    held = null
  const bag = []
  return {
    get money() {
      return money
    },
    get held() {
      return held
    },
    bag,
    serve(dish) {
      if (held) return '手里还有' + held.name
      const portion = dish.take()
      if (!portion) return dish.name + '正在补餐'
      held = {
        name: dish.name,
        portion,
        utensil: dish.utensil || 'chopsticks',
        portions: dish.action === '喝' ? 1 : 4,
        kind: 'buffet',
        action: dish.action || '吃',
      }
      return ''
    },
    buy(item) {
      if (held) return '手里还有' + held.name
      if (money < item.price) return '余额不足，还差 ¥' + (item.price - money)
      money -= item.price
      held = { ...item, portions: item.action === '收好' ? 1 : item.action === '喝' ? 5 : 4 }
      return ''
    },
    use() {
      if (!held) return
      if (held.action === '收好') bag.push(held.name)
      if (--held.portions === 0) {
        for (const mesh of held.cuts || []) mesh.geometry.dispose()
        held = null
      }
    },
  }
}
// Ray and fixtures use metres in the promenade coordinate frame. Read the exact
// row of the printed menu, even when viewed obliquely or with camera zoom.
export function shopTarget({ origin: o, direction: d }, hit) {
  const board = (z, fn, range = 4.2) => {
    const t = (z - o.z) / d.z
    if (t > 0 && t < range) fn(o.x + d.x * t, o.y + d.y * t, t)
  }
  const offer = (id, k, t) => hit(t, { item: counters[id][k] })
  if (o.z < 17.69 && o.z > 12.5 && d.z > 0 && o.x < -9) {
    for (const s of shops) {
      const i = s.id
      if (s.cafe || Math.abs(o.x - s.x) > 6) continue
      if (s.night) {
        const n = i - 4
        board(17.466 + (n === 3 || !n ? 0.536 : 0.12), (x, y, t) => {
          if (Math.abs(x - s.x - (n === 0 || n === 5 ? 1.276 : -1.265)) < 0.33 && Math.abs(y - 1.718) < 0.303)
            offer(i, 0, t)
        })
      } else
        board(17.658, (x, y, t) => {
          if (Math.abs(x - s.x - (i === 2 ? -1.38 : 1.38)) < 0.309 && Math.abs(y - 1.23) < 0.262)
            offer(i, y < 1.149 ? 1 : 0, t)
        })
      board(17.77, (x, y, t) => {
        const dx = x - s.x
        if (Math.abs(dx) > 1.91 || y < 0.92 || y > (s.night ? 1.59 : 1.39)) return
        if (!s.night && Math.abs(dx - (i === 2 ? -1.38 : 1.38)) < 0.33) return
        const second = i === 0 ? dx > 0.672 || dx < -0.82 : i === 1 ? dx < -0.32 : i === 2 ? dx > 0 : false
        offer(i, second ? 1 : 0, t)
      })
    }
  }
  if (o.x < 39 || o.x > 55 || o.z < 15) return
  const cafeRow = (y, centre, height) => Math.round((62 - ((y - centre) * 380) / height) / 52)
  if (o.z < 22.1) {
    board(19.523, (x, y, t) => {
      if (Math.abs(x - 50.288) < 0.302 && Math.abs(y - 0.959) < 0.395) offer(3, 5, t)
    })
    return
  }
  if (o.z > 31) {
    board(31.211, (x, y, t) => {
      const row = cafeRow(y, 2.099, 1.282)
      if (Math.abs(x - 49.437) < 1.14 && row >= 0 && row < 5) offer(3, row, t)
    })
    return
  }
  if (o.x < 42.2 || o.x > 50.82 || o.z > 27.15) return
  board(
    29.322,
    (x, y, t) => {
      const col = Math.round((x - 44.381) / 2.365),
        row = cafeRow(y, 2.648, 1.229)
      if (col >= 0 && col <= 2 && Math.abs(x - 44.381 - 2.365 * col) < 1.11 && row >= 0 && row < 5)
        offer(3, col * 5 + row, t)
    },
    8.1,
  )
  board(27.045, (x, y, t) => {
    if (Math.abs(x - 44.78) < 0.91 && y > 1.4 && y < 2.08) offer(3, y < 1.61 ? 10 : y < 1.83 ? 11 : 12, t)
  })
  if (d.x > 0) {
    const t = (50.12 - o.x) / d.x,
      y = o.y + t * d.y,
      z = o.z + t * d.z
    if (t > 0 && t < 3.45 && y > 1.281 && y < 1.815) {
      for (const base of [24.08, 26.53]) {
        const col = Math.round((z - base) / 0.544 + 1.5)
        if (col >= 0 && col < 4) offer(3, base < 25 ? 15 + col : col % 2 && z > base + (col - 1.5) * 0.544 ? 20 : 19, t)
      }
    }
  }
}
