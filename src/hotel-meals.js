// Same station order as the lunch menu. The last two recipes are also
// displayed at the dedicated pastry counter, next to the third recipe.
export const breakfast = [
  ['溏心煎蛋', 'SUNNY SIDE UP'],
  ['香草烤肠', 'HERB SAUSAGE'],
  ['枫糖松饼', 'MAPLE PANCAKES'],
  ['燕麦酸奶挞', 'YOGURT TART', 'spoon'],
  ['葱花玉子烧', 'TAMAGOYAKI', 'chopsticks'],
  ['缤纷鲜果', 'FRESH FRUIT'],
  ['果酱吐司', 'JAM TOAST'],
  ['肉桂卷', 'CINNAMON ROLL'],
]
export const dinner = [
  ['柠檬鲜虾', 'LEMON PRAWNS'],
  ['迷迭香羊排', 'ROSEMARY LAMB'],
  ['蒜香法棍', 'GARLIC BAGUETTE'],
  ['提拉米苏', 'TIRAMISU', 'spoon'],
  ['蒲烧鳗鱼饭', 'UNAGI RICE', 'chopsticks'],
  ['莓果奶冻', 'PANNA COTTA', 'spoon'],
  ['巧克力泡芙', 'CHOCOLATE ÉCLAIR'],
  ['玫瑰马卡龙', 'ROSE MACARON'],
]

