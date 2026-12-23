import { tr, lineData } from './i18n.js'
import { preferences, styleMask } from './line-style.js'
import { Vector3 } from 'three'
import { hotelSight, hotelGreetings, hotelRemarks, diningPairs, nightPeriod } from './hotel-people.js'
import { encounters } from './encounters.js'
import { finale } from './viewing.js'
import { voices } from './voices.js'
import { exchanges } from './exchanges.js'
import { counterLines, duties, notTrading } from './service-lines.js'
import { scenery, personalities } from './harbor-lines.js'
import { receptiveness, types } from './temperament.js'

const { hypot, min, max, abs, floor } = Math
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z)
const staff = (a) => a.kind === 'staff'
const present = (a) => a.visible && !a.cabin && !a.bike
const seated = (a) => a.seat > 0.76
const bench = (a) => a.slot?.bench && seated(a)

export function period(hour, show) {
  if (show) return 'show'
  if (nightPeriod(hour)) return 'late'
  if (hour >= finale) return 'after'
  if (hour >= 18.35) return 'waiting'
  if (hour >= 16.55) return 'dusk'
  if (hour >= 14) return 'afternoon'
  if (hour >= 11) return 'noon'
  return hour >= 6.85 ? 'morning' : 'dawn'
}

function activity(a, when) {
  if (a.cardBreak) return 'cardBreak'
  if (a.waitingForFriend) return 'wait'
  if (a.pose === 'wait') return a.state === 'pickup' ? 'pickup' : 'wait'
  if (a.hand === 'unpack') return when === 'after' || when === 'late' ? 'packing' : 'setup'
  if (a.hand === 'laptop') return 'laptop'
  if (a.hand === 'book' && a.slot?.inside) return 'reading'
  if (a.pose === 'mat' && a.setup) return 'setup'
  if (a.hand === 'water' || a.goods === 'lemon') return 'drink'
  if (a.goods === 'ice') return 'ice'
  if (a.goods === 'fish' || a.goods === 'yoYo') return 'prize'
  if (a.hand === 'dog' || a.pose === 'dog') return 'dog'
  if (a.pose === 'jog') return 'run'
  if (a.pose === 'cards') return 'cards'
  if (a.pose === 'photo' || a.hand === 'friend') return 'photo'
  if (a.pose === 'pose' || a.pose === 'review') return 'portrait'
  if (a.hand === 'book' || a.hand === 'news') return 'book'
  if (a.hand === 'phone') return 'phone'
  if (a.hand === 'coffee' || a.goods === 'latte' || a.pose === 'coffee') return 'coffee'
  if (a.hand === 'snack' || ['takoyaki', 'apple', 'soba', 'dango', 'corn', 'candy'].includes(a.goods))
    return 'snack'
  if (a.child) return when === 'show' ? 'childShow' : when === 'after' ? 'childEnd' : 'child'
  if (a.pose === 'mat') return when === 'after' || !seated(a) ? when : 'mat'
  if (bench(a)) return 'bench'
  if (a.pose === 'rail') return 'sea'
  if (a.seat > 0 || a.resting) return 'bench'
  if (a.pose === 'walk') return 'walk'
  return when
}

