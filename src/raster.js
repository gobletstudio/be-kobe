// Pick one budget at boot. A paired mouse can make an iPad's primary pointer fine.
export const handheld = typeof window !== 'undefined' && (
  window.matchMedia?.('(pointer: coarse)').matches ||
  (window.navigator?.maxTouchPoints > 1 && /iPad|iPhone|iPod|Macintosh/.test(window.navigator.userAgent)) ||
  new URLSearchParams(window.location?.search).get('lite') === '1'
)

// The artwork is authored in logical pixels. Allocate the final backing store
// directly, so neither Canvas nor WebGL ever has to keep the full atlas on mobile.
export function raster(w, h = w, density, options) {
  const longest = Math.max(w, h)
  const ratio = density ?? (handheld
    ? Math.min(1, Math.max(0.5, 192 / longest), 768 / longest, Math.sqrt(102400 / (w * h)))
    : 1)
  const node = document.createElement('canvas')
  node.width = Math.max(1, Math.round(w * ratio))
  node.height = Math.max(1, Math.round(h * ratio))
  const ctx = node.getContext('2d', options)
  if (!ctx) throw new Error('Canvas 2D allocation failed')
  if (ratio !== 1) ctx.scale(node.width / w, node.height / h)
  return ctx
}

// drawImage applies the destination transform only. Crop the source in real pixels.
export function copyArea(dst, src, width, height, x, y, w, h, dx = x, dy = y, dw = w, dh = h) {
  const sx = src.width / width, sy = src.height / height
  dst.drawImage(src, x * sx, y * sy, w * sx, h * sy, dx, dy, dw, dh)
}
