// The simulation advances one game minute per second at the default rate.
// Measure every leg by distance so a clock seek samples the same street,
// entrance and changing area as a continuous run.
const { PI, atan2, hypot, min, max, sin, cos } = Math
const ease = (t) => t * t * (3 - 2 * t)
const clamp = (x) => max(0, min(1, x))
const angle = (from, to, t) => from + atan2(sin(to - from), cos(to - from)) * t
const span = (p, q) => hypot(q[0] - p[0], q[1] - p[1])
const heading = (p, q) => atan2(q[0] - p[0], q[1] - p[1])
function journey(points) {
  const legs = []
  let length = 0
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1],
      to = points[i],
      d = span(from, to)
    if (d < 0.001) continue
    legs.push({ from, to, d, start: length, yaw: heading(from, to) })
    length += d
  }
  return { legs, length }
}
function walk(a, trip, f, dt) {
  const { legs, length } = trip,
    dist = f * length
  let j = 0
  while (j < legs.length - 1 && dist >= legs[j].start + legs[j].d) j++
  const { from, to, d, start, yaw } = legs[j],
    u = clamp((dist - start) / d)
  a.x = from[0] + (to[0] - from[0]) * u
  a.z = from[1] + (to[1] - from[1]) * u
  a.yaw = yaw
  const r = min(d * 0.5, 0.32)
  if (j && u * d < r) a.yaw = angle(legs[j - 1].yaw, yaw, 0.5 + (0.5 * u * d) / r)
  if (j + 1 < legs.length && (1 - u) * d < r) a.yaw = angle(yaw, legs[j + 1].yaw, 0.5 - (0.5 * (1 - u) * d) / r)
  a.walk = dt > 0 ? min(1, dist * 3.5, (length - dist) * 3.5) : 0
  a.step = a.phase + (dist * 2 * PI) / (1.4 * a.height * a.gait.stride)
}
export function shiftPlan(a, router) {
  const s = a.shop,
    { id, x, cafe } = s
  // Separate the walking lanes so neighbouring clerks can pass one
  // another even when they leave their counters at the same minute.
  const gate = cafe
    ? [35.62, 57.8]
    : x < -47
      ? [-62 + (id - 9) * 0.88, 42 + (id % 3) * 3]
      : x < -26
        ? [[-40.84, -41.56, -42.28, -44.1][id - 4], 48 + (id % 4) * 3]
        : [-15.3 + id * 0.72, 46 + id * 4]
  const door = cafe ? [46.56, 21.96] : [x + 1.22, 20.94]
  const lane = cafe ? [46.56, 18.1] : [door[0], 21.45]
  // Stay on the paved streets between lawns. At the café take the stone
  // approach straight up the steps, missing the benches and terrace tables.
  const via = cafe
    ? [
        [35.44, 13.49],
        [46.56, 13.49],
      ]
    : [[gate[0], 21.45]]
  const outside = [gate]
  for (const p of [...via, lane]) outside.push(...router.path(...outside.at(-1), ...p))
  outside.push(door)
  const changing = cafe ? s.till : [s.till[0], 18.51]
  const passage = cafe
    ? [door, [46.56, 25.68], [43.02, 25.68], [43.02, 28.25], [x, 28.25], s.till]
    : [door, [door[0], 18.57], [x, 18.57], changing]
  const roster = []
  const add = (name, time, point, yaw = PI) => roster.push({ name, time, point, yaw })
  function travel(name, points, pace) {
    const trip = journey(points)
    roster.push({ name, time: trip.length / pace, trip })
  }
  const facing = cafe ? 0 : PI
  travel('inbound', outside, a.gait.pace)
  add('unlock', 2.1, door, facing)
  add('opening', 1.65, door, facing)
  travel('enter', passage, 1.09)
  add('dress', 4.4, changing)
  if (!cafe) add('raise', 1.95, s.till)
  const lead = roster.reduce((v, p) => v + p.time, 0)
  add('work', s.close - s.open, s.till)
  if (!cafe) add('lower', 1.95, s.till)
  add('undress', 3.9, changing)
  travel('exit', [...passage].reverse(), 1.09)
  add('closing', 1.65, door, facing)
  add('lock', 2.1, door, facing)
  travel('outbound', [...outside].reverse(), a.gait.pace)
  let at = s.open - lead
  for (const slot of roster) {
    slot.begin = at
    at += slot.time
    slot.end = at
  }
  a.schedule = roster
  return roster
}
export function runShift(a, minute, clock, dt) {
  const s = a.shop,
    n = minute + 1e-7,
    r = a.schedule
  const action = r.find((p) => n >= p.begin && n < p.end)
  const name = action?.name || 'off',
    prior = a.shift
  a.shift = name
  a.onDuty = name === 'work'
  a.progress = action ? clamp((n - action.begin) / action.time) : 0
  a.visible = !!action
  a.handle = null
  const u = ease(a.progress)
  a.uniform =
    name === 'dress'
      ? a.progress
      : name === 'undress'
        ? 1 - a.progress
        : +(a.onDuty || name === 'raise' || name === 'lower')
  a.openness =
    name === 'opening'
      ? u
      : name === 'closing'
        ? 1 - u
        : +(!!action && !['inbound', 'unlock', 'outbound', 'lock'].includes(name))
  a.shutter = name === 'raise' ? u : name === 'lower' ? 1 - u : +a.onDuty
  a.hatch = 0
  if (name === 'work') {
    if (prior !== 'work' && prior != null) {
      ;[a.x, a.z] = s.till
      a.seat = 0
      a.yaw = PI
      a.duty = 'attend'
      a.nextBreak = clock + 3 + (a.style % 4)
      a.hand = ''
      a.actionTime = clock
    }
    a.state = 'event'
    a.pose = 'clerk'
    return
  }
  a.goods = null
  a.serving = null
  a.alert = false
  a.welcomeAt = -1
  a.attendUntil = -1
  a.seat = 0
  a.walk = 0
  a.vx = a.vz = 0
  a.hand = ''
  a.state = action ? 'commute' : 'off'
  if (!action) return
  a.pose = action.trip ? 'walk' : 'clerk'
  if (action.trip) {
    walk(a, action.trip, a.progress, dt)
    if (s.cafe && (name === 'enter' || name === 'exit')) {
      const distance = hypot(a.x - 43.02, a.z - 27.13)
      a.hatch = ease(clamp((1.5 - distance) / 1.03))
    }
  } else {
    ;[a.x, a.z] = action.point
    a.yaw = action.yaw
    a.hand = name === 'lower' || name === 'raise' ? 'shutter' : name
    if (a.hand === 'shutter') {
      const back = name === 'raise' ? 1 - ease(clamp(a.progress * 5)) : ease(clamp(a.progress * 5 - 4))
      a.z += 0.27 * back
      a.handle = { x: s.x + 0.08, y: 1.11 + a.shutter * 1.07, z: 17.83 }
    } else if (name !== 'dress' && name !== 'undress') {
      a.handle = s.cafe ? { x: 46.51, y: 1.44, z: 22.31 } : { x: s.x + 1.48 - a.openness * 0.83, y: 1.06, z: 20.53 }
    }
  }
  // Turn towards the lock or counter on approach, before reaching for it.
  if (action.trip && name !== 'outbound') {
    const target = name === 'enter' ? PI : s.cafe ? 0 : PI
    a.yaw = angle(a.yaw, target, ease(clamp(1 - (action.end - n) / 0.48)))
  }
}
