import * as T from 'three'
import { handheld, raster } from './raster.js'

// The six independent selectors use the same shelf order. 0–19 are adult
// women, 20–37 adult men, 38–49 children. Slot zero retains the promenade
// sitter's previous proportions. Nothing ties the selectors to one another.
export const appearanceCount = 50
const pick = (x, fallback = 0) => (Number.isInteger(x) && x >= 0 && x < appearanceCount ? x : fallback)
// Width and height relative to the drawn lid, canthal slope, eye separation,
// iris size, eye-line height, lid skew and opening. Positive y points down.
const eyeShapes = [
  [1.037, 1.068, -0.159, 38.64, 1, 14.91, 0, 0],
  [1.018, 0.951, 0.036, 37.2, 0.95, 13.7, 0.27, -1.2],
  [1.067, 0.912, -0.049, 37.8, 0.9, 14.5, -0.18, -0.5],
  [0.963, 1.172, 0.134, 36.8, 1.1, 13.8, 0.06, 1.6],
  [1.044, 1.104, -0.068, 39.5, 1.08, 15.5, 0.18, 0.56],
  [1.108, 0.887, 0.094, 37.2, 0.916, 12.3, -0.32, -1.34],
  [1.02, 1.12, 0.066, 35.91, 1.14, 12.9, -0.23, 0.55],
  [0.91, 0.962, -0.19, 38.6, 0.93, 14.7, -0.16, -0.74],
  [1.065, 1.015, 0.151, 36.5, 0.98, 14.21, 0.16, 0.11],
  [0.94, 1.107, -0.034, 38.5, 1.062, 15.1, 0.34, 0.53],
  [1.079, 0.876, -0.12, 38.3, 0.864, 14.89, 0.23, -1.02],
  [0.997, 1.062, 0.124, 37.2, 1.078, 12.91, -0.25, 1.22],
  [1.043, 0.984, -0.114, 36.08, 1.026, 14.88, 0.138, -0.66],
  [1.053, 1.082, 0.042, 37.74, 1.093, 15.6, -0.27, 0.873],
  [0.928, 0.893, 0.043, 37.9, 0.949, 12.67, 0.27, -1.529],
  [1.095, 0.977, -0.201, 39.12, 0.971, 15.6, -0.03, 0.41],
  [0.948, 1.15, 0.1, 37.93, 1.18, 14.78, 0.1, 1.4],
  [1.016, 1.082, -0.018, 36.63, 0.976, 13.04, -0.335, -0.38],
  [0.971, 0.846, -0.13, 39.28, 0.857, 14.6, -0.26, -1.31],
  [1.065, 0.919, 0.063, 38.19, 0.965, 14.28, 0.23, 0.085],
  [0.956, 0.823, -0.102, 35.47, 0.94, 12.5, 0.01, 0.012],
  [0.963, 0.878, 0.095, 36.98, 0.92, 12.88, -0.08, -0.38],
  [0.991, 0.796, -0.15, 36.1, 0.84, 13.45, 0.214, -0.623],
  [1.046, 0.895, 0.046, 37.15, 0.97, 13.18, 0.114, -1.135],
  [0.943, 0.978, 0.11, 35.99, 1.03, 13.72, 0.17, 0.32],
  [0.892, 0.833, -0.016, 34.86, 0.949, 12.21, -0.26, -0.81],
  [1.04, 0.917, -0.093, 37.7, 0.944, 14.64, -0.12, -0.41],
  [1.027, 0.77, 0.142, 36.98, 0.834, 12.6, 0.21, -1.07],
  [0.922, 0.851, -0.09, 34.91, 0.87, 11.99, 0.05, 0.136],
  [0.976, 0.934, -0.069, 36.39, 0.984, 13.68, -0.2, 0.831],
  [1.021, 0.789, 0.068, 35.24, 0.912, 13.41, 0.187, -1.25],
  [0.953, 0.851, -0.172, 34.86, 0.959, 11.77, -0.21, 0.092],
  [0.921, 0.766, 0.072, 36.57, 0.884, 12.88, -0.08, -0.71],
  [0.872, 0.822, -0.081, 37.33, 0.81, 13.17, 0.14, -0.56],
  [0.988, 0.897, 0.123, 35.87, 1.02, 11.467, 0.3, -0.12],
  [0.953, 0.953, 0.058, 37.08, 0.982, 13.93, -0.25, 0.67],
  [1.047, 0.911, -0.146, 36.93, 0.964, 12.54, 0.09, 0.82],
  [0.943, 0.757, 0.016, 34.99, 0.823, 12.52, 0.22, -1.08],
  [1.032, 1.148, 0.08, 37.84, 1.159, 16.8, -0.096, 1.57],
  [0.986, 1.184, 0.142, 38.31, 1.166, 15.9, 0.114, 1.668],
  [1.08, 1.047, -0.068, 38.8, 1.11, 16.26, -0.22, 0.82],
  [0.943, 1.148, 0.066, 37.2, 1.134, 16.6, 0.24, 1.23],
  [1.021, 1.065, -0.112, 37.81, 1.13, 15.9, 0.143, 0.892],
  [1.093, 1.132, 0.131, 37.29, 1.181, 16.1, -0.06, 1.08],
  [0.997, 1.195, -0.06, 38.2, 1.193, 16.8, -0.18, 1.26],
  [0.979, 1.031, 0.026, 36.84, 1.124, 17.06, 0.021, 0.39],
  [1.076, 1.053, 0.111, 38.11, 1.095, 15.8, 0.2, 0.766],
  [0.967, 1.166, 0.153, 38.77, 1.13, 16.11, -0.143, 1.63],
  [0.959, 1.095, -0.069, 36.93, 1.081, 15.92, 0.235, 0.625],
  [1.043, 1.081, 0.062, 37.76, 1.148, 16.77, 0.1, 1.43],
]
// Mandible width, chin taper, cheek fullness and chin length. The crown
// and ear sockets remain fixed while the lower portion is reshaped.
const heads = [
  [1, 1, 1, 1],
  [0.924, 0.866, 0.998, 0.983],
  [1.058, 1.103, 1.017, 0.936],
  [1.022, 0.941, 1.035, 1.061],
  [0.962, 1.15, 0.965, 1.075],
  [0.876, 0.813, 0.974, 1.024],
  [1.096, 1.12, 1.038, 0.993],
  [0.994, 0.872, 1.035, 0.93],
  [0.977, 1.04, 0.982, 1.046],
  [1.038, 1.048, 1.026, 0.968],
  [0.962, 0.914, 0.955, 1.1],
  [1.082, 0.994, 1.017, 0.974],
  [0.942, 1.041, 0.96, 0.938],
  [1.119, 1.187, 1.042, 1.024],
  [0.936, 0.84, 1.011, 1.088],
  [1.051, 0.943, 0.986, 1.008],
  [1.074, 1.249, 1.03, 0.911],
  [0.927, 0.92, 0.988, 0.962],
  [1.016, 1.198, 0.983, 1.117],
  [0.977, 0.77, 1.041, 0.96],
  [1.12, 1.25, 1.022, 1.094],
  [1.066, 1.12, 0.987, 1.142],
  [1.174, 1.27, 1.058, 1.059],
  [1.016, 1.05, 0.98, 1.08],
  [1.069, 0.957, 1.042, 1.017],
  [1.132, 1.227, 0.981, 1.13],
  [0.991, 0.932, 1.017, 1.135],
  [1.166, 1.38, 1.017, 1.025],
  [1.089, 1.065, 0.993, 1.003],
  [1.115, 1.08, 1.053, 1.043],
  [1.043, 1.18, 0.951, 1.063],
  [0.965, 1.002, 1.014, 1.13],
  [1.126, 1.369, 1.002, 1.153],
  [1.194, 1.216, 1.031, 1.085],
  [1.132, 1.046, 1.02, 1.044],
  [1.027, 1.18, 0.984, 1.108],
  [1.012, 0.899, 1.022, 1.001],
  [1.115, 1.235, 1.033, 1.122],
  [1.084, 1.247, 1.036, 0.892],
  [1.093, 1.127, 1.044, 0.922],
  [1.12, 1.101, 1.061, 0.945],
  [1.066, 1.3, 1.052, 0.897],
  [1.117, 1.36, 1.033, 0.934],
  [1.129, 1.32, 1.054, 0.908],
  [1.054, 1.189, 1.024, 0.885],
  [1.078, 1.08, 1.05, 0.939],
  [1.039, 1.209, 1.015, 0.926],
  [1.152, 1.322, 1.047, 0.951],
  [1.064, 1.172, 1.02, 0.883],
  [1.101, 1.182, 1.038, 0.907],
]
// Tip radius, centre, projection and bridge height in millimetres.
const noses = [
  [7.6, 42, 6.3, 2.1],
  [7.22, 41.1, 5.64, 1.7],
  [8.2, 43.6, 7.1, 2.3],
  [8.76, 40.9, 5.57, 1.8],
  [6.7, 43.27, 5.86, 2.67],
  [6.95, 42.75, 7.34, 2.61],
  [8.77, 43.31, 6.61, 1.98],
  [9.32, 41.04, 5.6, 2.43],
  [7.04, 39.9, 5.1, 1.57],
  [8.63, 41.36, 6.99, 2.25],
  [7.13, 42.7, 6.13, 2.09],
  [6.88, 42.8, 5.33, 1.34],
  [8.6, 43.69, 6.81, 2.24],
  [8.05, 40.5, 5.37, 1.2],
  [6.76, 43.22, 7.37, 2.78],
  [7.72, 41.7, 5.89, 2.2],
  [8.84, 39.28, 4.89, 1.65],
  [7.89, 40.17, 6.36, 1.67],
  [6.99, 43.21, 7.76, 2.52],
  [7.08, 43.34, 6.12, 1.64],
  [8.88, 43, 7.3, 2.87],
  [8.33, 44.38, 7.99, 3.3],
  [9.52, 42.37, 8.17, 2.72],
  [7.6, 44.9, 6.14, 3.14],
  [8.32, 41.61, 6.65, 2.17],
  [9.28, 43.07, 7.04, 3.17],
  [7.77, 45.6, 8.52, 3.27],
  [9.94, 44, 8.25, 3.73],
  [8.09, 42.8, 7.91, 2.24],
  [9.5, 43.62, 7.2, 2.31],
  [8.6, 45.1, 7.64, 3.1],
  [7.38, 44.2, 8.04, 3.17],
  [9.34, 43.64, 8.67, 3.34],
  [10.04, 43.8, 7.41, 2.85],
  [8.45, 41.62, 6.13, 2.23],
  [9.2, 44.3, 8.6, 3.35],
  [8.43, 42.1, 7.16, 2.44],
  [8.38, 44.26, 7.01, 3.27],
  [7.51, 40.22, 4.83, 1.12],
  [8, 40.09, 4.27, 0.98],
  [7.16, 39.8, 5.21, 1.2],
  [8.01, 41.36, 4.76, 1.27],
  [7.68, 40.86, 4.9, 1.3],
  [7.5, 39.8, 5.32, 1.78],
  [6.98, 40.11, 4.53, 1.61],
  [8.33, 39, 4.41, 0.98],
  [8.09, 41.43, 4.72, 1.63],
  [7.9, 41.61, 5.52, 1.42],
  [7.14, 40.27, 4.68, 1.16],
  [7.43, 40.75, 5.07, 1.48],
]

