import { createFileRoute, Link } from "@tanstack/react-router";

/** Legacy URL is retained only to explain retirement; it never fetches sports data. */
export const Route = createFileRoute("/sports-shadow")({
  head: () => ({ meta: [{ title: "Retired research lane — Mirror Trader" }] }),
  component: RetiredSportsResearch,
});

function RetiredSportsResearch() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 p-6">
      <h1 className="text-xl font-semibold">Sports research retired</h1>
      <p className="text-sm text-muted-foreground">
        Mirror Trader now focuses on wallet monitoring and paper simulation. Historical
        research records have not been deleted.
      </p>
      <Link to="/" className="w-fit text-sm font-medium text-primary underline">
        Return to wallet research
      </Link>
    </main>
  );
}
