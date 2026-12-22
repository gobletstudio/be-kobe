import { angleToShow, finale } from './viewing.js'

// Keep one temperament for the whole visit, including trips away from the mat.
// Character generation never consumes the simulation's route/wardrobe draws.
export const types = {
  friendly: {
    reply: 0.97,
    greet: 0.84,
    chat: 1.5,
    pace: 1,
    linger: 1.14,
    outing: 0.74,
    walk: 0.21,
    sites: { sit: 2, coffee: 2 },
    hands: ['', '', 'water'],
    picnic: ['friend', 'friend', 'snack'],
  },
  quiet: {
    reply: 0.48,
    greet: 0.09,
    chat: 0.38,
    pace: 0.95,
    linger: 1.22,
    outing: 0.39,
    walk: 0.18,
    sites: { sit: 4, rest: 2, buy: 0.4 },
    hands: ['book', 'music', 'book'],
    picnic: ['', 'music'],
  },
  curious: {
    reply: 0.93,
    greet: 0.68,
    chat: 1.3,
    pace: 1.02,
    linger: 0.95,
    outing: 0.88,
    walk: 0.31,
    sites: { rail: 3, buy: 2 },
    hands: ['news', 'phone', ''],
    picnic: ['phone', 'friend'],
  },
  active: {
    reply: 0.8,
    greet: 0.44,
    chat: 0.95,
    pace: 1.1,
    linger: 0.76,
    outing: 0.85,
    walk: 0.54,
    sites: { rest: 2, sit: 0.45 },
    hands: ['music', 'water'],
    picnic: ['water', 'fan'],
  },
  foodie: {
    reply: 0.89,
    greet: 0.52,
    chat: 1.1,
    pace: 0.99,
    linger: 1.07,
    outing: 0.96,
    walk: 0.14,
    sites: { order: 5, buy: 5, coffee: 3 },
    hands: ['water', 'phone'],
    picnic: ['snack', 'snack', 'water'],
  },
  artistic: {
    reply: 0.76,
    greet: 0.36,
    chat: 0.77,
    pace: 0.96,
    linger: 1.2,
    outing: 0.55,
    walk: 0.2,
    sites: { rail: 5, rest: 2 },
    hands: ['', 'book', ''],
    picnic: ['friend', '', ''],
  },
  hurried: {
    reply: 0.35,
    greet: 0.07,
    chat: 0.41,
    pace: 1.15,
    linger: 0.64,
    outing: 0.82,
    walk: 0.45,
    sites: { rest: 2, sit: 0.5 },
    hands: ['phone', 'phone', ''],
    picnic: ['phone', 'water'],
  },
  thoughtful: {
    reply: 0.73,
    greet: 0.27,
    chat: 0.68,
    pace: 0.91,
    linger: 1.28,
    outing: 0.46,
    walk: 0.2,
    sites: { rail: 3, sit: 3 },
    hands: ['', 'news', 'book'],
    picnic: ['', 'fan', ''],
  },
}
const names = Object.keys(types)
export function personality(seed, id, generation) {
  let n = Math.imul(seed ^ Math.imul(id + 1, 73856093), 15485863) ^ Math.imul(generation, 19349663)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return names[(n >>> 13) % names.length]
}

export function chooseSite(a, options, random, hour) {
  const profile = types[a.personality]
  const lowSun = (hour > 5.65 && hour < 6.8) || (hour > 17 && hour < 18.45)
  const weights = options.map((s) => {
    const taste = profile.sites[s.kind] ?? 1
    return taste * (lowSun && s.kind === 'rail' ? 2.4 : 1)
  })
  let draw = random() * weights.reduce((x, y) => x + y, 0)
  for (let i = 0; i < options.length; i++) if ((draw -= weights[i]) <= 0) return options[i]
  return options.at(-1)
}

