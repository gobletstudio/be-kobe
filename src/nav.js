import { tr, localizeTree } from './i18n.js'
import { makePlayerView } from './player-view.js'
import { beyondQuay, harborGate, makeNoEntry } from './harbor-access.js'
import { makeSkywalk, onSkywalk, onBridge, skywalkFloor } from './skywalk.js'
import { parasolNames } from './parasol-styles.js'
import { bikeFit } from './cycling.js'
import * as T from 'three'
import { stops, lane } from './transport.js'
import { burst, finale } from './viewing.js'
import { footing as pierFloor, pierBlocked } from './waterside.js'
import { hotelViews, islandView, oceanView } from './hotel-visit.js'
import { lobbyAngle, floors, hotelPoint } from './hotel-plan.js'
import { world, local, bearing } from './promenade.js'
export function controls(camera, renderer, sound, day, obstacles, life, vehicles, visit, lifts) {
  const rig = makePlayerView(camera, vehicles.rentals)
  const skywalk = makeSkywalk(lifts, sound)
  const frame = renderer.domElement,
    get = (id) => document.getElementById(id)
  const noEntry = makeNoEntry(camera, get('noEntry'))
  const home = local(new T.Vector3(0, 1.62, 0)),
    keys = new Set(),
    touch = new Map()
  const clamp = T.MathUtils.clamp,
    lerp = T.MathUtils.lerp
  const active = (id, v) => {
    get(id).classList.toggle('active', v)
    get(id).setAttribute('aria-pressed', String(v))
  }
  let pos = home.clone(),
    yaw = 0,
    pitch = 0,
    zoom = 1,
    requestedZoom = 1,
    ty = 0,
    tp = 0,
    walk = 0
  let touring = false,
    cursor = 0,
    snap = false,
    stickId = null,
    joyX = 0,
    joyY = 0,
    speed = 0
  let toastId,
    adjust = 0,
    fy = 1,
    fy0 = 1,
    w = 0,
    h = 0,
    lastActive = performance.now(),
    homeStart = null,
    isHome = true
  const intro = 'WASD 行走　·　滚轮 切换远近　·　F 互动　·　Tab 自由视角'
  let flight = null
  const untilRelease = new Set()
  let locked = false,
    fallback = false,
    deck = false,
    focusPoint = 1,
    lockPending = false
  const panels = ['timePanel', 'views']
  function panel(id) {
    const show = id && get(id).hidden
    for (const name of panels) {
      get(name).hidden = !(show && id === name)
      get(name === 'views' ? 'viewBtn' : 'timeOpen').setAttribute('aria-expanded', String(!get(name).hidden))
    }
    if (show) {
      if (id === 'views') activities()
      document.body.classList.remove('hidden')
      if (locked) document.exitPointerLock()
      fallback = false
      document.body.classList.remove('locked')
      wake()
      release()
    }
  }
  const coastEye = local(new T.Vector3(16, 10, -173))
  const coastAim = local(new T.Vector3(105, 9.5, -201))
  const waterfrontView = ['摩天轮岸线', coastEye.x, coastEye.z, coastEye.y, coastAim.x, coastAim.z, coastAim.y, 1.52]
  const bayEye = hotelPoint(0,-103,12),
    bayAim = hotelPoint(0,-209,34)
  const fireworksViews = [
    ['海湾花火', bayEye.x, bayEye.z, bayEye.y, bayAim.x, bayAim.z, bayAim.y, 0.87],
    ['摩天轮花火', coastEye.x, coastEye.z, coastEye.y, coastAim.x, coastAim.z, 20.8, 1.22],
    ['港塔花火', 93, -92, 31, 84, 60, 42, 0.97],
  ]
  const locations = [
    ['地标正面'],
    ['背面全景', 43, -52, 22, 17, 70, 18, 0.935],
    ['港塔与博物馆', 91, -45, 21, 108, 96, 27, 0.855],
    ['左岸高架', -63, 9, 1.62, -155, 56, 13, 1.035],
    ['海风市集', -19.6, 8.75, 1.62, -20, 18.95, 1.5, 0.885],
    ['草坪与树荫', -2, 24.8, 1.62, -1, 37, 1.49, 1],
    ['海边咖啡馆', 35.9, 11.6, 1.62, 49, 25, 3.2, 0.9],
    ['红色港塔', 108, 25.95, 1.62, 135, 80, 31, 0.785],
    ['海洋博物馆', 42, 54, 1.62, 50, 102, 9, 0.93],
    ['海上日落', 34.17, -1.64, 1.62, -78, -110, 9.45, 1.23],
    ['海上日出', -26.82, -1.64, 1.62, -38, -110, 10.2, 1.23],
    ['咖啡露台', 36.15, 24.35, 1.62, 42.15, 25.84, 1.78, 0.94],
    ['码头车位', 92.79, 62.68, 1.62, 88.66, 60.15, 0.87, 1.19],
    ['市集游客', -12.17, 13.14, 1.62, -13.42, 14.56, 1.43, 1.38],
    ['海滨转角', 81.84, 0.5, 1.62, 84.3, -2.8, 1.04, 0.87],
    ['海上花火', -33.04, 13.24, 1.62, -74, -128, 18.25, 0.94],
    ['夏祭夜市', -22.61, 14.98, 1.62, -42, 16.38, 3.21, 0.99],
    ['酒店引桥', 86.86, 21.3, 1.68, 86.86, -63, 10.8, 0.93],
    ['长椅与爱犬', 26.91, 9.52, 1.62, 26.55, 11.68, 0.475, 0.92],
    ['海边闲聊', 42.47, 9.74, 1.62, 42.254, 12.44, 0.98, 1.09],
    ['港口接驳巴士', 104.76, 51.74, 1.89, 100.55, 41.65, 1.31, 1.16],
    ['海风人像'],
    ['旅途合影'],
    ['面部特写'],
    ['店内吧台', 46.56, 22.94, 1.871, 46.56, 27.35, 1.5, 0.91],
    ['夜市街口', -29.17, 12.03, 1.62, -36.8, 17.52, 1.43, 0.94],
    ['港塔赏月', -66, -57, 13, 12.2, 5.3, 29.1, 2.82],
    ['屋台点单', -18.66, 15.34, 1.62, -18.62, 17.658, 1.22, 1],
    ['自行车架', 109.26, 33.42, 1.62, 111.07, 33.64, 0.72, 0.92],
    ['长椅空位', 56.3, 46.29, 1.62, 56.3, 48.5, 0.57, 1],
    ['临海栏杆', 33, 0.36, 1.62, 33, -2.3, 0.93, 1],
    ['咖啡厅纪念伞', 53.41, 34.64, 1.62, 53.41, 31.14, 1.97, 1.18],
    ...hotelViews,
    ['港塔入口', 112, 71, 1.62, 135, 80, 7, 0.85],
    ['游船码头', 165, 51.3, 1.62, 177, 69, 2.38, 0.89],
    ['神户站入口', 102.56, 105, 1.62, 102.56, 121, 3.87, 0.84],
    ['连廊直梯', 109.81, 95, 1.62, 113.8, 95, 1.73, 0.88],
    ['港塔连廊', 149.5, 69, skywalkFloor + 1.62, 137, 82, 7.54, 0.82],
    waterfrontView,
    islandView,
    ...fireworksViews,
    oceanView,
  ]
  // Follow a real participant without changing their itinerary or reserving a seat.
  const barista = life.actors.filter((a) => a.kind === 'staff')[3]
  let pendingTea = false
  let pendingPortrait = 0,
    subject = null,
    liveRefresh = -2,
    posePick = null
  const filters = {
    合影: (a) => a.pose === 'pose' && !a.waitingForFriend,
    看照片: (a) => a.hand === 'preview',
    牌局: (a) => a.pose === 'cards' && life.table?.players.some((p) => p.a === a),
    咖啡: (a) => a.pose === 'coffee' || a.pose === 'order',
    看书报: (a) => a.hand === 'news' || a.hand === 'book',
    用电脑: (a) => a.hand === 'laptop',
    牵狗: (a) => a.hand === 'dog',
    撑伞: (a) => a.hand === 'umbrella',
    看海: (a) => a.pose === 'rail',
    上下车: (a) =>
      a.arrival !== 'bike' &&
      (a.state === 'ride' || a.state === 'pickup' || (a.cabin && a.cabin.vehicleZ - a.cabin.bay < 2)),
    骑车: (a) => a.bike && a.bike.z > -40 && a.bike.z < 58,
    休息: (a) => a.pose === 'sit' || a.pose === 'rest',
    收放地垫: (a) => a.pose === 'mat' && a.campWork && a.campWork.stage > 0,
    地垫: (a) => a.pose === 'mat',
    坐看花火: (a) => life.show && a.pose === 'mat' && a.seat > 0.98,
    广场花火: (a) => a.pose === 'mat' && a.slot?.mat >= 16,
    暂时离席: (a) => a.outing,
    逛夜市: (a) => a.order?.id > 3,
    拍烟花: (a) => a.hand === 'fireCam',
    慢跑: (a) => a.pose === 'jog',
    看手机: (a) => a.hand === 'phone',
    买东西: (a) => a.order && a.state === 'event',
    外带商品: (a) => a.goods && a.hand === 'carry',
    店员: (a) => a.kind === 'staff' && a.onDuty,
    上下班: (a) => a.kind === 'staff' && !a.onDuty,
    开关店: (a) => a.kind === 'staff' && ['unlock', 'lock', 'opening', 'closing', 'raise', 'lower'].includes(a.shift),
    换工装: (a) => a.kind === 'staff' && (a.shift === 'dress' || a.shift === 'undress'),
  }
  const staffLabels = ['店员', '上下班', '开关店', '换工装']
  const buttons = []
  const activeVisitors = () => life.actors.filter((a) => (a.visible || a.bike) && a.kind !== 'staff')
  function observe(a, label, style = 0) {
    leave()
    if (!a) return
    release()
    takeOver()
    panel()
    focusPoint = 0
    deck = false
    if (a.kind === 'staff' && !a.onDuty) {
      subject = { employee: a }
      speed = walk = 0
      toast(label + '　·　移动可退出跟拍', 1600)
      return
    }
    if (label === '上下车') {
      // Hold the lens at the kerb through the switch between walking and riding.
      // Use the actual bay, never teleport a vehicle or advance the clock.
      const bus = a.arrival === 'bus',
        [, z] = stops[a.arrival]
      deck = true
      pos.set(bus ? 104.48 : 104.05, bus ? 1.52 : 1.37, z + (bus ? 1.18 : -1.84))
      zoom = requestedZoom = bus ? 0.99 : 1.19
      yawCamera(pos.x, pos.z, bus ? 101.83 : 101.74, z, pos.y, bus ? 1.39 : 0.936)
      speed = walk = 0
      setProjection()
      const mode = bus ? '巴士' : a.arrival === 'taxi' ? '出租车' : '接送车'
      const wait = a.wait > 3 ? '　·　约 ' + Math.ceil(a.wait) + ' 秒后' + (a.state === 'ride' ? '下车' : '上车') : ''
      toast(mode + '接驳区' + wait, 2300)
      return
    }
    const { yaw, x, z } = a.bike || a
    let theta = yaw + 0.43,
      distance = 2.43,
      level = 1.49,
      target = 0.934,
      scale = 1.13,
      tx = x,
      tz = z
    if (label === '看照片') {
      theta = yaw - a.slot.side * 0.31
      distance = 2.32
      level = 1.54
      target = 1.22
      scale = 1.53
      tx += a.slot.side * 0.32 * Math.cos(yaw)
      tz -= a.slot.side * 0.32 * Math.sin(yaw)
    } else if (style) {
      const near = style === 23
      theta = yaw + (style === 22 ? 0.61 : 0.055)
      distance = near ? 0.86 : style === 22 ? 3.18 : 1.37
      target = (near ? 1.551 : style === 22 ? 0.86 : 1.447) * a.height
      level = target + (near ? 0.054 : style === 22 ? 0.61 : 0.146)
      scale = near ? 2.82 : style === 22 ? 1.56 : 2.18
    } else if (a.kind === 'staff') {
      theta = Math.PI + 0.31
      distance = 3.72
      tx = a.shop.x
      tz = a.shop.till[1]
      level = 1.55
      target = 1.31
      scale = 1.76
      if (a.shop.cafe) {
        distance = 3.76
        level += 0.25
        target += 0.25
      }
    } else if (a.pose === 'buy') {
      tx = a.slot.shop.x
      tz = 17.63
      theta = 2.11
      distance = 2.39
      target = 1.22
      level = 1.58
      scale = 1.55
    } else if (a.bike) {
      theta = z > 22 ? -1.16 : 1.49
      distance = z > 22 ? 3.2 : 1.82
      level = a.bike.y + 1.22 * a.height
      target = a.bike.y + 0.97 * a.height
      scale = z > 22 ? 1.26 : 0.815
    } else if (a.pose === 'cards') {
      tx = x + 0.93 * Math.sin(yaw)
      tz = z + 0.93 * Math.cos(yaw)
      theta = (Math.max(0, life.table?.seat ?? 0) * PI) / 2
      distance = 2.94
      level = 1.75
      target = 0.19
      scale = 1
    } else if (a.pose === 'mat') {
      const m = life.party[a.slot.mat]
      const aim = a.slot.look
      if (label === '坐看花火') {
        // Look out from the front of a seated guest's head. Keep hands and
        // handheld cameras behind the near plane, even when they lean in.
        tx = x
        tz = z
        theta = aim
        distance = 0.35 * a.height
        level = 0.055 + 0.84 * a.height
        target = level
        scale = 0.97
      } else if (label === '广场花火' && life.show) {
        tx = m.x
        tz = m.z
        theta = aim - Math.PI - 0.135
        distance = 2.65
        level = 1.18
        target = 1.48
        scale = 0.88
      } else {
        tx = m.x
        tz = m.z + 0.16
        theta = aim + 0.18
        distance = 3.18
        level = 1.34
        target = 0.56
        scale = 1.16
      }
    } else if (a.pose === 'coffee' || a.pose === 'order') {
      theta = Math.PI + 0.22
      distance = 2.65
      target = 1.28
      level = 1.65
      scale = 1.26
      if (a.slot?.inside) {
        tx = x + Math.sin(a.slot.yaw) * 0.29
        tz = z + 0.08
        theta = Math.PI - a.slot.yaw * 0.52
        distance = 1.89
        level = 1.59
        target = 1.22
        scale = 1.29
        if (a.hand === 'laptop' || a.hand === 'book') {
          // Frame the screen over the user's shoulder, or the book from the aisle.
          const laptop = a.hand === 'laptop'
          const side = Math.sin(a.slot.yaw)
          tx = x + side * (laptop ? 0.314 : 0.25)
          tz = z
          theta = side * (laptop ? -0.57 : 0.317)
          distance = 1.25
          level = 1.62
          target = laptop ? 1.18 : 1.22
          scale = 1.26
        }
      } else if (a.pose === 'coffee') tx = x + Math.sin(yaw) * 0.694
      else {
        theta = 2.01
        distance = 2.12
        tx = 46.56
        tz = 27.2
        target = 1.49
        level = 1.97
      }
    } else if (a.pose === 'rail') {
      theta = yaw + 2.23
      distance = 2.63
      target = 1.14
      // Keep the viewer and the low sun together in the frame.
      if (['sunset', 'sunrise', 'afterglow'].includes(a.attention?.scene)) {
        theta = a.attention.yaw - PI - Math.min(0.49, (0.34 * w) / h)
        level = 1.61
        target = 1.27
        scale = 0.98
      }
    } else if (a.pose === 'sit') {
      target = a.pet ? 0.716 : 0.942
      level = 1.319
      distance = a.pet ? 2.67 : 2.41
      if (a.pet) {
        tx = x - 0.485
        tz = z - 0.403
        theta = yaw + 0.51
      }
    } else if (label === '撑伞') {
      theta = yaw + 0.38
      distance = 2.15
      level = 2.72 * a.height
      target = 1.53 * a.height
      scale = 1.58 / a.height
      tx += 0.08 * Math.cos(yaw)
      tz -= 0.08 * Math.sin(yaw)
    } else if (a.hand === 'dog') {
      theta = yaw + 0.72
      distance = 2.85
      level = 1.2
    }
    const cx = tx + Math.sin(theta) * distance,
      cz = tz + Math.cos(theta) * distance
    pos.set(cx, level, cz)
    zoom = requestedZoom = scale
    if (label === '牵狗' && a.dogPosition) yawCamera(cx, cz, a.dogPosition.x, a.dogPosition.z, level, a.dogSize * 0.88)
    else if (label === '坐看花火') yawCamera(cx, cz, ...burst, level, 23)
    else if (label === '广场花火' && life.show) yawCamera(cx, cz, ...burst, level, 14.2)
    else yawCamera(cx, cz, tx, tz, level, target)
    subject =
      a.kind === 'staff' || label === '牌局'
        ? null
        : {
            a,
            homeX: x,
            homeZ: z,
            eyeX: cx,
            eyeZ: cz,
            sitting: a.pose === 'mat',
            riding: !!a.bike,
            generation: a.generation,
          }
    speed = walk = 0
    setProjection()
    if (label === '牌局') return toast('草坪德州扑克　·　对准地垫，有空位时按 F 加入', 2300)
    if (label === '撑伞') label = parasolNames[a.umbrellaKind]
    toast(
      label +
        (['pose', 'photo', 'review'].includes(a.pose) && a.slot.place ? '　·　' + a.slot.place : '') +
        '　·　移动可退出跟拍',
      1600,
    )
  }
  function yawCamera(cx, cz, x, z, y, ty0) {
    yaw = ty = bearing + Math.atan2(cx - x, cz - z)
    pitch = tp = Math.atan2(ty0 - y, Math.hypot(cx - x, cz - z)) - Math.atan(0.2133 / zoom)
  }
  for (const [name, filter] of Object.entries(filters)) {
    const b = document.createElement('button')
    let next = 0
    b.textContent = tr(name)
    b.dataset.activity = name
    b.onclick = () => {
      const items = life.actors.filter(
        (a) =>
          (name === '上下车' || a.visible || a.bike) && (a.kind !== 'staff' || staffLabels.includes(name)) && filter(a),
      )
      if (name === '上下车') {
        items.sort((a, b) => a.wait - b.wait)
        const byStop = items.filter((a, i) => items.findIndex((b) => a.arrival === b.arrival) === i)
        if (byStop.length) observe(byStop[next++ % byStop.length], name)
        return
      }
      if (name === '坐看花火') items.sort((a, b) => a.slot.place - b.slot.place || b.z - a.z)
      if (name === '牵狗') items.sort((a, b) => b.seat - a.seat)
      if (name === '看海') items.sort((a, b) => Number(!!b.attention) - Number(!!a.attention))
      if (name === '咖啡') items.sort((a, b) => Number(b.kimono >= 0) - Number(a.kimono >= 0) || b.seat - a.seat)
      if (items.length) observe(items[next++ % items.length], name)
    }
    get('now').appendChild(b)
    buttons.push({ b, filter })
  }
  function activities() {
    const all = activeVisitors()
    get('liveCount').textContent = life.snapshot().visitors + tr(' 位游客')
    for (const { b, filter } of buttons)
      b.disabled =
        !(b.dataset.activity === '上下车' ? life.actors : all).some(filter) &&
        !life.actors.some(
          (a) => a.kind === 'staff' && a.visible && filter(a) && staffLabels.includes(b.dataset.activity),
        )
  }
  function view(i, playSky = false) {
    rig.reset()
    leave()
    if (i >= 21 && i <= 23) {
      if (day.state.festival) {
        panel()
        takeOver()
        day.set(13.1)
        pendingPortrait = i
        return
      }
      const crowd = activeVisitors().filter(
        (a) =>
          !a.child && a.state === 'event' && a.pose !== 'rail' && !a.resting && a.pose !== 'order' && a.pose !== 'buy',
      )
      const a =
        crowd.find((a) => a.pose === 'pose') ||
        crowd.find((a) => a === posePick) ||
        crowd.find((a) => a.pose === 'rest') ||
        crowd[0]
      if (a) {
        posePick = a
        observe(a, locations[i][0], i)
        return
      }
      toast('附近暂时没有适合拍摄的游客', 1500)
      return
    }
    if (i === 24 && !barista.onDuty) {
      release()
      takeOver()
      panel()
      deck = false
      pos.set(46.56, 1.87, 19.74)
      zoom = requestedZoom = 1
      setProjection()
      yawCamera(pos.x, pos.z, 46.56, 22.4, pos.y, 1.57)
      toast('咖啡馆营业时间　07:00 – 22:15')
      return
    }
    let spot = locations[i]
    if (i === 31 && w < h * 1.25) {
      spot = [...spot]
      spot[7] = 0.85
    }
    if (i === 29) {
      // Aim at the available half, preferring a bench with a seated neighbour.
      const places = life.sites.filter((s) => s.bench && Math.abs(s.z - 12.42) < 0.1 && life.canSit(s))
      const free = places.find(life.benchNeighbor) || places[0]
      if (free) {
        const x = free.x
        spot = [spot[0], x, 10.18, 1.62, x, 12.44, 0.57, 1]
      }
    }
    if (i === 28) {
      const dock = vehicles.rentals.find((b) => b.rack && b.dock.z > 33) || vehicles.rentals.find((b) => b.rack)
      // Centre the rider between rack and flowerbed so the rear wheel has room to turn.
      if (dock) spot = [spot[0], 109.26, dock.dock.z - 0.22, 1.62, 111.07, dock.dock.z, 0.72, 0.92]
      else {
        const b = vehicles.rentals[0],
          p = b.root.position
        const side = [PI / 2, -PI / 2, 0, PI]
          .map((k) => k + b.root.rotation.y)
          .map((k) => [p.x + 1.56 * sin(k), p.z + 1.56 * cos(k)])
          .find(([x, z]) => !collision(x, z, 0))
        if (side) spot = ['停放的自行车', ...side, 1.62, p.x, p.z, 0.64, 0.91]
      }
    }
    if (!spot) return
    release()
    takeOver()
    panel()
    focusPoint = i
    const fireworksView = fireworksViews.includes(spot)
    deck = i === 1 || i === 2 || i === 26 || (i >= 41 && i <= 45) || spot === waterfrontView || fireworksView
    if (i === 0) atHome()
    else {
      const [name, x, z, y, tx, tz, v, scale] = spot
      pos.set(x, y, z)
      rig.reset(scale)
      zoom = requestedZoom = scale
      yaw = ty = bearing + Math.atan2(x - tx, z - tz)
      pitch = tp = Math.atan2(v - y, Math.hypot(x - tx, z - tz)) - Math.atan(0.2133 / zoom)
      speed = 0
      walk = 0
      setProjection()
      camera.userData.seascape = i === 9 || i === 10 || i === 26
      if (i === 26) day.set(19 + 7 / 60)
      if (i === 10 && w < h) yaw = ty = yaw + 0.14
      if (i === 9 || i === 10) {
        if (playSky) day.sequence(i === 10)
        else day.set(i === 10 ? 6.25 : 17.75)
      }
      if (i === 15 || i === 16 || i === 48 || fireworksView) day.set(20.5)
    }
    toast(spot[0] + (playSky ? '　·　播放约 34 秒' : deck ? '　·　WASD 返回地面' : ''), 1700)
  }
  get('timeOpen').onclick = () => panel('timePanel')
  get('viewBtn').onclick = () => panel('views')
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => panel()
  get('seeDawn').onclick = () => view(10, true)
  get('seeDusk').onclick = () => view(9, true)
  get('seeMoon').onclick = () => view(26)
  function watchShift(morning) {
    leave()
    const a = morning ? barista : life.actors.find((b) => b.kind === 'staff' && b.shop?.id === 4)
    if (!a?.schedule) return
    release()
    takeOver()
    panel()
    deck = false
    speed = walk = 0
    const start = morning ? a.schedule[0].begin : a.shop.close - 3
    const end = morning ? a.shop.open + 5 : a.schedule.at(-1).end + 0.2
    day.segment(start / 60, end / 60)
    subject = { employee: a }
    toast(morning ? '咖啡馆早班　·　从公园入口到吧台' : '夜市收摊　·　从柜台到公园出口', 2100)
  }
  get('morningShift').onclick = () => watchShift(true)
  get('eveningShift').onclick = () => watchShift(false)
  get('leaveShow').onclick = () => {
    leave(false)
    release()
    takeOver()
    panel()
    deck = false
    speed = walk = 0
    pos.set(-6.8, 2.81, 9.3)
    yawCamera(pos.x, pos.z, -28, 7.62, pos.y, 1.21)
    zoom = requestedZoom = 1.23
    setProjection()
    day.segment(finale - 0.05, 21.75)
    toast('花火散场　·　各组陆续收拾离开')
  }
  get('teaTime').onclick = () => {
    release()
    takeOver()
    panel()
    leave()
    day.set(18)
    pendingTea = true
  }
  get('festival').onclick = () => {
    if (life.show || (day.state.hour >= 20 && day.state.hour < finale)) {
      day.set(12.75)
      restore(false)
      toast('午后 · 美利坚公园', 1400)
    } else view(15)
  }
  const hotkeys = '1234567890GBCNJKXYUIOZQ'
  locations.forEach(([label], idx) => {
    const b = document.createElement('button')
    b.innerHTML =
      '<kbd>' +
      (idx === 24
        ? '↵'
        : idx === 25
          ? '−'
          : idx === 26
            ? '='
            : idx >= 27
              ? ([',', '.', ';', '/', "'"][idx - 27] ??
                (fireworksViews.includes(locations[idx])
                  ? '花火'
                  : locations[idx] === oceanView ? '12F' : locations[idx] === islandView
                    ? '3F'
                    : idx >= 32 + hotelViews.length
                      ? '港区'
                      : idx >= 41 && idx <= 45
                        ? '观景'
                        : (idx >= 36 && idx <= 38) || [49, 50, 52].includes(idx)
                          ? '12F'
                          : '3F'))
              : idx === 23
                ? '人像'
                : (idx === 11 ? '⇧' : '') + hotkeys[idx]) +
      '</kbd>' +
      label
    localizeTree(b)
    b.dataset.place = idx
    b.onclick = () => view(idx)
    get('viewgrid').append(b)
  })
  get('faceSun').onclick = () => {
    takeOver()
    panel()
    const s = day.state.direction.clone()
    if (s.y < 0) s.negate()
    ty = yaw + Math.atan2(Math.sin(Math.atan2(-s.x, -s.z) - yaw), Math.cos(Math.atan2(-s.x, -s.z) - yaw))
    tp = Math.asin(s.y) - Math.atan(0.21333 / zoom)
  }
  function toGround() {
    if (!deck) return
    pos.set(focusPoint === 2 ? 64 : 0, 1.62, 7)
    deck = false
    tp = pitch = -0.181
    requestedZoom = 1
  }
  let manualLiftLook = false,
    draggedLift = false,
    liftYaw,
    liftPitch
  function turnView(dx, dy) {
    if (visit.moving || skywalk.moving) manualLiftLook = true
    ty -= dx
    tp = lookPitch(tp - dy)
  }
  function fpsLook(e) {
    if ((!locked && !fallback) || guide.open) return
    if (!e.movementX && !e.movementY) return
    if (Math.abs(e.movementX) > innerWidth * 0.79 || Math.abs(e.movementY) > innerHeight * 0.88) return
    takeOver()
    turnView((e.movementX * 0.00222) / zoom, (e.movementY * 0.00222) / zoom)
  }
  function free() {
    lockPending = false
    fallback = false
    document.body.classList.remove('locked')
    if (document.pointerLockElement) document.exitPointerLock()
    release()
  }
  function limited() {
    if (!lockPending || locked) return
    lockPending = false
    fallback = true
    document.body.classList.add('locked')
    toast('当前浏览器限制鼠标锁定，移入画面转向，Esc 退出', 3600)
  }
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === frame && !locked && !lockPending) {
      document.exitPointerLock()
      return
    }
    locked = document.pointerLockElement === frame
    lockPending = false
    fallback = false
    document.body.classList.toggle('locked', locked)
    if (!locked) {
      release()
      wake()
      document.body.classList.remove('hidden')
    }
    get('toast').classList.remove('show')
  })
  document.addEventListener('pointerlockerror', limited)
  document.addEventListener('mousemove', fpsLook)
  frame.addEventListener('click', (e) => {
    if (draggedLift && e.pointerType === 'mouse') {
      draggedLift = false
      return
    }
    if (e.pointerType === 'touch' || (coarse && e.pointerType !== 'mouse') || locked || lockPending) return
    if (!panels.every((name) => get(name).hidden)) {
      panel()
      return
    }
    if (fallback) {
      free()
      return
    }
    const homeBefore = isHome
    takeOver()
    if (homeBefore) tp = -0.147
    captureMouse()
  })
  function captureMouse() {
    frame.focus({ preventScroll: true })
    lockPending = true
    try {
      if (!frame.requestPointerLock) {
        limited()
        return
      }
      const attempt = frame.requestPointerLock()
      attempt?.catch(limited)
    } catch {
      limited()
    }
  }
  const coarse = matchMedia('(pointer:coarse)').matches
  const guide = get('guidebox')
  const alarm = get('alarm')
  const toast = (text, ms = 2100) => {
    const message = get('toast')
    clearTimeout(toastId)
    message.textContent = tr(text)
    message.classList.add('show')
    toastId = setTimeout(() => message.classList.remove('show'), ms)
  }
  function wake() {
    lastActive = performance.now()
    document.body.classList.remove('idle')
  }
  function setProjection() {
    fy = fy0 * zoom
    camera.fov = T.MathUtils.radToDeg(Math.atan((h * 0.5) / fy) * 2)
    camera.aspect = w / h
    camera.setViewOffset(w, h, 0, (-224 * fy0) / 1050, w, h)
  }
  function resize(width, height) {
    w = width
    h = height
    fy0 = Math.min((h * 1050) / 1086, w * (0.724 + 0.294 * clamp((1.333 - w / h) * 1.83, 0, 1)))
    adjust = clamp((1.333 - w / h) * 0.25, 0, 0.131)
    if (isHome) yaw = ty = adjust
    if (seat?.poker) frameTable(seat.radius)
    setProjection()
  }
  function release() {
    noEntry.reset()
    keys.clear()
    touch.clear()
    joyX = joyY = 0
    stickId = null
    get('stick').firstElementChild.nextElementSibling.style.transform = 'none'
  }
  function auto(turn) {
    if (!turn) wake()
    touring = turn
    active('tour', turn)
    get('tour').querySelector('span').textContent = tr(turn ? '暂停漫游' : '自动漫游')
    if (!turn) {
      ty = yaw
      tp = pitch
      requestedZoom = zoom
    }
  }
  function stopFollowing() {
    // A camera following a departing visitor can pass the public boundary.
    // Resume walking on the corresponding public pavement, outside traffic.
    if (subject?.riding && pos.z < 17.5) pos.set(106.47, 1.62, 18.6)
    if (subject && pos.z > 115) pos.set(103.55, 1.62, 113)
    subject = null
  }
  function takeOver() {
    camera.userData.seascape = false
    if (subject?.employee) clearStalls()
    stopFollowing()
    isHome = false
    cursor = 0
    homeStart = null
    if (touring) auto(false)
    wake()
  }
  function atHome() {
    rig.reset()
    camera.userData.seascape = false
    deck = false
    pos.copy(home)
    yaw = ty = adjust
    pitch = tp = 0
    zoom = requestedZoom = 1
    isHome = true
    speed = walk = 0
    setProjection()
  }
  function restore(notice = true) {
    rig.reset()
    leave()
    panel()
    const behind = pos.z < 0.96 || deck || pos.distanceTo(home) > 12
    release()
    takeOver()
    if (behind) {
      get('flash').animate([{ opacity: 0.96 }, { opacity: 0 }], { duration: 395, easing: 'ease-out' })
      atHome()
    } else
      homeStart = {
        time: 0,
        v: pos.clone(),
        yaw: Math.atan2(Math.sin(yaw - adjust), Math.cos(yaw - adjust)),
        pitch,
        zoom,
      }
    if (notice) toast('已回到原机位', 1340)
  }
  function toggleTour() {
    leave()
    panel()
    free()
    wake()
    release()
    homeStart = null
    if (touring) {
      auto(false)
      return
    }
    if (cursor === 0 && !isHome) {
      get('flash').animate([{ opacity: 0.79 }, { opacity: 0 }], { duration: 500 })
      atHome()
    }
    auto(true)
  }
  // Begin on the promenade, then use individually staged tracking shots.
  // Each shot stores the location, lateral travel, height change, pan, tilt and forward travel.
  const tourShots = [
    [1, -10, 2, -0.09, -0.018, 6],
    [2, 7, 1.45, 0.059, 0.01, 8],
    [7, 0, 0, 0.05, 0, 0],
    [8, -3, 0.2, -0.06, 0.012, 2],
    [6, 2, 0.13, 0.094, 0.001, 1.7],
    [4, -1.85, 0, -0.166, 0.007, 0.8],
    [5, 0.92, 0, 0.085, -0.01, 1.25],
    [3, 3.5, 0, 0.15, 0, 0],
  ]
  const introLength = 14,
    shotLength = 6
  function nextShot(s) {
    const [id, travel, up, pan, tilt, dolly] = tourShots[Math.floor(s)]
    const [, x, z, y, tx, tz, v, scale] = locations[id],
      k = (s % 1) - 0.5
    const axis = Math.atan2(x - tx, z - tz)
    pos.set(
      x + k * (travel * Math.cos(axis) - dolly * Math.sin(axis)),
      y + up * k,
      z - k * (travel * Math.sin(axis) + dolly * Math.cos(axis)),
    )
    yaw = bearing + axis + pan * k
    pitch = Math.atan2(v - y, Math.hypot(x - tx, z - tz)) - Math.atan(0.2133 / scale) + tilt * k
    zoom = scale
    focusPoint = id
    deck = id === 1 || id === 2
    setProjection()
  }
  const path = [
    [0, home.x, home.z, 1.62, 0, 0, 1],
    [4, -2.5, 10.28, 1.54, 0.103, -0.06, 1.02],
    [8, 0.2, 9.45, 1.28, 0.41, -0.115, 1.04],
    [12, 3.6, 9.12, 1.48, 0.745, -0.118, 1.025],
    [16, 6.95, 7, 1.77, 1.13, -0.142, 1],
    [20, 8.9, 4.28, 1.56, 1.42, -0.182, 1.01],
  ]
  function track(dt) {
    cursor += dt
    if (cursor >= introLength + tourShots.length * shotLength) {
      auto(false)
      cursor = 0
      atHome()
      return
    }
    isHome = false
    if (cursor >= introLength) {
      nextShot((cursor - introLength) / shotLength)
      return
    }
    const i = path.findIndex((k) => k[0] > cursor) - 1,
      a = path[i],
      b = path[i + 1]
    const last = path[Math.max(i - 1, 0)],
      next = path[Math.min(path.length - 1, i + 2)]
    const s = (cursor - a[0]) / (b[0] - a[0])
    const sample = (j) =>
      0.5 *
      (2 * a[j] +
        (-last[j] + b[j]) * s +
        (2 * last[j] - 5 * a[j] + 4 * b[j] - next[j]) * s * s +
        (-last[j] + 3 * a[j] - 3 * b[j] + next[j]) * s * s * s)
    pos.set(sample(1), sample(3), sample(2))
    yaw = sample(4) + adjust * clamp(1 - cursor / 7, 0, 1)
    pitch = sample(5)
    zoom = sample(6)
    setProjection()
  }
  let play,
    seat = null,
    rising = null,
    bicycle = null,
    rideSpeed = 0,
    travel = 0
  const { sin, cos, hypot, PI } = Math
  function footing(x, z) {
    if (onSkywalk(pos)) return skywalkFloor
    return pos.y > 23 && z < -67 ? floors[1] : pierFloor(x, z, pos.y)
  }
  function blocked(x, z, margin = 0, signal = false, cameraY = -Infinity) {
    if (onSkywalk(pos)) return !onBridge(x, z, margin)
    const inside = visit.blocked(x, z, pos.y, !!bicycle)
    if (inside !== undefined) return inside
    const gate = harborGate(x, z, margin)
    if (gate) {
      if (signal) noEntry.bump(gate, x)
      return true
    }
    return (
      x < -65.98 ||
      beyondQuay(x, z, margin) ||
      pierBlocked(x, z, margin, pos.y) ||
      (bicycle && x > 40 && x < 56 && z > 18.68 && z < 31.35) ||
      obstacles.some(
        ([l, r, b, t, top = Infinity]) =>
          x > l - margin && x < r + margin && z > b - margin && z < t + margin && cameraY < top + margin,
      )
    )
  }
  function collision(x, z, at, signal = false) {
    if (blocked(x, z, bicycle ? 0.09 : 0, signal)) return true
    if (bicycle) {
      // Both wheels must clear edges and furniture, including during a turn.
      for (const d of [-0.56, 0.75]) {
        const X = x + sin(at) * d,
          Z = z + cos(at) * d
        if (blocked(X, Z, 0.085, signal) || Math.abs(footing(X, Z) - footing(x, z)) > 0.34) return true
      }
    }
    if (life.hotelPeople?.blocks?.(x, z, pos)) return true
    if (onSkywalk(pos) || (pos.y > 4.7 && z < -17)) return false
    if (vehicles.collides(x, z, bicycle ? 0.65 : 0.31, pos.x, pos.z)) return true
    const nearer = (px, pz, d) => hypot(px - x, pz - z) < d && hypot(px - pos.x, pz - pos.z) > hypot(px - x, pz - z)
    return (
      life.actors.some(
        (a) =>
          a.visible &&
          !a.cabin &&
          (nearer(a.x, a.z, bicycle ? 0.88 : 0.49) ||
            (a.dogPosition && nearer(a.dogPosition.x, a.dogPosition.z, bicycle ? 0.72 : 0.37))),
      ) ||
      vehicles.rentals.some(
        (b) => !b.rack && b !== bicycle && nearer(b.root.position.x, b.root.position.z, bicycle ? 0.96 : 0.54),
      )
    )
  }
  function move(dx, dz, signal = true) {
    const count = Math.max(1, Math.ceil(hypot(dx, dz) / 0.12))
    const at = yaw - bearing + PI
    for (let i = 0; i < count; i++) {
      const nx = pos.x + dx / count,
        nz = pos.z + dz / count
      if (!collision(nx, pos.z, at, signal)) pos.x = nx
      if (!collision(pos.x, nz, at, signal)) pos.z = nz
    }
  }
  function leave(restore = true) {
    noEntry.reset()
    manualLiftLook = false
    liftYaw = undefined
    skywalk.reset()
    if (flight) endFlight()
    visit.reset()
    rising = null
    if (seat) {
      rig.hide()
      if (restore) {
        pos.x = seat.from.x
        pos.z = seat.from.z
        clearStalls()
      }
      seat = null
      life.setPlayerSeat(null)
    }
    if (bicycle) {
      const bike = bicycle,
        a = bike.root.rotation.y
      // Pull off the straight part of the cycle lane before putting the
      // bike down. Check both wheels for the entire sideways displacement.
      const z = bike.root.position.z
      const left = lane(z, false, false, true)
      const right = lane(z, false, false)
      const centre = (left + right) / 2
      const clearance = (right - left) / 2 + 0.7
      const offset = bike.root.position.x - centre
      if (restore && Math.abs(offset) < clearance && z > 37.5 && z < 104) {
        const side = Math.sign(offset) || 1
        for (const edge of [side, -side]) {
          const dx = (clearance + 0.06) * edge - offset
          if (Math.abs(dx) > 1.7) continue
          let free = true
          for (let j = 1; j <= 10; j++) {
            if (collision(pos.x + (dx * j) / 10, pos.z, a)) {
              free = false
              break
            }
          }
          if (!free) continue
          pos.x += dx
          bike.root.position.x += dx
          break
        }
      }
      bike.root.rotation.set(0, a, 0)
      rig.hide()
      bike.ridden = false
      bicycle = null
      rideSpeed = 0
      const { x: bx, z: bz } = bike.root.position
      const returnBike = () => {
        bike.root.position.copy(bike.dock)
        bike.root.rotation.y = PI / 2
        bike.rack = true
        const dx = pos.x - bike.dock.x,
          dz = pos.z - bike.dock.z
        if (restore && hypot(dx, dz) < 3.1) {
          const toward = bearing + Math.atan2(dx, dz) - yaw
          ty = yaw + Math.atan2(sin(toward), cos(toward))
          tp = -Math.atan2(0.92, hypot(dx, dz)) - Math.atan(0.2133 / requestedZoom)
        }
        if (restore) toast('此处不宜停车，自行车已归还车架')
      }
      if ((bx > 90.9 && bx < 103.22) || (bz > 37.5 && Math.abs(bx - centre) < clearance)) {
        returnBike()
        return
      }
      // Stand alongside the parked frame, leaving the aisle and wheel clear.
      if (restore) {
        for (const radius of [0.92, 1.26, 1.56])
          for (const offset of [PI / 2, -PI / 2, PI, 0, PI * 0.75, -PI * 0.75]) {
            const x = pos.x + sin(a + offset) * radius,
              z = pos.z + cos(a + offset) * radius
            if (
              !collision(x, z, a) &&
              !life.actors.some((n) => n.visible && hypot(x - n.x, z - n.z) < 0.52) &&
              !vehicles.collides(x, z, 0.34)
            ) {
              pos.x = x
              pos.z = z
              ty = yaw + Math.atan2(sin(offset + PI), cos(offset + PI))
              tp = -Math.atan2(0.99, radius) - 0.21
              toast('自行车停在这里，再按 F 可继续骑', 1600)
              return
            }
          }
        returnBike()
      }
    }
  }
  function stand() {
    if (!seat) return leave()
    if (seat.bed) tp = -0.33
    const original = pos.clone(),
      origin = seat.from
    const distance = hypot(original.x - origin.x, original.z - origin.z)
    // Leave by the side used to approach. Keep the feet clear of the seat.
    const spot = original.clone().lerp(origin, Math.min(1, 1.19 / Math.max(0.02, distance)))
    if (!blocked(spot.x, spot.z)) seat.from = spot
    leave()
    const dest = pos.clone()
    dest.y = 1.62 + footing(dest.x, dest.z)
    rising = { original, dest, age: 0 }
    pos.copy(original)
  }
  function settle(s) {
    if (s.bench && !s.side) s = life.benchSeat(s)
    if (!s || harborGate(s.x, s.z) || !life.setPlayerSeat(s)) return false
    takeOver()
    rising = null
    seat = { ...s, from: pos.clone(), age: 0 }
    const delta = bearing + s.yaw + PI - yaw
    ty = yaw + Math.atan2(sin(delta), cos(delta))
    tp = s.bed ? -0.14 : s.rail ? -0.19 : s.desk ? -0.88 : s.chair ? -0.42 : -0.26
    requestedZoom = 1
    return true
  }
  function seatHeight(s) {
    return footing(s.x, s.z) + (s.bed ? 1.117 : s.cushion ? s.cushion + 0.8 : s.poker ? 1.53 : s.rail ? 1.38 : 1.16)
  }
  function lookAtNeighbor(a, game = false) {
    if (!a || life.benchNeighbor(seat) !== a) return
    const delta = bearing + Math.atan2(seat.x - a.x, seat.z - a.z) - yaw
    ty = yaw + Math.atan2(sin(delta), cos(delta))
    const eye = footing(seat.x, seat.z) + 1.16
    const target = (a.floor || 0) + 0.45 + (game ? 0.66 : 0.77) * a.height
    requestedZoom = game ? 0.81 : 1
    tp = Math.atan2(target - eye, hypot(seat.x - a.x, seat.z - a.z)) - Math.atan(0.2133 / requestedZoom)
  }
  function playTable(table) {
    free()
    const angle = (table.human.place * PI) / 2
    const radius = w < h ? 2.86 : 2.28
    settle({ poker: true, radius, x: table.x + sin(angle) * radius, z: table.z + cos(angle) * radius, yaw: PI + angle })
    frameTable(radius)
  }
  function frameTable(radius) {
    const short = w >= h && h < 540
    requestedZoom = w < h ? 0.72 : short ? 0.86 : 0.96
    const lift = short ? clamp((540 - h) / 2000, 0, 0.1) : w >= h && h > 690 ? clamp((930 - h) / 3300, 0, 0.07) : 0
    tp = -Math.atan2(1.03, radius) - Math.atan(0.2133 / requestedZoom) + lift
  }
  function mount(b) {
    takeOver()
    const docked = b.rack
    const at = docked ? 0 : b.root.rotation.y
    const p = docked ? pos : { x: b.root.position.x - 0.17 * sin(at), z: b.root.position.z - 0.17 * cos(at) }
    bicycle = b
    const dir = [at, at + PI, at + PI / 2, at - PI / 2].find((angle) => !collision(p.x, p.z, angle))
    if (dir == null) {
      bicycle = null
      toast('请到车旁空旷的位置再上车')
      return
    }
    pos.x = p.x
    pos.z = p.z
    b.rack = false
    b.ridden = true
    rideSpeed = 0
    travel = b.travel || 0
    yaw = ty = bearing + dir - PI
    pitch = tp = -0.47
    zoom = requestedZoom = rig.baseZoom
    setProjection()
    cycle(0, 0, 0)
    toast(
      coarse ? '摇杆前推骑行，后拉刹车，左右转向，双指调远近' : 'W 踩踏　S 刹车　A / D 转向　滚轮 调远近　F 下车',
      3000,
    )
  }
  function cycle(dt, f, r) {
    const a = yaw - bearing + PI
    const target = Math.max(0, f) * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7.6 : 5.45)
    rideSpeed = lerp(rideSpeed, target, 1 - Math.exp(-dt * (f < 0 ? 10 : f > 0 ? 2.45 : 1.58)))
    if (rideSpeed < 0.045) rideSpeed = 0
    const x0 = pos.x,
      z0 = pos.z
    if (collision(x0, z0, a, !!(f || r))) {
      yaw = ty = bearing + bicycle.root.rotation.y - PI
      rideSpeed = 0
    }
    if (rideSpeed > 0) move(-sin(yaw - bearing) * dt * rideSpeed, -cos(yaw - bearing) * dt * rideSpeed)
    const distance = hypot(pos.x - x0, pos.z - z0)
    if (dt > 0 && distance < rideSpeed * dt * 0.45) rideSpeed = 0
    const heading = yaw - bearing + PI
    const frame = bicycle.root
    const yawDelta = heading - frame.rotation.y
    const turn = dt > 0 ? Math.atan2(sin(yawDelta), cos(yawDelta)) / dt : 0
    const lean = lerp(frame.rotation.z, clamp(-turn * rideSpeed * 0.019, -0.16, 0.16), 1 - Math.exp(-dt * 8))
    const x = pos.x + 0.17 * sin(heading),
      z = pos.z + 0.17 * cos(heading)
    const ground = (d) => footing(x + d * sin(heading), z + d * cos(heading))
    const rear = ground(-0.5),
      front = ground(0.5)
    const y = (rear + front) * 0.5
    frame.rotation.set(-Math.atan(front - rear), heading, lean, 'YXZ')
    frame.position.set(x, y + 0.006, z)
    travel += distance
    bicycle.travel = travel
    bicycle.animate(travel, 0, 0, travel / bikeFit.rollout, false, {}, 0)
    pos.y = y + 1.64 + sin((travel / bikeFit.rollout) * 2) * 0.005
  }
  function employeeCamera(a) {
    const { x, z, shift, shop: s } = a
    let cx,
      cz,
      level,
      target = 1.15,
      scale = 1.23,
      tx = x,
      tz = z
    if (shift === 'inbound' || shift === 'outbound') {
      cx = x + (s.cafe ? 2.04 : -2.16)
      cz = z + 1.48
      level = 2.38
      target = 0.99
      if (s.cafe && x < 39) {
        cx = x - 2.17
        cz = z + 1.42
      }
      if (s.cafe && z <= 21.9 && x >= 39) {
        cx = x - 0.95
        cz = z - 2.68
        level = 1.77
      }
      if (s.cafe && x > 44 && z >= 18 && z < 22) {
        cx = 48.29
        cz = 19.94
        level = 1.84
      }
      if (!s.cafe && z < 22) {
        cx = x - 1.69
        cz = 22.96
        level = 1.63
      }
      if (!s.cafe && z >= 22) {
        cx = x + 2.19
        cz = z - 1.39
        level = 2.16
      }
    } else if (['lock', 'unlock', 'opening', 'closing'].includes(shift)) {
      cx = x + (s.cafe ? 1.5 : 1.43)
      cz = z + (s.cafe ? -0.89 : 0.97)
      level = s.cafe ? 1.97 : 1.63
      target = s.cafe ? 1.48 : 1.25
      scale = 1.38
    } else if (s.cafe) {
      const inside = shift === 'enter' || shift === 'exit'
      cx = inside ? 45.98 : 47.37
      cz = inside ? 24.56 : 26.17
      level = inside ? 2.27 : 1.88
      target = inside ? 1.34 : 1.54
      scale = inside ? 0.98 : 1.47
      if (inside && z < 25) {
        cx = 44.93
        cz = 25.28
      }
      if (inside && z > 26.97) {
        cx = 48.19
        cz = 28.72
        level = 1.96
        target = 1.55
        scale = 1.31
      }
    } else if (shift === 'enter' || shift === 'exit') {
      cx = s.x - 0.26
      cz = 18.26
      level = 1.6
      scale = 1.08
    } else if (shift === 'dress' || shift === 'undress') {
      cx = x - 1.27
      cz = 17.98
      level = 1.49
      target = 1.29
      scale = 1.21
    } else {
      cx = s.x - 0.76
      cz = 15.27
      level = 1.63
      target = 1.29
      scale = 1.57
    }
    pos.set(cx, level, cz)
    zoom = requestedZoom = scale
    setProjection()
    yawCamera(cx, cz, tx, tz, level, target)
  }
  // Resolve the follow camera after the shift and door positions have updated,
  // including the very first frame following a time jump.
  function afterLife() {
    if (flight) return
    if (pendingTea) {
      pendingTea = false
      const seat = life.actors.find((a) => a.visible && a.kimono >= 0 && a.slot?.inside)
      if (seat) observe(seat, '和服茶客')
      else view(24)
      camera.position.copy(world(pos))
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    }
    if (subject?.employee) {
      if (subject.employee.visible) employeeCamera(subject.employee)
      else {
        subject = null
        clearStalls()
      }
    } else if (
      !touring &&
      !deck &&
      !barista.onDuty &&
      barista.openness < 0.76 &&
      pos.x > 42.26 &&
      pos.x < 50.87 &&
      pos.z > 22.12 &&
      pos.z < 29.56
    ) {
      subject = null
      leave(false)
      pos.set(46.56, 1.87, 20.11)
      yawCamera(pos.x, pos.z, 46.56, 22.4, pos.y, 1.55)
      toast('咖啡馆已打烊　·　回到露台')
    } else return
    camera.position.copy(world(pos))
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  }
  // The camera has its own position. Player, seat, bicycle and hotel's floor
  // don't move with it, and the ordinary navigation constraints stay intact.
  function endFlight() {
    yaw = ty = flight.yaw
    pitch = tp = flight.pitch
    zoom = requestedZoom = flight.zoom
    camera.userData.seascape = flight.seascape
    if (flight.captured) free()
    flight = null
    release()
    setProjection()
    document.body.classList.remove('flying')
    get('flightInfo').hidden = true
  }
  function toggleFlight() {
    if (visit.moving || skywalk.moving) return toast('电梯到站后可开启自由视角')
    if (flight) {
      for (const code of keys) untilRelease.add(code)
      endFlight()
      toast('已回到原视角', 1250)
      return
    }
    const seascape = camera.userData.seascape
    const anchor = walkingView() || bicycle || seat ? pos.clone() : null
    if (seat) anchor.set(seat.x, seatHeight(seat), seat.z)
    takeOver()
    release()
    panel()
    rideSpeed = speed = 0
    const captured = !locked && !fallback && !lockPending && !coarse
    flight = {
      eye: local(camera.position),
      anchor,
      yaw,
      pitch,
      direction: pitch + centerTilt(),
      zoom,
      seascape,
      boost: 1,
      captured,
    }
    if (anchor) {
      if (!camera.userData.thirdPerson || seat) {
        requestedZoom = zoom = 1
        setProjection()
      }
      rig.detach(flight, seat, bicycle, blocked, footing, centerTilt())
      yaw = ty = camera.rotation.y
      pitch = tp = camera.rotation.x
    }
    if (captured) captureMouse()
    document.body.classList.add('flying')
    get('flightInfo').hidden = false
    get('toast').classList.remove('show')
  }
  // The asymmetric frustum puts the center pixel above the optical axis.
  // Recompute that ray when zoom or aspect changes, including at the poles.
  function centerTilt() {
    const m = camera.projectionMatrix.elements
    return Math.atan2(m[9], m[5])
  }
  function lookPitch(value) {
    if (!flight) return clamp(value, -1.63, 1.26)
    const offset = centerTilt()
    return clamp(value, -PI / 2 - offset, PI / 2 - offset)
  }
  function steerView(dt) {
    const v = 1 - Math.exp(-dt * (locked ? 39 : 16.5))
    ty += ((keys.has('ArrowLeft') - keys.has('ArrowRight')) * dt * 1.42) / zoom
    if (Math.abs(requestedZoom - zoom) > 0.00002) {
      zoom = lerp(zoom, requestedZoom, v)
      setProjection()
    }
    tp = lookPitch(tp + ((keys.has('ArrowUp') - keys.has('ArrowDown')) * dt * 1.23) / zoom)
    yaw = lerp(yaw, ty, v)
    pitch = lookPitch(lerp(pitch, tp, v))
  }
  function fly(dt) {
    const down = (k) => +keys.has(k)
    steerView(dt)
    const fast = down('ShiftLeft') || down('ShiftRight')
    flight.boost = clamp(flight.boost + dt * (fast ? 5 : -22), 1, 10)
    const f = down('KeyW') - down('KeyS') - joyY,
      side = down('KeyD') - down('KeyA') + joyX
    const a = yaw - bearing,
      b = pitch + centerTilt()
    const dx = cos(a) * side - sin(a) * f * cos(b),
      dz = -sin(a) * side - cos(a) * f * cos(b),
      dy = f * sin(b)
    const step = (4.8 * dt * flight.boost) / Math.max(1, hypot(dx, dy, dz))
    const p = flight.eye
    p.x += dx * step
    p.z += dz * step
    p.y = clamp(p.y + dy * step, 0.15, 450)
    const distance = hypot(p.x, p.z)
    if (distance > 780) {
      p.x *= 780 / distance
      p.z *= 780 / distance
    }
    const msg = flight.boost.toFixed(1).replace(/\.0$/, '') + '×'
    if (get('flySpeed').textContent !== msg) get('flySpeed').textContent = msg
    camera.position.copy(world(p))
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  }
  function update(t, dt) {
    rig.hide()
    const turn = visit.update(pos, dt, toast)
    if (flight) {
      fly(dt)
      if (flight.anchor) rig.spectate(dt, flight, bicycle, seat, footing, play)
      return
    }
    if (skywalk.moving || turn !== null) {
      // The cabin guides the player's feet. Once they look around, keep
      // their chosen heading through arrival instead of forcing a turn.
      const guided = skywalk.moving && skywalk.update(pos, dt, centerTilt())
      if (keys.has('ArrowLeft') || keys.has('ArrowRight') || keys.has('ArrowUp') || keys.has('ArrowDown'))
        manualLiftLook = true
      if (!manualLiftLook) {
        if (guided) {
          yaw = ty = guided[0]
          pitch = tp = guided[1]
        } else {
          if (liftYaw === undefined) {
            liftYaw = yaw
            liftPitch = pitch
          }
          const angle = bearing + lobbyAngle + PI - liftYaw
          yaw = ty = liftYaw + Math.atan2(sin(angle), cos(angle)) * turn
          pitch = tp = lerp(liftPitch, -0.179, turn)
        }
      }
      steerView(dt)
      if (!skywalk.moving && !visit.moving) {
        liftYaw = undefined
        manualLiftLook = false
      }
      speed = 0
      camera.position.copy(world(pos))
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      return
    }
    if (pendingPortrait && !day.state.festival) {
      const i = pendingPortrait
      pendingPortrait = 0
      view(i)
    }
    if (!get('views').hidden && t > liveRefresh + 0.38) {
      liveRefresh = t
      activities()
    }
    if (subject && !subject.employee) {
      const { a, eyeX, eyeZ, homeX, homeZ, riding, generation } = subject
      const point = a.bike || a
      if (
        (!a.visible && !a.bike) ||
        generation !== a.generation ||
        riding !== !!a.bike ||
        a.state === 'leave' ||
        (subject.sitting && a.pose !== 'mat') ||
        Math.hypot(point.x - homeX, point.z - homeZ) > 18
      )
        stopFollowing()
      else {
        pos.x = eyeX + point.x - homeX
        pos.z = eyeZ + point.z - homeZ
        if (riding) {
          pos.y = point.y + 1.22 * a.height
          if (point.z > 22 && homeZ <= 22) stopFollowing()
        }
      }
    }

    if (
      touring &&
      panels.every((a) => get(a).hidden) &&
      performance.now() - lastActive > 2600 &&
      !coarse &&
      !guide.open &&
      !get('dock').matches(':hover') &&
      !get('top').matches(':hover') &&
      !touch.size
    )
      document.body.classList.add('idle')
    const v = 1 - Math.exp(-dt * (locked ? 39 : 16.5))
    if (homeStart) {
      const s = homeStart
      s.time += dt
      const f = T.MathUtils.smootherstep(s.time, 0, 0.84)
      pos.lerpVectors(s.v, home, f)
      ty = yaw = adjust + s.yaw * (1 - f)
      pitch = tp = s.pitch * (1 - f)
      zoom = requestedZoom = lerp(s.zoom, 1, f)
      setProjection()
      speed = 0
      if (f === 1) {
        homeStart = null
        atHome()
      }
    } else if (touring) {
      track(dt)
      speed = 0
    } else {
      const down = (k) => +keys.has(k)
      ty += ((down('ArrowLeft') - down('ArrowRight')) * dt * 1.42) / zoom
      tp = clamp(tp + ((down('ArrowUp') - down('ArrowDown')) * dt * 1.23) / zoom, -1.63, 1.26)
      if (bicycle) ty -= (down('KeyD') - down('KeyA') + joyX) * dt * 1.86
      yaw = lerp(yaw, ty, v)
      pitch = lerp(pitch, tp, v)
      if (Math.abs(requestedZoom - zoom) > 0.00002) {
        zoom = lerp(zoom, requestedZoom, v)
        setProjection()
      }
      const a = yaw - bearing,
        f = down('KeyW') - down('KeyS') - joyY,
        r = down('KeyD') - down('KeyA') + joyX
      const mag = Math.hypot(f, r)
      let rate = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.4 : 2.95) / Math.max(1, mag)
      const dx = (Math.cos(a) * r - Math.sin(a) * f) * dt * rate,
        dz = (-Math.sin(a) * r - Math.cos(a) * f) * dt * rate
      if (mag) toGround()
      const x0 = pos.x,
        z0 = pos.z
      if (seat && (mag || !life.canSit(seat))) stand()
      if (rising) {
        rising.age += dt
        const u = T.MathUtils.smootherstep(rising.age, 0, 0.41)
        pos.lerpVectors(rising.original, rising.dest, u)
        if (u === 1) rising = null
      } else if (bicycle) cycle(dt, f, r)
      else if (seat) {
        seat.age += dt
        const progress = T.MathUtils.smootherstep(seat.age, 0, seat.bed ? 0.84 : 0.55)
        // The bed anchor is under the hips. Ease the camera back onto
        // the pillow and lower it only once it has cleared the bed edge.
        const back = seat.bed ? 0.657 * progress : 0
        pos.x = lerp(seat.from.x, seat.x - back * sin(seat.yaw), progress)
        pos.z = lerp(seat.from.z, seat.z - back * cos(seat.yaw), progress)
        pos.y = lerp(
          seat.from.y,
          seatHeight(seat) + 0.004 * sin(t * 1.97),
          seat.bed ? progress * progress : progress,
        )
      } else if (mag) {
        move(dx, dz)
        wake()
      }
      speed = Math.hypot(pos.x - x0, pos.z - z0) / Math.max(0.00001, dt)
      walk += speed * dt
      if (!deck && !subject && !seat && !bicycle && !rising)
        pos.y = lerp(pos.y, 1.62 + footing(pos.x, pos.z) + Math.sin(walk * 6.3) * Math.min(speed, 0.95) * 0.021, v)
    }
    camera.position.copy(world(pos))
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    if (walkingView() || bicycle) rig.move(dt, pos, yaw, pitch, centerTilt(), blocked, footing, play, bicycle)
    else if (seat?.bed && seat.age >= 0.84) rig.recline(seat, false)
    noEntry.update(dt, pos)
  }
  function walkingView() {
    return !(
      touring ||
      homeStart ||
      flight ||
      subject ||
      deck ||
      seat ||
      bicycle ||
      rising ||
      visit.moving ||
      skywalk.moving
    )
  }
  function dolly(steps) {
    if (!flight && (walkingView() || bicycle)) requestedZoom = rig.scroll(steps, requestedZoom)
    else requestedZoom = clamp(requestedZoom * Math.exp(-steps * 0.135), 0.72, 2.85)
  }
  function afterFrame() {
    if (!snap || performance.now() < snap) return
    snap = false
    frame.toBlob((blob) => {
      if (!blob) {
        toast('未能保存照片，请重试')
        return
      }
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'BE-KOBE-' + Date.now() + '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 15000)
      toast('已生成无界面照片')
    }, 'image/png')
  }
  function snapPhoto() {
    life.cameraShot = (life.cameraShot || 0) + 1
    snap = performance.now() + (walkingView() ? 390 : 0)
    get('flash').animate([{ opacity: 0.7 }, { opacity: 0 }], { duration: 310 })
    wake()
  }
  async function mute() {
    const on = await sound.toggle()
    active('sound', on)
    get('sound').setAttribute('aria-label', tr(on ? '关闭环境声' : '打开环境声'))
    toast(on ? '已开启港口环境声' : '环境声已关闭')
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('当前浏览器不支持全屏')
    }
  }
  document.addEventListener('fullscreenchange', () => active('full', !!document.fullscreenElement))
  if (!document.fullscreenEnabled) get('full').style.display = 'none'
  get('full').onclick = fullscreen
  get('sound').onclick = mute
  get('home').onclick = () => restore()
  get('snap').onclick = snapPhoto
  get('tour').onclick = toggleTour
  get('guide').onclick = () => {
    panel()
    free()
    guide.showModal()
  }
  get('close').onclick = () => guide.close()
  guide.onclick = (e) => {
    if (e.target === guide) guide.close()
  }
  guide.addEventListener('close', wake)
  addEventListener('blur', () => {
    release()
    untilRelease.clear()
    if (fallback) free()
  })
  addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || guide.open || alarm.open) return
    if (e.repeat && untilRelease.has(e.code)) return
    if (e.code === 'Tab' && !e.ctrlKey && panels.every((k) => get(k).hidden)) {
      e.preventDefault()
      wake()
      if (!e.repeat) toggleFlight()
      return
    }
    if (flight && e.code === 'Space') {
      e.preventDefault()
      return
    }
    if (e.ctrlKey) return
    if (bicycle && !flight && e.code === 'KeyE') {
      if (!e.repeat) life.bell = (life.bell || 0) + 1
      return
    }
    if (flight && /^(Key[WASD]|Arrow.*|Shift.*)$/.test(e.code)) {
      e.preventDefault()
      keys.add(e.code)
      wake()
      return
    }
    wake()
    if (e.code === 'Escape') {
      panel()
      free()
      document.body.classList.remove('hidden')
      if (touring) auto(false)
      return
    }
    if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') {
      if (e.code.startsWith('Arrow') || e.code === 'Space') return
    }
    if (
      e.code === 'KeyE' ||
      (!e.shiftKey && (/^Key[FB]$/.test(e.code) || (e.code === 'KeyJ' && life.benchNeighbor(seat))))
    ) {
      e.preventDefault()
      if (!e.repeat && panels.every((k) => get(k).hidden)) play?.act(e.code[3])
      return
    }
    const quick = ['Comma', 'Period', 'Semicolon', 'Slash', 'Quote'].indexOf(e.code)
    if (quick >= 0 && !e.repeat) {
      e.preventDefault()
      view(27 + quick)
      return
    }
    if (e.code === 'Enter' && !e.repeat && e.target.tagName !== 'BUTTON' && !guide.open) {
      e.preventDefault()
      view(24)
      return
    }
    if (e.code === 'Equal' && !e.repeat) {
      view(26)
      return
    }
    if (e.code === 'Minus' && !e.repeat && !guide.open) {
      view(25)
      return
    }
    if (/^Key[GBCNJKXYUIOZQ]$/.test(e.code) && !e.repeat) {
      view(hotkeys.indexOf(e.code[3]))
      return
    }
    if (/^(Digit|Numpad)[0-9]$/.test(e.code) && !e.repeat) {
      view((Number(e.code.slice(-1)) + 9) % 10)
      return
    }
    if (e.code === 'Space' && e.target.tagName === 'BUTTON' && e.target.dataset.keyboard === 'tab') return
    if (e.code === 'Tab') {
      requestAnimationFrame(() => {
        if (document.activeElement.tagName === 'BUTTON') document.activeElement.dataset.keyboard = 'tab'
      })
    }
    if (/^(Key[WASD]|Arrow)/.test(e.code)) {
      e.preventDefault()
      keys.add(e.code)
      takeOver()
      return
    }
    if (e.code.startsWith('Shift')) {
      keys.add(e.code)
      return
    }
    if (e.repeat) return
    const act = {
      KeyV: () => panel('views'),
      KeyT: () => panel('timePanel'),
      KeyL: day.toggle,
      BracketLeft: () => day.step(-0.5),
      BracketRight: () => day.step(0.5),
      KeyR: restore,
      KeyM: mute,
      KeyP: snapPhoto,
      Space: toggleTour,
      KeyF: fullscreen,
      KeyH: () => document.body.classList.toggle('hidden'),
      Escape: () => {
        document.body.classList.remove('hidden')
        if (touring) auto(false)
      },
    }[e.code]
    if (act) {
      e.preventDefault()
      act()
    }
  })
  addEventListener('keyup', (e) => {
    keys.delete(e.code)
    untilRelease.delete(e.code)
  })
  addEventListener('pointermove', wake, { passive: true })
  addEventListener(
    'pointerdown',
    () => {
      wake()
      for (const btn of document.querySelectorAll('button[data-keyboard]')) delete btn.dataset.keyboard
    },
    { passive: true },
  )
  const dist = () => {
    const [a, b] = touch.values()
    return Math.max(3, Math.hypot(a.x - b.x, a.y - b.y))
  }
  frame.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      draggedLift = false
      if (locked || fallback || (!visit.moving && !skywalk.moving)) return
    }
    if (e.button !== 0 || touch.size >= 2) return
    if (!panels.every((name) => get(name).hidden)) {
      panel()
      return
    }
    frame.focus({ preventScroll: true })
    frame.setPointerCapture(e.pointerId)
    touch.set(e.pointerId, { x: e.clientX, y: e.clientY })
  })
  frame.addEventListener('pointermove', (e) => {
    if (!touch.has(e.pointerId)) return
    const prev = touch.get(e.pointerId),
      x = e.clientX,
      y = e.clientY,
      dx = x - prev.x,
      dy = y - prev.y
    if (!dx && !dy) return
    if (e.pointerType === 'mouse') {
      if (!draggedLift && hypot(dx, dy) < 3) return
      draggedLift = true
    }
    takeOver()
    const old = touch.size === 2 ? dist() : 1
    prev.x = x
    prev.y = y
    if (touch.size === 2) {
      dolly(Math.log(old / dist()) / 0.135)
      return
    }
    turnView((dx * 1.23) / fy, (dy * 1.23) / fy)
  })
  const lift = (e) => touch.delete(e.pointerId)
  for (let name of ['pointerup', 'pointercancel', 'lostpointercapture']) frame.addEventListener(name, lift)
  frame.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      takeOver()
      const steps = e.deltaY / (e.deltaMode === 1 ? 3 : e.deltaMode === 2 ? 1 : 100)
      dolly(clamp(steps, -10, 10))
    },
    { passive: false },
  )
  const stick = get('stick')
  function joystick(e) {
    if (e.pointerId !== stickId) return
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2
    const m = Math.max(Math.hypot(x, y), r.width * 0.32)
    joyX = x / m
    joyY = y / m
    stick.querySelector('i').style.transform = 'translate(' + joyX * 29 + 'px,' + joyY * 29 + 'px)'
  }
  stick.onpointerdown = (e) => {
    takeOver()
    stick.setPointerCapture(e.pointerId)
    stickId = e.pointerId
    joystick(e)
  }
  stick.onpointermove = joystick
  stick.onlostpointercapture = () => {
    stickId = null
    joyX = joyY = 0
    stick.querySelector('i').style.transform = 'none'
  }
  setTimeout(() => {
    if (isHome && !locked) toast(coarse ? '左侧摇杆移动　·　滑动右侧转向' : intro, 4200)
  }, 500)
  function clearStalls() {
    if (deck || touring) return
    const vacant = (x, z) => !obstacles.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
    if (vacant(pos.x, pos.z)) return
    for (let radius = 0.17; radius < 6; radius += 0.17)
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          x = pos.x + radius * Math.sin(a),
          z = pos.z - radius * Math.cos(a)
        if (z > -0.85 && x >= -65.98 && vacant(x, z)) {
          pos.set(x, 1.62, z)
          return
        }
      }
  }
  return {
    update,
    resize,
    release,
    afterLife,
    afterFrame,
    clearStalls,
    avatar: rig.actor,
    get hands() {
      return rig.hands
    },
    bind(system) {
      play = system
    },
    toast,
    free,
    playTable,
    stand,
    settle,
    lookAtNeighbor,
    mount,
    nudge(dx, dz) {
      if (!flight && !seat && !deck && !touring && !subject) move(dx, dz, false)
    },
    get riding() {
      return !!bicycle
    },
    get seat() {
      return seat
    },
    visit,
    get skywalkLift() {
      return walkingView() ? skywalk.nearby(pos) : null
    },
    rideSkywalk() {
      if (!walkingView()) return
      release()
      rig.reset()
      zoom = requestedZoom = 1
      setProjection()
      skywalk.start(pos, yaw, pitch)
    },
    get active() {
      return (
        !alarm.open &&
        !flight &&
        !skywalk.moving &&
        !visit.moving &&
        !deck &&
        !rising &&
        !homeStart &&
        !touring &&
        !guide.open &&
        panels.every((k) => get(k).hidden)
      )
    },
    get following() {
      return !!subject
    },
    get player() {
      return flight || skywalk.moving || deck || touring || subject?.employee ? null : pos
    },
    get physicalPlayer() {
      return flight ? flight.anchor : this.player
    },
    get speed() {
      return speed
    },
  }
}
