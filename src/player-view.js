import * as T from 'three'
import { world, bearing } from './promenade.js'
import { insidePoint } from './hotel-plan.js'
import { makeWalker } from './mirror-guest.js'
import { underRoof } from './skywalk.js'

const { clamp, smoothstep, lerp } = T.MathUtils
const { sin, cos, exp, min, max, hypot, PI } = Math

// Pull is expressed in wheel detents. The first detent lifts the hands.
// The following ones extend the boom. Only a forward scroll past zero
// changes magnification, so the field of view doesn't breathe in a corridor.
export function makePlayerView(camera, rentals) {
  const walker = makeWalker()
  const actor = walker.actor
  const last = new T.Vector3(),
    eye = new T.Vector3(),
    delta = new T.Vector3()
  let goal = 0,
    pull = 0,
    length = 0,
    baseZoom = 1,
    hands = 0
  const actorForMirror = () => actor
  actor.visible = false
  function reset(zoom = 1) {
    goal = pull = length = hands = 0
    walker.reset()
    baseZoom = zoom
    hide()
  }
  function hide() {
    actor.visible = false
    camera.userData.thirdPerson = false
    camera.userData.actorForMirror = null
    hands = 0
  }
  function scroll(steps, zoom) {
    // Keep fractional touchpad steps and fast wheel events that cross FPS.
    let next = goal - Math.log(max(zoom / baseZoom, 1)) / 0.135 + steps
    if (Math.abs(next) < 0.025) next = 0
    goal = clamp(next, 0, 10)
    return min(2.85, baseZoom * exp(-0.135 * min(next, 0)))
  }
  function move(dt, pos, yaw, pitch, tilt, blocked, footing, play, bike) {
    const a = yaw - bearing
    const dx = pos.x - last.x,
      dz = pos.z - last.z
    last.copy(pos)
    const suite = pos.y > 35 && pos.z < -67 ? insidePoint(pos.x, pos.z) : null
    const mirror = suite && (hypot(suite.x + 7.036, suite.z + 22.371) < 5 || hypot(suite.x - 7.564, suite.z + 54.021) < 5)
    if (!goal && pull < 0.001 && !mirror && !bike) {
      pull = length = 0
      return
    }
    const rate = 1 - exp(-dt * 11)
    pull = lerp(pull, goal, rate)
    if (!goal && pull < 0.001) pull = 0
    // On the bike both hands are already on the bars. The first click
    // retreats to the shoulder, retaining the walking camera's wheel scale.
    const wanted = bike ? pull * 0.92 : max(0, pull - 1.05) * 0.839
    const turn = smoothstep(wanted, 0, 1.09)
    const direction = clamp(pitch + tilt, -1.45, 1.44)
    const look = clamp(direction * 0.83 - (bike ? 0.16 : 0.37) * turn, -1.38, 1.2)
    const ground = footing(pos.x, pos.z)
    // Avoid the collision hull before testing the near plane. Sweep in
    // promenade coordinates. World-space scene rotation is applied just once.
    const offset = min(0.76, 0.24 + 0.17 * wanted, wanted * 0.49) * min(1, camera.aspect * 1.08)
    const down = 0.095 * turn + 0.378 * smoothstep(wanted, 0.93, 3.41)
    delta.set(
      sin(a) * cos(look) * wanted + cos(a) * offset,
      -sin(look) * wanted - down,
      cos(a) * cos(look) * wanted - sin(a) * offset,
    )
    // Slide along a ceiling before retracting. This keeps a whole standing
    // guest in frame under a low soffit, while leaving enough near-plane clearance.
    const hotel = pos.y > 6.5 && pos.z < -67
    const cafe = pos.x > 40 && pos.x < 56 && pos.z > 18.6 && pos.z < 31
    const top = ground + (pos.y > 23 ? 2.27 : hotel || cafe ? 2.48 : 6.8)
    const vertical = delta.y
    delta.y = clamp(vertical, ground + 0.35 - pos.y, top - pos.y - 0.01)
    const span = delta.length()
    let safe = span
    if (span > 0) {
      delta.divideScalar(span)
      const count = Math.ceil(span / 0.09)
      for (let i = 1; i <= count; i++) {
        const d = (span * i) / count
        const x = pos.x + d * delta.x,
          y = pos.y + d * delta.y,
          z = pos.z + d * delta.z
        if (underRoof(x, y, z) || blocked(x, z, 0.1, false, y) || y < footing(x, z) + 0.29 || y > top) {
          safe = max(0, d - 0.21)
          break
        }
      }
    }
    // A hard stop on obstruction, a soft return when space opens up.
    length = min(safe, lerp(length, span, 1 - exp(-dt * 21)))
    const weight = smoothstep(length, 0.15, 0.71)
    hands = bike ? 0 : smoothstep(pull, 0, 1) * (1 - smoothstep(length, 0.09, 0.46))
    if (length > 0) {
      const distance = length * smoothstep(length, 0, 0.46)
      eye.copy(pos).addScaledVector(delta, distance)
      camera.position.copy(world(eye))
      // When looking down, converge towards the worktop so that a close
      // interaction stays under the crosshair while crossing the shoulder.
      const roomZ = pos.y > 6.5 && pos.y < 15 && pos.z < -67 ? insidePoint(pos.x, pos.z).z : 0
      const counter = smoothstep(-roomZ, 48, 52) * (1 - smoothstep(-roomZ, 64, 68))
      // A nearby parked bicycle can be closer than the offset from the
      // shoulder to the lens. Keep the saddle under the crosshair on exit.
      let parked = 0
      if (!bike && direction < 0)
        for (const b of rentals) {
          const p = b.root.position
          const range = hypot(pos.x - p.x, pos.z - p.z)
          if (range > 3.6 || range < 0.01 || Math.abs(pos.y - p.y) > 2) continue
          const facing = ((pos.x - p.x) * sin(a) + (pos.z - p.z) * cos(a)) / range
          parked = max(
            parked,
            (1 - smoothstep(range, 2.6, 3.6)) * smoothstep(facing, 0.55, 0.94) * smoothstep(-direction, 0.1, 0.34),
          )
        }
      const near = max(parked, counter, smoothstep(Math.abs(vertical - span * delta.y), 0.04, 0.65))
      const along = distance * (delta.x * sin(a) + delta.z * cos(a)) + 1.52
      const across = distance * (delta.x * cos(a) - delta.z * sin(a))
      const close = Math.atan2(pos.y - eye.y + 1.52 * Math.tan(direction), hypot(along, across))
      const aim = lerp(direction, lerp(look, close, near), weight)
      camera.rotation.set(aim - tilt, yaw + Math.atan2(across, along) * near * weight, 0, 'YXZ')
      camera.userData.thirdPerson = true
    }
    if (bike) {
      walker.ride(bike, direction, length > 0.285)
      if (length < 0.64) {
        // Track the eyes above the stem in FPS. Keep the horizon level when
        // cornering and release the offset smoothly as the boom extends.
        eye
          .set(0, pos.y - bike.root.position.y, 0.212)
          .applyQuaternion(bike.root.quaternion)
          .add(bike.root.position)
        // Arc around the head, avoiding a pass through the back of the neck.
        const t = smoothstep(length, 0.05, 0.64)
        const arc = sin(t * PI)
        camera.position.lerp(world(eye), 1 - t)
        camera.position.x += 0.285 * arc * cos(yaw)
        camera.position.z -= 0.285 * arc * sin(yaw)
        camera.position.y += 0.105 * arc
      }
      return
    }
    if (length < 0.46 && !mirror) return
    actor.position.set(pos.x, ground, pos.z)
    actor.rotation.set(0, a + PI, 0, 'YXZ')
    actor.visible = length >= 0.46
    if (mirror) camera.userData.actorForMirror = actorForMirror
    const duration = max(dt, 0.001)
    const speed = hypot(dx, dz) / duration
    const forward = (-dx * sin(a) - dz * cos(a)) / duration
    const side = (dx * cos(a) - dz * sin(a)) / duration
    const moving = speed <= 6.51
    const slopeX = (footing(pos.x + 0.1, pos.z) - footing(pos.x - 0.1, pos.z)) * 5
    const slopeZ = (footing(pos.x, pos.z + 0.1) - footing(pos.x, pos.z - 0.1)) * 5
    // play.update consumes the meal later in this very frame. Sample that
    // same instant here so the mirror never lags one bite behind the HUD.
    const timer = play?.mealTime || 0
    const held = carried(play, dt)
    walker.update(
      dt,
      moving ? speed : 0,
      direction,
      moving ? forward : 0,
      moving ? side : 0,
      held,
      max(0, timer - dt),
      clamp(slopeX, -0.15, 0.15),
      clamp(slopeZ, -0.15, 0.15),
      actor.visible ? 0 : hands,
    )
  }
  function carried(play, dt) {
    const item = play?.purse.held
    return play?.mealTime > 0 && play.mealTime <= dt && item?.portions === 1 ? null : item
  }
  function recline(seat, showHead) {
    // The rig's origin is at the shoe soles, 0.881 m from the pelvis.
    actor.position.set(seat.x + 0.881 * sin(seat.yaw), seat.y + seat.cushion + 0.117, seat.z + 0.881 * cos(seat.yaw))
    actor.rotation.set(-PI / 2, seat.yaw, 0, 'YXZ')
    actor.visible = true
    walker.recline(showHead)
  }
  // Detach only the camera. A walking guest holds the floor and heading
  // from takeoff, independent of the spectator's subsequent mouse input.
  function spectate(dt, flight, bike, seat, footing, play) {
    const { anchor, direction, yaw } = flight
    const { x, z } = anchor
    if (seat?.bed) recline(seat, true)
    else if (bike) walker.ride(bike, direction, true)
    else {
      actor.position.set(x, footing(x, z), z)
      actor.rotation.set(0, seat ? seat.yaw : yaw - bearing + PI, 0, 'YXZ')
      const held = carried(play, dt)
      const timer = max(0, (play?.mealTime || 0) - dt)
      if (seat && !seat.rail) walker.sit(dt, direction, held, timer, seat.cushion)
      else {
        const gx = clamp(5 * (footing(x + 0.1, z) - footing(x - 0.1, z)), -0.15, 0.15)
        const gz = clamp(5 * (footing(x, z + 0.1) - footing(x, z - 0.1)), -0.15, 0.15)
        walker.update(dt, 0, direction, 0, 0, held, timer, gx, gz, 0)
      }
    }
    camera.userData.actorForMirror = actorForMirror
    actor.userData.head.getWorldPosition(eye)
    actor.visible = eye.distanceToSquared(camera.position) > 0.23 ** 2
  }
  // Third person already has a composition. In first person try a short
  // pullback to either shoulder, then a side angle in a narrow room.
  function detach(flight, seat, bike, blocked, footing, tilt) {
    walker.reset()
    const pos = flight.anchor
    if (camera.userData.thirdPerson && !seat) return
    if (seat?.bed || seat?.windowSeat) {
      // Look diagonally across the mattress from the open aisle on this side.
      const a = seat.yaw - (seat.bed ? seat.side * 0.81 : 1.12)
      const height = seat.bed ? 2.07 : 1.57
      flight.eye.set(pos.x + 2.34 * sin(a), seat.y + height, pos.z + 2.34 * cos(a))
      camera.rotation.set(Math.atan2(0.92 - height, 2.34) - tilt, bearing + a, 0, 'YXZ')
      return
    }
    const base = seat ? seat.yaw + PI : flight.yaw - bearing
    const y = footing(pos.x, pos.z) + (seat && !seat.rail ? 0.82 : 1.03)
    let best = 0.49
    const angles = seat ? [PI - 0.54, PI + 0.54, PI, 1.48, -1.48, 0] : [0.49, -0.49, 0, 1.48, -1.48, PI]
    for (const angle of angles) {
      const a = base + angle
      for (let i = 1; i <= 36; i++) {
        const d = i * 0.095
        eye.set(pos.x + sin(a) * d, y + 0.56 + 0.115 * d, pos.z + cos(a) * d)
        // A seated player starts inside the bench's own collision box.
        if (seat && !seat.rail && d < 0.77) continue
        if (
          underRoof(eye.x, eye.y, eye.z) ||
          blocked(eye.x, eye.z, 0.13, false, eye.y) ||
          eye.y < footing(eye.x, eye.z) + 0.29
        )
          break
        if (d <= best) continue
        best = d
        flight.eye.copy(eye)
        camera.rotation.set(Math.atan2(y - eye.y, d) - tilt, bearing + a, 0, 'YXZ')
      }
      if (best >= (bike ? 3 : 2.61)) break
    }
  }
  return {
    actor,
    reset,
    hide,
    scroll,
    move,
    recline,
    spectate,
    detach,
    get baseZoom() {
      return baseZoom
    },
    get hands() {
      return hands
    },
  }
}
