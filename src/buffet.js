import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvas } from './surfaces.js'
import { breakfast, dinner, makeRecipes } from './hotel-meals.js'
import { selection } from './hotel-selection.js'
import { lang, tr, translator } from './i18n.js'

const ja = translator('jp')
const lunch = [
  ['番茄鲜酪', 'CAPRESE'],
  ['炙烤牛排', 'GRILLED BEEF'],
  ['黄油可颂', 'CROISSANT'],
  ['抹茶慕斯', 'MATCHA MOUSSE', 'spoon'],
  ['香煎三文鱼', 'GRILLED SALMON'],
  ['焦糖布丁', 'CRÈME CARAMEL', 'spoon'],
  ['草莓挞', 'STRAWBERRY TART'],
  ['蓝莓丹麦酥', 'BLUEBERRY DANISH'],
]
const menus = {
  breakfast: [...breakfast, ...selection.breakfast],
  lunch: [...lunch, ...selection.lunch],
  dinner: [...dinner, ...selection.dinner],
}
// Two 8-tray islands, six pastries, then eight chilled trays by the walls.
const order = [
  0, 1, 4, 8, 9, 10, 11, 12,
  13, 14, 15, 16, 17, 18, 3, 5,
  6, 19, 2, 20, 7, 21,
  22, 23, 24, 25, 26, 27, 28, 29,
]
const { cos, sin, PI } = Math
const gold = 0xcda064,
  green = 0x4f8838,
  red = 0xc6322c,
  cream = 0xe0d3b5,
  metal = 0x978f7e
