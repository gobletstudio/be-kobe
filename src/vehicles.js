import { fleetFlow, modelFor, rearDoor, stops } from './transport.js'
import { makeParking } from './parking.js'
import { makeUpholstery } from './upholstery.js'
import { carLayout, helm, busColumns, busRow, stairs } from './cabin.js'
import { bikeFit, pedalPoint } from './cycling.js'
import * as T from 'three'
import { canvas, texture } from './surfaces.js'

// Coordinates for each vehicle use its axle centreline, pavement level and +Z forward.
// Batch the small mouldings and hardware into fixed indexed meshes by surface finish.
export function makeVehicles(seed = 0) {
  const group = new T.Group(),
    obstacles = [],
    daylight = { value: 1 }
  let bins = new Map(),
    pages = null,
    dynamic = false,
    details = 0
  function part(name = 'body') {
    if (!dynamic) return
    if (!pages.has(name)) pages.set(name, new Map())
    bins = pages.get(name)
  }
  let rotary = []
  group.name = 'Meriken Park • station & drop-off'
  const { sin, cos, PI, abs, max, min, sqrt, atan2 } = Math,
    HALF = PI / 2,
    v = (...p) => new T.Vector3(...p)
  const ink = 0x161d24,
    black = 0x11151b,
    chrome = 0xb6c0c8,
    gunmetal = 0x434952,
    rubber = 0x242831
  const hard = new T.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: 0x343638, side: T.DoubleSide })
  const gloss = new T.MeshPhongMaterial({ vertexColors: true, shininess: 64, specular: 0x898b8f, side: T.DoubleSide })
  const tint = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 114,
    specular: 0x44474b,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  tint.forceSinglePass = true
  const fabric = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  fabric.onBeforeCompile = (s) => {
    s.uniforms.bayDay = daylight
    s.fragmentShader =
      'uniform float bayDay;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      outgoingLight+=diffuseColor.rgb*(.31-.19*bayDay)*vec3(1.,.87,.72);
      #include <opaque_fragment>
   `,
      )
  }
  const lens = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const labels = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const digital = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  function reflect(material, glass) {
    material.customProgramCacheKey = () => (glass ? 'shuttleGlazing' : 'vehiclePaint')
    material.onBeforeCompile = (shader) => {
      shader.uniforms.bayDay = daylight
      shader.fragmentShader =
        'uniform float bayDay;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec3 refl=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float horizon=.035*sin(12.*refl.x+1.8*refl.z)+.023*sin(20.*refl.z);
      float el=refl.y-horizon;
      vec3 env=mix(vec3(.12,.095,.095),vec3(.028,.044,.047),smoothstep(-.38,-.06,el));
      env=mix(env,vec3(.54,.72,.83),smoothstep(.01,.15,el));
      env=mix(env,vec3(.048,.19,.361),smoothstep(.14,.97,el));
      float edge=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
      float k=.12+.88*bayDay;
      outgoingLight=outgoingLight*${glass ? '.58' : '.97'}+env*k*(${glass ? '.48' : '.049'}+edge*.29);
      ${glass ? 'diffuseColor.a=.19+.56*edge;' : ''}
      #include <opaque_fragment>`,
        )
    }
  }
  reflect(gloss, false)
  reflect(tint, true)
  const atlas = canvas(2048, 1024)
  const origin = new T.Matrix4(),
    local = new T.Matrix4(),
    mat = new T.Matrix4(),
    normal = new T.Matrix3()
  const dir = new T.Vector3(),
    pt = new T.Vector3(),
    up = v(0, 1, 0),
    ident = new T.Quaternion(),
    V = v(1, 1, 1),
    zero = v(0, 0, 0)
  function add(g, color, m = hard, p = zero, size = V, q = ident, uvRect) {
    if (!bins.has(m)) bins.set(m, { positions: [], normals: [], colors: [], uv: [], index: [] })
    const b = bins.get(m),
      start = b.positions.length / 3
    const pos = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv
    local.compose(p, q, size)
    mat.multiplyMatrices(origin, local)
    normal.getNormalMatrix(mat)
    const c = new T.Color(color)
    for (let i = 0; i < pos.count; i++) {
      pt.fromBufferAttribute(pos, i).applyMatrix4(mat)
      dir.fromBufferAttribute(n, i).applyMatrix3(normal).normalize()
      b.positions.push(pt.x, pt.y, pt.z)
      b.normals.push(dir.x, dir.y, dir.z)
      b.colors.push(c.r, c.g, c.b)
      if (uvRect)
        b.uv.push((uvRect[0] + uv.getX(i) * uvRect[2]) / 2048, 1 - (uvRect[1] + (1 - uv.getY(i)) * uvRect[3]) / 1024)
      else if (uv) b.uv.push(uv.getX(i), uv.getY(i))
    }
    if (g.index) for (const i of g.index.array) b.index.push(start + i)
    else for (let i = 0; i < pos.count; i++) b.index.push(start + i)
  }
  const cube = new T.BoxGeometry(),
    rod = new T.CylinderGeometry(0.5, 0.5, 1, 6, 1, true),
    disc = new T.CylinderGeometry(0.5, 0.5, 1, 14),
    orb = new T.SphereGeometry(0.5, 8, 5),
    plane = new T.PlaneGeometry()
  const rot = (x = 0, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z))
  function box(x, y, z, w, h, d, c, m = hard, q) {
    add(cube, c, m, v(x, y, z), v(w, h, d), q)
  }
  function oval(x, y, z, w, h, d, c, m = hard, q) {
    add(orb, c, m, v(x, y, z), v(w, h, d), q)
  }
  function cylinder(x, y, z, r, length, c, m = hard) {
    add(disc, c, m, v(x, y, z), v(2 * r, length, 2 * r), rot(0, 0, HALF))
  }
  function line(c, width, points, m = hard) {
    for (let i = 1; i < points.length; i++) {
      const a = v(...points[i - 1]),
        b = v(...points[i]),
        axis = b.clone().sub(a),
        h = axis.length()
      if (h > 1e-5)
        add(
          rod,
          c,
          m,
          a.lerp(b, 0.5),
          v(width, h + width * 0.32, width),
          new T.Quaternion().setFromUnitVectors(up, axis.normalize()),
        )
    }
  }
  function patch(rows, c, m = hard) {
    const verts = [],
      ix = [],
      w = rows[0].length
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < w; i++) {
        verts.push(...rows[j][i])
        if (i && j) {
          const k = j * w + i
          ix.push(k - w - 1, k - w, k, k - w - 1, k, k - 1)
        }
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(ix)
    geo.computeVertexNormals()
    add(geo, c, m)
  }
  const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i))
  const tile = (x, y, z, w, h, a, rect, m = labels) => add(plane, 0xffffff, m, v(x, y, z), v(w, h, 1), rot(0, a), rect)
  const plateIDs = ['18-62', '27-05', '50-11', '89-63', '12-28', '38-03', '13-59', '61-07', '78-71', '20-26']
  function paintPlate(id, bus = false) {
    const x = (id % 5) * 330,
      Y = Math.floor(id / 5) * 165
    atlas.save()
    atlas.translate(x, Y)
    atlas.fillStyle = bus ? '#174b3c' : '#f8f8ed'
    atlas.fillRect(0, 0, 330, 165)
    atlas.fillStyle = bus ? '#e8f7df' : '#183932'
    atlas.textAlign = 'center'
    atlas.font = 'bold 41px "Yu Gothic",sans-serif'
    atlas.fillText('神戸 ' + (bus ? ' 230' : ' 30' + id), 165, 48)
    atlas.font = 'bold 37px sans-serif'
    atlas.fillText(bus ? 'あ' : 'さ', 29, 126)
    atlas.font = 'bold 96px Arial'
    atlas.fillText(plateIDs[id], 186, 146)
    for (let a of [50, 280]) {
      atlas.beginPath()
      atlas.arc(a, 26, 6, 0, PI * 2)
      atlas.fill()
    }
    atlas.restore()
  }
  function plates(id, y, zFront, zBack, bus = false) {
    const x = (id % 5) * 330,
      Y = Math.floor(id / 5) * 165
    let w = bus ? 0.44 : 0.332
    for (const s of [-1, 1]) {
      const z = s === 1 ? zFront : zBack
      box(0, y, z, w + 0.029, w * 0.5 + 0.029, 0.031, ink)
      tile(0, y, z + s * 0.017, w, w * 0.5, s === 1 ? 0 : PI, [x + 2, Y + 2, 326, 161])
    }
  }
  // Soft ambient contact around the wheel patches and undercarriage.
  const shadowC = canvas(256)
  shadowC.filter = 'blur(12px)'
  shadowC.fillStyle = '#fff'
  shadowC.fillRect(26, 30, 204, 196)
  const contactMap = texture(shadowC.canvas)
  contactMap.wrapS = contactMap.wrapT = T.ClampToEdgeWrapping
  const contact = new T.MeshBasicMaterial({
    map: contactMap,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  function shade(x, z, w, d) {
    add(plane, 0x100d17, contact, v(x, 0.0018, z), v(w, d, 1), rot(-HALF))
  }
  // Revolve a cross-section with a rounded tyre shoulder, recessed rim and a bead.
  function wheel(s, z, track, r, bus = false, sport = false) {
    const l = bus ? 0.28 : 0.207,
      y = r - 0.004,
      x = s * track,
      face = track + l / 2
    function revolve(points, c, m = hard) {
      patch(
        seq(20, (u) =>
          points.map(([offset, size]) => [
            s * (track + offset * l),
            y + r * size * sin(u * PI * 2),
            z + r * size * cos(u * PI * 2),
          ]),
        ),
        c,
        m,
      )
    }
    revolve(
      [
        [-0.47, 0.46],
        [-0.5, 0.88],
        [-0.415, 0.97],
        [-0.29, 1],
        [0.29, 1],
        [0.42, 0.97],
        [0.5, 0.88],
        [0.52, 0.77],
        [0.48, 0.65],
      ],
      rubber,
    )
    revolve(
      [
        [0.515, 0.81],
        [0.529, 0.795],
        [0.515, 0.78],
      ],
      0x32343a,
    )
    revolve(
      [
        [0.455, 0.69],
        [0.515, 0.692],
        [0.536, 0.654],
        [0.482, 0.62],
        [0.2, 0.604],
      ],
      sport ? 0x666b78 : chrome,
      gloss,
    )
    revolve(
      [
        [0.52, 0.672],
        [0.546, 0.659],
        [0.519, 0.646],
      ],
      chrome,
      gloss,
    )
    revolve(
      [
        [0.512, 0.885],
        [0.518, 0.879],
        [0.512, 0.863],
      ],
      0x35363c,
    )
    cylinder(x, y, z, r * 0.69, l * 0.38, ink)
    cylinder(s * (track + l * 0.26), y, z, r * 0.5, 0.025, 0x73797f)
    if (!bus) box(s * (track + l * 0.344), y, z - r * 0.37, 0.03, r * 0.43, 0.057, sport ? 0xa5281c : gunmetal)
    const count = bus ? 8 + (details % 3) : sport ? 5 : 5 + (details % 4)
    if (bus) {
      cylinder(s * (face - 0.013), y, z, r * 0.614, 0.037, chrome, gloss)
      cylinder(s * face, y, z, r * 0.331, 0.051, gunmetal, gloss)
    }
    if (dynamic) {
      const name = z > 0 ? 'wheelFront' : 'wheelBack'
      part(name)
      if (s === 1) rotary.push({ name, y, z, r })
    }
    for (let i = 0; i < count; i++) {
      const a = (i * PI * 2) / count
      const spoke = (ax, dist, w, col) =>
        box(
          s * (face - 0.009),
          y + r * dist * cos(ax),
          z + r * dist * sin(ax),
          0.037,
          r * 0.55,
          r * w,
          col,
          gloss,
          rot(ax),
        )
      if (sport) {
        const ray = (angle, radius, offset) => [
          s * (face + offset),
          y + r * radius * cos(angle),
          z + r * radius * sin(angle),
        ]
        for (const k of [-1, 1]) {
          const spokeEdge = [
            [ray(a, 0.213, 0.006), ray(a + k * 0.149, 0.665, 0.004)],
            [ray(a + k * 0.208, 0.213, 0.005), ray(a + k * 0.306, 0.665, 0.003)],
          ]
          patch(spokeEdge, 0x485160, gloss)
          line(chrome, 0.009, spokeEdge[1], gloss)
        }
      } else if (bus) {
        cylinder(s * (face + 0.009), y + r * 0.483 * cos(a), z + r * 0.483 * sin(a), r * 0.082, 0.012, ink)
        cylinder(s * (face + 0.032), y + r * 0.258 * cos(a), z + r * 0.258 * sin(a), r * 0.028, 0.021, chrome, gloss)
      } else {
        spoke(a, 0.374, 0.145, chrome)
        spoke(a + 0.208, 0.454, 0.071, 0x656975)
      }
      box(s * (face + 0.021), y + r * 0.17 * cos(a), z + r * 0.17 * sin(a), 0.018, r * 0.047, r * 0.047, gunmetal)
    }
    cylinder(s * face, y, z, r * 0.238, 0.048, chrome, gloss)
    cylinder(s * (face + 0.029), y, z, r * 0.108, 0.015, bus ? chrome : gunmetal, gloss)
    part()
    shade(x, z, l * 2.3, r * 1.9)
  }
  const interp = (a, b, t) => a + (b - a) * t
  // Sculpted fabric, raised side bolsters and piping share a small indexed cushion.
  const cushion = new T.BoxGeometry(1, 1, 1, 2, 2, 2)
  const cushionPos = cushion.attributes.position
  for (let i = 0; i < cushionPos.count; i++) {
    const p = v().fromBufferAttribute(cushionPos, i),
      n = p.clone().clampScalar(-0.356, 0.356)
    p.sub(n).normalize().multiplyScalar(0.144).add(n)
    cushionPos.setXYZ(i, p.x, p.y, p.z)
  }
  cushion.computeVertexNormals()
  const pad = (x, y, z, w, h, d, c, tilt = 0) => add(cushion, c, fabric, v(x, y, z), v(w, h, d), rot(tilt))
  const hoop = new T.TorusGeometry(1, 0.095, 7, 28)
  function steering(x, y, z, r) {
    const bend = r > 0.19 ? 0.743 : 0.459
    add(hoop, black, hard, v(x, y, z), v(r, r, r), rot(bend))
    for (const a of [0, PI, PI * 1.5])
      line(gunmetal, 0.029, [
        [x, y, z],
        [x + r * cos(a), y + r * sin(a) * cos(bend), z + r * sin(a) * sin(bend)],
      ])
    pad(x, y, z, 0.16, 0.107, 0.09, ink, bend)
    line(ink, 0.056, [
      [x, y, z],
      [x, y - 0.1, z + 0.21],
    ])
  }
  const { carSeat, busSeat } = makeUpholstery({ pad, line, box, patch, fabric, ink, chrome, gunmetal })
  function automobile(id, model) {
    const { suv, van, sport, hw, len, top, belt, axle, r, trim, taxi, color: c } = model
    details = trim
    const base = suv ? 0.24 + trim * 0.012 : van ? 0.199 : 0.196,
      well = r + 0.05
    const tail = -len + model.tail,
      rear = tail + model.slant
    const wind = len - model.hood,
      fore = wind - model.slope
    const roofW = hw - (van ? 0.109 : suv ? 0.125 : sport ? 0.204 : 0.17)
    const B = van ? 0.575 : 0.542
    const { front: doorFront, back: doorBack } = rearDoor(model)
    const doorF = (doorBack - tail) / (wind - tail)
    const tip = (z) => max(0, abs(z) - len + 0.282) / 0.282
    const profile = (z) => hw - 0.011 + 0.013 * cos(2.1 * (abs(z) - axle)) - 0.152 * tip(z) ** 2
    const waist = (z) => belt - 0.025 * z - 0.073 * max(0, z - wind) - 0.089 * tip(z) ** 2
    const cut = (z) =>
      abs(abs(z) - axle) <= well + 0.00001 ? r + sqrt(max(0, well * well - (abs(z) - axle) ** 2)) : base
    const stations = [
      -len,
      -len + 0.05,
      -len + 0.14,
      -len + 0.28,
      tail,
      -0.6,
      -0.18,
      0,
      0.35,
      0.69,
      wind,
      len - 0.28,
      len - 0.14,
      len - 0.05,
      len,
    ]
    for (let s of [-1, 1]) {
      for (let j = 0; j <= 14; j++) stations.push(s * axle + well * cos((j * PI) / 14))
      stations.push(s * axle - well - 0.009, s * axle + well + 0.009)
    }
    stations.push(doorBack, doorFront)
    stations.sort((a, b) => a - b)
    const side = (s, z, dy = 0) => s * (profile(z) + dy)
    const rim = (z) => waist(z) + 0.012
    const arc = (z) => {
      const u = (2 * z - rear - fore) / (fore - rear)
      return top - 0.05 - (u > 0 ? model.frontDrop : 0.073) * min(1, u * u)
    }
    const cross = (x, z, a) => [
      x * interp(profile(z) - 0.055, roofW, a),
      interp(rim(z), arc(z), a) + (0.028 + 0.022 * a) * (1 - x * x),
      z,
    ]
    // Keep all sheet metal below the window sills. Cabins span the void
    // between two separate deck lids rather than sitting on top of the hood.
    for (const s of [-1, 1]) {
      const owner = model.privateCar && s === -1
      const hinged = dynamic && s === 1 && !model.privateCar
      const plate = (rows) =>
        patch(
          rows.map((z) => {
            const w = profile(z),
              h = waist(z),
              low = cut(z),
              d = h - low
            return [
              [w - 0.071, low],
              [w - 0.017, low + 0.015],
              [w - 0.005, low + 0.144 * d],
              [w - 0.022, low + 0.49 * d],
              [w, low + 0.767 * d],
              [w - 0.011, h - 0.174 * d],
              [w - 0.016, h - 0.155 * d],
              [w - 0.021, h - 0.09 * d],
              [w - 0.055, rim(z)],
            ].map(([x, y]) => [s * x, y, z])
          }),
          c,
          gloss,
        )
      if (hinged) {
        plate(stations.filter((z) => z <= doorBack))
        plate(stations.filter((z) => z >= doorFront))
        part('door')
        plate(stations.filter((z) => z >= doorBack && z <= doorFront))
      } else if (owner) {
        plate(stations.filter((z) => z <= doorFront))
        plate(stations.filter((z) => z >= wind))
        part('ownerDoor')
        plate(stations.filter((z) => z >= doorFront && z <= wind))
      } else plate(stations)
      part()
      patch(
        stations.filter((z) => (s > 0 ? z >= wind : z <= tail)).map((z) => seq(10, (u) => cross(u * 2 - 1, z, 0))),
        c,
        gloss,
      )
      // Dark inner door cards and closed firewall.
      const card = (rows) =>
        patch(
          rows.map((z) => [
            cross(s, z, 0),
            [side(s, z, -0.078), rim(z) - 0.02, z],
            [side(s, z, -0.092), base + 0.15, z],
          ]),
          ink,
          fabric,
        )
      if (hinged) {
        card(stations.filter((z) => z >= tail && z <= doorBack))
        card(stations.filter((z) => z >= doorFront && z <= wind))
        part('door')
        card(stations.filter((z) => z >= doorBack && z <= doorFront))
        // Cap the door edges and put the armrest and latch on the moving panel.
        for (const z of [doorBack, doorFront]) {
          const edge = profile(z)
          patch(
            [
              [
                [edge - 0.092, base + 0.15, z],
                [edge - 0.005, base + 0.15, z],
              ],
              [
                [edge - 0.078, rim(z) - 0.02, z],
                [edge - 0.047, rim(z) - 0.02, z],
              ],
            ],
            ink,
          )
        }
        const mid = (doorBack + doorFront) * 0.5
        pad(hw - 0.13, belt - 0.264, mid, 0.096, 0.062, (doorFront - doorBack) * 0.72, gunmetal)
        pad(hw - 0.125, belt - 0.157, mid + 0.083, 0.054, 0.028, 0.14, chrome)
        part()
      } else if (owner) {
        card(stations.filter((z) => z >= tail && z <= doorFront))
        part('ownerDoor')
        card(stations.filter((z) => z >= doorFront && z <= wind))
        pad(-hw + 0.13, belt - 0.23, (wind + doorFront) / 2, 0.084, 0.065, (wind - doorFront) * 0.67, gunmetal)
        part()
      } else card(stations.filter((z) => z >= tail && z <= wind))
      const z = s > 0 ? wind : tail
      patch(
        [seq(10, (u) => cross(u * 2 - 1, z, 0)), seq(10, (u) => [(2 * u - 1) * (profile(z) - 0.09), base + 0.15, z])],
        black,
        fabric,
      )
    }
    box(0, base + 0.06, 0, hw * 1.69, 0.12, len * 1.9, ink)
    const { frontZ, backZ, driverY, guestY } = carLayout(model)
    for (const x of [-0.375, 0.375]) {
      for (const z of van ? [frontZ, backZ, backZ - 0.704] : [frontZ, backZ]) {
        const y = z === frontZ ? driverY - 0.013 : guestY - 0.036
        carSeat(x, y, z, model, z === frontZ)
      }
      pad(2 * x, belt - 0.214, frontZ - 0.032, 0.075, 0.084, 0.499, gunmetal)
    }
    pad(0, belt - 0.123, wind - 0.125, hw * 1.771, 0.178, 0.398, ink)
    line(chrome, 0.009, [
      [-hw * 0.833, belt - 0.084, wind - 0.311],
      [0, belt - 0.095, wind - 0.325],
      [hw * 0.833, belt - 0.084, wind - 0.311],
    ])
    pad(-0.375, belt - 0.045, wind - 0.209, 0.393, 0.134, 0.284, gunmetal)
    pad(0, belt - 0.416, frontZ + 0.214, 0.204, 0.308, 0.789, ink)
    box(0, belt - 0.02, wind - 0.334, 0.299, 0.256, 0.076, black)
    box(0, belt + 0.007, wind - 0.378, 0.264, 0.144, 0.014, 0x25394a, gloss)
    for (const s of [-1, 1]) oval(s * 0.109, belt - 0.095, wind - 0.381, 0.041, 0.041, 0.022, gunmetal)
    pad(0, belt - 0.227, frontZ + 0.429, 0.058, 0.121, 0.07, chrome)
    line(black, 0.027, [
      [0, top - model.frontDrop, fore],
      [0, top - 0.188, fore + 0.07],
    ])
    pad(0, top - 0.179, fore + 0.07, 0.24, 0.073, 0.045, black)
    box(0, top - 0.179, fore + 0.045, 0.215, 0.058, 0.012, chrome, gloss)
    steering(...helm(model))
    for (const s of [-1, 1]) {
      const z = len * s,
        h = waist(z),
        w = profile(z)
      const cap = (height, bulge, inset = 0) =>
        seq(10, (u) => [(u * 2 - 1) * (w - inset), height, z + s * bulge * 4 * u * (1 - u)])
      patch(
        [
          cap(base, -0.023, 0.045),
          cap(base + 0.063, 0.023, 0.008),
          cap(h - 0.16, 0.023),
          cap(h - 0.067, 0.035, 0.024),
          seq(10, (u) => cross(u * 2 - 1, z, 0)),
        ],
        c,
        gloss,
      )
      for (const a of [-axle, axle]) {
        const arch = seq(14, (u) => {
          let zz = a + well * cos(PI * u)
          return [side(s, zz, 0.005), r + well * sin(PI * u), zz]
        })
        const outer = [[side(s, a + well), base, a + well], ...arch, [side(s, a - well), base, a - well]]
        patch(
          outer.map(([x, y, z]) => [
            [x, y, z],
            [x - s * 0.221, y, z],
          ]),
          ink,
        )
        patch(
          arch.map(([x, y, z]) => [
            [x - s * 0.221, y, z],
            [x - s * 0.221, base, z],
          ]),
          black,
        )
        line(suv ? 0x36393e : c, suv ? 0.045 : 0.021, outer, gloss)
        wheel(s, a, hw - 0.113, r, false, sport)
      }
      box(s * (hw - 0.035), base + 0.017, 0, 0.057, 0.074, 2 * (axle - well), suv ? ink : c, gloss)
      line(
        suv ? chrome : 0x343844,
        0.009,
        seq(8, (u) => {
          const z = (axle - well) * (u * 2 - 1)
          return [side(s, z, -0.003), base + 0.115, z]
        }),
      )
    }
    shade(0, 0, hw * 2.53, len * 2.4)
    // Windscreen, backlight and side glass follow a single sloping greenhouse.
    patch(
      seq(8, (u) => seq(10, (f) => cross(2 * f - 1, interp(rear, fore, u), 1))),
      c,
      gloss,
    )
    for (const s of [-1, 1]) {
      const a = s === 1 ? wind : tail,
        b = s === 1 ? fore : rear
      const windshield = (x, u) => {
        const q = cross(x, interp(a, b, u), u)
        q[1] += 0.045 * sin(PI * u)
        return q
      }
      patch(
        seq(7, (u) => seq(10, (f) => windshield(2 * f - 1, u))),
        0x182a3b,
        tint,
      )
      for (const u of [0, 1])
        line(
          ink,
          0.034,
          seq(10, (f) => windshield(2 * f - 1, u)),
        )
      if (s === 1)
        for (const offset of [-0.45, 0.36]) {
          const pts = seq(5, (t) => windshield(offset - 0.31 + 0.65 * t, 0.035 + t * 0.06))
          line(
            ink,
            0.017,
            pts.map(([x, y, z]) => [x, y + 0.007, z + 0.01]),
          )
        }
      const at = (f, u) => {
        const q = cross(s, interp(interp(tail, wind, f), interp(rear, fore, f), u), u)
        q[1] += 0.045 * sin(PI * u)
        return q
      }
      const sidepane = (a, b) =>
        patch(
          seq(7, (u) => seq(8, (f) => at(interp(a, b, f), u))),
          0x1d3043,
          tint,
        )
      const owner = model.privateCar && s === -1
      const passenger = dynamic && s === 1 && !model.privateCar
      if (passenger) {
        sidepane(0, doorF)
        sidepane(B, 1)
        part('door')
        sidepane(doorF, B)
        line(
          ink,
          0.031,
          seq(7, (u) => at(doorF, u)),
        )
        line(
          ink,
          0.038,
          seq(7, (u) => at(B, u)),
        )
        part()
      } else if (owner) {
        sidepane(0, B)
        part('ownerDoor')
        sidepane(B, 1)
        part()
      } else sidepane(0, 1)
      for (const f of [0, 1]) {
        const width = f === 0 ? (suv ? 0.168 : 0.133) : 0.078
        line(
          c,
          width,
          seq(7, (u) => at(f, u)),
          gloss,
        )
        line(
          ink,
          0.029,
          seq(7, (u) => at(f === 0 ? 0.051 : 0.965, u)),
        )
        patch(
          seq(7, (u) => [at(f, u), at(f === 0 ? 0.045 : 0.968, u)]),
          c,
          gloss,
        )
        for (const u of [0, 1]) oval(...at(f, u), width * 1.01, width * 1.01, width * 1.01, c, gloss)
      }
      // The lower window rail and chrome strip follow the door, leaving
      // a real opening between the B pillar and the rear quarter glass.
      for (const u of [0, 1])
        for (const [a, b] of u === 0 && passenger
          ? [
              [0, doorF],
              [doorF, B],
              [B, 1],
            ]
          : u === 0 && owner ? [[0, B], [B, 1]] : [[0, 1]]) {
          if (a === doorF) part('door')
          if (owner && a === B) part('ownerDoor')
          const path = seq(12, (f) => at(interp(a, b, f), u))
          line(ink, 0.035, path)
          if (u === 1)
            line(
              c,
              0.041,
              path.map(([x, y, z]) => [x, y + 0.021, z]),
              gloss,
            )
          line(
            sport ? ink : chrome,
            0.016,
            path.map(([x, y, z]) => [x + 0.018 * s, y + 0.005, z]),
            gloss,
          )
          part()
        }
      if (van) {
        // Sliders with exposed guide rails, an upright quarter window and a narrow sill.
        const guide = (z, dy) => [side(s, z, 0.013), waist(z) + dy, z]
        line(ink, 0.034, [guide(-len + 0.33, -0.099), guide(doorBack - 0.011, -0.122)])
        line(chrome, 0.014, [guide(-len + 0.33, -0.085), guide(doorBack - 0.011, -0.109)])
        line(ink, 0.014, [
          guide(doorBack, 0.003),
          guide(doorBack, -0.173),
          [side(s, doorBack, -0.005), base + 0.063, doorBack],
        ])
        line(
          ink,
          0.042,
          seq(7, (u) => at(doorF, u)),
        )
        box(s * (hw - 0.04), base + 0.032, 0, 0.108, 0.056, 1.788, gunmetal)
      }
      const pillar = (f, w) =>
        patch(
          seq(7, (u) =>
            [f - w / 3, f + w / 3].map((p) => {
              const point = at(p, u)
              point[0] += s * 0.01
              return point
            }),
          ),
          ink,
          gloss,
        )
      pillar(B, 0.099)
      pillar(van ? 0.136 : 0.176, 0.029)
      if (owner) part('ownerDoor')
      pillar(0.891, 0.024)
      part()
      if (van) pillar(0.247, 0.089)
      if (suv || (van && trim)) {
        line(gunmetal, 0.054, [
          [s * 0.666, arc(rear) + 0.03, rear],
          [s * 0.66, top + 0.057, rear + 0.198],
          [s * 0.655, top + 0.079, (rear + fore) * 0.5],
          [s * 0.658, top + 0.039, fore - 0.1],
          [s * 0.666, arc(fore) + 0.01, fore],
        ])
      }
      // Door shut-lines, recessed pulls and folding mirrors.
      const centre = at(B, 0)[2],
        front = wind - 0.055
      for (const z of [centre, front]) {
        const end = min(z, axle - well - 0.031),
          h = waist(z)
        line(0x2a2d34, 0.009, [
          [side(s, z, -0.048), h + 0.009, z],
          [side(s, z, -0.013), h - 0.049, z],
          [side(s, z, 0.001), h - 0.117, z],
          [side(s, end, -0.016), base + 0.284, end],
          [side(s, end, -0.001), base + 0.08, end],
        ])
      }
      line(ink, 0.01, [
        [side(s, doorBack, -0.05), waist(doorBack), doorBack],
        [side(s, doorBack, -0.004), waist(doorBack) - 0.06, doorBack],
        [side(s, doorBack, -0.015), r + well, doorBack],
        [side(s, doorBack, -0.005), base + 0.08, doorBack],
      ])
      for (const z of [centre + 0.18, doorBack + 0.134]) {
        if (passenger && z < centre) part('door')
        if (owner) part(z > centre ? 'ownerDoor' : 'body')
        const h = waist(z) - 0.131
        oval(side(s, z, 0.002), h, z, 0.018, 0.056, 0.203, gunmetal)
        oval(side(s, z, 0.014), h + 0.008, z, 0.039, 0.028, 0.183, suv ? chrome : c, gloss)
      }
      part()
      const M = wind - 0.235,
        H = waist(M) + 0.099
      if (owner) part('ownerDoor')
      line(ink, 0.048, [
        [s * (hw - 0.108), H - 0.079, M - 0.028],
        [s * (hw + 0.036), H, M],
      ])
      oval(s * (hw + 0.065), H + 0.022, M, 0.235, 0.122, 0.173, c, gloss)
      oval(s * (hw + 0.065), H + 0.021, M - 0.052, 0.206, 0.106, 0.094, ink)
      oval(s * (hw + 0.065), H + 0.023, M - 0.071, 0.183, 0.085, 0.066, 0x617581, gloss)
      box(s * (hw + 0.069), H + 0.007, M + 0.083, 0.131, 0.011, 0.014, chrome)
      part()
    }
    // Wraparound headlamps and red rear light clusters, grille, bumpers.
    const front = waist(len),
      back = waist(-len)
    // Optional sliding roof, tail spoiler, running boards, expedition guard and racks.
    if ((trim === 1 || trim === 4) && !taxi) {
      patch(
        seq(6, (u) =>
          seq(8, (f) => {
            const p = cross(1.32 * f - 0.66, interp(rear, fore, 0.183 + 0.56 * u), 1)
            p[1] += 0.008
            return p
          }),
        ),
        0x182936,
        gloss,
      )
    }
    if (sport || suv || van) {
      const hz = van || suv ? arc(rear) + 0.015 : waist(-len + 0.157) + 0.068,
        z = van || suv ? rear : -len + 0.157
      line(
        sport ? ink : c,
        0.063,
        [
          [-hw * 0.78, hz, z],
          [0, hz + 0.054, z - 0.017],
          [hw * 0.78, hz, z],
        ],
        gloss,
      )
      box(0, hz + 0.014, z - 0.08, 1.27, 0.05, 0.146, sport ? ink : c, gloss)
      box(0, hz + 0.005, z - 0.159, 0.542, 0.022, 0.019, 0xeb3235, lens)
    }
    if (suv) {
      for (const s of [-1, 1]) {
        box(s * hw, base - 0.012, 0, 0.139, 0.071, 2 * (axle - well), 0x323940)
        for (let j = -4; j <= 4; j++) box(s * hw, base + 0.026, j * 0.191, 0.124, 0.012, 0.044, chrome)
      }
      if (trim === 2) {
        for (const z of [rear + 0.317, fore - 0.151]) box(0, top + 0.109, z, 1.558, 0.065, 0.112, gunmetal)
        for (const x of [-0.7, 0.7])
          line(ink, 0.049, [
            [x, base + 0.05, len + 0.061],
            [x * 0.875, base + 0.344, len + 0.143],
            [x * 0.688, base + 0.41, len + 0.143],
            [0, base + 0.41, len + 0.143],
          ])
        for (const x of [-0.357, 0.357]) oval(x, base + 0.372, len + 0.158, 0.135, 0.135, 0.064, 0xfff1ce, lens)
      }
    }
    if (taxi) {
      const z = (rear + fore) * 0.5
      pad(0, top + 0.028, z, 0.44, 0.07, 0.238, ink)
      oval(0, top + 0.124, z, 0.482, 0.196, 0.218, 0xffe094, lens)
      tile(0, top + 0.117, z + 0.111, 0.356, 0.111, 0, [1572, 362, 396, 134], digital)
      tile(0, top + 0.117, z - 0.111, 0.356, 0.111, PI, [1572, 362, 396, 134], digital)
      for (const s of [-1, 1]) {
        const p = s * (hw + 0.011)
        const stripe = (a, b) => box(p, belt - 0.254, (a + b) / 2, 0.014, 0.082, b - a, 0xeeb946)
        stripe(doorFront + 0.008, axle + 0.121)
        if (s > 0) part('door')
        stripe(doorBack, doorFront - 0.008)
        tile(
          s * (hw + 0.025),
          belt - 0.286,
          (doorFront + doorBack) * 0.5,
          min(0.61, doorFront - doorBack - 0.067),
          0.205,
          s * HALF,
          [1572, 362, 396, 134],
          labels,
        )
        part()
      }
    }
    for (let s of [-1, 1]) {
      const rearLens = [
        [0.326, len + 0.039, back - 0.17],
        [0.589, len + 0.019, back - 0.157],
        [profile(len) - 0.012, len + 0.009, back - 0.15],
        ...[0.014, 0.05, 0.14, 0.28, 0.38].map((t) => [profile(len - t) + 0.004, len - t, back - 0.139 + t * 0.24]),
      ]
      const row = (dh, dz) =>
        rearLens.map(([x, z, y], i) => [s * (x + (i > 2 ? dz : 0)), y + dh * (1 - 0.085 * i), -(z + (i > 2 ? 0 : dz))])
      patch([row(0, 0), row(0.14, 0)], 0x8a1826, gloss)
      patch([row(0.074, 0.005), row(0.105, 0.005)], 0xff2732, lens)
      patch([row(0.021, 0.004), row(0.046, 0.004)], 0xe13225, gloss)
      if (dynamic) {
        part('brake')
        patch([row(0.066, 0.009), row(0.122, 0.009)], 0xff3536, lens)
        part('indicators')
        patch([row(0.018, 0.012).slice(1), row(0.054, 0.012).slice(1)], 0xffb02e, lens)
        part()
      }
      // Sweep the hooked daytime lamp into the shoulder of the front wing.
      const profileLamp = [
        [0.198, len + 0.041, front - 0.025, 0.023],
        [0.443, len + 0.034, front - 0.028, 0.036],
        [0.544, len + 0.033, front - 0.027, 0.124],
        [0.637, len + 0.022, front - 0.019, 0.143],
        [profile(len) - 0.023, len + 0.013, front + 0.001, 0.126],
        ...[0.026, 0.05, 0.141, 0.227, 0.28, 0.36, 0.47].map((t) => [
          profile(len - t) - 0.012,
          len - t,
          waist(len - t) - 0.028 - (0.044 * t) / 0.47,
          0.114 * (1 - t / 0.48),
        ]),
      ]
      const light = (f, k) =>
        profileLamp.map(([x, z, y, dh], i) => [s * (x + (i > 4 ? k : 0)), y - f * dh, z + (i <= 4 ? k : 0)])
      patch([light(0, 0.002), light(0.37, 0.008), light(1, 0.003)], 0x111e2c, gloss)
      const led = light(0.18, 0.014)
      line(0xe1f7ff, 0.017, led.slice(0, 5), lens)
      line(
        0xe1f7ff,
        0.017,
        [led[4], ...[0.56, 0.91].map((t, i) => light(t, 0.013)[4 - i]), [s * 0.496, front - 0.138, len + 0.043]],
        lens,
      )
      if (dynamic) part('indicators')
      line(0xffaf52, 0.021, light(0.251, 0.017).slice(6, 10), lens)
      part()
      oval(s * 0.591, front - 0.079, len + 0.037, 0.091, 0.077, 0.025, 0x99acbf, gloss)
      oval(s * 0.59, front - 0.079, len + 0.051, 0.054, 0.051, 0.017, 0xf1faff, lens)
      const corner = [
        [
          [s * 0.556, base + 0.04, len + 0.063],
          [s * 0.736, base + 0.041, len + 0.007],
        ],
        [
          [s * 0.583, base + 0.078, len + 0.055],
          [s * 0.704, base + 0.102, len + 0.013],
        ],
        [
          [s * 0.583, base + 0.098, len + 0.049],
          [s * 0.686, base + 0.139, len + 0.012],
        ],
      ]
      patch(corner, ink, gloss)
      line(0x708191, 0.013, corner[0], gloss)
      box(s * 0.536, base + 0.1, -len - 0.03, 0.211, 0.032, 0.02, 0xb33136)
      line(0x39363b, 0.006, [
        [s * 0.32, back - 0.038, -len - 0.03],
        [s * 0.32, back - 0.216, -len - 0.03],
        [s * 0.468, base + 0.281, -len - 0.023],
      ])
      line(0x39363b, 0.006, [
        [s * 0.468, base + 0.281, -len - 0.023],
        [s * 0.171, base + 0.265, -len - 0.05],
        [0, base + 0.265, -len - 0.05],
      ])
      oval(s * 0.475, base + 0.071, -len - 0.067, 0.136, 0.073, 0.067, chrome, gloss)
      oval(s * 0.475, base + 0.071, -len - 0.084, 0.11, 0.052, 0.067, ink)
      line(
        gunmetal,
        0.005,
        seq(12, (u) => {
          const z = interp(len, wind, u),
            p = cross(s * (0.645 + 0.213 * u), z, 0)
          p[1] += 0.002
          return p
        }),
      )
    }
    // Pinched upper grille and a deep, flared lower intake.
    const fy = front - 0.05
    patch(
      [0.011, -0.054].map((h, i) => [
        [-0.449 + i * 0.28, fy + h, len + 0.044],
        [0, fy + h, len + 0.055],
        [0.449 - i * 0.28, fy + h, len + 0.044],
      ]),
      ink,
      gloss,
    )
    line(
      chrome,
      0.014,
      [
        [-0.455, front - 0.012, len + 0.041],
        [0, front - 0.038, len + 0.061],
        [0.455, front - 0.012, len + 0.041],
      ],
      gloss,
    )
    const intake = (f, d = 0) =>
      seq(12, (t) => {
        const arm = 2 * t - 1,
          x =
            arm *
            (van
              ? 0.575 - 0.032 * f
              : suv
                ? 0.62 - 0.105 * f
                : trim === 1
                  ? 0.485 + 0.061 * f
                  : trim === 2
                    ? 0.572 - 0.141 * f * f
                    : trim === 4
                      ? 0.65 - 0.26 * f
                      : 0.589 - 0.184 * f - 0.026 * f ** 5)
        return [x, interp(base + 0.035, front - 0.135, f), len + 0.071 - 0.024 * arm * arm + d]
      })
    patch(
      seq(7, (f) => intake(f)),
      black,
      gloss,
    )
    if (van || trim === 2)
      for (let i = 1; i < 12; i++)
        line(trim === 2 ? chrome : gunmetal, 0.018, [intake(0.05, 0.005)[i], intake(0.91, 0.005)[i]])
    else
      for (let i = 1; i <= 7; i++)
        line(
          i === 7 ? 0x797f8a : trim === 1 ? chrome : 0x3e4853,
          trim === 1 ? 0.014 : 0.008,
          intake(i / 8, 0.003),
          hard,
        )
    if (van || (suv && trim !== 0))
      for (let i = 0; i < 3; i++) box(0, front - 0.14 - i * 0.036, len + 0.078, 1.144, 0.014, 0.019, chrome, gloss)
    const border = [
      ...seq(8, (f) => intake(1 - f, 0.004)[0]),
      ...intake(0, 0.004),
      ...seq(8, (f) => intake(f, 0.004)[12]),
      ...intake(1, 0.004).reverse(),
    ]
    line(sport ? gunmetal : chrome, 0.016, border, gloss)
    for (let s of [-1, 1]) oval(s * 0.519, base + 0.075, len + 0.067, 0.054, 0.054, 0.017, 0xe3f2ff, lens)
    oval(0, fy + 0.007, len + 0.061, 0.117, 0.081, 0.026, chrome, gloss)
    oval(0, fy + 0.007, len + 0.072, 0.093, 0.058, 0.025, 0x193044, gloss)
    oval(0, back - 0.074, -len - 0.051, 0.117, 0.064, 0.024, chrome, gloss)
    line(
      sport ? ink : chrome,
      0.033,
      [
        [-0.711, base + 0.028, len + 0.009],
        [-0.498, base + 0.019, len + 0.073],
        [0, base + 0.018, len + 0.086],
        [0.498, base + 0.019, len + 0.073],
        [0.711, base + 0.028, len + 0.009],
      ],
      gloss,
    )
    box(0, base + 0.055, -len - 0.019, 1.327, 0.092, 0.089, ink)
    box(0, back - 0.125, -len - 0.048, 0.646, 0.015, 0.013, sport ? ink : chrome, gloss)
    plates(id, base + 0.177, len + 0.095, -len - 0.058)
    return { pivot: v(hw - 0.052, 0, doorFront), rearDoor: doorBack }
  }

  function shuttleText() {
    atlas.fillStyle = '#104450'
    atlas.fillRect(0, 332, 1560, 168)
    atlas.fillStyle = '#fff3dd'
    atlas.textAlign = 'center'
    atlas.font = 'bold 96px Georgia'
    atlas.fillText('KOBE    •    HARBOR    LINE', 780, 445)
    atlas.fillStyle = '#10191d'
    atlas.fillRect(0, 510, 1536, 235)
    atlas.fillStyle = '#ffb550'
    atlas.font = 'bold 131px "Yu Gothic",sans-serif'
    atlas.fillText('07    神戸港    メリケンパーク', 768, 653)
    atlas.font = '49px Arial'
    atlas.fillText('KOBE  PORT       /       MERIKEN  PARK', 768, 718)
    atlas.fillStyle = '#efe8d6'
    atlas.fillRect(0, 753, 1080, 250)
    atlas.font = 'bold 79px "Yu Gothic",sans-serif'
    atlas.fillStyle = '#104450'
    atlas.fillText('みなとシャトル', 540, 874)
    atlas.font = 'bold 51px Arial'
    atlas.fillText('K O B E    •    0 7', 540, 954)
  }
  function shuttle(model) {
    const { id, rows } = model
    const ivory = [0xf3e9d2, 0xf6efe8, 0xe3edeb, 0xf7e5ce, 0xeeeae4][id % 5],
      sea = model.trim,
      deep = model.color,
      gold = id % 3 ? 0xc89d53 : 0xbbc4c6
    details = id
    const R = 0.454,
      cut = 0.533,
      axles = [-2.966, 2.712],
      w = 1.222,
      l = 5.12
    const sections = [
      -l,
      -l + 0.022,
      -l + 0.08,
      -l + 0.18,
      -l + 0.35,
      -2,
      0,
      2,
      l - 0.35,
      l - 0.18,
      l - 0.08,
      l - 0.022,
      l,
    ].map((z) => z)
    for (let a of axles) sections.push(a - cut - 0.009, ...seq(16, (u) => a + cut * cos(PI * u)), a + cut + 0.009)
    sections.push(3.675, 4.905)
    sections.sort((a, b) => a - b)
    const fender = (z) => {
      let d = min(...axles.map((a) => abs(z - a)))
      return d <= cut ? R + sqrt(max(0, cut * cut - d * d)) : 0.292
    }
    const width = (z) => w - 0.194 * max(0, (abs(z) - l + 0.227) / 0.227) ** 2
    for (const s of [-1, 1]) {
      // One wide front entrance on the kerbside. Corner panels continue
      // round the screen without covering the driver or glazed door.
      const band = (c, lo, hi, offset = 0, m = hard, rows = sections.filter((z) => z <= 3.675)) => {
        patch(
          rows.map((z) => [
            [s * (width(z) + offset), typeof lo === 'function' ? lo(z) : lo, z],
            [s * (width(z) + offset), hi, z],
          ]),
          c,
          m,
        )
      }
      band(ivory, fender, 1.47, 0, gloss)
      band(deep, 1.057, 1.464, 0.006)
      band(gold, 1.025, 1.058, 0.006)
      band(sea, (z) => fender(z) + 0.005, 1.025, 0.006)
      band(ivory, (z) => max(fender(z) + 0.016, 0.514), 1.025, 0.01)
      band(
        ink,
        1.46,
        2.927,
        0,
        hard,
        sections.filter((z) => z <= -4.905),
      )
      const corner = sections.filter((z) => z >= 4.905)
      band(ink, 1.093, 2.925, 0, hard, corner)
      band(ivory, 0.292, 1.095, 0, gloss, corner)
      band(deep, 0.293, 0.483, 0.006, hard, corner)
      if (s < 0) {
        const cab = sections.filter((z) => z >= 3.675 && z <= 4.905)
        band(ivory, 0.292, 1.095, 0, gloss, cab)
        band(sea, 0.293, 0.514, 0.006, hard, cab)
        band(gold, 1.025, 1.058, 0.006, hard, cab)
      }
      box(s * 1.195, 2.824, 0, 0.064, 0.205, 9.83, ink)
      line(
        chrome,
        0.018,
        [
          [s * 1.236, 2.725, -4.895],
          [s * 1.236, 2.725, 4.895],
        ],
        gloss,
      )
      for (let a of axles) {
        const arch = seq(16, (u) => [s * w, R + cut * sin(PI * u), a + cut * cos(PI * u)])
        patch(
          arch.map(([x, y, z]) => [
            [x, y, z],
            [x - s * 0.231, y, z],
          ]),
          ink,
        )
        line(0x32393e, 0.046, arch)
        wheel(s, a, w - 0.144, R, true)
      }
      for (let i = 0; i < 8; i++) {
        const z = -4.32 + i * 1.23
        if (i === 7 && s > 0) continue
        const lower = i === 7 ? 1.094 : 1.47
        box(s * 1.192, lower + 0.034, z, 0.075, 0.069, 1.234, ink)
        box(s * 1.198, (lower + 2.764) / 2, z - 0.615, 0.072, 2.764 - lower, 0.069, ink)
        patch(
          [
            [z - 0.605, z + 0.605].map((t) => [s * 1.228, lower + 0.05, t]),
            [z - 0.605, z + 0.605].map((t) => [s * 1.228, 2.741, t]),
          ],
          0x163c4c,
          tint,
        )
        box(s * 1.232, lower + 0.015, z, 0.018, 0.023, 1.219, chrome)
        if (i === 7) box(s * 1.228, 1.962, z + 0.178, 0.022, 1.591, 0.036, ink)
        else {
          // Folded sun curtains and overhead valance.
          for (let j = -1; j <= 1; j++)
            pad(
              s * (1.135 + 0.017 * abs(j)),
              2.111,
              z - 0.533 + j * 0.045,
              0.077,
              1.166,
              0.055,
              j === 0 ? 0x766c61 : 0xad9b88,
            )
          box(s * 0.903, 2.488, z, 0.55, 0.072, 1.23, 0x636364, fabric)
          box(s * 0.619, 2.549, z, 0.047, 0.161, 1.23, ivory, fabric)
          box(s * 0.672, 2.451, z, 0.063, 0.016, 1.039, 0xffde9c, lens)
        }
      }
      // Two-colour sweep below the window ribbon of the coach.
      const sweep = (t, h) => [s * 1.236, 0.517 + 0.83 * t * t * (3 - 2 * t) + sin(PI * t) * h, -2.367 + 4.588 * t]
      patch(
        seq(20, (t) => [sweep(t, 0.091), sweep(t, 0.277)]),
        sea,
        gloss,
      )
      patch(
        seq(20, (t) => [sweep(t, 0.025), sweep(t, 0.075)]),
        gold,
        gloss,
      )
      const noseCurve = seq(14, (u) => [s * 1.247, 1.062 + 1.822 * u, 4.895 - 1.408 * Math.sqrt(u)])
      // End the trim before the boarding doorway on the passenger side.
      if (s < 0) {
        patch([noseCurve, seq(14, (u) => [s * 1.247, 1.005 + 1.857 * u, 4.895 - 1.54 * Math.sqrt(u)])], ivory, gloss)
        line(chrome, 0.017, noseCurve, gloss)
      }
      line(
        0x263341,
        0.025,
        [
          [s * 1.238, 2.855, -4.871],
          [s * 1.238, 2.855, 4.895],
        ],
        gloss,
      )
      const signX = s * 1.235
      tile(signX, 1.236, -1.986, 3.313, 0.322, s * HALF, [2, 334, 1554, 164])
      tile(signX, 0.693, -0.612, 1.049, 0.241, s * HALF, [2, 757, 1071, 236])
      for (const z of [-4.835, -3.764, -2.194, 0.276, 1.73, 3.496]) {
        box(s * 1.235, 0.717, z, 0.013, 0.664, 0.017, 0x495458)
        box(s * 1.248, 0.944, z - 0.095, 0.015, 0.045, 0.126, chrome, gloss)
      }
      for (let j = 0; j < 6; j++) box(s * 1.24, 0.588 + j * 0.066, -4.23, 0.015, 0.024, 0.964, gunmetal)
      for (let z of [-4.66, -1.9, 1.88, 3.543]) box(s * 1.248, 0.428, z, 0.025, 0.058, 0.129, 0xffaa47, lens)
      const pane = (x, y) => [1.034 * x, y, 5.12 + (0.132 - 0.042 * y) * (1 - x * x)]
      if (s === 1) {
        for (const end of [-1, 1]) {
          const z = end * l
          box(0, 2.818, z, 2.106, 0.353, 0.072, ink)
          tile(0, 2.807, z + end * 0.04, 1.866, 0.286, end > 0 ? 0 : PI, [1, 511, 1531, 232], digital)
          box(0, 0.397, z, 2.082, 0.222, 0.111, deep)
          box(0, 0.513, z, 2.083, 0.028, 0.124, gold)
        }
        box(0, 0.791, -l, 2.082, 0.956, 0.06, ivory)
        box(0, 1.273, -l, 2.088, 0.416, 0.075, deep)
        box(0, 1.499, -l, 2.093, 0.091, 0.047, ink)
        patch(
          [
            [
              [-1.034, 1.492, -l],
              [1.034, 1.492, -l],
            ],
            [
              [-1.034, 2.667, -l],
              [1.034, 2.667, -l],
            ],
          ],
          0x253748,
          tint,
        )
        box(0, 0.775, l, 2.071, 0.591, 0.06, ivory)
        box(0, 1.067, l + 0.019, 2.074, 0.059, 0.104, ink)
        patch(
          [1.072, 1.891, 2.663].map((y) => seq(14, (t) => pane(2 * t - 1, y))),
          0x274354,
          tint,
        )
        line(
          ink,
          0.071,
          seq(14, (u) => pane(u * 2 - 1, 1.079)),
        )
        line(
          chrome,
          0.027,
          seq(14, (u) => [2.069 * u - 1.0345, 0.949 + 0.092 * (2 * u - 1) ** 2, 5.207 - 0.046 * (2 * u - 1) ** 2]),
          gloss,
        )
        line(
          ink,
          0.055,
          seq(14, (u) => pane(u * 2 - 1, 2.649)),
        )
      }
      box(s * 1.014, 2.041, -l, 0.076, 1.295, 0.068, ink)
      box(s * 1.025, 1.903, l, 0.079, 1.71, 0.081, ink)
      line(ink, 0.061, [
        [s * 1.018, 2.787, 5.11],
        [s * 1.315, 2.777, 5.244],
        [s * 1.392, 2.712, 5.332],
        [s * 1.425, 2.397, 5.401],
      ])
      pad(s * 1.421, 2.193, 5.401, 0.228, 0.506, 0.145, ivory)
      pad(s * 1.421, 2.193, 5.363, 0.231, 0.496, 0.101, ink)
      pad(s * 1.421, 2.225, 5.315, 0.181, 0.339, 0.028, chrome)
      pad(s * 1.421, 2.014, 5.315, 0.175, 0.085, 0.028, gunmetal)
      patch(
        [
          [
            [s * 0.589, 0.574, 5.163],
            [s * 0.895, 0.533, 5.163],
            [s * 1.022, 0.711, 5.152],
          ],
          [
            [s * 0.548, 0.799, 5.163],
            [s * 0.859, 0.866, 5.163],
            [s * 1.022, 0.916, 5.152],
          ],
        ],
        ink,
        gloss,
      )
      for (let x of [0.681, 0.838]) {
        oval(s * x, 0.708, 5.163, 0.152, 0.145, 0.065, chrome, gloss)
        oval(s * x, 0.712, 5.194, 0.111, 0.106, 0.025, 0xd5e5f8, lens)
      }
      line(
        0xeeffff,
        0.027,
        [
          [s * 0.581, 0.788, 5.194],
          [s * 0.911, 0.861, 5.194],
          [s * 1.021, 0.898, 5.161],
        ],
        lens,
      )
      if (dynamic) part('indicators')
      line(
        0xffaa36,
        0.034,
        [
          [s * 0.666, 0.594, 5.19],
          [s * 0.926, 0.598, 5.19],
        ],
        lens,
      )
      part()
      box(s * 0.928, 0.864, -5.17, 0.191, 0.536, 0.081, ink)
      box(s * 0.928, 0.726, -5.222, 0.147, 0.119, 0.026, 0xd72532, lens)
      part('indicators')
      box(s * 0.928, 0.881, -5.222, 0.147, 0.119, 0.026, 0xff993d, lens)
      part('brake')
      box(s * 0.928, 1.036, -5.222, 0.147, 0.119, 0.026, 0xff3543, lens)
      part()
      line(ink, 0.019, [
        [s * 0.852, 1.089, 5.181],
        [s * 0.575, 1.222, 5.219],
        [s * 0.344, 1.241, 5.219],
      ])
      line(ink, 0.026, [
        [s * 0.929, 1.271, 5.217],
        [s * 0.094, 1.229, 5.213],
      ])
      line(
        chrome,
        0.023,
        [
          [s * 1.041, 1.041, 5.163],
          [s * 1.173, 1.05, 5.076],
          [s * 1.245, 1.062, 4.895],
        ],
        gloss,
      )
    }
    // Roof accessories and trim differ on each fleet series.
    const shuttleParts = id % 5
    if (shuttleParts === 0 || shuttleParts === 4) {
      for (let k of [-1, 1]) {
        line(sea, 0.087, [
          [k * 1.181, 2.866, -4.92],
          [k * 1.209, 2.975, -4.46],
          [k * 1.209, 2.978, 4.56],
          [k * 1.181, 2.883, 4.92],
        ])
        for (let j = 0; j < 3; j++) box(k * 1.242, 2.779 - j * 0.109, -4.571, 0.027, 0.056, 0.45, sea)
      }
    }
    if (shuttleParts === 2 || shuttleParts === 4) {
      // Wrap-around visor.
      pad(0, 2.995, 5.185, 2.136, 0.097, 0.389, deep)
      for (let k of [-1, 1]) box(k * 0.969, 2.951, 5.367, 0.146, 0.047, 0.035, 0xffba63, lens)
    }
    if (shuttleParts === 1 || shuttleParts === 4) {
      box(0, 1.871, 5.181, 0.037, 1.575, 0.038, ink)
      line(chrome, 0.034, [
        [-1.039, 0.481, 5.205],
        [0, 0.446, 5.213],
        [1.039, 0.481, 5.205],
      ])
    }
    if (id >= 5)
      for (let s of [-1, 1]) {
        box(s * 1.246, 2.354, -0.637, 0.023, 0.026, 8.51, chrome)
        for (let j = 0; j < 7; j++) box(s * 1.246, 2.538, -4.34 + 1.23 * j, 0.024, 0.368, 0.031, ink)
      }
    // Entrance glazing, nosing strips and tubular grab rails.
    for (const z of [3.675, 4.905]) box(1.212, 1.51, z, 0.064, 2.435, 0.076, ink)
    box(1.211, 0.368, 4.29, 0.065, 0.154, 1.23, ink)
    // Two pairs of folding panels stay within the jambs, including their trim.
    for (let j = 0; j < 4; j++) {
      part('fold' + j)
      const z = 0.307 * 0.5
      for (const edge of [0.009, 0.298]) box(0, 1.565, edge, 0.035, 2.34, 0.018, ink)
      add(plane, 0x284456, tint, v(0, 1.58, z), v(0.294, 2.309, 1), rot(0, HALF))
      box(0, 1.076, z, 0.029, 0.042, 0.307, ink)
      box(0, 0.504, z, 0.031, 0.035, 0.307, gold)
    }
    // The retractable tread runs in a pair of channels under the lowest riser.
    for (const s of [-1, 1]) {
      box(0.958, 0.191, 4.29 + s * 0.281, 0.449, 0.188, 0.082, ink)
      box(1.015, 0.109, 4.29 + s * 0.281, 0.411, 0.067, 0.07, gunmetal)
    }
    part('boardingStep')
    for (const s of [-1, 1]) box(0.836, 0.093, 4.29 + s * 0.281, 0.512, 0.05, 0.059, gunmetal)
    box(1.06, stairs[1][1] - 0.027, 4.29, 0.344, 0.054, 0.91, gunmetal)
    box(1.225, stairs[1][1], 4.29, 0.032, 0.008, 0.91, gold)
    part()
    for (let i = 2; i < stairs.length; i++) {
      const [x, y] = stairs[i]
      box(x, y - 0.095, 4.29, 0.274, 0.19, i === 6 ? 0.74 : 1.201, gunmetal)
      box(x + 0.113, y + 0.003, 4.29, 0.038, 0.006, i === 6 ? 0.74 : 1.201, gold)
    }
    for (const z of [3.786, 4.825])
      line(gold, 0.037, [
        [1.082, 0.421, z],
        [1.082, 1.23, z],
        [0.973, 1.347, z],
        [0.256, 1.644, z],
        [0.129, 1.627, z],
        [0.129, 0.789, z],
      ])
    box(0.107, 0.887, 3.703, 2.11, 0.452, 0.103, ink)
    box(-0.016, 1.01, 3.93, 0.344, 0.17, 0.412, gunmetal)
    pad(0.676, 1.264, 3.591, 0.942, 0.496, 0.116, 0x3d5257)
    line(chrome, 0.037, [
      [0.223, 1.474, 3.597],
      [0.223, 1.634, 3.597],
      [1.08, 1.634, 3.597],
      [1.08, 1.47, 3.597],
    ])
    box(0, 0.934, -0.623, 2.342, 0.329, 8.598, gunmetal)
    box(0.023, 2.923, -0.055, 2.259, 0.058, 9.984, 0x979281, fabric)
    const seats = busColumns(id)
    for (let row = 0; row < rows; row++) for (const col of seats) busSeat(col, busRow(model, row), id)
    // Driver's seat, low cockpit and peak cap, offset to the right.
    box(-0.513, 0.723, 4.383, 1.386, 0.099, 1.405, gunmetal)
    pad(-0.569, 1.025, 4.93, 1.036, 0.312, 0.288, ink)
    pad(-0.607, 1.087, 4.048, 0.552, 0.144, 0.434, 0x263b4a)
    box(-0.607, 0.882, 4.048, 0.217, 0.292, 0.281, ink)
    pad(-0.607, 1.389, 3.843, 0.501, 0.736, 0.154, 0x284453, -0.081)
    pad(-0.602, 1.074, 4.823, 0.74, 0.328, 0.336, ink)
    pad(-0.603, 1.237, 4.808, 0.465, 0.118, 0.253, gunmetal, -0.159)
    steering(...helm(model))
    patch(
      sections.map((z) => {
        const b = width(z)
        return [
          [-b, 2.924, z],
          [-b + 0.042, 2.99, z],
          [-b + 0.122, 3.039, z],
          [0, 3.066, z],
          [b - 0.122, 3.039, z],
          [b - 0.042, 2.99, z],
          [b, 2.924, z],
        ]
      }),
      ivory,
    )
    for (let s of [-1, 1]) box(0, 2.996, s * 5.118, 2.036, 0.136, 0.048, ivory)
    box(0, 0.454, 0, 1.86, 0.313, 10.14, ink)
    box(0, 3.118, -0.365, 1.792, 0.185, 3.883, 0xd0d1cb)
    if (id % 2) pad(0, 3.122, 3.667, 1.273, 0.126, 1.141, ivory)
    if (id >= 4) for (let i = 0; i < 6; i++) box(0, 3.221, 0.17 + 0.199 * i, 1.006, 0.016, 0.113, gunmetal)
    if (shuttleParts === 2) pad(0, 3.164, -3.563, 1.74, 0.249, 1.315, deep)
    for (let i = 0; i < 10; i++) box(0, 3.217, -1.808 + i * 0.169, 1.558, 0.019, 0.058, 0x56616a)
    for (let i = 0; i < 4; i++) box(0, 0.602 + 0.067 * i, 5.169, 1.043, 0.034, 0.019, gunmetal)
    box(0, 0.889, 5.153, 1.206, 0.111, 0.022, deep)
    tile(0, 0.888, 5.167, 1.035, 0.108, 0, [2, 334, 1554, 164])
    for (let i = 0; i < 6; i++) box(0, 0.687 + 0.082 * i, -5.17, 1.296, 0.036, 0.014, gunmetal)
    plates(9, 0.617, 5.206, -5.208, true)
    shade(0, 0, 2.974, 12.1)
  }
  // Community, folding, road, messenger and utility bikes. All share
  // saddle, crank and grip coordinates with the articulated pedestrian rig.
  const bikeKinds = [
    // tyre, rear centre, front centre, top tube height, rake, tyre gauge
    [0.338, 0.557, 0.565, 0.524, 0.063, 0.038],
    [0.331, 0.531, 0.549, 0.694, 0.044, 0.032],
    [0.348, 0.562, 0.593, 0.766, 0.042, 0.042],
    [0.251, 0.493, 0.501, 0.508, 0.041, 0.044],
    [0.344, 0.56, 0.556, 0.569, 0.103, 0.039],
    [0.324, 0.573, 0.603, 0.743, 0.075, 0.061],
    [0.34, 0.567, 0.552, 0.69, 0.062, 0.035],
    [0.304, 0.668, 0.598, 0.508, 0.06, 0.051],
    [0.277, 0.503, 0.548, 0.614, 0.046, 0.048],
    [0.349, 0.537, 0.575, 0.792, 0.04, 0.031],
  ]
  const ringGeo = new T.TorusGeometry(1, 0.055, 6, 28)
  const ringThin = new T.TorusGeometry(1, 0.022, 4, 28)
  function bicycle(model) {
    const { id, color } = model
    const [r, rear, fore, tube, rake, gauge] = bikeKinds[id]
    const steel = id === 4 ? 0xb2976e : chrome
    const saddle = id === 0 || id === 4 ? 0x704434 : black
    const join = (a, b, w = 0.043, c = color) => line(c, w, [a, b], gloss)
    const { hubY, armX, padHalf, saddleY, barY, barZ, barX, rollout } = bikeFit
    // Keep the down tube outside the swept tyre and mudguard, including
    // the larger wheel sizes. Both fork blades clear the tyre on each side.
    const guard = [0, 3, 4, 7, 8].includes(id),
      barWidth = id === 7 ? 0.082 : 0.055
    const swept = r + (guard ? 0.042 : 0) + barWidth * 0.5 + 0.009
    const tangent = atan2(r - hubY, fore) + Math.asin(swept / Math.hypot(fore, r - hubY))
    const crownY = 2 * r + 0.089,
      crownZ = min(fore - rake - 0.04, (crownY - hubY) / Math.tan(tangent))
    const pedal = [0, hubY, 0],
      seat = [0, 0.774, -0.109],
      fork = [0, crownY, crownZ]
    const head = [0, max(0.767, crownY + 0.093), crownZ - 0.047]
    const ringR = 0.089,
      cogR = (r * ringR) / rollout,
      chainX = -0.081
    for (const z of [-rear, fore]) {
      const isFront = z > 0
      const centre = v(0, r, z)
      if (dynamic) {
        const name = isFront ? 'wheelFront' : 'wheelBack'
        part(name)
        rotary.push({ name, y: r, z, r })
      }
      const tyre = r - gauge * 0.5
      const wheel = ringGeo.clone(),
        points = wheel.attributes.position
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i),
          y = points.getY(i),
          a = atan2(y, x)
        const width = (0.5 * gauge) / 0.055
        points.setXYZ(
          i,
          tyre * cos(a) + width * (x - cos(a)),
          tyre * sin(a) + width * (y - sin(a)),
          width * points.getZ(i),
        )
      }
      add(wheel, black, hard, centre, V, rot(0, HALF))
      add(ringThin, steel, gloss, centre, v(r - gauge, r - gauge, r), rot(0, HALF))
      if (id === 4 || id === 0) add(ringThin, 0xeab973, hard, centre, v(tyre - 0.009, tyre - 0.009, r), rot(0, HALF))
      cylinder(0, r, z, 0.029, 0.131, gunmetal)
      if (!isFront) cylinder(-0.071, r, z, cogR, 0.031, steel)
      for (let k = 0; k < 16; k++) {
        const a = (k * PI) / 8,
          side = k % 2 ? 1 : -1
        line(chrome, 0.004, [
          [side * 0.03, r, z],
          [0, r + sin(a) * (r - gauge), z + cos(a) * (r - gauge)],
        ])
        if (k % 8 === 2)
          box(0, r + sin(a) * r * 0.72, z + cos(a) * r * 0.72, 0.013, 0.026, 0.093, 0xf1a04a, hard, rot(-a))
      }
      part()
      shade(0, z, 0.167, 0.417)
      for (const s of [-1, 1]) {
        const hub = [s * 0.065, r, z]
        if (isFront) {
          const blade = [s * 0.057, crownY - 0.022, z - rake - 0.034]
          join(hub, blade, id === 5 ? 0.047 : 0.024)
          join(blade, fork, 0.033)
        } else {
          const lower = [s * 0.053, r + (hubY - r) * 0.8, z * 0.2]
          const upper = [s * 0.051, r + (seat[1] - r) * 0.71, z * 0.29 + seat[2] * 0.71]
          line(color, 0.031, [hub, lower, pedal], gloss)
          line(color, 0.019, [hub, upper, seat], gloss)
        }
      }
      if (guard) {
        const arc = (x, t) => [x, r + (r + 0.042) * sin(t), z + (r + 0.042) * cos(t)]
        patch(
          seq(15, (u) => [arc(-0.031, 0.17 + u * 2.9), arc(0.031, 0.17 + u * 2.9)]),
          id === 4 ? steel : color,
          gloss,
        )
        for (const s of [-1, 1]) join([s * 0.058, r, z], arc(0.029 * s, isFront ? 0.49 : 2.78), 0.008, steel)
      }
    }
    join(pedal, seat, 0.047)
    join(seat, [0, saddleY, -0.145], 0.03, steel)
    join(fork, head, 0.057)
    join(fork, pedal, barWidth)
    const seatTube = (y) => [0, y, (seat[2] * (y - hubY)) / (seat[1] - hubY)]
    if (id === 0 || id === 4 || id === 7) {
      const arch = [seatTube(0.554), [0, 0.516, 0.048], [0, 0.549, 0.131], head]
      line(color, 0.038, arch, gloss)
    } else if (id === 3 || id === 8) {
      join(seatTube(tube), [0, tube + 0.057, 0.219], 0.052)
      join([0, tube + 0.057, 0.219], head, 0.057)
      box(0, tube + 0.055, 0.212, 0.095, 0.083, 0.079, gunmetal)
    } else join(seatTube(tube), head, 0.039)
    if (id === 5 || id === 7) pad(0, 0.477, 0.133, 0.12, 0.268, 0.167, 0x30353e, -0.681)
    if (id === 6 || id === 7 || id === 1) {
      const y = 2 * r + 0.088
      box(0, y, -rear, 0.269, 0.034, 0.436, id === 7 ? 0x9b754c : gunmetal)
      for (const s of [-1, 1]) {
        join([s * 0.049, r, -rear], [s * 0.101, y, -rear - 0.137], 0.013, steel)
        join([s * 0.101, y, -rear + 0.171], seat, 0.013, steel)
      }
      if (id === 7) pad(0, y + 0.15, -rear - 0.019, 0.327, 0.285, 0.378, 0x554438)
      if (id === 6) for (let s of [-1, 1]) pad(s * 0.142, y - 0.104, -rear, 0.155, 0.305, 0.309, 0xb56740)
    }
    oval(0, saddleY, -0.168, 0.198, 0.083, 0.232, saddle)
    oval(0, saddleY, -0.069, 0.114, 0.061, 0.195, saddle)
    const stem = [0, barY - 0.05, barZ]
    join(head, stem, 0.032, steel)
    for (const s of [-1, 1]) {
      const p = [s * (barX - 0.06), barY, barZ]
      join(stem, p, 0.027, steel)
      join(p, [s * (barX + 0.055), barY, barZ], 0.038, saddle)
      if (id === 9 || id === 2)
        line(ink, 0.031, [
          [s * barX, barY, barZ],
          [s * 0.266, 1.088, 0.47],
          [s * 0.254, 1.01, 0.534],
          [s * 0.254, 0.953, 0.47],
          [s * 0.258, 0.925, 0.374],
        ])
      else join([s * 0.228, barY - 0.01, barZ + 0.01], [s * 0.29, barY - 0.034, barZ + 0.058], 0.014, gunmetal)
      line(ink, 0.006, [p, [s * 0.125, 0.891, 0.523], [0, 0.811, 0.534], fork])
    }
    if (id === 0 || id === 4 || id === 8) {
      const basketColor = id === 4 ? 0xa77440 : gunmetal
      const basket = (size, y) => [
        [size, y, 0.495],
        [size, y, 0.495 + size * 1.52],
        [-size, y, 0.495 + size * 1.52],
        [-size, y, 0.495],
        [size, y, 0.495],
      ]
      for (let j = 0; j <= 5; j++) line(basketColor, 0.011, basket(0.155 + 0.005 * j, 0.764 + j * 0.043))
      for (let i = 0; i < 4; i++) join(basket(0.155, 0.764)[i], basket(0.18, 0.979)[i], 0.012, basketColor)
      box(0, 0.76, 0.592, 0.317, 0.022, 0.26, basketColor)
      join(fork, [0, 0.76, 0.59], 0.025)
      join(stem, [0, 0.936, 0.495], 0.014, steel)
    }
    const basket = [0, 4, 8].includes(id)
    const lamp = basket ? [0, 0.823, 0.789] : [0, 0.81, fore + 0.058]
    join(basket ? [0, 0.765, 0.706] : head, lamp, 0.019, gunmetal)
    oval(...lamp, 0.082, 0.082, 0.106, 0xffe2b1, lens)
    join([0, 0.815, -0.118], [0, 0.815, -0.201], 0.017, gunmetal)
    oval(0, 0.815, -0.201, 0.053, 0.034, 0.046, 0xe23326, lens)

    // Common tangent chain runs, including the wrap around both sprockets.
    const tilt = atan2(hubY - r, rear),
      arc = Math.acos((cogR - ringR) / Math.hypot(hubY - r, rear))
    const link = (y, z, rad, a) => [chainX, y + rad * sin(a), z + rad * cos(a)]
    const run = seq(14, (t) => link(hubY, 0, ringR, tilt - arc + 2 * arc * t))
    run.push(...seq(10, (t) => link(r, -rear, cogR, tilt + arc + 2 * (PI - arc) * t)), run[0])
    line(ink, 0.012, run)
    cylinder(0, hubY, 0, 0.038, 0.098, color)
    cylinder(0, hubY, 0, 0.017, 2 * armX + 0.018, steel)
    part('pedals')
    cylinder(chainX, hubY, 0, ringR, 0.012, gunmetal)
    cylinder(chainX - 0.007, hubY, 0, 0.067, 0.004, chrome)
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4
      cylinder(chainX - 0.011, hubY + sin(a) * 0.045, cos(a) * 0.045, 0.013, 0.005, gunmetal)
    }
    for (const s of [-1, 1]) {
      const p = pedalPoint(s, 0),
        ax = s * armX
      cylinder(ax, hubY, 0, 0.023, 0.024, steel)
      join([ax, hubY, 0], [ax, hubY, p.z], 0.025, steel)
      cylinder((ax + p.x) * 0.5, hubY, p.z, 0.012, abs(p.x - ax) + 0.021, steel)
    }
    for (const s of [-1, 1]) {
      const p = pedalPoint(s, 0)
      part(s > 0 ? 'pedalL' : 'pedalR')
      box(p.x, p.y, p.z, 0.098, padHalf * 2, 0.09, ink)
      for (const i of [-1, 1]) box(p.x, p.y, p.z + i * 0.045, 0.069, 0.013, 0.004, 0xffb643)
    }
    part()
    shade(0, 0, 0.51, 1.86)
  }
  function signs() {
    atlas.fillStyle = '#fbd24f'
    atlas.fillRect(1565, 354, 410, 151)
    atlas.fillStyle = '#162234'
    atlas.textAlign = 'center'
    atlas.font = '900 122px Arial'
    atlas.fillText('TAXI', 1770, 473)
    for (let [i, label, color] of [
      [0, 'P  送迎車', '#2a5591'],
      [1, '07  バス', '#146557'],
      [2, 'TAXI', '#ad7418'],
      [3, 'BIKE', '#206969'],
    ]) {
      const y = 524 + 116 * i
      atlas.fillStyle = color
      atlas.fillRect(1558, y, 470, 111)
      atlas.font = 'bold 79px "Yu Gothic",Arial,sans-serif'
      atlas.fillStyle = '#ffffff'
      atlas.fillText(label, 1793, y + 83, 438)
    }
    atlas.fillStyle = '#16546a'
    atlas.fillRect(1105, 765, 421, 223)
    atlas.font = 'bold 84px "Yu Gothic",Arial,sans-serif'
    atlas.fillStyle = '#fff'
    atlas.fillText('↑ 神戸駅', 1315, 873)
    atlas.font = 'bold 47px Arial'
    atlas.fillText('KOBE STA.', 1315, 941)
  }
  const racks = []
  function street() {
    // Pavement and paint share one continuous road surface in waterside.js.
    for (let x of [91.2, 100.245]) {
      box(x, 0.071, 101.41, 0.337, 0.139, 77.5, 0x9d9994)
    }
    // Northern connection and south tunnel mouth.
    for (let [cx, z, w, base, sgn] of [
      [97.81, 121, 14.37, 0.071, 1],
      [97.955, -74, 3.89, 1.28, -1],
      [94.065, -74, 3.89, 1.28, -1],
    ]) {
      for (const s of [-1, 1]) {
        if (cx === 94.065 && s === 1) continue // shared central pier
        box(cx + s * w * 0.5, base + 2.45, z + sgn * 8.94, 0.57, 4.9, 18.017, 0x747d82)
        for (let i = 0; i < 6; i++) {
          const a = z + sgn * (0.278 + i * 3.24)
          box(cx + s * (w * 0.5 - 0.268), base + 0.92, a, 0.162, 0.902, 0.172, 0xeee8da)
          box(cx + s * (w * 0.5 - 0.294), base + 1.11, a, 0.175, 0.192, 0.198, 0xec8647, lens)
        }
      }
      box(cx, base + 5.02, z + sgn * 8.94, w + 0.621, 0.542, 18.091, 0x94999b)
      box(cx, base + 2.36, z + sgn * 17.845, w - 0.446, 4.921, 0.58, 0x141a20)
      if (sgn > 0) {
        box(100.3, base + 2.598, z + sgn * 8.94, 0.52, 5.17, 18.026, 0x929ca1)
        box(cx, base + 4.923, z - 0.33, w + 0.941, 0.98, 0.472, 0x465159)
        box(cx, base + 4.942, z - 0.59, w + 0.95, 0.25, 0.063, 0x4c9690)
        box(cx, base + 5.43, z - 0.32, w + 0.995, 0.199, 0.774, 0xdde0dd)
        tile(cx, base + 4.95, z - 0.641, 1.841, 0.895, PI, [1111, 771, 409, 211])
        for (let j = 0; j < 6; j++) box(cx, base + 4.638, z + 1 + 2.83 * j, w - 0.943, 0.076, 0.176, 0xffe8b4, lens)
      }
    }
    // Kerbside placards, directional arrows and the bicycle corral.
    for (let [i, mode] of ['car', 'bus', 'taxi', 'bike'].entries()) {
      const x = mode === 'bike' ? 110.81 : 105.97,
        z = stops[mode][1] + (mode === 'bike' ? 1.244 : 1.092)
      line(gunmetal, 0.068, [
        [x, 0.026, z],
        [x, 2.376, z],
      ])
      box(x, 0.099, z, 0.217, 0.195, 0.217, ink)
      box(x, 2.244, z, 0.06, 0.288, 0.941, 0x263639)
      for (let s of [-1, 1]) tile(x + s * 0.032, 2.247, z, 0.899, 0.221, s * HALF, [1562, 527 + i * 116, 462, 104])
      box(x, 1.601, z, 0.041, 0.476, 0.361, 0xf4e8d5)
      for (let j = 0; j < 7; j++)
        box(x - 0.023, 1.794 - 0.055 * j, z, 0.015, 0.014, 0.281, j === 0 ? 0x1d5847 : 0x9b9894)
      obstacles.push([x - 0.155, x + 0.155, z - 0.146, z + 0.146])
    }
    for (let i = 0; i < 5; i++) {
      const x = 111.07,
        z = 31.22 + 1.21 * i
      line(ink, 0.055, [
        [x - 0.47, 0.012, z - 0.308],
        [x - 0.47, 0.654, z - 0.308],
        [x + 0.526, 0.654, z - 0.308],
        [x + 0.526, 0.012, z - 0.308],
      ])
      if (i === 3) continue
      racks.push({ x, z, id: (2 * i + 4) % 10 })
    }
    obstacles.push([109.94, 112.28, 30.49, 36.62])
  }
  function flush(data, container) {
    for (const [material, b] of data) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(b.normals, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
      if (material.map) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      g.setIndex(b.index)
      const o = new T.Mesh(g, material)
      o.castShadow = material === hard || material === gloss
      o.receiveShadow = material === fabric
      container.add(o)
    }
    data.clear()
  }
  const lettering = texture(atlas.canvas)
  labels.map = lettering
  digital.map = lettering
  signs()
  // Draw the plate and stop atlas once. Each mesh subsequently references its own tile.
  for (let i = 0; i < 10; i++) paintPlate(i, i === 9)
  shuttleText()
  origin.identity()
  street()
  flush(bins, group)
  function makeUnit(model) {
    const root = new T.Group(),
      body = new T.Group()
    root.name = 'Meriken / ' + (model.taxi ? 'taxi' : model.type) + ' ' + model.id
    root.add(body)
    dynamic = true
    rotary = []
    pages = new Map()
    part()
    const bus = model.type === 'bus',
      bike = model.type === 'bike'
    let pivot
    if (bus) {
      shuttle(model)
      body.scale.set(model.sx, model.sy, model.sz)
    } else if (bike) bicycle(model)
    else pivot = automobile(model.id % 9, model).pivot
    const parts = {}
    for (const [name, page] of pages) {
      const node = (parts[name] = new T.Group())
      node.name = name
      flush(page, node)
      body.add(node)
    }
    function centre(node, p) {
      node.position.copy(p)
      for (const o of node.children) o.position.copy(p).negate()
    }
    const axles = rotary.map((record) => {
      const object = parts[record.name]
      centre(object, v(0, record.y, record.z))
      return { ...record, object }
    })
    if (parts.door && !model.van) centre(parts.door, pivot)
    if (parts.ownerDoor) centre(parts.ownerDoor, v(-model.hw + 0.044, 0, model.len - model.hood))
    const lights = model.privateCar ? parts.body.children.filter((mesh) => mesh.material === lens) : []
    if (parts.pedals) {
      centre(parts.pedals, v(0, bikeFit.hubY, 0))
      centre(parts.pedalL, v().copy(pedalPoint(1, 0)))
      centre(parts.pedalR, v().copy(pedalPoint(-1, 0)))
    }
    const aperture = parts.door && rearDoor(model)
    dynamic = false
    bins = new Map()
    pages = null
    return {
      root,
      animate(z, open, count, phase, hold, job, time) {
        for (const axle of axles) axle.object.rotation.x = z / (axle.r * (model.sy || 1))
        if (parts.door) {
          if (model.van)
            parts.door.position.set(0.243 * min(1, 4 * open), 0, (aperture.back - aperture.front) * open * open)
          else parts.door.rotation.y = -1.286 * open
        }
        if (parts.fold0) {
          const angle = 1.394 * open
          for (let j = 0; j < 4; j++) {
            const leaf = parts['fold' + j],
              sign = j < 2 ? 1 : -1
            leaf.rotation.y = (j % 2 ? -1 : 1) * angle * sign + (sign < 0 ? PI : 0)
            leaf.position.set(
              1.225 + (j % 2 ? 0.307 * sin(angle) : 0),
              0,
              4.29 - sign * (0.614 - (j % 2) * 0.307 * cos(angle)),
            )
          }
          parts.boardingStep.position.x = 0.333 * open
          parts.boardingStep.visible = open > 0.005
        }
        if (parts.pedals) {
          parts.pedals.rotation.x = phase
          parts.pedalL.position.copy(pedalPoint(1, phase))
          parts.pedalR.position.copy(pedalPoint(-1, phase))
        }
        if (parts.ownerDoor) {
          parts.ownerDoor.rotation.y = 0.625 * open
          for (const lamp of lights) lamp.visible = job.engine
          parts.brake.visible = job.engine && job.braking
          parts.indicators.visible = job.engine && job.signalling && time % 0.78 < 0.39
          return
        }
        if (parts.brake) parts.brake.visible = !!job.braking || (time >= job.at - job.period && time < job.out)
        if (parts.indicators)
          parts.indicators.visible =
            time >= job.at - 0.75 && time < job.out + 0.28 && (time - job.at + 0.75) % 0.78 < 0.39
      },
    }
  }
  const rentals = racks.map(({ x, z, id }) => {
    const unit = makeUnit(modelFor('bike', id))
    unit.root.position.set(x, 0.006, z)
    unit.root.rotation.y = HALF
    unit.dock = unit.root.position.clone()
    unit.rack = true
    group.add(unit.root)
    return unit
  })
  const parking = makeParking(group, makeUnit, seed)
  const dispatch = fleetFlow(group, makeUnit, parking.collides)
  let service
  return {
    rentals,
    group,
    obstacles,
    ...dispatch,
    makeUnit,
    setPierService(value) {service = value},
    operator: i => i >= 6 && service ? service.driver(i) : dispatch.operator(i),
    parking,
    reset() {
      dispatch.reset()
      parking.reset()
    },
    step(dt) {
      dispatch.tick(dt)
      parking.tick(dt)
      service?.step(dt)
    },
    traffic(...args) {
      dispatch.traffic(...args)
      parking.traffic(...args)
      service?.traffic(...args)
    },
    reserved: (id) => dispatch.reserved(id) || parking.owns(id),
    cabin: (id) => dispatch.cabin(id) || parking.cabin(id),
    collides: (...args) => dispatch.collides(...args) || parking.collides(...args) || !!service?.collides(...args),
    update(t, dt, day, camera, show) {
      daylight.value = day
      lens.color.setScalar(0.77 + 1.35 * (1 - day))
      digital.color.setScalar(0.98 + 0.56 * (1 - day))
      // The transport clock steps with pedestrians inside life.update().
    },
  }
}
