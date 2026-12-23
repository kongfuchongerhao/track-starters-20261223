# ml-quant 起手模板（#6 储备卡）

按 `skills/tracks/ml-quant/SKILL.md` 落地。核心：不用肉眼硬编码补丁替代统计验证，
不用滞后猜测替代精确账本模拟。

## 文件
- `model.js` — 表格/预测半边：`log1p` 连续目标（不退化 0/1）、ridge、标准化只在
  fold 内、Leave-One-Group-Out CV（带 embargo）、权重符号/共线审计（病态拟合拒交）、
  OOF Platt 校准、`probAbove` 阈值概率、按期望官方分选截断 k（不用拍脑袋阈值）。
- `ledger.js` — 量化半边：整数精确账本（费用+滑点、余额不足整单拒绝不漂移）、
  PIT 回放（t 决策、t+1 结算，无前视）、`Score = Equity × (1 - maxDD)`、
  硬回撤刹车自动平仓、换手滞回（预期边际须 > 双边摩擦）。
- `selftest.mjs` — 无头自测 5 组：权重符号/审计、LOGO-CV 显著优于均值基线、
  校准与截断、账本拒绝路径状态不变、回放刹车平仓。
- `ml-check.mjs` — 规范静态验收：禁未播种随机/墙钟/网络/eval/读环境变量，model/ledger 必备导出齐全，任一失败 exit 1 点名

## 用法
1. 表格场：先吃连续终值信号，特征进 `logoCv` 看 OOF；全门槛（决赛几档线本地全覆盖）
   评测；`auditWeights` 非空禁止提交；改动无 OOF 实质提升一律回滚。
2. 量化场：策略函数只许看 `hist`（≤t）；本地账本须与官方精度/费率对齐后才信回测；
   dev 窗口背题 DP 禁止，决赛是未来未见行情。
3. 送审前：`node selftest.mjs` 与 `node ml-check.mjs` 均须 exit 0；报入口文件相对本模板的原创行数
   （0 原创不许送审）；体积 tie-break 场剥离 WORKLOG/大段注释。
4. 数字规矩：本地 CV/回测分标「实测」、官方分推算标依据，不混报。

## 未验证项
纯 JS 零依赖骨架，未接真实 kit 数据；首用时先对齐官方评分公式与账本精度再跑。
