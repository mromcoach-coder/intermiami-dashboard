import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { NotFoundScreen, RecoveryScreen } from "@/components/RecoveryScreen";
import { InjuryDialog } from "@/components/injuries/InjuryDialog";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { allAthletesQuery, allInjuriesQuery, fmtDate, fmtDateTime, PHASES } from "@/lib/data";
import { canClinicalDecide, INJURY_STATUS, SIDES } from "@/lib/injuries";

export const Route = createFileRoute("/_authenticated/injury-register_/$injuryId")({
  head: () => ({
    meta: [
      { title: "Injury details | Football Rehab & Performance" },
      { name: "description", content: "Injury record with history, linked plans, sessions and reviews." },
      { property: "og:title", content: "Injury details | Football Rehab & Performance" },
      { property: "og:description", content: "Injury record with history, linked plans, sessions and reviews." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
  errorComponent: ({ error, reset }) => <RecoveryScreen error={error} reset={reset} title="The injury didn't load" />,
  notFoundComponent: () => <NotFoundScreen title="Injury not found" />,
});

const REG = { q: "", status: "active", category: "all", region: "all", phase: "all", sort: "date" };
const card = "rounded-2xl border border-border bg-card p-4 space-y-2";
const h2 = "font-display text-base font-bold text-foreground";

function Page() {
  const { injuryId } = Route.useParams();
  const qc = useQueryClient();
  const nav = useNavigate();
  const { data: me } = useMe();
  const decide = canClinicalDecide(me?.roles ?? []);
  const { data: injuries = [], isLoading } = useQuery(allInjuriesQuery);
  const { data: athletes = [] } = useQuery(allAthletesQuery);
  const [editing, setEditing] = useState(false);
  const i = injuries.find((x) => x.id === injuryId);
  const linked = useQuery({
    queryKey: ["injury-links", injuryId],
    queryFn: async () => {
      const [ev, pl, se, rv, fu, su, no] = await Promise.all([
        supabase.from("injury_events").select("*").eq("injury_id", injuryId).order("created_at"),
        supabase.from("rehab_plans").select("*").eq("injury_id", injuryId),
        supabase.from("sessions").select("*").eq("injury_id", injuryId).order("starts_at"),
        supabase.from("reviews").select("*").eq("injury_id", injuryId).order("scheduled_for"),
        supabase.from("medical_followups").select("*").eq("injury_id", injuryId).order("followup_date"),
        supabase.from("surgeries").select("id").eq("injury_id", injuryId),
        decide ? supabase.from("injury_clinical_notes").select("*").eq("injury_id", injuryId).order("created_at") : Promise.resolve({ data: [] }),
      ]);
      return { events: ev.data ?? [], plans: pl.data ?? [], sessions: se.data ?? [], reviews: rv.data ?? [], followups: fu.data ?? [], surgeries: su.data ?? [], notes: no.data ?? [] };
    },
    enabled: !!me,
  });
  const act = useMutation({
    mutationFn: async (kind: "clear" | "unclear" | "archive" | "restore" | "delete") => {
      const q = supabase.from("injuries");
      const r = kind === "delete" ? await q.delete().eq("id", injuryId)
        : kind === "clear" ? await q.update({ status: "cleared", cleared_at: new Date().toISOString() }).eq("id", injuryId)
        : kind === "unclear" ? await q.update({ status: "active", cleared_at: null, cleared_by: null }).eq("id", injuryId)
        : await q.update({ archived: kind === "archive" }).eq("id", injuryId);
      if (r.error) throw new Error(r.error.message);
      return kind;
    },
    onSuccess: (k) => { qc.invalidateQueries(); toast.success("Saved"); if (k === "delete") nav({ to: "/injury-register", search: REG }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!i) return <NotFoundScreen title="Injury not found" />;
  const a = athletes.find((x) => x.id === i.athlete_id);
  const L = linked.data;
  const linkCount = L ? L.plans.length + L.sessions.length + L.reviews.length + L.followups.length + L.surgeries.length : 1;
  const phaseLabel = (p: string | null) => (p ? PHASES[p as keyof typeof PHASES] ?? p : "—");
  const btn = "h-11 rounded-lg border border-border px-4 text-sm font-semibold";

  return (
    <section className="space-y-4">
      <Link to="/injury-register" search={REG} className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Injury Register</Link>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="flex-1 font-display text-xl font-bold text-foreground">{i.injury_code} · {i.category}</h1>
        {me?.isStaff && <button className={btn} onClick={() => setEditing(true)}>Edit</button>}
        {decide && (i.status === "cleared"
          ? <button className={btn} onClick={() => confirm("Withdraw return-to-play clearance?") && act.mutate("unclear")}>Withdraw clearance</button>
          : <button className={btn} onClick={() => confirm("Clear this athlete to return? This is your clinical decision.") && act.mutate("clear")}>Clear to return</button>)}
        {decide && <button className={btn} onClick={() => confirm(i.archived ? "Restore this injury?" : "Archive this injury? Its history is kept.") && act.mutate(i.archived ? "restore" : "archive")}>{i.archived ? "Restore" : "Archive"}</button>}
        {decide && linkCount === 0 && <button className={`${btn} text-destructive`} onClick={() => prompt(`Type ${i.injury_code} to delete permanently`) === i.injury_code && act.mutate("delete")}>Delete</button>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <h2 className={h2}>Injury</h2>
          <p className="text-sm">Status: {i.archived ? "Archived" : INJURY_STATUS[i.status as keyof typeof INJURY_STATUS] ?? i.status}{i.cleared_at ? ` (${fmtDate(i.cleared_at)})` : ""}</p>
          <p className="text-sm">Date: {fmtDate(i.registered_on)} · Region: {i.body_region ?? "—"} · Side: {i.side ? SIDES[i.side as keyof typeof SIDES] : "—"}</p>
          <p className="text-sm">Phase: {phaseLabel(i.phase)} · Next review: {i.next_review ? fmtDate(i.next_review) : "—"}</p>
          <p className="text-sm">Responsible: {i.responsible_staff ?? "—"}</p>
          {i.description && <p className="text-sm text-muted-foreground">{i.description}</p>}
        </div>
        <div className={card}>
          <h2 className={h2}>Athlete</h2>
          {a ? <Link to="/athletes/$athleteId" params={{ athleteId: a.id }} className="text-sm font-medium text-primary-strong">{a.jersey_number != null ? `#${a.jersey_number} ` : ""}{a.full_name}</Link> : <p className="text-sm">Unknown</p>}
          <p className="text-sm text-muted-foreground">{a?.position ?? ""} {a?.team ? `· ${a.team}` : ""}</p>
        </div>
      </div>

      <List title="Injury history" items={(L?.events ?? []).map((e) => `${fmtDateTime(e.created_at)} · ${e.field}${e.old_value ? `: ${e.old_value} →` : ":"} ${e.new_value ?? "—"}`)} />
      <List title="Rehab phase history" items={(L?.events ?? []).filter((e) => e.field === "phase").map((e) => `${fmtDateTime(e.created_at)} · ${phaseLabel(e.new_value)}`)} />
      <List title="Linked plans" items={(L?.plans ?? []).map((p) => `${p.plan_name ?? "Plan"} · ${phaseLabel(p.phase)}${p.approved_at ? " · approved" : " · pending approval"}`)} />
      <List title="Linked sessions" items={(L?.sessions ?? []).map((s) => `${fmtDateTime(s.starts_at)} · ${s.session_type} · ${s.status}`)} />
      <List title="Review history" items={[...(L?.reviews ?? []).map((r) => `${fmtDate(r.scheduled_for)} · ${r.review_type}`), ...(L?.followups ?? []).map((f) => `${fmtDate(f.followup_date)} · ${f.note}`)]} />
      {decide && <List title="Clinical notes (physio / doctor only)" items={(L?.notes ?? []).map((n) => `${fmtDateTime(n.created_at)} · ${n.note}`)} />}
      {editing && <InjuryDialog injury={i} onClose={() => setEditing(false)} />}
    </section>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={card}>
      <h2 className={h2}>{title}</h2>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">None yet.</p> : <ul className="space-y-1 text-sm text-foreground">{items.map((t, k) => <li key={k}>{t}</li>)}</ul>}
    </div>
  );
}
