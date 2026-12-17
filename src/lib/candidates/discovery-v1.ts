import { decodeV2TradePage, tradePageHasMore } from "../polymarket-data-v2";

export type DiscoveryWindow = "week" | "month" | "all";
export type DiscoveryObservation = {
  wallet: string;
  displayName: string;
  window: DiscoveryWindow;
  rank: number;
  providerPnlUsdc: number;
  providerVolumeShares: number;
  pnlBasis: "MARKED_EQUITY_CHANGE" | "PROVIDER_REALIZED_LIFETIME";
  observedAtSeconds: number;
};
export type DiscoveredWallet = {
  wallet: string;
  observations: DiscoveryObservation[];
  status: "DISCOVERED_UNQUALIFIED";
};
const WINDOWS: readonly DiscoveryWindow[] = ["week", "month", "all"];

/** Read-only overall board sampling, never a qualification or activation path.
 * Each board is mutable: even terminal pagination is not a historical snapshot.
 * The caller provides the existing rate-limited JSON transport.
 */
export async function discoverWalletSample(input: {
  observedAtSeconds: number;
  knownWallets: readonly string[];
  fetchJson: (url: string) => Promise<unknown>;
}): Promise<{
  wallets: DiscoveredWallet[];
  boards: { window: DiscoveryWindow; rowsReceived: number; rowsRejected: number; hasMore: boolean }[];
}> {
  if (!Number.isSafeInteger(input.observedAtSeconds) || input.observedAtSeconds <= 0) throw new Error("Invalid observation timestamp");
  const known = new Set(input.knownWallets.map(w => w.toLowerCase()));
  const found = new Map<string, DiscoveredWallet>();
  const boards: { window: DiscoveryWindow; rowsReceived: number; rowsRejected: number; hasMore: boolean }[] = [];
  for (const window of WINDOWS) {
    const url = new URL("https://data-api.polymarket.com/v2/leaderboard");
    url.searchParams.set("category", "overall");
    url.searchParams.set("time_period", window);
    url.searchParams.set("sort_by", "PNL");
    url.searchParams.set("limit", "25");
    const rows = decodeV2TradePage(await input.fetchJson(url.toString()));
    const seen = new Set<string>();
    let rowsRejected = 0;
    for (const row of rows) {
      const id = row["user_id"], rank = row["rank"], pnl = row["pnl"], volume = row["volume"];
      if (typeof id !== "string" || !/^0x[0-9a-f]{40}$/i.test(id) ||
          typeof rank !== "number" || !Number.isSafeInteger(rank) || rank < 1 ||
          typeof pnl !== "number" || !Number.isFinite(pnl) ||
          typeof volume !== "number" || !Number.isFinite(volume) || volume < 0) {
        rowsRejected++; continue;
      }
      const wallet = id.toLowerCase();
      if (seen.has(wallet)) { rowsRejected++; continue; }
      seen.add(wallet);
      if (known.has(wallet)) continue;
      const observation: DiscoveryObservation = {
        wallet, displayName: typeof row["user_name"] === "string" ? row["user_name"] : "",
        window, rank, providerPnlUsdc: pnl, providerVolumeShares: volume,
        pnlBasis: window === "all" ? "PROVIDER_REALIZED_LIFETIME" : "MARKED_EQUITY_CHANGE",
        observedAtSeconds: input.observedAtSeconds,
      };
      const entry = found.get(wallet) ?? { wallet, observations: [], status: "DISCOVERED_UNQUALIFIED" as const };
      entry.observations.push(observation);
      found.set(wallet, entry);
    }
    boards.push({ window, rowsReceived: rows.length, rowsRejected, hasMore: tradePageHasMore(rows, 25) });
  }
  return { wallets: [...found.values()].sort((a,b)=>a.wallet.localeCompare(b.wallet)), boards };
}
