import { roster } from './names.js'
import { randomize } from './surfaces.js'
import { hotelPoint, insidePoint, lobbyAngle, floors } from './hotel-plan.js'
import { diningSeats } from './restaurant.js'
import { terraceSeats } from './place-settings.js'
import { makeHotelService } from './hotel-service.js'

// Residents of the terminal have their own roster. They do not claim park
// seats, participate in the visitor lottery or occupy a bus driver's slot.
export const deskX = 8.89
export const reception = [-6.473, -9.787]
const covers = [...diningSeats, ...terraceSeats]
const roles = [
  'desk',
  'desk',
  ...covers.map(() => 'guest'),
  'waiter',
  'waiter',
  'housekeeping',
  'arrival',
  'shuttle',
  'driver',
  'rider',
]

export function makeHotelPeople(life) {
  const rand = randomize(life.seed ^ 0x3e7a417)
  const names = roster(rand)
  const used = new Set([...life.actors, ...(life.drivers || [])].map((a) => a.displayName))
  const people = roles.map((role, i) => {
    const desk = role === 'desk'
    const uniform = desk || ['waiter', 'housekeeping', 'driver'].includes(role)
    const cover = covers[i - 2]
    const u = desk ? deskX : (cover?.x ?? 0),
      v = desk ? reception[i] : (cover?.z ?? 0)
    const angle = desk ? -Math.PI / 2 : (cover?.yaw ?? 0)
    const female = [0, 2, 5, 7, 9, 10, 12, 15, 16, 18, 20, 22].includes(i)
    const face = () => Math.floor(rand() * (female ? 20 : 18)) + (female ? 0 : 20)
    const { x, z } = hotelPoint(u, v)
    const a = {
      id: 1100 + i,
      generation: 0,
      kind: 'hotel',
      desk,
      hotelRole: role,
      uniform,
      cover,
      child: false,
      female,
      x,
      z,
      yaw: lobbyAngle + angle,
      floor: floors[0],
      slot: cover ? { chair: true, inside: true } : null,
      seat: cover ? 1 : 0,
      walk: 0,
      step: 0,
      state: 'event',
      visible: desk,
      pose: desk ? 'reception' : 'walk',
      hand: '',
      handStart: -rand() * 7,
      phase: rand() * Math.PI * 2,
      skin: [0xffd7b8, 0xedbd9c, 0xe9b28f, 0xf2c7a6, 0xd89d76, 0xffd7bd, 0xefba92, 0xf9cdae][i % 8],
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
      top: uniform ? 0 : [2, 22, 14, 3, 32, 26, 6, 34][i % 8],
      coat: uniform ? 1 : -1,
      hairColor: [0x352936, 0x252332, 0x5c343a, 0x25273c][i % 4],
      shirt: uniform
        ? desk
          ? 0x213349
          : role === 'housekeeping'
            ? 0x427a7b
            : 0xf7eddb
        : [0x364867, 0xedbea5, 0xad5155, 0x376776, 0xe2c088, 0x8fae94, 0x414763, 0xebd8b3][i % 8],
      pants: uniform ? 0x1d2c42 : i % 2 ? 0x3b3440 : 0x2e4159,
      glasses: i === 3 || i === 7 ? 1 : -1,
      watch: i % 2 ? 2 : -1,
      necklace: -1,
      earrings: female ? 1 : -1,
    }
    do names.assign(a)
    while (used.has(a.displayName))
    used.add(a.displayName)
    return a
  })
  people.hotel = makeHotelService(life, people)
  people.blocks = people.hotel.blocks
  return people
}

export let dinersAtDoor = false

// A reply temporarily draws attention away from the view or the other diner.
export function updateHotelPeople(people, hour, t, dt) {
  dinersAtDoor = people.hotel.update(hour, t)
  for (const a of people) {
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
  if (z >= 0 || z <= -79 || Math.abs(x) >= 17.4) return false
  // Separate the dining room and the front desk from through-wall prompts.
  if (a.desk) return x > 2 && x < 9.45
  return a.pose === 'dining' && z < -49 && z < -71 === a.cover.z < -71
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
    a.desk
      ? nightPeriod(hour) || 'desk'
      : show
        ? 'show'
        : hour < 11
          ? 'morning'
          : hour < 16
            ? 'noon'
            : hour < 18.3
              ? 'dusk'
              : 'evening'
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
