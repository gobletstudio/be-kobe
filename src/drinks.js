import * as T from 'three'
import { counterKit } from './sushi.js'
import { canvas, randomize, texture } from './surfaces.js'
import { lang, tr, translator } from './i18n.js'

const ja = translator('jp')
const panelFont = lang === 'cn' ? '"Microsoft YaHei", sans-serif' : '"Yu Gothic", Arial, sans-serif'
const { cos, sin, PI } = Math
const { lerp, smoothstep } = T.MathUtils
const tau = 2 * PI
const v = (x, y, z) => new T.Vector3(x, y, z)
const table = 1.006,
  tray = 0.055,
  spout = 0.247,
  x = -15.289
const iron = 0x2c3036,
  blue = 0x143340,
  black = 0x211f25,
  brass = 0xce994e,
  gold = 0xffcd80
const darkSteel = 0x70828b,
  silver = 0xb5c7cb,
  glint = 0xe7e9de,
  white = 0xfcf0d7
// Name, bilingual panel, body tint, liquid, crema/fruit, serving time.
const menu = [
  ['鲜橙汁', 'ORANGE', 0x9e4119, 0xff9b12, 0xffcb4d, 2.35],
  ['苹果汁', 'APPLE', 0x506736, 0xf2c054, 0xf7e297, 2.25],
  ['西柚汁', 'GRAPEFRUIT', 0xa2373a, 0xea5a55, 0xff9884, 2.5],
  ['葡萄汁', 'GRAPE', 0x583554, 0x75334c, 0xb45b72, 2.42],
  ['意式浓缩', 'ESPRESSO', 0x562d24, 0x4c2316, 0xb6652c, 2.32],
  ['美式咖啡', 'AMERICANO', 0x163b43, 0x562617, 0xce763d, 3.12],
  ['拿铁咖啡', 'CAFFÈ LATTE', 0x8d4935, 0xab622f, 0xffe5b7, 3.72],
  ['卡布奇诺', 'CAPPUCCINO', 0x433445, 0xb86435, 0xffeed5, 3.78],
]
function lathe(profile, n = 32) {
  return new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    n,
  )
}
function torus(b, x, y, z, r, d, c) {
  b.part(new T.TorusGeometry(r, d, 6, 32), x, y, z, 1, 1, 1, c, 0, PI / 2)
}
function ink(color) {
  return '#' + color.toString(16).padStart(6, '0')
}
function write(c, x, y, size, txt, tint, maxWidth, font = panelFont) {
  c.font = 'bold ' + size + 'px ' + font
  c.fillStyle = ink(tint)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillText(txt, x, y, maxWidth)
}
function badge(c, j) {
  c.save()
  c.translate(153, 129)
  c.strokeStyle = ink(gold)
  c.lineWidth = 5
  c.beginPath()
  c.arc(0, 0, 103, 0, tau)
  c.stroke()
  if (j >= 4) {
    c.fillStyle = ink(white)
    c.beginPath()
    c.moveTo(-58, -12)
    c.quadraticCurveTo(-53, 52, -12, 52)
    c.lineTo(12, 52)
    c.quadraticCurveTo(53, 52, 58, -12)
    c.fill()
    c.beginPath()
    c.arc(52, 5, 19, -PI * 0.66, PI * 0.63)
    c.stroke()
    c.fillRect(-68, 60, 136, 5)
    for (const side of [-1, 0, 1]) {
      c.beginPath()
      c.moveTo(side * 24, -24)
      c.bezierCurveTo(side * 24 - 21, -42, side * 24 + 21, -49, side * 24, -69)
      c.stroke()
    }
  } else if (j === 1) {
    c.fillStyle = ink(white)
    for (const side of [-1, 1]) {
      c.beginPath()
      c.ellipse(side * 23, 13, 44, 53, side * 0.29, 0, tau)
      c.fill()
    }
    c.beginPath()
    c.ellipse(21, -58, 24, 11, -0.47, 0, tau)
    c.fill()
    c.fillStyle = ink(gold)
    c.fillRect(-3, -61, 6, 32)
  } else if (j === 3) {
    c.fillStyle = ink(white)
    for (let k = 0; k < 3; k++)
      for (let u = 0; u < 3 - k; u++) {
        c.beginPath()
        c.arc((u - 1 + 0.5 * k) * 45, -21 + k * 39, 20, 0, tau)
        c.fill()
      }
    c.beginPath()
    c.ellipse(20, -61, 26, 10, -0.44, 0, tau)
    c.fill()
    c.fillStyle = ink(gold)
    c.fillRect(-3, -62, 6, 19)
  } else {
    c.fillStyle = ink(menu[j][3])
    c.beginPath()
    c.arc(0, 0, 73, 0, tau)
    c.fill()
    c.strokeStyle = ink(white)
    c.stroke()
    for (let k = 0; k < 9; k++) {
      c.rotate(tau / 9)
      c.beginPath()
      c.moveTo(0, 6)
      c.lineTo(0, 69)
      c.stroke()
    }
  }
  c.restore()
}
function display(machine, j) {
  const [name, en, tint] = menu[j]
  const c = canvas(1024, 384)
  c.fillStyle = ink(tint)
  c.fillRect(0, 0, 1024, 384)
  c.strokeStyle = ink(brass)
  c.lineWidth = 4
  c.strokeRect(10, 10, 1004, 364)
  badge(c, j)
  write(c, 620, 97, lang === 'cn' ? 106 : 88, tr(name), white, 680)
  if (lang === 'en') write(c, 620, 195, 51, ja(name), gold, 680)
  else write(c, 620, 195, 51, en.split('').join(' '), gold, 680, 'Georgia,serif')
  c.fillStyle = ink(blue)
  c.fillRect(28, 250, 968, 108)
  const d = new T.Mesh(new T.PlaneGeometry(0.384, 0.144), new T.MeshBasicMaterial({ map: texture(c.canvas) }))
  d.position.set(0, 0.472, 0.279)
  machine.add(d)
}
function modes() {
  return [
    ['取饮', 'PUSH', '押す', 0xffd895],
    ['接取中', 'POURING', '注いでいます', 0xa1dfed],
    ['请取杯', 'READY', 'お取りください', 0xa8e2af],
  ].map(([cn, en, jp, col]) => {
    const c = canvas(864, 90)
    c.fillStyle = ink(blue)
    c.fillRect(0, 0, 864, 90)
    write(c, 225, 46, 62, { cn, en, jp }[lang], col, 385)
    if (lang === 'en') write(c, 635, 46, 46, jp, col, 385)
    else write(c, 635, 46, 46, en.split('').join(' '), col, 385, 'Georgia,serif')
    const tex = texture(c.canvas)
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping
    return new T.MeshBasicMaterial({ map: tex })
  })
}

