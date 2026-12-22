import * as T from 'three'
import { shopLetters } from './letters.js'
import { canvas, texture, randomize } from './surfaces.js'

// Three independent street counters. All measurements use the same depth
// datum at the counter, so customers can reach the central pick-up area.
export function daylight({ node, part, box, ball, dot, cyl, disc, staticRoot, group, obstacles }) {
  const rand = randomize(537),
    c = canvas(2048, 1536),
    pos = [],
    uv = [],
    ids = [],
    { PI, sin, cos } = Math
  const geo = new T.BufferGeometry(),
    lights = []
  const cream = 0xfff5dc,
    wheat = 0xe6b86d,
    coal = 0x251e2b,
    metal = 0xc4c5bf,
    ruby = 0xde3929,
    ice = 0xbee7ec,
    lemon = 0xffc733
  const menus = [
    [-25.2, 0x2489a8, 0x183c69, 0x76cbc6, 'かき氷', '氷', 'MINATO ICE', 'いちご　 ¥400', '抹　茶　 ¥450'],
    [-20, 0xb53124, 0x561d23, 0xb96936, 'たこ焼き', '蛸', 'TAKOYAKI', '６個　 ¥500', '８個　 ¥650'],
    [-14.8, 0x166955, 0x0f453c, 0x91b971, 'レモン水', '柚', 'LEMON SODA', 'ソーダ　 ¥350', 'ゆ　ず　 ¥400'],
  ]
  const css = (h) => new T.Color(h).getStyle()
  function rect(x, y, w, h, col) {
    c.fillStyle = css(col)
    c.fillRect(x, y, w, h)
  }
  function circle(x, y, r, col) {
    c.fillStyle = css(col)
    c.beginPath()
    c.arc(x, y, r, 0, PI * 2)
    c.fill()
  }
  function write(s, x, y, size, width, col) {
    c.fillStyle = css(col)
    c.font = 'bold ' + size + 'px "Yu Mincho","Microsoft YaHei",serif'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(s, x, y, width)
  }
  for (const [i, [X, main, dark, trim, title, symbol, name, item1, item2]] of menus.entries()) {
    const start = ids.length
    const slot = i * 512
    const root = node(staticRoot, X, 0, 17.47)
    const bulb = i
      ? new T.MeshLambertMaterial({ color: i === 1 ? ruby : cream, emissive: i === 1 ? 0xff7d31 : 0xffdd9c })
      : null
    const shade =
      i === 1
        ? new T.LatheGeometry(
            Array.from({ length: 23 }, (_, j) => {
              const y = j / 22 - 0.5
              return new T.Vector2(0.49 * Math.sqrt(1 - 3.33 * y * y) + (j % 2 ? 0.012 : 0), y)
            }),
            22,
          )
        : i === 2
          ? new T.SphereGeometry(0.5, 12, 8)
          : null
    function fixture(x, y, z, w, h, d) {
      const mesh = new T.Mesh(shade, bulb)
      mesh.position.set(X + x, y, 17.47 + z)
      mesh.scale.set(w, h, d)
      group.add(mesh)
    }
    const B = (...p) => box(root, ...p),
      C = (...p) => disc(root, ...p),
      O = (...p) => ball(root, ...p)
    const R = (...p) => part(root, 'shell', ...p),
      F = (...p) => part(root, 'rim', ...p)
    const pole = (col, x, y, z, w, h, ...p) => cyl(root, col, x, y, z, w, h, w, ...p)
    function panel(x, y, z, w, h, u, v, sw, sh) {
      const k = pos.length / 3
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        pos.push(X + x + w * (0.5 - a), y + h * (0.5 - b), 17.47 + z)
        uv.push((u + sw * a) / 2048, 1 - (slot + v + sh * b) / 1536)
      }
      ids.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
    function words(x, y, z, w, h) {
      const letters = shopLetters(title, w, h, 0.032)
      letters.rotation.y = PI
      letters.position.set(X + x, y, 17.47 + z)
      group.add(letters)
    }
    // Print the ice house waves, Edo checkerboard and sliced citrus patterns once.
    c.save()
    c.translate(0, slot)
    rect(0, 0, 2048, 512, dark)
    rect(0, 0, 1440, 250, main)
    c.save()
    c.beginPath()
    c.rect(0, 0, 1440, 250)
    c.clip()
    if (!i) {
      c.lineWidth = 4
      c.strokeStyle = '#cffaff88'
      for (let j = 0; j < 4; j++)
        for (let x = (j % 2) * 41; x < 1500; x += 82)
          for (let r = 11; r <= 43; r += 10) {
            c.beginPath()
            c.arc(x, 185 + j * 22, r, PI, PI * 2)
            c.stroke()
          }
    } else if (i === 1) {
      for (let j = 0; j < 6; j++) for (let k = j % 2; k < 35; k += 2) rect(k * 42, j * 42, 42, 42, 0xa32522)
      rect(0, 8, 1440, 7, wheat)
      rect(0, 235, 1440, 7, wheat)
    } else {
      c.globalAlpha = 0.17
      for (let k = 0; k < 500; k++) circle(rand() * 1440, rand() * 250, rand() * 4 + 1, cream)
      c.globalAlpha = 1
      rect(15, 27, 1410, 4, wheat)
      rect(15, 219, 1410, 4, wheat)
    }
    for (const x of [145, 1295]) {
      circle(x, 125, 95, i === 2 ? lemon : cream)
      if (i === 2) {
        circle(x, 125, 79, cream)
        circle(x, 125, 71, lemon)
        c.save()
        c.translate(x, 125)
        for (let j = 0; j < 8; j++) {
          c.rotate(PI / 4)
          rect(-2, 0, 5, 76, cream)
        }
        c.restore()
      } else write(symbol, x, 129, 135, 164, i === 0 ? ruby : main)
    }
    c.restore()
    rect(0, 261, 1440, 244, i === 2 ? cream : dark)
    write(name, 720, 383, i === 1 ? 126 : 108, 1040, i === 2 ? dark : cream)
    for (const x of [124, 1316]) {
      circle(x, 381, 37, trim)
      circle(x, 381, 27, i === 2 ? dark : main)
      circle(x, 381, 8, cream)
    }
    rect(1452, 6, 588, 500, i === 1 ? coal : cream)
    rect(1464, 18, 564, 154, main)
    write(name, 1746, 98, 68, 510, cream)
    write(item1, 1746, 264, 71, 510, i === 1 ? cream : dark)
    write(item2, 1746, 408, 71, 510, i === 1 ? cream : dark)
    rect(1500, 337, 492, 3, trim)
    c.restore()
    obstacles.push([X - 2.25, X + 2.25, 17.34, 20.68])
    const oak = i === 1 ? 0x592f22 : i === 2 ? 0xad7141 : 0x486681
    const wood = i === 1 ? 0x97502b : i === 2 ? 0xe4b76f : 0xedf4e7
    // Shared joinery, rear shelves and counter. No props in the transfer lane.
    for (const side of [-1, 1]) {
      for (const z of [0.32, 2.86]) {
        B(oak, 1.746 * side, 1.17, z, 0.107, 2.34, 0.101)
        B(dark, 1.746 * side, 0.107, z, 0.124, 0.214, 0.124)
        B(wheat, 1.746 * side, 0.197, z, 0.13, 0.026, 0.13)
      }
      B(oak, side * 1.74, 2.258, 1.6, 0.13, 0.13, 2.95)
      B(oak, side * 1.74, 0.84, 1.6, 0.13, 0.129, 2.63)
      B(dark, side * 1.752, 0.433, 1.6, 0.09, 0.814, 2.46)
      for (let k = 0; k < 13; k++) B(k % 2 ? trim : wood, side * 1.82, 0.459, 0.475 + 0.186 * k, 0.028, 0.748, 0.164)
      for (let y of [1.99, 2.151]) B(wood, side * 1.73, y, 1.6, 0.059, 0.141, 2.48)
      for (let d of [0, 1]) B(oak, side * 1.735, 1.988, 0.64 + 1.928 * d, 0.072, 0.78, 0.084, d ? 0.643 : -0.643)
      B(wood, side * 1.742, 0.925, 1.593, 0.167, 0.067, 2.49)
    }
    // Clear the rear service aisle on the +X side, through to the sliding door.
    B(dark, -0.5, 1.143, 2.898, 2.46, 2.28, 0.067)
    B(dark, 1.22, 2.2, 2.898, 0.98, 0.16, 0.067)
    for (let j = -10; j <= 4; j++) B(j % 2 ? oak : wood, j * 0.161, 1.246, 2.84, 0.146, 1.948, 0.058)
    B(oak, -0.5, 0.486, 2.537, 2.354, 0.948, 0.536)
    for (const y of [1.04, 1.497, 1.982]) {
      B(wood, -0.5, y, 2.532, 2.372, 0.068, 0.554)
      B(wheat, -0.5, y - 0.008, 2.25, 2.373, 0.022, 0.02)
    }
    function bottle(x, y, z, col, h = 0.225) {
      C(col, x, y + h * 0.48, z, 0.107, h, 0.107)
      pole(col, x, y + h + 0.056, z, 0.049, 0.114)
      pole(cream, x, y + 0.104, z, 0.109, 0.088)
      C(ruby, x, y + 0.104, z - 0.056, 0.043, 0.007, 0.043, PI / 2)
      pole(wheat, x, y + h + 0.115, z, 0.056, 0.022)
      part(root, 'cone', col, x, y + h + 0.01, z, 0.1, 0.059, 0.1)
    }
    for (let k = -8; k <= 3; k++) {
      const x = k * 0.181
      if (i === 1) {
        if (k < -2 || k > 4) bottle(x, 1.077, 2.462, k % 2 ? 0x732820 : cream)
        else for (let j = 0; j < 6; j++) B(j % 2 ? cream : wheat, x, 1.103 + j * 0.033, 2.465, 0.167, 0.031, 0.21)
        if (k % 3 === 0 && k < 3)
          for (let j = 0; j < 2; j++) {
            R(j ? dark : main, x, 1.613 + 0.154 * j, 2.478, 0.436, 0.142, 0.316)
            B(wheat, x, 1.613 + 0.154 * j, 2.313, 0.17, 0.031, 0.007)
          }
      } else if (!i) {
        if (k % 2 === 0) {
          const cl = [0xe2486a, 0x259fad, 0xd2942e, 0x89a449][((k + 8) / 2) % 4]
          C(cl, x, 1.202, 2.459, 0.215, 0.253, 0.215)
          pole(dark, x, 1.335, 2.459, 0.221, 0.035)
          pole(cream, x, 1.18, 2.459, 0.218, 0.075)
        }
        if (Math.abs(k) % 3 !== 2)
          for (let j = 0; j < 5; j++) pole(j % 2 === 0 ? cream : trim, x, 1.59 + j * 0.045, 2.44, 0.15, 0.106)
      } else if (k < 0 || k > 5) bottle(x, 1.077, 2.466, k % 3 ? 0xffbd3d : 0x47ac8b)
      else if (k % 2 === 0)
        for (let j = 0; j < 2; j++) {
          C(j ? wheat : lemon, x, 1.167 + 0.169 * j, 2.46, 0.213, 0.162, 0.213)
          pole(dark, x, 1.244 + 0.169 * j, 2.46, 0.218, 0.021)
        }
      if (i === 2 && k % 2 === 0) bottle(x, 1.538, 2.425, k % 4 ? 0x669648 : 0x458576, 0.196)
    }
    B(oak, 0, 0.45, 0.257, 3.496, 0.884, 0.446)
    for (let k = -11; k <= 11; k++) B(k % 3 ? wood : trim, k * 0.15, 0.459, 0.016, 0.14, 0.857, 0.039)
    B(wood, 0, 0.918, 0.245, 3.78, 0.084, 0.49)
    B(i === 1 ? metal : wheat, 0, 0.91, -0.003, 3.781, 0.023, 0.011)
    for (const side of [-1, 1]) B(wood, side * 1.15, 0.918, 0.547, 1.48, 0.084, 0.117)
    // Menu is on the outside edge. Transaction tray at the centre is empty.
    const menu = i === 2 ? -1.38 : 1.38
    B(oak, menu, 1.231, 0.223, 0.612, 0.531, 0.06)
    B(oak, menu, 0.978, 0.219, 0.638, 0.035, 0.249)
    panel(menu, 1.23, 0.188, 0.563, 0.488, 1456, 10, 578, 490)
    R(i === 1 ? 0x4e3332 : dark, 0.285, 0.97, 0.203, 0.255, 0.018, 0.166)
    for (let n = 0; n < 4; n++)
      pole(n % 2 ? wheat : metal, 0.209 + n * 0.045, 0.984, 0.196 + rand() * 0.041, 0.029, 0.005)
    function crest(w, y, z, h) {
      B(dark, 0, y, z + 0.064, w + 0.079, h + 0.077, 0.116)
      panel(0, y, z, w, h, 6, 4, 1428, 241)
      words(0, y, z - 0.006, w * 0.61, h * 0.641)
    }
    function badge(w, y) {
      R(dark, 0, y, -0.025, w + 0.063, 0.408, 0.05)
      panel(0, y, -0.055, w, 0.367, 7, 268, 1426, 229)
    }
    function lamp(x, y, z, d) {
      pole(coal, x, y + 0.271, z, 0.014, 0.263)
      fixture(x, y, z, d, d * 1.41, d)
      for (const s of [-1, 1]) pole(coal, x, y + s * d * 0.7, z, d * 0.56, 0.046)
      for (let n = -4; n <= 4; n++)
        pole(0x982721, x, y + n * d * 0.13, z, d * 1.028 * Math.sqrt(1 - 3.33 * (n * 0.092) ** 2), 0.006)
      pole(wheat, x, y - d * 0.902, z, 0.037, 0.098)
    }

    if (i === 0) {
      // Seaside soda-fountain kiosk with a striped barrel vault and a cast
      // hand-cranked ice shaver. A pair of sweet jars frame the pickup slot.
      for (let j = -7; j <= 7; j++) {
        const a = j * 0.144,
          x = 2.19 * sin(a)
        B(j % 2 ? ice : cream, x, 1.243 + 2.19 * cos(a), 1.33, 0.325, 0.069, 3.724, 0, 0, -a)
        B(main, x, 1.243 + 2.19 * cos(a), 3.211, 0.331, 0.088, 0.081, 0, 0, -a)
        B(j % 2 ? main : trim, x, 1.243 + 2.19 * cos(a), -0.554, 0.333, 0.107, 0.081, 0, 0, -a)
        B(ice, x * 0.657, 2.33, 3.06, 0.259, Math.max(0.01, (1.22 + 2.19 * cos(a) - 2.3) * 1.45), 0.062)
      }
      for (const s of [-1, 1]) B(oak, 0, 2.301, s < 0 ? -0.432 : 2.96, 3.845, 0.129, 0.163)
      // Usable sign board over the open serving window.
      B(ice, 0, 2.68, -0.466, 2.845, 0.674, 0.073)
      for (const side of [-1, 1]) {
        B(main, 1.619 * side, 2.457, -0.468, 0.409, 0.263, 0.087)
        B(cream, 1.502 * side, 2.69, -0.468, 0.216, 0.293, 0.071)
        for (const dx of [0.247, 0.56, 0.873, 1.186, 1.499, 1.812]) {
          B(
            dx === 0.56 || dx === 1.186 || dx === 1.812 ? main : cream,
            (dx - 0.09) * side,
            2.215,
            -0.432,
            0.311,
            0.101,
            0.063,
          )
          C(
            dx === 0.56 || dx === 1.186 || dx === 1.812 ? main : cream,
            (dx - 0.09) * side,
            2.165,
            -0.432,
            0.311,
            0.061,
            0.203,
            PI / 2,
          )
        }
      }
      crest(2.65, 2.693, -0.57, 0.524)
      badge(2.12, 0.516)
      const x = -1.127
      R(main, x, 0.997, 0.27, 0.566, 0.074, 0.429)
      for (const d of [-1, 1]) {
        pole(main, x + 0.192 * d, 1.337, 0.29, 0.061, 0.621)
        pole(wheat, x + 0.192 * d, 1.263, 0.29, 0.071, 0.061)
        B(main, x, 1.283 + (d + 1) * 0.175, 0.482, 0.458, 0.041, 0.039)
      }
      pole(metal, x, 1.305, 0.269, 0.348, 0.058)
      pole(ice, x, 1.416, 0.269, 0.264, 0.167)
      pole(main, x, 1.517, 0.269, 0.286, 0.047)
      pole(metal, x, 1.624, 0.269, 0.052, 0.213)
      pole(ruby, x, 1.748, 0.269, 0.095, 0.046)
      pole(main, x, 1.635, 0.269, 0.077, 0.47, 0, 0, PI / 2)
      F(main, x - 0.258, 1.461, 0.27, 0.439, 0.439, 0.317, 0, PI / 2)
      for (let k = 0; k < 3; k++) B(wheat, x - 0.26, 1.461, 0.27, 0.031, 0.023, 0.398, (k * PI) / 3)
      pole(oak, x - 0.336, 1.477, 0.084, 0.029, 0.171, 0, 0, PI / 2)
      pole(cream, x, 1.107, 0.265, 0.163, 0.136)
      pole(main, x, 1.086, 0.265, 0.169, 0.039)
      for (let j = 0; j < 4; j++) {
        const tx = 0.551 + (j % 2) * 0.236,
          tz = 0.135 + Math.floor(j / 2) * 0.243
        pole(cream, tx, 1.042, tz, 0.152, 0.147)
        pole(main, tx, 1.038, tz, 0.156, 0.036)
        O(cream, tx, 1.129, tz, 0.18, 0.159, 0.181)
        O([0xe44159, 0x79b045, 0x2facdb, lemon][j], tx, 1.174, tz, 0.168, 0.145, 0.159)
        pole(cream, tx + 0.069, 1.203, tz, 0.013, 0.215, 0, 0, -0.279)
      }
      for (const x of [-0.637, -0.478]) bottle(x, 0.962, 0.251, x < -0.56 ? 0xe0404e : 0x1882b7, 0.197)
    } else if (i === 1) {
      // Osaka-style grilled takoyaki. Dark tile eaves, copper ridge and a
      // three-dimensional octopus mascot distinguish it from the blue kiosk.
      const tile = 0x2f3240
      for (const s of [-1, 1]) {
        B(tile, 0, 2.596, 1.375 + s * 0.954, 4.254, 0.105, 2.058, s * 0.356)
        for (let n = -10; n <= 10; n++)
          C(0x44495b, n * 0.201, 2.647, 1.375 + s * 0.954, 0.119, 2.094, 0.119, PI / 2 + s * 0.356)
        B(dark, s * 2.085, 2.623, 1.375 + 0.954, 0.129, 0.182, 2.125, 0.356)
        B(dark, s * 2.085, 2.623, 1.375 - 0.954, 0.129, 0.182, 2.125, -0.356)
        B(coal, 0, 2.267, 1.375 + s * 1.931, 4.27, 0.147, 0.127)
        B(wheat, 0, 2.247, 1.375 + s * 2, 0.274 + 3.94, 0.022, 0.021)
        B(oak, 1.783 * s, 2.178, -0.092, 0.088, 0.132, 1.01)
        lamp(s * 1.786, 1.89, -0.399, 0.384)
      }
      C(coal, 0, 2.993, 1.375, 0.169, 4.401, 0.169, 0, 0, PI / 2)
      for (let k = -4; k <= 4; k++) {
        const x = k * 0.334
        B(k % 2 ? dark : main, x, 2.095, -0.11, 0.323, 0.398, 0.034)
        B(wheat, x, 1.938, -0.13, 0.308, 0.017, 0.012)
      }
      crest(3.083, 2.433, -0.633, 0.429)
      badge(2.1, 0.473)
      O(ruby, 0, 2.887, -0.544, 0.543, 0.524, 0.425)
      for (const s of [-1, 1]) {
        O(cream, s * 0.084, 2.941, -0.738, 0.095, 0.104, 0.04)
        O(coal, s * 0.079, 2.939, -0.756, 0.045, 0.076, 0.026)
        O(ruby, s * 0.282, 2.765, -0.57, 0.179, 0.136, 0.138)
        O(ruby, s * 0.331, 2.806, -0.579, 0.099, 0.142, 0.134)
      }
      F(0xf9a289, 0, 2.824, -0.751, 0.136, 0.126, 0.159)
      O(dark, 0, 2.824, -0.751, 0.1, 0.088, 0.039)
      R(metal, -1.078, 1.025, 0.245, 1.191, 0.132, 0.485)
      B(coal, -1.078, 1.099, 0.245, 1.154, 0.022, 0.476)
      for (let n = 0; n < 27; n++) {
        const x = -1.571 + (n % 9) * 0.122,
          z = 0.092 + Math.floor(n / 9) * 0.151
        pole(0x543c36, x, 1.115, z, 0.119, 0.012)
        if (n % 5 === 1) continue
        O(n % 2 ? 0xc97732 : 0xe49b4e, x, 1.14, z, 0.104, 0.095, 0.104)
        O(0x893718, x, 1.17, z, 0.084, 0.043, 0.084)
        for (let k = -1; k <= 1; k++)
          B(cream, x + 0.017 * k, 1.194 - 0.003 * Math.abs(k), z, 0.005, 0.004, 0.052, 0, 0.189)
        dot(root, 0x6d8d3b, x, 1.2, z, 0.034, 0.011, 0.024)
      }
      for (let n = 0; n < 3; n++) C(ruby, -1.452 + n * 0.335, 1.025, -0.008, 0.054, 0.034, 0.054, PI / 2)
      R(wheat, 0.737, 0.989, 0.188, 0.401, 0.051, 0.254)
      for (let n = 0; n < 6; n++) {
        const x = 0.615 + (n % 3) * 0.119,
          z = 0.125 + Math.floor(n / 3) * 0.122
        O(0xca7634, x, 1.055, z, 0.11, 0.112, 0.108)
        O(0x783b27, x, 1.087, z, 0.106, 0.054, 0.104)
        for (let k = -1; k <= 1; k++) B(cream, x + 0.022 * k, 1.114 - k * k * 0.003, z, 0.006, 0.006, 0.058, 0, 0.354)
        O(0x729535, x, 1.117, z, 0.026, 0.007, 0.038)
      }
      pole(dark, 0.654, 1.038, 0.442, 0.145, 0.142)
      for (let n = 0; n < 15; n++)
        pole(wheat, 0.612 + rand() * 0.076, 1.151, 0.418 + rand() * 0.051, 0.008, 0.253, 0, 0, rand() * 0.167 - 0.086)
      bottle(0.902, 0.965, 0.419, 0x7d3021, 0.148)
    } else {
      // Garden lemonade bar with a shallow pergola, garland and citrus crates.
      const leaf = 0x33744a
      B(wood, 0, 2.382, 1.831, 3.82, 0.104, 2.612)
      for (let k = -6; k <= 6; k++) {
        const x = k * 0.316
        B(oak, x, 2.412, 1.856, 0.083, 0.144, 2.735)
        B(k % 2 ? cream : 0x92c795, x, 2.312, 0.018, 0.317, 0.041, 1.379, -0.247)
        B(k % 2 ? cream : 0x92c795, x, 2.113, -0.646, 0.314, 0.118, 0.026)
      }
      B(main, 0, 2.499, 0.627, 3.91, 0.199, 0.122)
      B(wood, 0, 2.67, 0.627, 3.209, 0.633, 0.116)
      crest(2.954, 2.712, 0.427, 0.454)
      badge(2.093, 0.483)
      for (const s of [-1, 1]) {
        for (let n = 0; n < 24; n++) {
          const x = (1.38 + rand() * 0.594) * s,
            z = 0.388 + rand() * 0.507
          const y = 2.581 + rand() * 0.182 - 0.235 * Math.abs(1.71 - Math.abs(x))
          O(n % 2 ? leaf : 0x779638, x, y, z, 0.153, 0.112, 0.277, 0, rand() * PI, rand() - 0.5)
          if (n % 5 === 0) O(lemon, x, y + 0.032, z - 0.075, 0.107, 0.119, 0.098)
        }
        B(main, s * 1.744, 1.918, -0.088, 0.049, 0.043, 0.817)
        pole(dark, s * 1.744, 1.821, -0.396, 0.013, 0.19)
        part(root, 'cone', main, s * 1.744, 1.699, -0.396, 0.334, 0.14, 0.334, PI)
        fixture(s * 1.744, 1.619, -0.396, 0.145, 0.146, 0.142)
      }
      R(wood, 0.917, 1.034, 0.278, 0.84, 0.15, 0.417)
      for (let k = 0; k < 2; k++) {
        const x = 0.718 + 0.393 * k
        pole(metal, x, 1.136, 0.295, 0.306, 0.058)
        pole(k ? 0xf4ba27 : 0x9dbc53, x, 1.354, 0.295, 0.297, 0.391)
        pole(cream, x, 1.552, 0.295, 0.328, 0.037)
        pole(wheat, x, 1.59, 0.295, 0.078, 0.056)
        C(wheat, x, 1.206, 0.1, 0.042, 0.131, 0.042, PI / 2)
        pole(metal, x, 1.195, 0.048, 0.041, 0.071)
        B(main, x, 1.254, 0.058, 0.027, 0.076, 0.02)
        for (let j = -1; j < 2; j++) {
          C(cream, x + 0.049 * j, 1.372 + 0.078 * j, 0.154, 0.095, 0.013, 0.095, PI / 2)
          C(lemon, x + 0.049 * j, 1.372 + 0.078 * j, 0.146, 0.084, 0.012, 0.084, PI / 2)
        }
      }
      for (let j = 0; j < 3; j++) {
        const x = -0.891 + 0.19 * j
        pole(lemon, x, 1.077, 0.148, 0.133, 0.222)
        pole(cream, x, 1.193, 0.148, 0.14, 0.017)
        pole(main, x, 1.263, 0.148, 0.014, 0.159, 0, 0, 0.168)
        C(cream, x + 0.028, 1.178, 0.083, 0.079, 0.019, 0.079, PI / 2)
        C(lemon, x + 0.028, 1.178, 0.075, 0.072, 0.015, 0.072, PI / 2)
      }
      for (const s of [-1, 1]) {
        const x = 1.798 * s
        B(oak, x, 0.351, -0.014, 0.524, 0.664, 0.472)
        for (let n = 0; n < 5; n++) B(wood, x, 0.117 + n * 0.135, -0.254, 0.528, 0.1, 0.028)
        for (let n = 0; n < 14; n++) {
          const y = 0.731 + 0.098 * Math.floor(n / 10)
          O(
            n % 4 ? lemon : 0xaac145,
            x + ((n % 5) - 2) * 0.095,
            y,
            -0.108 + Math.floor((n % 10) / 5) * 0.165,
            0.124,
            0.107,
            0.128,
          )
          if (n % 3 === 0)
            O(
              leaf,
              x + ((n % 5) - 2) * 0.095,
              y + 0.041,
              -0.11 + Math.floor((n % 10) / 5) * 0.165,
              0.135,
              0.045,
              0.07,
              0,
              rand(),
              0.417,
            )
        }
      }
    }
    geo.addGroup(start, ids.length - start, i)
    const strip = new T.Mesh(new T.BoxGeometry(3.28, 0.029, 0.061), new T.MeshBasicMaterial({ color: 0xffdf9c }))
    strip.position.set(X, 2.177, 17.66)
    group.add(strip)
    lights.push({ strip: strip.material, bulb })
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  const map = texture(c.canvas)
  const boards = menus.map(
    () => new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: 0xffdeb1, emissiveMap: map }),
  )
  group.add(new T.Mesh(geo, boards))
  return {
    update(life, day) {
      boards.forEach((board, id) => {
        const clerk = life?.actors.find((a) => a.kind === 'staff' && a.shop?.id === id)
        const power = clerk?.onDuty === false ? (clerk.openness ?? 0) * 0.34 : 1
        board.emissiveIntensity = power * (0.075 + 0.62 * (1 - day))
        const { strip, bulb } = lights[id]
        strip.color.setHex(0xffdf9c).multiplyScalar(0.14 + power * (1.31 - day * 0.49))
        if (bulb) bulb.emissiveIntensity = power * (0.14 + (1 - day) * 1.17)
      })
    },
  }
}
