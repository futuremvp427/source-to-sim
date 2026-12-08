import { createServerFn } from "@tanstack/react-start";

import type { SportsShadowDashboardData } from "./sports-shadow/dashboard.server";

/** Retired server function; retained for compatibility, never reads the database. */
export const getSportsShadowDashboard = createServerFn({ method: "GET" }).handler(async (): Promise<SportsShadowDashboardData> => {
  throw new Error("Sports research dashboard retired");
});
