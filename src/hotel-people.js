import { roster } from './names.js'
import { randomize } from './surfaces.js'
import { hotelPoint, insidePoint, lobbyAngle, floors } from './hotel-plan.js'
import { diningSeats } from './restaurant.js'
import { mealAt } from './island-service.js'

// Residents of the terminal have their own roster. They do not claim park
// seats, participate in the visitor lottery or occupy a bus driver's slot.
export const deskX = 8.89
export const reception = [-6.473, -9.787]
const positions = [
  ...reception.map((z) => [deskX, z, -Math.PI / 2]),
  ...diningSeats.map(({ x, z, yaw }) => [x, z, yaw]),
]

export function makeHotelPeople(life) {
  const rand = randomize(life.seed ^ 0x3e7a417)
  const names = roster(rand)
  const used = new Set([...life.actors, ...(life.drivers || [])].map((a) => a.displayName))
  return positions.map(([u, v, angle], i) => {
    const desk = i < 2
    const female = [0, 2, 5, 7].includes(i)
    const face = () => Math.floor(rand() * (female ? 20 : 18)) + (female ? 0 : 20)
    const { x, z } = hotelPoint(u, v)
    const a = {
      id: 1100 + i,
      generation: 0,
      kind: 'hotel',
      desk,
      child: false,
      female,
      x,
      z,
      yaw: lobbyAngle + angle,
      floor: floors[0],
      slot: desk ? null : { chair: true, inside: true },
      seat: desk ? 0 : 1,
      walk: 0,
      step: 0,
      state: 'event',
      visible: desk,
      pose: desk ? 'reception' : 'dining',
      hand: ['', '', 'coffee', '', '', 'coffee', 'water', ''][i],
      handStart: -rand() * 7,
      phase: rand() * Math.PI * 2,
      skin: [0xffd7b8, 0xedbd9c, 0xe9b28f, 0xf2c7a6, 0xd89d76, 0xffd7bd, 0xefba92, 0xf9cdae][i],
      eyes: face(),
      brows: face(),
      nose: face(),
      mouth: face(),
      face: face(),
      hair: desk ? (i ? 22 : 6) : face(),
      height: (female ? 0.942 : 0.995) + rand() * 0.034,
      hat: -1,
      pack: -1,
      bag: -1,
      kimono: -1,
      shoes: 3,
      shoe: 0x262532,
      style: Math.floor(rand() * 999),
      top: [0, 0, 14, 3, 32, 26, 6, 34][i],
      coat: desk ? 1 : -1,
      hairColor: [0x352936, 0x252332, 0x5c343a, 0x25273c][i % 4],
      shirt: [0x213349, 0x213349, 0xad5155, 0x376776, 0xe2c088, 0x8fae94, 0x414763, 0xebd8b3][i],
      pants: desk ? 0x1d2c42 : i % 2 ? 0x3b3440 : 0x2e4159,
      glasses: i === 3 || i === 7 ? 1 : -1,
      watch: i % 2 ? 2 : -1,
      necklace: -1,
      earrings: female ? 1 : -1,
    }
    do names.assign(a)
    while (used.has(a.displayName))
    used.add(a.displayName)
    if (!desk) {
      // Leave the visible apron before retiring a guest.
      const forecourt = [
        [84.3, -79.06],
        [89.585, -79.06],
        [89.585, -85.34],
        [92.24, -85.34],
        [92.24, -87.63],
      ]
      const path = [
        [u, v],
        ...diningSeats[i - 2].via.map(([x, z]) => [x, z]),
        [-4, -15],
        [3.85, -15],
        [3.85, 8.45],
        ...forecourt.map(([x, z]) => {
          const p = insidePoint(x, z)
          return [p.x, p.z]
        }),
      ]
      let length = 0
      for (let j = 1; j < path.length; j++) {
        const [x, z] = path[j - 1]
        length += Math.hypot(path[j][0] - x, path[j][1] - z)
        path[j].push(length)
      }
      a.meal = { path, length, angle, drink: a.hand, delay: [0, 0, 0.95, 0, 3.25, 4.2, 6.1, 7.15][i] }
    }
    return a
  })
}

