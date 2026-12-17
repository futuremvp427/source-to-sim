import { describe, expect, it } from "vitest";
import { checkPaperBook } from "./paper-account-integrity";

describe("paper book integrity", () => {
  const book = {
    startingCash: 100, cash: 95, realizedPnl: 10,
    positions: [
      { shares: 30, costBasis: 15, realizedPnl: 0 },
      { shares: 0, costBasis: 0, realizedPnl: 10 },
    ],
  };
  it("accepts cash plus remaining basis equal to starting cash plus realized P&L", () => {
    expect(checkPaperBook(book)).toMatchObject({ valid: true, bookDifference: 0, realizedDifference: 0 });
  });
  it("detects incorrect cash even when position-level P&L agrees", () => {
    expect(checkPaperBook({ ...book, cash: 96 })).toMatchObject({ valid: false, bookDifference: 1, realizedDifference: 0 });
  });
  it("detects inconsistent realized P&L separately", () => {
    const positions = book.positions.map(p => ({ ...p, realizedPnl: 0 }));
    expect(checkPaperBook({ ...book, positions })).toMatchObject({ valid: false, bookDifference: 0, realizedDifference: -10 });
  });
  it("rejects malformed accounts and nonzero closed-position basis", () => {
    expect(checkPaperBook({ ...book, cash: NaN }).valid).toBe(false);
    expect(checkPaperBook({ ...book, positions: [{ shares: 0, costBasis: 1, realizedPnl: 0 }] }).valid).toBe(false);
  });
});
