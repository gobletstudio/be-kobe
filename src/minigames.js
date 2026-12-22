import { tr, localizeTree } from './i18n.js'
import { legal, bestHand } from './holdem.js'
import { types } from './temperament.js'

const streets = ['翻牌前', '翻牌', '转牌', '河牌', '结算']
const moves = { fold: '弃牌', sb: '小盲', bb: '大盲', call: '跟注', check: '过牌', raise: '加注', allin: '全下' }
const signs = ['石头', '剪刀', '布']
const button = (action, title, cls = '') =>
  '<button data-game="' + action + '" class="' + cls + '">' + title + '</button>'
const dealer = '<i title="庄家" class="dealer">D</i>'
function card(id) {
  if (id == null) return '<span class="playing-card empty"></span>'
  const suit = Math.floor(id / 13)
  const rank = id % 13 === 8 ? '10' : '23456789TJQKA'[id % 13]
  return '<span class="playing-card s' + suit + '">' + rank + '<b>' + '♠♥♣♦'[suit] + '</b></span>'
}
function opponent(g, p) {
  const i = g.players.indexOf(p),
    last = g.log
      .slice()
      .reverse()
      .find((m) => m.seat === i)
  const winning = g.payouts[i] > 0
  const reveal = g.showdown && !p.folded
  const status = p.folded
    ? '弃牌'
    : g.done
      ? winning
        ? '赢得 ' + g.payouts[i]
        : g.hands[i]
      : !p.stack
        ? '全下 ' + p.total
        : g.turn === i
          ? '思考中'
          : last?.street === g.street
            ? moves[last.action] + (p.bet ? ' ' + p.bet : '')
            : '等待'
  return (
    '<div class="opponent ' +
    (winning ? 'won' : p.folded ? 'folded' : g.turn === i ? 'thinking' : '') +
    '">' +
    '<div><strong>' +
    (i === g.button ? dealer : '') +
    p.name +
    '</strong><span class="chips">' +
    p.stack +
    '</span>' +
    '<small>' +
    status +
    '</small></div>' +
    (reveal ? '<div class="row">' + p.cards.map(card).join('') + '</div>' : '') +
    '</div>'
  )
}
function controls(t) {
  const g = t.hand,
    p = g.players[t.hero]
  if (t.phase === 'queue') return '<div class="waiting">已留座，等这手打完就发牌给你。</div>'
  if (t.phase === 'result') {
    const win = g.players
      .map((v, i) => (g.payouts[i] ? v.name + '赢得 ' + g.payouts[i] + (g.hands[i] ? ' · ' + g.hands[i] : '') : ''))
      .filter(Boolean)
    const reason = !t.players.length ? '牌友都走了，这桌就到这里。' : !t.human.stack ? '你的娱乐筹码用完了。' : ''
    return (
      '<div class="summary"><div><strong>' +
      (t.hero < 0 ? '牌局结束' : win.join('　')) +
      '</strong>' +
      (reason ? '<div>' + reason + '</div>' : '') +
      '</div><div class="row">' +
      button('exit', '离桌') +
      (t.canContinue ? button('again', '再来一手', 'primary') : '') +
      '</div></div>'
    )
  }
  if (g.turn !== t.hero)
    return (
      '<div class="waiting">' +
      (p.folded ? '你已弃牌　·　' : !p.stack ? '你已全下　·　' : '') +
      '轮到' +
      g.players[g.turn].name +
      '行动</div>'
    )
  const { call, min, max, canRaise } = legal(g)
  const raise = canRaise
    ? '<div class="raise"><input type="range" aria-label="本轮加注到" min="' +
      min +
      '" max="' +
      max +
      '" value="' +
      min +
      '">' +
      button('raise', (min === max ? '全下 ' : '加至 ') + min, 'raise-btn') +
      '</div>'
    : ''
  return (
    '<div class="choices">' +
    button('fold', '弃牌') +
    button(call ? 'call' : 'check', call ? (call === p.stack ? '全下跟注 ' : '跟注 ') + call : '过牌', 'primary') +
    raise +
    '</div>'
  )
}
function poker(t) {
  const g = t.hand,
    p = g.players[t.hero],
    pos = t.human.place
  const order = (v) => (pos - v.place + 4) % 4
  const lineup = g.players.filter((v) => !v.human).sort((a, b) => order(a) - order(b))
  const name = p && g.board.length >= 3 && !p.folded ? bestHand([...g.board, ...p.cards]).name : ''
  const caption = p ? '第 ' + t.round + ' 手' : '等待入局'
  return (
    '<div class="game-top"><div>德州扑克 <span>' +
    caption +
    '　·　盲注 10 / 20</span></div>' +
    button('exit', t.phase === 'hand' ? '弃局离桌' : '离桌') +
    '</div>' +
    '<div class="lineup">' +
    lineup.map((v) => opponent(g, v)).join('') +
    '</div>' +
    '<div class="game-base">' +
    '<div class="hand-board"><div class="cards-view">' +
    '<div class="my-hand"><div class="caption">' +
    (t.hero === g.button ? dealer : '') +
    '你 <span class="chips">' +
    (p?.stack ?? 1000) +
    '</span></div>' +
    '<div class="row">' +
    [0, 1].map((i) => card(p?.cards[i])).join('') +
    '</div></div>' +
    '<div class="board"><div class="caption">' +
    streets[g.street] +
    '<span>' +
    name +
    '</span></div>' +
    '<div class="row">' +
    [0, 1, 2, 3, 4].map((i) => card(g.board[i])).join('') +
    '</div></div>' +
    '<div class="pool">底池<strong>' +
    g.pot +
    '</strong><small>' +
    (p ? '已投入 ' + p.total : '娱乐筹码') +
    '</small></div>' +
    '</div>' +
    controls(t) +
    '</div></div>'
  )
}
export function makeGames(life, nav) {
  const panel = document.createElement('div')
  panel.id = 'minigame'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.hidden = true
  document.body.append(panel)
  let table, revision, duel
  const declined = new WeakMap()
  function show(name) {
    document.body.classList.add('playing')
    panel.hidden = false
    panel.setAttribute('aria-label', tr(name))
    document.getElementById('hud').inert = true
  }
  function close() {
    if (table) {
      if (life.table === table) table.leave()
      table = null
      if (nav.seat?.poker) nav.stand()
    }
    if (duel && duel.other.conversation === duel.contact) duel.other.conversation = null
    duel = null
    document.body.classList.remove('playing')
    document.getElementById('hud').inert = false
    panel.hidden = true
    panel.replaceChildren()
  }
  function update() {
    if (table) {
      if (table !== life.table || !nav.seat?.poker || !table.joined) return close()
      if (revision !== table.revision) {
        revision = table.revision
        panel.innerHTML = poker(table)
        localizeTree(panel)
      }
    }
    if (duel) {
      if (life.benchNeighbor(nav.seat) !== duel.other || duel.until < life.time) {
        nav.toast(duel.other.displayName + '准备走了，下次再玩吧。')
        close()
      }
    }
  }
  function join(t) {
    if (t !== life.table || !t.join()) return nav.toast('这一桌暂时不能加入')
    table = t
    revision = -1
    nav.playTable(t)
    show('草坪德州扑克')
    update()
  }
  function renderDuel() {
    const { me, them, other, over } = duel
    panel.innerHTML =
      '<div class="game-top"><div>长椅猜拳 <span>三局两胜</span></div>' +
      button('exit', '结束') +
      '</div>' +
      '<div class="game-base"><div class="hand-board duel">' +
      '<div class="score">你　<b>' +
      me +
      '　∶　' +
      them +
      '</b>　' +
      other.displayName +
      '</div>' +
      '<div class="choices">' +
      (over ? button('exit', '结束', 'primary') : signs.map((s, i) => button(i, s)).join('')) +
      '</div></div></div>'
    localizeTree(panel)
  }
  function invite(other) {
    if (!other) return
    const no = declined.get(other)
    if (
      (no?.generation === other.generation && no.until > life.time) ||
      Math.random() > types[other.personality].reply ||
      other.end < life.time + 2
    ) {
      declined.set(other, { generation: other.generation, until: life.time + 9 })
      return nav.toast(other.displayName + '笑着摆了摆手，想安静坐一会儿。')
    }
    nav.free()
    nav.lookAtNeighbor(other, true)
    const until = life.time + 46
    const contact = {
      x: nav.seat.x,
      z: nav.seat.z,
      start: life.time,
      end: until,
      pitch: 0,
      duel: true,
      sign: 0,
      thrown: life.time,
    }
    other.conversation = contact
    other.end = Math.max(other.end, life.time + 16)
    duel = { other, contact, until, me: 0, them: 0, line: '好呀！石头、剪刀、布……' }
    show('长椅猜拳')
    renderDuel()
  }
  function throwSign(i) {
    if (!duel || duel.over || !signs[i]) return
    const j = Math.floor(Math.random() * 3),
      result = (j - i + 3) % 3
    duel.contact.sign = j
    duel.contact.thrown = life.time
    if (result === 1) duel.me++
    if (result === 2) duel.them++
    duel.over = Math.max(duel.me, duel.them) === 2
    duel.line =
      '你出' +
      signs[i] +
      '，我出' +
      signs[j] +
      '。' +
      (duel.over
        ? duel.me === 2
          ? '你赢啦，真厉害！'
          : '哈哈，我先拿下两局！'
        : ['一样呀，再来！', '你拿一分。', '这回我赢啦。'][result])
    duel.other.end = Math.max(duel.other.end, life.time + 9)
    renderDuel()
  }
  panel.addEventListener('input', (e) => {
    if (e.target.type !== 'range') return
    panel.querySelector('.raise-btn').textContent =
      tr(e.target.value === e.target.max ? '全下' : '加至') + ' ' + e.target.value
  })
  panel.addEventListener('click', (e) => {
    const action = e.target.closest('[data-game]')?.dataset.game
    if (!action) return
    if (action === 'exit') return close()
    if (duel) return throwSign(+action)
    if (action === 'again') table.again()
    else table.play(action, Number(panel.querySelector('input')?.value))
    update()
  })
  addEventListener(
    'keydown',
    (e) => {
      if (panel.hidden) return
      e.stopImmediatePropagation()
      if (e.code === 'Escape') {
        e.preventDefault()
        close()
      }
    },
    true,
  )
  return {
    get active() {
      return !panel.hidden
    },
    get lines() {
      if (duel) return [{ a: duel.other, text: duel.line, generation: duel.other.generation }]
      if (!table) return []
      if (table.reports.length && (table.phase !== 'hand' || table.hand.log.length === 2)) return table.reports
      return table.message ? [table.message] : []
    },
    join,
    invite,
    update,
  }
}
