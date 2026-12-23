#!/usr/bin/env node
// game-check.mjs — game-design 规范硬验收自动化（看板 #6）
// 规范 skills/tracks/game-design/SKILL.md：
//   §三.1 零预算聋哑模块：禁 audio.js / WebAudio（裁判听不到声音）
//   §三.2 源码大纲整洁度：单文件严格 < 15 KB，单一职责拆分
//   §一.5 字体与微交互：拒默认 Arial/Inter 裸字，HUD 图标非 emoji
// 用法：node game-check.mjs [游戏目录，默认本文件所在目录]
// 任一失败 exit 1 并点名。自身含被查字样，排除自匹配。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] || dirname(fileURLToPath(import.meta.url)));
const self = resolve(fileURLToPath(import.meta.url));
const MAX_FILE = 15 * 1024; // 严格 < 15 KB
const CODE = /\.(js|mjs|html|css)$/i;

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

for (const p of files) {
  if (p === self || basename(p) === 'game-check.mjs') continue;
  const rel = p.slice(root.length + 1);
  const size = statSync(p).size;
  if (/^audio\./i.test(basename(p))) bad(`${rel}: audio module forbidden (judge hears nothing)`);
  if (CODE.test(p) && size >= MAX_FILE) bad(`${rel}: ${size}B >= 15KB single-file limit, split by responsibility`);
  if (!CODE.test(p)) continue;
  const text = readFileSync(p, 'utf8');
  if (/\b(AudioContext|webkitAudioContext|WebAudio)\b/.test(text)) bad(`${rel}: WebAudio forbidden`);
  // True emoji ranges only; geometric glyphs like ▶ (U+25B6) are drawn icons, allowed.
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(text)) bad(`${rel}: emoji in code/HUD, use drawn icons`);
  for (const line of text.split('\n')) {
    if (/font(-family)?\s*[:=]/.test(line) && /\b(Arial|Inter)\b/.test(line)
        && !/(serif|monospace)/.test(line)) {
      bad(`${rel}: bare Arial/Inter font, pair serif/monospace: ${line.trim().slice(0, 80)}`);
    }
  }
}

console.log(fail ? `game-check: ${fail} failure(s) in ${root}` : `game-check: OK (${files.length} files, no audio, all code <15KB, fonts/icons clean)`);
process.exit(fail ? 1 : 0);
