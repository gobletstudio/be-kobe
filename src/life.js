import { photoSpots } from './photo-sites.js'
import { parasolKinds } from './parasol-styles.js'
import { roster } from './names.js'
import { lawnGame } from './lawn-game.js'
import { types, personality, chooseSite, harborFocus } from './temperament.js'
import { walkingStyle, transferPath, avoid } from './crowd.js'
import { shiftPlan, runShift } from './shifts.js'
import { shops, trading, admitting, openShop, beginOrder, counterService } from './shops.js'
import { footpaths } from './routes.js'
import { stops } from './transport.js'
import { lawns, mats, angleAt, matInfo, matSeats, angleToShow, footprints, finale } from './viewing.js'
const { hypot, PI, cos, sin, atan2, min, max, floor } = Math
const tones = [0xbc805b, 0xc98c65, 0xd49a72, 0xdda67e, 0xe7b38a, 0xeebd97, 0xf4c7a4, 0xfad0af, 0xffdab9, 0xffe4ce]
const tops = [
  0x2b405a, 0x365382, 0x357c89, 0xf9efe0, 0xfffcf4, 0x809d88, 0x6f5658, 0x741e37, 0xc95548, 0x749cb0, 0xa197b5,
  0xe9a849, 0xf6b3a0, 0x523956, 0xbfc3ae, 0x393648,
]
const cotton = [0x293955, 0x954359, 0xeee6d1, 0x397371, 0x394465, 0x8c5c88, 0xcd806e, 0xe6edf0, 0x7ba3aa, 0x504a6e]
const gates = [
  [-62, 45],
  [-43, 55],
  [-43, 78],
  [14.9, 79],
  [35.5, 71],
  [74, 68],
  [76, 36],
]
// Walkers come from (and return to) the street behind the northern block.
// The old gates are just neighbourhood choices; none is a despawn point.
// Four paths lead between the rear lawns and around the museum. Above
// z=129 they fan into the actual gaps in city.js's 18.5 m building row.
function cityWalk(a, outbound) {
  const x = a.gate[0], lane = a.gait.lane, dir = outbound ? 1 : -1
  const [path, gap] =
    x < -55 ? [-63.1, a.style % 2 ? -67.75 : -49.25] :
    x < -30 ? [-29.2, -30.75] :
    x < 0 ? [-29.2, -12.25] :
    x < 24 ? [14.5, 6.25] :
    x < 56 ? [14.5, 24.75] : [81.1, 80.25]
  const way = path + (path > 80 ? .35 : .85) * (dir + .91 * lane)
  const alley = gap + .46 * dir + .28 * lane
  const south = path < -55 || path > 80 ? 128.8 : 112.2
  const behind = 161.95 + (a.style % 4) * .47
  const route = [[way,85.6],[way,south],[alley,139.7],[alley,behind],
    [gap + (gap > 80 || a.variant%2 ? -1 : 1) * (5.3 + (a.style%7)*.46),behind]]
  return {path,gap,route}
}
function streetX(x,z,{path,gap}) {
  // Never let an avoidance sidestep drift into the museum or tower
  // walls. The lane centres are already clear of the park furniture.
  if(z>140 && z<161.1)return max(gap-.94,min(gap+.94,x))
  if(z>87.1 && z<128.65) {
    if(path>80)return max(80.4,min(81.91,x))
    if(path>0)return min(19.55,x)
    return max(-65.89,x)
  }
  return x
}
const benchOffset = 0.434
const benches = [
  [20.5, 12.44],
  [27.6, 12.44],
  [41.82, 12.44],
  [56, 12.44],
  [68.3, 12.44],
  [-8.8, 22.7],
  [7.65, 22.7],
  [-34, 22.9],
  [-50, 22.7],
]
export { lawns, mats, angleAt, matInfo, matSeats }
const campers = []
for (const [i, [x, z]] of mats.entries()) {
  const { count, depth, width } = matInfo(i),
    angle = angleAt(i),
    c = cos(angle),
    s = sin(angle)
  const place = (u, v) => [x + c * u + s * v, z + c * v - s * u]
  for (const [j, [u, v]] of matSeats(i).entries()) {
    const [X, Z] = place(u, v)
    const edge = count === 4 && j > 1
    const facing = PI + angle + u * (edge ? 0.31 : 0.48)
    campers.push({
      x: X,
      z: Z,
      yaw: facing,
      kind: 'mat',
      mat: i,
      side: Math.sign(u),
      first: j === 0,
      place: j,
      groupSize: count,
      entry: edge ? place(Math.sign(u) * (width * 0.5 + 0.48), v) : place(u, depth * 0.5 + 0.55),
    })
  }
}
for (let i = 0; i < 18; i++) {
  const x =
    [-58.6, -52.6, -47.3, -41.4, -36.7, -29.1, -24.1, -20.4, -14.88][floor(i / 2)] +
    (i % 2) * (0.99 + 0.21 * cos(i * 1.8))
  campers.push({ x, z: -1.812 + 0.025 * cos(i * 2.82), yaw: PI + 0.091 + 0.108 * sin(i * 4), kind: 'rail' })
}
// Break the standing line into pairs. Keep the two cross paths open.
for (const x of [-61.14, -60.15, -50.74, -49.81, -40.67, -39.66, -31.73, -30.81, -22.51, -21.47, -13.05, -12.06]) {
  const z = 0.11 + sin(x * 8) * 0.46
  campers.push({ x, z, yaw: angleToShow(x, z) + 0.13 * sin(x), kind: 'stand' })
}
for (const i of [0, 3])
  for (const side of [-1, 1])
    campers.push({ kind: 'benchView', x: benches[i][0] + benchOffset * side, z: 12.42, yaw: PI + 0.13, bench: true, side })
