import * as T from 'three'
import { handheld, raster } from './raster.js'

// Original miniature editions. Each illustration is reused on the cover,
// as a chapter plate, and as an engraving in the corresponding newspaper.
const library = [
  [
    '潮待ちの港',
    'HARBOR LETTERS',
    '小川 澪',
    '#173d63',
    '#e6f2e5',
    '#ed735a',
    '潮を待つあいだに',
    '出航まであと少し。白い船の窓を数えながら、倉庫の壁に残る古い文字をなぞった。汽笛の音を聞くと、まだ知らない街のことを考える。',
    'みなと日報',
    '港を彩る白い客船',
    '岸壁で出航を見送る人々',
  ],
  [
    '珈琲日和',
    'A CUP IN TOWN',
    '青井 杏',
    '#f1d79f',
    '#512f29',
    '#ad4734',
    '角の喫茶店',
    '坂の途中で見つけた店の扉は、深い緑色だった。椅子に腰を下ろし、ゆっくりと一杯の珈琲を待つ。真鍮の鈴がまた鳴った。',
    '街角通信',
    '珈琲と街の記憶',
    '焙煎の香りを追いかけて',
  ],
  [
    '六甲の森',
    'FOREST NOTES',
    '山崎 樹',
    '#e4efd4',
    '#164f47',
    '#ea934a',
    '木陰の道',
    '朝露の残る葉のあいだを、細い道が続いている。海の方から風が吹き上げて、しばらく歩くと木の上に小さな声がした。',
    '緑のたより',
    '水と森の散歩道',
    '六甲の夏を歩く',
  ],
  [
    '夜とレコード',
    'MIDNIGHT JAZZ',
    '有馬 律',
    '#e57b4e',
    '#171c39',
    '#f5d37c',
    '針を落とす',
    '最後の曲をもう一度だけ聴くことにした。窓の外を行く車の音が、遠いドラムのように聞こえる。君が貸してくれた古い盤だ。',
    '音楽新聞',
    '潮風に響くジャズ',
    'レコード店主の一枚',
  ],
  [
    '花の手帖',
    'PETAL JOURNAL',
    '吉野 すみれ',
    '#f6dfdb',
    '#583958',
    '#ba4e75',
    '季節を挟む',
    '散歩の途中で拾った一枚の花びらを、手帖の白い頁に挟んだ。日付と天気を書いて、薄い色が消えないようにそっと閉じる。',
    '庭の時間',
    '海辺の花が見ごろ',
    '小さな庭のある暮らし',
  ],
  [
    '神戸建築散歩',
    'PORT ARCHITECTURE',
    '立石 晃',
    '#e9e6d7',
    '#23405b',
    '#cb3e34',
    '空を結ぶ線',
    '赤い塔の足もとに立ち、交差する鉄の線を目で追った。角度を変えるたびに重なり方が変わり、空がゆっくりほどけていく。',
    '都市新報',
    '港の塔を見上げて',
    '曲線を描く鉄の造形',
  ],
  [
    '海辺の地図',
    'ALONG THE WATER',
    '浜田 景',
    '#7ebfb5',
    '#113f50',
    '#cb4b38',
    '地図の余白',
    '海と陸の境目を赤い鉛筆でたどる。桟橋のところで少し立ち止まり、まだ歩いたことのない小さな路地に印をつけた。',
    'まち案内',
    '海沿いを巡る休日',
    '歩いて見つける近道',
  ],
  [
    'やさしい星座',
    'POCKET NIGHT SKY',
    '白川 凪',
    '#192652',
    '#f6eae0',
    '#efcc73',
    '星のかたち',
    '空が十分に暗くなるまで、手すりにもたれて待った。最初の星を指さすと、隣の子がそのすぐ横にもう一つ見つけた。',
    '星空新聞',
    '港から星を探そう',
    '夏の夜空を楽しむ工夫',
  ],
  [
    '白い帆',
    'THE FIRST SAIL',
    '北野 航',
    '#729ec2',
    '#fcf6dc',
    '#be493e',
    '午後の風',
    '水面に細かい光が走る。沖へ出た帆が一斉に同じ方を向いた。手のひらを高く掲げてみると、風の重さが少しだけ分かった。',
    '海洋スポーツ',
    '白い帆が夏の海へ',
    'ヨットに挑む若い選手',
  ],
  [
    'ねこの休日',
    'A DAY OFF',
    '野原 麦',
    '#f8c960',
    '#413031',
    '#cf5239',
    'ひなたの席',
    '猫は店先の木箱の上で、いちばん暖かいところを知っている。扉が開くたびに片方の耳だけ動かして、またまぶたを閉じた。',
    '暮らし日和',
    '路地裏の小さな友達',
    '看板猫の一日を訪ねて',
  ],
]
const notes = [
  '帰り道にもう一度立ち寄ると、景色の色が少し変わっていた。海から聞こえるかすかな音に耳を澄ませる。',
  '駅を出て坂を下り、石畳の道を抜けると視界が開ける。歩く速さで眺める街には、いくつもの表情があった。',
  '昼下がりの公園で、子どもたちが声を上げて走っていた。遠くをゆく船が波の上に長い白い線を残していく。',
  '「ここから眺めるのが好きなんです」と、ベンチの隣に座った人は話す。季節ごとの変化が楽しみだという。',
  '日が沈む頃、窓の明かりが水面に映る。見慣れた道も、いつもと反対の方から歩けば新しい場所に思える。',
  '鞄から小さなノートを取り出して、見えたものを順に書き留めた。余白には今日の空と同じ色で線を引いた。',
]
const dispatches = [
  '白い船体が朝の光を受けて浮かび上がる。展望デッキで手を振る人に応え、岸壁でも家族連れが大きく腕を振った。船がゆるやかに岸を離れると、港には長い汽笛が響いた。',
  '小さな焙煎機から豆を取り出すと、通りいっぱいに香りが広がった。昔からの常連も、初めての旅人も、カウンターに並んで一息つく。店の一日が始まる。',
  '木漏れ日の道を抜けると、岩の間を流れる水の音が近づいてきた。案内役が立ち止まって耳を澄ませる。森を訪れた家族にとって、鳥のさえずりも夏の思い出になった。',
  '夕暮れの広場で、小さな演奏会が開かれた。低く響くベースにピアノの音が重なると、通り過ぎる人も思わず足を止めた。最後は手拍子が加わり、会場に笑顔が広がった。',
  '白に桃色、淡い紫。海沿いの花壇を彩る花々が風に揺れる。種まきから世話を続ける人たちは「日々の小さな変化を見に来てほしい」と話している。',
  '港の風景を描く写生会で、参加者は赤い塔をさまざまな角度から描いた。細い線を丁寧に重ねる人もいれば、空の青と塔の赤を大きな色面で表す人もいた。',
  '橋のたもとから公園まで、紙の地図を片手に海沿いを歩いた。曲がり角ごとに違う眺めが現れる。気になる景色を書き込めば、自分だけの案内図ができあがる。',
  '日没後の観察会で、親子が星座早見盤を使って夜空を眺めた。海の上に目を凝らしていた子どもが、一番明るく見える星を見つけて歓声を上げた。',
  '小さなヨットが列をつくり、沖の目印を回って帰ってきた。互いに声を掛け合いながら帆を操る若い選手たち。練習の最後には岸から拍手が送られた。',
  '商店街の軒下で、黒い猫が昼寝をしている。耳をぴくりと動かすたびに、通りがかった人が笑みを浮かべる。穏やかな午後、いつもの店先に流れる風景だ。',
]
const strolls = [
  '広場では旅行者同士が写真を撮り合っていた。カメラを片手に立ち位置を少しずつ変え、遠くの船と並ぶ瞬間を待つ。',
  '通りに面した小さな書店をのぞくと、街の記憶を集めた本が並んでいた。店主は一冊ずつ手書きの紹介文を添えている。',
  '港町を舞台にした作品を持ち寄る読書会で、それぞれが好きな一節を読み上げた。同じ言葉から異なる景色が広がった。',
  '木陰の屋台から香ばしい匂いが漂う。店先で焼き上がりを待ちながら、家族で次の行き先を相談する姿が見られた。',
  '散歩の途中で立ち寄った休憩所には、近所の人が描いた絵はがきが並んでいた。小さな画面いっぱいに季節の光が広がる。',
  '水際を走る人と、ゆっくり歩く人が行き交う。潮の香りに誘われるように、遊歩道の先まで足を延ばした。',
  '水平線が淡い桃色に染まると、欄干に並んだ人たちがそろって海に目を向けた。空の色が刻々と移り変わっていく。',
  '広場の片隅では、古い町並みを写した写真を囲んで話が弾んでいた。思い出の場所を指さす人の声が次々と重なった。',
  '公園に沿って並ぶ街灯に明かりがともる頃には、岸壁を渡る風も涼しくなった。遠くの観覧車に小さな光が連なる。',
  '岸壁を振り返ると、歩いてきた道の向こうに山並みが見えた。海と山のあいだに暮らす人たちの日常が、そこにある。',
]
const width = 512,
  height = 344,
  gutter = 5
