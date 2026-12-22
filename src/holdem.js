// Cards are 0..51, with 2 through A in each of spades, hearts, clubs and diamonds.
const BIG = 20
const names = ['高牌', '一对', '两对', '三条', '顺子', '同花', '葫芦', '四条', '同花顺']
const stride = 15 ** 5
// Each rank occupies one base-15 digit. Unused positions are zero so kickers
// can break ties without ever changing the hand's category.
const value = (kind, a, b = 0, c = 0, d = 0, e = 0) => kind * stride + (((a * 15 + b) * 15 + c) * 15 + d) * 15 + e

function straight(mask) {
  if (mask & (1 << 14)) mask |= 2 // A may also precede a 2.
  const runs = mask & (mask << 1) & (mask << 2) & (mask << 3) & (mask << 4)
  return runs ? 31 - Math.clz32(runs) : 0
}

function rank(cards) {
  const counts = new Uint8Array(15)
  const suits = [0, 0, 0, 0],
    masks = [0, 0, 0, 0]
  let all = 0,
    flush = -1
  for (const id of cards) {
    const r = (id % 13) + 2,
      suit = Math.floor(id / 13)
    counts[r]++
    all |= 1 << r
    masks[suit] |= 1 << r
    if (++suits[suit] >= 5) flush = suit
  }
  if (flush >= 0) {
    const high = straight(masks[flush])
    if (high) return value(8, high)
    // At most two non-flush cards remain. Quads and full houses are impossible.
    const same = []
    for (let i = 14; i >= 2; --i) if (masks[flush] & (1 << i)) same.push(i)
    return value(5, ...same)
  }
  const singles = [],
    pairs = []
  let four = 0,
    trips = 0
  for (let i = 14; i >= 2; --i) {
    if (counts[i] === 4) four = i
    else if (counts[i] === 3 && !trips) trips = i
    else if (counts[i] >= 2) pairs.push(i)
    else if (counts[i]) singles.push(i)
  }
  if (four) return value(7, four, Math.max(trips, pairs[0] || 0, singles[0] || 0))
  if (trips && pairs.length) return value(6, trips, pairs[0])
  const high = straight(all)
  if (high) return value(4, high)
  if (trips) return value(3, trips, singles[0], singles[1])
  if (pairs.length >= 2) return value(2, pairs[0], pairs[1], Math.max(pairs[2] || 0, singles[0] || 0))
  if (pairs.length) return value(1, pairs[0], singles[0], singles[1], singles[2])
  return value(0, ...singles)
}

export function bestHand(cards) {
  if (
    cards.length < 5 ||
    cards.length > 7 ||
    new Set(cards).size !== cards.length ||
    cards.some((id) => !Number.isInteger(id) || id < 0 || id >= 52)
  )
    throw new RangeError('需要 5 至 7 张不重复的牌')
  const score = rank(cards)
  return { score, name: score === value(8, 14) ? '皇家同花顺' : names[Math.floor(score / stride)] }
}

function next(g, after, eligible) {
  for (let j = 1; j <= g.players.length; j++) {
    const i = (after + j) % g.players.length
    if (eligible(g.players[i])) return i
  }
  return -1
}

function pay(g, seat, move, amount) {
  const p = g.players[seat]
  p.bet += amount
  p.total += amount
  p.stack -= amount
  g.pot += amount
  const allIn = p.stack === 0
  const action = allIn && (move === 'raise' || move === 'call') ? 'allin' : move
  g.log.push({ seat, action, move, amount, to: p.bet, street: g.street, allIn })
}