// Return a valid opening topic for a particular ordered pair. Children speak
// first to the accompanying adult, photographers to their own subject, etc.
export function topics(a, b, when, hour) {
  if (a.state !== 'event' || b.state !== 'event' || a.waitingForFriend || b.waitingForFriend || a === b) return
  const d = gap(a, b)
  if (a.pose === 'photo' && b.pose === 'pose' && a.slot.place === b.slot.place && d < 5) return ['photo', 'pose']
  if (d > 2.65) return
  if (a.pose === 'dining' && b.pose === 'dining') return [when === 'show' ? 'diningShow' : 'dining']
  if ([a,b].some(p => p.hand === 'laptop' || (p.hand === 'book' && p.slot?.inside))) return
  if (a.pose === 'review' && b.pose === 'review' && a.slot.place === b.slot.place) return ['review']
  if (a.cardBreak || b.cardBreak) {
    if (a.cardBreak && b.cardBreak && a.slot.mat === b.slot.mat) return ['cardBreak']
    return
  }
  if (a.pose === 'cards' && b.pose === 'cards' && a.slot.mat === b.slot.mat) return ['cards', 'rematch']
  const blanket = a.pose === 'mat' && b.pose === 'mat' && a.slot.mat === b.slot.mat
  const parent = blanket && a.child && !b.child && a.household && a.household === b.household && a.household.parents.includes(b.id)
  const benches = bench(a) && bench(b) && d < 1.28
  const watching =
    blanket ||
    benches ||
    (a.pose === 'rail' && b.pose === 'rail' && d < 1.56) ||
    (a.pose === 'stand' && b.pose === 'stand' && d < 1.48)
  if (watching) {
    if (when === 'late' && !blanket && !a.child && !b.child) return [nightPeriod(hour)]
    const shared = a.attention?.scene
    if (shared && shared === b.attention?.scene && !(blanket && (a.child || b.child) && (when === 'show' || when === 'after'))) {
      if (shared === 'fireworks') return ['fireworks', 'show', 'echo']
      if (shared === 'finale') return ['finale', 'after']
      if (shared !== 'daylight' && shared !== 'nightHarbor') return [shared]
      if (!benches && !blanket) return when === 'waiting' ? [shared, 'before'] : [shared, 'trip']
    }
    if (when === 'show') return parent ? ['family'] : ['show', 'echo']
    if (when === 'after') {
      if (parent) return ['familyEnd']
      return blanket ? ['pack', 'after'] : ['after', 'home']
    }
    if (blanket) {
      if (a.setup || b.setup || a.hand === 'unpack' || b.hand === 'unpack') return
      const eating = a.goods || b.goods || a.hand === 'snack' || b.hand === 'snack'
      return hour >= 17.7 && !eating ? ['mat', 'before', 'supper'] : ['mat', 'before']
    }
    if (when === 'waiting') return ['before', 'sky']
    if (benches) return !a.child && !b.child ? ['stocks', 'bench', 'trip'] : ['bench', 'trip']
    return ['sky', 'trip']
  }
  if (a.slot?.chair && b.slot?.chair && seated(a) && seated(b) && d < 1.43)
    return b.hand === 'coffee' || b.goods === 'latte' ? ['coffee', 'trip'] : ['trip']
}

// Clearances include low seats and tables. Only tall volumes and the café
// walls should occlude speech. Clip the eye-to-speaker segment against each.
function blocks([x, X, z, Z], eye, a) {
  const dx = a.x - eye.x,
    dz = a.z - eye.z
  if (max(a.x, eye.x) < x || min(a.x, eye.x) > X || max(a.z, eye.z) < z || min(a.z, eye.z) > Z) return false
  if (x <= a.x && a.x <= X && z <= a.z && a.z <= Z) return false
  const l = dx ? (x - eye.x) / dx : -Infinity,
    r = dx ? (X - eye.x) / dx : Infinity
  const p = dz ? (z - eye.z) / dz : -Infinity,
    q = dz ? (Z - eye.z) / dz : Infinity
  return max(0, min(l, r), min(p, q)) < min(1, max(l, r), max(p, q))
}

// On the quietest nights the only guest still walking may have a dog.
const dogWalks = {
  late: {
    ambient: ['再走一小圈就回家啦。', '今晚倒是舍不得回去了。', '慢点，别把人家吵醒了。'],
    answer: ['睡前得陪它走一圈，不然它总挠门。', '刚下班。它在门口等我遛它呢。', '白天人多，它更喜欢晚上来。'],
  },
  midnight: {
    ambient: ['我俩倒好，谁也睡不着。', '嘘，让大家好好睡觉。', '都半夜了，你还这么精神啊。'],
    answer: ['我睡不着，就带它出来走走。', '半夜听见它在门口哼哼，只好带它出来啦。', '刚下夜班，它一见我就把牵引绳叼来了。'],
  },
  firstLight: {
    ambient: ['天还没亮就把我叫醒了……', '走慢点，太阳还没出来呢。', '等下看完日出就回去吃早饭。'],
    answer: ['早啊。它每天都比我的闹钟醒得早。', '天刚蒙蒙亮，它就趴在门口等我了。', '我们来等日出。你也起得好早啊。'],
  },
}