// Dimensions below are in millimetres, relative to the tray surface.
// Outer bounds per portion are 124 × 146 mm. Meshes are baked once.
export function makeRecipes({ box, disc, oval, soft, drop, herb }) {
  const { sin, cos, PI } = Math
  const slab = (x, y, z, w, h, d, r, tint, a = 0) =>
    soft(x / 1000, y / 1000, z / 1000, w / 1000, h / 1000, d / 1000, r / 1000, tint, a)
  const chip = (x, y, z, w, h, d, tint, a = 0) =>
    box(x / 1000, y / 1000, z / 1000, w / 1000, h / 1000, d / 1000, tint, false, a)
  const dot = (x, y, z, w, h, d, tint, a = 0, tilt = 0) =>
    oval(x / 1000, y / 1000, z / 1000, w / 1000, h / 1000, d / 1000, tint, a, tilt)
  const puff = (x, y, z, w, h, d, tint, a = 0, tilt = 0) =>
    drop(x / 1000, y / 1000, z / 1000, w / 1000, h / 1000, d / 1000, tint, a, tilt)
  const round = (x, y, z, w, h, d, tint, top = 1, segments = 20) =>
    disc(x / 1000, y / 1000, z / 1000, w / 1000, h / 1000, d / 1000, tint, top, segments)
  const mint = (x, y, z) => herb(x / 1000, y / 1000, z / 1000, 0.31)
  const milk = 0xeee3ca,
    butter = 0xffda76,
    yolk = 0xef9920,
    berry = 0xc93146,
    leaf = 0x4c8938,
    stem = 0x93b34d,
    toast = 0xb76526,
    coffee = 0x543124

  function blueberry(x, y, z) {
    dot(x, y, z, 8.5, 8, 8.5, 0x41436c)
    dot(x, y + 7, z, 3.6, 1.8, 3.6, 0x23213d)
  }
  function chives(x, y, z, r, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        radius = r * Math.sqrt((i + 1) / n)
      chip(x + cos(a) * radius, y, z + sin(a) * radius, 7, 2, 3, i % 2 ? leaf : stem, a + 1.5)
    }
  }
  function breakfastRecipe(kind) {
    switch (kind) {
      case 0:
        // The irregular fried edge peeks out from under the white.
        for (let j = 0; j < 3; j++) {
          const a = j * 2.09,
            x = cos(a) * 14,
            z = sin(a) * 14
          puff(x, 3 + j * 0.3, z, 42, 3, 38, 0xcb8a3f, a)
          puff(x, 6 + j, z, 40, 4.2, 36, milk, a)
        }
        puff(3, 11, -4, 22, 15, 22, yolk)
        dot(9, 24, 0, 6, 1.6, 2.5, 0xffcf66, 0.5, -0.21)
        chives(-21, 10, 15, 11, 5)
        break
      case 1:
        for (const s of [-1, 1]) {
          const z = s * 16,
            a = s * 0.07
          slab(0, 14, z, 110, 28, 29, 14, s > 0 ? 0xae4720 : 0x95351c, a)
          for (let j = -2; j <= 2; j++) {
            const x = j * 15,
              y = 28
            dot(x, y, z - x * a, 2.7, 1.3, 7, 0x74311a, 0.48)
            dot(x + 1.3, y + 0.8, z - x * a, 1.5, 1, 6, 0xe89054, 0.48)
          }
        }
        mint(15, 26, -1)
        break
      case 2:
        for (let j = 0; j < 3; j++) {
          const x = j % 2 ? 2 : -1,
            y = j * 13
          round(x, y + 7, 0, 46, 14, 46, 0xe4a454, 1.02)
          round(x, y + 13.5, 0, 45, 2.5, 45, 0xb96428)
        }
        puff(4, 41, 4, 32, 2.5, 28, 0x91401a)
        puff(12, 41.5, 29, 9, 2.4, 18, 0x91401a)
        puff(12, 34, 44, 6, 10, 3, 0x91401a)
        slab(5, 46, 6, 29, 8, 23, 3, butter, 0.42)
        blueberry(-21, 49, -14)
        blueberry(-13, 48, -27)
        break
      case 3:
        round(0, 22, 0, 32, 44, 32, 0xb76d33, 1.35)
        for (let i = 0; i < 20; i++) {
          const a = (i * PI) / 10
          dot(42 * cos(a), 42, -42 * sin(a), 5, 7, 8, i % 2 ? 0xda944a : 0xce813d, a)
        }
        round(0, 47, 0, 41, 4, 41, milk)
        for (let i = 0; i < 19; i++) {
          const a = i * 2.4,
            r = Math.sqrt(i) * 8
          dot(r * cos(a), 49 + (i % 2), r * sin(a), 5, 2.5, 3, i % 2 ? 0x975421 : 0xd6a258, a)
        }
        blueberry(14, 57, 12)
        blueberry(20, 56, -6)
        puff(-5, 57, 0, 12, 9, 16, berry, 0.51)
        mint(-15, 63, -7)
        break
      case 4:
        for (const s of [-1, 1]) {
          const x = 25 * s
          slab(x, 18, 0, 47, 36, 76, 9, 0xe99b24)
          slab(x, 18, 0, 42, 31, 77, 8, butter)
          slab(x, 17, 0, 32, 21, 78, 7, 0xe99b24)
          slab(x, 17, 0, 28, 16, 79, 6, butter)
          chives(x, 36.8, 2, 14, 8)
        }
        break
      case 5:
        for (const s of [-1, 1]) {
          slab(s * 23, 15, -23, 40, 30, 38, 5, s > 0 ? 0xb2ce6c : 0xe9514d, s * 0.08)
          slab(s * 22, 15, 21, 40, 30, 39, 5, s > 0 ? 0xf6b53d : 0xf0ce71, -s * 0.08)
        }
        round(0, 32, 4, 26, 4, 26, 0x749539)
        round(0, 34, 4, 24, 3, 24, 0xabc85a)
        round(0, 36, 4, 8, 2, 8, 0xd9de9e)
        for (let i = 0; i < 11; i++)
          chip(13 * sin(i * 0.571), 36, 4 + 13 * cos(i * 0.571), 1.8, 2, 4, coffee, i * 0.571)
        break
      case 6:
        slab(0, 13, 0, 86, 26, 99, 8, toast)
        slab(0, 25, 0, 76, 6, 89, 3, 0xf4ce85)
        puff(0, 29, 0, 30, 4, 38, 0xa71e35, 0.2)
        for (let j = -1; j <= 1; j++) {
          puff(j * 10, 35, j * 13, 12, 5, 18, berry, 0.33)
          puff(j * 10, 38, j * 13, 7, 3, 13, 0xf27b72, 0.33)
        }
        break
      case 7:
        round(0, 18, 0, 43, 36, 43, toast, 1.11)
        puff(0, 35, 0, 48, 10, 48, 0xf4b965)
        for (let i = 0; i < 24; i++) {
          const a = i * 0.57,
            r = 4 + i * 1.65
          dot(r * cos(a), 45 - r * r * 0.0036, r * sin(a), 4 + r * 0.28, 2.3, 2.9, 0x82331d, -a - 1.41)
        }
        for (let i = -1; i <= 1; i++) puff(i * 16, 47 - i * i, 0, 2.6, 2.5, 34, milk, -0.35)
        break
    }
  }

  function dinnerRecipe(kind) {
    switch (kind) {
      case 0:
        for (const s of [-1, 1]) {
          const x = s * 23
          for (let j = 0; j < 6; j++) {
            const a = j * 0.5 - 1.35,
              r = 16 - j
            puff(x + s * (24 * cos(a) - 13), 15, 30 * sin(a), r, r, 15, j % 2 ? 0xed7548 : 0xffbd99, -s * a)
          }
          for (const d of [-1, 1]) dot(x + d * 6, 12, 39, 6, 4, 15, 0xe66242, d * 0.47, 0.3)
        }
        round(0, 30, -12, 25, 6, 25, 0xfbd24d)
        round(0, 33, -12, 21, 2, 21, 0xfff0b8)
        for (let j = 0; j < 7; j++) dot(11 * sin(j * 0.898), 34, 11 * cos(j * 0.898) - 12, 4, 1, 8, 0xfede69, j * 0.898)
        mint(-12, 36, 1)
        break
      case 1:
        for (const s of [-1, 1]) {
          const x = 23 * s
          puff(x + s * 6, 12, -29, 33, 6, 6, milk, 1.21 * s)
          puff(x + s * 17, 12, -56, 8, 7, 7, milk)
          puff(x, 15, 16, 26, 15, 38, 0x713218, -s * 0.23)
          puff(x, 23, 16, 24, 8, 34, 0xb25431, -s * 0.23)
          for (let j = -1; j <= 1; j++) dot(x, 31 - Math.abs(j), 16 + 11 * j, 17, 1.2, 2, 0x653023, -0.41)
        }
        for (let j = -3; j <= 3; j++) dot(4 * j, 33, j * -6, 11, 2, 2, leaf, j % 2 ? 1.61 : 0.45)
        break
      case 2:
        for (const s of [-1, 1]) {
          const z = s * 23
          puff(0, 13, z, 54, 14, 25, toast, 0.08)
          puff(0, 23, z, 49, 6, 22, 0xefbd69, 0.08)
          puff(0, 27, z, 40, 3, 14, 0xf6d883, 0.08)
          chives(-18, 29.6, z, 11, 6)
          chives(12, 30, z, 10, 6)
        }
        break
      case 3:
        for (let i = 0; i < 2; i++) {
          slab(0, i * 26 + 7, 0, 85, 14, 94, 4, 0x8c5030)
          slab(0, i * 26 + 19, 0, 85, 13, 94, 4, milk)
        }
        slab(0, 52, 0, 84, 3, 93, 1, 0x764029)
        for (let i = 0; i < 5; i++) puff(20, 56, i * 16 - 32, 11, 9, 10, 0xe8d6b5)
        for (let i = 0; i < 3; i++) slab(-10, 56 + i * 1.4, -15, 11, 4, 33, 2, coffee, i * 0.76)
        break
      case 4:
        // A nori-wrapped rice round can be lifted intact with chopsticks.
        round(0, 17, 0, 44, 34, 44, 0x28342c, 1.06, 24)
        puff(0, 35, 0, 49, 11, 49, milk)
        for (let i = -1; i <= 1; i++) {
          slab(0, 45 - 2 * Math.abs(i), i * 25, 75 - 9 * Math.abs(i), 12, 25, 5, 0x713016)
          for (let j = -3; j <= 3; j++) {
            puff(j * 8.2, 50 - 2 * Math.abs(i), i * 25, 4.5, 3, 11, j % 3 ? 0xbb5522 : 0x9d431f, 0.13)
          }
        }
        chives(0, 53, 1, 10, 6)
        break
      case 5:
        round(0, 23, 0, 44, 46, 44, milk, 0.82, 24)
        round(0, 47, 0, 37, 4, 37, 0xa42542, 0.96, 24)
        puff(10, 40, 36, 6, 10, 3, 0xa42542)
        blueberry(-5, 55, 15)
        blueberry(-17, 56, 1)
        puff(7, 56, -1, 12, 10, 14, berry)
        mint(10, 63, -10)
        break
      case 6:
        for (const s of [-1, 1]) {
          const z = s * 21
          slab(0, 11, z, 110, 22, 36, 11, toast)
          slab(0, 20, z, 108, 13, 35, 6, milk)
          slab(0, 29, z, 110, 17, 38, 8, 0xca782e)
          slab(0, 34, z, 107, 10, 36, 5, coffee)
          for (let j = -2; j <= 2; j++) dot(j * 16, 39.5, z, 2, 1.4, 13, 0xeec37c, 0.47)
        }
        break
      case 7:
        for (let j = 0; j < 2; j++) {
          const x = j ? 5 : -5,
            z = j ? 6 : -6,
            y = j * 38
          const pink = j ? 0xf18e9d : 0xcf4b62
          puff(x, y + 10, z, 40, 10, 40, pink)
          round(x, y + 14, z, 39, 7, 39, pink)
          round(x, y + 19, z, 37, 7, 37, milk)
          round(x, y + 24, z, 39, 6, 39, pink)
          puff(x, y + 28, z, 40, 10, 40, pink)
        }
        break
    }
  }
  return { breakfast: breakfastRecipe, dinner: dinnerRecipe }
}
