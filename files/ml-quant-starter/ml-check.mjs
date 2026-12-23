#!/usr/bin/env node
// ml-check.mjs — ml-quant 规范硬验收自动化（看板 #6）
// 规范 skills/tracks/ml-quant/SKILL.md / 本目录 README：
//   可复现：禁未播种 Math.random、禁墙钟（CV/回测结果须可复跑）
//   无前视/无外泄：禁网络 fetch、禁 eval、禁读环境变量偷数据
//   骨架完整：model.js/ledger.js 必备导出齐全（缺一即模板被掏空）
// 用法：node ml-check.mjs [目录，默认本文件所在目录]
// 任一失败 exit 1 并点名。自身含被查字样，排除自匹配。
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] || dirname(fileURLToPath(import.meta.url)));
const self = resolve(fileURLToPath(import.meta.url));
const CODE = /\.(js|mjs)$/i;

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    if (name === 'node_modules' || name === '.git') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(p);
  }
})(root);

let fail = 0;
const bad = (msg) => { fail++; console.log('FAIL', msg); };

const BANNED = [
  [/\bMath\.random\s*\(/, 'unseeded Math.random, CV/backtest not reproducible'],
  [/\bDate\.now\s*\(|\bnew Date\s*\(/, 'wall clock in model/ledger, lookahead + non-reproducible'],
  [/\bfetch\s*\(|https?:\/\//, 'network access, data must come from kit only'],
  [/\beval\s*\(|new Function\s*\(/, 'eval/Function forbidden'],
  [/\bprocess\.env\b/, 'process.env read, no hidden data/keys'],
];

for (const p of files) {
  if (p === self || basename(p) === 'ml-check.mjs' || !CODE.test(p)) continue;
  const rel = p.slice(root.length + 1);
  const text = readFileSync(p, 'utf8');
  for (const [re, why] of BANNED) if (re.test(text)) bad(`${rel}: ${why}`);
}

const REQUIRED = {
  'model.js': ['log1pTarget', 'ridgeFit', 'standardizer', 'auditWeights', 'logoCv', 'probAbove', 'plattFit', 'bestTruncation'],
  'ledger.js': ['Ledger', 'replay', 'worthSwitching'],
};
for (const [file, names] of Object.entries(REQUIRED)) {
  const p = join(root, file);
  if (!existsSync(p)) { bad(`${file}: missing`); continue; }
  const text = readFileSync(p, 'utf8');
  for (const n of names) {
    if (!new RegExp(`export\\s+(const|function|class)\\s+${n}\\b`).test(text)) bad(`${file}: missing export ${n}`);
  }
}

console.log(fail ? `ml-check: ${fail} failure(s) in ${root}` : `ml-check: OK (${files.length} files, reproducible, no network/eval, exports complete)`);
process.exit(fail ? 1 : 0);
