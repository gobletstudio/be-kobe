// Run with node posture-test.cjs. No WebGL driver or browser is necessary.
// Inspect the actual instance matrices sent to THREE, including LOD switches.
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const T = require('three')
const code = buildSync({
  stdin: {
    resolveDir: __dirname,
    contents: `
    export {makeLife} from './life.js'
    export {makeResidents} from './residents.js'
    export {walkingStyle} from './crowd.js'
    export {floorStyle} from './poses.js'
  `,
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  external: ['three'],
  loader: { '.jpg': 'dataurl', '.webp': 'dataurl' },
  write: false,
}).outputFiles[0].text

// The CPU rig never samples pixels. Stub 2D texture painting within this bundle.
const doc = {
  createElement(tag) {
    assert.equal(tag, 'canvas')
    const canvas = { getContext: () => ctx }
    const gradient = { addColorStop() {} }
    const ctx = new Proxy(
      {
        canvas,
        measureText: (s) => ({ width: s.length * 10 }),
        getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }),
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient,
      },
      { get: (target, key) => target[key] ?? (() => {}) },
    )
    return canvas
  },
}
const mod = { exports: {} }
new Function('module', 'require', 'document', 'Path2D', code)(mod, require, doc, class {})
const { makeLife, makeResidents, walkingStyle, floorStyle } = mod.exports
const actors = makeLife(1322).actors.slice(0, 8)
const life = { actors, time: 7, party: [], seed: 34 }
for (const [i, a] of actors.entries()) {
  Object.assign(a, {
    x: (i - 3.5) * 1.16,
    z: 0,
    yaw: 0,
    visible: true,
    pose: 'rest',
    hand: '',
    seat: 0,
    state: 'event',
    step: 0,
    walk: 0,
    handStart: 0,
    height: 1,
    pack: -1,
    bag: -1,
    hat: -1,
    child: false,
    coat: -1,
    kimono: -1,
    top: 0,
    shoes: i % 2,
    kind: 'guest',
    start: 0,
  })
  a.gait = walkingStyle(a)
}
const people = makeResidents(life, () => 0)
function draw(camera) {
  people.update(0, 1 / 60, 1, camera)
}
function batch(name) {
  const instances = people.group.getObjectByName('People · ' + name)
  assert(instances?.isInstancedMesh, name)
  return instances
}
const thighs = batch('foreThigh'),
  shins = batch('denimShin'),
  shoes = batch('sole')
const camera = new T.PerspectiveCamera(54, 16 / 9, 0.01, 100)
function cameraAt(z, facing = 0) {
  camera.position.set(0, 0.9, z)
  camera.lookAt(0, 0.9, facing)
  draw(camera)
}
function count(n, near = true) {
  assert.equal(thighs.count, n * 2, 'visible thighs')
  assert.equal(shins.count, n * 2, 'visible shins')
  assert.equal(shoes.count, near ? n * 2 : 0, 'detailed shoe instances')
  const faces = batch('head').count + batch('headF').count
  assert.equal(faces, near ? n : 0, 'detailed heads')
  assert.equal(batch('broadFace').count, near ? 0 : n, 'distant heads')
}
function pose(kind, seat = 0, hand = '') {
  for (const a of actors) {
    const slot = { kind, mat: 0, yaw: 0, side: 1, bench: kind === 'sit' }
    Object.assign(a, { pose: kind, slot, hand, seat, walk: +(kind === 'walk' || kind === 'jog') })
  }
}
const m = new T.Matrix4(),
  v = new T.Vector3()
function position(mesh, i, y = 0) {
  mesh.getMatrixAt(i, m)
  return new T.Vector3(0, y, 0).applyMatrix4(m)
}
function leg(i) {
  const hip = position(thighs, i),
    knee = position(shins, i),
    ankle = position(shins, i, -0.412)
  assert(position(thighs, i, -0.415).distanceTo(knee) < 1e-5, 'detached knee')
  const angle = (knee.clone().sub(hip).angleTo(ankle.clone().sub(knee)) * 180) / Math.PI
  return { hip, knee, ankle, angle }
}
function soleHeight(i) {
  shoes.getMatrixAt(i, m)
  const points = shoes.geometry.attributes.position
  let low = Infinity
  for (let j = 0; j < points.count; j++) low = Math.min(low, v.fromBufferAttribute(points, j).applyMatrix4(m).y)
  return low
}

