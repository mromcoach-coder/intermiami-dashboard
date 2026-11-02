import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Archive, ClipboardList, ArchiveRestore, Dumbbell, Lock, Pencil, Stethoscope } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AthleteDialog } from "@/components/athletes/AthleteDialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Avatar } from "@/components/AppShell";
import { NotFoundScreen, RecoveryScreen } from "@/components/RecoveryScreen";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { allAthletesQuery, fmtDate, ROSTER_STATUS, SURGERY_STATUS, PHASES, PLAN_STATUS, SESSION_STATUS, SESSION_TYPES } from "@/lib/data";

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
  const { data: athletes = [], isLoading } = useQuery(allAthletesQuery);
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const archive = useMutation({
    mutationFn: async (value: boolean) => {
      const { error } = await supabase.from("athletes").update({ archived: value, updated_at: new Date().toISOString() }).eq("id", athleteId);
      if (error) throw new Error(error.message);
      return value;
    },
    onSuccess: (v) => { qc.invalidateQueries({ queryKey: ["athletes"] }); toast.success(v ? "Athlete archived" : "Athlete restored"); setConfirmArchive(false); },
    onError: (e) => toast.error(e.message),
  });
  const athlete = athletes.find((a) => a.id === athleteId);
  const isStaff = !!me?.isStaff;

  // Medical data is only requested for staff; database rules also block everyone else.
  const medical = useQuery({
    queryKey: ["athlete-medical", athleteId],
    enabled: isStaff,
    queryFn: async () => {
      const [inj, plans, rev, ses, notes, sur] = await Promise.all([
        supabase.from("injuries").select("*").eq("athlete_id", athleteId).order("registered_on", { ascending: false }),
        supabase.from("rehab_plans").select("*").eq("athlete_id", athleteId),
        supabase.from("reviews").select("*").eq("athlete_id", athleteId).order("scheduled_for"),
        supabase.from("sessions").select("*").eq("athlete_id", athleteId).order("starts_at", { ascending: false }),
        supabase.from("clinical_notes").select("*").eq("athlete_id", athleteId).order("created_at", { ascending: false }),
        supabase.from("surgeries").select("*").eq("athlete_id", athleteId).order("surgery_date", { ascending: false }),
      ]);
      return { injuries: inj.data ?? [], plans: plans.data ?? [], reviews: rev.data ?? [], sessions: ses.data ?? [], notes: notes.data ?? [], surgeries: sur.data ?? [] };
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

      <div className="flex flex-wrap gap-2">
        <Link to="/athletes/$athleteId/sessions" params={{ athleteId }} className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground"><Dumbbell className="h-4 w-4" /> Sessions</Link>
        {isStaff && (<>
          <button onClick={() => setEditing(true)} className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground"><Pencil className="h-4 w-4" /> Edit profile</button>
          <Link to="/athletes/$athleteId/medical" params={{ athleteId }} className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"><Stethoscope className="h-4 w-4" /> Injuries & surgeries</Link>
          <Link to="/athletes/$athleteId/plans" params={{ athleteId }} className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground"><ClipboardList className="h-4 w-4" /> Rehab plans</Link>
          <Link to="/athletes/$athleteId/report" params={{ athleteId }} className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground"><ClipboardList className="h-4 w-4" /> Report</Link>
          {athlete.archived ? (
            <button onClick={() => archive.mutate(false)} disabled={archive.isPending} className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground"><ArchiveRestore className="h-4 w-4" /> Restore</button>
          ) : (
            <button onClick={() => setConfirmArchive(true)} className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-destructive/40 bg-card px-4 text-sm font-semibold text-destructive"><Archive className="h-4 w-4" /> Archive</button>
          )}
        </>)}
      </div>

      <Block title="Athlete information">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
          {([
            ["Athlete ID", athlete.athlete_code],
            ["Sport", athlete.sport],
            ["Team", athlete.team],
            ["Position or event", athlete.position ?? "—"],
            ["Status", athlete.archived ? "Archived" : (ROSTER_STATUS[athlete.roster_status as keyof typeof ROSTER_STATUS] ?? athlete.roster_status)],
            ["Number", athlete.jersey_number != null ? `#${athlete.jersey_number}` : "—"],
            ["Date of birth", athlete.birth_date ? `${fmtDate(athlete.birth_date)} (${Math.floor((Date.now() - new Date(athlete.birth_date).getTime()) / 31557600000)})` : "—"],
            ["Height", athlete.height_cm ? `${athlete.height_cm} cm` : "—"],
            ["Weight", athlete.weight_kg ? `${athlete.weight_kg} kg` : "—"],
          ] as const).map(([k, v]) => (
            <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium text-foreground">{v}</dd></div>
          ))}
        </dl>
        {athlete.physical_source && <p className="mt-3 text-xs text-muted-foreground">Birth date, height and weight from the <a href={athlete.physical_source} target="_blank" rel="noreferrer" className="underline">official club profile</a>; blank where the club doesn't publish them.</p>}
      </Block>

      {!isStaff ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground">
          <Lock className="h-4 w-4 shrink-0" /> Medical information is only visible to authorised staff.
        </p>
      ) : medical.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading medical records…</p>
      ) : (
        <div className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-foreground"><Lock className="h-4 w-4" /> Confidential clinical information</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <Block title="Current injuries">
            {m?.injuries.filter((i) => i.status === "active").length ? (
              <ul className="divide-y divide-border">
                {m.injuries.filter((i) => i.status === "active").map((i) => (
                  <li key={i.id} className="py-2">
                    <p className="font-medium text-foreground">{i.category}</p>
                    <p className="text-xs text-muted-foreground">Since {fmtDate(i.registered_on)}{i.description ? ` · ${i.description}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No current injuries.</None>}
          </Block>
          <Block title="Injury history">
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
          <Block title="Surgeries">
            {m?.surgeries.length ? (
              <ul className="divide-y divide-border">
                {m.surgeries.map((x) => (
                  <li key={x.id} className="py-2">
                    <p className="font-medium text-foreground">{x.procedure} · {SURGERY_STATUS[x.status as keyof typeof SURGERY_STATUS]}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(x.surgery_date)}{x.surgeon ? ` · ${x.surgeon}` : ""}{x.hospital ? ` · ${x.hospital}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No surgeries registered.</None>}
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
          <Block title="Scheduled sessions">
            {m?.sessions.filter((x) => x.status === "scheduled" && new Date(x.starts_at) >= new Date()).length ? (
              <ul className="divide-y divide-border">
                {m.sessions.filter((x) => x.status === "scheduled" && new Date(x.starts_at) >= new Date()).reverse().map((x) => (
                  <li key={x.id} className="py-2">
                    <p className="font-medium text-foreground">{SESSION_TYPES[x.session_type as keyof typeof SESSION_TYPES]}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(x.starts_at)}{x.location ? ` · ${x.location}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No upcoming sessions.</None>}
          </Block>
          <Block title="Attendance">
            {(() => {
              const done = m?.sessions.filter((x) => x.status === "completed").length ?? 0;
              const missed = m?.sessions.filter((x) => x.status === "missed").length ?? 0;
              const total = done + missed;
              return total === 0 ? <None>No attended or missed sessions yet.</None> : (
                <p className="text-foreground"><span className="font-display text-2xl font-bold">{Math.round((done / total) * 100)}%</span> attended · {done} completed, {missed} missed</p>
              );
            })()}
          </Block>
          <Block title="Progress history">
            {m?.sessions.filter((x) => x.status !== "scheduled").length ? (
              <ul className="divide-y divide-border">
                {m.sessions.filter((x) => x.status !== "scheduled").slice(0, 15).map((x) => (
                  <li key={x.id} className="py-2">
                    <p className="font-medium text-foreground">{SESSION_TYPES[x.session_type as keyof typeof SESSION_TYPES]}</p>
                    <p className="text-xs text-muted-foreground">{fmtDate(x.starts_at)} · {SESSION_STATUS[x.status as keyof typeof SESSION_STATUS]}</p>
                  </li>
                ))}
              </ul>
            ) : <None>No session history yet.</None>}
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
        </div>
      )}

      {editing && <AthleteDialog open onOpenChange={setEditing} athlete={athlete} />}
      <AlertDialog open={confirmArchive} onOpenChange={setConfirmArchive}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {athlete.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>The profile is hidden from active lists. Injuries, rehab plans, sessions, notes and wellness history are kept. You can restore it at any time.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); archive.mutate(true); }}>Archive</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
