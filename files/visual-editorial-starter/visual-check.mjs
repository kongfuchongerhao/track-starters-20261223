#!/usr/bin/env node
// visual-check.mjs — visual-editorial 规范硬验收自动化（看板 #6）
// 规范 skills/tracks/visual-editorial/SKILL.md：
//   硬禁令1 禁 PIL/Pillow 纯色文字墙
//   §一 Grid 报刊版式 + column-count/column-rule 多栏、衬线/无衬线高反差本地字体栈、
//        正文行高 1.35–1.5、单色 + 1 个点缀色、至少 2 个内联 SVG 图形
//   §二 锁定画布宽高、fonts.ready 加 Promise.race 超时兜底、禁外部 CDN 字体/脚本
//   §三 新闻逐条日期+来源：入口必须调用 validateNews 才许渲染
// 用法：node visual-check.mjs [目录，默认本文件所在目录]，任一失败 exit 1 并点名。
// 自身含被查字样，排除自匹配；注释不算证据（剥注释后查）。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] || dirname(fileURLToPath(import.meta.url)));
const self = resolve(fileURLToPath(import.meta.url));
const CODE = /\.(js|mjs|html|css|py)$/i;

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

const strip = (t) => t
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
  .replace(/(^|[^:])\/\/.*$/gm, '$1');

let all = '';
let html = '';
for (const p of files) {
  if (p === self || basename(p) === 'visual-check.mjs') continue;
  if (!CODE.test(p)) continue;
  const rel = p.slice(root.length + 1);
  const text = strip(readFileSync(p, 'utf8'));
  all += '\n' + text;
  if (/\.html$/i.test(p)) html += '\n' + text;
  if (/\b(from\s+PIL|import\s+PIL|Pillow)\b/.test(text)) bad(`${rel}: PIL/Pillow text-wall pipeline banned`);
  for (const m of text.matchAll(/(?:src|href)\s*=\s*["']https?:\/\/|@import\s+(?:url\()?["']?https?:\/\/|url\(\s*["']?https?:\/\//gi)) {
    bad(`${rel}: external CDN reference banned (offline font/script fallback required): ${m[0]}`);
  }
}

if (!html) bad('no .html entry found');
if (!/display\s*:\s*grid/.test(all)) bad('missing CSS Grid layout (display:grid)');
if (!/column-count\s*:/.test(all) || !/column-rule\s*:/.test(all)) {
  bad('missing multi-column body (column-count + column-rule)');
}
if (!/serif/.test(all) || !/sans-serif/.test(all)) {
  bad('missing serif/sans-serif high-contrast local font stacks');
}
const bodyRule = html.match(/body\s*\{([^}]*)\}/)?.[1] || '';
if (!/width\s*:\s*\d+px/.test(bodyRule) || !/height\s*:\s*\d+px/.test(bodyRule)) {
  bad('canvas not locked: body needs explicit width/height in px (e.g. 1200x1600)');
}
const colRule = all.match(/\.columns\s*\{([^}]*)\}/)?.[1] || '';
const lh = Number(colRule.match(/line-height\s*:\s*([\d.]+)/)?.[1]);
if (!(lh >= 1.35 && lh <= 1.5)) bad(`body line-height ${lh || 'missing'} outside 1.35-1.5`);
const svgCount = (all.match(/<svg[\s>]/g) || []).length;
if (svgCount < 2) bad(`inline SVG graphics ${svgCount} < 2 (pure-text wall banned)`);
if (!/fonts\.ready/.test(all) || !/Promise\.race/.test(all)) {
  bad('missing fonts.ready + Promise.race timeout guard');
}
if (!/validateNews\s*\(/.test(html)) {
  bad('entry does not call validateNews (date+source check before render)');
}

// 单色 + 1 个点缀色：高饱和色只许一个色相族（±30°），纸色/炭黑/灰不计
const hues = [];
for (const m of all.matchAll(/#([0-9a-f]{6})\b/gi)) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.25 || max < 0.15) continue; // 近灰/近黑/纸色不算点缀
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hues.push(((h * 60) + 360) % 360);
}
if (hues.length) {
  const base = hues[0];
  const off = hues.filter((h) => {
    const diff = Math.abs(h - base) % 360;
    return Math.min(diff, 360 - diff) > 30;
  });
  if (off.length) bad(`more than one spot-color hue family (base ${base.toFixed(0)}deg, off ${off.map((h) => h.toFixed(0)).join(',')}deg)`);
}

console.log(fail ? `visual-check: ${fail} failure(s)` : 'visual-check: PASS');
process.exit(fail ? 1 : 0);
