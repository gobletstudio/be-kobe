import { tr } from './i18n.js'
import { Vector3 } from 'three'

// Human rigs and dogs are animated in harbour coordinates. Gulls fly in world space.
const { min, max, round, abs } = Math
const clamp = (v, l, r) => max(l, min(r, v))
function tag(parent, cls) {
  const node = document.createElement('div')
  node.className = cls
  node.hidden = true
  parent.append(node)
  return node
}

export function makeHeadlines(life, camera, front, dialogue) {
  const hud = document.getElementById('hud')
  const stick = document.getElementById('stick')
  const label = tag(hud, 'head-label')
  const bark = tag(hud, 'head-words')
  const pool = []
  const pos = new Vector3(),
    point = new Vector3(),
    offset = new Vector3()
  const people = life.actors.concat(life.drivers, life.hotelPeople || [])
  let dog, barkUntil, dogName, focus
  const occupied = []
  let greeting
  // Use the same projection as the name tags. Held props have their own
  // camera and supply a clip-space point directly.
  function placePrompt(node, { actor, anchor, clip, radius = 0.08 }) {
    if (node.hidden) return
    let side = 'right',
      gap = 16
    if (clip) {
      point.copy(clip)
      gap += min(0.14 * innerWidth, 0.19 * innerHeight)
      side = point.x > 0 ? 'left' : 'right'
    } else {
      if (actor) {
        point.set(0, 0.27, 0).applyMatrix4(actor.speechHead.parent.matrixWorld)
        radius = 0.34 * actor.height
      } else if (anchor) point.copy(anchor)
      else point.set(0, 0, 1)
      if (actor || anchor) point.applyMatrix4(front.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      const depth = -point.z
      if (depth > camera.near) {
        gap += (radius * camera.projectionMatrix.elements[0] * innerWidth) / (2 * depth)
        point.applyMatrix4(camera.projectionMatrix)
      } else point.set(point.x < -0.2 ? -2 : 2, 0, 2)
    }
    const cx = ((1 + point.x) * innerWidth) / 2
    const cy = ((1 - point.y) * innerHeight) / 2
    const offscreen = abs(point.x) > 1 || abs(point.y) > 1 || abs(point.z) >= 1
    if (node.id === 'action' && actor) {
      if (actor !== greeting) {
        greeting = actor
        const neighbor = life.benchNeighbor(actor.slot)
        const other = neighbor && project(pos.setFromMatrixPosition(neighbor.speechHead.matrixWorld), 0)
        node.dataset.side = other?.x > cx ? 'left' : 'right'
      }
      side = node.dataset.side
    } else if (node.id === 'action') greeting = null
    node.toggleAttribute('data-edge', offscreen)
    const width = node.offsetWidth,
      height = node.offsetHeight
    const room = side === 'right' ? innerWidth - cx : cx
    if (room < gap + width + 10 && room < innerWidth / 2 - 4) side = side === 'right' ? 'left' : 'right'
    if (node.dataset.side !== side) node.dataset.side = side
    // A seated player's chair, a moving bike or a companion may be out of view.
    // Keep their controls reachable at the side, clear of the joystick and dock.
    const x = offscreen
      ? cx < innerWidth / 2
        ? 12
        : innerWidth - width - 12
      : clamp(side === 'right' ? cx + gap : cx - gap - width, 10, innerWidth - width - 10)
    const top = min(92, innerHeight * 0.22)
    let bottom = innerHeight - height - min(134, innerHeight * 0.24)
    if (x < 135 && stick.offsetWidth) bottom = max(top, min(bottom, stick.offsetTop - height - 8))
    let y = clamp((offscreen ? innerHeight * 0.52 : cy) - height / 2, top, bottom)
    // Companion and hand controls can coexist with a nearby action.
    for (const r of occupied) {
      if (x + width < r.x || x > r.right || y + height < r.y - 6 || y > r.bottom + 6) continue
      const above = r.y - height - 8
      y = (y < r.y && above >= top) || r.bottom + 8 > bottom ? max(top, above) : r.bottom + 8
    }
    occupied.push({ x, y, right: x + width, bottom: y + height })
    node.style.transform = 'translate3d(' + round(x) + 'px,' + round(y) + 'px,0)'
  }
  function project(head, lift) {
    point.copy(head)
    point.y += lift
    point.applyMatrix4(front.matrixWorld).project(camera)
    if (abs(point.x) > 1 || abs(point.z) >= 1 || point.y < -1 || point.y > 1.36) return
    return { x: ((1 + point.x) * innerWidth) / 2, y: ((1 - point.y) * innerHeight) / 2 }
  }
  const clearance = (a) =>
    a.hand === 'umbrella' ? 0.6 * a.height : a.height * (a.child ? 0.205 : 0.167) + (a.hat >= 0 ? 0.05 : 0)
  function put(node, anchor, text, name, top = 9, span = null) {
    if (!anchor) {
      node.hidden = true
      return
    }
    if (name) text = tr(text)
    if (node.textContent !== text) node.textContent = text
    if (name && node.dataset.name !== name) node.dataset.name = name
    const width = span ? span[1] - span[0] - 6 + 'px' : ''
    if (node.style.maxWidth !== width) node.style.maxWidth = width
    node.hidden = false
    const w = node.offsetWidth,
      h = node.offsetHeight
    const x = clamp(anchor.x - w / 2, span ? span[0] + 3 : 7, (span ? span[1] - 3 : innerWidth - 7) - w)
    const y = max(top, anchor.y - h - 10)
    node.style.setProperty('--tail', clamp(anchor.x - x, 11, w - 11) + 'px')
    node.style.transform = 'translate3d(' + round(x) + 'px,' + round(y) + 'px,0)'
  }
  function aim(ray) {
    focus = null
    function test(a, radius, lift, pet = false, range = 6.8) {
      offset.subVectors(pos, ray.origin)
      const distance = offset.dot(ray.direction)
      if (distance < 0.12 || distance > range || (focus && focus.distance < distance)) return
      if (offset.addScaledVector(ray.direction, -distance).lengthSq() > (radius + distance * 0.006) ** 2) return
      if (!dialogue.canSee(a, pos)) return
      const anchor = project(pos, lift)
      if (anchor) focus = { a, distance, pet, anchor }
    }
    for (const a of people) {
      if (!(a.visible || a.cabin || a.bike) || !a.speechHead) continue
      pos.setFromMatrixPosition(a.speechHead.matrixWorld)
      test(a, 0.166 * a.height * (a.child ? 1.2 : 1), clearance(a))
      if (a.dogHead) {
        pos.copy(a.dogHead)
        test(a, a.dogSize * 0.42, a.dogSize * 0.48, true)
      }
    }
    for (const bird of life.birds) {
      if (!bird.head.parent.parent.visible) continue
      front.worldToLocal(bird.head.getWorldPosition(pos))
      test(bird, 0.17, 0.16, false, 24)
    }
    let show = false
    if (focus) {
      const { a, pet, anchor } = focus
      show = !(pet ? dog === a && !bark.hidden : dialogue.speaking === a)
      if (show) put(label, anchor, pet ? a.petName : a.displayName)
    }
    if (!show) label.hidden = true
    return focus
  }
  function pet(a) {
    dog = a
    dogName = a.petName
    barkUntil = life.time + 2.25
  }
  // Keep these nodes outside the panel, which is replaced after every bet.
  function update(games, aiming) {
    occupied.length = 0
    if (!aiming || games.active) label.hidden = true
    if (
      dog &&
      (!dog.dogHead || dog.petName !== dogName || life.time >= barkUntil || dog.petUntil < life.time || games.active)
    )
      dog = null
    if (
      dog &&
      dog.dogHead.distanceTo(front.worldToLocal(pos.copy(camera.position))) < 5 &&
      dialogue.canSee(dog, dog.dogHead)
    )
      put(bark, project(dog.dogHead, dog.dogSize * 0.48), '汪！', dogName)
    else bark.hidden = true
    if (!games.active && !pool.length) return
    const visible = []
    if (games.active)
      for (const line of games.lines) {
        const a = line.a
        if (
          !a?.visible ||
          !a.speechHead ||
          a.generation !== line.generation ||
          (line.time != null && life.time - line.time > 3.45)
        )
          continue
        const anchor = project(pos.setFromMatrixPosition(a.speechHead.matrixWorld), clearance(a))
        if (anchor) visible.push({ anchor, line })
      }
    visible.sort((a, b) => a.anchor.x - b.anchor.x)
    const ceiling = visible.length
      ? (
          document.querySelector('#minigame .lineup') || document.querySelector('#minigame .game-top')
        ).getBoundingClientRect().bottom + 6
      : 0
    for (let i = 0; i < max(pool.length, visible.length); i++) {
      const node = (pool[i] ??= tag(document.body, 'head-words game-words'))
      if (!visible[i]) {
        node.hidden = true
        continue
      }
      const { anchor, line } = visible[i]
      node.classList.toggle('many', visible.length > 1)
      let span =
        visible.length > 1 ? [(innerWidth * i) / visible.length, (innerWidth * (i + 1)) / visible.length] : null
      // In portrait view, keep a side player's long line clear of the opposite face.
      const side =
        life.table?.joined &&
        innerWidth < innerHeight &&
        visible.length === 1 &&
        abs(anchor.x / innerWidth - 0.5) > 0.11
      node.classList.toggle('side-seat', !!side)
      if (side) span = anchor.x < innerWidth / 2 ? [4, innerWidth * 0.445] : [innerWidth * 0.555, innerWidth - 4]
      put(node, anchor, line.text, line.a.displayName, ceiling || 8, span)
    }
  }
  return { aim, pet, update, placePrompt }
}
