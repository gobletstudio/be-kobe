import * as T from 'three'
import { canvas, texture, randomize } from './surfaces.js'
import { shopLetters } from './letters.js'
import { shops as counters } from './shops.js'
import { addClosed } from './door-signs.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A temporary street of wooden stalls on the promenade. Local u runs to
// the right as seen by a customer, v runs from the counter into the shop.
const shops = [
  ['りんご飴', '飴', 'ひとつ', '400', '#e42b45', '#740c30', '#ffd158'],
  ['焼きそば', '麺', '一皿', '600', '#ef5b18', '#691a16', '#ffe360'],
  ['金魚すくい', '涼', '一回', '300', '#2275a7', '#112e57', '#8ef0e7'],
  ['みたらし団子', '串', '二本', '400', '#32846f', '#103c36', '#ffcb81'],
  ['焼きとうもろこし', '炭', '一本', '500', '#d94025', '#7c1c20', '#ffeb61'],
  ['わたあめ', '夢', '一袋', '300', '#bd4586', '#5c286d', '#ffd896'],
  ['ヨーヨー釣り', '祭', '一回', '300', '#5944a2', '#25215e', '#ffbe64'],
]
const PI = Math.PI,
  tau = 2 * PI,
  { sin, cos } = Math

function printAtlas(lite) {
  const ratio = lite ? 0.5 : 1,
    c = canvas(2048 * ratio, 4096 * ratio)
  c.scale(ratio, ratio)
  function rect(x, y, w, h, fill) {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  function disc(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  function brush(str, x, y, size, max, fg, bg) {
    c.font = '900 ' + size + 'px "Yu Mincho","Yu Gothic","Microsoft Yahei",serif'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    if (bg) {
      c.strokeStyle = bg
      c.lineWidth = 12
      c.lineJoin = 'round'
      c.strokeText(str, x, y + 6, max)
    }
    c.fillStyle = fg
    c.fillText(str, x, y, max)
  }
  function waves(y) {
    c.lineWidth = 3
    c.strokeStyle = '#fff0c988'
    for (let j = 0; j < 4; j++)
      for (let x = -60 + (j % 2) * 40; x < 1630; x += 80)
        for (let r = 11; r <= 40; r += 9) {
          c.beginPath()
          c.arc(x, y + j * 23, r, PI + 0.2, tau - 0.2)
          c.stroke()
        }
  }
  function chrys(x, y, r, clr) {
    c.save()
    c.translate(x, y)
    c.fillStyle = clr
    for (let i = 0; i < 16; i++) {
      c.rotate(PI / 8)
      c.beginPath()
      c.ellipse(r * 0.63, 0, r * 0.36, r * 0.091, 0, 0, tau)
      c.fill()
    }
    disc(0, 0, r * 0.18, clr)
    c.restore()
  }
  shops.forEach(([name, sym, unit, price, red, brown, yellow], i) => {
    c.save()
    c.translate(0, i * 512)
    rect(0, 0, 2048, 512, brown)
    rect(0, 0, 1536, 250, red)
    const lower = ['#8d1227', '#272330', '#6dd8de', '#f4e6b9', '#952e14', '#ffc6d9', '#2c286a'][i]
    const paper = '#fff4dc',
      ink = i === 2 || i === 3 || i === 5 ? brown : paper
    rect(0, 255, 1536, 257, lower)
    if (i === 0 || i === 5) {
      for (let j = 0; j < 4; j++)
        for (let x = (j % 2) * 55; x < 1590; x += 110) {
          disc(x, 30 + j * 61, 18, '#ffffff2e')
          disc(x, 290 + j * 63, 14, '#ffffff3a')
        }
    } else if (i === 1) {
      for (let u = 0; u < 5; u++)
        for (let x = (u % 2) * 51; x < 1540; x += 102) {
          rect(x, u * 51, 51, 51, '#72141735')
          rect(x, 257 + u * 51, 51, 51, '#fff7ca0d')
        }
    } else if (i === 2 || i === 6) {
      waves(183)
      waves(415)
    } else if (i === 3) {
      for (let z = 1; z < 1535; z += 8) {
        rect(z, 1, 2, 248, '#e2fff410')
        rect(z, 259, 2, 249, '#80773114')
      }
    } else {
      for (let x = 5; x < 1535; x += 40) rect(x, 2, 4, 247, '#7b131527')
      for (let x = 0; x < 1520; x += 122) {
        rect(x, 269, 61, 20, '#fff4b886')
        rect(x + 61, 474, 61, 20, '#fff4b886')
      }
    }
    function badge(x, y, flip, scale) {
      c.save()
      c.translate(x, y)
      c.scale(flip * scale, scale)
      function oval(x, y, w, h, col, rot = 0) {
        c.fillStyle = col
        c.beginPath()
        c.ellipse(x, y, w, h, rot, 0, tau)
        c.fill()
      }
      if (i === 0) {
        rect(-6, 31, 12, 68, '#f4c872')
        disc(-15, -7, 64, paper)
        disc(16, -7, 64, paper)
        disc(-16, -7, 57, '#e93735')
        disc(18, -7, 57, '#e93735')
        oval(32, -66, 33, 14, '#81bb63', -0.28)
        oval(-47, -21, 10, 23, paper, 0.404)
      } else if (i === 1) {
        oval(0, 17, 107, 58, '#e53125')
        rect(-35, 63, 70, 20, paper)
        oval(0, 8, 106, 22, paper)
        oval(0, 6, 92, 15, '#dd9632')
        for (let x of [-48, 0, 48])
          for (let k = 0; k < 13; k++) disc(x + 8 * sin(k * 0.5), -20 - k * 5, 8 - k * 0.42, paper)
      } else if (i === 2) {
        for (const d of [-1, 1]) oval(-71, 28 * d, 51, 19, '#f74428', d * 0.641)
        oval(17, 0, 68, 48, paper)
        oval(39, 0, 43, 46, '#f74428')
        oval(11, -37, 32, 12, '#f74428', 0.242)
        disc(58, -7, 7, brown)
        disc(105, -25, 10, paper)
        disc(119, -50, 6, paper)
      } else if (i === 3) {
        c.rotate(-0.656)
        rect(-129, -6, 246, 12, '#bd7841')
        for (let k = 0; k < 3; k++) {
          disc(-49 + k * 67, 0, 36, '#c19359')
          disc(-49 + k * 67, 0, 32, ['#95c859', paper, '#f59ba7'][k])
        }
      } else if (i === 4) {
        c.rotate(-0.585)
        rect(-125, -8, 116, 16, paper)
        oval(0, 0, 103, 49, '#fdc434')
        for (let k = -3; k <= 3; k++) for (let n = -1; n <= 1; n++) disc(k * 24, n * 26, 11, '#ffee74')
        oval(-75, -36, 57, 12, '#93bc4a', 0.39)
        oval(-71, 32, 69, 16, '#7ab047', -0.46)
      } else if (i === 5) {
        rect(-7, 8, 14, 83, '#9a4578')
        for (let k = -1; k < 2; k++) {
          disc(k * 53, -23 + 23 * Math.abs(k), 47, paper)
          disc(k * 48, -24 + 22 * Math.abs(k), 38, ['#c79be7', '#acdfea', '#ffcd67'][k + 1])
        }
      } else {
        disc(0, 0, 75, paper)
        disc(0, 0, 68, flip < 0 ? '#e4516b' : '#00b8bd')
        for (let k = -3; k <= 3; k++) disc(k * 17, 15 * sin(k * 0.84), 8, '#ffe171')
        oval(-36, -34, 10, 20, paper, 0.72)
      }
      c.restore()
    }
    for (const s of [-1, 1]) {
      const x = 768 + 622 * s
      if (i === 1 || i === 3 || i === 6) {
        disc(x, 121, 82, yellow)
        disc(x, 121, 74, brown)
        brush(sym, x, 126, 113, 122, paper)
      } else badge(x, 119, -s, 0.95)
      badge(768 + 564 * s, 380, -s, 1.11)
      if (i !== 2 && i !== 4)
        for (const side of [-1, 1])
          chrys(768 + 378 * s, 376 + side * 47, side === 1 ? 23 : 31, i === 3 ? '#8aab4f' : yellow)
    }
    for (let u of [0, 264]) {
      rect(0, u + 7, 1536, 6, yellow)
      rect(0, u + 228, 1536, 6, yellow)
    }
    const titles = ['パリッと甘い', '鉄板焼き', '神戸の縁日', 'みたらし一番', '香ばし醤油', 'ふわふわ', '夏まつり']
    brush(titles[i], 769, 379, 94, 654, ink)
    rect(1548, 7, 492, 498, '#fff4d2')
    rect(1564, 25, 460, 106, red)
    brush(name, 1795, 82, 64, 438, 'white')
    brush(unit, 1795, 217, 79, 340, brown)
    brush(price + ' 円', 1795, 343, 105, 437, '#b5211b')
    brush('●　屋 台 村　●', 1795, 455, 41, 415, brown)
    c.restore()
  })
  c.save()
  c.translate(0, 3584)
  rect(0, 0, 2048, 512, '#862522')
  rect(0, 22, 2048, 8, '#ffd15a')
  rect(0, 482, 2048, 8, '#ffd15a')
  rect(0, 44, 2048, 421, '#bd2420')
  chrys(204, 256, 149, '#fff2c3')
  chrys(1844, 256, 149, '#fff2c3')
  c.restore()
  return texture(c.canvas)
}

function paperLamps() {
  const c = canvas(512, 512)
  for (let i = 0; i < 2; i++) {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, i ? '#ff9639' : '#8f110b')
    g.addColorStop(0.21, i ? '#fff188' : '#ff3710')
    g.addColorStop(0.48, i ? '#fffde3' : '#ff9a31')
    g.addColorStop(0.71, i ? '#fffbd1' : '#ff6525')
    g.addColorStop(1, i ? '#f59433' : '#b9140d')
    c.fillStyle = g
    c.fillRect(256 * i, 0, 256, 512)
    for (let y = 22; y < 512; y += 24) {
      c.fillStyle = '#66140438'
      c.fillRect(i * 256, y, 256, 4)
      c.fillStyle = '#fffdcf33'
      c.fillRect(i * 256, y + 4, 256, 2)
    }
    c.fillStyle = i ? '#c52a21' : '#39151b'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 158px "Yu Mincho","Microsoft YaHei",serif'
    c.fillText(i ? '港' : '祭', 256 * i + 128, 266, 54)
  }
  return texture(c.canvas)
}

export function makeYatai(lite = false) {
  const group = new T.Group(),
    obstacles = [],
    rand = randomize(81473)
  group.name = '神戸港 • 屋台村'
  const open = new T.Group()
  group.add(open)
  const permanent = new Map(),
    display = new Map(),
    screens = new Map(),
    doors = new Map()
  let batches = permanent,
    shopId = 11
  const steel = 0xa39887,
    wheat = 0xe1b478
  const shadow = new T.MeshLambertMaterial(),
    power = { value: new Float32Array(12) },
    sun = { value: 1 }
  shadow.customProgramCacheKey = () => 'yatai-night'
  // Keep geometry batched. Every stall, including the public lantern arcade
  // (index 11), has a separate light circuit.
  function circuit(s) {
    s.uniforms.stallPower = power
    s.uniforms.dayLight = sun
    s.vertexShader =
      'attribute float circuitId; uniform float stallPower[12]; varying float stallWarmth;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    stallWarmth=stallPower[int(circuitId)];`,
      )
    s.fragmentShader = 'uniform float dayLight; varying float stallWarmth;\n' + s.fragmentShader
  }
  function dimmer(mat, off, on) {
    mat.customProgramCacheKey = () => 'stall-' + off + '-' + on
    mat.onBeforeCompile = (s) => {
      circuit(s)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight*=mix(' + off + ',' + on + ',stallWarmth);\n#include <opaque_fragment>',
      )
    }
  }
  shadow.onBeforeCompile = (s) => {
    circuit(s)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float fill=.385+.61*max(0.,dot((viewMatrix*vec4(normalize(vec3(-.38,.72,-.47)),0.)).xyz,normal));
    outgoingLight+=diffuseColor.rgb*vec3(1.06,.80,.53)*fill*stallWarmth;
    #include <opaque_fragment>
 `,
    )
  }
  const light = new T.MeshBasicMaterial(),
    poster = [],
    uv = [],
    indices = [],
    circuits = [],
    flares = [],
    smoke = []
  const cube = new T.BoxGeometry(),
    rod = new T.CylinderGeometry(0.5, 0.5, 1, 10)
  const ball = new T.SphereGeometry(0.5, lite ? 8 : 10, lite ? 5 : 7),
    dot = new T.IcosahedronGeometry(0.5, 0)
  const hoop = new T.TorusGeometry(0.44, 0.055, 5, 18)
  const taper = new T.CylinderGeometry(0.5, 0.37, 1, 12)
  const type = []
  function relief(
    text,
    x,
    y,
    z,
    angle = PI,
    w = Math.min(2.52, text.length * 0.535),
    h = Math.min(0.4, 2.36 / text.length),
  ) {
    // The warm enamel faces and lacquer sides share a single vertex-colour batch.
    const gl = shopLetters(text, w, h, 0.043)
    const geometry = gl.geometry
    const colors = new Float32Array(geometry.attributes.position.count * 3)
    const normal = geometry.attributes.normal
    for (let k = 0; k < normal.count; k++) {
      const amount = Math.max(0, normal.getZ(k))
      const shade = 0.165 + 0.105 * (1 - normal.getY(k))
      colors[k * 3] = shade + amount * 0.74
      colors[k * 3 + 1] = shade * 0.285 + amount * 0.77
      colors[k * 3 + 2] = shade * 0.094 + amount * 0.47
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    geometry.setAttribute('circuitId', new T.BufferAttribute(new Float32Array(normal.count).fill(shopId), 1))
    geometry.rotateY(angle)
    geometry.translate(x, y, z)
    geometry.deleteAttribute('uv')
    type.push(geometry)
    gl.material.forEach((m) => m.dispose())
  }
  const lampMat = new T.MeshBasicMaterial({ map: paperLamps() })
  const lanterns = [0, 1].map((i) => {
    const ring = [0.313, 0.417, 0.48, 0.5, 0.5, 0.48, 0.417, 0.313].map((r, j) => new T.Vector2(r, j / 7 - 0.5))
    const mesh = new T.LatheGeometry(ring, lite ? 10 : 16)
    const attr = mesh.attributes.uv
    for (let j = 0; j < attr.count; j++) {
      let u = attr.getX(j)
      attr.setX(j, 0.003 + u * 0.494 + i * 0.5)
    }
    return mesh
  })
  const bone = 0xfff0ca,
    iron = 0x231a26,
    oak = 0x7c3d24,
    pine = 0xd4924d,
    lacquer = 0xcd211e,
    amber = 0xffbb32
  const tmp = new T.Object3D(),
    axis = new T.Vector3(0, 1, 0)
  let X = 0,
    Z = 0
  function push(g, col, m = shadow) {
    if (!batches.has(g)) batches.set(g, new Map())
    const bin = batches.get(g)
    if (!bin.has(m)) bin.set(m, [])
    tmp.updateMatrix()
    bin.get(m).push([tmp.matrix.clone(), new T.Color(col), shopId])
  }
  function shape(g, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, m = shadow) {
    tmp.position.set(X - x, y, Z + z)
    tmp.scale.set(w, h, d)
    tmp.rotation.set(rx, ry, rz)
    push(g, col, m)
  }
  function box(...a) {
    shape(cube, ...a)
  }
  function cyl(col, x, y, z, w, h, ...a) {
    shape(rod, col, x, y, z, w, h, w, ...a)
  }
  function orb(col, x, y, z, d, h = d, l = d, ...a) {
    shape(ball, col, x, y, z, d, h, l, ...a)
  }
  function line(col, x, y, z, u, v, w, r, m = shadow) {
    tmp.position.set(X - (x + u) / 2, (y + v) / 2, Z + (z + w) / 2)
    const delta = new T.Vector3(x - u, v - y, w - z)
    tmp.scale.set(r, delta.length() + 0.002, r)
    tmp.quaternion.setFromUnitVectors(axis, delta.normalize())
    push(rod, col, m)
  }
  function art(x, y, z, w, h, left, top, width, height, angle = 0) {
    const k = poster.length / 3
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const u = w * (a - 0.5)
      circuits.push(shopId)
      poster.push(X - x - u * cos(angle), y + (b - 0.5) * h, Z + z + u * sin(angle))
      uv.push((left + width * a) / 2048, 1 - (top + height * (1 - b)) / 4096)
    }
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  const radial = canvas(128),
    grad = radial.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [k, a] of [
    [0, 1],
    [0.21, 0.68],
    [0.54, 0.23],
    [0.84, 0.031],
    [1, 0],
  ])
    grad.addColorStop(k, 'rgba(255,255,255,' + a + ')')
  radial.fillStyle = grad
  radial.fillRect(0, 0, 128, 128)
  const pool = new T.MeshBasicMaterial({
    map: texture(radial.canvas),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const patch = new T.PlaneGeometry()
  function glow(x, y, z, s, bright) {
    flares.push([X - x, y, Z + z, s, bright, shopId])
  }
  function ground(x, z, w = 8, d = 6, col = 0x7c3e0a) {
    shape(patch, col, x, 0.016, z, w, d, 1, -PI / 2, 0, 0, pool)
  }
  function lamp(x, y, z, j, scale = 1) {
    const pale = j % 2,
      g = 0.278 * scale,
      h = 0.343 * scale
    cyl(iron, x, y - 0.065, z, 0.012, 0.134)
    y -= 0.154 + h / 2
    shape(lanterns[pale], 0xffffff, x, y, z, g, h, g, 0, rand() * 0.38 - 0.19, 0, lampMat)
    for (const s of [-1, 1]) cyl(iron, x, y + (h / 2) * s, z, g * 0.69, 0.037 * scale)
    glow(x, y, z, 1.03 * scale, pale ? 0.75 : 0.67)
  }
  function swag(x, y, z, u, v, w, count) {
    const at = (f) => [x + (u - x) * f, y + (v - y) * f - 0.48 * sin(f * PI), z + (w - z) * f]
    for (let k = 0; k < 2 * count; k++) line(iron, ...at((0.5 * k) / count), ...at((0.5 * (k + 1)) / count), 0.022)
    for (let k = 0; k < count; k++) lamp(...at((k + 0.5) / count), k, 1.02)
  }

  // A raised motif and an individual canopy profile above each opening.
  // Height of the lantern suspension line in front of each shop is 3.5 m.
  function roof(i, col, dark, trim) {
    if (i === 0 || i === 5) {
      // Apple cart: vermilion striped arch. Cotton candy: broad pink scallops.
      const pitch = i === 5 ? 0.152 : 0.132
      for (let j = -7; j <= 7; j++) {
        const a = j * pitch,
          r = 1.995 / sin(7 * pitch)
        const x = r * sin(a),
          y = 2.372 + r * (cos(a) - cos(7 * pitch))
        const w = r * pitch * 1.032
        const paint = j % 2 ? (i === 5 ? 0xffe4dd : 0xffb780) : col
        box(paint, x, y, 1.258, w, 0.061, 3.65, 0, 0, a)
        for (const z of [-0.576, 3.086]) box(i === 5 ? trim : dark, x, y, z, w, 0.086, 0.081, 0, 0, a)
      }
      for (let j = -6; j <= 6; j++) {
        const x = j * 0.311
        box(j % 2 ? col : bone, x, 2.249, -0.118, 0.305, 0.159, 0.047)
        cyl(j % 2 ? col : bone, x, 2.183, -0.118, 0.305, 0.055, PI * 0.5)
      }
    } else if (i === 3) {
      // Dango confectioner. Twin cedar gables and exposed beams.
      for (const s of [-1, 1]) {
        box(0x353743, s * 1.004, 2.831, 1.292, 2.367, 0.088, 3.788, 0, 0, s * 0.416)
        for (let j = 0; j < 11; j++) cyl(0x53505b, s * (0.085 + j * 0.195), 3.291 - j * 0.085, 1.29, 0.11, 3.84, PI / 2)
        for (const depth of [-0.501, 3.19]) box(pine, s * 1.004, 2.805, depth, 2.345, 0.168, 0.123, 0, 0, s * 0.416)
      }
      box(oak, 0, 2.369, -0.407, 4.028, 0.271, 0.139)
      box(oak, 0, 2.868, -0.398, 0.14, 0.8, 0.139)
    } else if (i === 6 || i === 2) {
      // Pool games use pale fabric with shallow eaves.
      for (let j = -7; j <= 7; j++) {
        const x = j * 0.274
        box(i === 2 ? (j % 2 ? 0xb4f3ec : col) : dark, x, 2.595, 1.261, 0.274, 0.067, 3.604, -0.123)
        if (i === 6) {
          box(j % 2 ? col : trim, x, 2.414, -0.552, 0.269, 0.193, 0.04)
          box(col, x, 2.652, 1.26, 0.014, 0.083, 3.606, -0.123)
        }
      }
      if (i === 2)
        for (let j = -6; j <= 6; j++) {
          const x = j * 0.315
          const y = 2.121 + 0.076 * sin(x * 4)
          box(j % 2 ? trim : 0x9ce2e9, x, (2.366 + y) / 2, -0.124, 0.306, 2.366 - y, 0.029)
          box(col, x, y + 0.052, -0.143, 0.308, 0.022, 0.017)
        }
    } else {
      // Hot plate and char-grill. Steel cap, smoke duct and corrugated canvas.
      for (const s of [-1, 1]) {
        const paint = i === 1 ? iron : dark
        box(paint, 0, 2.689, 1.28 + s * 0.909, 4.113, 0.072, 1.983, s * 0.317)
        for (let j = -5; j <= 5; j++)
          box(i === 1 ? 0x605459 : oak, j * 0.394, 2.731, 1.28 + s * 0.909, 0.04, 0.041, 1.985, s * 0.317)
      }
      box(i === 1 ? 0x675e5b : oak, 0, 3.003, 1.28, 4.221, 0.106, 0.161)
      const x = i === 1 ? -1.373 : 1.421
      cyl(0x554750, x, 3.093, 1.637, 0.293, 0.783)
      cyl(steel, x, 3.392, 1.637, 0.332, 0.04)
      cyl(iron, x, 3.495, 1.637, 0.445, 0.079)
    }
  }
  function fascia(i) {
    const col = shops[i][4],
      dark = shops[i][5],
      trim = shops[i][6]
    const [w, h, y] = [
      [3.621, 0.621, 2.659],
      [4.073, 0.641, 2.479],
      [3.275, 0.509, 2.717],
      [3.467, 0.57, 2.519],
      [4.104, 0.549, 2.432],
      [3.488, 0.557, 2.697],
      [3.43, 0.541, 2.699],
    ][i]
    const z = i === 3 ? -0.688 : -0.468
    box(oak, 0, y, z, w + 0.07, h + 0.08, 0.168)
    box(iron, 0, y, z - 0.096, w + 0.011, h + 0.045, 0.039)
    box(dark, 0, y, z - 0.144, w, h, 0.077)
    const txt = shops[i][0]
    relief(
      txt,
      X,
      y,
      Z + z - 0.19,
      PI,
      Math.min(w * 0.639, txt.length * 0.5),
      Math.min(h * 0.643, (w * 0.588) / txt.length),
    )
    art(0, y, z - 0.19, w - 0.115, h - 0.074, 7, i * 512 + 5, 1520, 239)
    for (const s of [-1, 1]) {
      box(i === 1 ? iron : pine, 0, y + s * (h / 2 - 0.01), z - 0.167, w + 0.041, 0.042, 0.108)
      box(trim, 0, y + s * (h / 2 - 0.038), z - 0.197, w - 0.018, 0.014, 0.029)
      box(oak, s * w * 0.496, y, z - 0.169, 0.064, h + 0.077, 0.092)
      for (const u of [-1, 1]) orb(amber, s * w * 0.496, y + u * h * 0.39, z - 0.222, 0.031)
      box(oak, s * w * 0.337, y - 0.09, z * 0.5, 0.073, 0.103, -z)
      box(oak, s * w * 0.337, y - 0.19, -0.059, 0.079, 0.46, 0.09)
    }
    box(0xffed99, 0, y - 0.5 * h - 0.04, z - 0.127, w - 0.21, 0.023, 0.064, 0, 0, 0, light)
    const px = i === 0 || i === 5 ? -1.276 : 1.265,
      menuZ = i === 3 || i === 0 ? 0.536 : 0.12
    box(oak, px, 1.718, menuZ, 0.617, 0.567, 0.055)
    art(px, 1.718, menuZ - 0.034, 0.591, 0.523, 1547, i * 512 + 5, 494, 501)
    for (const s of [-1, 1]) line(iron, px + s * 0.194, 1.986, menuZ, px + s * 0.194, 2.368, menuZ, 0.012)
    box(oak, px, 2.33, menuZ * 0.5, 0.483, 0.072, menuZ + 0.049)
    // Individual roof ornaments
    if (i === 0) {
      orb(lacquer, 0, 3.145, -0.469, 0.376, 0.364, 0.325)
      line(oak, 0, 3.258, -0.47, 0.084, 3.418, -0.47, 0.036)
      orb(0x90b055, 0.119, 3.339, -0.492, 0.23, 0.109, 0.064, 0, 0, 0.347)
      orb(bone, -0.078, 3.2, -0.607, 0.045, 0.067, 0.035)
    } else if (i === 2) {
      for (const s of [-1, 1]) {
        line(iron, s * 1.759, 2.372, -0.51, s * 1.759, 2.969, -0.51, 0.034)
        orb(lacquer, s * 1.797, 2.742, -0.579, 0.371, 0.217, 0.139)
        orb(bone, s * 1.876, 2.781, -0.633, 0.072, 0.071, 0.021)
        orb(iron, s * 1.876, 2.781, -0.648, 0.032, 0.031, 0.021)
        for (const d of [-1, 1])
          orb(0xeb7350, s * 1.556, 2.754 + 0.061 * d, -0.58, 0.184, 0.1, 0.059, 0, 0, -s * 0.556 * d)
      }
    } else if (i === 3) {
      line(pine, -0.589, 2.935, -0.828, 0.535, 3.048, -0.828, 0.031)
      line(iron, 0, 2.786, -0.828, 0, 3.024, -0.828, 0.038)
      for (let k = 0; k < 3; k++)
        orb([0xffc3c6, bone, 0xb2bd5a][k], (k - 1) * 0.222, 3.008 + 0.025 * (k - 1), -0.828, 0.219, 0.211, 0.211)
    } else if (i === 5) {
      for (let j = -2; j <= 2; j++)
        orb(j % 2 ? 0xffdffc : 0xfff5de, j * 0.181, 2.989 + 0.07 * cos(j * 1.6), -0.506, 0.32, 0.312, 0.229)
    } else if (i === 6) {
      for (let j = -3; j <= 3; j++) {
        const col = [0xdb3b63, amber, 0x1bced9, 0x9f76da, 0xff8449][(j + 4) % 5]
        orb(col, j * 0.355, 3.036, -0.448, 0.252)
        shape(hoop, bone, j * 0.355, 3.036, -0.448, 0.278, 0.278, 0.168, 0.938, j * 0.632)
      }
    }
  }
  // The enamel plate rides up with the blind, staying readable at the lintel.
  const notices = [],
    rearSigns = []
  const hours = (m) => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0')
  function notice(shop) {
    const c = canvas(512, 176),
      map = texture(c.canvas)
    const plate = new T.Mesh(patch, new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffdeb1 }))
    plate.rotation.y = PI
    group.add(plate)
    let last = ''
    return (lift, on, shift) => {
      const state = on
        ? '営業中'
        : ['opening', 'dress', 'unlock', 'enter', 'raise'].includes(shift)
          ? '準備中'
          : '閉店中'
      if (last !== state) {
        last = state
        c.fillStyle = on ? '#195246' : '#692c21'
        c.fillRect(0, 0, 512, 176)
        c.fillStyle = '#fff0cb'
        c.fillRect(6, 6, 500, 164)
        c.strokeStyle = '#b48139'
        c.lineWidth = 3
        c.strokeRect(15, 15, 482, 146)
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = 'bold 73px "Yu Mincho","Microsoft YaHei",serif'
        c.fillStyle = on ? '#195246' : '#692c21'
        c.fillText([...state].join('　'), 256, 65, 390)
        c.font = 'bold 38px "Yu Gothic","Microsoft YaHei",sans-serif'
        c.fillText(hours(shop.open) + '  ～  ' + hours(shop.close), 256, 131, 390)
        map.needsUpdate = true
        plate.material.emissiveIntensity = on ? 0.8 : 0.09
      }
      plate.position.set(shop.x, 1.47 + 0.606 * lift, 17.27)
      plate.scale.setScalar(1.18 - 0.481 * lift)
      plate.scale.y *= 176 / 512
    }
  }
  function serviceDoors(shop) {
    const i = shop.id - 4
    const [col, dark, trim] = shop.night
      ? shops[i].slice(4)
      : [
          [0x2489a8, 0x183c69, 0x76cbc6],
          [0xb53124, 0x561d23, 0xb96936],
          [0x166955, 0x0f453c, 0x91b971],
        ][shop.id]
    const w = shop.night ? 3.78 : 3.49
    const shade = i === 3 || i === 4 || shop.id === 1
    const cloth = i === 5 || i === 2 || shop.id === 2
    const base = shade ? oak : cloth ? dark : 0x535357
    notices[shop.id] = notice(shop)
    box(dark, 0, 2.122, -0.126, w + 0.08, 0.143, 0.147)
    for (const d of [-1, 1]) box(dark, (d * w) / 2, 1.511, -0.12, 0.075, 1.139, 0.085)
    batches = screens
    box(base, 0, 1.596, -0.048, w, 1.344, 0.041)
    if (shade) {
      for (let j = 0; j < 36; j++) {
        box(j % 3 ? 0xbc8146 : 0xd69f63, 0, 0.982 + j * 0.035, -0.072, w - 0.02, 0.031, 0.033)
      }
      for (const x of [-0.45, -0.38, -0.09, 0.09, 0.38, 0.45]) box(dark, x * w, 1.58, -0.091, 0.02, 1.236, 0.017)
    } else if (cloth) {
      for (let j = -5; j <= 5; j++) {
        box(j % 2 ? col : dark, (j * w) / 11, 1.571, -0.071, w / 11, 1.241, 0.037, 0, j % 2 ? 0.05 : -0.05)
        box(trim, (j * w) / 11, 1.045, -0.108, w / 11 - 0.015, 0.019, 0.016)
      }
    } else {
      for (let j = 0; j < 15; j++) {
        box(i === 1 ? 0x847772 : 0xd1c5b0, 0, 1.014 + j * 0.082, -0.079, w - 0.06, 0.078, 0.051)
        box(i === 1 ? 0xac9981 : bone, 0, 0.991 + j * 0.082, -0.107, w - 0.06, 0.01, 0.012)
      }
    }
    box(base, 0, 0.966, -0.113, w + 0.02, 0.071, 0.067)
    box(iron, 0, 0.986, -0.163, 0.352, 0.048, 0.047)
    // Recessed pull on the inside, at the same height and depth as the hand.
    for (const x of [-0.165, 0.005]) box(iron, x, 1.11, 0.151, 0.016, 0.022, 0.36)
    box(pine, -0.08, 1.11, 0.33, 0.202, 0.031, 0.033)
    // Outside sliding panel, positive world X is negative local u.
    batches = permanent
    for (const x of [-0.73, -1.71]) box(oak, x, 1.067, 2.87, 0.056, 2.134, 0.092)
    box(iron, -0.711, 2.16, 2.982, 2.137, 0.083, 0.136)
    box(trim, -0.711, 2.16, 3.055, 2.061, 0.012, 0.017)
    batches = doors
    box(dark, -1.22, 1.067, 2.963, 1.013, 2.105, 0.053)
    rearSigns[shop.id] = addClosed(group, X + 1.22, 1.52, Z + 3.009)
    for (let j = 0; j < 10; j++) box(j % 2 ? dark : col, -0.77 - j * 0.1, 1.064, 2.995, 0.093, 2.029, 0.016)
    for (const y of [0.086, 0.822, 2.036]) box(oak, -1.22, y, 3.009, 1.002, 0.057, 0.023)
    box(iron, -1.48, 1.063, 3.015, 0.114, 0.274, 0.024)
    cyl(amber, -1.48, 1.06, 3.032, 0.046, 0.021, PI / 2)
    box(iron, -1.48, 1.057, 3.046, 0.009, 0.023, 0.006)
    batches = permanent
  }
  function tent(i) {
    const col = shops[i][4],
      dark = shops[i][5],
      trim = shops[i][6]
    obstacles.push([X - 2.23, X + 2.23, Z - 0.16, Z + 3.22])
    ground(0, -0.42, 7.8, 8.9, 0x7f440e)
    ground(0.12, -1.5, 4.9, 4.9, 0x442002)
    ground(0, -5.2, 8.9, 10.2, 0x231006)
    roof(i, col, dark, trim)
    for (let s of [-1, 1]) {
      for (let j = 0; j < 6; j++) box(j % 2 ? col : dark, s * 2.01, 2.43, -0.26 + j * 0.581, 0.046, 0.39, 0.562)
      for (let v of [0.081, 2.79]) {
        box(oak, s * 1.92, 1.226, v, 0.119, 2.452, 0.116)
        for (const h of [0.11, 0.23, 2.31]) {
          box(iron, s * 1.92, h, v, 0.133, 0.068, 0.135)
          box(amber, s * 1.92, h + 0.02, v, 0.137, 0.013, 0.138)
        }
        line(pine, s * 1.922, 1.872, v, s * 1.43, 2.38, v, 0.079)
      }
      line(iron, s * 1.79, 2.4, -0.01, s * 1.79, 2.4, -0.454, 0.039)
      line(iron, s * 1.94, 1.84, -0.01, s * 1.79, 2.34, -0.425, 0.026)
      const lx = 1.75 * s,
        top = i === 2 || i === 6 ? 2.34 : 2.139
      const scale = [1.21, 1.33, 0.91, 0.898, 1.31, 1.042, 0.93][i]
      line(iron, s * 1.79, 2.395, -0.428, lx, top, -0.539, 0.023)
      lamp(lx, top, -0.539, i + (s === 1 ? 0 : 1), scale)
      box(oak, s * 1.919, 1.18, 1.39, 0.094, 1.51, 2.74)
      box(dark, s * 1.978, 1.043, 1.39, 0.044, 1.98, 2.75)
      for (let j = 0; j < 4; j++) box(pine, s * 1.983, 0.53 + j * 0.39, 1.39, 0.051, 0.021, 2.75)
      box(pine, 0, 2.38, 1.39 + s * 1.438, 3.94, 0.128, 0.127)
    }
    box(dark, 0.58, 1.33, 2.817, 2.63, 2.6, 0.043)
    box(dark, -1.803, 1.33, 2.817, 0.19, 2.6, 0.043)
    box(dark, -1.22, 2.361, 2.817, 1.012, 0.497, 0.043)
    box(oak, 0.604, 0.533, 2.414, 2.571, 0.935, 0.62)
    // Folded curtain and tie-backs on the service side of each booth.
    for (const s of [-1, 1]) {
      box(oak, s * 1.847, 1.248, 2.877, 0.087, 2.49, 0.077)
      box(pine, s < 0 ? 0.58 : 0, 1.209 + s * 1.061, 2.873, s < 0 ? 2.616 : 3.776, 0.07, 0.064)
      for (let j = 0; j < (s < 0 ? 4 : 10); j++) {
        const x = s * (0.09 + j * 0.181)
        box(j % 3 ? dark : col, x, 1.176, 2.853, 0.182, 2.044, 0.034, 0, j % 2 ? 0.053 : -0.053)
        box(trim, x, 0.364, 2.891, 0.181, 0.021, 0.014)
      }
      box(pine, s * 0.137, 1.26, 2.891, 0.029, 2.194, 0.036)
    }
    lamp(1.409, 2.476, 3.059, i, 1.041)
    line(iron, 1.409, 2.464, 2.77, 1.409, 2.464, 3.093, 0.021)
    art(0.927, 1.485, 2.901, 0.59, 0.59, 44, i * 512 + 24, 204, 198, PI)
    for (let j = 0; j < 4; j++) box(oak, 0.921, 0.287 + j * 0.056, 2.927, 1.736, 0.019, 0.039)
    ground(0, 3.62, 5.83, 4.64, 0x4e2808)
    for (let l = 0; l < 3; l++) {
      const y = 1.044 + l * 0.459
      box(pine, 0.604, y, 2.436, 2.574, 0.053, 0.411)
      box(0xffcf6e, 0.604, y - 0.036, 2.208, 2.316, 0.021, 0.033, 0, 0, 0, light)
      if (l > 1) continue
      batches = display
      stock(i, l, y)
      batches = permanent
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.684
      cyl(iron, x, 2.54, 0.779, 0.017, 0.427)
      shape(taper, pine, x, 2.277, 0.779, 0.149, 0.104, 0.149, PI)
      orb(0xfff3b1, x, 2.195, 0.779, 0.117, 0.17, 0.117, 0, 0, 0, light)
      glow(x, 2.167, 0.779, 0.65, 0.46)
    }
    // Counter, lacquered skirting and projecting menu board
    box(oak, 0, 0.449, 0.219, 3.838, 0.881, 0.44)
    for (let j = -12; j <= 12; j++) box(j % 2 ? pine : 0xc47736, j * 0.146, 0.484, -0.023, 0.138, 0.828, 0.04)
    box(i === 1 ? steel : 0xf3b263, 0, 0.911, 0.215, 3.932, 0.091, 0.49)
    for (let k = 0; k < 2; k++) box(oak, 0, 0.957, k * 0.334 + 0.045, 3.891, 0.004, 0.005)
    const span = [3.347, 3.557, 3.18, 2.748, 3.525, 2.876, 3.306][i]
    box(dark, 0, 0.428, -0.06, span + 0.043, 0.691, 0.046)
    art(0, 0.425, -0.087, span, 0.617, 12, i * 512 + 267, 1509, 237)
    box(0xffd272, 0, 0.835, -0.11, 3.627, 0.03, 0.049, 0, 0, 0, light)
    for (let j = -1; j <= 1; j++) glow(j * 1.39, 0.82, -0.126, 0.54, 0.23)
    for (const s of [-1, 1]) {
      box(trim, s * (span * 0.5 + 0.015), 0.43, -0.088, 0.025, 0.688, 0.027)
      if (i === 3 || i === 5)
        for (let n = 0; n < 4; n++)
          box(i === 3 ? oak : trim, s * (1.463 + 0.091 * n), 0.435, -0.071, 0.036, 0.691, 0.047)
    }
    fascia(i)
  }
  function stock(i, l, y) {
    const col = shops[i][4],
      dark = shops[i][5]
    for (let j = -2; j <= 7; j++) {
      const x = 0.217 * j,
        z = 2.416
      if (i === 6 || i === 2) {
        if (!l && j % 3 === 0) {
          box(i === 6 ? 0x574781 : 0x4bb8ca, x, y + 0.117, z, 0.59, 0.172, 0.37)
          for (let k = 0; k < 4; k++)
            orb(k % 2 ? bone : col, x + ((k % 2) - 0.5) * 0.19, y + 0.222, z + (k < 2 ? -0.078 : 0.078), 0.159)
        } else if (l && j % 2 === 0) {
          shape(hoop, j % 4 ? bone : amber, x, y + 0.333, z, 0.248, 0.248, 0.177)
          line(pine, x, y + 0.047, z, x, y + 0.218, z, 0.033)
        }
      } else if (i === 3) {
        if (j % 2 === 0) {
          if (l === 1) {
            box(oak, x, y + 0.119, z, 0.364, 0.165, 0.246)
            box(pine, x, y + 0.209, z, 0.397, 0.032, 0.253)
            for (let k = -1; k <= 1; k++) orb([0x8ea444, bone, 0xffb7ad][k + 1], x + k * 0.096, y + 0.269, z, 0.095)
          } else
            for (let k = 0; k < 3; k++) {
              cyl(k % 2 ? pine : 0xc67e36, x, y + 0.089 + k * 0.131, z, 0.319, 0.114)
              cyl(wheat, x, y + 0.134 + k * 0.131, z, 0.333, 0.022)
            }
        }
      } else if (i === 0 || i === 5) {
        if (j % 2 === 0) {
          const fill = [0xd16169, 0x72c3bb, 0xeea525, 0x9cc69a][((j + 6) / 2) % 4]
          cyl(fill, x, y + 0.179, z, 0.233, 0.293)
          cyl(bone, x, y + 0.168, z, 0.236, 0.123)
          cyl(dark, x, y + 0.349, z, 0.269, 0.051)
          orb(fill, x, y + 0.168, z - 0.116, 0.065, 0.065, 0.013)
        }
      } else if ((j + 8) % 3 === 0) {
        const dim = i === 4 ? 0.331 : 0.267
        for (let k = 0; k < 6; k++) box(k % 2 ? pine : bone, x, y + 0.049 + k * 0.031, z, 0.203, 0.031, dim)
      } else {
        const fill = [0xa33725, 0xffb73d, 0x539978, 0xf9f1d8][(i + j + 20 + l) % 4]
        cyl(fill, x, y + 0.16, z, 0.114, 0.254)
        cyl(bone, x, y + 0.143, z, 0.119, 0.099)
        cyl(iron, x, y + 0.316, z, 0.081, 0.05)
        cyl(lacquer, x, y + 0.34, z, 0.089, 0.017)
      }
    }
  }
  // Service is recessed to the two wings. The unbroken 90 cm centre is
  // for the vendor's hands, payment and the takeaway package.
  function serve(i) {
    const paint = shops[i][4]
    box(iron, 0.275, 0.969, 0.206, 0.237, 0.019, 0.156)
    for (let j = 0; j < 3; j++)
      cyl(j % 2 ? amber : bone, 0.228 + j * 0.045, 0.989, 0.21 + (j % 2) * 0.034, 0.032, 0.008)
    if (i === 1 || i === 4) {
      for (let k = 0; k < 2; k++) {
        const x = -1.717 + k * 0.179
        shape(taper, k ? paint : bone, x, 1.051, 0.08, 0.157, 0.176, 0.157)
        for (let j = 0; j < 12; j++)
          cyl(
            pine,
            x + rand() * 0.086 - 0.043,
            1.141,
            0.08 + rand() * 0.07 - 0.035,
            0.011,
            0.226 + rand() * 0.089,
            0,
            0,
            rand() * 0.24 - 0.12,
          )
      }
    }
  }
  function skewers(i) {
    const colors = [0xffcddb, 0xfff1bf, 0xa7c765]
    for (const s of [-1, 1])
      for (let d = 0; d < 2; d++) {
        const y = 1.04 + 0.114 * d,
          z = 0.045 + 0.256 * d
        const x0 = s * (1.018 - 0.059 * d)
        box(oak, x0, y - 0.04, z, 1.097 - d * 0.116, 0.08 + d * 0.219, 0.247)
        box(pine, x0, y + 0.012, z, 1.054 - d * 0.113, 0.025, 0.226)
        for (let j = -2; j <= 2; j++) {
          const x = x0 + j * 0.19
          if (i === 0) {
            cyl(pine, x, y + 0.169, z, 0.015, 0.314)
            const clr = [0xee1325, 0xc10d23, 0xff6417, 0xf92632][(j + d + 7) % 4]
            orb(clr, x, y + 0.232, z, 0.155, 0.161, 0.15)
            orb(0xffedd8, x - 0.039, y + 0.268, z - 0.061, 0.025, 0.042, 0.018)
          } else {
            cyl(pine, x, y + 0.154, z, 0.012, 0.283)
            const offset = (j + 6) % 3
            for (let l = 0; l < 3; l++) {
              const c = offset === 0 ? colors[l] : offset === 1 ? 0xeaa54c : 0xf6d68a
              orb(c, x, y + 0.089 + l * 0.087, z, 0.097)
              if (offset !== 0) orb(0xb14c1c, x, y + 0.111 + l * 0.087, z - 0.014, 0.092, 0.046, 0.097)
            }
          }
        }
      }
  }
  function grill(i) {
    const charcoal = i === 4
    for (const s of [-1, 1]) {
      const x = s * (s < 0 ? 0.935 : 1.024)
      box(steel, x, 1.027, 0.203, 0.924, 0.141, 0.533)
      box(iron, x, 1.102, 0.203, 0.909, 0.021, 0.521)
      for (let j = -1; j <= 1; j++) cyl(j % 2 ? iron : lacquer, x + j * 0.246, 1.029, -0.073, 0.059, 0.043, PI * 0.5)
      for (const n of [-1, 1]) box(steel, x + n * 0.459, 1.134, 0.203, 0.026, 0.12, 0.548)
      if (!charcoal) {
        for (let j = 0; j < (lite ? 56 : 109); j++) {
          const u = (rand() - 0.5) * 0.658,
            z = rand() * 0.346 + 0.017,
            y = 1.137 + 0.108 * (1 - ((z - 0.192) / 0.21) ** 2) * (1 - (u / 0.347) ** 2)
          shape(dot, [0xd38422, 0xaa541d, 0xf4ac45, 0xfab659][j % 4], x + u, y, z, 0.15, 0.041, 0.046, 0, rand() * 6)
          if (j % 3 === 0)
            shape(dot, j % 2 ? 0xccde53 : 0xeb3e19, x + u, y + 0.023, z, 0.061, 0.027, 0.021, 0, rand() * 6)
        }
        box(steel, x + s * 0.35, 1.125, 0.118, 0.142, 0.022, 0.179)
        line(oak, x + s * 0.35, 1.13, 0.187, x + s * 0.35, 1.279, 0.489, 0.043)
      } else {
        for (let j = -6; j <= 6; j++) box(0x777781, x + j * 0.067, 1.122, 0.203, 0.018, 0.021, 0.497)
        for (let j = -2; j <= 2; j++) {
          const tx = x + j * 0.164
          cyl(pine, tx, 1.204, 0.236, 0.017, 0.529, PI * 0.5)
          cyl(0xf29d21, tx, 1.202, 0.169, 0.118, 0.365, PI * 0.5)
          for (let n = 0; n < 10; n += lite ? 2 : 1)
            for (let k = -2; k <= 2; k++) {
              const a = k * 0.55 + 0.098 * sin(n)
              shape(
                dot,
                rand() > 0.83 ? 0xee8a04 : 0xffdb42,
                tx + 0.052 * sin(a),
                1.202 + 0.052 * cos(a),
                0.012 + n * 0.036,
                0.061,
                0.05,
                0.044,
              )
            }
          for (let n = 0; n < 5; n++)
            orb(0x652409, tx + rand() * 0.063 - 0.032, 1.267, 0.025 + rand() * 0.31, 0.022, 0.013, 0.026)
        }
      }
      for (let n = 0; n < 5; n++)
        smoke.push([
          X - x + rand() * 0.514 - 0.257,
          1.226,
          Z + 0.12 + rand() * 0.152,
          0.44 + rand() * 0.38,
          rand() * 6,
          shopId,
        ])
    }
  }
  const fish = []
  function game(i) {
    const tank = i === 2 ? 0x45d9ee : 0x2b92c3
    for (const s of [-1, 1]) {
      const cx = s * 1.024
      box(tank, cx, 1.022, 0.179, 1.146, 0.124, 0.533, 0, 0, 0, light)
      for (const d of [-1, 1]) {
        box(0x177198, cx, 1.044, 0.179 + d * 0.276, 1.204, 0.183, 0.042)
        box(bone, cx, 1.133, 0.179 + d * 0.276, 1.22, 0.029, 0.054)
        box(0x177198, cx + d * 0.583, 1.059, 0.179, 0.05, 0.213, 0.512)
      }
      for (let j = 0; j < 10; j++) {
        const x = cx + ((j % 5) - 2) * 0.206 + rand() * 0.035,
          z = Math.floor(j / 5) * 0.231 + 0.056 + rand() * 0.033
        if (i === 2) {
          fish.push([X - x, 1.096, Z + z, rand() * tau, j % 4 ? 0xe73116 : iron])
        } else {
          const clr = [0xdb3b63, amber, 0x1bced9, 0x9f76da, 0xff8449][(j + (s < 0 ? 1 : 3)) % 5]
          orb(clr, x, 1.147, z, 0.151, 0.167, 0.152)
          shape(hoop, bone, x, 1.146, z, 0.162, 0.166, 0.072, PI * 0.45, 0, j * 0.67)
          line(iron, x, 1.23, z, x + 0.018, 1.261, z - 0.013, 0.008)
        }
      }
      shape(hoop, s < 0 ? lacquer : amber, s * 1.704, 1.225, 0.235, 0.151, 0.151, 0.111, 0, 0.54, 0.12)
      line(pine, s * 1.704, 1.159, 0.235, s * 1.704, 0.958, 0.235, 0.019)
    }
  }
  function sweets() {
    cyl(0xc84862, -0.91, 1.092, 0.208, 0.433, 0.263)
    shape(taper, bone, -0.91, 1.226, 0.213, 0.588, 0.093, 0.588)
    cyl(0xe485a2, -0.91, 1.281, 0.213, 0.495, 0.024)
    for (let v = 0; v < 2; v++) {
      box(pine, 1.024, 1.023, 0.044 + v * 0.279, 1.106, 0.123, 0.238)
      for (let j = 0; j < 4; j++) {
        const x = j * 0.251 + 0.596 + 0.077 * v,
          z = 0.044 + v * 0.279,
          y = 1.37 + 0.217 * v
        cyl(bone, x, (y + 1.014) / 2, z, 0.019, y - 1.014)
        const col = [0xff95b6, 0x8ed4eb, 0xffedbc, 0xb8dd98, 0xe0a2f4][(v + j) % 5]
        orb(col, x, y, z, 0.218, 0.258, 0.228)
        for (const s of [-1, 1]) orb(col, x + s * 0.052, y - 0.069, z, 0.142, 0.129, 0.172)
        orb(col, x, y + 0.089, z, 0.174, 0.157, 0.168)
      }
    }
  }
  for (const shop of counters) {
    if (shop.cafe) continue
    shopId = shop.id
    X = shop.x
    Z = 17.5
    serviceDoors(shop)
    if (!shop.night) continue
    const i = shopId - 4
    tent(i)
    batches = display
    serve(i)
    if (i === 0 || i === 3) skewers(i)
    else if (i === 1 || i === 4) grill(i)
    else if (i === 5) sweets()
    else game(i)
    batches = permanent
  }

  const school = new T.InstancedMesh(ball.clone(), shadow, fish.length * 4)
  school.geometry.setAttribute('circuitId', new T.InstancedBufferAttribute(new Float32Array(school.count).fill(6), 1))
  for (const [i, [x, y, z, phase, col]] of fish.entries())
    for (let j = 0; j < 4; j++) school.setColorAt(i * 4 + j, new T.Color(j === 3 ? iron : col))
  school.frustumCulled = false
  open.add(school)
  const body = new T.Object3D(),
    combined = new T.Matrix4()
  function animateFish(t) {
    let k = 0
    function fin(x, y, z, w, h, d, a) {
      tmp.position.set(x, y, z)
      tmp.rotation.set(0, a, 0)
      tmp.scale.set(w, h, d)
      tmp.updateMatrix()
      school.setMatrixAt(k++, combined.multiplyMatrices(body.matrix, tmp.matrix))
    }
    for (const [x, y, z, phase] of fish) {
      const angle = t * 0.95 + phase
      body.position.set(x + 0.046 * cos(angle), y - 0.003 * sin(angle * 2), z + 0.048 * sin(angle))
      body.rotation.set(0, -angle - PI / 2, 0)
      body.updateMatrix()
      fin(0, 0, 0, 0.106, 0.049, 0.059, 0)
      const kick = 0.009 * sin(phase + 8 * t)
      for (let s of [-1, 1]) fin(-0.064, -0.002, s * 0.018 + kick, 0.061, 0.022, 0.044, s * 0.39 + kick * 12)
      fin(0.031, 0.022, 0, 0.013, 0.013, 0.013, 0)
    }
    school.instanceMatrix.needsUpdate = true
  }
  animateFish(0)
  // Cables are fixed at both ends and at intermediate supports.
  const supports = [-28.1, -36.9, -45.7, -54.5, -58.9]
  // Keep the lantern arcade over the market aisle. The front supports
  // sit beyond the lawn kerb and the other row aligns with the eaves.
  const span = 2.78,
    mid = span * 0.5
  Z = 14.01
  shopId = 11
  for (const [i, x] of supports.entries()) {
    X = x
    const gate = !i || i === supports.length - 1
    for (const v of [0, span]) {
      obstacles.push([X - 0.38, X + 0.38, Z + v - 0.38, Z + v + 0.38])
      cyl(gate ? lacquer : oak, 0, 2.035, v, 0.122, 4.07)
      cyl(iron, 0, 0.187, v, 0.261, 0.374)
      ground(0, v, 3.17, 2.79, 0x5d1c06)
      for (let y of [0.361, 0.451, 3.757, 3.964]) cyl(amber, 0, y, v, 0.139, 0.049)
      cyl(iron, 0, 4.093, v, 0.163, 0.066)
      orb(amber, 0, 4.169, v, 0.109, 0.109, 0.109)
    }
    if (i > 0) {
      let dx = X - supports[i - 1]
      swag(dx, 3.978, 0, 0, 3.978, 0, i === 4 ? 5 : 9)
      swag(dx, 3.978, span, 0, 3.978, span, i === 4 ? 5 : 9)
    }
    if (!gate) swag(0, 3.95, 0, 0, 3.95, span, 3)
    else {
      box(lacquer, 0, 3.94, mid, 0.193, 0.212, 3.49)
      box(iron, 0, 4.095, mid, 0.268, 0.126, 3.61)
      box(lacquer, 0, 3.445, mid, 0.117, 0.158, 3.17)
      box(oak, 0, 3.798, mid, 0.241, 0.949, 2.53)
      for (let s of [-1, 1]) {
        relief('神戸港花火大会', X - s * 0.15, 3.798, Z + mid, (-s * PI) / 2, 2.12, 0.263)
        art(s * 0.15, 3.798, mid, 2.45, 0.767, 4, 3587, 2040, 505, (s * PI) / 2)
        {
          box(pine, 0, 3.801 + s * 0.465, mid, 0.315, 0.047, 2.58) // top and bottom trim
          box(pine, 0, 3.798, mid + s * 1.247, 0.315, 0.987, 0.093)
          lamp(0, 3.25, mid + s * 0.93, s > 0 ? 0 : 1, 1.1)
        }
      }
    }
  }
  const lettering = new T.Mesh(mergeGeometries(type), new T.MeshBasicMaterial({ vertexColors: true }))
  group.add(lettering)
  for (const g of type) g.dispose()
  const boardGeometry = new T.BufferGeometry()
  boardGeometry.setAttribute('position', new T.Float32BufferAttribute(poster, 3))
  boardGeometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  boardGeometry.setAttribute('circuitId', new T.Float32BufferAttribute(circuits, 1))
  boardGeometry.setIndex(indices)
  const panels = new T.Mesh(boardGeometry, new T.MeshBasicMaterial({ map: printAtlas(lite) }))
  group.add(panels)
  dimmer(lampMat, '.075+.475*dayLight', '1.')
  dimmer(light, '.095', '.84')
  dimmer(pool, '0.', '1.')
  dimmer(panels.material, '.17+.57*dayLight', '.63')
  dimmer(lettering.material, '.22+.71*dayLight', '1.')
  const motion = counters.map(() => ({ door: [], blind: [], goods: [] }))
  for (const [batches, layer, part] of [
    [permanent, group],
    [display, open, 'goods'],
    [screens, group, 'blind'],
    [doors, group, 'door'],
  ])
    for (let [geom, materials] of batches)
      for (let [mat, batch] of materials) {
        const mesh = new T.InstancedMesh(geom.clone(), mat, batch.length)
        mesh.geometry.setAttribute(
          'circuitId',
          new T.InstancedBufferAttribute(
            Float32Array.from(batch, (b) => b[2]),
            1,
          ),
        )
        batch.forEach(([matrix, color, id], j) => {
          mesh.setMatrixAt(j, matrix)
          mesh.setColorAt(j, color)
          if (part) motion[id][part].push({ mesh, j, matrix })
        })
        if (part) {
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
          mesh.computeBoundingSphere()
          mesh.boundingSphere.radius += 1.2
        }
        if (mat === pool) {
          mesh.renderOrder = 1
          open.add(mesh)
        } else layer.add(mesh)
      }
  const timer = { value: 0 }
  function billboards(list, vapor) {
    const coords = [],
      a = [],
      b = [],
      ids = [],
      owners = []
    for (const [x, y, z, s, v, id] of list) {
      const i = coords.length / 3
      for (const [u, w] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        coords.push(x, y, z)
        a.push(u, w)
        b.push(s, v)
        owners.push(id)
      }
      ids.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.setAttribute('delta', new T.Float32BufferAttribute(a, 2))
    g.setAttribute('info', new T.Float32BufferAttribute(b, 2))
    g.setAttribute('circuitId', new T.Float32BufferAttribute(owners, 1))
    g.setIndex(ids)
    const mat = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { seconds: timer, stallPower: power },
      vertexShader: `
      attribute vec2 delta,info;
      attribute float circuitId;
      uniform float stallPower[12];
      varying vec2 uvB;
      varying float fade;
      uniform float seconds;
      void main(){
         vec4 p=modelViewMatrix*vec4(position,1.);
         float size=info.x;
         uvB=delta;
         ${
           vapor
             ? `
         float life=fract(seconds*.48+info.y);
         p.y+=life*.81;
         p.x+=life*.17*sin(4.*life+info.y);
         size*=.27+.79*life;
         fade=sin(life*3.1415)*.18;
         `
             : `
         fade=info.y*(.96+.04*sin(seconds*3.+position.x));
         p.z+=.17;`
         }
         fade*=stallPower[int(circuitId)];
         p.xy+=delta*size*.5;
         gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
       varying vec2 uvB;
       varying float fade;
       void main(){
          float r=length(uvB);
          float alpha=pow(max(0.,1.-r),${vapor ? '1.8' : '2.55'});
          gl_FragColor=vec4(${vapor ? 'vec3(1.,.89,.79)' : 'vec3(1.,.29,.054)'},alpha*fade);
       }`,
    })
    const sprite = new T.Mesh(g, mat)
    sprite.renderOrder = 3
    open.add(sprite)
  }
  billboards(flares, false)
  if (!lite) billboards(smoke, true)
  const changed = new T.Matrix4(),
    hidden = new T.Matrix4().makeScale(0, 0, 0)
  function place({ mesh, j }, matrix) {
    mesh.setMatrixAt(j, matrix)
    mesh.instanceMatrix.needsUpdate = true
  }
  function update(t, dt, day, camera, active = true, life) {
    sun.value = day
    power.value[11] = +active
    open.visible = active
    timer.value = t
    for (const shop of counters) {
      if (shop.cafe) continue
      const id = shop.id,
        m = motion[id]
      const clerk = life?.actors.find((a) => a.kind === 'staff' && a.shop?.id === id)
      const on = clerk?.onDuty ?? (!shop.night || active)
      const entry = clerk?.openness ?? +on,
        lift = clerk?.shutter ?? +on,
        shift = clerk?.shift
      power.value[id] = on ? 1 : entry * 0.34
      if (shop.night && entry > 0) open.visible = true
      if (m.entry !== entry) {
        rearSigns[id].visible = entry === 0
        for (const p of m.door) {
          changed.copy(p.matrix)
          changed.elements[12] -= 0.83 * entry
          place(p, changed)
        }
        m.entry = entry
      }
      if (m.lift === lift && m.shift === shift && m.on === on) continue
      if (m.lift !== lift) {
        // Slats travel intact into the housing, clipping only the upper edge.
        for (const p of m.blind) {
          const e = changed.copy(p.matrix).elements
          e[13] += lift * 1.07
          if (e[14] < 17.5) {
            const excess = Math.max(0, e[13] + e[5] / 2 - 2.12)
            if (excess >= e[5]) {
              place(p, hidden)
              continue
            }
            e[5] -= excess
            e[13] -= excess / 2
          }
          place(p, changed)
        }
        if (m.lift === undefined || !!m.lift !== !!lift) for (const p of m.goods) place(p, lift ? p.matrix : hidden)
      }
      notices[id](lift, on, shift)
      m.lift = lift
      m.shift = shift
      m.on = on
    }
    school.visible = motion[6].lift > 0
    if (school.visible) animateFish(t)
  }
  update(0, 0, 1, null, false)
  return { group, obstacles, update }
}
