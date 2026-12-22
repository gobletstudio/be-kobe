import assert from 'node:assert/strict'
import { act, bestHand, bot, dealHoldem, legal } from './holdem.js'

const table = (stacks, button = 0) =>
  dealHoldem(
    stacks.map((stack, seat) => ({ stack, seat })),
    button,
  )
const cards = (text) => text.split(' ').map((s) => '23456789TJQKA'.indexOf(s[0]) + 'shcd'.indexOf(s[1]) * 13)
const hand = (text) => bestHand(cards(text))
const play = (g, action, to) => assert(act(g, action, to), [action, to, g.turn, g.street].join('/'))
const sum = (items) => items.reduce((s, v) => s + v, 0)

const ranks = [
  ['高牌', 'As Jd 9d 8h 3d 6s 4h'],
  ['一对', 'As Ad 5h 9s 3s Ts 4h'],
  ['两对', '7d 7s Jc 5c 5h Ks Kd'],
  ['三条', '5h 5s 5c 7s 6d 4h Ac'],
  ['顺子', 'Ah 2d 3c 4h 5h 3h 8c'],
  ['同花', '2s 5s Ks 6s As 6c 7s'],
  ['葫芦', 'Ac Ad Ah Kc Kd Kh 5s'],
  ['四条', '5h 5d 5c 5s 8d 8c 8h'],
  ['同花顺', '5h 4h 3h 2h Ah Ks Ad'],
  ['皇家同花顺', 'As Ks Qs Js Ts 7s 5d'],
]
for (let i = 0; i < ranks.length; i++) {
  const [name, text] = ranks[i]
  assert.equal(hand(text).name, name)
  if (i > 0) assert(hand(text).score > hand(ranks[i - 1][1]).score)
}
assert(hand('6d 5d 4s 3h 2c').score > hand(ranks[4][1]).score)
assert(hand(ranks[6][1]).score > hand('Ac Ad Kc Kd Kh').score)
assert(hand(ranks[2][1]).score === hand('Ks Kh 7d 7c Jh').score)
assert(hand(ranks[7][1]).score === hand('5h 5d 5c 5s 8s').score)
assert(hand(ranks[5][1]).score === hand('As Ks 7s 6s 5s').score)
assert(hand('Js Jc Ac Td 9s').score > hand('Jd Jh As Tc 8c').score)
assert.throws(() => hand('Ac 5c 4d Ac 2d'))

