import * as T from 'three'
import { canvas, randomize } from './surfaces.js'

// At viewing distance these rooms are only a few pixels tall. A room, its shade,
// its emitted light and its masonry share the same triangles and UV derivatives.
export function makeOkura() {
  const group = new T.Group()
  group.position.set(72, 0, 218)
  group.name = 'Hotel Okura Kobe'
  const rng = randomize(19890517)
  const pick = (items) => items[Math.floor(rng() * items.length)]
  const N = 1536,
    sideSize = N / 4,
    margin = 12,
    width = sideSize - 2 * margin
  const dayMap = canvas(N),
    evening = canvas(N)
  const paint = (ctx, x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  const paintRoom = (x, y, w, h, base, lit = 0) => {
    const glass = pick(['#334657', '#455e70', '#2e3c4b', '#3d5969', '#425970', '#667e90'])
    paint(dayMap, x, y, w, h, base || glass)
    const drawn = rng()
    if (lit) {
      const shade = pick(['#ffdf98', '#ffe7b3', '#ffe5ae', '#ffd48b', '#f4d69b', '#ffc374', '#ffe7c4', '#dbedf4'])
      const grad = evening.createLinearGradient(x, y, x, y + h)
      grad.addColorStop(0, '#af895e')
      grad.addColorStop(0.18, shade)
      grad.addColorStop(0.73, shade)
      grad.addColorStop(1, '#ab7355')
      paint(evening, x, y, w, h, grad)
      paint(evening, x + w * 0.12, y + h * 0.105, w * 0.68, h * 0.064, '#fff9ed')
    }
    const blind = drawn < 0.2 ? w * 0.7 : w * (0.1 + 0.25 * rng())
    const left = rng() < 0.58 ? x : x + w - blind
    for (const ctx of [dayMap, evening]) {
      if (ctx === evening && !lit) continue
      paint(ctx, left, y, blind, h, ctx === dayMap ? 'rgba(226,221,199,.58)' : 'rgba(89,40,12,.32)')
      for (let k = 2; k < blind; k += 3) paint(ctx, left + k, y, 1, h, 'rgba(43,35,32,.16)')
      paint(ctx, x + w * 0.48, y, w * 0.034, h, 'rgba(12,21,31,.86)')
      paint(ctx, x, y, w, h * 0.107, 'rgba(20,26,29,.42)')
      paint(ctx, x, y + h * 0.878, w, h * 0.122, 'rgba(19,28,33,.35)')
    }
  }
  function gradient(ctx, x, y, w, h, color1, color2) {
    const g = ctx.createLinearGradient(x, y, x, y + h)
    g.addColorStop(0, color1)
    g.addColorStop(1, color2)
    paint(ctx, x, y, w, h, g)
  }
  paint(dayMap, 0, 0, N, N, '#d9d6cc')
  paint(evening, 0, 0, N, N, '#000')
  for (let side = 0; side < 4; side++) {
    const left = sideSize * side,
      x = left + margin
    // Two-storey blue glass lounge, framed below a white crown.
    gradient(dayMap, left, 14, sideSize, 138, '#6685a3', '#254762')
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 16; k++) {
        const wx = x + (k * width) / 16,
          wy = 24 + 24 * i
        paint(dayMap, wx, wy, 21, 22, pick(['#426786', '#3b6280', '#517796', '#4f718c', '#446b88']))
        paint(evening, wx, wy, 21, 22, i > 2 && rng() > 0.42 ? pick(['#e6bf80', '#e2d2b5', '#cdad78']) : '#183147')
        paint(dayMap, wx, wy, 1.6, 23, '#203648')
        paint(dayMap, wx, wy, 22, 1.6, '#203648')
      }
    for (let i = 0; i < 27; i++) {
      const y = 150 + i * 46,
        cols = side % 2 ? 8 : 9,
        bay = width / cols
      paint(dayMap, left, y, sideSize, 27, '#192636')
      for (let k = 0; k < cols; k++) {
        const sx = x + k * bay
        paintRoom(sx + 1.9, y + 1.6, bay - 4.5, 23.8, null, rng() < 0.448)
        paint(dayMap, sx, y, 2.15, 27, '#a8b1b5')
        paint(dayMap, sx, y + 24.4, bay, 1.55, '#86929a')
      }
      gradient(dayMap, left, y + 26, sideSize, 20, '#f8f6ee', '#d6d4cd')
      paint(dayMap, left, y + 26, sideSize, 2, '#fffefb')
      paint(dayMap, left, y + 42, sideSize, 4, '#707783')
      gradient(evening, left, y + 26, sideSize, 17, '#28324b', '#101623')
      for (let k = 1; k < cols; k++) paint(dayMap, x + k * bay, y + 27, 0.94, 15, '#b6b6b1')
    }
    // Lobby, entrance doors, columns, and a bronze head rail.
    paint(dayMap, left, 1392, sideSize, 132, '#3d5262')
    for (let k = 0; k < 12; k++) {
      paintRoom(x + k * 30 + 2, 1399, 26, 103, '#47606c', rng() < 0.85)
      paint(dayMap, x + k * 30, 1399, 3, 103, '#c4b190')
    }
    paint(dayMap, left, 1440, sideSize, 4, '#a9916a')
    paint(evening, left, 1440, sideSize, 4, '#34271f')
    paint(dayMap, left, 1502, sideSize, 14, '#bdb7af')
  }
  function filtered(c) {
    const map = new T.CanvasTexture(c.canvas)
    map.colorSpace = T.SRGBColorSpace
    map.generateMipmaps = true
    map.minFilter = T.LinearMipmapLinearFilter
    map.magFilter = T.LinearFilter
    map.anisotropy = 8
    return map
  }
  const outer = new T.MeshLambertMaterial({ map: filtered(dayMap), emissiveMap: filtered(evening), emissive: 0xffffff })
  const positions = [],
    uv = []
  function band(planes, dim = N, atlas = true) {
    for (let i = 1; i < planes.length; i++) {
      const [bottom, bw, bd, by] = planes[i - 1],
        [top, tw, td, ty] = planes[i]
      const bottomEdge = [
        [bw, -bd],
        [-bw, -bd],
        [-bw, bd],
        [bw, bd],
      ]
      const topEdge = [
        [tw, -td],
        [-tw, -td],
        [-tw, td],
        [tw, td],
      ]
      for (let face = 0; face < 4; face++) {
        const l = atlas ? (face * sideSize + margin) / dim : 0,
          r = atlas ? l + width / dim : 1
        const bl = [...bottomEdge[face], bottom, l, by],
          br = [...bottomEdge[(face + 1) % 4], bottom, r, by]
        const tl = [...topEdge[face], top, l, ty],
          tr = [...topEdge[(face + 1) % 4], top, r, ty]
        for (const [x, z, y, u, v] of [bl, br, tr, tr, tl, bl]) {
          positions.push(x, y, z)
          uv.push(u, 1 - v / dim)
        }
      }
    }
  }
  function finish(name, material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    const shell = new T.Mesh(g, material)
    shell.name = name
    group.add(shell)
    positions.length = uv.length = 0
  }
  band([
    [0.03, 15.65, 13.33, 1515],
    [5.26, 15.65, 13.33, 1392],
  ])
  // The recessed windows connect directly to bevelled concrete lips. No
  // duplicate window mesh or floating rectangles can fight the depth buffer.
  const floors = []
  for (let level = 0; level < 27; level++) {
    const y = 5.26 + level * 2.52,
      py = 1392 - level * 46
    floors.push(
      [y, 13.19, 10.68, py],
      [y + 0.956, 13.19, 10.68, py - 17.6],
      [y + 1.064, 13.262, 10.751, py - 19.7],
      [y + 1.106, 12.947, 10.441, py - 20.2],
      [y + 2.407, 12.947, 10.441, py - 43.9],
    )
  }
  const line = 5.26 + 27 * 2.52
  floors.push([line, 13.19, 10.68, 150])
  band(floors)
  band([
    [line, 12.596, 10.386, 144],
    [79.836, 12.596, 10.386, 24],
  ])
  finish('Glass, drapery and limestone belts', outer)
  const trims = [],
    steel = 0x475664,
    ivory = 0xece9df
  const box = (x, y, z, w, h, d, color = ivory) =>
    trims.push([new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z), new T.Color(color)])
  box(0, 5.26, 0, 32, 0.53, 28)
  box(0, 2.84, 0, 31.645, 0.166, 26.849, steel)
  box(0, 0.14, 0, 32.21, 0.29, 27.86, 0x9b968d)
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) box(i * 3.063, 2.647, s * 13.477, 0.278, 4.98, 0.493)
    for (let i = -3; i <= 3; i++) box(s * 15.729, 2.647, i * 3.415, 0.52, 4.98, 0.379)
    box(0, 3.174, s * 15.313, 16.31, 0.244, 4.27, 0x69838a)
    for (const k of [-1, 1]) {
      box(s * 10.286, 42.402, k * 10.796, 0.761, 74.824, 0.952, steel)
      box(s * 10.908, 42.402, k * 10.874, 0.511, 74.824, 0.876)
      box(s * 12.659, 42.402, k * 7.813, 1.514, 74.824, 1.389)
      box(s * 13.331, 42.402, k * 8.747, 0.233, 74.824, 0.478, steel)
    }
  }
  box(0, line + 0.031, 0, 26.56, 0.201, 21.72)
  box(0, 80.577, 0, 25.935, 1.638, 21.057)
  box(0, 81.438, 0, 26.012, 0.156, 21.212, 0xacb1b1)
  box(0, 85.906, 0, 16.044, 0.228, 17.241)
  box(0, 86.27, 0, 8.881, 0.545, 5.563, 0xb9c1c5)
  for (const s of [-1, 1]) {
    box(s * 5.97, 86.718, 0, 0.116, 1.594, 0.116, steel)
    box(0, 86.207, s * 5.523, 15, 0.044, 0.051, steel)
    for (let i = -3; i <= 3; i++) box(2.45 * i, 86.128, s * 5.523, 0.044, 0.337, 0.044, steel)
  }
  const sections = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), trims.length)
  sections.name = 'Roof trim and projecting concrete piers'
  trims.forEach(([m, c], i) => {
    sections.setMatrixAt(i, m)
    sections.setColorAt(i, c)
  })
  group.add(sections)
  // The sign is the actual surface of the four penthouse walls.
  const logo = canvas(1024, 288)
  gradient(logo, 0, 0, 1024, 288, '#e6e4da', '#fffdf2')
  for (let i = 1; i < 9; i++) paint(logo, i * 113.78, 0, 2.1, 288, '#dcddd7')
  logo.font = 'italic bold 159px Georgia, serif'
  logo.textAlign = 'center'
  logo.textBaseline = 'middle'
  logo.fillStyle = '#164777'
  logo.fillText('Hotel Okura', 512, 134, 944)
  const wordmark = filtered(logo)
  const sign = new T.MeshLambertMaterial({ map: wordmark, emissive: 0xffefd7, emissiveMap: wordmark })
  band(
    [
      [81.49, 7.956, 8.535, 288],
      [85.802, 7.956, 8.535, 0],
    ],
    288,
    false,
  )
  finish('Hotel Okura', sign)
  const beacon = new T.MeshBasicMaterial({ color: 0xff5034 })
  for (const s of [-1, 1]) {
    const node = new T.Mesh(new T.SphereGeometry(0.181, 8, 6), beacon)
    node.position.set(s * 5.97, 87.533, 0)
    group.add(node)
  }
  function update(t, dt, day = 1) {
    const night = 1 - T.MathUtils.smoothstep(day, 0.06, 0.935)
    outer.emissiveIntensity = 1.19 * night
    sign.emissiveIntensity = 0.061 + 0.727 * night
  }
  update(0, 0, 1)
  return { group, obstacles: [], update }
}
