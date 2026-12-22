import { dealHoldem, act, bot } from './holdem.js'
import { pokerLine } from './poker-lines.js'
import { lawns } from './viewing.js'

// These are play chips for a single visit. Nothing here reads the wallet.
const habits = {
  // Leave by (minutes after 18:00), stop-loss floor, preferred number of hands
  friendly: [90, 310, 9],
  quiet: [65, 590, 5],
  curious: [85, 340, 8],
  active: [75, 320, 6],
  foodie: [53, 460, 5],
  artistic: [68, 490, 6],
  hurried: [45, 670, 4],
  thoughtful: [73, 560, 7],
}
const pastCurfew = (p, hour) => hour < 6.2 || hour * 60 >= 1080 + habits[p.personality][0]
export function reasonToLeave(p, hour) {
  const [, floor, limit] = habits[p.personality]
  if (pastCurfew(p, hour)) return 'late'
  if (p.stack <= floor || (p.losses >= 3 && p.stack < 870)) return 'loss'
  if (p.rounds >= limit) return 'tired'
  return ''
}

export function lawnGame(actors, start, until, random, hour, host = {}) {
  const mat = actors[0].slot.mat
  const [x, z] = lawns[mat]
  function player(a) {
    a.end = Infinity
    return {
      a,
      place: a.slot.place,
      name: a.displayName,
      stack: 1000,
      personality: a.personality,
      rounds: 0,
      losses: 0,
    }
  }
  const players = actors.map(player)
  const places = [0, 1, 2, 3]
  const table = {
    x,
    z,
    players,
    hand: null,
    human: null,
    message: null,
    reports: [],
    serial: 0,
    round: 0,
    finished: false,
    phase: 'ambient',
    revision: 0,
    get joined() {
      return !!table.human
    },
    get incoming() {
      return booking?.a
    },
    get seat() {
      if (table.human || table.finished || !players.length || players.length >= 4 || late() || time >= until) return -1
      return places.find(vacant) ?? -1
    },
    get hero() {
      return table.round && table.human ? table.hand.players.findIndex((p) => p.human) : -1
    },
    get canContinue() {
      return table.phase === 'result' && players.length > 0 && table.human.stack > 0 && !late()
    },
    join,
    tick,
    play,
    again,
    leave,
  }
  let time = start,
    next = start,
    button = -1,
    banner = 0
  const openAt = [start, start, start, start]
  const lastSaid = new Map()
  let closing = false,
    booking = null,
    inviteAt = start,
    resumeAt = start,
    waitingSince = null
  const late = () => closing || hour >= 19.5 || hour < 6.2
  const vacant = (i) =>
    time >= openAt[i] && booking?.slot.place !== i && table.human?.place !== i && !players.some((p) => p.place === i)
  function speak(p, action) {
    if (!p?.a) return
    const street = table.hand?.street ?? 0
    const key = p.place + '-' + action
    const last = lastSaid.get(key)
    let text = pokerLine(p, action, street, random)
    if (last === text && street < 4) {
      const alt = pokerLine(p, action, street, () => 0)
      text = alt === last ? pokerLine(p, action, street, () => 1) : alt
    }
    lastSaid.set(key, text)
    if (text)
      table.message = { a: p.a, name: p.name, text, action, time, generation: p.a.generation, id: ++table.serial }
  }
  function sync() {
    for (const p of table.hand.players)
      if (p.a && p.a.pose === 'cards') {
        p.a.holdemBoard = table.hand.board
        p.a.holdemFolded = p.folded
      }
    table.revision++
  }
  function deal() {
    const seats = table.human ? [...players, table.human] : players.slice()
    seats.sort((a, b) => a.place - b.place)
    const i = seats.findIndex((p) => p.place > button)
    const n = i < 0 ? 0 : i
    button = seats[n].place
    table.hand = dealHoldem(seats, n, random)
    table.phase = table.joined ? 'hand' : 'ambient'
    if (table.phase !== 'hand' || table.round > 0) table.reports = []
    if (table.joined) table.round++
    next = time + (table.joined ? 1.28 : 1.65)
    for (const p of players) {
      p.a.cardBreak = false
      p.a.playAt = -Infinity
    }
    sync()
    if (table.hand.done) settle()
  }
  function retire(p, reason) {
    const i = players.indexOf(p)
    if (i < 0) return
    players.splice(i, 1)
    const a = p.a
    a.end = time + 1.95 + 0.28 * table.reports.length
    openAt[p.place] = a.end + 1.35
    if (reason === 'late' || reason === 'loss') a.events = 0
    a.donePlaying = true
    a.holdemBoard = []
    a.holdemFolded = true
    if (reason) {
      speak(p, reason)
      table.reports.push({ ...table.message, place: p.place, reason })
    }
    table.revision++
  }
  function lastCall() {
    for (const p of players.slice()) {
      const reason = reasonToLeave(p, hour)
      if (reason) retire(p, reason)
    }
  }
  function close() {
    cancelBooking()
    for (const p of players.slice()) retire(p, '')
    table.finished = true
  }
  function cancelBooking() {
    if (!booking) return
    const { a, generation, slot } = booking
    booking = null
    if (a.generation === generation && a.slot === slot) {
      host.cancel(a)
      openAt[slot.place] = time + 2
    }
  }
  function checkArrival() {
    const { a, slot, generation, deadline } = booking
    if (
      !players.length ||
      late() ||
      time >= deadline ||
      a.generation !== generation ||
      a.slot !== slot ||
      pastCurfew(a, hour)
    )
      return cancelBooking()
    // A friend who arrives during a hand watches until the next deal.
    if (a.state !== 'event' || a.pose !== 'cards' || a.seat < 1) return
    booking = null
    const newcomer = player(a)
    players.push(newcomer)
    if (table.phase === 'break') {
      speak(newcomer, 'arrive')
      banner = time + 3.5
    }
    table.revision++
  }
  function pause() {
    table.phase = 'break'
    resumeAt = time + 12 + random() * 4
    inviteAt = time + 2
    for (const { a } of players) {
      a.cardBreak = true
      a.holdemBoard = []
      a.holdemFolded = true
    }
    table.revision++
  }
  function rest() {
    lastCall()
    if (!players.length || late() || time >= until || (players.length === 1 && time >= resumeAt + 40)) return close()
    if (players.length >= 2 && time >= resumeAt && !booking) return deal()
    if (!booking && players.length < 3 && time >= inviteAt && hour < 18.7 && until - time > 8) {
      // Keep the first open seat available to a returning human.
      const slots = places.filter(vacant).slice(1)
      const a = slots.length && host.invite?.(mat, slots)
      if (a) booking = { a, slot: a.slot, generation: a.generation, deadline: time + 37 }
      inviteAt = time + 3
    }
  }
  function settle() {
    const h = table.hand
    for (const p of players) {
      const result = h.players.find((s) => s.a === p.a)
      if (!result) continue
      p.losses = result.stack < p.stack ? p.losses + 1 : 0
      p.stack = result.stack
      p.rounds++
    }
    const winners = h.players.filter((p, i) => h.payouts[i] > 0)
    const shared = h.pots.find((p) => p.winners.length > 1)
    if (shared)
      speak(
        shared.winners.map((i) => h.players[i]).find((p) => p.a),
        'split',
      )
    else speak(winners.find((p) => p.a) || players[0], winners.some((p) => p.a) ? 'win' : 'lose')
    table.reports = []
    lastCall()
    if (table.phase === 'hand') {
      table.human.stack = h.players[table.hero].stack
      table.phase = 'result'
    }
    next = time + (table.phase === 'queue' ? 1.15 : 3.4)
    table.revision++
  }
  function perform(fn) {
    const h = table.hand,
      p = h.players[h.turn],
      street = h.street
    if (!p || !fn(h)) return false
    waitingSince = null
    const move = h.log.at(-1)
    if (p.a) p.a.playAt = time
    if (table.phase !== 'queue') {
      if (!h.done && h.street !== street)
        speak(h.players[h.turn]?.a ? h.players[h.turn] : players[0], ['', 'flop', 'turn', 'river'][h.street])
      else if (p.a && (table.joined || time >= banner)) {
        speak(p, move.action)
        banner = time + 3.8
      }
    }
    sync()
    next = time + (table.phase === 'queue' ? 0.33 : table.joined ? 1.12 + random() * 0.61 : 1.74 + random() * 0.74)
    if (h.done) settle()
    return true
  }
  function join() {
    if (table.hand.done && !table.joined) lastCall()
    const place = table.seat
    if (place < 0) return false
    table.human = { name: '你', place, human: true, stack: 1000 }
    table.reports = []
    table.round = 0
    table.phase = 'queue'
    speak(players[0], 'join')
    next = time + 0.52
    table.revision++
    if (table.hand.done) deal()
    return true
  }
  function play(action, to) {
    if (table.phase !== 'hand' || table.hand.turn !== table.hero) return false
    return perform((h) => act(h, action, to))
  }
  function again() {
    if (table.phase !== 'result') return false
    lastCall()
    if (!table.canContinue) return false
    speak(players[0], 'again')
    deal()
    return true
  }
  function leave() {
    if (!table.joined) return
    if (table.phase === 'hand') {
      // Resolve the unfinished hand before releasing the reserved seats.
      for (let i = 0; i < 160 && !table.hand.done; i++) {
        const h = table.hand
        if (h.turn === table.hero) play('fold')
        else perform((g) => bot(g, random))
      }
    }
    table.human = null
    waitingSince = null
    if (!table.hand.done) {
      // Cancelling a reservation never interrupts the current NPC hand.
      table.phase = 'ambient'
      next = time + 1.65
      return
    }
    lastCall()
    if (!players.length || late()) return close()
    // The original picnic timer often expires while the player is thinking.
    // Give the remaining group a fresh, bounded window on this same mat.
    until = Math.max(until, time + 68)
    speak(players[0], 'leave')
    pause()
  }
  function tick(t, hourNow) {
    time = t
    hour = hourNow
    if (late()) closing = true
    if (closing) hour = 19.5
    if (table.finished) return
    if (booking) checkArrival()
    if (table.phase === 'break') return rest()
    if (table.phase === 'result') {
      if (players.length) lastCall()
      return
    }
    if (time < next) return
    if (table.hand.done) {
      lastCall()
      if (table.joined) {
        if (players.length && !late()) deal()
        else {
          table.phase = 'result'
          table.revision++
        }
      } else if (time >= until || !players.length || late()) close()
      else if (players.length < 2 || (players.length < 3 && table.reports.length)) pause()
      else deal()
      return
    }
    if (table.phase === 'hand' && table.hand.turn === table.hero) {
      // A player who has gone away can't keep the whole park awake.
      if (closing) {
        waitingSince ??= time
        if (time - waitingSince >= 24) play(table.hand.high > table.hand.players[table.hero].bet ? 'fold' : 'check')
      }
      return
    }
    perform((g) => bot(g, random))
  }
  deal()
  return table
}
