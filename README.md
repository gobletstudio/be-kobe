# BE KOBE · 神户港的一天 / A Day at Kobe Harbor

**v0.5.0 内测版 / Closed Beta** · Three.js · WebGL 2 · Web Audio

## 一切从这张照片开始 / It all started with this photo

<table>
  <tr>
    <th width="43%">最初的照片 / The original photo</th>
    <th width="57%">Demo 实机画面 / In the browser</th>
  </tr>
  <tr>
    <td><a href="docs/images/be-kobe-origin.png"><img src="docs/images/be-kobe-origin.png" width="100%" alt="晴空下的 BE KOBE 字牌与海边酒店 / The BE KOBE sign and waterfront hotel under a blue sky"></a></td>
    <td><a href="docs/images/be-kobe-demo.jpg"><img src="docs/images/be-kobe-demo.jpg" width="100%" alt="三维场景中，游客在 BE KOBE 字牌前拍照 / Visitors taking photos by the BE KOBE sign in the 3D demo"></a></td>
  </tr>
</table>

**只因一张照片，我在浏览器里建造了一个可以走进去的世界。**

看到白色「BE KOBE」字牌后面的那座酒店了吗？现在，你可以从字牌前出发，走进酒店，乘电梯到 12 楼，再从 1206 号房的阳台回望刚才走过的公园。

**A single photo inspired me to build a world you can walk through in your browser.**

See the hotel behind the white BE KOBE letters? You can walk there from the sign, ride the elevator to the 12th floor, and look back across the park from the balcony of room 1206.

## 走进神户港 / Explore Kobe Harbor

**体验 `feature/living-harbor` 请下载下表右列的单文件。** 在线链接仍指向主分支。

**Download a standalone file from the right column to try this branch.** The online links still open the main site.

