// node photo-test.cjs [trials] [60|1440] [seed]
// The same seed convention and simulated clock as flow-test.cjs. Only the
// vehicle meshes are omitted. The real booking, crowd and route logic runs.
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const T = require('three')
const boxes = require('./boxes.json')
const moduleData = { exports: {} }
const source = buildSync({
  stdin: {
    contents: "export {makeLife} from './life.js'; export {fleetFlow} from './transport.js'",
    resolveDir: __dirname,
  },
  platform: 'node',
  format: 'cjs',
  external: ['three'],
  bundle: true,
  write: false,
}).outputFiles[0].text
new Function('module', 'require', source)(moduleData, require)
const { makeLife, fleetFlow } = moduleData.exports
const n = Number(process.argv[2] || 4),
  rate = Number(process.argv[3] || 60)
let seed = Number(process.argv[4] || 341) >>> 0
assert(Number.isInteger(n) && n > 0 && [60, 1440].includes(rate), 'Use positive trial count and 60 or 1440')
const inSession = (a) => a.pose === 'photo' || a.pose === 'pose'
const inReview = (a) => a.pose === 'review' || a.hand === 'preview'
const walking = (a) => a.pose === 'walk' && a.slot?.pair && a.slot.travel
const opens = (h) => h >= 6 && h < 19.5
const places = new Map(),
  marks = new Set()
const stats = { sessions: 0, reviews: 0, walks: 0, maxSeconds: 0, nightSamples: 0, fireCamSeen: false }

function simulation(seed) {
  const life = makeLife(seed)
  const fleet = fleetFlow(new T.Group(), () => ({ root: new T.Group(), animate() {} }))
  life.init(boxes, { ...fleet, step: fleet.tick })
  return life
}

