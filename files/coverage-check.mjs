#!/usr/bin/env node
// coverage-check.mjs — 送审前 authored_coverage / 原创行数自查（卡 #6 配套工具）
// 用法: node coverage-check.mjs <模板目录或文件> <入口文件...>
// 口径: 非空行（去首尾空白）为单位；入口行若与模板任一行完全相同记为模板行，否则原创行。
// authored_coverage = 原创行 / 入口非空总行。门槛 ≥45% 且原创行 >0（0 原创不许送审）。
// 注意: 这是行级近似，不替代官方 transcripts 审计；pasted 计数官方口径无法本地复现，须人工确认粘贴=0。
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const norm = (s) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
function collect(p, out = []) {
  const st = statSync(p);
  if (st.isDirectory()) for (const n of readdirSync(p)) collect(join(p, n), out);
  else if (/\.(js|mjs|html|css|ts|py|json)$/.test(p)) out.push(p);
  return out;
}
export function check(templatePaths, entryPaths) {
  const tpl = new Set();
  for (const p of templatePaths) for (const f of collect(p)) for (const l of norm(readFileSync(f, 'utf8'))) tpl.add(l);
  let total = 0, original = 0; const perFile = [];
  for (const f of entryPaths) {
    const lines = norm(readFileSync(f, 'utf8'));
    const orig = lines.filter((l) => !tpl.has(l)).length;
    perFile.push({ file: f, lines: lines.length, original: orig });
    total += lines.length; original += orig;
  }
  const coverage = total ? original / total : 0;
  return { total, original, coverage, pass: original > 0 && coverage >= 0.45, perFile };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [tpl, ...entries] = process.argv.slice(2);
  if (!tpl || !entries.length) { console.error('用法: node coverage-check.mjs <模板目录> <入口文件...>'); process.exit(2); }
  const r = check([tpl], entries);
  for (const f of r.perFile) console.log(`${f.file}: 非空 ${f.lines} 行 / 原创 ${f.original} 行`);
  console.log(`合计: 非空 ${r.total} / 原创 ${r.original} / authored_coverage ${(r.coverage * 100).toFixed(1)}% (门槛 ≥45%, 原创>0)`);
  console.log(r.pass ? 'PASS 可送审（pasted 仍须人工确认=0）' : 'FAIL 不许送审：原创不足，先迭代再报');
  process.exit(r.pass ? 0 : 1);
}
