// Ten independent silhouettes per accessory. All sizes in metres.
export function jewellery({ part, node }, a, body, head, arm) {
  const { PI, sin, cos } = Math
  const pearl = 0xfff6dc,
    ink = 0x242538,
    rose = 0xdba486,
    brass = 0xf7c373,
    silver = 0xc8daf0
  function charm(p, i, s) {
    const metal = [brass, silver, rose][i % 3],
      stone = [pearl, 0x36a9b5, 0x8a8dda, 0x943543, 0x2b7d70, pearl, 0x3567ad, 0xda9043, pearl, ink][i]
    p.scale.setScalar(s)
    const gem = (x, y, w, h = w, c = stone) => part(p, 'secondary', c, x, y, 0.002, w, h, w)
    const ring = (y, w, h) => part(p, 'rim', metal, 0, y, 0, w, h, w)
    const bar = (x, y, w, h, rz = 0) => part(p, 'stitch', metal, x, y, 0, w, h, 0.002, 0, 0, rz)
    gem(0, 0, 0.006, 0.006, metal)
    if (i === 0) gem(0, -0.003, 0.011)
    if (i === 1) {
      ring(-0.008, 0.015, 0.019)
      gem(0, -0.017, 0.006)
    }
    if (i === 2) {
      bar(0, -0.009, 0.0018, 0.018)
      gem(0, -0.023, 0.008, 0.016)
    }
    if (i === 3) {
      bar(0, -0.011, 0.014, 0.014, PI / 4)
      gem(0, -0.011, 0.012)
    }
    if (i === 4) {
      ring(-0.011, 0.019, 0.022)
      ring(-0.011, 0.011, 0.013)
    }
    if (i === 5) {
      for (let k = 0; k < 5; k++) gem(0.006 * sin(k * 1.257), -0.008 + 0.006 * cos(k * 1.257), 0.006)
      gem(0, -0.008, 0.005, 0.005, brass)
    }
    if (i === 6) {
      for (let k = 0; k < 3; k++) gem(0, -0.006 - k * 0.009, 0.006 + k * 0.002)
    }
    if (i === 7) {
      for (let k = 0; k < 5; k++) bar(0, -0.01, 0.0018, 0.021, k * 0.628)
      gem(0, -0.01, 0.008)
    }
    if (i === 8) {
      bar(0, -0.015, 0.002, 0.029)
      ring(-0.022, 0.014, 0.017)
      gem(0, -0.03, 0.008)
    }
    if (i === 9) {
      bar(0, -0.01, 0.012, 0.019)
      bar(0, -0.01, 0.014, 0.011)
      gem(0, -0.01, 0.009)
    }
  }
  if (a.earrings >= 0) for (const d of [-1, 1]) charm(node(head, d * 0.088, -0.036, 0.019, 0, d * 0.7), a.earrings, 1)
  if (a.necklace >= 0) {
    const i = a.necklace,
      metal = [brass, silver, rose][i % 3],
      y = 0.446 - (i % 5) * 0.018
    const z = a.kimono >= 0 ? 0.158 : a.coat >= 0 ? 0.153 : 0.141
    for (const d of [-1, 1]) {
      let last = [0.058 * d, 0.515, 0]
      for (let j = 1; j <= 12; j++) {
        const u = j / 12,
          p = [0.066 * d * cos((u * PI) / 2), 0.515 - (0.515 - y) * u * u, z * sin(u * 1.66)]
        const [x, h, f] = last,
          dx = p[0] - x,
          dy = p[1] - h,
          dz = p[2] - f
        const line = part(
          body,
          'lace',
          metal,
          x + dx / 2,
          h + dy / 2,
          f + dz / 2,
          0.0021,
          Math.hypot(dx, dy, dz) + 0.001,
          0.0021,
        )
        line.quaternion.setFromUnitVectors(line.up, line.position.clone().set(dx, dy, dz).normalize())
        if (i === 5 || i === 0 || (i === 8 && j % 2)) part(body, 'secondary', pearl, ...p, 0.005, 0.005, 0.005)
        last = p
      }
    }
    charm(node(body, 0, y, z), i, 1.38)
  }
  if (a.watch >= 0) {
    const i = a.watch,
      w = node(arm, 0, -0.232, 0),
      sleeve = a.coat >= 0 || a.kimono >= 0
    const r = (sleeve ? 0.034 : 0.021) * (a.female ? 0.952 : 1.11) + 0.002
    const metal = [brass, silver, ink, rose][i % 4],
      leather = [ink, 0x976242, 0x464455, 0x233045, silver, 0x634537, 0x235747, 0xb14740, rose, ink][i]
    const width = [29, 30, 36, 32, 27, 28, 36, 34, 31, 29][i] * 0.001,
      band = [15, 18, 19, 18, 14, 16, 21, 21, 15, 18][i] * 0.001
    part(w, 'disk', leather, 0, 0, 0, r * 2, band, r * 2 + 0.006)
    const dial = node(w, -r, 0, 0, 0, -PI * 0.5)
    const bar = (x, y, b, h, c, z = 0.006, th = 0) => part(dial, 'stitch', c, x, y, z, b, h, 0.0007, 0, 0, th)
    const dot = (x, y, d, c) => part(dial, 'secondary', c, x, y, 0.0066, d, d, 0.0016)
    part(dial, 'disk', metal, width * 0.5, 0, 0, 0.004, 0.004, 0.005, 0, 0, PI / 2)
    if (i % 2 === 0) {
      const paper = [pearl, 0xeaebe2, 0x184858, 0x132941, 0x501f36][i / 2],
        fg = i < 4 ? ink : pearl
      part(dial, 'disk', metal, 0, 0, 0, width, 0.008, width, PI / 2)
      part(dial, 'disk', paper, 0, 0, 0.004, width - 0.004, 0.002, width - 0.004, PI / 2)
      const ticks = i === 2 || i === 6 ? 12 : 4
      for (let j = 0; j < ticks; j++) {
        const t = (j * 2 * PI) / ticks,
          x = 0.38 * width * sin(t),
          y = 0.38 * width * cos(t)
        if (i === 4 || i === 8) dot(x, y, 0.0018, brass)
        else bar(x, y, 0.001, j % (ticks / 4) ? 0.0013 : 0.0027, fg, 0.00545, -t)
      }
      // Both hands pivot on the spindle in the plane of the dial.
      const hand = (t, length, thickness, c, z) =>
        bar((sin(t) * length) / 2, (cos(t) * length) / 2, thickness, length, c, z, -t)
      hand(-1.04 - i * 0.07, 0.225 * width, 0.0017, fg, 0.006)
      hand(0.88 + i * 0.08, 0.336 * width, 0.0011, i === 2 ? 0xc24136 : fg, 0.0068)
      dot(0, 0, 0.0024, metal)
    } else {
      const h = [0.033, 0.037, 0.039, 0.034, 0.036][(i - 1) / 2],
        accent = [0x83daca, 0xeb994e, 0xb0afe9, 0x74c6ea, 0xec6984][(i - 1) / 2]
      part(dial, 'shell', metal, 0, 0, 0, width, h, 0.009)
      part(dial, 'stitch', ink, 0, 0, 0.005, width - 0.004, h - 0.004, 0.001)
      if (i === 1 || i === 7) {
        // Four numerals in a seven-segment display.
        const masks = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]
        const digits = i === 1 ? [1, 0, 0, 8] : [0, 7, 2, 5]
        for (let n = 0; n < 4; n++)
          for (let j = 0; j < 7; j++)
            if (masks[digits[n]] & (1 << j)) {
              const x = [-9, -3.8, 3.8, 9][n],
                dx = [0, 1.8, 1.8, 0, -1.8, -1.8, 0][j],
                dy = [4, 2, -2, -4, -2, 2, 0][j]
              bar((x + dx) * 0.001, dy * 0.001, dx ? 0.00072 : 0.0033, dx ? 0.0035 : 0.00072, i === 1 ? accent : pearl)
            }
        for (const d of [-1, 1]) dot(0, 0.0017 * d, 0.0013, accent)
        bar(0, -0.008, 0.014, 0.001, accent)
      } else if (i === 3) {
        for (const [y, d, c] of [
          [0.003, 0.021, accent],
          [0.003, 0.014, 0x7ad0bd],
        ]) {
          part(dial, 'rim', c, 0, y, 0.006, d, d, d)
        }
        bar(0, -0.011, 0.012, 0.001, pearl)
      } else if (i === 5) {
        for (let k = 0; k < 5; k++) {
          const len = [4, 7, 12, 6, 9][k] * 0.001
          bar((k - 2) * 0.0038, len * 0.5 - 0.004, 0.0024, len, k === 2 ? pearl : accent)
        }
        bar(0, -0.01, 0.013, 0.0017, accent)
      } else {
        const wave = [
          [-10, 0],
          [-5, 0],
          [-2, 6],
          [1, -5],
          [4, 2],
          [6, 0],
          [10, 0],
        ]
        for (let k = 1; k < wave.length; k++) {
          const [x, y] = wave[k - 1],
            [u, v] = wave[k]
          bar(
            (x + u) * 0.0005,
            (y + v) * 0.0005,
            Math.hypot(u - x, v - y) * 0.001 + 0.0006,
            0.0013,
            accent,
            0.006,
            Math.atan2(v - y, u - x),
          )
        }
        dot(-0.007, 0.01, 0.003, accent)
        bar(0.002, 0.01, 0.01, 0.001, pearl)
      }
    }
  }
}
