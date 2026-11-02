import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/AppShell";
import { NotFoundScreen, RecoveryScreen } from "@/components/RecoveryScreen";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { allAthletesQuery, fmtDate, fmtDateTime, PHASES, PLAN_STATUS, sessionSummary, SESSION_STATUS, SESSION_TYPES } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/athletes_/$athleteId_/report")({
  head: () => ({
    meta: [
      { title: "Player report | Football Rehab & Performance" },
      { name: "description", content: "Per-player report with sessions, approved rehab plans and progress for the medical team." },
      { property: "og:title", content: "Player report | Football Rehab & Performance" },
      { property: "og:description", content: "Sessions, approved rehab plans and progress for one player." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
  errorComponent: ({ error, reset }) => <RecoveryScreen error={error} reset={reset} title="The player report didn't load" />,
  notFoundComponent: () => <NotFoundScreen title="Athlete not found" />,
});

function Page() {
  const { athleteId } = Route.useParams();
  const { data: me } = useMe();
  const isStaff = !!me?.isStaff;
  const { data: athletes = [], isLoading } = useQuery(allAthletesQuery);
  const athlete = athletes.find((a) => a.id === athleteId);

  const data = useQuery({
    queryKey: ["athlete-report", athleteId],
    enabled: isStaff,
    queryFn: async () => {
      const [s, p, e] = await Promise.all([
        supabase.from("sessions").select("*").eq("athlete_id", athleteId).order("starts_at", { ascending: false }),
        supabase.from("rehab_plans").select("*").eq("athlete_id", athleteId).not("approved_at", "is", null).order("approved_at", { ascending: false }),
        supabase.from("rehab_exercises").select("plan_id, name, sets, reps, duration_minutes, sort_order").order("sort_order"),
      ]);
      const err = s.error || p.error || e.error;
      if (err) throw new Error(err.message);
      return { sessions: s.data ?? [], plans: p.data ?? [], exercises: e.data ?? [] };
    },
  });

  if (me && !isStaff) {
    return <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground"><Lock className="h-4 w-4" /> Only staff can view player reports.</div>;
  }
  if (isLoading || data.isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!athlete) return <NotFoundScreen title="Athlete not found" />;

  const sessions = data.data?.sessions ?? [];
  const plans = data.data?.plans ?? [];
  const exercises = data.data?.exercises ?? [];
  const sum = sessionSummary(sessions);
  const rehabDone = sessions.filter((x) => x.status === "completed" && x.session_type !== "team_training").length;

  return (
    <div className="space-y-4">
      <Link to="/athletes/$athleteId" params={{ athleteId }} className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Back to profile</Link>
      <header className="flex items-center gap-3">
        <Avatar name={athlete.full_name} photoUrl={athlete.photo_url} className="h-16 w-16 text-sm" />
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-foreground">{athlete.full_name}</h1>
          <p className="text-sm text-muted-foreground">Player report{athlete.jersey_number != null ? ` · #${athlete.jersey_number}` : ""}{athlete.position ? ` · ${athlete.position}` : ""}</p>
        </div>
      </header>

      <Block title="Progress">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Sessions completed" value={`${sum.completed}/${sum.total}`} />
          <Stat label="Attendance" value={sum.attendance == null ? "—" : `${sum.attendance}%`} />
          <Stat label="Rehab sessions done" value={String(rehabDone)} />
          <Stat label="Minutes" value={String(sum.minutes)} />
          <Stat label="Avg RPE" value={sum.avgRpe == null ? "—" : String(sum.avgRpe)} />
          <Stat label="Total load" value={String(sum.load)} />
          <Stat label="Missed" value={String(sum.missed)} />
          <Stat label="Approved plans" value={String(plans.length)} />
        </div>
      </Block>

      <Block title="Approved rehab plans">
        {plans.length === 0 ? <p className="text-sm text-muted-foreground">No approved plans.</p> : (
          <ul className="space-y-2">
            {plans.map((p) => {
              const ex = exercises.filter((x) => x.plan_id === p.id);
              return (
                <li key={p.id} className="rounded-lg border border-border p-3">
                  <p className="text-sm font-semibold text-foreground">{p.plan_name || PHASES[p.phase as keyof typeof PHASES] || p.phase}</p>
                  <p className="text-xs text-muted-foreground">
                    {PHASES[p.phase as keyof typeof PHASES] ?? p.phase} · {PLAN_STATUS[p.status as keyof typeof PLAN_STATUS] ?? p.status} · approved {fmtDate(p.approved_at!)}
                    {p.next_review && ` · review ${fmtDate(p.next_review)}`}
                  </p>
                  {ex.length > 0 && (
                    <ul className="mt-2 space-y-0.5 text-xs text-foreground">
                      {ex.map((x, i) => <li key={i}>• {x.name}{x.sets ? ` · ${x.sets} ${x.sets === 1 ? "set" : "sets"}` : ""}{x.reps ? ` × ${x.reps}` : ""}{x.duration_minutes ? ` · ${x.duration_minutes} min` : ""}</li>)}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Block>

      <Block title="Sessions">
        {sessions.length === 0 ? <p className="text-sm text-muted-foreground">No sessions recorded.</p> : (
          <ul className="divide-y divide-border">
            {sessions.map((x) => (
              <li key={x.id} className="py-2 text-sm">
                <p className="font-medium text-foreground">{SESSION_TYPES[x.session_type as keyof typeof SESSION_TYPES] ?? x.session_type} · {SESSION_STATUS[x.status as keyof typeof SESSION_STATUS] ?? x.status}</p>
                <p className="text-xs text-muted-foreground">
                  {fmtDateTime(x.starts_at)}{x.duration_minutes ? ` · ${x.duration_minutes} min` : ""}{x.rpe != null ? ` · RPE ${x.rpe}` : ""}{x.session_load ? ` · load ${x.session_load}` : ""}
                </p>
                {x.comment && <p className="text-xs text-foreground">{x.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </Block>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-xl border border-border bg-card p-4"><h2 className="mb-3 text-base font-bold text-foreground">{title}</h2>{children}</section>;
}
function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-border p-2"><p className="text-[11px] text-muted-foreground">{label}</p><p className="text-lg font-bold text-foreground">{value}</p></div>;
}
