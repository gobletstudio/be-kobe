// Some WebKit versions already support WebGL 2 but lack APIs used while building the scene.
function fallback(target, name, value) {
  if (target && typeof target[name] !== 'function')
    Object.defineProperty(target, name, { value, writable: true, configurable: true })
}

fallback(Array.prototype, 'at', function (index) {
  const i = Math.trunc(index) || 0
  const pos = i < 0 ? this.length + i : i
  return pos >= 0 && pos < this.length ? this[pos] : undefined
})
fallback(Object, 'hasOwn', (object, key) => Object.prototype.hasOwnProperty.call(object, key))

// The texture painters use a single radius, positive sizes and their own beginPath().
fallback(globalThis.CanvasRenderingContext2D?.prototype, 'roundRect', function (x, y, w, h, radius = 0) {
  const r = Math.min(radius, w / 2, h / 2)
  const right = x + w, bottom = y + h
  this.moveTo(x + r, y)
  this.arcTo(right, y, right, bottom, r)
  this.arcTo(right, bottom, x, bottom, r)
  this.arcTo(x, bottom, x, y, r)
  this.arcTo(x, y, right, y, r)
  this.closePath()
})