export function dealHoldem(players, button = 0, random = Math.random) {
  if (players.length < 2 || players.length > 4 || !Number.isInteger(button))
    throw new RangeError('牌桌需要 2 至 4 个座位')
  const n = players.length
  const g = {
    players: players.map((p) => {
      const stack = p.stack ?? 1000
      if (!Number.isSafeInteger(stack) || stack < 0 || stack > Number.MAX_SAFE_INTEGER / 4)
        throw new RangeError('筹码无效')
      return { ...p, stack, bet: 0, total: 0, folded: stack === 0, cards: [], actedAt: null }
    }),
    deck: Array.from({ length: 52 }, (_, i) => i),
    board: [],
    log: [],
    street: 0,
    turn: -1,
    pot: 0,
    high: BIG,
    raiseBy: BIG,
    showdown: false,
    done: false,
    hands: Array(n).fill(''),
    payouts: Array(n).fill(0),
    refunds: Array(n).fill(0),
    pots: [],
  }
  const playing = (p) => !p.folded
  const count = g.players.filter(playing).length
  if (count < 2) throw new RangeError('至少两人需要有筹码')
  g.button = next(g, (((button % n) + n) % n) - 1, playing)
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[g.deck[i], g.deck[j]] = [g.deck[j], g.deck[i]]
  }
  let s = g.button
  for (let i = 0; i < count * 2; i++) {
    s = next(g, s, playing)
    g.players[s].cards.push(g.deck.pop())
  }
  // Heads-up, the dealer posts the small blind and acts first preflop.
  g.sb = count === 2 ? g.button : next(g, g.button, playing)
  g.bb = next(g, g.sb, playing)
  pay(g, g.sb, 'sb', Math.min(BIG / 2, g.players[g.sb].stack))
  pay(g, g.bb, 'bb', Math.min(BIG, g.players[g.bb].stack))
  advance(g, g.bb)
  return g
}

function settle(g, showdown) {
  const ps = g.players
  g.turn = -1
  g.done = true
  g.showdown = showdown
  g.street = 4
  // Uncalled excess is a refund. It should never identify a runner-up as a winner.
  const sorted = ps.map((p) => p.total).sort((a, b) => b - a)
  if (sorted[0] > sorted[1]) {
    const s = ps.findIndex((p) => p.total === sorted[0])
    const refund = sorted[0] - sorted[1]
    ps[s].total -= refund
    ps[s].bet = Math.max(0, ps[s].bet - refund)
    ps[s].stack += refund
    g.pot -= refund
    g.refunds[s] = refund
  }
  const scores = ps.map((p, i) => {
    if (!showdown || p.folded) return 0
    const hand = bestHand([...g.board, ...p.cards])
    g.hands[i] = hand.name
    return hand.score
  })
  const ordered = ps.map((_, j) => (g.button + 1 + j) % ps.length)
  const levels = [...new Set(ps.map((p) => p.total))].filter(Boolean).sort((a, b) => a - b)
  let prev = 0
  for (const level of levels) {
    const contributors = ordered.filter((i) => ps[i].total >= level)
    const pot = (level - prev) * contributors.length
    const eligible = contributors.filter((i) => !ps[i].folded)
    const best = Math.max(...eligible.map((i) => scores[i]))
    const winners = eligible.filter((i) => scores[i] === best)
    // Award odd chips clockwise from the first tied player left of the button.
    winners.forEach((seat, j) => (g.payouts[seat] += Math.floor(pot / winners.length) + +(j < pot % winners.length)))
    g.pots.push({ amount: pot, winners })
    prev = level
  }
  ps.forEach((p, i) => (p.stack += g.payouts[i]))
}

function advance(g, last) {
  const live = g.players.filter((p) => !p.folded)
  if (live.length === 1) return settle(g, false)
  const able = live.filter((p) => p.stack > 0).length
  if (able <= 1) g.high = Math.max(...live.map((p) => p.bet))
  for (;;) {
    // A lone player with chips must still face an outstanding wager. They
    // never have to keep checking through the board against all-in hands.
    g.turn = next(g, last, (p) => !p.folded && p.stack > 0 && (p.bet < g.high || (able > 1 && p.actedAt == null)))
    if (g.turn >= 0) return
    if (g.street === 3) return settle(g, true)
    g.street++
    g.deck.pop() // Burn one before each community street.
    for (let i = 0; i < (g.street === 1 ? 3 : 1); i++) g.board.push(g.deck.pop())
    for (const p of g.players) {
      p.bet = 0
      p.actedAt = null
    }
    g.high = 0
    g.raiseBy = BIG
    last = g.button
  }
}