export let dinersAtDoor = false
function along(path, d) {
  for (let i = 1; i < path.length; i++) {
    const [u, v, s = 0] = path[i - 1],
      [x, z, end] = path[i]
    if (d <= end) {
      const f = Math.max(0, (d - s) / (end - s))
      return [u + (x - u) * f, v + (z - v) * f]
    }
  }
  return path.at(-1)
}
// Follow the same aisle in reverse when service begins. Only a clock seek or
// a long period away from the hotel snaps guests to their scheduled state.
function updateMeal(a, serving, hour, t, departing) {
  const m = a.meal
  const elapsed = t - m.time
  const jump = m.time == null || elapsed < 0 || elapsed > 2 || hour < m.hour || hour - m.hour > elapsed / 60 + 0.004
  m.time = t
  m.hour = hour
  // At accelerated playback the breakfast party may still be on its way
  // outside when lunch begins. Finish leaving before returning for lunch.
  if (!jump && serving && departing) serving = false
  const target = serving ? 0 : m.length
  if (jump) {
    m.distance = target
    m.begin = t
    a.conversation = null
  } else if (m.serving !== serving) m.begin = t + m.delay
  m.serving = serving
  const old = m.distance
  if (!jump && old === target) return
  if (t < m.begin) return
  const stride = jump ? 0 : Math.min(Math.abs(target - old), elapsed * (old < 0.6 ? 0.68 : 1.89))
  const d = (m.distance = old + (serving ? -stride : stride))
  if (!a.visible && d < m.length) a.generation++
  a.visible = d < m.length
  const [u, v] = along(m.path, d)
  const [x0, z0] = along(m.path, d - 0.38),
    [x1, z1] = along(m.path, d + 0.38)
  const p = hotelPoint(u, v)
  a.x = p.x
  a.z = p.z
  a.seat = Math.max(0, 1 - d / 0.6)
  const theta = Math.atan2(x1 - x0, z1 - z0) + (serving ? Math.PI : 0)
  a.yaw = lobbyAngle + m.angle + Math.atan2(Math.sin(theta - m.angle), Math.cos(theta - m.angle)) * (1 - a.seat)
  a.walk = 1 - a.seat
  a.step += stride * 4.32
  a.slot.chair = d === 0
  a.state = d === 0 ? 'event' : 'move'
  a.pose = d === 0 ? 'dining' : 'walk'
  a.hand = d === 0 ? m.drink : ''
  if (a.visible && Math.abs(v) < 3) dinersAtDoor = true
}

// A reply temporarily draws attention away from the view or the other diner.
export function updateHotelPeople(people, hour, t, dt) {
  dinersAtDoor = false
  const serving = mealAt(hour) !== 'closed'
  const departing = people.some(({ meal: m }) => m && !m.serving && m.distance < m.length)
  for (const a of people) {
    if (!a.desk) updateMeal(a, serving, hour, t, departing)
    const c = a.conversation,
      answering = c?.end > t
    a.glance = (a.glance || 0) + ((answering ? 1 : 0) - (a.glance || 0)) * (1 - Math.exp(-9 * dt))
    if (answering) {
      const angle = Math.atan2(c.x - a.x, c.z - a.z) - a.yaw
      a.lookAngle = Math.atan2(Math.sin(angle), Math.cos(angle))
      a.lookUp = c.pitch
    }
  }
}

export function hotelSight(a, eye) {
  if (eye.y < floors[0] + 0.1 || eye.y > floors[0] + 3.7) return false
  const { x, z } = insidePoint(eye.x, eye.z)
  if (z >= 0 || z <= -70 || Math.abs(x) >= 16.375) return false
  // Separate the dining room and the front desk from through-wall prompts.
  if (a.desk) return x > 2 && x < 9.45
  return a.pose === 'dining' && z < -49
}

// The night shift shares its clock with the visitors out on the promenade.
export function nightPeriod(hour) {
  return hour >= 22 ? 'late' : hour < 4 ? 'midnight' : hour < 5.4 ? 'firstLight' : null
}

