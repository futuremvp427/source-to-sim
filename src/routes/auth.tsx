import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Operator sign in — Mirror" },
      {
        name: "description",
        content:
          "Sign in to run privileged Mirror Trader control-plane actions such as paper research, manual ingestion and reconciliation.",
      },
      { property: "og:title", content: "Operator sign in — Mirror" },
      {
        property: "og:description",
        content: "Administrator sign in for the Mirror Trader shadow follower control plane.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error || !result.data.session) {
        setMessage("Sign-in failed. Check your credentials or contact your administrator.");
        return;
      }
      await navigate({ to: "/", replace: true });
    } catch {
      setMessage("Sign-in service unavailable. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-xl font-semibold tracking-tight">Operator sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Administrator access is required. Contact your deployment administrator for an account.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <label className="block text-xs">
          <span className="font-medium text-muted-foreground">Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm"
          />
        </label>
        <label className="block text-xs">
          <span className="font-medium text-muted-foreground">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-60"
        >
          {busy ? "Working…" : "Sign in"}
        </button>
      </form>
      {message ? <p role="alert" className="mt-4 text-xs text-[var(--loss)]">{message}</p> : null}
    </main>
  );
}
