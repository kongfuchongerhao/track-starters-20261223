// ml-quant starter: trading/replay half.
//  - exact integer ledger (minor units, BigInt-safe via Number integers < 2^53)
//  - point-in-time only: decisions use bars <= t, settle next bar with fee+slippage
//  - never assume a fill: orders check balance first, rejected orders leave state intact
//  - score = equity * (1 - maxDrawdown); hard drawdown brake; turnover hysteresis

export class Ledger {
  constructor(cashMinor, { feeBps = 30, slippageBps = 5 } = {}) {
    this.cash = cashMinor;          // integer minor units
    this.pos = new Map();           // symbol -> integer units
    this.feeBps = feeBps; this.slippageBps = slippageBps;
    this.peak = cashMinor; this.maxDD = 0; this.trades = 0;
  }
  equity(prices) { // prices: Map symbol -> minor units per unit
    let e = this.cash;
    for (const [s, q] of this.pos) e += q * (prices.get(s) ?? 0);
    return e;
  }
  mark(prices) {
    const e = this.equity(prices);
    if (e > this.peak) this.peak = e;
    const dd = this.peak > 0 ? (this.peak - e) / this.peak : 0;
    if (dd > this.maxDD) this.maxDD = dd;
    return { equity: e, drawdown: dd, score: e * (1 - this.maxDD) };
  }
  // Buy qty units at priceMinor. Returns true only if fully filled; no partial drift.
  buy(symbol, qty, priceMinor) {
    const px = Math.ceil(priceMinor * (1 + this.slippageBps / 1e4));
    const cost = qty * px, fee = Math.ceil(cost * this.feeBps / 1e4);
    if (qty <= 0 || cost + fee > this.cash) return false;
    this.cash -= cost + fee;
    this.pos.set(symbol, (this.pos.get(symbol) ?? 0) + qty);
    this.trades++; return true;
  }
  sell(symbol, qty, priceMinor) {
    const held = this.pos.get(symbol) ?? 0;
    if (qty <= 0 || qty > held) return false;
    const px = Math.floor(priceMinor * (1 - this.slippageBps / 1e4));
    const proceeds = qty * px, fee = Math.ceil(proceeds * this.feeBps / 1e4);
    this.cash += proceeds - fee;
    if (qty === held) this.pos.delete(symbol); else this.pos.set(symbol, held - qty);
    this.trades++; return true;
  }
}

// Replay: strategy(historyBarsUpToT, ledger) -> orders [{side,symbol,qty}] decided at t,
// settled at bar t+1 open. Bars: [{t, prices: Map}]. No lookahead by construction.
export function replay(bars, ledger, strategy, { maxDrawdownBrake = 0.15 } = {}) {
  let braked = false;
  for (let t = 0; t < bars.length; t++) {
    const m = ledger.mark(bars[t].prices);
    if (m.drawdown >= maxDrawdownBrake) braked = true;
    if (t === bars.length - 1) break;
    if (braked) { // flatten at next bar, then stop trading
      for (const [s, q] of [...ledger.pos]) ledger.sell(s, q, bars[t + 1].prices.get(s) ?? 0);
      break;
    }
    const orders = strategy(bars.slice(0, t + 1), ledger) ?? [];
    for (const o of orders) {
      const px = bars[t + 1].prices.get(o.symbol);
      if (px == null) continue;
      if (o.side === 'buy') ledger.buy(o.symbol, o.qty, px);
      else ledger.sell(o.symbol, o.qty, px);
    }
  }
  return ledger.mark(bars[bars.length - 1].prices);
}

// Turnover hysteresis: only switch if expected edge beats round-trip friction.
export function worthSwitching(expectedEdgeBps, feeBps = 30, slippageBps = 5) {
  return expectedEdgeBps > 2 * (feeBps + slippageBps);
}
