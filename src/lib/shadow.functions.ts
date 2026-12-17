import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireAdmin } from "./admin-auth";
import type { DashboardData } from "./shadow.server";

/** Read model for the dashboard. Read-only. */
export const getShadowDashboard = createServerFn({ method: "GET" }).middleware([requireAdmin]).handler(
  async (): Promise<DashboardData> => {
    const { loadDashboard } = await import("./shadow.server");
    const dashboard = await loadDashboard();
    return {
      ...dashboard,
      // Phase 1 no longer uses source_events.processed_at as current processing
      // state. Suppress the old wallet-global "pending" UI signal rather than
      // presenting it as if it were experiment-specific.
      events: dashboard.events.map((event) => ({ ...event, processed: true })),
    };
  },
);

/** Manually trigger one ingest cycle (the scheduled worker does this automatically). */
export const triggerIngest = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
  const { runIngestCycle } = await import("./shadow.server");
  try {
    const result = await runIngestCycle("manual-ui");
    return { ok: true as const, result };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : "ingest failed" };
  }
});

const settingsSchema = z.object({
  buyAmount: z.number().min(0.5).max(1000).optional(),
  pollIntervalSeconds: z.number().int().min(15).max(3600).optional(),
  enabled: z.boolean().optional(),
  weatherOnly: z.boolean().optional(),
});

/** Update follower settings. Simulation-only knobs; nothing here can place an order. */
export const updateShadowSettings = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => settingsSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getExperiment } = await import("./shadow.server");
    const reference = await getExperiment();
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (data.buyAmount !== undefined) patch["buy_amount"] = data.buyAmount;
    if (data.pollIntervalSeconds !== undefined)
      patch["poll_interval_seconds"] = data.pollIntervalSeconds;
    if (data.enabled !== undefined) patch["enabled"] = data.enabled;
    if (data.weatherOnly !== undefined) patch["weather_only"] = data.weatherOnly;
    const { error } = await supabaseAdmin
      .from("paper_experiments")
      .update(patch as never)
      .eq("id", reference.id);
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  });

/** Force a full replay-based reconciliation of source position state. */
export const runReconciliation = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
  const { reconcile } = await import("./shadow.server");
  try {
    const result = await reconcile();
    if (!result.replayComplete) {
      return { ok: false as const, error: result.skipped ? "Reconciliation already running" : "Incomplete source replay; no repair performed" };
    }
    return { ok: true as const, mismatches: result.mismatches, reconciled: result.ok };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : "reconcile failed" };
  }
});

export const acknowledgeAlerts = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("alerts").update({ acknowledged: true }).eq("acknowledged", false);
  return { ok: true as const };
});

/** Manual read-only cash-flow consistency audit of the reference paper account. */
export const auditPaperLedger = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => {
    try {
      const { auditReferencePaperLedger } = await import("./paper-ledger-integrity.server");
      return { ok: true as const, result: await auditReferencePaperLedger() };
    } catch {
      return { ok: false as const, error: "Ledger audit unavailable; retry when the database is reachable." };
    }
  });
