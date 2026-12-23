import * as T from 'three'

const { sin, cos, PI } = Math
const { lerp, smootherstep } = T.MathUtils
const v = (x, y, z) => new T.Vector3(x, y, z)

// Work with slices of the serving's index buffer, leaving every copy on the
// pass, in a player's hand or on a table untouched as a new meal cooks.
function layers(parent, food, cuts) {
  const { attributes, index } = food.geometry
  return cuts.map((start, i) => {
    const geo = new T.BufferGeometry()
    geo.attributes = attributes
    geo.setIndex(index)
    geo.setDrawRange(start, (cuts[i + 1] ?? index.count) - start)
    const mesh = new T.Mesh(geo, food.material)
    parent.add(mesh)
    return mesh
  })
}

// Animate a small private colour buffer, never a shared counter material.
export function browning(mesh, raw) {
  const attribute = mesh.geometry.attributes.color.clone().setUsage(T.DynamicDrawUsage)
  mesh.geometry.setAttribute('color', attribute)
  const cooked = attribute.array.slice(), out = attribute.array
  const fresh = new Float32Array(out.length)
  const shade = new T.Color()
  for (let i = 0; i < out.length; i += 3) {
    const j = i / 3
    raw(shade.fromArray(cooked, i), mesh.geometry.attributes.position.getY(j)).toArray(fresh, i)
  }
  let previous
  return heat => {
    if (heat === previous) return
    previous = heat
    for (let i = 0; i < out.length; i++) out[i] = lerp(fresh[i], cooked[i], heat)
    attribute.needsUpdate = true
  }
}

export function makeFillet(batch, station) {
  const { cooking, food, cuts } = station
  const pieces = layers(cooking, food, cuts)
  const uncut = new T.Group()
  cooking.add(uncut)
  uncut.name = '神戸牛・霜降り'
  // The underside is against the iron first. Keep the cap of fat, branching
  // white veins and the five sear marks on opposite sides during the turn.
  const blocks = pieces.map((slice, i) => {
    const b = batch()
    // Each section follows the same continuous outline and marbling field.
    // The seams stay closed until the knife reaches that row. After turning
    // around X, the original shape Y points towards the front of the iron.
    const width = (z, sign) => 0.057 - 0.024 * (z / 0.063) ** 2 + 0.002 * sin(z * 87 + sign * 2.1)
    const strip = new T.Shape()
    const at = j => 0.025 * (i - 2.5 + j / 6)
    for (let j = 0; j <= 6; j++) {
      const z = at(j), x = width(z, 1)
      if (!j) strip.moveTo(x, z)
      else strip.lineTo(x, z)
    }
    for (let j = 6; j >= 0; j--) strip.lineTo(-width(at(j), -1), at(j))
    strip.closePath()
    b.part(new T.ExtrudeGeometry(strip, { depth: 0.026, bevelEnabled: false }),
      0, -0.013, 0, 1, 1, 1, 0xa24a20, 0, -PI / 2)
    for (let j = 0; j < 6; j++) {
      const z = at(j + 0.5)
      b.ball(-width(z, -1) + 0.002, 0, -z, 0.009, 0.028, 0.008, 0xdf8b48)
    }
    for (let j = -2; j <= 2; j++) {
      b.ball(j * 0.016, -0.013, -at(3), 0.004, 0.0018, 0.025, 0x56221a, 0.42)
    }
    for (let k = -3; k <= 3; k++) {
      const branch = z => k * 0.016 + 0.25 * z + 0.006 * sin(z * 68 + k) + 0.002 * sin(z * 208 + k * 3)
      for (let j = 0; j < 4; j++) {
        const z = at(j * 1.5 + 0.75), x = branch(z)
        if (Math.abs(x) > width(z, Math.sign(x)) - 0.006) continue
        const slope = (branch(z + 0.003) - branch(z - 0.003)) / 0.006
        b.grain(x, 0.0133, -z, 0.0029 + 0.0015 * sin(517 * z + k), 0.0016,
          0.009 * Math.hypot(1, slope), 0xe99748, -Math.atan(slope))
        if ((i + j + k) % 2)
          b.grain(x + 0.003, 0.0132, -z - 0.001, 0.0019, 0.0015, 0.01, 0xc36a32, 1.09 + 0.6 * sin(k + 41 * z))
      }
    }
    const part = b.finish(uncut, '和牛')
    const sear = browning(part, (c, y) => {
      if (y < -0.013) return c.set(0xc94455)
      if (c.g > 0.076) return c.set(0xffdfbf).multiplyScalar(0.94)
      return c.set(0xf35f74).multiplyScalar(y > 0 ? 1 : 0.83)
    })
    return { part, sear }
  })
  return (heat, turn, cut) => {
    uncut.position.y = 0.013
    uncut.rotation.x = PI * turn
    // Slice from the back to the front, after the sear. A slight skew
    // opens the pink centre only when the cutter has passed.
    for (let i = 0; i < 5; i++) {
      const { part, sear } = blocks[i]
      const revealed = cut > Math.min(i, 3) + 0.55
      part.visible = !revealed
      pieces[i].visible = revealed
      pieces[i].position.z = -0.004 * (1 - smootherstep(cut, Math.min(i, 3) + 0.55, Math.min(i, 3) + 0.92))
      sear(heat)
    }
  }
}

