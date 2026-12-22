import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvas, texture, randomize } from './surfaces.js'
import { lawns, mats, angleAt, matInfo, matSeats } from './life.js'
const { sin, cos, PI } = Math,
  Tau = PI * 2
const { smoothstep, lerp } = T.MathUtils
const base = [0xb55a5f, 0x285876, 0x426d5d, 0xd59c43, 0x895877]
const dark = [0x7d3645, 0x27364c, 0x28453b, 0x9f6048, 0x5b3a55]
const ivory = 0xffedcd,
  ink = 0x282339,
  bamboo = 0xbc7c45,
  tea = 0x95ba66,
  coral = 0xec6354

const fabrics = [
  ...base,
  0x345764,
  0xda8659,
  0xaa4064,
  0xa78d54,
  0x605486,
  0x1c6775,
  0xd89d73,
  0x4e5991,
  0x458670,
  0xae4d49,
]
// The same outline drives both the woven piping on top and the cut edge
// of each pad. Coordinates advance counterclockwise in X and -Z.
function contour(index) {
  const shape = index % 5
  const pts = []
  if (shape === 4) {
    for (let j = 0; j < 48; j++) {
      const t = (Tau * j) / 48
      pts.push([0.5 * cos(t), 0.5 * sin(t)])
    }
  } else {
    const r = [0, 0.157, 0.226, 0.341][shape],
      steps = [0, 1, 5, 9][shape]
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2
      for (let k = 0; k <= steps; k++) {
        const u = 0.5 - r + r * cos((k * PI) / (2 * (steps || 1))),
          v = 0.5 - r + r * sin((k * PI) / (2 * (steps || 1)))
        pts.push([u * cos(a) - v * sin(a), v * cos(a) + u * sin(a)])
      }
    }
  }
  return pts
}
function clothMesh(index) {
  const edge = contour(index),
    pos = [0, 0, 0],
    uv = [0.5, 0.5],
    ids = []
  let j = 1
  const add = (x, y, z, u, v) => {
    pos.push(x, y, z)
    uv.push(u, v)
  }
  for (const [x, y] of edge) {
    add(x, 0, -y, 0.5 + x, 0.5 + y)
    add(x, 0, -y, 0.004, 0.004)
    add(x, -1, -y, 0.004, 0.004)
    const next = ((j + 2) % (edge.length * 3)) + 1
    ids.push(0, j, next, j + 1, j + 2, next + 1, next + 1, j + 2, next + 2)
    j += 3
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ids)
  g.computeVertexNormals()
  return g
}

function blanket(index) {
  const c = canvas(512),
    paper = '#fff2d6'
  const dye = (color) => '#' + color.toString(16).padStart(6, '0')
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function dot(x, y, r, color) {
    c.beginPath()
    c.arc(x, y, r, 0, Tau)
    c.fillStyle = color
    c.fill()
  }
  rect(0, 0, 512, 512, dye(fabrics[index]))
  if (index === 0) {
    for (let i = 0; i < 16; i++) {
      rect(i * 32, 0, 16, 512, paper + '64')
      rect(0, i * 32, 512, 16, paper + '64')
      rect(i * 32 + 7, 0, 2, 512, '#431c2c4a')
      rect(0, i * 32 + 7, 512, 2, '#431c2c4a')
    }
  } else if (index === 1) {
    for (let j = -1; j <= 15; j++)
      for (let i = -1; i <= 9; i++) {
        const x = 64 * i + 32 * (j % 2),
          y = 32 * j
        c.beginPath()
        c.arc(x, y, 32, PI, Tau)
        c.fillStyle = '#275572'
        c.fill()
        for (let k = 7; k < 33; k += 7) {
          c.beginPath()
          c.arc(x, y, k, PI, Tau)
          c.strokeStyle = paper + '96'
          c.lineWidth = 1.8
          c.stroke()
        }
      }
  } else if (index === 2) {
    for (let j = 0; j < 8; j++) {
      rect(0, 64 * j, 512, 12, '#172b3c84')
      rect(0, 64 * j + 17, 512, 5, paper + 'bf')
      rect(0, 64 * j + 30, 512, 13, '#94aca4')
      for (let i = 0; i < 32; i++) {
        c.save()
        c.translate(i * 16, 64 * j + 36)
        c.rotate(0.7854)
        rect(-4, -4, 8, 8, paper)
        c.restore()
      }
    }
  } else if (index === 3) {
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 64 + 18 + (j % 2) * 22,
          y = j * 64 + 32
        for (let k = 0; k < 6; k++) dot(x + cos((k * PI) / 3) * 9, y + sin((k * PI) / 3) * 9, 5, paper)
        dot(x, y, 5, '#91482f')
      }
  } else if (index === 4) {
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 64,
          y = j * 64
        rect(x, y, 64, 64, ['#995d7b', '#3b6263', '#d9a27b', '#b35e56'][(13 * i + 7 * j) % 4])
        c.save()
        c.translate(x + 32, y + 32)
        c.rotate(0.7854)
        rect(-20, -20, 40, 40, paper + '4c')
        rect(-6, -6, 12, 12, '#743543ae')
        c.restore()
      }
  } else if (index === 5) {
    // A sashiko star lattice.
    for (let y = 0; y < 550; y += 56)
      for (let x = y % 112 ? -32 : 0; x < 550; x += 64) {
        for (let j = 0; j < 6; j++) {
          c.save()
          c.translate(x, y)
          c.rotate((j * PI) / 3)
          c.beginPath()
          c.moveTo(0, 0)
          c.lineTo(32, 0)
          c.lineTo(16, 28)
          c.moveTo(0, 0)
          c.lineTo(16, 9)
          c.lineTo(32, 0)
          c.moveTo(16, 9)
          c.lineTo(16, 28)
          c.lineWidth = 1.13
          c.strokeStyle = paper + '9e'
          c.stroke()
          c.restore()
        }
      }
  } else if (index === 6) {
    // Mediterranean beach stripes.
    for (let i = -10; i < 20; i++) {
      c.save()
      c.translate(39 * i, -11)
      c.rotate(0.427)
      rect(-11, 0, 21, 773, paper + 'ce')
      rect(11, 0, 3, 773, '#31677bba')
      c.restore()
    }
  } else if (index === 7) {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = i * 64 + 16 + (j % 2) * 32,
          y = j * 64 + 30
        c.save()
        c.translate(x, y)
        c.rotate(0.74 * i - 0.38 * j)
        for (let k = 0; k < 5; k++) {
          c.rotate(Tau / 5)
          c.beginPath()
          c.ellipse(0, 13, 7, 12, 0, 0, Tau)
          c.fillStyle = j % 3 ? paper + 'd8' : '#ffb1b7e3'
          c.fill()
        }
        dot(0, 0, 4, '#e4ae5c')
        c.restore()
      }
  } else if (index === 8) {
    for (let j = 0; j < 54; j++) {
      rect(0, j * 10, 512, 2, '#45302f65')
      rect(0, j * 10 + 2, 512, 1, paper + 'd3')
      for (let k = 0; k < 16; k++) rect(k * 32 + (j % 2) * 16, j * 10, 5, 9, '#ffefb866')
    }
    for (let x = 31; x < 512; x += 111) {
      rect(x, 0, 8, 512, '#4c6348')
      rect(x - 2, 0, 1, 512, paper)
    }
  } else if (index === 9) {
    for (let j = 0; j < 7; j++)
      for (let k = 0; k < 7; k++) {
        const x = j * 81 + (k % 2) * 40,
          y = k * 81 + 17
        for (let b = 0; b < 12; b++)
          for (let r = 10; r <= 32; r += 7)
            dot(x + r * cos((b * Tau) / 12), y + r * sin((b * Tau) / 12), 2.1, (j + k) % 2 ? paper : '#f7bb67')
        dot(x, y, 4, '#ef8a89')
      }
  } else if (index === 10) {
    // Seabirds and wave crests.
    for (let j = 0; j < 12; j++)
      for (let k = 0; k < 10; k++) {
        const x = k * 61 + (j % 2) * 30,
          y = j * 49 + 10
        c.strokeStyle = j % 2 ? '#a5d5c4' : paper
        c.lineWidth = j % 2 ? 2 : 4
        c.beginPath()
        c.moveTo(x - 23, y)
        c.quadraticCurveTo(x - 11, y - 4, x, y + 10)
        c.quadraticCurveTo(x + 11, y - 4, x + 23, y)
        c.stroke()
      }
  } else if (index === 11) {
    for (let b = 0; b < 12; b++)
      for (let j = 0; j < 7; j++) {
        const x = 77 * j,
          y = 45 * b
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + 39, y + 23)
        c.lineTo(x + 77, y)
        c.strokeStyle = b % 2 ? '#664639' : paper
        c.lineWidth = 11
        c.stroke()
      }
  } else if (index === 12) {
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 10; j++) {
        c.beginPath()
        c.arc(i * 52, j * 52, 35, 0, Tau)
        c.lineWidth = 2.9
        c.strokeStyle = paper + 'b2'
        c.stroke()
        dot(i * 52 + 26, j * 52 + 26, 6, '#dab343')
      }
  } else if (index === 13) {
    for (let n = 0; n < 8; n++) {
      rect(0, n * 64 + 15, 512, 31, '#173d3f72')
      rect(64 * n + 15, 0, 31, 512, '#21484c82')
      rect(0, n * 64 + 3, 512, 2, paper)
      rect(64 * n + 3, 0, 2, 512, paper)
      rect(0, n * 64 + 43, 512, 4, '#f3b45a')
      rect(64 * n + 43, 0, 4, 512, '#f3b45a')
    }
  } else {
    const x = 256,
      y = 256
    for (let r = 34; r < 325; r += 35) {
      c.beginPath()
      c.arc(x, y, r, 0, Tau)
      c.strokeStyle = paper + 'a9'
      c.lineWidth = 3
      c.stroke()
      for (let j = 0; j < r; j++)
        dot(x + (r + 14) * cos((j * Tau) / r), y + (r + 14) * sin((j * Tau) / r), 3, j % 2 ? paper : '#e9b872')
    }
  }
  for (let i = 0; i < 512; i += 4) {
    rect(i, 0, 1, 512, '#1e18301a')
    rect(0, i, 512, 1, '#fff2da26')
  }
  const boundary = contour(index)
  const edge = dye(dark[index % 5])
  for (const [scale, w, col] of [
    [1, 39, edge],
    [0.973, 2, paper],
    [0.944, 2, paper],
    [0.904, 1, paper],
  ]) {
    c.beginPath()
    for (const [x, y] of boundary) c.lineTo(256 + 512 * x * scale, 256 - 512 * y * scale)
    c.closePath()
    c.strokeStyle = col
    c.lineWidth = w
    if (scale === 0.904) c.setLineDash([6, 4])
    c.stroke()
  }
  rect(0, 507, 5, 5, edge)
  return texture(c.canvas)
}

