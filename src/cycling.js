// Frame and rider share metric coordinates. Forward = +Z. At phase zero
// the left crank points forward and will move DOWN as the wheel turns.
export const bikeFit = {
  hubY: 0.295,
  radius: 0.165,
  armX: 0.101,
  padX: 0.165,
  padHalf: 0.014,
  saddleY: 0.936,
  hipZ: -0.145,
  shoeLead: 0.077,
  sole: 0.0825,
  barX: 0.268,
  barY: 1.073,
  barZ: 0.396,
  rollout: 0.782,
}
export function pedalPoint(side, phase) {
  return {
    x: side * bikeFit.padX,
    y: bikeFit.hubY - side * bikeFit.radius * Math.sin(phase),
    z: side * bikeFit.radius * Math.cos(phase),
  }
}