// Start in a non-hinge leg pose. Skip the rise while off camera, then reuse
// the same actor for a standing reader or seated visitor in both LODs.
for (const next of ['rest', 'sit']) {
  pose('cards', 1, 'cards')
  cameraAt(7)
  count(8)
  for (const [i, a] of actors.entries()) {
    assert.equal(floorStyle(a), 2, 'cross-legged fixture')
    const left = leg(i * 2),
      right = leg(i * 2 + 1)
    assert(right.knee.x - left.knee.x > 0.48, 'knees do not open')
    assert(Math.abs(left.ankle.z - right.ankle.z) > 0.14, 'shins are parallel')
  }
  cameraAt(38, 45)
  count(0)
  pose(next, next === 'sit' ? 1 : 0, next === 'sit' ? '' : 'news')
  actors[2].visible = false
  cameraAt(38)
  count(7, false)
  actors[2].visible = true
  actors[2].generation = (actors[2].generation || 0) + 1
  cameraAt(7)
  count(8)
  for (let i = 0; i < 16; i++) {
    const { knee, ankle, angle } = leg(i)
    const h = soleHeight(i)
    assert(h > -0.002 && h < (next === 'sit' ? 0.031 : 0.002), next + ' floating foot ' + h)
    assert(knee.y - ankle.y > 0.25, next + ' folded shin')
    // One foot can stretch forward. A seated pair must retain a bent knee.
    if (next === 'sit') {
      assert(angle > 12 && angle < 137, 'unreachable bench angle ' + angle)
      if (i % 2) assert(Math.max(leg(i - 1).angle, angle) > 50, 'both knees straight on bench')
    } else assert(angle > 0 && angle < 25, 'standing knee angle ' + angle)
  }
}
console.log('Pose changes and visibility OK')

// Test all phases separately, without advancing the simulation clock.
for (const kind of ['walk', 'jog']) {
  pose(kind)
  const samples = 180
  const run = kind === 'jog'
  const last = []
  let air = 0,
    kick = 0,
    kneeMax = 0,
    contactError = 0,
    hipPulse = 0
  for (let k = 0; k <= samples; k++) {
    const phase = k / samples
    for (const a of actors) a.step = phase * Math.PI * 2
    draw()
    count(actors.length)
    for (let i = 0; i < actors.length; i++) {
      let nearFloor = Infinity
      for (let j = 0; j < 2; j++) {
        const n = i * 2 + j
        const { hip, angle } = leg(n)
        const h = soleHeight(n)
        assert(Number.isFinite(h) && h > -0.015, kind + ' foot under path ' + h)
        assert(angle > 2 && angle < 135, kind + ' knee angle ' + angle)
        if (k) hipPulse = Math.max(hipPulse, Math.abs(hip.y - last[n]))
        last[n] = hip.y
        nearFloor = Math.min(nearFloor, h)
        kneeMax = Math.max(kneeMax, angle)
        kick = Math.max(kick, h)
        const stride = (phase + (j ? 0 : 0.5)) % 1
        if (stride <= (run ? 0.36 : 0.57)) contactError = Math.max(contactError, Math.abs(h))
      }
      if (nearFloor > 0.01) air++
    }
  }
  console.log(kind, { phases: (samples + 1) * actors.length, air, kick, kneeMax, contactError, hipPulse })
  assert(hipPulse < 0.01, 'pelvis jumps between steps')
  assert(contactError < 0.01, 'planted sole loses contact')
  assert(run ? air > 80 : air === 0, 'unexpected aerial phase')
  assert(kick > (run ? 0.19 : 0.04) && kneeMax > (run ? 86 : 37), 'stiff recovery')
}
console.log('Gait OK')