const details = {
  late: {
    ...voices.late,
    greeting: ['这么晚了，你也来吹吹风？', '坐吧，我也刚走累了。', '晚上好，你也不急着回去呀？'],
    pair: [
      ['明早还得上班吧？', '嗯，再吹五分钟风就回去。'],
      ['白天这里可坐不下来。', '是啊，晚上才有这么多空位。'],
      ['你困了没？', '刚才还困呢，一吹风又清醒了。'],
    ],
  },
  midnight: {
    ambient: [
      '翻来覆去也睡不着，还是出来走走舒服。',
      '早知道就不喝那杯咖啡了……',
      '都过十二点了啊。',
      '刚下夜班，正好吹吹风。',
      '这会儿连自己的脚步声都听得清。',
      '再听会儿浪声就回去睡觉。',
      '对岸就剩几扇窗还亮着了。',
      '总算有点困了……',
    ],
    answer: [
      '我有点睡不着，就出来走走。你呢？',
      '你也没睡呀？我还以为这儿就我一个人。',
      '躺了半天也没睡着，出来吹吹风倒有点困了。',
      '我刚下夜班，回家前想看一眼海。',
      '下午那觉睡得太久了，到现在还精神着呢。',
      '你听，半夜的浪声是不是特别清楚？',
      '我一换地方就睡不着。还好这附近能散散步。',
      '平时这时候我早睡了，今晚想多看会儿夜景。',
    ],
    greeting: ['你也睡不着啊？坐会儿吧。', '咦，这个点还能碰到人。', '坐吧，陪我听会儿浪声。'],
    pair: [
      ['你不是说困了吗？', '一躺下又睡不着了。'],
      ['现在几点了？', '过零点了，咱们也该回去了。'],
      ['半夜出来走走还挺舒服的。', '嗯，就是风有点凉了。'],
      ['还在想白天的事？', '嗯，陪我再待一会儿吧。'],
    ],
  },
  firstLight: {
    ambient: ['这么早，海鸥都还没叫呢。', '天快亮了吧。', '再等会儿，应该就能看见日出了。', '起得太早，肚子都饿了。'],
    answer: [
      '早呀，你也赶着来看日出？',
      '我醒得太早，干脆出来走走。',
      '天还没亮我就出门了，没想到还有人比我早。',
      '刚下夜班，想等天亮了再回去睡。',
      '你说，海上第一艘船几点出发呀？',
    ],
    greeting: ['早呀，一起等日出吗？', '你也起这么早？', '清晨这儿还挺凉的，坐吧。'],
    pair: [
      ['闹钟还没响我就醒了。', '难怪你比我还早到。'],
      ['等到日出再走？', '好啊，正好看完去吃早饭。'],
      ['这么早就饿了？', '昨晚没吃多少嘛。'],
    ],
  },
  cardBreak: {
    ambient: ['正好歇会儿，吹吹海风。', '刚才那手还真没想到。', '等人齐了再发牌吧。'],
    answer: ['正歇着呢，想一起玩吗？', '地垫上还有位置，要来一手吗？', '先喘口气，待会儿再开一局。'],
    pair: [
      ['要不喝点水再接着玩？', '好啊，我也想歇一歇。'],
      ['刚才那手，你是不是在诈我？', '等下回摊牌，你就知道啦。'],
      ['还等谁吗？', '有人过来就一起玩吧。'],
      ['咱们先把牌理理？', '你歇会儿，我来洗。'],
    ],
  },
  laptop: {
    ambient: ['把今天拍的照片先备份一下。', '这一段改完就合上电脑。', '糟糕，充电线好像落在家里了。', '刚才的海面拍出来像撒了金粉。', '还差两页，喝口咖啡再写。', '先保存，别又忘了。'],
    answer: ['在整理旅行照片呢。你也去了港塔吗？', '我借这里的灯光赶一会儿稿。', '能帮我看一眼吗？这两张海景你更喜欢哪张？', '我在写游记。来过好几次，还是有新发现。', '这儿有点背景声，我反而能专心。'],
  },
  reading: {
    ambient: ['这一页看完再喝咖啡。', '坐在灯下，字看得清楚多了。', '原来开头那句话是这个意思啊。', '差一点就读完这一章了。', '借来的书可别沾上咖啡。'],
    answer: ['这是本推理小说，你也喜欢看吗？', '靠窗这儿看书很舒服，抬头就能看到港口。', '我习惯在这儿看几页书，再慢慢走回家。', '刚好读到精彩的地方，等我一下呀。'],
  },
  drink: {
    ambient: ['嗯，喝口水舒服多了。', '走了这么久，该补点水了。', '慢慢喝，别呛到。'],
    answer: ['你也记得喝点水呀。', '让我喝一口再说。', '带点喝的出来逛会舒服些。'],
  },
  ice: {
    ambient: ['再不吃要化啦！', '刨冰入口就化了。', '冰得牙齿一激灵。'],
    answer: ['你喜欢哪种味道的刨冰？', '我得趁它还没化吃完。', '这刨冰真细，推荐你也尝尝。'],
  },
  prize: {
    ambient: ['刚才真是好手气。', '这可得小心拿好。', '回去要给大家看看。'],
    answer: ['猜猜这是在哪里赢的？', '刚才的游戏可好玩了。', '你看，刚才玩游戏赢的！'],
  },
  pickup: {
    ambient: ['回程应该很顺利吧。', '看看有没有落下什么。', '先在这里排队吧。'],
    answer: ['我要回去了，下次见。', '你也准备走啦？', '我在这里等车呢。'],
  },
  setup: {
    ambient: ['把这一角拉平一点。', '东西一样一样拿出来吧。', '留个地方放包。'],
    answer: ['等我们铺好再聊吧。', '我们在整理地垫呢。', '稍微让一下，我把东西放下。'],
  },
  packing: {
    ambient: ['大件先放在下面吧。', '最后再叠地垫。', '小东西都装好了吗？'],
    answer: ['我在收拾呢，回头见。', '看完烟花，该打包回家了。', '帮我看一眼，有没有落下东西？'],
  },
  portrait: {
    ambient: ['刚才那个角度怎么样呢？', '笑起来自然点才好看。', '今天这组照片应该不错。'],
    answer: ['我和朋友在拍照呢。', '你也喜欢纪念照吗？', '这个拍照的地方不错吧。'],
  },
  ask: { answer: ['你好，我先点个单。', '等我买好东西再聊。'] },
  prepare: { answer: ['我在等店员备货呢。', '我这份马上就好了。'] },
  offer: { answer: ['稍等，我先接一下。', '我这份好了，回头聊！'] },
  received: { answer: ['刚拿到手，正要走呢。', '这家服务挺周到的。'] },
}
function makeBubble() {
  const css = document.createElement('style')
  css.textContent = `
    #harborSpeech {
      position:absolute; left:0; top:0; width:max-content; max-width:min(20em, 82vw);
      border-radius:16px; padding:.61em .95em; color:#142d42; background:var(--paper);
      font:550 clamp(14px,1.06vw,18px)/1.46 "PingFang SC","Microsoft YaHei",sans-serif;
      letter-spacing:.025em; text-align:center; text-wrap:balance; pointer-events:none;
      filter:drop-shadow(0 3px 7px #071a3145); --paper:rgba(255,253,246,.96);
    }
    #harborSpeech[data-kind=aside] {--paper:rgba(16,39,56,.89); color:#f6f7f6; font-size:clamp(13px,1vw,16px)}
    #harborSpeech[data-kind=reply] {--paper:#fff6d7}
    #harborSpeech[data-speaker]:before, #harborSpeech[data-name]:before {content:attr(data-speaker); display:inline-block;
      line-height:1.45; padding:0 .43em; margin-right:.55em; vertical-align:.08em; font-size:.78em;
      background:#246858; color:white; border-radius:.55em; font-weight:600}
    #harborSpeech[data-speaker="${tr("顾客")}"]:before {background:#3b6286}
    #harborSpeech[data-name]:before {content:attr(data-name); white-space:nowrap}
    #harborSpeech[data-name][data-speaker]:before {content:attr(data-speaker) " · " attr(data-name)}
    #harborSpeech[data-kind=aside][data-name]:before {color:#adf2df; background:#ffffff12}
    #harborSpeech[data-side] {max-width:min(19em,68vw)}
    #harborSpeech[data-side]:after {display:none}
    #harborSpeech:after {content:""; position:absolute; left:var(--tail); bottom:-8px;
      border:9px solid transparent; border-top-color:var(--paper); border-bottom:0; transform:translateX(-50%)}
    #harborSpeech:not([hidden]) { animation:words-in .15s ease-out }
    @keyframes words-in {from {opacity:0; margin-top:4px} to {opacity:1; margin-top:0}}
    @media(prefers-reduced-motion: reduce){#harborSpeech {animation:none!important}}
  `
  document.head.append(css)
  const bubble = document.createElement('div')
  bubble.id = 'harborSpeech'
  bubble.hidden = true
  document.getElementById('hud').append(bubble)
  return bubble
}

