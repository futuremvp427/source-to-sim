import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { discoverWalletSample } from "./discovery-v1";
import { getJson, REFERENCE_WALLET } from "./research.server";

/** Manual bounded preview. No candidate insertion, qualification or paper
 * account activation. The existing shared host reservation applies to each
 * public request through getJson.
 */
export async function previewWalletDiscovery() {
  const { data, error } = await supabaseAdmin.from("candidate_watchlist").select("wallet").limit(1000);
  if (error) throw new Error("Could not read existing candidate addresses");
  // Avoid pretending a capped registry read covers all existing candidates.
  if (!data || data.length >= 1000) throw new Error("Candidate registry coverage unavailable");
  const knownWallets = [REFERENCE_WALLET, ...data.flatMap(row => typeof row.wallet === "string" ? [row.wallet] : [])];
  const signal = AbortSignal.timeout(45_000);
  return discoverWalletSample({
    observedAtSeconds: Math.floor(Date.now() / 1000),
    knownWallets,
    fetchJson: url => getJson(url, { attempts: 1, signal }),
  });
}