const roman = 'Georgia,serif',
  japanese = '"Yu Gothic","MS Gothic","Noto Sans JP",sans-serif'
let sharedMap
function printShop() {
  if (sharedMap) return sharedMap
  const density = handheld ? 0.25 : 1
  const c = raster(5 * width, 8 * height, density)
  function box(x, y, w, h, col) {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  function oval(x, y, a, b, col) {
    c.beginPath()
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
    c.fillStyle = col
    c.fill()
  }
  function path(col, ...pts) {
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let j = 2; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1])
    c.fillStyle = col
    c.closePath()
    c.fill()
  }
  function line(col, w, ...pts) {
    c.strokeStyle = col
    c.lineWidth = w
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let j = 2; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1])
    c.stroke()
  }
  function label(txt, x, y, size, col, align = 'center', max = 270, font = japanese, weight = 700) {
    c.font = weight + ' ' + size + 'px ' + font
    c.textAlign = align
    c.fillStyle = col
    c.fillText(txt, x, y, max)
  }
  function paragraph(words, x, y, w, size, rows, col) {
    const count = Math.floor(w / size)
    c.font = '500 ' + size + 'px ' + japanese
    c.textAlign = 'left'
    c.fillStyle = col
    for (let i = 0; i < rows && words; i++) {
      let end = count
      if (/[。、」！？]/.test(words[end])) end++
      c.fillText(words.slice(0, end), x, y + size * 1.53 * i, w)
      words = words.slice(end)
    }
    return words
  }
  function tile(id) {
    c.setTransform(density, 0, 0, density, 0, 0)
    const ox = width * (id % 5),
      oy = height * Math.floor(id / 5)
    box(ox, oy, width, height, '#fff')
    c.translate(ox + gutter, oy + gutter)
    c.scale((width - 2 * gutter) / 600, (height - 2 * gutter) / 400)
    c.beginPath()
    c.rect(-1, -1, 602, 402)
    c.clip()
  }

  function plate(id, cx, cy, w, h) {
    c.save()
    c.translate(cx - w / 2, cy - h / 2)
    c.scale(w / 240, h / 200)
    c.beginPath()
    c.rect(0, 0, 240, 200)
    c.clip()
    const [, , , bg, ink, pop] = library[id],
      cream = '#fff3da'
    box(0, 0, 240, 200, bg)
    if (id === 0 || id === 8) {
      oval(id ? 166 : 79, 66, 50, 50, pop)
      for (let k = 0; k < 7; k++) {
        const y = 138 + 9 * k
        line(ink, 1.5, 0, y, 44, y - 4, 88, y, 134, y - 3, 198, y + 1, 240, y - 2)
      }
      path(ink, 20, 115, 221, 115, 201, 135, 41, 135)
      if (!id) {
        box(48, 91, 123, 24, ink)
        box(60, 72, 70, 23, ink)
        box(81, 49, 18, 24, ink)
        box(144, 70, 3, 23, ink)
        box(141, 69, 18, 4, ink)
        for (let i = 0; i < 9; i++) box(58 + 12 * i, 98, 8, 8, bg)
        for (let i = 0; i < 5; i++) box(66 + 12 * i, 78, 8, 6, bg)
        for (let i = 0; i < 3; i++)
          line(ink, 2, 129 + i * 23, 28 + i * 6, 137 + i * 23, 32 + i * 6, 144 + i * 23, 27 + i * 6)
      } else {
        path(ink, 33, 109, 124, 9, 124, 109)
        path(ink, 131, 23, 192, 109, 131, 109)
        box(128, 10, 2, 104, ink)
        path(pop, 128, 7, 97, 9, 128, 17)
      }
    }
    if (id === 1) {
      for (let i = 0; i < 12; i++) box(i * 24, 165, 13, 32, '#edbf81')
      for (let i = 0; i < 3; i++) box(0, 166 + 13 * i, 240, 6, '#d9aa6799')
      oval(121, 150, 99, 15, pop)
      oval(185, 109, 31, 31, ink)
      oval(185, 109, 20, 20, bg)
      oval(112, 99, 64, 58, ink)
      box(48, 79, 128, 24, ink)
      oval(112, 79, 64, 16, cream)
      oval(112, 82, 59, 11, pop)
      oval(112, 83, 46, 8, ink)
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.moveTo(85 + i * 24, 55)
        c.bezierCurveTo(112 + i * 24, 39, 67 + i * 24, 34, 91 + i * 24, 12)
        c.lineWidth = 4
        c.strokeStyle = cream
        c.stroke()
      }
    }
    if (id === 2) {
      oval(167, 57, 38, 38, pop)
      path('#97bda0', 0, 114, 72, 36, 129, 115, 181, 63, 240, 110, 240, 190, 0, 190)
      path('#578978', 0, 121, 37, 102, 122, 60, 173, 119, 240, 73, 240, 193, 0, 193)
      path(ink, 0, 116, 75, 142, 151, 98, 240, 149, 240, 200, 0, 200)
      for (let i = 0; i < 19; i++) {
        const x = i * 14,
          y = 128 + 12 * Math.cos(i * 0.56)
        path(ink, x, y - 37, x - 11, y + 21, x + 11, y + 21)
      }
      path(cream, 169, 140, 136, 154, 165, 168, 111, 200, 69, 200, 148, 169, 127, 155)
    }
    if (id === 3) {
      oval(113, 100, 93, 93, ink)
      for (let j = 0; j < 10; j++) {
        c.strokeStyle = '#fff8d177'
        c.lineWidth = 0.8
        c.beginPath()
        c.arc(113, 100, 40 + j * 5, 0.6, 4.65)
        c.stroke()
      }
      oval(113, 100, 33, 33, pop)
      oval(113, 100, 6, 6, bg)
      line(cream, 6, 212, 25, 212, 123, 166, 165)
      oval(212, 25, 12, 12, cream)
      oval(169, 163, 10, 10, cream)
    }
    if (id === 4) {
      for (let i = 0; i < 7; i++) {
        const x = 31 + i * 28,
          y = 28 + 29 * ((i * 37) % 4)
        line('#367764', 2, x, y, 121, 200)
        path('#52967a', x, y + 30, x + 20, y + 51, x + 32, y + 43)
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3
          oval(x + 14 * Math.cos(a), y + 14 * Math.sin(a), 10, 11, [pop, cream, '#f28674'][i % 3])
        }
        oval(x, y, 7, 7, ink)
      }
    }
    if (id === 5) {
      for (let j = 0; j < 19; j++) {
        box(j * 14, 0, 1, 200, '#9c968866')
        box(0, j * 13, 240, 1, '#9c968866')
      }
      // Projection of two counter-rotating ruled surfaces.
      for (let j = 0; j < 17; j++) {
        const theta = -0.5 * Math.PI + (j * Math.PI) / 16
        for (const turn of [-1, 1]) {
          const x0 = 120 + 41 * Math.sin(theta)
          const x1 = 120 + 24 * Math.sin(theta + turn * 2.36)
          line(pop, 1.37, x0, 191, x1, 23)
        }
      }
      for (let y = 25; y < 191; y += 15) {
        const r = Math.sqrt(12 ** 2 + ((y - 82) * 0.34) ** 2)
        line(pop, 1.9, 120 - r, y, 120 + r, y)
      }
      box(92, 18, 56, 15, pop)
      box(95, 8, 50, 10, ink)
      box(103, 4, 34, 4, pop)
      for (let j = 0; j < 8; j++) box(97 + 6 * j, 10, 3, 6, cream)
      box(72, 190, 96, 8, ink)
    }
    if (id === 6) {
      c.save()
      c.translate(6, 84)
      c.rotate(-0.34)
      for (let i = 0; i < 11; i++)
        for (let j = 0; j < 5; j++) {
          if (j > 2 && i % 3) continue
          box(i * 24, j * 34 - 52, 21, 30, cream)
          box(i * 24 + 3, j * 34 - 46, 14, 7, '#8cbcb3')
        }
      line(pop, 4, 6, -20, 99, -20, 99, 14, 146, 14, 146, 83)
      oval(146, 83, 7, 7, pop)
      oval(146, 83, 3, 3, cream)
      c.restore()
      path(ink, 192, 129, 201, 164, 192, 160, 183, 164)
      label('N', 192, 126, 14, ink)
    }
    if (id === 7) {
      for (let j = 0; j < 106; j++) oval((j * 1379) % 239, (j * 1567) % 193, 0.5 + (j % 2), 0.5 + (j % 2), ink)
      const stars = [31, 154, 53, 126, 90, 111, 103, 59, 165, 79, 151, 144, 90, 111]
      line(ink, 1.4, ...stars)
      for (let j = 0; j < stars.length; j += 2) oval(stars[j], stars[j + 1], 4, 4, pop)
      oval(186, 46, 26, 26, pop)
      oval(197, 39, 27, 27, bg)
    }
    if (id === 9) {
      oval(116, 176, 108, 13, pop)
      c.beginPath()
      c.moveTo(136, 165)
      c.bezierCurveTo(202, 164, 217, 101, 183, 82)
      c.lineWidth = 18
      c.lineCap = 'round'
      c.strokeStyle = ink
      c.stroke()
      oval(105, 134, 70, 46, ink)
      oval(106, 147, 43, 30, cream)
      path(ink, 44, 70, 41, 5, 88, 36, 113, 34, 155, 5, 157, 73)
      oval(100, 71, 63, 49, ink)
      for (const i of [-1, 1]) {
        oval(100 + i * 27, 70, 11, 13, cream)
        oval(100 + i * 26, 70, 4, 10, ink)
        for (let j = 0; j < 3; j++) line(cream, 2, 100 + i * 33, 86 + j * 5, 100 + i * 69, 81 + j * 10)
      }
      path(pop, 92, 83, 108, 83, 100, 92)
    }
    c.restore()
  }

  for (const [id, [title, en, author, bg, ink, pop, chapter, lead, mast, headline, sub]] of library.entries()) {
    const no = String(id + 1).padStart(2, '0')
    const paper = '#fff9ec',
      text = '#38332d'
    const note = (n) => notes[(id + n) % notes.length]
    // Horizontal Japanese books open with the front on the right when
    // viewed from the outside. Keep type away from the curved gutter.
    c.save()
    tile(id)
    box(-1, -1, 602, 402, bg)
    box(282, 0, 3, 400, ink)
    box(315, 0, 2, 400, ink)
    box(289, 0, 22, 400, pop)
    for (const [i, letter] of [...title].entries()) label(letter, 300, 127 + i * 19, 14, paper)
    label('港', 300, 364, 15, paper)
    label('波止場文庫', 140, 57, 15, ink)
    line(ink, 1, 39, 76, 243, 76)
    label(chapter, 141, 119, 18, ink)
    paragraph(lead, 47, 158, 195, 11.7, 7, ink)
    line(ink, 1, 39, 272, 243, 272)
    label('KOBE    •    HARBOR LIBRARY', 141, 300, 11, ink, 'center', 210, roman)
    box(36, 329, 94, 44, paper)
    for (let j = 0; j < 24; j++) box(42 + j * 3.38, 334, 1 + ((j * 77) % 3) * 0.67, 23, text)
    label('HB  /  0' + no, 84, 369, 9, text)
    label(author, 234, 356, 13, ink, 'right')
    if (id === 0 || id === 2 || id === 7 || id === 9) {
      label('港   /   ' + no, 456, 35, 13, ink)
      label(title, 456, 90, 42, ink, 'center', 238)
      plate(id, 456, 204, 247, 193)
      label(en, 456, 327, 15, ink, 'center', 256, roman)
      label(author, 456, 366, 18, ink)
    } else if (id === 3 || id === 5 || id === 8) {
      plate(id, 457, 128, 269, 220)
      box(314, 246, 286, 155, ink)
      label(title, 456, 303, 37, bg, 'center', 241)
      label(en, 456, 329, 14, bg, 'center', 235, roman)
      label(author, 456, 370, 17, bg)
    } else {
      label(en, 458, 32, 16, ink, 'center', 255, roman)
      line(pop, 3, 338, 51, 580, 51)
      plate(id, 421, 184, 193, 209)
      for (const [i, letter] of [...title].entries()) label(letter, 554, 102 + i * 44, 34, ink)
      label(author, 456, 326, 16, ink)
      box(314, 347, 286, 53, pop)
      label('HARBOR LIBRARY   /   ' + no, 456, 379, 13, paper, 'center', 226, roman)
    }
    c.restore()
    c.save()
    tile(id + 10)
    box(-1, -1, 602, 402, paper)
    label(title, 29, 28, 10, text, 'left')
    label(author, 569, 28, 10, text, 'right')
    line(text, 0.75, 28, 36, 270, 36)
    line(text, 0.75, 331, 36, 570, 36)
    label('第 ' + ((id % 6) + 1) + ' 章', 36, 80, 14, pop, 'left')
    label(chapter, 35, 113, 22, text, 'left', 238)
    const more = paragraph(lead + note(0) + note(1) + note(2), 35, 151, 228, 11.9, 12, text)
    plate(id, 452, 119, 208, 134)
    label('図 ' + no + '    ' + sub, 452, 205, 9, text)
    paragraph(more + note(3) + note(4), 338, 233, 228, 11.9, 7, text)
    label(String(14 + id * 8), 149, 382, 10, text)
    label(String(15 + id * 8), 450, 382, 10, text)
    c.restore()
    for (const side of [0, 1]) {
      c.save()
      tile(id + 20 + side * 10)
      const gray = '#ebe8da',
        black = '#20272c',
        dark = [0, 3, 5, 8, 9].includes(id) ? '#932e29' : '#13535c'
      box(-1, -1, 602, 402, gray)
      for (const half of [0, 1]) {
        c.save()
        c.translate(half * 300, 0)
        const brief = half === side
        const cover = side === 0 && half === 1
        const start = id + side * 5 + half
        const filler = (n) => strolls[(start + n) % strolls.length]
        const story =
          (cover ? dispatches[id] : side === 1 && !half ? lead : filler(0) + filler(1)) +
          note(half + side) +
          filler(2) +
          note(half + side + 1)
        const titleLine = cover
          ? mast
          : side
            ? ['文化・読書', '地域の話題'][half]
            : ['特集', '散歩道', '港の風景'][id % 3]
        line(black, 2, 14, 13, 286, 13)
        label(titleLine, 18, cover ? 55 : 42, cover ? 39 : 24, black, 'left', cover ? 212 : 144)
        label('第 ' + (316 + id) + ' 号', 282, 31, 10, dark, 'right', 48)
        label('港版  ' + (side * 2 + half + 1), 282, 46, 9, black, 'right', 48)
        line(black, 3, 14, 64, 286, 64)
        line(black, 1, 14, 69, 286, 69)
        label(cover ? headline : side ? (half === 0 ? chapter : '今週のまち歩き') : sub, 18, 98, 23, black, 'left', 257)
        if (!brief) {
          plate(id, 98, 166, 160, 108)
          let rest = paragraph(story, 185, 120, 96, 8.3, 9, black)
          label(en, 98, 236, 9, dark, 'center', 151, roman)
          line(black, 1, 17, 245, 281, 245)
          for (let j = 0; j < 3; j++) {
            rest = paragraph(rest + filler(j + 3), 18 + 91 * j, 262, 81, 8.1, 10, black)
            if (j < 2) line('#857d72', 0.7, 104 + 91 * j, 257, 104 + 91 * j, 381)
          }
        } else {
          let rest = paragraph(story, 18, 120, 125, 8.35, 10, black)
          rest = paragraph(rest + filler(4), 156, 120, 125, 8.35, 10, black)
          box(15, 250, 269, 28, dark)
          label(side ? '新しい本  /  ' + title : '散歩と読書   ・   ' + author, 149, 270, 13, paper)
          plate(side ? id : (id + 3) % 10, 82, 329, 126, 87)
          paragraph(rest + filler(5), 156, 296, 125, 8.4, 7, black)
        }
        line(black, 1, 15, 388, 285, 388)
        c.restore()
      }
      c.restore()
    }
  }
  sharedMap = new T.CanvasTexture(c.canvas)
  sharedMap.colorSpace = T.SRGBColorSpace
  sharedMap.anisotropy = 4
  return sharedMap
}