export function makeBuffet({ draw, box, disc, oval, mat, body, panel, repeat }) {
  const foods = [],
    trays = [],
    batches = { breakfast: [], lunch: [], dinner: [], closed: [] }
  let current,
    settling = 0
  const soft = (x, y, z, w, h, d, r, c, a = 0) => draw(new RoundedBoxGeometry(w, h, d, 1, r), x, y, z, 1, 1, 1, c, a)
  // One face per sign, repainted in place only at service changes.
  const labels = order.map(() => mat(canvas(480, 162)))
  function label(material, [name, en]) {
    const a = material.map.image.getContext('2d')
    a.setTransform(a.canvas.width / 768, 0, 0, a.canvas.height / 260, 0, 0)
    // Keep the two lines bilingual even when English is the primary language.
    const closed = name === '暂停供应'
    const title = closed ? { cn: name, en: 'Closed', jp: '提供休止中' }[lang] : tr(name)
    const subtitle = lang === 'en' ? (closed ? '提供休止中' : ja(name)) : en.split('').join(' ')
    a.fillStyle = '#eddeb9'
    a.fillRect(0, 0, 768, 260)
    a.strokeStyle = '#a47637'
    a.lineWidth = 5
    a.strokeRect(13, 13, 742, 234)
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillStyle = '#192e34'
    a.font = lang === 'cn' ? 'bold 99px "Microsoft YaHei", sans-serif' : 'bold 82px "Yu Gothic", Arial, sans-serif'
    a.fillText(title, 384, 99, 690)
    a.fillStyle = '#753a21'
    a.font = lang === 'en' ? 'bold 47px "Yu Gothic", sans-serif' : 'bold 47px Georgia, serif'
    a.fillText(subtitle, 384, 196, 672)
    material.map.needsUpdate = true
  }
  const sphere = new T.SphereGeometry(1, 10, 6)
  const drop = (x, y, z, a, b, c, tint, angle = 0, roll = 0) => draw(sphere, x, y, z, a, b, c, tint, angle, body, roll)
  function herb(x, y, z, angle = 0) {
    for (let i = 0; i < 3; i++) {
      const a = angle + (i * 2 * PI) / 3
      oval(x + 0.011 * cos(a), y, z - 0.011 * sin(a), 0.017, 0.004, 0.008, [green, 0x73a948, 0x4e692c][i], a, 0.26)
    }
  }
  function cook(kind) {
    switch (kind) {
      case 0:
        for (let j = 0; j < 3; j++) {
          const a = j * 0.81 - 0.8,
            x = 0.032 * sin(a),
            z = 0.026 * cos(a) - 0.02,
            y = 0.006 + j * 0.011
          disc(x, y, z, 0.031, 0.012, 0.031, red, 1, 20)
          disc(x, y + 0.006, z, 0.026, 0.002, 0.026, 0xe75534, 1, 18)
          for (let i = 0; i < 7; i++)
            oval(
              x + 0.021 * cos(i * 0.898),
              y + 0.008,
              z + 0.021 * sin(i * 0.898),
              0.004,
              0.002,
              0.002,
              0xe9b450,
              i * -0.898,
            )
          drop(x + 0.009, y + 0.013, z - 0.009, 0.027, 0.008, 0.026, cream)
          herb(x + 0.007, y + 0.024, z - 0.003, j)
        }
        break
      case 1:
        for (let i = -1; i <= 1; i++) {
          soft(i * 0.037, 0.016, 0, 0.035, 0.032, 0.088, 0.007, 0x854125, 0.08)
          soft(i * 0.037, 0.033, 0, 0.033, 0.004, 0.082, 0.002, 0xad5834, 0.08)
          soft(i * 0.037 + 0.003, 0.015, 0.044, 0.024, 0.015, 0.003, 0.001, 0xbe6d58, 0.08)
          for (let j = -2; j <= 2; j++)
            box(i * 0.037 + j * 0.001, 0.036, 0.015 * j, 0.029, 0.002, 0.003, 0x5d291c, false, 0.31)
        }
        soft(0.015, 0.0425, 0.007, 0.026, 0.012, 0.024, 0.003, 0xeac574, 0.26)
        herb(-0.016, 0.044, -0.015)
        break
      case 2:
        for (let i = -3; i <= 3; i++) {
          const a = Math.abs(i),
            h = 0.024 - a * 0.005
          drop(
            i * 0.014,
            h,
            0.003 * i * i - 0.014,
            0.016 - a * 0.0005,
            h,
            0.035 - a * 0.006,
            [0xe09033, 0xc77329, 0xe9983d, 0xb9682a][a],
            0.24 * i,
            i * -0.14,
          )
          oval(i * 0.014, h * 1.955, 0.003 * i * i - 0.014, 0.004, 0.001, 0.013 - a * 0.002, 0xf1b954, 0.24 * i)
        }
        break
      case 3:
        disc(0, 0.005, 0, 0.043, 0.01, 0.043, 0x8c5828, 1, 22)
        disc(0, 0.02, 0, 0.044, 0.021, 0.044, 0x7c9b49, 1, 22)
        disc(0, 0.035, 0, 0.0435, 0.01, 0.0435, cream, 1, 22)
        disc(0, 0.049, 0, 0.044, 0.019, 0.044, 0x9da855, 1, 22)
        disc(0, 0.059, 0, 0.043, 0.004, 0.043, 0x5d7730, 1, 22)
        drop(0, 0.064, 0, 0.021, 0.009, 0.02, cream)
        for (let j = -1; j <= 1; j++) drop(0.01 * j, 0.078, j * j * 0.013 - 0.008, 0.01, 0.008, 0.008, 0x762823)
        herb(0.016, 0.072, -0.005)
        break
      case 4:
        soft(0, 0.007, 0, 0.106, 0.014, 0.068, 0.006, 0x634e3a)
        soft(0, 0.024, 0, 0.108, 0.033, 0.069, 0.012, 0xd97645)
        for (let j = -3; j <= 3; j++) box(0.012 * j, 0.04, 0, 0.002, 0.002, 0.048, 0xf4b984, false, 0.217)
        for (let j = -1; j <= 1; j += 2) box(0.02 * j, 0.042, 0, 0.005, 0.002, 0.055, 0x944321, false, -0.34)
        disc(-0.021, 0.046, -0.008, 0.022, 0.005, 0.022, 0xdba42a, 1, 16)
        disc(-0.021, 0.049, -0.008, 0.018, 0.002, 0.018, 0xeac860, 1, 16)
        for (let j = 0; j < 4; j++) box(-0.021, 0.0501, -0.008, 0.032, 0.001, 0.0015, cream, false, j * 0.7854)
        herb(0.023, 0.048, 0.016)
        break
      case 5:
        disc(0, 0.023, 0, 0.044, 0.046, 0.044, 0xe5b656, 0.79, 24)
        disc(0, 0.048, 0, 0.036, 0.008, 0.036, 0x8b3923, 0.913, 24)
        drop(0, 0.054, 0, 0.021, 0.008, 0.022, cream)
        drop(0.009, 0.065, 0.008, 0.012, 0.011, 0.011, red)
        herb(-0.005, 0.066, -0.007)
        break
      default:
        disc(0, 0.011, 0, 0.04, 0.022, 0.04, 0xb16a2f, 1.195, 18)
        for (let j = 0; j < 16; j++)
          oval(0.043 * cos(j * 0.393), 0.019, 0.043 * sin(j * 0.393), 0.007, 0.009, 0.008, 0xd3933c)
        drop(0, 0.024, 0, 0.039, 0.011, 0.039, cream)
        for (let j = 0; j < 6; j++) {
          const a = (j * PI) / 3,
            x = 0.022 * cos(a),
            z = -0.022 * sin(a)
          if (kind === 6) {
            drop(x, 0.041, z, 0.017, 0.012, 0.011, red, a, 0.66)
            for (let i = -1; i <= 1; i++)
              oval(
                x + 0.004 * cos(a) + i * 0.005 * sin(a),
                0.053,
                z - 0.004 * sin(a) + i * 0.005 * cos(a),
                0.0015,
                0.001,
                0.001,
                0xffad62,
              )
          } else {
            drop(x, 0.041, z, 0.012, 0.011, 0.012, 0x413d63)
            disc(x, 0.051, z, 0.005, 0.002, 0.005, 0x201632, 1, 6)
          }
        }
        herb(0, 0.051, 0)
    }
  }
  function plates(x, y, z, n = 5, r = 0.128) {
    for (let j = 0; j < n; j++) {
      disc(x, y + 0.012 + j * 0.025, z, r * 0.76, 0.023, r * 0.76, j % 2 ? 0xabb9b7 : 0xccc6b5, 1.28, 24)
      disc(x, y + 0.02 + j * 0.025, z, r * 0.979, 0.003, r * 0.979, 0x446669, 1.01, 24)
    }
  }
  const recipes = { ...makeRecipes({ box, disc, oval, soft, drop, herb }), lunch: cook }
  function cover() {
    soft(0, 0.039, 0, 0.522, 0.078, 0.307, 0.037, 0x9b9f9c)
    soft(0, 0.005, 0, 0.531, 0.01, 0.316, 0.004, gold)
    for (const s of [-1, 1]) disc(s * 0.047, 0.094, 0, 0.008, 0.034, 0.008, gold)
    soft(0, 0.11, 0, 0.123, 0.017, 0.027, 0.008, 0x563e32)
  }
  function platter(x, y, z, yaw) {
    const kind = order[trays.length]
    // The sign sits in its own slot and tilts up to the eye. Raised portions
    // are inset on a stoneware tray, away from the lip and neighbours.
    const u = cos(yaw),
      v = sin(yaw)
    repeat(
      'jade tray',
      () => {
        soft(0, 0.018, 0, 0.564, 0.036, 0.348, 0.016, 0x3f5657)
        soft(0, 0.034, 0, 0.558, 0.008, 0.341, 0.003, gold)
        soft(0, 0.036, 0, 0.538, 0.012, 0.32, 0.005, 0x1c393d)
        box(0, 0.023, 0.248, 0.295, 0.042, 0.083, 0x513a32)
        box(0, 0.066, 0.254, 0.325, 0.118, 0.02, gold, false, 0, body, 0, -0.81)
      },
      x,
      y,
      z,
      yaw,
    )
    panel(labels[kind], x + 0.264 * v, y + 0.077, z + 0.264 * u, 0.31, 0.105, yaw, -0.81)
    // Pre-batch one mesh per recipe. Switch whole batches, leaving the
    // individual instance transforms for taking and replenishing portions.
    const stock = { closed: [] }
    for (const [service, menu] of Object.entries(menus)) {
      const recipe = kind < 8 ? () => recipes[service](kind)
        : () => recipes.extra(kind, service === 'breakfast' ? 0 : service === 'lunch' ? 1 : 2)
      const parts = (stock[service] = [])
      for (const b of [-0.073, 0.073])
        for (const a of [-0.186, -0.062, 0.062, 0.186]) {
          const angle = yaw + 0.065 * sin(parts.length * 1.98 + kind)
          parts.push(
            repeat(menu[kind][0], recipe, x + a * u + b * v, y + 0.042, z - a * v + b * u, angle),
          )
        }
      batches[service][kind] = parts[0]
    }
    batches.closed[0] = repeat('buffet cover', cover, x, y + 0.042, z, yaw)
    let portions = stock.lunch,
      count = portions.length,
      wait = 0
    const food = {
      x,
      y: y + 0.08,
      z,
      yaw,
      buffet: true,
      name: menus.lunch[kind][0],
      utensil: menus.lunch[kind][2] || 'fork',
      disabled: false,
      available: () => !food.disabled && count > 0,
      // Already seated when the clock jumps. Reuse the correct recipe
      // even before restock runs, without removing a portion from the tray.
      sample: (service) => stock[service][0].serving(),
      take() {
        if (!food.available()) return null
        const part = portions[--count]
        part.show(false)
        if (!count) wait = 11
        return part.serving()
      },
    }
    foods.push(food)
    trays.push((dt, changed, service) => {
      if (!changed) {
        if (!wait) return
        wait -= dt
        if (wait > 0) return
      }
      while (count < portions.length) portions[count++].show(true)
      wait = 0
      if (!changed) return
      portions = stock[service]
      count = portions.length
      food.disabled = service === 'closed'
      const item = menus[service]?.[kind]
      food.name = item?.[0] || '暂停供应'
      food.utensil = item?.[2] || 'fork'
    })
  }
  function restock(dt = 0, service = 'lunch') {
    const changed = service !== current
    if (changed) {
      for (const [name, parts] of Object.entries(batches)) parts.forEach((part) => part.showAll(name === service))
      labels.forEach((m, i) => label(m, menus[service]?.[i] || ['暂停供应', 'CLOSED']))
      settling = current ? 0.32 : 0
      current = service
    }
    for (const tray of trays) tray(dt, changed, service)
    if (settling > 0) {
      settling = Math.max(0, settling - dt)
      const height = 0.025 * (settling / 0.32) ** 2
      batches[current].forEach((part) => part.raise(height))
    }
  }
  function crock(x, y, z, i) {
    // Closed chafing dishes, offset from the adjacent trays.
    repeat(
      'chafing dish',
      () => {
        disc(0, 0.081, 0, 0.178, 0.162, 0.178, metal, 1.19, 24)
        disc(0, 0.171, 0, 0.218, 0.019, 0.218, 0xc4c1b5, 1, 24)
        disc(0, 0.186, 0, 0.211, 0.014, 0.211, 0x674c35, 1, 24)
        drop(0, 0.185, 0, 0.208, 0.105, 0.208, 0x9c9f9c)
        disc(0, 0.298, 0, 0.032, 0.03, 0.032, gold, 1.28, 12)
        disc(0, 0.316, 0, 0.046, 0.012, 0.046, 0x43322d, 1, 12)
        for (const s of [-1, 1]) soft(s * 0.236, 0.147, 0, 0.086, 0.033, 0.062, 0.013, 0x3d2721)
      },
      x,
      y,
      z,
      (i * PI) / 8,
    )
  }
  return { foods, plates, crock, platter, restock }
}