for (const s of campers) s.look = angleToShow(s.x, s.z)
function rng(state) {
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let x = Math.imul(state ^ (state >>> 15), 1 | state)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
const clamp = (x) => max(0, min(1, x))
const delta = (to, from) => atan2(sin(to - from), cos(to - from))
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
// In the current clear weather a handheld umbrella is a sunshade.
const sunshadeHours = (hour) => hour >= 9 && hour < 16.5
// Regular visitors only. The firework parties have their own arrival and
// packing schedules. Use the same curve for clock jumps and live play.
const quietHours = (h) => h >= finale || h < 7
// The pedestrian grid ends where an outgoing route hands over to the
// city lanes. Keep rendering those walkers all the way behind the blocks.
const leftPark = (a) =>
  a.state === 'leave' && a.arrival === 'walk' && a.street &&
  a.route.length < a.street.route.length && a.z >= a.street.route[0][1]
function guestTarget(h) {
  if (h >= 23) return Math.round(8 - 5 * (h - 23))
  if (h >= finale) return Math.round(30 - (22 * (h - finale)) / (23 - finale))
  if (h < 5) return h < 1 || h >= 4 ? 3 : 2
  if (h < 7) return Math.round(3 + 32 * ((h - 5) / 2) ** 1.65)
  return h >= 17.9 ? 30 : 35
}
const casual = ['', 'water', 'phone', '', 'news', 'music', '', '', 'book']
// The harbour sun crosses the horizon at 06:00 and 18:00. Cafe lights
// provide reading light indoors, not at the tables on the terrace.
const tooDarkToRead = (a, hand, hour) =>
  (hand === 'book' || hand === 'news') && !a.slot?.inside && (hour < 6.25 || hour >= 18)
const deck = ['', 'phone', 'snack', 'water', 'friend', '', 'music', 'fan', '', '']
const viewing = ['', '', '', 'fireCam', '', 'fan', 'water', '', '', 'snack', '']
export const audienceSize = campers.length
export function makeLife(seed) {
  let nextParasol = (seed >>> 0) % parasolKinds.length
  const names = roster(rng(seed ^ 0x4e414d45))
  const drivers = [], birds = []
  const random = rng(seed),
    int = (n) => floor(random() * n),
    pick = (a) => a[int(a.length)],
    maybe = (n, p) => (random() < p ? int(n) : -1)
  function shuffle(a) {
    for (let j = a.length - 1; j > 0; j--) {
      const k = int(j + 1)
      ;[a[j], a[k]] = [a[k], a[j]]
    }
    return a
  }
  let player = null,
    playerSeat = null
  const actors = [],
    staff = [],
    guests = [],
    evening = [],
    sites = [],
    taken = new Set()
  // Match actual seat positions. The festival and daytime schedules use
  // different slot objects for the same two places on a waterfront bench.
  function nearSeat(s, seat = playerSeat) {
    if (!seat || !s) return false
    if (seat.bench) return s.bench && dist(s, seat) < 0.55
    return ((seat.chair && s.chair) || (seat.rail && s.kind === 'rail')) && dist(s, seat) < 0.55
  }
  const occupied = (s) => taken.has(s) || nearSeat(s) || (s.bench && !canSit(s))
  function benchSeat(bench, offset = 0) {
    const pickSide = (side) => {
      // The outer end of the last timber bench extends beyond the quay boundary.
      const x = min(155.47, bench.x + side * (bench.quay ? 0.65 : benchOffset))
      const seat = { ...bench, x, side }
      return canSit(seat) ? seat : null
    }
    const side = offset < 0 ? -1 : 1
    // Only aiming at the middle can select either place. Aiming at a
    // person on an occupied half should leave their talk prompt intact.
    return pickSide(side) || (Math.abs(offset) < 0.13 ? pickSide(-side) : null)
  }
  function benchNeighbor(seat) {
    if (!seat?.bench || !seat.side) return null
    return (
      actors.find(
        (a) =>
          a.visible &&
          a.state === 'event' &&
          a.slot?.bench &&
          a.slot.side === -seat.side &&
          a.seat >= 0.76 &&
          dist(a.slot, seat) < 1.45,
      ) || null
    )
  }
  function canSit(seat) {
    if (seat?.bench && !seat.side) return !!benchSeat(seat)
    return (
      !seat ||
      !actors.some(
        (a) =>
          a.state !== 'off' &&
          (nearSeat(a.slot, seat) || nearSeat(a.rise, seat) || (a.state === 'ride' && nearSeat(a.goal, seat))),
      )
    )
  }
  function setPlayerSeat(seat) {
    if (seat?.bench && !seat.side) {
      seat = benchSeat(seat)
      if (!seat) return false
    }
    if (!canSit(seat)) return false
    playerSeat = seat
    return true
  }
  let summerBlocks,
    summer,
    parks,
    nextGame = 0,
    match = null,
    matchDeadline = 0,
    clock = 0,
    seek = -1,
    router,
    vehicles,
    current = 12,
    dayNo = 1,
    emitted = 0,
    nextGuest = 0,
    nextExit = 0,
    photoDue = 0,
    activePhoto = null,
    festivalOrder = [],
    party = [],
    walkers = [],
    shows = false,
    arrivals = 0,
    departures = 0,
    actions = 0
  function create(kind, i) {
    const id = actors.length,
      fest = kind === 'festival',
      clerk = kind === 'staff',
      lead = id === 0
    const child = !clerk && !lead && i > 16 && random() < 0.134,
      female = lead || random() < (fest ? 0.61 : 0.51)
    const count = child ? 12 : female ? 20 : 18,
      base = child ? 38 : female ? 0 : 20,
      feature = () => base + int(count)
    const a = {
      id,
      kind,
      child,
      female,
      skin: pick(tones),
      eyes: feature(),
      brows: feature(),
      nose: feature(),
      mouth: feature(),
      face: feature(),
      hair: feature(),
      top: int(50),
      coat: fest || clerk ? -1 : maybe(50, 0.33),
      shoes: int(50),
      hat: fest ? -1 : maybe(50, clerk ? 0.84 : 0.265),
      pack: fest || clerk ? -1 : maybe(50, 0.24),
      bag: -1,
      glasses: -1,
      necklace: -1,
      earrings: -1,
      watch: -1,
      kimono: fest && (i + seed) % 5 !== 0 ? (i * 19 + (seed % 50)) % 50 : -1,
      height: child ? 0.653 + 0.15 * random() : female ? 0.928 + random() * 0.078 : 1 + random() * 0.081,
      shirt: pick(fest ? cotton : tops),
      pants: pick([0x324f73, 0x323547, 0x584849, 0x313650, 0xc9b393, 0x617285, 0x343636, 0x503f55]),
      shoe: pick([0xf5f1e3, 0x2d2a34, 0xf2ede4, 0x7c4144, 0x324566]),
      hairColor: pick([0x2c2131, 0x4b3031, 0x272438, 0x724a39, 0x272132, 0x38293c, 0x3a384a, 0x5b3d47, 0x59453e]),
      style: int(1000),
      phase: random() * 6.28,
      speed: 1.19 + 0.395 * random(),
      state: 'off',
      x: 0,
      z: 0,
      yaw: 0,
      visible: false,
      slot: null,
      events: 0,
      arrival: 'walk',
      step: 0,
      walk: 0,
      seat: 0,
      hand: '',
      pose: '',
      lastUsed: -1,
    }
    if (a.pack < 0 && !clerk && !fest) a.bag = maybe(50, 0.295)
    if (clerk) {
      a.shirt = 0xf6edd9
      a.hat = i % 5
    }
    if (lead) {
      a.hat = -1
      a.pack = -1
    }
    for (const slot of shuffle(['glasses', 'necklace', 'earrings', 'watch'])) {
      if (random() >= 0.5) break
      a[slot] = int(10)
    }
    names.assign(a)
    actors.push(a)
    return a
  }
  for (let i = 0; i < 82; i++) guests.push(create('guest', i))
  // These regulars return with the same names and appearances after a shift.
  // The other articulated bodies remain available to the visitor pool.
  const regulars = guests.slice(1).filter(a => !a.child && a.pack<0).slice(0,5)
  regulars.forEach((a,i) => {
    a.regular = ['commuter','retired','retired','date','date'][i]
    if (i===1 || i===2) a.hairColor = i===1 ? 0x9b9791 : 0xc5c0b5
  })
  for (let i = 0; i < audienceSize; i++) evening.push(create('festival', i))
  for (let i = 0; i < 11; i++) staff.push(create('staff', i))
  function site(kind, x, z, yaw = PI, o = {}) {
    const s = { kind, x, z, yaw, ...o }
    sites.push(s)
    return s
  }
  const seats = benches.map(([x, z]) =>
    [-1, 1].map((side) => site('sit', x + side * benchOffset, z - 0.02, PI + side * 0.094, { bench: true, side })),
  )
  const rail = [-12.5, -11.57, 11, 12.3, 23.5, 26, 35, 38, 50, 57, 69, 72, 7.8].map((x) => site('rail', x, -1.795))
  const tea = [41.91, 44.079, 48.666].map((x) =>
    [-1, 1].map((side) => site('coffee', x + side * 0.694, 20.711, (-side * PI) / 2, { cafe: true, chair: true })),
  )
  for (const x of [44.013, 48.4])
    tea.push(
      [-1, 1].map((side) =>
        site('coffee', x + side * 0.694, 24.051, (-side * PI) / 2, { cafe: true, chair: true, inside: true }),
      ),
    )
  const tills = shops.map((shop) => site(shop.cafe ? 'order' : 'buy', ...shop.queue, 0, { shop, cafe: shop.cafe }))
  const counter = tills[3],
    market = tills.slice(0, 3)
  const welcomes = (s, h, walk = 0) => admitting(s.shop || counter.shop, h, walk)
  const inside = (s) => s?.inside || s?.kind === 'order'
  const indoorChairs = tea
    .flat()
    .filter((s) => s.inside)
    .sort((a, b) => Math.abs(a.x - counter.x) - Math.abs(b.x - counter.x))
  const cards = lawns.map(([x, z], mat) =>
    Array.from({ length: 4 }, (_, i) =>
      site('cards', x + 0.93 * sin((i * PI) / 2), z + 0.93 * cos((i * PI) / 2), PI + (i * PI) / 2, { mat, place: i, pair: true }),
    ),
  )
  // Hands are personal, but the turn clock belongs to the table. Keep this
  // independent of actor IDs, render frequency and the itinerary lottery.
  const gameRandom = rng(seed ^ 0x487264)
  let game = null
  const canPlay = (a) =>
    !a.routine &&
    a.state === 'event' &&
    !a.slot.pair &&
    !a.donePlaying &&
    !a.child &&
    !a.pet &&
    !a.goods &&
    !a.order &&
    !a.resting &&
    !(a.conversation?.end > clock) &&
    a.events > 0 &&
    a.x < 40 &&
    a.hand !== 'dog'
  function invitePlayer(mat, places) {
    const available = places.map((i) => cards[mat][i]).filter((s) => !occupied(s))
    if (!available.length) return
    const candidates = guests.filter((a) => canPlay(a) && dist(a, game) < 32)
    const a = candidates.sort((a, b) => dist(a, game) - dist(b, game))[0]
    if (!a) return
    const seat = available.sort((s, t) => dist(a, s) - dist(a, t))[0]
    send(a, seat, '', Infinity)
    a.events--
    return a
  }
  function cancelPlayer(a) {
    if (a.slot?.kind !== 'cards') return
    if (a.state === 'event') a.end = clock + .5
    else {
      // Drop the reserved destination before routing from an unfinished walk.
      free(a)
      send(a, trail('walk', a), '', .4)
    }
  }
  function deal(players, until) {
    for (const a of players) gesture(a, 'cards', Infinity)
    game = lawnGame(players, clock, until, gameRandom, current, { invite: invitePlayer, cancel: cancelPlayer })
  }
  function playCard() {
    if (!game) return
    game.tick(clock, current)
    if (game.finished) {
      game = null
      nextGame = clock + 12 + gameRandom() * 19
    }
  }
  function updateHand(a) {
    if (a.cardBreak) {
      a.cardPlay = a.cardRead = 0
      if (a.seat > 0.83 && (a.hand === 'cards' || a.handEnd <= clock)) {
        const hand = ['water', '', 'phone', ''][a.breakStep++ % 4]
        gesture(a, hand, 3.5 + a.style % 3)
      }
      return
    }
    // A visitor can sort their hand while the last player is still walking.
    if (a.hand !== 'cards' && a.seat > 0.83) gesture(a, 'cards', Infinity)
    const age = clock - a.playAt
    const ease = (x) => {
      const u = clamp(x)
      return u * u * (3 - 2 * u)
    }
    a.cardPlay = ease(age / 0.59) * (1 - ease((age - 0.76) / 0.71))
    a.cardRead =
      (1 - a.cardPlay) * ease(0.15 + 0.88 * sin(a.phase + (clock - a.start) * (0.76 + 0.037 * (a.style % 11))))
  }
  const rest = [
    [5.74, 1.52],
    [-8, 2.37],
    [4.5, 4.1],
    [-11, 13],
    [-3, 16],
    [6, 14],
    [16, 7],
    [31, 7],
    [42, 6],
    [55, 7],
    [73, 18],
    [-24, 13],
    [24, 19],
    [32, 25],
    [10, 20],
    [10, 3],
    [52, 2],
    [-8, 3],
    [64, 5],
    [-2, 7],
  ].map(([x, z]) => site('rest', x, z, Math.abs(x) < 7 && z < 2 ? -0.4 : PI + random() - 0.5))
  // Stop lines run along the kerb. Keep the aisle by the signposts free.
  function lineUp(a, dt) {
    const [x, z] = stops[a.arrival]
    const n = actors.reduce(
      (n, b) => n + +(b !== a && b.state === 'pickup' && b.arrival === a.arrival && b.wait < a.wait),
      0,
    )
    const bike = a.arrival === 'bike',
      f = clamp(a.wait / (bike ? 0.6 : 2.28))
    const dx = x + (bike ? -0.79 - n * 0.9 : 105.38 - x) * f - a.x,
      dz = z + (bike ? 0.42 : 0.02 - n * 0.917) * f - a.z,
      d = hypot(dx, dz)
    const speed = min(1, (dt * 1.49) / max(0.0001, d))
    a.x += speed * dx
    a.z += speed * dz
    a.walk = clamp(d * 3)
    a.step += (speed * d * 4.2) / a.gait.stride
    a.yaw += delta(d > 0.17 ? atan2(dx, dz) : bike ? 1.57 : -1.81, a.yaw) * min(1, dt * 6)
  }
  const passage = [
    [-6, 8.04],
    [-8.88, 10],
    [8, 7],
    [39, 9],
    [65, 9.2],
    [14.5, 21],
    [33.1, 30],
    [-5, 31],
    [4, 5.6],
    [63, 14],
    [30, 8.91],
    [53, 8],
    [9, 15],
    [22, 22],
    [-7, 11],
    [7.6, 4.5],
    [-6.45, 3.3],
    [2.11, 5.7],
    [0.41, 9.7],
  ]
  function trail(pose, a) {
    let [x, z] = pick(passage)
    for (let j = 0; j < 15; j++) {
      if (hypot(a.x - x, a.z - z) > 9 && hypot(a.x - x, a.z - z) < 61 && router.valid(x, z)) break
      ;[x, z] = pick(passage)
    }
    if (a.x >= 80)
      [x, z] = pick([
        [69, 10],
        [52, 14],
        [43, 9],
        [65, 9.2],
        [48, 9],
      ])
    if (pose === 'jog' || pose === 'ball' || pose === 'dog' || pose === 'umbrella') {
      const lane =
        pose === 'ball' ? (router === summer ? 8.05 : 6.5) : pose === 'jog' ? 8.32 : pose === 'umbrella' ? 9.8 : 7.64
      if (a.x < 72 && a.z < 20) [x, z] = [a.x > 24 ? 1 + random() * 16 : 31 + random() * 21, lane + random() * 0.45]
    }
    return { kind: pose, x, z, yaw: 0, travel: true }
  }
  function free(a) {
    if (a.slot) taken.delete(a.slot)
    if (a.slot?.kind === 'cards') a.cardBreak = false
    a.slot = null
  }
  function limit(a) {
    return a.kind === 'festival' ? Infinity : clock + (23 + random() * 25) * (types[a.personality]?.linger ?? 1)
  }
  function pastime(a, pool = casual) {
    const profile = types[a.personality]
    if (pool === viewing) return pick(a.personality === 'artistic' ? [...pool, 'fireCam', 'fireCam'] : pool)
    const preference = pool === deck ? profile.picnic : profile.hands
    return pick([...pool, ...preference, ...preference])
  }
  function gesture(a, hand, life = 5 + random() * 9) {
    if (hand === 'dog') names.companion(a)
    if (hand === 'umbrella' && !a.umbrellaKind) a.umbrellaKind = parasolKinds[nextParasol++ % parasolKinds.length]
    a.hand = tooDarkToRead(a, hand, current) ? (a.style % 3 === 0 ? 'phone' : '') : hand
    a.handStart = clock
    a.handEnd = clock + life
  }
  function start(a, slot, hand = '', duration, instant = false) {
    if (!a.gait) a.gait = walkingStyle(a)
    Object.assign(a, {
      slot,
      x: slot.x,
      z: slot.z,
      state: 'event',
      pose: slot.kind,
      start: clock,
      end: duration == null ? limit(a) : clock + duration,
      visible: true,
      walk: 0,
      route: [],
      resting: !!(slot.bench || slot.chair || slot.kind === 'mat' || slot.kind === 'cards'),
    })
    a.vx = a.vz = 0
    if (instant) {
      a.yaw =
        current >= 20 && slot.look != null && !slot.bench ? slot.yaw + delta(slot.look, slot.yaw) * 0.68 : slot.yaw
      a.seat = +a.resting
    }
    if (slot.inside && a.goods === 'latte') a.carryUntil = Math.max(a.carryUntil, a.end + 1)
    if (slot.kind === 'cards') {
      a.cardBreak = game?.incoming === a
      a.breakStep = (slot.place + 3) % 4
      a.playAt = -Infinity
      a.cardPlay = a.cardRead = 0
      a.holdemBoard = []
      a.holdemFolded = false
    }
    if (slot.shop) {
      beginOrder(a, slot.shop, clock)
      a.end = clock + (duration ?? 10)
    }
    if (a.kind === 'festival' && slot.kind === 'mat') {
      a.lookSide = -slot.side || 1
      const m = party[slot.mat]
      if (m.host === a && !isFinite(m.since)) {
        m.since = instant ? clock - 25 : clock
      }
      const returning = !!a.outing
      a.matSeat = slot
      a.outing = null
      if (!returning) {
        m.attendees++
        a.exploreAt = clock + 10 + random() * 31
        a.wantsBreak = !a.child && random() < types[a.personality].outing
      } else a.wantsBreak = false
      m.members.push(a)
      a.setup = m.host === a && !instant && !returning
      if (!instant && m.members.length > 1 && !m.members[0].goods && clock - m.since > m.openTime) {
        const host = m.members[0]
        host.turnTo = atan2(a.x - host.x, a.z - host.z)
        gesture(host, 'wave', 2.8)
      }
    }
    if (!slot.travel) taken.add(slot)
    if (hand === 'dog') a.pet = true
    if (a.pet) hand = 'dog'
    if (instant && a.kind === 'festival') hand = pastime(a, current >= 20 && current < finale ? viewing : slot.kind === 'mat' ? deck : casual)
    if (hand === 'friend') hand = ''
    gesture(a, hand, hand ? 8 + random() * 12 : 3 + random() * 8)
    if (slot.inside && (hand === 'book' || hand === 'laptop')) a.handEnd = a.end
    if (instant && a.kind === 'festival') a.handStart -= random() * 6
    if (a.goods && a.carryUntil > clock && ['mat', 'sit', 'coffee', 'rest', 'rail'].includes(a.pose))
      gesture(a, 'carry', a.carryUntil - clock)
    actions++
  }
  const plaza = (p) => [p.x, p.z - 1.4]
  function approach(s, reverse = false) {
    let points = []
    if (s?.kind === 'cards') points = [[s.x - sin(s.yaw) * 1.08, s.z - cos(s.yaw) * 1.08]]
    if (s?.bench) points = [plaza(s)]
    if (s?.chair)
      points = s.inside
        ? [
            [46.56, 18.1],
            [46.56, 22.6],
            [46.56, 25.25],
            [s.x, 25.25],
          ]
        : [
            [s.x, 18.2],
            [s.x, 19.73],
          ]
    if (s?.kind === 'order')
      points = [
        [46.56, 18.1],
        [46.56, 22.55],
        [46.56, 24.82],
      ]
    if (s?.kind === 'buy') points = [[s.x, 15.69]]
    if (s?.kind === 'mat') points = [s.entry]
    return reverse ? points.reverse() : points
  }
  function route(a, points, target, suffix = []) {
    const [x, z] = points.at(-1) || [a.x, a.z]
    follow(a, points.concat(router.path(x, z, ...target), suffix))
  }
  function follow(a, points) {
    a.route = points
    a.recheck = clock + 4
    a.previousX = a.x
    a.previousZ = a.z
    a.resting = false
    a.vx = a.vz = 0
    a.walkStart = clock
    a.state = 'move'
    a.stall = 0
  }
  function send(a, s, hand = '', duration) {
    const internal = inside(a.slot) && inside(s)
    const begin = approach(a.slot, true),
      end = approach(s)
    if (a.fromStop) {
      begin.unshift(...(a.arrival === 'driver' ? vehicles.parking.path(a.id).slice(1) : transferPath(a, a.fromStop)))
      a.fromStop = null
    }
    a.rise = a.resting ? a.slot : null
    free(a)
    a.slot = s
    if (!s.travel) taken.add(s)
    a.pose = s.travel ? s.kind : 'walk'
    a.nextHand = hand
    a.duration = duration
    if (a.pose === 'dog') a.pet = true
    gesture(
      a,
      s.pair
        ? ''
        : a.pet
          ? 'dog'
          : a.pose === 'ball'
            ? 'ball'
            : a.pose === 'umbrella'
              ? 'umbrella'
              : (a.pose === 'jog' || (a.kind === 'guest' && random() < 0.11)) && random() < 0.55
                ? 'music'
                : '',
      Infinity,
    )
    a.order = null
    if (a.goods && a.carryUntil > clock) {
      if (s.pair || (s.travel && s.kind !== 'walk')) a.goods = null
      else gesture(a, 'carry', a.carryUntil - clock)
    }
    // The indoor tables are excluded from the outdoor routing grid.
    if (internal)
      return follow(a, [
        [a.x, 25.25],
        [s.x, 25.25],
        [s.x, s.z],
      ])
    const dest = [s.x, s.z]
    if (end.length) end.push(dest)
    route(a, begin, end.length ? end.shift() : dest, end)
  }
  const available = (a) => a.state === 'off' && !vehicles.reserved?.(a.id)
  function off(a) {
    free(a)
    if (a.kind !== 'staff') departures++
    Object.assign(a, {
      state: 'off',
      visible: false,
      pose: '',
      hand: '',
      walk: 0,
      seat: 0,
      lastUsed: clock,
      fromStop: null,
    })
  }
  function leave(a) {
    const begin = approach(a.slot, true)
    if (a.arrival === 'walk' && a.kind === 'festival') {
      a.gate = a.matSeat
        ? party[a.matSeat.mat].exit
        : a.x > 32
          ? [a.x > 56 ? 74 : 36.1, 39 + random() * 8]
          : a.x > 7
            ? [15.25 + random() * 1.35, 48 + random() * 8]
            : a.x < -31
              ? [-64.2, 22 + 19 * random()]
              : a.x < -16
                ? [-42.55 + random() * 1.21, 45 + random() * 9]
                : [-15.92 + random() * 1.32, 48 + random() * 7]
    }
    if (a.arrival === 'walk' && a.kind === 'guest') {
      a.gate = pick(
        [...gates].sort((p, q) => hypot(a.x - p[0], a.z - p[1]) - hypot(a.x - q[0], a.z - q[1])).slice(0, 2),
      )
    }
    if (a.kind === 'festival' && a.matSeat) {
      const m = party[a.matSeat.mat]
      m.members = m.members.filter((b) => b !== a)
      if (--m.attendees <= 0) {
        m.until = clock
        m.packing = 1
      }
      a.outing = null
      a.matSeat = null
    }
    a.rise = a.resting ? a.slot : null
    free(a)
    gesture(a, a.pet ? 'dog' : '', Infinity)
    a.pose = a.pet ? 'dog' : 'walk'
    a.order = null
    if (a.goods && a.carryUntil > clock) gesture(a, 'carry', a.carryUntil - clock)
    if (a.arrival === 'driver') {
      const [gate, ...throughLot] = vehicles.parking.path(a.id, true)
      route(a, begin, gate, throughLot)
    } else if (a.arrival === 'walk') {
      a.street=cityWalk(a,true)
      const [portal,...tail]=a.street.route
      route(a,begin,portal,tail)
    }
    else {
      const back = transferPath(a, stops[a.arrival], true)
      route(a, begin, back.shift(), [
        ...back,
        a.arrival === 'bike' ? [stops.bike[0] - 0.79, stops.bike[1] + 0.42] : [105.3, stops[a.arrival][1]],
      ])
    }
    a.state = 'leave'
  }
  // A portrait is a short shared itinerary. The site draw has its own seed,
  // independent of traffic and clothes. Rotate neighbourhoods, not just marks.
  const scenic = rng(seed ^ 0x5fa32a1)
  const photoHours = (h) => h >= 6 && h < 19.5
  const recently = []
  const area = (key) => (key.startsWith('kobe-') ? 'kobe' : key)
  function locations() {
    const spots = photoSpots(router, router === summer, scenic)
    for (const s of spots) {
      const coast = ['cruiser', 'seaside', 'hotel'].includes(s.key)
      const golden = current < 7.5 || (current >= 16.7 && current < 18.35)
      s.score = scenic() * 8 + (coast && golden ? 6 : 0) + (s.key === 'lanterns' && current >= 17.5 ? 5 : 0)
      if (recently.includes(area(s.key))) s.score -= 9
    }
    return spots.filter((s) => area(s.key) !== recently[0]).sort((a, b) => b.score - a.score)
  }
  function bookPair(a, b, spot, place) {
    activePhoto = [a, b]
    activePhoto.spot = spot
    activePhoto.deadline = clock + 35
    recently.unshift(area(spot.key))
    recently.length = Math.min(3, recently.length)
    for (const [actor, slot] of [
      [a, spot.pose],
      [b, spot.photo],
    ]) {
      slot.place = spot.name
      if (place) place(actor, slot, '', Infinity)
      else send(actor, slot, '', Infinity)
      actor.didPhoto = true
    }
    if (place) beginSession(14 + scenic() * 5)
    a.remark = {text:'能帮我拍一张吗？把港塔也拍进去吧。',until:clock+4}
    b.remark = {text:'好，往左半步。看这里！',after:clock+3,until:clock+8}
  }
  const availableFriend = (a) =>
    !a.routine &&
    !(a.conversation?.end > clock) &&
    !a.child &&
    !a.pet &&
    !a.goods &&
    !a.order &&
    !a.didPhoto &&
    !a.rise &&
    !a.sport &&
    !a.resting &&
    !a.slot?.pair &&
    !['ball', 'jog', 'dog', 'umbrella'].includes(a.pose)
  function invite(a) {
    if (activePhoto || clock < photoDue || !photoHours(current) || current >= 18.4 || !availableFriend(a) || a.x > 72)
      return false
    const friends = guests.filter(
      (b) =>
        a !== b && b.state === 'event' && availableFriend(b) && b.events > 0 && b.end < clock + 16 && dist(a, b) < 25,
    )
    if (!friends.length) return false
    let best = null
    for (const s of locations()) {
      if (
        dist(a, s.pose) > 23 ||
        walkers.some((c) => c !== a && c.state === 'event' && (dist(c, s.pose) < 0.86 || dist(c, s.photo) < 1.42))
      )
        continue
      for (const b of friends) {
        const da = dist(a, s.pose) / a.gait.pace,
          db = dist(b, s.photo) / b.gait.pace
        if (db > 19 || Math.abs(da - db) > 6) continue
        const score = s.score - 0.27 * (da + db) - Math.abs(da - db) * 0.78 + (b.personality === 'artistic' ? 3 : 0)
        if (!best || score > best.score) best = { b, s, score }
      }
    }
    if (!best) return false
    best.b.events--
    bookPair(a, best.b, best.s)
    return true
  }
  function review() {
    const [a, b] = activePhoto,
      { name, photo } = activePhoto.spot
    const { yaw, x, z } = photo
    const sign = scenic() < 0.5 ? -1 : 1
    for (const side of [sign, -sign]) {
      const X = x + side * 0.68 * cos(yaw),
        Z = z - side * 0.68 * sin(yaw)
      if (
        !router.valid(X, Z) ||
        walkers.some((c) => c !== a && c !== b && c.state === 'event' && hypot(c.x - X, c.z - Z) < 0.68)
      )
        continue
      const seat = { kind: 'review', pair: true, place: name }
      free(b)
      start(b, { ...seat, x, z, side, yaw: yaw + side * 0.36 }, 'preview', Infinity)
      send(a, { ...seat, x: X, z: Z, side: -side, yaw: yaw - side * 0.72 }, '', Infinity)
      activePhoto.review = true
      activePhoto.until = clock + 11
      return
    }
    finishPair()
  }
  function finishPair() {
    const [a, b] = activePhoto
    a.waitingForFriend = b.waitingForFriend = false
    // Pick two parallel, walkable paths. Keep the slower friend's cadence.
    const pace = min(a.gait.pace, b.gait.pace),
      angle = atan2(b.x - a.x, b.z - a.z) + PI / 2
    const stride = 6.2 + scenic() * 4,
      sign = scenic() < 0.5 ? 1 : -1
    for (const length of [stride, 4.5, 2.8, 1.9])
      for (const offset of [0, PI, 0.4, -0.4, PI + 0.4, PI - 0.4, 0.76, -0.76, PI + 0.76, PI - 0.76]) {
        const yaw = angle + offset + (sign < 0 ? PI : 0),
          dx = length * sin(yaw),
          dz = length * cos(yaw)
        const goals = activePhoto.map((c) => ({
          kind: 'walk',
          x: c.x + dx,
          z: c.z + dz,
          yaw,
          pair: true,
          travel: true,
          pace,
        }))
        if (
          !goals.every(
            (s, i) =>
              s.z > -0.95 &&
              s.z < 62 &&
              s.x > -64 &&
              s.x < 76 &&
              router.valid(s.x, s.z) &&
              router.path(activePhoto[i].x, activePhoto[i].z, s.x, s.z).length === 1,
          )
        )
          continue
        activePhoto.forEach((c, i) => send(c, goals[i], '', 0.8))
        activePhoto = null
        photoDue = clock + 10 + scenic() * 16
        return
      }
    cancelPair()
  }
  function cancelPair() {
    for (const a of activePhoto) {
      a.waitingForFriend = false
      send(a, trail('walk', a), '', 0.4)
    }
    activePhoto = null
    photoDue = clock + 8
  }
  function reserve(a, forced) {
    if (!forced && a.routine && routineStep(a)) return
    if (a.events-- <= 0 && !forced) return leave(a)
    if (a.pet) {
      const empty = seats
        .flat()
        .filter((s) => !occupied(s) && s.bench && dist(a, s) < 33 && ![0, 3].some((i) => seats[i].includes(s)))
      if (!a.child && a.pack < 0 && a.pose !== 'sit' && empty.length && random() < 0.48)
        return send(a, pick(empty), 'dog')
      return send(a, trail('dog', a), '', 0.26)
    }
    const pool = sites.filter(
      (s) =>
        !s.pair &&
        (!s.chair || welcomes(s, current, dist(a, s))) &&
        !(current >= 16.5 && current < 22.9 && !s.shop && mats.some(([x, z]) => hypot(s.x - x, s.z - z) < 1.94)) &&
        (!s.shop || (!a.child && welcomes(s, current, dist(a, s)) && !a.order && !a.goods)) &&
        s !== a.slot &&
        !occupied(s) &&
        (!activePhoto || (dist(activePhoto.spot.photo, s) > 1.45 && dist(activePhoto.spot.pose, s) > 0.85)) &&
        !((s.bench || s.chair) && (a.child || a.pack >= 0)) &&
        !(s.kind === 'rail' && a.child) &&
        !(s.x < -9 && current >= 16.5 && current < 23 && s.z < 10) &&
        !(s.bench && ((s.x < 22 && s.x > 19) || (s.x > 54 && s.x < 57)) && current >= 15.3 && current < 23) &&
        dist(a, s) < 47,
    )
    if (!forced && invite(a)) return
    if (forced || !pool.length || random() < types[a.personality].walk) {
      let role =
        forced || (a.didPhoto ? 'walk' : pick(['walk', 'walk', 'jog', 'walk', 'walk', 'walk', 'umbrella', 'jog']))
      if (!forced && !a.didPhoto && a.personality === 'active' && random() < .55) role = 'jog'
      if (role === 'umbrella' && !sunshadeHours(current)) role = 'walk'
      if (role === 'ball' && (current < 7 || current >= 17.5)) role = 'walk'
      if (role === 'ball') a.sport = true
      if (a.goods) role = 'walk'
      send(a, trail(role, a), '', 0.35)
    } else {
      const near = pool.filter((p) => dist(a, p) < 22 && dist(a, p) > 3)
      let s = chooseSite(a, near.length && random() < 0.65 ? near : pool, random, current)
      const shopping = pool.filter((b) => b.shop && dist(a, b) < 36)
      if (shopping.length && random() < (a.personality === 'foodie' ? .82 : a.personality === 'quiet' ? .12 : .38)) s = pick(shopping)
      if (a.pose === 'order')
        s = pick(pool.filter((b) => b.chair && b.inside)) || pick(pool.filter((b) => b.chair)) || s
      if (a.goods && a.pose === 'buy')
        s = pick(pool.filter((b) => b.bench || b.kind === 'rail' || b.kind === 'rest')) || s
      let h = s.kind === 'coffee' ? 'coffee' : s.kind === 'sit' || s.kind === 'rest' ? pastime(a) : ''
      send(a, s, h, s.kind === 'buy' || s.kind === 'order' ? 6 + random() * 9 : undefined)
    }
  }
  function initialize(a, mode, gate) {
    // Reuse the articulated rig, but give the next visitor a fresh face.
    if (!a.regular && (a.lastUsed >= 0 || (a.generation > 0 && a.kind === 'festival' && a.lastDay !== dayNo))) {
      names.assign(a)
      const offset = a.child ? 38 : a.female ? 0 : 20,
        n = a.child ? 12 : a.female ? 20 : 18
      for (const key of ['face', 'nose', 'eyes', 'brows', 'mouth']) a[key] = offset + int(n)
      a.skin = pick(tones)
      a.phase = random() * 6.28
      a.style = int(1000)
      a.umbrellaKind = null
    }
    a.gait = walkingStyle(a)
    a.vx = a.vz = 0
    a.photoAge = 0
    a.didPhoto = false
    a.sport = false
    a.donePlaying = a.cardBreak = false
    a.visitedCafe = false
    a.goods = null
    a.order = null
    a.matSeat = null
    a.outing = null
    a.wantsBreak = false
    a.generation = (a.generation || 0) + 1
    a.personality = personality(seed, a.id, a.regular ? 1 : a.generation)
    a.gait.pace *= types[a.personality].pace
    a.lastDay = dayNo
    Object.assign(a, {
      arrival: mode,
      gate,
      street:null,
      pet: false,
      petUntil: -1,
      conversation: null,
      attention: null,
      lookAt: null, reaction: null, remark: null, poseUntil: 0, slowUntil: 0,
      gust: null, wandering: null, routine: null, cleaner:false, hurrying:false, met:false, errand:0,
      glance: 0,
      rise: null,
      waitingForFriend: false,
      events: 2 + int(4),
      walk: 0,
      seat: 0,
      resting: false,
      step: random() * 6.28,
      hand: '',
      visible: true,
      state: 'new',
      setup: false,
      fromStop: null,
      slot: null,
      pose: '',
      variant: int(5500),
      yaw: PI,
    })
    arrivals++
  }
  function arrive(a, mode, gate, goal) {
    initialize(a, mode, gate)
    goal = openView(goal)
    a.goal = goal
    if (mode !== 'walk') {
      a.wait = vehicles.trip(mode, a.variant, true, a.id, a.height)
      a.visible = false
      a.state = 'ride'
    } else {
      a.street=cityWalk(a,false)
      const [start,...approach]=a.street.route.slice().reverse()
      ;[a.x,a.z]=approach.at(-1)
      if (goal) send(a, goal)
      else {
        // Allow a few more park activities per visit now that walking
        // to and from the city also consumes time on the visitor roster.
        a.events+=3
        const ball =
          current >= 7 && current < 16.5 && a.x < 36 && a.style % 14 === 0 && !guests.some((b) => b.visible && b.sport)
        reserve(
          a,
          ball ? 'ball' : a.style % 10 === 1 && guests.filter((b) => b.visible && b.pet).length < 3 ? 'dog' : 'walk',
        )
      }
      ;[a.x,a.z]=start
      while(actors.some(b=>b!==a && b.visible && dist(a,b)<.89))a.z+=.94
      a.route.unshift(...approach)
      a.yaw=atan2(a.route[0][0]-a.x,a.route[0][1]-a.z)
    }
  }
  function openView(s) {
    if (!nearSeat(s) && (!s?.bench || canSit(s))) return s
    // The viewing reservation is assigned before the group enters the park.
    // Use a nearby standing spot if the player got there first.
    return { ...s, kind: 'stand', bench: false, z: s.z + (s.bench ? -1.38 : 1.12) }
  }
  // Stagger the *groups*, not random individuals. Use a separate draw so
  // a time jump and continuous playback agree on which mats remain.
  function planExit() {
    const draw = rng((seed ^ 0x429ebc) + dayNo)
    party = mats.map(([x, z], i) => ({ x, z, i, since: Infinity, until: Infinity, members: [], attendees: 0 }))
    const order = party.slice()
    for (let i = order.length - 1; i > 0; i--) {
      const j = floor(draw() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    order.forEach((m, j) => {
      const x = m.x
      const size = matInfo(m.i).count
      m.openTime = 7.6 + 1.24 * size
      m.packTime = 4.8 + 0.65 * size + draw() * 0.35
      m.packAt = (j + (j ? draw() * 0.59 : 0)) * 0.5
      m.departAt = m.packAt + m.packTime
      m.packing = 0
      m.exit =
        x > 32
          ? [x > 56 ? 74 : 36.1, 39 + draw() * 8]
          : x > 7
            ? [15.25 + draw() * 1.35, 48 + draw() * 8]
            : x < -31
              ? [-64.2, 22 + 19 * draw()]
              : x < -16
                ? [-42.55 + draw() * 1.21, 45 + draw() * 9]
                : [-15.92 + draw() * 1.32, 48 + draw() * 7]
    })
  }
  function leaveAfter(s, a, mode) {
    if (s?.kind !== 'mat') return mode === 'walk' ? a.style % 35 : a.style % 10
    const m = party[s.mat]
    return m.departAt - (s.first ? 0 : (0.24 + s.place * 0.021) * m.packTime)
  }
  function queue() {
    planExit()
    const points = shuffle([
      ...campers.filter((s) => s.kind !== 'mat'),
      ...campers.filter((s) => s.kind === 'mat' && s.first),
    ])
    const friends = shuffle(campers.filter((s) => s.kind === 'mat' && !s.first))
    const order = points.slice(0, 18).concat(shuffle(points.slice(18).concat(friends.slice(0, 8))), friends.slice(8))
    // Give the farthest transfers the earliest slots and a seat on the east side.
    const express = order
      .filter((s) => s.x > 15)
      .sort((a, b) => b.x - a.x)
      .slice(0, 4)
    order.splice(0, order.length, ...express, ...order.filter((s) => !express.includes(s)))
    // Let a few groups near the café arrive early enough to stop for coffee.
    const early = order.filter((s) => s.first && [11, 12, 4].includes(s.mat))
    const restOrder = order.filter((s) => !early.includes(s))
    order.splice(0, order.length, ...restOrder.slice(0, 5), ...early, ...restOrder.slice(5))
    const crowd = shuffle([...evening])
    festivalOrder = order.map((s, i) => {
      const a = crowd.splice(
        max(
          0,
          crowd.findIndex((a) =>
            early.includes(s) ? !a.child && a.kimono >= 0 : !(a.child && (s.kind === 'rail' || s.bench || s.first)),
          ),
        ),
        1,
      )[0]
      if (s.first) party[s.mat].host = a
      const mode = i < 4 || early.includes(s) ? 'bus' : 'walk'
      const gate =
        s.x > 32
          ? [s.x > 56 ? 74 : 36.1, 37 + random() * 7]
          : s.x > 10
            ? [15.65, 43 + random() * 8]
            : s.x > -20
              ? pick([
                  [-43, 42 + random() * 6],
                  [15.57, 43 + random() * 5],
                  [-15.28, 50],
                ])
              : i % 3 === 0
                ? [-43, 42 + random() * 9]
                : [-62, 24 + random() * 15]
      // Start the city-side walks early enough for the whole party to
      // reach its mat before the first firework.
      return { s, a, gate, mode, at: 16.55 + (1.1 * (i + random() * 0.72)) / audienceSize }
    })
    names.households(festivalOrder)
  }
  function setup(hour) {
    game = null
    vehicles.reset()
    taken.clear()
    activePhoto = null
    walkers = []
    emitted = 0
    queue()
    shows = false
    nextCafe = clock
    for (const a of actors) {
      a.state = 'off'
      a.visible = false
      a.slot = null
      a.matSeat = null
      a.outing = null
      a.order = null
      a.goods = null
      a.seat = 0
      a.hand = ''
      a.pose = ''
      a.waitingForFriend = false
      a.walk = 0
      a.lastUsed = -1
    }
    const list = shuffle(guests.slice(1).filter((a) => !a.child && a.pack < 0))
    const waiting = shuffle(guests.filter((a) => !list.includes(a) && a.id !== 0))
    const take = () => list.shift() || waiting.shift()
    const locals = new Map()
    if (!quietHours(hour)) {
      regulars.forEach((a,i) => {
        if (!i && !welcomes(counter,hour)) return
        if (list.includes(a)) {
          list.splice(list.indexOf(a),1)
          locals.set(i,a)
        }
      })
    }
    const regular = i => locals.get(i) || take()
    function place(a, s, hand = '', d) {
      if (nearSeat(s)) return
      initialize(a, 'walk', pick(gates))
      start(a, s, hand, d, true)
      a.events = 1 + int(4)
    }
    const night = hour >= 16.55 && hour < 23
    const quiet = quietHours(hour)
    const count = guestTarget(hour)
    nextExit = clock + 1
    photoDue = clock + 12
    if (photoHours(hour) && hour < 19) {
      const guest = list.findIndex((a) => a.female && a.hat < 0)
      const spot = locations().find(
        (s) => !rest.slice(night ? 3 : 0, night ? 7 : 4).some((t) => dist(s.photo, t) < 0.9 || dist(s.pose, t) < 0.9),
      )
      if (spot) bookPair(guest >= 0 && seed % 4 > 0 ? list.splice(guest, 1)[0] : guests[0], take(), spot, place)
    }
    if (quiet) {
      // Keep isolated walkers, not the daytime groups at every bench and
      // counter. Leave the waterfront seating clear of the packing parties.
      const spots = shuffle([rail[0], rail[10], rail[6], seats[5][0], seats[8][1], seats[6][0]])
      for (const spot of spots.slice(0, floor(count / 2)))
        if (!occupied(spot)) place(take(), spot, '', 26 + random() * 33)
      if (welcomes(counter, hour)) place(take(), counter, '', 10)
    } else {
      rail.slice(0, 2).forEach((s, i) => {
        const a = take()
        place(a, night ? rail[i + 4] : s, '', 16 + i * 6)
        if (!i) a.routine = 'photographer'
      })
      const table = pick(cards),
        duration = 59 + random() * 23
      const players = []
      table.forEach((s, i) => {
        const a = take()
        if (i && hour >= 6.2 && hour < 19.5) {
          place(a, s, 'cards', duration)
          players.push(a)
        } else place(a, rail[8 + i], '', 24 + i * 3)
      })
      if (players.length) deal(players, clock + duration)
      for (const [i, h] of [
        [night ? 5 : 0, 'book'],
        [night ? 6 : 3, 'phone'],
        [2, 'talk'],
      ])
        for (const [j,s] of seats[i].entries()) {
          const a = h==='talk' ? regular(j+1) : h==='phone' ? regular(j+3) : take()
          if (a.regular==='date' && j && !nearSeat(s)) {
            initialize(a,'walk',pick(gates))
            a.x=s.x+5.4; a.z=s.z-2
            send(a,s,'talk',29)
          } else place(a,s,h,19+random()*18)
          if (a.regular && a.visible) a.routine = a.regular
        }
      place(take(), seats[1][0], 'dog', 24)
      if (welcomes(counter, hour)) {
        for (const s of tea[0]) place(take(), s, 'coffee', 25 + random() * 14)
        const commuter = regular(0)
        if (hour>=16 && !occupied(seats[4][1])) {
          place(commuter,seats[4][1],'phone',38)
          place(take(),counter,'',12)
        } else {
          place(commuter,counter,'',12)
          commuter.routine = 'commuter'
        }
        for (let i=0;i<2;i++) {
          const a = take()
          place(a,{kind:'rest',inside:true,x:47.05,z:25.8-i*0.86,yaw:-0.23,travel:true},i ? 'phone':'',12+i*11)
          a.routine='queue'
        }
      }
      market.forEach((s, i) => {
        if (welcomes(s, hour)) place(take(), s, '', 9 + i * 2)
      })
      if (hour >= 17.5)
        for (const s of shuffle(tills.slice(4).filter((s) => welcomes(s, hour))).slice(0, 3))
          place(take(), s, '', 10 + random() * 4)
      for (const [i, r] of ['water', 'music', '', 'news'].entries()) place(take(), rest[i + (night ? 3 : 0)], r)
    }
    const movement = shuffle([...waiting, ...list].filter((a) => !quiet || !a.child))
    nextWind=clock+7
    nextPause=clock+7
    staff[3].spill = null
    let n = guests.filter((a) => a.visible).length
    const walk = ['dog', 'jog', 'ball', 'umbrella', 'walk', 'jog', 'umbrella', 'walk', 'umbrella', 'jog', 'umbrella', 'walk']
    for (let j = 0; n < count; n++, j++) {
      const a = movement.pop()
      initialize(a, !quiet && j < 5 ? ['walk', 'bike', 'taxi', 'bus', 'car'][j] : 'walk', pick(gates))
      ;[a.x, a.z] = passage[[2, 7, 10, 5, 11, 9, 6, 8, 1, 15, 16, 0, 3, 4, 12, 13, 14, 17, 18][j % passage.length]]
      reserve(a, quiet ? (j === 1 ? 'dog' : 'walk') : walk[j % walk.length])
      if (quiet && !j && (hour<6 || hour>=22.5)) {
        a.cleaner = true
        a.routine='sweep'
        gesture(a,'',Infinity)
      }
    }
    for (let i = 0; i < staff.length; i++) {
      const s = staff[i],
        shop = shops[i]
      start(s, { x: shop.x, z: shop.till[1], kind: 'clerk', yaw: PI, cafe: shop.cafe }, '', Infinity, true)
      s.gait = walkingStyle(s)
      openShop(s, shop, clock)
      if (!s.schedule) shiftPlan(s, parks)
      s.shift = null
      runShift(s, hour * 60, clock, 0)
    }
    if (night) {
      for (const b of festivalOrder) {
        if (b.at > hour) break
        emitted++
        if ((hour - finale) * 60 >= leaveAfter(b.s, b.a, b.mode)) continue
        if (hour - b.at < 0.24 && hour < 19.25) arrive(b.a, 'walk', b.gate, b.s)
        else {
          initialize(b.a, b.mode, b.gate)
          start(b.a, openView(b.s), '', Infinity, true)
        }
      }
    }
    if (hour >= 17.5 && hour < 19.6) visitCafe(true)
    if (!night && !quiet) {
      for (const mode of ['bus', 'bus', 'bike']) {
        const a = movement.find((a) => a.state === 'off' && !a.child)
        if (a) arrive(a, mode, pick(gates))
      }
    }
    if (hour >= 6 && hour < 22.5) vehicles.parking?.populate(guests, hour)
    nextGuest = clock + 2
    nextGame = clock + 70 + random() * 45
    match = null
    // Seat the long-stay readers after the festival and terrace guests.
    // The two aisle seats are kept available for orders and short visits.
    if (welcomes(counter, hour)) {
      for (const [s, hand] of [[tea[3][0], 'book'], [tea[4][1], 'laptop']]) {
        const spot = occupied(s) ? indoorChairs.find((c) => !occupied(c)) : s
        const guest = movement.find((a) => available(a) && !a.child && a.pack < 0)
        if (spot && guest) place(guest, spot, hand, 49 + random() * 24)
      }
    }
  }
  let nextCafe = 0, nextWind = 0, nextPause = 0, gull = null
  function remark(a,text,wait=0) {
    a.remark = {text,after:clock+wait,until:clock+wait+3.5}
  }
  function routineStep(a) {
    // Every stop goes through the normal path and seat reservation system.
    const task = a.routine
    a.routine=null
    if (task==='queue' && welcomes(counter,current)) {
      if (occupied(counter)) {
        a.routine=task
        a.end=clock+1
      } else send(a,counter,'',9)
      return true
    }
    if (task==='commuter' && !occupied(seats[4][1])) {
      a.carryUntil=clock+38
      send(a,seats[4][1],'carry',21)
      return true
    }
    if (task==='photographer') {
      const view = rail.find(s => !occupied(s) && s.x>10 && dist(s,a)>6 && dist(s,a)<34)
      if (view) {
        send(a,view,'fireCam',15)
        return true
      }
    }
    if (task==='retired') {
      const partner=regulars.find(b => b!==a && b.regular==='retired')
      if (partner?.routine===task && partner.pose==='sit' && dist(a,partner)<1.6) {
        for (const friend of [a,partner]) {
          const x=55+friend.slot.side*0.57
          send(friend,{kind:'walk',travel:true,x,z:9.55,pace:1.04,yaw:PI},'',2)
        }
        return true
      }
    }
    if (task==='sweep' && quietHours(current) && a.errand++<3) {
      a.routine=task
      send(a,{kind:'walk',travel:true,x:a.x<28?36:14,z:10.35,pace:0.74,yaw:PI},'',4)
      gesture(a,'',Infinity)
      return true
    }
    a.cleaner=false
    if (task==='child') {
      const adult = a.guardian
      if (adult?.visible && adult.generation===a.parentVisit) {
        remark(adult,'别跑到水边去，回来啦！')
        gesture(adult,'wave',2.4)
        send(a,{kind:'walk',travel:true,x:adult.x,z:adult.z-1.7,pace:1.9,yaw:0},'',3)
        return true
      }
    }
    return false
  }
  function moments(h) {
    const cafe=staff[3], sale=cafe.serving
    if (sale?.stage==='received' && !sale.spillChecked) {
      sale.spillChecked=true
      if (cafe.visits%4===1) cafe.spill={start:clock}
    }
    if (cafe.spill) {
      const spill=cafe.spill
      if (!cafe.onDuty || clock-spill.start>9 || clock-spill.wiping>2.3) cafe.spill=null
      else if (!sale && hypot(cafe.x-46.56,cafe.z-27.86)<0.2) {
        if (!spill.wiping) {
          spill.wiping=clock
          remark(cafe,'洒了一点，等我擦一下。')
        }
        cafe.hand='wipe'
        cafe.duty='wipe'
      }
    }
    for (const a of regulars) {
      if (!a.visible || a.state!=='event' || a.met) continue
      const age=clock-a.start
      if (a.routine==='date' && age>1.4) {
        const b=regulars.find(b => b!==a && b.routine==='date' && b.visible)
        if (b?.state==='event' && dist(a,b)<1.5) {
          a.met=b.met=true
          const [first,late]=a.start<b.start?[a,b]:[b,a]
          remark(first,'你说五分钟，我都看了三趟船了。')
          remark(late,'对不起，给你买冰淇淋排了好久。',3.6)
          gesture(first,'talk',4)
          gesture(late,'talk',8)
        }
      }
      if (a.routine==='retired' && age>3) {
        a.met=true
        if (a===regulars[1]) remark(a,'这条长椅，咱们坐了多少年了？')
        else remark(a,'明天还是这个点出来散步吧。',4)
      }
    }
    if (clock<nextPause) return
    nextPause=clock+1.3
    const moving=guests.filter(a=>a.visible && !a.rise && !a.slot?.pair && !a.order && !a.goods &&
      a.state==='move' && a.x<74 && a.x>-61 && a.z>2 && a.z<15 && a.walk>0.65 && !a.routine)
    for (const a of moving) {
      if (a.pet && !(a.petUntil>clock) && clock>(a.sniff||0)) {
        const dog=guests.find(b=>b!==a && b.pet && b.visible && dist(a,b)<2.8)
        if (dog || a.style%3===0) {
          a.sniff=clock+31
          a.petUntil=clock+2.6
          a.petX=dog?.x ?? a.x+1
          a.petZ=dog?.z ?? a.z
          remark(a,dog?'你们俩又碰到啦。':'好啦，再闻一会儿就走哦。')
        }
      }
      if (a.hat>=0 && a.pose==='walk' && clock>nextWind && !a.hand && !a.slot?.shop && a.route.length &&
          hypot(a.route[0][0]-a.x,a.route[0][1]-a.z)>6) {
        a.gust={start:clock,x:a.x,z:a.z,yaw:a.yaw}
        nextWind=clock+51+(a.style%48)
        remark(a,'哎，我的帽子！')
      }
      if (!a.child && a.pose==='walk' && !a.hand && !a.gust && !a.met && a.style%4===1 && !quietHours(h)) {
        const other=guests.find(b=>b!==a && b.visible && b.state==='event' && !b.child && b.pose==='sit' && dist(a,b)<3.3)
        if (other) {
          a.met=true
          a.conversation={start:clock,end:clock+5.8,x:other.x,z:other.z,pitch:-0.12}
          other.lookAt={yaw:atan2(a.x-other.x,a.z-other.z),pitch:0.24,until:clock+6}
          remark(a,'请问去港塔走哪边？')
          remark(other,'沿着海边走，过了咖啡厅就能看见。',3.2)
          gesture(a,'phone',5)
        }
      }
    }
    if (h>7 && h<17 && (!gull || clock-gull.start>33)) {
      const kid=moving.find(a=>a.child && a.pose==='walk' && !a.pet && a.x>22 && a.x<60)
      const adult=guests.find(a=>a.visible && a.pose==='sit' && !a.pet && !a.goods && !a.routine && a.end-clock>10 && kid && dist(a,kid)<11)
      if (adult && kid) {
        const x=kid.x+4,z=6
        if (router.valid(x,z)) {
          gull={x,z,start:clock}
          kid.routine='child'; kid.guardian=adult; kid.parentVisit=adult.generation
          remark(kid,'那只海鸥在等我！')
          send(kid,{kind:'walk',travel:true,x,z,pace:2.3,yaw:PI},'',0.45)
        }
      }
    }
  }
  function visitCafe(instant = false) {
    if (!trading(counter.shop, current) || (!instant && occupied(counter))) return
    const chair = indoorChairs.find((s) => !occupied(s))
    if (!chair || evening.filter((a) => a.outing?.cafe).length >= 2 || evening.filter((a) => a.outing).length >= 15)
      return
    const near = evening.filter((a) => {
      if (
        a.child ||
        a.kimono < 0 ||
        a.visitedCafe ||
        a.pose !== 'mat' ||
        a.outing ||
        a.goods ||
        a.seat < 0.99 ||
        (!instant && clock - a.start < 8)
      )
        return false
      const m = party[a.matSeat.mat]
      return clock - m.since >= m.openTime && m.attendees === m.members.length && dist(a, counter) < 29
    })
    const a = near.sort((a, b) => dist(a, counter) - dist(b, counter))[0]
    if (!a) return
    const m = party[a.matSeat.mat]
    m.members = m.members.filter((b) => b !== a)
    a.visitedCafe = true
    a.wantsBreak = false
    a.outing = instant ? chair : counter
    if (instant) {
      free(a)
      a.goods = 'latte'
      a.boughtAt = clock - 5
      a.carryUntil = clock + 18
      start(a, chair, 'carry', 14 + (a.style % 6), true)
    } else send(a, counter, '', 9)
    nextCafe = clock + 14
  }
  let portraitIndex = seed % 20
  function beginSession(seconds) {
    activePhoto.until = min((activePhoto.first ?? clock) + 28, clock + seconds)
    portraitIndex = (portraitIndex + 7) % 20
    for (const a of activePhoto) {
      a.end = activePhoto.until
      a.waitingForFriend = false
      a.handStart = clock
      a.hand = ''
      a.photoAge = 0
      a.photoPose = portraitIndex
      a.shutterStart = clock
    }
  }
  function step(a, dt) {
    if (a.gust && clock-a.gust.start>2.65) a.gust=null
    if (tooDarkToRead(a, a.hand, current)) gesture(a, '', 3 + (a.style % 4))
    // A willing passer-by can stop to chat. Never delay a crossing, a
    // boarding, a timed group action or a transition on/off the seat.
    if (a.kind === 'guest' && a.x < 82 && !a.rise && !a.slot?.pair &&
        (a.conversation?.end > clock || (a.pet && a.petUntil > clock))) {
      if ((a.state === 'move' || a.state === 'leave') && (a.pose === 'walk' || a.pose === 'dog')) {
        a.walk = max(0, a.walk - dt * 6)
        a.vx = a.vz = 0
        return
      }
      if (a.state === 'event' && ['sit','rail','rest','dog','walk'].includes(a.pose) && a.end < clock + .3)
        a.end = clock + .3
    }
    if (a.pose === 'umbrella' && !sunshadeHours(current)) {
      // The destination belongs to this walk. Keep its route and walking phase
      // when putting the parasol away, including on the last step of the trip.
      a.pose = 'walk'
      a.slot.kind = 'walk'
      gesture(a, '', Infinity)
    }
    if (a.goods && a.carryUntil <= clock) {
      a.goods = null
      if (a.hand === 'carry') gesture(a, '', 3)
    }
    if (a.slot?.shop || a.slot?.chair) {
      const store = a.slot.shop || counter.shop
      const remaining = store.close - current * 60
      // Don't seat or queue a late arrival. Finish orders already being made,
      // then allow enough time to clear the aisle before the doors slide shut.
      if (!trading(store, current) || (remaining < (a.slot.chair ? 12 : 13) && !a.order)) {
        // A cancelled reservation is not the guest's current position. In
        // particular, don't reverse the indoor route from outside the café.
        if (a.state === 'move' && (!store.cafe || a.z < 22.24 || a.x < 42.4 || a.x > 50.65 || a.z > 29.55)) free(a)
        return a.outing ? send(a, a.matSeat) : reserve(a, 'walk')
      }
    }
    if (a.state === 'ride' && a.arrival === 'driver') {
      if (!vehicles.parking.parked(a.id)) return
      a.visible = true
      a.fromStop = vehicles.parking.path(a.id)[0]
      ;[a.x, a.z] = a.fromStop
      a.yaw = -PI / 2
      reserve(a, 'walk')
    } else if (a.state === 'ride' || a.state === 'pickup') {
      if (a.state === 'pickup') lineUp(a, dt)
      a.wait = vehicles.remaining?.(a.id) ?? a.wait - dt
      if (a.wait > 0) return
      if (a.state === 'pickup') return off(a)
      a.visible = true
      a.fromStop = stops[a.arrival]
      ;[a.x, a.z] = a.fromStop
      // Step off on the park side, opposite the line waiting to mount.
      if (a.arrival === 'bike') {
        a.x -= 0.76
        a.z -= 0.43
      }
      a.yaw = a.arrival === 'bike' ? -PI / 2 : PI * 0.58
      if (a.goal) send(a, a.goal)
      else reserve(a, 'walk')
    }
    if (a.state === 'move' || a.state === 'leave') {
      a.seat = max(0, a.seat - dt * 1.65)
      if (a.seat > 0) return
      if (a.rise?.bench) a.z -= 0.416
      if (a.rise?.chair) a.z -= 0.33
      a.rise = null
      // Dense groups can occupy a narrow corner of a planned route for a
      // while. Re-route to the same destination without skipping its approach.
      if (clock > a.recheck && a.x < 78 && a.z < 17 && a.kind === 'festival') {
        if (hypot(a.x - a.previousX, a.z - a.previousZ) < 1.15) {
          const end = a.state === 'leave' ? a.street?.route[0] || a.route.at(-1) : approach(a.slot)[0] || [a.slot.x, a.slot.z]
          const last = a.state === 'leave' ? a.street?.route.slice(1) || [] : !approach(a.slot).length ? [] : [[a.slot.x, a.slot.z]]
          if (a.state !== 'leave' || a.arrival === 'walk') {
            const occupied = walkers.filter((b) => b !== a && dist(a, b) < 5 && hypot(b.x - end[0], b.z - end[1]) > 1)
            const reroute = footpaths(
              summerBlocks.concat(occupied.map((b) => [b.x - 0.53, b.x + 0.53, b.z - 0.53, b.z + 0.53])),
            )
            a.route = reroute.path(a.x, a.z, ...end).concat(last)
            a.stall = 0
          }
        }
        a.previousX = a.x
        a.previousZ = a.z
        a.recheck = clock + 3
      }
      const [targetX, z] = a.route[0],
        x = a.street && z > 85 ? streetX(targetX,z,a.street) : targetX,
        dx = x - a.x,
        dz = z - a.z,
        D = hypot(dx, dz)
      if (a.state === 'leave' && a.arrival === 'walk' && a.route.length === 1 && D < 1.08 && a.z > 161) return off(a)
      const pace = a.slot?.pace ?? a.gait.pace
      const headingHome = a.state === 'leave' && current >= finale
      a.hurrying = a.state==='leave' && a.arrival==='bus' && a.x>69 && a.x<93 && !a.child && !a.pet
      const speed = a.pose === 'jog' || a.hurrying || a.gust ? 2.27 + 0.18 * a.gait.lane : a.street && a.z > 25 ?
        max(pace,(headingHome ? 1.71 : 1.56)+.08*a.gait.lane+.21*clamp((a.z-85)/36)) : pace
      const turn = delta(atan2(dx, dz), a.yaw)
      a.yaw += turn * min(dt * 8, 1)
      const kerb =
        a.z > 24 && a.z < 29 && ((dx > 0 && a.x > 95.3 && a.x < 95.85) || (dx < 0 && x < 103.2 && a.x > 102.62))
      a.waitTraffic = kerb && !!vehicles.blocked?.(a, dx > 0)
      if (a.waitTraffic) {
        a.walk = a.vx = a.vz = 0
        return
      }
      if (a.state === 'leave' && a.arrival !== 'walk' && a.arrival !== 'driver' && a.route.length <= 2) {
        const n = walkers.filter((b) => b.state === 'pickup' && b.arrival === a.arrival).length
        if (a.arrival === 'bike' ? a.x > 108.48 - 0.9 * n : a.x > 104 && a.z > stops[a.arrival][1] - 0.917 * n - 1.07) {
          a.route = []
          a.state = 'pickup'
          a.pose = 'wait'
          a.wait = vehicles.trip(a.arrival, a.variant, false, a.id, a.height)
          a.vx = a.vz = 0
          lineUp(a, dt)
          return
        }
      }
      const reached = D < 0.035 || avoid(a, walkers, router, dx / D, dz / D, D, speed * (Math.abs(turn) > 1.16 ? 0.43 : a.slowUntil>clock ? 0.51 : 1), dt)
      if (a.street && a.z>85) a.x=streetX(a.x,a.z,a.street)
      if (reached) {
        a.x = x
        a.z = z
        a.route.shift()
        if (!a.route.length) {
          if (a.state === 'leave') {
            if (a.arrival === 'walk') return off(a)
            if (a.arrival === 'driver') {
              vehicles.parking.depart(a.id)
              return off(a)
            }
            a.state = 'pickup'
            a.pose = 'wait'
            a.walk = 0
            a.wait = vehicles.trip(a.arrival, a.variant, false, a.id, a.height)
            lineUp(a, dt)
          } else start(a, a.slot, a.nextHand, a.duration)
        }
      }
    } else if (a.state === 'event') {
      const wish =
        shows && a.slot.look != null && !a.slot.bench ? a.slot.yaw + delta(a.slot.look, a.slot.yaw) * 0.68 : a.slot.yaw
      a.yaw += delta(wish, a.yaw) * min(dt * (a.pose === 'mat' ? 0.97 : 7), 1)
      if (a.pose === 'photo' || a.pose === 'pose') a.photoAge = clock - (a.shutterStart ?? clock)
      if (a.resting) a.seat = min(1, a.seat + dt * 1.28)
      if (a.pose === 'cards') updateHand(a)
      if (a.kind === 'festival') {
        if (current < 16) return leave(a)
        if (current >= finale && !a.outing) {
          const elapsed = (current - finale) * 60
          if (a.matSeat) {
            const m = party[a.matSeat.mat]
            if (m.members.length < m.attendees) {
              // Wait for the member coming back with refreshments.
              m.packAt = max(m.packAt, elapsed)
              m.departAt = m.packAt + m.packTime
            }
            if (elapsed + 1e-7 >= leaveAfter(a.slot, a, a.arrival)) return leave(a)
            if (elapsed >= m.packAt) {
              m.packing = clamp((elapsed - m.packAt) / (m.departAt - m.packAt))
              a.goods = null
              // Companions clear the fabric first. The carrier stands with
              // the closed bag once the last things have gone back inside.
              a.seat = clamp((leaveAfter(a.slot, a, a.arrival) - elapsed) * 1.48)
              const task = m.host === a ? 'unpack' : ''
              if (a.hand !== task) gesture(a, task, Infinity)
              return
            }
          } else if (elapsed >= leaveAfter(a.slot, a, a.arrival)) return leave(a)
          if (a.hand === 'fireCam') gesture(a, '', 3)
        }
        if (a.outing) {
          if (clock >= a.end) {
            if (a.pose === 'order' && a.goods === 'latte') {
              const chair = indoorChairs.find((s) => !occupied(s))
              if (chair) {
                a.outing = chair
                return send(a, chair, 'carry', 13 + (a.style % 6))
              }
            }
            send(a, a.matSeat, '', Infinity)
          }
          return
        }
        if (a.pose === 'mat') {
          const m = party[a.slot.mat]
          const age = clock - m.since
          // A friend may overtake the carrier on the way here. Wait on
          // foot until the cloth is open and the owner can put things out.
          if (age < m.openTime) {
            if (a === m.host) {
              a.seat = clamp(age / (m.openTime * 0.092))
              if (a.hand !== 'unpack') gesture(a, 'unpack', m.openTime - age)
            } else {
              a.seat = clamp((age - m.openTime * 0.31) * 1.28)
              if (a.hand) gesture(a, '', 2)
            }
            return
          }
          a.setup = false
        }
        if (a.pose === 'mat' && a.wantsBreak && clock > a.exploreAt) {
          const m = party[a.slot.mat]
          const filmBreak = current > 20.12 && current < 20.5 && a.style % 3 === 1
          const waiting = evening.filter((b) => b.outing).length
          if ((current < 18.81 || filmBreak) && waiting < (filmBreak ? 8 : 15) && m.attendees === m.members.length) {
            const candidates = (filmBreak ? rest : [...tills, ...rest]).filter(
              (s) =>
                !occupied(s) &&
                !s.cafe &&
                (!s.shop || welcomes(s, current, dist(a, s))) &&
                dist(a, s) < (filmBreak ? 11 : 23) &&
                dist(a, s) > 3 &&
                router.valid(s.x, s.z) &&
                // A close spot on the other side of several blankets can
                // mean a very long detour. Make a film break truly short.
                (!filmBreak || router.path(...a.matSeat.entry, s.x, s.z).length <= 3) &&
                !(a.x < -12 && a.z > 20 && s.z < 18 && a.x > -57) &&
                (s.shop || !mats.some(([x, z]) => hypot(s.x - x, s.z - z) < 2.24)),
            )
            const next = chooseSite(a, candidates, random, current)
            if (next) {
              m.members = m.members.filter((b) => b !== a)
              a.outing = next
              a.wantsBreak = false
              return send(
                a,
                next,
                next.shop ? '' : pick(['phone', 'water', 'fireCam', 'fan']),
                next.shop ? 9 : 5 + random() * 5,
              )
            }
          }
          a.exploreAt = clock + 3 + random() * 5
        }
        if (a.handEnd < clock || a.hand === 'unpack' || (shows && a.hand === 'friend')) {
          if (a.pose === 'mat') {
            const m = party[a.slot.mat]
            let act = pastime(a, shows ? viewing : deck)
            if (act === 'friend') {
              const friend = pick(
                m.members.filter(
                  (b) =>
                    b !== a &&
                    !b.goods &&
                    b.hand !== 'unpack' &&
                    Math.abs(delta(atan2(b.x - a.x, b.z - a.z), a.yaw)) < 1.67,
                ),
              )
              if (!friend) act = ''
              else {
                a.turnTo = atan2(friend.x - a.x, friend.z - a.z)
                friend.turnTo = a.turnTo + PI
                gesture(friend, 'wave', 4)
              }
            }
            gesture(a, act)
          } else gesture(a, shows ? pick(['', '', '', 'fireCam', 'fan']) : pastime(a))
        }
      } else if (a.kind === 'guest') {
        if (a.end <= clock) return reserve(a)
        if (a.handEnd < clock && ['sit', 'rest', 'rail', 'coffee'].includes(a.pose)) {
          if (a.hand && a.hand !== 'dog') gesture(a, '', 2 + random() * 6)
          else if (!a.hand) {
            if (a.pose === 'coffee' && a.slot.inside && !a.goods && a.end - clock > 7) {
              // Guests decide what to take out once they have sat down
              // and put away their cup. Use a separate choice per visit.
              const choice = (a.style + a.generation + floor(a.start)) % 5
              if (a.personality === 'quiet' || a.personality === 'artistic' || choice === 0)
                return gesture(a, 'book', a.end - clock)
              if (a.personality === 'thoughtful' || a.personality === 'curious' || choice === 1)
                return gesture(a, 'laptop', a.end - clock)
            }
            gesture(a, a.pose === 'coffee' ? 'coffee' : pastime(a))
          }
        }
      }
    }
  }
  function advance(dt, h) {
    clock += dt
    if (current > 23 && h < 1) {
      dayNo++
      queue()
      emitted = 0
      nextCafe = clock
    }
    const minutes = ((h - current + 24) % 24) * 60
    current = h
    router = h >= 16.55 && h < 22.85 ? summer : parks
    if (activePhoto) {
      if (!photoHours(h) || (!activePhoto.until && clock >= activePhoto.deadline)) cancelPair()
      else if (activePhoto.review) {
        if (!activePhoto.viewing && activePhoto[0].state === 'event') {
          activePhoto.viewing = true
          activePhoto.until = clock + 3.5 + scenic() * 3
        }
        if (clock >= activePhoto.until) finishPair()
      } else if (activePhoto.until <= clock) review()
    }
    for (const a of staff) runShift(a, h * 60, clock, minutes)
    counterService(staff, walkers, player, clock, dt, h)
    moments(h)
    if (h >= 16.55 && h < 20)
      while (emitted < audienceSize && festivalOrder[emitted].at <= h) {
        const b = festivalOrder[emitted++]
        arrive(b.a, b.mode, b.gate, b.s)
      }
    walkers = actors.filter((a) => a.visible)
    // Use the same clearance and sidesteps as for a resting visitor.
    // These proxies are never added to the census or assigned activities.
    if (player) walkers.push({ x: player.x, z: player.z, vx: 0, vz: 0, walk: 0, kind: 'player' })
    for (const b of vehicles?.rentals || []) {
      if (b.rack || b.ridden) continue
      const p = b.root.position
      walkers.push({ x: p.x, z: p.z, vx: 0, vz: 0, walk: 0, kind: 'rental' })
    }
    playCard()
    for (const a of actors) if (a.state !== 'off' && a.kind !== 'staff') step(a, dt)
    if (h >= 16.85 && h < 18.92 && clock >= nextCafe) {
      nextCafe = clock + 1.5
      visitCafe()
    }
    // Visitors can arrive in threes or fill the whole mat.
    if (!game && !match && clock > nextGame && h > 6.2 && h < 18.7) {
      const partners = shuffle(guests.filter(canPlay))
      if (partners.length >= 3) {
        const lawn = pick(cards)
        match = partners.slice(0, gameRandom() < .76 ? 3 : 4)
        matchDeadline = clock + 90
        match.forEach((a, i) => {
          send(a, lawn[i + 4 - match.length], '', Infinity)
          a.events--
        })
      }
      nextGame = clock + 9
    }
    if (match && (h >= 19.5 || h < 6.2 || clock > matchDeadline)) {
      for (const a of match) cancelPlayer(a)
      match = null
    }
    if (match && match.every((a) => a.state === 'event' && a.pose === 'cards' && a.seat >= 1)) {
      const until = clock + 56 + random() * 20
      deal(match, until)
      match = null
      nextGame = until + 20 + random() * 34
    }
    if (activePhoto && !activePhoto.until) {
      const ready = activePhoto.filter((a) => a.state === 'event')
      if (ready.length === 2) beginSession(11 + scenic() * 7)
      else if (ready.length) {
        activePhoto.first ??= clock
        const a = ready[0]
        a.waitingForFriend = true
        if (!a.hand) gesture(a, 'phone', Infinity)
        if (clock - activePhoto.first > 9) cancelPair()
      }
    }
    const n = guests.filter((a) => a.visible).length,
      pending = guests.filter((a) => a.state === 'ride').length
    const target = guestTarget(h)
    const quiet = quietHours(h)
    if (h >= finale && clock >= nextExit) {
      // A walk from the waterfront to the park edge takes about one game
      // hour. Release a single guest at a time, then let them walk all the
      // way to their street, vehicle or stop, even after midnight.
      const staying = guests.filter((a) => a.state === 'event' || a.state === 'move')
      if (staying.length + pending > guestTarget((h + 0.9) % 24)) {
        const eligible = staying.filter((a) =>
          !a.rise && !a.order && !a.slot?.chair && !a.slot?.shop && !a.slot?.pair && !a.waitTraffic &&
          !(a.conversation?.end > clock || a.petUntil > clock) && a.x < 85 && a.z < 85)
        const a = eligible.find((a) => a.child) || pick(eligible)
        if (a) {
          if (a.state === 'move') free(a)
          leave(a)
          nextExit = clock + 1.5 + random() * 1.7
        }
      }
    }
    if (h >= 6 && h < finale && n + pending < target + (quiet ? 0 : 3) && vehicles.parking?.wants(h)) {
      const owner = guests.find((a) => !a.child && a.pack < 0 && a.id !== 0 && available(a))
      if (owner) {
        initialize(owner, 'driver', null)
        owner.goal = null
        owner.state = 'ride'
        owner.visible = false
        owner.events = 2 + int(3)
        vehicles.parking.arrive(owner)
      }
    }
    if (n < target + 1 && clock >= nextGuest && n + pending < target + (quiet ? 0 : shows ? 1 : 3)) {
      const free = shuffle(guests.filter((a) => available(a) && (!quiet || !a.child))).sort((a, b) => a.lastUsed - b.lastUsed)
      if (free.length) {
        const a = free[0],
          mode = n <= target - 1 || pending > 2 ? 'walk' : pick(['walk', 'bike', 'car', 'taxi', 'bus'])
        arrive(a, mode, pick(gates))
        nextGuest = clock + (quiet ? 1.65 : 1.75 + random() * 3)
      }
    }
    while (!quiet && guests.filter((a) => a.visible).length < target) {
      const a = pick(guests.filter(available))
      if (!a) break
      arrive(a, 'walk', pick(gates))
    }
    const on =
      h >= 20 && h < finale && evening.filter((a) => a.state === 'event' && !a.outing).length >= audienceSize * 0.86
    if (!shows && on)
      for (const a of evening)
        if (a.state === 'event' && !a.outing && !a.goods) gesture(a, pastime(a, viewing), 3 + random() * 10)
    shows = on
  }
  function update(state, dt) {
    if (state.seek !== seek) {
      // A scheduled wake can skip midnight entirely. Manual clock edits
      // still preview the current day, even when dragging backwards.
      if (state.overnight) dayNo++
      seek = state.seek
      current = state.hour
      router = current >= 16.55 && current < 22.85 ? summer : parks
      setup(current)
    }
    const start = current,
      span = (state.hour - start + 24) % 24,
      steps = max(1, Math.ceil(dt / 0.12))
    for (let j = 1; j <= steps; j++) {
      vehicles.step?.(dt / steps)
      advance(dt / steps, (start + (span * j) / steps) % 24)
    }
    for (const a of actors)
      if (a.kind !== 'staff') {
        a.bike = vehicles.rider(a.id)
        a.cabin = vehicles.cabin?.(a.id)
        a.attention = a.visible ? harborFocus(a, state, shows) : null
        if (a.lookAt?.until > clock) a.attention = a.lookAt
        const looking = (a.conversation?.end > clock || a.attention) && !a.bike && !a.cabin
        a.glance = (a.glance || 0) + (Number(!!looking) - (a.glance || 0)) * min(1, dt * 5)
        if (looking) {
          const reply = a.conversation?.end > clock
          const angle = reply ? atan2(a.conversation.x - a.x, a.conversation.z - a.z) : a.attention.yaw
          a.lookAngle = delta(angle, a.yaw)
          a.lookUp = reply ? a.conversation.pitch : a.attention.pitch
        }
      }
  }
  function snapshot() {
    const visible = actors.filter((a) => a.visible && a.kind !== 'staff')
    const active = visible.filter((a) => !leftPark(a))
    return {
      seed,
      day: dayNo,
      hour: current,
      visitors: active.length,
      cityBound: visible.length - active.length,
      watching: shows ? evening.filter((a) => a.state === 'event' && !a.outing).length : 0,
      kimono: active.filter((a) => a.kimono >= 0).length,
      settled: evening.filter((a) => a.state === 'event' && !a.outing).length,
      arrivals,
      departures,
      actions,
      staff: staff.filter((a) => a.visible).length,
      roles: active.reduce((o, a) => {
        const k = a.hand || a.pose
        o[k] = (o[k] || 0) + 1
        return o
      }, {}),
    }
  }
  return {
    actors,
    drivers,
    birds,
    registerDriver(a) {
      names.assign(a)
      drivers.push(a)
    },
    registerGull(head) {
      birds.push({ head, displayName: names.gull() })
    },
    sites,
    benchSeat,
    benchNeighbor,
    canSit,
    setPlayerSeat,
    seed,
    init(boxes, bus) {
      boxes = boxes.concat(
        [[-58.94, -12.55, 17.34, 20.68]],
        lawns.map(([x, z]) => [x - 1.32, x + 1.32, z - 1.32, z + 1.32]),
      )
      parks = footpaths(boxes)
      summerBlocks = boxes.concat(
        campers.filter((s) => s.kind === 'stand').map(({ x, z }) => [x - 0.55, x + 0.55, z - 0.55, z + 0.55]),
        footprints.map(([x, X, z, Z]) => [x - 0.06, X + 0.06, z - 0.06, Z + 0.06]),
      )
      summer = footpaths(summerBlocks)
      vehicles = bus
    },
    operator: (i) => vehicles?.operator?.(i),
    setPlayer(p) {
      player = p
    },
    update,
    snapshot,
    get time() {
      return clock
    },
    get day() { return dayNo },
    get gull() { return gull },
    get party() {
      return party
    },
    get table() {
      return game
    },
    get show() {
      return shows
    },
  }
}