function cabinet(b, j) {
  const coffee = j >= 4
  const tint = menu[j][2]
  // Floating metal skin, walnut cheeks, drip grid and inset control window.
  b.round(0, 0.019, 0, 0.515, 0.038, 0.608, black)
  b.round(0, 0.031, 0, 0.512, 0.025, 0.601, silver)
  b.round(0, 0.248, -0.108, 0.486, 0.447, 0.344, coffee ? black : blue)
  b.round(0, 0.213, 0.061, 0.416, 0.322, 0.044, darkSteel)
  b.round(0, 0.216, 0.082, 0.384, 0.307, 0.008, iron)
  for (let i = -10; i <= 10; i++) b.box(i * 0.017, 0.184, 0.089, 0.004, 0.219, 0.005, 0x515963)
  for (const s of [-1, 1]) {
    b.round(0.223 * s, 0.23, 0.021, 0.05, 0.39, 0.203, coffee ? 0x754330 : 0xb6bfc0)
    b.box(s * 0.221, 0.226, 0.124, 0.009, 0.357, 0.007, brass)
    b.round(s * 0.213, 0.047, 0.192, 0.029, 0.02, 0.216, blue)
  }
  b.round(0, 0.041, 0.197, 0.416, 0.013, 0.197, black)
  for (let i = -8; i <= 8; i++) b.box(i * 0.022, 0.051, 0.198, 0.014, 0.008, 0.179, silver)
  b.round(0, 0.455, -0.006, 0.522, 0.239, 0.548, coffee ? 0x39383d : 0xe2d9c4)
  b.round(0, 0.567, -0.011, 0.527, 0.038, 0.554, darkSteel)
  b.box(0, 0.581, 0.268, 0.484, 0.006, 0.007, brass)
  b.box(0, 0.474, 0.266, 0.408, 0.163, 0.018, brass)
  b.box(0, 0.472, 0.276, 0.389, 0.148, 0.005, black)
  b.box(0, 0.381, 0.272, 0.351, 0.009, 0.009, 0x101721)
  // Textured round switches and two chrome collars over a single centered cup.
  for (const s of [-1, 1]) {
    const disc = (z, r, h, c) => b.rod(v(s * 0.214, 0.367, z), v(s * 0.214, 0.367, z + h), r, c)
    disc(0.249, 0.028, 0.021, black)
    disc(0.267, 0.025, 0.016, brass)
    disc(0.283, 0.019, 0.004, tint)
    b.box(0.214 * s, 0.373, 0.288, 0.003, 0.013, 0.002, white)
  }
  if (coffee) {
    b.round(0, 0.318, 0.172, 0.172, 0.062, 0.171, iron)
    b.drum(0, 0.288, 0.2, 0.064, 0.029, silver)
    b.drum(0, 0.276, 0.2, 0.058, 0.015, brass)
    b.drum(0, 0.265, 0.2, 0.049, 0.019, black)
    for (const s of [-1, 1]) b.drum(s * 0.014, 0.253, 0.2, 0.008, 0.012, glint)
    b.rod(v(-0.144, 0.352, 0.178), v(-0.144, 0.253, 0.178), 0.008, silver)
    b.rod(v(-0.144, 0.253, 0.178), v(-0.106, 0.179, 0.197), 0.008, silver)
    b.rod(v(-0.107, 0.181, 0.197), v(-0.098, 0.154, 0.2), 0.011, iron)
    b.drum(0.142, 0.319, 0.174, 0.022, 0.078, darkSteel)
    b.drum(0.142, 0.281, 0.174, 0.027, 0.016, black)
  } else {
    b.drum(0, 0.317, 0.199, 0.059, 0.046, blue)
    b.drum(0, 0.293, 0.199, 0.042, 0.045, brass, 0.91)
    b.drum(0, 0.272, 0.199, 0.024, 0.021, silver)
    b.drum(0, 0.255, 0.199, 0.015, 0.016, blue)
    b.drum(0, 0.254, 0.199, 0.0154, 0.003, glint)
  }
}

