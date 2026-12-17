import { createFileRoute } from "@tanstack/react-router";

/** Retired research lane. No network calls, worker invocations, or writes. */
export const Route = createFileRoute("/api/public/hooks/sports-shadow-observation")({
  server: {
    handlers: {
      POST: () => Response.json({ error: "Sports research lane retired" }, { status: 410 }),
    },
  },
});