export function makeDialogue({ life, camera, front, obstacles = [], seed = 1, nav }) {
  const eye = new Vector3(),
    point = new Vector3(),
    bubble = makeBubble()
  const walls = obstacles.filter(
    ([x, X, z, Z]) =>
      (X - x >= 1.8 && Z - z > 1.6) ||
      (x > 41.9 && z >= 22 && max(X - x, Z - z) > 2.5) ||
      (x === -7.23 && z === -0.94) ||
      (z === 22.15 && Z === 22.81),
  )
  const recent = new Map(),
    approaches = new WeakMap(),
    history = new Map(),
    welcomes = new Map(),
    stages = new WeakMap()
  let index = (seed | 0) >>> 0
  const random = () => (index = (Math.imul(1664525, index) + 1013904223) >>> 0) / 4294967296
  const choose = (items) => items[floor(random() * items.length)]
  function draw(items) {
    const prev = history.get(items) || []
    // Avoid the last two lines, also across different pair combinations.
    const fresh = items.filter(
      (v) => !prev.some((p) => (Array.isArray(v) ? p[0] === v[0] || p[1] === v[1] : p === v)),
    )
    const v = choose(fresh.length ? fresh : items)
    history.set(items, [v, ...prev].slice(0, min(2, items.length - 1)))
    return v
  }
  let now = 0,
    lastMove,
    sitting,
    neighborGeneration,
    greetAt = Infinity,
    neighbor,
    seek,
    hour = 12,
    when = 'noon',
    next = 0.65,
    active,
    scan = 0
  function canSee(a, target) {
    if (a.kind === 'hotel') return hotelSight(a, eye)
    // The till is inside the stall volume. Only the open counter gives a view.
    if (staff(a) && !a.cabin && !a.shop.cafe && a.z > 17.34 && a.z < 20.68) {
      if (!a.onDuty || eye.z >= 17.34) return false
      const atCounter = a.x + ((eye.x - a.x) * (17.34 - a.z)) / (eye.z - a.z)
      if (abs(atCounter - a.shop.x) > 2.05) return false
    }
    return !walls.some((box) => blocks(box, eye, target))
  }
  function near(a) {
    return present(a) && gap(a, eye) <= 6.8 && abs(eye.y - (a.floor || 0) - 1.3) <= 3.5 && canSee(a, a)
  }
  function project(a) {
    if (a.speechHead) point.setFromMatrixPosition(a.speechHead.matrixWorld)
    else
      point.set(
        a.x,
        (a.floor || 0) +
          (a.height || 1) * (1.56 - (a.seat || 0) * (['mat', 'cards'].includes(a.pose) ? 0.73 : 0.36)),
        a.z,
      )
    point.y += a.hand === 'umbrella' ? .61 * a.height :
      (a.child ? .215 : .18) * (a.height || 1) + (a.hat >= 0 ? .058 : 0)
    point.applyMatrix4(front.matrixWorld).project(camera)
    return abs(point.x) < 0.99 && point.y > -0.88 && point.y < 1.22 && abs(point.z) < 1
  }
  function showTurn() {
    const { a, text: source, kind } = active
    const text = tr(source)
    const projected = project(a)
    // A person seated shoulder to shoulder is usually outside the field of
    // view. Only a direct seatmate greeting may follow the screen edge.
    const side = !projected && active.beside && neighbor === a ? (a.x < sitting.x ? 'left' : 'right') : ''
    if (!projected && !side) {
      bubble.hidden = true
      return
    }
    if (side) bubble.dataset.side = side
    else delete bubble.dataset.side
    if (bubble.textContent !== text) bubble.textContent = text
    if (a.displayName) {
      if (bubble.dataset.name !== a.displayName) bubble.dataset.name = a.displayName
    } else delete bubble.dataset.name
    const speaker = tr(side ? (side === 'left' ? '左侧邻座' : '右侧邻座') : active.speaker)
    if (bubble.dataset.speaker !== speaker) {
      if (speaker) bubble.dataset.speaker = speaker
      else delete bubble.dataset.speaker
    }
    if (bubble.dataset.kind !== kind) bubble.dataset.kind = kind
    bubble.hidden = false
    const w = bubble.offsetWidth,
      h = bubble.offsetHeight
    const x = side ? (side === 'left' ? 20 : innerWidth - 20) : (1 + point.x) * innerWidth * 0.5,
      y = side ? innerHeight * .44 : (1 - point.y) * innerHeight * 0.5
    const left = max(9, min(innerWidth - w - 9, x - w * 0.5))
    bubble.style.setProperty('--tail', min(w - 16, max(16, x - left)) + 'px')
    bubble.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(max(12, y - h - 14)) + 'px,0)'
  }
  function say(a, text, kind = 'aside', reply = null) {
    const end = now + min(4.8, 1.9 + (lineData(text)?.[1] ?? text.length) * 0.105)
    const speaker = a.desk ? '酒店前台' : staff(a) ? '店员' : a.order ? '顾客' : undefined
    active = {
      a,
      text,
      kind,
      end,
      reply,
      generation: a.generation,
      when,
      pose: a.pose,
      cardBreak: a.cardBreak,
      shift: a.shift,
      speaker,
      beside: kind === 'reply' && neighbor === a,
      scene: a.attention?.scene,
      hand: a.hand,
      order: a.order,
      stage: a.order?.stage,
    }
    recent.set(a, end + 4 + random() * 5)
    next = end + 1.4 + random() * 1.8
    return text
  }
  // Keep the actual subject. Tone and choice of details may differ even
  // for two visitors looking in precisely the same direction.
  function line(a, list) {
    const preference = preferences[a.personality]
    const liked = preference && list.filter(s => (lineData(s)?.[2] ?? styleMask(s)) & preference)
    if (liked?.length && random() < .65) {
      const fresh = liked.filter(s => !history.get(list)?.includes(s))
      if (fresh.length) {
        const text = choose(fresh)
        history.set(list, [text, ...(history.get(list) || [])].slice(0,2))
        return text
      }
    }
    return draw(list)
  }
  function solo(a, answer) {
    if (a.kind === 'hotel') return draw(hotelRemarks[a.desk ? nightPeriod(hour) || 'reception' : life.show ? 'diningShow' : 'dining'])
    const slot = activity(a, when)
    const scene = a.attention?.scene
    const field = answer ? 'answer' : 'ambient'
    // A night walk takes precedence over generic scenery and personality lines.
    if (when === 'late' && slot === 'dog') return line(a, dogWalks[nightPeriod(hour)][field])
    if (when === 'late' && ['walk', 'bench', 'sea', 'late'].includes(slot))
      return line(a, details[nightPeriod(hour)][field])
    if (scene && (scene !== 'daylight' || random() < .72)) return line(a, scenery[scene][field])
    const personal = personalities[a.personality]
    if (personal && !a.child && !a.hand && !a.goods && !a.order &&
        (slot === 'walk' || slot === 'bench' || a.pose === 'rest') && random() < .67)
      return draw(personal[field])
    const focus = when === 'show' || when === 'after'
    // Specific actions win over incidental remarks (e.g. a seated visitor
    // never wonders where to sit). Viewers can still react to the fireworks.
    const watching = ['mat', 'bench', 'sea'].includes(slot) && focus
    const strolling = ['walk', 'sea'].includes(slot) && !a.resting && !(a.seat > 0)
    const key = (watching && random() < 0.8) || (strolling && random() < 0.5) ? when : slot
    return line(a, (details[key] || voices[key])[field])
  }
  function address(a, text) {
    const result = say(a, text, 'reply')
    if (!a.slot?.pair && !a.order && !a.setup && !a.campWork?.lower && !['jog','ball','wait'].includes(a.pose)) {
      const y = (a.floor || 0) + a.height * (1.56 - (a.seat || 0) * (a.pose === 'mat' ? .73 : .36))
      a.conversation = {
        x: eye.x, z: eye.z, start: life.time, end: life.time + active.end - now,
        pitch: Math.atan2(eye.y - y, max(.5, gap(a,eye))),
      }
      active.contact = a.conversation
    }
    return result
  }
  function sharedSeat() {
    const seat = nav?.seat?.bench ? nav.seat : null
    const other = seat && life.benchNeighbor(seat)
    if (sitting !== seat || neighbor !== other || other?.generation !== neighborGeneration) {
      sitting = seat
      neighbor = other
      neighborGeneration = other?.generation
      greetAt = Infinity
      const previous = other && approaches.get(other)
      if (!other || seat.age > 1.8 || (previous?.generation === other.generation && now < previous?.until)) return
      // An overheard remark just before sitting down isn't an introduction.
      if (active?.a === other && active.kind !== 'reply') active = null
      if (random() < receptiveness(other, true)) greetAt = now + .86 + random() * .68
    }
    if (!other || now < greetAt || seat.age < .58) return
    greetAt = Infinity
    if (!near(other) || active?.kind === 'reply' || other.pose === 'wait') return
    const scene = other.attention?.scene
    const list = when === 'late' && !other.child ? details[nightPeriod(hour)].greeting
      : scene && (scene !== 'daylight' || random() < .4)
      ? scenery[scene].greeting : personalities[other.personality].greeting
    address(other, line(other, list))
    approaches.set(other, { generation: other.generation, welcomed: true, until: now + 8 })
  }
  const meetings = encounters(life, nav, canSee)
  function talk(a) {
    if (!a || !present(a)) return ''
    const recognition = meetings.greet(a,hour)
    if (recognition) return address(a,recognition)
    if (a.kind === 'hotel') return address(a, draw(hotelGreetings(a, hour, life.show)))
    if (staff(a)) {
      welcomes.set(a, a.welcomeAt)
      const options = a.onDuty
        ? counterLines[a.shop.item].greeting
        : notTrading[hour * 60 < a.shop.open ? 'before' : 'after']
      return say(a, draw(options), 'reply')
    }
    if (a.personality) {
      if (a === neighbor) greetAt = Infinity
      const old = approaches.get(a)
      const known = old?.generation === a.generation && old.until > now
      if (known && !old.welcomed) return ''
      const willing = known || random() < receptiveness(a, false)
      approaches.set(a, { generation: a.generation, welcomed: false, until: now + (willing ? 1.7 : 7 + random() * 6) })
      if (!willing) {
        recent.set(a, now + 9)
        if (random() < .34) return address(a, draw(personalities[a.personality].decline))
        if (active?.a === a) active = null
        next = max(next, now + 1.4)
        nav?.toast((a.displayName || '对方') + '没有回应', 1260)
        return ''
      }
    }
    if (a.order) return say(a, draw((details[a.order.stage] || details.ask).answer), 'reply')
    return address(a, solo(a, true))
  }
  function purchase(shopId, name) {
    const a = life.actors.find((s) => staff(s) && s.shop.id === shopId && s.onDuty)
    if (!a) return ''
    welcomes.set(a, a.welcomeAt)
    const lines = counterLines[a.shop.item].handoff
    return say(
      a,
      !name || (!a.shop.cafe && random() < 0.52) ? draw(lines) : '给您，' + name + '。谢谢光临！',
      'reply',
    )
  }

  function counter(a, crowd) {
    if (!a.onDuty) return
    const o = a.serving,
      lines = counterLines[a.shop.item]
    if (!o) {
      if (a.welcomeAt >= 0 && a.welcomeAt !== welcomes.get(a) && gap(a, eye) < 3.68) {
        welcomes.set(a, a.welcomeAt)
        if (!(active?.a === a && active.kind === 'reply')) say(a, draw(lines.greeting), 'reply')
        return true
      }
      return
    }
    const b = crowd.find((v) => !staff(v) && v.order === o && v.state === 'event')
    if (!b || o.stage === stages.get(o)) return
    stages.set(o, o.stage)
    if (o.stage === 'ask') say(b, draw(lines.request), 'chat')
    else if (o.stage === 'prepare')
      say(a, choose(['好的，稍等一下。', '好的，马上就来。', '好嘞，请稍等。']), 'chat')
    else if (o.stage === 'offer') say(a, draw(lines.handoff), 'chat')
    else if (o.stage === 'received') say(b, choose(['谢谢！', '收到啦，谢谢。', '辛苦啦！']), 'chat')
    else return
    return true
  }
  function listen() {
    const move = life.table?.message
    if (move && move !== lastMove && life.time - move.time < 2.3 && move.a.pose === 'cards' &&
        (!move.a.cardBreak || ['leave','arrive'].includes(move.action)) &&
        move.generation === move.a.generation && near(move.a) && project(move.a) &&
        (!active || ['late','loss','tired','arrive','leave'].includes(move.action))) {
      lastMove = move
      say(move.a, move.text, 'chat')
      return
    }
    const crowd = []
    if (eye.z < -67 && eye.y > 6.5)
      for (const a of life.hotelPeople || [])
        if (near(a) && gap(a, eye) < 4.8 && project(a)) crowd.push({ a, score: gap(a, eye) + abs(point.x) })
    for (const a of life.actors)
      if (near(a) && project(a)) {
        const notice = a.attention && !['daylight','nightHarbor'].includes(a.attention.scene) ? 1.2 : 0
        crowd.push({ a, score: gap(a, eye) + abs(point.x) * 2 + random() * 0.8 - notice })
      }
    const neighbors = crowd.sort((a, b) => a.score - b.score).map((s) => s.a)
    const reacting = neighbors.find(a => a.remark?.until > life.time && !(a.remark.after > life.time))
    if (reacting && !active) {
      say(reacting,reacting.remark.text,'chat')
      reacting.remark = null
      return
    }
    if (neighbors.some((a) => staff(a) && counter(a, neighbors))) return
    if (active || now < next) return
    next = now + 0.38
    const ready = neighbors.filter((a) => !a.order && !a.serving && a !== neighbor && now >= (recent.get(a) ?? 0))
      .filter((a) => {
        if (!a.personality || a.slot?.pair || a.child || a.pose === 'mat') return true
        if (random() < min(1, .73 * types[a.personality].chat)) return true
        recent.set(a, now + 3 + 3 * random())
        return false
      })
    let best
    for (const a of ready) {
      if (staff(a)) continue
      for (const b of ready) {
        const pool = topics(a, b, when, hour)
        if (!pool) continue
        const priority = pool[0].startsWith('family') ? 3 : pool[0] === 'photo' ? 2 : 1
        if (!best || best.priority < priority) best = { a, b, pool, priority }
      }
    }
    if (best) {
      const { a, b, pool } = best,
        key = choose(pool)
      const [cue, response] = draw(details[key]?.pair || scenery[key]?.pair || diningPairs[key] || exchanges[key])
      const reply = { a: b, text: response, key, generation: b.generation }
      say(a, cue.replace('家长', b.female ? '妈妈' : '爸爸'), 'chat', reply)
      return
    }
    const a = ready[0]
    if (!a) return
    if (staff(a)) {
      if (!a.onDuty) {
        if (duties[a.shift]) say(a, draw(duties[a.shift]))
      } else if (!a.alert) {
        const lines = counterLines[a.shop.item]
        if (a.hand !== 'phone' && a.hand !== 'shelf' && random() < 0.55) say(a, draw(lines.call), 'chat')
        else say(a, draw(duties[a.hand] && random() < 0.6 ? duties[a.hand] : lines.aside))
      }
    } else say(a, solo(a, false))
  }
  function update(t, dt, state) {
    now = t
    hour = state.hour
    when = period(hour, life.show)
    if (seek !== state.seek) {
      active = null
      seek = state.seek
      next = t + 0.42
      scan = 0
      recent.clear()
      welcomes.clear()
    }
    camera.updateMatrixWorld()
    front.worldToLocal(eye.copy(camera.position))
    meetings.notice(eye,point,t,hour,project)
    if (life.table?.joined || life.benchNeighbor?.(nav?.seat)?.conversation?.duel) {
      active = null
      bubble.hidden = true
      return
    }
    sharedSeat()
    if (active) {
      const { a, end, reply, generation, pose, shift } = active
      if (
        !near(a) ||
        (active.beside && neighbor !== a) ||
        (active.scene && active.scene !== a.attention?.scene) ||
        a.generation !== generation ||
        a.cardBreak !== active.cardBreak ||
        a.shift !== shift ||
        (active.order && (active.order !== a.order || active.stage !== a.order.stage)) ||
        (active.kind === 'aside' && active.hand !== a.hand) ||
        active.when !== when ||
        a.pose !== pose
      ) {
        active = null
        next = t + 0.32
      } else if (t >= end) {
        active = null
        if (
          reply &&
          near(reply.a) &&
          reply.a.generation === reply.generation &&
          topics(a, reply.a, when, hour)?.includes(reply.key)
        )
          say(reply.a, reply.text, 'chat')
      }
    }
    if (active?.contact) {
      // The simulation can run faster than the UI. Keep the stop in sync
      // with the actual reply bubble, even while the day is fast-forwarded.
      active.contact.end = life.time + (active.end - now) * (state.speed || 1)
      active.contact.x = eye.x
      active.contact.z = eye.z
    }
    if (t >= scan && active?.kind !== 'reply') {
      scan = t + 0.21
      listen()
    }
    if (active) showTurn()
    else bubble.hidden = true
  }
  return { update, talk, purchase, canSee, get speaking() { return !bubble.hidden && active?.a } }
}
