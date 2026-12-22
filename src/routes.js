// Shared walking surface, in metres. Inflate parked objects at their source.
export function footpaths(boxes) {
  const W = 248,
    H = 148,
    cell = 0.6,
    N = W * H
  const block = new Uint8Array(N),
    cost = new Float32Array(N),
    link = new Int32Array(N),
    done = new Uint8Array(N)
  const index = (x, z) =>
    Math.max(0, Math.min(W - 1, Math.round((x + 66) / cell))) +
    W * Math.max(0, Math.min(H - 1, Math.round((z + 1.8) / cell)))
  const coords = (i) => [(i % W) * cell - 66, Math.floor(i / W) * cell - 1.8]
  for (const [x, X, z, Z] of boxes) {
    if (x > 82 || X < -66 || z > 86 || Z < -1.8) continue
    const a = index(x, z),
      b = index(X, Z)
    for (let j = a; j <= b; j += W) block.fill(1, j, j + (b % W) - (a % W) + 1)
  }
  function open(i) {
    if (!block[i]) return i
    for (let k = 1; k < 16; k++)
      for (let u = -k; u <= k; u++)
        for (const off of [-k * W + u, u * W - k, u * W + k, k * W + u]) if (block[i + off] === 0) return i + off
    return i
  }
  function clear(a, b) {
    const dx = (b % W) - (a % W),
      dz = Math.floor(b / W) - Math.floor(a / W),
      n = Math.max(Math.abs(dx), Math.abs(dz)) * 2
    for (let u = 1; u <= n; u++) if (block[a + Math.round((dx * u) / n) + W * Math.round((dz * u) / n)]) return false
    return true
  }
  function path(x, z, X, Z) {
    let start = open(index(x, z)),
      end = open(index(X, Z))
    if (clear(start, end)) return [[X, Z]]
    cost.fill(Infinity)
    done.fill(0)
    cost[start] = 0
    const heap = []
    function offer(i) {
      let j = heap.length
      const score = cost[i] + Math.hypot((i % W) - (end % W), Math.floor(i / W) - Math.floor(end / W))
      while (j && heap[(j - 1) >> 1][0] > score) {
        heap[j] = heap[(j - 1) >> 1]
        j = (j - 1) >> 1
      }
      heap[j] = [score, i]
    }
    offer(start)
    while (heap.length) {
      const [, i] = heap[0],
        last = heap.pop()
      if (heap.length) {
        let j = 0
        while (2 * j + 1 < heap.length) {
          let k = j * 2 + 1
          if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++
          if (heap[k][0] >= last[0]) break
          heap[j] = heap[k]
          j = k
        }
        heap[j] = last
      }
      if (done[i]) continue
      if (i === end) break
      done[i] = 1
      for (const d of [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) {
        const b = i + d,
          diag = d !== W && d !== -W && Math.abs(d) !== 1
        if (block[b] !== 0 || done[b] || Math.abs((b % W) - (i % W)) > 1) continue
        const g = cost[i] + (diag ? 1.414 : 1)
        if (g >= cost[b]) continue
        cost[b] = g
        link[b] = i
        offer(b)
      }
    }
    if (!isFinite(cost[end])) return [[X, Z]]
    const route = [[X, Z]]
    for (let i = end; i !== start; ) {
      let next = link[i]
      while (next !== start && clear(i, link[next])) next = link[next]
      if (next !== start) route.push(coords(next))
      i = next
    }
    return route.reverse()
  }
  return { path, valid: (x, z) => !block[index(x, z)] }
}
