import * as T from 'three'
import { floors, hotelPoint } from './hotel-plan.js'

const { PI, abs, hypot, sin } = Math
const { smoothstep, lerp } = T.MathUtils

// A control has a physical target in the same metre frame as the floor.
// Access from outside is limited to the two sides of the terrace doors.
export function makeRoomControls({
  group,
  flush,
  box,
  wood,
  cylinder,
  panel,
  pool,
  print,
  block,
  glass,
  brass,
  trim,
  glow,
}) {
  const deck = [],
    fixtures = [],
    sliders = [],
    lamps = [],
    fridges = [],
    sideFolds = []
  const room = () => ({ room: [], bath: [], lights: [], bathLight: true })
  const park = room(),
    ocean = room()
  const hit = new T.Vector3(),
    bounds = new T.Box3()
  function add(x, y, z, w, h, d, label, act, range = 2.6, active = () => true, balcony = false) {
    fixtures.push({ x, y, z, w, h, d, label, act, range, active, balcony })
  }
  function target(ray, held, x, z) {
    let best = Infinity,
      selected
    const outside = z > -15.65 || z < -60.55 || x > 16.1
    for (const f of fixtures) {
      if (hypot(x - f.x, z - f.z) > f.range || !f.active(held)) continue
      if (outside && !f.balcony) continue
      const { x: u, y: v, z: w } = f
      bounds.min.set(u - f.w / 2, v - f.h / 2, w - f.d / 2)
      bounds.max.set(u + f.w / 2, v + f.h / 2, w + f.d / 2)
      if (!ray.intersectBox(bounds, hit)) continue
      const dist = hit.distanceTo(ray.origin)
      if (dist >= best) continue
      // The vanity, sleeping area and living room have opaque partitions.
      const dx = u - x || 1e-8,
        dz = w - z || 1e-8
      const split = (wall, lo, hi) => {
        const t = (wall - z) / dz,
          at = x + t * dx
        return t > 0 && t < 1 && at > lo && at < hi
      }
      if (
        split(-21.37, -7.3, -5.04) ||
        split(-55.72, 7.3, 9.74) ||
        ((x - 11.69) * (u - 11.69) < 0 && z + ((11.69 - x) * dz) / dx < -55.72)
      )
        continue
      best = dist
      selected = { hotel: 'fixture', label: f.label(), act: f.act, anchor: hotelPoint(u, w, floors[1] + v) }
    }
    return selected
  }
  const halo = print(128, 128, (c) => pool(c, 64, 64, 64, 64, '#ffca74b3'))
  halo.transparent = true
  halo.blending = T.AdditiveBlending
  halo.depthWrite = false
  const sun = print(256, 256, (c) => {
    c.shadowColor = '#fff1ae'
    c.shadowBlur = 14
    c.fillStyle = '#ffefa7aa'
    for (let j = 0; j < 4; j++) c.fillRect(12 + j * 60, 16, 52, 224)
  })
  sun.transparent = true
  sun.blending = T.AdditiveBlending
  sun.depthWrite = false

  function lamp(r, x, z, floor = false) {
    if (floor) {
      cylinder(x, 0.042, z, 0.203, 0.066, trim)
      cylinder(x, 0.075, z, 0.192, 0.019, brass)
      cylinder(x, 0.765, z, 0.018, 1.369, brass)
      cylinder(x, 1.312, z, 0.048, 0.181, trim)
      for (const y of [1.319, 1.686]) cylinder(x, y, z, y > 1.5 ? 0.164 : 0.229, 0.017, brass)
      block(x, z, 0.38, 0.38)
      r.room.push(flush())
    }
    const y = floor ? 1.5 : 1.416
    cylinder(x, y, z, floor ? 0.229 : 0.135, floor ? 0.36 : 0.243, glow, floor ? 0.164 : 0.135, 28)
    const shade = flush()
    panel(halo, x, floor ? 0.023 : 0.609, z, floor ? 1.65 : 0.625, floor ? 1.65 : 0.625, 0, 0xffffff, -PI / 2)
    if (!floor) panel(halo, x - 0.352, y, z, 1.297, 1.381, PI / 2)
    const light = { shade, light: flush(), on: true }
    r.lights.push(light)
    lamps.push(light)
    add(
      x,
      y,
      z,
      floor ? 0.56 : 0.422,
      floor ? 0.85 : 0.469,
      floor ? 0.56 : 0.422,
      () => (floor ? (light.on ? '关闭落地灯' : '打开落地灯') : light.on ? '关闭床头灯' : '打开床头灯'),
      () => {
        light.on = !light.on
      },
      3.2,
    )
  }
  function vanity(r, dx, dz) {
    const x = -7.036 + dx,
      z = -22.371 + dz
    add(
      x,
      1.844,
      z,
      0.047,
      0.58,
      1.085,
      () => '整理发型',
      (_, nav) => nav.avatar.userData.comb(),
      2.1,
    )
    add(
      x,
      1.289,
      z,
      0.047,
      0.515,
      1.085,
      () => '更换西装',
      (_, nav) => nav.avatar.userData.dress(),
      2.1,
    )
    for (const s of [-1, 1]) {
      add(
        x,
        1.606,
        z + s * 0.624,
        0.1,
        1.09,
        0.155,
        () => (r.bathLight ? '关闭浴室灯' : '打开浴室灯'),
        () => {
          r.bathLight = !r.bathLight
        },
      )
    }
    const u = -5.045 + dx,
      v = -22.042 + dz
    box(u + 0.069, 1.226, v, 0.042, 0.195, 0.146, trim)
    box(u + 0.093, 1.226, v, 0.015, 0.154, 0.105, brass)
    box(u + 0.103, 1.279, v, 0.006, 0.012, 0.063, glow)
    r.room.push(flush())
    add(
      u + 0.103,
      1.226,
      v,
      0.137,
      0.367,
      0.288,
      () => (r.bathLight ? '关闭浴室灯' : '打开浴室灯'),
      () => {
        r.bathLight = !r.bathLight
      },
      1.84,
    )
  }
  function fridge(r, x, z) {
    const width = 0.826
    block(x + 0.23, z, 0.476, width)
    for (const s of [-1, 1]) {
      wood(x + 0.233, 0.434, z + s * 0.398, 0.481, 0.828, 0.037, trim)
      box(x + 0.227, 0.434 + s * 0.371, z, 0.464, 0.071, 0.763, 0xe8d8c0)
    }
    box(x + 0.438, 0.444, z, 0.032, 0.682, 0.764, 0xbed9d5)
    box(x + 0.236, 0.407, z, 0.413, 0.026, 0.765, 0x9fbdc4)
    box(x + 0.117, 0.745, z, 0.032, 0.042, 0.698, glow)
    for (let i = 0; i < 5; i++) {
      const d = z - 0.284 + i * 0.143
      cylinder(x + 0.176, 0.222, d, 0.055, 0.218, 0x417f86)
      cylinder(x + 0.176, 0.233, d, 0.056, 0.104, 0xf4e8c7)
      cylinder(x + 0.176, 0.354, d, 0.026, 0.045, brass)
    }
    r.room.push(flush())
    const cans = []
    for (let i = 0; i < 4; i++) {
      const d = z - 0.275 + i * 0.181
      cylinder(x + 0.146, 0.537, d, 0.062, 0.234, i % 2 ? 0xffb74b : 0xeecd58)
      cylinder(x + 0.146, 0.549, d, 0.063, 0.107, 0xf8edd3)
      cylinder(x + 0.146, 0.662, d, 0.059, 0.019, 0xc6cece)
      cylinder(x + 0.082, 0.549, d, 0.036, 0.014, 0xc27631, 0.036, 15, 0, PI / 2)
      cans.push(flush())
    }
    // Hinged panel uses the rear edge as its pivot.
    wood(0, 0.425, 0.408, 0.052, 0.824, 0.816, 0x644438)
    box(-0.034, 0.418, 0.408, 0.02, 0.754, 0.74, 0x1f353e)
    box(-0.061, 0.697, 0.443, 0.061, 0.034, 0.512, brass)
    const leaf = flush()
    leaf.position.set(x - 0.033, 0, z - 0.408)
    const f = { leaf, cans, x, z, angle: 0, open: false }
    fridges.push(f)
    r.room.push(leaf)
    const close = () => {
      f.open = false
    }
    add(
      x - 0.043,
      0.442,
      z,
      0.108,
      0.842,
      0.853,
      () => '打开冰箱',
      () => {
        f.open = true
      },
      2.24,
      () => !f.open,
    )
    add(
      x + 0.109,
      0.564,
      z,
      0.218,
      0.296,
      0.76,
      () => '取出柚子汽水',
      (purse, nav) => {
        const issue = purse.buy({ price: 0, kind: 'lemon', variant: 1, name: '柚子汽水', action: '喝' })
        if (issue) return nav.toast(issue)
        cans.find((o) => o.visible).visible = false
        close()
      },
      2.45,
      (held) => f.open && f.angle > 0.81 && !held && cans.some((o) => o.visible),
    )
    for (const [u, v] of [
      [x - 0.407, z - 0.424],
      [x + 0.183, z],
    ]) {
      add(
        u,
        0.421,
        v,
        0.436,
        0.823,
        0.818,
        () => '关上冰箱',
        close,
        2.6,
        (held) => f.open && (u < x || held || !cans.some((o) => o.visible)),
      )
    }
  }

  // Each window assembly has an independent, double-track sliding door
  // and a pair of pleated drapes. Their clear widths also drive collision.
  function slider(r, x, z, side, width, half, height, mid = x) {
    const leaf = [],
      fold = [],
      trimColor = 0xbfa990
    for (const s of [-1, 1]) {
      box(0, height / 2, 0, half - 0.021, height - 0.089, 0.019, 0x80b9d8, false, 0, 0, 0, glass)
      for (const a of [-1, 1]) {
        box((a * (half - 0.027)) / 2, height / 2, 0, 0.025, height, 0.043, trimColor)
        box(0, height / 2 + (a * (height - 0.045)) / 2, 0, half, 0.043, 0.044, trimColor)
        box(-s * (half / 2 - 0.084), 1.069, a * 0.036, 0.025, 0.288, 0.044, trim)
      }
      const door = flush()
      door.position.z = z - side * 0.092
      leaf.push(door)
      const span = width / 2 + s * (mid - x)
      box(-s * 0.5, height * 0.5, 0, 1.002, height - 0.031, 0.014, 0xbfaa91)
      for (let j = 0; j < 30; j++) {
        const u = (-s * (j + 0.5)) / 30
        cylinder(
          u,
          height * 0.5,
          0.027 * sin(j * 1.96),
          0.027,
          height - 0.034,
          [0xcabb9f, 0xfff6e2, 0xdecba7][j % 3],
          0.022,
          9,
        )
      }
      const cloth = flush()
      cloth.position.set(mid + (s * width) / 2, 0, z - side * 0.241)
      fold.push({ cloth, span })
    }
    const sz = side * 1.663
    panel(sun, x + 0.34, 0.027, z - sz, width * 0.618, 3.475, 0.296, 0xffffff, -PI / 2)
    const beam = flush()
    const d = { r, x, z, side, half, leaf, fold, beam, open: true, curtain: false, gap: 1, shade: 0 }
    sliders.push(d)
    // The centre toggles the glass. Aim at the fabric to draw it.
    add(
      x,
      1.078,
      z,
      half * 2 + 0.314,
      height,
      0.298,
      () => (d.open ? '关上阳台门' : '打开阳台门'),
      () => {
        d.open = !d.open
      },
      2.84,
      () => d.shade < 0.1,
      true,
    )
    for (const s of [-1, 1]) {
      add(
        mid + s * (width / 2 - 0.404),
        height / 2,
        z - side * 0.241,
        0.934,
        height,
        0.21,
        () => '拉上窗帘',
        () => {
          d.curtain = true
        },
        3.4,
        () => !d.curtain,
        true,
      )
    }
    add(
      mid,
      height / 2,
      z - side * 0.241,
      width,
      height,
      0.19,
      () => '拉开窗帘',
      () => {
        d.curtain = false
      },
      3.43,
      () => d.curtain,
      true,
    )
    return d
  }
  function install(tv) {
    for (const [r, dx, dz] of [
      [park, 0, 0],
      [ocean, 14.6, -38.99],
    ]) {
      for (const s of [-1, 1]) lamp(r, -6.687 + dx, -19.09 + dz + s * 1.532)
      vanity(r, dx, r === park ? 0 : -31.65)
    }
    lamp(park, -1.989, -16.539, true)
    lamp(ocean, 15.319, -56.092, true)
    fridge(park, -2.946, -21.905)
    fridge(ocean, 11.466, -53.227)
    slider(park, -4, -15.65, 1, 5.51, 0.9, 2.056, -4.4)
    slider(ocean, 9.499, -60.55, -1, 4.15, 0.842, 2.253)
    const lounge = slider(ocean, 13.901, -60.55, -1, 4.15, 0.842, 2.253)
    // The second façade shares the sitting room's curtain motor.
    for (const s of [-1, 1]) {
      const fold = lounge.fold[s < 0 ? 0 : 1].cloth.clone()
      fold.rotation.y = -PI / 2
      fold.position.set(15.926, 0, -56.298 + s * 3.933)
      group.add(fold)
      sideFolds.push(fold)
      add(
        15.926,
        1.17,
        fold.position.z - s * 0.288,
        0.13,
        2.251,
        0.815,
        () => '拉上窗帘',
        () => {
          lounge.curtain = true
        },
        2.9,
        () => !lounge.curtain,
      )
    }
    add(
      15.926,
      1.17,
      -56.298,
      0.13,
      2.251,
      7.868,
      () => '拉开窗帘',
      () => {
        lounge.curtain = false
      },
      4.6,
      () => lounge.curtain,
    )
    for (const [i, x, z] of [
      [0, -1.747, -19.35],
      [1, 11.891, -58.05],
    ]) {
      add(
        x,
        1.434,
        z,
        0.112,
        i ? 1.16 : 0.87,
        i ? 2.031 : 1.524,
        () => tv.label(i),
        () => tv.next(i),
        4.137,
      )
    }
    step(0, 0, 0, false)
  }
  function step(dt, x, z, top) {
    const ease = (v, w, rate) => v + T.MathUtils.clamp(+w - v, -rate * dt, rate * dt)
    for (const f of fridges) {
      if (!top || hypot(x - f.x, z - f.z) > 3.19) f.open = false
      f.angle = ease(f.angle, f.open, 2.435)
      f.leaf.rotation.y = -1.608 * smoothstep(f.angle, 0, 1)
    }
    for (const d of sliders) {
      // A guest standing on the sill can always step clear.
      if (top && abs(x - d.x) < d.half + 0.19) {
        if (d.gap > 0 && abs(z - d.z + d.side * 0.092) < 0.258) d.open = true
        if (d.shade < 0.05 && abs(z - d.z + d.side * 0.241) < 0.307) d.curtain = false
      }
      d.gap = ease(d.gap, d.open, 1.58)
      d.shade = ease(d.shade, d.curtain, 0.935)
      for (let i = 0; i < 2; i++) {
        const { cloth, span } = d.fold[i]
        cloth.scale.x = lerp(0.595, span, smoothstep(d.shade, 0, 1))
        d.leaf[i].position.x = d.x + (i * 2 - 1) * d.half * (0.5 + smoothstep(d.gap, 0, 1))
      }
    }
    for (const fold of sideFolds) fold.scale.x = lerp(0.583, 3.933, smoothstep(sliders[2].shade, 0, 1))
  }
  function blocked(x, z, r) {
    for (const d of sliders) {
      const u = abs(x - d.x)
      if (u >= d.half) continue
      if (abs(z - d.z + d.side * 0.092) < r + 0.029 && u + r > d.half * smoothstep(d.gap, 0, 1)) return true
      if (d.shade > 0.05 && abs(z - d.z + d.side * 0.241) < r + 0.078) return true
    }
    return false
  }
  function seaSound(x, z) {
    const flat =
      x > -7.31 && x < -1.49 && z > -24.1 && z < -15.65
        ? park
        : x > 7.3 && x < 16.11 && z < -52.1 && z > -60.55
          ? ocean
          : null
    if (!flat) return 1
    let amount = 0.13
    for (const d of sliders) {
      if (d.r !== flat) continue
      amount = Math.max(
        amount,
        0.13 + 0.85 * d.gap * (1 - d.shade * 0.46) * (1 - smoothstep(hypot(x - d.x, z - d.z), 0, 12)),
      )
    }
    return amount
  }
  function update(t, hour = 12) {
    const tint = (batch, r, g, b) => {
      for (const o of batch.children) o.material.color.setRGB(r, g, b)
    }
    for (const b of deck) tint(b, 0.99 - 0.812 * t, 0.99 - 0.78 * t, 1 - 0.691 * t)
    for (const r of [park, ocean]) {
      const bright = r.lights.reduce((a, l) => a + Number(l.on), 0) / r.lights.length
      const curtain = r === park ? sliders[0].shade : (sliders[1].shade + sliders[2].shade) * 0.5
      const light = (1 - t) * (1 - 0.871 * curtain)
      const evening = 0.133 + 0.606 * bright
      const k = lerp(evening, 1, light)
      for (const b of r.room) tint(b, k, k * (0.815 + 0.185 * light), k * (0.63 + 0.37 * light) + 0.042 * (1 - bright))
      const wet = r.bathLight ? 1 : 0.127 + light * 0.117
      for (const b of r.bath) tint(b, wet, wet, wet + (r.bathLight ? 0 : 0.04))
    }
    for (const l of lamps) {
      l.light.visible = l.on
      if (l.on) tint(l.shade, 1.31, 1.13, 0.991)
      else tint(l.shade, 0.212, 0.236, 0.288)
    }
    const dawn = smoothstep(hour, 4.94, 6.3) * (1 - smoothstep(hour, 7.2, 10.3))
    for (const d of sliders) {
      d.beam.visible = dawn > 0 && d.shade < 1
      d.beam.position.x = (hour - 6.3) * 0.395
      d.beam.children[0].material.opacity = dawn * 0.635 * (1 - d.shade)
      for (const { cloth } of d.fold) tint(cloth, 1 - t * 0.296, 1 - t * 0.387, 1 - t * 0.506)
    }
  }
  function restock() {
    for (const f of fridges) for (const can of f.cans) can.visible = true
  }
  return { park, ocean, deck, install, target, step, blocked, seaSound, update, restock }
}
