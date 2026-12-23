import * as T from 'three'
import { addClosed } from './door-signs.js'
import { canvas, texture, randomize } from './surfaces.js'
import { counterKit } from './sushi.js'
import { lang } from './i18n.js'

// One continuous harbour print, cut at the joints between the eight sliding leaves.
function harbourPrint() {
  const c = canvas(2048, 864)
  const rng = randomize(470)
  const wash = c.createLinearGradient(0, 0, 0, 864)
  wash.addColorStop(0, '#deb981')
  wash.addColorStop(0.26, '#fff0cd')
  wash.addColorStop(0.68, '#f8ddb3')
  wash.addColorStop(1, '#d1a779')
  c.fillStyle = wash
  c.fillRect(0, 0, 2048, 864)
  const sunset = c.createLinearGradient(0, 333, 0, 505)
  sunset.addColorStop(0, '#ffe6a3')
  sunset.addColorStop(1, '#ef8a44')
  c.fillStyle = sunset
  c.beginPath()
  c.arc(1408, 418, 86, 0, 2 * Math.PI)
  c.fill()
  c.fillStyle = '#ffefcc'
  for (const [x, y, w] of [
    [1534, 348, 142],
    [1332, 391, 93],
    [1177, 396, 112],
    [1522, 429, 113],
  ]) {
    c.beginPath()
    c.ellipse(x, y, w, 5, 0, 0, 2 * Math.PI)
    c.fill()
  }
  for (const [i, ink] of ['#d8bc95', '#a6aba0', '#718f8d', '#365965'].entries()) {
    c.beginPath()
    c.moveTo(0, 864)
    for (let x = 0; x <= 2048; x += 4) {
      const coast = Math.abs(Math.sin((x - 1270 + i * 85) * 0.002))
      const rise = 1 + 0.26 * Math.sin(x / 82 + 5 * i) + 0.06 * Math.cos(x / 19 - i)
      c.lineTo(x, 541 + i * 49 - (163 - 24 * i) * rise * coast + rng() * 4)
    }
    c.lineTo(2048, 864)
    c.fillStyle = ink
    c.fill()
  }
  c.fillStyle = '#538087'
  c.fillRect(0, 596, 2048, 268)
  for (let i = 0; i < 670; i++) {
    const x = rng() * 2048
    c.fillStyle = Math.abs(x - 1408) < 85 * rng() ? '#f9be7c' : i % 2 ? '#d6e5ce66' : '#20495870'
    c.fillRect(x, 598 + rng() * 263, 6 + rng() * 48, 1 + rng() * 4)
  }
  for (const [x, y, k] of [
    [1186, 683, 1],
    [1653, 635, 0.58],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    c.fillStyle = '#fff0d2'
    c.fill(new Path2D('M-62 -23 L-2 -147 L-2 -23 Z M4 -23 L4 -108 L47 -23 Z'))
    c.fillStyle = '#203f50'
    c.fill(new Path2D('M-82 -17 L69 -17 L47 0 L-52 0 Z'))
    c.restore()
  }
  c.lineWidth = 4
  c.strokeStyle = '#4b5660'
  for (const [x, y] of [
    [1110, 298],
    [1174, 245],
    [1240, 275],
  ]) {
    c.beginPath()
    c.moveTo(x - 22, y - 11)
    c.quadraticCurveTo(x - 4, y - 10, x, y)
    c.quadraticCurveTo(x + 4, y - 10, x + 22, y - 11)
    c.stroke()
  }
  c.textAlign = 'center'
  c.font = 'bold 106px "Yu Mincho",SimSun,serif'
  c.fillStyle = '#203747'
  for (const [i, v] of [...'準備中'].entries()) c.fillText(v, 896, 241 + i * 119)
  c.fillStyle = '#ab3929'
  c.fillRect(870, 515, 52, 52)
  c.fillStyle = '#fff4cd'
  c.font = 'bold 40px SimSun,serif'
  c.fillText('港', 896, 556)
  for (let j = 0; j < 6200; j++) {
    c.fillStyle = j % 2 ? '#f5ddad25' : '#54291612'
    c.fillRect(rng() * 2048, rng() * 864, rng() * 9 + 1, 1)
  }
  return new T.MeshBasicMaterial({ map: texture(c.canvas) })
}

function timetable() {
  const c = canvas(1536, 256)
  c.fillStyle = '#1a3946'
  c.fillRect(0, 0, 1536, 256)
  c.strokeStyle = '#cda56e'
  c.lineWidth = 3
  c.strokeRect(14, 14, 1508, 228)
  c.textAlign = 'center'
  const captions = {
    cn: ['早餐   拉面 · 煎蛋', '午餐   手握寿司', '晚餐   神户牛排 · 大阪烧'],
    en: ['Breakfast · Ramen & Eggs', 'Lunch · Nigiri Sushi', 'Dinner · Kobe beef & Okonomiyaki'],
    jp: ['朝食　ラーメン・目玉焼き', '昼食　握り寿司', '夕食　神戸牛・お好み焼き'],
  }
  for (const [i, label] of captions[lang].entries()) {
    const x = 268 + 500 * i
    c.fillStyle = '#ecd0a1'
    if (i) c.fillRect(x - 250, 55, 2, 146)
    c.font = lang === 'cn' ? 'bold 48px "Microsoft YaHei",sans-serif' : 'bold 40px "Yu Gothic",Arial,sans-serif'
    c.fillText(label, x, 99, 456)
    c.fillStyle = '#fff2cf'
    c.font = 'bold 58px Georgia,serif'
    c.fillText(['06:30 – 10:30', '11:00 – 14:00', '17:00 – 21:00'][i], x, 188)
  }
  return c.canvas
}

export function makeScreens(parent, menus) {
  const { batch, mat } = counterKit()
  const shell = batch()
  const walnut = 0x613629,
    cedar = 0xad6840,
    pale = 0xf3d7a5,
    brass = 0xe5ad67
  // A back bar and fixed returns screen the staff work area from the side aisles.
  // The rear aisle still has its own staff entrance behind the chef.
  shell.box(0, 2.329, -1.275, 4.68, 0.382, 0.056, walnut)
  shell.box(0, 1.068, -1.272, 1.026, 2.136, 0.042, cedar)
  shell.box(-0.402, 1.036, -1.306, 0.039, 0.219, 0.028, brass)
  addClosed(parent, 0, 1.512, -1.298, Math.PI, 0.326)
  shell.box(0, 2.547, 0.07, 4.76, 0.058, 2.744, walnut)
  shell.box(0, 2.559, 1.388, 4.788, 0.14, 0.182, walnut)
  shell.box(0, 2.501, 1.482, 4.76, 0.012, 0.008, brass)
  shell.box(0, 0.918, 1.383, 4.788, 0.026, 0.15, cedar)
  shell.box(0, 0.909, 1.46, 4.767, 0.009, 0.006, brass)
  shell.box(0, 1.564, -1.244, 1.014, 1.042, 0.019, pale)
  for (let i = -5; i <= 5; i++) shell.box(i * 0.095, 1.564, -1.227, 0.021, 1.042, 0.021, cedar)
  for (const s of [-1, 1]) {
    shell.box(s * 1.426, 1.073, -1.275, 1.832, 2.146, 0.056, walnut)
    shell.box(s * 0.924, 1.719, -1.236, 0.731, 1.506, 0.028, pale)
    for (let i = 6; i <= 13; i++) shell.box(s * i * 0.095, 1.719, -1.211, 0.021, 1.506, 0.021, cedar)
    for (let i = 0; i < 18; i++) shell.box(s * (0.565 + i * 0.103), 1.503, -1.32, 0.063, 1.91, 0.034, cedar)
    for (const y of [1.08, 1.474, 1.868]) {
      shell.box(s * 1.582, y, -1.082, 0.51, 0.035, 0.332, cedar)
      for (const x of [1.46, 1.693])
        for (let j = 0; j < 4; j++)
          shell.drum(s * x, y + 0.046 + j * 0.037, -1.062, 0.096, 0.052, j % 2 ? pale : 0x3f6973, 1.065)
    }
    shell.box(s * 2.363, 1.713, 0.067, 0.043, 1.55, 2.732, pale)
    for (let j = 0; j < 16; j++) shell.box(s * 2.363, 1.713, -1.282 + j * 0.18, 0.065, 1.57, 0.024, cedar)
    for (const y of [0.95, 1.25, 2.19]) shell.box(s * 2.36, y, 0.068, 0.078, 0.03, 2.747, walnut)
    shell.box(s * 2.36, 2.496, 0.068, 0.078, 0.058, 2.747, walnut)
    // The fixed end panels form opaque pockets for the retracted doors.
    shell.box(s * 2.102, 1.71, 1.448, 0.546, 1.56, 0.014, walnut)
    for (let j = 0; j < 14; j++)
      shell.box(s * (1.852 + j * 0.039), 1.71, 1.463, 0.026, 1.56, 0.017, [cedar, 0x945136, 0xbc794c][j % 3])
    shell.box(s * 1.83, 1.71, 1.464, 0.014, 1.56, 0.023, brass)
  }
  shell.finish(parent, '港 · 厨房・引戸枠')
  const crest = canvas(1024, 128)
  crest.textAlign = 'center'
  crest.fillStyle = '#f6d298'
  crest.font = 'bold 80px Georgia,serif'
  crest.fillText('M I N A T O', 512, 92)
  const logo = new T.Mesh(
    new T.PlaneGeometry(0.934, 0.113),
    new T.MeshBasicMaterial({ map: texture(crest.canvas), transparent: true }),
  )
  logo.position.set(0, 2.564, 1.481)
  parent.add(logo)

  // Two printed strips on a single roller. The brass surround stays fixed
  // and each line of text moves through the aperture at its native size.
  const hours = timetable()
  const rollers = menus.map(({ material }) => {
    const map = material.map
    const strip = canvas(hours.width, hours.height * 2)
    strip.drawImage(map.image, 0, 0)
    strip.drawImage(hours, 0, hours.height)
    map.image = strip.canvas
    map.repeat.y = 0.5
    map.needsUpdate = true
    return map
  })
  const frame = batch()
  // Seat the paper inside the timber rebate. Its edges must stay buried
  // even when the stacked leaves are viewed from the side.
  frame.box(0, 0, 0, 0.448, 1.476, 0.009, pale)
  for (const s of [-1, 1]) {
    frame.box(s * 0.232, 0, 0, 0.026, 1.559, 0.019, cedar)
    frame.box(0, s * 0.756, 0, 0.438, 0.046, 0.019, walnut)
    frame.box(0, s * 0.592, 0, 0.438, 0.014, 0.019, cedar)
    for (const x of [-0.11, 0, 0.11]) frame.box(x, s * 0.666, 0, 0.01, 0.134, 0.019, cedar)
  }
  const lattice = frame.finish(null, '組子')
  const artwork = harbourPrint()
  const panels = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const panel = lattice.clone()
      const geometry = new T.PlaneGeometry(0.439, 1.469)
      const uv = geometry.attributes.uv
      const n = side > 0 ? 4 + i : 3 - i
      for (let k = 0; k < uv.count; k++) uv.setX(k, (n + uv.getX(k)) / 8)
      const face = new T.Mesh(geometry, artwork)
      face.position.z = 0.0075
      panel.add(face)
      panel.position.set(0, 1.71, 1.351 + i * 0.026)
      parent.add(panel)
      panels.push({ panel, side, i })
    }
  }
  // Each following leaf is picked up by the one ahead. The two banks
  // overlap at the jambs and never share a track with another moving leaf.
  return (open, sun) => {
    const k = T.MathUtils.clamp((open - 0.025) / 0.845, 0, 1)
    for (const { panel, side, i } of panels) {
      const x = 0.245 + i * 0.463
      panel.position.x = side * T.MathUtils.lerp(x, 2.092, T.MathUtils.smootherstep(k, i * 0.075, 1))
      panel.visible = k < 1
    }
    const offset = 0.5 * T.MathUtils.smootherstep(open, 0.045, 0.43)
    for (const map of rollers) map.offset.y = offset
    mat.color.setRGB(0.985 + 0.015 * sun, 0.926 + 0.074 * sun, 0.82 + 0.18 * sun)
  }
}
