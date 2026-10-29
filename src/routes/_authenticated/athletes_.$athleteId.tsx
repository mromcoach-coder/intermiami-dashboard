import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/AppShell";
import { NotFoundScreen, RecoveryScreen } from "@/components/RecoveryScreen";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { athletesQuery, fmtDate, PHASES, PLAN_STATUS, SESSION_STATUS, SESSION_TYPES } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/athletes_/$athleteId")({
  head: () => ({
    meta: [
      { title: "Athlete profile | Football Rehab & Performance" },
      { name: "description", content: "Individual athlete profile with roster details." },
      { property: "og:title", content: "Athlete profile | Football Rehab & Performance" },
      { property: "og:description", content: "Individual athlete profile with roster details." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AthletePage,
  errorComponent: ({ error, reset }) => (
    <RecoveryScreen error={error} reset={reset} title="This athlete's profile didn't load" />
  ),
  notFoundComponent: () => (
    <NotFoundScreen
      title="Athlete not found"
      intro="No player matches this link. They may have been removed from the roster."
    />
  ),
});

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
      <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
      <div className="mt-3 text-sm">{children}</div>
    </section>
  );
}
const None = ({ children }: { children: ReactNode }) => <p className="text-muted-foreground">{children}</p>;

function AthletePage() {
  const { athleteId } = Route.useParams();
  const { data: me } = useMe();
  const { data: athletes = [], isLoading } = useQuery(athletesQuery);
  const athlete = athletes.find((a) => a.id === athleteId);
  const isStaff = !!me?.isStaff;

  // Medical data is only requested for staff; database rules also block everyone else.
  const medical = useQuery({
    queryKey: ["athlete-medical", athleteId],
    enabled: isStaff,
    queryFn: async () => {
      const [inj, plans, rev, ses, notes] = await Promise.all([
        supabase.from("injuries").select("*").eq("athlete_id", athleteId).order("registered_on", { ascending: false }),
        supabase.from("rehab_plans").select("*").eq("athlete_id", athleteId),
        supabase.from("reviews").select("*").eq("athlete_id", athleteId).order("scheduled_for"),
        supabase.from("sessions").select("*").eq("athlete_id", athleteId).order("starts_at", { ascending: false }).limit(10),
        supabase.from("clinical_notes").select("*").eq("athlete_id", athleteId).order("created_at", { ascending: false }),
      ]);
      return { injuries: inj.data ?? [], plans: plans.data ?? [], reviews: rev.data ?? [], sessions: ses.data ?? [], notes: notes.data ?? [] };
    },
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!athlete) return <p className="text-sm text-muted-foreground">Athlete not found or not available to your account.</p>;
  const m = medical.data;

  return (
    <div className="space-y-4">
      <Link to="/athletes" className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Athlete Profiles
      </Link>

      <header className="flex items-center gap-4 rounded-2xl bg-sidebar p-5 md:gap-6 md:p-6">
        <Avatar name={athlete.full_name} photoUrl={athlete.photo_url} className="h-24 w-24 text-2xl md:h-32 md:w-32" />
        <div className="min-w-0">
          <p className="font-display text-3xl font-extrabold text-primary md:text-4xl">{athlete.jersey_number != null ? `#${athlete.jersey_number}` : "—"}</p>
          <h1 className="truncate font-display text-xl font-bold text-sidebar-foreground md:text-2xl">{athlete.full_name}</h1>
          <p className="text-sm text-sidebar-foreground/80">{athlete.position ?? "Position not listed"} · {athlete.team}</p>
        </div>
      </header>

      {!isStaff ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground">
          <Lock className="h-4 w-4 shrink-0" /> Medical information is only visible to authorised staff.
        </p>
      ) : medical.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading medical records…</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Block title="Injuries">
            {m?.injuries.length ? (
              <ul className="divide-y divide-border">
                {m.injuries.map((i) => (
                  <li key={i.id} className="py-2">
                    <p className="font-medium text-foreground">{i.category} · {i.status === "active" ? "Active" : "Resolved"}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(i.registered_on)}{i.responsible_staff ? ` · ${i.responsible_staff}` : ""}{i.description ? ` · ${i.description}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No injuries registered.</None>}
          </Block>
          <Block title="Rehabilitation plans">
            {m?.plans.length ? (
              <ul className="divide-y divide-border">
                {m.plans.map((p) => (
                  <li key={p.id} className="py-2">
                    <p className="font-medium text-foreground">{PHASES[p.phase as keyof typeof PHASES]}</p>
                    <p className="text-xs text-muted-foreground">{PLAN_STATUS[p.status as keyof typeof PLAN_STATUS]}{p.next_review ? ` · Next review ${fmtDate(p.next_review)}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No rehabilitation plan registered.</None>}
          </Block>
          <Block title="Reviews">
            {m?.reviews.length ? (
              <ul className="divide-y divide-border">
                {m.reviews.map((r) => (
                  <li key={r.id} className="py-2">
                    <p className="font-medium text-foreground">{r.review_type}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(r.scheduled_for)}{r.responsible_staff ? ` · ${r.responsible_staff}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No reviews scheduled.</None>}
          </Block>
          <Block title="Recent sessions">
            {m?.sessions.length ? (
              <ul className="divide-y divide-border">
                {m.sessions.map((s) => (
                  <li key={s.id} className="py-2">
                    <p className="font-medium text-foreground">{SESSION_TYPES[s.session_type as keyof typeof SESSION_TYPES]}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(s.starts_at)} · {SESSION_STATUS[s.status as keyof typeof SESSION_STATUS]}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No sessions recorded.</None>}
          </Block>
          <Block title="Confidential clinical notes">
            {m?.notes.length ? (
              <ul className="divide-y divide-border">
                {m.notes.map((n) => (
                  <li key={n.id} className="py-2">
                    <p className="text-foreground">{n.note}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(n.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No clinical notes.</None>}
          </Block>
        </div>
      )}
    </div>
  );
}