const greetings = {
  desk: [
    '欢迎光临！直走到尽头就是客房电梯。',
    '您住在十二楼吧？出电梯右转，找 1206 号房就好。',
    '沿中庭走到尽头就是 ALL FLAGS 海景餐厅。',
    '从房间的阳台，可以俯瞰整个美利坚公园。',
    '早上六点半开始供应早餐，靠窗的座位很受欢迎。',
  ],
  late: [
    '已经很晚了，您还没休息吗？',
    '晚上好，您也喜欢趁人少的时候出门散步吗？',
    '海边这会儿有点凉，您出门记得带件外套。',
    '今晚前台一直有人，您有事随时来找我。',
    '明早六点半就有早餐了。晚安，祝您好梦。',
  ],
  midnight: [
    '这么晚了，您还没休息吗？有什么能帮您的吗？',
    '您也睡不着吗？大堂那边有沙发，可以坐会儿。',
    '凌晨海风凉，您要出去走走的话，记得多穿一件。',
    '您是刚回来吗？辛苦了，早点休息吧。',
    '我今晚值夜班。您要是有什么事，随时找我就好。',
    '这个点大堂特别安静，您听，连海浪声都听得见。',
  ],
  firstLight: [
    '早安，您这么早就起来了？是去看日出吗？',
    '早上好，早餐六点半才开始，您可以先在大堂坐坐。',
    '再过一会儿我就交班了，您今天也起得真早。',
    '早，您要去海边吗？太阳出来前还挺凉的。',
  ],
  morning: [
    '早呀，刚才有艘船从窗前开过去了。',
    '我特意早起，就为了坐在这里吃早餐。',
    '早上的港口真安静，你也来杯咖啡吗？',
  ],
  noon: [
    '从这儿能看到游船进港，像是坐在甲板上。',
    '刚刚去自助餐台转了一圈，甜点还真难选。',
    '靠窗这排景色真好，旁边那桌还空着呢。',
    '你也去过那个白色的地标吗？从这边看好小。',
  ],
  dusk: [
    '日落的时候，海面上铺了一层金光。',
    '我还想在窗边坐一会儿，等码头的灯亮起来。',
    '你看，窗外那艘船也染上了晚霞。',
  ],
  show: [
    '这顿晚餐还有烟火作伴，来得正是时候！',
    '跟你说话都忍不住往窗外看，烟火真美。',
    '我想等下一朵烟火在海面上倒映的时候拍张照。',
  ],
  evening: [
    '从这里还能看见码头一排排的小灯。',
    '玻璃里映着吊灯，像海面上多了几个月亮。',
    '晚餐后我们打算去海边走走，你也去吗？',
  ],
}
export function hotelGreetings(a, hour, show) {
  return greetings[
    a.desk ? nightPeriod(hour) || 'desk' : show ? 'show' : hour < 11 ? 'morning' : hour < 16 ? 'noon' : hour < 18.3 ? 'dusk' : 'evening'
  ]
}

export const hotelRemarks = {
  reception: ['把今天的预订再核对一遍。', '房卡套得再补一些了。', '行李车都推回入口了。'],
  late: ['今晚还有几位客人没到。', '夜班的交接单放这儿了。', '再确认一下明早的叫醒时间。'],
  midnight: ['嘘，轻一点，楼上都睡了。', '夜里一静下来，钟声就特别清楚。', '再去看看门口有没有客人回来。'],
  firstLight: ['该给早班的同事留个条了。', '厨房那边已经忙起来了。', '先把今天退房的名单理一理。'],
  dining: ['从这里看出去，像坐在船上。', '坐在窗边吃饭，时间过得真快。', '留点胃口，等会儿去拿甜点。'],
  diningShow: ['啊，窗外又有一朵！', '刚才那朵照亮了整扇窗。', '海上还有烟火的倒影呢。'],
}
export const diningPairs = {
  dining: [
    ['再来点甜点吗？', '好呀，一人一半吧。'],
    ['下次也坐窗边，好不好？', '行，得早点来占位置。'],
    ['你看那边的游船！', '吃完饭要不要去码头走走？'],
    ['我去拿点水果。', '帮我也带两块西瓜吧。'],
  ],
  diningShow: [
    ['刚刚那朵你拍到了吗？', '拍到了，还拍到了你在玻璃上的倒影。'],
    ['等烟火结束再走吧。', '嗯，坐在这儿看得特别清楚。'],
    ['你看，海面也跟着亮了。', '好像一次看到了两场烟火。'],
  ],
}
