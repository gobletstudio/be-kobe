// Interruptions use simulation seconds. A recycled body must never remember
// another visitor's conversation, and staff keep their own shift memories.
export function encounters(life, nav, canSee) {
  let next = 0, day = 0, lastCamera, lastShow = -Infinity
  const recall = new WeakMap()
  const {atan2, sin, cos, hypot, abs} = Math
  function greet(a, hour) {
    const now = life.time ?? 0
    const last = recall.get(a)
    recall.set(a, {generation:a.generation,day,now,show:life.show})
    if (a.desk && life.visit?.roomNumber && (hour>=22 || hour<5.4))
      return life.visit.roomNumber === 1213 ? '1213 房的客人，这么晚还没休息吗？' : '1206 房的客人，这么晚还没休息吗？'
    if (!last || last.day!==day || last.generation!==a.generation || now-last.now<5) return
    if (last.show && !life.show && now-lastShow<210) return '刚才那边的花火，你也看到了吗？'
    if (life.visit?.roomNumber && (hour>=21 || hour<5)) return '你还没回酒店呀？'
    return a.personality==='quiet' ? '又遇到你了，海风真舒服。' : '啊，又见面了。'
  }
  function notice(eye, point, time, hour, target) {
    const now = life.time
    if (life.show) lastShow = now
    day = life.day
    if (!nav?.player || nav.following || eye.y>5 || eye.z < -10) return
    const snap = life.cameraShot !== lastCamera
    if (time<next && !snap) return
    lastCamera = life.cameraShot
    next = time+0.18
    for (const a of life.actors) {
      if (!a.visible || a.bike || a.cabin || a.kind==='staff' || a.setup || a.slot?.pair || a.order) continue
      const x = eye.x-a.x, z = eye.z-a.z, d = hypot(x,z)
      if (d>8 || d<0.1 || !canSee(a,a)) continue
      const facing = (sin(a.yaw)*x + cos(a.yaw)*z)/d
      const r = a.reaction ??= {glance:0, stare:-1, seen:-10, excuse:-10}
      const framed = target(a) && abs(point.x)<0.18 && abs(point.y)<0.39
      if (!framed || time-r.seen>0.55) r.stare = -1
      if (framed && r.stare<0) r.stare = time
      r.seen = time
      const photo = (snap || life.aimUntil>time) && framed && facing>0.14
      const obstruct = a.state==='move' && facing>0.88 && d<1.55 && !a.slot?.shop
      const staring = framed && time-r.stare>4.5 && d<3.6 && facing>0.05
      if (a.pet && d<3.7 && nav.speed>4 && !(a.petUntil>now)) {
        a.petUntil=now+1.14; a.petX=eye.x; a.petZ=eye.z
      }
      if (a.conversation?.end>now || a.pose==='cards') continue
      let look = false
      if (photo && !a.pet && !a.goods && !a.hand && a.pose!=='jog') {
        look = true
        a.poseUntil = now+1.64
        a.shy = a.personality==='quiet' || a.style%6===2
      } else if (obstruct && now-r.excuse>6) {
        look=true
        r.excuse=now
        a.slowUntil=now+0.86
        a.remark={text:a.style%2 ? '不好意思，借过一下。' : '麻烦让一下，谢谢！',until:now+1.8}
      } else if (staring && time-r.glance>4) {
        look=true
        r.stare=time+12
        a.remark={text:a.personality==='friendly' ? '你是不是想问路？' : '嗯？我脸上沾了什么吗？',until:now+2.6}
      } else if (d<2.55 && facing>-0.18 && time-r.glance>5.6) look=true
      if (look) {
        r.glance=time
        a.lookAt={yaw:atan2(x,z)+(photo && a.shy ? 1.34 : 0),
          pitch:atan2(eye.y-a.height*(1.54-a.seat*0.39),d),until:now+(photo ? 1.64 : 0.91)}
      }
    }
  }
  return { greet, notice }
}
