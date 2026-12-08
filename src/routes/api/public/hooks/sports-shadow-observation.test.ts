import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => options,
}));

import { Route } from "./sports-shadow-observation";

const source = readFileSync(new URL("./sports-shadow-observation.ts", import.meta.url), "utf8");
const handlers = (Route as unknown as { server: { handlers: Record<string, () => Response> } }).server.handlers;

describe("sports-shadow-observation retirement contract", () => {
  it("exposes only a POST retirement response", () => {
    expect(Object.keys(handlers)).toEqual(["POST"]);
    expect(handlers["POST"]!().status).toBe(410);
  });

  it("returns a deterministic retirement message", async () => {
    expect(await handlers["POST"]!().json()).toEqual({ error: "Sports research lane retired" });
  });

  it("has no worker, database, external transport or credential dependency", () => {
    expect(source.match(/^import .*$/gm)).toEqual(['import { createFileRoute } from "@tanstack/react-router";']);
    expect(source).not.toMatch(/import\s*\(|\bfetch\s*\(|supabase|process\.env|runSportsShadow|checkSportsShadowSecret|parseSportsShadowConfig/i);
    expect(source).not.toMatch(/createOrder|submitOrder|cancelOrder|private[_-]?key|setInterval|setTimeout/i);
  });

  it("has no conditional reactivation path", () => {
    expect(source).toMatch(/POST:\s*\(\)\s*=>\s*Response\.json\(\{ error: "Sports research lane retired" \}, \{ status: 410 \}\)/);
    expect(source).not.toMatch(/\b(?:if|switch|await)\s*\(?/);
  });
});
