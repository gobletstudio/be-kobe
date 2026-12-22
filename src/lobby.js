import { floors, liftPlan, besideLift } from './hotel-plan.js'
import * as T from 'three'
import { deskX, reception } from './hotel-people.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { canvas, texture, randomize } from './surfaces.js'
import { lang } from './i18n.js'

const guide = {
  cn: ['当前位置    YOU ARE HERE', '正面玄关  /  RECEPTION', '海景餐厅  /  ALL FLAGS', '3F  海景餐厅  •  TERRACE DINING'],
  en: ['YOU ARE HERE', 'MAIN ENTRANCE  /  RECEPTION', 'OCEAN VIEW DINING  /  ALL FLAGS', '3F  OCEAN VIEW  •  TERRACE DINING'],
  jp: ['現在地    YOU ARE HERE', '正面玄関  /  フロント', '海のレストラン  /  ALL FLAGS', '3F  海のレストラン  •  TERRACE DINING'],
}[lang]

const { sin, cos, PI, hypot } = Math
const tau = PI * 2
const edgeX = 16.375,
  fl = -49
const atrX = -7.4,
  atrZ = fl / 2
const [left, right, back, front] = [atrX - 5.25, atrX + 5.25, -44.3, -4.7]
const loungeBays = [-10.1, -38.9]
const windowBays = [-7.9, -19.55, -33.1, -43]
const V = (x, y, z) => new T.Vector3(x, y, z)

// Paint the inlaid stone, rugs and baked pools of light in metres.
// Shadows are added to the same map as each furnishing is installed.
function lobbyFloor(rng) {
  const c = canvas(2048, 3072)
  c.scale(2048 / 36, 3072 / 54)
  c.translate(18, 51)
  c.fillStyle = '#d4bf9f'
  c.fillRect(-18, -51, 36, 54)
  c.save()
  c.rotate(PI / 4)
  for (let i = -59; i < 17; i++)
    for (let j = -59; j < 19; j++) {
      const x = i * 0.86,
        z = j * 0.86
      c.fillStyle = 'hsl(38, 31%, ' + (72 + rng() * 5) + '%)'
      c.fillRect(x + 0.007, z + 0.007, 0.849, 0.849)
      c.fillStyle = 'rgba(81,52,22,.16)'
      c.fillRect(x, z, 0.85, 0.009)
      c.fillRect(x, z, 0.009, 0.85)
      for (let k = 0; k < 2; k++) {
        c.beginPath()
        const h = z + 0.44 * rng()
        c.moveTo(x, h)
        c.bezierCurveTo(x + 0.39, h - 0.06, x + 0.38, h + 0.13, x + 0.85, h + rng() * 0.28)
        c.strokeStyle = k ? 'rgba(105,85,62,.047)' : 'rgba(255,252,232,.15)'
        c.lineWidth = 0.006 + rng() * 0.016
        c.stroke()
      }
      if (!(i % 2 || j % 2)) {
        c.fillStyle = '#b0936b'
        c.fillRect(x - 0.052, z - 0.052, 0.104, 0.104)
      }
    }
  c.restore()
  for (const x of [2.15, 5.65, left, right, -5.38, 10.02]) {
    for (const [v, w, t] of [
      [-0.075, 0.15, '#b09570'],
      [-0.04, 0.08, '#e4d1af'],
      [-0.012, 0.024, '#a98963'],
    ]) {
      c.fillStyle = t
      c.fillRect(x + v, fl, w, -fl)
    }
  }
  // Branch the brass inlay at reception and the lift lobby. The compass
  // roundel is baked into the floor finish, so it cannot flicker or trip a guest.
  c.save()
  for (const z of [-14.87, -24.57, -31.92]) {
    for (const [w, col] of [
      [0.115, '#a48156'],
      [0.077, '#ead8b5'],
      [0.02, '#b99a65'],
    ]) {
      c.fillStyle = col
      c.fillRect(-5.39, z - w / 2, 15.41, w)
    }
  }
  c.translate(atrX, atrZ)
  for (const [r, col] of [
    [2.99, '#a38761'],
    [2.94, '#f4e8cd'],
    [2.85, '#725a4d'],
    [2.8, '#29555c'],
    [2.59, '#c49d69'],
    [2.54, '#ede1c8'],
  ]) {
    c.fillStyle = col
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.fill()
  }
  for (let i = 0; i < 64; i++) {
    c.rotate(tau / 64)
    c.beginPath()
    c.moveTo(-0.103, 2.696)
    c.lineTo(0, 2.779)
    c.lineTo(0.103, 2.696)
    c.lineTo(0, 2.617)
    c.fillStyle = i % 2 ? '#cfaa69' : '#f7e7c0'
    c.fill()
  }
  c.restore()
  function pool(x, z, rx, rz, col = 'rgba(53,27,14,.63)', r = 0) {
    c.save()
    c.translate(x, z)
    c.rotate(-r)
    c.scale(rx, rz)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, col)
    g.addColorStop(1, col.replace(/,[^,]+\)$/, ',0)'))
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  function rug(x, z, w, d) {
    c.save()
    c.translate(x, z)
    c.scale(w / 2, d / 2)
    for (const [a, t] of [
      [1, '#655036'],
      [0.979, '#f7e8c5'],
      [0.965, '#534539'],
      [0.95, '#133655'],
    ]) {
      c.fillStyle = t
      c.fillRect(-a, -a, a * 2, a * 2)
    }
    c.beginPath()
    c.rect(-0.95, -0.95, 1.9, 1.9)
    c.clip()
    for (let i = -17; i < 20; i++) {
      c.strokeStyle = i % 3 ? '#244969' : '#49768a'
      c.lineWidth = 0.019
      c.beginPath()
      for (let j = -1; j <= 1.01; j += 0.02) c.lineTo(j, i * 0.076 + 0.17 * sin(4 * j + i * 0.46))
      c.stroke()
    }
    c.scale(Math.min(d / w, 1), Math.min(w / d, 1))
    for (const [a, t] of [
      [0.93, '#14425f'],
      [0.87, '#65b3ad'],
      [0.85, '#efe1c7'],
      [0.81, '#ad9262'],
      [0.79, '#e1c9a3'],
    ]) {
      c.beginPath()
      c.arc(0, 0, a, 0, tau)
      c.fillStyle = t
      c.fill()
    }
    // Coral inlay and sprays of petals over a midnight, wave-patterned field.
    for (let i = 0; i < 88; i++) {
      c.save()
      c.rotate(2.39996 * i)
      c.translate(0.68 * Math.sqrt(rng()), 0)
      c.rotate(rng() * PI)
      c.beginPath()
      c.moveTo(-0.067, 0)
      c.bezierCurveTo(-0.013, -0.055, 0.033, -0.03, 0.07, 0)
      c.bezierCurveTo(0.033, 0.038, -0.031, 0.06, -0.067, 0)
      c.fillStyle = ['#c58070', '#e6a588', '#f8d9bc', '#d99974', '#ca705f'][i % 5]
      c.fill()
      c.restore()
    }
    c.restore()
  }
  for (const z of loungeBays) rug(atrX, z, 7.55, 7.25)
  for (const z of windowBays) rug(13, z, 5.45, 6.8)
  for (const z of [-18.2, -37.4]) rug(7.59, z, 4.5, 6.8)
  for (let i = -1.4; i >= fl; i -= 3.45) {
    for (const x of [-11, -4, 4, 8, 13]) pool(x, i, 2.6, 2.8, 'rgba(255,238,193,.45)')
    for (const s of [-1, 1]) pool(s * edgeX, i, 4.6, 4, 'rgba(231,242,247,.53)')
  }
  return { pool, c }
}

