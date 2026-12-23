#!/usr/bin/env node
// hygiene-check.mjs — 送审前卫生检查（看板 #6）
// 补 integrity-check 查不到的：占位残留、疑似密钥、代码内外部 URL、超大文件、
// 以及每个 *-starter 目录必须带 README.md + selftest.mjs。任一失败 exit 1 并点名。
// 误报口径：SVG xmlns 的 w3.org 放行；只查代码/HTML 的外部 URL，README 链接不查；
// 密钥只查赋值形态与已知前缀，裸词 token/secret 出现在注释里不算。
// 用法：node hygiene-check.mjs [根目录，默认本文件所在目录]
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] || dirname(fileURLToPath(import.meta.url)));
const self = resolve(fileURLToPath(import.meta.url)); // 自身正则含 TODO 等字样，排除自匹配
const MAX_BYTES = 256 * 1024;
const files = [];
const dirs = [];
(function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { dirs.push(p); walk(p); }
    else files.push(p);
  }
})(root);

let fail = 0;
const bad = (msg) => { fail++; console.log('FAIL', msg); };

for (const d of dirs) {
  if (!/-starter$/.test(d)) continue;
  const rel = d.slice(root.length + 1);
  for (const need of ['README.md', 'selftest.mjs'])
    if (!existsSync(join(d, need))) bad(`${rel}/ 缺 ${need}`);
}

const PLACEHOLDER = /\b(TODO|FIXME|HACK)\b|lorem ipsum/i;
const SECRET = /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|\bghp_[A-Za-z0-9]{20,}|\bsk-[A-Za-z0-9]{20,}|(?:api[_-]?key|password|secret|token)\s*[:=]\s*['"][^'"]{8,}['"]/i;

for (const f of files) {
  if (resolve(f) === self) continue;
  const rel = f.slice(root.length + 1);
  const st = statSync(f);
  if (st.size > MAX_BYTES) bad(`${rel} 超大 ${st.size}B > ${MAX_BYTES}B`);
  if (!/\.(js|mjs|html|md|sh)$/.test(f)) continue;
  const text = readFileSync(f, 'utf8');
  text.split('\n').forEach((line, i) => {
    if (PLACEHOLDER.test(line)) bad(`${rel}:${i + 1} 占位残留: ${line.trim().slice(0, 80)}`);
    if (SECRET.test(line)) bad(`${rel}:${i + 1} 疑似密钥赋值（内容不回显）`);
    if (/\.(js|mjs|html)$/.test(f))
      for (const m of line.matchAll(/https?:\/\/([^\s'")]+)/g))
        if (!m[1].startsWith('www.w3.org/')) bad(`${rel}:${i + 1} 代码内外部 URL: ${m[0].slice(0, 80)}`);
  });
}
console.log(`hygiene: ${files.length} 文件, ${dirs.filter(d => /-starter$/.test(d)).length} 个 starter 目录, 失败 ${fail}`);
process.exit(fail ? 1 : 0);
