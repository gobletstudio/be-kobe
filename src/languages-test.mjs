import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import inspectDialogue from './tools/talk517.cjs'
import { translator } from './i18n.js'
import { styleMask } from './line-style.js'
import build from './build.cjs'
import { runInNewContext } from 'node:vm'

const read = f => JSON.parse(readFileSync(f, 'utf8'))
const ui = read('locales/ui.json')
const { rows } = await inspectDialogue()
const files = ['daily','pairs','stories'].map(f => read('locales/' + f + '.json'))
const translations = Object.assign({}, ...files)
assert.equal(rows.length, 2894)
assert.deepEqual(Object.keys(translations).sort(), [...rows].sort())
assert.equal(files.reduce((n,f) => n + Object.keys(f).length, 0), rows.length)
for (const [key, values] of Object.entries(translations)) {
  assert.equal(values.length, 2)
  for (const value of values) {
    assert.ok(value.trim(), key)
    assert.equal(value.includes('{parent}'), key.includes('家长'), key)
    assert.equal(value.includes('{item}'), key.includes('{商品名}'), key)
  }
}
const { shopNames, hotelNames } = read('../docs/items517.json')
const cn = translator('cn'), en = translator('en'), jp = translator('jp')
for (const key of rows) {
  assert.equal(cn(key), key)
  for (const [i, tr] of [en, jp].entries()) {
    const expected = translations[key][i]
    assert.equal(tr(key), expected, key)
    if (key.includes('家长')) {
      for (const name of ['妈妈','爸爸']) {
        const answer = tr(key.replace('家长', name))
        assert.ok(!answer.includes('{parent}') && !answer.includes(name), answer)
      }
    }
  }
}
for (const name of new Set([...shopNames, ...hotelNames])) {
  assert.ok(ui[name]?.every(s => s.trim()), name)
  for (const tr of [en, jp]) {
    const response = tr('给您，' + name + '。谢谢光临！')
    assert.ok(response.includes(tr(name)) && !response.includes('{item}'), response)
    assert.equal(tr(name + '　¥350 · 购买'), tr(name) + '　¥350 ' + tr('· 购买'))
  }
}
assert.equal(en('取餐 · 鲜虾握寿司'), 'Take · Shrimp nigiri')
for (const [name, english, japanese] of [
  ['神户牛排', 'Kobe beef steak', '神戸牛ステーキ'],
  ['大阪烧', 'Okonomiyaki', 'お好み焼き'],
]) {
  assert.ok(hotelNames.includes(name), 'Missing hotel menu item: ' + name)
  assert.equal(en('取餐 · ' + name), 'Take · ' + english)
  assert.equal(jp('取餐 · ' + name), '取る · ' + japanese)
  assert.equal(en('吃　' + name), 'Eat · ' + english)
  assert.equal(jp('吃　' + name), '食べる · ' + japanese)
  assert.equal(en(name + ' · 已吃完'), 'Finished · ' + english)
  assert.equal(jp(name + ' · 已吃完'), '完食 · ' + japanese)
}
assert.equal(jp('设定起床时间'), '起床時刻を設定')
assert.equal(en('喝　柠檬苏打　80%'), 'Drink · Lemon soda　80%')
assert.equal(en('看海中'), 'Sea views')
assert.equal(en('第 3 手　·　盲注 10 / 20'), 'Hand 3　· Blinds 10 / 20')
assert.equal(jp('你出石头，我出布。这回我赢啦。'), 'あなたはグー、私はパー。今度は私の勝ち。')
// Probe the same replacement and lookup path used by the distributed files.
// Compiled foreign-language lines must retain both speaker preference and timing.
for (const language of ['en', 'jp']) {
  const source = `
    import './dialogue.js'
    import './poker-lines.js'
    import { lang, tr, lineData } from './i18n.js'
    globalThis.check = { lang, tr, lineData }
  `
  const context = { AbortController }
  const bundle = await build.compile(language, source)
  runInNewContext(bundle.outputFiles[0].text, context)
  const { lang, tr, lineData } = context.check
  assert.equal(lang, language)
  const expected = translator(lang)
  const fixed = ['daily','stories','pairs'].flatMap(f => Object.keys(read('locales/' + f + '.json')))
    .filter(k => !k.includes('{商品名}'))
  for (const [index, key] of fixed.entries()) {
    const id = (key.startsWith('家长') ? '家长@' : '@') + index
    assert.deepEqual([...lineData(id)], [expected(key), key.length, styleMask(key)])
    assert.equal(tr(id), expected(key))
    if (key.startsWith('家长')) for (const parent of ['妈妈','爸爸'])
      assert.equal(tr(id.replace('家长', parent)), expected(key.replace('家长', parent)))
  }
  for (const name of [...shopNames, ...hotelNames]) {
    const sale = '给您，' + name + '。谢谢光临！'
    assert.equal(tr(sale), expected(sale))
  }
}
console.log('CN/JP/EN verified for', rows.length, 'lines and', shopNames.length + hotelNames.length, 'menu entries.')
