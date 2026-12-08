import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireAdmin } from "../admin-auth";
import type { PoligarchLiveIntent } from "./poligarch-intents.server";
import type { PilotSafetyState } from "./poligarch-safety-core";

/** Read-only Poligarch V2 live-pilot safety state: kill switch, stage, caps. */
export const getPoligarchPilotSafety = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async (): Promise<PilotSafetyState> => {
    const { loadPoligarchPilotSafety } = await import("./poligarch-safety.server");
    return loadPoligarchPilotSafety();
  });

/**
 * Read-only: most recent Poligarch V2 live-pilot order-intent rows (preview
 * results, skips, and any future order-status rows), newest first. Admin
 * only. Never returns another pilot's or wallet's rows — see
 * `poligarch-intents.server.ts`.
 */
export const getLatestPoligarchIntents = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async (): Promise<PoligarchLiveIntent[]> => {
    const { loadRecentPoligarchIntents } = await import("./poligarch-intents.server");
    return loadRecentPoligarchIntents(20);
  });

export const setPoligarchKillSwitch = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data) => z.object({ engaged: z.boolean() }).parse(data))
  .handler(async ({ data, context }): Promise<void> => {
    if (!data.engaged) throw new Error("Pilot activation is retired in the paper-only build");
    const { engagePoligarchKillSwitch } = await import("./poligarch-safety.server");
    return engagePoligarchKillSwitch(context.userId);
  });

export const enterPoligarchPreviewStage = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async (): Promise<void> => {
    throw new Error("Pilot activation is retired in the paper-only build");
  });

export const enterPoligarchLivePilotStage = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data) => z.object({ confirmPhrase: z.string() }).parse(data))
  .handler(async (): Promise<void> => {
    throw new Error("Pilot activation is retired in the paper-only build");
  });

export const abortPoligarchToLocked = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async ({ context }): Promise<void> => {
    const { abortToLocked } = await import("./poligarch-safety.server");
    return abortToLocked(context.userId);
  });
