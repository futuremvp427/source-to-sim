import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

import { ActivityView } from "@/components/mirror/activity-view";
import { OverviewView } from "@/components/mirror/overview-view";
import { ResearchView } from "@/components/mirror/research-view";
import { Shell, type TabKey } from "@/components/mirror/shell";
import { StrategiesView } from "@/components/mirror/strategies-view";
import { SystemView } from "@/components/mirror/system-view";
import { useShadowDashboard } from "@/lib/ui/use-dashboard-queries";
import { isWorkerHealthy } from "@/lib/worker-health";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mirror — Wallet Research & Paper Simulation" },
      {
        name: "description",
        content:
          "Autonomous read-only Polymarket wallet follower with a persistent paper-copy simulation: source trades, proportional paper fills, positions, P&L, worker health.",
      },
      { property: "og:title", content: "Mirror — Wallet Research & Paper Simulation" },
      {
        property: "og:description",
        content:
          "Public wallet research and isolated paper-account observations. No live orders or trading credentials.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const [operator, setOperator] = useState<{ id: string; email: string } | null>(null);
  const [ready, setReady] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;
    let previousUserId: string | null = null;
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = session?.user;
      const nextUserId = user?.id ?? null;
      // Clear all private cached queries and mutations before rendering a
      // different identity. Email changes and token refreshes are not switches.
      if (nextUserId !== previousUserId || nextUserId === null) {
        queryClient.clear();
        previousUserId = nextUserId;
      }
      setOperator(user ? { id: user.id, email: user.email ?? "Operator" } : null);
      setReady(true);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [queryClient]);

  if (!ready || !operator) return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-16">
      <h1 className="text-xl font-semibold">Mirror — private operator dashboard</h1>
      <p className="text-sm text-muted-foreground">{ready ? "Administrator sign-in is required to view research and paper account data." : "Checking operator session…"}</p>
      {ready ? <Link to="/auth" className="inline-block rounded border border-border px-3 py-2 text-sm">Operator sign in</Link> : null}
    </main>
  );

  return <OperatorDashboard key={operator.id} operatorEmail={operator.email} />;
}

function OperatorDashboard({ operatorEmail }: { operatorEmail: string }) {
  const [tab, setTab] = useState<TabKey>("overview");
  const queryClient = useQueryClient();
  const { data, isError, isPending, refetch } = useShadowDashboard();

  if (isError) return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-16">
      <h1 className="text-xl font-semibold">Dashboard unavailable</h1>
      <p className="text-sm text-muted-foreground">Administrator access or the data service could not be verified.</p>
      <button type="button" onClick={() => void refetch()} className="rounded border border-border px-3 py-2 text-sm">Retry</button>
      <button type="button" onClick={async () => { await supabase.auth.signOut(); queryClient.clear(); }} className="rounded border border-border px-3 py-2 text-sm">Sign out</button>
    </main>
  );

  if (isPending || !data) return (
    <main className="mx-auto max-w-md px-4 py-16">
      <p className="text-sm text-muted-foreground">Verifying administrator access and loading dashboard…</p>
    </main>
  );

  const worker = data.worker;
  const health = worker
    ? {
        label: isWorkerHealthy(worker)
          ? `Worker ${worker.state}`
          : `Worker ${worker.state} · attention`,
        tone: (isWorkerHealthy(worker) ? "ok" : "bad") as "ok" | "bad",
      }
    : null;

  const openWeather = () => {
    setTab("strategies");
  };

  return (
    <Shell
      tab={tab}
      onTabChange={(next) => {
        setTab(next);
      }}
      health={health}
      operatorEmail={operatorEmail}
      onSignOut={async () => {
        await queryClient.cancelQueries();
        await supabase.auth.signOut();
        queryClient.clear();
      }}
    >
      {tab === "overview" ? (
        <OverviewView onOpenWeather={openWeather} onOpenActivity={() => setTab("activity")} />
      ) : null}
      {tab === "strategies" ? <StrategiesView initialWeatherOpen={true} /> : null}
      {tab === "activity" ? <ActivityView /> : null}
      {tab === "research" ? <ResearchView /> : null}
      {tab === "system" ? <SystemView /> : null}
      <footer className="mt-6 border-t border-border/70 pt-4 text-[11px] text-muted-foreground">
        PAPER SIMULATION ONLY. Every number labelled paper/simulated is derived from public data and
        involves no real funds. Sources: data-api.polymarket.com (trades), clob.polymarket.com (order
        book marks).
      </footer>
    </Shell>
  );
}
