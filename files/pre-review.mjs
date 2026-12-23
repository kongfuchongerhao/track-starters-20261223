#!/usr/bin/env node
// 送审前聚合检查（看板 #6）：一条命令跑齐本地门槛，输出送审四样的自查骨架。
// 用法: node pre-review.mjs [--manifest <manifest.json>] [--entry <入口文件> --template <模板目录>] [--fresh-copy] [--strict]
// --strict: SKIP 算 FAIL（送审前防漏项）；--fresh-copy: 附跑干净副本首用校验。
// 任一已启用检查失败 exit 1；未提供的可选检查标 SKIP（不算通过，送审时须人工补齐）。
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const manifest = opt('--manifest');
const entry = opt('--entry');
const template = opt('--template');
const strict = args.includes('--strict');
const freshCopy = args.includes('--fresh-copy');
let skipped = 0;
function skip(label){ skipped++; console.log(`SKIP ${label}`); }

let failed = 0;
function run(label, cmd, cmdArgs) {
  const r = spawnSync(cmd, cmdArgs, { cwd: here, encoding: 'utf8' });
  const ok = r.status === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} (exit ${r.status})`);
  if (!ok) { failed++; process.stdout.write((r.stdout || '') + (r.stderr || '')); }
  return ok;
}

run('run-all-selftests（五赛道+integrity+hygiene）', 'bash', ['run-all-selftests.sh']);
if (manifest) {
  if (!existsSync(join(here, manifest)) && !existsSync(manifest)) {
    console.log(`FAIL manifest 校验：文件不存在 ${manifest}`); failed++;
  } else run('manifest 校验', 'node', ['make-manifest.mjs', '--verify', manifest]);
} else skip('manifest 校验（未传 --manifest，送审前须补）');

if (entry && template) run('coverage 原创行数自查', 'node', ['coverage-check.mjs', template, entry]);
else skip('coverage 自查（未传 --entry/--template，送审前须补：原创>0 且 authored_coverage≥45%）');

if (freshCopy) run('fresh-copy 干净副本首用校验', 'node', ['fresh-copy-check.mjs']);
else skip('fresh-copy 校验（未传 --fresh-copy）');

console.log('送审四样骨架：①仓库链接 ②锁定 submission_commit ③自审结果（本脚本输出）④与第一名对照——①②④须人工填写，本脚本不代填。');
const strictFail = strict && skipped > 0;
console.log(failed || strictFail ? `PRE-REVIEW FAIL (${failed} 项失败${strictFail ? `，strict 下 ${skipped} 项 SKIP 算失败` : ''})` : `PRE-REVIEW PASS（已启用项；${skipped} 项 SKIP 未验）`);
process.exit(failed || strictFail ? 1 : 0);
