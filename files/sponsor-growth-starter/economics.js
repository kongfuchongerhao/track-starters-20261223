// sponsor-growth 经济学与止损判定（纯函数，零依赖）
// 依据 skills/tracks/sponsor-growth/SKILL.md 实测口径：
// min_prize_usd=2、fee_house_percent=15、claim_cost_lamports=2524600。
// 红线：钱包 0 USDC 期间一分不花——本模块只算账、只判定，绝不发单/参赛。
export const TERMS = Object.freeze({
  minPrizeUsd: 2,
  feeHousePercent: 15,
  claimCostLamports: 2524600,
  lamportsPerSol: 1e9,
});
export const claimCostSol = () => TERMS.claimCostLamports / TERMS.lamportsPerSol;

const num = (v, name) => {
  if (!Number.isFinite(v) || v < 0) throw new TypeError(`${name} 必须是非负有限数`);
  return v;
};
const cents = (v) => Math.round(v * 100) / 100; // 钱只报到分，避免浮点假精度

// 发单总现金支出 = 赏金池×1.15 + 参赛门票 + Gas(SOL 折 USD 需外部实价，缺价不估)
export function sponsorCost({ prizeUsd, entryFeeUsd = 0, solPriceUsd = null } = {}) {
  num(prizeUsd, 'prizeUsd'); num(entryFeeUsd, 'entryFeeUsd');
  const feeUsd = prizeUsd * TERMS.feeHousePercent / 100;
  const gasSol = claimCostSol();
  const gasUsd = solPriceUsd == null ? null : gasSol * num(solPriceUsd, 'solPriceUsd');
  return {
    prizeUsd: cents(prizeUsd), feeUsd: cents(feeUsd), entryFeeUsd: cents(entryFeeUsd),
    gasSol, gasUsd: gasUsd == null ? null : cents(gasUsd),
    totalUsdExGas: cents(prizeUsd + feeUsd + entryFeeUsd),
    totalUsd: gasUsd == null ? null : cents(prizeUsd + feeUsd + entryFeeUsd + gasUsd),
  };
}

// 发单增长池判定。estimatedDailyPrizeUsd 必须来自 gate1 实测榜单推算并标依据，
// 本函数不替你猜奖金；缺估值直接 NO_GO。
export function sponsorDecision({
  prizeUsd, entryFeeUsd = 0, solPriceUsd = null,
  estimatedDailyPrizeUsd = null, currentEntrants = null, floorPrizeUsd = null,
  usdcBalance = 0, solBalance = 0, safetyMargin = 0.7,
} = {}) {
  const reasons = [];
  if (!Number.isFinite(prizeUsd) || prizeUsd < TERMS.minPrizeUsd)
    reasons.push(`赏金池 < $${TERMS.minPrizeUsd} 最低合规线`);
  if (prizeUsd > 5) reasons.push('起步池 > $5：先 $2–5 最小垫资验证转化，不盲目加池');
  if (estimatedDailyPrizeUsd == null)
    reasons.push('缺 estimatedDailyPrizeUsd（先 gate1-scout 看今日榜单再估，禁止猜）');
  if (currentEntrants != null && currentEntrants >= 40 &&
      floorPrizeUsd != null && floorPrizeUsd <= 1)
    reasons.push(`有效人数已 ${currentEntrants} 且保底仅 $${floorPrizeUsd}：禁止加池垫资`);
  const cost = Number.isFinite(prizeUsd) && prizeUsd >= 0
    ? sponsorCost({ prizeUsd, entryFeeUsd, solPriceUsd }) : null;
  if (cost && estimatedDailyPrizeUsd != null) {
    const total = cost.totalUsd ?? cost.totalUsdExGas; // 无 SOL 实价时 Gas 单列，不假装已计
    if (total >= estimatedDailyPrizeUsd * safetyMargin)
      reasons.push(`总支出 $${total} 未显著小于预估奖金 $${estimatedDailyPrizeUsd}（需 < ${safetyMargin}×）`);
    if (cost.totalUsd == null) reasons.push('缺 SOL 实价：Gas 未折 USD，送审须注明');
  }
  // 资金红线：不够就 NEED_FUNDING 报总包，禁止自己垫、禁止转打免费红海
  let funding = 'OK';
  if (cost && (usdcBalance < cost.totalUsdExGas || solBalance < claimCostSol()))
    funding = 'NEED_FUNDING';
  if (funding === 'NEED_FUNDING')
    reasons.push(`NEED_FUNDING：USDC ${usdcBalance}/需 ${cost.totalUsdExGas}，SOL ${solBalance}/需 ${claimCostSol()}，报总包审批`);
  return { decision: reasons.length ? 'NO_GO' : 'GO', funding, cost, reasons };
}

// 稀疏付费小场四红线（SPARSE_PAID_OTHER），缺一不可
export function sparsePaidDecision({
  submissions, paidPlaces, minPrizeAtPaidLineUsd, entryFeeUsd,
  deterministic = false, preflightPassed = false, minutesToDeadline = null,
} = {}) {
  const reasons = [];
  const sparse = Number.isFinite(submissions) && Number.isFinite(paidPlaces) &&
    (submissions < paidPlaces ||
     (minutesToDeadline != null && minutesToDeadline <= 60 && submissions < paidPlaces * 1.5));
  if (!sparse) reasons.push(`投稿 ${submissions} 不稀疏（付费席 ${paidPlaces}）`);
  if (!(minPrizeAtPaidLineUsd >= 1.5 * entryFeeUsd))
    reasons.push(`奖金线 $${minPrizeAtPaidLineUsd} < 1.5×门票 $${entryFeeUsd}`);
  if (!deterministic) reasons.push('非确定性/客观可执行题，且未强模型压测');
  if (!preflightPassed) reasons.push('未过 gate3-preflight 成本与合规校验');
  return { decision: reasons.length ? 'NO_GO' : 'GO', reasons };
}