// A small roll-up felt, readable from the open seat on the +Z edge.
// Only public cards go into the texture. Repaint it on a deal, without
// rebuilding the instanced picnic props or allocating a material per rank.
function communityFelt() {
  const c = canvas(768, 384),
    map = texture(c.canvas),
    last = new Int8Array(5).fill(-2)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  function panel(x, y, w, h, r, fill, stroke, width) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
  function show(board) {
    let dirty = false
    for (let i = 0; i < 5; i++) {
      const id = board?.[i] ?? -1
      if (last[i] !== id) dirty = true
      last[i] = id
    }
    if (!dirty) return
    c.clearRect(0, 0, 768, 384)
    panel(4, 4, 760, 376, 58, '#143739', '#efc281', 7)
    panel(16, 16, 736, 352, 47, '#175251', '#b99860', 2)
    c.font = 'bold 24px Georgia, serif'
    c.fillStyle = '#f7d59b'
    c.fillText('♦   H O L D ’ E M   ♦', 384, 58)
    c.fillText('♠     ♥     ♣     ♦', 384, 326)
    for (const [i, id] of last.entries()) {
      c.save()
      c.translate(116 + 134 * i, 192)
      if (id === -1) {
        c.setLineDash([8, 6])
        panel(-59, -84, 118, 168, 12, '#134847', '#83ad94', 3)
      } else {
        panel(-59, -84, 118, 168, 12, '#fff9eb', '#e2c796', 3)
        const suit = Math.floor(id / 13),
          rank = id % 13
        c.fillStyle = suit % 2 ? '#bd2241' : '#142336'
        c.font = 'bold 78px serif'
        c.fillText('♠♥♣♦'[suit], 0, 3)
        c.font = 'bold 46px Georgia, serif'
        for (let j = 0; j < 2; j++) {
          c.fillText(rank === 8 ? '10' : '23456789TJQKA'[rank], -28, -53)
          c.rotate(PI)
        }
      }
      c.restore()
    }
    map.needsUpdate = true
  }
  return { map, show }
}

function radial() {
  const c = canvas(128),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [d, a] of [
    [0, 1],
    [0.25, 0.78],
    [0.55, 0.31],
    [1, 0],
  ])
    g.addColorStop(d, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  return texture(c.canvas)
}

