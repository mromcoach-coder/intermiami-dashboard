import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Lock, Plus } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/AppShell";
import { NotFoundScreen, RecoveryScreen } from "@/components/RecoveryScreen";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { allAthletesQuery, fmtDate, INJURY_CATEGORIES, SURGERY_STATUS } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/athletes_/$athleteId_/medical")({
  head: () => ({
    meta: [
      { title: "Injuries & surgeries | Football Rehab & Performance" },
      { name: "description", content: "Athlete injury and surgery register with dates and follow-up." },
      { property: "og:title", content: "Injuries & surgeries | Football Rehab & Performance" },
      { property: "og:description", content: "Athlete injury and surgery register with dates and follow-up." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
  errorComponent: ({ error, reset }) => <RecoveryScreen error={error} reset={reset} title="The medical register didn't load" />,
  notFoundComponent: () => <NotFoundScreen title="Athlete not found" />,
});

const field = "mt-1 h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
const lbl = "block text-xs font-medium text-muted-foreground";
const btn = "inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60";
const today = () => new Date().toISOString().slice(0, 10);

type Dlg = { kind: "injury" } | { kind: "surgery" } | { kind: "followup"; injury_id?: string; surgery_id?: string; label: string } | null;

function Page() {
  const { athleteId } = Route.useParams();
  const { data: me } = useMe();
  const isStaff = !!me?.isStaff;
  const { data: athletes = [], isLoading } = useQuery(allAthletesQuery);
  const athlete = athletes.find((a) => a.id === athleteId);
  const [dlg, setDlg] = useState<Dlg>(null);
  const qc = useQueryClient();

  const reg = useQuery({
    queryKey: ["medical-register", athleteId],
    enabled: isStaff,
    queryFn: async () => {
      const [inj, sur, fu] = await Promise.all([
        supabase.from("injuries").select("*").eq("athlete_id", athleteId).order("registered_on", { ascending: false }),
        supabase.from("surgeries").select("*").eq("athlete_id", athleteId).order("surgery_date", { ascending: false }),
        supabase.from("medical_followups").select("*").eq("athlete_id", athleteId).order("followup_date", { ascending: false }),
      ]);
      const err = inj.error || sur.error || fu.error;
      if (err) throw new Error(err.message);
      return { injuries: inj.data ?? [], surgeries: sur.data ?? [], followups: fu.data ?? [] };
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["medical-register", athleteId] });
    qc.invalidateQueries({ queryKey: ["athlete-medical", athleteId] });
    qc.invalidateQueries({ queryKey: ["injuries"] });
    qc.invalidateQueries({ queryKey: ["surgeries"] });
    qc.invalidateQueries({ queryKey: ["medical_followups"] });
  };

  const resolve = useMutation({
    mutationFn: async ({ id, resolved }: { id: string; resolved: boolean }) => {
      const { error } = await supabase.from("injuries").update({ status: resolved ? "resolved" : "active", resolved_on: resolved ? today() : null }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { refresh(); toast.success("Injury updated"); },
    onError: (e) => toast.error(e.message),
  });
  const surgeryStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("surgeries").update({ status }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { refresh(); toast.success("Surgery updated"); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!athlete) return <p className="text-sm text-muted-foreground">Athlete not found or not available to your account.</p>;
  const d = reg.data;
  const fuFor = (k: "injury_id" | "surgery_id", id: string) => d?.followups.filter((f) => f[k] === id) ?? [];

  return (
    <div className="space-y-4">
      <Link to="/athletes/$athleteId" params={{ athleteId }} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {athlete.full_name}
      </Link>
      <header className="flex items-center gap-4">
        <Avatar name={athlete.full_name} photoUrl={athlete.photo_url} className="h-16 w-16 text-lg" />
        <div>
          <h1 className="font-display text-xl font-bold text-foreground">Injuries & surgeries</h1>
          <p className="text-sm text-muted-foreground">{athlete.full_name} · {athlete.athlete_code}</p>
        </div>
      </header>

      {!isStaff ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground"><Lock className="h-4 w-4" /> Only authorised staff can view this register.</p>
      ) : reg.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading register…</p>
      ) : reg.error ? (
        <p className="text-sm text-destructive">{reg.error.message}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Injuries" action={<button className={btn} onClick={() => setDlg({ kind: "injury" })}><Plus className="h-4 w-4" /> Register injury</button>}>
            {d?.injuries.length ? d.injuries.map((i) => (
              <Item key={i.id}
                title={`${i.category} · ${i.status === "active" ? "Active" : "Resolved"}`}
                meta={[`Injured ${fmtDate(i.registered_on)}`, i.expected_return && `Expected return ${fmtDate(i.expected_return)}`, i.resolved_on && `Resolved ${fmtDate(i.resolved_on)}`, i.responsible_staff].filter(Boolean).join(" · ")}
                body={i.description}
                followups={fuFor("injury_id", i.id)}
                actions={<>
                  <button className="text-xs font-semibold text-primary-strong" onClick={() => setDlg({ kind: "followup", injury_id: i.id, label: i.category })}>+ Follow-up</button>
                  <button className="text-xs font-semibold text-muted-foreground" onClick={() => resolve.mutate({ id: i.id, resolved: i.status === "active" })}>{i.status === "active" ? "Mark resolved" : "Reopen"}</button>
                </>}
              />
            )) : <p className="text-sm text-muted-foreground">No injuries registered.</p>}
          </Section>

          <Section title="Surgeries" action={<button className={btn} onClick={() => setDlg({ kind: "surgery" })}><Plus className="h-4 w-4" /> Register surgery</button>}>
            {d?.surgeries.length ? d.surgeries.map((s) => (
              <Item key={s.id}
                title={`${s.procedure} · ${SURGERY_STATUS[s.status as keyof typeof SURGERY_STATUS]}`}
                meta={[fmtDate(s.surgery_date), s.surgeon, s.hospital, s.injury_id && `Linked to ${d.injuries.find((i) => i.id === s.injury_id)?.category ?? "injury"}`].filter(Boolean).join(" · ")}
                body={s.notes}
                followups={fuFor("surgery_id", s.id)}
                actions={<>
                  <button className="text-xs font-semibold text-primary-strong" onClick={() => setDlg({ kind: "followup", surgery_id: s.id, label: s.procedure })}>+ Follow-up</button>
                  <select aria-label="Surgery status" className="h-8 rounded border border-input bg-card px-2 text-xs" value={s.status} onChange={(e) => surgeryStatus.mutate({ id: s.id, status: e.target.value })}>
                    {Object.entries(SURGERY_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </>}
              />
            )) : <p className="text-sm text-muted-foreground">No surgeries registered.</p>}
          </Section>
        </div>
      )}

      {dlg && <EntryDialog dlg={dlg} athleteId={athleteId} injuries={d?.injuries ?? []} onClose={() => setDlg(null)} onSaved={refresh} />}
    </div>
  );
}

function Section({ title, action, children }: { title: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-foreground">{title}</h2>{action}
      </div>
      <div className="divide-y divide-border">{children}</div>
    </section>
  );
}

function Item({ title, meta, body, followups, actions }: { title: string; meta: string; body: string | null; followups: { id: string; followup_date: string; note: string; next_followup: string | null }[]; actions: ReactNode }) {
  return (
    <div className="py-3 text-sm">
      <p className="font-medium text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground">{meta}</p>
      {body && <p className="mt-1 text-foreground">{body}</p>}
      {followups.length > 0 && (
        <ol className="mt-2 space-y-1.5 border-l-2 border-primary pl-3">
          {followups.map((f) => (
            <li key={f.id}>
              <p className="text-xs font-semibold text-foreground">{fmtDate(f.followup_date)}{f.next_followup ? ` · next ${fmtDate(f.next_followup)}` : ""}</p>
              <p className="text-xs text-muted-foreground">{f.note}</p>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-4">{actions}</div>
    </div>
  );
}

function EntryDialog({ dlg, athleteId, injuries, onClose, onSaved }: { dlg: NonNullable<Dlg>; athleteId: string; injuries: { id: string; category: string; registered_on: string }[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Record<string, string>>({ date: today(), category: INJURY_CATEGORIES[0], status: "scheduled" });
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const v = (k: string) => (f[k]?.trim() ? f[k].trim() : null);

  const save = useMutation({
    mutationFn: async () => {
      const r =
        dlg.kind === "injury"
          ? await supabase.from("injuries").insert({ athlete_id: athleteId, category: f["category"]!, registered_on: f["date"]!, description: v("description"), responsible_staff: v("staff"), expected_return: v("expected") })
          : dlg.kind === "surgery"
            ? await supabase.from("surgeries").insert({ athlete_id: athleteId, procedure: (v("procedure") ?? ""), surgery_date: f["date"]!, surgeon: v("surgeon"), hospital: v("hospital"), notes: v("notes"), status: f["status"]!, injury_id: v("injury") })
            : await supabase.from("medical_followups").insert({ athlete_id: athleteId, injury_id: dlg.injury_id ?? null, surgery_id: dlg.surgery_id ?? null, followup_date: f["date"]!, note: v("note") ?? "", next_followup: v("next") });
      if (r.error) throw new Error(r.error.code === "23514" ? "Please check the required fields." : r.error.message);
    },
    onSuccess: () => { onSaved(); toast.success("Saved"); onClose(); },
    onError: (e) => toast.error(e.message),
  });

  const title = dlg.kind === "injury" ? "Register injury" : dlg.kind === "surgery" ? "Register surgery" : `Follow-up · ${dlg.label}`;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="font-display">{title}</DialogTitle></DialogHeader>
        <form className="space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }}>
          <label className={lbl}>{dlg.kind === "followup" ? "Follow-up date" : dlg.kind === "surgery" ? "Surgery date" : "Date of injury"}<input type="date" className={field} value={f["date"]} onChange={set("date")} required /></label>
          {dlg.kind === "injury" && <>
            <label className={lbl}>Category<select className={field} value={f["category"]} onChange={set("category")}>{INJURY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className={lbl}>Description<input className={field} maxLength={500} onChange={set("description")} /></label>
            <label className={lbl}>Expected return<input type="date" className={field} onChange={set("expected")} /></label>
            <label className={lbl}>Responsible staff<input className={field} maxLength={100} onChange={set("staff")} /></label>
          </>}
          {dlg.kind === "surgery" && <>
            <label className={lbl}>Procedure<input className={field} required minLength={2} maxLength={200} onChange={set("procedure")} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className={lbl}>Surgeon<input className={field} maxLength={100} onChange={set("surgeon")} /></label>
              <label className={lbl}>Hospital<input className={field} maxLength={100} onChange={set("hospital")} /></label>
            </div>
            <label className={lbl}>Status<select className={field} value={f["status"]} onChange={set("status")}>{Object.entries(SURGERY_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className={lbl}>Related injury<select className={field} onChange={set("injury")} defaultValue=""><option value="">None</option>{injuries.map((i) => <option key={i.id} value={i.id}>{i.category} · {fmtDate(i.registered_on)}</option>)}</select></label>
            <label className={lbl}>Notes<textarea className={`${field} h-20 py-2`} maxLength={1000} onChange={set("notes")} /></label>
          </>}
          {dlg.kind === "followup" && <>
            <label className={lbl}>Notes<textarea className={`${field} h-24 py-2`} required minLength={2} maxLength={1000} onChange={set("note")} /></label>
            <label className={lbl}>Next follow-up<input type="date" className={field} onChange={set("next")} /></label>
          </>}
          <button type="submit" disabled={save.isPending} className={`${btn} w-full justify-center`}>{save.isPending ? "Saving…" : "Save"}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
