// One continuous four-gore repeat. The top converges at the ferrule, so the
// faces, paws and boats sit on the more vertical, wider part of the canopy.
export function cartoonPrint(kind) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 640
  const c = canvas.getContext('2d')
  c.lineCap = c.lineJoin = 'round'
  const milk = '#fff9e8',
    gold = '#ffbd45',
    ink = '#523442',
    sea = '#153f69'

  function paint(d, color, stroke, width = 6) {
    const p = new Path2D(d)
    if (color) {
      c.fillStyle = color
      c.fill(p)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(p)
    }
  }
  function oval(x, y, w, h, color, angle = 0) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, 2 * Math.PI)
    c.fill()
  }
  function place(x, y, sx, sy, draw) {
    c.save()
    c.translate(x, y)
    c.scale(sx, sy)
    draw()
    c.restore()
  }
  function background(top, bottom) {
    const sky = c.createLinearGradient(0, 0, 0, 570)
    sky.addColorStop(0, top)
    sky.addColorStop(1, bottom)
    c.fillStyle = sky
    c.fillRect(0, 0, 2048, 640)
  }
  function flower(x, y, size, petals, center) {
    place(x, y, size * 1.18, size, () => {
      c.rotate(0.23)
      for (let i = 0; i < 5; i++) {
        paint('M0 2 C-11 -3 -18 -20 -6 -28 L0 -23 L6 -28 C18 -20 11 -3 0 2Z', petals)
        c.rotate(Math.PI * 0.4)
      }
      oval(0, 0, 6, 6, center)
    })
  }
  function sparkle(x, y, s, color) {
    place(x, y, s * 1.2, s, () => paint('M0 -22 Q2 -2 18 0 Q2 2 0 22 Q-2 2 -18 0 Q-2 -2 0 -22Z', color))
  }
  function kitten(wink) {
    const ginger = '#f58f42',
      slate = '#61505b'
    const face =
      'M-164 403 Q-177 221 -148 239 Q-85 263 -58 314 Q0 301 58 314 Q86 264 148 239 Q177 221 164 403 C199 457 175 518 93 539 Q0 563 -93 539 C-175 518 -199 457 -164 403Z'
    paint(face, milk)
    c.save()
    c.clip(new Path2D(face))
    paint('M-214 423 C-134 446 -44 379 -30 299 L-149 219 L-189 234Z', ginger)
    paint('M19 289 Q108 472 200 393 L188 225 L93 221Z', slate)
    for (const side of [-1, 1])
      place(0, 0, side, 1, () => {
        paint('M102 317 Q119 295 144 279 L145 361Z', '#ffafaa')
        oval(117, 460, 32, 16, '#ffa6a1')
        if (wink && side === 1) paint('M53 430 Q78 402 101 431', null, ink, 10)
        else {
          oval(76, 426, 14, 19, ink)
          oval(72, 419, 4, 5, milk)
        }
      })
    c.restore()
    paint(face, null, ink, 8)
    paint('M-29 459 Q-16 478 0 453 Q16 478 29 459', null, ink, 6)
    paint('M-10 446 Q0 439 10 446 Q0 461 -10 446Z', ink)
    for (const side of [-1, 1])
      place(0, 0, side, 1, () => {
        paint('M146 447 L208 431 M146 465 L209 475', null, ink, 5)
      })
    flower(114, 359, 1.01, wink ? '#fff0a1' : '#ff7886', wink ? '#ff846a' : gold)
  }
  function paw(x, y, angle, size) {
    place(x, y, size * 1.22, size, () => {
      c.rotate(angle)
      for (const tint of [milk, '#cd4b65']) {
        const pad = tint === milk ? 8 : 0
        for (const side of [-1, 1]) {
          oval(side * 56, -10, 15 + pad, 22 + pad, tint, side * 0.5)
          oval(side * 21, -42, 16 + pad, 24 + pad, tint, side * 0.12)
        }
        const s = 1 + pad / 38
        place(0, 24, s, s, () => paint('M-46 1 Q0 -66 46 1 C70 43 28 41 0 32 C-28 41 -70 43 -46 1Z', tint))
      }
    })
  }
  function calico() {
    background('#eb778e', '#ffc5b9')
    for (let i = 0; i < 4; i++)
      place(i * 512 + 256, 0, i > 1 ? -1 : 1, 1, () => {
        flower(-90, 144, 0.86, milk, gold)
        sparkle(104, 193, 0.89, milk)
        oval(42, 91, 16, 6, milk)
        oval(-205, 341, 7, 7, milk)
        if (i % 2 === 0) {
          kitten(i === 2)
        } else {
          paw(-61, 325, -0.29, 1.04)
          paw(66, 443, 0.38, 0.79)
          flower(131, 266, 1.35, milk, gold)
          flower(-146, 468, 1.17, '#e95870', '#ffdb77')
          flower(-191, 234, 0.74, '#ed607b', milk)
          flower(186, 386, 0.7, '#ec5776', '#ffdc8a')
          sparkle(-124, 410, 0.88, milk)
          sparkle(53, 361, 0.57, milk)
          oval(145, 479, 9, 8, milk)
        }
      })
    // Little paws hanging over a scalloped cotton trim.
    let trim = 'M-128 522'
    for (let i = 0; i < 18; i++) trim += ' q64 34 128 0'
    trim += ' V650 H-128Z'
    paint(trim, '#d95971', milk, 10)
    for (let i = 0; i < 4; i++)
      place(i * 512 + 256, 0, 1, 1, () => {
        for (const side of [-1, 1])
          place(0, 0, side, 1, () => {
            if (i % 2 === 0) {
              paint('M49 535 Q45 498 93 498 Q139 498 140 534 Q141 565 94 565 Q53 565 49 535Z', milk, ink, 7)
              paint('M78 562 L78 544 M108 562 L108 544', null, ink, 4)
            }
            flower(190, 575, 0.72, milk, gold)
            oval(129, 589, 5, 5, '#ffcead')
            oval(65, 589, 5, 5, '#ffcead')
          })
        flower(0, 591, 0.54, '#ffb3a9', milk)
      })
    paint('M0 618 H2048', null, '#ffd4b4', 5)
  }

  function bubble(x, y, r) {
    place(x, y, r * 1.23, r, () => {
      oval(0, 0, 1, 1, '#fffdf2')
      oval(0, 0, 0.8, 0.8, '#66cae6')
      oval(-0.29, -0.35, 0.26, 0.14, milk, -0.56)
    })
  }
  function whale() {
    const body =
      'M-197 449 C-205 347 -133 310 -53 320 C27 328 59 419 124 405 Q105 370 127 341 Q170 356 175 390 Q207 374 234 397 Q210 439 156 433 C79 556 -184 568 -197 449Z'
    paint(body, '#fffdf2')
    c.save()
    c.clip(new Path2D(body))
    paint('M-213 441 C-140 543 117 475 186 414 L156 538 L-200 561Z', '#a4dded')
    c.restore()
    paint(body, null, sea, 8)
    paint('M-18 436 C6 438 13 466 47 468 C38 505 -29 493 -35 454', '#eafaff', sea, 7)
    oval(-118, 407, 13, 15, sea)
    oval(-121, 402, 4, 5, milk)
    oval(-83, 433, 22, 11, '#ff9e93')
    paint('M-195 448 Q-176 460 -146 442', null, sea, 6)
    paint(
      'M-71 298 C-86 226 -132 256 -129 270 C-126 284 -97 269 -71 298Z M-48 299 C-46 222 29 220 20 252 C15 271 -18 244 -48 299Z',
      milk,
    )
    oval(-67, 227, 11, 10, milk)
  }
  function sail() {
    oval(30, 311, 77, 67, '#ffcd6b')
    paint('M-145 314 Q-158 279 -126 278 Q-85 223 -34 283 Q-5 275 4 314Z', milk)
    paint('M0 314 V490', null, sea, 8)
    paint('M-14 331 Q-110 401 -127 454 L-14 454Z M15 351 L105 454 H15Z', milk, sea, 6)
    paint('M-70 383 Q-85 397 -98 413 H-17 V383Z M14 326 V293 L81 308Z', '#ed6365')
    paint('M-159 476 Q-139 538 0 539 Q116 539 154 476Z', '#f97558', sea, 8)
    for (let x = -80; x <= 80; x += 40) oval(x, 498, 7, 6, milk)
    paint('M-200 224 Q-163 215 -152 241 Q-132 210 -101 221 M77 195 Q117 182 128 210 Q151 175 186 192', null, sea, 7)
  }
  function ocean() {
    background('#3a93d4', '#a3eafa')
    for (let i = 0; i < 4; i++)
      place(i * 512 + 256, 0, i >= 2 ? -1 : 1, 1, () => {
        sparkle(21, 122, 1.19, milk)
        bubble(-157, 155, 12)
        bubble(153, 296, 18)
        bubble(202, 237, 9)
        sparkle(193, 464, 0.91, milk)
        if (i % 2 === 0) {
          sparkle(-195, 284, 0.92, '#fff19f')
          bubble(80, 355, 11)
          whale()
        } else {
          bubble(-185, 403, 20)
          sparkle(131, 381, 0.92, milk)
          sail()
        }
      })
    for (const [start, offset, fill, line] of [
      [521, -30, '#3cb9cc', milk],
      [556, 51, '#23669c', '#a7f3eb'],
    ]) {
      let wave = 'M' + (offset - 256) + ' ' + start
      for (let i = 0; i < 10; i++) wave += ' q64 -26 128 0 t128 0'
      paint(wave + ' V660 H-256Z', fill, line, 8)
    }
    for (let i = 0; i < 16; i++) {
      const x = 128 * i + 64
      if (i % 2) oval(x, 592, 5, 5, '#a7f3eb')
      else
        place(x, 589, i % 4 === 0 ? 1 : -1, 1, () => {
          paint('M-29 0 Q-8 -21 18 -4 L35 -13 V13 L18 4 Q-8 21 -29 0Z', i % 6 ? milk : gold)
          oval(-14, -1, 3, 3, sea)
        })
    }
    paint('M0 620 H2048', null, '#76dbe8', 5)
  }
  if (kind === 'cat') calico()
  else ocean()
  return canvas
}
