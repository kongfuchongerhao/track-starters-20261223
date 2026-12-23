// algorithm-golf 起手内核（#6 储备卡）
// 铁律落地：预算只用确定性节点计数，禁止墙钟截断——同输入必同输出。
// 开赛先做 15 分钟架构定级（见 README），再把本文件的示例问题换成本场问题。

// 确定性 PRNG（测试实例生成用；求解路径本身不许用随机）
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// SWAR popcount（位棋盘赛道起手式；棋类场把状态压成整数位棋盘后用它计数）
export function popcount32(x) {
  x = x >>> 0;
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

// 最低置位下标（遍历位棋盘着法用）；x=0 返回 -1
export function lsbIndex(x) {
  x = x >>> 0;
  return x === 0 ? -1 : 31 - Math.clz32(x & -x);
}

// 确定性 IDA* 骨架。
// problem: { moves(state)->move[], apply(state,move)->state, isGoal(state),
//            heuristic(state)->下界(可采纳), key(state)->string|number }
// 返回 { path|null, nodes, exhausted }：exhausted=true 表示节点预算耗尽（非无解）。
export function idaStar(start, problem, nodeBudget) {
  let nodes = 0;
  const tt = new Map(); // 置换表：key -> 已证下界，剪掉重复展开
  const path = [];

  function dfs(state, g, bound) {
    if (++nodes > nodeBudget) return Infinity; // 预算耗尽：向上冒泡，由外层判定
    const f = g + problem.heuristic(state);
    if (f > bound) return f;
    if (problem.isGoal(state)) return -1; // 找到
    const k = problem.key(state);
    const seen = tt.get(k);
    if (seen !== undefined && seen <= g) return Infinity;
    tt.set(k, g);
    let next = Infinity;
    for (const move of problem.moves(state)) {
      path.push(move);
      const t = dfs(problem.apply(state, move), g + 1, bound);
      if (t === -1) return -1;
      if (t < next) next = t;
      path.pop();
      if (nodes > nodeBudget) return Infinity;
    }
    return next;
  }

  let bound = problem.heuristic(start);
  for (;;) {
    tt.clear();
    path.length = 0;
    const t = dfs(start, 0, bound);
    if (t === -1) return { path: [...path], nodes, exhausted: false };
    if (nodes > nodeBudget || t === Infinity) {
      return { path: null, nodes, exhausted: nodes > nodeBudget };
    }
    bound = t;
  }
}

// 示例问题（自测/scorer 用，开赛替换）：一维跳格，+1/+3/-1 到达 target。
// heuristic 用 ceil(|d|/3)，可采纳，保证 IDA* 路径最优。
export function jumpProblem(target) {
  return {
    moves: () => [3, 1, -1], // 固定顺序 = 确定性；本场按 killer/history 排序替换
    apply: (s, m) => s + m,
    isGoal: (s) => s === target,
    heuristic: (s) => Math.ceil(Math.abs(target - s) / 3),
    key: (s) => s,
  };
}
