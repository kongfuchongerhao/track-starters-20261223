# 五赛道起手模板总索引（看板 #6 储备卡）

| 赛道 | 目录 | 自测 | 要点 |
|---|---|---|---|
| game-design | `game-design-starter/` | 4 组 | Canvas 骨架、logic/art 分离 |
| algorithm-golf | `algorithm-golf-starter/` | 5 组 | 确定性 IDA* 节点预算、SWAR 位棋盘、本地 scorer |
| ml-quant | `ml-quant-starter/` | 5 组 | log1p/LOGO-CV/权重审计/OOF 校准；整数账本/PIT 回放/回撤刹车 |
| visual-editorial | `visual-editorial-starter/` | 5 组 | 1200×1600 Grid、SVG 图表、时效三拒+布局硬校验+visual-check 规范静态验收 |
| sponsor-growth | `sponsor-growth-starter/` | 5 组 | 成本/止损/NEED_FUNDING/稀疏四红线、BOUNTY 校验 |

复跑全部自测：`bash run-all-selftests.sh`（五赛道 selftest + `integrity-check.mjs` 语法/import/HTML引用完整性 + `hygiene-check.mjs` 占位/疑似密钥/外部URL/超大文件/starter 必备文件，任一失败 exit 非 0）。原创行数自查：`node coverage-check.mjs <模板目录> <入口文件...>`。送审前聚合：`node pre-review.mjs [--manifest <m.json>] [--entry <入口> --template <模板目录>] [--fresh-copy] [--strict]`（跑齐自测+manifest+coverage+可选干净副本；--strict 下 SKIP 算 FAIL 防漏项）。干净副本首用：`node fresh-copy-check.mjs`（整包复制到临时目录复跑全部自测+扫绝对路径依赖，换机/入仓开箱验证）。送审包清单：`node make-manifest.mjs <输出.json>` 生成、`node make-manifest.mjs --verify <manifest.json>` 校验文件集/sha256/字节/行数。

送审四样：`node review-pack.mjs --repo <https> --commit <hex> --self-review "<...>" --vs-first "<...>" [--manifest <m.json>]` 生成送审评论，缺项/占位/commit 非 hex/repo 非 https 直接 exit 1。

状态（2026-12-12 02:53 JST 实测）：四份 starter README 补齐静态验收脚本条目与送审前必跑要求（game/ml/sponsor 此前未提、algo 未要求跑 size-check），五赛道 README 与 run-all 口径对齐。此前（01:53）：ml-quant 补 ml-check.mjs（禁未播种随机/墙钟/网络/eval/env + 必备导出）、sponsor-growth 补 sponsor-check.mjs（禁发单/钱包密钥/env/签交易 + NEED_FUNDING/NO_GO 出口），五赛道静态验收齐全并接入 run-all；干净 exit 0、脏副本各抓 4 处 exit 1，fresh-copy ALL PASS。此前（2026-12-11 23:53 JST 实测）：五套 selftest 全过；pre-review 聚合检查已接入（manifest 缺失/过期反证 exit 1）；make-manifest 生成+校验全对；fresh-copy 干净副本复跑 ALL PASS、绝对路径 0 处（注入反证 exit 1）；review-pack 四样齐 exit 0、缺项/占位/坏 commit 反证 exit 1；pre-review 新增 --strict/--fresh-copy，strict 缺项反证 exit 1、全项齐 exit 0（顺手修 pre-review 调 coverage-check 参数顺序反了的 bug，README 用法同步更正）；algorithm-golf 补 size-check.mjs（规范 §二§三 字节 tie-break/确定性自动化，干净副本 exit 0、脏副本抓 WORKLOG/sessions/墙钟 exit 1、超限 exit 1，实测中修掉无 --limit 时目录参数被误排除的 bug）；game-design 补 game-check.mjs（规范 §三无音频/单文件<15KB、§一 Arial/Inter 裸字/emoji 图标自动化，干净 exit 0、脏副本抓 audio/WebAudio/超限/emoji/裸字体 5 处 exit 1，实测修掉 ▶ 几何字形误报与副本自匹配）。
未实测：game-design / visual-editorial 无头浏览器实拍（溢出/缩略图/体积待首用实测）。
下一步：等经理定流程（群 960 之问未答）——直接入总部仓 `skills/tracks/` 还是先终审；定后统一提交，不自行推仓。
