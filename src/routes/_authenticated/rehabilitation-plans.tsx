import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Lock, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/AppShell";
import { RecoveryScreen } from "@/components/RecoveryScreen";
import { useMe } from "@/hooks/useAuth";
import { athletesQuery, fmtDate, PHASES, PLAN_STATUS, plansQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/rehabilitation-plans")({
  head: () => ({
    meta: [
      { title: "Rehabilitation Plans | Football Rehab & Performance" },
      { name: "description", content: "Every player with their current rehabilitation plan, ready to assign or edit." },
      { property: "og:title", content: "Rehabilitation Plans | Football Rehab & Performance" },
      { property: "og:description", content: "Every player with their current rehabilitation plan, ready to assign or edit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
  errorComponent: ({ error, reset }) => <RecoveryScreen error={error} reset={reset} title="The rehabilitation plans didn't load" />,
});

function Page() {
  const { data: me } = useMe();
  const isStaff = !!me?.isStaff;
  const canEdit = !!me?.roles.some((r) => r === "physio" || r === "sc_coach");
  const { data: athletes = [], isLoading } = useQuery(athletesQuery);
  const { data: plans = [] } = useQuery({ ...plansQuery, enabled: isStaff });
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return athletes
      .filter((a) => !term || a.full_name.toLowerCase().includes(term))
      .map((a) => {
        const mine = plans.filter((p) => p.athlete_id === a.id).sort((x, y) => y.created_at.localeCompare(x.created_at));
        const current = mine.find((p) => p.status !== "completed") ?? null;
        return { a, current, total: mine.length };
      });
  }, [athletes, plans, q]);

  if (me && !isStaff) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        <Lock className="h-4 w-4" /> Only staff can view rehabilitation plans.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-foreground">Rehabilitation Plans</h1>
        <p className="text-sm text-muted-foreground">
          {canEdit ? "Open a player to assign or edit their plan." : "Read-only — only physios and S&C coaches can assign plans."}
        </p>
      </div>
      <label className="flex h-11 items-center gap-2 rounded-lg border border-input bg-card px-3">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search player" className="w-full bg-transparent text-sm text-foreground outline-none" />
      </label>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {rows.map(({ a, current, total }) => (
            <li key={a.id}>
              <Link to="/athletes/$athleteId/plans" params={{ athleteId: a.id }} className="flex min-h-14 items-center gap-3 px-3 py-2 hover:bg-muted">
                <Avatar name={a.full_name} photoUrl={a.photo_url} className="h-11 w-11 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {a.jersey_number != null && <span className="mr-1 text-muted-foreground">#{a.jersey_number}</span>}
                    {a.full_name}
                  </p>
                  {current ? (
                    <p className="truncate text-xs text-muted-foreground">
                      {current.plan_name || PHASES[current.phase as keyof typeof PHASES] || current.phase} · {PLAN_STATUS[current.status as keyof typeof PLAN_STATUS] ?? current.status}
                      {current.next_review && ` · review ${fmtDate(current.next_review)}`}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">No active plan{total ? ` · ${total} completed` : ""}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs font-semibold text-primary">{canEdit ? (current ? "Edit" : "Assign") : "View"}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
          {!rows.length && <li className="p-4 text-sm text-muted-foreground">No players found.</li>}
        </ul>
      )}
    </div>
  );
}
