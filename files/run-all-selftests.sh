#!/usr/bin/env bash
# 五赛道起手模板一键复跑（看板 #6）
set -u
cd "$(dirname "$0")"
fail=0
for d in game-design-starter algorithm-golf-starter ml-quant-starter visual-editorial-starter sponsor-growth-starter; do
  echo "== $d"
  (cd "$d" && node selftest.mjs) || fail=1
done
echo "== integrity-check"
node integrity-check.mjs || fail=1
echo "== game-check (game-design)"
node game-design-starter/game-check.mjs || fail=1
echo "== size-check (algorithm-golf)"
node algorithm-golf-starter/size-check.mjs algorithm-golf-starter || fail=1
echo "== visual-check (visual-editorial)"
node visual-editorial-starter/visual-check.mjs || fail=1
echo "== ml-check (ml-quant)"
node ml-quant-starter/ml-check.mjs || fail=1
echo "== sponsor-check (sponsor-growth)"
node sponsor-growth-starter/sponsor-check.mjs || fail=1
echo "== hygiene-check"
node hygiene-check.mjs || fail=1
[ "$fail" -eq 0 ] && echo "ALL PASS" || echo "SOME FAILED"
exit "$fail"
