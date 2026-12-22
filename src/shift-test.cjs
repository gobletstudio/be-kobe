// node shift-test.cjs [trials=4] [firstSeed=312]
// Advance a day at normal speed, sampling ten times per game minute.
// Re-seek a separate scene at shift boundaries and in the middle of each task.
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const T = require('three')
const boxes = require('./boxes.json')
const game = { exports: {} }
const code = buildSync({
  stdin: {
    contents: `
      export {makeLife} from './life.js'
      export {fleetFlow} from './transport.js'
      export {trading, nightHours} from './shops.js'
    `,
    resolveDir: __dirname,
  },
  format: 'cjs',
  platform: 'node',
  bundle: true,
  external: ['three'],
  write: false,
}).outputFiles[0].text
new Function('module', 'require', code)(game, require)
const { makeLife, fleetFlow, trading, nightHours } = game.exports
function scene(seed) {
  const life = makeLife(seed)
  const flow = fleetFlow(new T.Group(), () => ({ root: new T.Group(), animate() {} }))
  life.init(boxes, { ...flow, step: flow.tick })
  return life
}

const trials = Number(process.argv[2] || 4)
let seed = Number(process.argv[3] || 312) >>> 0
assert(Number.isInteger(trials) && trials > 0)
const indoor = (a) => a.x > 42.32 && a.x < 50.85 && a.z > 22.51 && a.z < 29.55
const staff = (life) => life.actors.filter((a) => a.kind === 'staff')
const smooth = (t) => t * t * (3 - 2 * t)
const near = (a, b) => Math.abs(a - b) < 1e-5
const step = 10,
  day = step * 1440

