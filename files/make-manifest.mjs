#!/usr/bin/env node
// 送审包 manifest 生成/校验（看板 #6）
// 用法:
//   node make-manifest.mjs [输出.json]   生成（默认打印到 stdout）
//   node make-manifest.mjs --verify <manifest.json>  校验文件集/sha256/字节/行数，任一不符 exit 1
// 覆盖范围: 本目录下全部文件（递归），manifest 自身若落在目录内则排除。
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const verifyIdx = args.indexOf('--verify');
const verifyPath = verifyIdx >= 0 ? resolve(args[verifyIdx + 1]) : null;
const outPath = verifyIdx < 0 && args[0] ? resolve(args[0]) : null;
const exclude = new Set([verifyPath, outPath].filter(Boolean));

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (!exclude.has(resolve(p))) out.push(p);
  }
  return out;
}

function entry(p) {
  const buf = readFileSync(p);
  const text = buf.toString('utf8');
  return {
    path: 'files/' + relative(root, p),
    bytes: buf.length,
    lines: text === '' ? 0 : text.split('\n').length - (text.endsWith('\n') ? 1 : 0),
    sha256: createHash('sha256').update(buf).digest('hex'),
  };
}

const files = walk(root).map(entry);
const totals = {
  files: files.length,
  bytes: files.reduce((s, f) => s + f.bytes, 0),
  lines: files.reduce((s, f) => s + f.lines, 0),
};

if (verifyPath) {
  const want = JSON.parse(readFileSync(verifyPath, 'utf8'));
  const wantMap = new Map(want.files.map(f => [f.path, f]));
  const gotMap = new Map(files.map(f => [f.path, f]));
  const problems = [];
  for (const [path, f] of gotMap) {
    const w = wantMap.get(path);
    if (!w) problems.push(`多出文件 ${path}`);
    else if (w.sha256 !== f.sha256 || w.bytes !== f.bytes || w.lines !== f.lines)
      problems.push(`不符 ${path} manifest=${w.bytes}B/${w.lines}行/${w.sha256.slice(0, 8)} 实际=${f.bytes}B/${f.lines}行/${f.sha256.slice(0, 8)}`);
  }
  for (const path of wantMap.keys()) if (!gotMap.has(path)) problems.push(`缺失文件 ${path}`);
  if (problems.length) {
    console.log(`MANIFEST FAIL ${problems.length} 处:\n` + problems.join('\n'));
    process.exit(1);
  }
  console.log(`MANIFEST OK ${totals.files} 文件/${totals.bytes} 字节/${totals.lines} 行 sha256 全对`);
} else {
  const manifest = { generated_at: new Date().toISOString(), card: '#6', totals, files };
  const json = JSON.stringify(manifest, null, 2) + '\n';
  if (outPath) { writeFileSync(outPath, json); console.log(`已写 ${outPath}: ${totals.files} 文件/${totals.bytes} 字节/${totals.lines} 行`); }
  else process.stdout.write(json);
}