export function makePancake(station) {
  const { cooking, food, cuts } = station
  const [base, sauce, mayo, flakes] = layers(cooking, food, cuts)
  base.name = '生地'
  sauce.name = 'お好みソース'
  mayo.name = 'マヨネーズ'
  flakes.name = 'かつお節・ねぎ'
  // Only the batter changes colour. All other layers refer to the finished
  // serving's immutable positions and colours.
  base.geometry.attributes = { ...base.geometry.attributes }
  const flour = new T.Color(0xffe39f)
  const cook = browning(base, c => c.lerp(flour, 0.86))
  const mayoCount = mayo.geometry.drawRange.count
  const flakeCount = flakes.geometry.drawRange.count
  return (spread, heat, glaze, drizzle, finish) => {
    base.scale.set(spread, 1 + heat * 0.04, spread)
    cook(heat)
    sauce.visible = glaze > 0
    sauce.scale.set(glaze, 1, glaze)
    // Nine back-and-forth lines, each made of 18 tube segments.
    mayo.geometry.setDrawRange(cuts[2], Math.floor(mayoCount * drizzle / 30) * 30)
    flakes.geometry.setDrawRange(cuts[3], Math.floor(flakeCount * finish / 3) * 3)
  }
}

export function makeCondiments(batch, gear) {
  const steel = 0xbac6c9, brass = 0xdba457
  const b = batch()
  b.drum(0, 0, 0, 0.065, 0.055, steel, 1.14)
  const liquid = batch()
  liquid.drum(0, 0, 0, 0.071, 0.004, 0xffdf9a)
  for (let i = 0; i < 12; i++) liquid.grain(0.041 * cos(i), 0.002, 0.039 * sin(i), 0.017, 0.005, 0.006, 0xb9bc64, i)
  b.rod(v(0.042, 0, -0.043), v(0.094, 0.067, -0.153), 0.008, steel)
  b.rod(v(0.07, 0.032, -0.099), v(0.117, 0.103, -0.209), 0.015, 0x713931)
  const ladle = b.finish(gear, 'お好み焼きの生地')
  const filling = liquid.finish(ladle, 'キャベツ入りの生地')
  const flow = batch()
  flow.drum(0, -0.5, 0, 0.018, 1, 0xffdf9a, 0.65)
  const batter = flow.finish(gear, '生地を流す')
  const bottles = [0x893622, 0xffedbd].map((color, i) => {
    const b = batch()
    b.drum(0, -0.012, 0, 0.031, 0.095, color, 0.96)
    b.drum(0, -0.008, 0, 0.031, 0.034, i ? 0xb5332b : brass)
    b.drum(0, 0.04, 0, 0.031, 0.012, 0x35242b)
    b.drum(0, 0.064, 0, 0.012, 0.036, i ? 0xb5332b : brass, 0.36)
    const bottle = b.finish(gear, i ? 'マヨネーズボトル' : 'ソースボトル')
    const f = batch()
    f.drum(0, -0.5, 0, i ? 0.002 : 0.006, 1, i ? color : 0x75301a)
    const thread = f.finish(gear, 'ソースをかける')
    return { bottle, thread }
  })
  const sprinkle = batch()
  for (let i = 0; i < 32; i++) {
    const a = 2.4 * i
    sprinkle.grain(0.037 * sin(a), i * -0.004, 0.035 * cos(a), i % 4 ? 0.007 : 0.017,
      0.004, 0.006, i % 4 ? 0x739c44 : 0xe9a06c, a, i)
  }
  return { ladle, filling, batter, bottles, sprinkle: sprinkle.finish(gear, '青のり') }
}
