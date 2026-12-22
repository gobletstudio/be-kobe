// Orthogonal frame aligned with the short, park-facing facade at the main entry.
// Architecture, berth edges, passenger routes and collisions use this same basis.
export const lobbyAngle = Math.atan2(0.795, 0.607) - 0.407
const cs = Math.cos(lobbyAngle),
  sn = Math.sin(lobbyAngle)
export const hotelPoint = (x, z, h = 8.15) => ({ x: 74.753 + cs * x + sn * z, y: h, z: -81.3815 - sn * x + cs * z })
export const insidePoint = (x, z) => ({
  x: (x - 74.753) * cs - (z + 81.3815) * sn,
  z: (x - 74.753) * sn + (z + 81.3815) * cs,
})
export const floors = [8.15, 35.22]

// All three cars travel vertically in the same void on every floor.
// Compute the aperture once so the atrium, guest slabs and collisions agree.
const center = 2.8,
  pitch = 2.96
export const liftPlan = {
  centers: [center - pitch, center, center + pitch],
  left: center - 1.5 * pitch,
  right: center + 1.5 * pitch,
  back: -30.12,
  front: -27,
}
export function besideLift(x0, x1, z0, z1) {
  const { left, right, back, front } = liftPlan
  const low = Math.max(z0, back),
    high = Math.min(z1, front)
  if (x0 >= right || x1 <= left || high <= low) return [[x0, x1, z0, z1]]
  return [
    [x0, x1, z0, low],
    [x0, left, low, high],
    [right, x1, low, high],
    [x0, x1, high, z1],
  ].filter(([a, b, c, d]) => a < b && c < d)
}
