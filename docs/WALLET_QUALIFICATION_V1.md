# Category-neutral qualification v1

Experimental research rubric; separate from the legacy weather-reference ranking. It has no execution or promotion path and is not a validated predictor of returns.

Weights: profit quality 30%, copyability 25%, risk control 20%, consistency 15%, capacity 10%. Components are bounded 0–100. Score = sum(component × weight / 100), rounded to two decimals. Missing components cause abstention, not renormalization. The original reference-wallet similarity remains a diagnostic only for this new rubric.

Provisional evidence gates: verified wallet identity, complete declared coverage window, independently reconciled settlement and accounting, independently supported price observations, at least 30 settled observations, at least 30 days of coverage, and evidence no older than two days as of the explicit evaluation timestamp. These thresholds are design defaults, not statistically validated cutoffs. A research score does not mean profitable or suitable for following.

Integration remains blocked: independently construct provenance-bearing evidence from public feeds, establish settlement/cash-flow reconciliation, deduplicate at market level and address correlated exposures, establish price timestamp/depth/fee coverage, validate component transformations and forward-paper results, and version stored results before replacing the existing UI ranking. Never derive true evidence flags from the legacy candidate score or the mere presence of fields. A bounded position or trade sample is not automatically complete. No historical scores are overwritten.

Tests cover weighted arithmetic, all evidence flags, null and invalid components, genuine zero values, wallet identity, sample count and time-window constraints. No production deployment or live trading.
