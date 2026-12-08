import { describe, expect, it, vi } from "vitest";
import { collectTradeEvidenceSample } from "./trade-evidence";

const wallet = "0x" + "a".repeat(40);
const sample = (next: string | null, count = 1) => ({
  data: Array.from({ length: count }, (_, i) => ({ timestamp: 1000 - i })),
  pagination: { has_more: next !== null, next_cursor: next },
});

describe("bounded wallet trade evidence", () => {
  it("continues after a short nonterminal page and preserves all rows", async () => {
    const fetchJson = vi.fn<(url: string) => Promise<unknown>>()
      .mockResolvedValueOnce(sample("next+/="))
      .mockResolvedValueOnce(sample(null));
    const r = await collectTradeEvidenceSample({wallet, pageSize:250,maxPages:2,fetchJson});
    expect(r.scanStatus).toBe("PROVIDER_TERMINAL");
    expect(r.rows).toHaveLength(2);
    expect(r.pagesFetched).toBe(2);
    expect(r.qualificationEvidenceVerified).toBe(false);
    const urls = fetchJson.mock.calls.map(([u])=>new URL(u));
    expect(urls[1]?.searchParams.get("cursor")).toBe("next+/=");
    expect(urls.every(u=>u.searchParams.get("start")==="1" && u.searchParams.get("user")===wallet && !u.searchParams.has("offset"))).toBe(true);
  });
  it("labels a bounded scan incomplete even with valid data", async () => {
    const fetchJson = vi.fn(async () => sample("next"));
    const r = await collectTradeEvidenceSample({wallet,pageSize:250,maxPages:1,fetchJson});
    expect(r.scanStatus).toBe("PAGE_LIMIT_REACHED");
    expect(r.qualificationEvidenceVerified).toBe(false);
    expect(fetchJson).toHaveBeenCalledTimes(1);
  });
  it("rejects repeated cursors rather than returning a misleading partial result", async () => {
    await expect(collectTradeEvidenceSample({wallet,pageSize:250,maxPages:2,fetchJson:async()=>sample("same")})).rejects.toThrow("cursor did not advance");
  });
  it("rejects malformed responses rather than treating them as zero activity", async () => {
    await expect(collectTradeEvidenceSample({wallet,pageSize:250,maxPages:2,fetchJson:async()=>({ data: [] })})).rejects.toThrow();
  });
  it("rejects invalid identities and unreasonable budgets before fetching", async () => {
    const fetchJson = vi.fn();
    await expect(collectTradeEvidenceSample({wallet:"bad",pageSize:250,maxPages:2,fetchJson})).rejects.toThrow("Invalid wallet");
    await expect(collectTradeEvidenceSample({wallet,pageSize:250,maxPages:9,fetchJson})).rejects.toThrow("Invalid bounded");
    expect(fetchJson).not.toHaveBeenCalled();
  });
});
