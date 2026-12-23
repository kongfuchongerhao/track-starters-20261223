// 无头自测：node selftest.mjs 必须 exit 0 才许送审。
import { idaStar, jumpProblem, popcount32, lsbIndex, mulberry32 } from './solver.js';
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

// 1. 确定性：同输入跑两遍，路径与节点数逐字节一致
for (const target of [1, 7, 42, 199]) {
  const a = idaStar(0, jumpProblem(target), 1_000_000);
  const b = idaStar(0, jumpProblem(target), 1_000_000);
  assert.deepEqual(a, b, `determinism target=${target}`);
  // 路径合法且到达目标
  assert.equal(a.path.reduce((s, m) => s + m, 0), target);
}

// 2. 最优性：与 BFS 最短路对照（小目标）
function bfsLen(target) {
  const dist = new Map([[0, 0]]);
  const q = [0];
  while (q.length) {
    const s = q.shift();
    if (s === target) return dist.get(s);
    for (const m of [3, 1, -1]) {
      if (!dist.has(s + m)) { dist.set(s + m, dist.get(s) + 1); q.push(s + m); }
    }
  }
}
for (let t = 0; t <= 30; t++) {
  const r = idaStar(0, jumpProblem(t), 1_000_000);
  assert.equal(r.path.length, bfsLen(t), `optimal t=${t}`);
}

// 3. 预算耗尽优雅返回（不挂死、不冒充无解）
const starved = idaStar(0, jumpProblem(10_000), 10);
assert.equal(starved.path, null);
assert.equal(starved.exhausted, true);

// 4. 位运算助手 vs 朴素实现（种子固定，可复现）
const rand = mulberry32(20261211);
for (let i = 0; i < 1000; i++) {
  const x = Math.floor(rand() * 0x100000000) >>> 0;
  const naive = x.toString(2).split('1').length - 1;
  assert.equal(popcount32(x), naive);
  if (x) assert.equal((x >>> lsbIndex(x)) & 1, 1);
}
assert.equal(lsbIndex(0), -1);

// 5. 红线源码检查：求解路径禁墙钟/真随机
const src = readFileSync(new URL('./solver.js', import.meta.url), 'utf8');
assert.ok(!/Date\.now|Math\.random|performance\.now/.test(src), 'wall-clock/random in solver');

console.log('selftest: all 5 groups passed');
