// Run from any working directory. Example: node flow-test.cjs 12 60 12345
// For a single trial, the last argument is the exact scene seed.
// Simulate 48 hours without seeking. Only replace the drawing of vehicles.
const fs = require('node:fs')
const path = require('node:path')
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads')

function simulate({ seed, source, boxes, rate }) {
  const mod = { exports: {} }
  new Function('module', 'require', source)(mod, require)
  const { makeLife, fleetFlow, T } = mod.exports
  const life = makeLife(seed)
  const visible = new T.Group()
  const flow = fleetFlow(visible, (model) => ({
    root: Object.assign(new T.Group(), { model }),
    animate() {},
  }))
  const waits = {},
    modes = { walk: 0, car: 0, bus: 0, taxi: 0, bike: 0 }
  const departures = { car: 0, bus: 0, taxi: 0, bike: 0 },
    clearances = []
  life.init(boxes, {
    ...flow,
    step: flow.tick,
    trip(mode, index, inbound, id, height) {
      const wait = flow.trip(mode, index, inbound, id, height)
      if (!Number.isFinite(wait) || wait < 0) throw new Error('Invalid transport wait')
      const label = (inbound ? 'arrive ' : 'depart ') + mode
      ;(waits[label] ??= []).push(wait)
      if (!inbound) departures[mode]++
      return wait
    },
  })
  const incidents = new Map(),
    counts = {}
  const generations = new Map(),
    prior = new Map()
  const sessions = Array.from({ length: 2 }, () => ({
    settledAt: null,
    showStart: null,
    showEnd: null,
    gaps: 0,
    samples: 0,
    watchingMin: Infinity,
  }))
  const data = {
    seed,
    modes,
    departures,
    waits,
    sessions,
    counts,
    clearances,
    duplicateSlots: 0,
    dayOutOfRange: 0,
    longestWalk: 0,
    leftoverAtDawn: 0,
    maxStationary: 0,
    maxTrafficWait: 0,
    minGap: Infinity,
    overnightMax: 0,
    maxCurbQueue: 0,
    crowdAtCurbFrames: 0,
  }
  const clockStart = 12.76
  const step = 0.3,
    frame = step / Math.max(1, rate / 60)
  const visitors = life.actors.filter((a) => a.kind !== 'staff')
  function sample(name, value) {
    const entry = (counts[name] ??= { min: Infinity, max: 0 })
    entry.min = Math.min(entry.min, value)
    entry.max = Math.max(entry.max, value)
  }
  function flag(key, hour, a) {
    if (!incidents.has(key))
      incidents.set(key, {
        hour: +hour.toFixed(3),
        id: a?.id,
        state: a?.state,
        pose: a?.pose,
        x: a?.x,
        z: a?.z,
        mode: a?.arrival,
        target: a?.slot?.kind,
        since: a?.walkStart == null ? null : +(life.time - a.walkStart).toFixed(1),
      })
  }
  const slots = new Set(),
    queue = new Map()
  for (let k = 0; k < (2 * 1440) / step; k++) {
    const hour = ((clockStart * 3600 + (k + 1) * frame * rate) % 86400) / 3600
    const state = { hour, seek: 0, speed: rate / 60 }
    life.update(state, step)
    let total = 0,
      guest = 0,
      kimono = 0,
      settled = 0
    slots.clear()
    queue.clear()
    for (const a of visitors) {
      if (a.cabin && (a.visible || a.bike || a.state !== (a.cabin.arrival ? 'ride' : 'off')))
        flag('duplicateTraveller', hour, a)
      if (a.generation !== generations.get(a)) {
        if (k || a.state === 'ride') modes[a.arrival]++
        generations.set(a, a.generation)
      }
      if (!a.visible) continue
      if (process.env.TRACE && a.kind === 'festival' && hour < 5 && k % 100 === 0)
        console.log(
          'late',
          seed,
          hour.toFixed(2),
          a.id,
          a.state,
          a.x.toFixed(1),
          a.z.toFixed(1),
          a.gate,
          a.route?.length,
          a.route?.[0],
        )
      if (a.state === 'pickup') {
        const key = a.x.toFixed(2) + ',' + a.z.toFixed(2)
        const count = (queue.get(key) || 0) + 1
        queue.set(key, count)
        if (count > data.maxCurbQueue) data.maxCurbQueue = count
      }
      if (!Number.isFinite(a.x + a.z + a.yaw)) throw new Error('Invalid actor position, seed ' + seed + ', id ' + a.id)
      total++
      if (a.kind === 'festival') {
        kimono++
        if (a.state === 'event' && !a.outing) settled++
      } else guest++
      if (a.state === 'event') {
        if (a.slot?.pair && (a.pose === 'pose' || a.pose === 'photo') && life.time - a.start > 29)
          flag('longPhoto', hour, a)
        if (a.order && a.order.stage === 'received' && (a.goods !== a.order.item || a.hand !== 'carry'))
          flag('missingPurchase', hour, a)
        if (slots.has(a.slot)) {
          data.duplicateSlots++
          flag('duplicateSlot', hour, a)
        }
        slots.add(a.slot)
      }
      if (a.state === 'move' || a.state === 'leave') {
        data.longestWalk = Math.max(data.longestWalk, life.time - a.walkStart)
        const last = prior.get(a)
        if (
          !last ||
          last.start !== a.walkStart ||
          last.traffic !== a.waitTraffic ||
          Math.hypot(a.x - last.x, a.z - last.z) > 0.09
        )
          prior.set(a, { start: a.walkStart, traffic: a.waitTraffic, x: a.x, z: a.z, t: life.time })
        else if (a.waitTraffic) {
          data.maxTrafficWait = Math.max(data.maxTrafficWait, life.time - last.t)
          if (life.time - last.t > 25) flag('longCrossingWait', hour, a)
        } else {
          data.maxStationary = Math.max(data.maxStationary, life.time - last.t)
          if (life.time - last.t > 8) {
            flag('stalledWalker', hour, a)
            if (process.env.TRACE && !a.traced) {
              a.traced = true
              console.log(
                'blocked',
                a.id,
                a.state,
                a.x,
                a.z,
                a.stall,
                a.route.slice(0, 3),
                visitors
                  .filter((b) => a !== b && b.visible && Math.hypot(a.x - b.x, a.z - b.z) < 1.42)
                  .map((b) => [b.id, b.state, b.x, b.z, b.pose]),
              )
            }
          }
        }
      }
    }
    if ([...queue.values()].some((n) => n > 1)) data.crowdAtCurbFrames++
    const motors = visible.children.filter((u) => u.model.type !== 'bike').sort((a, b) => a.position.z - b.position.z)
    for (let i = 1; i < motors.length; i++) {
      const rear = motors[i - 1],
        front = motors[i]
      const half = (m) => (m.model.type === 'bus' ? m.model.sz * 5.21 : m.model.len)
      const gap = front.position.z - rear.position.z - half(front) - half(rear)
      data.minGap = Math.min(gap, data.minGap)
      if (gap < 0) flag('motorOverlap', hour)
    }
    sample('all', total)
    sample('guest', guest)
    sample('festival', kimono)
    if (hour >= 7 && hour < 16.55) {
      sample('day', total)
      if (total < 30 || total > 40) {
        data.dayOutOfRange++
        flag(
          'dayRange',
          hour,
          visitors.find((a) => a.visible && a.kind === 'festival'),
        )
      }
    } else if (hour >= 16.55) sample('evening', total)
    if (hour >= 5 && hour < 6) data.leftoverAtDawn = Math.max(kimono, data.leftoverAtDawn)
    if (hour >= 23 || hour < 5) sample('late', life.snapshot().visitors)
    if (hour >= 16.55 && hour < 21.2) {
      const show = sessions[Math.floor(((k + 1) * step) / 1440)]
      if (settled === 140 && show.settledAt === null) show.settledAt = hour
      if (hour >= 20) {
        sample('fireworks', total)
        show.samples++
        const snapshot = life.snapshot()
        if (snapshot.kimono !== 112) flag('kimonoRatio', hour)
        const watching = snapshot.watching
        show.watchingMin = Math.min(show.watchingMin, watching)
        if (!life.show || settled !== watching || watching < 130 || kimono !== 140) {
          show.gaps++
          flag(
            'showGap',
            hour,
            visitors.find((a) => a.kind === 'festival' && a.state !== 'event'),
          )
        } else {
          show.showStart ??= hour
          show.showEnd = hour
        }
      }
    }
    if (hour < 5) data.overnightMax = Math.max(data.overnightMax, kimono)
    const cycle = Math.floor(((k + 1) * step) / 1440)
    if ((hour >= 21.2 || hour < 5) && kimono === 0 && clearances.length === cycle)
      clearances.push(hour < 5 ? hour + 24 : hour)
  }
  data.incidents = Object.fromEntries(incidents)
  return data
}
if (!isMainThread) parentPort.postMessage(simulate(workerData))
else
  main().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })

