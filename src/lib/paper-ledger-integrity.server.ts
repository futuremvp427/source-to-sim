import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getExperiment } from "./shadow.server";
import { checkPaperLedger } from "./paper-ledger-integrity";

const PAGE_SIZE = 500;
const MAX_PAGES = 20;
type Page<T> = { data: T[] | null; error: { message: string } | null; count: number | null };

/** Manual bounded audit only. Exact counts and ordered IDs guard against
 * silently truncated responses. Separate HTTP reads are not a DB snapshot. */
async function readLedger<T extends { id: string }>(read: (from: number, to: number) => PromiseLike<Page<T>>) {
  const rows: T[] = [];
  const ids = new Set<string>();
  let expected: number | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await read(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
    if (result.error) throw new Error(result.error.message);
    if (result.count === null || !result.data || (expected !== null && result.count !== expected)) return null;
    expected = result.count;
    for (const row of result.data) {
      if (!row.id || ids.has(row.id)) return null;
      ids.add(row.id);
      rows.push(row);
    }
    if (rows.length === expected) return rows;
    if (rows.length > expected || result.data.length < PAGE_SIZE) return null;
  }
  return null;
}

export async function auditReferencePaperLedger() {
  const reference = await getExperiment();
  const signal = AbortSignal.timeout(30_000);
  const readAccount = async () => {
    const { data, error } = await supabaseAdmin.from("paper_experiments")
      .select("id,starting_cash,cash,realized_pnl,updated_at")
      .eq("id", reference.id).abortSignal(signal).single();
    if (error || !data) throw new Error("Reference account read failed");
    return data;
  };
  const before = await readAccount();
  const [trades, settlements] = await Promise.all([
    readLedger((from, to) => supabaseAdmin.from("paper_trades")
      .select("id,event_key,action,notional,realized_pnl", { count: "exact" })
      .eq("experiment_id", reference.id).order("id", { ascending: true }).range(from, to).abortSignal(signal)),
    readLedger((from, to) => supabaseAdmin.from("paper_settlements")
      .select("id,asset,verified,payout,realized_pnl", { count: "exact" })
      .eq("experiment_id", reference.id).order("id", { ascending: true }).range(from, to).abortSignal(signal)),
  ]);
  const after = await readAccount();
  const unchanged = before.updated_at === after.updated_at &&
    before.cash === after.cash && before.starting_cash === after.starting_cash &&
    before.realized_pnl === after.realized_pnl;
  const result = checkPaperLedger({
    startingCash: Number(before.starting_cash),
    cash: Number(before.cash),
    realizedPnl: Number(before.realized_pnl),
    trades: (trades ?? []).map(t => ({
      eventKey: t.event_key, action: t.action, notional: Number(t.notional), realizedPnl: Number(t.realized_pnl),
    })),
    settlements: (settlements ?? []).map(s => ({
      asset: s.asset, verified: s.verified, payout: Number(s.payout), realizedPnl: Number(s.realized_pnl),
    })),
    complete: trades !== null && settlements !== null && unchanged && !signal.aborted,
  });
  return { ...result, accountName: reference.name, tradeCount: trades?.length ?? null,
    settlementCount: settlements?.length ?? null, accountUnchanged: unchanged,
    checkedAt: new Date().toISOString() };
}
