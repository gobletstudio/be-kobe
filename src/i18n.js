// Keep the simulation's source labels, IDs and dialogue selection independent of the UI.
import ui from './locales/ui.json' with { type: 'json' }
import daily from './locales/daily.json' with { type: 'json' }
import pairs from './locales/pairs.json' with { type: 'json' }
import stories from './locales/stories.json' with { type: 'json' }

const languageTags = { cn: 'zh-CN', jp: 'ja', en: 'en' }
const preference = 'be-kobe.language'
function readLanguage() {
  if (typeof window === 'undefined') return 'cn'
  const code = new URLSearchParams(location.search).get('lang')?.toLowerCase()
  if (Object.prototype.hasOwnProperty.call(languageTags, code)) return code
  try {
    const saved = localStorage.getItem(preference)
    if (Object.prototype.hasOwnProperty.call(languageTags, saved)) return saved
  } catch { /* Storage may be disabled for file URLs. */ }
  return 'cn'
}
const standalone = typeof __KOBE_LANG__ === 'string'
export const lang = standalone ? __KOBE_LANG__ : readLanguage()
const lines = typeof __KOBE_LINES__ === 'undefined' ? [] : __KOBE_LINES__
// An encoded line carries its translation, original length and personality mask.
// Keep the prefix for a child's dynamic choice of parent until the final lookup.
export function lineData(text) {
  if (!lines.length) return
  if (text[0] === '@') return lines[Number(text.slice(1))]
  if (text[2] === '@' && /^(妈妈|爸爸|家长)/.test(text)) return lines[Number(text.slice(3))]
}

// Only use fragment substitution for composed UI text. Dialogue is matched as
// a complete sentence so a person's name or a word in a reply stays intact.
const fragments = new RegExp(Object.keys(ui)
  .filter(s => s.length > 1 && s.length < 40)
  .sort((a,b) => b.length - a.length)
  .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gu')

export function translator(code) {
  if (code === 'cn') return source => source
  const en = code === 'en'
  const col = en ? 0 : 1
  const lookup = key => /^(妈妈|爸爸)@/.test(key) ? undefined :
    lineData(key)?.[0] ?? (ui[key] ?? daily[key] ?? pairs[key] ?? stories[key])?.[col]
  function translate(source) {
    if (!source || typeof source !== 'string') return source
    const value = lookup(source)
    if (value != null) return value
    if (!/[\u3400-\u9fff]/.test(source)) return source
    const text = source.trim().replace(/[ \t\r\n]+/g, ' ')
    const clean = lookup(text)
    if (clean != null) return clean
    if (/^(妈妈|爸爸)/.test(text)) {
      const line = lookup('家长' + text.slice(2))
      const parent = text.startsWith('妈妈') ? (en ? 'Mom' : 'お母さん') : (en ? 'Dad' : 'お父さん')
      if (line) return line.replace('{parent}', parent)
    }
    const sale = text.match(/^给您，(.+)。谢谢光临！$/)
    if (sale) return lookup('给您，{商品名}。谢谢光临！').replace('{item}', translate(sale[1]))
    const result = text.match(/^你出(石头|剪刀|布)，我出(石头|剪刀|布)。(.+)$/)
    if (result) return lookup('你出') + lookup(result[1]) + lookup('，我出') + lookup(result[2]) +
      (en ? '. ' : '。') + translate(result[3])
    const finished = text.match(/^(.+) · 已[吃喝]完$/)
    if (finished) return (en ? 'Finished · ' : text.endsWith('喝完') ? '飲み終わり · ' : '完食 · ') + translate(finished[1])
    if (text.endsWith('中') && lookup(text.slice(0,-1))) return lookup(text.slice(0,-1))
    const wait = text.match(/^(.+)接驳区(?:　·　约 (\d+) 秒后(下车|上车))?$/)
    if (wait) {
      const zone = translate(wait[1]) + (en ? ' stop' : '乗り場')
      if (!wait[2]) return zone
      return zone + ' · ' + (en ? (wait[3] === '下车' ? 'Exit' : 'Board') + ' in ~' + wait[2] + ' s'
        : '約' + wait[2] + '秒後に' + (wait[3] === '下车' ? '降車' : '乗車'))
    }
    if (text.startsWith('手里还有')) return (en ? 'Still holding · ' : '手に持っています · ') + translate(text.slice(4))
    const named = ['没有回应','准备走了，下次再玩吧。','笑着摆了摆手，想安静坐一会儿。','抬头朝你摇了摇尾巴'].find(s => text.endsWith(s))
    if (named) {
      const name = text.slice(0, -named.length)
      return (lookup(name) ?? name) + (named === '没有回应' ? '' : ' · ') + lookup(named)
    }
    const bought = text.match(/^(.+)　¥(\d+) (· (?:未营业|玩一次|购买))$/)
    if (bought) return translate(bought[1]) + '　¥' + bought[2] + ' ' + lookup(bought[3])
    const use = text.match(/^(喝|吃|收好)　(.+)$/)
    if (use) return lookup(use[1]) + ' · ' + translate(use[2])
    const label = text
      .replace(/^第 (\d+) 手/, (_,n) => en ? 'Hand ' + n : '第' + n + 'ハンド')
      .replace(/轮到(.+)行动$/, (_,name) => en ? 'Turn · ' + name : name + 'の番')
      .replace(/你赢得/g, en ? 'You won' : 'あなたの獲得額')
      .replace(/赢得/g, en ? ' won' : 'の獲得額')
    return label.replace(fragments, key => ui[key][col])
  }
  return translate
}
export const tr = translator(lang)

export function localizeTree(root) {
  if (lang === 'cn') return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node; (node = walker.nextNode());) {
    if (['SCRIPT','STYLE'].includes(node.parentElement.tagName)) continue
    const key = node.data.trim()
    if (key) node.data = node.data.replace(key, () => tr(key))
  }
  for (const el of root.querySelectorAll('[title],[aria-label]'))
    for (const attr of ['title','aria-label'])
      if (el.hasAttribute(attr)) el.setAttribute(attr, tr(el.getAttribute(attr)))
}

export function setupLanguage() {
  document.documentElement.lang = languageTags[lang]
  document.title = tr(document.title)
  localizeTree(document.body)
  const offline = standalone && location.protocol === 'file:'
  if (offline) {
    const group = document.getElementById('edition')
    group.removeAttribute('title')
    group.removeAttribute('aria-label')
  }
  for (const button of document.querySelectorAll('[data-language]')) {
    if (offline) {
      if (button.dataset.language !== lang) button.remove()
      else button.disabled = true
    }
    button.setAttribute('aria-pressed', String(button.dataset.language === lang))
    button.onclick = () => {
      const next = button.dataset.language
      if (next === lang) return
      try { localStorage.setItem(preference, next) } catch { /* URL is sufficient. */ }
      const url = new URL(location.href)
      if (standalone) {
        url.pathname = new URL('BE-KOBE-v0.5.0-' + next.toUpperCase() + '.html', url).pathname
        url.searchParams.delete('lang')
      } else url.searchParams.set('lang', next)
      location.assign(url.href)
    }
  }
}