// Give each mesh its own instanced attributes. Three can share a source
// BufferGeometry between many unrelated sets of people and their LODs.
const owned = new WeakMap()
function slots(mesh) {
  let bank = owned.get(mesh)
  if (bank && mesh.geometry === bank.geometry) return bank
  const g = mesh.geometry.clone()
  mesh.geometry = g
  const allocate = (name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 4), 4)
    a.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  }
  bank = {
    geometry: g,
    ink: allocate('featureIDs'),
    profile: allocate('headProfile'),
    bridge: allocate('noseProfile'),
    axis: allocate('eyeAxes'),
    lid: allocate('eyeLids'),
    person: allocate('portraitInfo'),
  }
  owned.set(mesh, bank)
  return bank
}
function put(a, i, x, y, z, w) {
  const o = i * 4,
    b = a.array
  x = Math.fround(x)
  y = Math.fround(y)
  z = Math.fround(z)
  w = Math.fround(w)
  if (b[o] === x && b[o + 1] === y && b[o + 2] === z && b[o + 3] === w) return
  a.setXYZW(i, x, y, z, w)
  a.needsUpdate = true
}
export function setIdentity(mesh, slot, actor) {
  if (!mesh?.isInstancedMesh || slot < 0 || slot >= mesh.instanceMatrix.count) return
  const a = slots(mesh)
  if (!actor) {
    put(a.ink, slot, 0, 0, 0, 0)
    return
  }
  const { female = false, child = false } = actor
  const def = child ? 38 : female ? 0 : 20
  const eyes = pick(actor.eyes, def),
    brows = pick(actor.brows, def),
    nose = pick(actor.nose, def)
  const mouth = pick(actor.mouth, def),
    face = pick(actor.face, def),
    hair = pick(actor.hair, def)
  const e = eyeShapes[eyes]
  const phase =
    eyes + brows + nose + mouth + face === 0
      ? 0.62294182
      : (Math.abs(actor.id || 0) * 0.618033989 + face * 0.03279 + 0.17) % 1
  put(a.ink, slot, eyes + 1, brows, nose, mouth)
  put(a.person, slot, phase, face, hair, child ? 2 : female ? 1 : 0)
  put(a.profile, slot, ...heads[face])
  put(a.bridge, slot, ...noses[nose])
  put(a.axis, slot, e[0], e[1], e[2], e[3])
  put(a.lid, slot, e[4], e[5], e[6], e[7])
}

