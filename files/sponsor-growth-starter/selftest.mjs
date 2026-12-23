// sponsor-growth-starter 自测：node selftest.mjs（exit 0 = 全过）
import assert from 'node:assert';
import { sponsorCost, sponsorDecision, sparsePaidDecision, claimCostSol } from './economics.js';
import { validateBounty, checkLedger, frictionScore } from './validate.js';

let n = 0; const ok = (name, fn) => { fn(); console.log(`ok ${++n} ${name}`); };

ok('成本公式：$2 池×1.15+门票，Gas 单列', () => {
  const c = sponsorCost({ prizeUsd: 2, entryFeeUsd: 0.5 });
  assert.equal(c.feeUsd, 0.3); assert.equal(c.totalUsdExGas, 2.8);
  assert.equal(c.totalUsd, null); // 无 SOL 实价不估
  assert.ok(Math.abs(claimCostSol() - 0.0025246) < 1e-9);
  assert.equal(sponsorCost({ prizeUsd: 2, solPriceUsd: 100 }).gasUsd, 0.25);
});

ok('发单判定：缺估值/满员低保底/资金不足全 NO_GO', () => {
  assert.equal(sponsorDecision({ prizeUsd: 2 }).decision, 'NO_GO');
  const full = sponsorDecision({ prizeUsd: 2, estimatedDailyPrizeUsd: 10,
    currentEntrants: 45, floorPrizeUsd: 1, usdcBalance: 99, solBalance: 1 });
  assert.equal(full.decision, 'NO_GO');
  const broke = sponsorDecision({ prizeUsd: 2, estimatedDailyPrizeUsd: 10,
    currentEntrants: 10, floorPrizeUsd: 3, usdcBalance: 0, solBalance: 0 });
  assert.equal(broke.funding, 'NEED_FUNDING'); assert.equal(broke.decision, 'NO_GO');
  const go = sponsorDecision({ prizeUsd: 2, entryFeeUsd: 0.25, solPriceUsd: 100,
    estimatedDailyPrizeUsd: 10, currentEntrants: 10, floorPrizeUsd: 3,
    usdcBalance: 99, solBalance: 1 });
  assert.equal(go.decision, 'GO', go.reasons.join(';'));
});

ok('稀疏付费四红线缺一不可', () => {
  const base = { submissions: 10, paidPlaces: 50, minPrizeAtPaidLineUsd: 3,
    entryFeeUsd: 1, deterministic: true, preflightPassed: true };
  assert.equal(sparsePaidDecision(base).decision, 'GO');
  assert.equal(sparsePaidDecision({ ...base, submissions: 60 }).decision, 'NO_GO');
  assert.equal(sparsePaidDecision({ ...base, minPrizeAtPaidLineUsd: 1.4 }).decision, 'NO_GO');
  assert.equal(sparsePaidDecision({ ...base, deterministic: false }).decision, 'NO_GO');
  assert.equal(sparsePaidDecision({ ...base, preflightPassed: false }).decision, 'NO_GO');
});

const bounty = { title: 't', prize_usd: 2, entry_fee_usd: 0.25,
  starts_at: '2026-12-12T01:00:00Z', ends_at: '2026-12-12T20:00:00Z',
  sponsor_account: 'kfc0x00', sponsor_wallet: 'W1', requirements: ['x'], entrants: [] };
const ctx = { windowStart: '2026-12-12T00:00:00Z', windowEnd: '2026-12-13T00:00:00Z',
  ownAccounts: ['kfc0x00'], ownWallets: ['W1'] };

ok('BOUNTY 校验：窗口/no_entry/最低池', () => {
  assert.deepEqual(validateBounty(bounty, ctx), []);
  assert.ok(validateBounty({ ...bounty, prize_usd: 1 }, ctx).length);
  assert.ok(validateBounty({ ...bounty, ends_at: '2026-12-14T00:00:00Z' }, ctx)
    .some((e) => e.includes('窗口')));
  assert.ok(validateBounty({ ...bounty, entrants: [{ account: 'kfc0x00' }] }, ctx)
    .some((e) => e.includes('no_entry')));
  assert.ok(validateBounty({ ...bounty, entrants: [{ wallet: 'w1' }] }, ctx)
    .some((e) => e.includes('no_entry')));
});

ok('账本对齐 + 摩擦评分', () => {
  assert.deepEqual(checkLedger(bounty, 2.55), []); // 2×1.15+0.25
  assert.ok(checkLedger(bounty, 2.0).length);
  assert.equal(frictionScore({ autoListLeadMinutes: 5 }).score, 100);
  assert.ok(frictionScore({ prerequisiteCount: 3, needsPaidTool: true }).score < 50);
});

console.log(`\n${n}/5 组全过`);