| 语言 / Language | 线上主版 / Main site | 本分支下载 / Branch HTML |
|---|---|---|
| 中文 | [进入神户港](https://gobletstudio.github.io/be-kobe/?lang=cn) | [BE-KOBE-v0.5.0-CN.html](https://github.com/gobletstudio/be-kobe/raw/refs/heads/feature/living-harbor/BE-KOBE-v0.5.0-CN.html) |
| English | [Explore Kobe Harbor](https://gobletstudio.github.io/be-kobe/?lang=en) | [BE-KOBE-v0.5.0-EN.html](https://github.com/gobletstudio/be-kobe/raw/refs/heads/feature/living-harbor/BE-KOBE-v0.5.0-EN.html) |
| 日本語 | [神戸港を歩く](https://gobletstudio.github.io/be-kobe/?lang=jp) | [BE-KOBE-v0.5.0-JP.html](https://github.com/gobletstudio/be-kobe/raw/refs/heads/feature/living-harbor/BE-KOBE-v0.5.0-JP.html) |

每份离线版都小于 **2 MB**。选一种语言，下载后直接打开即可。

Each offline edition is **under 2 MB**. Download one file and open it in your browser.

### 从早餐到夜景 / From breakfast to the evening lights

| 海景餐厅 / Terrace dining | 1213 海景套房 / Ocean Suite 1213 |
|---|---|
| ![住客在海边用餐 / Guests sharing a table by the water](docs/images/living-terrace.jpg) | ![客厅与连通的海景阳台 / Lounge and wraparound balcony](docs/images/living-suite.jpg) |

- **在三楼看厨师备餐。** 按 `V` 选「料理岛台」。早餐看厨师煎蛋、给拉面逐样加料，午餐是手握寿司，晚餐能看到雪花牛排翻面、大阪烧淋酱。每餐另有 30 种自助菜品。按 `F` 取餐，按 `E` 吃一口，盘里的食物会少四分之一。留意端着盘子走向露台的住客，等他们离席，服务员就会过来收拾。
- **入住 1213。** 走近前台，按 `B` 领取套房房卡，也可以按 `V` 直达「1213 海景套房」。推开阳台门，从客厅绕到卧室。在镜子上方整理头发，下方更换西装。电视有港口实景、模拟天气预报和演出时段的花火转播。
- **听听这里的一天。** 按 `M` 开启环境声，对比街边、轿厢和关上阳台门后的海声。再遇到刚聊过的行人时，听听对方这次会说什么。

- **Visit the third-floor kitchen.** Press `V` and choose the cooking counter. Watch the chef fry an egg for ramen at breakfast, shape nigiri at lunch, or turn marbled beef and drizzle sauce over okonomiyaki at dinner. Each service also has 30 buffet dishes. Take food with `F` and eat with `E`. Each bite removes a quarter of the food. Follow a guest to the terrace and watch the server clear the table after they leave.
- **Check into 1213.** Press `B` at reception for a suite key or use `V` to visit Ocean Suite 1213. Walk around the balcony from the lounge to the bedroom. Aim high in the mirror to style your hair or lower down to change your suit. The TV shows a live harbor view, a simulated forecast and fireworks during the show.
- **Listen along the way.** Turn on sound with `M`. Compare the waterfront with the elevator cabin and the suite behind a closed balcony door. Greet a familiar passerby again to see how they respond.

**手机体验**　直接打开[神户港](https://gobletstudio.github.io/be-kobe/)。手机会自动分 8 步载入场景。用左侧摇杆移动，滑动右侧画面转向。横屏可以看到更宽的海岸线。

**On a phone**　[Open the harbor](https://gobletstudio.github.io/be-kobe/?lang=en). The scene loads in eight stages. Use the joystick on the left to walk and swipe on the right to look around. Rotate your phone for a wider view of the waterfront.

[中文开发分享](#中文开发分享) · [English walkthrough](#english-walkthrough) · [场景数据 / Scene data](#scene-data) · [本地构建 / Build](#build)

![黄昏，从 1206 客房阳台看向美利坚公园和神户港塔 / Meriken Park and Kobe Port Tower at dusk from the balcony of room 1206](docs/images/balcony.jpg)

## 中文开发分享

凌晨两点，在海边和散步的人打个招呼，你可能听到“我有点睡不着，就出来走走。你呢？”走进酒店，前台却问“这么晚了，您还没休息吗？有什么能帮您的吗？”

照片里的神户港停在了一个晴天。我想让这里的人也过完自己的一天。**如果让光照、客流、营业时间和对话共用一只时钟，你能从多少个细节看出现在是几点？** 试着按 `T` 把中午拨到深夜，再按 `L` 让时钟继续走。默认速度下，现实中的一分钟相当于港口的一小时。

**选择语言**　[在线版](https://gobletstudio.github.io/be-kobe/)默认中文。点击语言按钮即可切换，场景会重新载入。离线时，每个 HTML 都能独立运行。要换语言，直接打开对应的文件即可。推荐使用支持 WebGL 2 且已启用硬件加速的桌面版 Chrome 或 Edge。

**走进场景**　点击画面，用 `WASD` 行走，鼠标转向，滚轮拉近或拉远，`Esc` 释放鼠标，`Tab` 切换自由视角。靠近目标后按 `F` 互动，`B` 购买或选择情境动作，`E` 使用手中物品。长椅上有邻座时，按 `J` 邀请猜拳。按 `V` 选机位，`K` 看花火，`M` 开关环境声，`P` 保存不含界面的照片。

### 从午后合影到花火散场

| ![两位游客凑在一起看刚拍的照片](docs/images/friends.jpg) | ![酒店寿司柜台](docs/images/chef.jpg) | ![游客坐在野餐垫上看海上花火](docs/images/fireworks.jpg) |
|---|---|---|
| **观察人的自主行为**　白天按 `V`，等「合影」亮起后点进去。快门一响，留意两个人会不会凑到相机前看照片，再并肩走开。 | **酒店料理岛台**　按 `V` 选「料理岛台」，用 `T` 切换餐次。早上供应拉面和煎蛋，中午供应手握寿司。晚上七点再来，看厨师在铁板上煎神户牛排、做大阪烧。 | **花火大会**　按 `K` 到海边，再按 `V` 选「广场花火」，坐到观众身后。想看最后一轮，按 `T` 选「散场」，看大家收起地垫、结伴离开。 |

### 从一帧画面读懂港口

从 [`main.js`](src/main.js) 的 `render()` 读起。[场景时钟](src/sun.js)给出时刻、光照和速度，人物和车辆用调过速度的步长更新，花火轨迹用帧间隔推进。暂停时钟，日落会停在原地，路人仍能迈步，你也能拿起咖啡。

- **跟着一个人走到海边。** [访客日程](src/life.js)选出下一个去处。[寻路模块](src/routes.js)先检查能否直达，遇到障碍再用 A* 绕行。[动作模块](src/poses.js)计算步态，[人物渲染器](src/residents.js)把各部位的位置和姿态写进 `InstancedMesh`，让许多角色共用一份几何体。
- **买一杯咖啡。** [交互模块](src/play.js)从准星发出射线，[柜台](src/market.js)把菜单上的交点换算成商品行。结账后，[手中物件](src/held.js)负责把杯子画到角色手里。
- **等一场花火。** [花火时间表](src/hanabi.js)安排每次爆开的时刻、方位和颜色。[海面着色器](src/bay.js)用波纹扰动倒影，[后期合成](src/cinema.js)再把亮部扩散成光晕。打开声音后，[Web Audio](src/sound.js)在本机合成海浪、汽笛和爆响。

**一句话怎么选出来？** [对话系统](src/dialogue.js)先检查距离、视野和遮挡，再按说话者的身份、性格、动作和时段选句。双人对话的下一句出现前，还会检查两人是否仍在一起。这次内测的 **2,894 条中文对话模板**每条都有[英文和日语译文](src/locales/)。其中已计入 553 组双人对答和 136 条夜间专用台词。每次发言按一条计算，称谓和商品名的替换沿用同一模板。

[开发手记与采样方法](docs/DEVELOPMENT.md) · [完整操作与场景指南](src/README.md) · [场景数据](#scene-data) · [本地构建](#build)

## English walkthrough

At two in the morning, a walker by the water might say, “Couldn't sleep, so I came out for a walk. You?” Step inside the hotel at the same hour and the receptionist asks, “Still up at this hour? Can I help you with anything?”

The photo captures one sunny moment at the harbor. I wanted the people here to have a whole day of their own. **If the sunlight, crowds, opening hours and conversations all follow the same clock, how many clues can you spot that tell you the time?** Press `T` to move from noon to the small hours, then `L` to let time run again. At the default speed, an hour in the harbor takes one minute.

**Getting started.** [Explore in English](https://gobletstudio.github.io/be-kobe/?lang=en). The site defaults to Chinese. Use the language buttons to switch and reload the scene. Each offline file runs on its own. To switch languages offline, open the file for the language you want. We recommend desktop Chrome or Edge with WebGL 2 and hardware acceleration enabled.

**Getting around.** Click the scene, walk with `WASD`, look with the mouse and zoom with the wheel. Press `Esc` to release the pointer or `Tab` for the free camera. Up close, use `F` to interact, `B` to buy or choose a contextual action, and `E` to use the item in hand. Press `J` to challenge a bench neighbor to rock paper scissors. Use `V` for viewpoints, `K` for fireworks, `M` for ambient sound and `P` for a photo without the interface.

### From an afternoon photo to the last fireworks

1. **[Watch visitors make their own plans](docs/images/friends.jpg)** — Press `V` during the day and select **Group photos** when it becomes available. Once the shutter clicks, see if the two friends lean in to check the picture before walking away together.
2. **[The hotel kitchen](docs/images/chef.jpg)** — Press `V` and select **Buffet counter**. Use `T` to try ramen and eggs at 8 am, nigiri at noon, and Kobe beef steak and okonomiyaki from the griddle at 7 pm.
3. **[Fireworks festival](docs/images/fireworks.jpg)** — Press `K` to head to the waterfront, then choose **Plaza fireworks** under `V` for a spot behind the crowd. Select **Departure** under `T` to catch the finale and watch groups pack up their mats and head home.

### Reading one frame of the simulation

Start with `render()` in [`main.js`](src/main.js). The [scene clock](src/sun.js) supplies the hour, lighting and speed. People and traffic advance by a scaled time step. Fireworks use the frame interval. Pause the clock and the sun hangs still while people keep walking and you can still pick up a coffee.

- **Follow a visitor to the water.** The [scheduler](src/life.js) picks a destination. [Pathfinding](src/routes.js) tries a straight line first and runs A* if the way is blocked. The [pose code](src/poses.js) computes the gait. The [renderer](src/residents.js) writes each body part's transform into an `InstancedMesh` so many people can share geometry.
- **Order coffee.** The [interaction code](src/play.js) casts a ray through the crosshair. The [counter](src/market.js) turns the hit on the menu into a product row. After checkout, the [held item renderer](src/held.js) puts a cup in the character's hand.
- **Watch a burst over the bay.** The [fireworks score](src/hanabi.js) sets the timing, position and color of each burst. The [water shader](src/bay.js) ripples its reflection and the [compositor](src/cinema.js) spreads the highlights into a glow. [Web Audio](src/sound.js) synthesizes waves, ship horns and the sound of fireworks locally.

**How does someone choose a line?** The [dialogue system](src/dialogue.js) checks distance, visibility and obstructions, then considers the speaker's role, personality, activity and time of day. Before a reply appears, it checks that both speakers are still together. All **2,894 Chinese dialogue templates** have [English and Japanese translations](src/locales/). That count includes 553 two-person exchanges and 136 night-specific lines. Each turn counts once, even when a family title or product name changes.

[Development notes in Chinese](docs/DEVELOPMENT.md) · [Full controls in Chinese](src/README.md) · [Scene data](#scene-data) · [Build](#build)

<a id="scene-data"></a>
## 场景数据 / Scene data

以下数据由 v0.5.0 的工具脚本统计。角色容量、菜单条目和首帧对象各有不同的统计口径。具体人数、座位可用性和渲染负载随时段、视角及设备变化。

These figures come from the inspection scripts run against v0.5.0. Capacity, catalog entries and first-frame objects describe different things. Attendance, available seats and rendering cost vary with time, viewpoint and device.

| 范围 / Scope | 中文 | English |
|---|---|---|
| [城市与公园 / City and park](docs/items517.json) | 150 栋背景楼、57 棵树、29 盏路灯、6,257 丛草、14 只海鸥。地标另建。 | 150 background buildings, 57 trees, 29 lamps, 6,257 grass clumps and 14 gulls. Landmarks are modeled separately. |
| [人物 / People](docs/people.json) | 公园 233 个、酒店 23 个角色槽位、8 种性格、84 处日常活动位置。普通访客目标从中午 35 人降到 23 时 8 人、凌晨 2 时 2 人。 | 233 park and 23 hotel character slots, 8 personalities and 84 activity locations. The regular visitor target drops from 35 at noon to 8 at 11 pm and 2 at 2 am. |
| [造型 / Appearance](src/wardrobe.js) | 50 款发型、15 种发色、10 档肤色。服饰与包袋 7 类各 50 档，饰物 4 类各 10 款。 | 50 hairstyles, 15 hair colors and 10 skin tones. Seven clothing and bag categories have 50 variants each. Four accessory categories have 10 each. |
| [物品 / Items](docs/items517.json) | 34 项商品和 106 款酒店餐饮。两处都提供意式浓缩，共 139 个不同中文名。 | 34 retail items and 106 hotel food and drink options. Both offer espresso, giving 139 distinct Chinese labels. |
| [交互 / Interaction](docs/items517.json) | 176 个候选坐位、4 个躺位、5 段可倚栏杆、4 辆可骑单车、5 部直梯。 | 176 potential seats, 4 places to lie down, 5 rail sections to lean on, 4 rideable bikes and 5 elevators. |
| [交通 / Transport](src/transport.js) | 75 套参数，含轿车 30、SUV 15、MPV 10、巴士 10、单车 10。 | 75 presets covering 30 sedans, 15 SUVs, 10 MPVs, 10 buses and 10 bikes. |
| [花火 / Fireworks](src/hanabi.js) | 4 个方向、16 个定位点、5 种形态、9 套配色。每轮 15.15 秒有 117 个爆开时刻。 | 4 directions, 16 anchor points, 5 shapes and 9 palettes. Each 15.15-second cycle has 117 burst cues. |
| [渲染 / Rendering](docs/scene.json) | 桌面端以种子 `341` 采样首帧主场景，得到 7 类材质、548 个材质对象、267 个纹理对象。 | The first desktop frame with seed `341` had 7 material types, 548 material objects and 267 textures in the main scene. |

[台词分类 / Dialogue counts](docs/talk517.json) · [固定初始人物与车流参数](https://gobletstudio.github.io/be-kobe/?lang=cn&seed=341) · [Repeat with seed 341](https://gobletstudio.github.io/be-kobe/?lang=en&seed=341)

<a id="build"></a>
## 本地构建 / Build

开发使用 Node.js 24。从仓库根目录执行以下命令。首次安装依赖需要 npm 源。[构建脚本](src/build.cjs)用 esbuild 打包程序，并把脚本、样式与第三方许可嵌入 HTML。

Development uses Node.js 24. Run these commands from the repository root with access to the npm registry for installation. The [build script](src/build.cjs) bundles the program with esbuild and embeds the scripts, styles and third-party notices in the HTML.

```sh
cd src
npm ci
npm run build
npm test
npm run test:languages
```

`npm run build` 在 `src/dist/` 生成上表中的三份独立 HTML 和一个轻量入口 `index.html`。入口按 `?lang=cn`、`?lang=en` 或 `?lang=jp` 跳转到同目录的对应文件。`src/index.html` 是构建模板。

`npm run build` writes the three standalone files listed above and a small `index.html` launcher to `src/dist/`. The launcher reads `?lang=cn`, `?lang=en` or `?lang=jp` and redirects to the matching file in the same directory. The build uses `src/index.html` as its template.

| 在 `src/` 内运行 / Run in `src/` | 用途 | Purpose |
|---|---|---|
| `npm run test:living` | 测试行人反应、112 种食物的切分、两间客房和酒店客流。 | Test pedestrian reactions, four bites for 112 foods, both rooms and hotel traffic. |
| `npm run test:split` | 在浏览器中测试三份独立离线版。 | Test all three standalone editions offline in a browser. |
| `npm run publish:local` | 将三份 HTML 和入口复制到[仓库](https://github.com/gobletstudio/be-kobe)根目录，更新 [`index.html`](index.html) 及其跳转目标。 | Copy all four files to the [repository](https://github.com/gobletstudio/be-kobe) root, updating [`index.html`](index.html) and the three editions it opens. |

**复查 / Verification**　以下命令在 `src` 内运行。最后两项需要本机 Chrome 或 Edge，可用 `BROWSER_PATH` 指定浏览器路径。

Run these from `src`. The last two checks use a local Chrome or Edge installation. Set `BROWSER_PATH` if needed.

```sh
node tools/talk517.cjs
node tools/people.mjs
node tools/items517.cjs
node tools/scene.cjs
```

在装有 Chrome 的 Windows 环境中，可用 `npm run test:hotel` 检查酒店交互和离线页面。

On Windows with Chrome installed, `npm run test:hotel` exercises hotel interactions and the offline page.

## 范围与来源 / Scope and credits

为取景调整了港区距离与比例，部分街区和建筑只作背景。人物日程、店铺和对白为演示设计。浏览器在本地生成模型、纹理和声音。

Distances and proportions are adjusted for framing. Some buildings and streets serve as scenery. The schedules, shops and conversations are designed for the demo. The browser generates models, textures and sound locally.

[场景参考与资料来源 / Scene references](src/README.md#范围与素材) · [Three.js license](src/Three-LICENSE.txt) · [Gimei name data license](src/Gimei-LICENSE.txt)
