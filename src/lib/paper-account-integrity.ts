/** Read-only paper-book conservation check. Not an independent ledger replay. */
export function checkPaperBook(input: {
  startingCash: number;
  cash: number;
  realizedPnl: number;
  positions: readonly { shares: number; costBasis: number; realizedPnl: number }[];
}): { valid: boolean; bookDifference: number | null; realizedDifference: number | null; issues: string[] } {
  const issues: string[] = [];
  if (![input.startingCash, input.cash, input.realizedPnl].every(Number.isFinite) ||
      input.startingCash < 0 || input.cash < 0) issues.push("Invalid account balances");
  if (input.positions.some(p => ![p.shares, p.costBasis, p.realizedPnl].every(Number.isFinite) ||
      p.shares < 0 || p.costBasis < 0 || (p.shares === 0 && p.costBasis !== 0))) {
    issues.push("Invalid position balances");
  }
  if (issues.length) return { valid: false, bookDifference: null, realizedDifference: null, issues };
  const basis = input.positions.reduce((sum, p) => sum + p.costBasis, 0);
  const realized = input.positions.reduce((sum, p) => sum + p.realizedPnl, 0);
  const bookDifference = input.cash + basis - input.startingCash - input.realizedPnl;
  const realizedDifference = realized - input.realizedPnl;
  // Allow one cent of accumulated rounding; never auto-repair discrepancies.
  if (Math.abs(bookDifference) > 0.01 + 1e-9) issues.push("Cash and position cost basis do not conserve book capital");
  if (Math.abs(realizedDifference) > 0.01 + 1e-9) issues.push("Position realized P&L does not match account realized P&L");
  return { valid: issues.length === 0, bookDifference, realizedDifference, issues };
}
