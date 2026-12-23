import * as T from 'three'
import { addClosed } from './door-signs.js'
import { copyArea } from './raster.js'

const { PI, sin, cos, hypot } = Math
const ivory = 0xf9f7eb,
  pearl = 0xe5ebe9,
  steel = 0x93a1ab,
  graphite = 0x33404b
const red = 0xd32129,
  scarlet = 0xeb302d,
  lacquer = 0x941421
const arc = PI * 2

// One atlas for the enamel fascia, printed guides, reflections and lit windows.
// All the material changes at dusk are handled by the city's label lights.
function paintPanels(canvas) {
  const c = canvas(2048, 1024),
    glow = canvas(2048, 1024)
  // Emissive maps read RGB rather than opacity. Composite dim signs on black.
  glow.fillStyle = '#000'
  glow.fillRect(0, 0, 2048, 1024)
  function rect(color, x, y, w, h) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function text(s, x, y, size, max, color, weight = 'bold') {
    c.font = weight + ' ' + size + 'px Arial, "Yu Gothic","Microsoft YaHei", sans-serif'
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(s, x, y, max)
  }
  function fade(y, h, a, b) {
    const g = c.createLinearGradient(0, y, 0, y + h)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    return g
  }
  function emblem(x, y, h, col) {
    c.save()
    c.translate(x, y)
    c.scale(h / 190, h / 190)
    c.strokeStyle = col
    c.lineWidth = 4
    for (let i = -4; i <= 4; i++) {
      c.beginPath()
      c.moveTo(21 * i, 92)
      c.quadraticCurveTo(-10 * i, -26, 16 * i, -87)
      c.stroke()
    }
    rect(col, -68, -95, 136, 14)
    rect(col, -86, 89, 172, 6)
    c.restore()
  }
  rect('#101b27', 0, 0, 2048, 1024)
  rect(fade(0, 246, '#102537', '#23394b'), 0, 0, 2048, 246)
  emblem(145, 124, 181, '#ff5846')
  text('KOBE PORT TOWER', 1122, 129, 175, 1702, '#fff8e9')
  glow.globalAlpha = 0.89
  copyArea(glow, c.canvas, 2048, 1024, 0, 0, 2048, 246)
  glow.globalAlpha = 1

  for (let i = 0; i < 4; i++) {
    const x = i * 512
    rect(fade(256, 250, '#262936', i & 1 ? '#516673' : '#495773'), x, 256, 512, 250)
    for (let k = 0; k < 15; k++) {
      const y = 376 + Math.sin(k * 13.6 + i) * 23
      rect('#2a2c40', x + k * 35, y, 35, 506 - y)
      rect('#ffcd8c55', x + 5 + k * 35, y + 18, 12, 9)
    }
    rect('#68748b66', x, 430, 512, 76)
    rect('#171e2dcc', x, 443, 512, 7)
    for (let j = 0; j < 3; j++) {
      const p = x + j * 169 + 18
      rect('#ffe7b9aa', p, 306, 84, 5)
      rect('#e1ecff12', p + 36, 256, 61, 250)
      glow.fillStyle = fade(256, 250, '#221f24', j === i ? '#ffb775' : i & 1 ? '#9a6a4f' : '#3d3743')
      glow.fillRect(p - 16, 256, 169, 250)
      glow.fillStyle = '#ffe3ad'
      glow.fillRect(p, 306, 84, 5)
      glow.fillStyle = '#28202e'
      glow.fillRect(p + 20, 434, 100, 50)
    }
  }
  // Twin glazed doors with a central meeting stile and safety bands.
  rect(fade(512, 438, '#4c667b', '#243743'), 0, 512, 512, 438)
  for (let i = 0; i < 2; i++) {
    const x = i * 256
    rect('#1d2e37', x + 24, 564, 208, 318)
    rect(fade(568, 311, '#decfa566', '#54718455'), x + 32, 568, 192, 311)
    rect('#e5ad7f', x + 68, 578, 120, 6)
    rect('#2b3542', x + 51, 745, 152, 106)
    rect('#fcfcf044', x + 52, 512, 34, 438)
    rect('#f3f9ef88', x, 763, 256, 14)
    for (let k = 0; k < 8; k++) rect('#fff7db', x + 8 + 32 * k, 752, 16, 6)
    text(i ? 'ト タ ワ ー' : '神 戸 ポ ー', x + (i ? 107 : 149), 641, 30, 172, '#fffef3')
    text(i ? 'T O W E R' : 'K O B E  P O R T', x + (i ? 84 : 149), 682, 18, 173, '#fffef3')
  }
  glow.globalAlpha = 0.62
  copyArea(glow, c.canvas, 2048, 1024, 0, 512, 512, 438)
  glow.globalAlpha = 1

  rect('#f4eddf', 512, 512, 304, 438)
  emblem(664, 589, 99, '#cf2925')
  text('神戸ポートタワー', 664, 676, 36, 262, '#243747')
  text('KOBE PORT TOWER', 664, 713, 23, 255, '#243747')
  rect('#c84a34', 538, 742, 252, 4)
  text('展望フロア', 664, 794, 37, 250, '#243747')
  text('OBSERVATORY', 664, 835, 24, 254, '#243747')
  text('ENTRANCE', 664, 902, 30, 240, '#b83227')
  rect(fade(512, 438, '#1b2951', '#f7976d'), 832, 512, 304, 438)
  c.beginPath()
  c.arc(1055, 730, 42, 0, arc)
  c.fillStyle = '#ffe8aa'
  c.fill()
  for (let i = 0; i < 19; i++) {
    const y = 751 + sin(i * 17) * 22
    rect('#343956', 832 + i * 16, y, 16, 800 - y)
  }
  rect('#1e3b57', 832, 798, 304, 152)
  for (let i = 0; i < 66; i++)
    rect(i % 4 ? '#58758a' : '#e39366', 840 + ((131 * i) % 246), 800 + ((673 * i) % 130), 16 + (i % 33), 3)
  emblem(949, 698, 202, '#e63e22')
  text('神 戸 夜 景', 984, 558, 38, 248, '#ffeac2')
  text('KOBE AT NIGHT', 984, 903, 27, 270, '#ffecd0')
  glow.globalAlpha = 0.76
  copyArea(glow, c.canvas, 2048, 1024, 512, 512, 304, 438)
  glow.globalAlpha = 0.92
  copyArea(glow, c.canvas, 2048, 1024, 832, 512, 304, 438)
  glow.globalAlpha = 1
  rect('#deded7', 1152, 512, 496, 436)
  for (let i = 0; i < 20; i++) rect(fade(514 + i * 21, 21, '#5a656b', '#c2c5c7'), 1152, 514 + i * 21, 496, 20)
  return [c, glow]
}

