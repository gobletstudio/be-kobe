// All sources run on the same audio clock, including offline renders.
// Use independent interior and exterior buses so the balcony door doesn't
// muffle footsteps or the lift just outside the room.
export function soundscape({c,mix,windows,roomMix,gain,pan,filter,bed,burst,note,rand,clamp}) {
  const local = gain(roomMix,1), wet = gain(roomMix,0)
  const { hypot, min, max, abs, sin } = Math
  for (const side of [-1,1]) {
    const tap = c.createDelay(0.2)
    tap.delayTime.value = side < 0 ? 0.034 : 0.061
    const wall = filter(pan(wet,side*0.65),'lowpass',3400,0.5)
    local.connect(tap).connect(wall)
    wall.connect(gain(tap,0.31))
  }
  const source = (bus,hz,q) => {
    const p = pan(bus,0)
    return {p,...bed(p,hz,q)}
  }
  const drive = source(mix,86,2.2), wheel = source(mix,168,8),
    grinder = source(mix,770,3), lift = source(local,125,3),
    griddle = source(local,3750,0.83), chain = source(local,2600,2)
  const doors = new WeakMap()
  let last = -1, bell, rider = false, tick = 0, pop = 0, chatter = 0, gear = 0, brake = 0
  const position = (p, x, now) => p.pan.setTargetAtTime(clamp(x,-1,1),now,0.08)
  const fall = (d,r) => max(0,1-d/r)**2
  function movingDoor(key, open, level, x, now, bus) {
    const previous = doors.get(key)
    const sign = Math.sign(open - (previous?.open ?? open))
    doors.set(key,{open,sign})
    if (!sign || sign === previous?.sign || level < 0.01) return
    const out = pan(bus ? mix : local,x)
    burst(out,now,bus ? 1560 : 530,1.4,level*(bus ? 0.3 : 0.15),0.044,0.66)
    const close = now + (sign < 0 ? open : 1-open)*0.56
    burst(out,close,181,2.4,level*0.46,0.006,0.15)
    burst(out,close+0.039,813,2.1,level*0.08,0.005,0.12)
  }
  return {
    local,
    update({nav,life,vehicles,visit,eye,room,camera,state,ground},now,speed) {
      const cycle = nav.riding
      const quiet = cycle || visit.moving || !nav.player || nav.following
      if (now-last < 0.055) return quiet
      last = now
      const {x,z} = room, high = eye.y > 34 && eye.y < 39, cafe = eye.x > 40 && eye.x < 53 && eye.z > 21 && eye.z < 31
      const terrace = z < -71 && z > -80 && abs(x)<18 && eye.y>7 && eye.y<12
      const bath = high && (hypot(x+6.2,z+22)<1.96 || hypot(x-6.7,z+54.4)<2.1)
      const cabin = !!visit.lift || (z < -27 && z > -30 && x > -1.6 && x < 7.3)
      this.tile = bath || cabin || (!terrace && state.interior>0.55 && !high)
      this.wood = !this.tile && (terrace || cafe || (high && z<-10 && z>-77 && abs(x)<13))
      this.grass = !cafe && eye.y < 3 && ground(eye.x,eye.z)>0.04
      const smooth = (p,v) => p.setTargetAtTime(v,now,0.12)
      const open = cabin ? 0.018 : cafe ? 0.29 : high ? visit.seaSound(eye) : terrace ? 1 : 1-0.86*state.interior
      smooth(mix.gain,open)
      smooth(windows.frequency,590+open*open*16400)
      smooth(wet.gain,bath ? 0.35 : cabin ? 0.18 : this.tile ? 0.09 : 0)
      const right = camera.matrixWorld.elements
      const stereo = (dx,dz) => clamp((dx*right[0]+dz*right[2])/max(1,hypot(dx,dz)),-1,1)
      function side(a,b,angle=0.407) {
        const k = Math.cos(angle), l = Math.sin(angle)
        return stereo(k*a+l*b,k*b-l*a)
      }
      const aim = (s,power,where,hz) => {
        smooth(s.level,power)
        if (power > 0) {
          position(s.p,where,now)
          if (hz) smooth(s.hz,hz)
        }
      }
      let strongest = 0, p = 0, vel = 0
      for (const b of vehicles.fleet) {
        if (!b.isBus || !b.unit) continue
        const point = b.unit.root.position, u = point.x-eye.x, v = point.z-eye.z
        const power = fall(hypot(u,v,point.y+1-eye.y),53)
        const old = b.soundSample
        const velocity = old ? min(14,hypot(point.x-old.x,point.z-old.z)/max(0.05,now-old.at)) : 0
        b.soundSample = {x:point.x,z:point.z,at:now,velocity}
        const loc = side(u,v)
        if (power > strongest) { strongest = power; p = loc; vel = velocity }
        if (power>0.06 && old?.velocity>1.6 && velocity<=1.6 && now>brake) {
          burst(pan(mix,loc),now,2180,2.1,power*0.28,0.028,0.59)
          brake = now+1.7
        }
        movingDoor(b,b.aperture, power,loc,now,true)
      }
      aim(drive,strongest*(0.16+vel*0.022),p,78+vel*7.9)
      const dx = 118-camera.position.x, dz = -181.3-camera.position.z
      const wh = fall(hypot(dx,dz,camera.position.y-8),97)
      aim(wheel,0.28*wh,stereo(dx,dz),164+sin(now*1.5)*6)
      if (wh>0.01 && now>gear) {
        burst(wheel.p,now,573,4,0.11*wh,0.015,0.21)
        gear = now+1.7
      }
      const coffee = life.actors.find(a => a.shop?.cafe)
      const grind = coffee?.hand === 'wrap' || life.time < life.grindingUntil
      aim(grinder,grind ? fall(hypot(eye.x-46.56,eye.z-28,eye.y-1),19)*0.31 : 0,side(46.56-eye.x,28-eye.z),750+55*sin(now*18))
      const heat = (visit.restaurant.sizzle || 0)*fall(hypot(x,z+54.6,eye.y-9),13)
      aim(griddle,0.12*heat,side(-x,-54.6-z,0.918))
      if (heat>0.02 && now>pop) {
        burst(griddle.p,now,rand(1630,5480),2,heat*rand(0.12,0.23),0.001,rand(0.019,0.065))
        pop = now+rand(0.052,0.24)
      }
      for (const car of visit.cars) {
        const d = hypot(x-car.center,z+27,eye.y-car.cab.position.y-1.6)
        movingDoor(car,car.open,fall(d,12),side(car.center-x,-27-z,0.918),now,false)
      }
      aim(lift,visit.lift && visit.lift.open < 0.04 ? 0.25 : 0,0,111+9*sin(now*1.39))
      const roll = cycle ? min(1,speed/5) : 0
      aim(chain,roll*0.025,0.25,2300+speed*105)
      if (roll>0.05 && now>tick) {
        burst(chain.p,now,3360,5,roll*0.084,0.001,0.049)
        tick = now+0.074/max(0.35,roll)
      }
      if (cycle && (!rider || life.bell !== bell)) {
        for (const hz of [1168,1749,2913]) for (const dt of [0,0.106])
          note(local,now+dt,hz,0.033*1168/hz,[[0,0],[0.003,1],[0.11,0.27],[0.78,0]],[[0,1],[0.34,0.998]])
      }
      bell = life.bell
      rider = cycle
      // Soft syllables through two moving formants, tied to actual groups.
      if (now>chatter && !cabin) {
        let level = 0, where = 0
        const hotel = eye.y > 7 && eye.z < -67 && !high && abs(x)<19
        for (const a of (hotel ? life.hotelPeople || [] : life.actors)) {
          if (!a.visible || a.cabin || a.bike) continue
          const u = a.x-eye.x, v = a.z-eye.z
          const power = fall(hypot(u,v,(a.floor||0)+1.5-eye.y),high ? 65 : 14)
          level += power
          where += power*side(u,v)
        }
        if (level>0.1) {
          const out = pan(hotel ? local : mix,where/level)
          const a = min(1,level*0.44)*0.051
          for (let i=0;i<3;i++) {
            const t = now+0.148*i
            burst(out,t,rand(269,473),6,a*2,0.037,0.18)
            burst(out,t,rand(850,1670),4,a*0.49,0.056,0.17)
          }
        }
        chatter = now+rand(0.38,1.24)+1/max(0.25,level)
      }
      return quiet
    }
  }
}
