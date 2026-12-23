import * as T from 'three'
import { floorStyle } from './poses.js'
import { tops, topPosition } from './garments.js'
import { canvas, texture } from './surfaces.js'
const { sin, cos, PI, abs, max, min, pow } = Math,
  Tau = 2 * PI
const { lerp, smoothstep, clamp } = T.MathUtils
const V = (...p) => new T.Vector3(...p)
const dye = (x, k = 1) => new T.Color(x).multiplyScalar(k)
const chalk = 0xfff8e8,
  navy = 0x273146,
  ink = 0x201f2b,
  brass = 0xe4ad60,
  steel = 0xbaced4
const coats = [0xc45d45, 0x437674, 0x465e82, 0x9b5768, 0xcaa786, 0x36475d, 0x695960, 0x6286ac, 0x8c834d, 0x433954]
const leather = [0x885037, 0x323645, 0xbe7541, 0x734459, 0x335453, 0x5d6088, 0xb45047, 0x567d99, 0xd1ab7e, 0x543634]
const trims = [0xfbcd65, 0xf0b799, 0xaed6cf, 0xe97e68, 0xf9edcd, 0xa4c8e5, 0xef9686, 0xb6adcf, 0xe8d884, 0xc58058]
const pair = [0x762a43, 0xeeaf59, 0x226377, 0x98485f, 0x437963, 0x583758, 0xb73342, 0xf8d799, 0x333463, 0xc46335]
const style = (n) => [n % 10, Math.floor(n / 10)]
const mix = (c, a, t) => dye(c).lerp(dye(a), t)

// One cloth atlas. Pattern tiles have their own repeated edge pixels so
// diagonal seams and distant mip levels are not fringed with adjacent dyes.
function fabricAtlas() {
  const atlas = canvas(2048, 2560),
    N = 240
  // Five collections of ten festival prints. Independent screen colours
  // and overprinted designs keep even a shared flower or crest distinctive.
  const collections = [
    ['#fff3d3', '#97d9d3', '#f3969f', '#f1c279', '#1b3051'],
    ['#f2f1dc', '#8fd0cc', '#7cb3da', '#d6b265', '#122c46'],
    ['#fbe1ae', '#b7d2a3', '#e0a0bb', '#f6cb72', '#592355'],
    ['#ffeadf', '#83c19d', '#e05e56', '#f1bf82', '#492e49'],
    ['#d0eff7', '#89d9dc', '#d8bafa', '#fff595', '#222960'],
  ]
  for (let tile = 0; tile < 70; tile++) {
    const collection = tile < 30 ? 0 : Math.floor((tile - 20) / 10),
      t = tile < 30 ? tile : tile % 10
    const [ivory, sea, rose, honey, night] =
      collection > 0 && t % 3 === 2 ? collections[(collection + 2) % 5] : collections[collection]
    const c = canvas(N)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    function rect(x, y, w, h, col) {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    function line(points, col, w = 3) {
      c.beginPath()
      for (const [x, y] of points) c.lineTo(x, y)
      c.strokeStyle = col
      c.lineWidth = w
      c.stroke()
    }
    function oval(x, y, w, h, col, rotation = 0) {
      c.beginPath()
      c.ellipse(x, y, w, h, rotation, 0, Tau)
      c.fillStyle = col
      c.fill()
    }
    function arc(x, y, r, col, w = 3, end = Tau) {
      c.beginPath()
      c.arc(x, y, r, 0, end)
      c.lineWidth = w
      c.strokeStyle = col
      c.stroke()
    }
    function flower(x, y, r, col, count = 5) {
      for (let m = 0; m < count; m++) {
        const a = (Tau * m) / count - 0.4
        oval(x + r * 0.6 * cos(a), y + r * 0.6 * sin(a), r * 0.56, (r * 1.41) / count, col, a)
      }
      oval(x, y, 0.21 * r, 0.21 * r, honey)
      for (let m = 0; m < 6; m++)
        oval(x + 0.26 * r * cos((m * PI) / 3), y + 0.26 * r * sin((m * PI) / 3), 1.8, 1.8, ivory)
    }
    function periodic(fn) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          c.save()
          c.translate(i * N, j * N)
          fn()
          c.restore()
        }
    }
    if (collection === 1) {
      // Katazome: resist-dyed medallions with ten separate radial stencils.
      periodic(() => {
        for (let [x, y] of [
          [60, 60],
          [180, 180],
        ]) {
          c.save()
          c.translate(x, y)
          c.rotate(y > 100 ? PI / 4 : 0)
          const n = [3, 4, 5, 6, 7, 8, 9, 10, 12, 16][t]
          if (t % 2 === 0) oval(0, 0, 52, 52, night + 'be')
          if (t === 9 || t === 3) oval(0, 0, 48, 48, sea + 'da')
          for (let j = 0; j < n; j++) {
            const a = (Tau * j) / n,
              rx = 48 * cos(a),
              ry = 48 * sin(a)
            if (t % 3 === 0)
              line(
                [
                  [0, 0],
                  [rx, ry],
                  [37 * cos(a + PI / n), 37 * sin(a + PI / n)],
                  [0, 0],
                ],
                ivory,
                3.2,
              )
            if (t % 3 === 1) oval(0.64 * rx, 0.64 * ry, 23, 33 / Math.sqrt(n), j % 2 ? sea : ivory, a)
            if (t % 3 === 2) arc(rx * 0.65, ry * 0.65, 25, j % 2 ? sea : ivory, 3)
            oval(1.24 * rx, 1.24 * ry, 3, 3, honey)
          }
          if (t % 2) arc(0, 0, 55, ivory, 2)
          flower(0, 0, 12, rose)
          c.restore()
        }
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) oval(80 * i, 80 * j, 2.1, 2.1, ivory)
      })
    } else if (collection === 2) {
      // Garden sprays in diagonal drifts. Each stem has its own bend and leaf pairs.
      periodic(() => {
        if (t === 2 || t === 7)
          for (let i = 0; i < 4; i++)
            line(
              [
                [i * 60, 0],
                [i * 60, 240],
              ],
              sea + 'a0',
              i % 2 ? 3 : 13,
            )
        if (t === 3 || t === 8)
          for (let j = 0; j < 3; j++)
            for (let i = -1; i < 4; i++)
              for (let k = 0; k < 3; k++) arc(80 * i + (j % 2) * 40, j * 80, 32 - 7 * k, honey + 'ac', 2.5, PI)
        for (const d of [-1, 1]) {
          c.save()
          c.translate(120 + 58 * d, 120 + d * 40)
          c.rotate(d * (0.24 + 0.044 * t))
          c.strokeStyle = sea
          c.lineWidth = 2.5
          c.beginPath()
          c.moveTo(-18, 94)
          c.bezierCurveTo(-66, 0, 54, -29, 5, -99)
          c.stroke()
          for (let j = 0; j < 5; j++) {
            const sign = j % 2 ? 1 : -1,
              x = 21 * sin((j - 1.6) * 1.25),
              y = 60 - j * 27
            oval(x + 12 * sign, y, 14 + t * 0.91, 4 + t * 0.36, sea, -sign * 0.64)
          }
          if (t === 1 || t === 6) {
            for (let j = 0; j < 6; j++)
              for (const e of [1, -1])
                oval(8 + e * (11 - j), -64 + j * 14, 13 - j, 7 - j * 0.6, j > 3 ? ivory : rose, -e * 0.96)
          } else flower(8, -63, (t % 5) * 5.6 + 16, d === 1 ? rose : ivory, 4 + (t % 5))
          flower(-12, 21, (t % 3) * 6 + 13, t % 2 ? honey : rose, t + 4)
          if (t >= 5) flower(19, -28, t === 9 ? 23 : 12, ivory, 7)
          c.restore()
        }
      })
    } else if (collection === 3) {
      // Fire-festival textiles: flowing gold cords, folding fans, lanterns and plum crests.
      periodic(() => {
        for (let i = -1; i <= 2; i++) {
          const y = i * 120
          for (let j = 0; j < 2; j++)
            line(
              Array.from({ length: 31 }, (_, k) => [
                k * 8,
                y + 6 * j + (t < 3 ? 0 : t < 6 ? 11 : 19) * sin((k * Tau) / 30),
              ]),
              t >= 7 && j === 0 ? sea + 'ae' : honey + 'b3',
              t >= 7 && j === 0 ? 12 : 2.1,
            )
          const x = i % 2 ? 64 : 184
          c.save()
          c.translate(x, y + 60)
          c.rotate(i % 2 ? 0.16 : -0.23)
          if (t % 3 === 0) {
            oval(0, 0, 24 + t, 38, rose)
            for (let k = -2; k <= 2; k++) rect(-21 - k * k * -0.8, k * 9 - 1, 42 - 1.6 * k * k, 1.6, ivory)
            for (let k of [-1, 1]) rect(-17, k * 33 - 4, 34, 8, night)
            flower(0, 0, 13, ivory, 5 + t)
          } else if (t % 3 === 1) {
            for (let j = -9; j <= 9; j++) {
              const a = j * (0.084 + 0.004 * t)
              line(
                [
                  [0, 33],
                  [76 * sin(a), 33 - 76 * cos(a)],
                ],
                honey,
                1.9,
              )
              line(
                [
                  [19 * sin(a), 33 - 19 * cos(a)],
                  [74 * sin(a), 33 - 74 * cos(a)],
                ],
                j % 2 ? rose : ivory,
                5,
              )
            }
            flower(0, -14, 13, sea, 5 + (t % 5))
          } else {
            for (let k = 0; k < 5; k++) flower(30 * cos((k * Tau) / 5), 30 * sin((k * Tau) / 5), 14 + k, ivory, t + 2)
            flower(0, 0, 18, rose)
          }
          c.restore()
          flower(240 - x, 60 + y, 11 + t, sea, 4 + (t % 4))
        }
      })
    } else if (collection === 4) {
      // Celestial collection: moon phases, constellations, shooting stars and radiating discs.
      periodic(() => {
        for (let i = 0; i < 23; i++) {
          const x = (33 * i + 17 * t) % 240,
            y = (31 * i * i + 11 * i) % 240,
            r = 1.1 + (i % 3)
          oval(x, y, r, r, honey)
          if (i % 5 === 0)
            line(
              [
                [x, y],
                [x - 39 - t * 5, y + 21],
              ],
              sea + '91',
              1.5,
            )
        }
        c.save()
        c.translate(122, 120)
        c.rotate(0.44 * t)
        if (t % 2) {
          oval(0, 0, 41, 41, ivory)
          c.globalCompositeOperation = 'destination-out'
          oval(10 + t * 2, -13, 39, 39, ivory)
          c.globalCompositeOperation = 'source-over'
          flower(22, -2, 14, rose, t + 3)
        } else
          for (let k = 0; k < 20 + t * 2; k++) {
            const a = (Tau * k) / (20 + 2 * t),
              r = k % 2 ? 33 : 59 + t
            line(
              [
                [9 * sin(a), 9 * cos(a)],
                [r * sin(a), r * cos(a)],
              ],
              k % 2 ? rose : sea,
              2.4,
            )
            oval((r + 6) * sin(a), (r + 6) * cos(a), 3, 3, ivory)
          }
        arc(0, 0, 78, ivory + 'ae', 1.8, PI * (1 + t * 0.09))
        c.restore()
      })
    } else if (t === 0 || t === 7)
      periodic(() => {
        line(
          [
            [-10, 110],
            [34, 114],
            [100, 84],
            [128, 22],
            [146, -12],
          ],
          ivory + 'a1',
          2,
        )
        for (let [x, y] of [
          [42, 90],
          [107, 50],
          [181, 205],
        ])
          oval(x, y, 21, 6, sea, -1.08)
        flower(53, 49, 32, t === 7 ? ivory : rose, t === 7 ? 11 : 5)
        flower(129, 78, 19, ivory, 6)
        flower(163, 153, 42, t === 7 ? rose : ivory, t === 7 ? 12 : 5)
        flower(50, 203, 15, honey)
        oval(202, 44, 4, 4, ivory)
      })
    else if (t === 1)
      for (let j = -1; j <= 4; j++)
        for (let i = -1; i <= 2; i++) {
          const x = i * 120 + (j % 2) * 60,
            y = j * 60
          for (let r = 59; r > 2; r -= 11) arc(x, y, r, r === 59 ? ivory : sea + 'da', 3, -PI)
        }
    else if (t === 2 || t === 8)
      periodic(() => {
        for (let [x, y, r] of [
          [43, 66, 54],
          [183, 43, 21],
          [133, 170, 67],
        ]) {
          if (t === 2)
            for (let i = 0; i < 32; i++) {
              const a = (i * Tau) / 32
              const ray = (k) => [x + r * k * cos(a), y + r * k * sin(a)]
              line([ray(0.2), ray(i % 2 ? 0.6 : 0.88)], i % 2 ? rose : honey, 1.9)
              oval(...ray(i % 2 ? 0.7 : 1), 2.9, 2.9, ivory)
            }
          else {
            for (let i = 0; i < 17; i++) {
              const a = (i - 8) * 0.123
              line(
                [
                  [x, y],
                  [x + r * sin(a), y - r * cos(a)],
                ],
                i % 2 === 0 ? honey : ivory,
                1.7,
              )
              if (i < 16)
                line(
                  [
                    [x + r * 0.43 * sin(a), y - r * 0.43 * cos(a)],
                    [x + r * 0.91 * sin(a), y - r * 0.91 * cos(a)],
                  ],
                  i % 2 === 0 ? rose : ivory,
                  4,
                )
            }
            flower(x, y - r * 0.65, 0.19 * r, sea)
          }
        }
      })
    else if (t === 3 || t === 6)
      periodic(() => {
        for (let x = 0; x < 240; x += 80)
          for (let y = 0; y < 240; y += 80) {
            const p = (r, a) => [x + r * cos(a), y + r * sin(a)]
            if (t === 3) {
              for (let i = 0; i < 8; i++) {
                let a = (i * PI) / 4
                line([[x, y], p(i % 2 ? 57 : 40, a)], ivory + 'ba', 1.7)
                line([p(30, a), p(22, a + PI / 8), p(30, a + PI / 4)], honey, 1.8)
              }
            } else {
              oval(x, y, 34, 34, sea + '4b')
              arc(x, y, 32, ivory + 'b6', 1.9)
              arc(x, y, 26, ivory + '87', 1.9)
              flower(x, y, 16, ivory, 4)
            }
          }
      })
    else if (t === 4)
      periodic(() => {
        for (let [x, y, a] of [
          [65, 44, 0.38],
          [168, 163, -0.7],
        ]) {
          c.save()
          c.translate(x, y)
          c.rotate(a)
          oval(0, 0, 34, 19, rose)
          oval(-12, -5, 18, 12, ivory)
          oval(-19, -6, 4, 4, night)
          for (const j of [-1, 1]) oval(40, j * 16, 27, 8, rose, 0.54 * j)
          oval(1, 12, 17, 5, honey, 0.7)
          c.restore()
          arc(x + 60, y - 21, 6, ivory, 2)
          arc(x + 67, y - 34, 3, sea, 2)
        }
        for (let x of [44, 172]) for (let i = 0; i < 3; i++) arc(x, 114, 8 + 11 * i, sea, 2)
      })
    else if (t === 5 || t === 9)
      periodic(() => {
        for (let [x, y, a] of [
          [58, 52, -0.61],
          [170, 162, 0.44],
        ]) {
          c.save()
          c.translate(x, y)
          c.rotate(a)
          if (t === 5) {
            for (const j of [-1, 1]) {
              oval(j * 32, -10, 31, 10, ivory + 'dd', -j * 0.54)
              oval(j * 28, 12, 24, 7, sea + 'e1', j * 0.342)
            }
            oval(0, 18, 4, 39, honey)
            oval(0, -15, 7, 7, honey)
          } else {
            line(
              [
                [0, 69],
                [0, -68],
              ],
              ivory,
              3,
            )
            for (let j = -1; j <= 1; j++)
              for (let s of [-1, 1]) oval(19 * s, j * 42 - 13, 29, 7, j % 2 ? sea : honey, -s * 0.667)
          }
          c.restore()
        }
        flower(56, 146, 13, rose)
      })
    else if (t === 10 || t === 16 || t === 21)
      for (let i = 0; i < 4; i++) {
        const k = i * 60
        rect(0, k, 240, 12, t === 10 ? night + 'aa' : ivory + '47')
        rect(0, k + 18, 240, 3, ivory + 'b0')
        if (t !== 10) {
          rect(k, 0, 12, 240, night + '63')
          rect(k + 19, 0, 3, 240, honey + 'aa')
        }
      }
    else if (t === 11 || t === 15 || t === 22)
      for (let x = 0; x < 8; x++)
        for (let y = 0; y < 8; y++) {
          if (t === 11) oval(x * 30 + 8 + (y % 2) * 14, y * 30 + 8, 4, 4, ivory + 'b3')
          else rect(x * 30, y * 30, 30, 30, (x + y) % 2 ? night + '21' : ivory + '1c')
        }
    else if (t === 12 || t === 19 || t === 23)
      periodic(() => {
        for (let i = 0; i < 240; i += 60)
          for (let j = 0; j < 240; j += 60) {
            if (t === 12) flower(i + (j % 120 ? 0 : 30), j, 9, i % 120 ? rose : ivory)
            else
              line(
                [
                  [i, j],
                  [i + 30, j + 30],
                  [i, j + 60],
                  [i - 30, j + 30],
                  [i, j],
                ],
                t === 19 ? night + '4e' : ivory + '8a',
                2,
              )
          }
      })
    else if (t < 25)
      for (let i = 0; i < 240; i += 20) {
        if (t === 13 || t === 17 || t === 20) rect(i, 0, 2, 240, ivory + '40')
        else if (t === 18)
          for (let j = -240; j < 240; j += 240)
            line(
              [
                [j + i, 0],
                [j + i + 240, 240],
              ],
              night + '36',
              3,
            )
        else if (t === 24) rect(0, i, 240, 2, ivory + '4b')
      }
    else {
      oval(120, 120, 115, 115, ivory)
      oval(120, 120, 104, 104, [night, '#257778', '#e17454', '#3a567e', '#813c53'][t - 25])
      arc(120, 120, 92, ivory, 3)
      if (t === 25) {
        oval(120, 83, 31, 31, honey)
        for (let j = 0; j < 3; j++)
          line(
            Array.from({ length: 12 }, (_, i) => [52 + i * 12, 129 + 14 * j + 6 * sin(i * 1.5)]),
            ivory,
            6,
          )
      } else if (t === 26) {
        line(
          [
            [44, 149],
            [88, 77],
            [121, 123],
            [151, 66],
            [193, 149],
            [44, 149],
          ],
          ivory,
          10,
        )
        oval(73, 66, 9, 9, honey)
      } else if (t === 27) flower(120, 120, 68, ivory, 8)
      else if (t === 28) {
        arc(120, 64, 15, ivory, 9)
        line(
          [
            [120, 79],
            [120, 174],
          ],
          ivory,
          11,
        )
        line(
          [
            [90, 96],
            [150, 96],
          ],
          ivory,
          9,
        )
        line(
          [
            [60, 129],
            [86, 162],
            [120, 178],
            [156, 162],
            [180, 129],
          ],
          ivory,
          10,
        )
      } else {
        c.fillStyle = ivory
        c.textAlign = 'center'
        c.font = '900 italic 112px Georgia'
        c.fillText('K', 118, 146)
        c.font = 'bold 22px sans-serif'
        c.fillText('K O B E', 120, 177)
      }
    }
    const x = (tile % 8) * 256 + 8,
      y = (tile >> 3) * 256 + 8
    atlas.save()
    atlas.beginPath()
    atlas.rect(x - 8, y - 8, 256, 256)
    atlas.clip()
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) atlas.drawImage(c.canvas, x + i * N, y + j * N, N, N)
    atlas.restore()
    c.canvas.width = 1
  }
  return texture(atlas.canvas)
}

