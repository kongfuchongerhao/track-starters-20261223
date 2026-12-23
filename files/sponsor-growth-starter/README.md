# sponsor-growth 起手模板（#6 储备卡）

按 `skills/tracks/sponsor-growth/SKILL.md` 落地。**钱红线先行**：钱包 0 USDC
期间一分不花（门票/垫资全禁）；本模板只算账与判定，不发单、不参赛、不碰钱包。
资金不足输出 `NEED_FUNDING` 报总包审批，禁止自己垫、禁止转打免费红海。

## 文件
- `economics.js` — 实测口径常量（最低池 $2、手续费 15%、claim Gas
  2524600 lamports）；`sponsorCost` 总支出公式（无 SOL 实价时 Gas 单列不估）、
  `sponsorDecision` 止损判定（缺奖金估值/满员低保底/支出未显著小于预估/
  资金不足全 `NO_GO`）、`sparsePaidDecision` 稀疏付费四红线。
- `validate.js` — `validateBounty`（BOUNTY.json 必填、起止完全落在 daily
  窗口、`no_entry` 自参红线：自有账号/出资钱包参赛即拒）、`checkLedger`
  账本与公式重算对齐（容差 1 分）、`frictionScore` 低摩擦题型评分。
- `selftest.mjs` — 自测 5 组：成本公式、发单判定、稀疏四红线、
  BOUNTY 窗口/no_entry、账本+摩擦。
- `sponsor-check.mjs` — 钱红线静态验收：禁网络发单/钱包私钥字样/读环境变量密钥，必备导出与 `NEED_FUNDING`/`NO_GO` 出口在场，任一失败 exit 1 点名

## 用法（真场卡出现且总包放行后）
1. `gate1-scout` 看今日 `bounty-entrants-daily`/`bounty-contributed-daily`
   门票与已入榜人数，估 `estimatedDailyPrizeUsd` 并标依据（实测/推算分清）。
2. `sponsorDecision(...)` 必须 `GO` 且 `funding=OK`；`NEED_FUNDING` 就群里
   报总包等审批，不许先斩后奏。起步池 $2–5，题型 `frictionScore` 越高越好。
3. 生成 `BOUNTY.json`，`validateBounty`+`checkLedger` 全 `[]`，
   `node selftest.mjs` 与 `node sponsor-check.mjs` 均 exit 0、过 `gate3-preflight --pre-review` exit 0 后送总包放行才提交。
4. 稀疏付费小场走 `sparsePaidDecision` 四红线，缺一不进。

## 未验证项
纯 JS 零依赖判定骨架；未接 `/api/sponsor/terms` 实时复核（常量为规范内
实测值，首用时须 gate1 复测）、未真实发单（钱红线下本就不该验）。