const { abs, atan2, asin, cos, sin, PI } = Math
const labels = {
  sunrise: '看日出',
  sunset: '看落日',
  afterglow: '看晚霞',
  moon: '赏月',
  fireworks: '看烟火',
  finale: '回味烟火',
  daylight: '看海',
  nightHarbor: '看港口夜景',
}
const hands = {
  laptop: '用笔记本电脑',
  phone: '看手机',
  music: '听音乐',
  book: '读书',
  news: '看报',
  dog: '遛狗',
  umbrella: '撑伞散步',
  unpack: '整理地垫',
  snack: '吃点心',
  coffee: '喝咖啡',
  water: '喝水',
  fireCam: '拍烟火',
  friend: '拍照',
  preview: '看照片',
  fan: '扇风',
  wave: '招手',
  talk: '聊天',
}
const poses = {
  cards: '打牌',
  jog: '跑步',
  ball: '踢球',
  walk: '散步',
  photo: '拍照',
  pose: '摆姿势',
  sit: '休息',
  wait: '等候',
  mat: '野餐',
  coffee: '休息',
  review: '看照片',
  rail: '看海',
  benchView: '观景',
  stand: '驻足',
  buy: '购物',
  order: '点单',
  dog: '遛狗',
  umbrella: '撑伞散步',
}
export function activityLabel(a) {
  if (a.waitTraffic) return '等待过街中'
  if (a.state === 'pickup') return '等车中'
  if (a.waitingForFriend) return '等同伴中'
  if (a.state === 'leave') return '返程中'
  if (a.order) {
    if (a.order.stage === 'prepare') return '等餐中'
    if (a.order.stage === 'offer' || a.order.stage === 'received') return '取餐中'
    return '点单中'
  }
  // Headphones are an accessory to the runner's or walker's current action.
  if (a.pose === 'jog' || (a.pose === 'walk' && a.hand === 'music')) return poses[a.pose] + '中'
  return (labels[a.attention?.scene] || hands[a.hand] || poses[a.pose] || '休息') + '中'
}

// The sun and its opposite (the moon) are the same two directions as in
// bay.js. An actor facing the city should not describe the moon over the bay.
export function harborFocus(a, state, show) {
  if (
    a.state !== 'event' ||
    a.order ||
    a.outing ||
    a.goods ||
    a.setup ||
    a.bike ||
    a.cabin ||
    a.z > 15 ||
    a.slot?.chair ||
    (a.resting && a.seat < 0.8)
  )
    return null
  if (!['rail', 'stand', 'mat', 'rest', 'sit', 'benchView'].includes(a.pose)) return null
  if (a.hand && !['water', 'music', 'fan', 'fireCam'].includes(a.hand)) return null
  const { hour, height, azimuth } = state
  const aim = (scene, yaw, pitch) => {
    const delta = atan2(sin(yaw - a.yaw), cos(yaw - a.yaw))
    if (abs(delta) > 1.32) return null
    // Low sightlines behind the freestanding BE KOBE sign are blocked.
    if (pitch < 0.15 && a.z > 0 && cos(yaw) < -0.1 && abs(a.x - a.z * Math.tan(yaw)) < 7.3) return null
    return { scene, yaw, pitch }
  }
  if (show) return aim('fireworks', angleToShow(a.x, a.z), 0.24)
  if (hour >= finale && hour < finale + 0.46) return aim('finale', angleToShow(a.x, a.z), 0.1)
  if (height == null || azimuth == null) return null
  if (height >= -0.014 && height < 0.2 && (hour < 6.86 || hour > 17.1))
    return aim(hour < 12 ? 'sunrise' : 'sunset', PI - azimuth, asin(height))
  if (hour > 18 && hour < 18.56) return aim('afterglow', PI - azimuth, 0.08)
  if (height < -0.1) {
    const moon = aim('moon', -azimuth, asin(-height))
    if (moon && cos(moon.yaw) < -0.25) return moon
  }
  if (hour > 5.4 && hour < 6) return null
  return aim(height < 0 ? 'nightHarbor' : 'daylight', PI, 0)
}

export function receptiveness(a, greeting) {
  const profile = types[a.personality]
  if (!profile) return 1
  let odds = greeting ? profile.greet : profile.reply
  if (a.state === 'leave' || a.waitingForFriend || a.order) odds *= 0.57
  if (a.hand === 'music') odds *= 0.25
  if (
    ['book', 'news', 'laptop', 'phone', 'unpack', 'fireCam', 'friend'].includes(a.hand) ||
    ['photo', 'pose', 'cards', 'jog'].includes(a.pose)
  )
    odds *= 0.56
  if (a.attention && !greeting) odds += 0.07
  return Math.min(0.99, odds)
}