async function main() {
  const esbuild = require('esbuild')
  const n = Number(process.argv[2] || 10),
    rate = Number(process.argv[3] || 60)
  if (!Number.isInteger(n) || n < 1 || ![60, 1440].includes(rate))
    throw Error('Use positive trial count and 60 or 1440')
  let state = Number(process.argv[4] || Math.floor(Math.random() * 2 ** 32)) >>> 0
  const boxesFile = path.join(__dirname, 'boxes.json')
  const boxes = fs.existsSync(boxesFile)
    ? JSON.parse(fs.readFileSync(boxesFile, 'utf8'))
    : [
        [-7, 7, -0.94, 0.94],
        [39, 55, 19, 31],
      ]
  const source = esbuild.buildSync({
    stdin: {
      contents: `export {makeLife} from './life.js';export {fleetFlow} from './transport.js';import * as T from 'three';export {T}`,
      resolveDir: __dirname,
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    external: ['three'],
  }).outputFiles[0].text
  console.log({ n, rate, start: state, obstacles: boxes.length })
  const seeds =
    n === 1 ? [state] : Array.from({ length: n }, () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0))
  const trials = []
  async function worker() {
    while (seeds.length) {
      const seed = seeds.pop()
      const r = await new Promise((resolve, reject) => {
        const w = new Worker(__filename, { workerData: { seed, source, boxes, rate } })
        w.once('message', resolve)
        w.once('error', reject)
      })
      trials.push(r)
      if (n <= 12 || Object.keys(r.incidents).length || r.dayOutOfRange)
        console.log(
          JSON.stringify({
            seed,
            peak: r.counts.all.max,
            settled: r.sessions.map((s) => s.settledAt?.toFixed(3)),
            gaps: r.sessions.map((s) => s.gaps),
            out: r.dayOutOfRange,
            incidents: r.incidents,
          }),
        )
    }
  }
  await Promise.all(Array.from({ length: Math.min(n, 5) }, worker))
  const sum = (xs) => xs.reduce((a, b) => a + b, 0)
  const totals = (key) =>
    Object.fromEntries(Object.keys(trials[0][key]).map((name) => [name, sum(trials.map((t) => t[key][name]))]))
  const span = (xs) => [Math.min(...xs), Math.max(...xs)]
  const counts = Object.fromEntries(
    Object.keys(trials[0].counts).map((name) => [
      name,
      span(trials.flatMap((t) => [t.counts[name].min, t.counts[name].max])),
    ]),
  )
  const waits = {}
  for (const name of new Set(trials.flatMap((t) => Object.keys(t.waits)))) {
    const samples = trials.flatMap((t) => t.waits[name] || []).sort((a, b) => a - b)
    waits[name] = {
      n: samples.length,
      mean: +(sum(samples) / samples.length).toFixed(2),
      p95: +samples[Math.floor(samples.length * 0.95)].toFixed(2),
      max: +samples.at(-1).toFixed(2),
    }
  }
  const shows = trials.flatMap((t) => t.sessions)
  console.log(
    JSON.stringify(
      {
        counts,
        arrivalModes: totals('modes'),
        departureBookings: totals('departures'),
        waits,
        shows: shows.length,
        showSamples: sum(shows.map((s) => s.samples)),
        fullAttendanceObserved: shows.filter((s) => s.settledAt != null).length,
        earliestAndLatestFullAttendance: shows.some((s) => s.settledAt != null)
          ? span(shows.flatMap((s) => (s.settledAt == null ? [] : [s.settledAt])))
          : null,
        minWatching: Math.min(...shows.map((s) => s.watchingMin)),
        showGapFrames: sum(shows.map((s) => s.gaps)),
        lateClearance: span(trials.flatMap((t) => t.clearances)),
        leftAfterMidnight: Math.max(...trials.map((t) => t.overnightMax)),
        overlappingCurbFrames: sum(trials.map((t) => t.crowdAtCurbFrames)),
        maxWaitingAtSinglePoint: Math.max(...trials.map((t) => t.maxCurbQueue)),
        lowOrHighDayFrames: sum(trials.map((t) => t.dayOutOfRange)),
        duplicateSlotFrames: sum(trials.map((t) => t.duplicateSlots)),
        leftoverAtDawn: Math.max(...trials.map((t) => t.leftoverAtDawn)),
        longestWalk: Math.max(...trials.map((t) => t.longestWalk)),
        maxTrafficWait: Math.max(...trials.map((t) => t.maxTrafficWait)),
        maxStationary: Math.max(...trials.map((t) => t.maxStationary)),
        minMotorGap: Math.min(...trials.map((t) => t.minGap)),
      },
      null,
      2,
    ),
  )
  if (trials.some((t) => Object.keys(t.incidents).length || t.dayOutOfRange || t.leftoverAtDawn)) process.exitCode = 1
}
