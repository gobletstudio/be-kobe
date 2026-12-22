import * as T from 'three'
import { nakaTerminal } from './naka-terminal.js'
import { makeSkywalkLifts } from './skywalk-lifts.js'
import { randomize, materialMap, planeUV } from './surfaces.js'
export function makeQuays() {
  const group = new T.Group(),
    rng = randomize(42593),
    obstacles = []
  const bins = new Map(),
    up = new T.Vector3(0, 1, 0),
    v = (x, y, z) => new T.Vector3(x, y, z)
  const block = new T.BoxGeometry(1, 1, 1),
    bar = new T.CylinderGeometry(0.5, 0.5, 1, 7),
    rock = new T.DodecahedronGeometry(0.5, 0)
  const base = new T.MeshLambertMaterial(),
    neon = new T.MeshBasicMaterial()
  function add(g, x, y, z, w, h, d, c, angle = 0, m = base) {
    const q = angle.isQuaternion ? angle : new T.Quaternion().setFromAxisAngle(up, angle)
    const key = g.uuid + m.uuid
    if (!bins.has(key)) bins.set(key, { g, m, items: [] })
    bins.get(key).items.push([new T.Matrix4().compose(v(x, y, z), q, v(w, h, d)), new T.Color(c)])
  }
  const box = (...a) => add(block, ...a)
  const paint = new T.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  const plane = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  const inlay = (x, z, w, d, c, height = 0.006) => add(plane, x, height + 0.0007, z, w, 1, d, c, 0, paint)
  function rod(p1, p2, w, c) {
    let mid = p1.clone().lerp(p2, 0.5),
      dir = p2.clone().sub(p1)
    add(bar, mid.x, mid.y, mid.z, w, dir.length(), w, c, new T.Quaternion().setFromUnitVectors(up, dir.normalize()))
  }
  const led = 0xffd294,
    alum = 0xccd0ce,
    asphalt = 0x535861
  box(125.25, -1.575, 76, 86.5, 3, 106.08, 0xb6b0aa)

  box(-7, -1.587, 199.55, 414, 3, 141, 0x81868b)
  box(-216, -1.7, 38, 116, 3.32, 187, 0x72787f)
  // The passenger basin is open water south of the terminal.
  box(200, -1.96, 132.5, 65, 3.89, 45, 0x838889)
  // Harbour edge riprap and striped safety guards
  for (let i = 0; i < 442; i++) {
    const x = -66.8 + rng() * 148.5,
      z = -2.9 - rng() * 1.55
    const c = new T.Color().setHSL(0.067 + rng() * 0.037, 0.083 + rng() * 0.124, 0.15 + rng() * 0.2)
    add(rock, x, -1.03 - rng() * 0.2, z, 0.58 + rng() * 0.88, 0.4 + rng() * 0.58, 0.88, c, rng() * 3.14)
  }
  for (let i = 0; i < 85; i++) {
    const z = -1 + i * 1.52
    add(rock, -67.08 - rng(), -1, z, 0.92, 0.89, 1.75, 0x776756, rng() * 0.94)
  }
  // Bound the eleven marked bays by their actual footprint.
  const parkingEnd = 31 + 11 * 2.78
  box(88.45, 0.004, (31 + parkingEnd) * 0.5, 5.44, 0.028, parkingEnd - 31 + 0.38, 0x8f8b88)
  inlay(86, (31 + parkingEnd) * 0.5, 0.1, parkingEnd - 31 + 0.1, alum, 0.018)
  for (let i = 0; i <= 11; i++) inlay(88.55, 31 + 2.78 * i, 5, 0.1, alum, 0.018)
  // Distinctive white steel frame canopy adjacent to the tower promenade
  for (let k = 0; k <= 6; k++) {
    const z = 63 + 6.69 * k
    if (k < 6) {
      box(104.6, 4.66, z + 3.32, 8.4, 0.135, 6.7, 0xf4f2ef)
      for (let j = 0; j < 6; j++) box(104.6, 4.77, z + 0.53 + 1.11 * j, 8.5, 0.057, 0.12, alum)
    }
    for (const dx of [-3.7, 3.7]) {
      add(bar, 104.6 + dx, 2.29, z, 0.177, 4.61, 0.177, alum)
      rod(v(104.6 + dx, 3.25, z), v(104.6 + dx * 0.57, 4.6, z), 0.15, alum)
      obstacles.push([104.1 + dx, 105 + dx, z - 0.44, z + 0.44])
    }
    box(104.6, 4.48, z, 8.31, 0.19, 0.2, alum)
    box(104.6, 4.362, z, 3, 0.061, 0.24, led, 0, neon)
  }
  // Pale slabs and darker transverse expansion joints
  const tile = materialMap(
    512,
    (ctx) => {
      ctx.fillStyle = '#787879'
      ctx.fillRect(0, 0, 512, 512)
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 4; col++) {
          const b = 148 + Math.floor(rng() * 28)
          ctx.fillStyle = 'rgb(' + (b + 8) + ',' + (b + 3) + ',' + (b - 4) + ')'
          ctx.fillRect(col * 128 + 1, row * 64 + 1, 126, 62)
        }
    },
    21,
  )
  const mat = new T.MeshLambertMaterial({ map: tile })
  function slab(x, z, w, d, y = 0.012) {
    const g = planeUV(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), 0.315)
    const o = new T.Mesh(g, mat)
    o.receiveShadow = true
    o.position.set(x, y, z)
    group.add(o)
  }
  slab(-63.35, 65, 6.62, 126)
  slab(125.25, 77, 86.5, 105, 0.006)
  slab(138.25, 23.732, 60.5, 1.536, 0.006)
  slab(16, 75, 130, 10)
  slab(25, 84, 114, 8)
  slab(34.5, 42, 8, 56)
  slab(-4, 58, 5.2, 24)
  // Coastal planting and brass pavement bands. The open axis from the
  // entrance to the red tower is left clear for the pedestrian sight line.
  const gold = 0xc5a674,
    bronze = 0x584d45,
    wall = 0xbab8ac,
    iron = 0x343e40
  const buds = new T.OctahedronGeometry(0.56, 0)
  const greens = [0x4c762b, 0x6e912e, 0x8da141, 0x719241, 0x38652a]
  const blossoms = [0xf6a199, 0xec614e, 0xfff5c1, 0xe9ce53, 0xc55573]
  const select = (a) => a[Math.floor(rng() * a.length)]
  const guard = (x, z, w, d, height = Infinity) =>
    obstacles.push([x - w / 2 - 0.29, x + w / 2 + 0.29, z - d / 2 - 0.29, z + d / 2 + 0.29, height])
  // Individual arching palm fronds. Tapered pinnae are attached along a
  // curved spine. Bending increases at the tips in an onshore breeze.
  const verts = [],
    leafColor = [],
    forces = [],
    faces = [],
    time = { value: 0 }
  function point(p, c, f, seed) {
    verts.push(p.x, p.y, p.z)
    leafColor.push(c.r, c.g, c.b)
    forces.push(f, seed)
    return verts.length / 3 - 1
  }
  function palm(x, z, h, y = 0) {
    const angle = rng() * 6.28,
      lean = v(0.27 * Math.sin(angle), 0, 0.27 * Math.cos(angle))
    const stem = (f) => v(x, y + 0.36 + h * f, z).addScaledVector(lean, Math.sin(f * 1.52))
    for (let k = 0; k < 7; k++) {
      const a = stem(k / 7),
        b = stem((k + 1) / 7)
      rod(a, b, 0.365 - k * 0.021, k % 2 ? 0x806650 : 0x796049)
      rod(a, a.clone().lerp(b, 0.08), 0.385 - k * 0.021, 0x544230)
    }
    const head = stem(1)
    add(rock, head.x, head.y - 0.19, head.z, 0.67, 0.94, 0.67, 0x675032)
    for (let j = 0; j < 15; j++) {
      let theta = angle + j * 2.399
      const branch = v(Math.sin(theta), 0, Math.cos(theta)),
        cross = v(-branch.z, 0, branch.x)
      const f = j / 14,
        length = (2.36 - f * 0.98) * (0.97 + rng() * 0.31)
      let tint = new T.Color(select(greens)).multiplyScalar(0.75 + f * 0.61)
      const at = (u) =>
        head
          .clone()
          .addScaledVector(branch, length * u)
          .addScaledVector(up, 2.9 * u - (4.45 - 3.42 * f) * u * u)
      const seed = theta + x
      for (let k = 0; k < 14; k++) {
        const a = k / 14,
          b = (k + 1) / 14
        const pa = at(a),
          pb = at(b),
          w = 0.062 * (1 - a * 0.86)
        const i = point(pa.clone().addScaledVector(cross, -w), tint, a, seed)
        point(pa.clone().addScaledVector(cross, w), tint, a, seed)
        point(pb.clone().addScaledVector(cross, w), tint, b, seed)
        point(pb.clone().addScaledVector(cross, -w), tint, b, seed)
        faces.push(i, i + 1, i + 2, i, i + 2, i + 3)
        if (k === 0) continue
        const width = (0.19 + 0.33 * Math.sin(a * Math.PI)) * (1 - a * 0.45)
        for (const s of [-1, 1]) {
          const blade = tint.clone().multiplyScalar(0.87 + rng() * 0.36)
          const tip = at(a + 0.11)
            .addScaledVector(cross, s * width)
            .addScaledVector(up, -0.15 - 0.23 * rng())
          const j = point(pa, blade, a, seed)
          point(pb, blade, b, seed)
          point(tip.clone().addScaledVector(branch, 0.067), blade, b * 1.32, seed)
          point(tip, blade, b * 1.32, seed)
          faces.push(j, j + 1, j + 2, j, j + 2, j + 3)
        }
      }
    }
  }
  function bed(x, z, w, d, trees = 1) {
    // Keep the planting bed solid underfoot, with separate clearance for
    // a shoulder camera passing above the flowers beside the bicycle rack.
    guard(x, z, w, d, 1.19)
    box(x, 0.191, z, w, 0.371, d, wall)
    box(x, 0.078, z, w + 0.024, 0.144, d + 0.024, 0x767773)
    box(x, 0.41, z, w + 0.074, 0.095, d + 0.074, 0xdfd6c1)
    box(x, 0.456, z, w - 0.223, 0.032, d - 0.223, 0x493c28)
    const horizontal = w > d,
      n = Math.ceil(Math.max(w, d) / 0.41)
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n - 0.5
      const bx = x + (horizontal ? (w - 0.54) * u : 0),
        bz = z + (horizontal ? 0 : (d - 0.54) * u)
      add(rock, bx, 0.636 + rng() * 0.107, bz, 0.84, 0.58 + rng() * 0.25, 0.938, select(greens), rng() * 2.4)
      for (let j = -1; j <= 1; j += 2) {
        const px = bx + (horizontal ? 0 : j * 0.536),
          pz = bz + (horizontal ? j * 0.536 : 0)
        add(buds, px, 0.548, pz, 0.52, 0.33, 0.514, 0x648535, rng() * 4)
        add(buds, px + rng() * 0.14, 0.685 + rng() * 0.09, pz, 0.187, 0.16, 0.205, select(blossoms), rng() * 2.8)
      }
    }
    for (let j = 0; j < trees; j++) {
      const u = (j + 0.5) / trees - 0.5
      const tx = x + (horizontal ? u * w : 0),
        tz = z + (horizontal ? 0 : u * d)
      guard(tx, tz, 0.49, 0.49)
      palm(tx, tz, 4.16 + 1.47 * rng())
    }
  }
  for (const z of [32.8, 44.2, 55.5]) {
    // Set the beds behind both walking lanes and the boarding queue.
    bed(107.32, z, 1.96, 8.45)
    // Set back the first corner on the park side of the crossing.
    bed(83.91, z === 32.8 ? 33.32 : z, 1.89, z === 32.8 ? 7.41 : 8.45)
  }
  for (const x of [122, 140.5, 155.8]) {
    bed(x, 30.31, 8.64, 2.1, x === 122 ? 0 : 1)
    bed(x === 122 ? 130.5 : x, 54.15, 8.5, 2.1, x === 122 ? 0 : 1)
  }
  bed(139.52, 42.28, 2.13, 11.08, 2)
  bed(154.81, 77.2, 2.12, 19.11, 3)
  bed(146.5, 103.45, 16.1, 2.12, 2)
  bed(118.91, 100.31, 10.3, 2.09, 1)
  // Define the back edge of the port plaza on the service road side.
  for (const x of [115.2, 132.1, 149]) bed(x, 116.41, 16.79, 2.25, 2)
  // Keep full-size palms in the open plaza only. Low troughs mark the
  // pedestrian ramp entrance without reaching the steelwork or the canopy.
  for (const x of [85.64, 88.48]) {
    const z = 18.71
    guard(x, z, 0.86, 2.4)
    box(x, 0.153, z, 0.86, 0.293, 2.4, wall)
    box(x, 0.314, z, 0.91, 0.061, 2.45, 0xeee2cf)
    box(x, 0.35, z, 0.74, 0.035, 2.23, 0x524432)
    for (let i = 0; i < 7; i++) {
      const p = z + 0.315 * (i - 3)
      add(rock, x, 0.51, p, 0.67, 0.36 + rng() * 0.21, 0.55, select(greens), rng() * 2.4)
      for (const s of [-1, 1]) add(buds, x + 0.19 * s, 0.684, p, 0.135, 0.123, 0.18, select(blossoms), rng() * 2.8)
    }
  }
  const fronds = new T.BufferGeometry()
  fronds.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  fronds.setAttribute('color', new T.Float32BufferAttribute(leafColor, 3))
  fronds.setAttribute('bend', new T.Float32BufferAttribute(forces, 2))
  fronds.setIndex(faces)
  fronds.computeVertexNormals()
  const frondMat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  function seaBreeze(shader) {
    shader.uniforms.frondTime = time
    shader.vertexShader =
      'uniform float frondTime; attribute vec2 bend;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   vec3 transformed=vec3(position);
   float t=frondTime*2.34-.41*position.x+.14*position.z;
   float w=bend.x*bend.x*(.156+.055*sin(t*.67));
   transformed.x+=w*(sin(t)+.28*cos(t*2.4+bend.y));
   transformed.y+=w*.74*sin(t+bend.y);
   transformed.z+=w*.55*cos(t*.91);
  `,
      )
  }
  frondMat.onBeforeCompile = seaBreeze
  const palmMesh = new T.Mesh(fronds, frondMat)
  palmMesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  palmMesh.customDepthMaterial.onBeforeCompile = seaBreeze
  palmMesh.castShadow = palmMesh.receiveShadow = true
  group.add(palmMesh)
  const benches = []
  // A continuous safety rail and a line of shaded timber seats.
  for (const x of [121.26, 141.62, 155.42]) {
    for (const z of [32.07, 52.33]) {
      if (z === 52.33 && x === 121.26) continue
      benches.push({ x, z, bench: true, quay: true, yaw: Math.PI })
      guard(x, z, 3.14, 0.68)
      for (const a of [-1.2, 0, 1.2]) box(x + a, 0.213, z, 0.14, 0.411, 0.58, iron)
      for (let k = 0; k < 5; k++) box(x, 0.455, z - 0.253 + k * 0.126, 3.12, 0.088, 0.108, 0xb17441)
    }
  }
  const plazaLight = (x, z) => {
    guard(x, z, 0.35, 0.35)
    add(bar, x, 0.358, z, 0.265, 0.746, 0.265, bronze)
    add(bar, x, 2.428, z, 0.104, 4.112, 0.104, iron)
    add(bar, x, 4.437, z, 0.186, 0.155, 0.186, bronze)
    add(bar, x, 4.58, z, 0.31, 0.305, 0.31, led, 0, neon)
    add(bar, x, 4.775, z, 0.481, 0.09, 0.481, iron)
    add(bar, x, 4.857, z, 0.171, 0.096, 0.171, gold)
  }
  for (const z of [30.1, 47.35, 61.6, 79.54, 97.42]) {
    plazaLight(z === 30.1 ? 114.2 : 110.5, z)
    if (z < 88) plazaLight(161, z)
  }
  for (const x of [125, 141, 154]) plazaLight(x, 25.7)
  // Paving bands start on the plaza side of the planting strip.
  // Stop each longitudinal inlay at a cross band or the tower medallion.
  const bands = [27.1, 34.16, 49.9, 57.18, 63.74, 96.8, 107.92]
  for (const z of bands) {
    inlay(137.5, z, 58, 0.26, 0xe5dec9)
    inlay(137.5, z + 0.26, 58, 0.079, 0x786653)
  }
  for (const x of [108.6, 115.1, 130, 144.8, 151, 159.3]) {
    const chord = Math.sqrt(Math.max(0, 14.39 ** 2 - (x - 135) ** 2))
    const segment = (a, b) => {
      if (b > a) inlay(x, (a + b) / 2, 0.19, b - a, 0xded5c4)
    }
    for (let i = 1; i < bands.length - 1; i++) {
      const a = bands[i - 1] + 0.3,
        b = bands[i] - 0.13
      if (chord > 0 && a < 80 + chord && b > 80 - chord) {
        segment(a, 80 - chord)
        segment(80 + chord, b)
      } else segment(a, b)
    }
  }
  for (const radius of [11.8, 12.02, 14.31]) {
    const half = radius === 14.31 ? 0.12 : 0.053
    const band = new T.RingGeometry(radius - half, radius + half, 192).rotateX(-Math.PI / 2)
    add(band, 135, 0.0067, 80, 1, 1, 1, radius === 12.02 ? gold : 0x66584a, 0, paint)
  }
  for (const { g, m, items } of bins.values()) {
    const o = new T.InstancedMesh(g, m, items.length)
    items.forEach(([a, b], i) => {
      o.setMatrixAt(i, a)
      o.setColorAt(i, b)
    })
    o.castShadow = m === base
    o.receiveShadow = m !== neon
    group.add(o)
  }
  const terminal = nakaTerminal(group, guard)
  return {
    lifts: makeSkywalkLifts(group, guard),
    benches,
    group,
    obstacles,
    update(t, dt, day) {
      time.value = t
      terminal(t, day)
      neon.color.setScalar(0.68 + 1.6 * (1 - day))
    },
  }
}
