import { describe, expect, it } from "vitest";
import { evaluateWalletEvidence, QUALIFICATION_VERSION, WEIGHTS, type Evidence } from "./qualification-v1";

const DAY = 86400;
const NOW = 1796700000;
const good = (overrides: Partial<Evidence> = {}): Evidence => ({
  wallet: "0x" + "a".repeat(40),
  asOfSeconds: NOW,
  coverageStartSeconds: NOW - 31 * DAY,
  coverageEndSeconds: NOW,
  identityVerified: true,
  windowComplete: true,
  settlementReconciled: true,
  accountingReconciled: true,
  independentPriceEvidence: true,
  settledSampleCount: 30,
  components: { profitQuality: 80, copyability: 60, riskControl: 90, consistency: 70, capacity: 50 },
  ...overrides,
});

describe("wallet evidence v1", () => {
  it("uses fixed category-neutral weights and a deterministic score", () => {
    expect(Object.values(WEIGHTS).reduce((a,b) => a+b, 0)).toBe(100);
    expect(evaluateWalletEvidence(good())).toEqual({
      version: QUALIFICATION_VERSION, status: "RESEARCH_SCORED", score: 72.5, reasons: [],
      components: good().components,
    });
  });
  it.each(["identityVerified","windowComplete","settlementReconciled","accountingReconciled","independentPriceEvidence"] as const)(
    "withholds scores when %s is false", (key) => {
      const r = evaluateWalletEvidence(good({ [key]: false }));
      expect(r.score).toBeNull();
      expect(r.status).toBe("INSUFFICIENT_EVIDENCE");
      expect(r.reasons.length).toBeGreaterThan(0);
    },
  );
  it.each([null, NaN, Infinity, -1, 101])("rejects missing or invalid component %s without renormalizing", (value) => {
    const r = evaluateWalletEvidence(good({ components: { ...good().components, riskControl: value } }));
    expect(r.score).toBeNull();
    expect(r.reasons).toContain("COMPONENT_MISSING_OR_INVALID:riskControl");
  });
  it("preserves a genuine zero component instead of treating it as missing", () => {
    expect(evaluateWalletEvidence(good({ components: { ...good().components, capacity: 0 } })).score).toBe(67.5);
  });
  it("rejects invalid wallet identity even if the flag is true", () => {
    expect(evaluateWalletEvidence(good({wallet: "not-a-wallet"})).reasons).toContain("IDENTITY_UNVERIFIED");
  });
  it.each([29, -1, NaN, 30.5])("rejects an inadequate or invalid settled count %s", (count) => {
    expect(evaluateWalletEvidence(good({settledSampleCount:count})).reasons).toContain("SETTLED_SAMPLE_TOO_SMALL");
  });
  it("rejects a short, stale, future-dated or reversed coverage window", () => {
    expect(evaluateWalletEvidence(good({coverageStartSeconds:NOW-29*DAY})).reasons).toContain("WINDOW_TOO_SHORT");
    expect(evaluateWalletEvidence(good({coverageStartSeconds:NOW-40*DAY,coverageEndSeconds:NOW-3*DAY})).reasons).toContain("EVIDENCE_STALE");
    expect(evaluateWalletEvidence(good({coverageEndSeconds:NOW+1})).reasons).toContain("INVALID_COVERAGE_WINDOW");
    expect(evaluateWalletEvidence(good({coverageStartSeconds:NOW,coverageEndSeconds:NOW-1})).reasons).toContain("INVALID_COVERAGE_WINDOW");
  });
  it("does not contain an activation, order or promotion result", () => {
    expect(Object.keys(evaluateWalletEvidence(good())).sort()).toEqual(["components","reasons","score","status","version"]);
  });
});
