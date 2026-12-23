#!/usr/bin/env node
// 字节 tie-break / 确定性自查（看板 #6，规范 skills/tracks/algorithm-golf §二§三）
// 用法: node size-check.mjs [目录] [--tiebreak] [--limit <字节>]
// 报: 全仓字节 / 代码字节 / 代码 Brotli 压缩后字节（自解压方案的体积下限参考）。
// 硬失败 exit 1: 代码含墙钟/真随机（确定性红线）；--tiebreak 下残留应剥离文件
//   (WORKLOG.md/NOTICE/SCORECARD.md/sessions/transcripts/tests/截图)、README 超 600B；
//   --limit 给定时全仓字节超限（源码硬限场用）。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { brotliCompressSync, constants } from 'node:zlib';
import { join, relative, resolve, basename } from 'node:path';

const args = process.argv.slice(2);
const tiebreak = args.includes('--tiebreak');
const limitIdx = args.indexOf('--limit');
const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : null;
const dirArg = args.find((a, i) => !a.startsWith('--') && (limitIdx < 0 || i !== limitIdx + 1));
const root = resolve(dirArg ?? '.');
const CODE = /\.(js|mjs|ts|py|wasm|json)$/;
const NONDET = /Date\.now|Math\.random|performance\.now|new Date\(\)/;
const STRIP = /(^|\/)(WORKLOG\.md|NOTICE|SCORECARD\.md)$|(^|\/)(sessions|transcripts|tests)\/|\.(png|jpe?g|gif|webp)$/i;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === '.git' || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const files = walk(root);
let total = 0, codeBytes = 0;
const codeChunks = [], fails = [], warns = [];
for (const p of files) {
  const rel = relative(root, p);
  const buf = readFileSync(p);
  total += buf.length;
  if (CODE.test(rel)) { codeBytes += buf.length; codeChunks.push(buf); }
  const base = basename(rel);
  if (CODE.test(rel) && !/^(selftest|scorer|size-check)/.test(base) && NONDET.test(buf.toString('utf8')))
    fails.push(`非确定性来源 ${rel}（墙钟/真随机，规范 §二）`);
  if (tiebreak && STRIP.test(rel)) fails.push(`tie-break 应剥离 ${rel}（规范 §三）`);
  if (tiebreak && base === 'README.md' && buf.length > 600)
    fails.push(`README ${buf.length}B 超 600B（规范 §三）`);
  if (tiebreak && /^LICEN[CS]E/.test(base) && buf.toString('utf8').includes('MIT License'))
    warns.push(`${rel} 为 MIT，自研代码可换 0BSD/ISC 省 400-600B（规范 §三）`);
}
if (limit !== null && total > limit) fails.push(`全仓 ${total}B 超限 ${limit}B`);
const packed = brotliCompressSync(Buffer.concat(codeChunks), {
  params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
}).length;
console.log(`files=${files.length} total=${total}B code=${codeBytes}B brotli(code)=${packed}B tiebreak=${tiebreak}`);
for (const w of warns) console.log(`WARN ${w}`);
for (const f of fails) console.log(`FAIL ${f}`);
console.log(fails.length ? 'SIZE CHECK FAILED' : 'SIZE CHECK PASS');
process.exit(fails.length ? 1 : 0);
