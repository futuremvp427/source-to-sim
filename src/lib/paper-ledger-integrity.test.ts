import { describe, expect, it } from "vitest";
import { checkPaperLedger } from "./paper-ledger-integrity";

describe("paper ledger cash-flow integrity", () => {
  const book = {
    startingCash: 100, cash: 108, realizedPnl: 8, complete: true,
    trades: [
      { eventKey: "buy", action: "BUY", notional: 20, realizedPnl: 0 },
      { eventKey: "sell", action: "SELL", notional: 12, realizedPnl: 2 },
      { eventKey: "settlement:a", action: "SETTLEMENT", notional: 16, realizedPnl: 0 },
      { eventKey: "skip", action: "SKIP", notional: 0, realizedPnl: 0 },
    ],
    settlements: [{ asset: "a", verified: true, payout: 16, realizedPnl: 6 }],
  };
  it("credits settlement once, not once per table", () => {
    expect(checkPaperLedger(book)).toMatchObject({ status: "WITHIN_ROUNDING_BOUND", expectedCash: 108, expectedRealizedPnl: 8 });
  });
  it("detects excess cash from double credit", () => {
    expect(checkPaperLedger({ ...book, cash: 124 })).toMatchObject({ status: "DISCREPANCY", cashDifference: 16 });
  });
  it("rejects incomplete coverage", () => {
    expect(checkPaperLedger({ ...book, complete: false }).status).toBe("UNAVAILABLE");
  });
  it("rejects repeated trade identifiers", () => {
    expect(checkPaperLedger({ ...book, trades: [...book.trades, book.trades[0]!] }).status).toBe("UNAVAILABLE");
  });
  it("rejects unverified settlements", () => {
    expect(checkPaperLedger({ ...book, settlements: [{ ...book.settlements[0]!, verified: false }] }).status).toBe("UNAVAILABLE");
  });
});
