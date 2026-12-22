// Subject, photographer, in promenade metres. The first three frames keep
// the lettering behind the subject, with a clear apron for the photographer.
const views = [
  ['kobe-west', '地标西侧', -5.26, 1.99, -6.53, 5.32],
  ['kobe-centre', '地标中央', -0.46, 2.12, -0.17, 5.86],
  ['kobe-east', '地标东侧', 3.81, 2.05, 3.07, 5.46],
  ['cruiser', '游船与海岸', -9.75, -0.86, -10.32, 2.68],
  ['hotel', '东方酒店', 9.44, -0.89, 8.16, 2.67],
  ['seaside', '海滨栏杆', 19.56, -0.99, 19.85, 2.46],
  ['terrace', '咖啡露台', 49.39, 17.66, 50.64, 14.59],
  ['meadow', '中央草坪', -6.93, 27.98, -6.13, 31.56],
  ['grove', '东园树影', 21.34, 27.1, 20.54, 30.68],
  ['park', '西园草地', -32.57, 38.01, -30.74, 35.16],
]
// Look down the market from by the plaza, outside the queues and the
// through lane. Only the summer route has the festival entrance lanterns.
const night = ['lanterns', '夜市灯廊', -25.62, 14.46, -22.17, 14.2]
const day = ['soda', '柠檬水屋台', -13.31, 16.12, -11.61, 13.38]

function clear(router, x, z, X, Z) {
  // Test both footprints and the shooting corridor against the same
  // inflated obstacle grid used by visitors, including all festival mats.
  for (let i = 0; i <= 16; i++) {
    const u = x + ((X - x) * i) / 16,
      v = z + ((Z - z) * i) / 16
    if (!router.valid(u, v)) return false
    if (i === 0 || i === 16) {
      for (const dx of [-0.33, 0.33])
        for (const dz of [-0.33, 0.33]) {
          if (!router.valid(u + dx, v + dz)) return false
        }
    }
  }
  return true
}

export function photoSpots(router, summer, random) {
  const spots = []
  const offset = () => (random() - 0.5) * 0.34
  for (const [key, name, x, z, X, Z] of [...views, summer ? night : day]) {
    // Two shared offsets plus a small change of angle. Fall back to the
    // surveyed position if a cell near the new endpoint isn't walkable.
    const dx = offset(),
      dz = offset(),
      pan = offset(),
      step = offset()
    for (const k of [1, 0]) {
      const px = x + k * dx,
        pz = z + k * dz
      const cx = X + k * (dx + pan),
        cz = Z + k * (dz + step)
      if (!clear(router, px, pz, cx, cz)) continue
      const yaw = Math.atan2(cx - px, cz - pz)
      spots.push({
        key,
        name,
        pose: { kind: 'pose', x: px, z: pz, yaw, pair: true },
        photo: { kind: 'photo', x: cx, z: cz, yaw: Math.atan2(px - cx, pz - cz), pair: true },
      })
      break
    }
  }
  return spots
}
