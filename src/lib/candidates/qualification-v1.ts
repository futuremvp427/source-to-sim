/**
 * Category-neutral wallet research rubric, v1. Experimental, not calibrated.
 * Pure evaluation only. No execution, activation, network, storage or credentials.
 * An evidence producer must independently establish each coverage flag; these
 * are not inferred from the presence of numbers or the legacy candidate score.
 */
export const QUALIFICATION_VERSION = "wallet-evidence-v1" as const;
export const WEIGHTS = Object.freeze({
  profitQuality: 30,
  copyability: 25,
  riskControl: 20,
  consistency: 15,
  capacity: 10,
} as const);
export type Component = keyof typeof WEIGHTS;
export type Evidence = {
  wallet: string;
  asOfSeconds: number;
  coverageStartSeconds: number;
  coverageEndSeconds: number;
  identityVerified: boolean;
  windowComplete: boolean;
  settlementReconciled: boolean;
  accountingReconciled: boolean;
  independentPriceEvidence: boolean;
  settledSampleCount: number;
  components: Record<Component, number | null>;
};
export type Qualification = {
  version: typeof QUALIFICATION_VERSION;
  status: "INSUFFICIENT_EVIDENCE" | "RESEARCH_SCORED";
  score: number | null;
  reasons: string[];
  components: Record<Component, number | null>;
};
const DAY = 86400;
// Provisional minimum research evidence, not proof of statistical significance.
export const MIN_SETTLED_SAMPLE = 30;
export const MIN_WINDOW_SECONDS = 30 * DAY;
export const MAX_EVIDENCE_AGE_SECONDS = 2 * DAY;
const keys = Object.keys(WEIGHTS) as Component[];
function validSecond(n: number): boolean {
  return Number.isSafeInteger(n) && n > 0;
}
export function evaluateWalletEvidence(e: Evidence): Qualification {
  const reasons: string[] = [];
  if (!/^0x[0-9a-f]{40}$/i.test(e.wallet) || e.identityVerified !== true) reasons.push("IDENTITY_UNVERIFIED");
  if (e.windowComplete !== true) reasons.push("WINDOW_INCOMPLETE");
  if (e.settlementReconciled !== true) reasons.push("SETTLEMENT_UNVERIFIED");
  if (e.accountingReconciled !== true) reasons.push("ACCOUNTING_UNRECONCILED");
  if (e.independentPriceEvidence !== true) reasons.push("PRICE_EVIDENCE_UNVERIFIED");
  if (!Number.isSafeInteger(e.settledSampleCount) || e.settledSampleCount < MIN_SETTLED_SAMPLE) reasons.push("SETTLED_SAMPLE_TOO_SMALL");
  if (![e.asOfSeconds, e.coverageStartSeconds, e.coverageEndSeconds].every(validSecond) ||
      e.coverageEndSeconds < e.coverageStartSeconds || e.coverageEndSeconds > e.asOfSeconds) {
    reasons.push("INVALID_COVERAGE_WINDOW");
  } else {
    if (e.coverageEndSeconds - e.coverageStartSeconds < MIN_WINDOW_SECONDS) reasons.push("WINDOW_TOO_SHORT");
    if (e.asOfSeconds - e.coverageEndSeconds > MAX_EVIDENCE_AGE_SECONDS) reasons.push("EVIDENCE_STALE");
  }
  const components = {} as Record<Component, number | null>;
  for (const key of keys) {
    const value = e.components?.[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
      components[key] = null;
      reasons.push("COMPONENT_MISSING_OR_INVALID:" + key);
    } else components[key] = value;
  }
  if (reasons.length) return { version: QUALIFICATION_VERSION, status: "INSUFFICIENT_EVIDENCE", score: null, reasons, components };
  const score = keys.reduce((sum, key) => sum + components[key]! * WEIGHTS[key] / 100, 0);
  return { version: QUALIFICATION_VERSION, status: "RESEARCH_SCORED", score: Math.round(score * 100) / 100, reasons, components };
}
