// 本地 scorer 约定（清单③）：种子固定、口径写明、本地分只作参考。
// 用法: node scorer.mjs [seed] [count] [nodeBudget]
// 开赛把实例生成换成本场分布（优先官方 scorer 同套计分代码，如魔方场做法），
// 并在送审材料里标注：本地分=实测、与官方口径差异=推算依据。
import { idaStar, jumpProblem, mulberry32 } from './solver.js';
import { statSync } from 'node:fs';

const seed = Number(process.argv[2] ?? 1);
const count = Number(process.argv[3] ?? 50);
const budget = Number(process.argv[4] ?? 2_000_000);
const rand = mulberry32(seed);

let solved = 0, totalNodes = 0, totalLen = 0, exhausted = 0;
for (let i = 0; i < count; i++) {
  const target = 1 + Math.floor(rand() * 200);
  const r = idaStar(0, jumpProblem(target), budget);
  totalNodes += r.nodes;
  if (r.path) { solved++; totalLen += r.path.length; }
  if (r.exhausted) exhausted++;
}
// 体积 tie-break 预检：入口文件字节数（提交前再跑 gate3 --tiebreak-size）
const bytes = ['main.js', 'solver.js'].reduce(
  (n, f) => n + statSync(new URL(f, import.meta.url)).size, 0);

console.log(JSON.stringify({
  note: '本地分只作参考，非官方口径',
  seed, count, budget,
  solvedRate: solved / count,
  avgNodes: Math.round(totalNodes / count),
  avgPathLen: solved ? +(totalLen / solved).toFixed(2) : null,
  exhausted,
  entryBytes: bytes,
}, null, 2));
