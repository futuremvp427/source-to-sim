import { describe, expect, it, vi } from "vitest";
import { discoverWalletSample } from "./discovery-v1";

const a = "0x" + "a".repeat(40);
const b = "0x" + "b".repeat(40);
const observedAtSeconds = 1796700000;
const row = (wallet: string, pnl: number, rank = 1) => ({ user_id: wallet, rank, pnl, volume: 100, user_name: "same name" });
const page = (data: unknown[], more = false) => ({ data, pagination: { has_more: more, next_cursor: more ? "next" : null } });

describe("bounded wallet discovery", () => {
  it("deduplicates by address across boards and keeps PnL bases separate", async () => {
    const fetchJson = vi.fn<(url: string) => Promise<unknown>>()
      .mockResolvedValueOnce(page([row(a, 10), row(b, 20)], true))
      .mockResolvedValueOnce(page([row("0x" + "A".repeat(40), 30)]))
      .mockResolvedValueOnce(page([row(a, 40)]));
    const result = await discoverWalletSample({ observedAtSeconds, knownWallets: [], fetchJson });
    expect(result.wallets).toHaveLength(2);
    expect(result.wallets[0]?.observations.map(x => x.pnlBasis)).toEqual(["MARKED_EQUITY_CHANGE", "MARKED_EQUITY_CHANGE", "PROVIDER_REALIZED_LIFETIME"]);
    expect(result.wallets[0]?.observations.map(x => x.providerPnlUsdc)).toEqual([10, 30, 40]);
    expect(result.wallets.every(x => x.status === "DISCOVERED_UNQUALIFIED")).toBe(true);
    expect(result.boards[0]?.hasMore).toBe(true);
    expect(fetchJson).toHaveBeenCalledTimes(3);
    expect(fetchJson.mock.calls.map(([url]) => new URL(url).searchParams.get("time_period"))).toEqual(["week","month","all"]);
    expect(fetchJson.mock.calls.every(([url]) => new URL(url).searchParams.get("category") === "overall")).toBe(true);
  });
  it("does not rediscover known addresses regardless of casing", async () => {
    const result = await discoverWalletSample({ observedAtSeconds, knownWallets: ["0x" + "A".repeat(40)], fetchJson: async () => page([row(a,1),row(b,1)]) });
    expect(result.wallets.map(x=>x.wallet)).toEqual([b]);
  });
  it("rejects malformed rows and duplicates within a board without inventing values", async () => {
    const result = await discoverWalletSample({ observedAtSeconds, knownWallets: [], fetchJson: async () => page([row(a,0),row(a,1),row("invalid",4),row(b,NaN),row(b,3,0)]) });
    expect(result.wallets).toHaveLength(1);
    expect(result.boards.every(x => x.rowsRejected === 4)).toBe(true);
    expect(result.wallets[0]?.observations[0]?.providerPnlUsdc).toBe(0);
  });
  it("fails on a malformed envelope", async () => {
    await expect(discoverWalletSample({ observedAtSeconds, knownWallets: [], fetchJson: async () => [] })).rejects.toThrow();
  });
});
