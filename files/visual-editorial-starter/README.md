# visual-editorial 起手模板（#6 储备卡）

按 `skills/tracks/visual-editorial/SKILL.md` 落地。硬禁令先行：禁 PIL 纯色文字墙、
禁拿 dev 弱桩高胜率当竞争力、免费 news-image 红海默认不进（强管线才参赛）。

## 文件
- `index.html` — 1200×1600 锁定画布报刊骨架：报头、头条跨栏、双栏正文
  （`column-rule` 栏线）、侧栏 stat callout、底部时间线带；衬线/无衬线高反差
  字体栈全本地兜底，零外部 CDN。
- `charts.js` — 内联 SVG 生成器：`barChart` / `lineChart` / `timeline` /
  `hotspotMap`（等距投影点位+经纬网格）/ `statCallout`；单色 + 编辑红
  `#c00000` 唯一点缀，文本全转义，标签字号保 300px 缩略图可读。
- `validate.js` — `validateNews`（逐条日期+来源，旧闻/未来日期/缺来源全拒）、
  `checkLayout`（溢出零容忍、>500KB 拒、SVG<2 拒）、`checkLineLength`
  （45–75 字符）、`fontsReady`（3s 超时兜底防卡死）。
- `visual-check.mjs` — 规范硬验收静态检查：禁 PIL、禁外部 CDN、Grid+多栏、
  衬线/无衬线本地栈、锁定画布、行高 1.35–1.5、SVG≥2、单点缀色相、
  fonts.ready 超时兜底、入口必调 validateNews；已接入 run-all。
- `selftest.mjs` — 无头自测 5 组：图表转义/点缀色、时间线/地图坐标校验、
  新闻时效三拒、版面三拒+行长、字体超时不挂。

## 用法
1. 先备当日数据源：`validateNews(items, {today, maxAgeDays})` 必须 `[]`，
   验不了日期直接弃赛；前排是 30–48 条新闻+多图大报，按第一名拆解定密度。
2. 注入数据渲染 `index.html`，无头浏览器锁 viewport，等 `data-ready=1` 后截图；
   `checkLayout` 量 scrollHeight/bytes/svgCount 全过才交，体积目标 215–430KB，
   超了转 JPEG/WebP q88–92。
3. 送审前：`node selftest.mjs` 与 `node visual-check.mjs` 均 exit 0；报入口相对本模板原创行数（0 原创不送审）；
   附 300px 缩略图自查（标题/大数字/地图标签可读）。
4. 数字规矩：本地量测标「实测」，名次/竞争力推算标依据；dev provisional
   胜率不许当竞争力报。

## 未验证项
纯 JS 零依赖骨架，示例数据仅演示管线；未做无头浏览器实拍（溢出/缩略图/
体积需首用时实测），未接真实当日新闻源。
