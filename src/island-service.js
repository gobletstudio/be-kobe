import * as T from 'three'
import { makeScreens } from './island-screens.js'
import { makeBreakfastIsland } from './breakfast.js'
import { makeDinnerIsland } from './dinner.js'
import { makeSushiIsland } from './sushi.js'

export function mealAt(hour) {
  if (hour >= 6.5 && hour < 10.5) return 'breakfast'
  if (hour >= 11 && hour < 14) return 'lunch'
  if (hour >= 17 && hour < 21) return 'dinner'
  return 'closed'
}

export function makeIsland() {
  const sushi = makeSushiIsland({ split: true })
  const kitchens = { lunch: sushi, breakfast: makeBreakfastIsland(), dinner: makeDinnerIsland() }
  const shifts = Object.values(kitchens)
  const group = new T.Group()
  for (const island of shifts) {
    group.add(island.group)
    island.base.visible = island === sushi
  }
  const screens = makeScreens(sushi.group, shifts.map(island => island.sign.menu))
  const duration = 1.88
  let current = sushi,
    shift = 'lunch',
    open = 1,
    welcoming = false,
    target = shift

  function display(sun) {
    screens(open, sun)
    for (const island of shifts) {
      const present = island === current
      island.sign.noren.visible = island.chef.visible = island.gear.visible = present
      // All rollers show the same hours when fully closed.
      island.sign.plate.visible = present || (!current && island === sushi)
    }
  }
  const ready = () => !!current && shift === target && open === 1
  // The restaurant keeps these references across shifts. Dinner has two
  // centred plates, so move their hit targets and retire the third slot.
  const foods = sushi.foods.map((slot, i) => {
    const at = () => current?.foods[i]
    return {
      get x() {
        return at()?.x ?? slot.x
      },
      z: slot.z,
      get y() {
        return at()?.y ?? slot.y
      },
      get aimRadius() {
        return at()?.aimRadius
      },
      get name() {
        return at()?.name ?? '暂停供应'
      },
      get utensil() {
        return at()?.utensil
      },
      get disabled() {
        return !ready() || !at()
      },
      available: () => ready() && !!at()?.available(),
      take: () => ready() ? at()?.take() ?? null : null,
    }
  })
  function update(dt = 0, sun = 1, service = 'lunch') {
    if (!Number.isFinite(dt) || dt < 0) return
    target = service
    let remaining = dt
    // Let the hands and tools finish their current motion while the doors
    // slide shut. No visible worktop, sign or person is scaled or translated.
    if (current && shift !== target) {
      const step = Math.min(remaining, open * duration)
      remaining -= step
      open = Math.max(0, open - step / duration)
      if (open < 1e-8) {
        open = 0
        current = null
        shift = 'closed'
      } else current.update(welcoming ? 0 : step, sun, step)
    }
    // Only exchange kitchens behind closed screens. A clock jump straight
    // from lunch to dinner still prepares a fresh set of plates.
    if (!current && target !== 'closed') {
      shift = target
      current = kitchens[shift]
      current.prepare()
      welcoming = true
    }
    if (current && shift === target) {
      const step = Math.min(remaining, (1 - open) * duration)
      open = Math.min(1, open + step / duration)
      if (open > 1 - 1e-8) open = 1
      const ease = T.MathUtils.smootherstep
      const greeting = current.chef.userData
      greeting.welcome = welcoming ? 1 - ease(open, 0.72, 1) : 0
      greeting.bow = ease(open, 0.23, 0.54) * (1 - ease(open, 0.55, 0.81))
      if (open === 1) welcoming = false
      current.update(welcoming ? 0 : remaining - step, sun, remaining)
    }
    display(sun)
  }
  display(1)
  return { group, blocks: sushi.blocks, foods, update, get sizzle() { return open * (current?.sizzle ?? 0) } }
}