export function makePicnic(group, seed = 0) {
  const sets = [],
    bins = new Map(),
    duskFill = { value: 0 }
  // A small amber bounce from the camping lanterns keeps the printed
  // patterns and snacks readable without a point light per blanket.
  function lit(options, amount) {
    const m = new T.MeshLambertMaterial(options)
    m.customProgramCacheKey = () => 'picnic-' + amount
    m.onBeforeCompile = (shader) => {
      shader.uniforms.picnicFill = duskFill
      shader.fragmentShader =
        'uniform float picnicFill;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    float upLight=.47+.53*max(0.,dot(normal,normalize(vec3(.28,.85,.58))));
    outgoingLight+=diffuseColor.rgb*picnicFill*vec3(1.,.68,.42)*upLight*${amount};
    #include <opaque_fragment>
   `,
        )
    }
    return m
  }
  const solid = lit({}, 0.612)
  const paper = new T.MeshBasicMaterial(),
    shade = radial()
  const glow = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const ao = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity: 0.53 })
  const geometry = {
    box: new T.BoxGeometry(),
    round: new RoundedBoxGeometry(1, 1, 1, 1, 0.174),
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 14),
    taper: new T.CylinderGeometry(0.5, 0.33, 1, 16),
    sphere: new T.SphereGeometry(0.5, 10, 7),
    ring: new T.TorusGeometry(0.444, 0.03, 4, 22),
    wedge: new T.CylinderGeometry(0.5, 0.5, 1, 13, 1, false, PI / 2, PI),
    handle: new T.TorusGeometry(0.44, 0.047, 5, 14, PI),
    plane: new T.PlaneGeometry(1, 1),
  }
  const light = { disk: paper, bulb: paper, square: paper, halo: glow, pool: glow, shadow: ao }
  Object.assign(geometry, {
    disk: geometry.cylinder,
    bulb: geometry.sphere,
    square: geometry.box,
    halo: geometry.plane,
    pool: geometry.plane,
    shadow: geometry.plane,
  })
  for (let i = 0; i < fabrics.length; i++) {
    light['blanket' + i] = lit({ map: blanket(i) }, 0.198)
    geometry['blanket' + i] = clothMesh(i)
  }
  // Store transform hierarchies separately. Only refit the instanced
  // batches while a blanket is unrolling or someone is unpacking.
  function node(parent, x = 0, y = 0, z = 0, yaw = 0) {
    const o = new T.Object3D()
    if (parent) parent.add(o)
    o.position.set(x, y, z)
    o.rotation.y = yaw
    return o
  }
  let makingKit = false
  function part(p, k, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const o = node(p, x, y, z)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.scale.set(w, h, d)
    if (k === 'shadow' || k === 'pool') o.userData.ground = true
    if (makingKit) k = 'kit-' + k
    if (!bins.has(k)) bins.set(k, [])
    bins.get(k).push({ o, color: new T.Color(c) })
  }
  const box = (p, ...v) => part(p, 'box', ...v),
    round = (p, ...v) => part(p, 'round', ...v)
  const disk = (p, c, x, y, z, d, h) => part(p, 'cylinder', c, x, y, z, d, h, d)
  const ball = (p, c, x, y, z, d) => part(p, 'sphere', c, x, y, z, d, d, d)
  const contact = (p, x, z, w, d) => part(p, 'shadow', 0x241528, x, 0.002, z, w, d, 1, -PI / 2)
  const top = (p, key, x, y, z, w, d, yaw = 0) => part(p, key, 0xffffff, x, y, z, w, d, 1, -PI / 2, yaw)

  function lamp(p, i) {
    const c = [0xff702b, 0xffd68a, 0xf7b54a, 0xffa564, 0xffdb9b][i]
    const H = [0.253, 0.23, 0.219, 0.195, 0.277][i],
      r = [0.171, 0.152, 0.162, 0.192, 0.138][i]
    contact(p, 0, 0, 0.37, 0.36)
    part(p, 'pool', c, 0, 0.003, 0, 1.05, 0.94, 1, -PI / 2)
    if (i === 1 || i === 4) {
      const timber = i === 1 ? 0x653932 : 0x293537
      for (const h of [0.022, H - 0.015]) box(p, timber, 0, h, 0, r + 0.021, 0.031, r + 0.021)
      part(p, 'square', c, 0, H * 0.5, 0, r, H - 0.042, r)
      for (const d of [-1, 1])
        for (const e of [-1, 1]) box(p, timber, d * r * 0.483, H * 0.5, e * r * 0.483, 0.014, H - 0.044, 0.014)
      for (const d of [-1, 1]) {
        box(p, timber, 0, H * 0.5, d * r * 0.5, 0.009, H - 0.049, 0.008)
        box(p, timber, d * r * 0.5, H * 0.5, 0, 0.008, H - 0.049, 0.009)
      }
      for (let j = 1; j <= i + 1; j++)
        box(p, timber, 0, 0.038 + (j * (H - 0.072)) / (i + 2), 0, r + 0.008, 0.006, r + 0.008)
    } else {
      const metal = i === 2 ? 0x54807b : 0x352937
      for (const h of [0.022, H - 0.02]) disk(p, metal, 0, h, 0, r * 0.77, 0.043)
      if (i !== 2) {
        part(p, 'bulb', c, 0, H * 0.51, 0, r, H * 0.922, r)
        for (let j = -3; j <= 3; j++)
          disk(p, 0x973928, 0, H * (0.51 + 0.103 * j), 0, r * Math.sqrt(1 - (0.218 * j) ** 2), 0.003)
      } else {
        part(p, 'disk', c, 0, H * 0.5, 0, 0.114, 0.147, 0.114)
        for (const d of [-1, 1]) disk(p, metal, 0.066 * d, H * 0.5, 0, 0.012, 0.167)
        part(p, 'taper', metal, 0, H - 0.045, 0, 0.18, 0.026, 0.18, PI)
      }
    }
    part(p, 'handle', ink, 0, H - 0.006, 0, 0.121, 0.145, 0.121)
    for (const a of [0, PI / 2]) part(p, 'halo', c, 0, 0.138, 0, 0.48, 0.506, 1, 0, a)
  }

  function lunch(p, i) {
    contact(p, 0, 0, 0.39, 0.31)
    const tray = i === 2 ? 0x282639 : i === 4 ? 0xc68643 : ivory
    round(p, tray, 0, 0.02, 0, 0.237, 0.04, 0.16)
    round(p, i === 2 ? coral : 0xbb8f61, 0, 0.039, 0, 0.213, 0.008, 0.14)
    if (i === 0) {
      for (let j = 0; j < 3; j++)
        for (const d of [-1, 1]) {
          const x = (j - 1) * 0.063,
            z = d * 0.031
          ball(p, 0xc06b2b, x, 0.061, z, 0.059)
          part(p, 'sphere', 0x622e21, x, 0.082, z, 0.049, 0.026, 0.047)
          box(p, ivory, x, 0.094, z, 0.045, 0.004, 0.006, 0, 0.28)
          box(p, tea, x - 0.006, 0.097, z, 0.01, 0.005, 0.006)
        }
    } else if (i === 1) {
      for (let j = 0; j < 3; j++) {
        const z = (j - 1) * 0.045
        box(p, bamboo, -0.016, 0.062, z, 0.233, 0.005, 0.005)
        for (let m = -1; m <= 1; m++) ball(p, [tea, ivory, 0xff929e][m + 1], m * 0.044 + 0.024, 0.064, z, 0.044)
      }
    } else if (i === 2) {
      for (const d of [-1, 1]) {
        round(p, ivory, d * 0.052, 0.074, -0.012, 0.071, 0.071, 0.058, 0, 0, 0.785)
        box(p, 0x253937, d * 0.052, 0.064, 0.004, 0.036, 0.043, 0.031)
        ball(p, coral, d * 0.052, 0.105, 0.004, 0.023)
      }
      for (let i = -1; i <= 1; i++) ball(p, tea, 0.028 * i, 0.054, 0.047, 0.026)
    } else if (i === 3) {
      for (let i = -3; i <= 3; i++)
        part(p, 'sphere', i % 2 ? 0xb86829 : 0xd59840, i * 0.026, 0.058, 0, 0.049, 0.042, 0.131, 0.02, 0.169 * i)
      for (let i = 0; i < 9; i++)
        box(p, i % 3 ? tea : coral, 0.069 * sin(i * 5), 0.082, 0.045 * cos(i * 5), 0.026, 0.007, 0.01, 0, i)
    } else {
      for (let i = -2; i <= 2; i++)
        for (const d of [-1, 1]) {
          const x = 0.042 * i,
            z = 0.031 * d
          round(p, ivory, x, 0.063, z, 0.041, 0.046, 0.057)
          round(p, i % 2 ? 0xff8e54 : 0xe45838, x, 0.085, z, 0.044, 0.014, 0.058)
          if (i % 2) box(p, 0x253937, x, 0.09, z, 0.011, 0.009, 0.061)
        }
    }
    if (i !== 1)
      for (const d of [-1, 1]) box(p, bamboo, d * 0.008, 0.013, 0.122 + d * 0.009, 0.223, 0.005, 0.005, 0, 0.133)
  }

  function drinks(p, i) {
    contact(p, 0, 0, 0.357, 0.241)
    if (i === 0 || i === 3) {
      disk(p, base[i], -0.054, 0.101, 0, 0.079, 0.196)
      disk(p, ivory, -0.054, 0.203, 0, 0.076, 0.032)
      disk(p, ink, -0.054, 0.188, 0, 0.08, 0.013)
      disk(p, ivory, -0.054, 0.041, 0, 0.081, 0.011)
    } else {
      disk(p, 0x81b8bf, -0.054, 0.076, 0, 0.068, 0.152)
      part(p, 'taper', 0xa7d6e3, -0.054, 0.16, 0, 0.068, 0.036, 0.068, PI)
      disk(p, base[i], -0.054, 0.187, 0, 0.036, 0.019)
      disk(p, base[i], -0.054, 0.078, 0, 0.071, 0.072)
      disk(p, ivory, -0.054, 0.063, 0, 0.072, 0.012)
    }
    part(p, 'taper', ivory, 0.047, 0.051, 0.024, 0.087, 0.103, 0.087)
    disk(p, base[(i + 2) % 5], 0.047, 0.056, 0.024, 0.082, 0.046)
    disk(p, 0x773c28, 0.047, 0.103, 0.024, 0.08, 0.003)
    disk(p, coral, 0.057, 0.137, 0.012, 0.007, 0.081)
  }
  function luggage(p, i) {
    const col = base[i],
      edge = dark[i]
    contact(p, 0, 0, 0.6, 0.526)
    if (i === 0 || i === 4) {
      // Insulated cooler or clasp-top lunch pail.
      round(p, col, 0, 0.107, 0, 0.297, 0.209, 0.201)
      round(p, ivory, 0, 0.216, 0, 0.309, 0.048, 0.208)
      for (const d of [-1, 1]) {
        box(p, edge, 0.139 * d, 0.154, 0, 0.019, 0.159, 0.031)
        box(p, edge, 0.092 * d, 0.19, 0.102, 0.031, 0.048, 0.014)
      }
      if (i === 0) part(p, 'handle', edge, 0, 0.236, 0, 0.174, 0.143, 0.133)
      else {
        round(p, edge, 0, 0.25, 0, 0.178, 0.029, 0.032)
        box(p, ivory, 0, 0.092, 0.099, 0.279, 0.011, 0.009)
        part(p, 'sphere', ivory, 0, 0.135, 0.103, 0.069, 0.072, 0.011)
      }
    } else if (i === 2) {
      part(p, 'taper', bamboo, 0, 0.113, 0, 0.34, 0.216, 0.225)
      for (let j = 0; j < 8; j++)
        part(
          p,
          'cylinder',
          j % 2 ? 0xb47642 : 0xd09953,
          0,
          0.036 + 0.026 * j,
          0,
          0.245 + 0.014 * j,
          0.019,
          0.158 + 0.009 * j,
        )
      for (const d of [-1, 1]) part(p, 'handle', 0xa06335, 0, 0.212, 0.067 * d, 0.221, 0.24, 0.164)
      for (let j = -1; j <= 1; j++) ball(p, j === 0 ? 0xffb133 : coral, j * 0.071, 0.226, 0, 0.084)
    } else {
      const wide = i === 1 ? 0.252 : 0.311
      round(p, col, 0, 0.124, 0, wide, 0.248, 0.156)
      round(p, edge, 0, 0.226, 0, wide * 0.98, 0.052, 0.151)
      round(p, edge, 0, 0.042, 0, wide * 1.016, 0.083, 0.159)
      for (const d of [-1, 1]) {
        part(p, 'handle', ivory, 0, 0.239, d * 0.057, 0.159, 0.183, 0.108)
        for (const e of [-1, 1]) box(p, ivory, d * 0.071, 0.147, e * 0.078, 0.026, 0.181, 0.009)
      }
      if (i === 3) round(p, ivory, 0, 0.13, 0.083, 0.192, 0.084, 0.011)
      else part(p, 'sphere', ivory, 0, 0.13, 0.083, 0.079, 0.079, 0.009)
    }
  }
  function trinkets(p, i) {
    const col = base[(i + 2) % 5]
    contact(p, 0, 0, 0.347, 0.224)
    if (i === 0 || i === 3) {
      // Open compact, powder puff and lipstick.
      disk(p, col, 0, 0.012, 0.03, 0.088, 0.022)
      disk(p, 0xf4cba2, 0, 0.024, 0.03, 0.074, 0.006)
      part(p, 'cylinder', col, 0, 0.057, -0.03, 0.088, 0.009, 0.088, 1.25)
      part(p, 'cylinder', 0xbbd3dd, 0, 0.058, -0.024, 0.076, 0.006, 0.076, 1.25)
      disk(p, ink, -0.084, 0.026, 0.01, 0.024, 0.051)
      disk(p, 0xf6bc52, -0.084, 0.055, 0.01, 0.02, 0.019)
      disk(p, coral, -0.084, 0.072, 0.01, 0.014, 0.016)
      disk(p, ivory, 0.082, 0.008, 0.02, 0.061, 0.013)
    } else if (i === 1 || i === 4) {
      // Uchiwa with a bamboo handle and spokes.
      box(p, bamboo, -0.018, 0.008, 0, 0.31, 0.009, 0.012)
      part(p, 'cylinder', col, 0.048, 0.015, 0, 0.194, 0.008, 0.165)
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.233
        box(p, ivory, -0.033 + 0.066 * cos(a), 0.02, 0.066 * sin(a), 0.127, 0.002, 0.003, 0, -a)
      }
      disk(p, ivory, 0.079, 0.023, 0, 0.079, 0.004)
      disk(p, coral, 0.079, 0.026, 0, 0.049, 0.003)
    } else {
      round(p, ink, 0, 0.013, 0, 0.152, 0.027, 0.086)
      round(p, 0x5f95a4, 0, 0.027, 0, 0.138, 0.004, 0.069)
      round(p, ivory, -0.021, 0.03, 0.012, 0.078, 0.002, 0.012)
      for (let j = 0; j < 3; j++) disk(p, [ivory, coral, tea][j], -0.051 + j * 0.03, 0.03, -0.012, 0.017, 0.004)
    }
  }

  function table(p, i) {
    const { map, show } = communityFelt(),
      key = 'holdem' + i
    light[key] = lit({ map, alphaTest: 0.5 }, 0.52)
    geometry[key] = geometry.plane
    contact(p, 0, 0, 0.79, 0.49)
    top(p, key, 0, 0.006, 0, 0.64, 0.32)

    // Face-down deck and striped counters sit between the four knee lanes.
    const deck = node(p, -0.225, 0, -0.234, 0.14)
    contact(deck, 0, 0, 0.147, 0.175)
    round(deck, ivory, 0, 0.016, 0, 0.074, 0.032, 0.106)
    round(deck, 0x25416a, 0, 0.033, 0, 0.064, 0.003, 0.096)
    box(deck, 0xf4c56c, 0, 0.035, 0, 0.025, 0.002, 0.025, 0, PI / 4)
    const chips = (x, z, c, count) => {
      contact(p, x, z, 0.1, 0.1)
      for (let j = 0; j < count; j++) {
        disk(p, c, x, j * 0.009 + 0.004, z, 0.048, 0.008)
        disk(p, ivory, x, j * 0.009 + 0.008, z, 0.046, 0.0015)
      }
      disk(p, c, x, count * 0.009, z, 0.04, 0.003)
      disk(p, ivory, x, count * 0.009 + 0.002, z, 0.026, 0.002)
    }
    chips(0.222, -0.217, coral, 4)
    chips(0.281, -0.223, 0x266e96, 6)
    chips(0.245, -0.274, 0xefaf3d, 2)
    chips(-0.256, 0.218, 0x266e96, 3)
    chips(-0.199, 0.23, coral, 2)
    chips(0.232, 0.231, 0xefaf3d, 4)
    chips(0.289, 0.217, coral, 1)
    return show
  }

  // Props each fit within a 35 cm square. Offset the lid, cap or handle
  // on the individual models, then scatter the whole object on the cloth.
  function treats(p, i) {
    contact(p, 0, 0, 0.39, 0.32)
    if (i === 0) {
      // Three wedges of watermelon on an enamel plate.
      disk(p, ink, 0, 0.012, 0, 0.263, 0.018)
      disk(p, ivory, 0, 0.024, 0, 0.246, 0.012)
      for (let j = -1; j <= 1; j++) {
        const slice = node(p, 0, 0, 0.054 * j, j * 0.098)
        for (const [r, col, d] of [
          [0.099, 0x345d36, 0.041],
          [0.092, 0xb4d27b, 0.044],
          [0.085, 0xe34651, 0.046],
        ]) {
          part(slice, 'wedge', col, 0, 0.041, 0, r * 2, d, r * 2, PI / 2)
        }
        for (let k = -1; k <= 1; k++) part(slice, 'sphere', ink, k * 0.036, 0.081, 0, 0.006, 0.011, 0.048)
      }
    } else if (i === 1) {
      // Paper bag, candied apple and striped straw.
      round(p, 0xca995e, -0.036, 0.114, 0, 0.152, 0.209, 0.108)
      for (const d of [-1, 1]) part(p, 'handle', ink, -0.036, 0.212, 0.037 * d, 0.084, 0.121, 0.085)
      box(p, ivory, -0.036, 0.143, 0.055, 0.139, 0.044, 0.004)
      box(p, 0xe6414e, -0.036, 0.139, 0.058, 0.077, 0.021, 0.004)
      disk(p, bamboo, 0.112, 0.099, 0.006, 0.01, 0.19)
      ball(p, 0xd6333b, 0.112, 0.178, 0.006, 0.118)
      ball(p, ivory, 0.138, 0.202, 0.054, 0.014)
    } else if (i === 2) {
      // Two cups of kakigori.
      for (const d of [-1, 1]) {
        part(p, 'taper', ivory, 0.082 * d, 0.059, 0.027 * d, 0.139, 0.108, 0.139)
        disk(p, 0x2e808d, 0.082 * d, 0.074, 0.027 * d, 0.133, 0.03)
        ball(p, ivory, 0.082 * d, 0.125, 0.027 * d, 0.135)
        part(p, 'sphere', d > 0 ? 0x7dba5f : 0xe95164, 0.082 * d, 0.151, 0.027 * d, 0.124, 0.105, 0.131)
        part(p, 'cylinder', ivory, 0.113 * d, 0.187, 0.027 * d, 0.009, 0.13, 0.009, 0, 0, -d * 0.21)
      }
    } else if (i === 3) {
      // Pair of sparkling yuzu cups with lemon slices.
      for (const d of [-1, 1]) {
        disk(p, 0xf8c54b, 0.069 * d, 0.083, 0, 0.108, 0.153)
        disk(p, ivory, 0.069 * d, 0.16, 0, 0.113, 0.014)
        disk(p, 0x16644e, 0.069 * d, 0.195, 0, 0.009, 0.121)
        part(p, 'cylinder', ivory, 0.069 * d, 0.137, 0.054, 0.063, 0.018, 0.063, PI / 2)
        part(p, 'cylinder', 0xffd343, 0.069 * d, 0.137, 0.058, 0.054, 0.02, 0.054, PI / 2)
      }
    } else {
      // Tea service on a lacquered tray.
      round(p, 0x722e31, 0, 0.018, 0, 0.304, 0.031, 0.194)
      part(p, 'sphere', 0x203f44, -0.054, 0.089, 0, 0.153, 0.121, 0.129)
      disk(p, 0x389587, -0.054, 0.152, 0, 0.091, 0.022)
      ball(p, ink, -0.054, 0.172, 0, 0.027)
      part(p, 'handle', bamboo, -0.053, 0.122, 0, 0.141, 0.211, 0.141)
      part(p, 'taper', 0x294a51, 0.024, 0.111, 0, 0.019, 0.082, 0.019, 0, 0, -0.78)
      for (const d of [-1, 1]) {
        part(p, 'taper', ivory, 0.099, 0.066, 0.043 * d, 0.079, 0.066, 0.079)
        disk(p, tea, 0.099, 0.098, 0.043 * d, 0.064, 0.004)
      }
    }
  }
  function keepsake(p, i) {
    contact(p, 0, 0, 0.4, 0.257)
    if (i === 0) {
      // Instant camera with twin developing prints.
      round(p, ink, -0.054, 0.061, -0.034, 0.176, 0.112, 0.073)
      round(p, ivory, -0.054, 0.079, -0.03, 0.169, 0.038, 0.072)
      part(p, 'cylinder', ink, -0.069, 0.055, 0.013, 0.092, 0.051, 0.092, PI / 2)
      part(p, 'cylinder', 0x5483a8, -0.069, 0.055, 0.042, 0.066, 0.013, 0.066, PI / 2)
      box(p, ivory, -0.054, 0.07, 0.049, 0.01, 0.008, 0.004)
      disk(p, coral, -0.111, 0.121, -0.034, 0.024, 0.01)
      for (let j = 0; j < 2; j++) {
        const a = node(p, 0.075 + j * 0.047, 0.006 + j * 0.004, 0.045, -0.32 + j * 0.521)
        box(a, ivory, 0, 0, 0, 0.081, 0.003, 0.119)
        box(a, j ? 0x42758f : 0xe0806c, 0, 0.002, 0.009, 0.07, 0.001, 0.079)
      }
    } else if (i === 1) {
      // Little bear from the toy stand.
      const fur = 0xd29858
      part(p, 'sphere', fur, 0, 0.106, 0, 0.159, 0.185, 0.138)
      ball(p, fur, 0, 0.232, 0, 0.182)
      for (const s of [-1, 1]) {
        ball(p, fur, s * 0.069, 0.289, 0, 0.067)
        ball(p, fur, s * 0.081, 0.056, 0.037, 0.096)
        ball(p, fur, s * 0.083, 0.141, 0.029, 0.063)
        ball(p, ink, s * 0.036, 0.238, 0.084, 0.015)
        part(p, 'sphere', coral, s * 0.023, 0.148, 0.065, 0.053, 0.033, 0.031)
      }
      part(p, 'sphere', ivory, 0, 0.201, 0.081, 0.077, 0.062, 0.04)
      ball(p, ink, 0, 0.212, 0.104, 0.022)
    } else if (i === 2) {
      // Tin radio.
      round(p, 0x568885, 0, 0.077, 0, 0.219, 0.144, 0.089)
      part(p, 'handle', ink, 0, 0.148, 0, 0.131, 0.089, 0.126)
      part(p, 'cylinder', ivory, -0.044, 0.077, 0.047, 0.097, 0.009, 0.097, PI / 2)
      part(p, 'cylinder', ink, -0.044, 0.077, 0.053, 0.083, 0.009, 0.083, PI / 2)
      for (let j = 0; j < 5; j++) box(p, ivory, -0.044, 0.046 + 0.015 * j, 0.06, 0.069, 0.005, 0.007)
      box(p, ink, 0.053, 0.112, 0.046, 0.078, 0.021, 0.01)
      for (const x of [0.029, 0.078]) part(p, 'cylinder', bamboo, x, 0.053, 0.052, 0.034, 0.013, 0.034, PI / 2)
    } else if (i === 3) {
      // Folded festival map and a pocket guide.
      box(p, ivory, 0, 0.006, 0, 0.226, 0.012, 0.146)
      for (let j = 0; j < 3; j++) {
        box(p, base[j], -0.069 + j * 0.073, 0.014, 0.019, 0.065, 0.005, 0.089)
        for (let k = 0; k < 3; k++) box(p, ink, -0.07 + j * 0.073, 0.015, -0.036 - k * 0.013, 0.05, 0.004, 0.003)
      }
      const q = node(p, 0.049, 0.03, 0.033, 0.235)
      round(q, ivory, 0, 0, 0, 0.107, 0.022, 0.162)
      box(q, 0x207b8e, 0, 0.013, 0, 0.108, 0.004, 0.164)
      disk(q, coral, 0, 0.018, 0.025, 0.056, 0.006)
      box(q, ivory, 0, 0.018, -0.026, 0.082, 0.004, 0.01)
    } else {
      // A pair of festival yo-yo balloons with loops.
      for (const s of [-1, 1]) {
        const q = node(p, s * 0.077, 0, 0.012 * s, 0.4 * s)
        ball(q, s === 1 ? 0x328cc5 : 0xf5567d, 0, 0.078, 0, 0.146)
        part(q, 'ring', ivory, 0, 0.079, 0, 0.158, 0.154, 0.078, 1.16, 0, 0.53)
        part(q, 'ring', 0xffff6b, 0, 0.079, 0, 0.153, 0.153, 0.058, 1.56, 0, 0.54)
        disk(q, ink, 0, 0.151, 0, 0.018, 0.021)
        part(q, 'ring', ivory, 0, 0.18, 0, 0.039, 0.056, 0.06)
      }
    }
  }
  const floor = 0.056
  const random = randomize(seed ^ 0x648529e),
    choose = (n) => Math.floor(random() * n)
  function shuffle(items) {
    for (let j = items.length - 1; j > 0; j--) {
      const k = choose(j + 1)
      ;[items[k], items[j]] = [items[j], items[k]]
    }
    return items
  }
  const patterns = shuffle(fabrics.map((_, j) => j))
  // An open-top insulated carrier with a hinged flap and webbing handles.
  // Keep the carrier in its own instance batches so walking does not upload
  // every lantern, tassel, lunch box and cup in the park each frame.
  function carrier(i, kind, side, layout, pattern) {
    makingKit = true
    const bag = node(null)
    const wall = base[kind],
      trim = dark[kind]
    const strap = [ivory, bamboo, 0xd1ded6, ink][i % 4]
    round(bag, trim, 0, 0.028, 0, 0.312, 0.055, 0.484)
    round(bag, ink, 0, 0.068, 0, 0.283, 0.076, 0.441)
    for (const d of [-1, 1]) {
      round(bag, wall, d * 0.143, 0.17, 0, 0.026, 0.281, 0.476)
      round(bag, trim, 0, 0.17, 0.225 * d, 0.295, 0.279, 0.029)
      round(bag, trim, d * 0.144, 0.301, 0, 0.028, 0.023, 0.476)
      for (const e of [-1, 1]) {
        box(bag, strap, d * 0.156, 0.142, e * 0.14, 0.006, 0.278, 0.032)
        ball(bag, bamboo, d * 0.157, 0.267, e * 0.14, 0.018)
      }
      round(bag, trim, 0.157 * d, 0.138, 0, 0.029, 0.152, 0.236)
      round(bag, strap, 0.174 * d, 0.179, 0, 0.007, 0.037, 0.094)
      if (i % 2) round(bag, wall, 0, 0.124, 0.248 * d, 0.212, 0.146, 0.047)
    }
    const lid = node(bag, 0.152 * side, 0.308, 0)
    round(lid, trim, -0.152 * side, 0, 0, 0.315, 0.022, 0.487)
    round(lid, wall, -0.152 * side, 0.01, 0, 0.292, 0.021, 0.453)
    round(lid, bamboo, -0.312 * side, -0.014, 0.064, 0.013, 0.046, 0.029)
    const handle = node(lid, -0.152 * side, 0.016, 0)
    for (const d of [-1, 1]) {
      round(handle, strap, 0, 0.057, 0.102 * d, 0.032, 0.147, 0.019, -0.64 * d)
    }
    round(handle, trim, 0, 0.117, 0, 0.033, 0.032, 0.132)
    makingKit = false
    const roll = node(layout)
    part(roll, 'cylinder', fabrics[pattern], 0, 0, 0, 0.142, 1, 0.142, 0, 0, PI / 2)
    for (const d of [-1, 1]) {
      part(roll, 'cylinder', ivory, d * 0.47, 0, 0, 0.144, 0.028, 0.144, 0, 0, PI / 2)
      part(roll, 'cylinder', trim, d * 0.5, 0, 0, 0.085, 0.004, 0.085, 0, 0, PI / 2)
    }
    return { bag, lid, handle, roll, side }
  }
  function arrangement(x, z, i, lawn) {
    const layout = node(null, x, floor, z),
      kind = lawn ? i : choose(5)
    const pattern = lawn ? [0, 6, 13][i] : patterns[i % patterns.length]
    const shape = pattern % 5
    if (!lawn) layout.rotation.y = angleAt(i)
    const { width, depth, count } = lawn ? { width: 2.72, depth: 2.72, count: 4 } : matInfo(i)
    const blanket = node(layout)
    const tint = lawn ? 0xffffff : [0xffffff, 0xcae4fc, 0xffd7bc, 0xebc5db][Math.floor(i / patterns.length) % 4]
    part(blanket, 'blanket' + pattern, tint, 0, 0, 0, width, lawn ? 0.005 : floor, depth)
    for (const d of [-1, 1]) {
      if (shape === 0) {
        if (pattern === 10)
          part(blanket, 'cylinder', dark[kind], d * (width * 0.5 - 0.023), 0.018, 0, 0.052, depth, 0.052, PI / 2)
        else
          for (let j = -8; j <= 8; j++)
            box(
              blanket,
              j % 3 ? ivory : base[kind],
              d * (width * 0.5 + 0.018),
              -0.002,
              (j * depth) / 18,
              0.063,
              0.006,
              0.011,
            )
      } else if (shape === 1) {
        for (let j = -1; j <= 1; j++)
          round(blanket, ivory, d * width * 0.481, 0.005, j * depth * 0.215, 0.029, 0.012, depth * 0.197)
      }
    }
    const showBoard = lawn ? table(blanket, i) : null
    if (lawn) {
      for (let j = 0; j < 4; j++) contact(blanket, 0.83 * sin((j * PI) / 2), 0.83 * cos((j * PI) / 2), 0.63, 0.79)
      drinks(node(blanket, 0.88, 0, 0.89, 0.35), kind)
      lunch(node(blanket, -0.894, 0, 0.87, 0.754), kind)
      luggage(node(blanket, -0.85, 0, -0.83, -0.197), kind)
      trinkets(node(blanket, 0.899, 0, -0.86, 0.376), kind)
    }
    const pieces = []
    let kit
    if (!lawn) {
      // Shoes and knees extend towards the sea. Keep the middle and side
      // seating lanes clear, especially in the four-person U formation.
      for (const [x, z] of matSeats(i)) contact(blanket, x, z, 0.666, 0.625)
      const [u, v] = matSeats(i)[0]
      const flip = count % 2 ? (choose(2) ? 1 : -1) : -Math.sign(u)
      kit = { ...carrier(i, kind, flip, layout, pattern), u, v, width, depth }
      // The carrier kneels at the edge of this fan. Keep dishes within
      // reach and out of the other guests' knees and resting feet.
      const free = [
        [-0.323, -0.468],
        [0.342, -0.49],
        [0, -0.591],
        [0.412, -0.151],
        [-0.213, -0.758],
        [0.22, -0.759],
        [-0.484, -0.707],
      ]
      if (count === 1) free.length = 4
      if (count === 2) free.length = 5
      if (count === 4) {
        // Front corner sitters use the two outside lanes.
        free[0] = [-0.28, -0.47]
        free[6] = [0.501, -0.69]
      }
      const make = (build, slot, variant) => {
        const [tx, tz] = slot
        const a = (random() - 0.5) * (build === trinkets ? 1.04 : 0.385)
        const p = node(layout, u + tx * flip + 0.021 * (random() - 0.5), 0, v + tz + 0.026 * (random() - 0.5), a)
        build(p, variant)
        const h = build === lamp ? 0.238 : build === luggage ? 0.225 : build === drinks ? 0.116 : 0.063
        pieces.push({ p, x: p.position.x, z: p.position.z, angle: a, h })
      }
      const corners = shuffle(free.splice(0, 2))
      make(lamp, corners.pop(), kind)
      if (count >= 2 && random() < 0.75) make(luggage, corners.pop(), choose(5))
      const slots = shuffle([...free, ...corners])
      const variants = [
        drinks,
        random() < 0.5 ? lunch : treats,
        ...shuffle([trinkets, keepsake, lunch, treats, drinks]),
      ]
      const n = Math.min(slots.length, count + choose(2) + (count < 3 ? 0 : 1))
      const used = new Map()
      for (let j = 0; j < n; j++) {
        const build = variants[j]
        let variant = choose(5)
        if (used.get(build) === variant) variant = (variant + 1 + choose(4)) % 5
        used.set(build, variant)
        make(build, slots[j], variant)
      }
    }
    sets.push({ layout, blanket, lawn, showBoard, pieces, kit, i, last: -1 })
  }
  mats.forEach(([x, z], i) => arrangement(x, z, i, false))
  lawns.forEach(([x, z], i) => arrangement(x, z, i, true))
  const batches = [],
    carried = []
  for (const [name, arr] of bins) {
    const key = name.replace(/^kit-/, '')
    const mesh = new T.InstancedMesh(geometry[key], light[key] || solid, arr.length)
    mesh.name = 'Picnic · ' + name
    mesh.count = 0
    mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    if (name === key) batches.push([mesh, arr])
    else carried.push([mesh, arr])
  }

  function refit(list) {
    for (const [mesh, arr] of list) {
      let count = 0
      for (const { o, color } of arr) {
        let parent = o
        while (parent && parent.visible) parent = parent.parent
        if (parent) continue
        mesh.setColorAt(count, color)
        mesh.setMatrixAt(count++, o.matrixWorld)
      }
      mesh.count = count
      mesh.visible = count > 0
      if (!count) continue
      mesh.instanceColor.needsUpdate = mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }
  function deploy(set, party, stage) {
    const { layout, kit, blanket, pieces } = set
    const { bag, lid, handle, roll, side, u, v, width, depth } = kit
    const host = party?.host
    bag.visible = !!(stage > 0 || (host?.visible && !host.cabin && host.state !== 'off'))
    if (!bag.visible) return

    const yaw = layout.rotation.y,
      c = cos(yaw),
      s = sin(yaw)
    // Work in metres in the blanket frame. The carrier enters and leaves
    // with the same case. Only the first descent and final lift move it.
    const lower = stage > 0.13 ? 1 : smoothstep(host.seat, 0, 1)
    const open = smoothstep(stage, 0.095, 0.141) * (1 - smoothstep(stage, 0.955, 1))
    const spread = smoothstep(stage, 0.211, 0.311)
    const bx = u - side * 0.425,
      bz = v - 0.056
    const swing = host.walk * cos(host.step) * side * (1 - lower)
    const carryX = side * (0.193 + 0.17 * host.height)
    const carryZ = 0.035 - 0.074 * swing
    const turn = host.yaw - yaw - PI
    const base = lerp(0.851 * host.height - 0.441 - 0.032 * swing * swing, floor * spread, lower)
    const gx = lerp(host.x + cos(host.yaw) * carryX + sin(host.yaw) * carryZ, party.x + c * bx + s * bz, lower)
    const gz = lerp(host.z + cos(host.yaw) * carryZ - sin(host.yaw) * carryX, party.z + c * bz - s * bx, lower)
    bag.position.set(gx, base, gz)
    bag.rotation.set(0.065 * swing, yaw + PI + Math.atan2(sin(turn), cos(turn)) * (1 - lower), 0, 'YXZ')
    lid.rotation.z = -side * 1.843 * open
    handle.rotation.z = -side * 1.459 * smoothstep(stage, 0.079, 0.119)
    bag.updateMatrixWorld(true)

    // Arms and props use the same target. The inverse sequence also works
    // for a direct seek into dispersal, with no timers or deferred callbacks.
    const move = (x, y, z) => ({ x: party.x + c * x + s * z, y: y + floor * spread, z: party.z + c * z - s * x })
    const work = {
      side,
      lower,
      spread,
      stage,
      grasp: true,
      hand: { x: gx, y: base + 0.441, z: gz },
    }
    if (stage < 1) host.campWork = work
    if (stage <= 0.079) return
    const reach = (x, y, z, across = 0, grasp = false) => {
      work.hand = move(x, y, z)
      work.across = across
      work.grasp = grasp
    }
    const flap = smoothstep(stage, 0.079, 0.141)
    reach(bx + side * 0.128 * sin(PI * flap), 0.441 - 0.236 * flap, bz)
    const rise = smoothstep(stage, 0.141, 0.164)
    const push = smoothstep(stage, 0.158, 0.211)
    const unroll = smoothstep(stage, 0.212, 0.295)
    const radius = 0.071 * (1 - 0.9 * spread)
    const rx = lerp(lerp(bx, u, push), 0, unroll)
    const rz = lerp(lerp(bz, v - 0.471, push), -depth / 2, spread)
    const ry = lerp(0.102 + 0.332 * rise, radius, smoothstep(stage, 0.175, 0.211)) - floor * (1 - spread)
    roll.visible = stage > 0.141 && stage < 0.311
    roll.position.set(rx, ry, rz)
    roll.scale.set(lerp(0.403, width * 0.95, unroll), radius / 0.071, radius / 0.071)
    roll.rotation.set(unroll * 10, ((1 - push) * PI) / 2, 0, 'YXZ')
    blanket.visible = spread > 0
    // The trailing edge remains under the knees as the roll opens towards
    // the sea. Widen the folded cloth before extending it to full length.
    const back = lerp(v - 0.471, depth / 2, smoothstep(stage, 0.211, 0.256))
    blanket.position.set(rx, 0, (back + rz) / 2)
    blanket.scale.set(lerp(0.399 / width, 1, unroll), 1, Math.max(0.0001, (back - rz) / depth))
    if (stage > 0.141 && stage < 0.315) {
      const backToBag = smoothstep(stage, 0.226, 0.315)
      reach(
        lerp(rx - 0.11 * side * push, bx, backToBag),
        lerp(ry + 0.072 + floor * (1 - spread), 0.169, backToBag) + 0.137 * sin(PI * backToBag),
        lerp(Math.max(v - 0.68, rz), bz, backToBag),
        push * (1 - backToBag),
        true,
      )
    }
    const progress = ((stage - 0.315) * pieces.length) / 0.64
    for (const [index, { p, x, z, angle, h }] of pieces.entries()) {
      const t = progress - index
      p.visible = t > 0
      if (!p.visible) continue
      const out = smoothstep(t, 0, 0.224)
      const place = smoothstep(t, 0.198, 0.642)
      const end = smoothstep(t, 0.409, 0.667)
      const x0 = lerp(bx, x, place),
        z0 = lerp(bz, z, place)
      const y0 = (0.065 + 0.266 * out) * (1 - end) + 0.058 * sin(PI * place)
      // A compact bundle fits below the rim. It has its full dimensions
      // before leaving the bag. Light pools and contact shadows stay down.
      p.scale.setScalar(lerp(0.48, 1, smoothstep(t, 0.029, 0.209)))
      p.position.set(x0, y0, z0)
      p.rotation.y = lerp(PI / 2, angle, place)
      for (const o of p.children) if (o.userData.ground) o.visible = end >= 0.99
      if (t <= 1) {
        const reset = smoothstep(t, 0.667, 1)
        const gripHeight = lerp(0.104, h, out)
        reach(
          lerp(x0, bx, reset),
          lerp(y0 + gripHeight, 0.169, reset) + 0.232 * sin(PI * reset),
          lerp(z0, bz, reset),
          place * (1 - reset),
          t < 0.67,
        )
      }
    }
    if (stage >= 0.955) {
      const shut = smoothstep(stage, 0.955, 1)
      reach(bx - side * 0.17 * sin(PI * shut), 0.169 + 0.174 * shut + 0.124 * sin(PI * shut), bz)
    }
    const latch =
      stage < 0.141
        ? smoothstep(stage, 0.079, 0.095) * (1 - smoothstep(stage, 0.119, 0.141))
        : smoothstep(stage, 0.955, 0.972) * (1 - smoothstep(stage, 0.988, 1))
    if (latch > 0) {
      const tab = new T.Vector3(-0.312 * side, -0.014, 0.064).applyMatrix4(lid.matrixWorld)
      for (const axis of ['x', 'y', 'z']) work.hand[axis] = lerp(work.hand[axis], tab[axis], latch)
    }
  }
  return function updatePicnic(life, t, day) {
    const clock = life.time
    let changed = false,
      carrying = false
    for (const a of life.actors) if (a.campWork) a.campWork = null
    for (const set of sets) {
      const { layout, lawn, i } = set
      const party = life.party[i]
      let stage
      if (lawn) {
        stage = 0
        let board
        for (const a of life.actors) {
          if (!a.visible || a.pose !== 'cards' || a.slot?.mat !== i) continue
          stage = 1
          if (a.holdemBoard?.length) {
            board = a.holdemBoard
            break
          }
        }
        if (stage) set.showBoard(board)
      } else {
        stage = party ? Math.max(0, Math.min(1 - party.packing, (clock - party.since) / party.openTime)) : 0
        if (party) party.spread = smoothstep(stage, 0.211, 0.311)
        const active = stage === 0 && party?.host?.visible
        if (active || set.last !== stage || (stage > 0 && stage < 1) || (stage === 0 && set.kit.bag.visible)) {
          deploy(set, party, stage)
          carrying = true
        }
      }
      if (stage === set.last) continue
      changed = true
      set.last = stage
      layout.visible = stage > 0.141
      if (layout.visible) layout.updateMatrixWorld(true)
    }
    if (changed) refit(batches)
    if (carrying) refit(carried)
    const dusk = 1 - day
    duskFill.value = dusk
    glow.opacity = (0.059 + 0.371 * dusk) * (0.96 + 0.04 * sin(3.6 * t))
  }
}
