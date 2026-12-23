import { MathUtils } from 'three'
import { hotelPoint, insidePoint, lobbyAngle, floors } from './hotel-plan.js'
import { mealAt } from './island-service.js'
import { makeShuttle } from './hotel-shuttle.js'
import { hotelProps } from './hotel-props.js'

const { PI, min, max, sin, cos, atan2, hypot, abs } = Math
const { smoothstep, lerp } = MathUtils
const local = (x, z) => {
  const p = insidePoint(x, z)
  return [p.x, p.z]
}
const garage = [
  local(84.3, -79.06),
  local(89.585, -79.06),
  local(89.585, -85.34),
  local(92.24, -85.34),
  local(92.24, -87.63),
]
// Opposing walkers keep different halves of the two glazed doorways.
const threshold = [
  [4.19, -14.61],
  [4.19, 8.45],
]
const door = [local(86.96, -71.17), [3.63, 14.24], [3.49, 8.45], [3.49, -3.9]]
const exit = [[-3.66, -50.12], [-3.66, -14.61], ...threshold, ...garage]
const enter = (side) => [
  [-4.34, -50.9],
  [side * 4 - 0.34, -50.9],
  [side * 4 - 0.34, -59.77],
]
const checkIn = [
  [5.51, -8.13],
  [7.08, -8.13],
  [7.11, -9.78],
]
const lobby = [
  [4.6, -24.47],
  [4.6, -14],
  [4.21, -8.13],
]
const step = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k

function place(a, u, v, yaw = 0, floor = floors[0]) {
  a.u = u
  a.v = v
  a.floor = floor
  a.yaw = yaw + lobbyAngle
  const p = hotelPoint(u, v)
  a.x = p.x
  a.z = p.z
}
function change(a, activity) {
  a.activity = activity
  a.age = 0
  a.walk = 0
  a.pose = activity === 'eat' ? 'dining' : 'walk'
  a.state = 'event'
  a.hand = ''
  a.serviceWork = null
  if (a.slot) a.slot.chair = a.pose === 'dining'
}
function appear(a, u, v, yaw = 0, floor) {
  a.visible = true
  a.generation++
  a.seat = 0
  a.conversation = null
  place(a, u, v, yaw, floor)
}
function retire(a) {
  change(a, 'away')
  a.cabin = null
  a.seat = 0
  a.visible = false
  a.conversation = null
}
function route(a, activity, points, pace = 1.51) {
  change(a, 'route')
  a.next = activity
  a.pace = pace
  a.route = points
  a.state = 'move'
}
function move(a, h, people) {
  let distance = a.pace * h
  a.walk = 1
  while (a.route.length) {
    const [u, v] = a.route[0]
    const x = u - a.u,
      z = v - a.v,
      d = hypot(x, z)
    const length = min(d, distance)
    if (length > 0) {
      // Leave a step behind the person ahead. At an intersection the one
      // already crossing has priority. Do not pin both actors if they turn.
      if (a.age > 0.06 && a.v < -3 && a.v > -74 && a.floor === floors[0]) {
        const hold = people.some((b) => {
          if (a === b || !b.visible || b.cabin || b.activity !== 'route' || b.floor !== a.floor) return false
          const dx = b.u - a.u,
            dz = b.v - a.v
          if (abs(dx) > 0.86 || abs(dz) > 0.86 || dx * x + dz * z <= 0 || abs(dx * z - dz * x) > 0.49 * d) return false
          const [u, v] = b.route[0],
            facing = dx * (u - b.u) + dz * (v - b.v)
          return facing >= 0 || b.id < a.id
        })
        if (hold && (a.held = (a.held || 0) + h) < 1.13) {
          a.walk = 0
          return
        }
        if (!hold) a.held = 0
      }
      const angle = step(a.yaw - lobbyAngle, atan2(x, z), min(1, 9 * h))
      place(a, a.u + (x * length) / d, a.v + (z * length) / d, angle, a.floor)
      a.step += length * 4.35
    }
    if (distance < d) return
    a.route.shift()
    distance -= d
  }
  if (a.next === 'away') retire(a)
  else change(a, a.next)
}
function turn(a, yaw, h) {
  a.yaw = step(a.yaw, lobbyAngle + yaw, min(1, 7 * h))
}

