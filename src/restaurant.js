import { addTables } from './place-settings.js'
import { makeBuffet } from './buffet.js'
import { makeDrinks } from './drinks.js'
import { makeIsland, mealAt } from './island-service.js'
import { lang } from './i18n.js'
import * as T from 'three'
import { canvas, texture, randomize } from './surfaces.js'
import { handheld } from './raster.js'

const { PI, sin, cos, abs, sqrt, max, min } = Math
const tau = PI * 2
const windowTables = [-8, 0, 8]
const sides = [-1, 1]
const seatOffset = 0.885

// Shared with the actors. The aisles at x=±4 go all the way out onto
// the deck. From each chair, stand up into the space beside the table.
export const diningSeats = windowTables.flatMap((x) =>
  sides.map((side) => {
    const chair = x + side * seatOffset,
      aisle = x > 0 ? 4 : -4
    const via = [
      [chair, -65.72],
      [aisle, -65.72],
      [aisle, -50.14],
    ]
    if (aisle > 0) via.push([-4, -50.14])
    return { x: chair, z: -68, yaw: (-side * PI) / 2, via }
  }),
)

// Original ink panoramas in the warm sepia palette of the pre-renovation
// dining room. One side depicts the harbour, the other the old settlement.
function panorama(port) {
  const c = canvas(2048, 384),
    rnd = randomize(port ? 2180 : 1868)
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const stroke = (x, y, u, v, w = 1, color = '#5f4230') => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  const oval = (x, y, rx, ry, color) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, tau)
    c.fill()
  }
  const poly = (points, color) => {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  const sky = c.createLinearGradient(0, 0, 0, 384)
  for (const [y, c] of [
    [0, '#dec59f'],
    [0.5, '#fff3cf'],
    [0.62, '#d2b18d'],
    [1, '#ffdfb2'],
  ])
    sky.addColorStop(y, c)
  rect(0, 0, 2048, 384, sky)
  for (let i = 0; i < 2048; i++) {
    const y = 174 + sin(i * 0.008) * 26 + sin(i * 0.019) * 18 + sin(i * 0.075) * 3 + rnd() * 6
    rect(i, y, 1, 218 - y, '#b49778')
  }
  for (let x = 0; x < 2048; x += 33 + rnd() * 41) {
    const y = 170 + rnd() * 33,
      w = 33 + rnd() * 42
    rect(x, y, w, 221 - y, '#f5d7ad')
    poly(
      [
        [x - 4, y],
        [x + w * 0.4, y - 18],
        [x + w + 4, y],
      ],
      '#94604a',
    )
    for (let i = 5; i < w; i += 12) rect(x + i, y + 4, 5, 10, '#b78265')
  }
  if (port) {
    rect(0, 218, 2048, 166, '#c6ab8d')
    for (let i = 0; i < 1500; i++)
      rect(rnd() * 2048, 218 + rnd() * 166, 40 * rnd(), rnd() * 2, i % 4 ? '#ddbe98' : '#ac9577')
    for (const [x, y, k] of [
      [-100, 245, 1.13],
      [422, 218, 0.71],
      [850, 273, 1.28],
      [1530, 242, 0.94],
    ]) {
      c.save()
      c.translate(x, y)
      c.scale(k, k)
      poly(
        [
          [0, -35],
          [432, -38],
          [403, 0],
          [29, 0],
        ],
        '#523f34',
      )
      stroke(11, -25, 423, -28, 4, '#ba7551')
      for (let i = 25; i < 406; i += 8) oval(i, -30, 1.65, 1.6, '#edd9a7')
      rect(50, -53, 307, 16, '#fae4bf')
      rect(92, -69, 216, 17, '#f7deb8')
      for (let i = 56; i < 355; i += 9) rect(i, -49, 5, 8, '#8b6346')
      for (let i = 98; i < 306; i += 9) rect(i, -67, 5, 10, '#74503b')
      for (const j of [156, 214]) {
        for (let i = 0; i < 80; i++) oval(j - i * 1.8, -129 - i * 0.52 + rnd() * 23, 15, 10, 'rgba(102,79,51,.055)')
        rect(j, -115, 24, 46, '#ac583c')
        rect(j, -115, 24, 13, '#604533')
      }
      for (const j of [70, 341]) {
        stroke(j, -52, j, -174, 3)
        stroke(j - 42, -135, j + 40, -135, 2)
        for (const x of [j - 61, j - 30, j + 48]) stroke(j, -164, x, -37)
        poly(
          [
            [j, -174],
            [j - 36, -170],
            [j, -158],
          ],
          '#aa533d',
        )
      }
      c.restore()
    }
    for (let x = 0; x < 2070; x += 90) {
      rect(x, 272, 7, 112, '#573a2b')
      for (const y of [277, 305, 335, 366]) stroke(x, y, x + 90, y, 5, '#775139')
    }
  } else {
    const town = (flip, end) => {
      c.save()
      if (flip) {
        c.translate(2048, 0)
        c.scale(-1, 1)
      }
      for (let x = end; x > -240; ) {
        const scale = (1040 - x) / 1040,
          h = scale * 290,
          base = 213 + scale * 95,
          w = h * (0.68 + rnd() * 0.45)
        const front = rnd() > 0.38 ? '#ebc397' : '#c79165'
        const y = base - h
        poly(
          [
            [x - w, y - h * 0.17],
            [x, y],
            [x, base],
            [x - w, base + h * 0.065],
          ],
          front,
        )
        for (const v of [0, 0.08, 0.44, 0.54, 0.85, 1])
          stroke(x - w, y + h * (v * 1.23 - 0.17), x, y + h * v, h * (v ? 0.014 : 0.08), '#735039')
        for (let j = 0; j < 5; j++) {
          const a = (j + 0.72) / 5.5
          for (const v of [0.16, 0.6]) {
            const u = x - w * a,
              b = y + h * (v + a * (v * 0.23 - 0.17))
            rect(u, b, w * 0.09, h * 0.19, '#6d4a35')
            stroke(u - 3, b + h * 0.2, u + w * 0.114, b + h * 0.2, 4 * scale, '#fff2ce')
          }
        }
        x -= w
      }
      c.restore()
    }
    town(false, 884)
    town(true, 944)
    for (let i = 0; i < 45; i++) stroke(rnd() * 2048, 315 + rnd() * 66, 1030, 232, 1, 'rgba(96,61,32,.22)')
    for (const side of sides)
      for (const k of [0.22, 0.4, 0.66, 1]) {
        const u = 975 + side * 680 * k,
          b = 232 + 130 * k
        stroke(u, b, u, b - 245 * k, 8 * k)
        for (const off of [-30, 30, 0]) {
          stroke(u, b - 192 * k, u + off * k, b - (off ? 222 : 250) * k, 5 * k)
          oval(u + off * k, b - (off ? 230 : 260) * k, 9 * k, 14 * k, '#684330')
          oval(u + off * k, b - (off ? 230 : 260) * k, 7 * k, 11 * k, '#fff2c3')
        }
      }
  }
  for (let i = 0; i < (port ? 7 : 35); i++) {
    const x = 87 + rnd() * 1900,
      y = port ? 383 : 238 + rnd() * 149,
      h = port ? 80 + rnd() * 68 : (y - 202) * 0.7
    const coat = ['#663e2c', '#915136', '#493633', '#c76d49', '#794b36'][i % 5]
    c.save()
    c.translate(x, y)
    c.scale(h, h)
    for (const j of sides) stroke(0, -0.39, j * 0.093, 0, 0.062, '#3e2c22')
    oval(0, -0.83, 0.087, 0.111, '#6b412e')
    oval(0, -0.936, 0.149, 0.025, coat)
    poly(
      [
        [-0.102, -0.742],
        [0.09, -0.742],
        [0.17, -0.18],
        [-0.17, -0.18],
      ],
      coat,
    )
    stroke(-0.06, -0.621, 0.148, -0.513, 0.038, '#dfb486')
    if (i % 4 === 1) {
      stroke(0.12, -0.5, 0.18, -1.23, 0.013)
      poly(
        [
          [-0.217, -1.04],
          [0.18, -1.23],
          [0.51, -1.11],
        ],
        '#a0432f',
      )
    }
    c.restore()
  }
  const paper = c.createLinearGradient(0, 0, 0, 384)
  paper.addColorStop(0, 'rgba(164,104,75,.25)')
  paper.addColorStop(0.77, 'rgba(254,227,183,.13)')
  paper.addColorStop(1, 'rgba(255,242,199,.69)')
  rect(0, 0, 2048, 384, paper)
  const img = c.getImageData(0, 0, c.canvas.width, c.canvas.height)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (rnd() + rnd() - 1) * 46
    img.data[i] += v
    img.data[i + 1] += v
    img.data[i + 2] += v
  }
  c.putImageData(img, 0, 0)
  return c
}