export function makeLobby() {
  const group = new T.Group(),
    blocks = [],
    seats = [],
    rng = randomize(30297)
  group.name = '3F · Oriental Atrium Lounge'
  const { pool, c: floor } = lobbyFloor(rng)
  const gold = 0xc49957,
    shine = 0xf0d293,
    cream = 0xe1cda8,
    chalk = 0xf7edda,
    dark = 0x342526,
    wood = 0x835038,
    navy = 0x183c4a,
    lamp = 0xfff5ce,
    slate = 0x3d3940,
    sea = 0x2b7780,
    pale = 0xdabf96,
    inlay = 0x997251
  const body = new T.MeshBasicMaterial({ vertexColors: true })
  // Local coordinates keep the warm ceiling spill tied to the lamps when
  // this assembly is rotated to match the short side of the hotel.
  body.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vLobby;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLobby=(instanceMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 vLobby;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float z = vLobby.z;
      float x = vLobby.x;
      float y = vLobby.y;
      float height = smoothstep(.0,1.5,y);
      float central = smoothstep(-13.6,-12.,x)*(1.-smoothstep(-2.8,-1.8,x));
      vec2 pool=vec2(sin(1.18*x),sin(1.39*(z+1.8)));
      float k=.59+.2*height+.29*exp(-dot(pool,pool)*2.);
      k+=.12*central+.13*smoothstep(12.,16.,abs(x));
      // Wash of warm light on the capitals and under the cornices.
      float arch=sin((y-.155)*.855);
      k+=.38*exp(-arch*arch*15.)*height*central;
      float atReception=exp(-.17*(x-8.)*(x-8.))*(1.-smoothstep(3.2,4.5,abs(z+8.13)));
      k+=.46*atReception*exp(-2.*(y-1.5)*(y-1.5));
      diffuseColor.rgb*=vec3(k*1.015,k,k*.965);
    `,
      )
  }
  const light = new T.MeshBasicMaterial()
  const glass = new T.MeshBasicMaterial({
    color: 0x5ca5b9,
    transparent: true,
    opacity: 0.088,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const batches = new Map()

  let transform = new T.Matrix4()
  function at(x, z, a, fn) {
    const before = transform
    transform = before.clone().multiply(new T.Matrix4().makeRotationY(a).setPosition(x, 0, z))
    fn()
    transform = before
  }
  const matrix = new T.Matrix4(),
    quat = new T.Quaternion(),
    rot = new T.Euler(),
    scale = new T.Vector3(),
    pos = new T.Vector3()
  // Soft baked light makes the room independent of the exterior sun direction.
  function instance(geom, x, y, z, w, h, d, col, ay = 0, ax = 0, az = 0, mat = body) {
    if (!batches.has(geom)) batches.set(geom, new Map())
    const batch = batches.get(geom)
    if (!batch.has(mat)) batch.set(mat, { matrices: [], colors: [] })
    const { matrices, colors } = batch.get(mat)
    quat.setFromEuler(rot.set(ax, ay, az, 'YXZ'))
    matrix
      .compose(pos.set(x, y, z), quat, scale.set(w, h, d))
      .premultiply(transform)
      .toArray(matrices, matrices.length)
    const tint = new T.Color(col)
    if (mat === body) {
      const f = 0.89 + 0.09 * cos(matrix.elements[12] * 2.1) * cos(matrix.elements[14] * 1.43)
      tint.multiplyScalar(f)
    }
    tint.toArray(colors, colors.length)
  }
  const cube = new T.BoxGeometry(),
    soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.19),
    oval = new T.SphereGeometry(1, 8, 5),
    bud = new T.OctahedronGeometry(1),
    pipe = new T.CylinderGeometry(1, 1, 1, 4, 1, true)
  const box = (...a) => instance(cube, ...a),
    cushion = (...a) => instance(soft, ...a)
  const ball = (x, y, z, rx, ry, rz, col, angle = 0, a = 0, b = 0) =>
    instance(oval, x, y, z, rx, ry, rz, col, angle, a, b)
  const glow = (x, y, z, rx, ry, rz, col = lamp) => instance(oval, x, y, z, rx, ry, rz, col, 0, 0, 0, light)
  const bar = (x, y, z, w, h, d, col = lamp, a = 0) => box(x, y, z, w, h, d, col, a, 0, 0, light)
  const cyls = new Map()
  function cyl(x, y, z, r, h, col, ratio = 1, n = 16, mat = body) {
    const key = ratio + ':' + n
    if (!cyls.has(key)) cyls.set(key, new T.CylinderGeometry(ratio, 1, 1, n))
    instance(cyls.get(key), x, y, z, r, h, r, col, 0, 0, 0, mat)
  }
  function rod(x0, y0, z0, x1, y1, z1, r, col) {
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0
    instance(
      pipe,
      (x1 + x0) / 2,
      (y1 + y0) / 2,
      (z1 + z0) / 2,
      r,
      hypot(dx, dy, dz),
      r,
      col,
      Math.atan2(dx, dz),
      Math.atan2(hypot(dx, dz), dy),
    )
  }
  function block(x, z, w, d, shade = true) {
    const p = V(x, 0, z).applyMatrix4(transform),
      e = transform.elements
    const hx = (Math.abs(e[0]) * w + Math.abs(e[8]) * d) * 0.5,
      hz = (Math.abs(e[2]) * w + Math.abs(e[10]) * d) * 0.5
    blocks.push([p.x - hx, p.x + hx, p.z - hz, p.z + hz])
    if (shade) {
      pool(p.x, p.z, w * 0.83 + 0.44, d * 0.83 + 0.44, 'rgba(61,33,16,.57)', Math.atan2(e[8], e[0]))
      pool(p.x, p.z, w * 0.67 + 0.13, d * 0.67 + 0.13, 'rgba(26,17,12,.56)', Math.atan2(e[8], e[0]))
    }
  }
  function face(points, mat, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        points.flatMap((p) =>
          V(...p)
            .applyMatrix4(transform)
            .toArray(),
        ),
        3,
      ),
    )
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex([0, 1, 2, 0, 2, 3])
    group.add(new T.Mesh(g, mat))
  }
  function signPainter(head, sub, back, fg) {
    const scale = head.includes('O R I E N T') ? 4 : 2
    const c = canvas(1024 * scale, 256 * scale)
    c.scale(scale, scale)
    if (back) {
      c.fillStyle = back
      c.fillRect(0, 0, 1024, 256)
    }
    c.textAlign = 'center'
    c.fillStyle = fg
    c.font = 'bold 104px Georgia, "Yu Mincho", serif'
    c.fillText(head, 512, sub ? 121 : 166, 940)
    if (sub) {
      c.strokeStyle = fg
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(120, 161)
      c.lineTo(904, 161)
      c.stroke()
      c.font = '42px "Segoe UI","Microsoft YaHei",sans-serif'
      c.fillText(sub, 512, 220, 950)
    }
    return new T.MeshBasicMaterial({
      map: texture(c.canvas),
      transparent: !back,
      depthWrite: !!back,
      side: T.DoubleSide,
    })
  }
  function sign(x, y, z, w, mat, a = 0) {
    at(x, z, a, () =>
      face(
        [
          [-w * 0.5, y - w * 0.125, 0],
          [w * 0.5, y - w * 0.125, 0],
          [w * 0.5, y + w * 0.125, 0],
          [-w * 0.5, y + w * 0.125, 0],
        ],
        mat,
      ),
    )
  }
  const wallMap = canvas(256, 512)
  const g = wallMap.createLinearGradient(0, 0, 0, 512)
  for (const [t, v] of [
    [0, '#a58b6c'],
    [0.12, '#e1c9a2'],
    [0.48, '#dac5a5'],
    [0.88, '#bfab91'],
    [1, '#8a755f'],
  ])
    g.addColorStop(t, v)
  wallMap.fillStyle = g
  wallMap.fillRect(0, 0, 256, 512)
  const spot = wallMap.createRadialGradient(128, 125, 10, 128, 125, 130)
  spot.addColorStop(0, '#fff2cba1')
  spot.addColorStop(1, '#fff5d300')
  wallMap.fillStyle = spot
  wallMap.fillRect(0, 0, 256, 512)
  wallMap.strokeStyle = '#927956'
  wallMap.lineWidth = 2
  wallMap.strokeRect(0, 0, 256, 512)
  wallMap.strokeStyle = '#fbe7bf'
  wallMap.strokeRect(2, 1, 252, 508)
  const wall = new T.MeshBasicMaterial({ map: texture(wallMap.canvas) })
  // All internal wall panels face local +z.
  function panelling(x, z, w, a = 0, y = 0, h = 3.83) {
    at(x, z, a, () => {
      const count = Math.max(1, Math.round(w / 2.14))
      for (let i = 0; i < count; i++)
        box(-w * 0.5 + ((i + 0.5) * w) / count, y + h * 0.5, -0.065, w / count, h, 0.13, chalk, 0, 0, 0, wall)
      box(0, y + 0.13, 0.016, w, 0.26, 0.045, inlay)
      box(0, y + 0.27, 0.027, w, 0.041, 0.068, shine)
      box(0, y + h - 0.21, 0.02, w, 0.11, 0.061, chalk)
      box(0, y + h - 0.03, 0.061, w, 0.13, 0.151, cream)
      if (!y) block(0, 0, w, 0.15, false)
    })
  }

  // There is a real opening in the glazing for the pair of sliding doors.
  function glassBay(w) {
    box(0, 1.87, 0, w, 3.7, 0.06, 0xffffff, 0, 0, 0, glass)
    box(0, 0.08, 0, w, 0.16, 0.13, inlay)
    box(0, 0.17, 0, w, 0.035, 0.142, shine)
    box(0, 3.61, 0, w, 0.41, 0.28, cream)
    box(0, 3.38, 0, w, 0.06, 0.14, gold)
    box(0, 2.76, 0, w, 0.036, 0.088, 0xbcae99)
    block(0, 0, w, 0.119, false)
  }
  function mullion(x) {
    box(x, 1.83, 0, 0.073, 3.64, 0.11, slate)
    box(x - 0.025, 1.83, 0, 0.016, 3.64, 0.12, 0xf4e5bd)
    box(x + 0.018, 1.83, 0, 0.022, 3.64, 0.12, 0xa39582)
  }
  for (const [a, b] of [
    [-edgeX, 2.2],
    [5.8, edgeX],
  ]) {
    const n = Math.ceil((b - a) / 2.55)
    at((a + b) * 0.5, 0, 0, () => {
      glassBay(b - a)
      for (let i = 0; i <= n; i++) mullion((b - a) * (i / n - 0.5))
      box(0, 1.11, 0, b - a, 0.105, 0.072, 0xdfd6bb)
      for (let k = -1; k < 2; k++) box(0, 1.12 + k * 0.082, 0, b - a, 0.01, 0.08, shine)
    })
  }
  box(4, 3.25, 0, 3.6, 1.25, 0.24, pale)
  for (const x of [2.11, 5.89]) {
    box(x, 1.91, 0, 0.17, 3.82, 0.36, inlay)
    box(x, 1.91, 0.19, 0.137, 3.82, 0.048, shine)
    box(x, 1.91, -0.19, 0.137, 3.82, 0.048, shine)
  }
  box(4, 2.7, 0, 3.91, 0.18, 0.43, gold)
  bar(4, 2.618, 0, 3.54, 0.01, 0.32)
  sign(
    4,
    3.13,
    0.127,
    3.34,
    signPainter('O R I E N T A L', 'K O B E    M E R I K E N   P A R K   •   3 F', null, '#423427'),
  )
  sign(4, 3.13, -0.127, 2.2, signPainter('E X I T', '正面玄関   /   MERIKEN PARK', null, '#493528'), PI)
  for (const side of [-1, 1])
    at(side * edgeX, atrZ, (-side * PI) / 2, () => {
      glassBay(-fl)
      const n = 20
      for (let j = 1; j <= n; j++) mullion(fl / 2 - (j * fl) / n)
      box(0, 3.19, 0.13, -fl, 0.39, 0.12, 0xa59279)
      box(0, 3.002, 0.195, -fl, 0.054, 0.04, dark)
      bar(0, 3.341, 0.198, -fl, 0.019, 0.023)
    })
  // The two landing door leaves slide behind the existing jambs. Enclose the
  // lift on three sides only and leave the whole threshold to the moving cab.
  panelling(liftPlan.left - 0.13, -28.56, 3.12, -PI / 2)
  panelling(liftPlan.right + 0.13, -28.56, 3.12, PI / 2)
  panelling(2.8, -30.25, liftPlan.right - liftPlan.left + 0.26, PI)
  for (const x of [liftPlan.left - 0.13, liftPlan.right + 0.13]) {
    box(x, 1.91, -27, 0.064, 3.82, 0.118, gold)
    box(x, 1.91, -30.12, 0.081, 3.82, 0.081, gold)
  }
  // A pair of wall-mounted maps, each oriented to the viewer. Their floor
  // plans use the same bay and shaft coordinates as the collision layout.
  for (const s of [-1, 1]) {
    const x = s < 0 ? liftPlan.left - 0.13 : liftPlan.right + 0.13
    at(x, (liftPlan.front + liftPlan.back) / 2, (s * PI) / 2, () => {
      const c = canvas(824, 924)
      c.fillStyle = '#163740'
      c.fillRect(0, 0, 824, 924)
      c.strokeStyle = '#dabc88'
      c.lineWidth = 2
      c.strokeRect(17, 17, 790, 890)
      c.fillStyle = '#ffe0a6'
      c.font = 'bold 52px Georgia'
      c.fillText('3F    /    L O B B Y   G U I D E', 69, 91)
      c.save()
      c.translate(412, 395)
      c.scale(14.5, 14.5)
      c.rotate((s * PI) / 2)
      c.translate(0, 24.5)
      const plan = (x, z, w, d, col) => {
        c.fillStyle = col
        c.fillRect(x - w * 0.5, z - d * 0.5, w, d)
      }
      plan(0, -24.5, edgeX * 2, 49, '#ecdcb8')
      plan(atrX, atrZ, right - left, front - back, '#d3b88c')
      plan(4, -0.7, 3.6, 1.4, '#b97445')
      plan(0, -48.3, 7, 1.4, '#b97445')
      plan(2.8, -28.56, liftPlan.right - liftPlan.left, 3.12, '#695145')
      plan(8, -8.13, 2, 9, '#695145')
      for (const z of windowBays) plan(13, z, 5.45, 6.8, '#a3bcb2')
      for (const z of loungeBays) plan(atrX, z, 7.55, 7.25, '#a3bcb2')
      const dot = (x, z, r, col) => {
        c.fillStyle = col
        c.beginPath()
        c.arc(x, z, r, 0, tau)
        c.fill()
      }
      dot(atrX, atrZ, 2.36, '#427581')
      dot(x + s * 0.78, -28.56, 1.15, '#fff3da')
      dot(x + s * 0.78, -28.56, 0.86, '#b34433')
      c.restore()
      c.fillStyle = '#ee806c'
      c.beginPath()
      c.arc(76, 686, 9, 0, tau)
      c.fill()
      c.font = '24px "Yu Gothic","Microsoft YaHei", sans-serif'
      c.fillStyle = '#f4dfb5'
      c.fillText(guide[0], 99, 695, 675)
      c.font = 'bold 32px "Yu Gothic","Microsoft YaHei", sans-serif'
      const directions = guide.slice(1, 3)
      if (s < 0) directions.reverse()
      c.fillText('←    ' + directions[0], 63, 773, 692)
      c.fillText('→    ' + directions[1], 63, 848, 692)
      box(0, 1.636, 0.043, 1.44, 1.61, 0.078, wood)
      box(0, 1.636, 0.087, 1.387, 1.56, 0.021, gold)
      face(
        [
          [-0.674, 0.88, 0.1],
          [0.674, 0.88, 0.1],
          [0.674, 2.392, 0.1],
          [-0.674, 2.392, 0.1],
        ],
        new T.MeshBasicMaterial({ map: texture(c.canvas) }),
      )
      box(0, 2.601, 0.122, 0.836, 0.073, 0.244, gold)
      bar(0, 2.557, 0.181, 0.768, 0.017, 0.114)
    })
  }
  // Behind the reception counter, mirror-finish piers and a low credenza
  // separate check-in from the bay-facing seats.
  panelling(10.145, -8.13, 10.12, PI / 2)
  for (const z of [-13.15, -3.11]) box(10.006, 1.89, z, 0.309, 3.78, 0.112, inlay)
  for (const [x0, x1, z0, z1] of [
    [left, right, front, 0],
    [left, right, fl, back],
    [-edgeX, left, fl, 0],
    ...besideLift(right, edgeX, fl, 0),
  ])
    box((x0 + x1) / 2, 3.89, (z0 + z1) / 2, x1 - x0, 0.17, z1 - z0, 0xf1e4ca)
  function cove(x, z, w, d, y = 3.8) {
    for (const s of [-1, 1]) {
      box(x + (s * w) / 2, y - 0.118, z, 0.19, 0.22, d + 0.19, cream)
      box(x, y - 0.118, z + (s * d) / 2, w - 0.18, 0.22, 0.19, cream)
      bar(x + s * (w / 2 - 0.119), y - 0.1, z, 0.053, 0.07, d - 0.25)
      bar(x, y - 0.1, z + s * (d / 2 - 0.119), w - 0.25, 0.07, 0.053)
      box(x + (s * w) / 2, y - 0.23, z, 0.24, 0.04, d + 0.24, chalk)
      box(x, y - 0.23, z + (s * d) / 2, w - 0.22, 0.04, 0.24, chalk)
    }
  }
  cove(4.05, -13.5, 3.67, 24.58)
  cove(2.95, -39.5, 7.72, 16.8)
  cove(atrX, -2.34, 9.39, 3.22)
  cove(atrX, -46.66, 9.39, 3.22)
  for (const z of windowBays) cove(13, z, 5.28, 7.54)
  cove(-14.52, atrZ, 2.51, 46.8)
  // Recessed fixtures expose only the downward face. Draw flat disks rather
  // than two overlapping, fully capped cylinders for every lamp.
  const spotDisc = new T.CircleGeometry(1, 10).rotateX(PI / 2)
  function downlight(x, z, y = 3.79) {
    instance(spotDisc, x, y - 0.013, z, 0.105, 1, 0.105, gold)
    instance(spotDisc, x, y - 0.018, z, 0.087, 1, 0.087, 0xfff4d8, 0, 0, 0, light)
  }
  for (let z = -1.8; z >= fl; z -= 2.26) {
    for (const x of [-15.1, -13.88, -0.74, 2.86, 5.17, 7.21, 9.23, 12.57, 14.65])
      if (x < liftPlan.left || x > liftPlan.right || z < liftPlan.back || z > liftPlan.front) downlight(x, z)
    if (z < back || z > front) for (const x of [-11, -8.61, -6.2, -3.8]) downlight(x, z)
  }
  // The actual lift well carries the two gallery returns. No wall, beam or
  // slab occupies the cars' envelope, even between the served landings.
  const topLanding = floors[1] - floors[0]
  const coreHeight = topLanding - 3.81 - 0.04 // stop below the 12F hall carpet
  const shaftX = (liftPlan.left + liftPlan.right) / 2
  const shaftZ = (liftPlan.back + liftPlan.front) / 2
  const throat = liftPlan.right - liftPlan.left
  const sDepth = liftPlan.front - liftPlan.back
  for (const x of [liftPlan.left - 0.08, liftPlan.right + 0.08])
    box(x, 3.81 + coreHeight / 2, shaftZ, 0.16, coreHeight, sDepth, 0xcdb491)
  for (const z of [liftPlan.back - 0.08, liftPlan.front + 0.08])
    box(shaftX, 3.81 + coreHeight / 2, z, throat + 0.32, coreHeight, 0.16, 0xcab397)

  const ring = new T.TorusGeometry(1, 0.034, 4, 18)

  const spindle = new T.CylinderGeometry(1, 1, 1, 4, 1, true)
  const rows = [back + 0.23, -36.18, -28.42, -20.58, -12.82, front - 0.23]
  const low = 3.975,
    high = 7.55,
    roof = 11.08,
    span = 2.65
  const jog = right - 1.6,
    z0 = liftPlan.back - 1.92,
    z1 = liftPlan.front + 1.92
  const west = left - span,
    east = right + span,
    south = back - span,
    north = front + span

  // Existing ground-ceiling slab is the first floor of the gallery. Keep the
  // four corners open for through circulation. A short 1.95m-wide bypass
  // cantilevers around the lift core on both levels.
  for (const [a, b, c, d] of [
    [west, left, south, north],
    [left, right, south, back],
    [left, right, front, north],
    ...besideLift(right, east, south, north),
  ])
    box((a + b) * 0.5, high - 0.125, (c + d) * 0.5, b - a, 0.25, d - c, 0xd9c39f)
  for (const y of [low, high]) {
    box((jog + right) * 0.5, y - 0.125, shaftZ, right - jog, 0.25, z1 - z0, 0xe1cda8)
    for (const z of [z0 + 0.49, z1 - 0.49]) downlight((jog + right) * 0.5, z, y - 0.25)
  }
  for (const [a, b, c, d] of besideLift(west - 0.2, east + 0.2, south - 0.2, north + 0.2))
    box((a + b) / 2, roof + 0.1, (c + d) / 2, b - a, 0.2, d - c, 0xead7bb)

  // Doors are recessed only on the deep, hotel side. The narrow flank and
  // the ends of the gallery are finished walls with oak and lit display bays.
  const paintings = ['#a55e48', '#416976', '#598577', '#966840'].map((ink, index) => {
    const c = canvas(384, 240)
    const r = randomize(356 + index)
    const sky = c.createLinearGradient(0, 0, 0, 240)
    sky.addColorStop(0, ink)
    sky.addColorStop(0.57, '#f8d4a4')
    sky.addColorStop(0.58, '#416368')
    sky.addColorStop(1, ink)
    c.fillStyle = sky
    c.fillRect(0, 0, 384, 240)
    c.fillStyle = '#fbe2b0'
    c.beginPath()
    c.arc(76 + index * 69, 88, 33, 0, tau)
    c.fill()
    for (let band = 0; band < 3; band++) {
      c.beginPath()
      c.moveTo(0, 139)
      for (let x = 0; x <= 384; x += 4)
        c.lineTo(
          x,
          90 +
            band * 19 +
            (0.9 - 0.29 * band) * (25 * sin(x * 0.04 + band + index) + 10 * sin(x * 0.09 + band) + 9 * r()),
        )
      c.lineTo(384, 139)
      c.fillStyle = ['#a09177', '#666d63', '#274654'][band]
      c.fill()
    }
    for (let i = 0; i < 290; i++) {
      c.fillStyle = i % 2 ? '#efc88e6f' : '#2d536284'
      c.fillRect(r() * 384, 139 + r() * 101, 1 + r() * 24, 1 + r() * 2)
    }
    return new T.MeshBasicMaterial({ map: texture(c.canvas) })
  })
  function corridor(x, z, w, a, doors = false) {
    at(x, z, a, () => {
      const count = Math.max(1, Math.round(w / 4.5)),
        pitch = w / count
      for (const y of [low, high]) {
        const ceiling = y === low ? high - 0.25 : roof
        const h = ceiling - y
        const panel = (u, width) => {
          box(u, y + h / 2, -0.075, width, h, 0.15, 0xf3dfbd, 0, 0, 0, wall)
          box(u, y + 0.103, 0.012, width, 0.206, 0.037, 0x7a5341)
          box(u, y + 0.219, 0.026, width, 0.026, 0.057, shine)
        }
        box(0, ceiling - 0.112, 0.062, w, 0.21, 0.17, cream)
        bar(0, ceiling - 0.2, 0.155, w, 0.033, 0.024, 0xffedc0)
        for (let i = 0; i < count; i++) {
          const u = (i + 0.5 - count * 0.5) * pitch
          if (doors) {
            for (const s of [-1, 1]) {
              panel(u + (s * (pitch + 1.32)) / 4, (pitch - 1.32) / 2)
              box(u + s * 0.64, y + 1.16, -0.07, 0.112, 2.32, 0.245, 0x714430)
              box(u + s * 0.575, y + 1.12, -0.112, 0.034, 2.24, 0.106, gold)
            }
            box(u, y + 1.115, -0.192, 1.16, 2.23, 0.081, 0x714236)
            box(u, y + 1.25, -0.141, 0.948, 1.61, 0.035, wood)
            box(u + 0.438, y + 1.014, -0.104, 0.167, 0.046, 0.13, shine)
            box(u, y + 2.277, -0.066, 1.172, 0.124, 0.23, wood)
            box(u, y + 2.344, 0.002, 1.464, 0.05, 0.127, shine)
            box(u, y + (2.34 + h) * 0.5, -0.075, 1.32, h - 2.34, 0.15, 0xdcc7a7)
          } else {
            panel(u, pitch)
            box(u, y + 1.64, 0.043, pitch * 0.49, 1.47, 0.082, 0x715144)
            box(u, y + 1.64, 0.092, pitch * 0.465, 1.37, 0.022, 0xf8e9d0)
            box(
              u,
              y + 1.64,
              0.11,
              pitch * 0.409,
              1.135,
              0.022,
              0xffffff,
              0,
              0,
              0,
              paintings[(i + (y === low ? 0 : 2)) % paintings.length],
            )
          }
          for (const s of [-1, 1]) {
            const l = u + s * pitch * 0.341
            box(l, y + 1.814, 0.038, 0.141, 0.68, 0.082, 0x946e41)
            bar(l, y + 1.827, 0.121, 0.101, 0.464, 0.095, 0xffedc4)
            downlight(u + s * pitch * 0.235, 1.26, ceiling)
          }
        }
      }
    })
  }
  corridor(west, atrZ, north - south, PI / 2)
  corridor(atrX, north, east - west + 0.3, PI)
  corridor(atrX, south, east - west + 0.3, 0)
  for (const [a, b] of [
    [south, liftPlan.back - 0.16],
    [liftPlan.front + 0.16, north],
  ])
    corridor(east, (a + b) / 2, b - a, -PI / 2, true)
  at(liftPlan.left - 0.161, shaftZ, -PI / 2, () => {
    for (const y of [low, high]) {
      box(0, y + 1.66, 0.012, sDepth, 3.32, 0.024, 0x815c44)
      for (let i = -11; i <= 11; i++) box(i * 0.131, y + 1.66, 0.042, 0.051, 3.32, 0.058, 0xbc9564)
      for (const s of [-1, 1]) {
        bar(s * 1.55, y + 1.66, 0.077, 0.047, 3.32, 0.049, 0xffedc0)
        downlight(s * 0.834, 1.06, y === low ? high - 0.25 : roof)
      }
    }
  })

  // Each guard begins and ends on a column or a newel. Oak coping over a
  // brass rail, a raised stone kerb and a continuous recessed edge light.
  function rail(x, z, w, a) {
    at(x, z, a, () => {
      for (const y of [low, high]) {
        box(0, y - 0.315, -0.1, w, 0.588, 0.302, 0xd0b38f)
        box(0, y - 0.567, 0.052, w, 0.044, 0.058, gold)
        box(0, y - 0.615, -0.017, w, 0.069, 0.223, cream)
        bar(0, y - 0.654, -0.045, w - 0.03, 0.024, 0.068, 0xffebbf)
        box(0, y - 0.119, 0.054, w, 0.052, 0.061, pale)
        box(0, y + 0.013, -0.022, w, 0.123, 0.207, chalk)
        box(0, y + 1.072, -0.04, w, 0.068, 0.106, 0x693d30)
        box(0, y + 0.931, -0.04, w, 0.032, 0.068, shine)
        box(0, y + 0.182, -0.04, w, 0.039, 0.057, cream)
        const n = Math.max(1, Math.round(w / 1.76))
        const m = Math.ceil(w / n / 0.129)
        for (let i = 0; i <= m * n; i++) {
          const u = (i / (m * n) - 0.5) * w
          if (i % m === 0) {
            box(u, y + 0.53, -0.04, 0.077, 1.04, 0.077, 0xd1b889)
            box(u, y + 1.009, -0.04, 0.093, 0.054, 0.093, gold)
          } else instance(spindle, u, y + 0.548, -0.04, 0.024, 0.98, 0.024, chalk, PI / 4)
        }
      }
    })
  }
  rail(atrX, front, right - left - 0.7, PI)
  rail(atrX, back, right - left - 0.7, 0)
  for (const x of [left, right]) {
    const a = x === left ? PI / 2 : -PI / 2
    for (let i = 1; i < rows.length; i++) {
      let start = rows[i - 1] + 0.376,
        end = rows[i] - 0.376
      if (x === right && i === 2) end = z0
      if (x === right && i === 3) start = z1
      rail(x, (start + end) / 2, end - start, a)
    }
  }
  rail(jog, shaftZ, z1 - z0, -PI / 2)
  rail((jog + right) / 2, z0, right - jog, PI)
  rail((jog + right) / 2, z1, right - jog, 0)
  for (const y of [low, high])
    for (const z of [z0, z1]) {
      box(jog, y - 0.298, z, 0.19, 0.725, 0.19, cream)
      box(jog, y + 0.579, z, 0.168, 1.056, 0.168, gold)
      box(jog, y + 1.097, z, 0.186, 0.067, 0.186, wood)
    }

  // Diffusing panels sit below the sealed roof as an electric light ceiling.
  // Their frames and the supporting cross-beams follow the column grid.
  cove(atrX, atrZ, 9.26, front - back - 1.24, roof - 0.011)
  const ceilingMap = canvas(128, 128)
  const wash = ceilingMap.createRadialGradient(64, 64, 3, 64, 64, 85)
  wash.addColorStop(0, '#fff7dc')
  wash.addColorStop(0.78, '#f2e6c9')
  wash.addColorStop(1, '#d4c19e')
  ceilingMap.fillStyle = wash
  ceilingMap.fillRect(0, 0, 128, 128)
  const diffuser = new T.MeshBasicMaterial({ map: texture(ceilingMap.canvas) })
  for (let i = 1; i < rows.length; i++) {
    const z = (rows[i] + rows[i - 1]) * 0.5
    const length = rows[i] - rows[i - 1]
    if (i > 1) {
      const reach = rows[i - 1] === -28.42 ? 0.5 : 0
      box(atrX + reach / 2, roof - 0.136, rows[i - 1], 10.2 + reach, 0.27, 0.33, cream)
      box(atrX + reach / 2, roof - 0.276, rows[i - 1], 10 + reach, 0.041, 0.382, chalk)
    }
    const d = length - 2.4
    box(atrX, roof - 0.065, z, 5.69, 0.13, d + 0.31, 0xa47e57)
    box(atrX, roof - 0.119, z, 5.49, 0.08, d + 0.13, 0xd2b180)
    for (let k = -1; k <= 1; k++)
      for (let j = -1; j <= 1; j++)
        box(
          atrX + k * 1.8,
          roof - 0.157,
          z + (j * d) / 3,
          1.759,
          0.037,
          d / 3 - 0.041,
          0xffffff,
          0,
          0,
          0,
          diffuser,
        )
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) downlight(atrX + s * 3.69, z + k * 2.23, roof)
  }

  const leaves = [],
    leafRGB = []
  function triangle(a, b, c, col) {
    const tint = new T.Color(col)
    for (const p of [a, b, c]) {
      pos.copy(p).applyMatrix4(transform)
      leaves.push(pos.x, pos.y, pos.z)
      leafRGB.push(tint.r, tint.g, tint.b)
    }
  }
  function palm(x, z, h, r) {
    cyl(x, 0.32, z, 0.286, 0.64, pale, 1.35)
    cyl(x, 0.6, z, 0.382, 0.07, shine)
    cyl(x, 0.636, z, 0.354, 0.019, dark)
    cyl(x, (h + 0.5) / 2, z, 0.125, h - 0.5, 0x67412c, 0.71, 10)
    for (let j = 0.72; j < h; j += 0.117) {
      const a = j * 23
      for (const b of [a, a + PI])
        instance(
          bud,
          x + 0.083 * cos(b),
          j,
          z + 0.083 * sin(b),
          0.106,
          0.108,
          0.084,
          j % 1 > 0.44 ? 0x966638 : 0xa07743,
          a,
        )
    }
    for (let i = 0; i < 20; i++) {
      const a = 2.39996 * i
      const gap = (dx, dz) =>
        Math.min(
          (dx > 0 ? right - x : x - left) / Math.max(0.05, Math.abs(dx)),
          (dz > 0 ? front - z : z - back) / Math.max(0.05, Math.abs(dz)),
        )
      const limit = h > 3 ? gap(cos(a), sin(a)) : 1.12
      const len = Math.min((0.72 + rng() * 0.36) * r, limit * 0.89)
      const rise = (0.4 + rng() * 0.84) * r
      const drop = (0.48 + rng() * 0.92) * r
      const p = (u, v = 0, w = 0) =>
        V(x + len * u * cos(a) - v * sin(a), h + rise * u - drop * u * u + w, z + len * u * sin(a) + v * cos(a))
      const color = [0x225e45, 0x3c7646, 0x649347, 0x405f39, 0x89a04e][i % 5]
      for (let j = 0; j < 5; j++) rod(...p(j * 0.2).toArray(), ...p((j + 1) * 0.2).toArray(), 0.012, 0x576637)
      for (let j = 1; j < 15; j++) {
        const u = j / 15
        for (const s of [-1, 1]) {
          const b = Math.sin(u * PI) * (0.21 + rng() * 0.06) * r
          const outer = p(u + 0.132, b * s, -b * 1.21)
          triangle(p(u - 0.06), p(u + 0.035, 0.034 * s), outer, color)
          triangle(p(u + 0.035, 0.034 * s), p(u + 0.046), outer, i % 2 ? 0x184131 : 0x375a39)
        }
      }
    }
    block(x, z, 0.662, 0.662)
  }
  function flowers(x, y, z, s, petals = true) {
    for (let i = 0; i < (s > 0.43 ? 36 : petals ? 12 : 15); i++) {
      const a = i * 2.39996,
        r = Math.sqrt(rng()) * 0.85 * s
      const l = x + r * cos(a),
        k = z + r * sin(a)
      instance(
        bud,
        l,
        y + 0.16 * s,
        k,
        0.244 * s,
        0.261 * s,
        0.257 * s,
        [0x788a37, 0x476335, 0x384c32, 0x5c7a39][i % 4],
        a,
      )
      if (i % 2 === 0) {
        instance(
          bud,
          l,
          y + 0.39 * s,
          k,
          0.104 * s,
          0.451 * s,
          0.148 * s,
          i % 4 ? 0x829d41 : 0x3f773a,
          PI / 2 - a,
          0.63,
        )
      }
      if (i % 3 === 0 && petals) {
        const t = y + (0.5 + rng() * 0.58) * s
        rod(x, y, z, l, t, k, 0.012 * s, 0x688244)
        for (let j = 0; j < 4; j++)
          instance(
            bud,
            l + 0.058 * s * cos(j * PI * 0.5),
            t,
            k + 0.058 * s * sin(j * PI * 0.5),
            0.088 * s,
            0.119 * s,
            0.092 * s,
            chalk,
            j,
            0.3,
          )
      }
    }
  }
  const narrowBand = new T.CylinderGeometry(1, 1, 1, 24, 1, true)
  function column(x, z, isTall) {
    const y = isTall ? roof - 0.45 : 3.8
    cyl(x, 0.092, z, 0.575, 0.184, 0xac8965, 1, 32)
    cyl(x, 0.17, z, 0.551, 0.11, cream, 1, 32)
    cyl(x, 0.239, z, 0.522, 0.044, shine, 1, 32)
    instance(narrowBand, x, y * 0.5 + 0.1, z, 0.473, y - 0.21, 0.473, 0xecd9ba)
    for (const q of isTall ? [0.32, 2.97, 3.78, 6.85, 7.51, 10.24] : [0.32, 2.75, 3.4]) {
      instance(narrowBand, x, q, z, 0.478, 0.045, 0.478, 0xb89762)
      instance(narrowBand, x, q + 0.027, z, 0.478, 0.01, 0.478, shine)
    }
    cyl(x, y - 0.128, z, 0.541, 0.188, cream, 1, 32)
    cyl(x, y - 0.025, z, 0.632, 0.069, chalk, 1, 32)
    if (isTall) {
      // The column now rises into a flared bearing under the roof beam.
      cyl(x, y + 0.044, z, 0.482, 0.098, 0xf5e2b6, 1.11, 32, light)
      cyl(x, y + 0.18, z, 0.532, 0.19, cream, 1.37, 32)
      cyl(x, y + 0.293, z, 0.749, 0.057, shine, 1, 32)
      box(x, y + 0.383, z, 1.514, 0.157, 1.517, cream)
      for (const yy of [low, high]) {
        cyl(x, yy - 0.535, z, 0.495, 0.158, cream, 1.215, 32)
        cyl(x, yy - 0.435, z, 0.596, 0.044, shine, 1, 32)
        cyl(x, yy - 0.235, z, 0.566, 0.372, 0xe7cfac, 1, 32)
        cyl(x, yy - 0.051, z, 0.602, 0.067, chalk, 1, 32)
      }
    }
    block(x, z, 1.03, 1.03)
  }
  for (const x of [left + 0.15, right - 0.15]) {
    for (const z of rows) {
      if (x > atrX && z === -28.42) continue
      column(x, z, true)
    }
  }
  for (const z of [-2.11, -14.05, -23.22, -30.08, -42.08, -47.54]) column(9.89, z, false)
  for (const s of [-1, 1]) {
    for (const z of [-7.26, -18.84, -30.16, -41.74]) {
      const x = atrX + s * 2.17
      palm(x, z, 4.25 + rng() * 0.33, s > 0 && z === -30.16 ? 1.11 : 1.39)
      cyl(x, 0.71, z, 0.13, 0.118, lamp, 1, 10, light)
      pool(x, z, 1.41, 1.41, 'rgba(255,231,159,.57)')
    }
  }
  for (const z of [-3, -14.06, -26.28, -38.18, -47.82]) palm(15.49, z, 2.56, 0.84)
  // Planters are fixed to the outside face of alternate balcony bays. Short
  // trailing stems grow from a visible soil line and finish above the soffit.
  for (const x of [left, right]) {
    const a = x === left ? PI / 2 : -PI / 2
    for (let i = 1; i < rows.length; i++) {
      if (x === right && (i === 2 || i === 3)) continue
      const z = (rows[i] + rows[i - 1]) * 0.5
      at(x, z, a, () => {
        const y = high + 0.242
        box(0, y, 0.21, 3.42, 0.286, 0.351, 0xb69065)
        box(0, y + 0.108, 0.21, 3.48, 0.074, 0.38, cream)
        box(0, y + 0.149, 0.215, 3.29, 0.016, 0.274, 0x513828)
        for (const p of [-1.45, -0.45, 0.45, 1.45]) {
          box(p, y - 0.236, 0.19, 0.073, 0.194, 0.37, wood)
          box(p, y - 0.075, 0.026, 0.073, 0.458, 0.092, wood)
        }
        for (let j = 0; j < 27; j++) {
          const u = (j - 13) * 0.123
          const v = y + 0.194 + 0.046 * sin(j * 1.64)
          instance(bud, u, v, 0.252, 0.19, 0.15, 0.197, j % 2 ? 0x486938 : 0x6f9546)
          if (j % 3 === 0) flowers(u, y + 0.15, 0.216, 0.215)
          const len = 0.18 + 0.49 * rng()
          for (let t = 0.03; t < len; t += 0.097)
            instance(
              bud,
              u + 0.044 * sin(j + t * 8),
              v - t,
              0.422 + 0.028 * cos(j + 4 * t),
              0.091,
              0.117,
              0.064,
              [0x67853e, 0x93aa57, 0x406240][j % 3],
              0,
              0.2,
              t,
            )
        }
      })
    }
  }
  // Single coral basin on spherical feet. Ripples and moving glints share
  // one clock across the two pools and the fine parabolic jets.
  const waterTime = { value: 0 }
  const water = new T.MeshBasicMaterial({ transparent: true, opacity: 0.82, depthWrite: false })
  water.onBeforeRender = () => (waterTime.value = performance.now() * 0.001)
  water.onBeforeCompile = (shader) => {
    shader.uniforms.uFountain = waterTime
    shader.vertexShader =
      'varying vec3 vPool;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPool=(instanceMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 vPool; uniform float uFountain;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 d=vPool.xz-vec2(-7.4,-24.5);
      float r=length(d);
      float drift=sin(9.*d.x+7.*d.y+uFountain*2.);
      float ripple=sin(44.*r+drift*2.-uFountain*4.);
      float foam=pow(max(0.,sin(63.*r+uFountain*7.+drift)),5.);
      diffuseColor.rgb+=vec3(.33,.41,.4)*(.12*ripple+.27*foam);
      if(vPool.y>1.56)diffuseColor.rgb+=vec3(.5)*(.32+.37*sin(45.*r+uFountain*18.));
      `,
      )
  }
  at(atrX, atrZ, 0, () => {
    // Thin strips follow the circular footprint, avoiding invisible corners.
    for (let j = -6; j <= 6; j++) {
      const span = (2.08 * 2) / 13,
        d = Math.max(0, Math.abs(j) - 0.34) * span
      block(0, j * span, 2 * Math.sqrt(2.08 ** 2 - d * d), span, false)
    }
    pool(atrX, atrZ, 2.77, 2.77, 'rgba(48,27,14,.86)')
    for (const [r, y, h, c] of [
      [2.08, 0.061, 0.12, inlay],
      [2.025, 0.282, 0.36, cream],
      [2.07, 0.469, 0.095, 0xefd4af],
      [1.91, 0.493, 0.058, 0xb2674f],
      [1.84, 0.501, 0.04, 0x664743],
      [1.62, 0.524, 0.018, 0x246575],
    ])
      cyl(0, y, 0, r, h, c, 1, 48)
    cyl(0, 0.54, 0, 1.62, 0.013, 0x42818f, 1, 48, water)
    cyl(0, 0.599, 0, 0.798, 0.116, 0xbf8261, 1, 48)
    cyl(0, 0.67, 0, 0.74, 0.068, cream, 1, 48)
    for (let i = 0; i < 4; i++) {
      const a = ((i + 0.5) * PI) / 2
      ball(0.414 * cos(a), 0.881, 0.414 * sin(a), 0.289, 0.289, 0.289, pale)
      at(0, 0, a, () => {
        box(0, 0.338, 2.011, 0.565, 0.64, 0.413, cream)
        box(0, 0.675, 2.011, 0.601, 0.07, 0.455, dark)
        box(0, 0.712, 2.011, 0.542, 0.011, 0.414, 0x9b6543)
        block(0, 2.056, 0.565, 0.36, false)
      })
    }
    cyl(0, 1.068, 0, 0.422, 0.31, 0x8d513e, 1.75)
    cyl(0, 1.323, 0, 0.744, 0.31, 0xc67755, 1.35, 48)
    cyl(0, 1.479, 0, 1.044, 0.085, 0xe09b78, 1, 48)
    cyl(0, 1.511, 0, 0.939, 0.03, 0xa85842, 1, 48)
    cyl(0, 1.532, 0, 0.82, 0.014, 0x7bbae1, 1, 48, water)
    for (let i = 0; i < 36; i++) {
      const a = (tau * i) / 36,
        s = sin(a),
        c = cos(a)
      if (i % 3 === 0) glow(c * 1.44, 0.545, s * 1.44, 0.078, 0.027, 0.078)
      if (i % 2) continue
      const h = 0.407 + rng() * 0.118
      const point = (t) => V((0.756 - 0.66 * t) * c, 1.533 + 4 * h * t * (1 - t), (0.756 - 0.66 * t) * s)
      for (let j = 0; j < 12; j++) {
        const p = point(j / 12),
          q = point((j + 1) / 12),
          v = q.clone().sub(p)
        instance(
          pipe,
          p.x + v.x * 0.5,
          p.y + v.y * 0.5,
          p.z + v.z * 0.5,
          0.011,
          v.length() + 0.004,
          0.011,
          0xbfe9e6,
          Math.atan2(v.x, v.z),
          Math.atan2(hypot(v.x, v.z), v.y),
          0,
          water,
        )
      }
      for (let k = 0; k < 3; k++)
        instance(bud, 0.15 * c, 1.536 + rng() * 0.047, 0.15 * s, 0.052, 0.091 * rng() + 0.033, 0.054, 0xbce6eb)
      ball(0.925 * c, 1.354, 0.925 * s, 0.076, 0.123, 0.078, 0xdd926c)
    }
  })

  function floorLamp(x, z) {
    cyl(x, 0.039, z, 0.222, 0.078, 0x755242)
    cyl(x, 0.79, z, 0.02, 1.53, shine)
    for (const s of [-1, 1]) {
      const p = (t) => [
        x + 0.104 * s * sin(PI * t) * cos(1.68 * PI * t),
        0.126 + 1.15 * t,
        z + 0.097 * s * sin(PI * t) * sin(1.68 * PI * t),
      ]
      for (let i = 0; i < 14; i++) rod(...p(i / 14), ...p((i + 1) / 14), 0.017, 0x805732)
    }
    for (const y of [0.138, 1.193, 1.32]) ball(x, y, z, 0.066, 0.117, 0.066, gold)
    cyl(x, 1.59, z, 0.276, 0.396, 0xffecc0, 0.71, 16, light)
    cyl(x, 1.391, z, 0.276, 0.016, gold)
    cyl(x, 1.791, z, 0.198, 0.018, shine)
    block(x, z, 0.364, 0.364)
    pool(x, z, 1.63, 1.63, 'rgba(255,215,136,.42)')
  }
  function sofa(x, z, a, w, warmTone = false) {
    at(x, z, a, () => {
      // A diagonal armchair's enclosing rectangle protrudes into its own
      // approach. Match the rounded footprint instead of its empty corners.
      const rounding = 1 - 0.275 * Math.abs(sin(2 * a))
      block(0, 0, w * rounding, 0.874 * rounding)
      const q = w * 0.5 - 0.112
      for (const u of [-q, q]) for (const k of [-0.31, 0.31]) cyl(u, 0.104, k, 0.045, 0.208, wood, 1.35, 10)
      box(0, 0.211, 0, w - 0.078, 0.122, 0.799, wood)
      cushion(0, 0.307, 0, w - 0.044, 0.182, 0.832, 0xd8bd92)
      cushion(0, 0.702, -0.354, w - 0.041, 0.765, 0.236, cream, 0, -0.168)
      const n = w > 1.7 ? 3 : 1
      for (let i = 0; i < n; i++) {
        const s = (w - 0.401) / n,
          u = (i - (n - 1) / 2) * s
        const seat = V(u, 0, 0.113).applyMatrix4(transform)
        seats.push({ x: seat.x, z: seat.z, yaw: Math.atan2(transform.elements[8], transform.elements[0]) })
        cushion(u, 0.39, 0.035, s - 0.01, 0.156, 0.787, warmTone && n > 1 ? 0xe4cfac : sea)
        cushion(u, 0.726, -0.194, s - 0.022, 0.628, 0.22, n > 1 && !warmTone ? 0x2f6870 : 0xe6d3ae, 0, -0.242)
        cushion(
          u,
          0.681,
          -0.013,
          s * 0.79,
          0.416,
          0.213,
          n === 1 || (warmTone && i !== 1) ? 0xc45232 : i % 2 === 0 ? 0x408593 : 0x305263,
          0,
          -0.223,
          rng() * 0.22 - 0.11,
        )
      }
      for (const u of [-1, 1]) {
        cushion(q * u, 0.457, 0, 0.221, 0.45, 0.834, pale)
        cushion(q * u, 0.659, -0.202, 0.227, 0.341, 0.452, cream, 0, -0.65)
        cushion(q * u, 0.651, 0.065, 0.239, 0.199, 0.793, cream, 0, 0.223)
        for (const r of [0.118, 0.084, 0.053]) {
          ball(q * u, 0.608, 0.558 - r, r, r, 0.035, r === 0.084 ? shine : wood)
        }
      }
    })
  }
  function coffeeTable(x, z) {
    cyl(x, 0.054, z, 0.339, 0.103, wood)
    cyl(x, 0.284, z, 0.059, 0.42, gold)
    cyl(x, 0.474, z, 0.562, 0.071, wood)
    cyl(x, 0.517, z, 0.557, 0.035, chalk)
    cyl(x, 0.638, z, 0.076, 0.207, navy, 0.71)
    flowers(x, 0.73, z, 0.17)
    for (let i = 0; i < 3; i++)
      box(x + 0.275, 0.555 + i * 0.027, z + 0.047, 0.193, 0.026, 0.272, [slate, chalk, gold][i], i * 0.16)
    block(x, z, 0.996, 0.996)
  }
  function sideTable(x, z) {
    cyl(x, 0.064, z, 0.23, 0.053, wood)
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6
      rod(
        x + 0.042 * cos(a),
        0.066,
        z + 0.042 * sin(a),
        x + 0.214 * cos(a),
        0.508,
        z + 0.214 * sin(a),
        0.016,
        wood,
      )
    }
    cyl(x, 0.505, z, 0.293, 0.055, gold)
    cyl(x, 0.543, z, 0.301, 0.033, chalk)
    block(x, z, 0.53, 0.53)
  }
  // Two gathering spaces open towards the fountain. Leave a clear strip
  // along x = -4 from the entrance hall through to the dining terrace.
  for (const [i, z] of loungeBays.entries()) {
    const s = i === 0 ? 1 : -1
    sofa(atrX + 2.11, z, -PI / 2, 2.38, i === 0)
    floorLamp(atrX + 2.1, z - 1.673 * s)
    sideTable(atrX + 1.91, z + 1.601 * s)
    for (const k of [-1, 1]) sofa(atrX - 2.59, z + k * 1.24, PI / 2 + 0.377 * k, 1.02)
    sideTable(atrX - 2.7, z)
    floorLamp(atrX - 3.36, z + 1.843 * s)
    sofa(atrX, z + 2.55 * s, i === 0 ? PI : 0, 1.09)
  }
  for (const [i, z] of windowBays.entries()) {
    sofa(11.14, z, PI / 2, 2.29, i % 2 === 1)
    coffeeTable(13.19, z)
    for (const s of [-1, 1]) {
      floorLamp(11.15, z + s * 1.695)
      sofa(14.78, z + s * 1.94, -PI / 2 - 0.71 * s, 1.065)
    }
  }
  for (const z of [-18.2, -37.4]) {
    sofa(9, z, -PI / 2, 2.39)
    coffeeTable(6.96, z)
    for (const s of [-1, 1]) {
      sofa(6.96, z + s * 2.13, s === 1 ? PI : 0, 1.09)
      floorLamp(9, z + s * 1.74)
    }
  }
  // Lobby reception. Twin blond-wood counters and check-in tablets face west.
  const brand = signPainter('O R I E N T A L', 'K O B E    M E R I K E N   P A R K', null, '#ffe7b4')
  const tablet = canvas(1536, 2304)
  tablet.scale(6, 6)
  const blue = tablet.createLinearGradient(0, 0, 256, 384)
  blue.addColorStop(0, '#1d304d')
  blue.addColorStop(1, '#105865')
  tablet.fillStyle = blue
  tablet.fillRect(0, 0, 256, 384)
  tablet.fillStyle = '#f5dcae'
  tablet.textAlign = 'center'
  tablet.font = 'bold 19px Georgia,serif'
  tablet.fillText('O R I E N T A L', 128, 41)
  tablet.fillRect(45, 51, 166, 0.6)
  tablet.font = '9px "Segoe UI",sans-serif'
  tablet.fillText('K O B E    M E R I K E N    P A R K', 128, 68)
  tablet.strokeStyle = '#e1c78d'
  tablet.lineWidth = 0.85
  for (let i = 0; i < 3; i++) {
    const y = 109 + i * 4
    tablet.beginPath()
    tablet.moveTo(99, y)
    tablet.bezierCurveTo(120, y - 9, 136, y + 9, 157, y)
    tablet.stroke()
  }
  tablet.fillStyle = '#f6f2e7'
  tablet.font = '500 25px "Yu Gothic","Microsoft YaHei",sans-serif'
  tablet.fillText('ようこそ', 128, 158)
  tablet.font = 'italic 18px Georgia,serif'
  tablet.fillText('Welcome to Kobe', 128, 185)
  // This is a language selector on a hotel kiosk. Keep all three choices.
  const checkinLabels = { jp: 'チェックイン', en: 'Check-in', cn: '办理入住' }
  const order = [lang, ...Object.keys(checkinLabels).filter(code => code !== lang)]
  for (const [i, code] of order.entries()) {
    const y = 217 + i * 49
    tablet.fillStyle = '#a2d5d518'
    tablet.fillRect(23, y, 210, 39)
    tablet.strokeStyle = '#c4ded660'
    tablet.strokeRect(23, y, 210, 39)
    tablet.font = '500 15px "Segoe UI","Yu Gothic","Microsoft YaHei",sans-serif'
    tablet.fillStyle = '#fffbeb'
    tablet.fillText(checkinLabels[code], 128, y + 25, 152)
    tablet.fillText('›', 215, y + 24)
  }
  const screen = new T.MeshBasicMaterial({ map: texture(tablet.canvas) })
  function checkin(x, y, z, s) {
    box(x, y + 0.18 * s, z, 0.181 * s, 0.357 * s, 0.154 * s, slate)
    box(x, y + 0.328 * s, z + 0.061 * s, 0.282 * s, 0.396 * s, 0.043 * s, dark, 0, -0.23)
    box(x, y + 0.334 * s, z + 0.086 * s, 0.251 * s, 0.361 * s, 0.016 * s, 0xffffff, 0, -0.23, 0, screen)
    box(x, y + 0.028 * s, z, 0.28 * s, 0.048 * s, 0.25 * s, gold)
  }
  for (const z of reception) block(deskX, z, 0.46, 0.46)
  at(8.04, -8.13, -PI / 2, () => {
    for (const u of [-4, -2, 0, 2, 4]) {
      box(u, 1.86, -1.906, 1.982, 3.716, 0.074, u === 0 ? 0x543f38 : 0x7b6753)
      box(u - 0.987, 1.87, -1.85, 0.049, 3.74, 0.086, shine)
      for (const y of [1.31, 3.33]) box(u, y, -1.838, 2, 0.024, 0.033, shine)
      for (let j = 0; j < 5; j++) bar(u + 0.219 * (j - 2), 3.333, -1.79, 0.052, 0.03, 0.06)
    }
    box(0, 2.281, -1.809, 4.82, 1.53, 0.072, 0x46302a)
    for (const s of [-1, 1]) {
      box(s * 2.393, 2.281, -1.771, 0.018, 1.506, 0.018, gold)
      box(0, 2.281 + s * 0.746, -1.774, 4.799, 0.018, 0.018, gold)
    }
    sign(0, 2.3, -1.759, 3.316, brand)
    box(0, 0.45, -1.612, 8.22, 0.886, 0.614, 0x845c43)
    box(0, 0.898, -1.612, 8.27, 0.052, 0.647, cream)
    block(0, -1.612, 8.27, 0.647)
    for (const s of [-1, 1]) {
      const x = s * 1.657
      box(x, 0.058, 0, 2.73, 0.116, 0.723, dark)
      box(x, 0.553, 0, 2.816, 0.912, 0.751, 0xb38356)
      box(x, 1.022, 0, 2.941, 0.088, 0.817, 0xe8cfaa)
      for (let i = -5; i <= 5; i++) {
        box(x + i * 0.225, 0.547, 0.393, 0.219, 0.719, 0.036, i % 2 ? 0xc29666 : 0xc79866)
      }
      for (const j of [-1, 1]) {
        box(x + 1.29 * j, 0.553, 0.398, 0.081, 0.891, 0.058, 0xdbb584)
        box(x, 0.549 + 0.37 * j, 0.396, 2.554, 0.059, 0.049, 0xd1a977)
        const a = x + j * 0.968
        box(a, 1.195, -0.146, 0.175, 0.26, 0.175, dark)
        box(a, 1.365, -0.146, 0.095, 0.18, 0.095, shine)
        bar(a, 1.581, -0.146, 0.354, 0.341, 0.354, 0xfff4dc)
        checkin(x + j * 0.519, 1.056, 0.063, 0.926)
        box(x + j * 0.239, 1.162, 0.126, 0.149, 0.192, 0.045, chalk, 0, -0.122)
      }
      box(x, 1.17, -0.07, 0.271, 0.202, 0.202, slate)
      box(x, 1.181, 0.037, 0.235, 0.165, 0.026, 0x538aaf)
      block(x, 0, 2.885, 0.79)
      box(x, 0.916, 1.719, 2.348, 0.081, 0.043, 0x2b2425)
      for (const u of [-1.174, 1.174]) {
        cyl(x + u, 0.051, 1.719, 0.153, 0.085, slate)
        cyl(x + u, 0.52, 1.719, 0.031, 0.903, 0xd0c3a5, 1, 10)
        cyl(x + u, 0.956, 1.719, 0.044, 0.128, dark, 1, 10)
        cyl(x + u, 1.026, 1.719, 0.051, 0.023, shine, 1, 10)
      }
      block(x, 1.719, 2.47, 0.082, false)
      for (const u of [-1.174, 1.174]) pool(8.04 - 1.719, -8.13 + x + u, 0.34, 0.34)
    }
    checkin(3.842, 0, 0.154, 3.38)
    block(3.842, 0.154, 1.004, 0.854)
  })
  function cart(x, z, a) {
    at(x, z, a, () => {
      box(0, 0.245, 0, 1.151, 0.096, 0.681, 0x874c41)
      box(0, 0.174, 0, 1.168, 0.058, 0.694, gold)
      for (const k of [-1, 1]) {
        for (const u of [-1, 1]) {
          ball(u * 0.456, 0.089, k * 0.228, 0.089, 0.087, 0.056, slate)
          cyl(u * 0.512, 0.827, k * 0.256, 0.025, 1.183, shine, 1, 10)
          for (let j = 0; j < 5; j++) {
            const p = (v) => [u * 0.512 * cos(v), 1.411 + 0.403 * sin(v), k * 0.256]
            rod(...p((j * PI) / 10), ...p(((j + 1) * PI) / 10), 0.025, shine)
          }
        }
        box(0, 1.273, k * 0.256, 1.029, 0.029, 0.032, gold)
      }
      box(0, 1.811, 0, 0.049, 0.053, 0.528, gold)
      ball(0, 1.864, 0, 0.07, 0.07, 0.07, shine)
      block(0, 0, 1.162, 0.683)
    })
  }
  cart(7.109, -0.984, -0.143)
  cart(8.506, -0.979, 0.114)
  at(0.138, -3.09, 0, () => {
    block(0, 0, 1.296, 1.296)
    cyl(0, 0.074, 0, 0.5, 0.148, cream)
    cyl(0, 0.529, 0, 0.233, 0.829, chalk, 0.71)
    for (let j = 0; j < 4; j++) {
      at(0, 0, j * PI * 0.5, () => {
        instance(ring, 0.24, 0.334, 0, 0.156, 0.156, 2.926, pale)
        rod(0.349, 0.302, 0, 0.213, 0.624, 0, 0.062, pale)
        rod(0.213, 0.624, 0, 0.349, 0.877, 0, 0.057, pale)
      })
    }
    cyl(0, 0.918, 0, 0.683, 0.058, dark, 1, 32)
    cyl(0, 0.954, 0, 0.672, 0.022, shine, 1, 32)
    cyl(0, 1.176, 0, 0.173, 0.414, navy, 1.75)
    cyl(0, 1.384, 0, 0.311, 0.052, gold)
    flowers(0, 1.471, 0, 0.649)
    for (let i = 0; i < 10; i++) {
      const x = 0.194 * sin(i * 2.399),
        z = 0.194 * cos(i * 2.399),
        y = 2.1 + rng() * 0.377
      rod(0, 1.412, 0, x, y, z, 0.014, 0x688244)
      ball(x, y, z, 0.089, 0.136, 0.088, chalk)
    }
  })

  // Further along the promenade the restaurant itself takes over at z=-49.
  const flags = signPainter('↑   ALL FLAGS', guide[3], '#193e49', '#ffe2ac')
  at(-4, -44.85, 0, () => {
    box(0, 3.04, 0, 3.15, 0.863, 0.147, gold)
    sign(0, 3.04, 0.08, 3.066, flags)
    sign(
      0,
      3.04,
      -0.08,
      3.066,
      signPainter('↑   L O B B Y', '3F   •   RECEPTION  /  EXIT', '#193e49', '#ffe2ac'),
      PI,
    )
    for (const s of [-1, 1]) box(1.31 * s, 3.68, 0, 0.04, 0.56, 0.04, wood)
    bar(0, 2.61, 0, 3.05, 0.036, 0.121)
  })
  // Small freestanding wayfinder at the point where the promenade to the
  // restaurant crosses the route to the guest lift.
  at(6.046, -12.76, -0.29, () => {
    box(0, 0.056, 0, 1.076, 0.108, 0.426, dark)
    for (const x of [-0.374, 0.374]) box(x, 0.55, 0, 0.04, 0.996, 0.041, gold)
    box(0, 1.439, 0, 1.22, 0.878, 0.077, shine)
    box(0, 1.439, 0, 1.19, 0.848, 0.084, navy)
    sign(0, 1.627, 0.046, 1.119, signPainter('↑   GUEST LIFT', '12F   客室エレベーター', null, '#ffedcc'))
    sign(0, 1.261, 0.046, 1.119, signPainter('←   ALL FLAGS', '3F   テラス ＆ ダイニング', null, '#ffedcc'))
    sign(0, 1.439, -0.046, 1.119, signPainter('↑   E X I T', '3F      正面玄関', null, '#ffedcc'), PI)
    block(0, 0, 1.085, 0.431)
  })
  // Three ink-and-brass panels depicting a night on the harbour.
  const art = canvas(1536, 512)
  const dusk = art.createLinearGradient(0, 0, 0, 512)
  for (const [t, v] of [
    [0, '#112835'],
    [0.37, '#3d737e'],
    [0.66, '#d0b272'],
    [0.68, '#142635'],
    [1, '#19546a'],
  ])
    dusk.addColorStop(t, v)
  art.fillStyle = dusk
  art.fillRect(0, 0, 1536, 512)
  art.fillStyle = '#f9d78b'
  art.beginPath()
  art.arc(851, 169, 96, 0, tau)
  art.fill()
  for (let i = 0; i < 3; i++) {
    art.beginPath()
    art.moveTo(0, 342)
    for (let x = 0; x <= 1540; x += 10)
      art.lineTo(x, 239 + 36 * i + 33 * sin(x / 130 + i * 0.6) + 12 * cos(x / 46) + rng() * 8)
    art.lineTo(1540, 342)
    art.closePath()
    art.fillStyle = ['#618480', '#396675', '#173946'][i]
    art.fill()
  }
  art.fillStyle = '#102738'
  for (let x = 0; x < 1540; x += 34) {
    const h = 27 + rng() * 63
    art.fillRect(x, 344 - h, 35, h)
    for (let j = 0; j < 4; j++) art.fillRect(x + j * 7, 345 - h, 3, 7)
  }
  art.strokeStyle = '#f8ba72'
  art.lineWidth = 2.57
  for (let j = 0; j <= 14; j++) {
    const t = j / 14
    art.beginPath()
    art.moveTo(277 + t * 95, 89)
    art.lineTo(413 - t * 173, 345)
    art.stroke()
  }
  for (let j = 0; j < 3; j++) {
    art.fillStyle = j === 1 ? '#bb6642' : '#fdd398'
    art.fillRect(277, 68 + j * 11, 96, 9)
  }
  art.strokeStyle = '#ffe8ba'
  for (let j = 0; j <= 22; j++) {
    art.beginPath()
    art.moveTo(688 + j * 11, 345)
    art.lineTo(654 + j * 7, 315 - (1 - j / 22) ** 2 * 181)
    art.lineTo(1060, 345)
    art.stroke()
  }
  for (let j = 0; j < 9; j++) {
    art.fillStyle = j % 2 ? '#b98b5b' : '#ffe4a8'
    art.fillRect(1082 + j * 15, 338 - j * 15, 343 - j * 29, 9)
  }
  for (let j = 0; j < 416; j++) {
    const x = rng() * 1536
    art.fillStyle = Math.abs(x - 851) < 130 ? '#ebbb75' : rng() < 0.29 ? '#efdfb8' : '#53818a'
    art.fillRect(x, 352 + rng() * 160, 4 + rng() * 50, rng() * 3 + 0.7)
  }
  const ink = new T.MeshBasicMaterial({ map: texture(art.canvas) })
  for (const [x, z, a, s] of [
    [2.8, -30.34, PI, 0.58],
    [10.212, -8.13, PI / 2, 0.87],
  ]) {
    at(x, z, a, () => {
      for (const j of [-1, 0, 1]) {
        const u = j * 1.805 * s
        box(u, 1.871, 0, 1.726 * s, 1.725 * s, 0.121, dark)
        box(u, 1.871, 0.063, 1.642 * s, 1.642 * s, 0.018, shine)
        const l = u - 0.8 * s,
          r = u + 0.8 * s,
          b = 1.871 - 0.8 * s,
          t = 1.871 + 0.8 * s
        face(
          [
            [l, b, 0.076],
            [r, b, 0.076],
            [r, t, 0.076],
            [l, t, 0.076],
          ],
          ink,
          [(j + 1) / 3, 0, (j + 2) / 3, 0, (j + 2) / 3, 1, (j + 1) / 3, 1],
        )
        bar(u, 2.015 + 0.8 * s, 0.129, 0.79 * s, 0.046, 0.139)
      }
    })
  }
  const floorMat = new T.MeshBasicMaterial({ map: texture(floor.canvas), side: T.DoubleSide })
  // Reflect the downlights and recessed strip in the polished lobby stone.
  // A virtual ceiling in the floor shader avoids a second scene render.
  floorMat.onBeforeCompile = (shader) => {
    const shared = 'varying vec3 vLobbyEye; varying vec2 vFloor;\n'
    shader.vertexShader =
      shared +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vFloor=position.xz;
      vLobbyEye=-modelViewMatrix[3].xyz*mat3(modelViewMatrix)-position;
    `,
      )
    shader.fragmentShader =
      shared +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 q=vFloor-vLobbyEye.xz*3.78/max(.2,vLobbyEye.y);
      float x=q.x;
      float limit=smoothstep(-49.,-48.2,q.y)*(1.-smoothstep(-1.,0.,q.y));
      vec2 d=abs(vec2(abs(x-4.015)-1.155,mod(q.y+2.93,2.26)-1.13));
      d.x=min(d.x,abs(abs(x-8.22)-1.01));
      d.x=min(d.x,abs(abs(x-13.61)-1.04));
      d.x=min(d.x,abs(abs(x+14.49)-.61));
      float width=clamp(length(vLobbyEye)*.05,.18,.58);
      float glint=.102*exp(-dot(d,d)/(width*width));
      float strip=abs(abs(x-4.05)-1.72);
      glint+=.031*exp(-4.*strip*strip/(width*width));
      vec2 p=vFloor;
      vec2 rug=abs(vec2(p.x+7.4,abs(p.y+24.5)-14.4))-vec2(3.77,3.62);
      float stone=smoothstep(.0,.06,max(rug.x,rug.y));
      float byBay=min(abs(abs(p.y+13.725)-5.825),abs(abs(p.y+38.05)-4.95));
      stone*=step(0.,max(abs(p.x-13.)-2.725,byBay-3.4));
      stone*=step(0.,max(abs(p.x-7.59)-2.25,abs(abs(p.y+27.8)-9.6)-3.4));
      float shade=.792+.117*cos(.77*vFloor.x)*cos(1.371*vFloor.y);
      diffuseColor.rgb*=mix(.91,shade,stone);
      diffuseColor.rgb+=limit*glint*stone*vec3(1.,.92,.78);
    `,
      )
  }
  // The lift has its own floor. Cut the slab instead of leaving a fixed
  // coplanar surface in the cabin while the doors are opening.
  for (const [lo, hi, b, t] of besideLift(-edgeX, edgeX, fl, 0)) {
    const boundary = [
      [lo, 0, t],
      [hi, 0, t],
      [hi, 0, b],
      [lo, 0, b],
    ]
    face(
      boundary,
      floorMat,
      boundary.flatMap(([x, _, z]) => [(18 + x) / 36, 1 - (51 + z) / 54]),
    )
  }
  const fronds = new T.BufferGeometry()
  fronds.setAttribute('position', new T.Float32BufferAttribute(leaves, 3))
  fronds.setAttribute('color', new T.Float32BufferAttribute(leafRGB, 3))
  group.add(new T.Mesh(fronds, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  // Small fittings are subpixel through the distant park-side windows.
  // Retain the columns, lighting, glass, palm leaves and masonry at all ranges.
  const level = new T.LOD(),
    details = new T.Group()
  level.position.z = atrZ
  details.position.z = -atrZ
  level.addLevel(details, 0)
  level.addLevel(new T.Group(), 87, 0.08)
  group.add(level)
  const fittings = new Set([spindle, ring, pipe, bud, oval, soft])
  for (const [geometry, materials] of batches) {
    if (materials.has(body)) {
      const normals = geometry.attributes.normal,
        points = geometry.attributes.position
      const shades = new Float32Array(normals.count * 3)
      for (let i = 0; i < normals.count; i++) {
        const k =
          0.771 +
          0.323 * normals.getY(i) +
          0.238 * normals.getX(i) +
          0.072 * normals.getZ(i) +
          0.152 * points.getY(i)
        shades[i * 3] = k * 1.03
        shades[i * 3 + 1] = k
        shades[i * 3 + 2] = k * 0.957
      }
      geometry.setAttribute('color', new T.BufferAttribute(shades, 3))
    }
    for (const [mat, batch] of materials) {
      const m = new T.InstancedMesh(geometry, mat, batch.matrices.length / 16)
      m.instanceMatrix.array.set(batch.matrices)
      m.instanceColor = new T.InstancedBufferAttribute(Float32Array.from(batch.colors), 3)
      if (fittings.has(geometry) || mat === water) details.add(m)
      else group.add(m)
    }
  }
  return { group, blocks, seats }
}
