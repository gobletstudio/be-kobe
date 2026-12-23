// In each service the two islands, pastry counter and chilled sideboards
// have their own selections. Items 8–29 are meal-specific variations of the same
// culinary families, with separate recipes, names and serving utensils.
export const selection = {
  breakfast: [
    ['厚切培根', 'THICK-CUT BACON'],
    ['芝士薯饼', 'CHEESE HASH BROWNS'],
    ['芝麻饭团', 'SESAME RICE BALL', 'chopsticks'],
    ['奶黄包', 'CUSTARD BUN'],
    ['芦笋火腿卷', 'HAM AND ASPARAGUS ROLLS'],
    ['嫩滑炒蛋', 'SOFT SCRAMBLED EGGS', 'spoon'],
    ['南瓜沙拉', 'PUMPKIN SALAD', 'spoon'],
    ['香煎鲭鱼', 'PAN-SEARED MACKEREL', 'chopsticks'],
    ['鲜蔬三明治', 'SALAD SANDWICH'],
    ['黄桃可丽饼', 'PEACH CRÊPE'],
    ['葡萄干司康', 'RAISIN SCONE'],
    ['蜂蜜华夫饼', 'HONEY WAFFLE'],
    ['杏仁面包', 'ALMOND BUN'],
    ['牛奶甜甜圈', 'MILK DOUGHNUT'],
    ['红豆大福', 'RED BEAN DAIFUKU'],
    ['蜜柑果冻', 'MANDARIN JELLY', 'spoon'],
    ['梨片佐蜂蜜', 'HONEY PEAR'],
    ['香蕉燕麦球', 'BANANA OAT BITES'],
    ['牛油果沙拉', 'AVOCADO SALAD'],
    ['烟熏鸡胸', 'SMOKED CHICKEN BREAST'],
    ['柚香萝卜', 'YUZU PICKLED DAIKON', 'chopsticks'],
    ['杏仁豆腐', 'ALMOND TOFU', 'spoon'],
  ],
  lunch: [
    ['照烧鸡腿', 'TERIYAKI CHICKEN'],
    ['牛肉可乐饼', 'BEEF CROQUETTES'],
    ['梅子饭团', 'PICKLED PLUM RICE BALL', 'chopsticks'],
    ['神户猪肉包', 'KOBE PORK BUN'],
    ['培根四季豆', 'BACON-WRAPPED BEANS'],
    ['奶油焗花菜', 'CAULIFLOWER GRATIN', 'spoon'],
    ['金枪鱼土豆泥', 'TUNA POTATO SALAD', 'spoon'],
    ['香煎鳕鱼', 'PAN-SEARED COD', 'chopsticks'],
    ['火腿芝士三明治', 'HAM AND CHEESE SANDWICH'],
    ['鸡肉卷饼', 'CHICKEN WRAP'],
    ['巧克力司康', 'CHOCOLATE CHIP SCONE'],
    ['森林莓果华夫饼', 'BERRY WAFFLE'],
    ['香葱面包', 'SCALLION BUN'],
    ['巧克力甜甜圈', 'CHOCOLATE DOUGHNUT'],
    ['草莓大福', 'STRAWBERRY DAIFUKU'],
    ['青提果冻', 'GRAPE JELLY', 'spoon'],
    ['蜜瓜生火腿', 'PROSCIUTTO AND MELON'],
    ['芝麻团', 'SESAME BALLS'],
    ['凯撒沙拉', 'CAESAR SALAD'],
    ['香草鸭胸', 'HERB DUCK BREAST'],
    ['芝麻黄瓜', 'SESAME CUCUMBER', 'chopsticks'],
    ['抹茶羊羹', 'MATCHA YOKAN', 'spoon'],
  ],
  dinner: [
    ['蜜汁排骨', 'HONEY GLAZED RIBS'],
    ['酥炸蟹饼', 'CRAB CAKES'],
    ['鲑鱼饭团', 'SALMON RICE BALL', 'chopsticks'],
    ['香菇菜包', 'MUSHROOM VEGETABLE BUN'],
    ['和牛金针菇卷', 'WAGYU ENOKI ROLLS'],
    ['芝士焗扇贝', 'SCALLOP GRATIN', 'spoon'],
    ['松露土豆泥', 'TRUFFLE MASH', 'spoon'],
    ['西京烧银鳕鱼', 'MISO BLACK COD', 'chopsticks'],
    ['厚切猪排三明治', 'PORK CUTLET SANDWICH'],
    ['香草烤鸭卷', 'ROAST DUCK WRAPS'],
    ['抹茶司康', 'MATCHA SCONE'],
    ['焦糖坚果华夫饼', 'PRALINE WAFFLE'],
    ['番茄佛卡夏', 'TOMATO FOCACCIA'],
    ['开心果甜甜圈', 'PISTACHIO DOUGHNUT'],
    ['抹茶大福', 'MATCHA DAIFUKU'],
    ['红茶果冻', 'BLACK TEA JELLY', 'spoon'],
    ['香槟葡萄奶酪', 'GRAPES AND BRIE'],
    ['黑松露芝士球', 'TRUFFLE CHEESE BITES'],
    ['甜菜根沙拉', 'BEETROOT SALAD'],
    ['烤牛肉薄片', 'ROAST BEEF SLICES'],
    ['醋渍莲藕', 'PICKLED LOTUS ROOT', 'chopsticks'],
    ['黑糖蕨饼', 'BROWN SUGAR WARABI MOCHI', 'spoon'],
  ],
}