function flooring(rnd) {
  const c = canvas(2048, 1792),
    w = 34.8,
    d = 30
  c.scale(2048 / w, 1792 / d)
  c.translate(w / 2, 79)
  c.fillStyle = '#ad9275'
  c.fillRect(-17.4, -79, w, d)
  for (let j = 0; j < 36; j++)
    for (let i = -20; i < 20; i++) {
      const x = 0.91 * (i + (j % 2) * 0.5),
        z = -71 + j * 0.615
      c.fillStyle = 'hsl(36,45%,' + (77 + rnd() * 5) + '%)'
      c.fillRect(x + 0.003, z + 0.004, 0.9, 0.607)
      c.fillStyle = 'rgba(255,234,188,.21)'
      for (let k = 0; k < 8; k++) c.fillRect(x + 0.25 * rnd(), z + 0.61 * rnd(), 0.61, 0.03)
    }
  function pool(x, z, a, b, col = '58,31,22', alpha = 0.68) {
    c.save()
    c.translate(x, z)
    c.scale(a, b)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, 'rgba(' + col + ',' + alpha + ')')
    g.addColorStop(0.53, 'rgba(' + col + ',' + alpha * 0.51 + ')')
    g.addColorStop(1, 'rgba(' + col + ',0)')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  for (let j = 0; j < 56; j++)
    for (let i = -9; i < 9; i++) {
      const x = 2.34 * (i + (j % 4) * 0.25),
        z = -79 + j / 7
      c.fillStyle = 'hsl(27,31%,' + (46 + rnd() * 10) + '%)'
      c.fillRect(x, z, 2.33, 0.134)
      c.fillStyle = 'rgba(78,33,10,.18)'
      for (let k = 0; k < 9; k++) c.fillRect(x + 1.72 * rnd(), z + 0.129 * rnd(), rnd() * 0.56, 0.012)
    }
  for (const j of [-75, -72]) for (let x = -15; x <= 15; x += 3) pool(x, j, 2.44, 3.6, '255,187,81', 0.52)
  for (let j = -69; j < -49; j += 4) for (let x = -14; x < 15; x += 4) pool(x, j, 3.45, 3.32, '255,254,230', 0.43)
  for (const j of [-71, -64.6, -61.24, -49.35])
    for (const [off, t, ink] of [
      [0, 0.08, '#896447'],
      [0.1, 0.024, '#b68c5e'],
    ]) {
      c.fillStyle = ink
      c.fillRect(-16.37, j + off, 32.74, t)
    }
  for (const sign of sides) {
    for (const x of [16.23, 15.89, 15.85]) {
      c.fillStyle = '#876c50'
      c.fillRect(sign * x, -71, 0.045, 22)
    }
    for (let j = -69; j <= -49; j += 2) pool(sign * 16.29, j, 2.34, 3, '67,39,22', 0.25)
  }
  return { c, pool }
}