// A surface with an angular back seam and continuous cloth coordinates.
// The shape on the two sides may differ, as on a coat with turned lapels.
function shell(n, m, fn) {
  const pos = [],
    faces = [],
    uv = [],
    rgb = []
  for (let j = 0; j < m; j++)
    for (let i = 0; i <= n; i++) {
      const s = i / n,
        t = j / (m - 1)
      const [x, y, z, u = s, v = t, k = 1] = fn(s, t, i, j)
      pos.push(x, y, z)
      uv.push(u, v)
      rgb.push(k, k, k)
      if (i && j) {
        const a = j * (n + 1) + i
        faces.push(a - n - 2, a - n - 1, a - 1, a - n - 1, a, a - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
function lathe(rows, n = 24) {
  return shell(n, rows.length, (s, t, i, j) => {
    const [y, w, d = w, z = 0, k = 1] = rows[j],
      a = (s - 0.5) * Tau
    return [w * sin(a), y, d * cos(a) + z, s, t, k]
  })
}
export function makeWardrobe({ shape, detailMats, simplified, fine, part, tailor, group }) {
  const cloth = detailMats.shirt0,
    atlas = fabricAtlas(),
    prepare = cloth.onBeforeCompile
  function textile(patch = false) {
    const m = cloth.clone()
    m.side = T.DoubleSide
    m.map = atlas
    m.vertexColors = !patch
    m.customProgramCacheKey = () => (patch ? 'wardrobe-patch' : 'wardrobe-weave')
    m.onBeforeCompile = function (s, r) {
      prepare.call(this, s, r)
      // Keep the actor batching API: reserve the lower seven bits of the
      // linear blue channel for a swatch. Unpack before lighting.
      s.vertexShader =
        'varying vec2 tileOrigin;\n' +
        s.vertexShader.replace(
          '#include <color_vertex>',
          `
     #include <color_vertex>
     float raw=instanceColor.b*4096.;
     float swatch=floor(fract(raw)*128.+.125);
     tileOrigin=vec2(mod(swatch,8.),9.-floor(swatch/8.));
     vColor.b*=floor(raw)/max(.001,raw);
   `,
        )
      s.fragmentShader =
        'varying vec2 tileOrigin;\n' +
        s.fragmentShader.replace('#include <map_fragment>', '').replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec2 span=vec2(.1171875,.09375);
    vec2 offsetUV=tileOrigin*vec2(.125,.1)+vec2(.00390625,.003125)+fract(vMapUv)*span;
    vec4 clothInk=textureGrad(map,offsetUV,dFdx(vMapUv)*span,dFdy(vMapUv)*span);
    ${patch ? 'if(clothInk.a<.53) discard;' : ''}
    diffuseColor.rgb=mix(diffuseColor.rgb,clothInk.rgb,clothInk.a);
   `,
        )
    }
    return m
  }
  const printed = textile(),
    badgeMat = textile(true)
  function register(k, build, material = cloth, proxy = null) {
    if (!shape[k]) {
      shape[k] = build()
      detailMats[k] = material
      if (proxy === true) fine.add(k)
      else if (proxy) simplified[k] = proxy
    }
    return k
  }
  function swatch(base, t) {
    const c = dye(base)
    c.b = (Math.round(c.b * 4096) + t / 128) / 4096
    return c
  }
  const badge = register('sewnBadge', () => new T.PlaneGeometry(1, 1), badgeMat, true)
  const mark = (p, id, x, y, z, r, yaw = 0, pitch = 0) =>
    part(p, badge, swatch(chalk, 25 + (id % 5)), x, y, z, r, r, 1, pitch, yaw)
  const box = (p, ...v) => part(p, 'shell', ...v)
  const patch = (p, ...v) => part(p, 'stitch', ...v)
  const pouch = (p, ...v) => part(p, 'pouch', ...v)
  const disk = (p, ...v) => part(p, 'disk', ...v)
  const pin = (p, ...v) => part(p, 'secondary', ...v)
  const up = V(0, 1, 0)
  function line(p, c, a, b, w, k = 'lace', d = w) {
    const direction = V(...a).sub(V(...b)),
      center = V(...b).addScaledVector(direction, 0.5)
    const n = part(p, k, c, center.x, center.y, center.z, w, direction.length() + 0.001, d)
    n.quaternion.setFromUnitVectors(up, direction.normalize())
    return n
  }
  function frame(p, x, y, z, rx = 0, ry = 0, rz = 0) {
    const n = new T.Object3D()
    p.add(n)
    n.position.set(x, y, z)
    n.rotation.set(rx, ry, rz, 'YXZ')
    return n
  }
  // Sample seam tapes on the same rippled shirt surface used by the
  // tailor. A single strip follows the body, including over the shoulder.
  function tape(p, key, col, path, w, d = 0.005) {
    const k = register('tape' + key, () => {
      const spline = new T.CatmullRomCurve3(path.map((q) => V(...q)))
      const pts = spline.getSpacedPoints(31)
      return shell(8, 32, (s, t, i, j) => {
        const q = pts[j],
          dir = spline.getTangentAt(t)
        const norm = V(q.x * 5, smoothstep(q.y, 0.43, 0.515) * 1.4, q.z * 11)
        const u = V().crossVectors(dir, norm).normalize()
        const v = V().crossVectors(dir, u).normalize()
        const a = s * Tau
        const square = (q) => Math.sign(q) * pow(abs(q), 0.38)
        const r = q
          .clone()
          .addScaledVector(u, square(cos(a)) * w * 0.5)
          .addScaledVector(v, square(sin(a)) * d * 0.5)
        return [r.x, r.y, r.z, s, t, 0.86 + 0.14 * abs(sin(a))]
      })
    })
    part(p, k, col, 0, 0, 0)
  }

  // Extend the arm around the existing elbow joint. The wrist and palm
  // always retain their original joint positions for holding props.
  function sleeve(a, shoulder, elbow, side, armW, width) {
    const long = a.coat >= 0 || a.kimono >= 0
    const [cut, v] = style(long ? a.coat : a.top)
    if (a.kimono >= 0 || a.kind === 'staff' || a.kind === 'driver') {
      if (long) {
        part(shoulder, 'longUpper', a.shirt, 0, 0, 0, armW, 1, armW)
        part(elbow, 'longLower', a.shirt, 0, 0, 0, armW, 1, armW)
      } else part(shoulder, 'shortSleeve' + side, a.shirt, -0.003 * side, 0, 0, width, 1, width)
      return
    }
    const accent = long ? trims[(cut + v * 3) % 10] : pair[(cut + v * 3) % 10]
    const base = a.shirt
    if (long) {
      const upper = [1.12, 1.04, 1.04, 1.17, 1.24, 1.14, 1.09, 1.06, 1.15, 1.28][cut] * armW
      const cuff = [1.03, 1.26, 1.09, 1.22, 1.14, 1.34, 1.01, 1.18, 1.29, 1.1][cut] * armW
      const rolled = cut === 2 || cut === 7 || (v === 4 && cut !== 9)
      const color = cut === 0 || cut === 7 ? (v === 3 ? accent : chalk) : base
      const lower = register(
        'jacketCuff' + cut,
        () =>
          shell(18, 13, (s, t, i, j) => {
            const [y, r] = [
              [-0.253, 0.019],
              [-0.255, 0.029],
              [-0.251, 0.033],
              [-0.225, 0.033],
              [-0.213, 0.034],
              [-0.21, 0.038],
              [-0.193, 0.04],
              [-0.161, 0.039],
              [-0.121, 0.042],
              [-0.067, 0.044],
              [-0.011, 0.047],
              [0.025, 0.039],
              [0.037, 0.005],
            ][j]
            const angle = (s - 0.5) * Tau
            const cinch = j >= 5 && (cut === 0 || cut === 4 || cut === 9) ? 0.008 : 0
            const roll = cut === 9 ? 0.004 * (1 - cos((y + 0.012) * 97)) : 0
            const wr = r + cinch + roll + 0.001 * sin(angle * 6 + y * 18)
            return [wr * sin(angle), y, wr * 1.07 * cos(angle), s, t, j === 1 || j === 4 ? 0.74 : 1]
          }),
        printed,
      )
      part(shoulder, 'longUpper', color, 0, 0, 0, upper, 1, upper)
      if (rolled) part(elbow, 'lowerArm', a.skin, 0, 0, 0, armW, 1, armW)
      const length = rolled ? 0.61 + 0.04 * (v % 3) : 1
      part(elbow, lower, swatch(color, 15 + v), 0, 0, 0, cuff, length, cuff)
      const y = -0.231 * length,
        w = 0.068 * cuff + (rolled ? 0.01 : 0)
      disk(elbow, rolled ? mix(color, chalk, 0.42) : dye(color, 0.62), 0, y, 0, w, rolled ? 0.047 : 0.036, w * 1.07)
      if (cut === 5 || cut === 8 || v === 1) pin(elbow, brass, 0.5 * w * side, y, 0.007, 0.01, 0.011, 0.012)
      if (cut === 0 || cut === 4 || cut === 9)
        for (const d of [-1, 1]) disk(elbow, accent, 0, y + 0.008 * d, 0, w + 0.002, 0.005, w * 1.07 + 0.002)
      if (cut === 6 || cut === 3) mark(shoulder, v, side * 0.055 * upper, -0.116, 0.006, 0.055, PI * 0.5 * side)
      return
    }
    // Different shoulder caps for puffed blouses, cuffed work shirts,
    // athletic raglan tees, dropped shoulders and roomy sweatshirts.
    const profile = [0, 1, 0, 2, 3, 1, 4, 3, 2, 0][cut]
    const key = register('capSleeve' + side + '_' + profile, () => {
      const g = shape['shortSleeve' + side].clone(),
        p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        const hang = 1 - smoothstep(y, -0.165, -0.022),
          poof = Math.exp(-((y + 0.092) ** 2) / 0.0029)
        const gain = [0, 0.093 * hang, 0.12 * hang, 0.283 * poof, 0.211 * hang][profile]
        p.setXYZ(i, x * (1 + gain) + side * gain * 0.022, y, z * (1 + gain))
      }
      g.computeVertexNormals()
      return g
    })
    const length = [0.94, 1.15, 1.07, 0.89, 0.84, 1.23, 1.5, 0.86, 1.27, 1.05][cut] + (v - 2) * 0.04
    const color = cut === 5 ? accent : cut === 3 || cut === 7 ? chalk : base
    part(shoulder, key, color, -0.003 * side, 0, 0, width, length, width)
    const w = [0.124, 0.137, 0.14, 0.132, 0.151][profile] * width
    const y = -0.163 * length
    if (cut > 0) {
      disk(
        shoulder,
        cut === 1 || cut === 8 ? mix(base, chalk, 0.52) : cut === 9 ? navy : dye(color, 0.8),
        0,
        y,
        0,
        w,
        0.021,
        w,
      )
      if (cut === 9 || cut === 5 || v === 2) disk(shoulder, chalk, 0, y + 0.001, 0, w + 0.002, 0.006, w + 0.002)
    }
    if (cut === 5 || cut === 6 || cut === 8) mark(shoulder, v, side * 0.494 * w, y + 0.061, 0, 0.044, (side * PI) / 2)
  }

  function jacket(body, id, base, f) {
    const [type, pattern] = style(id)
    const label = trims[(type + pattern * 3) % 10],
      dark = dye(base, 0.43),
      light = mix(base, chalk, 0.17)
    const hem = [0.043, 0.012, 0.094, -0.041, 0.046, -0.071, 0.037, 0.069, -0.02, 0.065][type]
    const open = [0.22, 0.34, 0.12, 0.19, 0.11, 0.321, 0.26, 0.16, 0.37, 0.12][type]
    const key = register(
      'outer' + type + '_' + f,
      () =>
        shell(36, tops.length, (s, t, i, j) => {
          const y = tops[j][0]
          const rise = smoothstep(y, 0.21, 0.49)
          const gap = open + rise * [0.21, 0.39, 0.18, 0.17, 0.14, 0.32, 0.19, 0.33, 0.45, 0.16][type]
          const a = gap + s * (Tau - 2 * gap),
            side = sin(a),
            face = cos(a)
          let [x, h, z, k] = topPosition(tops[j], a, f)
          const low = 1 - smoothstep(y, 0.02, 0.257)
          const piping = j === 1 || j === 3 ? 0.005 : 0
          const ease =
            0.012 +
            low * (type === 5 || type === 8 ? 0.02 : type === 2 || type === 6 ? -0.005 : 0.004) +
            (type === 9 ? 0.009 * (1 - cos(y * 94)) : 0) +
            piping
          h += low * (hem + 0.007 * face) + 0.003
          return [x + ease * side, h, z + ease * face, s * 2.6, h * 3.7, j < 4 || j > 25 ? 0.75 : k]
        }),
      printed,
    )
    part(body, key, swatch(base, 15 + pattern), 0, 0, 0, 1, 1 + (pattern - 2) * 0.011, 1)
    if (type === 0 || type === 2 || type === 9) {
      const hemKey = register(
        'ribHem' + type + f,
        () =>
          shell(30, 5, (s, t) => {
            const angle = open + s * (Tau - open * 2)
            const w = (f ? 0.194 : 0.204) + (type === 9 ? 0.014 : type === 2 ? -0.007 : 0)
            return [
              w * sin(angle),
              hem + 0.016 + t * 0.036 + 0.006 * cos(angle),
              0.14 * cos(angle) + 0.005,
              s,
              t,
              0.92 + 0.08 * sin(s * 24 * PI),
            ]
          }),
        printed,
      )
      part(body, hemKey, swatch(type === 0 ? label : dark, 24), 0, 0, 0)
    }
    if (type === 3 || type === 5 || type === 8) {
      // Back yoke with a box pleat. The longer trench has a half belt.
      const flap = register(
        'stormFlap' + f,
        () =>
          shell(18, 8, (s, t) => {
            const angle = 1.912 + s * (Tau - 3.824),
              q = lerp(14, 21, t)
            const [x, y, z] = topPosition(tops[Math.round(q)], angle, f)
            return [
              x + 0.021 * sin(angle),
              y - 0.025 * (1 - t) * sin(s * PI),
              z + 0.022 * cos(angle),
              s,
              t,
              t < 0.1 ? 0.71 : 1,
            ]
          }),
        printed,
      )
      part(body, flap, swatch(light, 20 + pattern), 0, 0, 0)
      if (type === 5) {
        pouch(body, dark, 0, 0.175, -0.118, 0.189, 0.032, 0.018)
        for (const side of [-1, 1]) pin(body, brass, side * 0.079, 0.175, -0.129, 0.013, 0.013, 0.006)
      }
    }
    if (type === 4 || type === 9) {
      // Rolled hood, inner lining, eyelets and hanging cords.
      pouch(body, base, 0, 0.406, -0.12, 0.288, 0.18, 0.123, -0.156)
      pouch(body, dark, 0, 0.481, -0.115, 0.242, 0.063, 0.099)
      for (const d of [-1, 1]) {
        line(body, label, [0.081 * d, 0.448, 0.091], [0.084 * d, 0.347, 0.132], 0.005)
        pin(body, brass, 0.084 * d, 0.342, 0.132, 0.008, 0.016, 0.008)
      }
    } else if (type === 1 || type === 5 || type === 8) {
      for (const d of [-1, 1]) {
        const lapel = frame(body, 0.096 * d, 0.411, 0.106, -0.354, 0.35 * d, -0.352 * d)
        pouch(lapel, type === 5 ? label : light, 0, 0, 0, 0.073, 0.162, 0.018)
        patch(lapel, dark, 0.028 * d, 0.009, 0.012, 0.009, 0.106, 0.004)
        if (d === -1) pin(lapel, brass, 0, 0.018, 0.013, 0.013, 0.013, 0.005)
      }
    } else {
      for (const d of [-1, 1]) {
        const flap = frame(body, 0.062 * d, 0.44, 0.094, -0.337, 0.28 * d, -d * 0.57)
        pouch(flap, type === 6 ? label : light, 0, 0, 0, 0.059, 0.101, 0.018)
        if (type === 3 || type === 7) pin(flap, brass, 0, -0.028, 0.012, 0.012, 0.012, 0.009)
      }
    }
    for (const d of [-1, 1]) {
      const y = type === 0 || type === 6 ? 0.341 : 0.159
      const z = (y > 0.2 ? 0.112 : 0.096) + (f ? -0.008 : 0.004) + (type === 9 ? 0.011 : 0)
      const pocket = frame(
        body,
        d * (f ? 0.092 : 0.102),
        y,
        z,
        -0.028,
        0.64 * d,
        d * (type === 2 || type === 4 ? 0.29 : 0.018),
      )
      if (type === 2 || type === 4 || type === 7) {
        box(pocket, dark, 0, 0, 0, 0.013, 0.081, 0.013)
        pin(pocket, steel, 0, 0.036, 0.01, 0.013, 0.022, 0.009)
      } else {
        box(pocket, base, 0, -0.011, 0, 0.076, 0.071, 0.016)
        box(pocket, pattern === 4 ? label : light, 0, 0.023, 0.005, 0.079, 0.024, 0.017)
        pin(pocket, brass, 0, 0.021, 0.014, 0.009, 0.009, 0.007)
      }
      if ((d > 0 && type !== 4) || type === 8)
        for (let j = 0; j < 3; j++) {
          const a = open + 0.083
          const z = (f ? 0.109 : 0.121) + 0.008 * j + (type === 9 ? 0.012 : 0)
          pin(
            body,
            type % 2 ? brass : steel,
            (f ? 0.151 : 0.174) * sin(a) * d,
            0.126 + 0.064 * j,
            z * cos(a) + 0.004,
            0.013,
            0.013,
            0.01,
          )
        }
    }
    if (type === 6 || type === 7) mark(body, pattern, -0.102, 0.342, 0.119, 0.059, -0.55)
  }

  function top(body, actor, skin, shirt, f) {
    const [type, styleID] = style(actor.top)
    const outer = actor.coat >= 0
    const base = outer ? [chalk, 0xffe8c8, 0x91bace, 0xffefec, 0xb4dcda][styleID] : shirt
    const accent = pair[(type + styleID * 3) % 10]
    const dark = dye(base, 0.52)
    const cut = outer || actor.kind === 'staff' || actor.kind === 'driver' ? 0 : [0, 1, 2, 0, 3, 4, 5, 0, 1, 3][type]
    const key = register(
      'dailyTop' + f + '_' + cut,
      () =>
        shell(36, tops.length, (s, t, i, j) => {
          const a = (s - 0.5) * Tau,
            [x, y, z, k] = topPosition(tops[j], a, f)
          const drop = 1 - smoothstep(y, 0.014, 0.18),
            waist = 1 - smoothstep(y, 0.12, 0.39)
          const extra = [0, 0.005, -0.003, 0.01, 0.009, 0.016][cut] * waist
          const hem = [0, -0.021 + 0.022 * abs(sin(a)), -0.003, -0.012 + 0.009 * sin(a * 12), -0.028, -0.042][cut]
          const ripple = cut === 3 ? 0.005 * cos(a * 12) * drop : cut === 5 ? 0.004 * cos(a * 7) * waist : 0
          return [
            x + (extra + ripple) * sin(a),
            y + drop * hem,
            z + (extra + ripple) * cos(a),
            3 * s,
            2 * y,
            j >= 25 || j < 2 ? k * 0.78 : k,
          ]
        }),
      printed,
      'shirtLite' + Number(f),
    )
    tailor.shirt(body, { printKey: key }, skin, swatch(base, 10 + styleID), false, f)
    if (outer) {
      jacket(body, actor.coat, shirt, f)
      return
    }
    if (actor.kind === 'staff' || actor.kind === 'driver') return
    if (type === 0 || type === 5 || type === 6 || type === 9) {
      const band = register(
        'roundCollar' + f,
        () =>
          shell(30, 4, (s, t, i, j) => {
            const a = (s - 0.5) * Tau,
              [x, y, z] = topPosition(tops[24 + j], a, f)
            return [x + 0.002 * sin(a), y + 0.002, z + 0.002 * cos(a)]
          }),
        cloth,
        true,
      )
      part(body, band, type === 6 ? dark : type === 9 ? navy : accent, 0, 0, 0)
    }
    if (type === 1 || type === 2 || type === 8 || type === 9) {
      // Separate linen collars with a tie, ribbon or narrow sailor piping.
      for (const d of [-1, 1]) {
        const path = [
          [0.065 * d, 0.495, -0.044],
          [0.07 * d, 0.516, 0.004],
          [0.071 * d, 0.482, 0.054],
          [0.051 * d, 0.442, 0.099],
          [0.036 * d, 0.414, 0.113],
        ]
        tape(body, 'pointCollar' + d, type === 9 ? navy : chalk, path, 0.05, 0.011)
        if (type === 9)
          tape(
            body,
            'sailorStripe' + d,
            chalk,
            path.map(([x, y, z]) => [x + d * 0.013, y + 0.003, z + 0.004]),
            0.006,
            0.006,
          )
      }
      if (type === 1 || type === 8) {
        for (let j = 0; j < 4; j++)
          pin(body, chalk, 0, 0.408 - 0.041 * j, 0.125 + 0.005 * min(j, 2), 0.012, 0.012, 0.008)
        if (type === 8) {
          box(body, dark, -0.071, 0.334, 0.113, 0.063, 0.06, 0.009, 0.018, -0.372)
          mark(body, styleID, -0.071, 0.334, 0.121, 0.044, -0.372)
        }
      } else if (type === 2) {
        pouch(body, accent, 0, 0.43, 0.108, 0.049, 0.049, 0.027, 0, 0, PI / 4)
        pouch(body, accent, 0, 0.32, 0.133, 0.048, 0.19, 0.015, 0.024)
        patch(body, chalk, 0, 0.299, 0.142, 0.048, 0.008, 0.003, 0.024, 0, 0.27)
      } else {
        for (const d of [-1, 1]) {
          pouch(body, accent, 0.033 * d, 0.429, 0.122, 0.059, 0.047, 0.023, 0, 0, d * 0.254)
          pouch(body, accent, 0.021 * d, 0.388, 0.133, 0.022, 0.079, 0.009, 0, 0, d * 0.27)
        }
        pin(body, brass, 0, 0.431, 0.138, 0.027, 0.028, 0.013)
      }
    } else if (type === 3 || type === 7) {
      const bib = type === 3 ? 0x365676 : accent
      const panel = register(
        'apron' + f,
        () =>
          shell(22, 18, (s, t, i, j) => {
            const a = (s - 0.5) * (2.92 - 1.57 * smoothstep(t, 0.35, 0.81))
            const [x, y, z, k] = topPosition(tops[j], a, f)
            return [x + 0.006 * sin(a), y, z + 0.006 * cos(a), s * 2, t, k]
          }),
        printed,
      )
      part(body, panel, swatch(bib, 20 + styleID), 0, 0, 0)
      box(body, dye(bib, 1.25), 0, 0.292, 0.13, 0.104, 0.072, 0.012)
      mark(body, styleID, 0, 0.292, 0.139, 0.045)
      for (const d of [-1, 1]) {
        tape(
          body,
          'dungaree' + d,
          bib,
          [
            [0.069 * d, 0.346, 0.124],
            [0.084 * d, 0.391, 0.109],
            [0.107 * d, 0.477, 0.06],
            [0.105 * d, 0.508, 0.004],
            [0.103 * d, 0.48, -0.063],
            [0.079 * d, 0.379, -0.114],
            [0.059 * d, 0.016, -0.116],
          ],
          0.026,
          0.011,
        )
        pin(body, brass, 0.072 * d, 0.353, 0.126, 0.012, 0.013, 0.008)
      }
    } else if (type === 4) {
      disk(body, base, 0, 0.503, -0.004, 0.142, 0.061, 0.136)
      disk(body, dark, 0, 0.531, -0.004, 0.14, 0.007, 0.135)
      if (actor.necklace >= 0) return
      for (const d of [-1, 1])
        tape(
          body,
          'chain' + d,
          brass,
          [
            [0.071 * d, 0.491, 0.058],
            [0.061 * d, 0.449, 0.093],
            [0.044 * d, 0.402, 0.119],
            [0, 0.342, 0.134],
          ],
          0.003,
          0.004,
        )
      pin(body, accent, 0, 0.339, 0.134, 0.022, 0.035, 0.012)
    } else if (type === 5) {
      for (const d of [-1, 1]) {
        line(body, accent, [0.132 * d, 0.452, 0.069], [0, 0.356, 0.135], 0.022, 'shell', 0.015)
        line(body, chalk, [0.132 * d, 0.425, 0.084], [0, 0.329, 0.135], 0.007)
      }
    } else if (type === 6) {
      pouch(body, base, 0, 0.417, -0.098, 0.252, 0.156, 0.124)
      pouch(body, accent, 0, 0.48, -0.097, 0.213, 0.054, 0.095)
      for (const d of [-1, 1]) line(body, chalk, [0.059 * d, 0.461, 0.076], [0.062 * d, 0.32, 0.131], 0.006)
      pouch(body, dark, 0, 0.136, 0.107, 0.175, 0.084, 0.024)
    } else mark(body, styleID, 0, 0.339, 0.132, 0.101)
  }

  function hat(head, id) {
    const [type, v] = style(id)
    const soft = [0xefe2b7, 0xc5d0cf, 0xedc6b2, 0xe9ce93, 0xecddce]
    const base = [3, 4, 5, 9].includes(type) ? soft[v] : coats[(v * 3 + type) % 10]
    const ribbon = [navy, 0x9e4661, 0xba8447, 0x36676d, 0x6b4236][v]
    // Crown rows, from a cap and floppy beret to a bell hat and sailor.
    const rows = [
      [
        [0.052, 0.107, 0.117],
        [0.073, 0.107, 0.117],
        [0.114, 0.092, 0.101],
        [0.146, 0.055, 0.059],
        [0.156, 0.001],
      ],
      [
        [0.049, 0.108, 0.118],
        [0.071, 0.11, 0.12],
        [0.133, 0.1, 0.102, 0.006],
        [0.149, 0.066, 0.075],
        [0.152, 0.001],
      ],
      [
        [0.049, 0.106, 0.119],
        [0.066, 0.114, 0.124],
        [0.096, 0.151, 0.149],
        [0.111, 0.15, 0.15],
        [0.142, 0.111, 0.104],
        [0.16, 0.001],
      ],
      [
        [0.05, 0.114, 0.122],
        [0.083, 0.115, 0.125],
        [0.145, 0.1, 0.105],
        [0.153, 0.092, 0.1],
        [0.156, 0.001],
      ],
      [
        [0.069, 0.112, 0.121],
        [0.096, 0.11, 0.119],
        [0.125, 0.091, 0.096],
        [0.156, 0.051, 0.067],
        [0.166, 0.001],
      ],
      [
        [0.056, 0.111, 0.122],
        [0.098, 0.111, 0.122],
        [0.164, 0.091, 0.104],
        [0.18, 0.075, 0.09],
        [0.158, 0.043, 0.065],
        [0.15, 0.001],
      ],
      [
        [0.037, 0.108, 0.119],
        [0.053, 0.117, 0.121],
        [0.087, 0.114, 0.12],
        [0.131, 0.094, 0.103],
        [0.174, 0.041, 0.055],
        [0.181, 0.001],
      ],
      [
        [0.034, 0.148, 0.158],
        [0.056, 0.122, 0.129],
        [0.082, 0.112, 0.118],
        [0.116, 0.105, 0.115],
        [0.159, 0.075, 0.082],
        [0.165, 0.001],
      ],
      [
        [0.06, 0.112, 0.124],
        [0.089, 0.112, 0.121],
        [0.112, 0.132, 0.139],
        [0.138, 0.134, 0.141],
        [0.152, 0.092, 0.113],
        [0.154, 0.001],
      ],
      [
        [0.055, 0.115, 0.124],
        [0.071, 0.116, 0.124],
        [0.133, 0.116, 0.124],
        [0.142, 0.112, 0.121],
        [0.148, 0.001],
      ],
    ][type]
    const cap = register(
      'milliner' + type,
      () =>
        shell(38, rows.length, (s, t, i, j) => {
          const [y, w, d = w, z = 0] = rows[j],
            a = (s - 0.5) * Tau
          const tilt = type === 2 ? 0.012 * sin(a) * sin(t * PI) : type === 8 ? 0.011 * cos(a) * sin(t * PI) : 0
          return [
            w * sin(a) + (type === 2 ? 0.024 * smoothstep(t, 0.2, 0.79) : 0),
            y + tilt,
            d * cos(a) + z,
            s * 3,
            t,
            j === 0 ? 0.64 : 1,
          ]
        }),
      printed,
    )
    part(head, cap, swatch(base, type === 6 ? 20 : 20 + v), 0, 0, 0)
    if (type < 2 || type === 8) {
      const beak = register(
        'bill',
        () =>
          shell(24, 5, (s, t) => {
            const x = 2 * s - 1,
              w = Math.sqrt(max(0, 1 - x * x))
            return [0.105 * x, 0.05 - 0.018 * x * x + 0.009 * (1 - t), (0.12 + 0.065 * t) * w, s, t, 1]
          }),
        printed,
      )
      part(head, beak, swatch(type === 8 ? navy : base, 14), 0, 0.01, 0, 1, 1, type === 8 ? 0.93 : 1)
      disk(head, ribbon, 0, 0.157, 0, 0.023, 0.012, 0.023)
      mark(head, v, 0, 0.097, type === 8 ? 0.14 : 0.119, 0.049, 0, type === 8 ? 0.094 : -0.292)
      if (type === 1) for (const d of [-1, 1]) pin(head, brass, 0.097 * d, 0.091, 0.054, 0.014, 0.014, 0.014)
    } else if ([3, 4, 5, 9].includes(type)) {
      const [r, y, h] =
        type === 3
          ? [0.159, 0.069, -0.041]
          : type === 4
            ? [0.201, 0.072, -0.009]
            : type === 5
              ? [0.17, 0.07, 0.006]
              : [0.17, 0.065, 0]
      const brim = register(
        'brim' + type,
        () =>
          shell(40, 5, (s, t, i, j) => {
            const a = (s - 0.5) * Tau,
              radius = lerp(0.103, r, t)
            const z = type === 4 ? 0.008 * cos(3 * a - 0.61) : type === 5 ? -0.017 * cos(a) : 0
            return [radius * sin(a), y + (h + z) * t, radius * 1.042 * cos(a), 3 * s, 0.33 * t, j === 4 ? 0.78 : 1]
          }),
        printed,
      )
      part(head, brim, swatch(base, 24), 0, 0, 0)
    } else if (type === 6) part(head, 'oval', v === 1 ? base : chalk, 0, 0.192, -0.024, 0.064, 0.065, 0.064)
    else if (type === 2) disk(head, ribbon, 0.023, 0.159, 0, 0.013, 0.024, 0.013)
    const bandY = type === 2 ? 0.059 : type === 7 ? 0.078 : type === 6 ? 0.066 : type === 8 ? 0.069 : 0.087
    if (type > 1) {
      const size = type === 2 ? 0.239 : type === 7 ? 0.241 : type === 6 ? 0.241 : 0.239
      disk(
        head,
        type === 6 ? dye(base, 0.64) : ribbon,
        0,
        bandY,
        0,
        size,
        type === 6 ? 0.042 : type === 2 ? 0.014 : 0.028,
        size + 0.018,
      )
      if (v === 1 || v === 3) {
        for (const d of [-1, 1])
          pouch(head, ribbon, 0.121, bandY + 0.004 * d, -0.026 * d, 0.018, 0.041, 0.051, -0.16 * d)
        pin(head, brass, 0.131, bandY, 0, 0.015, 0.022, 0.022)
      } else if (v === 2) {
        for (let j = 0; j < 6; j++)
          pin(head, 0xffc6ae, 0.12, bandY + 0.015 * sin((j * PI) / 3), 0.015 * cos((j * PI) / 3), 0.014, 0.021, 0.021)
        pin(head, brass, 0.131, bandY, 0, 0.011, 0.016, 0.016)
      } else {
        disk(head, v === 4 ? brass : chalk, 0, bandY - 0.004, 0, size + 0.002, 0.004, size + 0.02)
        pin(head, brass, 0.098, bandY, 0.071, 0.017, 0.017, 0.017)
      }
    }
  }

  function glasses(head, id) {
    // Round, square, aviator and upswept browlines. Curved temple arms
    // stop behind the ears and bridge ends sit against the lens rims.
    const [w, h, power, tilt, weight] = [
      [31, 29, 1, 0, 1.3],
      [32, 19, 0.48, 0.05, 2.1],
      [32, 23, 0.78, 0.23, 2],
      [31, 27, 0.8, -0.08, 1.4],
      [30, 21, 0.53, 0, 1.2],
      [32, 24, 0.72, 0.1, 2.4],
      [31, 24, 0.48, 0, 1.8],
      [31, 27, 0.87, 0.14, 1],
      [32, 17, 0.6, 0.09, 1.6],
      [31, 23, 1, 0, 1.4],
    ][id]
    const col = [brass, ink, 0x7d3438, steel, 0x68503f, navy, 0x4f2d31, 0xf2ba89, ink, 0x75828b][id]
    const xw = 0.001 * w,
      yw = 0.001 * h
    const curve = (x) => Math.sign(x) * pow(abs(x), power)
    const xy = (s, r) => [(xw + r) * curve(cos(s * Tau)), (yw + r) * curve(sin(s * Tau))]
    const rim = register(
      'spectacle' + id,
      () =>
        shell(32, 7, (s, t) => {
          const thick = weight * 0.001 * (id === 3 || id === 5 || id === 9 ? 1 + 0.66 * sin(Tau * s) : 1)
          return [...xy(s, thick * cos(t * Tau)), thick * sin(t * Tau), s, t, 0.8 + 0.2 * sin(Tau * s)]
        }),
      cloth,
      true,
    )
    const lens = register(
      'glass' + id,
      () =>
        shell(32, 2, (s, t) => {
          const [x, y] = xy(s, 0)
          return [x * (1 - t), y * (1 - t), 0.001 * t]
        }),
      detailMats.lens,
      true,
    )
    for (const d of [-1, 1]) {
      const p = frame(head, 0.037 * d, -0.012, 0.102, 0.032, d * 0.291, d * tilt)
      part(p, rim, col, 0, 0, 0)
      part(p, lens, id === 5 || id === 8 ? 0x244767 : 0xbbdae1, 0, 0, 0)
      line(head, col, [0.066 * d, -0.01 + tilt * 0.03, 0.093], [0.091 * d, 0.003, 0], 0.004)
      line(head, col, [0.091 * d, 0.003, 0], [0.093 * d, -0.01, -0.023], 0.004)
      pin(head, brass, 0.068 * d, -0.009 + tilt * 0.03, 0.094, 0.006, 0.006, 0.008)
    }
    patch(head, col, 0, -0.009, 0.111, 0.02, 0.0031, 0.003)
    if (id === 3 || id === 5) patch(head, col, 0, 0.003, 0.11, 0.026, 0.0026, 0.003)
  }

  function shoes(limbs, id, shoe, f, kimono) {
    const [type, v] = style(id)
    const color = [4, 5, 6, 8].includes(type) ? leather[(v + type) % 10] : shoe
    const accent = pair[(v * 3 + type) % 10]
    const edge = [chalk, 0xf6deba, 0x8ebbc2, 0xc18965, 0xced0e2][v]
    const formal = [4, 5, 7, 8].includes(type),
      trail = type === 3 || type === 6,
      runner = type === 2
    const rubber = formal || type === 6 ? 0x402f2e : edge
    const [high, round, broad] = [
      [0.046, 0.93, 1],
      [0.089, 1, 1.045],
      [0.04, 0.9, 0.97],
      [0.057, 0.79, 1.08],
      [0.023, 0.83, 1],
      [0.164, 0.965, 1],
      [0.12, 0.82, 1.04],
      [0.032, 1.06, 0.93],
      [0.038, 0.749, 1.02],
      [0.026, 0.837, 1.01],
    ][type]
    const shoeKey = register(
      'footwear' + type,
      () =>
        shell(20, 10, (s, t, i, j) => {
          const [h, w, d, z] = [
              [-0.063, 0.05, 0.114, 0.046],
              [-0.058, 0.054, 0.121, 0.046],
              [-0.033, 0.055, 0.12, 0.046],
              [-0.016, 0.053, 0.111, 0.045],
              [0.002, 0.05, 0.09, 0.03],
              [0.018, 0.049, 0.071, 0.015],
              [high - 0.004, 0.053, 0.063, -0.004],
              [high, 0.053, 0.063, -0.004],
              [high + 0.003, 0.046, 0.055, -0.003],
              [high, 0.031, 0.033, -0.003],
            ][j],
            a = (s - 0.5) * Tau
          const curve = (x) => Math.sign(x) * pow(abs(x), round)
          const toe = max(0, cos(a)),
            heel = max(0, -cos(a))
          const taper = type === 7 ? 0.24 : runner ? 0.15 : type === 4 ? 0.09 : 0
          const foot = taper * toe * toe
          const back = j < 6 ? 0 : type === 1 || type === 6 ? 0.025 * heel : type === 2 || type === 7 ? -0.011 * toe : 0
          const rise = (runner || type === 0 ? 0.014 : 0.004) * pow(toe, 5) * (1 - smoothstep(j, 2, 5))
          const boot = (type === 5 || type === 6) && j >= 6 ? 1 : 0
          return [
            broad * (w + 0.0065 * boot) * (1 - foot) * curve(sin(a)),
            h + back + rise,
            (d + 0.006 * boot) * curve(cos(a)) + z + (type === 7 && j < 4 ? 0.009 * toe : 0),
            2 * s,
            t,
            j < 2 || j > 7 ? 0.67 : 1,
          ]
        }),
      printed,
      'shoe',
    )
    const soleKey = register(
      'outsole' + type,
      () =>
        shell(24, 7, (s, t, i, j) => {
          const a = Tau * (s - 0.5),
            u = sin(a),
            z = cos(a),
            toe = max(0, z),
            heel = max(0, -z)
          const [h, r] = [
            [-0.073, 0.01],
            [-0.072, 0.92],
            [-0.07, 1],
            [-0.062, 1.01],
            [-0.047, 1.01],
            [-0.044, 0.956],
            [-0.043, 0.01],
          ][j]
          const curve = (n) => Math.sign(n) * pow(abs(n), formal ? 0.768 : 0.701)
          const taper = type === 7 ? 0.23 : runner ? 0.136 : type === 4 ? 0.098 : 0
          const arch = (formal ? 0.013 : 0.004) * Math.exp(-((z + 0.26) ** 2) / 0.157) * (1 - t)
          const toeLift = (runner ? 0.026 : trail ? 0.017 : 0.008) * pow(toe, 6)
          const wedge = (runner || trail ? 0.017 * heel : type === 1 ? 0.008 : 0) * smoothstep(t, 0.4, 0.81)
          return [
            0.058 * broad * curve(u) * r * (1 - taper * toe * toe),
            h + arch + toeLift + wedge,
            0.048 + curve(z) * r * (type === 7 ? 0.132 : 0.125),
            s,
            t,
            j < 4 ? 0.67 : 1,
          ]
        }),
      cloth,
    )
    for (const { side, ankle } of limbs) {
      const p = frame(ankle, 0, 0, 0),
        width = f ? 0.936 : 1.014
      p.scale.set(width, 1, width)
      const bottom = kimono ? 0x693b2b : 0x383037
      if (kimono) {
        if (v === 0 || v === 2) {
          for (const z of [-0.022, 0.097]) box(p, bottom, 0, -0.074, z, 0.094, 0.017, 0.027)
          box(p, 0xdcb783, 0, -0.054, 0.049, 0.112, 0.024, 0.234)
        } else {
          part(p, 'sole', bottom, 0, -0.076, 0.049, 0.115, 0.013, 0.25)
          part(p, 'sole', v === 4 ? 0xc38b5a : 0xdcb783, 0, -0.061, 0.049, 0.118, 0.027, 0.256)
        }
        part(p, 'oval', chalk, 0, -0.026, 0.049, 0.104, 0.071, 0.231)
        disk(p, chalk, 0, 0.017, 0, 0.077, 0.121, 0.081)
        for (const d of [-1, 1]) {
          line(p, accent, [0, 0.004, 0.112], [d * 0.051, -0.028, 0.038], 0.014 + 0.002 * (type % 3))
          if (type % 2 === 0) line(p, edge, [0, 0.012, 0.112], [d * 0.05, -0.02, 0.038], 0.004)
        }
        pin(p, accent, 0, 0.003, 0.11, 0.02, 0.022, 0.017)
        continue
      }
      part(p, soleKey, rubber, 0, 0, 0)
      if (trail) {
        for (let j = 0; j < 7; j++) {
          const z = -0.045 + 0.03 * j
          box(p, bottom, 0, -0.075, z, j === 0 || j === 6 ? 0.08 : 0.105, 0.015, 0.022)
        }
      } else if (formal) {
        box(p, bottom, 0, -0.076, -0.034, 0.086, 0.013, 0.067)
        part(p, 'sole', bottom, 0, -0.076, 0.089, 0.105 * broad, 0.013, 0.136)
      } else {
        part(p, 'sole', bottom, 0, -0.076, 0.04, 0.115 * broad, 0.013, 0.226)
        if (runner) part(p, 'sole', accent, 0, -0.065, -0.022, 0.116, 0.028, 0.109)
      }
      part(p, shoeKey, swatch(color, 20 + v), 0, 0, 0)
      // Distinct uppers: court cap, padded high-top, trail shell, elastic
      // Chelsea panels, Mary Jane, twin velcro straps and a boat-shoe welt.
      if (type === 0 || type === 3 || type === 6) {
        part(p, 'oval', type === 0 ? chalk : bottom, 0, -0.036, 0.127, 0.102, 0.057, 0.091)
        patch(p, type === 0 ? accent : edge, 0, -0.011, 0.126, 0.076, 0.004, 0.009)
      }
      if (type === 5) {
        for (const d of [-1, 1]) {
          pouch(p, ink, 0.055 * d, 0.088, -0.009, 0.01, 0.113, 0.056, 0.038, 0, -0.052 * d)
          for (let j = -2; j <= 2; j++)
            patch(p, dye(color, 0.8), 0.06 * d, 0.088, -0.01 + 0.01 * j, 0.002, 0.095, 0.002, 0.038, 0, -0.052 * d)
        }
        box(p, color, 0, 0.162, -0.069, 0.033, 0.046, 0.014, -0.19)
      } else if (type === 9) {
        for (let j = 0; j < 2; j++) {
          pouch(p, j === 0 ? accent : edge, 0, 0.012 + 0.013 * j, 0.097 - 0.029 * j, 0.092, 0.022, 0.026, 0.43)
          patch(p, steel, side * 0.038, 0.013 + 0.013 * j, 0.097 - 0.029 * j, 0.013, 0.025, 0.02, 0.43)
        }
      } else if (type === 7) {
        pouch(p, accent, 0, 0.031, 0.055, 0.09, 0.014, 0.025, 0.27)
        box(p, brass, 0.042 * side, 0.028, 0.056, 0.013, 0.015, 0.028, 0.24)
        for (const d of [-1, 1]) pouch(p, edge, 0.017 * d, 0.009, 0.112, 0.031, 0.015, 0.024, 0.39, 0, d * 0.33)
      } else if (type === 8) {
        for (const d of [-1, 1]) {
          for (let k = 0; k < 4; k++) pin(p, brass, d * 0.052, 0.007, -0.03 + k * 0.024, 0.008, 0.009, 0.01)
          line(p, chalk, [d * 0.051, 0.009, -0.033], [d * 0.051, 0.009, 0.045], 0.005)
        }
      }
      if (type !== 4 && type !== 5 && type !== 7 && type !== 9) {
        for (let i = 0; i < (type === 1 || type === 6 ? 4 : 3); i++) {
          const z = i === 0 ? 0.116 : i === 1 ? 0.093 : i === 2 ? 0.077 : type === 6 ? 0.071 : 0.065,
            y = i < 2 ? -0.001 + i * 0.015 : 0.022 + (high - 0.018) * (i === 2 ? 0.341 : 0.75)
          const upper = i >= 2
          box(
            p,
            v === 1 ? accent : chalk,
            0,
            y,
            z,
            0.055,
            0.006,
            0.008,
            upper ? 1.18 : 0.63,
            0,
            (i % 2 ? 1 : -1) * 0.066,
          )
          for (const d of [-1, 1])
            line(p, i % 2 === 1 ? steel : edge, [0.026 * d, y, z], [0.038 * d, y - 0.012, z - 0.024], 0.007)
        }
      } else if (type === 4) {
        box(p, dye(color, 1.31), 0, 0.012, 0.097, 0.073, 0.012, 0.031, 0.518)
        patch(p, brass, 0, 0.02, 0.097, 0.031, 0.007, 0.011, 0.518)
      }
      if (high >= 0.088) {
        const rimWidth = type === 1 ? 0.116 : 0.127
        disk(p, type === 1 ? accent : dye(color, 0.73), 0, high - 0.012, -0.004, rimWidth, 0.026, 0.146)
        patch(p, brass, rimWidth * 0.5 * side, high - 0.011, 0.016, 0.009, 0.018, 0.018)
      }
      const angle = side * 0.5 * PI
      if (formal) {
        if (v === 0 || v === 3)
          for (let j = 0; j < 5; j++) pin(p, edge, side * 0.052, -0.021, 0.023 + j * 0.014, 0.006, 0.006, 0.006)
        if (v === 1 || v === 4) patch(p, v === 1 ? accent : brass, 0, -0.018, -0.068, 0.025, 0.037, 0.007)
        if (v === 2) patch(p, brass, side * 0.053, -0.012, 0.012, 0.006, 0.009, 0.028)
        continue
      }
      if (v === 0 || v === 3) {
        for (let j = 0; j < (v === 0 ? 2 : 3); j++)
          patch(p, j === 1 ? accent : chalk, 0.053 * side * broad, -0.014, 0.024 + j * 0.021, 0.008, 0.059, 0.012, 0.41)
      } else if (v === 1) mark(p, type, 0.057 * side * broad, -0.014, 0.031, 0.045, angle)
      else if (v === 2) {
        patch(p, accent, 0.053 * side * broad, -0.011, 0.038, 0.007, 0.018, 0.085, 0.31)
        patch(p, chalk, 0.053 * side * broad, -0.024, 0.009, 0.007, 0.013, 0.043, -0.56)
      } else {
        patch(p, accent, 0, -0.009, -0.065, 0.033, 0.072, 0.012)
        patch(p, chalk, 0.053 * side * broad, -0.013, 0.039, 0.007, 0.008, 0.09, 0.275)
      }
    }
  }

  // Each pattern family has a different cut. The second digit selects
  // the lining, weave and the external fasteners and pockets.
  function baggage(body, id, f, coat, pack) {
    const [type, v] = style(id)
    const fabric = leather[(type + 3 * v + (pack ? 0 : 2)) % 10]
    const lining = dye(fabric, 0.48),
      web = mix(fabric, ink, 0.39)
    const flap = mix(fabric, trims[(type + 3 * v) % 10], 0.23)
    const trim = [chalk, brass, 0xb7dfd7, 0xd4705b, steel][v]
    // Width, depth, height, end radius and mouth taper.
    const [W, D, H, R, M] = pack
      ? [
          [0.294, 0.153, 0.353, 0.52, 0.92],
          [0.28, 0.143, 0.41, 0.34, 1],
          [0.319, 0.172, 0.317, 0.21, 0.98],
          [0.263, 0.139, 0.386, 0.72, 0.71],
          [0.249, 0.136, 0.292, 0.84, 0.72],
          [0.298, 0.16, 0.395, 0.32, 0.94],
          [0.291, 0.185, 0.352, 0.29, 1.06],
          [0.321, 0.146, 0.351, 0.49, 0.82],
          [0.238, 0.129, 0.373, 0.72, 0.9],
          [0.294, 0.134, 0.331, 0.29, 0.93],
        ][type]
      : [
          [0.199, 0.086, 0.131, 0.38, 0.95],
          [0.146, 0.061, 0.17, 0.74, 0.87],
          [0.171, 0.092, 0.174, 0.91, 0.92],
          [0.198, 0.076, 0.19, 0.26, 1.1],
          [0.195, 0.094, 0.114, 0.46, 1.03],
          [0.182, 0.104, 0.142, 0.22, 0.98],
          [0.133, 0.084, 0.206, 0.69, 0.87],
          [0.208, 0.071, 0.158, 0.42, 1.14],
          [0.144, 0.082, 0.139, 0.92, 0.78],
          [0.196, 0.082, 0.122, 0.33, 0.94],
        ][type]
    const key = register(
      (pack ? 'rucksack' : 'sling') + type,
      () =>
        shell(24, 17, (s, t) => {
          const curve = (x, p) => Math.sign(x) * pow(abs(x), p)
          const q = curve(sin((t - 0.5) * PI), R),
            ease = lerp(1, M, (q + 1) / 2),
            r = pow(cos((t - 0.5) * PI), R)
          const a = (s - 0.5) * Tau,
            X = r * curve(sin(a), R),
            Z = r * curve(cos(a), R)
          const y = H * 0.5 * q
          return [
            X * W * ease * 0.5,
            y,
            Z * D * 0.5,
            s * (pack ? 3 : 1.5),
            q * (pack ? 0.79 : 0.44),
            1 - 0.3 * abs(q) ** 9,
          ]
        }),
      printed,
    )
    let bag
    const straps = pack ? frame(body, 0, 0, 0) : body
    if (pack) {
      const back = coat ? -0.128 : -0.11
      bag = frame(body, 0, 0.248, back - D * 0.45, 0.017, PI)
      for (const d of [-1, 1]) {
        const x = (f ? 0.114 : 0.13) * d,
          r = coat ? 1.166 : 1
        // Back straps wrap over the shoulder and follow the ribcage.
        tape(
          straps,
          'strap' + f + coat + d,
          web,
          [
            [x * 0.44, 0.306, -0.164 * r],
            [x * 0.65, 0.348, -0.14 * r],
            [x, 0.426, -0.095 * r],
            [x, 0.481, -0.061 * r],
            [x * 0.905, 0.509, 0.002],
            [x * 0.927, 0.467, 0.061 * r],
            [x * 0.94, 0.39, 0.101 * r],
            [x * 0.96, 0.327, 0.105 * r],
            [x * 1.17, 0.23, 0.062 * r],
            [x * 1.25, 0.18, 0.011],
            [x * 1.13, 0.118, -0.096 * r],
            [x * 0.8, 0.118, -0.148 * r],
            [x * 0.51, 0.141, -0.165 * r],
          ],
          0.036,
          0.013,
        )
        const clasp = frame(straps, x, 0.309, 0.105 * r, 0.06, d * 0.69, d * 0.17)
        box(clasp, steel, 0, 0, 0, 0.041, 0.031, 0.011)
        box(clasp, web, 0, 0, 0.007, 0.028, 0.019, 0.005)
      }
      part(bag, 'rim', web, 0, H * 0.497, -D * 0.16, 0.09, 0.067, 0.159)
    } else {
      const r = (f ? 1.026 : 1.057) + (coat ? 0.129 : 0)
      bag = frame(body, -0.122, 0.083, 0.148 + (coat ? 0.016 : 0), 0.038, -0.49, 0.095)
      tape(
        body,
        'purse' + f + coat,
        web,
        [
          [-0.071, 0.149, 0.171 + (coat ? 0.016 : 0)],
          [-0.045, 0.189, 0.119 * r],
          [-0.002, 0.28, 0.129 * r],
          [0.048, 0.358, 0.126 * r],
          [0.088, 0.437, (coat ? 0.115 : 0.094) * r],
          [0.107, 0.48, 0.061 * r],
          [0.109, 0.512, 0.009],
          [0.097, 0.492, -0.051 * r],
          [0.067, 0.446, -0.094 * r],
          [0.005, 0.37, -0.113 * r],
          [-0.058, 0.253, -0.105 * r],
          [-0.125, 0.209, -0.064 * r],
          [-0.163, 0.187, -0.011],
          [-0.187, 0.17, 0.065],
          [-0.173, 0.14, 0.119 + (coat ? 0.016 : 0)],
        ],
        0.022,
        0.008,
      )
      for (const d of [-1, 1]) {
        const start = [W * d * 0.385, H * 0.347, 0]
        line(bag, web, start, [d * 0.057, 0.059, 0], 0.015)
        pin(bag, brass, ...start, 0.017, 0.017, 0.017)
      }
    }
    part(bag, key, swatch(fabric, 20 + v), 0, 0, 0)
    const front = D * 0.5
    if (type === 0 || type === 4 || type === 7) {
      // Curved zip compartment, side water bottle, ankle tag.
      const w = W * 0.804,
        h = H * 0.394
      pouch(bag, flap, 0, -H * 0.19, front * 0.972, w, h, D * 0.48)
      const zip = front + D * 0.215
      box(bag, lining, 0, -H * 0.107, zip, w * 0.877, 0.007, 0.005)
      pin(bag, trim, -w * 0.3, -H * 0.119, zip + 0.004, 0.01, 0.027, 0.007)
      if (pack && type === 7) {
        disk(bag, 0x6299b4, W * 0.518, -H * 0.113, 0, 0.054, 0.196, 0.054)
        disk(bag, steel, W * 0.518, -H * 0.113 + 0.109, 0, 0.051, 0.023, 0.051)
        disk(bag, lining, W * 0.518, -H * 0.24, 0, 0.064, 0.111, 0.064)
      }
    } else if (type === 1 || type === 8) {
      const cylinder = frame(bag, 0, H * 0.47, 0, 0, 0, PI / 2)
      disk(cylinder, flap, 0, 0, 0, 0.31 * D, 1.023 * W, 0.71 * D)
      for (const d of [-1, 1]) box(bag, web, d * W * 0.276, H * 0.249, front * 0.89, 0.077 * W, 0.484 * H, 0.011)
    } else if (type === 2 || type === 5 || type === 9) {
      pouch(bag, flap, 0, 0.183 * H, front * 0.946, W * 0.97, H * 0.423, D * 0.36)
      for (const d of [-1, 1]) {
        box(bag, web, d * W * 0.293, 0, front * 1.128, 0.119 * W, H * 0.462, 0.012)
        box(bag, brass, d * W * 0.293, -0.042 * H, front * 1.128 + 0.006, 0.126 * W, H * 0.086, 0.008)
        patch(bag, web, d * W * 0.293, -0.042 * H, front * 1.128 + 0.012, 0.086 * W, H * 0.035, 0.005)
      }
    } else {
      for (const d of [-1, 1]) {
        pouch(bag, flap, d * W * 0.235, -0.158 * H, front * 0.964, 0.378 * W, H * 0.496, D * 0.45)
        box(bag, web, d * W * 0.235, -0.019 * H, front * 1.165, 0.343 * W, H * 0.103, 0.009)
        pin(bag, brass, d * W * 0.235, -0.034 * H, front * 1.165 + 0.006, 0.009, 0.009, 0.006)
      }
    }
    // Contrasting accents change the topology within each family.
    if (v === 0 || v === 2) {
      const raised = type === 2 || type === 5 || type === 9
      mark(bag, type + v, 0, 0.194 * H, front * (raised ? 1.327 : 1.013) + 0.004, W * (v === 0 ? 0.244 : 0.303))
      if (v === 2) {
        pin(bag, trim, 0.41 * W, 0.28 * H, 0.16 * D, 0.022, 0.022, 0.022)
        line(bag, trim, [0.41 * W, 0.28 * H, 0.16 * D], [0.5 * W, 0.021 * H, 0.226 * D], 0.006)
        pin(bag, brass, 0.5 * W, 0.013 * H, 0.228 * D, 0.013, 0.029, 0.013)
      }
    } else if (v === 1) {
      box(bag, lining, 0, -H * 0.402, 0, W * 0.92, H * 0.173, D * 0.961)
      for (const d of [-1, 1]) pin(bag, brass, 0.358 * W * d, -H * 0.396, 0.473 * D, 0.013, 0.013, 0.011)
    } else if (v === 3) {
      for (const d of [-1, 1]) pouch(bag, trim, d * W * 0.412, -H * 0.225, 0, W * 0.206, H * 0.391, D * 0.96)
    } else {
      box(bag, web, 0, H * 0.153, front * 1.11, 0.105 * W, H * 0.512, 0.016)
      box(bag, trim, 0, 0.05 * H, front * 1.11 + 0.006, 0.145 * W, 0.107 * H, 0.013)
    }
    if (pack) {
      const home = bag.position.clone()
      return (t, seat) => {
        const lap = smoothstep(seat, 0, 0.87)
        bag.position.set(0, lerp(home.y, H * 0.5 + 0.1, lap), lerp(home.z, 0.223, lap))
        bag.rotation.set(lerp(0.017, -0.1, lap), PI * (1 - lap), 0)
        straps.scale.setScalar(1 - lap * 0.999)
      }
    }
  }

  // The lower wrap encloses both moving knees. It widens and folds over
  // the legs when kneeling, retaining the same printed fabric coordinates.
  // From hem to obi. Each cross-section has a width, a centre (Y,Z),
  // and a vector towards the outside of the fabric, in millimetres.
  // The last value controls the lateral displacement in a side-saddle sit.
  const drapeProfiles = [
    [
      [152, -161, 174, 0, 224],
      [165, -160, 183, 0, 253],
      [181, -155, 187, 0, 280],
      [182, -141, 186, 0, 292],
      [186, -119, 179, 0, 303],
      [188, -96, 171, 0, 312],
      [184, -71, 170, 0, 310],
      [179, -47, 168, 0, 305],
      [178, -24, 161, 0, 296],
      [170, -4, 147, 0, 271],
      [168, 15, 127, 0, 246],
      [163, 35, 89, 0, 214],
      [159, 57, 55, 0, 168],
      [146, 93, 19, 0, 127],
      [129, 124, 5, 0, 97],
    ],
    [
      [178, -95, 135, 0, 212, 0],
      [183, -94, 153, 0, 241, 0],
      [192, -91, 174, 0, 268, 0.14],
      [195, -84, 184, 0, 288, 0.28],
      [188, -65, 190, 0, 292, 0.42],
      [185, -40, 199, 0, 292, 0.53],
      [180, -15, 199, 0, 288, 0.56],
      [177, 12, 196, 0, 286, 0.62],
      [174, 33, 197, 0, 278, 0.66],
      [172, 52, 193, 0, 259, 0.62],
      [172, 65, 163, 0, 231, 0.56],
      [168, 74, 117, 0, 195, 0.43],
      [159, 88, 56, 0, 156, 0.21],
      [146, 105, 20, 0, 123, 0],
      [129, 124, 5, 0, 97, 0],
    ],
    [
      [214, -94, 215, 0, 322],
      [225, -94, 220, 0, 329],
      [263, -91, 235, 0, 341],
      [302, -76, 242, 0, 338],
      [316, -57, 250, 0, 332],
      [327, -31, 257, 0, 322],
      [331, 3, 256, 0, 313],
      [330, 39, 255, 0, 298],
      [323, 63, 247, 0, 261],
      [312, 81, 237, 0, 223],
      [282, 95, 205, 0, 204],
      [230, 96, 145, 0, 181],
      [183, 99, 78, 0, 150],
      [152, 104, 27, 0, 123],
      [129, 135, 5, 0, 97],
    ],
    [
      [176, 13, 625, 101, 37],
      [179, 18, 613, 104, 38],
      [183, 47, 553, 107, 49],
      [184, 74, 498, 131, 51],
      [184, 96, 443, 145, 43],
      [181, 114, 395, 158, 31],
      [178, 124, 351, 168, 11],
      [177, 122, 302, 159, 3],
      [176, 99, 244, 147, -10],
      [171, 73, 181, 135, -17],
      [173, 42, 116, 126, -7],
      [172, 22, 58, 118, 31],
      [162, 24, 17, 115, 108],
      [147, 72, 13, 44, 123],
      [129, 119, 5, 0, 97],
    ],
    [
      [179, 0, 734, 94, 0],
      [181, 0, 724, 97, 0],
      [182, 3, 689, 98, 0],
      [183, 9, 623, 104, 0],
      [187, 21, 551, 117, 0],
      [184, 31, 479, 123, 0],
      [187, 41, 407, 131, 0],
      [188, 38, 368, 126, 0],
      [182, 33, 288, 119, 0],
      [179, 15, 202, 117, 2],
      [170, 11, 147, 115, 9],
      [166, 9, 79, 110, 41],
      [159, 25, 55, 92, 78],
      [141, 74, 30, 43, 106],
      [129, 119, 5, 0, 97],
    ],
  ]
  function kimonoSkirt(hip, limbs, actor, variant, clothColor) {
    const id = actor.id
    const N = 40,
      M = 15
    const hem = [0.774, 0.76, 0.789, 0.743, 0.781][variant]
    const rows = Array.from({ length: M }, (_, i) => (i <= 1 ? i * 0.013 : (i - 1) / (M - 2)))
    const key = register(
      'yukataWrap' + id,
      () =>
        shell(N, M, (s, t, i, j) => {
          const a = (s - 0.5) * Tau,
            f = rows[j]
          return [
            0.176 * sin(a),
            lerp(-hem, 0.129, f),
            0.135 * cos(a),
            s * 3.14,
            f * 2.5,
            j === 0 ? 0.48 : j === 1 ? 0.74 : 0.958 + 0.042 * cos(10 * a + f),
          ]
        }),
      printed,
    )
    const g = shape[key],
      p = g.attributes.position
    p.setUsage(T.DynamicDrawUsage)
    g.attributes.normal.setUsage(T.DynamicDrawUsage)
    part(hip, key, clothColor, 0, 0, 0)
    const basis = Array.from({ length: N + 1 }, (_, i) => {
      const a = Tau * (i / N - 0.5)
      const curve = (x) => Math.sign(x) * pow(abs(x), 0.75)
      return [a, curve(sin(a)), curve(cos(a)), 0.5 + 0.5 * sin(10 * a), 0.5 + 0.5 * cos(4 * a)]
    })
    const knees = limbs.map(() => V()),
      feet = limbs.map(() => V())
    let oldSeat = -1,
      prev = -500,
      oldBench = false,
      oldMode = 0
    return (t, seat = 0, walk = 0) => {
      // The hem must still follow the shins during the rise. By then the
      // destination has replaced the chair in actor.slot.
      const bench = !!(actor.cabin || actor.slot?.bench || actor.slot?.chair || actor.rise?.bench || actor.rise?.chair)
      const mode = floorStyle(actor)
      if (
        oldBench === bench &&
        oldMode === mode &&
        Math.abs(oldSeat - seat) < 0.001 &&
        t > prev &&
        t - prev < (walk > 0.01 || bench ? 0.031 : 0.17)
      )
        return
      oldBench = bench
      oldMode = mode
      prev = t
      oldSeat = seat
      let step = 0
      for (let i = 0; i < 2; i++) {
        const { thigh, knee, ankle } = limbs[i]
        const joint = knees[i].copy(knee.position).applyQuaternion(thigh.quaternion).add(thigh.position)
        feet[i].copy(ankle.position).applyQuaternion(knee.quaternion).applyQuaternion(thigh.quaternion).add(joint)
        step += feet[i].z
      }
      const stand = 1 - seat
      // On a bench, carry the hem down both shins and round the fabric over
      // the moving knees. A kneeling wrap instead gathers on the ground.
      const chair = bench ? smoothstep(seat, 0.05, 0.92) : 0
      const mat = bench ? 0 : smoothstep(seat, 0.23, 0.99)
      const side = (actor.id + actor.style) % 2 ? 1 : -1
      const shift = (knees[0].x + knees[1].x) * 0.5
      const kz = (knees[0].z + knees[1].z) * 0.5,
        ky = (knees[0].y + knees[1].y) * 0.5
      const hx = (feet[0].x + feet[1].x) * 0.5,
        hy = (feet[0].y + feet[1].y) * 0.5 + 0.057
      for (let j = 0; j < M; j++) {
        const f = rows[j],
          drop = 1 - f,
          upper = smoothstep(f, 0.81, 1)
        const knee = smoothstep(f, 0.39, 0.88)
        const z = (i) => lerp(lerp(feet[i].z, knees[i].z, clamp(f / 0.5, 0, 1)), limbs[i].thigh.position.z, knee)
        const left = z(0),
          right = z(1),
          skew = left - right
        const seated = smoothstep(f, 0.3, 1)
        const reach = lerp(0.363, 0.013, seated)
        const half = lerp(0.184 + 0.003 * variant - 0.034 * upper, 0.243 - 0.088 * seated, seat)
        const depth = lerp(0.127 + 0.476 * abs(skew) + 0.011 * drop, 0.119 + 0.185 * (1 - seated), seat)
        const center = lerp((left + right) * 0.5, reach * 0.49, seat)
        const height = lerp(lerp(-hem, 0.119, f), -0.146 + 0.252 * (1 - drop * drop), seat)
        // Draw the top edge under the obi, including the raised corners
        // of the wider seated folds.
        const tuck = smoothstep(height, 0.054, 0.117)
        const leg = clamp(f / 0.395, 0, 1),
          lap = clamp((f - 0.475) / 0.4, 0, 1),
          curve = smoothstep(f, 0.298, 0.601)
        const waist = smoothstep(f, 0.76, 0.99)
        const cy = lerp(lerp(hy, ky, leg), 0.008, lap)
        const cz = lerp(lerp(step * 0.5, kz, leg), 0.014, lap)
        const cx = hx * (1 - 0.55 * leg) * (1 - lap)
        const sideWidth = lerp(0.193 + abs(feet[0].x - feet[1].x) * 0.13, 0.182, leg)
        const skirtDepth = lerp(0.113 + abs(feet[0].z - feet[1].z) * 0.5, 0.096, leg)
        for (let i = 0; i <= N; i++) {
          const [a, x, z, fold, wave] = basis[i]
          const ripple = (0.009 * fold + 0.005 * wave * sin(f * 7 + a * 3 + t * walk * 4)) * (0.54 + drop)
          const y =
            height +
            (0.008 * wave + 0.006 * fold) * drop +
            0.036 * z * step * drop * stand +
            seat * 0.024 * fold * drop * f
          let px = lerp(half + ripple, 0.129, tuck) * x,
            pz = lerp((depth + ripple) * z + center - 0.142 * skew * x * stand, 0.093 * z + 0.006, tuck)
          let py = y
          if (chair) {
            const sweep = (skirtDepth + ripple) * z
            px = lerp(px, cx + x * lerp(sideWidth + ripple, 0.129, waist), chair)
            py = lerp(py, lerp(cy + sweep * sin(curve * PI * 0.5), 0.119, waist), chair)
            pz = lerp(pz, lerp(cz + sweep * cos(curve * PI * 0.5), 0.093 * z + 0.006, waist), chair)
          }
          if (mat && drapeProfiles[mode]) {
            const [w, cy, cz, dy, dz, lateral = 0] = drapeProfiles[mode][j]
            const lap = sin(f * PI)
            // Fabric spans two knees, not one circular cushion. Pinch along
            // the overlap and let the print follow the sloping folds.
            const pleat = sin(a * 8 + f * 4) + 0.41 * sin(a * 17 - f * 8)
            const gather = lap * (0.012 * pleat + 0.018 * (0.5 - fold))
            const hollow = (1 - abs(x)) ** 2 * max(0, z)
            const tension =
              mode === 2
                ? (0.051 - 0.029 * x * side) * x * x * lap
                : mode === 3
                  ? 0.047 * side * x * max(0, z) * lap
                  : 0.009 * lap * x * x
            const crease = mode === 2 ? 0.029 : mode < 2 ? 0.016 : 0.011
            const gap = mode === 0 ? -0.162 : -0.095
            const flank = mode === 1 ? 0.084 * min(0, x * side) * max(0, 0.65 - z) * side * lap : 0
            const toes = mode === 2 ? 0.025 * max(0, z) * sin(PI * min(1, f * 1.53)) : 0
            px = lerp(px, (w * 0.001 + gather) * x + shift * lateral * (0.78 + 0.4 * z) + flank, mat)
            py = lerp(py, max(gap, (cy + dy * z) * 0.001 + gather * 0.52 + tension - crease * hollow * lap), mat)
            pz = lerp(pz, (cz + dz * z) * 0.001 + z * gather - hollow * lap * crease + toes, mat)
          }
          p.setXYZ(j * (N + 1) + i, px, py, pz)
        }
      }
      p.needsUpdate = true
      g.computeVertexNormals()
    }
  }

  function festival(actor, body, hip, limbs, skin, shirt, f) {
    const [motif, variant] = style(actor.kimono)
    const layer = swatch(shirt, variant === 0 ? motif : actor.kimono + 20)
    const obi = pair[(motif + variant * 3 + 1) % 10],
      edge = trims[(motif * 3 + variant) % 10]
    const obiDark = dye(obi, 0.5)
    const key = register(
      'robeUpper' + f + '_' + variant,
      () =>
        shell(32, tops.length, (s, t, i, j) => {
          const a = (s - 0.5) * Tau,
            [x, y, z, k] = topPosition(tops[j], a, f)
          const width = 0.01 + 0.049 * smoothstep(y, 0.381, 0.462)
          const inset =
            0.019 * (1 - smoothstep(abs(x), width * 0.8, width + 0.016)) * smoothstep(y, 0.369, 0.423) * max(0, cos(a))
          const scale = [2.85, 3.6, 2.34, 3.07, 2.43][variant]
          const bias = [0, 0.07, 0.19, -0.09, 0.22][variant]
          return [x + 0.006 * sin(a), y, z + 0.006 * cos(a) - inset, scale * s + bias * y, y * scale, k]
        }),
      printed,
      'shirtLite' + Number(f),
    )
    tailor.shirt(body, { printKey: key }, skin, layer, false, f)
    const opening = register(
      'yukataNeck',
      () =>
        shell(12, 7, (s, t, i, j) => {
          const [y, w, z] = [
            [0.389, 0.002, 0.133],
            [0.409, 0.023, 0.122],
            [0.431, 0.036, 0.109],
            [0.459, 0.049, 0.091],
            [0.477, 0.056, 0.076],
            [0.486, 0.054, 0.057],
            [0.502, 0.052, 0.034],
          ][j]
          const u = 2 * s - 1
          return [u * w, y, z - u * u * 0.006, s, t, 0.779 + 0.152 * t]
        }),
      cloth,
      true,
    )
    part(body, opening, skin, 0, 0, 0)
    // Layered crossed collars, overlap on the wearer's left.
    for (const d of [-1, 1]) {
      const extra = d > 0 ? 0.011 : 0
      const path = [
        [0.069 * d, 0.49, -0.046],
        [0.071 * d, 0.517, 0.004],
        [0.072 * d, 0.475, 0.063],
        [0.051 * d, 0.429, 0.114],
        [0.012 * d, 0.38, 0.135 + extra],
        [-0.026 * d, 0.316, 0.136 + extra],
        [-0.071 * d, 0.251, 0.114 + extra],
        [-0.097 * d, 0.19, 0.079 + extra],
      ]
      const lapel = [0.047, 0.041, 0.053, 0.044, 0.052][variant],
        band = [0.028, 0.016, 0.038, 0.022, 0.033][variant]
      tape(body, 'lapel' + variant + d, variant === 4 ? navy : chalk, path, lapel, 0.006)
      tape(
        body,
        'collar' + variant + d,
        edge,
        path.map(([x, y, z]) => [x + 0.009 * d, y + 0.003, z + 0.005]),
        band,
        0.007,
      )
      if (variant >= 3)
        tape(
          body,
          'piped' + d,
          variant === 4 ? steel : obi,
          path.map(([x, y, z]) => [x + 0.003 * d, y + 0.004, z + 0.011]),
          0.005,
          0.005,
        )
    }
    const belt = register(
      'silkObi',
      () =>
        lathe(
          [
            [0.091, 0.143, 0.118],
            [0.097, 0.173, 0.132],
            [0.108, 0.168, 0.13],
            [0.162, 0.162, 0.123],
            [0.212, 0.164, 0.124],
            [0.226, 0.163, 0.127],
            [0.23, 0.161, 0.123],
            [0.226, 0.148, 0.117],
          ],
          28,
        ),
      printed,
    )
    const height = (f ? 1 : 0.8) * [1, 0.91, 1.16, 1.08, 0.93][variant]
    const waist = frame(body, 0, 0.16 * (1 - height) - (f ? 0 : 0.026), 0)
    waist.scale.y = height
    part(waist, belt, swatch(obi, [19, 20, 23, 13, 18][variant]), 0, 0, 0.006)
    disk(waist, obiDark, 0, 0.113, 0.006, 0.34, 0.012, 0.266)
    disk(waist, edge, 0, 0.164, 0.006, 0.336, variant === 2 ? 0.025 : 0.012, 0.26)
    disk(waist, variant === 1 ? navy : chalk, 0, 0.221, 0.006, 0.332, 0.009, 0.26)
    if (variant === 2 || variant === 4) {
      disk(waist, brass, 0, 0.146, 0.006, 0.336, 0.005, 0.26)
      disk(waist, brass, 0, 0.182, 0.006, 0.336, 0.005, 0.26)
    }
    const clasp = frame(
      waist,
      variant === 1 ? -0.057 : variant === 3 ? 0.057 : 0,
      0.164,
      variant === 1 || variant === 3 ? 0.134 : 0.139,
      0,
      variant === 1 ? -0.32 : variant === 3 ? 0.32 : 0,
    )
    if (variant === 0 || variant === 2) {
      for (let j = 0; j < 5; j++)
        pin(clasp, edge, 0.019 * sin((j * Tau) / 5), 0.019 * cos((j * Tau) / 5), 0.008, 0.021, 0.021, 0.015)
      pin(clasp, brass, 0, 0, 0.014, 0.025, 0.025, 0.016)
    } else if (variant === 3) {
      for (const d of [-1, 1]) {
        pouch(clasp, edge, 0.026 * d, 0.004, 0.009, 0.042, 0.024, 0.018, 0, 0, 0.285 * d)
        line(clasp, edge, [0.005 * d, -0.008, 0.009], [0.028 * d, -0.06, 0.017], 0.007)
        pin(clasp, brass, 0.028 * d, -0.061, 0.017, 0.011, 0.018, 0.012)
      }
      pin(clasp, obi, 0, 0, 0.021, 0.023, 0.025, 0.016)
    } else {
      box(clasp, brass, 0, 0, 0.004, 0.043, 0.035, 0.013, 0, 0, variant === 4 ? PI * 0.25 : 0)
      pin(clasp, obi, 0, 0, 0.014, 0.026, 0.021, 0.015)
    }
    const knot = frame(body, 0, f ? 0.178 : 0.133, -0.132, 0, PI)
    if (!f) {
      box(knot, obi, 0, 0, 0.012, 0.146, 0.072, 0.042)
      box(knot, edge, 0, 0.003, 0.039, 0.049, 0.082, 0.021, 0, 0, 0.16)
      patch(knot, obiDark, 0.008, -0.021, 0.012, 0.184, 0.026, 0.022, 0, 0, -0.22)
    } else if (variant === 1) {
      pouch(knot, obi, 0, 0, 0, 0.193, 0.149, 0.091)
      box(knot, edge, 0, 0.009, 0.045, 0.19, 0.024, 0.009)
      mark(knot, motif, 0, 0.01, 0.052, 0.042)
    } else {
      for (const d of [-1, 1]) {
        const y = variant === 4 ? 0.043 : 0.017
        pouch(knot, obi, 0.069 * d, y, 0.017, 0.127, 0.089, 0.069, 0, 0, d * (variant === 2 ? 0.81 : 0.335))
        pouch(knot, obiDark, 0.074 * d, y + 0.029, 0.016, 0.109, 0.043, 0.053, 0, 0, d * 0.33)
        if (variant !== 2)
          pouch(knot, obi, 0.047 * d, -0.053, 0.033, 0.074, variant === 3 ? 0.192 : 0.123, 0.041, -0.133, 0, d * 0.42)
        if (variant === 4 || variant === 2)
          pouch(knot, edge, 0.039 * d, 0.028, 0.058, 0.071, 0.041, 0.039, 0, 0, d * 0.334)
      }
      pouch(knot, edge, 0, 0, 0.06, 0.054, 0.081, 0.049)
    }
    // The shoulder cap and hanging sleeve are separate so bent arms
    // retain a clean joint. The cuff is lined and opens around the wrist.
    const shoulderKey = register(
      'robeShoulder',
      () => {
        const rows = [
          [-0.316, 0.061, 0.087, -0.011],
          [-0.281, 0.07, 0.098, -0.012],
          [-0.165, 0.072, 0.089, -0.006],
          [-0.05, 0.073, 0.077],
          [0.002, 0.07, 0.066],
          [0.033, 0.056, 0.054],
          [0.06, 0.024, 0.032],
          [0.061, 0.001, 0.001],
        ]
        return shell(18, rows.length, (s, t, i, j) => {
          const [y, w, d, z = 0] = rows[j],
            a = Tau * (s - 0.5)
          return [w * sin(a), y, d * cos(a) + z, 2 * s, y * 3.33]
        })
      },
      printed,
    )
    const sleeveKey = register(
      'robeSleeve' + variant,
      () =>
        shell(22, 10, (s, t, i, j) => {
          const a = Tau * (s - 0.5)
          const [y, w, d, z, k = 1] = [
            [-0.216, 0.036, 0.046, 0, 0.32],
            [-0.236, 0.046, 0.053, 0, 0.39],
            [-0.248, 0.056, 0.061, 0, 0.51],
            [-0.25, 0.065, 0.073, 0, 0.82],
            [-0.244, 0.067, 0.078, 0],
            [-0.219, 0.072, 0.11, -0.031],
            [-0.138, 0.079, 0.148, -0.069],
            [-0.032, 0.082, 0.147, -0.067],
            [0.019, 0.074, 0.119, -0.048],
            [0.026, 0.064, 0.085, -0.021],
          ][j]
          const tail = smoothstep(j, 4, 6) * (1 - smoothstep(j, 8, 10))
          const extra = tail * [0.006, -0.028, 0.045, 0.019, 0.032][variant]
          const boxiness = [1, 0.77, 0.88, 0.61, 0.72][variant]
          const bend = (c) => Math.sign(c) * pow(abs(c), lerp(1, boxiness, tail))
          return [w * bend(sin(a)), y, (d + extra * 0.5) * bend(cos(a)) + z - extra * 0.5, s * 1.8, y * 3.18, k]
        }),
      printed,
    )
    const cuffKey = register(
      'robeCuff',
      () =>
        lathe(
          [
            [-0.248, 0.058, 0.063, 0, 0.63],
            [-0.251, 0.065, 0.073],
            [-0.249, 0.067, 0.075],
            [-0.24, 0.07, 0.083, -0.005],
          ],
          22,
        ),
      cloth,
      true,
    )
    for (const { side, shoulder, elbow } of limbs) {
      part(shoulder, shoulderKey, layer, side * 0.002, 0, 0)
      const drape = (f ? 1 : 0.85) * [0.95, 0.97, 1.05, 0.91, 1.02][variant]
      part(elbow, sleeveKey, layer, 0, 0, 0, 1, 1, drape)
      part(elbow, cuffKey, edge, 0, 0, 0, 1, 1, drape)
      if (variant === 3 || variant === 1) {
        const sideX = 0.071 * side
        mark(shoulder, variant, sideX, -0.133, -0.01, 0.057, (side * PI) / 2)
      }
      if (variant === 2 || variant === 4) {
        disk(elbow, variant === 2 ? chalk : obi, 0, -0.239, -0.005, 0.144, 0.008, 0.173 * drape)
      }
    }
    const update = kimonoSkirt(hip, limbs, actor, variant, layer)
    update(0)
    return update
  }
  // These frames are rendered by the shared instance batches. Toggle the
  // individual pieces so off-duty clothing never leaks into either LOD.
  function workwear(a, body, head, held) {
    const cloth = [0x283c59, 0x853221, 0x125344, 0x285844][a.id % 4],
      edge = dye(cloth, 0.63)
    const apron = frame(body, 0, 0, 0),
      straps = frame(body, 0, 0, 0),
      bow = frame(body, 0, 0.148, -0.125)
    const cap = frame(body, 0, 0, 0),
      key = frame(held, 0, 0, 0)
    if (a.hat >= 0) hat(cap, a.hat)
    box(apron, cloth, 0, -0.261, 0, 0.269, 0.523, 0.03)
    box(apron, chalk, -0.077, -0.053, 0.016, 0.073, 0.035, 0.008)
    box(apron, edge, 0, -0.283, 0.016, 0.198, 0.009, 0.006)
    box(apron, dye(cloth, 1.16), 0, -0.332, 0.016, 0.198, 0.087, 0.008)
    const band = disk(body, cloth, 0, 0.146, 0, 0.336, 0.052, 0.246)
    for (const d of [-1, 1]) {
      box(straps, cloth, 0.071 * d, 0.434, 0.114, 0.034, 0.156, 0.021, -0.434, 0, 0.155 * d)
      pin(apron, brass, 0.092 * d, -0.014, 0.017, 0.012, 0.012, 0.004)
      pouch(bow, cloth, 0.031 * d, 0.006, 0, 0.062, 0.027, 0.022, 0, 0.09 * d, 0.26 * d)
      box(bow, cloth, 0.021 * d, -0.048, -0.004, 0.023, 0.109, 0.012, 0.12, 0, 0.36 * d)
    }
    pouch(bow, edge, 0, 0, -0.012, 0.027, 0.025, 0.019)
    // Blade tip is 64 mm in front of the fist; the lock is the reference
    // point in service.js. The key and fingers roll together.
    box(key, ink, 0, 0, 0, 0.029, 0.039, 0.023)
    patch(key, brass, 0, 0, 0.035, 0.008, 0.014, 0.058)
    for (const z of [0.048, 0.057]) patch(key, brass, 0, -0.008, z, 0.008, 0.01, 0.005)
    part(key, 'rim', steel, 0, -0.018, -0.018, 0.038, 0.038, 0.062, 0, 1.57, 0)
    function show(frame, on) {
      for (const o of frame.children) o.visible = on
    }
    return () => {
      const u = a.uniform ?? 1,
        hang = smoothstep(u, 0.09, 0.24)
      show(apron, u > 0.073)
      apron.position.set(0, 0.111 + 0.283 * hang, 0.308 - 0.17 * hang)
      apron.scale.y = 0.19 + 0.81 * hang
      show(straps, u > 0.202)
      straps.scale.y = 0.83 + 0.17 * smoothstep(u, 0.202, 0.277)
      band.visible = u > 0.344
      band.scale.y = 0.052 * smoothstep(u, 0.344, 0.416)
      show(bow, u > 0.426)
      bow.scale.setScalar(Math.max(0.012, smoothstep(u, 0.426, 0.486)))
      show(cap, u > 0.613)
      const socket = u < 0.89 ? held : head
      cap.position.copy(socket.position)
      cap.quaternion.copy(socket.quaternion)
      cap.scale.copy(head.scale)
      show(key, !!a.handle && (a.hand === 'lock' || a.hand === 'unlock') && a.progress > 0.04 && a.progress < 0.96)
    }
  }
  const steady = () => {}
  function dress(actor, { body, hip, head, held, limbs, skin, shirt, shoe, female }) {
    const kimono = actor.kimono >= 0,
      f = !!female
    if (actor.hat >= 0 && actor.kind !== 'staff') {
      actor.cap = frame(head,0,0,0)
      hat(actor.cap, actor.hat)
    }
    if (actor.glasses >= 0) glasses(head, actor.glasses)
    shoes(limbs, actor.shoes, shoe, f, kimono)
    if (kimono) {
      const [motif, collection] = style(actor.kimono)
      if (f && (motif % 3 !== 0 || actor.child)) {
        const side = motif % 2 ? 1 : -1
        const sprig = frame(head, 0.096 * side, 0.043, 0.005, 0, side * 0.997, -side * 0.4)
        const flowerTone = [0xef6c80, 0xf7e1b6, 0xe8a7c1, 0xfb7a57, 0x80c6de][collection]
        const n = 5 + (motif % 4)
        for (let j = 0; j < n; j++) {
          const a = (Tau * j) / n
          pin(sprig, flowerTone, sin(a) * 0.018, cos(a) * 0.018, 0.014, 0.016, 0.029, 0.014, 0, 0, -a)
        }
        pin(sprig, brass, 0, 0, 0.022, 0.019, 0.019, 0.012)
        if (collection > 1)
          for (const d of [-1, 1]) {
            const end = d < 0 ? -0.059 : -0.043
            line(sprig, brass, [d * 0.009, -0.01, 0.012], [d * 0.014, end, 0.012], 0.002)
            pin(sprig, chalk, d * 0.014, end, 0.012, 0.01, 0.014, 0.009)
          }
      }
      return festival(actor, body, hip, limbs, skin, shirt, f)
    }
    top(body, actor, skin, shirt, f)
    if (actor.kind === 'staff') return workwear(actor, body, head, held)
    if (actor.pack >= 0) return baggage(body, actor.pack, f, actor.coat >= 0, true)
    if (actor.bag >= 0) baggage(body, actor.bag, f, actor.coat >= 0, false)
    return steady
  }
  return { dress, sleeve }
}
