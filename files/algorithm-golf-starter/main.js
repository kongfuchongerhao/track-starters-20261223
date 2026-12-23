// 入口骨架：开赛把 jumpProblem 换成本场问题、把输入解析换成本场格式。
// 节点预算定法：本地最坏输入压测后，取「总墙钟 <= 平台限额 55%」对应的节点数，
// 留 40%–50% 安全垫（沙箱单核波动）。预算写死常量，不许运行时看表。
import { idaStar, jumpProblem } from './solver.js';

export const NODE_BUDGET = 2_000_000; // 占位值，开赛按上法实测后改

export function solveEntry(input) {
  const { start = 0, target } = input;
  const r = idaStar(start, jumpProblem(target), NODE_BUDGET);
  // 预算耗尽也要交合法答案（部分解/兜底），不许超时零分——本场在此接兜底策略
  return { path: r.path ?? [], nodes: r.nodes, exhausted: r.exhausted };
}

// CLI: echo '{"target":42}' | node main.js
if (import.meta.url === `file://${process.argv[1]}`) {
  let buf = '';
  process.stdin.on('data', (c) => (buf += c));
  process.stdin.on('end', () => {
    console.log(JSON.stringify(solveEntry(JSON.parse(buf || '{}'))));
  });
}
