import * as T from 'three'

// Cut only the serving in hand. Vertices in this small scratch mesh carry
// position and linear colour, including the painted details of batched food.
const china = new T.MeshBasicMaterial({ vertexColors: true })
const bakery = new T.MeshLambertMaterial({ vertexColors: true })
function divide(tris, axis, at) {
  const halves = [[], []], edges = new Map()
  const key = a => Math.round(a[(axis+1)%3]*1e6) + '/' + Math.round(a[(axis+2)%3]*1e6)
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i], b = tris[i+1], c = tris[i+2]
    if (Math.max(a[axis], b[axis], c[axis]) <= at) { halves[0].push(a,b,c); continue }
    if (Math.min(a[axis], b[axis], c[axis]) >= at) { halves[1].push(a,b,c); continue }
    const parts = [[], []]
    for (let j = 0; j < 3; j++) {
      const p = tris[i+j], q = tris[i+(j+1)%3]
      const lo = p[axis] < at, hi = q[axis] < at
      parts[lo ? 0 : 1].push(p)
      if (lo === hi) continue
      const f = (at-p[axis])/(q[axis]-p[axis])
      const v = p.map((n,k) => n + f * (q[k]-n))
      v[axis] = at
      for (const part of parts) part.push(v)
    }
    for (let k = 0; k < 2; k++) {
      const p = parts[k]
      for (let j = 2; j < p.length; j++) halves[k].push(p[0],p[j-1],p[j])
    }
    const p = parts[0]
    for (let j = 0; j < p.length; j++) {
      const v = p[j], w = p[(j+1)%p.length]
      if (v[axis] === at && w[axis] === at && key(v) !== key(w)) edges.set(key(w), [w,v])
    }
  }
  // Close each connected contour independently. In particular, never bridge
  // separate noodles or toppings with a single cap across the plate.
  for (const [start] of edges) {
    let k = start
    const loop = []
    while (edges.has(k)) {
      const [v,w] = edges.get(k)
      loop.push(v)
      edges.delete(k)
      k = key(w)
    }
    if (k !== start) continue
    for (let j = 2; j < loop.length; j++) {
      halves[0].push(loop[0],loop[j-1],loop[j])
      halves[1].push(loop[0],loop[j],loop[j-1])
    }
  }
  return halves
}

function cut(nodes, root, item) {
  const tris = [], bounds = new T.Box3(), v = new T.Vector3()
  root.updateWorldMatrix(true, true)
  const local = root.matrixWorld.clone().invert()
  for (const node of nodes) node.traverse(m => {
    if (!m.isMesh) return
    const {index, attributes:{position, color}} = m.geometry
    const mat = new T.Matrix4().multiplyMatrices(local, m.matrixWorld)
    const base = m.material.color
    const points = []
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(mat)
      bounds.expandByPoint(v)
      if (color) points.push([v.x,v.y,v.z,color.getX(i)*base.r,color.getY(i)*base.g,color.getZ(i)*base.b])
      else points.push([v.x,v.y,v.z,base.r,base.g,base.b])
    }
    if (index) for (const id of index.array) tris.push(points[id])
    else for (const p of points) tris.push(p)
  })
  const {kind} = item
  const upright = ['corn','candy','dango','apple'].includes(kind)
  const mid = bounds.getCenter(v)
  if (item.utensil==='plate' || item.utensil==='bowl') mid.x=mid.z=0
  const split = (arr,i,x) => divide(arr,i,x + 0.000002)
  let slices
  if (upright) {
    const [bottom, top] = split(tris,1,mid.y)
    slices = [...split(bottom,1,(bounds.min.y+mid.y)/2), ...split(top,1,(bounds.max.y+mid.y)/2)]
  } else {
    const [left,right] = split(tris,0,mid.x)
    slices = [...split(left,2,mid.z).reverse(),...split(right,2,mid.z)]
  }
  return slices.map(part => {
    const geo = new T.BufferGeometry()
    const pos = new Float32Array(3*part.length), rgb = new Float32Array(pos.length)
    part.forEach(([x,y,z,r,g,b],i) => {
      const j = 3*i
      pos[j]=x; pos[j+1]=y; pos[j+2]=z
      rgb[j]=r; rgb[j+1]=g; rgb[j+2]=b
    })
    geo.setAttribute('position', new T.BufferAttribute(pos,3))
    geo.setAttribute('color', new T.BufferAttribute(rgb,3))
    geo.computeBoundingSphere()
    const flat = item.portion && nodes.some(n => n.isMesh && n.material.isMeshBasicMaterial)
    if (!flat) geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, flat ? china : bakery)
    mesh.name = 'bite'
    return mesh
  })
}

// Both cameras share four geometries. Reparent only a clone of the current
// mouthful to the utensil, keeping the rest of the dish on its original plate.
export function quarters(item, root) {
  if (item.action !== '吃') return
  const {kind, utensil} = item
  let parts = root.children.slice()
  if (utensil === 'bowl') {
    const soup = parts[1], level = (4-item.portions)*0.012
    soup.position.y -= level
    soup.scale.x = soup.scale.z = 1 - level*4
    parts = parts.slice(2)
  } else if (utensil === 'plate') {
    parts = parts.slice(1)
  } else if (!item.portion) {
    if (kind === 'takoyaki' || kind === 'soba') parts = parts.slice(5,kind === 'soba' ? -2 : -1)
    else if (kind === 'ice') parts = parts.slice(3,-1)
    else if (kind === 'dango' && parts[0].isGroup) parts = parts.flatMap(p => p.children.slice(1))
    else parts.shift() // stick or tray
  }
  item.cuts ??= cut(parts, root, item)
  for (const m of parts) m.removeFromParent()
  let piece
  for (let i = 0; i < item.portions; i++) {
    piece = item.cuts[i].clone()
    if (utensil === 'bowl') {
      piece.position.y = (item.portions-4)*0.012
      piece.scale.x = piece.scale.z = 1 + piece.position.y*4
    }
    root.add(piece)
  }
  return piece
}
