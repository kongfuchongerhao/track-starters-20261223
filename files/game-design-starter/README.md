# game-design 起手模板（#6 储备卡）

按 `skills/tracks/game-design/SKILL.md` 落地，不是占位图：裁判只看 4 格拼图 + 源码大纲，所以模板直接围绕这两件事建。

## 文件（单文件均 <15 KB，单一职责）
- `index.html` — 入口，960×576 canvas
- `main.js` — 四个 dossier 状态渲染（`?state=peak|mechanic|climax|complete`）、HUD、按钮绘制与点击
- `art.js` — 三层明度聚类、剪影主角（不对称：帽檐+举灯臂+衣摆）、离屏暗层+`destination-out` 光洞+`lighter` 光晕
- `logic.js` — 纯逻辑无 DOM：防刷分（词只计一次）、有界购买（不负余额/不越界）、状态机（只向前、complete 终局）、按钮注册表（画的按钮=注册表，死按钮结构上不可能）
- `selftest.mjs` — 无头自测：每按钮模拟点击断言状态改变 + 3 类对抗测试（刷分振荡、负余额/越界购买、状态机死锁）
- `game-check.mjs` — 规范静态验收：禁 audio/WebAudio、单文件 <15KB、拒 Arial/Inter 裸字与 emoji 图标，任一失败 exit 1 点名

## 用法
1. 先换主题：`art.js` 的灯塔只是示例美学，开赛必须按本场 requirements 定唯一主题、逐条抽必需画面元素同框（首图=巅峰实机，禁空白开始页）。
2. 截图四帧：`index.html?state=peak/mechanic/climax/complete`，complete 必须 100% 满完成态。
3. 送审前：`node selftest.mjs` 与 `node game-check.mjs` 均须 exit 0；报入口文件相对本模板的原创行数（0 原创不许送审）。

## 红线已内建
- 无 audio.js / WebAudio（裁判听不到，零预算）
- 字体衬线+等宽组合，无默认 Arial/Inter 裸字；HUD 图标非 emoji
- 未验证项：浏览器实机截图未跑（本机无头浏览器未确认），视觉效果是代码推算、非实测，首用时先截四帧核对。
