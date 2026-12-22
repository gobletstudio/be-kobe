import { makeUmbrellas } from './umbrellas.js'
import { drawPurchase } from './purchases.js'
import * as T from 'three'
import { makeBooks } from './books.js'
const { sin, cos, PI } = Math
export const cameraWidth = (style) => [0.184, 0.178, 0.149, 0.189, 0.148][style % 5]
export function makeProps(group, shape) {
  const books = makeBooks(group),
    sets = {},
    node = new T.Object3D(),
    mat = new T.MeshPhongMaterial({ shininess: 25, specular: 0x363434 })
  const ink = 0x202334,
    white = 0xfff9ee,
    metal = 0xc7d8e0,
    wood = 0x9e5d39
  const accents = [0x365883, 0xe39542, 0x2c827d, 0x9c3c45, 0x9579a5]
  const light = new T.MeshBasicMaterial()
  const ico = new T.IcosahedronGeometry(0.5, 2)
  const wrap = new T.Matrix4(),
    color = new T.Color()
  function part(k, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    let mesh = sets[k]
    if (!mesh) {
      mesh = sets[k] = new T.InstancedMesh(
        k === 'orb' ? ico : k === 'screen' ? shape.cube : shape[k],
        k === 'screen' ? light : mat,
        1024,
      )
      mesh.name = 'Harbour props · ' + k
      mesh.frustumCulled = false
      mesh.castShadow = true
      mesh.count = 0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      group.add(mesh)
    }
    if (mesh.count >= mesh.instanceMatrix.count) return
    node.position.set(x, y, z)
    node.scale.set(w, h, d)
    node.rotation.set(rx, ry, rz, 'YXZ')
    node.updateMatrix()
    mesh.setMatrixAt(mesh.count, wrap.multiply(node.matrix))
    wrap.copy(base)
    mesh.setColorAt(mesh.count++, color.setHex(c))
  }
  const base = new T.Matrix4()
  const box = (...a) => part('cube', ...a),
    shell = (...a) => part('shell', ...a),
    cyl = (...a) => part('disk', ...a),
    ball = (...a) => part('oval', ...a)
  const frame = (m) => {
    wrap.copy(m)
    base.copy(m)
  }
  function radio(v, c) {
    const w = [0.079, 0.076, 0.08, 0.087, 0.072][v],
      h = [0.158, 0.15, 0.146, 0.143, 0.157][v]
    shell(c, 0, 0, 0, w, h, 0.012)
    box(ink, 0, 0, -0.006, w - 0.003, h - 0.003, 0.002)
    part('screen', v % 2 ? 0x9ee4fc : 0xdde7fa, 0, 0, -0.0072, w - 0.009, h - 0.014, 0.001)
    for (let j = 0; j < 4; j++)
      box(j % 2 ? c : 0x92c29c, 0.008 * (j % 2 ? 1 : -1), 0.041 - 0.024 * j, -0.008, 0.043, 0.012, 0.001)
    shell(ink, -0.018, 0.048, 0.008, v === 3 ? 0.06 : 0.034, v === 1 ? 0.021 : 0.035, 0.006)
    for (let j = 0; j < 1 + (v % 3); j++)
      cyl(metal, -0.026 + 0.014 * (j % 2), 0.055 - 0.014 * (j >> 1), 0.012, 0.011, 0.003, 0.011, PI / 2)
    if (v === 4) part('rim', white, 0, -0.009, 0.007, 0.039, 0.039, 0.012)
  }
  function camera(v, c, subject) {
    const w = cameraWidth(v),
      l = [0.127, 0.046, 0.066, 0.184, 0.075][v]
    shell(v === 1 ? white : ink, 0, 0, 0, w, 0.104, 0.061)
    box(v === 1 ? c : 0x41454c, 0, -0.007, 0.024, w + 0.001, 0.056, 0.018)
    if (v !== 2) shell(v === 1 ? c : ink, 0, 0.06, 0, 0.067, 0.031, 0.049)
    if (v === 2 || v === 4) box(metal, 0, 0.035, 0, w + 0.002, 0.026, 0.062)
    shell(ink, 0.5 * w - 0.018, 0, 0.03, 0.039, 0.104, 0.055)
    cyl(metal, 0.051, 0.056, 0, 0.026, 0.013, 0.026)
    box(0x638498, 0, 0, -0.032, 0.103, 0.064, 0.006)
    if (subject) {
      // A small playback indicator and shoreline thumbnail in the sitter's colours.
      part('screen', 0x90cfea, 0, 0, -0.0357, 0.096, 0.057, 0.001)
      part('screen', 0x30759d, 0, -0.016, -0.0365, 0.096, 0.024, 0.001)
      part('screen', white, 0.038, 0.022, -0.0366, 0.012, 0.003, 0.001)
      ball(subject.shirt, 0, -0.018, -0.0375, 0.038, 0.02, 0.0019)
      ball(subject.hairColor, 0, 0.002, -0.0375, 0.023, 0.027, 0.002)
      ball(subject.skin, 0, -0.002, -0.039, 0.017, 0.018, 0.002)
    }
    for (let i = 0; i < 4; i++)
      cyl(
        i % 2 === 0 ? ink : 0x393841,
        0,
        0,
        0.033 + (l * (i + 0.5)) / 4,
        0.083 + i * 0.001,
        l / 4 + 0.001,
        0.083 + i * 0.001,
        PI / 2,
      )
    cyl(c, 0, 0, l + 0.021, 0.089, 0.006, 0.089, PI / 2)
    cyl(0x17416a, 0, 0, l + 0.034, 0.062, 0.006, 0.062, PI / 2)
    ball(0x87cdf8, -0.014, 0.011, l + 0.038, 0.013, 0.007, 0.003)
  }
  function drink(v, c, h) {
    const water = h === 'water',
      snack = h === 'snack'
    if (snack) {
      cyl(wood, 0, 0.015, 0, 0.006, 0.207, 0.006)
      const pastry = [0xb0683a, 0xf8dc96, 0xbc7234, 0x8c4d36, 0xf8bd89]
      if (v === 4) {
        part('cone', 0xd89145, 0, -0.018, 0, 0.064, 0.108, 0.064, PI)
        ball(0xffc9ac, 0, 0.055, 0, 0.084, 0.079, 0.084)
      } else
        for (let j = 0; j < 1 + v; j++) {
          if (v === 1 || v === 2) shell(pastry[v], 0, 0.049 - j * 0.035, 0, 0.064, 0.052, 0.047, 0, j * 0.54)
          else ball(pastry[v], 0, 0.057 - j * 0.036, 0, v ? 0.045 : 0.075, v ? 0.047 : 0.1, 0.046)
        }
      return
    }
    const w = [0.073, 0.068, 0.072, 0.078, 0.067][v],
      hgt = [0.139, 0.13, 0.155, 0.126, 0.145][v]
    if (water) {
      const glass = [0xa3cbdc, 0x82a7b9, 0x9fbcb6, 0xced8cf, 0x82959a][v]
      cyl(glass, 0, -0.012, 0, w, hgt, w)
      ball(glass, 0, hgt * 0.5 - 0.012, 0, w, 0.042, w)
      cyl(c, 0, -0.011, 0, w + 0.001, 0.048 + 0.006 * v, w + 0.001)
      for (let k = 0; k < v; k++) cyl(white, 0, -0.023 + k * 0.009, 0, w + 0.002, 0.003, w + 0.002)
      cyl(glass, 0, hgt * 0.5 + 0.013, 0, 0.038, 0.035, 0.038)
      cyl(v % 2 ? white : c, 0, hgt * 0.5 + 0.033, 0, 0.039, 0.011, 0.039)
    } else {
      cyl(white, 0, 0, 0, w, hgt, w)
      cyl(c, 0, 0.006, 0, w + 0.002, 0.046 + 0.01 * v, w + 0.002)
      cyl(v % 2 ? ink : white, 0, hgt * 0.5, 0, w + 0.009, 0.013, w + 0.009)
      if (v < 3) cyl(white, 0, hgt * 0.5 + 0.01, 0, w - 0.004, 0.009, w - 0.004)
      else part('rim', c, 0.04, 0.007, 0, 0.046, 0.072, 0.077)
      ball(white, 0, 0, w / 2 + 0.001, 0.024, 0.023, 0.003)
    }
  }
  const parasols = makeUmbrellas(group)
  const spin = new T.Object3D()
  let displays
  function laptopScreen() {
    // A shared illuminated travel journal, drawn once for all cafe tables.
    const page = document.createElement('canvas')
    page.width = 640
    page.height = 360
    const pen = page.getContext('2d')
    const rect = (x, y, w, h, color) => {
      pen.fillStyle = color
      pen.fillRect(x, y, w, h)
    }
    const label = (x, y, text, size, color) => {
      pen.fillStyle = color
      pen.font = 'bold ' + size + 'px "Yu Gothic", sans-serif'
      pen.fillText(text, x, y)
    }
    rect(0, 0, 640, 360, '#f9f5ef')
    rect(0, 0, 132, 360, '#1a3441')
    label(14, 36, '旅のノート', 18, '#ffd28e')
    for (const [i, s] of ['神戸の港', '街の喫茶店', '夜の花火'].entries()) {
      if (!i) rect(0, 68, 132, 38, '#36757b')
      label(17, 94 + i * 41, s, 16, '#dcf8f4')
    }
    label(160, 49, '海辺のさんぽ', 26, '#1d4051')
    label(491, 49, 'KOBE  /  01', 16, '#36757b')
    const sky = pen.createLinearGradient(0, 68, 0, 178)
    sky.addColorStop(0, '#7178ac')
    sky.addColorStop(1, '#ffb879')
    rect(160, 68, 452, 108, sky)
    pen.beginPath()
    pen.arc(468, 149, 23, 0, 2 * PI)
    pen.fillStyle = '#fff9c0'
    pen.fill()
    rect(160, 176, 452, 51, '#488094')
    for (let i = 0; i < 9; i++) rect(450 + sin(i * 8) * 6, 178 + i * 5, 35 - i * 3, 3, '#ffd8a3')
    rect(160, 167, 217, 15, '#283451')
    for (let i = 0; i < 8; i++) rect(268 - i * 2, 96 + i * 9, 30 - i, 9, '#db5444')
    rect(258, 86, 49, 14, '#fff3cc')
    rect(278, 73, 4, 14, '#253651')
    label(161, 269, '今日は海の見えるカフェでひと休み。', 19, '#243951')
    label(161, 302, '窓の外には白い船。', 19, '#243951')
    rect(339, 284, 2, 22, '#139389')
    const map = new T.CanvasTexture(page)
    map.colorSpace = T.SRGBColorSpace
    const m = new T.InstancedMesh(
      new T.PlaneGeometry(.301, .169).rotateY(PI),
      new T.MeshBasicMaterial({ map, color: 0xc1cfda }), 4,
    )
    m.count = 0
    m.frustumCulled = false
    group.add(m)
    return m
  }
  function laptop(a, root) {
    displays ??= laptopScreen()
    // Cancel the character's scale. Use the actual surface of the tabletop
    // so the computer does not bob with the shoulders or slip into the wood.
    const s = 1 / a.height
    spin.position.set(0, (1.026 - a.floor) * s, .459 * s)
    spin.rotation.set(0, 0, 0)
    spin.scale.setScalar(s)
    spin.updateMatrix()
    frame(wrap.multiplyMatrices(root.matrixWorld, spin.matrix))
    spin.scale.setScalar(1)
    const alloy = a.style % 2 ? 0xc5ccd6 : 0x76899c
    shell(alloy, 0, .007, 0, .321, .014, .207)
    shell(ink, 0, .014, .029, .294, .002, .108)
    for (let j = 0; j < 6; j++) for (let i = 0; i < 15; i++) {
      if (!j && i > 4 && i < 10) continue
      const space = !j && i === 4
      box(0x414a57, space ? -.0095 : (i - 7) * .019, .016, j * .0175 - .014, space ? .111 : .0165, .002, .015)
    }
    shell(0x617689, 0, .014, -.062, .115, .001, .065)
    shell(alloy, 0, .0146, -.062, .112, .001, .062)
    cyl(ink, 0, .013, .097, .016, .239, .016, 0, 0, PI / 2)
    const angle = .263
    const y = .014 + .096 * cos(angle), z = .097 + .096 * sin(angle)
    shell(alloy, 0, y, z, .32, .193, .009, angle)
    box(ink, 0, y + .001, z - .004, .312, .186, .004, angle)
    ball(white, 0, y - .002, z + .005, .024, .024, .002, angle)
    spin.position.set(0, y + .008 * sin(angle), z - .008 * cos(angle))
    spin.rotation.x = angle
    spin.updateMatrix()
    displays.setMatrixAt(displays.count++, wrap.multiply(spin.matrix))
  }
  // Keep both sides private even if the camera gets behind a player.
  function pocketCard(side) {
    const x = side * 0.026,
      z = side * 0.003,
      tilt = -side * 0.204
    box(0xffedcd, x, 0.017, z, 0.074, 0.106, 0.002, 0, 0, tilt)
    box(0x25416a, x, 0.017, z, 0.064, 0.096, 0.003, 0, 0, tilt)
    box(0xf4c56c, x, 0.017, z, 0.025, 0.025, 0.004, 0, 0, tilt + PI / 4)
  }
  function draw(a, root, held, head, t, companion) {
    const h = a.hand,
      v = a.style % 5,
      c = accents[v]
    frame(held.matrixWorld)
    if (h === 'wipe' || h === 'offer' || h === 'carry' || h === 'wrap')
      drawPurchase({ part, cyl, box, shell, ball }, a, t)
    else if (h === 'preview') camera(v, c, companion)
    else if ((a.pose === 'photo' && !a.waitingForFriend) || h === 'fireCam' || h === 'friend') camera(v, c)
    else if (h === 'phone') radio(v, c)
    else if (h === 'laptop') laptop(a, root)
    else if (h === 'water' || h === 'coffee' || h === 'snack') drink(v, c, h)
    else if (h === 'umbrella') parasols.place(a.umbrellaKind, held.matrixWorld)
    else if (h === 'book' || h === 'news') books.place(held.matrixWorld, a.style % 10, h === 'news', t)
    else if (h === 'cards') {
      if (!a.holdemFolded) {
        pocketCard(-1)
        pocketCard(1)
      }
    } else if (h === 'music') {
      frame(head.matrixWorld)
      if (v !== 1) part('rim', v === 3 ? white : ink, 0, 0.047, -0.008, 0.203, 0.187, 0.184)
      for (const s of [-1, 1]) {
        const r = [0.072, 0.023, 0.071, 0.067, 0.082][v]
        cyl(v === 3 || v === 1 ? white : ink, s * 0.099, -0.008, 0.004, r, 0.031, r, 0, 0, PI / 2)
        cyl(c, s * 0.116, -0.008, 0.004, r * 0.77, 0.014, r * 0.77, 0, 0, PI / 2)
        if (v === 1) cyl(white, s * 0.105, -0.025, 0.009, 0.008, 0.036, 0.008)
        if (v === 2 || v === 4) cyl(metal, s * 0.124, -0.008, 0.004, r * 0.53, 0.004, r * 0.53, 0, 0, PI / 2)
      }
    } else if (h === 'fan') {
      cyl(wood, 0, 0.069, 0, 0.013, 0.245, 0.013)
      cyl(c, 0, 0.167, 0, 0.16 + 0.008 * v, 0.012, 0.195, PI / 2)
      for (let i = -2; i <= 2; i++)
        box(white, 0.025 * i, 0.153, 0.007, 0.003, 0.094 + 0.008 * v, 0.002, 0, 0, -i * 0.225)
    } else if (h === 'ball') {
      const u = (a.step / PI) % 1
      spin.position.set(0.076 * sin(a.step), 0.118 + u * (1 - u) * 0.294, 0.52 + u * 0.25)
      spin.rotation.set(a.step * 1.32, 0, 0.26 * v)
      spin.updateMatrix()
      frame(wrap.multiplyMatrices(root.matrixWorld, spin.matrix))
      part('orb', white, 0, 0, 0, 0.221, 0.221, 0.221)
      for (const s of [-1, 1])
        for (let j = 0; j < 4 + v; j++) {
          const angle = (2 * PI * j) / (4 + v) + s * 0.38
          ball(c, 0.084 * sin(angle), s * 0.048, 0.084 * cos(angle), 0.055, 0.058, 0.055)
        }
      for (const s of [-1, 1]) ball(c, 0, 0.094 * s, 0, 0.066, 0.045, 0.066)
    }
  }
  return {
    draw,
    begin() {
      books.begin()
      parasols.begin()
      if (displays) displays.count = 0
      for (const m of Object.values(sets)) m.count = 0
    },
    finish() {
      books.finish()
      parasols.finish()
      if (displays) {
        displays.visible = displays.count > 0
        if (displays.visible) displays.instanceMatrix.needsUpdate = true
      }
      for (const m of Object.values(sets)) {
        m.visible = m.count > 0
        if (m.visible) {
          m.instanceMatrix.needsUpdate = true
          m.instanceColor.needsUpdate = true
        }
      }
    },
  }
}