function reservoir(parent, b, j, glass) {
  const coffee = j >= 4
  const [, , , base, shine] = menu[j]
  const r = coffee ? 0.138 : 0.208,
    start = 0.599,
    h = coffee ? 0.16 : 0.274
  b.drum(0, 0.59, -0.022, r + 0.014, 0.03, blue)
  b.drum(0, start, -0.022, r + 0.016, 0.009, brass)
  const shell = new T.Mesh(new T.CylinderGeometry(r, r, h, 40, 1, true), glass)
  shell.position.set(0, start + h * 0.5, -0.022)
  parent.add(shell)
  for (const s of [-1, 1]) {
    b.rod(v(s * r, start, -0.022), v(s * r, start + h, -0.022), 0.0055, silver)
    const a = s * 0.84
    b.box(r * sin(a), start + h * 0.5, -0.022 + r * cos(a), 0.004, h * 0.87, 0.002, glint, a)
    b.box(r * sin(a) - 0.006 * s, start + h * 0.58, -0.022 + r * cos(a) + 0.006, 0.0014, h * 0.55, 0.001, glint, a)
  }
  if (coffee) {
    const rng = randomize(972 + j)
    b.drum(0, start + 0.04, -0.022, r - 0.008, 0.083, 0x4b2618)
    for (let k = 0; k < 83; k++) {
      const a = k * 2.4,
        d = 0.119 * Math.sqrt(k / 83),
        y = start + 0.081 + 0.029 * (1 - d / 0.119) + 0.012 * rng()
      b.ball(d * cos(a), y, d * sin(a) - 0.022, 0.021, 0.018, 0.036, k % 3 ? 0x613422 : 0x412117, a)
    }
  } else {
    const level = start + 0.194 + 0.016 * cos(j * 2)
    b.drum(0, (start + level) / 2, -0.022, r - 0.009, level - start, base, 1, r - 0.009, 40)
    torus(b, 0, level, -0.022, r - 0.012, 0.0034, shine)
    for (let k = 0; k < 4; k++) {
      const a = 1.5 * k + j * 0.41,
        x = 0.122 * cos(a),
        z = 0.122 * sin(a) - 0.022
      if (j === 3) {
        for (let q = -1; q <= 1; q++) {
          b.ball(x + q * 0.032, level + 0.002, z + 0.02 * q * q, 0.035, 0.028, 0.033, q ? 0x783551 : 0x5b2241)
          b.ball(x + q * 0.032, level + 0.014, z + 0.02 * q * q, 0.012, 0.006, 0.011, shine)
        }
        continue
      }
      if (j === 1) {
        b.ball(x, level + 0.002, z, 0.114, 0.011, 0.065, 0x94a43f, a)
        b.ball(x, level + 0.004, z, 0.109, 0.011, 0.061, 0xffdda1, a)
        b.grain(x, level + 0.01, z, 0.022, 0.003, 0.009, 0x8e5231, a)
        continue
      }
      b.drum(x, level + 0.003, z, 0.046, 0.009, shine)
      torus(b, x, level + 0.008, z, 0.039, 0.003, white)
      for (let h = 0; h < 7; h++)
        b.rod(
          v(x, level + 0.008, z),
          v(x + 0.039 * sin((h * tau) / 7), level + 0.008, z + 0.039 * cos((h * tau) / 7)),
          0.0015,
          white,
        )
    }
    for (let k = 0; k < 6; k++)
      b.box(0, start + 0.026 + k * 0.037, r - 0.021, 0.017 + (k % 2) * 0.019, 0.002, 0.002, white)
  }
  b.drum(0, start + h, -0.022, r + 0.014, 0.026, coffee ? black : blue)
  b.drum(0, start + h + 0.015, -0.022, r + 0.012, 0.009, brass)
  b.drum(0, start + h + 0.025, -0.022, r + 0.003, 0.018, blue, 0.91)
  b.drum(0, start + h + 0.049, -0.022, 0.041, 0.039, brass, 0.78)
}

