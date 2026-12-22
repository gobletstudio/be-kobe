const esbuild = require('esbuild'),
  assert = require('node:assert/strict')
const code = esbuild.buildSync({
  stdin: {
    contents: "export {makeLife} from './life.js';export {modelFor} from './transport.js'",
    resolveDir: __dirname,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'cjs',
  external: ['three'],
}).outputFiles[0].text
const m = { exports: {} }
new Function('module', 'require', code)(m, require)
const { makeLife, modelFor } = m.exports
const features = ['eyes', 'brows', 'mouth', 'nose', 'face', 'hair']
const accessories = ['earrings', 'glasses', 'necklace', 'watch'],
  bins = [0, 0, 0, 0, 0],
  kinds = {}
const labels = [...features, 'skin', 'coat', 'hat', 'pack', 'bag', 'shoes', 'top', 'kimono', ...accessories]
for (const k of labels) kinds[k] = new Set()
for (let seed = 0; seed < 256; seed++) {
  const seen = new Set()
  const { actors } = makeLife(seed)
  const party = actors.filter((a) => a.kind === 'festival')
  assert.equal(party.length, 140)
  assert.equal(party.filter((a) => a.kimono >= 0).length, 112)
  for (const actor of actors) {
    for (const name of labels) if (actor[name] !== -1) kinds[name].add(actor[name])
    const fingerprint = labels.map((k) => actor[k]).join(',')
    assert(!seen.has(fingerprint), 'duplicate appearance')
    seen.add(fingerprint)
    const [lo, hi] = actor.child ? [38, 50] : actor.female ? [0, 20] : [20, 38]
    for (const key of features) assert(actor[key] >= lo && actor[key] < hi)
    bins[accessories.filter((k) => actor[k] >= 0).length]++
  }
}
for (const [k, s] of Object.entries(kinds)) assert.equal(s.size, k === 'skin' || accessories.includes(k) ? 10 : 50)
console.log(Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v.size])))
const total = bins.reduce((x, y) => x + y, 0),
  distribution = bins.map((n) => n / total)
for (const [i, v] of [0.5, 0.25, 0.125, 0.0625, 0.0625].entries()) assert(Math.abs(distribution[i] - v) < 0.012)
console.log({ total, bins, distribution })
const counts = {}
for (const [mode, n] of [
  ['car', 55],
  ['bus', 10],
  ['bike', 10],
])
  for (let i = 0; i < n; i++) {
    const v = modelFor(mode, i)
    ;(counts[v.type] ??= new Set()).add(v.id)
  }
for (const [k, n] of Object.entries({ sedan: 30, suv: 15, mpv: 10, bus: 10, bike: 10 })) assert.equal(counts[k].size, n)
console.log('Catalog and accessories OK')
