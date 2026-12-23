import { soundscape } from './soundscape.js'
// Live and offline playback share one mix. The live version waits for a gesture.
export function createSound(offline = null) {
  let ctx,
    volume,
    animate,
    fireShot,
    enabled = false,
    sleepTimer,
    revision = 0

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) throw new Error('Web Audio is unavailable')
    const c = (ctx = offline || new Audio({ latencyHint: 'interactive' }))
    const rand = (a, b) => a + Math.random() * (b - a)
    const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
    const gain = (target, value) => {
      const g = c.createGain()
      g.gain.value = value
      g.connect(target)
      return g
    }
    const pan = (target, x) => {
      const p = c.createStereoPanner()
      p.pan.value = x
      p.connect(target)
      return p
    }
    const filter = (target, type, hz, q) => {
      const f = c.createBiquadFilter()
      f.type = type
      f.frequency.value = hz
      f.Q.value = q
      f.connect(target)
      return f
    }
    volume = gain(c.destination, 0)
    const roomMix = filter(volume, 'highpass', 36, 0.65)
    const windows = filter(roomMix, 'lowpass', 18000, 0.66)
    const mix = gain(windows, 1)

    // Damp high frequencies on reflections from the far side of the harbor.
    const far = gain(mix, 1)
    for (const side of [-1, 1]) {
      const delay = c.createDelay(1)
      delay.delayTime.value = side < 0 ? 0.343 : 0.536
      const low = filter(pan(mix, side * 0.7), 'lowpass', 1350, 0.4)
      far.connect(delay)
      delay.connect(gain(low, 0.17))
      low.connect(gain(delay, 1.28))
    }

    // Independent offsets and speeds keep the looped, filtered beds incoherent.
    const noise = c.createBuffer(1, Math.floor(c.sampleRate * 6.9), c.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1)
    function hiss(target, when, length) {
      const s = c.createBufferSource()
      s.buffer = noise
      s.loop = true
      s.playbackRate.value = rand(0.86, 1.12)
      s.connect(target)
      s.start(when, rand(0, 6))
      if (length) s.stop(when + length)
    }
    function bed(target, hz, q) {
      const g = gain(target, 0)
      const f = filter(g, 'bandpass', hz, q)
      hiss(f, c.currentTime)
      return { level: g.gain, hz: f.frequency }
    }
    function burst(target, when, hz, q, level, attack, decay) {
      const g = gain(target, 0)
      g.gain.setValueAtTime(0, when)
      g.gain.linearRampToValueAtTime(level, when + attack)
      g.gain.exponentialRampToValueAtTime(0.00001, when + attack + decay)
      hiss(filter(g, 'bandpass', hz, q), when, attack + decay + 0.01)
    }
    function note(target, when, hz, amp, envelope, pitch) {
      const s = c.createOscillator()
      const g = gain(target, 0)
      s.connect(g)
      for (const [t, y] of pitch) s.frequency.linearRampToValueAtTime(hz * y, when + t)
      for (const [t, y] of envelope) g.gain.linearRampToValueAtTime(amp * y, when + t)
      s.start(when)
      s.stop(when + envelope[envelope.length - 1][0] + 0.018)
    }
    const breeze = bed(mix, 214, 0.48)
    const shore = [-0.79, -0.21, 0.47, 0.91].map((x) => {
      const p = pan(mix, x)
      return { wash: bed(p, 410, 0.88), foam: bed(p, 2450, 0.87) }
    })
    const ferry = pan(mix, 0)
    const motor = bed(ferry, 104, 1.55)
    const wake = bed(ferry, 615, 0.76)
    const engine = gain(ferry, 0)
    for (const [hz, strength] of [
      [55, 0.5],
      [83, 0.35],
      [111.4, 0.19],
      [166.6, 0.1],
    ]) {
      const s = c.createOscillator()
      s.frequency.value = hz
      s.connect(gain(engine, strength))
      s.start()
    }

    function horn(now, x) {
      // Slight onset scoop, paired reeds, then a pressure drop as the valve shuts.
      const out = pan(far, x * 0.7)
      const env = [
        [0, 0],
        [0.088, 0.49],
        [0.22, 1],
        [0.78, 0.87],
        [1.09, 0.79],
        [1.24, 0.17],
        [1.44, 0],
      ]
      const pitch = [
        [0, 0.94],
        [0.11, 0.992],
        [0.29, 1],
        [0.66, 1.002],
        [1.04, 1],
        [1.32, 0.96],
      ]
      for (const [freq, a] of [
        [126, 0.028],
        [127.2, 0.012],
        [252.4, 0.019],
        [378.1, 0.007],
        [505, 0.004],
      ]) {
        note(out, now, freq, a, env, pitch)
      }
      burst(out, now, 380, 3, 0.052, 0.21, 1.56)
    }
    const birds = gain(far, 1)
    function gull(now) {
      const side = rand(-0.92, 0.92)
      const count = Math.random() < 0.5 ? 2 : 3
      const base = rand(835, 1020)
      for (let i = 0; i < count; i++) {
        const out = pan(birds, side * (1 - i * 0.14))
        const hz = base * rand(0.92, 1.04) * (1 - i * 0.047)
        const length = i === 0 ? rand(0.43, 0.67) : rand(0.21, 0.42)
        const env = [
          [0, 0],
          [0.11, 0.35],
          [0.28, 1],
          [0.49, 0.83],
          [0.73, 0.46],
          [1, 0],
        ].map(([t, a]) => [t * length, a])
        const pitch = [
          [0, 0.73],
          [0.15, 0.95],
          [0.27, 1.03],
          [0.35, 1.01],
          [0.45, 1.02],
          [0.6, 0.96],
          [0.81, 0.82],
          [1, 0.65],
        ].map(([t, f]) => [t * length, f])
        for (const [n, a] of [
          [1, 0.0063],
          [2.01, 0.0037],
          [3, 0.00085],
        ]) {
          note(out, now, hz * n, a / (1 + 0.29 * i), env, pitch)
        }
        burst(out, now, hz * 1.5, 2.6, 0.022, length * 0.31, length * 0.86)
        now += length + rand(0.04, 0.22)
      }
    }
    const space = soundscape({c, mix, windows, roomMix, gain, pan, filter, bed, burst, note, rand, clamp})
    let foot = 1
    function step(now, speed) {
      const out = pan(space.local, (foot *= -1) * 0.18)
      const weight = rand(0.8, 1.12) * clamp(0.58 + speed * 0.15, 0.65, 1.2)
      if (space.grass) {
        burst(out, now, 316, 0.9, weight*0.16, 0.019, 0.16)
        burst(out, now+0.012, 2620, 0.66, weight*0.068, 0.034, 0.19)
        return
      }
      burst(out, now, space.wood ? 242 : rand(133, 185), space.wood ? 4.2 : 1.75, weight * 0.67, 0.005, 0.193)
      if (space.tile) burst(out, now, 2350, 2.1, weight*0.16, 0.002, 0.091)
      burst(out, now + 0.006, rand(710, 1050), 1, weight * 0.11, 0.003, 0.112)
      burst(out, now + rand(0.047, 0.086), rand(1600, 2400), 0.88, weight * 0.045, 0.015, 0.148)
    }
    // All shells share the harbor echo. Keep the highly directional first crack
    // separate from the slower, wider pressure wave and scattered embers.
    const festival = gain(far, 0)
    fireShot = (side = 0, power = 1, clock = c.currentTime, metres = 103) => {
      const at = clock + clamp(metres / 343, 0.02, 2.3)
      const a = clamp(power, 0.3, 1.16)
      const x = clamp(side, -1, 1)
      const flash = pan(festival, x * 0.91)
      const boom = pan(festival, x * 0.58)
      burst(flash, at, rand(1100, 2130), 0.63, 0.42 * a, 0.001, 0.13)
      burst(flash, at + 0.002, rand(245, 375), 0.64, 0.91 * a, 0.003, 0.43)
      burst(boom, at + 0.011, rand(89, 165), 0.56, 1.52 * a, 0.019, 1.35)
      note(
        boom,
        at + 0.006,
        rand(60, 82) / Math.sqrt(a),
        0.136 * a,
        [
          [0, 0],
          [0.009, 1],
          [0.053, 0.45],
          [0.117, 0.17],
          [0.29, 0],
        ],
        [
          [0, 1.91],
          [0.025, 1.28],
          [0.058, 1],
          [0.18, 0.74],
          [0.29, 0.69],
        ],
      )
      for (const wing of [-1, 1]) {
        const scatter = pan(festival, x * 0.46 + wing * 0.48)
        burst(scatter, at + rand(0.069, 0.18), rand(115, 205), 0.75, 0.52 * a, 0.087, rand(1.6, 2.4))
        const sparks = Math.floor(rand(1, 6) * a)
        for (let i = 0; i < sparks; i++) {
          const lag = rand(0.082, 0.77)
          burst(scatter, at + lag, rand(920, 3370), 0.91, 0.142 * a * (1 - lag), 0.001, rand(0.05, 0.135))
        }
      }
    }

    // Distant festival drums. Schedule ahead by one beat for smooth playback
    // even while rendering a heavy volley. Negative strokes are rim taps.
    const drums = [pan(festival, -0.57), pan(festival, 0.34)]
    const pattern = [1, 0, -0.46, 0, 0.68, 0.41, -0.56, 0, 0.85, 0, 0.43, -0.47, 0, 0.42, -0.65, 0]
    function drum(at, beat) {
      const strength = pattern[beat % pattern.length]
      if (!strength || beat % 64 >= 56) return
      const rim = strength < 0
      const level = Math.abs(strength) * rand(0.84, 1.13)
      const out = drums[rim ? 1 : 0]
      const hz = (rim ? 378 : beat % 8 ? 145 : 107) * rand(0.97, 1.03)
      const span = rim ? 0.13 : 0.41
      burst(out, at, rim ? 1750 : 630, 1.6, 0.097 * level, 0.003, 0.165)
      for (const [ratio, amp] of [
        [1, 0.022],
        [1.59, 0.009],
        [2.16, 0.004],
      ]) {
        note(
          out,
          at,
          hz * ratio,
          level * amp,
          [
            [0, 0],
            [0.006, 1],
            [0.21 * span, 0.46],
            [0.58 * span, 0.095],
            [span, 0],
          ],
          [
            [0, 1.16],
            [0.021, 1.02],
            [span, 0.96],
          ],
        )
      }
    }
    const start = c.currentTime
    let night = false,
      nextBeat = start,
      beat = 0
    let nextGull = start + rand(4, 7),
      nextHorn = start + 12
    let nextLap = start + 0.65,
      nextStep = 0,
      last = -1,
      walked = 0.42
    animate = (time, dt, distance, speed, x = 0, active = false, scene) => {
      const now = offline ? time : c.currentTime
      if (scene && space.update(scene, now, speed)) speed = 0
      if (night !== active) {
        night = active
        festival.gain.setTargetAtTime(night ? 1 : 0, now, 0.058)
        birds.gain.setTargetAtTime(night ? 0 : 1, now, 0.024)
        nextGull = now + rand(5, 10)
        nextBeat = now + 0.18
        beat = 0
      }
      if (night) {
        if (nextBeat < now) nextBeat = now
        while (nextBeat < now + 0.28) {
          drum(nextBeat + rand(0, 0.011), beat++)
          nextBeat += 0.28
        }
      }
      if (speed > 0.12) {
        walked += speed * clamp(dt, 0, 0.16)
        if (walked >= clamp(0.56 + speed * 0.09, 0.59, 1.12) && now > nextStep) {
          step(now, speed)
          nextStep = now + 0.21
          walked = 0
        }
      } else walked = 0.42
      if (now - last < 0.046) return
      last = now
      const smooth = (param, value, lag = 0.16) => param.setTargetAtTime(value, now, lag)
      const t = now - start
      smooth(breeze.level, 0.097 + 0.033 * Math.sin(t * 0.35) + 0.019 * Math.sin(t * 0.73))
      for (let i = 0; i < shore.length; ++i) {
        const { wash, foam } = shore[i]
        const phase = t * (1.02 + i * 0.077) - i * 0.79 + Math.sin(t * 0.51 + i)
        const swell = (0.5 + 0.5 * Math.sin(phase)) ** 2
        const spray = (0.5 + 0.5 * Math.sin(phase - 0.49)) ** 3
        smooth(wash.level, 0.046 + 0.082 * swell)
        smooth(wash.hz, 317 + 273 * swell)
        smooth(foam.level, 0.007 + 0.021 * spray)
        smooth(foam.hz, 1375 + 1270 * spray)
      }
      if (now > nextLap) {
        const out = pan(mix, rand(-0.92, 0.92))
        burst(out, now, rand(380, 650), 1.77, rand(0.06, 0.13), 0.087, rand(0.39, 0.83))
        burst(out, now + 0.06, rand(1100, 2200), 1.2, rand(0.022, 0.048), 0.135, rand(0.46, 1.12))
        nextLap = now + rand(0.76, 2.76)
      }
      const d = Math.abs(distance ?? 999)
      const proximity = 1 - clamp((d - 4) / 61, 0, 1)
      const presence = proximity * proximity * (3 - 2 * proximity)
      const boatPan = clamp(x, -1, 1)
      smooth(ferry.pan, boatPan * 0.76, 0.36)
      smooth(motor.level, presence * 0.22, 0.3)
      smooth(engine.gain, presence * (0.024 + 0.003 * Math.sin(14.5 * t)), 0.093)
      smooth(wake.level, presence * 0.066, 0.4)
      if (night) return
      if (now > nextHorn && d < 49) {
        horn(now, boatPan)
        nextHorn = now + rand(54, 89)
        nextGull = Math.max(nextGull, now + 5)
      } else if (now > nextGull) {
        gull(now)
        nextGull = now + rand(14, 27)
        nextHorn = Math.max(nextHorn, now + 4)
      }
    }
  }

  function sync() {
    if (!ctx) return
    clearTimeout(sleepTimer)
    const audible = enabled && !document.hidden
    const now = ctx.currentTime
    volume.gain.cancelScheduledValues(now)
    volume.gain.setTargetAtTime(audible ? 0.72 : 0, now, audible ? 0.22 : 0.028)
    if (!audible) {
      sleepTimer = setTimeout(() => {
        if (!enabled || document.hidden) ctx.suspend().catch(() => {})
      }, 190)
    }
  }
  if (offline) {
    init()
    return { update: animate, fire: fireShot, volume }
  }
  return {
    get enabled() {
      return enabled
    },
    ding() {
      if (!enabled || ctx.state !== 'running' || document.hidden) return
      for (const [hz, delay] of [[880, 0], [659.25, 0.24]]) {
        const chime = ctx.createOscillator(), level = ctx.createGain(), start = ctx.currentTime + delay
        chime.frequency.value = hz
        level.gain.setValueAtTime(0, start)
        level.gain.linearRampToValueAtTime(.115, start+.013)
        level.gain.exponentialRampToValueAtTime(.0001, start+1.28)
        chime.connect(level).connect(volume)
        chime.start(start)
        chime.stop(start+1.32)
      }
    },
    async toggle() {
      const id = ++revision
      try {
        if (!ctx) {
          init()
          document.addEventListener('visibilitychange', () => {
            if (enabled && !document.hidden) ctx.resume().catch(() => {})
            sync()
          })
        }
        enabled = !enabled
        sync()
        if (enabled) await ctx.resume()
      } catch {
        if (revision === id) enabled = false
        if (volume) sync()
      }
      return enabled
    },
    fire(pan, power, metres) {
      if (enabled && ctx.state === 'running' && !document.hidden) fireShot(pan, power, ctx.currentTime, metres)
    },
    update(time, dt, distance, speed, pan, active, scene) {
      if (enabled && ctx.state === 'running' && !document.hidden) {
        animate(time, dt, distance, speed, pan, active, scene)
      }
    },
  }
}
