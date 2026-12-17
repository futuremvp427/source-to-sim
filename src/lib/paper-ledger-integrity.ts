/** Independent cross-table cash-flow totals for a complete, single-account ledger.
 * Does not establish external execution truth or replay chronological positions.
 * Settlement lifecycle trade rows are evidence only: never credit them twice.
 */
type Trade = { eventKey: string; action: string; notional: number; realizedPnl: number };
type Settlement = { asset: string; verified: boolean; payout: number; realizedPnl: number };
export function checkPaperLedger(input: {
  startingCash: number;
  cash: number;
  realizedPnl: number;
  trades: readonly Trade[];
  settlements: readonly Settlement[];
  complete: boolean;
}) {
  const issues: string[] = [];
  const unavailable = () => ({
    status: "UNAVAILABLE" as const, expectedCash: null, expectedRealizedPnl: null,
    cashDifference: null, realizedDifference: null, tolerance: null, issues,
  });
  if (!input.complete) {
    issues.push("Complete trade and settlement coverage required");
    return unavailable();
  }
  if (![input.startingCash, input.cash, input.realizedPnl].every(Number.isFinite) ||
      input.startingCash < 0 || input.cash < 0) {
    issues.push("Invalid account balances");
    return unavailable();
  }
  let cash = input.startingCash, realized = 0;
  const keys = new Set<string>();
  for (const t of input.trades) {
    if (!t.eventKey || keys.has(t.eventKey) ||
        !Number.isFinite(t.notional) || t.notional < 0 || !Number.isFinite(t.realizedPnl)) {
      issues.push("Invalid or duplicate paper trade");
      return unavailable();
    }
    keys.add(t.eventKey);
    if (t.action === "BUY" && t.realizedPnl === 0 && t.notional > 0) cash -= t.notional;
    else if (t.action === "SELL" && t.notional > 0) { cash += t.notional; realized += t.realizedPnl; }
    else if (t.action === "SKIP" && t.notional === 0 && t.realizedPnl === 0) { /* no cash flow */ }
    else if (t.action === "SETTLEMENT" && t.realizedPnl === 0) { /* evidence only */ }
    else {
      issues.push("Unknown or invalid paper trade action");
      return unavailable();
    }
  }
  const assets = new Set<string>();
  for (const s of input.settlements) {
    if (!s.asset || assets.has(s.asset) || s.verified !== true ||
        !Number.isFinite(s.payout) || s.payout < 0 || !Number.isFinite(s.realizedPnl)) {
      issues.push("Invalid, duplicate or unverified settlement");
      return unavailable();
    }
    assets.add(s.asset);
    cash += s.payout;
    realized += s.realizedPnl;
  }
  // The historical settlement RPC rounds cumulative cash and realized P&L to cents.
  // Other ledger arithmetic uses micro-dollar precision. Expose a conservative
  // rounding bound instead of claiming exact agreement from unordered totals.
  const tolerance = 0.01 + input.settlements.length * 0.005 + input.trades.length * 0.000001;
  const cashDifference = input.cash - cash, realizedDifference = input.realizedPnl - realized;
  if (Math.abs(cashDifference) > tolerance + 1e-9) issues.push("Cash differs from recorded ledger flows");
  if (Math.abs(realizedDifference) > tolerance + 1e-9) issues.push("Realized P&L differs from recorded ledger flows");
  return { status: issues.length ? "DISCREPANCY" as const : "WITHIN_ROUNDING_BOUND" as const,
    expectedCash: cash, expectedRealizedPnl: realized, cashDifference, realizedDifference, tolerance, issues };
}