// A single 3840 × 1920 texture supplies 50 independently addressable sets.
// Coordinates on each tile follow the millimetre UV projection used by
// sculptHead. Lashes and the limbus remain separate for blinking.
const portraits = new Map()
export function portrait(feminine = false) {
  feminine = !!feminine
  if (portraits.has(feminine)) return portraits.get(feminine)
  if (portraits.size) {
    const map = portraits.values().next().value.clone()
    map.userData.feminine = feminine
    portraits.set(feminine, map)
    return map
  }
  const density = handheld ? 0.25 : 1
  const c = raster(3840, 1920, density)
  for (let look = 0; look < appearanceCount; look++) {
    const feminine = look < 20,
      kid = look >= 38,
      classic = look === 0
    const lashes = feminine || (kid && look % 2 === 0)
    const tile = (x, y, s) => c.setTransform(s * density, 0, 0, s * density,
      (384 * (look % 10) + x) * density, (384 * Math.floor(look / 10) + y) * density)
    const round = look % 5,
      row = Math.floor(look / 5)
    const oval = (x, y, a, b, col) => {
      c.fillStyle = col
      c.beginPath()
      c.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
      c.fill()
    }
    const wash = (x, y, a, b, col) => {
      c.save()
      c.translate(x, y)
      c.scale(a, b)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, col)
      g.addColorStop(1, 'rgba(215,91,65,0)')
      oval(0, 0, 1, 1, g)
      c.restore()
    }
    function line(col, w, x, y, a, b, m, n, X, Y) {
      c.strokeStyle = col
      c.lineCap = 'round'
      c.lineWidth = w
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(a, b, m, n, X, Y)
      c.stroke()
    }
    // The top strip of each tile stores the upper lash, the lower lash
    // and the iris separately. Their animated projections never touch
    // the eyebrows and don't squash the pupil when the eyelid closes.
    const liner = (col, path) => {
      c.fillStyle = col
      c.fill(new Path2D(path))
    }
    const gradient = (y0, y1, keys) => {
      const g = c.createLinearGradient(0, y0, 0, y1)
      for (const [offset, tone] of keys) g.addColorStop(offset, tone)
      return g
    }
    const [deep, violet, rose, sky, foam] = [
      ['#593246', '#b55c49', '#e69377', '#ffad5f', '#fff0b7'],
      ['#2c2145', '#4856a4', '#bd8be6', '#54befe', '#d0f5ff'],
      ['#422c42', '#9e573d', '#f57054', '#efa24e', '#fff0b0'],
      ['#372341', '#6556a7', '#eba1f6', '#65d6ff', '#e4ffff'],
      ['#1f2741', '#40548c', '#9c8dc4', '#36c4ba', '#c5fff2'],
      ['#43273e', '#814758', '#dc6688', '#f7b06a', '#ffebce'],
    ][classic ? 3 : (look + Math.floor(look / 7)) % 6]
    const ink = lashes ? '#572c3b' : '#392333'
    tile(96, 64, 3.04)
    c.save()
    const lash = gradient(-12, 4, [
      [0, '#703e41'],
      [0.46, ink],
      [1, '#834337'],
    ])
    line('#b9555b7d', 0.62, -16, -5, -9, -11, 1, -15, 14, -12)
    line('#a051547e', 0.46, -12, -9, -7, -12, 3, -14.8, 9, -13.9)
    // Rounded lid with a broken return at the inner corner and a fine wing.
    liner(
      lash,
      lashes
        ? 'M-21 3.6 C-15 -5 -5 -11.7 11 -11.45 Q20 -11.4 24 -14.4 Q22.7 -12 20.6 -10.9 L26 -12 Q24 -8 21 -6.7 L20.1 -3.8 L17 1.8 L17.4 -4.8 C6 -9.2 -9 -6.3 -21 3.6Z'
        : 'M-21 3.5 Q-7 -13.3 14 -10.2 L23.3 -10.9 L20 -5.5 L18 -3.7 Q-3 -12.1 -21 3.5Z',
    )
    liner('#ae625278', 'M-19 1.5 Q-9 -11.9 12 -10.25 Q-6 -9.55 -19 1.5Z')
    if (lashes) {
      liner(
        ink,
        'M-19 2 L-23 1 Q-17 .15 -13 -4Z M-15 -1 Q-18 -1 -20.6 -3.1 Q-16.1 -2.25 -11.3 -4.6Z M8 -11 Q16 -11.5 19.6 -15.45 Q18 -11.8 13.6 -10.2Z M18 -5.5 Q22 -5.9 24 -7.1 L18 -3Z',
      )
      line('#f2a27073', 0.94, -6, -6.9, 0.3, -9.1, 5.5, -10, 9.3, -9.55)
    }
    if (!classic) {
      if (round === 1 || round === 4) liner(ink, 'M13 -10.4 Q23 -9.8 27.3 -15 L23.5 -8.53 L17 -5.21Z')
      if (round === 2) line(ink, 0.88, -13, -2.36, -3, -10, 8, -12, 20, -9)
      if (round === 3) line(ink, 1.27, 9, -10.7, 13, -11.54, 18, -11, 22, -13.61)
      if (lashes && look % 3 === 0) liner(ink, 'M14 -10 L16.5 -15.8 L17.6 -9.6Z')
    }
    c.restore()
    tile(288, 64, 3.04)
    c.save()
    line('#bc686c96', 0.55, -16.6, 5.86, -12.4, 8.4, -3.9, 9.3, -2, 9.12)
    line('#a25654c4', 0.64, 2, 8.72, 9, 7.9, 17, 2.8, 20.1, -3.34)
    if (lashes) {
      liner(
        '#63333b',
        'M17.7 -1.5 L20.77 -5.77 L21.6 .12Z M14.5 2.14 Q16 2.2 18.5 4.7 Q16 3.8 12.7 3.82Z M9.94 5.55 L11.55 7.8 L8.3 6.5Z M5.38 7.5 L6.6 9.4 L4.46 7.8Z',
      )
      line('#f8bfaa84', 0.67, -10, 9.3, -6, 10.84, 2, 11, 5.7, 9.65)
    }
    c.restore()
    tile(66, 192, 3.5)
    c.save()
    const h = 11.53
    // Jewel-like light comes from the lower iris, with an occluded top edge.
    oval(
      0,
      0,
      12,
      12,
      gradient(-11, 12, [
        [0, '#2b1d31'],
        [0.65, deep],
        [1, violet],
      ]),
    )
    oval(
      0,
      -0.3,
      h - 0.28,
      h - 0.09,
      gradient(-10.5, 11.8, [
        [0, deep],
        [0.32, violet],
        [0.535, rose],
        [0.766, sky],
        [0.96, foam],
        [1, sky],
      ]),
    )
    c.beginPath()
    c.ellipse(0, -0.3, h - 0.49, h - 0.28, 0, 0, Math.PI * 2)
    c.clip()
    const gem = c.createRadialGradient(0, 7.65, 0.5, 0, 7.65, 11.7)
    gem.addColorStop(0, foam)
    gem.addColorStop(0.55, sky + 'bf')
    gem.addColorStop(1, sky + '00')
    oval(0, 4, 12, 12, gem)
    for (let k = 0; k < 30; k++) {
      const a = k * 2.399,
        q = Math.cos(a),
        r = Math.sin(a)
      const radius = 7.88 + 2.68 * Math.sin(13.57 * k)
      line(
        k % 3 === 0 ? '#fffbe36b' : violet + '45',
        0.39 + 0.17 * (k % 3),
        5 * q,
        5.3 * r,
        5 * q,
        5 * r,
        6.5 * q,
        6.8 * r,
        q * radius,
        r * (radius + 0.85),
      )
    }
    const pupil = c.createRadialGradient(0.3, -0.4, 1.1, 0.3, -0.4, 8.1)
    pupil.addColorStop(0, deep)
    pupil.addColorStop(0.46, violet)
    pupil.addColorStop(1, violet + '00')
    oval(0.2, -0.36, 8.3, 9.7, pupil)
    oval(
      0,
      -0.92,
      classic ? 3.78 : 3.3 + 0.29 * round,
      classic ? 5.92 : 4.96 + 0.26 * round,
      gradient(-6, 5.47, [
        [0, deep],
        [0.62, deep + 'ea'],
        [1, violet + '94'],
      ]),
    )
    liner('#fff0fe40', 'M-11 -4 Q-5 -6 -3 -.2 L-10 1Z M7 -5 Q9 -1 11 -1.2 L11 -7Z')
    liner(rose + 'b7', 'M-9 -1 L-5.6 .1 -4.66 4.81 -7 5.45Z')
    liner('#fffbffc2', 'M-1 -4.3 Q1.7 -4.5 2 2.6 Q-.5 1.4 -1 -4.3Z')
    wash(-6.85, -3.83, 4.3, 3.4, '#fff3fff1')
    oval(-6.65, -3.35, 1.84, 1.52, '#fffcfc')
    oval(6.1, 3.25, 1.03, 1.12, '#ffffffd9')
    if (!classic && look % 3 === 1) oval(4.58, -2.61, 1.22, 0.91, '#ffffffc7')
    oval(7.89, 2.16, 0.46, 0.49, '#fffbf2')
    oval(-6.8, 4.92, 0.76, 0.71, '#ffdafa')
    line('#fffaf1a8', 0.56, -5.6, 7.86, -3.6, 9.89, 2.4, 10.23, 4.9, 8.4)
    c.restore()

    // Brows. Cubic handles control the base angle, the position of the
    // arch, thickness at the inside corner and taper toward the temple.
    tile(254, 192, 3.35)
    c.save()
    c.translate(-36, 10)
    const brow = feminine ? '#6c3e40eb' : kid ? '#573b3be4' : '#403139'
    if (classic) {
      c.translate(1, 5.32)
      liner(
        brow,
        'M11 -11.4 Q28 -15 43 -14.46 Q55 -13.9 62 -10.95 Q52 -13.4 43 -13.05 Q30 -13.75 16 -11.07 Q12.85 -10.9 11 -11.4Z',
      )
    } else {
      const [inner, arch, outer, peak] = [
        [-5.4, -11.4, -7.7, 39],
        [-7.3, -10.7, -10.1, 29],
        [-5.9, -14.1, -6.1, 45],
        [-11.7, -13.8, -5.7, 39],
        [-5.57, -11.71, -11.54, 43],
        [-7.5, -14.7, -8.4, 37],
        [-3.3, -10, -9.1, 43],
        [-6.2, -10.2, -9.6, 49],
        [-9.5, -12.3, -6.3, 42],
        [-6.7, -11.9, -6.5, 34],
      ][row]
      const start = [9.9, 12.2, 13.7, 11.61, 14.18][round],
        end = [60.1, 62.4, 59.8, 57.8, 62.64][round]
      const thick = (feminine ? 1.97 : kid ? 2.35 : 3.7) * [0.77, 1.26, 1.11, 0.87, 1][round]
      const y0 = inner + [1.24, -0.19, 0.75, -0.9, 0.1][round],
        y1 = arch + [0.24, -1.46, 0.81, -1.12, 0.59][round]
      const mid = peak + [-2.65, -0.3, 4.5, 0.9, -1.8][round],
        y2 = outer + [-0.61, 1.73, -1.29, 0.3, -0.67][round]
      const slope = (y0 - y1) * [0.26, 0.68, 0.19, 0.43, 0.88][round]
      c.fillStyle = brow
      c.beginPath()
      c.moveTo(start, y0)
      c.bezierCurveTo(start + 5.6, y0 - slope, mid - 7, y1, mid, y1)
      c.bezierCurveTo(mid + 6.3, y1, end - 3, y2 - 1.1, end, y2)
      c.bezierCurveTo(end - 4, y2 - 0.25, mid + 5, y1 + thick * 0.79, mid, y1 + thick * 0.87)
      c.bezierCurveTo(mid - 7, y1 + thick, start + 5.5, y0 + thick - slope * 0.33, start + 2.6, y0 + thick * 0.78)
      c.quadraticCurveTo(start - 0.5, y0 + thick * 0.71, start, y0)
      c.fill()
      if (!feminine && !kid) {
        for (let j = 0; j < 3; j++)
          line(
            '#4f3137a8',
            0.42,
            start + j * 0.98,
            y0 + 0.17,
            start + 1.1 + j,
            y0 - 0.05,
            start + 1.7 + j,
            y0 - 0.02,
            start + 3.4 + j,
            y0 - 0.6,
          )
      }
    }
    c.restore()

    tile(64, 320, 3.45)
    c.save()
    c.translate(0, -42)
    const [nw, ny, nz, bridge] = noses[look]
    c.translate(0, ny)
    c.scale(nw / 7.6, nz / 6.3)
    c.translate(0, -42)
    wash(0, 43, 8.6, 10.5, '#c4564c27')
    if (classic || round === 0) {
      liner('#b4574a85', 'M-1.9 38.65 Q-2.15 42.3 1.9 47.45 Q-2.18 44.61 -1.9 38.65Z')
      line('#854043b0', 0.6, -1.66, 39.82, -1.9, 42.06, -0.74, 44.34, 1.11, 46.4)
      line('#fff8eebc', 0.81, 0.01, 39.95, 0.42, 40.3, 0.55, 40.54, 0.82, 41.1)
    } else if (round === 1) {
      liner('#b759536a', 'M-1.4 37 L-2.9 43.8 Q-2.2 45.5 1.64 45.9 Q-1.7 44.5 -1.9 43Z')
      line('#9a504686', 0.58, -2.69, 43.15, -2.43, 44.65, -0.47, 45.7, 1.64, 45.92)
      oval(0.59, 41, 0.96, 0.913, '#fffbefc9')
    } else if (round === 2) {
      line('#a2515193', 0.77, -2.57, 42.6, -2.26, 43.6, -1.37, 44.05, -0.23, 44.4)
      line('#a251516c', 0.58, 0.73, 44.45, 1.51, 44.4, 1.96, 44.1, 2.48, 43.23)
      wash(0.05, 40.7, 2.17, 1.5, '#fff9eef7')
    } else if (round === 3) {
      liner('#c4765b7c', 'M1.4 36.3 Q.4 39.4 2.51 43.4 L-.96 45.9 Q1.7 41.88 1.4 36.3Z')
      line('#95574091', 0.59, 2.1, 42.84, 2.01, 43.92, 0.88, 45.47, -1.48, 46.06)
      line('#fff8eed0', 0.73, -0.82, 39.32, -0.84, 39.97, -0.77, 40.63, -0.62, 41.07)
    } else {
      wash(-1.2, 42.11, 3.12, 3.34, '#9d555c53')
      line('#96514b94', 0.57, -2.53, 39.91, -3.31, 42.77, -1.35, 44.25, 0.44, 44.87)
      line('#fff9dfea', 0.73, -0.47, 41.08, -0.34, 41.44, 0.83, 41.54, 1.46, 41.6)
    }
    if (!classic && bridge > 2.3) {
      const b = bridge - 2.3
      line('#a152556c', 0.55, -2.4, 41, -1.8, 40, -1.94, 37 - b * 2, -1.24, 36 - b * 2.1)
      line('#863d404f', 0.6, 3.7, 44.12, 3.35, 44.31, 3.3, 44.46, 2.79, 44.76)
    }
    c.restore()

    tile(220, 320, 3.16)
    c.save()
    c.translate(0, -66)
    if (classic) {
      const w = 14.1,
        smile = 1.11
      wash(0, 68.65, 15, 4.2, '#c269613f')
      line('#8c4540', 1.22, -w, 65.6, -w * 0.6, 66 + smile, 3, 66.8 + smile, w * 0.62, 65.67 + smile * 0.61)
      line('#834142', 1.04, w * 0.62, 65.67 + smile * 0.61, w * 0.83, 65.6 + smile * 0.3, w * 0.93, 65.51, w, 64.77)
      line('#fff6eaaa', 0.8, -3.7, 70.6, -2.16, 70.96, 2.12, 71.03, 3.8, 70.23)
    } else {
      // Smile, asymmetric smile, closed lips, grin, pensive expression,
      // speaking and laughing. The tongue and teeth are clipped by the lips.
      const [width, turn, opening, slant] = [
        [14.6, 1.38, 0, 0.06],
        [13.8, 0.19, 1.6, 0.43],
        [15.1, 2.21, 3.09, -0.78],
        [12.4, -0.13, 0, 0.21],
        [15.8, 0.74, 0, -1.12],
        [14.41, -0.94, 0, 0.06],
        [16.3, 1.79, 2.4, 0.49],
        [13.66, 0.24, 0.55, -0.94],
        [13.7, 1.47, 2.11, 0.29],
        [13.8, 2.1, 4.64, -0.08],
      ][row]
      const w = width + [0.32, -1.47, 1.83, -2.11, 0.77][round]
      const tilt = slant + [0.21, -0.17, 0.76, -0.26, -0.07][round]
      const t = turn + [0.1, 1.04, -0.22, 0.53, 0.92][round]
      const gap = Math.max(0, opening + [0.24, -0.32, 0.87, -0.08, 0.39][round])
      const y = (kid ? 64.42 : 65.72) + [0.34, 0.75, -0.67, 0.21, -0.7][round]
      const c1 = y + t + 0.91 * tilt,
        c2 = y + 0.98 * t - 0.78 * tilt
      wash(0, y + t + 1.58, w * 1.14, 4.3, feminine ? '#db56664d' : '#b7645837')
      if (gap > 0.4) {
        c.save()
        c.beginPath()
        c.moveTo(-w, y + tilt)
        c.bezierCurveTo(-w * 0.6, c1 - gap * 0.58, w * 0.59, c2 - gap * 0.58, w, y - tilt)
        c.bezierCurveTo(w * 0.61, c2 + gap * 0.95, -w * 0.57, c1 + gap * 0.95, -w, y + tilt)
        c.closePath()
        c.fillStyle = '#783746'
        c.fill()
        c.clip()
        if (gap > 2.13) oval(-0.15, y + t + gap * 0.98, w * 0.82, gap * 0.77, '#e98a86')
        if (gap > 1.72) oval(-0.63, y + t - gap * 0.79, w * 0.952, gap * 0.648, '#fff3e6')
        c.restore()
      }
      const lip = feminine ? '#8d4044' : '#723936'
      line(lip, kid ? 0.99 : 1.1, -w, y + tilt, -w * 0.61, c1 - gap * 0.58, w * 0.59, c2 - gap * 0.58, w, y - tilt)
      if (t > 1)
        line(
          '#8e47419b',
          0.59,
          w - 0.67,
          y - tilt + 0.14,
          w - 0.12,
          y - tilt,
          w + 0.33,
          y - tilt - 0.085,
          w + 0.78,
          y - tilt - 0.49,
        )
      line(
        '#fff8ece8',
        0.79,
        -3.6,
        y + t + gap + 3.42,
        -1.35,
        y + t + gap + 3.69,
        1.96,
        y + t + gap + 3.21,
        3.1,
        y + t + gap + 2.93,
      )
    }
    c.restore()

    // Cheek accents have their own tiny tile, independent of eye ink.
    tile(336, 320, 3.2)
    if ([2, 14, 27, 32].includes(look)) oval(5, -0.5, 0.84, 0.89, '#844835')
    if ([6, 12, 22, 31, 39, 46].includes(look)) {
      for (let j = 0; j < 8; j++)
        oval(8.11 * Math.sin(21.17 * j), 4.28 * Math.cos(5.01 * j), 0.42 + 0.17 * (j % 3), 0.56, '#a95a4770')
    }
    if (kid && round % 2)
      for (let k = 0; k < 3; k++)
        line('#cf645768', 0.54, -4 + k * 3.4, 1.5, -3 + k * 3.4, 0.13, -3 + k * 3.4, 0.01, -2 + k * 3.4, -1.8)
  }
  const map = new T.CanvasTexture(c.canvas)
  map.userData.faces = true
  map.userData.feminine = feminine
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  portraits.set(feminine, map)
  return map
}

