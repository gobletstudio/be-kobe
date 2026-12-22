import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from 'three'
import { makeLife } from './life.js'
import { fleetFlow } from './transport.js'
import { lawnGame, reasonToLeave } from './lawn-game.js'
import { legal } from './holdem.js'

// Advance the same public clock as the scene, with a repeatable deck and AI.
function picnic(places, seed = 1, personalities = [], until = 3600, host) {
  const actors = places.map((place, id) => ({
    id,
    displayName: ['田中 真由', '岡本 晋', '松井 明', '仲村 蓮'][id],
    slot: { mat: 0, place },
    personality: personalities[id] || 'friendly',
    pose: 'cards',
    generation: 1,
    events: 3,
  }))
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const t = lawnGame(actors, 0, until, random, 14, host)
  let time = 0
  const tick = (hour = 14) => t.tick((time += 5), hour)
  function reach(phase, action, hour = 14) {
    for (let i = 0; t.phase !== phase && i < 120; i++) {
      if (t.phase === 'hand' && t.hero === t.hand.turn) {
        assert(t.play(action || (legal(t.hand).call ? 'call' : 'check')))
      } else tick(hour)
    }
    assert.equal(t.phase, phase)
  }
  return { t, actors, tick, reach }
}

{
  const { t } = picnic([3, 1, 0, 2])
  assert.equal(t.seat, -1)
  assert(!t.join() && !t.joined && !t.again())
  assert.equal(t.phase, 'ambient')
}
{
  const { t, actors, reach } = picnic([0, 2, 3])
  const original = t.hand
  assert.equal(t.seat, 1)
  assert(t.join())
  assert.equal(t.message.action, 'join')
  assert.equal(t.human.place, 1)
  assert.equal(t.seat, -1)
  assert(!t.join() && !t.play('fold'))
  assert.equal(t.hand, original)
  assert.equal(t.hero, -1)
  t.leave() // Cancel before the existing hand is finished.
  assert.equal(t.hand, original)
  assert(!t.joined && t.seat === 1)
  assert(t.join())
  reach('hand')
  assert(original.done && t.hero >= 0 && t.hand.players.length === 4)
  assert.equal(t.hand.players[t.hero].place, 1)
  assert.equal(t.hand.players[t.hero].stack + t.hand.players[t.hero].total, 1000)
  assert(actors.every((a) => a.holdemBoard === t.hand.board && !a.holdemFolded))
  const inProgress = t.hand
  assert.notEqual(t.hero, inProgress.turn)
  assert(!t.play('fold'))
  t.leave() // Leave while a bot is deciding. The hand must still be settled once.
  assert(inProgress.done && inProgress.players.find((p) => p.human).folded)
  assert.equal(
    inProgress.players.reduce((sum, p) => sum + p.stack, 0),
    4000,
  )
  assert(!t.joined && !t.finished && t.phase === 'break')
  assert(t.players.every(({ a }) => a.cardBreak && !a.holdemBoard.length))
  reach('ambient')
  assert.notEqual(t.hand, inProgress)
  assert.equal(t.hero, -1)
  assert(t.players.every((p) => p.rounds === 2))
}
{
  // Three players including the human. The picnic was due to end before
  // the hand finished, but quitting still leaves two friends on the mat.
  const { t, actors, reach, tick } = picnic([1, 3], 1, [], 1)
  assert(t.join())
  reach('result')
  const hand = t.hand
  const saved = t.players.map((p) => p.stack)
  t.leave()
  t.leave()
  tick()
  assert(!t.finished && !t.joined && t.phase === 'break' && t.seat === 0)
  assert.equal(t.players.length, 2)
  assert(t.players.every(({ a, name }, i) => a === actors[i] && a.end === Infinity && name === a.displayName))
  assert(t.join() && t.phase === 'hand' && t.hand !== hand)
  for (const [i, a] of actors.entries()) {
    const p = t.hand.players.find((p) => p.a === a)
    assert(!a.cardBreak && p.name === a.displayName)
    assert.equal(p.stack + p.total, saved[i])
  }
  t.leave()
  reach('ambient')
  assert(!t.hand.players.some((p) => p.human))
}
{
  const { t, reach, tick } = picnic([1, 3], 1, ['hurried', 'friendly'], 1)
  assert(t.join())
  reach('result')
  tick(18.75)
  t.leave()
  assert(t.players.length === 1 && !t.finished && t.seat >= 0)
  for (let i = 0; i < 15; i++) tick(18.75)
  assert(t.finished && !t.players.length && !t.join())
}
{
  // Reserving a seat never inserts a walker into a running hand. A player
  // can come back during the walk without displacing the new arrival.
  const guest = { displayName: '宮田 美香', generation: 1, state: 'move', personality: 'friendly' }
  const host = {
    invite(mat, [place]) {
      guest.slot = { mat, place }
      return guest
    },
    cancel() {
      assert.fail('An arriving friend was turned away')
    },
  }
  const { t, reach, tick } = picnic([1, 3], 1, [], 1, host)
  assert(t.join())
  reach('result')
  t.leave()
  tick()
  assert(t.incoming === guest && guest.slot.place === 2)
  assert(t.join() && t.human.place === 0)
  Object.assign(guest, { state: 'event', pose: 'cards', seat: 1 })
  tick()
  assert(!t.incoming && t.players.some((p) => p.a === guest))
  assert(!t.hand.players.some((p) => p.a === guest))
  reach('result')
  assert(t.again() && t.hand.players.some((p) => p.a === guest && p.name === guest.displayName))
  assert.equal(new Set(t.hand.players.map((p) => p.place)).size, 4)
}
for (const reason of ['curfew', 'timeout', 'reassigned']) {
  let cancelled = 0
  let invited = false
  const host = {
    invite(mat, [place]) {
      if (invited) return
      invited = true
      return { slot: { mat, place }, state: 'move', generation: 1, personality: 'friendly' }
    },
    cancel() {
      cancelled++
    },
  }
  const { t, reach, tick } = picnic([1, 2], 1, [], 1, host)
  assert(t.join())
  reach('result')
  t.leave()
  tick()
  assert(t.incoming)
  if (reason === 'curfew') {
    tick(19.5)
    assert(t.finished && !t.players.length)
  } else {
    if (reason === 'reassigned') t.incoming.generation++
    reach('ambient')
    assert.equal(t.hand.players.length, 2)
  }
  assert(!t.incoming)
  assert.equal(cancelled, reason === 'reassigned' ? 0 : 1)
}
{
  const { t, reach } = picnic([0, 2])
  assert(t.join())
  reach('hand')
  let previous
  for (const dealer of [1, 2, 0, 1]) {
    if (previous) assert(t.canContinue && t.again())
    const h = t.hand
    assert.equal(h.players[h.button].place, dealer)
    for (const p of h.players) {
      if (previous) assert.equal(p.stack + p.total, previous.get(p.place))
    }
    reach('result')
    assert.equal(t.human.stack, h.players[t.hero].stack)
    assert.equal(
      h.players.reduce((sum, p) => sum + p.stack, 0),
      3000,
    )
    previous = new Map(h.players.map((p) => [p.place, p.stack]))
    assert(t.players.every((p) => p.stack === previous.get(p.place)))
  }
  assert.equal(t.round, 4)
}
{
  const { t, actors, tick, reach } = picnic([0, 2], 1, ['hurried', 'friendly'])
  assert(t.join())
  reach('hand')
  reach('result')
  tick(18.75)
  assert(t.canContinue && t.players.length === 1)
  assert.equal(t.players[0].a, actors[1])
  assert(t.reports.some((r) => r.place === 0 && r.reason === 'late' && r.text))
  for (const r of t.reports) {
    assert(r.a === actors[0] && r.generation === r.a.generation && Number.isFinite(r.time))
    assert.equal(r.name, r.a.displayName)
  }
  assert(t.again() && t.hand.players.length === 2)
  reach('result', undefined, 19.5)
  tick(19.5)
  assert(!t.canContinue && !t.again())
  assert.equal(t.players.length, 0)
  assert(actors.every((a) => a.events === 0 && Number.isFinite(a.end)))
  t.leave()
  assert(t.finished && !t.join())
}
{
  const p = { personality: 'friendly', rounds: 3, losses: 3, stack: 869 }
  assert.equal(reasonToLeave(p, 14), 'loss')
  assert.equal(reasonToLeave({ ...p, stack: 870 }, 14), '')
  assert.equal(reasonToLeave({ ...p, stack: 1000, rounds: 9 }, 14), 'tired')
  const { t, reach } = picnic([0, 2, 3])
  assert(t.join())
  reach('result', 'allin')
  const loser = t.hand.players.find((s) => s.a && s.stack <= 310)
  assert(loser && loser.a.holdemFolded && loser.a.events === 0 && Number.isFinite(loser.a.end))
  assert(t.reports.some((r) => r.reason === 'loss' && r.place === loser.place && r.text))
  assert(t.again() && t.hand.players.every((s) => s.a !== loser.a))
}
{
  const { t, reach } = picnic([0, 2, 3], 3)
  assert(t.join())
  reach('result', 'allin')
  assert.equal(t.human.stack, 0)
  assert(!t.canContinue && !t.again())
}
{
  const { t, tick, reach } = picnic([1, 2, 3])
  assert(t.join())
  reach('hand')
  for (let i = 0; i < 140 && t.phase === 'hand'; i++) tick(19.6)
  assert(t.phase === 'result' && !t.again() && t.players.length === 0)
  assert(t.reports.every((r) => r.reason === 'late'))
}
{
  // Use the actual park, paths and visitor scheduler. Seed 341 loses one
  // opponent to the stop-loss rule when we go all-in on the first hand.
  const life = makeLife(341)
  const flow = fleetFlow(new Group(), () => ({ root: new Group(), animate() {} }))
  life.init(JSON.parse(readFileSync(new URL('./boxes.json', import.meta.url))), { ...flow, step: flow.tick })
  const tick = (dt = 0.5) => life.update({ hour: 14, seek: 1, speed: 1 }, dt)
  tick(0)
  const t = life.table
  assert(t.join())
  for (let i = 0; i < 80 && t.phase !== 'result'; i++) {
    if (t.phase === 'hand' && t.hand.turn === t.hero) assert(t.play('allin'))
    tick()
  }
  assert(t.phase === 'result' && t.players.length === 2)
  const retired = t.reports.find((r) => r.reason === 'loss')
  assert(retired && retired.a.donePlaying)
  const friends = t.players.map((p) => p.a)
  const mat = friends[0].slot.mat
  tick(85)
  t.leave()
  let walker
  const gestures = new Set()
  for (let i = 0; i < 130 && t.phase === 'break'; i++) {
    tick()
    assert(life.table === t && t.seat === 0)
    for (const a of friends) {
      assert(a.visible && a.pose === 'cards' && a.slot.mat === mat && a.seat === 1)
      gestures.add(a.hand)
    }
    if (t.incoming?.state === 'move') {
      walker = t.incoming
      assert(!t.players.some((p) => p.a === walker))
      assert(walker !== retired.a || walker.generation !== retired.generation)
    }
  }
  assert(gestures.has('water') && gestures.has('phone'))
  assert(walker && walker.seat === 1 && walker.slot.mat === mat)
  assert(t.phase === 'ambient' && t.players.length === 3 && t.hand.players.length === 3)
  assert(t.message.action === 'arrive' && t.message.a === walker && t.message.name === walker.displayName)
  assert(t.players.every((p) => p.a.hand === 'cards' && p.name && p.name === p.a.displayName))
  assert(t.join())
}
console.log('Lawn Hold’em names, departures, breaks, arrivals, rotation and stacks passed')