// Each cover is a reservation, never a random teleport target. On a clock
// seek, seed several tables part-way through a visit. Thereafter every place
// must be vacated and cleaned before the next party can use it.
export function makeHotelService(life, people) {
  const staff = people.filter((a) => a.hotelRole === 'waiter'),
    guests = people.filter((a) => a.cover)
  const [house, arrival, waiting, driver, rider] = people.slice(-5)
  const visitors = [...guests, arrival, waiting]
  const diners = guests.map((a, i) => {
    const { x, z, yaw } = a.cover
    const side = x + sin(yaw) * 0.885 <= 0 ? -1 : 1
    const row = z < -71 ? -73.27 : -66.08
    const chair = [
      [side * 4 - 0.34, row],
      [x, row],
      [x, z + 0.53],
    ]
    const tableX = x + sin(yaw) * 0.495
    const wipe = [
      [side * 4 - 0.34, row],
      [tableX, row],
      [tableX, z + 0.806],
    ]
    const leave = (u) => [
      [u, row + 0.74],
      [side * 4 + 0.34, row + 0.74],
    ]
    return { a, i, side, chair, wipe, leave, food: side < 0 ? 4 : 12, stay: (z < -71 ? 125 : 92) + (i % 5) * 5 }
  })
  let props, buffet, van, last, time, opens, preparing, closing, lastHour, nextLift, nextTrip, shuttles
  function initialize() {
    props = hotelProps(life.visit.group)
    buffet = life.visit.restaurant.foods.filter((item) => item.buffet)
    for (const a of guests) a.plate = props.makePlate()
    for (const a of staff) a.towel = props.towel()
    if (life.vehicles?.makeUnit) van = makeShuttle(life, driver)
  }
  function reset(hour) {
    van?.cancel()
    nextLift = time + 1.8
    nextTrip = time
    shuttles = 0
    for (const a of people) if (!a.desk) retire(a)
    for (const car of life.visit.cars) car.npcCall = false
    for (const m of diners) {
      const { a, i } = m
      a.plate.visible = false
      m.dirty = 0
      m.claimed = false
      m.ready = time
      a.meal = m
      if (!opens || i === 1 || i === 4 || i === 10) continue
      const { x, z, yaw } = a.cover
      appear(a, x, z, yaw)
      change(a, 'eat')
      a.seat = 1
      a.age = i === 7 ? m.stay - 8 : (i * 37) % m.stay
      props.fill(a, buffet[i].sample(mealAt(hour)))
      props.table(a)
    }
    if (opens) {
      const a = guests[4]
      appear(a, 4, -58.21, PI)
      getFood(a)
    }
    for (const a of staff) {
      a.task = null
      a.towel.visible = false
    }
    if (hour >= 6 && hour < 21.8) {
      appear(waiting, 2.23, -4.46, 0.81)
      change(waiting, 'wait')
      appear(arrival, 5.59, -8.13, 1.57)
      route(arrival, 'checkIn', [...checkIn])
    }
  }
  function getFood(a) {
    const { side } = a.meal
    route(
      a,
      'collect',
      [
        [4 * side - 0.34, -59.77],
        [8 * side, -59.77],
      ],
      1.32,
    )
  }
  function guest(a, h) {
    const m = a.meal,
      { x, z, yaw } = a.cover
    const t = a.age
    if (a.activity === 'buffet') {
      if (preparing) return
      if (!opens || closing) {
        route(a, 'away', [[m.side * 4 + 0.34, -50.12], ...exit])
      } else if (
        !guests.some(
          (b) =>
            b !== a &&
            b.meal.side === m.side &&
            (b.activity === 'collect' ||
              (b.next === 'collect' && b.activity === 'route') ||
              (b.next === 'sit' && b.activity === 'route' && abs(b.u) > 5.1 && b.v > -60)),
        )
      )
        getFood(a)
    } else if (a.activity === 'collect') {
      turn(a, 0, h)
      const extend = smoothstep(t, 0.36, 1.07) * (1 - smoothstep(t, 1.17, 1.79))
      a.serviceWork = { kind: 'collect', extend }
      if (t > 1.12 && !a.plate.visible) {
        const food = buffet[m.food]
        if (!opens) {
          route(a, 'away', [[m.side * 4 + 0.34, -59.77], [m.side * 4 + 0.34, -50.12], ...exit])
          return
        }
        if (!food.available()) {
          a.age = 1.12
          return
        }
        props.fill(a, food.take())
      }
      if (a.plate.visible) props.carry(a.plate, a, 0.38 * extend)
      if (t >= 2.31) route(a, 'sit', [[m.side * 4 - 0.34, -60.42], ...m.chair], 1.278)
    } else if (a.activity === 'route' && a.next === 'sit') {
      a.serviceWork = { kind: 'carry' }
      props.carry(a.plate, a)
    } else if (a.activity === 'sit' || a.activity === 'rise') {
      const sit = a.activity === 'sit'
      const u = smoothstep(sit ? t : 1.53 - t, 0.27, 1.38)
      place(a, x, z + (1 - u) * 0.53, step(sit ? PI : 0, yaw, smoothstep(u, 0, 0.7)))
      a.seat = smoothstep(u, 0.37, 1)
      if (sit) {
        a.serviceWork = { kind: 'carry', lower: u }
        props.carry(a.plate, a, u)
        if (t >= 1.53) {
          props.table(a)
          change(a, 'eat')
        }
      } else if (t >= 1.53) {
        m.dirty = time
        route(a, 'away', [...m.leave(x), [4 * m.side + 0.34, -50.12], ...exit])
      }
    } else if (a.activity === 'eat') {
      const cycle = (t + a.phase) % 6.7
      const bite = smoothstep(cycle, 1.05, 2.21) * (1 - smoothstep(cycle, 2.74, 3.9))
      a.serviceWork = { kind: 'eat', bite, scoop: cycle > 0.92 && cycle < 2.33 }
      const portions = t < m.stay * 0.39 ? 2 : t < m.stay * 0.78 ? 1 : 0
      for (let i = 1; i < 3; i++) a.plate.children[i].visible = i <= portions
      if (!portions) {
        a.serviceWork = null
        if (m.i % 2) a.hand = 'water'
      }
      // The last group on the terrace lingers over drinks as the other
      // covers turn over, except when the kitchen is closing.
      const leave =
        t > m.stay &&
        (z > -71 || guests.filter((g) => g.cover.z < -71 && g.activity === 'eat').length > 2 || t > m.stay + 52)
      if ((closing ? lastHour >= m.finish : leave) || !opens) change(a, 'rise')
    }
  }
  function waiter(a, i, h) {
    const side = i === 0 ? -1 : 1
    const start = [side * 2.41, -64.19]
    const todo = diners.filter((m) => m.side === side && m.dirty && !m.claimed)
    if (a.activity === 'away' && (opens || preparing || todo.length)) {
      appear(a, ...start)
      change(a, 'station')
    }
    if (a.activity === 'deposit') {
      const m = a.task
      turn(a, (-side * PI) / 2, h)
      const f = smoothstep(a.age, 0.18, 0.98)
      a.serviceWork = { kind: 'stack', extend: f }
      m.a.plate.position.set(side * lerp(2.05, 1.882, f), floors[0] + lerp(1.068 * a.height, 0.99, f), -64.19)
      if (a.age < 1.13) return
      m.a.plate.visible = false
      m.claimed = false
      m.dirty = 0
      m.ready = time + 2
      a.task = null
      change(a, 'station')
    }
    if (a.activity === 'station') {
      const target = todo.sort((a, b) => a.dirty - b.dirty)[0]
      if (target) {
        a.task = target
        target.claimed = true
        route(a, 'clear', [[side * 4 - 0.34, -64.88], ...target.wipe], 1.47)
      } else if (!opens && !preparing) {
        if (!diners.some((m) => m.side === side && m.a.plate.visible))
          route(a, 'away', [[side * 4 + 0.34, -63.95], [side * 4 + 0.34, -50.12], ...exit])
      } else turn(a, PI - 0.53 * side + 0.17 * sin(0.82 * a.age), h)
    } else if (a.activity === 'clear') {
      turn(a, PI, h)
      const t = a.age,
        m = a.task
      const reach = smoothstep(t, 0.14, 1.06)
      const sweep = 0.115 * sin(max(0, t - 1.11) * 6)
      a.serviceWork = { kind: 'wipe', sweep, extend: reach }
      const plate = m.a.plate
      if (t >= 1.1) {
        const f = smoothstep(t, 1.1, 1.96)
        const [u, v] = m.wipe.at(-1)
        plate.position.set(u + f * 0.215, floors[0] + 0.785 + f * 0.295, v - 0.806 + 0.46 * f)
        a.towel.visible = true
        a.towel.position.set(u - sweep, floors[0] + 0.785, v - 0.615)
      }
      if (t > 4.86) {
        a.towel.visible = false
        route(a, 'deposit', [...m.leave(m.wipe[1][0]), [side * 4 + 0.34, -64.19], start], 1.37)
      }
    } else if (a.activity === 'route' && a.next === 'deposit') {
      a.serviceWork = { kind: 'carry' }
      props.carry(a.task.a.plate, a)
    }
  }
  function arrive(a) {
    appear(a, van.door.x, van.door.z, -PI / 2 - lobbyAngle)
    if (a.cover) route(a, 'buffet', [...door, [3.49, -15.35], [-4.34, -15.35], ...enter(a.meal.side)])
    else route(a, 'checkIn', [...door, ...checkIn])
  }
  function forecourt(hour, h, available) {
    const day = hour >= 6 && hour < 21.8
    if (!van) return
    if (!van.active && day && time >= nextTrip) {
      const passenger = available && shuttles % 2 === 0 ? available : arrival.activity === 'away' ? arrival : null
      if (passenger) {
        change(passenger, 'transfer')
        van.depart(passenger, shuttles++ === 0)
        nextTrip = time + 72
      }
    }
    const landed = van.step(h, waiting.activity === 'board' ? waiting : null)
    if (landed) arrive(landed)
    if (waiting.activity === 'wait') {
      waiting.hand = 'phone'
      if (van.boarding || !day) {
        route(
          waiting,
          day ? 'board' : 'away',
          day
            ? [[4.19, -3.9], threshold[1], [4.18, 13.7], local(87, -72.62), [van.door.x, van.door.z]]
            : [threshold[1], ...garage],
          1.58,
        )
      }
    } else if (waiting.activity === 'board') {
      turn(waiting, PI / 2 - lobbyAngle, h)
      if (waiting.cabin) change(waiting, 'transfer')
      else if (!van.boarding) route(waiting, 'wait', [...door, [2.23, -4.46]])
    } else if (waiting.activity === 'transfer' && !van.active) retire(waiting)
    const suitcase = props.suitcase
    suitcase.visible = waiting.visible && !waiting.cabin
    if (suitcase.visible) {
      suitcase.position.set(waiting.u, waiting.floor, waiting.v)
      suitcase.rotation.y = waiting.yaw - lobbyAngle
      waiting.serviceWork = { kind: 'case' }
    }
  }
  // A handles ambient arrivals; B occasionally shares a trip with the
  // player; C receives guests after they have checked in at reception.
  // The actual door gap, rather than an independent timer, gates the walker.
  function lifts(hour, h, available) {
    const [a, b, c] = life.visit.cars
    const active = life.visit.lift
    a.npcCall = b.npcCall = c.npcCall = false
    let out = visitors.find((p) => p.activity === 'alight' || (p.activity === 'route' && p.next === 'landing'))
    if (!out && !active && !a.open && time >= nextLift) {
      out = hour >= 6 && hour < 21.5 && waiting.activity === 'away' ? waiting : available
      if (out) {
        change(out, 'alight')
        nextLift = time + 6.3 + out.phase * 0.7
      }
    }
    if (out) {
      a.npcCall = true
      if (!active && a.floor === 0 && a.open > 0.11 && !out.visible) appear(out, a.center, -28.89)
      if (out.activity === 'alight' && !active && a.floor === 0 && a.open > 0.86)
        route(out, 'landing', [[a.center, -25.74]])
    }
    for (const p of visitors)
      if (p.activity === 'landing') {
        if (p.cover) route(p, 'buffet', [[-4.34, -25.74], ...enter(p.meal.side)])
        else
          route(p, 'wait', [
            [2.51, -25.74],
            [2.51, -9.5],
            [2.23, -4.46],
          ])
      }
    if (arrival.activity === 'checkIn') {
      turn(arrival, PI / 2, h)
      arrival.serviceWork = {
        kind: 'register',
        extend: smoothstep(arrival.age, 1, 2) * (1 - smoothstep(arrival.age, 6, 7)),
      }
      if (arrival.age > 9.6)
        route(arrival, 'callLift', [...checkIn].reverse().concat([...lobby].reverse(), [[c.center, -25.63]]))
    } else if (arrival.activity === 'callLift' || (arrival.activity === 'route' && arrival.next === 'boardLift')) {
      c.npcCall = true
      turn(arrival, PI, h)
      if (arrival.activity === 'callLift' && !active && c.floor === 0 && c.open > 0.88)
        route(arrival, 'boardLift', [
          [c.center, -28.04],
          [c.center - 0.74, -28.93],
        ])
    } else if (arrival.activity === 'boardLift') {
      turn(arrival, 0, h)
      arrival.floor = c.cab.position.y
      if (!c.open && !active) retire(arrival)
    }

    if (rider.activity === 'away' && hour >= 6 && hour < 22 && b.open > 0 && (!active || active === b)) {
      appear(rider, b.center + 0.78, -29.05, 0, b.cab.position.y)
      change(rider, 'ride')
      rider.travelling = false
    }
    if (rider.activity === 'ride') {
      rider.floor = b.cab.position.y
      turn(rider, 0, h)
      if (active === b) rider.travelling = true
      if (!active && !b.open) retire(rider)
      else if (!active && rider.travelling && b.open > 0.79) {
        route(rider, b.floor ? 'floorWalk' : 'away', [
          [b.center + 0.46, -28.01],
          [b.center + 0.38, -25.86],
          ...(b.floor
            ? [
                [11.13, -25.86],
                [11.13, -42.3],
              ]
            : [...lobby, threshold[1], ...garage]),
        ])
      }
    }
    if (rider.activity === 'floorWalk') {
      turn(rider, PI / 2, h)
      rider.hand = 'phone'
      if (rider.age > 12)
        route(rider, 'floorWait', [
          [11.13, -25.33],
          [b.center + 0.86, -25.33],
        ])
    }
    if (rider.activity === 'floorWait') {
      turn(rider, PI, h)
      if (b.floor && b.open > 0.81 && !active)
        route(rider, 'ride', [
          [b.center + 0.33, -27.9],
          [b.center + 0.78, -29.05],
        ])
      rider.travelling = false
    }
    if (
      rider.activity === 'route' &&
      (rider.next === 'ride' || (rider.v < -26.12 && rider.v > -29.5 && abs(rider.u - b.center) < 1.3))
    ) {
      b.npcCall = true
      b.npcFloor = +(rider.floor === floors[1])
    }
  }
  function housekeeping(hour, h) {
    const cart = props.cart
    if (hour < 8 || hour >= 18) retire(house)
    else if (!house.visible) {
      appear(house, 10.25, -26.7, PI, floors[1])
      change(house, 'patrol')
      house.direction = -1
      house.stop = 0
    }
    cart.visible = house.visible
    if (!cart.visible) return
    if (house.activity === 'patrol') {
      const points = house.direction < 0 ? [-31.3, -38.7, -45.8, -49.3] : [-42.6, -36.2, -29.2, -25.9]
      route(house, 'laundry', [[10.25, points[house.stop]]], 0.91)
    } else if (house.activity === 'laundry' && house.age > 4.3) {
      if (++house.stop >= 4) {
        house.stop = 0
        house.direction *= -1
        change(house, 'turn')
      } else change(house, 'patrol')
    } else if (house.activity === 'turn') {
      const u = smoothstep(house.age, 0, 1.75)
      house.yaw = lobbyAngle + PI * (house.direction > 0 ? 1 - u : u)
      if (u >= 1) change(house, 'patrol')
    }
    house.serviceWork = { kind: 'cart', extend: house.activity === 'laundry' ? sin(house.age * 0.728) ** 2 : 0 }
    cart.position.set(house.u, house.floor, house.v)
    cart.rotation.y = house.yaw - lobbyAngle
  }
  function advance(hour, h) {
    const day = hour >= 6 && hour < 22
    people[1].visible = day || arrival.activity === 'checkIn'
    for (const a of people)
      if (!a.desk) {
        a.age += h
        a.serviceWork = null
        if (a.activity === 'route') move(a, h, people)
      }
    const free = () =>
      (opens || preparing) && !closing && diners.find((m) => m.a.activity === 'away' && !m.dirty && m.ready <= time)?.a
    forecourt(hour, h, free())
    lifts(hour, h, free())
    for (const a of guests) if (a.visible && !a.cabin) guest(a, h)
    for (const [i, a] of staff.entries()) waiter(a, i, h)
    housekeeping(hour, h)
  }
  function update(hour, t) {
    if (!life.visit?.cars) return false
    if (!props) initialize()
    const elapsed = t - last
    const seek = last == null || elapsed < 0 || elapsed > 3 || hour < lastHour || hour - lastHour > elapsed / 60 + 0.004
    last = t
    lastHour = hour
    const meal = mealAt(hour)
    opens = meal !== 'closed'
    preparing = !opens && [6.5, 11, 17].some((start) => hour >= start - 0.38 && hour < start)
    const end = meal === 'breakfast' ? 10.5 : meal === 'lunch' ? 14 : 21
    const windDown = opens && hour >= end - 0.42
    time = t
    if (seek) reset(hour)
    // A paused sunset should not quietly empty the dining room. Departure
    // times near closing follow the hotel clock, staggered by party.
    if (windDown && (!closing || seek)) for (const m of diners) m.finish = end - (13 - m.i) * 0.029
    closing = windDown
    const steps = seek ? 1 : max(1, Math.ceil(elapsed / 0.09))
    for (let j = 1; j <= steps; j++) {
      const h = seek ? 0 : elapsed / steps
      time = t - (steps - j) * h
      advance(hour, h)
    }
    return people.some((a) => a.visible && a.floor === floors[0] && abs(a.v) < 3)
  }
  function blocks(x, z, pos) {
    if (van?.blocks(x, z, pos)) return true
    if (!house.visible || pos.y < 35 || z > -68) return false
    const cart = props.cart,
      yaw = cart.rotation.y
    const [u, v] = [house.u + sin(yaw) * 0.8, house.v + cos(yaw) * 0.8]
    const distance = (x, z) => {
      const p = insidePoint(x, z)
      return hypot(p.x - u, p.z - v)
    }
    return distance(x, z) < 0.71 && distance(x, z) < distance(pos.x, pos.z)
  }
  return { update, blocks }
}
