import * as T from 'three'
import { randomize, canvas, texture } from './surfaces.js'
import { world } from './promenade.js'
import { burst, finale } from './viewing.js'

// 1206's station ident. The artwork and type are rasterized at display
// resolution when the programme changes, independently of the video size.
const W = 1600,
  H = 900
const sans = 'Arial, "Yu Gothic", "Microsoft YaHei", sans-serif'
const serif = 'Georgia, "Yu Mincho", serif'
function station(c, mode, room, hour) {
  c.clearRect(0, 0, W, H)
  const text = (str, x, y, font, color, tracking = 0) => {
    c.fillStyle = color
    c.font = font
    c.letterSpacing = tracking + 'px'
    c.fillText(str, x, y)
  }
  const block = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const line = (x, y, a, b, color, width = 2) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  const circle = (x, y, r, color) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  const ramp = (a, b, top, bottom) => {
    const g = c.createLinearGradient(0, a, 0, b)
    g.addColorStop(0, top)
    g.addColorStop(1, bottom)
    return g
  }
  if (mode === 'weather') {
    const night = hour < 5.5 || hour >= 18.75
    block(0, 0, W, H, ramp(0, H, night ? '#162647' : '#285574', night ? '#355876' : '#65b4bb'))
    text('KOBE   /   WEATHER', 94, 121, 'bold 48px ' + serif, '#ffecb9', 6)
    const clock = Math.floor(hour).toString().padStart(2, '0') + ':00'
    text(clock, 1300, 123, 'bold 56px ' + sans, '#ffffff', 2)
    line(91, 186, 1509, 186, '#e5fbff87')
    circle(1228, 346, 103, night ? '#fff0bf' : '#ffcf7b')
    for (const [x, y, r] of [
      [1147, 440, 45],
      [1214, 410, 74],
      [1275, 417, 59],
      [1327, 449, 35],
    ])
      circle(x, y, r, '#f4f3e8')
    block(1150, 430, 176, 54, '#f4f3e8')
    text('神戸港', 104, 348, 'bold 85px ' + sans, '#ffffff', 7)
    text(night ? '晴れ時々曇り  •  24°C' : '晴れ時々曇り  •  29°C', 101, 489, 'bold 58px ' + sans, '#fff2cf', 2)
    block(0, 603, W, 297, '#0e2845b0')
    for (const [i, item] of ['06:00', '12:00', '18:00', '24:00'].entries()) {
      const x = 112 + i * 389
      text(item, x, 704, 'bold 42px ' + sans, '#a7dbdf', 2)
      text([23, 29, 27, 24][i] + '°C', x, 809, 'bold 66px ' + sans, '#faf7ec', 1)
      if (i) line(x - 91, 662, x - 91, 849, '#f3f9ffa0')
    }
    return
  }
  if (mode === 'live' || mode === 'harbor') {
    block(0, 0, W, 155, ramp(0, 155, '#03081f90', '#03081f00'))
    block(54, 44, 124, 51, '#bd3246')
    circle(76, 69, 6, '#fff8ed')
    text('LIVE', 92, 79, 'bold 27px ' + sans, '#ffffff', 2)
    text(mode === 'live' ? '神戸港  みなと花火' : '神戸港   /   HARBOR CAM', 201, 81, 'bold 32px ' + sans, '#fff7e8', 2)
    text('KOBE', 1397, 82, 'bold 38px ' + serif, '#ffeccb', 6)
    return
  }
  const night = mode === 'night' || mode === 'reprise'
  const sunset = mode === 'sunset'
  const ink = night ? '#fff1d0' : '#103652'
  const accent = night ? '#8fcbc9' : sunset ? '#743a32' : '#9d3b2a'
  const rnd = randomize(1206)
  block(
    0,
    0,
    W,
    636,
    ramp(
      0,
      638,
      night ? '#0d1a38' : sunset ? '#ecb390' : '#91cbd7',
      night ? '#4b6082' : sunset ? '#ffe2b3' : '#fff2d5',
    ),
  )
  if (night) {
    for (let j = 0; j < 150; j++) circle(rnd() * W, rnd() * 495, 0.4 + rnd() * 1.6, '#ffe4b999')
  }
  circle(1232, 302, 188, night ? '#fce2af' : sunset ? '#fff6d9' : '#ffde9e')
  for (const [x, y, size] of [
    [956, 160, 36],
    [920, 205, 26],
    [1011, 201, 18],
    [1443, 379, 22],
  ]) {
    c.beginPath()
    c.moveTo(x - size, y - 0.23 * size)
    c.quadraticCurveTo(x - 7, y - 6, x, y + 8)
    c.quadraticCurveTo(x + 6, y - 6, x + size, y - 0.42 * size)
    c.strokeStyle = ink
    c.lineWidth = 3
    c.stroke()
  }
  // Rokko ridge and waterfront buildings.
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.moveTo(0, 641)
    for (let x = 0; x <= W; x += 10) {
      const y = 548 + i * 40 - x * 0.068 + 23 * Math.sin(x / 110 + i) + 6 * Math.sin(x / 17 + i) + rnd() * 5
      c.lineTo(x, y)
    }
    c.lineTo(W, 641)
    c.fillStyle = (
      night
        ? ['#40486d', '#303a5b', '#202f4a']
        : sunset
          ? ['#d5826e', '#aa6670', '#78495a']
          : ['#94bdc2', '#629fa8', '#468593']
    )[i]
    c.fill()
  }
  for (let x = 0; x < W; ) {
    const w = 22 + rnd() * 51,
      y = 617 - rnd() * 85 - 28 * (x / W)
    const shade = night ? '#141e39' : sunset ? '#57465e' : '#23536b'
    block(x, y, w, 640 - y, shade)
    block(x + 4, y - 5, w * 0.62, 6, shade)
    for (let a = x + 5; a < x + w - 7; a += 11)
      for (let b = y + 7; b < 627; b += 10) if (rnd() > 0.48) block(a, b, 6, 4, night || sunset ? '#ffe0a4' : '#aacbce')
    x += w + 4 * rnd()
  }
  // Port Tower's red lattice and observation decks.
  c.save()
  c.translate(1232, 0)
  const vermilion = night ? '#ff674c' : '#c83e2f'
  for (let j = -6; j <= 6; j++) {
    const a = j / 6
    const d = Math.sqrt(1 - a * a) * 113
    for (const sign of [-1, 1]) line(103 * a + sign * d, 636, 70 * a - sign * d * 0.76, 245, vermilion, 4)
  }
  for (let y = 270; y < 636; y += 39) {
    const k = (y - 245) / 391,
      r = Math.hypot(70 + 33 * k, 86 - 199 * k)
    line(-r, y, r, y, vermilion, 3)
  }
  block(-112, 206, 224, 49, '#822e34')
  for (let j = 0; j < 3; j++) {
    block(-110, 208 + j * 15, 220, 10, night ? '#ffe6a4' : '#f8ecce')
    for (let x = -108; x < 110; x += 17) block(x, 208 + j * 15, 2, 10, '#893d3a')
  }
  block(-117, 198, 234, 10, vermilion)
  block(-25, 186, 50, 12, '#742e32')
  line(0, 114, 0, 186, vermilion, 5)
  circle(0, 113, 5, '#fcefcc')
  c.restore()
  // A white sail roof and streaks of light on the bay.
  for (let j = 0; j <= 26; j++) {
    line(843 + j * 8, 635, 963 + j * 4, 527 + j * 3.9, '#fff4d9', 3)
    line(843 + j * 8, 635, 843 + j * 4.62, 630 - j * 4, '#fff4d9', 3)
  }
  block(0, 633, W, 267, ramp(633, H, night ? '#18325a' : sunset ? '#834763' : '#277988', '#092e46'))
  block(0, 633, W, 5, '#112840')
  for (let i = 0; i < 620; i++) {
    const x = rnd() * W,
      y = 645 + rnd() * 253
    const reflection = Math.abs(x - 1220) < 38 + (y - 630) * 0.32
    block(x, y, 5 + rnd() * (reflection ? 58 : 88), 1 + rnd() * 3, reflection ? '#ffb984aa' : '#fbf4d42c')
  }
  text('ORIENTAL HOTEL    /    ' + room, 105, 124, 'bold 26px ' + sans, ink, 5)
  text('KOBE', 87, 346, '209px ' + serif, ink, 10)
  line(106, 403, 192, 403, accent, 4)
  text('ようこそ、神戸へ', 219, 419, 'bold 41px ' + sans, ink, 6)
  block(0, 674, 850, 226, '#092a41e8')
  block(104, 724, 5, 105, '#f4c583')
  text(mode === 'reprise' ? '明日の放送' : '本日の放送', 141, 758, 'bold 29px ' + sans, '#f9d087', 4)
  text('みなと花火', 138, 823, 'bold 47px ' + sans, '#fff7e2', 4)
  text('20:00 – 21:12', 453, 823, '46px ' + sans, '#fff7e2', 1)
}

