/** Research screen: candidate followers and watchlist, kept out of master totals. */
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { previewWalletDiscoveryFn } from "@/lib/candidates.functions";
import { CandidateSection } from "./candidate-panels";
import { Chip, TerminalCard } from "./terminal";

export function ResearchView() {
  return (
    <div className="space-y-3">
      <TerminalCard title="Research cohort" action={<Chip tone="warn">Not funded</Chip>}>
        <p className="text-xs text-muted-foreground">
          Candidate followers and watchlist wallets are observation only. They hold no Master
          Portfolio allocation and never contribute to portfolio totals until intentionally promoted.
          Historical &ldquo;events seen&rdquo; counts describe the public wallet before observation
          started; paper decisions only exist after a candidate&rsquo;s shadow start.
        </p>
      </TerminalCard>
      <TerminalCard title="Qualification v1" action={<Chip tone="warn">Not yet verified</Chip>}>
        <p className="text-xs text-muted-foreground">
          The category-neutral rubric requires complete, reconciled evidence. The existing watchlist
          still shows legacy diagnostic scores; no wallet has been qualified by this new model here.
        </p>
      </TerminalCard>
      <DiscoveryPreview />
      <CandidateSection />
    </div>
  );
}
function DiscoveryPreview() {
  const preview = useServerFn(previewWalletDiscoveryFn);
  const scan = useMutation({ mutationFn: () => preview() });
  return (
    <TerminalCard title="Discover wallets" subtitle="Overall public boards · bounded sample · research only"
      action={<button type="button" disabled={scan.isPending} onClick={() => scan.mutate()}
        className="rounded border border-border px-3 py-1.5 text-xs disabled:opacity-50">
        {scan.isPending ? "Scanning…" : "Preview discovery"}
      </button>}>
      <p className="text-xs text-muted-foreground">Up to 25 entries from each of three periods. No wallet is added, qualified or activated by this scan.</p>
      {scan.isError ? <p role="alert" className="mt-2 text-xs text-[var(--loss)]">Discovery unavailable. No new result has been verified.</p> : null}
      {!scan.isError && scan.data ? (
        <div className="mt-3 space-y-2 text-xs">
          <p>{scan.data.wallets.length} new addresses in the sampled boards.</p>
          {scan.data.boards.map(board => <p key={board.window} className="text-muted-foreground">
            {board.window}: {board.rowsReceived} received, {board.rowsRejected} rejected · {board.hasMore ? "more provider rows available" : "provider page terminal"}
          </p>)}
          <ul className="space-y-2">
            {scan.data.wallets.map(wallet => <li key={wallet.wallet} className="rounded border border-border p-2">
              <p className="break-all font-mono">{wallet.wallet}</p>
              <p className="text-muted-foreground">Discovered · unqualified</p>
              <p>{wallet.observations.map(o => o.window + " · provider rank " + o.rank).join(" | ")}</p>
            </li>)}
          </ul>
        </div>
      ) : null}
    </TerminalCard>
  );
}