export function makeSelection({ dot, puff, round, slab, chip, mint, chives }) {
  const { PI, sin, cos } = Math
  const milk = 0xffedc9, butter = 0xffcd53, cocoa = 0x623124, tomato = 0xd84625, bean = 0x74a736
  const meat = 0xb75233, cheese = 0xf5c243, rice = 0xfff5dd
  return (kind, meal) => {
    const breakfast = meal === 0, lunch = meal === 1, dinner = meal === 2
    const pick = (a, b, c) => breakfast ? a : lunch ? b : c
    // Build at millimetre scale in the common 124 × 146 mm tray cell.
    const pair = [-1, 1]
    const scatter = (x, y, z, radius, n, color, size = 2.4) => {
      for (let j = 0; j < n; j++) {
        const a = j * 2.4, r = Math.sqrt((j + 1) / n) * radius
        dot(x + r * sin(a), y, z + r * cos(a), size, 1.8, size * 0.57, color, a)
      }
    }
    switch (kind) {
      case 8:
        for (let j = -1; j <= 1; j++) {
          const z = j * pick(26, 28, 30)
          if (breakfast) {
            for (let i = -2; i <= 2; i++) {
              const y = 7 + 2.2 * sin(2 * i + j)
              chip(20 * i, y, z, 21, 10, 23, 0xad4532)
              chip(20 * i, y + 5.4, z - 4, 21, 2, 5, 0xffb992, 0.09 * cos(i))
              chip(20 * i, y + 5.5, z + 5, 20, 2, 2, 0xee805d)
            }
          } else if (lunch) {
            puff(0, 15, z, 48 - j * j * 5, 16, 18, meat)
            puff(0, 24, z, 41 - j * j * 5, 10, 16, 0x8d3616)
            scatter(0, 34, z, 9, 6, milk)
          } else {
            slab(-2, 17, z, 107, 13, 12, 5, 0xf0c79d)
            slab(-5, 16, z, 78, 32, 28, 9, 0x82351e)
            puff(-7, 32, z, 33, 4, 12, 0xbc521f)
            for (const k of pair) chip(-5 + 16 * k, 36, z, 4, 2, 20, cocoa, -0.4)
          }
        }
        if (!breakfast) mint(23, 33, 6)
        break
      case 9:
        for (const s of pair) {
          const z = s * 23, color = pick(0xe09e34, 0xbb621e, 0xba4b23)
          slab(0, 13, z, pick(90, 97, 77), 26, 44, 12, color)
          for (let j = 0; j < 18; j++) {
            dot(33 * sin(2.4 * j), 25, z + 13 * cos(j), 5, 3, 3, j % 3 ? color : 0xf2af4b, j)
          }
          if (breakfast) slab(0, 28, z, 58, 4, 29, 2, cheese, 0.15)
          if (lunch) for (let j = -2; j <= 2; j++) chip(12 * j, 29, z, 5, 2, 32, cocoa, -0.48)
          if (dinner) {
            puff(0, 29, z, 17, 5, 14, milk)
            chives(2, 34, z, 8, 7)
          }
        }
        break
      case 10: {
        // Rounded triangular onigiri, with a little exposed filling.
        for (let j = 0; j < 5; j++)
          slab(0, 11 + j * 12, 0, 96 - 14 * j, 22, 52 - 1.5 * j, 10, dinner ? 0xffd9b4 : rice)
        slab(0, 23, 0, 45, 46, 54, 2, 0x263c33)
        if (lunch) puff(0, 59, 16, 15, 14, 13, 0xc03143)
        else scatter(0, 70, 0, 16, 16, breakfast ? 0x353531 : 0xef6f48, breakfast ? 2.2 : 5)
        break
      }
      case 11:
        puff(0, 28, 0, 49, 31, 49, pick(0xffdf86, milk, 0xd9eab9))
        for (let j = 0; j < 9; j++) {
          const a = j * PI * 2 / 9
          puff(21 * cos(a), 46, -21 * sin(a), 19, 14, 10, pick(0xffda79, rice, 0xc8db9c), a + 0.51, -0.56)
        }
        dot(0, 61, 0, 12, 7, 12, pick(0xef9921, 0xc49067, bean))
        break
      case 12:
        for (const s of pair) {
          const x = 23 * s
          for (let j = -1; j <= 1; j++) {
            const u = x + 8 * j, z = j * 4, c = pick(0x90b338, 0x56a83a, milk)
            slab(u, 16, z, 8, 8, 94, 4, c)
            puff(u, 16, z - 46, 6, 6, dinner ? 5 : 13, dinner ? 0xe4c180 : 0x497d26)
          }
          slab(x, 16, 0, 37, 32, 52, 14, pick(0xe18875, meat, 0x80402d))
          for (const d of pair) chip(x, 32, d * 11, 21, 1.7, 4, breakfast ? 0xffc59e : 0xf69465, 0.28)
        }
        break
      case 13:
        if (dinner) {
          for (let j = -4; j <= 4; j++) {
            const a = j * 0.28
            dot(24 * sin(a), 8, 12 - 24 * cos(a), 11, 7, 35, -1 === j % 2 ? 0xedc8be : milk, -a)
          }
          round(0, 23, -10, 27, 22, 27, 0xffbe71)
        }
        for (let j = 0; j < 19; j++) {
          const r = 8 * Math.sqrt(j), c = pick(0xffc331, j % 2 ? milk : 0xffe2a1, 0xf5c568)
          puff(r * sin(2.4 * j), (dinner ? 35 : 27) - r * 0.44, r * cos(2.4 * j), 14, 13, 12, c, j)
        }
        chives(1, dinner ? 46 : 38, 2, 14, 10)
        break
      case 14:
        puff(0, 18, 0, 50, 19, 47, pick(0xf59222, 0xf4d48b, 0xefd5a2))
        for (let j = 0; j < 9; j++) {
          const a = 0.698 * j, c = pick(0xffb743, 0xfcebb7, 0xffe5b7)
          puff(21 * sin(a), 27, 21 * cos(a), 14, 18, 17, c, a)
        }
        for (let j = -2; j <= 2; j++)
          dot(j * 7, 43 - j * j, 6 * cos(j * 2), 11, 3, 7, pick(0x4e7939, 0xb26e55, 0x382527), j)
        break
      case 15:
        slab(0, 6, 0, 100, 12, 57, 5, pick(0x334356, 0x7e7264, 0x553322))
        slab(0, 18, 0, 98, 23, 56, 8, breakfast ? 0xb79575 : 0xfbe4b9)
        slab(0, 28, 0, 96, 8, 53, 4, pick(0x657888, 0xe8b678, 0xad591e))
        for (let j = -2; j <= 2; j++)
          chip(15 * j, 32, 0, 5, 1.8, 45, pick(0x333a42, 0xc38839, cocoa), 0.38)
        if (dinner) chives(-16, 34, 0, 10, 9)
        else {
          round(-22, 36, 2, 18, 6, 18, breakfast ? 0x8ab43f : 0xfadd56)
          round(-22, 39, 2, 15, 2, 15, breakfast ? 0xbccf68 : 0xffeda1)
        }
        break
      case 16: {
        const fill = pick(0xdd4428, 0xd96c5b, 0x90492b), h = pick(10, 16, 23)
        for (const y of [8, 32 + h]) {
          slab(0, y, 0, 94, 16, 89, 5, 0xc18540)
          slab(0, y + 1, 0, 89, 16, 82, 5, milk)
        }
        for (let j = -2; j <= 2; j++) dot(j * 16, 19, 0, 15, 5, 51, j % 2 ? bean : 0xa4cb47, 0.13 * j)
        slab(0, 21 + h / 2, 0, 92, h, 93, 4, fill)
        if (lunch) chip(0, 39, 0, 88, 5, 94, cheese, 0.12)
        mint(0, 42 + h, 0)
        break
      }
      case 17:
        for (const s of pair) {
          const x = s * 23
          slab(x, 17, 1, 41, 34, 87, 17, pick(0xe8ae55, 0xffdeaa, 0xe6b379))
          puff(x, 18, 41, 16, 13, 14, pick(milk, bean, 0x659839))
          puff(x - 2, 20, 48, 10, 10, 12, pick(0xffaa45, 0xda984a, 0x944a35))
          for (let j = -1; j <= 1; j++)
            chip(x, 34, 16 * j, 21, 1.5, 3, breakfast ? milk : cocoa, -0.35)
        }
        break
      case 18:
        round(0, 12, 0, 38, 24, 38, 0xc17634, 1.04, 10)
        round(0, 23, 0, 38, 7, 38, dinner ? 0x7f9c39 : milk, 1.03, 11)
        puff(0, 32, 0, 43, 16, 43, pick(0xd58332, 0xae5d26, 0x93a644))
        for (let j = 0; j < 17; j++) {
          const r = 9 * Math.sqrt(j)
          dot(r * sin(j * 2.4), 48 - r * r * 0.006, r * cos(j * 2.4), 6, 3, 5,
            pick(0x633439, 0x4a241e, 0xc1d77a), j)
        }
        break
      case 19:
        slab(0, 10, 0, 91, 20, 95, 9, 0xc07023)
        for (let j = -2; j <= 2; j++) {
          chip(19 * j, 22, 0, 6, 7, 87, 0xf0a93d)
          chip(0, 22, 19 * j, 82, 7, 6, 0xf0a93d)
        }
        puff(0, 26, 1, 35, 4, 19, breakfast ? 0xea8812 : dinner ? 0x9d5019 : 0x992645)
        if (breakfast) slab(3, 33, 1, 23, 7, 22, 3, butter, 0.41)
        else for (let j = 0; j < 9; j++)
          dot(21 * sin(2.4 * j), 34 + sin(j * 8), 12 * cos(2.4 * j), 8, 7, 7,
            dinner ? 0xd8923e : j % 2 ? 0x473c69 : tomato, j)
        break
      case 20:
        if (dinner) {
          slab(0, 15, 0, 89, 30, 92, 6, 0xd49043)
          for (const a of pair) for (const b of pair) {
            puff(18 * a, 32, 19 * b, 12, 7, 11, tomato)
            chives(18 * a, 35, 19 * b, 10, 4)
          }
        } else {
          puff(0, 23, 0, 53, 23, 45, 0xd37c34)
          if (lunch) {
            puff(0, 40, 0, 39, 10, 17, 0xffd48a)
            for (let i = -1; i <= 1; i++) chives(i * 16, 50 - i * i, 0, 9, 7)
          } else for (let i = 0; i < 16; i++) {
            const r = 9 * Math.sqrt(i)
            dot(r * cos(i * 2.4), 47 - r * r * 0.006, r * sin(i * 2.4), 8, 1.7, 4, 0xffdf99, i)
          }
        }
        break
      case 21:
        for (let i = 0; i < 18; i++) {
          const a = i * PI / 9, x = 33 * sin(a), z = 33 * cos(a)
          dot(x, 14, z, 16, 14, 16, 0xcc7122)
          dot(x, 24, z, 15, 9, 15, pick(milk, cocoa, 0xb3ca5c))
          dot(x, 33, z, 5, 1.5, 2.2, dinner ? 0x6c913c : 0xf7b861, i)
        }
        break
      case 22:
        puff(0, 22, 0, 46, 28, 45, pick(0xfaf2d7, 0xffc1c1, 0x9eb863))
        if (lunch) {
          puff(0, 53, 0, 18, 19, 16, 0xce2035)
          mint(0, 70, 0)
        } else if (breakfast) {
          for (let i = 0; i < 8; i++) puff(37 * sin(i * PI / 4), 27, 37 * cos(i * PI / 4), 9, 8, 9, 0x5e2930)
        } else scatter(0, 49, 0, 15, 18, 0x506e27)
        break
      case 23:
        round(0, 23, 0, 43, 46, 43, pick(0xf49723, 0xa5c945, 0xa94318), 0.79)
        round(0, 46, 0, 34, 3, 34, pick(0xffba3f, 0xcce562, 0xda6439))
        if (dinner) {
          puff(0, 51, 0, 24, 8, 22, milk)
          mint(0, 59, 0)
        } else for (let i = 0; i < 5; i++) {
          const a = i * PI / 2.5
          puff(18 * cos(a), 51, -18 * sin(a), 10, 9, breakfast ? 14 : 10, breakfast ? 0xff9116 : 0x779833, a)
        }
        break
      case 24:
        if (dinner) {
          slab(-12, 17, 0, 59, 34, 82, 4, milk)
          slab(-12, 34, 0, 59, 3, 82, 1, rice)
          for (let i = 0; i < 7; i++) puff(27 + 12 * cos(2 * i), 15 + (i % 2) * 14, i * 12 - 36, 13, 13, 14, 0x653761)
        } else for (let j = -1; j <= 1; j++) {
          const z = j * 24
          puff(0, 11, z, 53, 11, 12, breakfast ? 0xf7cb5c : 0x69a13c)
          puff(0, 18, z, 49, 11, 12, breakfast ? 0xffeea2 : 0xbfe678)
          if (lunch) slab(0, 28, z, 41, 5, 24, 2, 0xff9972, 0.21)
          else dot(0, 28, z, 28, 1.7, 5, 0xe59216)
        }
        mint(-16, dinner ? 36 : 31, 0)
        break
      case 25:
        for (let i = 0; i < 3; i++) {
          const x = 28 * sin(i * 2.094), z = 28 * cos(i * 2.094)
          puff(x, 23, z, 23, 23, 23, pick(0xcb8e4b, 0xda8425, milk))
          scatter(x, 44, z, 9, 11, pick(0xfada8c, milk, 0x432c22))
          if (breakfast) {
            round(x, 46, z, 12, 4, 12, 0xf7d670)
            dot(x, 48, z, 5, 1, 4, 0xc08c54)
          }
        }
        break
      case 26:
        for (let i = 0; i < 9; i++) {
          const a = 0.698 * i
          dot(31 * sin(a), 13, 31 * cos(a), 20, 8, 17, i % 2 ? 0x649438 : bean, -a, 0.6)
        }
        for (let i = 0; i < 7; i++) {
          const x = 25 * sin(i * 2.4), z = 23 * cos(i * 2.4), y = 24 + i * 2
          if (breakfast) puff(x, y, z, 21, 8, 11, 0xd1d957, i)
          else slab(x, y, z, 18, 19, 18, 3, dinner ? 0x97253c : 0xc48036, i)
        }
        if (breakfast) puff(0, 31, 0, 12, 13, 12, tomato)
        else scatter(0, 43, 0, 13, 9, milk, 5)
        break
      case 27:
        for (let i = -2; i <= 2; i++) {
          const x = i * 4, z = i * 17, y = (i + 2) * 6
          puff(x, y + 8, z, 45, 8, 22, 0x8c4025, 0.14)
          puff(x, y + 11, z, 41, 6, 19, pick(0xffd896, 0xde8264, 0xbf4246), 0.14)
        }
        mint(12, 37, 16)
        break
      case 28:
        for (let j = -2; j <= 2; j++) {
          const z = j * 16, y = j * 5 + 16
          if (breakfast) {
            slab(0, y, z, 78, 11, 25, 3, 0xffebbf, 0.05 * j)
            dot(-12 * j, y + 6, z, 12, 1.2, 3, 0xfec445, 0.65)
          } else if (lunch) {
            round(3 * j, y, z, 21, 11, 21, 0x2c6d38)
            round(3 * j, y + 5, z, 17, 3, 17, 0xb8d368)
            scatter(0, y + 7, z, 8, 6, rice)
          } else {
            round(5 * j, y, z, 26, 8, 26, milk)
            for (let i = 0; i < 8; i++) dot(5 * j + 16 * sin(i * PI / 4), y + 4, z + 16 * cos(i * PI / 4), 4, 1, 5, 0xaa7145)
          }
        }
        break
      case 29:
        for (const s of pair) for (const d of pair) {
          const x = 21 * s, z = 21 * d
          slab(x, 16, z, 39, 32, 39, 5, pick(rice, 0x627233, 0xac6628))
          if (breakfast) dot(x, 33, z, 7, 3, 4, tomato, -0.4)
          if (lunch) dot(x, 33, z, 6, 2, 7, 0x883a27)
          if (dinner) scatter(x, 33, z, 13, 12, 0xebc17a, 4)
        }
        mint(0, 36, 0)
        break
    }
  }
}
