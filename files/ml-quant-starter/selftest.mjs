import assert from 'node:assert';
import { log1pTarget, ridgeFit, standardizer, auditWeights, logoCv, probAbove, plattFit, bestTruncation } from './model.js';
import { Ledger, replay, worthSwitching } from './ledger.js';

let groups = 0;
const ok = (name, fn) => { fn(); groups++; console.log('ok -', name); };

// deterministic pseudo-random
let seed = 42; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

ok('ridge recovers sign; audit flags flip + collinear', () => {
  const X = [], y = [];
  for (let i = 0; i < 200; i++) { const a = rnd() * 2, b = rnd(); X.push([a, b]); y.push(log1pTarget(Math.exp(1 + 2 * a - b))); }
  const w = ridgeFit(standardizer(X).apply(X), y, 0.1);
  assert(w[0] > 0 && w[1] < 0, `weights ${w}`);
  assert.deepEqual(auditWeights(w, ['growth', 'noise'], ['growth']), []);
  assert(auditWeights([-1, 0.5], ['growth', 'x'], ['growth']).length === 1);
  assert(auditWeights([0.7, 0.7], ['a', 'b']).length === 1);
});

ok('LOGO-CV OOF beats mean baseline, no NaN', () => {
  const X = [], y = [], g = [];
  for (let week = 0; week < 6; week++) for (let i = 0; i < 40; i++) {
    const a = rnd() * 3; X.push([a, rnd()]); y.push(0.5 + 1.5 * a + (rnd() - 0.5) * 0.2); g.push(week);
  }
  const oof = logoCv(X, y, g, { embargo: 0 });
  assert(oof.every(Number.isFinite));
  const mse = (p) => p.reduce((s, v, i) => s + (v - y[i]) ** 2, 0) / y.length;
  const mean = y.reduce((a, b) => a + b) / y.length;
  assert(mse(oof) < mse(y.map(() => mean)) * 0.2, `oof mse ${mse(oof)}`);
});

ok('probAbove monotone; platt calibrates; truncation picks interior k', () => {
  assert(probAbove(3, 0.5, 10) > probAbove(1, 0.5, 10));
  assert(probAbove(2, 0.5, 10) > 0 && probAbove(2, 0.5, 10) < 1);
  const scores = [], labels = [];
  for (let i = 0; i < 400; i++) { const s = rnd() * 4 - 2; scores.push(s); labels.push(rnd() < 1 / (1 + Math.exp(-s)) ? 1 : 0); }
  const cal = plattFit(scores, labels);
  assert(cal.a > 0.5 && cal.a < 1.6, `platt a=${cal.a}`);
  // expected score: sum top-k p minus 0.3*k penalty => stop when p<0.3
  const probs = [0.9, 0.8, 0.5, 0.2, 0.1];
  const { k } = bestTruncation(probs, (p, kk) => p.slice(0, kk).reduce((a, b) => a + b, 0) - 0.3 * kk);
  assert.equal(k, 3);
});

ok('ledger exact: insufficient cash / oversell rejected, state intact', () => {
  const L = new Ledger(10000);
  assert.equal(L.buy('A', 1000, 100), false); assert.equal(L.cash, 10000); assert.equal(L.pos.size, 0);
  assert.equal(L.buy('A', 50, 100), true);
  const cashAfter = L.cash; assert(cashAfter < 10000 - 5000); // fee+slippage charged
  assert.equal(L.sell('A', 51, 100), false); assert.equal(L.cash, cashAfter);
  assert.equal(L.sell('A', 50, 120), true); assert.equal(L.pos.size, 0);
});

ok('replay: PIT settlement, drawdown brake flattens, hysteresis', () => {
  const bars = [100, 110, 60, 55, 50].map((p, t) => ({ t, prices: new Map([['A', p]]) }));
  const L = new Ledger(100000);
  let sawFuture = false;
  const res = replay(bars, L, (hist) => {
    if (hist.length > 1 && hist[hist.length - 1].prices.get('A') === 50) sawFuture = true;
    return hist.length === 1 ? [{ side: 'buy', symbol: 'A', qty: 500 }] : [];
  }, { maxDrawdownBrake: 0.15 });
  assert.equal(sawFuture, false);
  assert.equal(L.pos.size, 0, 'brake must flatten');
  assert(res.maxDD === undefined && res.score <= res.equity);
  assert.equal(worthSwitching(50), false); assert.equal(worthSwitching(100), true);
});

console.log(`selftest: all ${groups} groups passed`);
