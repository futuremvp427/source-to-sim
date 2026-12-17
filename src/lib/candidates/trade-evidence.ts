import { createV2TradesReader, decodeV2TradePage, tradePageHasMore, type TradeRow } from "../polymarket-data-v2";

/**
 * Public trade sample collection only. A terminal cursor proves only that the
 * requested provider scan ended. It does not prove complete wallet history,
 * economic ownership, settlement, or reconciled accounting.
 */
export type TradeEvidenceSample = {
  wallet: string;
  rows: TradeRow[];
  pagesFetched: number;
  scanStatus: "PROVIDER_TERMINAL" | "PAGE_LIMIT_REACHED";
  qualificationEvidenceVerified: false;
};

export async function collectTradeEvidenceSample(input: {
  wallet: string;
  pageSize: number;
  maxPages: number;
  fetchJson: (url: string) => Promise<unknown>;
}): Promise<TradeEvidenceSample> {
  if (!/^0x[0-9a-f]{40}$/i.test(input.wallet)) throw new Error("Invalid wallet address");
  if (!Number.isSafeInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 250 ||
      !Number.isSafeInteger(input.maxPages) || input.maxPages < 1 || input.maxPages > 8) {
    throw new Error("Invalid bounded sample budget");
  }
  const wallet = input.wallet.toLowerCase();
  // Reuse the same validated cursor machinery as the follower. Preserve the
  // candidate research endpoint's existing start filter across every page.
  const read = createV2TradesReader(wallet, input.pageSize, async (rawUrl) => {
    const url = new URL(rawUrl);
    url.searchParams.set("start", "1");
    return decodeV2TradePage(await input.fetchJson(url.toString()));
  });
  const rows: TradeRow[] = [];
  for (let page = 0; page < input.maxPages; page++) {
    const result = await read(page * input.pageSize);
    rows.push(...result);
    if (!tradePageHasMore(result, input.pageSize)) {
      return { wallet, rows, pagesFetched: page + 1, scanStatus: "PROVIDER_TERMINAL", qualificationEvidenceVerified: false };
    }
  }
  return { wallet, rows, pagesFetched: input.maxPages, scanStatus: "PAGE_LIMIT_REACHED", qualificationEvidenceVerified: false };
}