{
  const entrants = [
    { name: 'a', stack: 1000 },
    { name: 'b', stack: 1000 },
  ]
  const g = dealHoldem(entrants, 1)
  assert.deepEqual([g.sb, g.bb, g.turn, g.pot], [1, 0, 1, 30])
  assert.deepEqual(
    g.players.map((p) => p.name),
    ['a', 'b'],
  )
  assert.equal(entrants[1].stack, 1000)
  assert.equal(entrants[0].cards, undefined)
  assert.deepEqual(legal(g), { call: 10, min: 40, max: 1000, canRaise: true })
  const before = JSON.stringify(g)
  assert(!act(g, 'check') && !act(g, 'raise', 35) && !act(g, 'raise', 1001) && !act(g, 'raise', 55.5))
  assert.equal(JSON.stringify(g), before)
  play(g, 'call')
  assert.equal(g.turn, g.bb)
  assert.equal(legal(g).call, 0)
  play(g, 'check')
  for (const n of [3, 4, 5]) {
    assert.equal(g.board.length, n)
    assert.equal(g.turn, 0)
    play(g, 'check')
    play(g, 'check')
  }
  assert(g.done && g.showdown && g.hands.every(Boolean))
  assert(!act(g, 'check') && !bot(g))
  assert.equal(sum(g.payouts), 40)
  const next = dealHoldem(g.players, g.button + 1)
  assert.equal(next.button, 0)
  assert.equal(next.pot, 30)
  assert.equal(sum(next.players.map((p) => p.total)), 30)
}
{
  const g = table([1000, 1000, 1000, 1000])
  assert.equal(g.turn, 3)
  play(g, 'raise', 90)
  assert.equal(legal(g).min, 160)
  for (let i = 0; i < 3; i++) play(g, 'fold')
  assert(g.done && !g.showdown && !g.board.length)
  assert.deepEqual(
    g.players.map((p) => p.stack),
    [1000, 990, 980, 1030],
  )
  assert.equal(g.refunds[3], 70)
}
{
  const g = table([30, 1000, 1000, 1000])
  play(g, 'call')
  assert.deepEqual(legal(g), { call: 20, min: 30, max: 30, canRaise: true })
  play(g, 'allin')
  assert.equal(g.log.at(-1).action, 'allin')
  assert.equal(legal(g).min, 50)
  play(g, 'call')
  play(g, 'call')
  assert(!legal(g).canRaise && !act(g, 'raise', 70))
  play(g, 'call')
  assert.equal(g.street, 1)
  assert.equal(legal(g).min, 20)
}
{
  const g = table([30, 40, 1000, 1000])
  play(g, 'call')
  play(g, 'allin')
  play(g, 'allin')
  play(g, 'call')
  assert(legal(g).canRaise && legal(g).min === 60)
}
{
  const g = table([10, 8])
  assert(g.done && g.showdown && g.pot === 16 && g.refunds[0] === 2)
  const h = table([100, 80, 7])
  assert.equal(legal(h).call, 20)
  play(h, 'fold')
  assert(h.done && h.pot === 14)
}
{
  const g = table([300, 500, 700, 1000])
  ;['Ac Ad', 'Ks Kc', 'Qd Qh', 'Ts Th'].forEach((text, i) => (g.players[i].cards = cards(text)))
  g.deck = cards('3s 2s 5d 8c 4h 9h 6c Jc').reverse()
  for (let i = 0; i < 4; i++) play(g, 'allin')
  assert(g.showdown && g.board.length === 5)
  assert.deepEqual(
    g.pots.map((p) => p.amount),
    [1200, 600, 400],
  )
  assert.deepEqual(g.payouts, [1200, 600, 400, 0])
  assert.deepEqual(
    g.players.map((p) => p.stack),
    [1200, 600, 400, 300],
  )
}
{
  const g = table([125, 125, 125])
  ;['2c 3c', '2h 3h', '2d 3d'].forEach((text, i) => (g.players[i].cards = cards(text)))
  g.deck = cards('4h Ts Js Qs 5c Ks 7d As').reverse()
  play(g, 'raise', 41)
  play(g, 'call')
  play(g, 'call')
  play(g, 'raise', 20)
  play(g, 'fold')
  play(g, 'call')
  while (!g.done) play(g, 'check')
  assert.deepEqual(g.hands, ['皇家同花顺', '皇家同花顺', ''])
  assert.deepEqual(g.payouts, [81, 82, 0])
}
{
  // A bot cannot access the deck or opposing hole cards when deciding.
  const g = table([1000, 1000, 1000, 1000])
  const forbidden = () => {
    throw new Error('hidden card access')
  }
  for (const p of g.players.slice(0, 3)) Object.defineProperty(p, 'cards', { get: forbidden })
  Object.defineProperty(g, 'deck', { get: forbidden })
  assert(bot(g))
}

let seed = 441
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
const styles = ['friendly', 'quiet', 'curious', 'active', 'foodie', 'artistic', 'hurried', 'thoughtful']
const runs = 2000
for (let k = 0; k < runs; k++) {
  const players = Array.from({ length: 2 + (k % 3) }, (_, i) => ({
    stack: 1 + Math.floor(random() * 1000),
    personality: styles[(i + k) % 8],
  }))
  const total = sum(players.map((p) => p.stack))
  const g = dealHoldem(players, k, random)
  let moves = 0
  while (!g.done) {
    assert(++moves < 300)
    const p = g.players[g.turn]
    assert(!p.folded && p.stack > 0)
    assert.equal(g.board.length, [0, 3, 4, 5][g.street])
    assert.equal(g.pot + sum(g.players.map((p) => p.stack)), total)
    assert.equal(g.pot, sum(g.players.map((p) => p.total)))
    const { call, min, max, canRaise } = legal(g)
    assert(call >= 0 && call <= p.stack)
    if (k < 180) assert(bot(g, random))
    else if (canRaise && random() < 0.4) play(g, 'raise', random() < 0.55 ? max : min)
    else play(g, random() < 0.14 ? 'fold' : call ? 'call' : 'check')
  }
  const seen = [...g.board, ...g.players.flatMap((p) => p.cards)]
  assert.equal(new Set(seen).size, seen.length)
  assert.equal(sum(g.payouts), g.pot)
  assert.equal(sum(g.players.map((p) => p.stack)), total)
  assert.equal(g.pot + sum(g.refunds), sum(g.log.map((a) => a.amount)))
  for (const [i, p] of g.players.entries()) {
    assert(p.stack >= 0 && Number.isInteger(p.stack))
    if (p.folded) assert.equal(g.payouts[i], 0)
  }
}
console.log(
  'Holdem OK: all hand categories, betting order, reopening, side pots, splits, private cards and',
  runs,
  'simulated hands.',
)
