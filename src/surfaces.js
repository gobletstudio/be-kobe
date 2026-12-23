import * as T from 'three'
import { handheld, raster } from './raster.js'
export function randomize(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export function texture(canvas, repeat = 1, linear = false) {
  const t = new T.CanvasTexture(canvas)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = handheld ? 2 : 8
  if (!linear) t.colorSpace = T.SRGBColorSpace
  return t
}
export function canvas(w, h = w, density) {
  return raster(w, h, density, { willReadFrequently: true })
}
export function materialMap(size, draw, noise = 0) {
  const ctx = canvas(size)
  draw(ctx)
  if (noise) {
    const rng = randomize(79242),
      image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height),
      d = image.data
    for (let i = 0; i < d.length; i += 4) {
      let v = (rng() + rng() - 1) * noise
      d[i] += v
      d[i + 1] += v
      d[i + 2] += v
    }
    ctx.putImageData(image, 0, 0)
  }
  return texture(ctx.canvas)
}
export function paving() {
  const rng = randomize(771),
    n = 2048,
    m = 32,
    s = n / m
  const map = materialMap(
    n,
    (c) => {
      c.fillStyle = '#382a26'
      c.fillRect(0, 0, n, n)
      const colors = [
        [186, 131, 97],
        [201, 146, 108],
        [178, 119, 91],
        [194, 138, 107],
        [182, 132, 108],
        [208, 155, 124],
        [176, 127, 104],
        [177, 120, 86],
        [184, 128, 94],
        [198, 144, 104],
      ]
      function block(x, y, w, h) {
        let a = colors[Math.floor(rng() * colors.length)],
          k = rng() * 15 - 8
        const color = (l) => 'rgb(' + a.map((v) => Math.max(0, v + k + l)).join(',') + ')'
        c.save()
        c.translate(x, y)
        c.beginPath()
        c.roundRect(1.55, 1.55, w - 3.1, h - 3.1, 3.1)
        c.fillStyle = color(-24)
        c.fill()
        c.fillStyle = color(31)
        c.beginPath()
        c.roundRect(1.96, 1.96, w - 4.4, h - 5.2, 2.7)
        c.fill()
        let g = c.createLinearGradient(0, 1, w, h)
        g.addColorStop(0, color(3))
        g.addColorStop(0.4, color(0))
        g.addColorStop(1, color(-6))
        c.fillStyle = g
        c.beginPath()
        c.roundRect(2.8, 2.7, w - 5.6, h - 5.4, 2.6)
        c.fill()
        for (let k = 0; k < 60; k++) {
          const r = rng() * 1.6
          c.fillStyle = rng() < 0.6 ? 'rgba(78,47,31,.18)' : 'rgba(255,255,221,.15)'
          c.fillRect(1 + rng() * (w - 3), 1 + rng() * (h - 3), r, r)
        }
        c.restore()
      }
      for (let j = 0; j < m; j += 2)
        for (let i = 0; i < m; i += 2)
          for (let k = 0; k < 2; k++) {
            if ((i + j) % 4 === 0) block(i * s, (j + k) * s, 2 * s, s)
            else block((i + k) * s, j * s, s, s * 2)
          }
    },
    48,
  )
  return map
}
export function stone() {
  const n = handheld ? 384 : 1024,
    m = 23,
    u = n / m,
    rng = randomize(917),
    wrap = (x) => ((x % m) + m) % m
  const pts = Array.from({ length: m * m }, () => [
    rng() * 0.86 + 0.07,
    rng() * 0.86 + 0.07,
    rng() ** 0.66 * 67 + 176,
    rng() * 19 - 10,
  ])
  const c = canvas(n, n, 1),
    img = c.createImageData(n, n),
    d = img.data
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let i = Math.floor(x / u),
        j = Math.floor(y / u),
        a = 20,
        b = 20,
        hit
      const px = (x + Math.sin(y * 0.116) * 0.65) / u,
        py = (y + 0.85 * Math.sin(0.148 * x)) / u
      for (let yy = j - 1; yy <= j + 1; yy++)
        for (let xx = i - 1; xx <= i + 1; xx++) {
          let pt = pts[wrap(yy) * m + wrap(xx)],
            dist = (px - xx - pt[0]) ** 2 + (py - yy - pt[1]) ** 2
          if (dist < a) {
            b = a
            a = dist
            hit = pt
          } else b = Math.min(b, dist)
        }
      const gap = (Math.sqrt(b) - Math.sqrt(a)) * u * (1024 / n),
        edge = Math.min(1, Math.max(0, gap - 2.79 - rng() * 1.3))
      let v = hit[2] + (rng() + rng() - 1) * 23 + (gap < 5 ? 14 : 0),
        k = (1 - edge) * (13 + 14 * rng()),
        l = (y * n + x) * 4
      d[l] = k + edge * (v + hit[3])
      d[l + 1] = k + 5 + v * edge
      d[l + 2] = k + 17 + edge * (v - hit[3])
      d[l + 3] = 255
    }
  c.putImageData(img, 0, 0)
  return texture(c.canvas)
}
export function planeUV(g, s = 1) {
  const { position: p, normal: n, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.abs(n.getX(i)),
      b = Math.abs(n.getY(i)),
      c = Math.abs(n.getZ(i))
    if (a > b && a > c) uv.setXY(i, z * s, y * s)
    else if (b > c) uv.setXY(i, x * s, z * s)
    else uv.setXY(i, x * s, y * s)
  }
  return g
}
export function ao(w, h, opacity = 0.46) {
  const map = materialMap(128, (c) => {
    c.fillStyle = 'white'
    c.filter = 'blur(10px)'
    c.fillRect(23, 28, 82, 72)
  })
  const o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ color: 0x231821, transparent: true, opacity, map, depthWrite: false }),
  )
  o.rotation.x = -Math.PI / 2
  return o
}