// Reflections of ceiling spots on polished stone. Evaluate the intersection
// of the reflected eye ray with the ceiling in hotel-local coordinates.
function marble(mat, day) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSun = day
    shader.vertexShader =
      'varying vec3 vView;varying vec2 vTile;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vTile=position.xz;vView=transpose(mat3(modelViewMatrix)) * -(modelViewMatrix * vec4(position,1.)).xyz;`,
      )
    shader.fragmentShader =
      'varying vec3 vView;varying vec2 vTile;uniform float uSun;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      vec2 q=vTile-vView.xz*7.86/max(.24,vView.y);
      vec2 d=abs(mod(q-vec2(-14.,-69.)+2.,4.)-2.);
      float r=clamp(length(vView)*.044,.235,.64);
      float glint=.14*exp(-dot(d,d)/(r*r))*smoothstep(-71.,-70.,q.y)*(1.-smoothstep(-50.,-49.,q.y));
      float deck=step(71.,-vTile.y);
      diffuseColor.rgb*=mix(.94+.059*uSun,.33+.74*uSun,deck);
      diffuseColor.rgb+=glint*(1.-deck)*vec3(1.,.89,.64);
      diffuseColor.rgb+=vec3(.046,.067,.089)*uSun*smoothstep(63.,71.,-vTile.y)*(1.-deck);
    `,
      )
  }
}

export function makeRestaurant() {
  const group = new T.Group(),
    blocks = [],
    seats = [],
    day = { value: 1 }
  const baseBins = new Map()
  let bins = baseBins
  group.name = '3F · Terrace & Dining ALL FLAGS'
  const rnd = randomize(2018),
    { c, pool } = flooring(rnd)
  const mat = (ctx, options = {}) => {
    const material = new T.MeshBasicMaterial({ vertexColors: true, map: ctx ? texture(ctx.canvas) : null, ...options })
    material.userData.luminous = true
    return material
  }
  const body = mat(),
    deck = mat(),
    pane = mat(null, { transparent: true, opacity: 0.09, depthWrite: false, side: T.DoubleSide })
  const plaster = 0xe9d4b4,
    gold = 0xcd9858,
    cream = 0xe8dcc5,
    oak = 0x835039,
    walnut = 0x53372c,
    coffee = 0x302329,
    brass = 0xffd993,
    metal = 0xa8a9a9
  const lamp = new T.Color(0xffe4ac).multiplyScalar(0.825)
  const cube = new T.BoxGeometry(),
    quad = new T.PlaneGeometry(),
    orb = new T.IcosahedronGeometry(1)
  const v = new T.Vector3(),
    n = v.clone(),
    col = new T.Color(),
    q = new T.Quaternion(),
    transform = new T.Matrix4(),
    scale = v.clone()
  const shades = new Map()
  function draw(g, x, y, z, w, h, d, tint, rot = 0, material = body, roll = 0, pitch = 0) {
    if (!bins.has(material)) bins.set(material, { xyz: [], rgb: [], uv: [], idx: [] })
    const batch = bins.get(material),
      offset = batch.xyz.length / 3
    if (rot.isQuaternion) q.copy(rot)
    else q.setFromEuler(new T.Euler(pitch, rot, roll, 'YXZ'))
    transform.compose(v.set(x, y, z), q, scale.set(w, h, d))
    if (!shades.has(tint)) shades.set(tint, new T.Color(tint))
    const albedo = shades.get(tint)
    const { normal, position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(transform)
      n.fromBufferAttribute(normal, i).divide(scale).normalize().applyQuaternion(q)
      let k = 0.73 + 0.253 * n.y + 0.185 * n.x + 0.127 * n.z
      if (n.y < -0.95 && v.y > 3) k = 0.91
      else if (!material.map && v.y >= 0 && bins === baseBins) k *= 0.59 + 0.41 * min(1, v.y * 1.53)
      if (tint === lamp || material.map) k = 1
      col.copy(albedo).multiplyScalar(k)
      batch.xyz.push(v.x, v.y, v.z)
      batch.rgb.push(col.r, col.g, col.b)
      if (material.map) batch.uv.push(uv.getX(i), uv.getY(i))
    }
    if (g.index) for (const i of g.index.array) batch.idx.push(offset + i)
    else for (let i = 0; i < position.count; i++) batch.idx.push(offset + i)
  }
  const block = (x, z, w, d) => blocks.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
  const box = (x, y, z, w, h, d, color, solid = false, rot = 0, material = body, roll = 0, pitch = 0) => {
    draw(cube, x, y, z, w, h, d, color, rot, material, roll, pitch)
    if (solid) block(x, z, w, d)
  }
  const panel = (material, x, y, z, w, h, rot = 0, pitch = 0) =>
    draw(quad, x, y, z, w, h, 1, 0xffffff, rot, material, 0, pitch)
  const tubes = new Map()
  const disc = (x, y, z, rx, h, rz, color, top = 1, N = 12, material = body, rot = 0) => {
    const key = N + '-' + top
    if (!tubes.has(key)) tubes.set(key, new T.CylinderGeometry(top, 1, 1, N))
    draw(tubes.get(key), x, y, z, rx, h, rz, color, rot, material)
  }
  const oval = (x, y, z, rx, ry, rz, color, rot = 0, angle = 0) =>
    draw(orb, x, y, z, rx, ry, rz, color, rot, body, angle)
  function legend(text, width = 1024, height = 128, bg = '#2a292a', fg = '#f5da99') {
    const a = canvas(width, height)
    a.fillStyle = bg
    a.fillRect(0, 0, width, height)
    a.strokeStyle = fg
    a.lineWidth = 2
    a.strokeRect(6, 6, width - 12, height - 12)
    a.fillStyle = fg
    a.font = 'bold ' + height * 0.6 + 'px Georgia,serif'
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillText(text, width * 0.5, height * 0.533, width * 0.92)
    return mat(a)
  }
  const tile = mat(c)
  marble(tile, day)
  // Preserve a continuous UV map but stop at the narrower hall walls.
  for (const [z, w, d] of [
    [-60, 32.75, 22],
    [-75, 34.8, 8],
  ]) {
    const surface = quad.clone()
    const uv = surface.attributes.uv
    for (let i = 0; i < 4; i++)
      uv.setXY(i, 0.5 + ((uv.getX(i) - 0.5) * w) / 34.8, (-z - 49 + (uv.getY(i) - 0.5) * d) / 30)
    draw(surface, 0, 0, z, w, d, 1, 0xffffff, 0, tile, 0, -PI / 2)
    box(0, -0.135, z, w, 0.225, d, plaster)
  }
  box(0, 7.922, -61.75, 32.75, 0.156, 25.5, plaster)
  box(0, 5.58, -49.19, 32.42, 4.58, 0.30, plaster)
  box(0, 3.35, -49.05, 32.48, 0.14, 0.45, 0xb88950)
  box(0, 3.451, -48.823, 4.251, 0.389, 0.16, 0x4e3528)
  box(0, 3.37, -49.37, 32.36, 0.079, 0.136, lamp)
  // Baked wall washes keep a row of recessed spots inexpensive. Warm
  // reflected light rolls off from the upper edge of the window beam.
  function wash(w, h, count, top) {
    const a = canvas(w, h)
    a.fillStyle = top ? '#c3a580' : '#c8b395'
    a.fillRect(0, 0, w, h)
    const grad = a.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, 'rgba(100,62,32,.33)')
    grad.addColorStop(0.45, 'rgba(255,246,181,.05)')
    grad.addColorStop(1, top ? 'rgba(255,236,178,.92)' : 'rgba(87,57,37,.46)')
    a.fillStyle = grad
    a.fillRect(0, 0, w, h)
    for (let j = 0; j < count; j++) {
      const x = ((j + 0.5) * w) / count
      a.save()
      a.translate(x, h * 0.238)
      a.scale((w / count) * 0.53, h * 0.86)
      const halo = a.createRadialGradient(0, 0, 0, 0.025, 0.33, 1)
      halo.addColorStop(0, 'rgba(255,247,211,.88)')
      halo.addColorStop(0.31, 'rgba(255,241,196,.44)')
      halo.addColorStop(1, 'rgba(255,223,147,0)')
      a.fillStyle = halo
      a.fillRect(-1, -1, 2, 2)
      a.restore()
    }
    return mat(a)
  }
  const gallery = wash(1024, 192, 6, false)
  panel(wash(1536, 80, 10, true), 0, 4.238, -70.752, 32.32, 1.527)
  // Grouped downlights and a continuous cove along the two mural friezes.
  for (let i = 0; i < 6; i++)
    for (let x = -14; x <= 14; x += 4) {
      const z = -69 + 4 * i
      box(x, 7.835, z, 0.69, 0.052, 0.214, 0x877763)
      for (const j of [-1, 0, 1]) disc(x + j * 0.209, 7.804, z, 0.073, 0.033, 0.073, lamp, 1, 10)
    }
  for (const s of sides) {
    const b = 16.285 * s
    box(b, 3.922, -60, 0.18, 7.844, 22, plaster, true)
    panel(gallery, 16.184 * s, 1.846, -60, 21.9, 3.546, (-s * PI) / 2)
    box(16.12 * s, 0.13, -60, 0.155, 0.258, 21.96, walnut)
    box(16 * s, 3.81, -60, 0.48, 0.31, 21.96, cream)
    box(15.94 * s, 3.59, -60, 0.36, 0.104, 21.96, 0xba8b54)
    box(16.04 * s, 4.01, -60, 0.27, 0.056, 21.76, lamp)
    panel(mat(panorama(s < 0)), 16.175 * s, 5.89, -60, 21.7, 3.81, (-s * PI) / 2)
    for (let j = 0; j < 6; j++) {
      const z = -51.15 - j * 3.46
      box(16.13 * s, 2.24, z, 0.14, 1.29, 2.23, walnut)
      box(16.05 * s, 2.24, z, 0.029, 1.19, 2.13, cream)
      box(16.017 * s, 2.24, z, 0.024, 0.85, 1.81, [0xa4412e, 0x146f72, 0xb47335][j % 3])
      for (let k = 0; k < 7; k++)
        box(
          (15.997 - 0.008 * k) * s,
          1.986 + rnd() * 0.515,
          z - 0.62 + rnd() * 1.24,
          0.01,
          0.06 + rnd() * 0.27,
          0.16 + rnd() * 0.32,
          [0xd7aa59, 0x603a43, 0xcc7858, 0x729388][k % 4],
        )
      disc(15.85 * s, 3.54, z, 0.056, 0.02, 0.056, lamp)
    }
    box(s * 16.8875, 7.922, -72.75, 1.025, 0.156, 3.5, plaster)
    // Wrap the cladding and slab ends at z=-71.055, stopping just behind
    // the corner pier at -71.135. A flush cap exposed both layers at night.
    box(s * 16.87, 3.93, -70.97, 1.08, 7.86, 0.26, plaster, true)
  }
  // Double-height harbour glazing. The two lower pairs of leaves slide
  // behind the adjacent lights, keeping both thresholds flush and open.
  box(0, 4.16, -70.89, 32.42, 1.7, 0.245, plaster)
  box(0, 3.38, -70.6, 32.48, 0.2, 0.55, cream)
  box(0, 3.543, -70.51, 32.55, 0.064, 0.15, lamp)
  box(0, 5.05, -70.9, 32.71, 0.12, 0.26, brass)
  const frame = 0x79665b
  for (const x of [-16.125, -10.5, 0, 10.5, 16.125]) {
    const w = x === 0 ? 0.115 : abs(x) > 12 ? 0.433 : 0.76
    box(x, 3.908, -70.89, w, 7.816, 0.49, plaster, true)
  }
  for (const [y, h] of [
    [6.445, 2.746],
    [1.61, 3.2],
  ]) {
    let lastJamb = -Infinity
    for (let i = 0; i < 16; i++) {
      const x = 2 * i - 15
      const door = abs(abs(x) - 4) < 1.2
      const width = door && y < 3.3 ? 0.91 : 2
      const xx = door && y < 3.3 ? x + (abs(x) < 4 ? -0.545 : 0.545) * Math.sign(x) : x
      box(xx, y, -70.975, width, h, 0.017, 0x7ad6ef, false, 0, pane)
      if (y < 3.3) block(xx, -70.975, width, 0.025)
      for (const j of sides) {
        const jamb = xx + j * width / 2
        if (jamb > lastJamb + 0.001) box(jamb, y, -70.975, 0.047, h, 0.105, frame)
        lastJamb = jamb
        box(xx, y + j * (h / 2 - 0.046), -70.975, width, 0.093, 0.116, frame)
      }
      if (door && y < 3.3) {
        box(xx, 1.09, -70.958, width, 0.032, 0.04, brass)
        for (const j of sides) box(xx + j * 0.297, 1.13, -70.866, 0.042, 0.55, 0.045, brass)
      }
    }
  }
  for (const s of sides) {
    box(4 * s, 3.08, -70.925, 2.23, 0.25, 0.16, walnut)
    panel(legend('T E R R A C E', 512, 72), 4 * s, 3.08, -70.84, 1.49, 0.2)
  }
  for (let x = -15; x <= 15; x += 3) {
    disc(x, 7.796, -73.82, 0.164, 0.07, 0.164, brass)
    disc(x, 7.75, -73.82, 0.129, 0.042, 0.129, lamp)
  }
  // Stainless steel sea-facing handrails with real corner returns.
  function rail(cx, cz, w, count, side) {
    block(cx, cz, side ? 0.12 : w, side ? w : 0.12)
    for (const y of [0.293, 0.56, 0.84, 1.12]) {
      const r = y > 1 ? 0.069 : 0.027
      box(cx, y, cz, side ? r : w, r, side ? w : r, 0xc8d1d3, false, 0, deck)
      if (y > 1) box(cx, y + 0.039, cz, side ? r : w, 0.009, side ? w : r, cream, false, 0, deck)
    }
    for (let j = side ? 1 : 0; j <= count; j++) {
      const q = w * (j / count - 0.5),
        x = cx + (side ? 0 : q),
        z = cz + (side ? q : 0)
      box(x, 0.56, z, 0.072, 1.12, 0.08, metal, false, 0, deck)
      disc(x, 0.049, z, 0.112, 0.095, 0.112, metal, 1, 10, deck)
      if (!side && j % 2 === 0) {
        box(x, 0.35, z + 0.064, 0.15, 0.255, 0.08, 0x54494b, false, 0, deck)
        box(x, 0.33, z + 0.109, 0.105, 0.145, 0.014, lamp)
        pool(x, z + 0.35, 1, 1.45, '255,188,85', 0.59)
      }
    }
  }
  rail(0, -78.91, 34.56, 18, false)
  for (const s of sides) rail(s * 17.28, -74.95, 7.92, 4, true)

  // Build each piece once in its local frame. All copies share the geometry
  // and each movable portion has its own instance, hidden while it is away.
  const copies = new Map()
  const hidden = new T.Matrix4().makeScale(0, 0, 0)
  function geometry(m, b) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(b.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(b.rgb, 3))
    if (m.map) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
    g.setIndex(b.idx)
    return g
  }
  function repeat(key, build, x, y, z, yaw) {
    if (!copies.has(key)) {
      const room = bins
      bins = new Map()
      build()
      const surfaces = Array.from(bins, ([m, b]) => ({ m, g: geometry(m, b) }))
      bins = room
      copies.set(key, { surfaces, matrices: [] })
    }
    const { surfaces, matrices } = copies.get(key)
    const idx = matrices.length
    const pose = new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
    matrices.push(pose)
    return {
      showAll(visible) {
        for (const { mesh } of surfaces) mesh.visible = visible
      },
      raise(amount) {
        for (const { mesh } of surfaces) mesh.position.y = amount
      },
      show(visible) {
        for (const { mesh } of surfaces) {
          mesh.setMatrixAt(idx, visible ? pose : hidden)
          mesh.instanceMatrix.needsUpdate = true
        }
      },
      serving() {
        const portion = new T.Group()
        for (const { m, g } of surfaces) portion.add(new T.Mesh(g, m))
        return portion
      },
    }
  }
  addTables({ draw, box, disc, mat, body, deck, block, pool, seats, diningSeats, windowTables, seatOffset, repeat })
  const herbs = [0x416536, 0x6d913d, 0xa8bc63, 0x376143, 0x355931]
  const blade = new T.OctahedronGeometry(),
    up = new T.Vector3(0, 1, 0)
  function leafStem(ax, ay, az, bx, by, bz, r, color) {
    v.set(bx - ax, by - ay, bz - az)
    const len = v.length()
    q.setFromUnitVectors(up, v.normalize())
    draw(blade, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r, len * 0.51, r * 0.7, color, q)
  }
  function plant(x, y, z, h, flowers = false) {
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4,
        t = j / 14,
        k = h * (0.17 + 0.28 * t)
      leafStem(
        x,
        y,
        z,
        x + cos(a) * k,
        y + h * (1.07 - 0.779 * t + 0.08 * rnd()),
        z - sin(a) * k,
        0.078 * h,
        herbs[j % 5],
      )
    }
    if (flowers)
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4,
          t = 0.65 + 0.37 * rnd(),
          u = x + h * cos(a) * 0.15,
          v = z + h * sin(a) * 0.17
        leafStem(x, y, z, u, y + h * t, v, 0.016, herbs[1])
        oval(u, y + h * t, v, 0.044, 0.129, 0.042, [0xfff3e1, 0xe7843c, 0xd86342][j % 3], -a, -0.38)
      }
  }
  for (const s of sides)
    for (const z of [-52.18, -65.36]) {
      const x = 13.72 * s
      pool(x, z, 1.41, 1.36)
      block(x, z, 1.2, 1.2)
      disc(x, 0.358, z, 0.462, 0.716, 0.462, cream, 1.36, 32)
      disc(x, 0.688, z, 0.65, 0.083, 0.65, gold, 1, 32)
      disc(x, 0.734, z, 0.617, 0.026, 0.617, walnut, 1, 32)
      for (let j = 0; j < 16; j++)
        disc(x, 0.79 + j * 0.119, z, 0.099, 0.142, 0.099, j % 3 ? 0x775135 : 0xa3774a, 1.23, 8)
      plant(x, 0.74, z, 0.49)
      for (let j = 0; j < 20; j++) {
        const angle = j * 2.4,
          dy = 0.88 - j * 0.071
        const at = (t) => [x + cos(angle) * 1.242 * t, 2.65 + dy * t + 0.465 * sin(t * PI), z - sin(angle) * 1.242 * t]
        let p = at(0)
        for (let k = 1; k <= 9; k++) {
          const b = at(k / 9)
          leafStem(...p, ...b, 0.022, herbs[j % 5])
          p = b
          for (const side of sides) {
            const a = angle + side * 0.927,
              len = 0.46 * sin(k * 0.311)
            leafStem(
              ...p,
              p[0] + cos(a) * len,
              p[1] + len * (0.394 - 0.12 * k),
              p[2] - sin(a) * len,
              0.064,
              herbs[(j + k) % 5],
            )
          }
        }
      }
    }

  // A fluted walnut and reeded-glass screen. The outer openings follow the
  // two 4 m aisle centrelines, keeping the through-route clear of furniture.

  function vestibule() {
    const cedar = 0x72452f,
      rib = 0x905836,
      trim = 0xbe955a,
      ink = 0x173e42
    const etched = mat(null, { transparent: true, opacity: 0.57, depthWrite: false, side: T.DoubleSide })
    etched.forceSinglePass = true
    function screen(a, b, s) {
      const x = (s * (a + b)) / 2,
        w = b - a,
        z = -49.1
      pool(x, z, w * 0.72, 0.75)
      box(x, 1.617, z, w, 3.234, 0.09, 0x97afa5, true, 0, etched)
      box(x, 0.38, z, w, 0.76, 0.22, cedar)
      box(x, 0.08, z, w, 0.16, 0.239, coffee)
      for (const y of [0.196, 0.699, 2.856, 3.123]) box(x, y, z, w, 0.03, 0.246, trim)
      const n = Math.ceil(w / 0.184)
      for (let j = 1; j < n; j++) {
        const xx = s * (a + (w * j) / n)
        box(xx, 1.939, z, 0.053, 2.42, 0.19, j % 4 ? rib : trim)
        if (j % 4 === 0) box(xx, 1.85, z, 0.1, 0.93, 0.203, cedar)
      }
      for (const p of [a, b]) {
        box(p * s, 1.646, z, 0.184, 3.292, 0.31, woodColor)
        for (const y of [0.152, 3.117]) box(p * s, y, z, 0.204, 0.094, 0.323, trim)
      }
      box(x, 3.201, z, w, 0.172, 0.282, cedar)
    }
    const woodColor = 0x492d27
    for (const s of sides) {
      screen(5.36, 16.12, s)
      screen(1.984, 2.858, s)
      const x = s * 2.423
      box(x, 1.733, -48.922, 0.633, 1.735, 0.14, trim)
      box(x, 1.733, -48.836, 0.581, 1.675, 0.043, ink)
      box(x, 1.755, -48.791, 0.118, 0.901, 0.063, trim)
      disc(x, 1.751, -48.736, 0.086, 0.824, 0.086, 0xe6cf9b, 1, 16)
      for (const y of [1.327, 2.171]) disc(x, y, -48.736, 0.091, 0.051, 0.091, trim, 1, 16)
      const u = s * 6.42
      box(u, 1.59, -48.966, 1.575, 1.676, 0.146, woodColor)
      box(u, 1.59, -48.877, 1.48, 1.581, 0.044, trim)
      const logo = canvas(768, 832)
      logo.fillStyle = '#17363b'
      logo.fillRect(0, 0, 768, 832)
      logo.strokeStyle = logo.fillStyle = '#e8c997'
      logo.lineWidth = 3
      logo.strokeRect(18, 18, 732, 796)
      logo.textAlign = 'center'
      function center(txt, font, y) {
        logo.font = font
        logo.fillText(txt, 384, y, 684)
      }
      // Nautical signal flags on a curved line.
      for (let j = -2; j <= 2; j++) {
        logo.save()
        logo.translate(384 + j * 104, 173 - 12 * j * j)
        logo.rotate(-j * 0.18)
        logo.fillStyle = ['#ae4d3c', '#e6c89f', '#b58e50', '#d6e4db', '#c37a53'][j + 2]
        logo.beginPath()
        logo.moveTo(-45, 0)
        logo.lineTo(45, 0)
        logo.lineTo(0, 99)
        logo.fill()
        logo.restore()
      }
      center('ALL FLAGS', 'bold 96px Georgia,serif', 412)
      center('T E R R A C E   &   D I N I N G', '34px Georgia,serif', 484)
      const buffetTitle = { cn: '海 景 自 助 餐 厅', en: 'OCEAN VIEW BUFFET', jp: '海の見えるビュッフェ' }
      center(buffetTitle[lang], 'bold 46px "Yu Gothic","Microsoft YaHei",sans-serif', 620)
      center('K O B E    •    3 F', '32px Georgia,serif', 741)
      panel(mat(logo), u, 1.59, -48.847, 1.423, 1.522)
      box(u, 0.248, -48.668, 1.834, 0.495, 0.548, woodColor, true)
      box(u, 0.472, -48.668, 1.858, 0.041, 0.563, trim)
      for (let i = -3; i <= 3; i++) plant(u + i * 0.243, 0.49, -48.659, 0.351 + (i % 2) * 0.092)
      pool(u, -48.657, 1.52, 0.852)
    }
    box(0, 3.026, -49.115, 4.11, 0.522, 0.329, woodColor)
    box(0, 2.781, -49.112, 4.134, 0.049, 0.341, trim)
    panel(legend('L O B B Y     /     ロ ビ ー', 1536, 144), 0, 3.033, -49.29, 3.793, 0.354, PI)
    panel(legend('ALL FLAGS', 1536, 160, '#17363b', '#efd5a3'), 0, 3.033, -48.938, 3.789, 0.386)
    panel(legend('T E R R A C E   &   D I N I N G', 1536, 136, '#1a393d', '#e8c897'), 0, 3.451, -48.731, 4.133, 0.338)
  }
  vestibule()
  const { platter, plates, crock, foods, restock } = makeBuffet({ draw, box, disc, oval, mat, body, panel, repeat })
  const island = makeIsland(), bar = makeDrinks()
  // Keep the windows, terrace and building silhouette in distant views.
  // A parent switch preserves the individual serving and restocking states.
  const details = handheld ? new T.Group() : group
  if (handheld) group.add(details)
  details.add(island.group, bar.group)
  blocks.push(...island.blocks)
  foods.push(...island.foods)
  pool(0, -55.75, 3.38, 2)
  // Smoke-glass cladding and frosted wall lamps on the paired buffet
  // columns. Reflected clerestory panes are baked into a shared atlas.
  const column = canvas(256, 768)
  const mirror = column.createLinearGradient(0, 0, 0, 768)
  for (const [t, hue] of [
    [0, '#cbbc9d'],
    [0.35, '#998a67'],
    [0.49, '#9c9c85'],
    [0.59, '#716e58'],
    [0.62, '#a99775'],
    [0.74, '#6d684e'],
    [0.765, '#d4bb84'],
    [0.8, '#7e835f'],
    [1, '#565337'],
  ])
    mirror.addColorStop(t, hue)
  column.fillStyle = mirror
  column.fillRect(0, 0, 256, 768)
  for (let j = 0; j < 4; j++) {
    column.fillStyle = 'rgba(59,81,71,.32)'
    column.fillRect(j * 64, 367 + j * 2, 59, 117)
    column.fillStyle = 'rgba(255,239,194,.35)'
    column.fillRect(j * 64 + 59, 367 + j * 2, 2, 117)
  }
  for (let j = 0; j < 15; j++) {
    const y = 96 + j * 144
    column.fillStyle = 'rgba(255,241,202,.62)'
    column.fillRect(71, y, 12, 4)
    column.fillRect(88, y, 12, 4)
    column.fillRect(105, y, 12, 4)
  }
  for (let j = 0; j < 147; j++) {
    const x = rnd() * 256,
      y = 631 + rnd() * 146,
      t = rnd() * 4
    column.fillStyle = ['#354529', '#53623f', '#626744', '#8e8c61'][j % 4]
    column.beginPath()
    column.ellipse(x, y, 5, 38, t, 0, tau)
    column.fill()
  }
  const shine = column.createLinearGradient(0, 0, 256, 0)
  for (const [t, alpha] of [
    [0, 0.04],
    [0.33, 0.18],
    [0.39, 0.07],
    [0.63, 0.23],
    [0.72, 0.06],
    [1, 0.01],
  ])
    shine.addColorStop(t, 'rgba(245,237,204,' + alpha + ')')
  column.fillStyle = shine
  column.fillRect(0, 0, 256, 768)
  const mirrorPane = mat(column)
  const sconce = canvas(128, 192)
  const glow = sconce.createRadialGradient(64, 96, 29, 64, 96, 110)
  glow.addColorStop(0, '#ffe4a3')
  glow.addColorStop(0.67, '#b8b284')
  glow.addColorStop(1, '#869178')
  sconce.fillStyle = glow
  sconce.fillRect(0, 0, 128, 192)
  const sconcePane = mat(sconce)
  for (const s of sides) {
    const x = 8 * s,
      z = -56.64
    pool(x, z, 3.3, 3.57)
    for (let j = -5; j <= 5; j++) block(x, z + j * 0.46, 4.73 * sqrt(1 - (j / 5.53) ** 2), 0.455)
    disc(x, 0.366, z, 2.23, 0.737, 2.36, oak, 1, 40)
    disc(x, 0.112, z, 2.251, 0.162, 2.375, walnut, 1, 40)
    disc(x, 0.764, z, 2.28, 0.092, 2.39, gold, 1, 40)
    disc(x, 0.84, z, 2.38, 0.116, 2.54, coffee, 1, 48)
    box(x, 4.29, z, 1.812, 7.1, 1.88, plaster)
    box(x, 1.35, z, 1.992, 0.933, 2.051, 0x708570)
    for (const y of [1.366, 1.798, 3.245, 3.525]) {
      box(x, y, z, y > 3 ? 2.106 : 2.02, 0.071, y > 3 ? 2.137 : 2.085, y > 3 ? cream : brass)
    }
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2,
        u = sin(a),
        v = cos(a)
      const front = (r, y, w, h, d, col) => box(x + u * r, y, z + v * r, w, h, d, col, false, a)
      front(0.948, 2.481, 1.351, 1.44, 0.083, 0x9eaa84)
      panel(sconcePane, x + u * 0.994, 2.489, z + v * 0.994, 1.349, 1.401, a)
      front(1.016, 2.154, 0.507, 0.788, 0.124, 0x675b34)
      front(1.11, 2.18, 0.409, 0.682, 0.152, lamp)
      front(1.078, 1.838, 0.478, 0.044, 0.27, brass)
      front(1.078, 2.548, 0.478, 0.044, 0.27, brass)
      front(0.963, 5.72, 1.773, 4.046, 0.067, 0x927958)
      front(1.002, 5.712, 1.688, 3.936, 0.028, 0xaaada2)
      panel(mirrorPane, x + u * 1.023, 5.712, z + v * 1.023, 1.674, 3.93, a)
    }
    for (let j = 0; j < 16; j++) {
      const a = (j * tau) / 16,
        X = x + 1.925 * sin(a),
        Z = z + 2.039 * cos(a)
      if (j % 2 === 0) platter(X, 0.901, Z, a, (j / 2 + (s > 0 ? 2 : 0)) % 6)
      else if (j % 4 === 1) crock(X, 0.901, Z, j)
      else for (const o of sides) plates(X + o * 0.15 * cos(a), 0.901, Z - o * 0.15 * sin(a), 4 + (j % 5))
    }
  }

  // Bread station and wall counters with chilled juices, coffee & porcelain.
  pool(8.77, -52.296, 1.974, 1.441)
  block(8.77, -52.296, 2.64, 1.48)
  disc(8.77, 0.413, -52.296, 1.283, 0.801, 0.758, walnut, 1, 32)
  disc(8.77, 0.854, -52.296, 1.423, 0.105, 0.849, coffee, 1, 32)
  for (let j = -1; j <= 1; j++)
    for (const side of sides)
      platter(8.77 + j * 0.666, 0.91, -52.296 + side * 0.299, side < 0 ? PI : 0, j === 0 ? 2 : side * j < 0 ? 6 : 7)
  for (const s of sides) {
    const x = 15.559 * s
    pool(x, -57.55, 1.64, 6.872)
    box(x, 0.452, -57.55, 1.226, 0.866, 10.293, oak, true)
    box(x, 0.943, -57.55, 1.275, 0.126, 10.368, coffee)
    box(x, 1.062, -57.55, 0.22, 0.17, 10.278, walnut)
    for (let j = 0; j < 13; j++) {
      const z = -62 + j * 0.746
      box(x - 0.625 * s, 0.473, z, 0.036, 0.703, 0.695, walnut)
      box(x - 0.655 * s, 0.681, z, 0.03, 0.023, 0.219, brass)
      const u = 15.289 * s
      if (s < 0 && j < 8) continue
      if (j % 4 === 0) plates(u, 1.011, z, 9)
      else if (j % 2 === 0) crock(u, 1.011, z, j + 1)
      else platter(u - s * 0.016, 1.011, z, (-s * PI) / 2, (j + s) % 8)
    }
  }

  for (const [m, b] of bins) group.add(new T.Mesh(geometry(m, b), m))
  for (const [key, { surfaces, matrices }] of copies) {
    for (const s of surfaces) {
      const mesh = (s.mesh = new T.InstancedMesh(s.g, s.m, matrices.length))
      matrices.forEach((pose, i) => mesh.setMatrixAt(i, pose))
      mesh.name = key
      details.add(mesh)
    }
  }
  bins.clear()
  copies.clear()
  function update(sun, dt = 0, hour = 12.76) {
    day.value = sun
    deck.color.setRGB(0.417 + 0.583 * sun, 0.406 + 0.566 * sun, 0.444 + 0.516 * sun)
    body.color.setRGB(0.824 + 0.136 * sun, 0.766 + 0.169 * sun, 0.712 + 0.192 * sun)
    pane.opacity = 0.029 + 0.032 * sun
    const service = mealAt(hour)
    restock(dt, service)
    island.update(dt, sun, service)
    bar.update(dt, sun)
  }
  return { group, details, blocks, seats, foods, drinks: bar.drinks, update }
}