export function legal(g) {
  if (g.done) return { call: 0, min: 0, max: 0, canRaise: false }
  const p = g.players[g.turn]
  const call = Math.min(g.high - p.bet, p.stack)
  const max = p.bet + p.stack
  // Several short all-ins can together reopen action to a previous bettor.
  const reopened = p.actedAt == null || g.high - p.actedAt >= g.raiseBy
  const canRaise = max > g.high && reopened && g.players.some((q) => q !== p && !q.folded && q.bet + q.stack > g.high)
  return { call, min: Math.min(max, g.high + g.raiseBy), max, canRaise }
}

export function act(g, action, to) {
  if (g.done) return false
  const seat = g.turn,
    p = g.players[seat]
  const { call, min, max, canRaise } = legal(g)
  if (action === 'allin') {
    action = p.stack === call ? 'call' : 'raise'
    to = max
  }
  let amount = 0
  switch (action) {
    case 'fold':
      p.folded = true
      break
    case 'check':
      if (call) return false
      break
    case 'call':
      if (!call) return false
      amount = call
      break
    case 'raise':
      if (!canRaise || !Number.isSafeInteger(to) || to < min || to > max) return false
      amount = to - p.bet
      g.raiseBy = Math.max(g.raiseBy, to - g.high)
      g.high = to
      break
    default:
      return false
  }
  pay(g, seat, action, amount)
  p.actedAt = p.bet
  advance(g, seat)
  return true
}

// Estimate the chance of a share using only this seat's two cards, the
// public board, and the number of opponents. Never read hidden cards or deck.
function equity(hole, board, rivals, random) {
  const seen = new Set([...hole, ...board])
  const pool = []
  for (let i = 0; i < 52; i++) if (!seen.has(i)) pool.push(i)
  const need = 5 - board.length + rivals * 2
  let sum = 0
  const trials = 64
  for (let n = 0; n < trials; n++) {
    for (let i = 0; i < need; i++) {
      const k = i + Math.floor(random() * (pool.length - i))
      ;[pool[i], pool[k]] = [pool[k], pool[i]]
    }
    let i = 0
    const table = [...board]
    while (table.length < 5) table.push(pool[i++])
    const ours = rank([...table, ...hole])
    let ties = 1
    while (i < need) {
      const other = rank([...table, pool[i++], pool[i++]])
      if (other > ours) {
        ties = 0
        break
      }
      if (other === ours) ties++
    }
    if (ties) sum += 1 / ties
  }
  return sum / trials
}

// Willingness to call, aggression, bluff frequency, preferred fraction of pot.
const styles = {
  friendly: [0.075, 0.27, 0.025, 0.46],
  quiet: [-0.055, 0.3, 0.01, 0.55],
  curious: [0.1, 0.42, 0.062, 0.44],
  active: [0.025, 0.7, 0.083, 0.78],
  foodie: [0.04, 0.23, 0.015, 0.4],
  artistic: [-0.01, 0.51, 0.13, 0.65],
  hurried: [-0.02, 0.81, 0.065, 0.95],
  thoughtful: [0, 0.46, 0.038, 0.58],
}

export function bot(g, random = Math.random) {
  if (g.done) return false
  const p = g.players[g.turn]
  const { call, min, max, canRaise } = legal(g)
  const [loose, aggression, bluff, sizing] = styles[p.personality] || styles.thoughtful
  const rivals = g.players.filter((q) => q !== p && !q.folded).length
  const share = equity(p.cards, g.board, rivals, random)
  const odds = call / (g.pot + call)
  const cheap = 0.084 * Math.max(0, 1 - call / 55)
  const strong = share > 1 / (1 + rivals) + 0.13 && share > odds + 0.14
  if (canRaise && (strong ? random() < aggression : random() < bluff && g.high <= 60)) {
    const size = Math.round(((g.pot + call) * sizing * (0.8 + random() * 0.4)) / 5) * 5
    return act(g, 'raise', Math.min(max, Math.max(min, g.high + size)))
  }
  if (!call) return act(g, 'check')
  return act(g, share + loose + cheap >= odds ? 'call' : 'fold')
}
