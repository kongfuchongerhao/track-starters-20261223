// integrity-check.mjs — 五赛道起手模板完整性检查（看板 #6）
// 补 selftest 覆盖不到的文件：浏览器入口 main.js/art.js、scorer、coverage-check 本身。
// 检查三样：①每个 .js/.mjs 语法（node --check）②相对 import 目标存在
// ③HTML 里本地 script src 存在。任一失败 exit 1 并点名文件。
// 用法：node integrity-check.mjs [根目录，默认本文件所在目录]
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] || dirname(fileURLToPath(import.meta.url)));
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(js|mjs|html)$/.test(name)) files.push(p);
  }
})(root);

let fail = 0, syntax = 0, imports = 0, htmlRefs = 0;
const bad = (msg) => { fail++; console.log('FAIL', msg); };

for (const f of files) {
  const rel = f.slice(root.length + 1);
  const text = readFileSync(f, 'utf8');
  if (/\.(js|mjs)$/.test(f)) {
    syntax++;
    const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    if (r.status !== 0) bad(`${rel} 语法: ${(r.stderr || '').split('\n')[0]}`);
    for (const m of text.matchAll(/(?:from\s+|import\s*\(\s*)['"](\.[^'"]+)['"]/g)) {
      imports++;
      if (!existsSync(resolve(dirname(f), m[1]))) bad(`${rel} import 目标不存在: ${m[1]}`);
    }
  } else {
    for (const m of text.matchAll(/<script[^>]+src=['"](\.[^'"]+)['"]/g)) {
      htmlRefs++;
      if (!existsSync(resolve(dirname(f), m[1]))) bad(`${rel} script src 不存在: ${m[1]}`);
    }
    if (/<script[^>]+src=['"]https?:/i.test(text)) bad(`${rel} 含外部 CDN script（离线兜底红线）`);
  }
}
console.log(`integrity: ${files.length} 文件, 语法 ${syntax}, 相对import ${imports}, html本地引用 ${htmlRefs}, 失败 ${fail}`);
process.exit(fail ? 1 : 0);
