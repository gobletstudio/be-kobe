import { makeTailor } from './garments.js'
import { makeHotelPeople, updateHotelPeople } from './hotel-people.js'
import { bikeFit, pedalPoint } from './cycling.js'
import { addStools } from './shops.js'
import { shopPose, shopArm } from './purchases.js'
import {
  defaultGait,
  photoKey,
  photoBody,
  photoArm,
  playSign,
  shutter,
  seatedBody,
  seatedFoot,
  seatedArm,
  typingArm,
  floorLeg,
  lapProp,
  plantFeet,
} from './poses.js'
import * as T from 'three'
import { haircut } from './coiffure.js'
import { handheld } from './raster.js'
import { daylight } from './daylight.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

import { portrait, sculptHead, installPortraits, setIdentity } from './portraits.js'
import { makeWardrobe } from './wardrobe.js'
import { makeProps, cameraWidth } from './props.js'
import { makePicnic } from './picnic.js'
import { makeDogs } from './dogs.js'
import { jewellery } from './jewels.js'
export { portrait, sculptHead, installPortraits }

// Local +Z is the character's gaze. The joint trees are deliberately kept out of
// the render scene. Each primitive type gets one instanced draw for all people.
export function makeResidents(life, groundY, focus) {
  const group = new T.Group(),
    obstacles = [],
    bins = new Map()
  group.name = 'Harbor life · Meriken Park'
  const brush = new T.Group()
  const handle = new T.Mesh(new T.CylinderGeometry(0.013,0.013,1.38,7),new T.MeshLambertMaterial({color:0xa06a3b}))
  const bristles = new T.Mesh(new T.BoxGeometry(0.36,0.078,0.077),new T.MeshLambertMaterial({color:0x2b5558}))
  handle.position.y = 0.69
  brush.add(handle,bristles)
  const spill = new T.Mesh(new T.CircleGeometry(1,19),new T.MeshBasicMaterial({color:0xa26136}))
  spill.rotation.x=-Math.PI/2
  spill.position.set(46.42,1.232,27.388)
  group.add(brush,spill)
  const { sin, cos, PI, abs, max, min, atan2, hypot } = Math
  const { smoothstep, lerp, clamp } = T.MathUtils
  const P = PI * 2
  const mat = new T.MeshLambertMaterial()
  const fill = { value: 0 }
  function residentMat(base = {}, face = false) {
    const m = new T.MeshPhongMaterial({ specular: 0x252225, shininess: 18, ...base })
    m.customProgramCacheKey = () => (face ? 'residents-portrait' : 'residents-fabric')
    m.onBeforeCompile = (s) => {
      s.uniforms.residentFill = fill
      // The 3F rigs share the park batches. Preserve the portrait shader,
      // then compensate only indoor faces and clothes for the warm lobby lights.
      s.vertexShader =
        'varying float inLobby;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        inLobby=0.;
        #ifdef USE_INSTANCING
          inLobby=step(7.9,instanceMatrix[3].y)*step(instanceMatrix[3].z,-68.);
        #endif
      `,
        )
      s.fragmentShader =
        'varying float inLobby;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        #include <opaque_fragment>
        gl_FragColor.rgb*=mix(vec3(1.),vec3(1.04,.97,.89)+residentFill*vec3(2.38,2.57,1.08),inLobby);
      `,
        )
      if (face)
        s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '').replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec4 paint = texture2D(map, vMapUv);
        diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb,paint.a);
      `,
        )
      s.fragmentShader =
        'uniform float residentFill;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float wrap = clamp(dot(normal, normalize(vec3(.35,.52,1.))),0.,1.);
        outgoingLight+=diffuseColor.rgb*residentFill*(.38+.62*wrap)*vec3(1.,.85,.72);
        #include <opaque_fragment>
      `,
        )
    }
    return m
  }
  // The ear bowl turns outwards and slightly forward. Colour at the
  // inner folds gives a soft occlusion even on the lit side of the face.
  function pinna() {
    const pts = [],
      rgb = [],
      ix = [],
      n = 32
    const folds = [
      [0.001, 4, 0.72],
      [0.23, 3.6, 0.72],
      [0.48, 5.8, 0.85],
      [0.6, 6.7, 0.79],
      [0.66, 6.8, 0.61],
      [0.77, 8.3, 0.74],
      [0.88, 9, 1.02],
      [0.96, 7.6, 0.993],
      [1, 4.8, 0.85],
      [0.99, 1, 0.84],
      [0.91, -3, 0.74],
      [0.52, -7, 0.7],
      [0.004, -8, 0.7],
    ]
    for (const [j, [r, z, b]] of folds.entries()) {
      for (let i = 0; i < n; i++) {
        const a = (i * P) / n,
          s = sin(a),
          v = cos(a),
          w = 12.5 + 2.2 * s
        const lobe = T.MathUtils.smoothstep(-s, 0.55, 1)
        const curl = 0.5 + 0.5 * cos(a + 0.44)
        const inner = (1 - lobe) * (1 - T.MathUtils.smoothstep(r, 0.5, 0.84))
        const occlusion = lerp(b, 0.975, lobe * 0.87)
        const ridge = 2.3 * inner * sin(6 * v * r + 0.5 * s)
        pts.push((w * v * r - 2.8 * s * r) * 0.001, 0.026 * r * s, (z + ridge + 1.4 * lobe) * 0.001)
        rgb.push(occlusion * (1.06 - 0.081 * curl), occlusion * (1 - 0.23 * inner), occlusion * (1.027 - 0.2 * inner))
        if (j) {
          const k = j * n + i,
            h = j * n + ((i + 1) % n)
          ix.push(k - n, k, h, h, h - n, k - n)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    return g
  }
  const clothing = residentMat()
  const detailMats = {
    ear: residentMat({ vertexColors: true }),
    head: residentMat({ map: portrait(false), specular: 0x271c15 }, true),
    headF: residentMat({ map: portrait(true), specular: 0x271c15 }, true),
    hair: residentMat({ vertexColors: true, specular: 0x201d18 }),
    lens: residentMat({ transparent: true, opacity: 0.21, depthWrite: false, specular: 0xb5e3fd, shininess: 48 }),
  }
  const warm = new T.MeshLambertMaterial({ emissive: 0xff7d31 })
  const colors = new Map()
  const color = (v) => {
    if (!colors.has(v)) colors.set(v, new T.Color(v))
    return colors.get(v)
  }
  const shade = (c) => color(c).clone().multiplyScalar(0.68)
  const white = 0xf9f8ed,
    navy = 0x223047,
    black = 0x212027,
    denim = 0x3c5b7a,
    sand = 0xdac8a7
  const coral = 0xe46247,
    teal = 0x27767b,
    yellow = 0xfbb137,
    mint = 0x9bd0c7,
    red = 0xc52e30
  const wood = 0xba7044,
    gold = 0xeab87d,
    oak = 0x76422d,
    dark = 0x432e29,
    silver = 0xb5c4cc

  // Ring profiles are in metres or in unit coordinates. +Z is the front.
  function lathe(rows, steps = 10) {
    const positions = [],
      indices = []
    for (const [i, [y, rx, rz, dz = 0]] of rows.entries())
      for (let j = 0; j < steps; j++) {
        const a = (P * j) / steps
        positions.push(sin(a) * rx, y, cos(a) * rz + dz)
        if (i === 0) continue
        const a0 = (i - 1) * steps + j,
          b0 = (i - 1) * steps + ((j + 1) % steps)
        indices.push(a0, b0, a0 + steps, b0, b0 + steps, a0 + steps)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  const shape = {
    cube: new T.BoxGeometry(1, 1, 1),
    pouch: new RoundedBoxGeometry(1, 1, 1, 2, 0.224),
    shell: new RoundedBoxGeometry(1, 1, 1, 1, 0.116),
    lens: new T.CircleGeometry(0.5, 26),
    rim: new T.TorusGeometry(0.466, 0.032, 5, 28),
    tuft: lathe(
      [
        [-0.5, 0.005, 0.005, 0.128],
        [-0.345, 0.226, 0.217, 0.065],
        [-0.094, 0.445, 0.436, 0.022],
        [0.125, 0.504, 0.494, -0.011],
        [0.384, 0.35, 0.324, -0.112],
        [0.5, 0.03, 0.035, -0.19],
      ],
      10,
    ),
    ear: pinna(),
    secondary: new T.SphereGeometry(0.5, 8, 5),
    stitch: new T.BoxGeometry(),
    lace: new T.CylinderGeometry(0.5, 0.5, 1, 6),
    calf: lathe(
      [
        [-0.5, 0.34, 0.35],
        [-0.43, 0.394, 0.412],
        [-0.26, 0.39, 0.395],
        [-0.03, 0.48, 0.46],
        [0.095, 0.53, 0.497],
        [0.33, 0.5, 0.48],
        [0.41, 0.459, 0.451],
        [0.5, 0.157, 0.184],
      ],
      10,
    ),
    sole: lathe(
      [
        [-0.5, 0, 0],
        [-0.493, 0.426, 0.452],
        [-0.25, 0.484, 0.495],
        [0.376, 0.478, 0.5],
        [0.455, 0.436, 0.48],
        [0.5, 0, 0],
      ],
      12,
    ),
    hair: sculptHead(true),
    oval: new T.SphereGeometry(0.5, 8, 5),
    dot: new T.SphereGeometry(0.5, 6, 4),
    rod: new T.CylinderGeometry(0.5, 0.5, 1, 9),
    disk: new T.CylinderGeometry(0.5, 0.5, 1, 16),
    cone: new T.CylinderGeometry(0.13, 0.5, 1, 8),
    lantern: lathe(
      Array.from({ length: 23 }, (_, j) => {
        const y = j / 22 - 0.5,
          w = 0.49 * Math.sqrt(1 - 3.33 * y * y) + (j % 2 ? 0.012 : 0)
        return [y, w, w]
      }),
      22,
    ),
    limb: lathe(
      [
        [-0.5, 0.23, 0.23],
        [-0.44, 0.4, 0.4],
        [0.2, 0.515, 0.515],
        [0.406, 0.49, 0.49],
        [0.5, 0.05, 0.05],
      ],
      11,
    ),
    sleeve: lathe(
      [
        [-0.5, 0.12, 0.12],
        [-0.5, 0.49, 0.49],
        [-0.45, 0.51, 0.51],
        [0.22, 0.49, 0.49],
        [0.405, 0.39, 0.39],
        [0.47, 0.239, 0.231],
        [0.501, 0, 0],
      ],
      13,
    ),
    top: lathe(
      [
        [0.007, 0, 0],
        [0.017, 0.171, 0.112],
        [0.065, 0.175, 0.112],
        [0.226, 0.151, 0.101],
        [0.359, 0.177, 0.122, 0.009],
        [0.46, 0.196, 0.097],
        [0.496, 0.156, 0.082],
        [0.519, 0.094, 0.067],
        [0.526, 0.072, 0.058],
        [0.529, 0, 0],
      ],
      20,
    ),
    skirt: lathe(
      [
        [-0.357, 0, 0],
        [-0.35, 0.256, 0.172],
        [-0.31, 0.249, 0.17],
        [0.04, 0.176, 0.115],
        [0.132, 0.159, 0.11],
        [0.133, 0, 0],
      ],
      13,
    ),
    head: sculptHead(),
    headF: sculptHead(),
    hips: lathe(
      [
        [-0.067, 0, 0],
        [-0.061, 0.091, 0.067],
        [-0.036, 0.145, 0.086],
        [-0.005, 0.158, 0.092],
        [0.018, 0.159, 0.093],
        [0.035, 0.143, 0.078],
        [0.048, 0, 0],
      ],
      15,
    ),
    broadFace: sculptHead(false, true),
    broadHair: sculptHead(true, true),
    broadSole: new T.CylinderGeometry(0.5, 0.5, 1, 8),
    broadLimb: lathe(
      [
        [-0.5, 0.24, 0.24],
        [-0.39, 0.4, 0.39],
        [0.18, 0.505, 0.5],
        [0.394, 0.486, 0.481],
        [0.5, 0.17, 0.17],
      ],
      7,
    ),
    broadSleeve: lathe(
      [
        [-0.5, 0, 0],
        [-0.499, 0.5, 0.5],
        [0.2, 0.49, 0.49],
        [0.405, 0.39, 0.39],
        [0.5, 0.118, 0.11],
      ],
      8,
    ),
    foot: lathe(
      [
        [-0.5, 0.46, 0.465, 0.012],
        [-0.3, 0.495, 0.51, 0.016],
        [0.03, 0.478, 0.487, 0.003],
        [0.23, 0.44, 0.335, -0.087],
        [0.47, 0.387, 0.238, -0.179],
        [0.5, 0, 0, -0.23],
      ],
      14,
    ),
  }
  const rigScene = new T.Group()
  const fine = new Set(['ear', 'secondary', 'stitch', 'lace', 'lens', 'rim', 'tuft'])
  const simplified = {
    shell: 'cube',
    pouch: 'cube',
    hair: 'broadHair',
    head: 'broadFace',
    headF: 'broadFace',
    sole: 'broadSole',
    calf: 'broadLimb',
    limb: 'broadLimb',
    sleeve: 'broadSleeve',
    disk: 'broadSole',
  }
  detailMats.broadHair = detailMats.hair
  detailMats.broadFace = detailMats.head
  for (const style of ['hat', ...Array.from({ length: 50 }, (_, i) => i)]) {
    const key = 'hair-' + style
    // Share the hat cut until a close-up actually needs this visitor's hair.
    shape[key] = handheld && style !== 'hat' ? shape['hair-hat'] : haircut(style)
    detailMats[key] = detailMats.hair
    simplified[key] = 'broadHair'
  }
  let owner = null
  function node(parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const obj = new T.Object3D()
    obj.position.set(x, y, z)
    obj.rotation.set(rx, ry, rz)
    parent.add(obj)
    return obj
  }
  function part(parent, k, c, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
    const o = node(parent, x, y, z, rx, ry, rz)
    o.scale.set(w, h, d)
    if (!bins.has(k)) bins.set(k, [])
    bins.get(k).push([o, c, owner])
    return o
  }
  const box = (p, ...v) => part(p, 'cube', ...v)
  const ball = (p, ...v) => part(p, 'oval', ...v)
  const dot = (p, ...v) => part(p, 'dot', ...v)
  const cyl = (p, ...v) => part(p, 'rod', ...v)
  const disc = (p, ...v) => part(p, 'disk', ...v)
  const staticRoot = new T.Group()
  const batches = []
  function commit(dynamic) {
    if (!dynamic) staticRoot.updateMatrixWorld()
    const sets = []
    const coarse = new Map()
    for (const [key, entries] of bins) {
      const proxy = dynamic ? simplified[key] : null
      sets.push([key, entries, dynamic && (proxy || fine.has(key)) ? 1 : 0])
      if (proxy) {
        if (!coarse.has(proxy)) coarse.set(proxy, [])
        coarse.get(proxy).push(...entries)
      }
    }
    for (const [key, entries] of coarse) sets.push([key, entries, -1])
    for (const [key, arr, level] of sets) {
      const isLight = key === 'lantern'
      const mesh = new T.InstancedMesh(
        shape[key],
        dynamic ? detailMats[key] || clothing : isLight ? warm : mat,
        arr.length,
      )
      mesh.castShadow = !fine.has(key)
      mesh.receiveShadow = true
      mesh.name = (dynamic ? 'People · ' : 'Market · ') + key
      if (dynamic) {
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.frustumCulled = false
        if (handheld && level === 1 && key.startsWith('hair-') && key !== 'hair-hat')
          mesh.userData.pendingCut = Number(key.slice(5))
        batches.push([mesh, arr, level, new Int32Array(arr.length).fill(-1)])
      }
      for (let i = 0; i < arr.length; i++) {
        const [o, c] = arr[i]
        mesh.setColorAt(i, typeof c === 'number' ? color(c) : c)
        mesh.setMatrixAt(i, o.matrixWorld)
        if (dynamic && mesh.material.map?.userData.faces) setIdentity(mesh, i, arr[i][2].userData.actor)
      }
      if (!dynamic) mesh.computeBoundingSphere()
      group.add(mesh)
    }
    bins.clear()
  }

  const boards = daylight({ node, part, box, ball, dot, cyl, disc, staticRoot, group, obstacles })
  addStools({ staticRoot, node, cyl, box, disc })
  commit(false)
  const tailor = makeTailor({ shape, detailMats, simplified, fine, mat: clothing, group, part })

  const wardrobe = makeWardrobe({ shape, detailMats, simplified, fine, part, tailor, group })
  const dogs = makeDogs({ node, part, shape, detailMats, simplified, fine, group })
  const props = makeProps(group, shape),
    picnic = makePicnic(group, life.seed)
  const align = new T.Quaternion(),
    down = new T.Vector3(0, -1, 0),
    to = new T.Vector3(),
    joint = new T.Vector3()
  const grip = [-1, 1].map((side) =>
    new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(new T.Vector3(0, side, 0), new T.Vector3(0, 0, -1), new T.Vector3(-side, 0, 0)),
    ),
  )
  // Solve shoulder and elbow with an outward elbow pole. Targets are in torso space.
  function reach(l, x, y, z, pitch = 0, poleX = 0.38, poleY = -1, poleZ = -0.27) {
    const { side, shoulder, elbow, wrist } = l
    to.set(x, y, z).sub(shoulder.position)
    const len = clamp(to.length(), 0.064, 0.5678)
    to.normalize()
    const bend = (len * len + 0.304 ** 2 - 0.264 ** 2) / (2 * len)
    joint.set(poleX * side, poleY, poleZ)
    joint
      .addScaledVector(to, -joint.dot(to))
      .setLength(Math.sqrt(max(0, 0.304 ** 2 - bend * bend)))
      .addScaledVector(to, bend)
    shoulder.quaternion.setFromUnitVectors(down, joint.normalize())
    to.multiplyScalar(len).addScaledVector(joint, -0.304).normalize()
    align.copy(shoulder.quaternion).invert()
    elbow.quaternion.setFromUnitVectors(down, to.applyQuaternion(align))
    wrist.rotation.set(pitch, 0, 0)
    wrist.quaternion.multiply(grip[side > 0 ? 1 : 0])
    wrist.quaternion.premultiply(align.copy(shoulder.quaternion).multiply(elbow.quaternion).invert())
  }
  // Deck and two separate entrance steps in cafe.js. Smooth the pelvis
  // across each riser but sample both shoes individually at tread height.
  function cafeFloor(x, z, blend = 0) {
    const top = 40 < x && x < 56 && 19 <= z && z < 31
    const front = x > 45.365 && x < 47.635 && z > 18 && z < 19.85
    const side = z > 26.025 && z < 27.575 && x > 39 && x < 40.85
    if (!front && !side) return top ? 0.251 : groundY(x, z)
    const pos = front ? z - 19 : x - 40,
      lower = front ? -0.335 : -0.34
    if (!blend) return pos >= 0 ? 0.251 : pos >= lower ? 0.16 : groundY(x, z)
    return 0.16 * smoothstep(pos, lower - blend, lower + blend) + 0.091 * smoothstep(pos, -blend, blend)
  }
  function cafeStep(a, limbs, hip) {
    const c = cos(a.yaw),
      s = sin(a.yaw),
      span = (a.kimono >= 0 ? 0.99 : 1.4) * (a.gait?.stride || 1) * a.height
    const level = (d, blend = 0.098) => cafeFloor(a.x + s * d, a.z + c * d, blend)
    // Predict heel-strike positions from the walking cycle. Lift before
    // the nosing on ascent, and transfer weight early when stepping down.
    hip.position.y = min(hip.position.y, 0.902 + (level(0.324, 0.296) - a.floor) / a.height)
    for (const { plant, side } of limbs) {
      const f = (a.step / P + (side < 0 ? 0.5 : 0)) % 1
      const from = (0.269 - f) * span + (s + c > 0 ? 0.122 : -0.064) * a.height
      const low = level(from),
        high = level(from + span)
      const tread = lerp(low, high, high > low ? smoothstep(f, 0.46, 0.719) : smoothstep(f, 0.63, 0.977))
      plant.y += (tread - a.floor) / a.height
      hip.position.y = min(hip.position.y, plant.y + Math.sqrt(max(0, 0.824 ** 2 - plant.x ** 2 - plant.z ** 2)))
    }
  }
  function person(a) {
    const { female, skin, shirt, pants, shoe, child, id } = a,
      robe = a.kimono >= 0
    const root = node(rigScene)
    owner = root
    root.userData.actor = a
    root.scale.setScalar(a.height)
    const hip = node(root, 0, 0.908, 0),
      body = node(hip),
      head = node(body, 0, 0.656, 0.016)
    a.speechHead = head
    a.baseSkin = skin
    a.leash = new T.Vector3()
    head.scale.setScalar(child ? 1.219 : female ? 0.971 : 1.018)
    head.scale.x *= 0.985 + 0.035 * cos(3.9 * id)
    head.scale.y *= 1 + 0.018 * sin(6.78 * id)
    part(head, female ? 'headF' : 'head', skin, 0, 0, 0)
    part(head, 'hair-' + (a.hat >= 0 || a.kind === 'driver' ? 'hat' : a.hair), a.hairColor, 0, 0, 0)
    for (const side of [-1, 1])
      part(head, 'ear', skin, 0.0845 * side, -0.017, 0.009, 1, 1, 1, -0.11, 0.972 * side, -0.19 * side)
    if (!robe) part(hip, 'denimYoke', pants, 0, 0, 0, female ? 0.966 : 1.018, 1, 1)
    const limbs = [],
      long = robe || a.coat >= 0
    for (const side of [-1, 1]) {
      const thigh = node(hip, side * (female ? 0.077 : 0.083)),
        knee = node(thigh, 0, -0.415),
        ankle = node(knee, 0, -0.412)
      const width = female ? 0.938 : 1.014,
        denim = robe ? shirt : pants
      part(thigh, 'foreThigh', denim, 0, 0, 0, width, 1, width)
      part(knee, 'denimShin', denim, 0, 0, 0, width, 1, width)
      const shoulder = node(body, side * (female ? 0.155 : 0.177), 0.436, 0.001),
        elbow = node(shoulder, 0, -0.304),
        wrist = node(elbow, 0, -0.264)
      const armW = female ? 0.952 : 1.11
      let flex
      wardrobe.sleeve(a, shoulder, elbow, side, armW, width)
      if (!long) {
        if (id === 0) flex = tailor.flexArm(id, shoulder, skin, armW, side)
        else {
          part(shoulder, 'upperArm', skin, 0, 0, 0, armW, 1, armW)
          part(elbow, 'lowerArm', skin, 0, 0, 0, armW, 1, armW)
        }
      }
      const hands = {}
      for (const style of ['relax', 'grip', 'wave', 'peace', 'point', 'heart', ...(side > 0 ? ['cup'] : [])])
        hands[style] = tailor.hand(wrist, skin, side, style, female)
      limbs.push({ side, thigh, knee, ankle, shoulder, elbow, wrist, hands, flex, plant: {} })
    }
    const held = node(body)
    const spoon = a.cover && {
      handle: box(root, silver, 0, 0, 0, 0.011, 0.007, 0.158),
      bowl: ball(root, silver, 0, 0, 0, 0.036, 0.01, 0.051),
      morsel: ball(root, 0xcb8855, 0, 0, 0, 0.029, 0.023, 0.03),
    }
    const commute = a.kind === 'staff' ? { kind: 'guest' } : null
    const dress = wardrobe.dress(a, { body, hip, head, held, limbs, skin, shirt, trousers: pants, shoe, female, child })
    jewellery({ node, part }, a, body, head, limbs[0].elbow)
    if (a.uniform) {
      const tie = female ? 0x923b43 : 0x356075
      part(body, 'shell', tie, 0, 0.336, 0.135, 0.033, 0.222, 0.014, 0.029)
      part(body, 'shell', tie, 0, 0.449, 0.112, 0.035, 0.041, 0.016, -0.147, 0, 0.78)
      part(body, 'shell', gold, 0.095, 0.347, 0.126, 0.072, 0.027, 0.01, -0.115, 0.31)
      part(body, 'shell', navy, 0.095, 0.347, 0.132, 0.048, 0.006, 0.006, -0.115, 0.31)
    }
    if (a.kind === 'driver') {
      // Uniform, peaked cap and a short tie use the same human rig.
      part(head, 'oval', navy, 0, 0.102, 0, 0.258, 0.131, 0.259)
      part(head, 'disk', navy, 0, 0.079, 0, 0.24, 0.046, 0.253)
      part(head, 'disk', gold, 0, 0.068, 0, 0.241, 0.009, 0.254)
      part(head, 'oval', black, 0, 0.057, 0.103, 0.218, 0.022, 0.165, 0.095)
      part(head, 'dot', gold, 0, 0.093, 0.124, 0.03, 0.026, 0.01)
      part(body, 'shell', navy, 0, 0.315, 0.135, 0.032, 0.249, 0.016, 0.035)
      part(body, 'shell', navy, 0, 0.448, 0.113, 0.037, 0.043, 0.018, -0.186, 0, 0.78)
      for (const d of [-1, 1]) {
        part(body, 'shell', navy, 0.137 * d, 0.472, 0, 0.066, 0.022, 0.106, 0, 0, -d * 0.21)
        part(body, 'shell', white, 0.043 * d, 0.459, 0.089, 0.065, 0.041, 0.018, -0.42, 0, 0.48 * d)
      }
      part(body, 'shell', 0x314361, 0.094, 0.356, 0.112, 0.074, 0.033, 0.01, -0.122, 0.24)
      part(body, 'shell', gold, 0.094, 0.356, 0.119, 0.052, 0.011, 0.004, -0.122, 0.24)
    }
    const belts = []
    if (!robe && a.kind !== 'staff') {
      for (const side of a.kind === 'driver' ? [-1] : [-1, 1]) {
        // The strap is attached to the torso and follows the passenger.
        const d = a.coat >= 0 ? 0.022 : 0
        const path = [
          [side * 0.123, 0.464, 0.076 + d],
          [side * 0.079, 0.408, 0.115 + d],
          [0, 0.295, 0.143 + d],
          [-side * 0.076, 0.183, 0.125 + d],
          [-side * 0.129, 0.078, 0.098 + d],
        ]
        for (let i = 1; i < path.length; i++) {
          const [x, y, z] = path[i - 1],
            [X, Y, Z] = path[i]
          const distance = hypot(X - x, Y - y, Z - z)
          const o = box(body, 0x2a313f, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, 0.041, distance + 0.006, 0.008)
          o.quaternion.setFromUnitVectors(down, new T.Vector3(X - x, Y - y, Z - z).normalize())
          o.visible = false
          belts.push([side, o])
        }
      }
    }
    root.userData.animate = (t) => {
      const bike = a.bike,
        ride = a.cabin,
        role = ride ? 'passenger' : bike ? 'cycle' : a.pose,
        walking = bike || ride ? 0 : a.walk,
        beat = cos(a.step),
        swing = beat * walking
      const duel = a.conversation?.duel && a.conversation.end > t && a.slot?.bench
      const hand = bike || ride || (a.hand === 'cards' && a.holdemFolded) || (duel && !a.pet) ? '' : a.hand,
        w = t * 1.68 + a.phase,
        seated = ride ? ride.seat : bike ? 0 : smoothstep(a.seat, 0, 1),
        size = a.height * (ride?.scale ?? 1)
      for (const [side, o] of belts)
        o.visible = !!ride && ride.mode !== 'bus' && ride.side === side && (ride.driver || ride.age > 1.89)
      const ground =
          !ride && !bike && (role === 'cards' || role === 'mat' || a.rise?.kind === 'cards' || a.rise?.kind === 'mat'),
        runner = role === 'jog' || a.hurrying || !!a.gust,
        posing = role === 'pose' && !a.waitingForFriend,
        apron = role === 'clerk'
      const run = runner && !bike ? walking : 0
      const camera = (role === 'photo' && !a.waitingForFriend) || hand === 'fireCam' || hand === 'friend'
      const review = role === 'review',
        preview = hand === 'preview'
      const companion = review && life.actors.find((b) => b !== a && b.visible && b.slot?.kind === 'review')
      const phone = hand === 'phone',
        typing = hand === 'laptop',
        read = hand === 'book' || hand === 'news',
        drink = hand === 'coffee' || hand === 'water' || hand === 'snack'
      const lean = role === 'rail' && !hand,
        watch = life.show && a.kind === 'festival' && a.state === 'event' && !a.outing
      const addressing = hand === 'friend' || hand === 'wave'
      const target = watch && focus ? focus(a) : null
      const elevation = target?.pitch ?? 0.21
      const gaze = (addressing ? a.turnTo : watch ? (target?.yaw ?? a.slot?.look) : null) ?? a.yaw
      const turn = Math.atan2(sin(gaze - a.yaw), cos(gaze - a.yaw))
      const twist = clamp(turn, -1.28, 1.28) * (addressing ? 1 : hand === 'fireCam' ? 0.88 : 0.4)
      const cycle = (t - a.handStart) % 7,
        up = smoothstep(cycle, 0.55, 1.68) * (1 - smoothstep(cycle, 4.27, 5.71))
      const lift = camera
        ? role === 'photo'
          ? 0.26 + 0.74 * shutter(a.photoAge ?? t - a.handStart)
          : up
        : drink
          ? smoothstep(cycle, 1.12, 2.17) * (1 - smoothstep(cycle, 3.14, 4.04))
          : 0
      const breath = sin(0.56 * w)
      const standing = posing ? 0.901 + 0.0008 * breath : 0.902
      hip.position.set(
        posing ? 0.039 + 0.003 * breath : 0,
        lerp(
          lerp(
            standing,
            runner ? 0.85 - 0.018 * cos(2 * a.step - 1.86) : 0.893 - (robe ? 0.034 : 0.071) * beat * beat,
            walking,
          ),
          ground ? 0.164 : 0.458 / size + 0.083,
          seated,
        ),
        0,
      )
      if (bike) hip.position.set(0, bikeFit.saddleY + 0.072, bikeFit.hipZ)
      hip.rotation.y = -swing * 0.074 + (posing ? -0.039 + 0.017 * breath : 0)
      body.rotation.order = 'XYZ'
      body.rotation.y =
        swing * 0.177 + 0.027 * sin(0.63 * w) + (posing ? 0.104 : hand === 'talk' ? a.slot.side * 0.27 : twist)
      body.rotation.x = bike
        ? 0.26
        : lean
          ? 0.307
          : hand === 'unpack'
            ? 0.39 + 0.132 * sin(w)
            : 0.008 * sin(w) + 0.043 * walking + 0.042 * seated + run * (0.106 + 0.013 * cos(2 * a.step - 1.16))
      body.rotation.z = 0.028 * swing + (posing ? 0.045 + 0.008 * sin(0.54 * w) : 0.014 * sin(0.7 * w))
      head.rotation.x =
        -body.rotation.x +
        0.022 * sin(0.55 * w) +
        (posing
          ? 0.022
          : apron
            ? 0.14
            : hand === 'unpack'
              ? 0.73
              : phone || read
                ? 0.357
                : camera
                  ? (1 - lift) * 0.194 - (hand === 'fireCam' ? elevation : 0)
                  : hand === 'cards'
                    ? 0.327
                    : watch
                      ? -elevation
                      : drink
                        ? -0.109 * lift
                        : 0.012)
      head.rotation.y =
        -swing * 0.065 +
        sin(0.526 * w) * (watch ? 0.038 : camera ? 0.021 : posing ? 0.056 : walking ? 0.117 : 0.174) +
        (posing ? -0.125 : hand === 'talk' ? a.slot.side * 0.623 : clamp(turn - twist, -0.61, 0.61))
      head.rotation.z = posing ? 0.17 + 0.121 * cos(0.58 * w + 2.8) : 0.025 * sin(0.43 * w)
      const key = posing ? photoKey(a, t) : null
      const shot = key ? photoBody(key, hip, body, head) : null
      const rest =
        seated > 0 && a.kind !== 'staff' && !bike && !ride ? seatedBody(a, t, body, head, hip, seated, ground) : null
      if (typing || (read && a.slot?.inside)) {
        body.rotation.x = (typing ? 0.166 : 0.052) + 0.013 * breath
        body.rotation.z *= 0.24
        head.rotation.x =
          (typing ? 0.49 + 0.22 * smoothstep(sin(t * 1.27 + a.phase), 0.5, 0.84) : 0.51) - body.rotation.x
        head.rotation.y = 0.058 * sin(1.68 * w)
      }
      // Turn from the view toward a visitor without rotating the pelvis,
      // walking direction, feet, or the dog standing beside its owner.
      if (a.glance > 0.01 && !bike && !ride && !posing && !addressing && !camera && !a.setup && !a.order) {
        const answering = a.conversation?.end > t
        const amount = a.glance * (answering ? 1 : watch ? 0 : 0.87)
        const angle = clamp(a.lookAngle, -1.41, 1.41)
        const nod = answering ? 0.087 * sin(PI * clamp((t - a.conversation.start) / 0.54, 0, 1)) : 0
        const torso = angle * (lean || phone || read || typing ? 0.16 : 0.34)
        body.rotation.y = lerp(body.rotation.y, torso, amount)
        head.rotation.y = lerp(head.rotation.y, clamp(angle - torso, -0.93, 0.93) + 0.023 * sin(w), amount)
        head.rotation.x = lerp(head.rotation.x, nod - body.rotation.x - clamp(a.lookUp, -0.24, 0.42), amount)
      }
      const camp = !ride && !bike && a.campWork
      if (camp?.lower) {
        const { hand, lower, stage } = camp
        const dx = hand.x - a.x,
          dz = hand.z - a.z
        const gaze = atan2(dx * cos(a.yaw) - dz * sin(a.yaw), dx * sin(a.yaw) + dz * cos(a.yaw))
        const weight = lower * (1 - smoothstep(stage, 0.962, 1))
        // Match the shoulder-space IK below. Shorter hosts lean farther
        // over the mat, taking the knees' elevation into account.
        const lean = clamp(0.28 + 1.03 * ((hypot(dx, dz) - hand.y + a.floor) / size), 0.139, 1.21)
        body.rotation.set(
          lerp(body.rotation.x, lean, weight),
          lerp(body.rotation.y, clamp(gaze * 0.68, -0.883, 0.883), weight),
          body.rotation.z * (1 - weight),
          'YXZ',
        )
        head.rotation.x = lerp(head.rotation.x, 0.94 - lean * 0.81, weight)
        head.rotation.y = lerp(head.rotation.y, clamp(gaze * 0.27, -0.434, 0.434), weight)
      }
      const gait = a.gait || defaultGait
      if (walking && !bike) {
        const sway = sin(a.step) * walking
        hip.rotation.y *= robe ? 0.58 : gait.stride
        body.rotation.y *= robe ? 0.48 : gait.swing
        body.rotation.x += walking * (gait.lean + (robe ? -0.029 : 0))
        body.rotation.z += sway * (robe ? 0.011 : 0.025) * gait.bob
        head.rotation.x -= walking * gait.lean * 0.76
        head.rotation.z -= sway * 0.014
        if (run) {
          body.rotation.y = lerp(body.rotation.y, 0.21 * cos(a.step + 0.33), run)
          head.rotation.y = lerp(head.rotation.y, -body.rotation.y - hip.rotation.y + 0.027 * sin(0.72 * w), run)
          head.rotation.x += 0.026 * run
          head.rotation.z -= 0.47 * body.rotation.z * run
        }
      }
      if (role === 'photo' && camera) {
        const dip = 0.065 * (1 - lift)
        hip.position.y -= dip
        body.rotation.x += dip * 1.62
        head.rotation.x += dip * 0.63
        body.rotation.y *= 0.37
      }
      held.position.set(0, 0.267, 0.361)
      held.rotation.set(0, 0, 0, 'XYZ')
      if (review) {
        // The photographer lowers the camera, then offers the screen.
        // The sitter leans in a little later, keeping both hands free.
        const side = a.slot?.side || 1,
          age = t - a.handStart
        const u = smoothstep(age, preview ? 0 : 0.16, preview ? 0.82 : 1.06)
        const share = preview ? (companion?.pose === 'review' ? smoothstep(t - companion.handStart, 0, 0.84) : 0) : u
        const dip = preview
          ? 0.452
          : clamp(atan2(1.53 * size - 1.25 * (companion?.height || size), 0.434) * 0.86, 0.135, 0.615)
        body.rotation.x += (preview ? 0.043 : 0.122) * u
        body.rotation.y += side * (preview ? 0.072 : 0.082) * share
        body.rotation.z -= side * (preview ? 0.023 : 0.081) * share
        head.rotation.x = lerp(head.rotation.x, dip + 0.021 * sin(w) - body.rotation.x, u)
        head.rotation.y = lerp(head.rotation.y, side * (preview ? 0.211 : 0.069) * share + 0.025 * sin(w * 0.78), u)
        head.rotation.z += side * (preview ? 0.041 : 0.088) * share
        if (preview) {
          const last = 0.26 + 0.74 * shutter(a.photoAge || 0)
          held.position.set(
            0.111 * side * share,
            lerp(0.291 + 0.342 * last, 0.368 + 0.01 * sin(w), u),
            lerp(0.389 - 0.175 * last, 0.339 + 0.062 * share, u),
          )
          held.rotation.set(
            lerp(0.088 * (1 - last), 0.48 + 0.056 * share + 0.021 * breath, u),
            -0.557 * side * share,
            0.025 * side * share,
            'YXZ',
          )
        }
      } else if (camera) {
        held.position.set(0, 0.291 + 0.342 * lift, 0.389 - 0.175 * lift)
        held.rotation.x = hand === 'fireCam' ? -0.317 : 0.088 * (1 - lift)
      } else if (phone) {
        held.position.set(0, 0.266 + 0.122 * up, 0.362)
        held.rotation.x = 0.34 - 0.122 * up
      } else if (read) {
        held.position.set(0, 0.286 + 0.016 * sin(w), 0.394)
        if (a.slot?.inside) held.position.y = 0.411 / size + 0.008 * sin(w)
        held.rotation.x = 0.475 + 0.042 * sin(w)
      } else if (hand === 'cards') {
        const deal = a.cardPlay || 0,
          check = a.cardRead || 0
        body.rotation.x += 0.165 * deal
        head.rotation.x += 0.164 * deal - 0.058 * check
        held.position.set(0.019 * sin(w), 0.264 + 0.064 * check - 0.018 * deal, 0.32 + 0.135 * deal)
        held.rotation.x = 0.55 - 0.14 * check + 0.57 * deal
      } else if (drink) {
        held.position.set(0.122 - 0.093 * lift, 0.256 + 0.285 * lift, 0.307 - 0.097 * lift)
        held.rotation.x = -lift * (hand === 'water' ? 1.09 : 0.56)
      } else if (hand === 'umbrella') {
        held.position.set(0.246, 0.247, 0.185)
        held.rotation.set(-0.082 + 0.012 * sin(w), 0, 0.143 + 0.014 * sin(w + a.phase))
      } else if (hand === 'fan') {
        held.position.set(0.205, 0.213, 0.347)
        held.rotation.x = 0.43 * sin(3.46 * t + a.phase)
      }
      if (rest && ground) lapProp(rest, held, hand)
      if (ride) {
        hip.position.set(0, 0, 0)
        hip.rotation.set(0, 0, 0)
        const watchWindow = ride.driver ? 0.028 : 0.32
        body.rotation.set(ride.duck * 0.82 - 0.056 * seated + 0.008 * breath, 0, 0.008 * sin(w * 0.57))
        head.rotation.set(
          0.026 + 0.23 * ride.duck + 0.015 * breath,
          watchWindow * seated * (ride.side * 0.69 + 0.51 * sin(0.44 * w)),
          0.012 * sin(0.37 * w),
        )
      }
      const atShop = !ride && !bike && (apron || a.order || hand === 'carry')
      if (atShop) shopPose(a, held, hip, body, head, t)
      const duty = !ride && a.serviceWork
      if (spoon) spoon.handle.visible = spoon.bowl.visible = spoon.morsel.visible = false
      if (duty) {
        const { kind, extend = 0, bite = 0 } = duty
        if (kind === 'eat') {
          body.rotation.x = 0.137 + 0.073 * (1 - bite)
          head.rotation.x = 0.165 - 0.104 * bite
        } else if (kind === 'wipe' || kind === 'collect' || kind === 'register') {
          body.rotation.x = (kind === 'register' ? 0.185 : 0.48) * extend
          head.rotation.x = 0.28 - 0.08 * extend
        } else if (kind === 'cart') {
          body.rotation.x = 0.077 + 0.22 * extend
          head.rotation.x = 0.174 * extend
        }
      }
      const moving = walking > 0 && !bike && !seated
      // Staff use short counter steps on duty and their own natural stride
      // while commuting, with distance-based phases from shifts.js.
      if (moving) {
        const street = commute && role === 'walk'
        if (street) {
          commute.step = a.step
          commute.walk = walking
        }
        plantFeet(street ? commute : a, limbs, hip, gait, runner, robe)
      }
      if (
        moving &&
        ((abs(a.x - 46.5) < 1.13 && abs(a.z - 18.83) < 0.91) || (abs(a.x - 39.83) < 0.91 && abs(a.z - 26.8) < 0.77))
      )
        cafeStep(a, limbs, hip)
      for (const l of limbs) {
        const { side, thigh, knee, ankle, shoulder, elbow, wrist, flex, hands } = l
        const toe = moving ? l.plant.pitch : 0
        const foot = rest && !ground ? seatedFoot(rest, l, size) : null
        const ankleY = moving ? l.plant.y : lerp(0.0826, foot ? foot.y : 0.0826, seated)
        const stanceX = shot ? shot.width : 0.106
        const pedal = bike && pedalPoint(side, bike.phase)
        const dx = pedal
          ? pedal.x - thigh.position.x
          : moving
            ? l.plant.x
            : lerp(side * stanceX, foot ? foot.x : side * 0.106, seated) - hip.position.x - thigh.position.x
        const stepping = ride?.walk || 0
        const stride = stepping ? side * sin(ride.step) * stepping : 0
        const clearance = stepping ? max(0, side * cos(ride.step)) * stepping : 0
        let drop = ride
          ? max(0.13, ride.drop / size - 0.0826 - 0.123 * clearance)
          : hip.position.y - (pedal ? pedal.y + bikeFit.padHalf + bikeFit.sole : ankleY)
        let legZ = ride
          ? lerp(
              0.024 + 0.208 * stride,
              (ride.driver ? 0.49 : ride.mode === 'bus' ? 0.406 : 0.431) + side * 0.013,
              seated,
            )
          : pedal
            ? pedal.z - bikeFit.shoeLead - hip.position.z
            : moving
              ? l.plant.z
              : lerp(shot ? -side * shot.step : side * 0.038, foot ? foot.z : 0.465 + side * 0.022, seated)
        if (ride?.feet) {
          const step = ride.feet[side === 1 ? 1 : 0]
          drop = lerp(drop, step.drop, ride.stairWeight)
          legZ = lerp(legZ, step.z, ride.stairWeight)
        }
        if (ride?.threshold) {
          // Bring one shoe over the sill before the other. Keep the
          // outside foot on the pavement until the weight is on the seat.
          const crossing = smoothstep(ride.age, side < 0 ? 0.585 : 0.78, side < 0 ? 1.04 : 1.28)
          drop = max(0.115, drop - (ride.threshold * crossing + 0.086 * sin(PI * crossing)) / size)
          legZ = lerp(0.036 + 0.21 * seated, legZ, crossing)
        }
        // Rotate the knee into the resting foot's plane before solving
        // the two-bone leg, then cancel that rotation at the shoe.
        const yaw = foot ? foot.yaw * seated : 0
        const planeX = dx * cos(yaw) - legZ * sin(yaw),
          planeZ = dx * sin(yaw) + legZ * cos(yaw)
        const roll = atan2(planeX, drop),
          vertical = hypot(drop, planeX)
        const len = clamp(hypot(planeZ, vertical), 0.14, 0.82699)
        let femur =
          -atan2(planeZ, vertical) - Math.acos(clamp((len * len + 0.415 * 0.415 - 0.412 * 0.412) / (0.83 * len), -1, 1))
        let shin = Math.acos(clamp((len * len - 0.415 * 0.415 - 0.412 * 0.412) / (2 * 0.415 * 0.412), -1, 1))
        if (ground) {
          femur = lerp(femur, -1.328, seated)
          shin = lerp(shin, 3.024, seated)
        }
        thigh.rotation.set(femur, ground ? side * 0.137 * seated : yaw, roll, 'YZX')
        // A floor pose can rotate this joint around all three axes.
        // Establish the hinge anew even after a pose or LOD was skipped.
        knee.rotation.set(shin, 0, 0)
        if (pedal) ankle.quaternion.copy(thigh.quaternion).multiply(knee.quaternion).invert()
        else
          ankle.rotation.set(
            -femur - shin + toe + (ground ? 2.155 * seated : 0),
            foot ? foot.turn - yaw : side * (walking ? 0.031 * gait.spread : posing ? 0.15 : 0.107),
            -roll,
            'XZY',
          )
        if (rest && ground) floorLeg(l, rest)
        let pose = 'relax'
        const s = side * swing
        let ax = 0.074 + sin(w + side) * 0.032 + (robe ? 0.164 : 0.388) * s * gait.swing
        let fx = -0.162 - walking * (robe ? 0.246 : 0.164) * gait.swing
        if (run) {
          // The elbow is behind the hip at ipsilateral heel strike. As it
          // swings forward the forearm folds in and the fist rises to chest level.
          const pump = side * cos(a.step + 0.32)
          ax = lerp(ax, 0.148 + (0.52 + 0.147 * gait.swing) * pump, run)
          fx = lerp(fx, -1.51 + 0.195 * pump + 0.048 * side * sin(a.step), run)
          if (run > 0.36) pose = 'grip'
        }
        if (seated) {
          ax = ground ? -0.304 - 0.008 * side : -0.25 - 0.027 * side
          fx = ground ? -0.955 - 0.012 * side + 0.019 * sin(w) : -0.86 - 0.052 * side + 0.032 * sin(w)
        }
        shoulder.rotation.set(ax, 0, side * (0.144 + walking * ((gait.spread - 1) * 0.133 + (robe ? 0.053 : 0))))
        elbow.rotation.set(fx, -side * run * 0.155, -side * (ground ? 0.27 : robe ? 0.124 : 0.053 + 0.105 * run))
        wrist.rotation.set(0.04, -side * (1.35 + 0.096 * cos(w * 0.617)), side * 0.035)
        const p = held.position
        const serving = atShop && shopArm(a, l, held, reach, t)
        if (a.desk) {
          reach(l, side * 0.069, 0.154 + 0.016 * sin(w + side), 0.284 + 0.026 * side, -0.054)
        } else if (duty && (duty.kind !== 'case' || side > 0)) {
          // Hands land on the same rigid tray or cart even when the torso
          // turns. Undo the animated spine and hips before solving each arm.
          const { kind, extend = 0, lower = 0, bite = 0, sweep = 0 } = duty
          let x = side * 0.121, y = lerp(1.06 * size, 0.791, lower), z = 0.29 + 0.126 * lower
          if (kind === 'eat') {
            x = side < 0 ? -0.195 : 0.106 - 0.056 * bite
            y = side < 0 ? 0.841 : lerp(0.861, 0.46 + 0.628 * size, bite)
            z = side < 0 ? 0.284 : 0.343 - 0.153 * bite
            if (side > 0) {
              pose = 'grip'
              const tip = spoon.bowl
              spoon.handle.visible = tip.visible = true
              spoon.handle.rotation.set(0.17 - bite * 0.38, -0.433, 0, 'YXZ')
              spoon.handle.position.set(x - 0.024, y + 0.011 * bite, z + 0.062).divideScalar(size)
              tip.quaternion.copy(spoon.handle.quaternion)
              tip.position.set(0, 0, 0.094).applyQuaternion(tip.quaternion).add(spoon.handle.position)
              spoon.morsel.position.copy(tip.position)
              spoon.morsel.position.y += 0.013
              spoon.morsel.visible = duty.scoop
            }
          } else if (kind === 'stack') {
            y = lerp(1.06 * size, 0.994, extend)
            z += 0.148 * extend
          } else if (kind === 'case') {
            x = 0.359
            y = 0.806
            z = -0.041
            pose = 'grip'
          } else if (kind === 'cart') {
            x = side * 0.188
            y = 0.983
            z = 0.245 + (side > 0 ? 0.22 * extend : 0)
            pose = 'grip'
          } else if (kind === 'wipe') {
            x = side > 0 ? 0.048 + sweep : -0.18
            z = side > 0 ? 0.315 + 0.223 * extend : 0.327
            y = side > 0 ? 1.008 - 0.189 * extend : 1.038
          } else if (kind === 'collect' || kind === 'register') {
            z += (side > 0 ? 0.354 : 0.055) * extend
            y += (kind === 'register' ? 0.045 : -0.082) * extend
          }
          to.set(x, y, z).divideScalar(size).sub(hip.position)
          to.applyQuaternion(align.copy(hip.quaternion).invert()).applyQuaternion(align.copy(body.quaternion).invert())
          reach(l, to.x, to.y, to.z)
        } else if (a.cleaner && side>0) {
          reach(l,0.236+0.045*sin(t*3.6),0.13,0.341)
          pose='grip'
        } else if (ride?.driver) {
          const { y, z, r, sx, sy, sz } = ride.wheel,
            angle = r > 0.19 ? 0.743 : 0.459
          to.set(
            (side * r * 0.977 * sx) / size,
            (y + 0.21 * r * cos(angle) * sy) / size + 0.033,
            (z + 0.21 * r * sin(angle) * sz) / size - 0.068,
          )
          to.applyQuaternion(align.copy(body.quaternion).invert())
          reach(l, to.x, to.y, to.z, 0, 0.32, -0.8, -0.62)
          pose = 'grip'
        } else if (ride) {
          const arms = smoothstep(seated, 0, 0.79)
          const handsOnBag = a.pack >= 0
          const x = handsOnBag ? 0.153 : 0.111 + 0.021 * side
          const y = handsOnBag ? 0.238 : 0.111 + side * 0.012
          reach(
            l,
            side * lerp(0.231, x, arms),
            lerp(-0.093, y, arms) - ride.duck * 0.035,
            lerp(0.075 - 0.107 * stride, handsOnBag ? 0.265 : 0.274, arms) - 0.068 * ride.duck,
            0,
            0.12,
            -1,
            -0.57,
          )
        } else if (camp && (camp.side === side || camp.lower > 0)) {
          // Convert the actual handle or moving parcel into shoulder space.
          // On the far side the free hand steadies the dish from underneath.
          const { hand, lower, across = 0 } = camp
          const dx = hand.x - a.x,
            dz = hand.z - a.z
          to.set(dx * cos(a.yaw) - dz * sin(a.yaw), hand.y - a.floor, dx * sin(a.yaw) + dz * cos(a.yaw))
            .divideScalar(size)
            .sub(hip.position)
            .applyQuaternion(align.copy(hip.quaternion).invert())
            .applyQuaternion(align.copy(body.quaternion).invert())
          const support = side !== camp.side
          const help = support ? smoothstep(across, 0.17, 0.73) : 1
          const pitch = lerp(1.419, 0.625 + 0.467 * across, lower)
          const gap = 0.036 + 0.052 * across
          reach(
            l,
            lerp(side * 0.236, to.x + side * gap, help),
            lerp(0.015, to.y + 0.078 * sin(pitch), help),
            lerp(0.266, to.z - 0.078 * cos(pitch), help),
            pitch,
            0.43,
            -1,
            -0.57,
          )
          pose = camp.grasp && !support ? 'grip' : 'relax'
        } else if (serving) pose = serving
        else if (bike) {
          // Grip closes around the transverse bar. Offset the wrist by
          // the handle's centre in handShape, then cancel the arm twist.
          const m = female ? 0.956 : 1.034,
            angle = 0.39
          const y = bikeFit.barY + m * (0.078 * sin(angle) + 0.035 * cos(angle))
          const z = bikeFit.barZ - m * (0.078 * cos(angle) - 0.035 * sin(angle))
          to.set(side * bikeFit.barX, y - hip.position.y, z - hip.position.z).applyQuaternion(
            align.copy(body.quaternion).invert(),
          )
          reach(l, to.x, to.y, to.z, 0, 0.37, -0.65, -1)
          wrist.rotation.set(angle - PI * 0.5, PI, 0, 'XYZ')
          wrist.quaternion.premultiply(
            align.copy(body.quaternion).multiply(shoulder.quaternion).multiply(elbow.quaternion).invert(),
          )
          pose = 'grip'
        } else if (preview) {
          // Hold the tilted camera at both edges. Rotate it inside the
          // grip so that each wrist can stay aligned with its forearm.
          const m = female ? 0.956 : 1.034,
            tilt = -0.31
          to.set(side * (cameraWidth(a.style) * 0.5 - 0.012), -0.005, 0.007)
            .applyQuaternion(held.quaternion)
            .add(p)
          reach(
            l,
            to.x + side * 0.035 * m,
            to.y + 0.078 * m * sin(tilt),
            to.z - 0.078 * m * cos(tilt),
            tilt,
            0.26,
            -1,
            -0.26,
          )
          pose = 'grip'
        } else if (duel && side === (a.pet ? -1 : Math.sign(a.lookAngle))) {
          pose = playSign(l, a.conversation, t, reach)
        } else if (typing) {
          typingArm(l, a, hip, body, reach, t)
        } else if (read) {
          // Grip each edge in page space. Thumbs stay on the printed side
          // when the book tilts, with the other fingers behind its cover.
          const paper = hand === 'news'
          to.set(side * (paper ? 0.229 : 0.17), -0.043, paper ? -0.029 : -0.014)
            .applyQuaternion(held.quaternion)
            .add(p)
          reach(l, to.x, to.y - 0.02, to.z - 0.074, -0.26)
          pose = 'grip'
        } else if (camera || phone || hand === 'cards') {
          const breadth = camera ? 0.126 : phone ? 0.067 : 0.059
          reach(l, side * breadth, p.y - 0.027, p.z - 0.062, camera ? -0.16 : 0.13)
          pose = 'grip'
        } else if (drink && side > 0) {
          reach(l, p.x + 0.053, p.y - 0.035, p.z - 0.068, -0.27 * lift)
          pose = 'cup'
        } else if ((hand === 'umbrella' && side > 0) || (hand === 'fan' && side > 0)) {
          reach(l, p.x + 0.038, p.y, p.z - 0.066)
          pose = 'grip'
        } else if (hand === 'dog' && side > 0) {
          reach(l, 0.256, 0.063, 0.203)
          pose = 'grip'
        } else if (key) {
          pose = photoArm(l, key, reach)
        } else if ((hand === 'wave' || (a.poseUntil>t && !a.shy && !hand)) && side > 0) {
          const g = 0.5 + 0.5 * sin(0.857 * t + 0.233 * a.phase)
          ax = -0.735 - 0.319 * g
          fx = -3.234 - 0.129 * g + 0.026 * sin(0.527 * w) - ax
          shoulder.rotation.set(ax, 0, 0.356 + 0.067 * sin(0.533 * w))
          elbow.rotation.set(fx, 0, -0.022 + 0.047 * g)
          wrist.rotation.set(
            0.079 + 0.148 * cos(w * 0.563),
            -0.174 + 0.172 * sin(w * 0.52),
            PI + 0.16 + 0.158 * sin(w * 1.032),
            'YXZ',
          )
          wrist.quaternion.premultiply(align.copy(shoulder.quaternion).multiply(elbow.quaternion).invert())
          pose = a.poseUntil>t ? 'peace' : 'wave'
        } else if (rest && hand !== 'unpack' && (hand !== 'talk' || side !== (a.slot?.side || 1))) {
          seatedArm(l, rest, body, reach)
        } else if (lean) {
          to.set(0.201 * side, 1.339 / size - 0.902, 0.492 / size).applyQuaternion(align.copy(body.quaternion).invert())
          reach(l, to.x, to.y, to.z, 0.433)
        } else if (hand === 'talk') {
          const q = 0.5 + 0.5 * sin(w + side)
          reach(l, side * 0.183, 0.113 + q * (hand === 'talk' ? 0.24 : 0.099), 0.256 + q * 0.148)
        }
        for (const k in hands) hands[k].visible = k === pose
        flex?.(elbow)
      }
      dress(t, seated, walking)
      if (a.cap) {
        const age = t - (a.gust?.start ?? t)
        const wind = smoothstep(age,0,1.15)*(1-smoothstep(age,1.35,2.63))
        a.cap.position.set(0.16*sin(age*5)*wind,0.51*sin(age*1.72)*wind,1.86*wind)
        a.cap.rotation.set(0.42*wind,age*4*wind,-0.6*wind)
      }
      root.updateMatrixWorld(true)
      if (a.cleaner) {
        const palm=to.set(0,-0.057,0).applyMatrix4(limbs[1].wrist.matrixWorld)
        brush.visible=true
        brush.position.set(0.25+0.37*sin(t*3.6),0.057,0.58+0.07*cos(t*7.2)).applyMatrix4(root.matrixWorld)
        brush.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),palm.sub(brush.position).normalize())
      }
      if (hand === 'dog') a.leash.set(0, -0.073, 0.014).applyMatrix4(limbs[1].wrist.matrixWorld)
      if (!ride && !duel) props.draw(a, root, held, head, t, companion)
    }
  }
  for (const a of life.actors) person(a)
  // Dedicated crew do not enter the pedestrian lottery or visitor counts.
  if (life.operator)
    for (let i = 0; i < 12; i++) {
      const female = i % 3 === 1,
        base = female ? 0 : 20
      const driver = {
        kind: 'driver',
        driver: i,
        id: 1000 + i,
        child: false,
        female,
        skin: [0xd49a72, 0xffdab9, 0xf4c7a4, 0xebba94, 0xfad0af, 0xd59a70][i % 6],
        eyes: base + (i % 6),
        brows: base + 2 * (i % 6),
        nose: base + 3 * (i % 6),
        mouth: base + (i % 6),
        face: base + 2 * (i % 6),
        hair: base + (i % 6),
        hat: -1,
        shirt: i % 2 ? 0xd5e5ec : 0xf1eee7,
        pants: navy,
        hairColor: i % 2 ? 0x372631 : 0x202134,
        shoe: black,
        top: 0,
        coat: -1,
        shoes: 3,
        pack: -1,
        bag: -1,
        glasses: i === 2 || i === 4 ? 1 : -1,
        earrings: -1,
        necklace: -1,
        watch: i % 2 ? 2 : -1,
        kimono: -1,
        style: 17 * i,
        phase: 1.74 * i,
        height: female ? 0.95 : 0.985,
        walk: 0,
        step: 0,
        yaw: 0,
        hand: '',
        seat: 0,
        visible: false,
      }
      life.registerDriver?.(driver)
      person(driver)
    }
  life.hotelPeople = life.snapshot ? makeHotelPeople(life) : []
  for (const a of life.hotelPeople) person(a)
  owner = null
  const contactImage = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < 1024; i++) {
    const x = ((i % 32) - 15.5) / 15.5,
      y = (Math.floor(i / 32) - 15.5) / 15.5
    contactImage.set([255, 255, 255, Math.round(255 * max(0, 1 - x * x - y * y) ** 2)], i * 4)
  }
  const contactMap = new T.DataTexture(contactImage, 32, 32)
  contactMap.magFilter = T.LinearFilter
  contactMap.needsUpdate = true
  const aoMat = new T.MeshBasicMaterial({
    map: contactMap,
    color: 0x342126,
    opacity: 0.35,
    transparent: true,
    depthWrite: false,
  })
  const feet = rigScene.children.map((r) => node(r, 0, 0.016, 0.044, -PI / 2))
  const ao = new T.InstancedMesh(new T.PlaneGeometry(0.86, 0.65), aoMat, feet.length)
  ao.frustumCulled = false
  ao.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(ao)
  commit(true)
  const eye = new T.Vector3(),
    clip = new T.Matrix4(),
    frustum = new T.Frustum()
  const visitBounds = new T.Sphere(new T.Vector3(), 1.58)
  function update(t, dt = 0.016, day = 1, camera, festival = false) {
    fill.value = 0.036 + (1 - day) * 0.285
    warm.emissiveIntensity = 0.137 + (1 - day) * 1.169
    boards.update(life, day)

    t = life.time
    brush.visible=false
    const stain=life.actors.find(a=>a.shop?.cafe)?.spill
    spill.visible=!!stain
    if (stain) {
      const amount=smoothstep(t-stain.start,0,0.5)*(1-smoothstep(t-(stain.wiping ?? t),0,2.2))
      spill.scale.set(0.112*amount,0.058*amount,1)
    }
    props.begin()
    picnic(life, t, day)
    if (camera) {
      group.worldToLocal(eye.copy(camera.position))
      camera.updateMatrixWorld()
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(group.matrixWorld)
      frustum.setFromProjectionMatrix(clip)
    }
    const range = camera ? clamp(7.7 / Math.tan((camera.fov * PI) / 360), 11, 34) : 1000
    const atHotel = !camera || (eye.z < -45 && eye.x > 6 && eye.x < 115 && eye.y < 62)
    if (life.hotelPeople.length) updateHotelPeople(life.hotelPeople, life.snapshot().hour, t, dt)
    for (const subject of rigScene.children) {
      const a = subject.userData.actor
      if (a.kind === 'driver') a.cabin = life.operator(a.driver)
      const ride = a.cabin
      if ((a.kind === 'hotel' && !atHotel && !ride) || (!a.visible && !a.bike && !ride)) {
        subject.userData.skip = true
        continue
      }
      const { x, z, yaw } = ride || a.bike || a
      subject.scale.setScalar(a.height * (ride?.scale ?? 1))
      a.floor =
        a.kind === 'driver' && a.driver >= 6 && !ride
          ? 1.25
          : a.kind === 'hotel'
            ? a.floor
            : ride
              ? ride.y
              : a.bike
                ? a.bike.y
                : a.pose === 'mat' || a.rise?.kind === 'mat'
                  ? 0.055 * (life.party[(a.rise || a.slot)?.mat]?.spread ?? 1)
                  : cafeFloor(x, z, a.walk ? 0.244 : 0)
      subject.position.set(x, a.floor, z)
      subject.rotation.set(ride?.pitch || a.bike?.pitch || 0, yaw, 0, 'YXZ')
      const perch = a.rise || a.slot
      const shift = perch && a.state === 'move' ? 1 - smoothstep(hypot(a.z - perch.z, a.x - perch.x), 0, 0.91) : 1
      if (perch?.bench && !a.bike) subject.position.z -= (1 - smoothstep(a.seat, 0, 1)) * 0.416 * shift
      if (perch?.chair && !a.bike) subject.position.z -= (1 - smoothstep(a.seat, 0, 1)) * 0.33 * shift
      const d2 = camera ? subject.position.distanceToSquared(eye) : 0
      visitBounds.center.copy(subject.position)
      visitBounds.center.y += ride ? 0.25 : 0.87
      const inShot = !camera || frustum.intersectsSphere(visitBounds)
      subject.userData.near = inShot && d2 < range * range * (subject.userData.near > 0 ? 1.1 : 1) ? 1 : -1
      subject.userData.skip =
        (!inShot && d2 > 625) ||
        (!ride && a.walk && camera && d2 - (eye.y - subject.position.y) ** 2 < 0.078 && eye.y < 2.5)
      if (!subject.userData.skip || a.hand === 'dog') subject.userData.animate(t)
    }
    props.finish()
    dogs(life.actors, t)
    for (const [mesh, entries, detail, indices] of batches) {
      let n = 0,
        changed = false
      for (let i = 0; i < entries.length; i++) {
        const [o, c, owner] = entries[i]
        if (!o.visible || owner.userData.skip || (detail && owner.userData.near !== detail)) continue
        const a = owner.userData.actor,
          identity = i + entries.length * (a.generation || 0)
        if (indices[n] !== identity) {
          indices[n] = identity
          changed = true
          if (mesh.material.map?.userData.faces) setIdentity(mesh, n, owner.userData.actor)
          const tint = c === a.baseSkin ? a.skin : c
          mesh.setColorAt(n, typeof tint === 'number' ? color(tint) : tint)
        }
        mesh.setMatrixAt(n++, o.matrixWorld)
      }
      mesh.count = n
      mesh.visible = n > 0
      if (n && mesh.userData.pendingCut !== undefined) {
        mesh.geometry = haircut(mesh.userData.pendingCut)
        delete mesh.userData.pendingCut
      }
      if (n) mesh.instanceMatrix.needsUpdate = true
      if (changed) mesh.instanceColor.needsUpdate = true
    }
    ao.count = 0
    for (const foot of feet)
      if (!foot.parent.userData.skip && !foot.parent.userData.actor.bike && !foot.parent.userData.actor.cabin)
        ao.setMatrixAt(ao.count++, foot.matrixWorld)
    ao.instanceMatrix.needsUpdate = true
  }

  return { group, update, obstacles }
}
