#!/usr/bin/env node
// 干净副本首用校验（看板 #6）：把模板整包复制到临时目录，在副本里复跑全部自测，
// 并扫绝对路径依赖——保证换机/入总部仓后开箱能跑，不靠本机路径。
// 用法: node fresh-copy-check.mjs [源目录]（默认本目录）；任一失败 exit 1。
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(process.argv[2] || here);
const TEXT_EXT = new Set(['.js', '.mjs', '.sh', '.html', '.md', '.json']);
const ABS_PATH = /(?:\/home\/[A-Za-z0-9_-]+\/|\/Users\/[A-Za-z0-9_-]+\/|[A-Za-z]:\\\\)/;

let failed = 0;
function scanAbsPaths(dir, rel = '') {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const r = rel ? `${rel}/${name}` : name;
    if (statSync(p).isDirectory()) { scanAbsPaths(p, r); continue; }
    if (!TEXT_EXT.has(extname(name)) || name === 'fresh-copy-check.mjs') continue;
    const lines = readFileSync(p, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (ABS_PATH.test(line)) { console.log(`FAIL 绝对路径依赖 ${r}:${i + 1}`); failed++; }
    });
  }
}

scanAbsPaths(src);
console.log(failed ? `绝对路径扫描：${failed} 处` : '绝对路径扫描：0 处');

const dest = mkdtempSync(join(tmpdir(), 'track-starters-fresh-'));
try {
  cpSync(src, dest, { recursive: true });
  const r = spawnSync('bash', ['run-all-selftests.sh'], { cwd: dest, encoding: 'utf8' });
  const tail = (r.stdout || '').trim().split('\n').slice(-3).join(' / ');
  console.log(`干净副本复跑 exit ${r.status}：${tail}`);
  if (r.status !== 0) { failed++; process.stdout.write((r.stdout || '') + (r.stderr || '')); }
} finally {
  rmSync(dest, { recursive: true, force: true });
}

console.log(failed ? `FRESH-COPY FAIL (${failed} 项)` : 'FRESH-COPY PASS');
process.exit(failed ? 1 : 0);