// Each camera sees the running harbour scene and the existing particle buffers.
// The show clock, launch sequence and sounds remain owned by makeHanabi.
export function makeTelevision(group) {
  const video = { value: null },
    titles = { value: null },
    live = { value: false }
  const material = new T.ShaderMaterial({
    uniforms: { video, titles, live },
    vertexShader: `
      varying vec2 tc;
      void main(){
        tc = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D video, titles;
      uniform bool live;
      varying vec2 tc;
      void main(){
        vec4 caption = texture2D(titles, tc);
        vec3 col = caption.rgb;
        if (live) {
          vec3 feed = texture2D(video, tc).rgb;
          // Gentle optical diffusion confined to the feed. Titles keep their
          // own full resolution even when the TV is viewed at a glancing angle.
          vec3 halo = vec3(0.);
          vec2 offset = vec2(.0013, .0013);
          for (int i = 0; i < 12; i++) {
            vec3 a = texture2D(video, tc + offset * vec2(.56, 1.)).rgb;
            halo += a * smoothstep(.27, .86, max(a.r, max(a.g, a.b)));
            offset = mat2(-.815, .748, -.748, -.815) * offset;
          }
          feed += halo * .058;
          col = mix(feed * vec3(1.08,1.06,1.18), caption.rgb, caption.a);
        }
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  })
  const panel = new T.Mesh(new T.PlaneGeometry(1.389, 0.772), material)
  panel.name = '1206 · Kobe TV'
  panel.position.set(-1.747, 1.44, -19.35)
  panel.rotation.y = -Math.PI / 2
  group.add(panel)
  const ocean = panel.clone()
  ocean.name = '1213 · Kobe TV'
  ocean.position.set(11.891, 1.405, -58.05)
  ocean.rotation.y = Math.PI / 2
  ocean.scale.setScalar(1.371)
  group.add(ocean)
  const channels = [2, -1]
  const harbor = new T.PerspectiveCamera(52, 16 / 9, 0.6, 1500)
  harbor.position.copy(world(new T.Vector3(24, 29, -80)))
  harbor.lookAt(world(new T.Vector3(-28, 14, 57)))
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    eye = new T.Vector3()
  const cameras = [
    [-115, 12, -264, 34, 45],
    [-89, 16, 9, 32, 43],
    [-218, 11, -169, 35, 44],
  ].map(([x, y, z, height, fov]) => {
    const c = new T.PerspectiveCamera(fov, 16 / 9, 0.6, 1500)
    c.position.copy(world(new T.Vector3(x, y, z)))
    c.lookAt(world(new T.Vector3(burst[0], height, burst[1])))
    return c
  })
  let mode,
    art,
    target,
    start,
    last = -1,
    viewport
  function update(renderer, scene, camera, interior, fireworks, show, state, t, lite) {
    // Skip capture entirely when the bedroom is out of reach or behind us.
    if (camera.position.y < 35 || camera.position.y > 38.1) return
    group.worldToLocal(eye.copy(camera.position))
    const sea = eye.z < -52.1
    if (sea) {
      if (eye.x < 11.89 || eye.x > 18.42 || eye.z < -64.93) return
    } else {
      if (eye.x > -1.747 || eye.x < -7.3 || eye.z < -24.1 || eye.z > -11) return
      if (eye.x < -5.045 && eye.z < -21.368) return
    }
    const index = +sea,
      channel = channels[index]
    if (channel < 0) return
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    if (!frustum.intersectsObject(sea ? ocean : panel)) return
    const hour = state.hour
    const next =
      channel === 0
        ? 'harbor'
        : channel === 1
          ? 'weather'
          : show
            ? 'live'
            : hour >= finale
              ? 'reprise'
              : hour < 5.5 || hour >= 18.8
                ? 'night'
                : hour >= 16.7
                  ? 'sunset'
                  : 'day'
    const stamp = next + index + (channel === 1 ? '-' + Math.floor(hour) : '')
    if (stamp !== mode) {
      if (!art) {
        const width = Math.min(renderer.capabilities.maxTextureSize, lite ? 1920 : 3072)
        art = canvas(width, (width * 9) / 16)
        art.scale(width / W, width / W)
        titles.value = texture(art.canvas)
        titles.value.wrapS = titles.value.wrapT = T.ClampToEdgeWrapping
      }
      station(art, next, sea ? 1213 : 1206, hour)
      titles.value.needsUpdate = true
      live.value = next === 'live' || next === 'harbor'
      mode = stamp
      last = -1
      start = t
    }
    if (!live.value || t - last < 1 / (lite ? 14 : 24)) return
    if (!target) {
      target = new T.WebGLRenderTarget(lite ? 864 : 1440, lite ? 486 : 810, {
        colorSpace: T.SRGBColorSpace,
        samples: lite ? 0 : 2,
      })
      video.value = target.texture
      viewport = fireworks.group.children.find((o) => o.isPoints).material.uniforms.viewport
    }
    const output = renderer.getRenderTarget(),
      visible = interior.visible
    const oldViewport = viewport.value,
      needsShadow = renderer.shadowMap.needsUpdate
    try {
      // Exclude our own screen and the suite's mirror, including from the
      // water reflection render. Restore all state before the player view.
      interior.visible = false
      renderer.shadowMap.needsUpdate = false
      viewport.value = target.height
      renderer.setRenderTarget(target)
      renderer.render(scene, next === 'harbor' ? harbor : cameras[Math.floor((t - start) / 16) % cameras.length])
      last = t
    } finally {
      renderer.setRenderTarget(output)
      viewport.value = oldViewport
      interior.visible = visible
      renderer.shadowMap.needsUpdate = needsShadow
    }
  }
  ocean.visible = false
  return {
    update,
    label(i) {
      return ['打开电视 · 港口实况', '换台 · 天气预报', '换台 · 花火频道', '关闭电视'][channels[i] + 1]
    },
    next(i) {
      channels[i] = channels[i] === 2 ? -1 : channels[i] + 1
      ;(i ? ocean : panel).visible = channels[i] >= 0
      mode = null
    },
  }
}
