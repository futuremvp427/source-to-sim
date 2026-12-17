import { describe, expect, it } from "vitest";
import { decideResolution, decideResolutionWithGammaFallback, parsePublicMarketResolution } from "./settlement-core";

describe("settlement token integrity", () => {
  const yes = { token_id: "yes", outcome: "Yes", winner: true };
  const no = { token_id: "no", outcome: "No", winner: false };

  it("rejects malformed responses without throwing", () => {
    for (const payload of [null, [], {}, { closed: true, tokens: [yes, null] },
      { closed: true, tokens: [yes, { ...no, token_id: 1 }] },
      { closed: true, tokens: [yes, { ...no, winner: "false" }] },
      { closed: true, tokens: [yes, { ...no, token_id: "yes" }] }]) {
      expect(parsePublicMarketResolution(payload)).toBeNull();
    }
  });

  it("preserves valid winner and loser payouts", () => {
    const market = parsePublicMarketResolution({ closed: true, tokens: [yes, no] });
    expect(market).not.toBeNull();
    expect(decideResolution("yes", market!)).toMatchObject({ verified: true, payoutPerShare: 1 });
    expect(decideResolution("no", market!)).toMatchObject({ verified: true, payoutPerShare: 0 });
  });

  it("rejects a duplicate token map even when Gamma appears terminal", () => {
    const market = { closed: true, tokens: [
      { tokenId: "yes", outcome: "Yes", winner: false },
      { tokenId: "yes", outcome: "Yes", winner: false },
      { tokenId: "no", outcome: "No", winner: false },
    ] };
    const gamma = { closed: true, conditionId: "condition", outcomes: ["Yes","No"], outcomePrices: [1,0], clobTokenIds: ["yes","no"] };
    expect(decideResolutionWithGammaFallback("yes", market, gamma).verified).toBe(false);
  });
});