// A flush circular apron replaces the raised, inaccessible slab. The brass
// rings already in the quay mesh sit outside the new paving at radius 11.8.
function apron(x, z, r0, count, group, canvas, map) {
  const a = canvas(1024, 1024)
  const r = 10.48,
    unit = 512 / r
  a.translate(512, 512)
  a.fillStyle = '#948f8a'
  a.fillRect(-512, -512, 1024, 1024)
  for (let j = -14; j <= 14; j++) {
    for (let i = -7; i <= 7; i++) {
      const shade = 195 + Math.round(5 * sin(i * 32 + j * 21))
      a.fillStyle = 'rgb(' + (shade + 9) + ',' + (shade + 6) + ',' + shade + ')'
      a.fillRect(76 * i + (j % 2) * 38 + 0.55, 38 * j + 0.55, 74.9, 36.9)
    }
  }
  function circle(cx, cy, r, color, w) {
    a.strokeStyle = color
    a.lineWidth = w
    a.beginPath()
    a.arc(cx, cy, r, 0, arc)
    a.stroke()
  }
  for (const t of [6.82, 7.54, 10.38]) circle(0, 0, unit * t, '#8b8174', t === 10.38 ? 8 : 2)
  const shade = a.createRadialGradient(0, 0, 4.76 * unit, 0, 0, 6.99 * unit)
  shade.addColorStop(0, '#211821d9')
  shade.addColorStop(0.44, '#2724312b')
  shade.addColorStop(1, '#24252e00')
  a.fillStyle = shade
  a.fillRect(-512, -512, 1024, 1024)
  for (let i = 0; i < 2 * count; i++) {
    const angle = (arc * (i + 0.5)) / (count * 2)
    const X = sin(angle) * unit * r0,
      Y = cos(angle) * unit * r0
    const contact = a.createRadialGradient(X, Y, 7, X, Y, 39)
    contact.addColorStop(0, '#3b2525cf')
    contact.addColorStop(1, '#3a2d2600')
    a.fillStyle = contact
    a.fillRect(X - 42, Y - 42, 84, 84)
  }
  const surface = new T.Mesh(new T.CircleGeometry(r, 128).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: map(a) }))
  surface.position.set(x, 0.016, z)
  surface.receiveShadow = true
  group.add(surface)
  // Raised ribs and two warning tiles lead from the plaza inlay to the door.
  const guide = canvas(128, 2048)
  guide.fillStyle = '#af8240'
  guide.fillRect(0, 0, 128, 2048)
  for (let j = 0; j < 26; j++) {
    const y = j * 79
    guide.fillStyle = '#efb64d'
    guide.fillRect(1, y + 1, 126, 77)
    for (let i = 0; i < 5; i++) {
      for (const dy of [2, 0]) {
        guide.fillStyle = dy ? '#a87834' : '#ffda7d'
        if (j < 2 || j > 23) {
          for (let k = 0; k < 4; k++) {
            guide.beginPath()
            guide.arc(16 + i * 24, y + 10 + k * 19 + dy, 6, 0, arc)
            guide.fill()
          }
        } else guide.fillRect(11 + i * 24, y + 5 + dy, 10, 68)
      }
    }
  }
  const mat = new T.MeshLambertMaterial({
    map: map(guide),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const strip = new T.Mesh(new T.PlaneGeometry(0.394, 9.39).rotateX(-PI / 2), mat)
  strip.rotation.y = PI / 2
  strip.position.set(x - 9.62, 0.021, z)
  strip.receiveShadow = true
  group.add(strip)
}

export function towerBase({
  x,
  z,
  r0,
  r1,
  top,
  turns,
  count,
  group,
  obstacles,
  box,
  cyl,
  bar,
  canvas,
  map,
  labels,
  lit,
  vermilion,
  lamp,
}) {
  const step = arc / count
  const yaw = (a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a)
  const at = (a, y, r, u = 0) => new T.Vector3(x + r * sin(a) + u * cos(a), y, z + r * cos(a) - u * sin(a))
  const part = (a, col, r, y, w, h, d, u = 0, mat) => {
    const p = at(a, y, r, u)
    box(col, p.x, p.y, p.z, w, h, d, yaw(a), mat)
  }
  const [image, night] = paintPanels(canvas)
  const pos = [],
    uv = [],
    index = []
  function panel(a, r, y, w, h, px, py, pw, ph) {
    const start = pos.length / 3
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const p = at(a, y + h * (j - 0.5), r, w * (i - 0.5))
      pos.push(p.x, p.y, p.z)
      uv.push((px + 2 + i * (pw - 4)) / 2048, 1 - (py + 2 + (1 - j) * (ph - 4)) / 1024)
    }
    index.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  // The upper storeys sit just inside the first crossing of the red ribs.
  // The seam strips and sills stand proud of the glazing, even at arm's length.
  apron(x, z, r0, count, group, canvas, map)
  cyl(ivory, x, 4.76, z, 4.84, 9.46)
  cyl(0x9da1a2, x, 0.083, z, 4.9, 0.134)
  for (const y of [3.08, 6.16, 9.29]) {
    cyl(steel, x, y - 0.145, z, 4.88, 0.066)
    cyl(y > 9 ? pearl : ivory, x, y, z, 5.01, 0.231)
    cyl(0xb1b2b2, x, y + 0.134, z, 4.93, 0.048)
  }
  cyl(steel, x, 9.54, z, 5.16, 0.16)
  cyl(pearl, x, 9.645, z, 5.2, 0.062)
  const window = (a, y, i) => {
    part(a, steel, 4.829, y, 1.874, 1.678, 0.103)
    panel(a, 4.886, y, 1.758, 1.54, (i % 4) * 512, 256, 512, 250)
    for (const u of [-0.895, -0.3, 0.3, 0.895]) part(a, pearl, 4.906, y, 0.052, 1.604, 0.076, u)
    for (const t of [-0.778, 0.295, 0.778]) part(a, pearl, 4.907, y + t, 1.865, 0.055, 0.072)
    part(a, ivory, 4.89, y - 0.865, 1.88, 0.134, 0.206)
  }
  for (let i = 0; i < count; i++) {
    const a = i * step
    part(a + step / 2, 0xcac9c4, 4.832, 4.7, 0.02, 9.2, 0.026)
    if (i % 4 !== 2) {
      window(a, 4.6, i)
      window(a, 7.68, i + 1)
    }
    if (i === 12 || i === 4) {
      part(a, graphite, 4.833, 1.248, 1.833, 2.43, 0.113)
      panel(a, 4.896, 1.248, 1.755, 2.38, 0, 512, 512, 438)
      for (const u of [-0.44, 0.44]) {
        const p = at(a, 1.294, 4.903, u)
        addClosed(group, p.x, p.y, p.z, a)
      }
      for (const u of [-0.89, 0, 0.89]) part(a, steel, 4.91, 1.244, 0.057, 2.39, 0.091, u)
      part(a, steel, 4.91, 2.468, 1.949, 0.14, 0.166)
      part(a, graphite, 5.018, 2.445, 0.255, 0.088, 0.075)
      part(a, steel, 4.946, 0.105, 1.86, 0.119, 0.09)
    } else if (i === 11 || i === 13 || i === 3 || i === 5 || i === 9) {
      part(a, graphite, 4.85, 1.43, 1.14, 1.611, 0.113)
      panel(a, 4.914, 1.43, 1.06, 1.53, i === 11 || i === 5 ? 512 : 832, 512, 304, 438)
      part(a, steel, 4.94, 2.257, 1.2, 0.076, 0.291)
      part(a, 0xffedc8, 5.019, 2.204, 1.088, 0.03, 0.092, 0, lamp)
    } else if (i === 0) {
      // Service leaf, louvred return air and a threshold on the dock side.
      part(a, steel, 4.84, 1.145, 1.35, 2.25, 0.101)
      part(a, 0xb4c0c2, 4.9, 1.12, 1.227, 2.2, 0.051)
      addClosed(group, x, 1.52, z + 4.933, 0, 0.42)
      panel(a, 4.93, 0.467, 1.057, 0.624, 1152, 512, 496, 436)
      part(a, graphite, 4.96, 1.06, 0.093, 0.193, 0.061, -0.498)
      part(a, steel, 5.009, 1.06, 0.226, 0.037, 0.055, -0.408)
    } else if (i % 2 === 0) {
      part(a, steel, 4.829, 1.814, 1.83, 0.736, 0.112)
      for (const u of [-0.28, 0.28]) part(a, 0x728897, 4.91, 1.814, 0.511, 0.67, 0.082, u)
      panel(a, 4.9, 1.814, 1.773, 0.663, 1152, 512, 496, 436)
      part(a, ivory, 4.9, 1.426, 1.884, 0.066, 0.17)
    }
  }

  // Cantilever beams span the bay above the entrance. They tie back into
  // the frame at the first red girder so no posts obstruct the tactile path.
  box(0x9ca3ab, x - 6.49, 2.83, z, 3.154, 0.318, 4.87)
  box(0x243344, x - 6.47, 2.663, z, 3.13, 0.034, 4.77)
  box(0x233143, x - 7.98, 2.94, z, 0.22, 0.59, 4.898)
  panel(-PI / 2, 8.095, 2.94, 4.87, 0.57, 0, 0, 2048, 246)
  box(pearl, x - 6.48, 3.235, z, 3.18, 0.085, 4.89)
  for (const s of [-1, 1]) {
    const Z = z + 2.37 * s
    box(red, x - 6.49, 2.976, Z, 3.13, 0.456, 0.16, null, vermilion)
    for (let k = 0; k < 4; k++) {
      box(0xffdcad, x - 7.71, 2.644, z + s * (0.419 + 0.524 * k), 0.118, 0.012, 0.118, null, lamp)
    }
  }

  // Red uprights run as two families of straight lines. Independent feet
  // leave a clear entrance bay, and ring radii follow the actual steel axes.
  const base = 0.05
  const rib = (i, s, y) => {
    const a = step * (i + 0.25 * s)
    return at(a, base, r0).lerp(at(a + step * turns * s, top, r1), (y - base) / (top - base))
  }
  // The first three ring-mounted spots wash the steel above each level.
  // Encode the falloff in the common UV space of the long cylinders.
  const wash = canvas(32, 1024)
  const grad = wash.createLinearGradient(0, 1024, 0, 0)
  grad.addColorStop(0, '#ff4336')
  for (const y of [3.27, 6.38, 9.73, 16.4, 26.35, 36.46, 48, 59.69]) {
    grad.addColorStop((y - 0.12) / top, '#ad1519')
    grad.addColorStop((y + 0.43) / top, '#ff5034')
  }
  grad.addColorStop(1, '#d92728')
  wash.fillStyle = grad
  wash.fillRect(0, 0, 32, 1024)
  const flood = new T.MeshLambertMaterial({ emissiveMap: map(wash), emissive: 0xc4a1a8 })
  labels.push(flood)
  for (let i = 0; i < count; i++)
    for (const s of [-1, 1]) {
      const a = (i + s * 0.25) * step
      const foot = at(a, base, r0)
      bar(s > 0 ? red : scarlet, foot, rib(i, s, top), 0.135, flood, 'flat')
      part(a, 0x7c4b47, r0, 0.045, 0.408, 0.059, 0.436)
      part(a, lacquer, r0, 0.096, 0.385, 0.052, 0.392)
      bar(red, rib(i, s, 0.113), rib(i, s, 0.28), 0.168, vermilion, 'flat')
      if (s > 0) {
        part(a, graphite, r0 + 0.302, 0.065, 0.279, 0.098, 0.155)
        part(a, 0xffcca1, r0 + 0.302, 0.124, 0.194, 0.029, 0.115, 0, lamp)
      }
      const footCentre = foot.clone().lerp(rib(i, s, 2.12), 0.5)
      const dx = 0.45 + Math.abs(foot.x - footCentre.x)
      const dz = 0.45 + Math.abs(foot.z - footCentre.z)
      obstacles.push([footCentre.x - dx, footCentre.x + dx, footCentre.z - dz, footCentre.z + dz])
    }
  // Keep the AABB-based walker and bicycle checks tight to the round skirt.
  for (let i = 0; i < 10; i++) {
    const dx = 5.34 * cos((PI * i) / 20),
      dz = 5.34 * sin((PI * (i + 1)) / 20)
    obstacles.push([x - dx, x + dx, z - dz, z + dz])
  }
  for (const y of [
    3.27, 6.38, 9.73, 12.86, 16.4, 20.35, 23.35, 26.35, 30.48, 33.69, 36.46, 39.05, 41.67, 44.56, 48, 52.61, 55.74,
    59.69, 62.34,
  ]) {
    const p = rib(0, 1, y)
    const radius = hypot(p.x - x, p.z - z)
    const segments = y < 15 ? 2 * count : count
    const d = arc / segments
    const height = y < 10 ? 0.207 : 0.127
    const waist = radius * cos(d / 2)
    const width = 2 * radius * sin(d / 2)
    const start = y > 15 ? (Math.round((Math.atan2(p.x - x, p.z - z) * 2) / step) * step) / 2 : 0
    for (let i = 0; i < segments; i++) {
      const a = start + (i + 0.5) * d
      part(a, red, waist, y, width + 0.015, height, 0.119, 0, vermilion)
      if (y < 10) {
        part(a, lacquer, waist, y - height / 2, width + 0.022, 0.035, 0.171)
        part(a, scarlet, waist, y + height / 2, width + 0.022, 0.042, 0.171, 0, vermilion)
        part(a, lacquer, waist + 0.088, y, 0.092, height, 0.071, -width / 2)
      }
    }
    if (y < 10)
      for (let i = 0; i < count; i++) {
        const a = (i + 0.5) * step
        if (y < 4 && (i === 11 || i === 12)) continue
        part(a, lacquer, radius + 0.176, y, 0.134, 0.158, 0.57)
        part(a, red, radius + 0.39, y + 0.113, 0.332, 0.182, 0.229, 0, vermilion)
        part(a, 0xffe6ba, radius + 0.414, y + 0.21, 0.248, 0.032, 0.145, 0, lamp)
        part(a, red, radius + 0.311, y - 0.094, 0.242, 0.105, 0.148, 0, vermilion)
      }
  }
  // Lift glazing, pale cross bracing and open walkways in the shaft.
  cyl(0x485974, x, 30, z, 1.48, 41.12)
  for (let i = 0; i < 12; i++) {
    const a = (arc * i) / 12
    part(a, pearl, 1.49, 30, 0.088, 41.11, 0.105)
    for (let j = 0; j < 12; j++) {
      const lo = 9.71 + j * 3.4,
        hi = lo + 3.4
      const t = a + arc / 12
      if (!(i % 2)) {
        bar(0xceb896, at(a, lo, 1.64), at(t, hi, 1.64), 0.044)
        bar(0xd7c49f, at(t, lo, 1.64), at(a, hi, 1.64), 0.044)
      }
    }
  }
  for (let j = 0; j < 12; j++) {
    const y = 9.71 + j * 3.4
    cyl(steel, x, y, z, 1.886, 0.117)
    cyl(0xe5cda6, x, y + 0.087, z, 1.875, 0.056, lit)
    cyl(steel, x, y + 1.64, z, 1.53, 0.075)
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ map: map(image), emissiveMap: map(night), emissive: 0xffffff })
  labels.push(mat)
  const panels = new T.Mesh(geo, mat)
  panels.name = 'Port Tower • glazed lobby, ticket guides and observation windows'
  panels.receiveShadow = true
  group.add(panels)
}
