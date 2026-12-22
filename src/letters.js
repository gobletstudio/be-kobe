import * as T from 'three'
// Trace the outlines locally so Japanese fascia lettering has physical depth
// without bundling a font or fetching any resources.
function simplify(points) {
  const first = points[0],
    last = points[points.length - 1]
  let index = 0,
    err = 0.77
  const segment = last.clone().sub(first)
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i].clone().sub(first)
    const d = a.addScaledVector(segment, -T.MathUtils.clamp(a.dot(segment) / (segment.lengthSq() || 1), 0, 1)).length()
    if (d > err) {
      err = d
      index = i
    }
  }
  return index
    ? simplify(points.slice(0, index + 1))
        .slice(0, -1)
        .concat(simplify(points.slice(index)))
    : [first, last]
}
function glyph(character) {
  const cv = document.createElement('canvas'),
    n = 180
  cv.width = cv.height = n
  const g = cv.getContext('2d')
  g.font = 'bold 148px "Yu Gothic","Microsoft YaHei",sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(character, 90, 87)
  const alpha = g.getImageData(0, 0, n, n).data
  const ink = (x, y) => alpha[4 * (y * n + x) + 3] > 120
  const edges = new Map(),
    loops = []
  for (let y = 1; y < n - 1; y++)
    for (let x = 1; x < n - 1; x++)
      if (ink(x, y)) {
        const i = x + y * n
        if (!ink(x, y - 1)) edges.set(i, i + 1)
        if (!ink(x + 1, y)) edges.set(i + 1, i + 1 + n)
        if (!ink(x, y + 1)) edges.set(i + 1 + n, i + n)
        if (!ink(x - 1, y)) edges.set(i + n, i)
      }
  while (edges.size) {
    let id = edges.keys().next().value
    const poly = []
    while (edges.has(id)) {
      poly.push(new T.Vector2(id % n, Math.floor(id / n)))
      const key = id
      id = edges.get(key)
      edges.delete(key)
    }
    if (poly.length < 6) continue
    poly.push(poly[0])
    const ring = simplify(poly).slice(0, -1)
    if (ring.length > 2) loops.push(ring)
  }
  let bounds = new T.Box2().setFromPoints(loops.flat()),
    ctr = bounds.getCenter(new T.Vector2())
  return loops.map((loop) => loop.map((v) => new T.Vector2((v.x - ctr.x) / 145, (ctr.y - v.y) / 145)))
}
export function shopLetters(text, w, h, depth) {
  const outlines = []
  Array.from(text).forEach((s, i) => {
    const path = new T.ShapePath()
    for (const ring of glyph(s)) {
      const v = ring.map((p) => p.multiplyScalar(h).add(new T.Vector2(((i + 0.5) / text.length - 0.5) * w, 0)))
      path.moveTo(v[0].x, v[0].y)
      for (const p of v.slice(1)) path.lineTo(p.x, p.y)
      path.currentPath.closePath()
    }
    outlines.push(...path.toShapes(false))
  })
  const geo = new T.ExtrudeGeometry(outlines, { depth, bevelSegments: 1, bevelThickness: 0.002, bevelSize: 0.0016 })
  const sorted = [],
    indices = []
  for (const mat of [0, 1]) {
    const start = indices.length
    for (const part of geo.groups)
      if (part.materialIndex === mat) for (let j = 0; j < part.count; j++) indices.push(part.start + j)
    sorted.push({ start, count: indices.length - start, materialIndex: mat })
  }
  geo.setIndex(indices)
  geo.groups = sorted
  const mesh = new T.Mesh(geo, [
    new T.MeshPhongMaterial({ color: 0xfff9e4, emissive: 0x896737 }),
    new T.MeshPhongMaterial({ color: 0xd39b54, emissive: 0x341800 }),
  ])
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}
