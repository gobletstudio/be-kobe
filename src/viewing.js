// Local harbour coordinates, metres. The launch axis is also the audience's
// reference point. All three west plaza seating groups are on the sea side of the market.
const { PI, sin, cos, atan2, abs } = Math
export const finale = 21 + 12 / 60
export const burst = [-74, -128]
export const angleToShow = (x, z) => PI + atan2(x - burst[0], z - burst[1])
export const lawns = [
  [-1, 32],
  [-29.2, 32.4],
  [6, 38.6],
]
export const commons = [
  [-60.28, -45.76, 1.58, 13.65],
  [-43.18, -28.76, 1.58, 13.65],
  [-26.18, -11.67, 1.58, 13.65],
]
// The east promenade stays paved. Stagger the two ranks to leave the
// lane on the land side of the blankets open to joggers and dog walkers.
export const mats = [
  [16.32, 2.94],
  [24.03, 3.28],
  [30.95, 2.91],
  [38.95, 2.89],
  [46.12, 3.19],
  [53.49, 3.01],
  [62.31, 2.9],
  [69.14, 3.33],
  [20.76, 5.58],
  [27.51, 5.29],
  [34.97, 5.5],
  [42.48, 5.35],
  [49.72, 5.55],
  [57.91, 5.53],
  [65.89, 5.6],
  [73.71, 5.24],
  [-57.48, 3.76],
  [-53.26, 3.91],
  [-48.43, 4.01],
  [-55.74, 7.32],
  [-50.82, 7.94],
  [-57.77, 11.14],
  [-53.23, 11.58],
  [-48.32, 11.04],
  [-40.72, 4.17],
  [-36.23, 3.77],
  [-31.49, 4.28],
  [-38.51, 7.82],
  [-33.34, 7.58],
  [-40.56, 11.33],
  [-35.62, 11.18],
  [-30.98, 11.49],
  [-23.85, 3.81],
  [-19.23, 4.02],
  [-13.75, 3.87],
  [-21.72, 7.89],
  [-16.76, 7.98],
  [-23.83, 11.31],
  [-19.12, 11.55],
  [-14.25, 11.18],
]
const sizes = [3, 1, 4, 2, 3, 4, 2, 2, 4, 1, 3, 3, 2, 4, 2, 3, 1, 4, 3, 2]
export function matInfo(i) {
  const count = sizes[i % sizes.length]
  return { count, width: [0, 1.68, 2.36, 2.9, 3.3][count], depth: [0, 1.83, 2.02, 2.21, 2.59][count], west: i >= 16 }
}
export function angleAt(i) {
  const [x, z] = mats[i]
  return (angleToShow(x, z) - PI) * (i < 16 ? 0.78 : 0.69) + sin(3.812 * i + 0.73) * (i < 16 ? 0.14 : 0.21)
}
export const footprints = mats.map(([x, z], i) => {
  const { width, depth } = matInfo(i),
    c = abs(cos(angleAt(i))),
    s = abs(sin(angleAt(i)))
  const w = (c * width + s * depth) / 2,
    d = (c * depth + s * width) / 2
  return [x - w, x + w, z - d, z + d]
})
// Entry points, contact shadows and seating all use the same local frame.
export function matSeats(i) {
  const { count } = matInfo(i)
  const stagger = sin(i * 2.36 + 0.57),
    flip = i % 2 ? -1 : 1
  const points = [
    null,
    [[0.105 * stagger, 0.27 + 0.076 * cos(i * 2)]],
    [
      [-0.465 + 0.06 * stagger, 0.41 - 0.12 * stagger],
      [0.46, 0.21 + 0.13 * stagger],
    ],
    [
      [0.08 * stagger, 0.61],
      [-0.9, 0.17 + 0.127 * stagger],
      [0.92, 0.24 - 0.145 * stagger],
    ],
    [
      [-0.5, 0.68 + 0.092 * stagger],
      [0.5, 0.66 - 0.092 * stagger],
      [-1.06, -0.259 - 0.095 * stagger],
      [1.06, -0.272 + 0.087 * stagger],
    ],
  ][count]
  return points.map(([u, v]) => [flip * u, v])
}
