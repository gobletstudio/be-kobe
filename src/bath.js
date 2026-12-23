import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { handheld as lite } from './raster.js'

export const reflectionLayer = 7

// 1206 wet room: the door opens on the dry strip between the bath and WC.
// All of the architectural parts use the room's existing colour/light batches.
export function installBath({ group, solid, glass, box, soft, mesh, cylinder, line, block, wood, panel, print, ao }) {
  const { PI, sin, cos } = Math
  const white = 0xf4f3ed,
    shade = 0xccc9bf,
    stone = 0xe5d8c7,
    brass = 0xc19961,
    satin = 0xbfc9c7,
    gold = 0xefd29c,
    edge = 0x635446,
    teal = 0x254955
  function lathe(x, y, z, points, c, sx = 1, sz = 1) {
    mesh(
      new T.LatheGeometry(
        points.map(([a, b]) => new T.Vector2(a, b)),
        44,
      ),
      x,
      y,
      z,
      sx,
      1,
      sz,
      c,
    )
  }
  function tiles(c, w, h) {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#eadfcb')
    g.addColorStop(0.5, '#fff6e9')
    g.addColorStop(1, '#d4c5b2')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 310; i++) {
      let y = i * 3.43
      c.strokeStyle = i % 8 === 0 ? '#97775412' : '#b1976710'
      c.lineWidth = i % 7 === 0 ? 3 : 0.8
      c.beginPath()
      for (let x = -1; x <= w; x += 3)
        c.lineTo(x, y + 13 * sin(i * 0.03 + x * 0.009) + 2 * sin(x * 0.05 + i * 0.15) + 24 * cos(0.003 * x + i * 0.019))
      c.stroke()
    }
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = '#8e837650'
        c.strokeRect((i * w) / 3, (j * h) / 5, w / 3, h / 5)
        c.strokeStyle = '#ffffff99'
        c.strokeRect((i * w) / 3 + 1, (j * h) / 5 + 1, w / 3 - 2, h / 5 - 2)
      }
    const shadow = c.createLinearGradient(0, 0, 0, h)
    shadow.addColorStop(0, '#472f2623')
    shadow.addColorStop(0.16, '#ffffff0d')
    shadow.addColorStop(0.76, '#9356220a')
    shadow.addColorStop(1, '#57391950')
    c.fillStyle = shadow
    c.fillRect(0, 0, w, h)
  }
  const tile = print(832, 1024, tiles, 10)
  const slats = print(
    832,
    1024,
    (c, w, h) => {
      for (let i = 0; i < 32; i++) {
        const gradient = c.createLinearGradient(i * 26, 0, i * 26 + 26, 0)
        for (const [offset, col] of [
          [0, '#3b6367'],
          [0.17, '#638785'],
          [0.89, '#71918e'],
          [1, '#2a5658'],
        ])
          gradient.addColorStop(offset, col)
        c.fillStyle = gradient
        c.fillRect(i * 26, 0, 26, h)
      }
      for (let j = 1; j < 5; j++) {
        c.fillStyle = '#3b5a5a'
        c.fillRect(0, (h * j) / 5, w, 1.6)
      }
      const g = c.createRadialGradient(360, 100, 5, 360, 100, 900)
      g.addColorStop(0, '#fbe9bc73')
      g.addColorStop(1, '#142f3638')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    },
    11,
  )
  const floor = print(
    832,
    1024,
    (c, w, h) => {
      tiles(c, w, h)
      for (let i = 0; i < 4; i++) {
        const g = c.createLinearGradient(0, 0, 0, 120)
        g.addColorStop(0, '#45290a55')
        g.addColorStop(1, '#45290a00')
        c.fillStyle = g
        c.fillRect(0, 0, w, 120)
        c.translate(w, 0)
        c.rotate(PI / 2)
        ;[w, h] = [h, w]
      }
    },
    24,
  )
  panel(floor, -6.143, 0.026, -22.713, 2.108, 2.576, 0, 0xd8c6ad, -PI / 2)
  panel(tile, -7.132, 1.282, -22.71, 2.58, 2.54, PI / 2)
  panel(tile, -6.13, 1.283, -21.439, 2.1, 2.54, PI)
  panel(slats, -6.13, 1.28, -23.989, 2.1, 2.55)
  for (const z of [-23.61, -21.81]) panel(tile, -5.113, 1.28, z, 0.723, 2.53, -PI / 2)
  box(-5.045, 0.021, -22.702, 0.148, 0.031, 1.01, brass)
  for (const z of [-21.48, -23.95]) {
    box(-6.13, 2.447, z, 2.026, 0.092, 0.068, stone)
    box(-6.13, 2.394, z, 2.024, 0.019, 0.061, 0xffe3af)
  }
  // Honed stone and oak vanity. Basin and waste fitting are recessed solids.
  const v = -22.332
  block(-6.831, v, 0.606, 1.314)
  ao(-6.793, v, 1.21, 1.83, 0.031)
  wood(-6.869, 0.486, v, 0.509, 0.591, 1.278, 0x956850)
  for (let j = 0; j < 2; j++) {
    const y = 0.351 + j * 0.277
    wood(-6.596, y, v, 0.044, 0.262, 1.26, 0xe3bb94)
    box(-6.567, y + 0.081, v, 0.02, 0.013, 0.303, brass)
  }
  soft(-6.831, 0.81, v, 0.626, 0.073, 1.326, 0.017, stone)
  ao(-6.807, v, 0.523, 0.628, 0.85)
  lathe(
    -6.807,
    0.846,
    v,
    [
      [0.11, 0],
      [0.17, 0.018],
      [0.201, 0.074],
      [0.203, 0.104],
      [0.202, 0.115],
      [0.19, 0.118],
      [0.184, 0.11],
      [0.173, 0.081],
      [0.151, 0.058],
      [0.104, 0.035],
      [0.03, 0.029],
      [0, 0.028],
    ],
    white,
    0.91,
    1.18,
  )
  cylinder(-6.807, 0.879, v, 0.028, 0.006, satin, 0.028, 28)
  cylinder(-6.807, 0.883, v, 0.021, 0.004, edge)
  cylinder(-7.035, 0.983, v, 0.022, 0.274, brass)
  soft(-6.943, 1.107, v, 0.217, 0.029, 0.044, 0.008, brass)
  cylinder(-6.856, 1.085, v, 0.013, 0.021, satin)
  box(-7.006, 1.141, v, 0.093, 0.01, 0.027, gold)
  function bottle(x, y, z, c, h) {
    cylinder(x, y + h * 0.44, z, 0.034, h * 0.88, c, 0.034, 26)
    cylinder(x, y + h * 0.45, z, 0.035, h * 0.35, 0xf5ecd6)
    cylinder(x, y + h * 0.92, z, 0.029, 0.026, brass)
    cylinder(x, y + h + 0.017, z, 0.008, 0.033, edge)
    box(x + 0.014, y + h + 0.034, z, 0.044, 0.009, 0.014, edge)
  }
  soft(-6.83, 0.858, -22.785, 0.296, 0.023, 0.218, 0.01, teal)
  for (let i = 0; i < 3; i++)
    bottle(-6.92 + i * 0.09, 0.871, -22.784, [0x714633, 0x33656a, 0xb89259][i], 0.143 + i * 0.017)
  for (let i = 0; i < 2; i++) {
    const z = -21.848 + i * 0.101
    lathe(
      -6.81,
      0.848,
      z,
      [
        [0.034, 0],
        [0.045, 0.112],
        [0.04, 0.113],
        [0.03, 0.009],
        [0, 0.009],
      ],
      white,
    )
    line([-6.805, 0.923, z], [-6.83, 1.05, z + 0.016], 0.006, i ? teal : brass)
    box(-6.833, 1.036, z + 0.024, 0.012, 0.04, 0.01, satin)
  }
  const mirrorZ = -22.371
  soft(-7.094, 1.626, mirrorZ, 0.067, 1.119, 1.247, 0.028, brass)
  box(-7.055, 1.626, mirrorZ, 0.014, 1.073, 1.201, 0x374949)
  for (const s of [-1, 1]) {
    box(-7.039, 1.625, mirrorZ + s * 0.582, 0.019, 1.044, 0.029, 0xfff1c9)
    box(-7.048, 1.625, mirrorZ + s * 0.613, 0.042, 1.114, 0.012, gold)
  }
  // An actual oblique near plane clips the wall behind the mirror. The
  // secondary camera sees just this floor and the guest, never the sea pass.
  const width = 1.123,
    height = 1.049
  const softbox = new T.HemisphereLight(0xfff9f6, 0xcfbcbb, 1.69)
  const fill = new T.DirectionalLight(0xfff6ee, 1.91)
  fill.position.set(-1.27, 1.18, -0.71)
  for (const o of [softbox, fill, fill.target]) o.layers.set(reflectionLayer)
  group.add(softbox, fill, fill.target)
  addMirror(1206, 0, 0)
  addMirror(1213, 14.6, -31.65)
  function addMirror(number, dx, dz) {
    const mirror = new Reflector(new T.PlaneGeometry(width, height), {
      color: 0xbcbdbd,
      textureWidth: 1,
      textureHeight: 1,
      multisample: lite ? 0 : 4,
    })
    const target = mirror.getRenderTarget()
    target.texture.type = T.UnsignedByteType
    target.texture.colorSpace = T.SRGBColorSpace
    const view = new T.PerspectiveCamera()
    const pixels = new T.Vector2()
    let release,
      lastDraw = 0
    function idle() {
      if (performance.now() - lastDraw < 3000) release = setTimeout(idle, 3000)
      else {
        target.setSize(1, 1)
        release = null
      }
    }
    mirror.name = number + ' · vanity mirror'
    mirror.rotation.y = PI / 2
    mirror.position.set(-7.036 + dx, 1.625, mirrorZ + dz)
    group.add(mirror)
    mirror.camera.layers.set(reflectionLayer)
    const reflect = mirror.onBeforeRender
    const eye = new T.Vector3()
    mirror.onBeforeRender = function (renderer, scene, camera, ...rest) {
      group.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld))
      const distance = eye.x - mirror.position.x
      if (eye.distanceToSquared(mirror.position) > 25 || distance < 0.01) return
      // Aim the secondary frustum through the four edges of the glass. Unlike
      // a full-screen reflection, this spends every texel on the mirror and
      // retains the correct parallax when looking from either side.
      const x = mirror.position.z - eye.z,
        y = mirror.position.y - eye.y
      view.matrixWorld.copy(this.matrixWorld).copyPosition(camera.matrixWorld)
      view.near = distance
      view.far = camera.far
      view.projectionMatrix.makePerspective(
        x - width / 2,
        x + width / 2,
        y + height / 2,
        y - height / 2,
        distance,
        camera.far,
      )
      // Use physical pixels, quantised to avoid reallocating on head bob.
      const focal = renderer.getDrawingBufferSize(pixels).y * camera.projectionMatrix.elements[5] * 0.5
      const desired = T.MathUtils.clamp((1.12 * width * focal) / distance, 384, lite ? 768 : 2048)
      if (desired > target.width * 1.04 || desired < target.width * 0.7) {
        const size = Math.ceil(desired / 128) * 128
        target.setSize(size, Math.round((size * height) / width))
      }
      lastDraw = performance.now()
      if (!release) release = setTimeout(idle, 3000)
      const actor = camera.userData.actorForMirror?.()
      const shown = actor?.visible
      if (actor) {
        actor.traverse((o) => o.layers.enable(reflectionLayer))
        actor.visible = true
        actor.updateMatrixWorld(true)
      }
      try {
        reflect.call(this, renderer, scene, view, ...rest)
      } finally {
        if (actor) actor.visible = shown
      }
    }
  }

  // Wall-hung washlet, open lid, oval seat, recessed bowl and concealed cistern.
  const wc = -5.599
  block(wc, -21.802, 0.46, 0.743)
  ao(wc, -21.832, 0.862, 1.085, 0.034)
  soft(wc, 0.192, -21.598, 0.35, 0.318, 0.289, 0.078, white)
  mesh(new T.SphereGeometry(1, 36, 20), wc, 0.197, -21.876, 0.179, 0.089, 0.23, white)
  lathe(
    wc,
    0.344,
    -21.889,
    [
      [0.132, -0.141],
      [0.19, -0.065],
      [0.201, 0.01],
      [0.198, 0.061],
      [0.18, 0.069],
      [0.157, 0.066],
      [0.141, 0.025],
      [0.106, -0.034],
      [0.08, -0.048],
      [0, -0.051],
    ],
    white,
    1,
    1.366,
  )
  mesh(new T.TorusGeometry(0.175, 0.026, 10, 44), wc, 0.436, -21.889, 1, 1.354, 0.705, white, solid, 0, 0, PI / 2)
  mesh(new T.CylinderGeometry(0.107, 0.107, 0.005, 32), wc, 0.319, -21.889, 1, 1, 1.35, 0x9baead)
  soft(wc, 0.443, -21.569, 0.437, 0.142, 0.208, 0.042, white)
  soft(wc, 0.462, -21.665, 0.341, 0.076, 0.082, 0.022, shade)
  const lid = new T.SphereGeometry(1, 36, 24)
  mesh(lid, wc, 0.719, -21.584, 0.206, 0.294, 0.032, white, solid, 0, 0, 0.168)
  mesh(lid, wc, 0.719, -21.613, 0.186, 0.266, 0.014, 0xe3e4dc, solid, 0, 0, 0.168)
  soft(wc, 1.183, -21.47, 0.257, 0.162, 0.043, 0.017, satin)
  for (const s of [-1, 1])
    cylinder(wc + s * 0.05, 1.183, -21.496, s < 0 ? 0.047 : 0.034, 0.011, brass, undefined, 30, PI / 2)
  box(-5.159, 0.722, -21.93, 0.096, 0.044, 0.151, brass)
  cylinder(-5.244, 0.67, -21.93, 0.062, 0.117, white, 0.062, 28, PI / 2)
  cylinder(-5.244, 0.67, -21.93, 0.022, 0.124, edge, 0.022, 22, PI / 2)
  box(-5.295, 0.621, -21.93, 0.009, 0.116, 0.113, white, false, 0, -0.18)
  soft(-5.136, 1.03, -21.85, 0.045, 0.151, 0.249, 0.013, white)
  for (let i = 0; i < 5; i++)
    cylinder(-5.163, 1.045, -21.926 + i * 0.039, 0.013, 0.01, i === 0 ? 0xa96247 : teal, 0.013, 14, 0, PI / 2)
  // Open towel shelf with turned linen and hand towels.
  wood(-5.7, 1.635, -21.588, 0.889, 0.047, 0.272, 0xb48264)
  for (let j = 0; j < 3; j++) {
    const x = -5.95 + j * 0.227
    cylinder(x, 1.76, -21.582, 0.098, 0.239, white, 0.098, 32, PI / 2)
    for (let r of [0.027, 0.055, 0.078]) mesh(new T.TorusGeometry(r, 0.0027, 5, 26), x, 1.76, -21.704, 1, 1, 1, shade)
  }
  for (let x of [-6.37, -5.983]) line([x, 1.272, -21.456], [x, 1.272, -21.55], 0.011, brass)
  line([-6.37, 1.272, -21.55], [-5.983, 1.272, -21.55], 0.013, brass)
  soft(-6.18, 1.053, -21.566, 0.254, 0.473, 0.046, 0.022, white)
  for (let y of [0.853, 0.865]) box(-6.18, y, -21.59, 0.244, 0.005, 0.004, teal)

  // Four-sided soaking tub with a lowered water surface and glass splash screen.
  block(-6.122, -23.522, 1.962, 0.828)
  soft(-6.127, 0.252, -23.522, 1.96, 0.448, 0.825, 0.057, 0xe9e4d8)
  for (const s of [-1, 1]) {
    soft(-6.127, 0.498, -23.522 + s * 0.362, 1.963, 0.143, 0.108, 0.027, white)
    soft(-6.127 + s * 0.904, 0.497, -23.522, 0.154, 0.144, 0.663, 0.024, white)
  }
  soft(-6.127, 0.475, -23.522, 1.688, 0.036, 0.644, 0.016, 0x98baba)
  const ripples = print(
    768,
    288,
    (a, w, h) => {
      const g = a.createLinearGradient(0, 0, 0, h)
      for (const [t, c] of [
        [0, '#739c9e'],
        [0.17, '#9cc2c0'],
        [0.55, '#b9d7d3'],
        [1, '#7fa8aa'],
      ])
        g.addColorStop(t, c)
      a.fillStyle = g
      a.fillRect(0, 0, w, h)
      for (let j = 0; j < 66; j++) {
        const x = 370 + 325 * cos(1.17 * j),
          y = h * 0.51 + 112 * sin(0.286 * j)
        a.strokeStyle = j % 4 ? '#e8fbfc37' : '#688f9639'
        a.beginPath()
        a.moveTo(x, y)
        a.quadraticCurveTo(x + 15, y + 4 * cos(j), x + 35 + 19 * sin(j), y - 2)
        a.stroke()
      }
    },
    4,
  )
  panel(ripples, -6.127, 0.497, -23.522, 1.658, 0.625, 0, 0xffffff, -PI / 2)
  line([-5.842, 0.371, -23.066], [-5.331, 0.371, -23.066], 0.016, brass)
  for (const x of [-5.822, -5.351]) line([x, 0.371, -23.066], [x, 0.371, -23.131], 0.014, brass)
  box(-6.698, 1.393, -23.143, 0.872, 1.644, 0.021, 0xb4e3e5, false, 0, 0, 0, glass)
  for (const x of [-7.105, -6.265]) box(x, 1.393, -23.143, 0.022, 1.663, 0.031, brass)
  box(-6.685, 2.214, -23.143, 0.86, 0.018, 0.031, brass)
  box(-6.685, 0.575, -23.143, 0.86, 0.017, 0.031, brass)
  // Shower riser, ceiling rose, jets and a flexible hand shower hose.
  const sx = -6.676
  line([sx, 0.826, -23.9], [sx, 2.26, -23.9], 0.018, brass)
  line([sx, 2.26, -23.9], [sx, 2.26, -23.554], 0.018, brass)
  cylinder(sx, 2.21, -23.554, 0.134, 0.04, brass, 0.057, 36)
  cylinder(sx, 2.185, -23.554, 0.127, 0.012, edge, 0.127, 36)
  for (let j = 1; j < 4; j++)
    for (let i = 0; i < j * 7; i++) {
      const a = (i * 2 * PI) / (j * 7)
      cylinder(sx + 0.034 * j * cos(a), 2.176, -23.554 + 0.034 * j * sin(a), 0.0037, 0.008, satin, 0.0037, 6)
    }
  for (const y of [1.2, 2.017]) cylinder(sx, y, -23.94, 0.027, 0.113, brass, undefined, 20, PI / 2)
  line([sx - 0.187, 0.871, -23.865], [sx + 0.187, 0.871, -23.865], 0.035, satin)
  for (const k of [-1, 1]) line([sx + k * 0.121, 0.871, -23.865], [sx + k * 0.175, 0.871, -23.865], 0.036, brass)
  line([sx, 0.853, -23.86], [sx, 0.853, -23.681], 0.018, brass)
  cylinder(sx, 0.826, -23.681, 0.019, 0.045, satin)
  const hose = new T.CatmullRomCurve3(
    [
      [-6.563, 0.844, -23.863],
      [-6.44, 0.65, -23.734],
      [-6.316, 0.693, -23.74],
      [-6.285, 1.397, -23.881],
    ].map((p) => new T.Vector3(...p)),
  )
  mesh(new T.TubeGeometry(hose, 24, 0.009, 8, false), 0, 0, 0, 1, 1, 1, satin)
  line([-6.285, 1.38, -23.88], [-6.285, 1.666, -23.831], 0.019, brass)
  cylinder(-6.285, 1.674, -23.814, 0.066, 0.028, brass, 0.056, 32, PI / 2)
  cylinder(-6.285, 1.674, -23.794, 0.054, 0.016, edge, 0.054, 28, PI / 2)
  box(-5.684, 1.234, -23.9, 0.691, 0.037, 0.162, stone)
  for (let j = 0; j < 3; j++) bottle(-5.85 + j * 0.163, 1.253, -23.897, [0x4d362a, teal, 0xb58250][j], 0.208)
  for (let y of [1.265, 1.294]) line([-6.009, y, -23.811], [-5.355, y, -23.811], 0.005, brass)
  for (let x of [-5.322, -6.71]) cylinder(x, 2.52, -22.176, 0.061, 0.012, 0xffefd9)
}