// Only the areas beneath the eye sockets are reshaped. Hair placement,
// UVs and the neck joint stay stable when a face selector changes.
const faceDeclarations = `
  attribute vec4 featureIDs;
  attribute vec4 headProfile;
  attribute vec4 noseProfile;
  attribute vec4 eyeAxes;
  attribute vec4 eyeLids;
  attribute vec4 portraitInfo;
  varying vec4 idInk;
  varying vec4 idAxes;
  varying vec4 idLids;
  varying vec4 idPerson;
  float gaussFace(float d){return exp(-d*d);}
`
const poseFace = `
  #include <begin_vertex>
  idInk=featureIDs;
  idAxes=eyeAxes;
  idLids=eyeLids;
  idPerson=portraitInfo;
  if(featureIDs.x>.5){
    float depth=125.-uv.y*267.;
    float x=position.x*1000.;
    float chin=smoothstep(61.,95.,depth);
    float lower=smoothstep(14.,72.,depth);
    float bone=smoothstep(-8.,33.,depth)*(1.-lower);
    float adjust=.74*bone*(headProfile.z-1.)+.86*lower*mix(headProfile.x-1.,headProfile.y-1.,chin);
    transformed.x*=1.+adjust;
    transformed.y-=.001*(headProfile.w-1.)*max(0.,depth-13.)*smoothstep(13.,62.,depth)*1.16;
    if(position.z>.049){
      float tip=gaussFace(x/noseProfile.x)*gaussFace((depth-noseProfile.y)/9.2);
      float bridge=gaussFace(x/(noseProfile.x+4.4))*gaussFace((depth-noseProfile.y+16.)/19.);
      float previous=6.3*gaussFace(x/7.6)*gaussFace((depth-42.)/9.2)
                    +2.1*gaussFace(x/12.)*gaussFace((depth-26.)/19.);
      transformed.z+=.001*(tip*noseProfile.z+bridge*noseProfile.w-previous);
      transformed.z+=.008*(headProfile.z-1.)*bone*gaussFace((abs(x)-43.)/22.);
    }
  }else{
    // The original seat and festival rigs have colour alone. Each still
    // gets a consistent fallback look when its draw slot changes.
    float legacy=.61;
    #ifdef USE_INSTANCING_COLOR
      legacy=fract(dot(instanceColor,vec3(138.2,57.7,39.1)));
    #endif
    float f=floor(5.999*legacy);
    #ifdef SOFT_LASH
      idInk=vec4(f+1.,f,f,f);
      idAxes=vec4(1.037,.98+.092*cos(2.*f),.042*cos(2.8*f)-.137,38.25+1.38*sin(f*2.19));
      idLids=vec4(1.,14.91,0.,0.);
      idPerson=vec4(legacy,f,0.,1.);
    #else
      idInk=vec4(21.+f,20.+f,20.+f,20.+f);
      idAxes=vec4(.956,.82+.104*cos(2.*f),.042*cos(2.8*f)-.137,35.47+1.37*sin(f*2.19));
      idLids=vec4(1.,12.5,0.,0.);
      idPerson=vec4(legacy,f,0.,0.);
    #endif
  }
`
const portraitGLSL = `
varying vec4 idInk;
varying vec4 idAxes;
varying vec4 idLids;
varying vec4 idPerson;
vec4 art(sampler2D atlas,float tile,vec2 pixel){
  vec2 uv=(vec2(mod(tile,10.),floor(tile*.1)) +pixel/384.)/vec2(10.,5.);
  return texture2D(atlas,vec2(uv.x,1.-uv.y));
}
vec4 overInk(vec4 base,vec4 layer){
  float a=layer.a+base.a*(1.-layer.a);
  return vec4(mix(base.rgb,layer.rgb,layer.a/max(a,.00001)),a);
}
float wash(vec2 p,vec2 radius){return max(0.,1.-length(p/radius));}
vec4 readFace(sampler2D atlasFace,vec2 p){
  float lookID=idPerson.x;
  float phase=faceSeconds/(3.26+lookID*2.17)+lookID*5.;
  float t=abs(fract(phase)-.5);
  float blink=1.-smoothstep(.003,.028,t);
  float glance=.73*sin(.91*faceSeconds+lookID*13.)+.25*sin(2.21*faceSeconds);
  float smile=.5+.5*cos(.86*faceSeconds+lookID*10.);
  vec2 mm=vec2((p.x-.5)*560.,125.-267.*p.y);
  float d=sign(mm.x);
  float ex=abs(mm.x);
  vec4 ink=floor(idInk+.5);
  float eye=ink.x-1.;
  vec2 uv=vec2(ex,mm.y);
  float aa=clamp(.55*fwidth(mm.y),.12,1.6);
  float scaleAA=1.-smoothstep(4.2,12.5,fwidth(mm.x));
  if(ex>90.||mm.y< -29.||mm.y>86.)return vec4(0.);
  vec4 paint=vec4(0.);
  bool soft=idPerson.w>.5;
  paint=vec4(soft?vec3(.888,.254,.283):vec3(.66,.147,.095),wash(uv-vec2(49.,32.),vec2(36.,15.))*(soft?.204:.157));
  paint=overInk(paint,vec4(.491,.10,.122,.204*wash(uv-vec2(43.,8.),vec2(25.,15.))));
  paint=overInk(paint,vec4(1.,.948,.818,.085*wash(uv-vec2(35.,26.),vec2(19.,9.))));
  if(ex>34. && ex<63. && abs(mm.y-32.)<14.)
    paint=overInk(paint,art(atlasFace,floor(idPerson.y+.5),vec2(336.,320.)+3.2*(uv-vec2(48.,32.))));
  if(ex<17.4&&abs(mm.y-42.)<17.4)
    paint=overInk(paint,art(atlasFace,ink.z,vec2(64.,320.)+3.45*(mm-vec2(0.,42.))));
  if(ex<25.&&abs(mm.y-66.)<17.5){
    vec2 lip=mm-vec2(0.,66.);
    lip.y+=.82*smile*smoothstep(3.,15.,ex)*(1.-smoothstep(5.,11.,abs(lip.y)));
    paint=overInk(paint,art(atlasFace,ink.w,vec2(220.,320.)+3.16*lip));
  }
  if(ex>1.&&ex<70.&&abs(mm.y+10.)<17.6)
    paint=overInk(paint,art(atlasFace,ink.y,vec2(254.,192.)+3.35*(uv-vec2(36.,d*.65-10.))));
  paint.a*=scaleAA;
  vec2 scale=idAxes.xy+vec2(0.,.032*glance-.052*smile);
  vec2 e=(uv-vec2(idAxes.w,idLids.y+d*.27))/scale;
  e.y+=e.x*idAxes.z;
  if(abs(e.x)>28.6||abs(e.y)>23.8)return paint;
  // The eyelids close on one common arc. Separate source and target
  // arcs preserve the thickness of the painted liner under deformation.
  float x=clamp(e.x/20.5,-1.,1.);
  float arch=max(0.,1.-x*x);
  float base=-1.1-3.1*x;
  float topRef=base-5.8*arch;
  float lowRef=base+9.94*arch;
  float top=base-(5.8+idLids.w)*arch*(1.+idLids.z*x);
  float bottom=base+(9.94+.4*idLids.w)*arch*(1.-idLids.z*x*.7);
  float shut=base+5.3*arch;
  float upper=mix(top,shut,blink);
  float lower=mix(bottom,shut,blink);
  float opacity=smoothstep(-aa,aa,min(min(e.y-upper,lower-e.y),20.5-abs(e.x)))*(1.-smoothstep(.96,1.,blink));
  vec2 irisPos=vec2((e.x+1.3)*d-.37-1.16*glance,e.y+2.88+.41*sin(phase*6.))*vec2(1.056,scale.y*1.014)/idLids.x;
  vec4 iris=art(atlasFace,eye,vec2(66.,192.)+3.5*clamp(irisPos,-16.,16.));
  float ceiling=1.-smoothstep(.3,5.5,e.y-upper);
  vec3 white=mix(vec3(.992,.955,.914),vec3(.455,.368,.415),.89*ceiling);
  vec3 clearIris=iris.rgb*(1.-.49*ceiling)+vec3(.016,.006,.024);
  float caustic=1.-smoothstep(4.4,9.3,length(irisPos-vec2(0.,5.7)));
  clearIris*=.89+.08*caustic;
  if(!soft)clearIris=mix(clearIris,vec3(dot(clearIris,vec3(.27,.64,.09))),.24)*.76;
  vec3 eyeColor=mix(white,clearIris,iris.a);
  paint=overInk(paint,vec4(eyeColor,opacity*scaleAA));
  vec4 under=art(atlasFace,eye,vec2(288.,64.)+3.04*vec2(e.x,clamp(e.y+lowRef-lower,-18.,18.)));
  under.a*=(1.-blink)*scaleAA;
  paint=overInk(paint,under);
  float height=1.-.47*blink;
  vec4 lash=art(atlasFace,eye,vec2(96.,64.)+3.04*vec2(e.x,clamp(topRef+(e.y-upper)/height,-18.,18.)));
  lash.a*=(1.-smoothstep(19.,23.,abs(e.y)))*scaleAA;
  return overInk(paint,lash);
}
`
const setting = `
  vec3 worldN=inverseTransformDirection(normal,viewMatrix);
  float clear=scenePhase.x;
  float amber=scenePhase.y;
  float indigo=scenePhase.z;
  vec3 paper=mix(vec3(.59,.51,.66),vec3(.966,.973,.978),clear);
  paper=mix(paper,vec3(.94,.665,.56),amber*.81);
  vec3 edgeTint=mix(vec3(.27,.48,.82),vec3(.96,.91,.78),clear);
  edgeTint=mix(edgeTint,vec3(1.,.52,.28),amber);
  vec3 vLook=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  float facing=max(0.,dot(normal,vLook));
  float sunlit=dot(worldN,sunVector);
  float glancing=smoothstep(-.16,.48,sunlit);
  float outline=1.-smoothstep(.099,.195,facing);
  float rim=pow(1.-facing,3.)*glancing;
  vec3 baseInk=diffuseColor.rgb;
`
const faceTones = `
  // Use a broad cel on the cheeks. Keep the eye highlights and fine ink
  // independent from the specular term and the distant shadow map.
  float u=abs(vMapUv.x-.5);
  float chin=smoothstep(.051,.074,vMapUv.y);
  float temple=smoothstep(.158,.205,u);
  float shadowEdge=.162+.02*sunlit-.049*abs(vMapUv.y-.324);
  float edgeShade=smoothstep(shadowEdge-.008,shadowEdge+.014,u)*smoothstep(-.26,.22,-sunlit);
  float fringe=smoothstep(.541,.628,vMapUv.y+.012*sin(46.*vMapUv.x)+.007*cos(95.*vMapUv.x));
  float shade=max(max(fringe,edgeShade),max(1.-chin,temple));
  float skin=smoothstep(.21,.55,baseInk.r)*smoothstep(.03,.125,baseInk.r-baseInk.b);
  float pearl=smoothstep(.21,.62,baseInk.g);
  vec3 lightFace=baseInk*mix(vec3(.986,1.028,1.11),vec3(.894,.959,1.145),pearl)
                  +skin*mix(vec3(.009,.015,.018),vec3(.015,.043,.1),pearl);
  vec3 shaded=baseInk*vec3(.79,.52,.63)+skin*vec3(.027,.008,.03);
  float blush=(1.-smoothstep(.02,.22,abs(vMapUv.y-.38)))*smoothstep(.02,.09,u);
  lightFace+=vec3(.011,-.011,-.008)*blush*skin;
  outgoingLight=paper*mix(lightFace,shaded,shade*.69);
  outgoingLight+=edgeTint*rim*.38;
  outgoingLight=mix(outgoingLight,vec3(.114,.042,.054),outline*.88);
`
const hairTones = `
  float sheen=glintHair;
  float crown=smoothstep(.046,.54,worldN.y+.18*sunlit);
  float band=smoothstep(.095,.27,sheen);
  vec3 hairPaint=baseInk*(.525+.48*crown+.145*glancing)*vec3(.88,.996,1.28)+vec3(.007,.012,.028)*crown;
  hairPaint+=vec3(.022,.032,.051)*band+vec3(.102,.135,.185)*sheen;
  outgoingLight=hairPaint*paper+edgeTint*rim*(.28+.28*amber);
  outgoingLight=mix(outgoingLight,vec3(.009,.006,.014),outline*.74);
`
const clothTones = `
  float up=smoothstep(-.22,-.04,worldN.y+.29*sunlit);
  float roll=smoothstep(.28,.42,sunlit);
  vec3 textile=(vec3(.51,.55,.65)+vec3(.32,.295,.225)*up+.14*roll)*baseInk*paper;
  float skinWeight=smoothstep(.245,.47,baseInk.r)*smoothstep(.16,.27,baseInk.g)*smoothstep(.062,.138,baseInk.r-baseInk.b)*(1.-smoothstep(.74,.96,baseInk.g));
  vec3 skinPaint=mix(vec3(.828,.651,.764),vec3(1.012,1.007,1.235),.86*up+.14*roll);
  textile=mix(textile,skinPaint*baseInk*paper,skinWeight);
  outgoingLight=mix(textile,outgoingLight,.205+indigo*.22);
  outgoingLight+=edgeTint*rim*.19;
  outgoingLight*=1.-.44*outline;
`
export function installPortraits(front) {
  const time = { value: 0 },
    sun = { value: new T.Vector3() },
    phase = { value: new T.Vector3(1, 0, 0) }
  const seen = new Set(),
    coifs = new Set()
  front.traverse((o) => {
    if (o.geometry?.userData.coiffure) coifs.add(o.material)
  })
  front.traverse((obj) => {
    const m = obj.material
    const face = m?.map?.userData?.faces
    if (face && obj.isInstancedMesh) slots(obj)
    if (!obj.isInstancedMesh || !m || m.transparent || m.isMeshBasicMaterial || seen.has(m)) return
    if (!face && !/^(People · |Park • |祭 • |Forearms)/.test(obj.name)) return
    seen.add(m)
    const before = m.onBeforeCompile,
      key = m.customProgramCacheKey(),
      hair = coifs.has(m)
    if (hair) m.defaultAttributeValues = { ...m.defaultAttributeValues, reflection: [0] }
    const soft = face && m.map.userData.feminine
    m.customProgramCacheKey = () =>
      key + '-ink-' + (face ? (soft ? 'portraitF' : 'portraitM') : hair ? 'hair' : 'cloth')
    m.onBeforeCompile = function (s, r) {
      before.call(this, s, r)
      Object.assign(s.uniforms, { faceSeconds: time, sunVector: sun, scenePhase: phase })
      if (hair) {
        s.vertexShader =
          'attribute float reflection; varying float glintHair; uniform float faceSeconds;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
         #include <begin_vertex>
         glintHair=reflection;
         float loose=smoothstep(.046,.171,-position.y);
         transformed.x+=loose*(.006*cos(3.5*faceSeconds+position.z*11.)+.004*sin(5.6*faceSeconds+position.x*14.));
         transformed.z-=loose*(.005+.005*sin(3.5*faceSeconds+position.z*11.));
       `,
          )
        s.fragmentShader = 'varying float glintHair;\n' + s.fragmentShader
      }
      if (face) {
        s.vertexShader =
          (soft ? '#define SOFT_LASH\n' : '') +
          faceDeclarations +
          s.vertexShader.replace('#include <begin_vertex>', poseFace)
        s.fragmentShader = s.fragmentShader.replace(/texture2D\(map,\s*vMapUv\)/g, 'readFace(map,vMapUv)')
      }
      const env = 'uniform vec3 scenePhase,sunVector;uniform float faceSeconds;\n'
      s.fragmentShader =
        env +
        (face ? (soft ? '#define SOFT_LASH\n' : '') + portraitGLSL : '') +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          setting + (face ? faceTones : hair ? hairTones : clothTones) + '\n#include <opaque_fragment>',
        )
    }
  })
  return (t, state) => {
    time.value = t
    if (state) {
      phase.value.set(state.day, state.dusk, state.night)
      sun.value.copy(state.direction)
    }
  }
}
// The skin and hair use a shared angular parameterisation around the head.
export function sculptHead(hair = false, coarse = false) {
  const pos = [],
    uv = [],
    idx = [],
    colors = [],
    N = coarse ? 12 : hair ? 34 : 68
  // Everything below the eyes narrows progressively into the chin. The
  // last value is the offset of each ring towards the front of the skull.
  const profile = [
    [-0.096, 0.001, 0.002, 0.069],
    [-0.094, 0.009, 0.012, 0.062],
    [-0.09, 0.021, 0.025, 0.054],
    [-0.084, 0.034, 0.041, 0.041],
    [-0.078, 0.045, 0.057, 0.027],
    [-0.071, 0.055, 0.069, 0.017],
    [-0.063, 0.064, 0.076, 0.012],
    [-0.054, 0.071, 0.081, 0.009],
    [-0.044, 0.077, 0.085, 0.007],
    [-0.038, 0.08, 0.086, 0.007],
    [-0.034, 0.081, 0.087, 0.006],
    [-0.029, 0.082, 0.088, 0.005],
    [-0.023, 0.083, 0.089, 0.004],
    [-0.013, 0.084, 0.09, 0.003],
    [0.002, 0.086, 0.092, 0.002],
    [0.015, 0.087, 0.093, 0.001],
    [0.041, 0.087, 0.091, 0.001],
    [0.064, 0.083, 0.085, 0],
    [0.084, 0.074, 0.075, 0],
    [0.101, 0.059, 0.059, 0],
    [0.114, 0.039, 0.04, 0],
    [0.12, 0.013, 0.014, 0],
  ]
  // Extra rings along the nose and lips avoid a triangular profile.
  // Interpolate the mandibular curve, retaining the original control rings.
  const rings =
    coarse || hair
      ? profile
      : profile.flatMap((p, i) =>
          i === 0 || i > 14
            ? [p]
            : [
                p.map(
                  (n, j) =>
                    0.5625 * (n + profile[i - 1][j]) - 0.0625 * (profile[Math.max(i - 2, 0)][j] + profile[i + 1][j]),
                ),
                p,
              ],
        )
  const H = coarse ? (hair ? 4 : 7) : hair ? 9 : rings.length - 1
  const gaussian = (x) => Math.exp(-x * x)
  const smoothJaw = (x, z, y) =>
    T.MathUtils.smoothstep(-y, 0.041, 0.097) *
    (0.79 * (1 - T.MathUtils.smoothstep(z, -0.036, 0.063)) + 0.18 * T.MathUtils.smoothstep(Math.abs(x), 0.025, 0.071))
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= N; i++) {
      const w = i / N,
        a = (w - 0.5) * Math.PI * 2,
        s = Math.sin(a),
        f = Math.cos(a),
        p = j / H
      if (hair) {
        const ridge = 0.0021 * Math.cos(a * 18 + p * 1.37) + 0.0017 * Math.sin(a * 12 + p * 3.07)
        const hairline = 0.046 - 0.064 * (1 - f) - 0.026 * gaussian((Math.abs(a) - 1.275) * 7)
        const theta = 0.018 + (1 - p) * Math.acos((hairline - 0.014) / 0.13)
        const r = Math.sin(theta) * ((j === 0 ? 0.092 : 0.102) + ridge)
        pos.push(r * s, 0.014 + 0.127 * Math.cos(theta), r * f * 1.065 - 0.007)
        const k = 0.62 + 0.47 * p + ridge * 61 + 0.52 * gaussian((p - 0.51 - 0.048 * Math.sin(3 * a)) / 0.074)
        colors.push(k, k, k)
        uv.push(w, p)
      } else {
        const [y, rx, rz, off] = rings[coarse ? [0, 3, 5, 8, 14, 17, 19, 21][j] : j],
          x = s * rx
        let z = f * rz + off
        if (f > 0) {
          // A shallow front plane holds both eyes in register on a 3/4 view.
          z = off + rz * f * (1 + (0.21 + 0.075 * gaussian((y + 0.014) / 0.023)) * s * s)
          z += 0.0063 * gaussian(x / 0.0076) * gaussian((y + 0.042) / 0.0092)
          z += 0.0021 * gaussian(x / 0.012) * gaussian((y + 0.026) / 0.019)
          z += 0.0023 * gaussian(x / 0.022) * gaussian((y + 0.062) / 0.006)
          z += 0.0013 * gaussian(x / 0.018) * gaussian((y + 0.068) / 0.0043)
          z -= 0.0008 * gaussian(x / 0.025) * gaussian((y + 0.075) / 0.0048)
          z += 0.00145 * gaussian((Math.abs(x) - 0.042) / 0.022) * gaussian((y + 0.033) / 0.019)
        }
        // Lift the angle of the mandible where it meets the ear.
        const jawRise = 0.018 * smoothJaw(x, z, y)
        pos.push(x, y + jawRise, z)
        uv.push(w, (0.125 + y) / 0.267)
      }
      if (i > 0 && j > 0) {
        const k = j * (N + 1) + i
        idx.push(k - N - 2, k - N - 1, k - 1, k - N - 1, k, k - 1)
      }
    }
  // Close the underside to keep the chin continuous when looking up.
  const a = pos.length / 3
  pos.push(0, hair ? 0.006 : -0.096, hair ? -0.013 : 0.069)
  uv.push(0.03, hair ? 0.03 : 0.029 / 0.267)
  if (hair) colors.push(0.61, 0.61, 0.61)
  for (let i = 0; i < N; i++) idx.push(i + 1, i, a)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (hair) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
