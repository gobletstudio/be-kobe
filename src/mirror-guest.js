import * as T from 'three'
import { portrait, sculptHead, installPortraits, setIdentity } from './portraits.js'
import { haircut } from './coiffure.js'
import { tailorLeg, tailorFeet, rigWalker } from './walking-guest.js'

// A single rig for the walk camera and vanity. The reflection uses the same
// animated jacket, expression, actual shoe contacts and carried items.
export function makeWalker() {
  const actor = new T.Group(),
    head = new T.Group()
  actor.userData.head = head
  head.position.set(0, 1.619, 0.012)
  actor.add(head)
  const skin = 0xffd0b0,
    navy = 0x203952,
    linen = 0xecebe4
  const face = new T.InstancedMesh(
    sculptHead(),
    new T.MeshPhongMaterial({
      map: portrait(false),
      color: skin,
      specular: 0x1e1312,
    }),
    1,
  )
  face.setMatrixAt(0, new T.Matrix4())
  // Match the sampler that installPortraits replaces with per-identity UVs.
  face.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'vec4 paint = texture2D(map, vMapUv); diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb,paint.a);',
    )
  }
  face.material.customProgramCacheKey = () => 'mirror-guest'

  setIdentity(face, 0, { id: 1206, face: 24, eyes: 21, brows: 28, nose: 22, mouth: 24, hair: 23 })
  face.geometry.attributes.eyeAxes.setXYZW(0, 0.97, 0.985, -0.084, 36.45)
  face.geometry.attributes.eyeLids.setXYZW(0, 1.06, 13, 0, 0.7)
  head.add(face)
  const hair = new T.InstancedMesh(haircut(23), new T.MeshLambertMaterial({ vertexColors: true, color: 0x382732 }), 1)
  hair.setMatrixAt(0, new T.Matrix4())
  hair.name = 'People · reflected guest hair'
  head.add(hair)
  const ear = new T.SphereGeometry(1, 16, 12),
    earMat = new T.MeshLambertMaterial({ color: 0xffc8b7 })
  for (const s of [-1, 1]) {
    const o = new T.Mesh(ear, earMat)
    o.scale.set(0.014, 0.027, 0.017)
    o.position.set(s * 0.084, -0.017, 0.008)
    o.rotation.z = s * 0.12
    head.add(o)
  }

  // Keep the continuous sleeves, collar, cuffs and lapels in one draw call.
  const position = [],
    color = [],
    index = []
  const cloth = new T.Color()
  const regions = []
  const swatches = [navy, 0x192d40, 0x344f6b, 0x3f5a73, 0x813545, 0x994153, 0x303541, 0x3a526a]
  const garment = []
  let region = 0
  function vertex(x, y, z, c, k = 1) {
    const slot = swatches.indexOf(c)
    if (slot >= 0) garment.push([regions.length, slot, k])
    regions.push(region)
    position.push(x, y, z)
    cloth.setHex(c)
    color.push(cloth.r * k, cloth.g * k, cloth.b * k)
  }
  function stitch(start, n, wrap) {
    for (let i = 0; i < (wrap ? n : n - 1); i++) {
      const a = start + i,
        b = start + ((i + 1) % n)
      index.push(a, b, a + n, b, b + n, a + n)
    }
  }
  // Each section follows the changing axis and elliptical cross-section
  // of the garment. Distinct rings at the wrist keep the cuff edge crisp.
  function loft(c, rows, n = 20) {
    let prev
    for (const [y, rx, rz, x = 0, z = 0, light = 1] of rows) {
      const start = position.length / 3
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n
        vertex(x + rx * Math.sin(a), y, z + rz * Math.cos(a), c, light)
      }
      if (prev !== undefined) stitch(prev, n, true)
      prev = start
    }
  }
  const torso = [
    [0.816, 0.179, 0.119],
    [0.827, 0.181, 0.12],
    [0.97, 0.165, 0.112],
    [1.054, 0.153, 0.098],
    [1.108, 0.152, 0.095],
    [1.185, 0.164, 0.105],
    [1.274, 0.181, 0.113],
    [1.352, 0.191, 0.114],
    [1.39, 0.193, 0.108],
    [1.421, 0.176, 0.099],
    [1.447, 0.131, 0.088],
    [1.463, 0.082, 0.077],
    [1.48, 0.048, 0.055],
  ]
  loft(navy, torso, 48)
  const gold = 0xe1b67b,
    seam = 0x192d40
  // Back seam and two side vents are visible in the over-shoulder camera.
  for (const s of [-1, 0, 1]) {
    let prev
    for (const [y, rx, rz] of torso) {
      if (s && y > 1.056) break
      const start = position.length / 3
      for (const edge of [1, -1]) {
        const x = s * rx * 0.66 + edge * (s ? 0.003 : 0.0015)
        vertex(x, y, -rz * Math.sqrt(1 - (x / rx) ** 2) - 0.0012, seam)
      }
      if (prev !== undefined) stitch(prev, 2, false)
      prev = start
    }
  }
  loft(
    0xffcaba,
    [
      [1.434, 0.072, 0.065, 0, 0, 0.68],
      [1.488, 0.047, 0.05, 0, 0.001, 0.97],
      [1.514, 0.045, 0.05, 0, 0.004, 0.84],
      [1.535, 0.045, 0.052, 0, 0.004, 0.6],
      [1.58, 0.052, 0.055, 0, 0.013, 0.62],
    ],
    32,
  )
  loft(
    linen,
    [
      [1.442, 0.078, 0.084],
      [1.484, 0.06, 0.066],
      [1.49, 0.054, 0.059],
      [1.488, 0.046, 0.05],
    ],
    32,
  )
  // Draped layers over the same curved chest, including the notched collar.
  function surface(x, y) {
    const i = torso.findIndex((row) => row[0] >= y)
    const [bottom, a, b] = torso[i - 1],
      [top, c, d] = torso[i]
    const t = (y - bottom) / (top - bottom)
    return (b + (d - b) * t) * Math.sqrt(Math.max(0, 1 - (x / (a + (c - a) * t)) ** 2))
  }
  function panel(c, rows, offset, side = 1) {
    let prev
    for (const [y, lo, hi] of rows) {
      const start = position.length / 3
      for (let i = 0; i <= 8; i++) {
        const t = side === 1 ? i / 8 : 1 - i / 8
        const x = side * (lo + (hi - lo) * t)
        vertex(x, y, surface(x, y) + offset, c, 0.87 + 0.13 * Math.sin(Math.PI * t))
      }
      if (prev !== undefined) stitch(prev, 9, false)
      prev = start
    }
  }
  panel(
    linen,
    [
      [1.161, -0.005, 0.005],
      [1.205, -0.023, 0.023],
      [1.274, -0.043, 0.043],
      [1.352, -0.063, 0.063],
      [1.39, -0.072, 0.072],
      [1.421, -0.071, 0.071],
      [1.447, -0.064, 0.064],
      [1.463, -0.047, 0.047],
      [1.477, -0.034, 0.034],
    ],
    0.004,
  )
  const burgundy = 0x813545
  panel(
    burgundy,
    [
      [1.134, -0.001, 0.001],
      [1.213, -0.022, 0.022],
      [1.274, -0.022, 0.022],
      [1.352, -0.017, 0.017],
      [1.39, -0.014, 0.014],
      [1.426, -0.012, 0.012],
    ],
    0.009,
  )
  panel(
    0x994153,
    [
      [1.415, -0.012, 0.012],
      [1.45, -0.025, 0.025],
      [1.468, -0.018, 0.018],
    ],
    0.013,
  )
  panel(
    gold,
    [
      [1.269, -0.017, 0.021],
      [1.274, -0.017, 0.021],
    ],
    0.013,
  )
  panel(
    seam,
    [
      [0.824, -0.005, -0.002],
      [0.97, -0.004, -0.001],
      [1.054, -0.003, 0],
      [1.108, -0.003, 0],
      [1.16, -0.003, 0],
    ],
    0.003,
  )
  for (const s of [-1, 1]) {
    panel(
      0x344f6b,
      [
        [1.13, 0.001, 0.006],
        [1.205, 0.017, 0.052],
        [1.274, 0.039, 0.072],
        [1.352, 0.057, 0.116],
        [1.39, 0.065, 0.126],
        [1.407, 0.066, 0.136],
        [1.42, 0.064, 0.092],
      ],
      0.012,
      s,
    )
    panel(
      0x3f5a73,
      [
        [1.394, 0.065, 0.086],
        [1.413, 0.062, 0.118],
        [1.443, 0.061, 0.092],
        [1.461, 0.045, 0.071],
        [1.475, 0.044, 0.05],
      ],
      0.01,
      s,
    )
    panel(
      0xfaf9f3,
      [
        [1.394, 0.045, 0.048],
        [1.411, 0.036, 0.053],
        [1.444, 0.013, 0.065],
        [1.461, 0.01, 0.055],
        [1.477, 0.046, 0.048],
      ],
      0.018,
      s,
    )
    region = s
    loft(
      navy,
      [
        [0.901, 0.044, 0.05, s * 0.229, 0.042],
        [0.908, 0.047, 0.053, s * 0.229, 0.042],
        [1.021, 0.05, 0.06, s * 0.222, 0.013],
        [1.095, 0.055, 0.066, s * 0.219, -0.004],
        [1.115, 0.052, 0.065, s * 0.218, -0.01],
        [1.129, 0.058, 0.068, s * 0.217, -0.01],
        [1.189, 0.054, 0.069, s * 0.21, -0.009],
        [1.325, 0.062, 0.077, s * 0.19, -0.004],
        [1.38, 0.058, 0.073, s * 0.18, 0],
        [1.409, 0.047, 0.058, s * 0.173, 0],
        [1.426, 0.03, 0.041, s * 0.161, 0],
        [1.443, 0.013, 0.02, s * 0.128, 0],
      ],
      28,
    )
    loft(linen, [
      [0.882, 0.028, 0.035, s * 0.23, 0.046],
      [0.882, 0.038, 0.046, s * 0.23, 0.046],
      [0.886, 0.043, 0.049, s * 0.23, 0.046],
      [0.903, 0.043, 0.05, s * 0.229, 0.042],
    ])
    for (let j = 0; j < 3; j++) {
      const y = 0.927 + j * 0.016,
        z = 0.034 - j * 0.004
      loft(
        gold,
        [
          [y - 0.005, 0.001, 0.001, s * 0.274, z],
          [y, 0.004, 0.006, s * 0.274, z],
          [y + 0.005, 0.001, 0.001, s * 0.274, z],
        ],
        8,
      )
    }
    // Close the shirt sleeve. The interchangeable hand starts on the wrist bone.
    loft(linen, [
      [0.882, 0.0001, 0.0001, s * 0.23, 0.046],
      [0.882, 0.029, 0.036, s * 0.23, 0.046],
    ])
    region = 2 * s
    tailorLeg(loft, s)
    region = 0
  }
  panel(
    0xf5e7cb,
    [
      [1.292, 0.096, 0.153],
      [1.31, 0.11, 0.128],
      [1.314, 0.123, 0.124],
    ],
    0.007,
  )
  panel(
    0x3a526a,
    [
      [1.276, 0.088, 0.153],
      [1.29, 0.088, 0.153],
      [1.296, 0.088, 0.153],
    ],
    0.011,
  )
  for (const y of [1.127, 1.034, 0.941]) {
    const z = surface(0, y) + 0.005
    loft(
      gold,
      [
        [y - 0.009, 0.001, 0.001, 0, z],
        [y - 0.006, 0.007, 0.003, 0, z],
        [y, 0.009, 0.005, 0, z],
        [y + 0.006, 0.007, 0.003, 0, z],
        [y + 0.009, 0.001, 0.001, 0, z],
      ],
      12,
    )
  }
  // Two overlapping draw ranges keep both outfits on the same ankle bones
  // in one draw call. The middle range contains everything except the feet.
  const uniform = index.length
  let shoes
  for (const socks of [false, true]) {
    for (const side of [-1, 1]) {
      region = 2 * side
      tailorFeet(loft, side, socks)
    }
    if (!socks) {
      shoes = index.length - uniform
      index.unshift(...index.splice(uniform))
    }
  }
  const jacket = new T.BufferGeometry()
  jacket.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  jacket.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  jacket.setIndex(index)
  jacket.computeVertexNormals()
  jacket.setDrawRange(0, shoes + uniform)
  const body = new T.SkinnedMesh(jacket, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  actor.add(body)
  let outfit = 0,
    cut = 0
  const palette = [
    swatches,
    [0x20605b, 0x123134, 0x2d776f, 0x3e867e, 0xcb963f, 0xeeb568, 0x2b363b, 0x326760],
    [0x973f4b, 0x532833, 0xaf5760, 0xbb6968, 0x1f3747, 0x274652, 0x302935, 0x862e3a],
    [0xd2b997, 0xa18c72, 0xe8d1af, 0xf2dcbc, 0x2f5466, 0x355f71, 0x695041, 0xc2ac8c],
  ]
  actor.userData.dress = () => {
    outfit = (outfit + 1) % palette.length
    const fabric = jacket.attributes.color
    const colors = palette[outfit].map((c) => new T.Color(c))
    for (const [i, slot, k] of garment) {
      const c = colors[slot]
      fabric.setXYZ(i, c.r * k, c.g * k, c.b * k)
    }
    fabric.needsUpdate = true
  }
  actor.userData.comb = () => {
    cut = (cut + 1) % 6
    const style = [23, 20, 21, 27, 29, 35][cut]
    hair.geometry = haircut(style)
    hair.boundingSphere = null
    face.geometry.attributes.portraitInfo.setZ(0, style)
    face.geometry.attributes.portraitInfo.needsUpdate = true
  }
  const animate = installPortraits(actor)
  const illumination = { day: 0.87, dusk: 0.04, night: 0.09, direction: new T.Vector3(-0.5, 0.71, 0.46) }
  actor.userData.blink = () => animate(performance.now() / 1000, illumination)
  return rigWalker(actor, body, head, regions, shoes, uniform, index.length - shoes - uniform)
}
