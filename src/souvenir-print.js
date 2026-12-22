// Four gores are printed twice around each umbrella. The upper edge of the
// sheet meets at the ferrule, so the wider lettering stays near the hem.
export function souvenirPrint(kind) {
  const page = document.createElement('canvas')
  page.width = 2048
  page.height = 640
  const p = page.getContext('2d')
  const cream = '#fff1d6',
    honey = '#e3b876',
    pine = '#183e35',
    navy = '#143359'
  p.lineCap = p.lineJoin = 'round'
  p.textAlign = 'center'
  p.textBaseline = 'middle'
  function path(d, color, width = 0) {
    if (width) {
      p.strokeStyle = color
      p.lineWidth = width
      p.stroke(new Path2D(d))
    } else {
      p.fillStyle = color
      p.fill(new Path2D(d))
    }
  }
  function rect(x, y, w, h, c) {
    p.fillStyle = c
    p.fillRect(x, y, w, h)
  }
  function spot(x, y, r, c) {
    p.beginPath()
    p.arc(x, y, r, 0, Math.PI * 2)
    p.fillStyle = c
    p.fill()
  }
  function star(x, y, s, c) {
    path(
      `M${x} ${y - s}l${s * 0.28} ${s * 0.72} ${s * 0.72} ${s * 0.28} ${-s * 0.72} ${s * 0.28} ${-s * 0.28} ${s * 0.72} ${-s * 0.28} ${-s * 0.72} ${-s * 0.72} ${-s * 0.28} ${s * 0.72} ${-s * 0.28}Z`,
      c,
    )
  }
  function word(text, x, y, size, width, face, color = cream) {
    p.font = 'bold ' + size + 'px ' + face
    p.fillStyle = color
    p.fillText(text, x, y, width)
  }
  function at(x, y, angle, scale, fn) {
    p.save()
    p.translate(x, y)
    p.rotate(angle)
    p.scale(scale, scale)
    fn()
    p.restore()
  }

  function coffee() {
    const leaf = '#77aa83',
      dark = '#0d2e2a'
    rect(0, 0, 2048, 640, pine)
    for (let x = 0; x < 2048; x += 32) rect(x + 14, 0, 4, 640, '#20473d')
    function sprig() {
      path('M-8 0 Q75 -3 171 -132', honey, 6)
      for (const [x, y, a, s] of [
        [19, -8, -1.32, 0.72],
        [51, -24, 0.08, 0.87],
        [78, -39, -1.41, 0.96],
        [109, -68, -0.09, 0.88],
        [134, -91, -1.62, 0.75],
        [158, -116, -0.69, 0.79],
      ]) {
        at(x, y, a, s, () => {
          path('M0 0 Q27 -46 98 -11 Q50 38 0 0', leaf)
          path('M0 0 Q42 -3 81 -9 Q41 25 0 0', '#448064')
          path('M0 0 L77 -8', honey, 3)
        })
      }
      for (const [x, y] of [
        [49, -43],
        [64, -17],
        [82, -27],
        [110, -90],
        [130, -77],
      ]) {
        spot(x, y, 16, dark)
        spot(x, y, 13, '#e26848')
        spot(x - 3, y - 5, 4, '#ffcf89')
      }
    }
    function bean() {
      p.beginPath()
      p.ellipse(0, 0, 32, 48, 0, 0, 2 * Math.PI)
      p.fillStyle = honey
      p.fill()
      path('M4 -48 C-26 -17 24 20 -3 48', pine, 7)
    }
    function cup() {
      // The three steam curls echo the round sign outside the café.
      for (const x of [-41, 0, 41])
        at(x, 0, 0, 1, () => {
          path('M0 334 C-22 315 22 302 1 278', honey, 9)
        })
      path('M78 366 C163 345 136 423 66 411', cream, 13)
      path('M-111 349 H94 Q91 418 25 429 H-37 Q-101 417 -111 349', cream)
      path('M-92 366 H76', pine, 6)
      path('M-145 437 Q-121 456 -74 456 H65 Q106 455 132 437Z', honey)
      star(-9, 396, 19, pine)
    }
    for (let i = 0; i < 4; i++)
      at(256 + 512 * i, 0, 0, 1, () => {
        if (i % 2 === 0) {
          path('M-191 237 Q0 194 191 237', honey, 5)
          word('HARBOR', 0, 278, 78, 384, 'Georgia,serif')
          at(0, 124, 0, 0.69, cup)
          word('COFFEE', 0, 488, 75, 362, 'Georgia,serif')
          for (const s of [-1, 1]) {
            star(150 * s, 397, 19, honey)
            spot(185 * s, 397, 5, honey)
          }
        } else {
          at(-9, 475, 0, 0.95, sprig)
          p.save()
          p.scale(-1, 1)
          at(-9, 475, 0, 0.95, sprig)
          p.restore()
          at(-20, 374, -0.5, 0.9, bean)
          at(28, 414, 0.8, 0.78, bean)
          star(16, 281, 25, honey)
          word('K O B E', 0, 523, 45, 210, 'Georgia,serif', honey)
        }
        star(0, 165, 18, honey)
        for (const y of [554, 567]) path('M-256 ' + y + ' q256 64 512 0', honey, y === 554 ? 4 : 7)
      })
    rect(0, 613, 2048, 27, dark)
    rect(0, 612, 2048, 5, honey)
  }

  function kobe() {
    const red = '#ff5a40',
      gold = '#ffd087',
      water = '#5ac4c8'
    const sky = p.createLinearGradient(0, 135, 0, 500)
    sky.addColorStop(0, navy)
    sky.addColorStop(1, '#286389')
    rect(0, 0, 2048, 640, sky)
    spot(273, 326, 126, gold)
    for (const [x, y, r] of [
      [76, 254, 17],
      [473, 309, 13],
      [656, 225, 17],
      [939, 279, 11],
      [1109, 215, 18],
      [1400, 278, 12],
      [1660, 244, 13],
      [1960, 289, 18],
    ])
      star(x, y, r, cream)
    for (const [x, y, s] of [
      [349, 301, 0.62],
      [501, 269, 0.42],
      [749, 201, 0.72],
      [1470, 327, 0.62],
      [1531, 220, 0.46],
      [1874, 324, 0.5],
    ])
      at(x, y, 0, s, () => {
        path('M-53 0Q-30 -6 0 19Q21 -3 50 -4', cream, 10)
      })
    for (const [x, y] of [
      [88, 356],
      [1039, 347],
      [1216, 260],
      [1727, 269],
    ])
      at(x, y, 0, 1, () => {
        path('M-82 9H78 Q63 -13 31 -8Q-4 -44 -35 -8Q-68 -11 -82 9', '#8dbfc9')
        rect(-35, 17, 139, 4, '#8dbfc9')
      })
    path(
      'M0 435 L119 379 248 397 445 413 557 444 820 428 976 394 1137 415 1290 397 1495 356 1588 392 1670 380 1899 445 1990 413 2048 435V520H0Z',
      '#407f96',
    )
    for (let j = 0; j < 64; j++) {
      const y = 427 + ((j * 37) % 59)
      rect(j * 32, y, 34, 520 - y, '#1c486c')
      if (j % 3) rect(j * 32 + 8, y + 10, 10, 5, gold)
    }
    rect(0, 498, 2048, 142, navy)
    rect(0, 497, 2048, 6, '#86c9cb')
    // Port Tower, with a white observation deck between vermilion trusses.
    at(250, 0, 0, 1, () => {
      path('M-46 484 Q-9 345 -40 243 H40 Q9 345 46 484', navy)
      for (const s of [-1, 1]) {
        p.save()
        p.scale(s, 1)
        path('M105 487Q-3 354 86 210', red, 15)
        path('M48 485Q11 348 51 240', red, 10)
        path('M99 483 L-46 402 L49 330 L-49 263 L84 216 M88 469 L-61 436 L48 362 L-48 297 L68 244', red, 8)
        p.restore()
      }
      rect(-85, 212, 170, 53, cream)
      rect(-83, 226, 166, 20, navy)
      for (let x = -73; x < 80; x += 24) rect(x, 226, 5, 20, cream)
      rect(-94, 201, 188, 13, red)
      rect(-77, 258, 154, 10, red)
      rect(-122, 477, 244, 20, cream)
    })
    word('KOBE', 752, 356, 139, 434, 'Arial,sans-serif')
    word('M E R I K E N   P A R K', 752, 438, 30, 355, 'Arial,sans-serif', gold)
    // Curved open trusses over the Maritime Museum.
    at(1275, 487, 0, 1, () => {
      rect(-226, -30, 454, 40, cream)
      rect(-201, -22, 403, 19, navy)
      for (let x = -184; x < 200; x += 32) rect(x, -24, 5, 21, cream)
      path('M-234 -31Q-85 -107 -33 -199Q28 -117 231 -31Z', navy)
      for (let j = 0; j <= 10; j++) {
        const t = j / 10
        path(
          `M${-233 + t * 297} -33L${-33 + 259 * t} ${-199 + 165 * t * t} M${-33 - t * 201} ${-199 + 165 * t} L${-65 + t * 290} -33`,
          cream,
          4,
        )
      }
      path('M-235 -31Q-85 -107 -33 -199 Q73 -205 231 -31 M-33 -199Q29 -104 230 -31', cream, 9)
    })
    // A harbour cruise boat leaves a long wake.
    at(1785, 493, 0, 1, () => {
      rect(-58, -201, 7, 84, cream)
      path('M-51 -201L5 -187L-51 -173Z', red)
      rect(-130, -164, 48, 64, red)
      rect(-130, -164, 48, 13, navy)
      for (let j = 0; j < 3; j++) {
        const x = -166 + j * 54,
          y = -74 - j * 30
        rect(x, y, 326 - j * 78, 31, cream)
        for (let k = 0; k < 12 - 3 * j; k++) rect(x + 10 + k * 26, y + 7, 18, 14, navy)
      }
      path('M-203 -49Q116 -45 224 -73L161 12H-161Z', cream)
      path('M-180 -17Q43 -10 186 -36L161 12H-161Z', red)
      for (let j = 0; j < 11; j++) spot(-144 + j * 30, -34 - 11 * (j / 10) ** 4, 6, navy)
    })
    for (let row = 0; row < 3; row++) {
      for (let x = -256 + (row % 2) * 64; x < 2048; x += 128)
        path(`M${x} ${520 + row * 32}q32 -17 64 0t64 0`, row === 1 ? cream : water, row === 1 ? 7 : 5)
    }
    rect(0, 612, 2048, 7, cream)
    rect(0, 620, 2048, 20, red)
  }
  if (kind === 'coffee') coffee()
  else kobe()
  return page
}