function vessel(batch, j, glass) {
  const root = new T.Group()
  const coffee = j >= 4,
    short = j === 4
  const [name, , tint, liquid, crema] = menu[j]
  const h = short ? 0.075 : coffee ? 0.099 : 0.135
  const r = short ? 0.044 : coffee ? 0.06 : 0.046
  root.name = name
  const mug = batch()
  if (coffee) {
    const profile = [
      [0, 0],
      [0.62 * r, 0],
      [0.63 * r, h * 0.084],
      [0.84 * r, h * 0.18],
      [0.956 * r, h * 0.45],
      [r, h * 0.92],
      [r, h * 0.987],
      [r - 0.002, h],
      [r - 0.005, h - 0.001],
      [r - 0.007, h * 0.31],
      [0.7 * r, h * 0.16],
      [0, h * 0.16],
    ]
    mug.part(lathe(profile), 0, 0, 0, 1, 1, 1, tint)
    torus(mug, 0, h - 0.0006, 0, r - 0.0026, 0.0026, white)
    torus(mug, 0, h * 0.882, 0, r, 0.0009, brass)
    torus(mug, 0, h * 0.129, 0, r * 0.744, 0.0015, brass)
    for (let k = -6; k <= 6; k++) {
      const a = k * 0.225
      mug.grain(
        0.957 * r * sin(a),
        0.51 * h,
        0.962 * r * cos(a),
        0.008,
        0.018,
        0.004,
        k % 2 ? gold : white,
        a,
        0.08,
        0.21,
      )
    }
    const handle = [
      v(r * 0.9, h * 0.8, 0),
      v(r * 1.43, h * 0.82, 0),
      v(r * 1.56, h * 0.61, 0),
      v(r * 1.36, h * 0.33, 0),
      v(r * 0.82, h * 0.26, 0),
    ]
    mug.part(new T.TubeGeometry(new T.CatmullRomCurve3(handle), 22, r * 0.104, 8), 0, 0, 0, 1, 1, 1, tint)
  } else {
    const side = new T.Mesh(
      lathe([
        [0, 0],
        [0.035, 0],
        [0.038, 0.007],
        [r, h],
        [r - 0.003, h],
        [0.035, 0.011],
        [0, 0.011],
      ]),
      glass,
    )
    root.add(side)
    torus(mug, 0, h, 0, r - 0.001, 0.00125, glint)
    torus(mug, 0, 0.006, 0, 0.036, 0.002, silver)
    mug.drum(0, 0.003, 0, 0.035, 0.006, 0xa5bbb9)
    for (const s of [-1, 1]) {
      const a = s * 0.85
      mug.rod(v(0.038 * sin(a), 0.012, 0.038 * cos(a)), v(r * sin(a), h - 0.009, r * cos(a)), 0.00085, glint)
    }
  }
  mug.finish(root, coffee ? 'コーヒーカップ' : 'タンブラー')
  const fill = new T.Group()
  fill.name = '注ぐ'
  fill.position.y = coffee ? h * 0.158 : 0.01
  root.add(fill)
  const level = h - 0.012 - fill.position.y
  const top = r - (coffee ? 0.0068 : 0.0038)
  const drink = batch()
  // Taper the coffee near the foot and the juice near the heavy glass base.
  const bottom = coffee ? 0.766 * r : 0.034
  drink.drum(0, level * 0.5, 0, bottom, level, liquid, top / bottom, bottom, 36)
  drink.finish(fill, 'ドリンク')
  const surface = batch()
  if (coffee) {
    torus(surface, 0, 0, 0, top * 0.952, 0.0026, crema)
    if (j >= 6) {
      // Milk foam rosetta and a central stem drawn across the crema.
      surface.drum(0, 0.001, 0, top * 0.904, 0.002, j === 6 ? 0xd58b4e : 0xffdfad)
      for (let i = 0; i < 6; i++) {
        const z = -0.024 + i * 0.009,
          w = 0.014 + 0.021 * sin(i * 0.69)
        for (const s of [-1, 1])
          surface.ball(s * w * 0.39, 0.0026 + i * 0.00028, z, w, 0.002, 0.01, j === 6 ? crema : 0xa25d3b, -s * 0.33)
      }
      surface.rod(v(0, 0.0041, -0.032), v(0, 0.0041, 0.035), 0.0011, white, 1.8)
      if (j === 7)
        for (let i = 0; i < 28; i++) {
          const a = i * 2.4,
            d = 0.039 + 0.006 * cos(3.13 * i)
          surface.grain(d * sin(a), 0.0025, d * cos(a), 0.003, 0.0017, 0.003, 0x8b4e26)
        }
    } else {
      const rng = randomize(j * 31)
      for (let i = 0; i < 26; i++) {
        const a = i * 0.23,
          d = top * (0.85 - 0.13 * rng())
        surface.ball(d * cos(a), 0.001, d * sin(a), 0.002 + rng() * 0.004, 0.002, 0.003, crema)
      }
    }
  } else {
    torus(surface, 0, 0, 0, top * 0.973, 0.001, crema)
    for (let i = 0; i < 3; i++) {
      const a = 2.076 * i
      surface.round(0.021 * cos(a), 0.002, 0.021 * sin(a), 0.021, 0.013, 0.017, crema, a, 0.21, 0.28)
    }
  }
  const finish = surface.finish(root, coffee ? 'クレマ' : '氷')
  const endScale = bottom / top
  function setAmount(f) {
    fill.visible = finish.visible = f > 0
    const radius = lerp(endScale, 1, f)
    fill.scale.set(radius, Math.max(0.001, f), radius)
    finish.scale.set(radius, Math.max(0.001, smoothstep(f, 0.62, 0.994)), radius)
    finish.position.y = fill.position.y + level * f
    return finish.position.y
  }
  setAmount(0)
  return { root, setAmount }
}

