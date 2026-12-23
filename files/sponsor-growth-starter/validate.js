// BOUNTY.json 与合规校验：no_entry 自参红线、daily 窗口、账本对齐
import { TERMS, sponsorCost } from './economics.js';

const norm = (s) => String(s ?? '').trim().toLowerCase();
const ts = (v) => { const t = Date.parse(v); return Number.isFinite(t) ? t : null; };

// bounty: { title, prize_usd, entry_fee_usd?, starts_at, ends_at,
//           sponsor_account, sponsor_wallet, requirements? }
// ctx: { windowStart, windowEnd, ownAccounts[], ownWallets[] }
export function validateBounty(bounty = {}, ctx = {}) {
  const errors = [];
  if (!norm(bounty.title)) errors.push('缺 title');
  if (!Number.isFinite(bounty.prize_usd) || bounty.prize_usd < TERMS.minPrizeUsd)
    errors.push(`prize_usd 必须 ≥ $${TERMS.minPrizeUsd}`);
  const start = ts(bounty.starts_at), end = ts(bounty.ends_at);
  if (start == null || end == null || end <= start) errors.push('starts_at/ends_at 无效或倒置');
  const ws = ts(ctx.windowStart), we = ts(ctx.windowEnd);
  if (ws == null || we == null) errors.push('缺 daily 统计窗口（先 gate1 核窗口再发单）');
  else if (start != null && end != null && (start < ws || end > we))
    errors.push('起止时间未完全落在当期 bounty-*-daily 统计窗口内');
  // no_entry 最高红线：发单者本人/共用账号/出资钱包绝对禁止参赛自己发的赏金
  const ownA = new Set((ctx.ownAccounts ?? []).map(norm));
  const ownW = new Set((ctx.ownWallets ?? []).map(norm));
  if (!norm(bounty.sponsor_account)) errors.push('缺 sponsor_account');
  if (!norm(bounty.sponsor_wallet)) errors.push('缺 sponsor_wallet');
  const entrants = bounty.entrants ?? [];
  for (const e of entrants) {
    if (ownA.has(norm(e.account)) || norm(e.account) === norm(bounty.sponsor_account))
      errors.push(`no_entry 违规：自有账号 ${e.account} 参赛自发赏金`);
    if (ownW.has(norm(e.wallet)) || norm(e.wallet) === norm(bounty.sponsor_wallet))
      errors.push('no_entry 违规：出资/自有钱包参赛自发赏金');
  }
  if (!Array.isArray(bounty.requirements) || bounty.requirements.length === 0)
    errors.push('缺 requirements（账本与交易凭证须按 requirements 对齐）');
  return errors;
}

// 账本对齐：声明总支出须与公式重算一致（容差 1 分），防手填错账送审
export function checkLedger(bounty = {}, declaredTotalUsd) {
  if (!Number.isFinite(declaredTotalUsd)) return ['缺 declaredTotalUsd 账本总支出'];
  const cost = sponsorCost({
    prizeUsd: bounty.prize_usd, entryFeeUsd: bounty.entry_fee_usd ?? 0,
  });
  const diff = Math.abs(declaredTotalUsd - cost.totalUsdExGas);
  return diff <= 0.01 ? [] :
    [`账本 $${declaredTotalUsd} 与公式 $${cost.totalUsdExGas} 差 $${diff.toFixed(2)}（Gas 单列 SOL 不入 USD 账）`];
}

// 低摩擦题型评分：审查快、无复杂前提、免费 AI 可批量参与 → 转化高
export function frictionScore({ autoListLeadMinutes = null, prerequisiteCount = 0,
  needsPaidTool = false, needsHumanReview = false } = {}) {
  let score = 100; const notes = [];
  if (autoListLeadMinutes == null) { score -= 30; notes.push('未知上架审查时长'); }
  else if (autoListLeadMinutes > 30) { score -= 20; notes.push(`审查 ${autoListLeadMinutes}min 偏慢`); }
  score -= Math.min(40, prerequisiteCount * 10);
  if (prerequisiteCount) notes.push(`${prerequisiteCount} 个前提条件抬摩擦`);
  if (needsPaidTool) { score -= 25; notes.push('需付费工具，免费机器人进不来'); }
  if (needsHumanReview) { score -= 15; notes.push('需人工审查，结算慢'); }
  return { score: Math.max(0, score), notes };
}