function simulate(seed) {
  const life = scene(seed),
    jump = scene(seed)
  // Starting at noon also checks the overnight rollover.
  life.update({ hour: 12, seek: 0, speed: 1 }, 0)
  const clerks = staff(life),
    visitors = life.actors.filter((a) => a.kind !== 'staff')
  const cafe = clerks.find((a) => a.shop.cafe)
  const seen = new Map(),
    prior = new Map(),
    guests = new Map(),
    orders = new Set()
  const issues = new Map(),
    checks = new Set([0, 7 * 60 * step, 18 * 60 * step, 23 * 60 * step])
  let points = 0,
    entries = 0,
    exits = 0,
    maxStep = 0,
    firstInside = 1440,
    lastInside = 0,
    seek = 0
  const countInside = () => visitors.filter((a) => a.visible && indoor(a)).length
  const initial = countInside()
  const flag = (name, t, a, detail = {}) => {
    if (!issues.has(name)) issues.set(name, { time: t / step, id: a?.id, shift: a?.shift, x: a?.x, z: a?.z, ...detail })
  }
  assert.equal(clerks.filter((a) => a.shop.night).length, 7)
  assert.equal(clerks.filter((a) => !a.shop.night && !a.shop.cafe).length, 3)
  for (const a of clerks) {
    const { shop } = a
    const hours = shop.cafe ? [420, 1335] : shop.night ? [1050, 1350] : [540, 1350]
    assert.deepEqual([shop.open, shop.close], hours, shop.item)
    const names = [
      'inbound',
      'unlock',
      'opening',
      'enter',
      'dress',
      ...(a.shop.cafe ? [] : ['raise']),
      'work',
      ...(a.shop.cafe ? [] : ['lower']),
      'undress',
      'exit',
      'closing',
      'lock',
      'outbound',
    ]
    assert.deepEqual(
      a.schedule.map((p) => p.name),
      names,
    )
    assert(a.schedule[0].begin >= 0 && a.schedule.at(-1).end < 1440, 'Truncated overnight commute')
    for (const p of a.schedule) {
      checks.add(Math.round(((p.begin + p.end) * step) / 2))
      if (p.name === 'work')
        for (const t of [p.begin, p.end]) {
          checks.add(Math.round(t * step))
          checks.add(Math.round(t * step) - 1)
        }
    }
    seen.set(a, new Set())
  }
  function customers(world, roster, t, isJump) {
    const bar = roster.find((a) => a.shop.cafe)
    for (const a of isJump ? world.actors : visitors) {
      if (a.kind === 'staff' || !a.visible) continue
      const inside = indoor(a),
        prev = isJump ? null : guests.get(a)
      if (inside) {
        if (!bar.onDuty) flag('guestAfterHours', t, a, { state: a.state, slot: a.slot?.kind, bar: bar.shift, isJump })
        if (!isJump) {
          firstInside = Math.min(firstInside, t / step)
          lastInside = Math.max(lastInside, t / step)
        }
      }
      if (a.state === 'event' && (a.slot?.chair || a.slot?.shop)) {
        const clerk = a.slot.shop ? roster.find((b) => b.shop.id === a.slot.shop.id) : bar
        if (!clerk.onDuty) flag('closedService', t, a, { store: clerk.shop.item, isJump })
        if (!isJump && a.order?.stage === 'received') orders.add(a.order)
      }
      if (isJump) continue
      if (prev && prev.generation === a.generation && (inside || prev.inside)) {
        if (Math.hypot(a.x - prev.x, a.z - prev.z) > 0.65) flag('guestJump', t, a, { prev })
        if (inside !== prev.inside) {
          if (inside) entries++
          else exits++
          if (!near(bar.openness, 1) || a.x < 45.55 || a.x > 47.67 || Math.abs(a.z - 22.51) > 0.4)
            flag('wallCrossing', t, a, { prev, opening: bar.openness })
        }
      }
      guests.set(a, { generation: a.generation, x: a.x, z: a.z, inside })
    }
  }
  for (let k = 0; k <= day; k++) {
    const t = (720 * step + k) % day,
      minute = t / step,
      hour = minute / 60
    if (k) life.update({ hour, seek: 0, speed: 1 }, 1 / step)
    for (const a of clerks) {
      const { shift: s, shop, progress } = a,
        prev = prior.get(a),
        u = smooth(progress)
      seen.get(a).add(s)
      const work = minute >= shop.open && minute < shop.close
      if (work !== trading(shop, hour)) flag('tillHours', t, a)
      if (shop.night && work !== trading(nightHours, hour)) flag('arcadeLights', t, a)
      if (s === 'inbound' || s === 'outbound') {
        for (const b of clerks) {
          if (b.shop.id <= shop.id || b.shift !== s) continue
          if (Math.hypot(a.x - b.x, a.z - b.z) < 0.55) flag('staffOverlap', t, a, { other: b.shop.item })
        }
      }
      const door =
        s === 'opening'
          ? u
          : s === 'closing'
            ? 1 - u
            : +['enter', 'dress', 'raise', 'work', 'lower', 'undress', 'exit'].includes(s)
      const uniform =
        s === 'dress' ? progress : s === 'undress' ? 1 - progress : +['raise', 'work', 'lower'].includes(s)
      const shutter = s === 'raise' ? u : s === 'lower' ? 1 - u : +work
      if (work !== a.onDuty || work !== (s === 'work') || a.visible !== (s !== 'off')) flag('hours', t, a)
      if (!near(a.uniform, uniform) || !near(a.openness, door) || !near(a.shutter, shutter)) flag('appearance', t, a)
      if (s === 'lock' || s === 'unlock') {
        const x = shop.cafe ? 46.56 : shop.x + 1.22,
          z = shop.cafe ? 21.96 : 20.94
        if (!near(x, a.x) || !near(z, a.z) || a.hand !== s || !a.handle || a.openness !== 0) flag('lock', t, a)
      }
      if (a.visible) {
        if (!Number.isFinite(a.x + a.z + a.yaw + a.hatch)) flag('coordinates', t, a)
        if (prev?.visible) {
          const d = Math.hypot(a.x - prev.x, a.z - prev.z)
          maxStep = Math.max(maxStep, d)
          if (d > Math.max(1.34, a.gait.pace) / step + 0.025) flag('staffJump', t, a, { prev, d })
        }
        if (a === cafe) {
          if (Math.abs(a.z - 27.13) < 0.37 && a.x > 42.38 && a.x < 43.66 && a.hatch < 0.99) flag('staffGate', t, a)
          if (
            Math.abs(a.z - 22.51) < 0.32 &&
            a.x > 42.32 &&
            a.x < 50.85 &&
            (a.openness < 0.99 || Math.abs(a.x - 46.56) > 0.8)
          )
            flag('cafeDoor', t, a)
        }
      }
      prior.set(a, { visible: a.visible, x: a.x, z: a.z, shift: s })
    }
    customers(life, clerks, t, false)
    if (k === day || !checks.has(t)) continue
    try {
      jump.update({ hour, seek: ++seek, speed: 1 }, 0)
    } catch (e) {
      flag('seekError', t, null, { error: e.message })
      continue
    }
    const other = staff(jump)
    customers(jump, other, t, true)
    for (const [i, a] of clerks.entries()) {
      const b = other[i]
      for (const key of ['onDuty', 'visible', 'shift', 'openness', 'shutter', 'hatch', 'uniform', 'progress']) {
        if (typeof a[key] === 'number' ? !near(a[key], b[key]) : a[key] !== b[key])
          flag('seekMismatch', t, a, { key, b: b[key] })
      }
      // Free movement between stool, shelves and till is customer-dependent.
      if (a.visible && !a.onDuty && (!near(a.x, b.x) || !near(a.z, b.z) || !near(a.yaw, b.yaw)))
        flag('seekPosition', t, a, { bx: b.x, bz: b.z })
    }
    points++
  }
  for (const a of clerks)
    for (const p of a.schedule) if (!seen.get(a).has(p.name)) flag('unseenShift', 0, a, { missing: p.name })
  if (!orders.size || !entries || !exits) flag('noTrade', 0)
  if (initial + entries - exits !== countInside())
    flag('lostCustomer', 0, null, { initial, entries, exits, final: countInside() })
  console.log(
    JSON.stringify({
      seed,
      staff: clerks.length,
      points,
      checkpoints: checks.size,
      entries,
      exits,
      firstInside,
      lastInside,
      orders: orders.size,
      maxStep: +maxStep.toFixed(3),
      issues: Object.fromEntries(issues),
    }),
  )
  return issues.size
}
for (let i = 0; i < trials; i++) {
  if (simulate(seed)) process.exitCode = 1
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
}
