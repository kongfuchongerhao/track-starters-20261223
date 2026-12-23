#!/usr/bin/env node
// sponsor-check.mjs — sponsor-growth 钱红线静态验收（看板 #6）
// 规范 skills/tracks/sponsor-growth/SKILL.md / 本目录 README：
//   钱红线：模板只算账与判定——禁网络发单、禁钱包/私钥字样、禁环境变量读密钥
//   判定完整：economics.js/validate.js 必备导出齐全，NEED_FUNDING/NO_GO 出口在场
// 用法：node sponsor-check.mjs [目录，默认本文件所在目录]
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
  [/\bfetch\s*\(|https?:\/\//, 'network access, template must not place orders'],
  [/private[_-]?key|secret[_-]?key|mnemonic|seed[_-]?phrase/i, 'wallet secret material forbidden'],
  [/\bprocess\.env\b/, 'process.env read, no hidden keys/funding'],
  [/\b(signTransaction|sendTransaction|transfer\s*\()/, 'transaction signing/sending forbidden'],
];

for (const p of files) {
  if (p === self || basename(p) === 'sponsor-check.mjs' || !CODE.test(p)) continue;
  const rel = p.slice(root.length + 1);
  const text = readFileSync(p, 'utf8');
  for (const [re, why] of BANNED) if (re.test(text)) bad(`${rel}: ${why}`);
}

const REQUIRED = {
  'economics.js': ['TERMS', 'sponsorCost', 'sponsorDecision', 'sparsePaidDecision'],
  'validate.js': ['validateBounty', 'checkLedger', 'frictionScore'],
};
for (const [file, names] of Object.entries(REQUIRED)) {
  const p = join(root, file);
  if (!existsSync(p)) { bad(`${file}: missing`); continue; }
  const text = readFileSync(p, 'utf8');
  for (const n of names) {
    if (!new RegExp(`export\\s+(const|function|class)\\s+${n}\\b`).test(text)) bad(`${file}: missing export ${n}`);
  }
}
const econ = join(root, 'economics.js');
if (existsSync(econ)) {
  const text = readFileSync(econ, 'utf8');
  for (const token of ['NEED_FUNDING', 'NO_GO']) {
    if (!text.includes(token)) bad(`economics.js: stop-loss exit ${token} missing`);
  }
}

console.log(fail ? `sponsor-check: ${fail} failure(s) in ${root}` : `sponsor-check: OK (${files.length} files, no orders/wallet/secrets, decisions complete)`);
process.exit(fail ? 1 : 0);
