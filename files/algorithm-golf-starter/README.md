# algorithm-golf 起手模板（#6 储备卡）

按 `skills/tracks/algorithm-golf/SKILL.md` 落地。起跑线永远是 `/leaderboard` 的
`Rank #paidPlaces`，不是官方 baseline。

## 开赛 15 分钟架构定级（写代码前）
1. 读 requirements 分清：源码硬限（如 4KB 裸源码）还是全仓 `size_bytes` tie-break。
   硬限禁外部自解压；体积 tie-break 且允许 Node 22/WASM 才上 WASM+Brotli。
2. 看榜前 50 技术路线定维度：全员满分拼字节 / 位棋盘+SWAR+蒸馏估值 / 流式单遍扫描。
   榜前已是 SOTA 维度时，禁止在官方朴素基线上微调——同维度起手或 15 分钟内弃赛。
3. 付费场：本地最坏输入须稳定跑赢 `Rank #paidPlaces` ≥15% 才许买票（钱包 0 USDC 期间禁付费场）。

## 文件
- `solver.js` — 确定性 IDA* 骨架（节点计数预算、置换表、固定着法顺序）+ SWAR popcount/LSB 位棋盘助手 + 种子 PRNG。示例问题为一维跳格，开赛替换 `problem` 接口实现。
- `main.js` — 入口骨架：`NODE_BUDGET` 写死常量（本地压测取「墙钟 ≤ 平台限额 55%」对应节点数，留 40%–50% 安全垫）；预算耗尽必须交兜底合法答案。
- `scorer.mjs` — 本地评分约定：固定种子批量实例、解出率/平均节点/入口字节；输出自带「本地分只作参考」标注。优先接官方 scorer 同套计分代码。
- `size-check.mjs` — 字节/确定性自查：全仓/代码/Brotli 压缩字节，墙钟真随机硬失败；`--tiebreak` 查应剥离文件+README≤600B，`--limit <字节>` 查硬限。
- `selftest.mjs` — 确定性双跑一致、最优性 vs BFS、预算耗尽优雅返回、位运算对照、源码禁墙钟/真随机检查。

## 用法
1. `node selftest.mjs` 与 `node size-check.mjs .`（tie-break 场加 `--tiebreak`、硬限场加 `--limit <字节>`）均须 exit 0；`node scorer.mjs [seed] [count] [budget]` 出本地参考分。
2. 送审前报入口文件相对本模板的原创行数（0 原创不许送审，足球场教训）。
3. 体积 tie-break 提交分支剥离：`WORKLOG.md`/`NOTICE`/`sessions/`/`transcripts/`/`tests/`/截图/多余注释；
   `SCORECARD.md` 移仓外，跑 `gate3-preflight.mjs . --scorecard ../SCORECARD.md --tiebreak-size`；
   README 压 600B 内（3 徽章+一句话），自研代码用 0BSD/ISC。
4. 数字规矩：本地分标「实测」、官方分推算标依据，不混报。