function trial(seed) {
  const life = simulation(seed)
  const step = 0.3,
    opening = 12.76
  const guests = life.actors.filter((a) => a.kind === 'guest')
  const seen = new Map(),
    groups = new Set()
  const prior = stats.sessions
  let hour
  function check(ok, reason, actors = []) {
    if (!ok) {
      const who = actors.map((a) => [a.id, a.generation, a.state, a.pose, a.hand, a.slot?.kind, a.slot?.place])
      throw Error(JSON.stringify({ reason, seed, hour, time: life.time, who }))
    }
  }
  // A seek replaces the itinerary. Check those transitions separately from a
  // continuous visit, so an interrupted session isn't reported as a failure.
  const seekTest = simulation(seed)
  for (const [seek, h] of [opening, 19.5, 23, 0, 5.999, 6, opening, 23.95].entries()) {
    hour = h
    seekTest.update({ hour, seek, speed: 0 }, 0.05)
    const active = seekTest.actors.filter((a) => a.visible && (inSession(a) || inReview(a)))
    if (!opens(hour)) check(!active.length, 'night seek', active)
    if (hour === opening)
      check(
        active.length === 2 && active.some((a) => a.pose === 'photo') && active.some((a) => a.pose === 'pose'),
        'opening pair',
        active,
      )
  }
  // Advance through midnight, dawn, another full daytime and the second
  // closing. Ending after hours avoids counting unfinished sessions.
  const frames = Math.ceil(((24 + 23 - opening) * 60) / step)
  for (let k = 0; k <= frames; k++) {
    hour = ((opening * 3600 + ((k * step) / (rate / 60)) * rate) % 86400) / 3600
    life.update({ hour, seek: 0, speed: rate / 60 }, k ? step : 0)
    const active = guests.filter((a) => a.visible && inSession(a) && !a.waitingForFriend)
    if (k === 0) check(active.length === 2, 'no opening session', active)
    if (!opens(hour)) {
      stats.nightSamples++
      const afterHours = life.actors.filter((a) => a.visible && (inSession(a) || inReview(a)))
      check(!afterHours.length, 'portrait after hours', afterHours)
      if (life.show && !stats.fireCamSeen)
        stats.fireCamSeen = life.actors.some((a) => a.visible && a.hand === 'fireCam')
    }
    // A rig can be reassigned after departure. The key is this visit, not the
    // rig's numeric id alone. Waiting for a cancelled appointment isn't a shot.
    for (const [a, generation] of seen) {
      if (a.generation !== generation) {
        seen.delete(a)
        continue
      }
      if (a.visible)
        check(a.pose !== 'ball' && a.hand !== 'ball' && a.slot?.kind !== 'ball', 'football after a portrait', [a])
    }
    const subjects = active.filter((a) => a.pose === 'pose')
    check(subjects.length * 2 === active.length, 'unpaired photographer or subject', active)
    for (const subject of subjects) {
      const camera = active.find((a) => a.pose === 'photo' && a.slot?.place === subject.slot?.place)
      check(camera, 'missing photographer', [subject])
      const pair = [subject, camera]
      if ([...groups].some((g) => g.shooting && g.pair[0] === subject && g.pair[1] === camera)) continue
      for (const a of pair) {
        check(!seen.has(a), 'visitor took part twice', pair)
        check(a.slot?.kind === a.pose && a.slot.place && Number.isFinite(a.slot.x + a.slot.z), 'missing location', pair)
        seen.set(a, a.generation)
      }
      const { place, x, z } = subject.slot
      check(Math.hypot(x - camera.slot.x, z - camera.slot.z) > 0.5, 'camera and subject overlap', pair)
      places.set(place, (places.get(place) || 0) + 1)
      marks.add([x, z].join(','))
      groups.add({ pair, start: Math.min(subject.start, camera.start), shooting: true, reviewed: false })
      stats.sessions++
    }
    for (const group of groups) {
      const { pair, start } = group
      if (process.env.TRACE) {
        const phase = JSON.stringify(
          pair.map((a) => [a.id, a.state, a.pose, a.hand, a.slot?.kind, a.slot?.place, !!a.slot?.pair]),
        )
        if (phase !== group.phase) console.log(hour.toFixed(3), phase)
        group.phase = phase
      }
      check(
        pair.every((a) => a.visible && seen.has(a)),
        'pair disappeared before walk',
        pair,
      )
      if (group.shooting) {
        const seconds = life.time - start
        check(seconds <= 30 + 1e-6, 'session over 30 seconds including wait', pair)
        if (pair.every(inSession)) continue
        stats.maxSeconds = Math.max(stats.maxSeconds, seconds)
        group.shooting = false
      }
      if (!group.reviewed && pair.every((a) => a.pose === 'review')) {
        check(pair[1].hand === 'preview', 'review without camera preview', pair)
        group.reviewed = true
        stats.reviews++
      }
      if (pair.every(walking)) {
        check(group.reviewed, 'walk skipped joint review', pair)
        // A shared walk assignment alone is not enough. Verify that both
        // people actually start moving along their matching routes.
        group.from ??= pair.map((a) => [a.x, a.z])
        if (!pair.every((a, i) => Math.hypot(a.x - group.from[i][0], a.z - group.from[i][1]) > 0.35)) continue
        stats.walks++
        groups.delete(group)
      } else {
        check(!pair.some((a) => a.state === 'leave' || a.state === 'pickup'), 'left before joint walk', pair)
      }
    }
  }
  check(
    !groups.size,
    'unfinished session',
    [...groups].flatMap((g) => g.pair),
  )
  check(stats.sessions > prior + 1, 'no more sessions after opening')
  console.log({ seed, sessions: stats.sessions - prior })
}
for (let i = 0; i < n; i++) {
  if (n > 1) seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  trial(seed)
}
assert(places.size >= 2 && marks.size >= 2, 'Only one location in use')
assert.equal(stats.sessions, stats.reviews)
assert.equal(stats.sessions, stats.walks)
console.log({ ...stats, maxSeconds: +stats.maxSeconds.toFixed(2), places: Object.fromEntries(places) })
