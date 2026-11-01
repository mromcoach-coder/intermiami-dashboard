import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Lock, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/AppShell";
import { NotFoundScreen, RecoveryScreen } from "@/components/RecoveryScreen";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { allAthletesQuery, fmtDate, PHASES, PLAN_STATUS, type RehabPlan } from "@/lib/data";
import type { Exercise } from "@/lib/portal";

export const Route = createFileRoute("/_authenticated/athletes_/$athleteId_/plans")({
  head: () => ({
    meta: [
      { title: "Rehabilitation plans | Football Rehab & Performance" },
      { name: "description", content: "Create, edit and assign rehabilitation plans and exercises to a player." },
      { property: "og:title", content: "Rehabilitation plans | Football Rehab & Performance" },
      { property: "og:description", content: "Create, edit and assign rehabilitation plans and exercises to a player." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
  errorComponent: ({ error, reset }) => <RecoveryScreen error={error} reset={reset} title="The rehabilitation plans didn't load" />,
  notFoundComponent: () => <NotFoundScreen title="Athlete not found" />,
});

const field = "mt-1 h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
const area = "mt-1 w-full rounded-lg border border-input bg-card p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
const lbl = "block text-xs font-medium text-muted-foreground";
const btn = "inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60";
const ghost = "inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground";

type Dlg = { kind: "plan"; plan?: RehabPlan } | { kind: "exercise"; planId: string; ex?: Exercise } | null;
const num = (v: FormDataEntryValue | null) => (v && String(v).trim() ? Number(v) : null);
const txt = (v: FormDataEntryValue | null) => (v && String(v).trim() ? String(v).trim() : null);

function Page() {
  const { athleteId } = Route.useParams();
  const { data: me } = useMe();
  const isStaff = !!me?.isStaff;
  const canEdit = !!me?.roles.some((r) => r === "physio" || r === "sc_coach");
  const canApprove = !!me?.roles.includes("physio");
  const { data: athletes = [], isLoading } = useQuery(allAthletesQuery);
  const athlete = athletes.find((a) => a.id === athleteId);
  const [dlg, setDlg] = useState<Dlg>(null);
  const qc = useQueryClient();

  const data = useQuery({
    queryKey: ["athlete-plans", athleteId],
    enabled: isStaff,
    queryFn: async () => {
      const [p, i] = await Promise.all([
        supabase.from("rehab_plans").select("*").eq("athlete_id", athleteId).order("created_at", { ascending: false }),
        supabase.from("injuries").select("id,category,registered_on").eq("athlete_id", athleteId).order("registered_on", { ascending: false }),
      ]);
      if (p.error || i.error) throw new Error((p.error || i.error)!.message);
      const ids = (p.data ?? []).map((x) => x.id);
      const ex = ids.length ? await supabase.from("rehab_exercises").select("*").in("plan_id", ids).order("sort_order") : { data: [], error: null };
      if (ex.error) throw new Error(ex.error.message);
      return { plans: p.data ?? [], injuries: i.data ?? [], exercises: ex.data ?? [] };
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["athlete-plans", athleteId] });
    qc.invalidateQueries({ queryKey: ["rehab_plans"] });
    qc.invalidateQueries({ queryKey: ["athlete-medical", athleteId] });
    qc.invalidateQueries({ queryKey: ["portal"] });
  };

  const save = useMutation({
    mutationFn: async (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
      const { error } = await fn();
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { refresh(); setDlg(null); toast.success("Saved"); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!athlete) return <NotFoundScreen title="Athlete not found" />;

  function submitPlan(e: FormEvent<HTMLFormElement>, plan?: RehabPlan) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const row = {
      athlete_id: athleteId,
      plan_name: txt(f.get("plan_name")),
      phase: String(f.get("phase")),
      status: String(f.get("status")),
      next_review: txt(f.get("next_review")),
      injury_id: txt(f.get("injury_id")),
      athlete_instructions: txt(f.get("athlete_instructions")),
    };
    save.mutate(() => (plan ? supabase.from("rehab_plans").update(row).eq("id", plan.id) : supabase.from("rehab_plans").insert(row)));
  }
  function submitExercise(e: FormEvent<HTMLFormElement>, planId: string, ex?: Exercise) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const row = {
      plan_id: planId,
      name: String(f.get("name")).trim(),
      sets: num(f.get("sets")),
      reps: num(f.get("reps")),
      duration_minutes: num(f.get("duration_minutes")),
      instructions: txt(f.get("instructions")),
      sort_order: num(f.get("sort_order")) ?? 0,
    };
    save.mutate(() => (ex ? supabase.from("rehab_exercises").update(row).eq("id", ex.id) : supabase.from("rehab_exercises").insert(row)));
  }

  const d = data.data;
  return (
    <div className="space-y-4">
      <Link to="/athletes/$athleteId" params={{ athleteId }} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to profile
      </Link>
      <header className="flex items-center gap-3">
        <Avatar name={athlete.full_name} photoUrl={athlete.photo_url} className="h-12 w-12 text-sm" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-extrabold text-foreground">Rehabilitation plans</h1>
          <p className="text-sm text-muted-foreground">{athlete.full_name}</p>
        </div>
        {canEdit && <button className={btn} onClick={() => setDlg({ kind: "plan" })}><Plus className="h-4 w-4" /> New plan</button>}
      </header>

      {!isStaff ? (
        <p className="flex items-center gap-2 rounded-xl bg-muted p-4 text-sm text-muted-foreground"><Lock className="h-4 w-4" /> Staff only.</p>
      ) : (
        <>
          {!canEdit && <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">Only physiotherapists and S&amp;C coaches can create or edit plans. You can view them.</p>}
          {data.error && <p className="text-sm text-destructive">{(data.error as Error).message}</p>}
          {d && d.plans.length === 0 && <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">No rehabilitation plans for this player yet.</p>}
          {d?.plans.map((p) => {
            const exs = d.exercises.filter((x) => x.plan_id === p.id);
            const inj = d.injuries.find((i) => i.id === p.injury_id);
            return (
              <section key={p.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-base font-bold text-foreground">{p.plan_name || "Rehabilitation plan"}</h2>
                    <p className="text-sm text-muted-foreground">
                      {PHASES[p.phase as keyof typeof PHASES] ?? p.phase} · {PLAN_STATUS[p.status as keyof typeof PLAN_STATUS] ?? p.status}
                      {p.next_review ? ` · Review ${fmtDate(p.next_review)}` : ""}
                      {inj ? ` · ${inj.category} (${fmtDate(inj.registered_on)})` : ""}
                    </p>
                    {p.approved_at ? (
                      <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approved · visible in the athlete's portal
                      </p>
                    ) : (
                      <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                        Pending approval · hidden from the athlete
                      </p>
                    )}
                  </div>
                  {canEdit && <button className={ghost} onClick={() => setDlg({ kind: "plan", plan: p })}><Pencil className="h-4 w-4" /> Edit</button>}
                </div>
                {canApprove && (
                  p.approved_at ? (
                    <button className={ghost} disabled={save.isPending} onClick={() => confirm("Withdraw approval? The plan will disappear from the athlete's portal.") && save.mutate(() => supabase.from("rehab_plans").update({ approved_at: null, approved_by: null }).eq("id", p.id))}>
                      <Undo2 className="h-4 w-4" /> Withdraw approval
                    </button>
                  ) : (
                    <button className={btn} disabled={save.isPending} onClick={() => save.mutate(async () => { const { data: u } = await supabase.auth.getUser(); return supabase.from("rehab_plans").update({ approved_at: new Date().toISOString(), approved_by: u.user?.id ?? null }).eq("id", p.id); })}>
                      <CheckCircle2 className="h-4 w-4" /> Approve plan
                    </button>
                  )
                )}
                {p.athlete_instructions && <p className="whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm text-foreground">{p.athlete_instructions}</p>}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">Exercises ({exs.length})</h3>
                    {canEdit && <button className={ghost} onClick={() => setDlg({ kind: "exercise", planId: p.id })}><Plus className="h-4 w-4" /> Exercise</button>}
                  </div>
                  {exs.length === 0 ? <p className="text-sm text-muted-foreground">No exercises yet.</p> : (
                    <ul className="space-y-2">
                      {exs.map((x) => (
                        <li key={x.id} className="flex gap-2 rounded-xl border border-border p-3 text-sm">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-foreground">{x.name}</p>
                            <p className="text-muted-foreground">{[x.sets && `${x.sets} sets`, x.reps && `${x.reps} reps`, x.duration_minutes && `${x.duration_minutes} min`].filter(Boolean).join(" · ")}</p>
                            {x.instructions && <p className="mt-1 whitespace-pre-wrap text-foreground">{x.instructions}</p>}
                          </div>
                          {canEdit && (
                            <div className="flex shrink-0 flex-col gap-1">
                              <button aria-label="Edit exercise" className="grid h-10 w-10 place-items-center rounded-lg border border-border" onClick={() => setDlg({ kind: "exercise", planId: p.id, ex: x })}><Pencil className="h-4 w-4" /></button>
                              <button aria-label="Delete exercise" className="grid h-10 w-10 place-items-center rounded-lg border border-destructive/40 text-destructive" onClick={() => confirm(`Delete "${x.name}"?`) && save.mutate(() => supabase.from("rehab_exercises").delete().eq("id", x.id))}><Trash2 className="h-4 w-4" /></button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            );
          })}
        </>
      )}

      <Dialog open={dlg?.kind === "plan"} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{dlg?.kind === "plan" && dlg.plan ? "Edit plan" : `New plan for ${athlete.full_name}`}</DialogTitle></DialogHeader>
          {dlg?.kind === "plan" && (
            <form className="space-y-3" onSubmit={(e) => submitPlan(e, dlg.plan)}>
              <label className={lbl}>Plan name<input name="plan_name" className={field} defaultValue={dlg.plan?.plan_name ?? ""} maxLength={120} required /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className={lbl}>Phase<select name="phase" className={field} defaultValue={dlg.plan?.phase ?? "early"}>{Object.entries(PHASES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label className={lbl}>Progress<select name="status" className={field} defaultValue={dlg.plan?.status ?? "on_track"}>{Object.entries(PLAN_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              </div>
              <label className={lbl}>Next review<input type="date" name="next_review" className={field} defaultValue={dlg.plan?.next_review ?? ""} /></label>
              <label className={lbl}>Linked injury<select name="injury_id" className={field} defaultValue={dlg.plan?.injury_id ?? ""}><option value="">None</option>{d?.injuries.map((i) => <option key={i.id} value={i.id}>{i.category} · {fmtDate(i.registered_on)}</option>)}</select></label>
              <label className={lbl}>Instructions for the athlete<textarea name="athlete_instructions" rows={4} maxLength={2000} className={area} defaultValue={dlg.plan?.athlete_instructions ?? ""} /></label>
              <button className={btn} disabled={save.isPending}>Save plan</button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={dlg?.kind === "exercise"} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{dlg?.kind === "exercise" && dlg.ex ? "Edit exercise" : "Add exercise"}</DialogTitle></DialogHeader>
          {dlg?.kind === "exercise" && (
            <form className="space-y-3" onSubmit={(e) => submitExercise(e, dlg.planId, dlg.ex)}>
              <label className={lbl}>Exercise<input name="name" className={field} defaultValue={dlg.ex?.name ?? ""} maxLength={120} required /></label>
              <div className="grid grid-cols-3 gap-3">
                <label className={lbl}>Sets<input type="number" min={1} max={50} name="sets" className={field} defaultValue={dlg.ex?.sets ?? ""} /></label>
                <label className={lbl}>Reps<input type="number" min={1} max={500} name="reps" className={field} defaultValue={dlg.ex?.reps ?? ""} /></label>
                <label className={lbl}>Minutes<input type="number" min={1} max={300} name="duration_minutes" className={field} defaultValue={dlg.ex?.duration_minutes ?? ""} /></label>
              </div>
              <label className={lbl}>Order<input type="number" min={0} name="sort_order" className={field} defaultValue={dlg.ex?.sort_order ?? 0} /></label>
              <label className={lbl}>Instructions<textarea name="instructions" rows={4} maxLength={2000} className={area} defaultValue={dlg.ex?.instructions ?? ""} /></label>
              <button className={btn} disabled={save.isPending}>Save exercise</button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