// Each model is an open spread. UVs refer to the first title; the instance
// attribute selects one of ten pairs of panels without a material change.
function spread(news) {
  const pos = [],
    rgb = [],
    uv = [],
    index = [],
    flutter = []
  const w = news ? 0.21 : 0.15,
    h = news ? 0.29 : 0.198,
    thickness = news ? 0.00062 : 0.011
  const edge = news ? 0.036 : 0.026
  const { sin, cos, PI, abs, pow } = Math
  function surface(n, m, row, vertex, flip) {
    const start = pos.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [x, y, z, u, v, tone, f = 0] = vertex(i / n, j / m)
        pos.push(x, y, z)
        rgb.push(tone, tone, tone)
        uv.push(
          (gutter + (width - 2 * gutter) * u) / (width * 5),
          1 - (row * height + gutter + (height - 2 * gutter) * (1 - v)) / (height * 8),
        )
        flutter.push(f)
        if (i && j) {
          const b = start + j * (n + 1) + i,
            a = b - n - 1
          if (flip) index.push(a - 1, b - 1, a, a, b - 1, b)
          else index.push(a - 1, a, b - 1, a, b, b - 1)
        }
      }
  }
  const base = (u, v) => thickness * 0.5 - edge * pow(u, 1.35) - (news ? 0.006 * pow(2 * v - 1, 2) * u : 0)
  const ripple = (u, v) => (news ? 0.006 * u * u * (0.53 + v) : 0)
  const pages = (u, v) => base(u, v) - thickness - (news ? 0.002 : 0.009) * sin(u * PI)
  const plate = news ? 4 : 0
  for (const side of [-1, 1]) {
    surface(
      12,
      6,
      plate,
      (u, v) => [
        side * w * u,
        h * (v - 0.5),
        base(u, v),
        0.5 + side * 0.5 * u,
        v,
        0.985 - 0.15 * Math.exp(-u * 29),
        ripple(u, v),
      ],
      side < 0,
    )
    surface(
      12,
      6,
      plate + 2,
      (u, v) => [
        side * w * u,
        h * (v - 0.5),
        pages(u, v),
        0.5 - side * 0.5 * u,
        v,
        0.98 - 0.28 * Math.exp(-u * 11),
        ripple(u, v),
      ],
      side > 0,
    )
    // Cut edges use a blank margin of the inner spread. The alternating
    // light and shadow bands give the book block a stack of fine leaves.
    const rim = (u, v, t) => {
      const tone = news ? 0.85 : 0.755 + 0.12 * cos(t * 10 * PI)
      return [side * w * u, h * (v - 0.5), base(u, v) * (1 - t) + pages(u, v) * t, 0.5, 0.5, tone, ripple(u, v)]
    }
    surface(news ? 1 : 10, 6, plate + 2, (t, v) => rim(1, v, t), side < 0)
    for (const end of [0, 1]) surface(12, news ? 1 : 10, plate + 2, (u, t) => rim(u, end, t), end ? side < 0 : side > 0)
    if (!news) {
      // A loose top sheet curls up at its free corner; its inverse face
      // uses the same UVs as the fixed page beneath it.
      surface(
        12,
        7,
        plate + 2,
        (u, v) => {
          const corner = (side < 0 ? v : 1 - v) ** 2
          const lift = 0.00025 + u * 0.00018 + sin(u * PI) * 0.00022
          return [
            side * w * u * 0.993,
            h * (v - 0.5) * 0.985,
            pages(u, v) - lift,
            0.5 - side * 0.5 * u,
            v,
            1 - 0.31 * Math.exp(-u * 11),
            u * u * (0.001 + 0.008 * corner),
          ]
        },
        side > 0,
      )
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('flutter', new T.Float32BufferAttribute(flutter, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function makeBooks(group) {
  const material = new T.MeshPhongMaterial({
    map: printShop(),
    vertexColors: true,
    side: T.DoubleSide,
    specular: 0x14100e,
    shininess: 14,
  })
  material.customProgramCacheKey = () => 'harbor-print-1'
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float flutter;attribute vec2 edition;\n' +
      s.vertexShader
        .replace(
          '#include <uv_vertex>',
          `
       #include <uv_vertex>
       vMapUv+=vec2(mod(edition.x,5.)*.2,-floor(edition.x/5.)*.125);
     `,
        )
        .replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       float wind=edition.y*3.94+position.x*14.+position.y*8.+edition.x;
       float sweep=.54+.31*sin(wind)+.14*cos(wind*2.23);
       transformed.z-=flutter*sweep;
       transformed.x-=sign(position.x)*flutter*sweep*.17;
     `,
        )
  }
  function batch(news) {
    const geometry = spread(news)
    let mesh, edition
    function allocate(count) {
      const old = mesh
      mesh = new T.InstancedMesh(geometry, material, count)
      const attr = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2)
      if (old) {
        mesh.instanceMatrix.array.set(old.instanceMatrix.array)
        attr.array.set(edition.array)
        group.remove(old)
        old.dispose()
      }
      edition = attr.setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('edition', edition)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.name = news ? 'Harbor · papers' : 'Harbor · books'
      mesh.count = old?.count || 0
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    allocate(32)
    return {
      begin() {
        mesh.count = 0
      },
      add(matrix, id, t) {
        if (mesh.count === mesh.instanceMatrix.count) allocate(mesh.count * 2)
        const i = mesh.count++
        mesh.setMatrixAt(i, matrix)
        edition.setXY(i, id, t + 0.284 * i)
      },
      finish() {
        mesh.visible = mesh.count > 0
        if (mesh.visible) {
          mesh.instanceMatrix.needsUpdate = true
          edition.needsUpdate = true
        }
      },
    }
  }
  const books = batch(false),
    papers = batch(true)
  return {
    begin() {
      books.begin()
      papers.begin()
    },
    place(matrix, id, paper = false, t = 0) {
      const batch = paper === true || paper === 'news' ? papers : books
      batch.add(matrix, Math.abs(id | 0) % 10, t)
    },
    finish() {
      books.finish()
      papers.finish()
    },
  }
}