export function makeDrinks() {
  const group = new T.Group()
  group.name = '港のドリンクバー'
  const { batch, mat } = counterKit()
  const screens = modes()
  const glass = new T.MeshBasicMaterial({
    color: 0xb9edf1,
    opacity: 0.18,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const steps = []
  const drinks = menu.map(([name, , , color, top, duration], j) => {
    const coffee = j >= 4
    const z = -62 + j * 0.746
    const machine = new T.Group()
    machine.name = name
    machine.position.set(x, table, z)
    machine.rotation.y = PI / 2
    group.add(machine)
    const b = batch()
    cabinet(b, j)
    reservoir(machine, b, j, glass)
    b.finish(machine, 'ドリンクサーバー')
    display(machine, j)
    const screen = new T.Mesh(new T.PlaneGeometry(0.324, 0.03375), screens[0])
    screen.position.set(0, 0.429, 0.28)
    machine.add(screen)
    const bar = new T.Mesh(new T.BoxGeometry(0.346, 0.006, 0.002), new T.MeshBasicMaterial({ color: gold }))
    bar.position.set(0, 0.381, 0.278)
    bar.visible = false
    machine.add(bar)
    const { root: cup, setAmount } = vessel(batch, j, glass)
    cup.position.set(0, tray, 0.2)
    machine.add(cup)
    const pour = batch()
    for (const s of coffee ? [-1, 1] : [0])
      pour.drum(s * 0.014, -0.5, 0, coffee ? 0.0028 : 0.0048, 1, color, coffee ? 1.3 : 1.14)
    const stream = pour.finish(machine, '抽出中')
    stream.position.set(0, spout, 0.2)
    stream.visible = false
    const drops = batch()
    for (let n = 0; n < 10; n++) {
      const a = 0.62832 * n
      drops.grain(0.012 * sin(a), 0.003 + 0.004 * cos(n), 0.011 * cos(a), 0.003, 0.007, 0.003, top)
    }
    const foam = drops.finish(machine, '泡')
    foam.position.z = 0.2
    foam.visible = false
    let elapsed = 0,
      state = 'idle'
    function setState(value) {
      state = value
      screen.material = screens[state === 'ready' ? 2 : state === 'filling' ? 1 : 0]
      bar.visible = state !== 'idle'
      stream.visible = foam.visible = false
      if (state === 'ready') {
        bar.scale.x = 1
        bar.position.x = 0
        bar.material.color.setHex(0x94d39e)
        setAmount(1)
      } else {
        bar.scale.x = 0.001
        bar.position.x = -0.173
        bar.material.color.setHex(0xffc451)
        elapsed = 0
        setAmount(0)
      }
    }
    steps.push((dt) => {
      if (state !== 'filling') return
      elapsed += dt
      if (elapsed >= duration) {
        setState('ready')
        return
      }
      const f = elapsed / duration
      const amount = T.MathUtils.clamp((elapsed - 0.19) / (duration - 0.39), 0, 1)
      const y = setAmount(amount)
      const h = spout - tray - y
      const open = smoothstep(elapsed, 0.044, 0.201)
      const close = smoothstep(elapsed, duration - 0.31, duration - 0.175)
      stream.visible = elapsed > 0.044 && close < 1
      stream.position.y = spout - h * close
      stream.scale.y = Math.max(0.001, h * (open - close))
      foam.visible = amount > 0 && amount < 1
      foam.rotation.y = elapsed * 12
      foam.position.y = tray + y
      foam.scale.y = 0.8 + 0.48 * sin(elapsed * 38)
      bar.scale.x = Math.max(0.001, f)
      bar.position.x = -0.173 * (1 - f)
    })
    return {
      x: x + 0.281,
      y: table + 0.472,
      z,
      name,
      action: '喝',
      utensil: 'cup',
      get state() {
        return state
      },
      start() {
        if (state !== 'idle') return false
        setState('filling')
        return true
      },
      available: () => state === 'ready',
      take() {
        if (state !== 'ready') return null
        const drink = cup.clone()
        drink.position.set(0, 0, 0)
        setState('idle')
        return drink
      },
    }
  })
  return {
    group,
    drinks,
    update(dt = 0, sun = 1) {
      if (!Number.isFinite(dt) || dt < 0) return
      mat.color.setRGB(0.985 + 0.015 * sun, 0.926 + 0.074 * sun, 0.82 + 0.18 * sun)
      for (const step of steps) step(dt)
    },
  }
}
