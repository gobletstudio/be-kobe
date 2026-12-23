import * as T from 'three'
import { souvenirDisplay } from './souvenir-display.js'
import { ao, canvas, texture, planeUV, randomize, materialMap } from './surfaces.js'
import { copyArea } from './raster.js'

export function makeCafe() {
  const group = new T.Group(),
    rng = randomize(60206)
  group.name = 'Waterfront coffee terrace and mosaic sculpture'
  // These are walking clearances, including the position of the viewer's near plane.
  // The entrance and the aisle leading to the till must remain open on the 60 cm NPC grid.
  const obstacles = [
    [50.65, 56.66, 18.73, 31.45],
    [50.86, 55.89, 18.31, 18.77],
    [59.52, 66.52, 24.52, 27.48],
    [42.05, 51.08, 29.35, 31.72],
    [42.02, 42.6, 22.24, 29.78],
    [42.14, 45.84, 22.22, 22.81],
    [47.38, 50.99, 22.22, 22.81],
    [43.42, 49.98, 26.81, 29.55],
    [49.72, 50.98, 22.61, 28.11],
    [49.88, 50.96, 20.22, 22.63],
    [40.16, 42.34, 29.71, 30.73],
    [39.96, 40.98, 19.12, 20.05],
    [45.08, 45.68, 19.1, 19.73],
    [50.19, 50.97, 19.06, 19.77],
    [40.05, 40.69, 23.46, 24.1],
    [40.05, 40.69, 30.2, 30.85],
  ]
  const choose = (arr) => arr[(rng() * arr.length) | 0]
  const one = new T.Object3D(),
    boxGeo = new T.BoxGeometry().toNonIndexed()
  const cylinderGeo = new T.CylinderGeometry(1, 1, 1, 20).toNonIndexed()
  const bud = new T.IcosahedronGeometry(1, 0)
  const ground = new T.MeshLambertMaterial({ vertexColors: true })
  const lights = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffca81 })
  const glass = new T.MeshPhongMaterial({
    color: 0x9bbacc,
    vertexColors: true,
    transparent: true,
    opacity: 0.109,
    side: T.DoubleSide,
    depthWrite: false,
    specular: 0x9da8b0,
    shininess: 70,
  })
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
      float high=smoothstep(-.035,.56,dir.y);
      vec3 pane=mix(vec3(.07,.096,.081),vec3(.46,.72,.89),high);
      outgoingLight=outgoingLight*.56+pane*(.14+.65*min(1.,length(outgoingLight)));
      diffuseColor.a+=.17*edge+.038*high;
      #include <opaque_fragment>`,
    )
  }
  const dusk = { value: 0 },
    power = { value: 1 }
  function warmInterior(shader) {
    shader.uniforms.cabinDusk = dusk
    shader.uniforms.cabinPower = power
    shader.vertexShader =
      'varying vec3 cabinPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cabinPoint=position;')
    shader.fragmentShader =
      'uniform float cabinDusk,cabinPower;varying vec3 cabinPoint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=cabinPoint;
      float indoor=smoothstep(22.32,22.78,p.z)*smoothstep(42.,42.61,p.x)*(1.-smoothstep(50.72,51.2,p.x))*(1.-smoothstep(29.42,30.4,p.z))*(1.-smoothstep(3.7,4.2,p.y));
      vec2 d=vec2((p.x-41.1)/1.5,(p.z-26.56)/7.);
      float awning=max(1.-smoothstep(.35,1.,dot(d,d)), (1.-smoothstep(21.1,23.35,p.z))*(1.-smoothstep(50.86,52.,p.x)));
      float cone=exp(-1.1*pow(1.-abs(sin(p.x*1.378)),2.));
      float lit=(.225+.165*cone+.30*smoothstep(26.,29.44,p.z))*indoor+(.068+.18*cone)*awning*step(p.y,3.7);
      // Warm pools under individual pendants, with broader and softer falloff at floor level.
      float dx=p.x-clamp(44.2+1.4*floor((p.x-43.5)/1.4),44.2,49.8);
      vec2 counter=vec2(dx,p.z-26.698),seat=vec2(min(abs(p.x-44.013),abs(p.x-48.4)),p.z-24.051);
      float spread=.15+max(0.,2.62-p.y)*.32;
      lit+=indoor*(1.-smoothstep(2.3,2.6,p.y))*.68*exp(-min(dot(counter,counter),dot(seat,seat))/(spread*spread));
      // Reflected light under the park-side timber eave.
      float backlight=smoothstep(30.96,31.09,p.z)*smoothstep(42.,42.43,p.x)*(1.-smoothstep(50.75,51.3,p.x));
      lit+=backlight*(.09+.29*smoothstep(0.,3.3,p.y))*(1.-smoothstep(3.37,3.52,p.y));
      float ao=.69+.31*smoothstep(.26,.73,p.y);
      float lampFactor=(.54+.54*cabinDusk)*cabinPower;
      vec3 shop=outgoingLight*mix(1.,.53+.30*cabinPower,indoor)+diffuseColor.rgb*vec3(1.22,.78,.51)*lit*lampFactor;
      // Roll off the brightest counter surfaces before the post-process bloom.
      outgoingLight=ao*shop/(vec3(1.)+shop*indoor*vec3(.42,.41,.34));
      #include <opaque_fragment>`,
      )
  }
  ground.onBeforeCompile = warmInterior
  const batches = new Map()
  let active = batches
  // Keep the moving assemblies separate from the building's static batches.
  function assembly(name, build) {
    const target = new T.Group()
    target.name = name
    active = new Map()
    build()
    compile(target, active)
    active = batches
    group.add(target)
    return target
  }
  const colors = new Map(),
    point = new T.Vector3(),
    normal = new T.Vector3()
  function put(geo, mat, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!active.has(mat)) active.set(mat, { xyz: [], n: [], uv: [], rgb: [] })
    const batch = active.get(mat)
    one.position.set(x, y, z)
    one.scale.set(w, h, d)
    one.rotation.set(rx, ry, rz)
    one.updateMatrix()
    const nm = new T.Matrix3().getNormalMatrix(one.matrix)
    if (!colors.has(col)) colors.set(col, new T.Color(col))
    const color = colors.get(col)
    const { position: p, normal: n, uv } = geo.attributes
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(one.matrix)
      normal.fromBufferAttribute(n, i).applyMatrix3(nm).normalize()
      batch.xyz.push(point.x, point.y, point.z)
      batch.n.push(normal.x, normal.y, normal.z)
      batch.rgb.push(color.r, color.g, color.b)
      batch.uv.push(uv.getX(i), uv.getY(i))
    }
  }
  const box = (c, ...a) => put(boxGeo, ground, c, ...a)
  const tube = (c, x, y, z, r, h, mat = ground) => put(cylinderGeo, mat, c, x, y, z, r, h, r)
  const emit = (...a) => put(boxGeo, lights, 0xfff2c8, ...a)
  const metal = 0x253133,
    wood = 0xb68350,
    ivory = 0xffefd4,
    oak = 0xab6540,
    brass = 0xd8ad69,
    black = 0x181d1f,
    green = 0x175445
  const pi = Math.PI,
    V = (...args) => new T.Vector3(...args)
  const quad = new T.PlaneGeometry().toNonIndexed(),
    stem = new T.CylinderGeometry(1, 1, 1, 7).toNonIndexed()
  const orb = new T.SphereGeometry(1, 8, 5).toNonIndexed(),
    disk = new T.CircleGeometry(1, 24).toNonIndexed()
  const cone = new T.CylinderGeometry(0.36, 1, 1, 16).toNonIndexed(),
    ceramicCup = new T.CylinderGeometry(1, 0.73, 1, 16).toNonIndexed()
  function rod(color, a, b, r, m = ground) {
    const from = V(...a),
      to = V(...b),
      mid = from.clone().lerp(to, 0.5),
      dir = to.sub(from)
    const angles = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()),
    )
    put(stem, m, color, mid.x, mid.y, mid.z, r, dir.length(), r, angles.x, angles.y, angles.z)
  }
  function pane(x, y, z, w, h, ry = 0) {
    put(quad, glass, 0xe5fcff, x, y, z, w, h, 1, 0, ry)
  }
  const boards = materialMap(
    1024,
    (c) => {
      c.fillStyle = '#482d24'
      c.fillRect(0, 0, 1024, 1024)
      for (let j = 0; j < 22; j++) {
        const h = 1024 / 22,
          ss = j * h + 0.72,
          edge = choose(['#ad714b', '#b16e40', '#a7653d', '#ba7446', '#af704a'])
        c.fillStyle = edge
        c.fillRect(0, ss, 1024, h - 1.61)
        c.fillStyle = '#d3915f'
        c.fillRect(0, ss, 1024, 1)
        const k = rng() * 820 + 103
        for (let l = 0; l < 34; l++) {
          const y = ss + 1 + rng() * (h - 3)
          c.beginPath()
          c.moveTo(0, y)
          for (let i = 0; i < 1025; i += 4)
            c.lineTo(
              i,
              y +
                Math.cos(i * 0.031 + y) * 0.68 +
                0.65 * rng() +
                3.7 *
                  Math.exp(-((i - k) ** 2 + 0.4 * (y - ss - h * 0.5) ** 2) / 500) *
                  Math.sin((y - ss - h * 0.5) * 0.18),
            )
          c.lineWidth = rng() + 0.17
          c.strokeStyle = rng() < 0.52 ? 'rgba(47,19,8,.24)' : 'rgba(255,208,147,.21)'
          c.stroke()
        }
        if (j % 3 === 1) {
          c.fillStyle = '#603425'
          c.fillRect(k, ss, 1.6, h)
        }
      }
    },
    18,
  )
  const timber = new T.MeshLambertMaterial({ map: boards, vertexColors: true })
  timber.onBeforeCompile = warmInterior
  function panel(x, y, z, w, h, d, s = 0.2, c = 0xffffff, ry = 0) {
    const g = planeUV(new T.BoxGeometry(w, h, d).toNonIndexed(), s)
    put(g, timber, c, x, y, z, 1, 1, 1, 0, ry)
    g.dispose()
  }
  const mat = materialMap(
    768,
    (c) => {
      c.fillStyle = '#452f26'
      c.fillRect(0, 0, 768, 768)
      for (let j = 0; j <= 12; j++)
        for (let i = 0; i <= 12; i++) {
          if ((i + j) % 2) continue
          const x = i * 64,
            y = j * 64
          const cut = c.createLinearGradient(x - 64, y - 64, x + 64, y + 64)
          cut.addColorStop(0, choose(['#876756', '#735946', '#825e4f', '#886452', '#755047', '#966c52']))
          cut.addColorStop(1, choose(['#4d3c35', '#64473e', '#72574b', '#594339']))
          c.beginPath()
          c.moveTo(x, y - 63)
          c.lineTo(x + 63, y)
          c.lineTo(x, y + 63)
          c.lineTo(x - 63, y)
          c.closePath()
          c.fillStyle = cut
          c.fill()
          c.lineWidth = 1.55
          c.strokeStyle = 'rgba(47,25,15,.55)'
          c.stroke()
          c.beginPath()
          c.moveTo(x + 61, y)
          c.lineTo(x, y + 61)
          c.lineTo(x - 61, y)
          c.strokeStyle = 'rgba(245,192,132,.35)'
          c.stroke()
        }
    },
    18,
  )
  const brown = new T.MeshStandardMaterial({
    map: mat,
    bumpMap: mat,
    bumpScale: 0.013,
    roughness: 0.64,
    vertexColors: true,
  })
  function tileBox(x, y, z, w, h, d) {
    const g = planeUV(new T.BoxGeometry(w, h, d).toNonIndexed(), 0.273)
    put(g, brown, 0xffffff, x, y, z, 1, 1, 1)
    g.dispose()
  }
  // Type is drawn on a single sign sheet, including menus visible through the glazing.
  const c = canvas(2048),
    sheet = new T.MeshBasicMaterial({ map: texture(c.canvas), vertexColors: true, transparent: true, alphaTest: 0.4 })
  const cream = '#fff1d6',
    pine = '#183e35',
    honey = '#e3b876',
    paper = '#f7e9cd'
  function label(x, y, text, size, font = 'Georgia', color = cream, weight = 'normal', align = 'center') {
    c.font = weight + ' ' + size + 'px ' + font + ',sans-serif'
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(text, x, y)
  }
  function rect(x, y, w, h, col) {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  function row(x, y, w) {
    rect(x, y, w, 2, honey)
  }
  function print(sx, sy, w, h, x, y, z, width, height, angle = pi, tilt = 0) {
    const g = quad.clone(),
      uv = g.attributes.uv
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, (sx + 1 + uv.getX(j) * (w - 2)) / 2048, 1 - (sy + 1 + (1 - uv.getY(j)) * (h - 2)) / 2048)
    put(g, sheet, 0xffffff, x, y, z, width, height, 1, tilt, angle)
    g.dispose()
  }
  label(1024, 96, 'H A R B O R   C O F F E E', 132, 'Georgia', cream, 'bold')
  const brand = (x, y, z, w, a = pi) => print(0, 0, 2048, 192, x, y, z, w, w * 0.094, a)
  const lists = [
    ['COFFEE', 'House Blend', 'Port Roast', 'Café Latte', 'Espresso', 'Cold Brew'],
    ['KOBE SPECIAL', 'Shio Caramel', 'Lemon Float', 'Matcha Latte', 'Chai Milk', 'Yuzu Soda'],
    ['BAKERY', 'Croissant', 'Cheese Tart', 'Chocolat', 'Toast Set', 'Kobe Pudding'],
  ]
  for (let i = 0; i < 3; i++) {
    const X = i * 680
    rect(X, 200, 676, 380, '#192c26')
    label(X + 338, 256, lists[i][0], 43, 'Georgia', honey)
    row(X + 39, 292, 598)
    lists[i].slice(1).forEach((name, k) => {
      label(X + 62, 328 + 52 * k, name, 35, 'Arial', paper, 'normal', 'left')
      label(
        X + 625,
        328 + 52 * k,
        '¥ ' +
          [
            [450, 520, 560, 410, 540],
            [580, 590, 620, 580, 550],
            [340, 490, 450, 710, 540],
          ][i][k],
        33,
        'Arial',
        paper,
        'normal',
        'right',
      )
    })
  }
  function bayArt(x, y, w, h, background) {
    c.save()
    c.translate(x, y)
    c.scale(w / 900, h / 700)
    rect(0, 0, 900, 700, background)
    c.fillStyle = '#f5b869'
    c.beginPath()
    c.arc(578, 280, 149, 0, pi * 2)
    c.fill()
    for (let j = 0; j < 3; j++) {
      c.beginPath()
      c.moveTo(0, 398)
      for (let k = 0; k <= 900; k += 5)
        c.lineTo(k, 274 + j * 48 + 45 * Math.sin(k * 0.008 + 2 * j) + 11 * Math.cos(k * 0.021 - 2 * j))
      c.lineTo(900, 700)
      c.lineTo(0, 700)
      c.fillStyle = ['#96b7ae', '#508b84', '#204e4c'][j]
      c.fill()
    }
    for (let j = 0; j < 95; j++) {
      const x = rng() * 839,
        y = 445 + rng() * 240
      rect(x, y, 15 + rng() * 41, 2, j % 9 ? '#6d9c94' : '#e1b278')
    }
    for (let k = 0; k <= 9; k++) {
      const a = 187 + k * 9
      c.beginPath()
      c.moveTo(182 + k * 10, 94)
      c.quadraticCurveTo(312 - k * 17, 248, 145 + k * 19, 417)
      c.lineWidth = 5
      c.strokeStyle = '#c95439'
      c.stroke()
    }
    rect(170, 83, 119, 28, '#ce563a')
    rect(181, 66, 96, 16, '#983c2c')
    rect(226, 29, 5, 37, '#cd563c')
    c.beginPath()
    c.moveTo(349, 400)
    c.quadraticCurveTo(407, 392, 473, 212)
    c.quadraticCurveTo(499, 385, 644, 400)
    c.fillStyle = paper
    c.fill()
    c.restore()
  }
  bayArt(0, 590, 900, 700, '#fbe8c5')
  label(450, 1120, 'K O B E    H A R B O R', 47, 'Georgia')
  label(450, 1191, 'MERIKEN PARK      •      COFFEE ROASTERS', 24, 'Arial')
  rect(930, 590, 548, 780, pine)
  label(1204, 665, 'HARBOR', 55, 'Georgia', honey, 'bold')
  label(1204, 721, 'C O F F E E   &   B A K E S', 22, 'Arial')
  row(978, 760, 450)
  label(1204, 828, 'Today’s special', 44, 'Georgia')
  c.fillStyle = '#f5ce8c'
  c.beginPath()
  c.ellipse(1202, 998, 156, 67, 0, 0, 2 * pi)
  c.fill()
  c.fillStyle = cream
  c.beginPath()
  c.roundRect(1091, 887, 202, 128, 46)
  c.fill()
  c.strokeStyle = cream
  c.lineWidth = 15
  c.beginPath()
  c.arc(1291, 946, 41, -1.4, 1.5)
  c.stroke()
  c.fillStyle = '#8e532a'
  c.beginPath()
  c.ellipse(1192, 903, 89, 19, 0, 0, 2 * pi)
  c.fill()
  label(1204, 1118, 'SEA SALT LATTE', 34, 'Arial')
  label(1204, 1185, '¥ 580', 47, 'Georgia', honey)
  row(978, 1242, 450)
  label(1204, 1298, 'TAKE OUT    /    HARBOR BLEND', 22, 'Arial')
  rect(1500, 890, 540, 477, '#ead5ac')
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#854632', '#2c6253', '#ba7950'][i]
    c.beginPath()
    c.ellipse(1636 + i * 130, 1062, 74, 110, i * 0.6 - 0.65, 0, 2 * pi)
    c.fill()
    c.strokeStyle = paper
    c.lineWidth = 6
    c.beginPath()
    c.moveTo(1580 + i * 140, 996)
    c.quadraticCurveTo(1636 + i * 130, 1070, 1692 + i * 120, 1132)
    c.stroke()
  }
  label(1770, 1236, 'KOBE ROAST', 54, 'Georgia', pine, 'bold')
  label(1770, 1314, 'S I N G L E   O R I G I N', 28, 'Arial', pine)
  rect(0, 1390, 2048, 640, pine)
  label(1024, 1554, 'H A R B O R    C O F F E E', 126, 'Georgia', cream, 'bold')
  row(190, 1691, 1668)
  label(1024, 1825, '神 戸 港 珈 琲 店', 78, '"Yu Gothic"', honey)
  label(1024, 1952, 'M E R I K E N    P A R K      /      R O A S T E R S    &    B A K E S', 37, 'Arial')
  // Product sleeves, pastry cards and till display use one shared print sheet.
  const paperArt = canvas(1536, 1536)
  const brandPrint = new T.MeshBasicMaterial({ map: texture(paperArt.canvas) })
  function card(sx, sy, w, h, x, y, z, width, height, angle = pi, tilt = 0) {
    const g = quad.clone(),
      uv = g.attributes.uv
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, (sx + 2 + uv.getX(j) * (w - 4)) / 1536, 1 - (sy + 2 + (1 - uv.getY(j)) * (h - 4)) / 1536)
    put(g, brandPrint, 0xffffff, x, y, z, width, height, 1, tilt, angle)
    g.dispose()
  }
  function caption(x, y, msg, sz, color = pine, face = 'Georgia', weight = 'bold') {
    paperArt.font = weight + ' ' + sz + 'px ' + face + ',sans-serif'
    paperArt.fillStyle = color
    paperArt.textAlign = 'center'
    paperArt.textBaseline = 'middle'
    paperArt.fillText(msg, x, y)
  }
  function plate(x, y, w, h, color) {
    paperArt.fillStyle = color
    paperArt.fillRect(x, y, w, h)
  }
  const roastNames = ['Port Blend', 'Colombia', 'Ethiopia', 'Sumatra']
  const inks = ['#204d46', '#913e2a', '#446b8b', '#664762']
  const parchment = '#f4e7c6'
  for (let i = 0; i < 4; i++) {
    const X = 384 * i,
      K = X + 192
    plate(X, 0, 384, 512, parchment)
    caption(K, 49, 'H A R B O R   C O F F E E', 23, inks[i])
    copyArea(paperArt, c.canvas, 2048, 2048, 0, 590, 900, 544, X + 19, 86, 346, 206)
    plate(X + 19, 291, 346, 57, inks[i])
    caption(K, 322, '0' + (i + 1) + '    /    K O B E', 27, cream)
    caption(K, 398, roastNames[i], 48, inks[i])
    caption(
      K,
      464,
      ['HOUSE BLEND', 'HONEY   /   NUT', 'BERGAMOT   /   TEA', 'SPICES   /   COCOA'][i] + '     200g',
      19,
      inks[i],
      'Arial',
    )
    plate(X, 524, 384, 150, pine)
    caption(K, 572, ['クロワッサン', 'チーズタルト', 'ショコラ', 'プリン'][i], 38, cream, '"Yu Gothic"')
    caption(K, 633, '¥ ' + [340, 490, 450, 540][i], 38, honey)
    plate(X, 689, 384, 106, inks[i])
    caption(K, 746, roastNames[i] + '    ¥' + [1280, 1420, 1380, 1440][i], 35, cream)
  }
  plate(0, 810, 768, 512, '#18453d')
  caption(384, 897, 'H A R B O R     C O F F E E', 38, cream)
  plate(61, 951, 646, 3, honey)
  caption(384, 1041, 'ご 注 文 は こ ち ら', 57, cream, '"Yu Gothic"')
  caption(384, 1139, 'ORDER   HERE', 36, honey)
  caption(384, 1253, '店内   /   お持ち帰り', 32, cream, '"Yu Gothic"')
  plate(784, 810, 752, 280, '#214239')
  caption(1160, 887, 'コ ー ヒ ー 豆', 59, cream, '"Yu Gothic"')
  caption(1160, 1007, 'B E A N S     •     2 0 0  g', 45, honey)
  plate(784, 1100, 752, 280, '#214239')
  caption(1160, 1180, 'コ ー ヒ ー 器 具', 59, cream, '"Yu Gothic"')
  caption(1160, 1302, 'B R E W     A T     H O M E', 42, honey)
  plate(0, 1400, 1536, 136, pine)
  caption(768, 1472, 'H A R B O R    C O F F E E     /     K O B E', 54, cream)
  // Curved terrace edge wrapping from the garden to the waterfront.
  const leafmat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const leaf = new T.BufferGeometry()
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0, -1, 0.56, 0.29, 0, 0.99, 1, 0, 0.99, 1, 1, 0.56, 0.29, 0, 0, 0], 3),
  )
  leaf.setAttribute('uv', new T.Float32BufferAttribute([0.5, 0, 0, 0.5, 0.5, 1, 0.5, 1, 1, 0.5, 0.5, 0], 2))
  leaf.computeVertexNormals()
  function shrub(x, y, z, w, h, d) {
    box(0x49443c, x, y + 0.158, z, w, 0.316, d)
    box(0x292e29, x, y + 0.32, z, w + 0.025, 0.046, d + 0.03)
    for (let j = 0; j < 4; j++) box(0x976846, x, y + 0.05 + 0.075 * j, z, w + 0.008, 0.054, d + 0.008)
    for (let i = 0, n = Math.ceil(Math.max(w, d) / 0.134); i < n; i++) {
      let dx = x + w * (w > d ? (i + 0.5) / n - 0.5 : (rng() - 0.5) * 0.67),
        dz = z + d * (w > d ? (rng() - 0.5) * 0.69 : (i + 0.5) / n - 0.5)
      const ht = h * (0.54 + 0.46 * rng())
      for (let j = 0; j < 15; j++) {
        let a = j * 2.399 + i,
          b = ht * (0.45 + rng() * 0.5)
        put(
          leaf,
          leafmat,
          choose([0x34532a, 0x56773e, 0x436428, 0x799540, 0x829f57, 0x92a254, 0x507440]),
          dx,
          y + 0.31,
          dz,
          0.052 + rng() * 0.038,
          b,
          0.12 + 0.17 * rng(),
          0,
          a,
          0,
        )
      }
      if (i % 3 === 1)
        for (let j = 0; j < 4; j++)
          put(
            bud,
            ground,
            choose([0xffefd9, 0xfae3ab, 0xffc38f]),
            dx + rng() * 0.08,
            y + 0.29 + ht * 0.87 + rng() * 0.05,
            dz + rng() * 0.063,
            0.045,
            0.037,
            0.048,
          )
    }
  }
  function pot(x, y, z, scale) {
    put(ceramicCup, ground, 0xc59a6a, x, y + 0.14 * scale, z, 0.17 * scale, 0.28 * scale, 0.17 * scale)
    tube(0x503f2b, x, y + 0.276 * scale, z, 0.154 * scale, 0.02 * scale)
    for (let j = 0; j < 31; j++)
      put(
        leaf,
        leafmat,
        choose([0x61773a, 0x86a055, 0x3b632b, 0x72933f]),
        x,
        y + 0.263 * scale,
        z,
        0.055 * scale,
        scale * (0.13 + rng() * 0.38),
        scale * (0.095 + 0.22 * rng()),
        0,
        j * 2.399,
        0,
      )
  }
  function glassWall(x1, z1, x2, z2, y0, y1, n) {
    const len = Math.hypot(x2 - x1, z2 - z1),
      a = Math.atan2(z1 - z2, x2 - x1)
    const x = (x1 + x2) * 0.5,
      z = (z1 + z2) * 0.5
    pane(x, (y0 + y1) * 0.5, z, len, y1 - y0, a)
    for (let i = 0; i <= n; i++)
      box(metal, x1 + ((x2 - x1) * i) / n, (y0 + y1) * 0.5, z1 + ((z2 - z1) * i) / n, 0.074, y1 - y0, 0.074, 0, a)
    for (const y of [y0, y1, y1 - 0.58]) box(metal, x, y, z, len + 0.05, 0.065, 0.092, 0, a)
  }
  // Plinth and timber decking.
  box(0x514b45, 48, 0.133, 25, 16, 0.16, 12)
  panel(48, 0.227, 25, 15.975, 0.046, 11.975, 0.279)
  for (const [x, z, w, d] of [
    [46.5, 18.84, 2.27, 0.35],
    [39.83, 26.8, 0.34, 1.55],
  ])
    panel(x, 0.105, z, w, 0.11, d, 0.3)
  // Main timber frontage and the faceted bronze core.
  tileBox(53.4, 3.923, 24.98, 4.98, 7.38, 11.91)
  tileBox(46.57, 1.976, 30.26, 8.85, 3.484, 1.22)
  // Rounded glazing at the outer corner of the second floor.
  const corners = [
    [50.94, 24.11],
    [43.58, 24.11],
  ]
  for (let k = 1; k <= 7; k++) {
    const a = (k * pi) / 14
    corners.push([43.58 - 1.56 * Math.sin(a), 25.67 - 1.56 * Math.cos(a)])
  }
  corners.push([42.02, 30.95])
  const plan = new T.Shape(corners.concat([[50.94, 30.95]]).map(([x, z]) => new T.Vector2(x, -z)))
  function sweep(y, h, m, col) {
    let g = new T.ExtrudeGeometry(plan, { depth: h, bevelEnabled: false, steps: 1 }).rotateX(-pi / 2)
    put(planeUV(g, 0.273), m, col, 0, y, 0, 1, 1, 1)
    g.dispose()
  }
  sweep(5.982, 1.61, brown, 0xffffff)
  sweep(7.592, 0.101, ground, metal)
  sweep(4.16, 0.22, ground, 0x6e4634)
  for (let j = 1; j < corners.length; j++) {
    const [x, z] = corners[j - 1],
      [X, Z] = corners[j]
    glassWall(x, z, X, Z, 4.328, 5.996, Math.ceil(Math.hypot(X - x, Z - z) / 1.12))
    const theta = Math.atan2(z - Z, X - x),
      w = Math.hypot(X - x, Z - z)
    box(brass, (x + X) / 2, 6.055, (z + Z) / 2, w + 0.014, 0.061, 0.131, 0, theta)
    box(metal, (x + X) / 2, 7.576, (z + Z) / 2, w + 0.014, 0.074, 0.122, 0, theta)
  }
  // Distinct set-back floor with transparent garden railings.
  box(0xe8dcc6, 45.86, 3.857, 26.55, 10.24, 0.635, 8.83)
  box(0x403b35, 45.86, 4.194, 26.55, 10.26, 0.071, 8.84)
  panel(45.87, 4.26, 26.55, 10.2, 0.073, 8.81, 0.24)
  box(0x292827, 53.435, 7.634, 24.988, 5.09, 0.102, 12.004)
  for (let j = 0; j < 6; j++) box(0x827564, 53.43, 7.714, 20.04 + j * 1.993, 4.82, 0.065, 1.968)
  // Copper standing seams and two narrow roof lanterns on the park wing.
  for (let j = 0; j < 19; j++) {
    const x = 42.27 + j * 0.465,
      front = x < 43.58 ? 25.67 - Math.sqrt(1.56 ** 2 - (x - 43.58) ** 2) : 24.11
    box(0x394643, x, 7.704, (front + 30.94) * 0.5, 0.028, 0.028, 30.94 - front)
  }
  for (const x of [44.61, 48.243]) {
    box(0x69635e, x, 7.781, 28.685, 2.71, 0.165, 1.749)
    box(0x708c97, x, 7.944, 28.685, 2.613, 0.129, 1.634, -0.089)
    for (let j = -2; j <= 2; j++) box(metal, x + 0.65 * j, 7.992, 28.685, 0.044, 0.089, 1.677, -0.089)
    for (let s of [-1, 1]) box(metal, x, 7.996 + 0.074 * s, 28.685 + 0.821 * s, 2.671, 0.073, 0.052)
  }
  for (const [xa, za, xb, zb, n] of [
    [40.84, 22.24, 50.94, 22.24, 11],
    [40.84, 22.24, 40.84, 30.86, 9],
    [40.84, 30.86, 42, 30.86, 2],
  ]) {
    const w = Math.hypot(xa - xb, za - zb),
      a = Math.atan2(za - zb, xb - xa)
    pane((xa + xb) * 0.5, 4.813, (za + zb) * 0.5, w, 1.04, a)
    for (let i = 0; i <= n; i++)
      box(metal, xa + ((xb - xa) * i) / n, 4.819, za + ((zb - za) * i) / n, 0.032, 1.1, 0.032)
    box(0x776342, (xa + xb) / 2, 5.35, (za + zb) / 2, w, 0.052, 0.069, 0, a)
  }
  shrub(45.9, 4.28, 22.62, 9.72, 0.37, 0.4)
  shrub(41.18, 4.28, 26.87, 0.38, 0.44, 7.33)
  panel(46.63, 5.143, 29.94, 8.67, 1.813, 0.115, 0.19)
  for (let k = 0; k < 5; k++) {
    box(0x986746, 43.22 + 1.55 * k, 4.83, 25.91, 1.24, 0.85, 0.48)
    tube(0xbf8651, 43.22 + 1.55 * k, 5.19, 25.13, 0.28, 0.06)
    pot(43.22 + 1.55 * k, 5.22, 25.13, 0.54)
    tube(0xffc684, 43.22 + 1.55 * k, 5.655, 25.14, 0.127, 0.127, lights)
    tube(black, 43.22 + 1.55 * k, 4.797, 25.13, 0.028, 0.8)
    tube(metal, 43.22 + 1.55 * k, 5.843, 25.14, 0.011, 0.305)
  }
  // Pitched timber screens on continuous perimeter beams. Columns terminate inside the beams.
  box(0x6b4537, 45.525, 3.49, 21.4, 11.1, 0.144, 4.882, -0.153)
  box(0x93604b, 45.525, 3.584, 21.4, 11.12, 0.063, 4.893, -0.153)
  box(0x623e32, 41.573, 3.458, 27.31, 3.166, 0.14, 7.168, 0, 0, 0.222)
  box(0x885946, 41.553, 3.55, 27.31, 3.207, 0.06, 7.17, 0, 0, 0.222)
  const verge = new T.Shape([
    new T.Vector2(39.975, 3.033),
    new T.Vector2(39.975, 3.926),
    new T.Vector2(43.136, 3.926),
    new T.Vector2(43.136, 3.747),
  ])
  const soffit = new T.ExtrudeGeometry(verge, { depth: 0.089, bevelEnabled: false })
  put(soffit, ground, 0x68422f, 0, 0, 23.703, 1, 1, 1)
  for (let k = 0; k < 19; k++) box(0x84543e, 40.143 + 0.589 * k, 3.617, 21.396, 0.026, 0.029, 4.882, -0.153)
  for (let k = 0; k < 12; k++) box(0x794839, 41.548, 3.584, 24.058 + 0.59 * k, 3.183, 0.03, 0.027, 0, 0, 0.222)
  for (let j = 0; j < 54; j++) {
    const x = 40.094 + j * 0.2046,
      cut = x < 42.29 ? 0 : 0.647
    box(
      choose([0x965f40, 0xa36948, 0xa06e4b]),
      x,
      3.38 - cut * Math.sin(0.153),
      21.42 - cut * Math.cos(0.153),
      0.071,
      0.123,
      4.79 - 2 * cut,
      -0.153,
    )
  }
  for (let j = 0; j < 35; j++) box(wood, 41.16, 3.253, 23.83 + j * 0.204, 2.29, 0.119, 0.063, 0, 0, 0.222)
  box(metal, 45.525, 3.13, 19.019, 11.16, 0.198, 0.111)
  box(metal, 40.046, 3.14, 27.313, 0.125, 0.22, 7.17)
  box(metal, 40.005, 3.477, 21.409, 0.112, 0.215, 4.908, -0.153)
  for (let j = 0; j < 2; j++) {
    box(metal, 45.534, 2.971, 19.372 + j * 0.068, 10.62, 0.173, 0.08)
    box(metal, 40.34 + j * 0.065, 2.993, 25.086, 0.083, 0.167, 11.43)
  }
  emit(45.525, 3.042, 18.964, 10.99, 0.023, 0.033)
  emit(39.982, 3.055, 27.315, 0.035, 0.021, 7.09)
  for (const [x, z] of [
    [40.37, 19.412],
    [45.384, 19.412],
    [50.59, 19.412],
    [40.37, 23.78],
    [40.37, 30.524],
  ]) {
    box(metal, x, 1.654, z, 0.094, 2.814, 0.094)
    box(black, x, 0.312, z, 0.159, 0.124, 0.159)
    box(brass, x, 2.826, z, 0.12, 0.052, 0.12)
    box(metal, x, 2.937, z, 0.16, 0.16, 0.16)
    for (const s of [-1, 1]) {
      const dx = z < 20 ? 0.34 * s : 0,
        dz = z >= 20 ? 0.34 * s : 0
      if (x + dx < 40.22 || z + dz > 30.72) continue
      rod(0x423a33, [x, 2.603, z], [x + dx, 2.968, z + dz], 0.029)
    }
  }
  // The fixed jambs and transom leave a clear bay for two sliding leaves.
  glassWall(42.31, 22.51, 45.55, 22.51, 0.299, 3.506, 3)
  glassWall(47.67, 22.51, 50.92, 22.51, 0.299, 3.506, 3)
  glassWall(45.55, 22.51, 47.67, 22.51, 2.55, 3.506, 2)
  glassWall(42.31, 22.51, 42.31, 29.66, 0.299, 3.506, 7)
  for (const y of [2.55]) box(brass, 46.608, y, 22.456, 2.086, 0.029, 0.05)
  // Only the viewer gets these live clearances. Keep the NPC route grid static.
  const centre = 46.61,
    travel = 1.04
  const doorBounds = [
    [45.35, centre, 22.15, 22.81],
    [centre, 47.87, 22.15, 22.81],
  ]
  box(metal, 46.61, 2.573, 22.41, 4.43, 0.123, 0.131)
  box(brass, 46.61, 2.572, 22.338, 4.28, 0.017, 0.012)
  box(metal, 46.61, 0.258, 22.41, 4.43, 0.016, 0.126)
  const plaque = canvas(512, 256),
    notice = new T.MeshBasicMaterial({ map: texture(plaque.canvas) })
  let previousStatus
  function status(text, japanese, background) {
    if (previousStatus === text) return
    previousStatus = text
    plaque.fillStyle = background
    plaque.fillRect(0, 0, 512, 256)
    plaque.strokeStyle = '#e5bb74'
    plaque.lineWidth = 4
    plaque.strokeRect(8, 8, 496, 240)
    plaque.textAlign = 'center'
    plaque.textBaseline = 'middle'
    plaque.fillStyle = '#fff6de'
    plaque.font = 'bold 91px Georgia, serif'
    plaque.fillText(text, 256, 99, 464)
    plaque.fillStyle = '#ffdc99'
    plaque.font = 'bold 42px "Yu Gothic", sans-serif'
    plaque.fillText(japanese, 256, 190, 448)
    notice.map.needsUpdate = true
  }
  const doors = [-1, 1].map((s) =>
    assembly(s < 0 ? 'Cafe door left' : 'Cafe door right', () => {
      const x = centre + s * 0.554
      glassWall(x - 0.517, 22.406, x + 0.517, 22.406, 0.284, 2.503, 1)
      box(brass, x, 1.288, 22.39, 1.02, 0.021, 0.013)
      box(brass, x - s * 0.421, 1.44, 22.324, 0.033, 0.67, 0.042)
      for (const y of [1.16, 1.72]) box(brass, x - s * 0.421, y, 22.359, 0.033, 0.033, 0.081)
      if (s < 0) {
        box(green, x, 1.58, 22.357, 0.682, 0.37, 0.04)
        for (const side of [-1, 1]) {
          put(quad, notice, 0xffffff, x, 1.58, 22.357 + side * 0.023, 0.644, 0.322, 1, 0, side < 0 ? pi : 0)
          rod(brass, [x + side * 0.218, 1.75, 22.36], [x + side * 0.218, 1.936, 22.36], 0.005)
        }
      }
    }),
  )
  box(green, 46.56, 0.257, 22.038, 1.971, 0.013, 0.73)
  for (const d of [-1, 1]) {
    box(brass, 46.56, 0.264, 22.038 + d * 0.288, 1.844, 0.001, 0.009)
    box(brass, 46.56 + d * 0.918, 0.264, 22.038, 0.009, 0.001, 0.577)
  }
  card(0, 1400, 1536, 136, 46.56, 0.265, 22.038, 1.45, 0.128, pi, pi * 0.5)
  brand(45.55, 3.31, 18.931, 6.6)
  box(0x143b30, 45.55, 3.316, 18.974, 7.14, 0.713, 0.069)
  for (let s of [-1, 1]) box(brass, 45.55, 3.315 + s * 0.333, 18.926, 7.12, 0.019, 0.025)
  box(0x17372e, 39.961, 3.219, 27.29, 0.075, 0.539, 5.42)
  brand(39.907, 3.219, 27.29, 5.1, -pi / 2)
  // Front public art and the side facade look back towards the harbour.
  box(brass, 53.374, 2.353, 18.974, 3.266, 2.58, 0.133)
  print(0, 590, 900, 700, 53.374, 2.353, 18.899, 3.161, 2.462)
  for (let k = 0; k < 29; k++) box(0x825639, 51.232 + k * 0.155, 2.39, 18.981, 0.077, 4.133, 0.075)
  shrub(53.389, 0.049, 18.794, 4.42, 0.638, 0.411)
  shrub(50.393, 0.25, 21.396, 0.51, 0.755, 1.835)
  shrub(41.24, 0.25, 30.237, 1.62, 0.656, 0.5)
  for (const z of [21.28, 25.01, 28.72]) {
    box(black, 55.962, 2.228, z, 0.194, 3.134, 3.34)
    panel(56.068, 2.185, z, 0.049, 2.968, 3.142, 0.217)
    for (let k = 0; k < 15; k++) box(wood, 56.121, 2.185, z - 1.439 + 0.205 * k, 0.088, 2.96, 0.068)
    box(metal, 56.137, 3.923, z, 0.629, 0.097, 3.51)
    emit(56.367, 3.848, z, 0.051, 0.045, 3.151)
    shrub(56.213, 0.049, z, 0.396, 0.636, 3.28)
  }
  print(1500, 890, 540, 477, 56.178, 2.239, 21.28, 2.09, 1.85, pi / 2)
  print(0, 590, 900, 700, 56.178, 2.239, 28.72, 2.38, 1.85, pi / 2)
  print(0, 1390, 2048, 640, 56.178, 2.235, 25.01, 2.911, 0.914, pi / 2)
  // Park-facing service wall. The bar and its shelving occupy the other side.
  // Carry the same cedar battens across the entire wall with no doorway.
  panel(46.49, 2.083, 30.954, 8.727, 3.58, 0.109, 0.14)
  for (let i = 0; i < 56; i++)
    box(i % 3 === 0 ? 0xb87c4a : wood, 42.261 + i * 0.155, 1.894, 31.034, 0.056, 3.043, 0.073)
  box(0x5a3b2c, 46.49, 0.328, 31.041, 8.734, 0.095, 0.099)
  function gardenBoard(x, w, h, sx, sy, sw, sh) {
    const y = 2.099
    box(0x46312a, x, y, 31.105, w + 0.137, h + 0.137, 0.102)
    box(green, x, y, 31.16, w + 0.059, h + 0.059, 0.055)
    print(sx, sy, sw, sh, x, y, 31.192, w, h, 0)
    for (const side of [-1, 1]) {
      box(brass, x, y + side * (h / 2 + 0.03), 31.193, w + 0.093, 0.025, 0.03)
      box(brass, x + side * (w / 2 + 0.03), y, 31.193, 0.025, h + 0.039, 0.03)
      for (const edge of [-1, 1])
        put(orb, ground, 0xf1ca85, x + edge * (w / 2 + 0.03), y + side * (h / 2 + 0.03), 31.211, 0.017, 0.017, 0.012)
    }
    box(0x6e422c, x, y - h / 2 - 0.089, 31.164, w + 0.19, 0.046, 0.176)
    box(metal, x, y + h / 2 + 0.101, 31.163, w + 0.203, 0.054, 0.201)
    emit(x, y + h / 2 + 0.067, 31.219, w - 0.042, 0.014, 0.021)
  }
  gardenBoard(45.143, 4.683, 1.46, 0, 1390, 2048, 640)
  gardenBoard(49.437, 2.276, 1.282, 0, 200, 676, 380)
  panel(46.673, 3.51, 31.319, 9.25, 0.169, 0.883, 0.211)
  emit(46.703, 3.404, 31.594, 8.76, 0.048, 0.06)
  for (const x of [42.31, 47.99, 50.893]) {
    rod(metal, [x, 3.78, 31.017], [x, 3.539, 31.695], 0.032)
    tube(metal, x, 1.777, 31.337, 0.044, 3.359)
    tube(0x524a42, x, 0.138, 31.337, 0.093, 0.181)
  }
  shrub(45.143, 0.049, 31.309, 5.02, 0.663, 0.299)
  shrub(49.437, 0.049, 31.309, 2.432, 0.601, 0.323)
  box(0x362920, 46.471, 5.149, 30.628, 8.704, 1.7, 0.052)
  glassWall(42.058, 30.893, 50.933, 30.893, 4.244, 5.959, 10)
  for (let i = 0; i < 10; i++) {
    box(i % 4 ? 0x476468 : 0x735641, 42.502 + i * 0.887, 5.131, 30.785, 0.837, 1.652, 0.061)
    emit(42.502 + i * 0.887, 5.735, 30.839, 0.627, 0.034, 0.027)
  }
  for (let i = 0; i < 2; i++) {
    const x = 51.28 + 4.281 * i
    box(metal, x, 3.213, 30.983, 0.097, 5.939, 0.093)
    tube(0xb27751, x, 2.393, 31.111, 0.095, 0.411)
    tube(ivory, x, 2.394, 31.111, 0.098, 0.252, lights)
  }
  shrub(53.369, 0.049, 31.181, 4.079, 0.64, 0.322)
  const lightDisplay = souvenirDisplay(group, box, emit)
  function pendant(x, z, ceiling, y, r) {
    tube(metal, x, ceiling - 0.044, z, 0.089, 0.1)
    tube(black, x, (ceiling + y) * 0.5, z, 0.011, ceiling - y)
    tube(brass, x, y + 0.13, z, 0.039, 0.17)
    put(cone, ground, green, x, y, z, r, 0.156, r)
    tube(brass, x, y - 0.089, z, r * 1.02, 0.025)
    tube(0xffdfa4, x, y - 0.11, z, r * 0.92, 0.022, lights)
    put(orb, lights, 0xffdc8f, x, y - 0.126, z, 0.059, 0.056, 0.059)
  }
  function croissant(x, y, z) {
    for (let j = -3; j <= 3; j++) {
      let r = 0.044 - 0.0025 * j * j
      put(
        orb,
        ground,
        j % 2 ? 0xce7730 : 0xe6a250,
        x + j * 0.025,
        y + r * 0.76,
        z + j * j * 0.0043,
        0.024,
        r * 0.74,
        r * 1.08,
        0,
        -j * 0.244,
        0,
      )
    }
  }
  const chairs = []
  function seated(x, z, a) {
    chairs.push({ x, z, chair: true, inside: x > 42.26 && z > 22.12, yaw: a + pi })
    const s = Math.sin(a),
      c = Math.cos(a)
    const pt = (u, y, v) => [x + u * c + v * s, y, z + v * c - u * s]
    for (const j of [-1, 1])
      for (const k of [-1, 1]) {
        rod(metal, pt(j * 0.178, 0.254, k * 0.179), pt(j * 0.146, 0.664, k * 0.132), 0.0146)
        rod(brass, pt(j * 0.178, 0.25, k * 0.179), pt(j * 0.174, 0.309, k * 0.172), 0.017)
      }
    tube(0x6e422c, x, 0.658, z, 0.218, 0.04)
    tube(choose([0xb68751, 0xc99460, 0xc08953]), x, 0.69, z, 0.219, 0.036)
    for (const k of [-1, 1]) rod(metal, pt(k * 0.163, 0.65, 0.143), pt(k * 0.188, 1.093, 0.156), 0.016)
    for (let i = -3; i <= 3; i++) {
      const phi = i * 0.346
      box(0xad7143, ...pt(Math.sin(phi) * 0.231, 1.05, Math.cos(phi) * 0.226), 0.083, 0.128, 0.032, 0, a + phi)
      box(0xd7a16e, ...pt(Math.sin(phi) * 0.231, 1.112, Math.cos(phi) * 0.226), 0.083, 0.008, 0.033, 0, a + phi)
    }
    for (let i = -1; i <= 1; i++) {
      const phi = i * 0.536
      rod(
        0x82512f,
        pt(Math.sin(phi) * 0.197, 0.702, Math.cos(phi) * 0.196),
        pt(Math.sin(phi) * 0.228, 1.034, Math.cos(phi) * 0.228),
        0.013,
      )
    }
  }
  function table(x, z, side = false) {
    const [w, d] = side ? [0.66, 1.178] : [1.178, 0.66]
    obstacles.push([x - w, x + w, z - d, z + d])
    tube(black, x, 0.263, z, 0.233, 0.026)
    tube(metal, x, 0.284, z, 0.208, 0.023)
    tube(metal, x, 0.626, z, 0.041, 0.692)
    tube(brass, x, 0.347, z, 0.047, 0.111)
    tube(metal, x, 0.934, z, 0.18, 0.053)
    tube(0x6e4528, x, 0.973, z, 0.415, 0.065)
    tube(brass, x, 0.989, z, 0.416, 0.013)
    const top = new T.CylinderGeometry(0.412, 0.416, 0.027, 32).toNonIndexed()
    put(planeUV(top, 0.599), timber, 0xfff9ef, x, 1.012, z, 1, 1, 1)
    top.dispose()
    const a = side ? 0 : pi * 0.5
    for (let j of [-1, 1]) seated(x + j * 0.694 * Math.sin(a), z + j * 0.694 * Math.cos(a), a + (j < 0 ? pi : 0))
    // Keep the edges by seated visitors clear for their held cups.
    const teaService = side || x > 48,
      indoor = z > 23
    const ex = side ? 0.204 : 0,
      ez = side ? 0 : 0.223
    if (side || x < 43) {
      tube(ivory, x + ex, 1.035, z + ez, 0.131, 0.016)
      croissant(x + ex, 1.043, z + ez - 0.012)
    } else {
      box(ivory, x, 1.037, z + ez, 0.194, 0.014, 0.113, 0, -0.174)
      box(green, x - 0.036, 1.047, z + ez - 0.004, 0.018, 0.003, 0.112, 0, -0.174)
      rod(brass, [x - 0.052, 1.052, z + ez - 0.011], [x + 0.05, 1.052, z + ez + 0.006], 0.005)
      put(orb, ground, brass, x + 0.062, 1.052, z + ez + 0.008, 0.023, 0.005, 0.016, 0, -0.174)
    }
    if (teaService) {
      const xx = x - ex,
        zz = z - ez
      tube(ivory, xx, 1.035, zz, 0.099, 0.016)
      put(ceramicCup, ground, indoor ? green : ivory, xx, 1.084, zz, 0.061, 0.087, 0.061)
      tube(0x8c451e, xx, 1.128, zz, 0.054, 0.003)
      const handle = new T.TorusGeometry(0.027, 0.006, 5, 10).toNonIndexed()
      put(handle, ground, indoor ? green : ivory, xx + 0.064, 1.092, zz, 1, 1, 1)
      handle.dispose()
      for (let j = -3; j <= 3; j++) {
        put(orb, ground, ivory, xx + j * 0.008, 1.131, zz, 0.005, 0.001, 0.026 - 0.002 * j * j, 0, -0.25)
      }
    } else if (indoor) {
      const zz = z - ez
      tube(green, x, 1.112, zz, 0.043, 0.171)
      tube(brass, x, 1.186, zz, 0.044, 0.013)
      for (let k = -2; k <= 2; k++) {
        const dx = x + k * 0.035,
          h = 1.353 + Math.cos(k * 5) * 0.034,
          dz = zz + 0.045 * Math.sin(k * 2)
        rod(0x465b29, [x, 1.141, zz], [dx, h, dz], 0.004)
        for (let i = 0; i < 5; i++) {
          const a = (i * 2 * pi) / 5
          put(
            orb,
            ground,
            ivory,
            dx + 0.022 * Math.cos(a),
            h + 0.016 * Math.sin(a),
            dz + 0.016 * Math.sin(a),
            0.016,
            0.016,
            0.016,
          )
        }
        put(orb, ground, 0xffad39, dx, h, dz, 0.014, 0.015, 0.017)
      }
    } else pot(x, 1.027, z - ez, 0.336)
  }
  for (const x of [41.91, 44.079, 48.666]) {
    table(x, 20.711)
    pendant(x, 20.711, 3.349, 2.577, 0.188)
  }
  for (const z of [25.355, 28.612]) {
    table(41.285, z, true)
    pendant(41.285, z, 3.392, 2.574, 0.166)
  }
  for (const x of [44.013, 48.4]) {
    table(x, 24.051)
    pendant(x, 24.051, 3.514, 2.58, 0.202)
  }
  for (const x of [44.2, 45.6, 47, 48.4, 49.8]) pendant(x, 26.698, 3.561, 2.924, 0.16)
  for (let i = 0; i < 35; i++) box(oak, 42.634 + i * 0.237, 3.511, 26.065, 0.046, 0.084, 6.74)
  box(0x533623, 46.6, 3.452, 22.586, 8.417, 0.15, 0.297)
  box(0x533623, 42.406, 3.45, 26.146, 0.281, 0.15, 6.911)
  emit(46.6, 3.367, 22.686, 8.417, 0.035, 0.039)
  emit(42.464, 3.37, 26.146, 0.039, 0.038, 6.911)
  // Blackboard outside and printed daily special.
  for (const x of [49.999, 50.576]) {
    box(oak, x, 0.85, 19.75, 0.054, 1.252, 0.055, -0.16)
    box(oak, x, 0.85, 19.56, 0.054, 1.252, 0.055, 0.16)
  }
  box(0xa5743f, 50.288, 0.949, 19.56, 0.621, 0.819, 0.063, 0.16)
  print(930, 590, 548, 780, 50.288, 0.959, 19.523, 0.531, 0.74, pi, 0.16)
  obstacles.push([49.76, 50.9, 19.08, 20.09])
  pot(40.572, 0.248, 19.525, 1.14)
  pot(49.121, 0.248, 22.069, 1.14)
  obstacles.push([48.72, 49.52, 21.67, 22.44])
  // Teak bar, backlit shelving, handwritten menu panels and coffee service.
  panel(46.772, 1.895, 29.556, 7.947, 3.316, 0.132, 0.2)
  // A shallower central counter permits passing a cup directly over the ledge.
  for (const [x, w, z, d, y] of [
    [44.746, 2.087, 27.369, 0.84, 1.4],
    [46.574, 1.569, 27.26, 0.47, 1.23],
    [48.77, 2.823, 27.369, 0.84, 1.4],
  ]) {
    const h = y - 0.336,
      front = z - d / 2
    panel(x, 0.25 + h / 2, z, w - 0.085, h, d - 0.116, 0.371)
    box(0xf4e7ce, x, y - 0.046, z, w, 0.092, d)
    const n = Math.round(w / 0.114)
    for (let k = 0; k < n; k++)
      box(0xcf9965, x - w / 2 + ((k + 0.5) * w) / n, 0.268 + h / 2, front + 0.033, 0.059, h - 0.075, 0.048)
    box(metal, x, 0.303, front + 0.024, w, 0.097, 0.058)
    emit(x, y - 0.105, front + 0.014, w - 0.03, 0.026, 0.026)
  }
  // The staff gate slides into a pocket below the pastry counter, clear of the aisle.
  for (const x of [42.389, 43.663]) box(metal, x, 0.733, 27.132, 0.068, 0.964, 0.196)
  const hatch = assembly('Cafe staff gate', () => {
    box(0x483728, 43.026, 0.722, 27.132, 1.205, 0.912, 0.102)
    box(brass, 43.026, 1.19, 27.132, 1.205, 0.036, 0.111)
    for (let k = 0; k < 12; k++) box(wood, 42.476 + k * 0.1, 0.739, 27.071, 0.073, 0.835, 0.031)
    for (const s of [-1, 1]) box(brass, 42.544, 0.992, 27.132 + s * 0.085, 0.049, 0.225, 0.03)
  })
  obstacles.push([42.23, 43.78, 26.81, 29.43])
  for (let i = 0; i < 3; i++) {
    const X = 44.381 + i * 2.365
    box(brass, X, 2.648, 29.397, 2.273, 1.285, 0.131)
    print(i * 680, 200, 676, 380, X, 2.648, 29.322, 2.213, 1.229)
    box(metal, X, 3.38, 29.344, 2.21, 0.052, 0.314)
    emit(X, 3.337, 29.27, 2.17, 0.044, 0.065)
  }
  for (let h of [0.72, 1.306, 1.952]) {
    box(wood, 46.81, h, 29.192, 7.353, 0.051, 0.503)
    emit(46.81, h - 0.036, 29.074, 7.247, 0.027, 0.049)
    if (h < 1.9)
      for (let i = 0; i < 22; i++) {
        const x = 43.539 + i * 0.312
        if (i % 4 === 0) {
          for (let j = 0; j < 3; j++)
            put(ceramicCup, ground, ivory, x, h + 0.092 + 0.096 * j, 29.079, 0.081, 0.123, 0.081)
        } else {
          const col = choose([green, 0x97562b, 0xac8961, 0xe3b477, 0x793c2f])
          tube(col, x, h + 0.18, 29.061, 0.071, 0.309)
          tube(ivory, x, h + 0.211, 29.061, 0.072, 0.11)
          tube(col, x, h + 0.367, 29.061, 0.035, 0.097)
          tube(brass, x, h + 0.415, 29.061, 0.038, 0.032)
        }
      }
  }
  const mugLoop = new T.TorusGeometry(0.041, 0.008, 8, 20).toNonIndexed()
  function mug(x, y, z, col) {
    put(ceramicCup, ground, col, x, y + 0.068, z, 0.075, 0.135, 0.075)
    tube(0x544337, x, y + 0.135, z, 0.067, 0.002)
    tube(brass, x, y + 0.122, z, 0.074, 0.004)
    put(mugLoop, ground, col, x, y + 0.075, z + 0.075, 1, 1, 1, 0, pi * 0.5)
    tube(col, x, y + 0.005, z, 0.051, 0.014)
  }
  const bagProfile = new T.Shape()
  bagProfile.moveTo(-0.084, 0)
  bagProfile.lineTo(0.084, 0)
  bagProfile.lineTo(0.071, 0.249)
  bagProfile.lineTo(0.007, 0.337)
  bagProfile.lineTo(-0.007, 0.337)
  bagProfile.lineTo(-0.071, 0.249)
  bagProfile.closePath()
  const bagGeometry = new T.ExtrudeGeometry(bagProfile, {
    depth: 0.215,
    steps: 1,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 1,
  })
  for (const z of [24.08, 26.53]) {
    panel(50.805, 1.932, z, 0.199, 3.387, 2.434, 0.231)
    box(0xddaf6b, 50.652, 2.456, z, 0.112, 1.749, 1.76)
    if (z < 25) print(1500, 890, 540, 477, 50.587, 2.456, z, 1.726, 1.692, -pi / 2)
    else print(0, 590, 900, 700, 50.587, 2.456, z, 1.726, 1.692, -pi / 2)
    panel(50.352, 0.829, z, 0.717, 1.161, 2.434, 0.26)
    box(0x362e28, 50.006, 1.354, z, 0.066, 0.119, 2.417)
    box(brass, 49.974, 1.411, z, 0.013, 0.012, 2.419)
    box(brass, 50.001, 0.941, z, 0.067, 0.274, 0.69)
    card(784, z < 25 ? 810 : 1100, 752, 280, 49.965, 0.941, z, 0.665, 0.248, -pi / 2)
    for (let i = 0; i < 4; i++) {
      const Z = z + (i - 1.5) * 0.544,
        col = [0x16514a, 0x9a4a31, 0x386680, 0x5d485d][i]
      if (z < 25) {
        for (let k = 0; k < 2; k++) {
          const X = 50.226 + 0.056 * k,
            q = Z + (k - 0.5) * 0.246
          put(bagGeometry, ground, k === 1 ? 0xc79966 : col, X, 1.412, q - 0.1075, 1, 1, 1)
          box(k ? 0x9d6b47 : col, X, 1.75, q, 0.032, 0.037, 0.236)
          box(brass, X - 0.017, 1.756, q, 0.006, 0.009, 0.231)
          // Match the slight rake of the folded paper bag.
          card(384 * i, 0, 384, 512, X - 0.087, 1.54, q, 0.131, 0.175, -pi / 2, -0.052)
        }
        card(i * 384, 689, 384, 106, 49.969, 1.354, Z, 0.34, 0.094, -pi / 2)
      } else {
        mug(50.249, 1.409, Z - 0.123, col)
        mug(50.502, 1.409, Z - 0.116, ivory)
        if (i % 2) {
          tube(0x7f5238, 50.312, 1.513, Z + 0.145, 0.082, 0.217)
          tube(wood, 50.312, 1.638, Z + 0.145, 0.089, 0.038)
          tube(brass, 50.312, 1.668, Z + 0.145, 0.023, 0.035)
          tube(ivory, 50.312, 1.512, Z + 0.145, 0.084, 0.115)
        } else {
          tube(col, 50.312, 1.427, Z + 0.145, 0.122, 0.033)
          put(ceramicCup, ground, col, 50.312, 1.51, Z + 0.145, 0.114, 0.176, 0.114)
          tube(0x503a2a, 50.312, 1.596, Z + 0.145, 0.105, 0.005)
          put(mugLoop, ground, col, 50.312, 1.52, Z + 0.251, 0.85, 1, 1, 0, pi * 0.5)
        }
      }
    }
    for (const d of [-1, 1])
      for (const k of [-1, 1]) {
        const Q = z + 0.582 * d + 0.298 * k
        panel(49.991, 0.822, Q, 0.041, 1.043, 0.571, 0.23, 0xe1c093)
        box(brass, 49.956, 1.207, Q + k * 0.196, 0.031, 0.041, 0.113)
      }
  }
  mugLoop.dispose()
  bagGeometry.dispose()
  // Espresso machine, chrome group heads, stacked china and bean hoppers.
  box(metal, 48.76, 1.459, 27.293, 1.16, 0.109, 0.567)
  box(0x4e655f, 48.76, 1.711, 27.529, 1.164, 0.528, 0.161)
  box(0x76938a, 48.76, 1.878, 27.287, 1.161, 0.225, 0.535)
  box(brass, 48.76, 1.839, 27.008, 1.129, 0.032, 0.033)
  for (let x of [48.42, 48.76, 49.1]) {
    tube(0xbebdb6, x, 1.737, 27.194, 0.075, 0.105)
    rod(black, [x, 1.714, 27.15], [x + 0.068, 1.709, 26.977], 0.024)
    put(ceramicCup, ground, ivory, x, 1.57, 27.191, 0.06, 0.106, 0.06)
    for (let j = 0; j < 2; j++) put(ceramicCup, ground, ivory, x, 2.046 + 0.067 * j, 27.164, 0.063, 0.101, 0.063)
  }
  for (let x of [47.631, 47.952]) {
    tube(black, x, 1.582, 27.253, 0.099, 0.359)
    put(ceramicCup, ground, 0x562e17, x, 1.902, 27.253, 0.123, 0.263, 0.123)
    tube(metal, x, 2.043, 27.253, 0.127, 0.041)
    rod(metal, [x, 1.701, 27.194], [x, 1.666, 27.073], 0.039)
  }
  box(black, 46.029, 1.267, 27.213, 0.337, 0.071, 0.221)
  box(metal, 46.029, 1.421, 27.29, 0.063, 0.279, 0.049)
  box(black, 46.029, 1.562, 27.232, 0.393, 0.278, 0.052, -0.27)
  box(0x192c2c, 46.029, 1.562, 27.196, 0.366, 0.244, 0.021, -0.27)
  const display = assembly('Cafe order display', () =>
    card(0, 810, 768, 512, 46.029, 1.558, 27.18, 0.357, 0.237, pi, -0.27),
  )
  pot(47.19, 1.23, 27.284, 0.45)
  pot(49.798, 1.405, 27.294, 0.694)
  // Three tiers of baked goods in a glazed cabinet.
  for (const y of [1.43, 1.648, 1.863, 2.073]) {
    box(0x996740, 44.783, y, 27.253, 1.834, 0.028, 0.531)
    box(brass, 44.783, y, 26.985, 1.834, 0.009, 0.012)
    if (y > 2) continue
    for (let j = 0; j < 6; j++) {
      const x = 44.064 + j * 0.282
      tube(ivory, x, y + 0.022, 27.201, 0.123, 0.016)
      if (y < 1.5) croissant(x, y + 0.042, 27.178)
      else {
        tube(y < 1.8 ? 0xdf943c : 0x663f31, x, y + 0.068, 27.201, 0.094, 0.075)
        tube(y < 1.8 ? 0xffd46e : 0xe5c1a1, x, y + 0.074, 27.201, 0.095, 0.014)
        tube(y < 1.8 ? ivory : 0x975432, x, y + 0.105, 27.201, 0.089, 0.012)
        for (let k = 0; k < 5; k++) {
          const theta = k * 1.256 + j
          put(
            orb,
            ground,
            ivory,
            x + 0.031 * Math.cos(theta),
            y + 0.119,
            27.201 + 0.031 * Math.sin(theta),
            0.02,
            0.016,
            0.02,
          )
        }
        put(orb, ground, y < 1.8 ? 0xb52c2c : 0x443044, x, y + 0.137, 27.201, 0.026, 0.027, 0.023)
        put(orb, ground, 0x58834f, x + 0.022, y + 0.153, 27.208, 0.021, 0.006, 0.012, 0, j * 0.3, 0.54)
      }
    }
    emit(44.783, y + 0.017, 27.499, 1.766, 0.019, 0.032)
  }
  for (let i = 0; i < 3; i++) {
    const y = [1.43, 1.648, 1.863][i] + 0.044
    box(metal, 44.775, y, 27.055, 0.205, 0.083, 0.008)
    card(i * 384, 524, 384, 150, 44.775, y, 27.049, 0.196, 0.076)
  }
  for (const x of [43.897, 45.669]) for (const z of [27.018, 27.504]) box(brass, x, 1.761, z, 0.026, 0.659, 0.027)
  pane(44.783, 1.753, 27.016, 1.743, 0.617)
  for (const x of [43.897, 45.669]) pane(x, 1.753, 27.255, 0.47, 0.617, pi / 2)
  // Soft foot shadows on the deck, baked as a single transparency map.
  const occlusion = canvas(768, 576)
  function shade(x, z, w, d, alpha) {
    occlusion.save()
    occlusion.translate((x - 40) * 48, (z - 19) * 48)
    occlusion.scale(w * 48, d * 48)
    const grd = occlusion.createRadialGradient(0, 0, 0.06, 0, 0, 1)
    grd.addColorStop(0, 'rgba(29,14,11,' + alpha + ')')
    grd.addColorStop(1, 'rgba(29,14,11,0)')
    occlusion.fillStyle = grd
    occlusion.fillRect(-1, -1, 2, 2)
    occlusion.restore()
  }
  for (const x of [41.91, 44.079, 48.666]) shade(x, 20.711, 1.44, 0.661, 0.62)
  for (const x of [44.013, 48.4]) shade(x, 24.051, 1.41, 0.75, 0.61)
  for (const z of [25.355, 28.612]) shade(41.285, z, 0.58, 1.47, 0.61)
  shade(46.723, 27.191, 5, 3, 0.53)
  shade(51, 22, 2, 6, 0.44)
  shade(46.5, 22.48, 6, 0.51, 0.45)
  shade(42.3, 26.3, 0.52, 5, 0.49)
  const floorAO = new T.MeshBasicMaterial({
    map: texture(occlusion.canvas),
    transparent: true,
    depthWrite: false,
    vertexColors: true,
  })
  put(quad, floorAO, 0xffffff, 48, 0.253, 25, 16, 12, 1, -pi / 2)
  // A sea-green roundel with a custom steaming cup and two laurel branches.
  const logo = canvas(512)
  logo.fillStyle = '#056345'
  logo.fillRect(0, 0, 512, 512)
  logo.strokeStyle = logo.fillStyle = '#f8f6e7'
  logo.lineWidth = 7
  logo.lineCap = 'round'
  function ring(rad) {
    logo.beginPath()
    logo.arc(256, 256, rad, 0, Math.PI * 2)
    logo.stroke()
  }
  ring(243)
  logo.lineWidth = 4
  ring(179)
  for (const [txt, d] of [
    ['HARBOR COFFEE', 1],
    ['K O B E', -1],
  ]) {
    logo.font = 'bold 41px Arial, sans-serif'
    logo.textAlign = 'center'
    logo.textBaseline = 'middle'
    for (let j = 0; j < txt.length; j++) {
      logo.save()
      logo.translate(256, 256)
      logo.rotate((j - (txt.length - 1) * 0.5) * 0.181 * d)
      logo.fillText(txt[j], 0, -209 * d)
      logo.restore()
    }
  }
  logo.beginPath()
  logo.moveTo(176, 224)
  logo.lineTo(325, 224)
  logo.bezierCurveTo(321, 367, 185, 367, 176, 224)
  logo.fill()
  logo.lineWidth = 12
  logo.beginPath()
  logo.arc(322, 258, 31, -1.3, 1.99)
  logo.stroke()
  for (let k = -1; k <= 1; k++) {
    const x = 252 + 35 * k
    logo.beginPath()
    logo.moveTo(x, 202)
    logo.bezierCurveTo(x - 33, 169, x + 30, 158, x, 135)
    logo.stroke()
  }
  logo.beginPath()
  logo.moveTo(176, 336)
  logo.lineTo(325, 336)
  logo.stroke()
  for (let k = -1; k <= 1; k += 2) {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.172
      logo.beginPath()
      logo.ellipse(256 + Math.cos(a) * 150 * k, 256 + Math.sin(a) * 146, 19, 7, k * (1.86 + a), 0, Math.PI * 2)
      logo.fill()
    }
  }
  const sign = new T.MeshBasicMaterial({ map: texture(logo.canvas), side: T.FrontSide })
  function roundel(x, y, z, a, rad) {
    const m = new T.Mesh(new T.CircleGeometry(rad, 48), sign)
    m.position.set(x, y, z)
    m.rotation.y = a
    group.add(m)
    put(
      cylinderGeo,
      ground,
      0xd9d3bb,
      x - Math.sin(a) * 0.068,
      y,
      z - Math.cos(a) * 0.068,
      rad * 1.043,
      0.121,
      rad * 1.043,
      Math.PI / 2,
      0,
      -a,
    )
  }
  roundel(54.126, 6.368, 18.893, Math.PI, 0.795)
  roundel(41.89, 6.774, 28.31, -Math.PI / 2, 0.619)
  roundel(53.414, 5.56, 31.059, 0, 0.94)
  roundel(56.023, 5.327, 25.034, pi / 2, 0.913)
  // Three pierced ovals in a curved, rounded ceramic shell.
  const ceramic = canvas(512)
  ceramic.fillStyle = '#7f8074'
  ceramic.fillRect(0, 0, 512, 512)
  const p = Array.from({ length: 27 }, (_, j) =>
    Array.from({ length: 27 }, (_, i) => [i * 20 - 4 + rng() * 7, j * 20 - 4 + rng() * 7]),
  )
  function shard(a, b, c) {
    ceramic.fillStyle = choose([
      '#f7f5ea',
      '#eaecec',
      '#e9ecef',
      '#fff8ed',
      '#faf8f3',
      '#ecf0ed',
      '#e8dfd5',
      '#eff2f4',
      '#d8c7b0',
      '#d6dee5',
      '#d9c3a0',
      '#9cafa8',
      '#e2c39d',
      '#c8b09a',
    ])
    ceramic.beginPath()
    ceramic.moveTo(...a)
    ceramic.lineTo(...b)
    ceramic.lineTo(...c)
    ceramic.closePath()
    ceramic.fill()
    ceramic.strokeStyle = '#8f9189'
    ceramic.lineWidth = 1.22
    ceramic.stroke()
  }
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 26; j++) {
      const a = p[i][j],
        b = p[i][j + 1],
        c = p[i + 1][j + 1],
        d = p[i + 1][j]
      if (rng() > 0.5) {
        shard(a, b, c)
        shard(a, c, d)
      } else {
        shard(a, b, d)
        shard(b, c, d)
      }
    }
  const design = texture(ceramic.canvas)
  const porcelain = new T.MeshStandardMaterial({ map: design, bumpMap: design, bumpScale: 0.019, roughness: 0.43 })
  const profile = new T.Shape()
  profile.moveTo(-3.07, 0)
  profile.bezierCurveTo(-2.75, 0.42, -1.22, 0.34, -1.16, 1.21)
  profile.bezierCurveTo(-1.14, 3.11, -1.7, 4.52, -2.54, 5.93)
  profile.bezierCurveTo(-2.99, 6.72, -2.14, 7.38, -1.43, 6.96)
  profile.bezierCurveTo(0.55, 5.81, 1.36, 3.07, 1.55, 1.63)
  profile.bezierCurveTo(1.74, 0.271, 2.76, 0.57, 3.125, 0)
  profile.closePath()
  for (const [x, y, rx, ry, angle] of [
    [-1.59, 6.126, 0.527, 0.384, -0.47],
    [-0.814, 4.661, 0.574, 0.458, -0.375],
    [-0.111, 2.91, 0.593, 0.503, -0.226],
  ]) {
    const hole = new T.Path()
    hole.absellipse(x, y, rx, ry, 0, 2 * Math.PI, false, angle)
    profile.holes.push(hole)
  }
  const shell = new T.ExtrudeGeometry(profile, {
    depth: 1.11,
    bevelEnabled: true,
    bevelThickness: 0.193,
    bevelSize: 0.144,
    bevelSegments: 5,
    curveSegments: 14,
  })
  shell.translate(0, 0.101, -0.555)
  const attr = shell.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i)
    attr.setZ(i, z * (0.872 + 0.57 * Math.exp(-y * 0.75) + 0.17 * Math.sin(y * 0.54)) + 0.21 * Math.sin(y * 0.807))
  }
  shell.computeVertexNormals()
  const sculpture = new T.Mesh(planeUV(shell, 0.628), porcelain)
  sculpture.name = 'Pierced ceramic wave'
  sculpture.position.set(63, 0.06, 26)
  sculpture.rotation.y = 0.074
  sculpture.castShadow = sculpture.receiveShadow = true
  group.add(sculpture)
  const pebble = new T.InstancedMesh(planeUV(new T.SphereGeometry(1, 24, 9), 1.57), porcelain, 8)
  const base = new T.Object3D()
  base.position.set(63, 0.061, 26)
  base.scale.set(3.68, 0.277, 1.53)
  base.updateMatrix()
  pebble.setMatrixAt(0, base.matrix)
  pebble.castShadow = pebble.receiveShadow = true
  group.add(pebble)
  for (let i = 0; i < 7; i++) {
    const a = i * 0.937 + 0.37
    const m = new T.Object3D()
    m.position.set(63 + 3.88 * Math.cos(a), 0.058, 26 + 1.92 * Math.sin(a))
    m.scale.set(0.33 + rng() * 0.42, 0.12 + rng() * 0.115, 0.33 + rng() * 0.16)
    m.rotation.y = -a
    m.updateMatrix()
    pebble.setMatrixAt(i + 1, m.matrix)
  }
  const contact = ao(10.3, 5.48, 0.53)
  contact.position.set(63, 0.072, 26)
  group.add(contact)
  function compile(target, source) {
    for (const [mat, b] of source) {
      const geom = new T.BufferGeometry()
      for (const [key, values, n] of [
        ['position', b.xyz, 3],
        ['normal', b.n, 3],
        ['color', b.rgb, 3],
        ['uv', b.uv, 2],
      ]) {
        geom.setAttribute(key, new T.Float32BufferAttribute(values, n))
      }
      const obj = new T.Mesh(geom, mat)
      obj.castShadow = target === group && (mat === ground || mat === brown || mat === timber)
      obj.receiveShadow = mat !== lights
      target.add(obj)
    }
  }
  compile(group, batches)
  for (const g of [boxGeo, cylinderGeo, bud, quad, stem, orb, disk, cone, ceramicCup, leaf, soffit]) g.dispose()
  function update(t, dt, day = 1, _camera, _show, life) {
    const clerk = life?.actors.find((a) => a.shop?.cafe && a.kind === 'staff')
    const onDuty = clerk?.onDuty ?? true,
      shift = clerk?.shift
    const opening = T.MathUtils.clamp(clerk?.openness ?? 1, 0, 1)
    const gap = opening * travel
    doors[0].position.x = -gap
    doors[1].position.x = gap
    doorBounds[0][1] = centre - gap + 0.26
    doorBounds[1][0] = centre + gap - 0.26
    hatch.position.x = T.MathUtils.clamp(clerk?.hatch ?? 0, 0, 1) * 1.32
    hatch.visible = hatch.position.x < 1.3
    display.visible = onDuty
    if (onDuty) status('OPEN', '営業中', '#184738')
    else if (shift === 'unlock' || shift === 'opening' || shift === 'enter' || shift === 'dress')
      status('PREPARING', '開店準備中', '#704527')
    else status('CLOSED', '営業時間外', '#522e30')
    // Derive power from the shift rather than frame time so clock seeks are instant.
    const lit = onDuty || shift === 'dress' || shift === 'undress' ? 1 : opening
    const night = 1 - T.MathUtils.smoothstep(day, 0.03, 0.74)
    lightDisplay(night, lit)
    dusk.value = night
    power.value = lit
    const ambient = 1 - (1 - lit) * (0.32 + 0.55 * night)
    notice.color.setScalar(0.96 - 0.23 * night)
    sheet.color.setScalar((0.93 - 0.22 * night) * ambient)
    brandPrint.color.setScalar((0.865 - 0.35 * night) * ambient)
    lights.emissiveIntensity = (0.61 + night * 0.66) * lit
    glass.emissive.setRGB(0.16 * night * lit, 0.073 * night * lit, 0.025 * night * lit)
    sign.color.setRGB(0.96 + 0.12 * night, 0.96 + 0.1 * night, 0.92).multiplyScalar(ambient)
  }
  update(0, 0, 1)
  return { group, update, obstacles, doorBounds, chairs }
}
