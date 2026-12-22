// Run from the source root: node tools/talk517.cjs
// Counts one bubble or reply per record. Paired exchanges contain two turns.
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { runInNewContext } = require('node:vm')
const assert = require('node:assert/strict')
const load = file => import(pathToFileURL(path.resolve(file)).href)
const read = file => fs.readFileSync(file, 'utf8')
function between(source, start, end) {
  const i = source.indexOf(start), j = source.indexOf(end, i + 1)
  assert(i >= 0 && j > i, 'Check source boundaries around ' + start)
  return source.slice(i, j)
}
// Inspect private data declarations in memory without changing application exports.
const strings = data => typeof data === 'string' ? [data] : Object.values(data).flatMap(strings)
const size = rows => new Set(rows).size
async function count() {
  const { voices } = await load('voices.js')
  const { exchanges } = await load('exchanges.js') // includes festival-pairs.js
  const { scenery, personalities } = await load('harbor-lines.js')
  const { counterLines, duties, notTrading } = await load('service-lines.js')
  const { hotelRemarks, diningPairs } = await load('hotel-people.js')
  const dialogue = read('dialogue.js')
  const { dogWalks, details } = runInNewContext(
    between(dialogue, 'const dogWalks =', 'function makeBubble(') + '\n;({dogWalks, details})', { voices })
  // These two arrays are referenced by both tables but only written once.
  for (const key of ['ambient','answer']) {
    assert.equal(details.late[key], voices.late[key])
    delete details.late[key]
  }
  const greetings = runInNewContext(between(read('hotel-people.js'), 'const greetings =', 'export function hotelGreetings(') + '\n;greetings')
  const { byPerson, byStreet } = runInNewContext(
    between(read('poker-lines.js'), 'const byPerson =', 'export function pokerLine(') + '\n;({byPerson, byStreet})')
  const common = [...between(dialogue, 'function counter(', 'function listen(').matchAll(/choose\((\[[^\]]+\])\)/g)]
    .flatMap(([, array]) => runInNewContext(array))
  assert(common.length > 0)
  const handoff = between(dialogue, 'function purchase(', 'function counter(').match(/'([^']+)' \+ name \+ '([^']+)'/)
  assert(handoff)
  const blocks = {
    voices, exchanges, scenery, personalities, activities: [dogWalks, details],
    service: [counterLines, duties, notTrading, common, handoff[1] + '{商品名}' + handoff[2]],
    hotel: [greetings, hotelRemarks, diningPairs], poker: [byPerson, byStreet],
  }
  const rows = strings(blocks)
  const pairs = [
    ...Object.values(exchanges).flat(), ...Object.values(diningPairs).flat(),
    ...[...Object.values(scenery), ...Object.values(details)].flatMap(o => o.pair || []),
  ]
  assert(rows.every(s => s.trim() === s && s.length > 0))
  assert(pairs.every(p => p.length === 2))
  const seen = new Set(), duplicates = new Set()
  for (const s of rows) {
    if (seen.has(s)) duplicates.add(s)
    seen.add(s)
  }
  const report = {
    records: rows.length, unique: seen.size, duplicates: [...duplicates],
    pairedExchanges: pairs.length, uniquePairs: size(pairs.map(p => JSON.stringify(p))),
    parentCues: pairs.filter(([q]) => q.includes('家长')).length,
    recordsBySource: Object.fromEntries(Object.entries(blocks).map(([name, data]) => [name, strings(data).length])),
    detailCounts: Object.fromEntries(Object.entries({counterLines, duties, notTrading, common,
      greetings, hotelRemarks, diningPairs, byPerson, byStreet}).map(([key, data]) => [key, strings(data).length])),
    groupCounts: Object.fromEntries(Object.entries({voices, exchanges, scenery, personalities, counterLines, duties})
      .map(([name, data]) => [name, Object.keys(data).length])),
    overnight: {
      visitor: strings([voices.late, details.late, details.midnight, details.firstLight, dogWalks]).length,
      reception: strings(['late', 'midnight', 'firstLight'].map(k => [greetings[k], hotelRemarks[k]])).length,
    },
  }
  return { rows, report }
}
module.exports = count
if (require.main === module) count().then(({ report }) => console.log(JSON.stringify(report, null, 2)))
  .catch(e => { console.error(e); process.exitCode = 1 })
