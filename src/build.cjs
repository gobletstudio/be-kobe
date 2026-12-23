const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')
const read = file => fs.readFileSync(file, 'utf8')
const editions = ['cn', 'jp', 'en']
const sale = '给您，{商品名}。谢谢光临！'

// Source dialogue doubles as the translation key. Replace only complete entries
// (individual strings and pipe-separated lists) in the dialogue data modules.
// Each edition ships the selected wording once, with the original timing and tone.
async function compile(lang, entrySource) {
  if (!editions.includes(lang)) throw Error('Unknown edition: ' + lang)
  const { styleMask } = await import('./line-style.js')
  const tables = {}
  const lines = []
  const ids = new Map()
  const seen = new Set()
  const col = lang === 'en' ? 0 : 1
  for (const name of ['daily','stories','pairs','ui']) {
    const table = tables[name] = {}
    if (lang === 'cn') continue
    const data = JSON.parse(read('locales/' + name + '.json'))
    for (const [key, translations] of Object.entries(data)) {
      if (name === 'ui' || key === sale) {
        // The English buffet cards also display the Japanese dish names.
        table[key] = lang === 'jp' ? [null, translations[1]] : [translations[0]]
      } else {
        const id = (key.startsWith('家长') ? '家长@' : '@') + lines.length
        ids.set(key, id)
        lines.push([translations[col], key.length, styleMask(key)])
      }
    }
    if (name === 'ui' && lang === 'en') {
      for (const key of JSON.parse(read('../docs/items517.json')).hotelNames) table[key] = data[key]
    }
  }
  const plugin = {
    name: 'single-language',
    setup(build) {
      build.onLoad({ filter: /locales[\\/](daily|stories|pairs|ui)\.json$/ }, ({ path: file }) => ({
        contents: JSON.stringify(tables[path.basename(file, '.json')]), loader: 'json',
      }))
      if (lang === 'cn') return
      const sources = /[\\/](voices|exchanges|festival-pairs|dialogue|harbor-lines|hotel-people|poker-lines|service-lines)\.js$/
      build.onLoad({ filter: sources }, ({ path: file }) => ({
        contents: read(file).replace(/(?<=['|])[^'|\r\n]+(?=['|])/g, text => {
          if (!ids.has(text)) return text
          seen.add(text)
          return ids.get(text)
        }),
        loader: 'js',
      }))
    },
  }
  const result = await esbuild.build({
    ...(entrySource ? { stdin: { contents: entrySource, resolveDir: process.cwd() } } : { entryPoints: ['main.js'] }),
    write: false, bundle: true, minify: true, metafile: true,
    legalComments: 'none', format: 'iife', target: 'es2020', charset: 'utf8',
    define: { __KOBE_LANG__: JSON.stringify(lang), __KOBE_LINES__: JSON.stringify(lines) },
    plugins: [plugin],
  })
  if (seen.size !== ids.size) throw Error('Unmatched dialogue: ' + [...ids.keys()].filter(k => !seen.has(k)).join(', '))
  return result
}

async function build(publish) {
  const html = read('index.html').replace('/* GAMES */', () => read('games.css'))
  const notices = '<!-- Gimei | https://github.com/willnet/gimei\n' + read('Gimei-LICENSE.txt') +
    ' -->\n<!-- Three.js | ' + read('node_modules/three/LICENSE') + ' -->\n'
  const output = {}
  const loadingText = '正在载入神户港'
  const [en, jp] = JSON.parse(read('locales/ui.json'))[loadingText]
  const loader = { cn: loadingText, en, jp }
  for (const lang of editions) {
    const bundle = (await compile(lang)).outputFiles[0].text
    const name = 'BE-KOBE-v0.5.0-' + lang.toUpperCase() + '.html'
    // The loading screen is visible while the single-file script is still in transit.
    const page = html.replace(loadingText, loader[lang])
      .replace('<html lang="zh-CN">', '<html lang="' + ({ cn: 'zh-CN', jp: 'ja', en: 'en' })[lang] + '">')
    output[name] = page.replace('<!-- BUNDLE -->', () =>
      notices + '<script>' + bundle.replace(/<\/script/gi, '<\\/script') + '</script>')
  }
  output['index.html'] = read('entry.html')
  fs.mkdirSync('dist', { recursive: true })
  for (const [name, text] of Object.entries(output)) {
    fs.writeFileSync('dist/' + name, text)
    if (publish) fs.copyFileSync('dist/' + name, '../' + name)
    console.log(name, Buffer.byteLength(text), 'bytes')
  }
}
module.exports = { compile }
if (require.main === module) build(process.argv.includes('--publish')).catch(e => {
  console.error(e)
  process.exitCode = 1
})
