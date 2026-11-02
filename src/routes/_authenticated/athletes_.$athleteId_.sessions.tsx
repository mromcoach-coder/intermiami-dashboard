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
import type { TablesInsert } from "@/integrations/supabase/types";
import { allAthletesQuery, fmtDateTime, sessionSummary, SESSION_STATUS, SESSION_TYPES, type Session } from "@/lib/data";

const field = "mt-1 h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
const area = "mt-1 w-full rounded-lg border border-input bg-card p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
const lbl = "block text-xs font-medium text-muted-foreground";
const btn = "inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60";

export const Route = createFileRoute("/_authenticated/athletes_/$athleteId_/sessions")({
  head: () => ({
    meta: [
      { title: "Athlete sessions | Football Rehab & Performance" },
      { name: "description", content: "Per-athlete session log with dates, type, duration, effort and comments." },
      { property: "og:title", content: "Athlete sessions | Football Rehab & Performance" },
      { property: "og:description", content: "Per-athlete session log with dates, type, duration, effort and comments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
  errorComponent: ({ error, reset }) => <RecoveryScreen error={error} reset={reset} title="The session log didn't load" />,
  notFoundComponent: () => <NotFoundScreen title="Athlete not found" />,
});

const STATUS_PILL: Record<string, string> = {
  scheduled: "border border-border text-muted-foreground",
  in_progress: "border border-primary-strong/40 text-primary-strong",
  completed: "bg-primary/15 text-primary-strong",
  missed: "border border-destructive/40 text-destructive",
  cancelled: "border border-border text-muted-foreground line-through",
};

function Page() {
  const { athleteId } = Route.useParams();
  const { data: me } = useMe();
  const { data: athletes = [], isLoading } = useQuery(allAthletesQuery);
  const athlete = athletes.find((a) => a.id === athleteId);
  // Database rules already limit session rows to staff and to each athlete's own record;
  // this only decides whether to say "no sessions" or "not available to your account".
  const canView = !!me?.isStaff || (!!athlete && athlete.user_id === me?.id);
  const canLog = !!me?.roles.includes("physio");
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const log = useQuery({
    queryKey: ["athlete-sessions", athleteId],
    enabled: canView,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .eq("athlete_id", athleteId)
        .order("starts_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async (row: TablesInsert<"sessions">) => {
      const { error } = await supabase.from("sessions").insert(row);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["athlete-sessions", athleteId] });
      qc.invalidateQueries({ queryKey: ["sessions"] });
      setOpen(false);
      toast.success("Session registered");
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!athlete) return <p className="text-sm text-muted-foreground">Athlete not found or not available to your account.</p>;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const date = String(f.get("date"));
    const time = String(f.get("time") || "09:00");
    const duration = Number(f.get("duration_minutes"));
    const rpeRaw = String(f.get("rpe") ?? "").trim();
    const txt = (k: string) => String(f.get(k) ?? "").trim() || null;
    const num = (k: string) => { const v = txt(k); return v == null ? null : Number(v); };
    save.mutate({
      athlete_id: athleteId,
      session_type: String(f.get("session_type")),
      starts_at: new Date(`${date}T${time}`).toISOString(),
      duration_minutes: duration,
      rpe: rpeRaw ? Number(rpeRaw) : null,
      session_load: rpeRaw ? duration * Number(rpeRaw) : null,
      comment: String(f.get("comment") ?? "").trim() || null,
      phase: txt("phase"),
      objective: txt("objective"),
      pain_pre: num("pain_pre"),
      pain_post: num("pain_post"),
      sleep_quality: num("sleep_quality"),
      fatigue: num("fatigue"),
      soreness: num("soreness"),
      stress: num("stress"),
      gps_distance_m: num("gps_distance_m"),
      gps_hsr_m: num("gps_hsr_m"),
      staff_name: me?.name ?? null,
      status: "completed",
    });
  }

  return (
    <div className="space-y-4">
      <Link to="/athletes/$athleteId" params={{ athleteId }} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {athlete.full_name}
      </Link>

      <header className="flex items-center gap-4">
        <Avatar name={athlete.full_name} photoUrl={athlete.photo_url} className="h-16 w-16 text-lg" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-bold text-foreground">Training sessions</h1>
          <p className="truncate text-sm text-muted-foreground">{athlete.full_name} · {athlete.athlete_code}</p>
        </div>
        {canLog && (
          <button className={btn} onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Register session
          </button>
        )}
      </header>

      {!canView ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground">
          <Lock className="h-4 w-4 shrink-0" /> Only authorised staff and the athlete themselves can view this session log.
        </p>
      ) : log.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading sessions…</p>
      ) : log.error ? (
        <p className="text-sm text-destructive">{log.error.message}</p>
      ) : (
        <SessionLog sessions={log.data ?? []} />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Register rehab session · {athlete.full_name}</DialogTitle></DialogHeader>
          <form className="space-y-3" onSubmit={submit}>
            <div className="grid grid-cols-2 gap-3">
              <label className={lbl}>Date<input type="date" name="date" className={field} required defaultValue={new Date().toISOString().slice(0, 10)} /></label>
              <label className={lbl}>Time<input type="time" name="time" className={field} defaultValue="09:00" /></label>
            </div>
            <label className={lbl}>Type
              <select name="session_type" className={field} defaultValue="physiotherapy">
                <option value="physiotherapy">Physiotherapy</option>
                <option value="rehab_training">Rehabilitation training</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={lbl}>Duration (minutes)<input type="number" name="duration_minutes" min={1} max={300} className={field} required /></label>
              <label className={lbl}>Effort RPE 1–10 (optional)<input type="number" name="rpe" min={1} max={10} className={field} /></label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className={lbl}>Phase<input name="phase" maxLength={100} className={field} placeholder="e.g. Phase I" /></label>
              <label className={lbl}>Objective<input name="objective" maxLength={200} className={field} /></label>
              <label className={lbl}>Pain before 0–10<input type="number" name="pain_pre" min={0} max={10} className={field} /></label>
              <label className={lbl}>Pain after 0–10<input type="number" name="pain_post" min={0} max={10} className={field} /></label>
              <label className={lbl}>Sleep quality 1–5<input type="number" name="sleep_quality" min={1} max={5} className={field} /></label>
              <label className={lbl}>Fatigue 0–10<input type="number" name="fatigue" min={0} max={10} className={field} /></label>
              <label className={lbl}>Soreness 0–10<input type="number" name="soreness" min={0} max={10} className={field} /></label>
              <label className={lbl}>Stress 0–10<input type="number" name="stress" min={0} max={10} className={field} /></label>
              <label className={lbl}>GPS distance (m)<input type="number" name="gps_distance_m" min={0} className={field} /></label>
              <label className={lbl}>GPS HSR (m)<input type="number" name="gps_hsr_m" min={0} className={field} /></label>
            </div>
            <label className={lbl}>Observations<textarea name="comment" rows={4} maxLength={2000} className={area} placeholder="How the player responded, pain, progress…" /></label>
            <button className={btn} disabled={save.isPending}>Save session</button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SessionLog({ sessions }: { sessions: Session[] }) {
  const now = Date.now();
  const upcoming = sessions
    .filter((s) => (s.status === "scheduled" || s.status === "in_progress") && new Date(s.starts_at).getTime() >= now)
    .reverse();
  const history = sessions.filter((s) => !upcoming.includes(s));
  const t = sessionSummary(sessions);

  if (sessions.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No sessions recorded for this athlete yet. Physiotherapists can register rehab sessions here; staff can also book them from the dashboard.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Sessions" value={String(t.total)} />
        <Stat label="Completed" value={String(t.completed)} />
        <Stat label="Attendance" value={t.attendance == null ? "—" : `${t.attendance}%`} />
        <Stat label="Minutes" value={t.minutes ? String(t.minutes) : "—"} />
        <Stat label="Total load" value={t.load ? String(t.load) : "—"} />
        <Stat label="Avg effort" value={t.avgRpe == null ? "—" : `RPE ${t.avgRpe}`} />
      </div>

      <Section title="Upcoming">
        {upcoming.length ? upcoming.map((s) => <Row key={s.id} s={s} />) : <p className="text-sm text-muted-foreground">No upcoming sessions.</p>}
      </Section>

      <Section title="Session history">
        {history.length ? history.map((s) => <Row key={s.id} s={s} />) : <p className="text-sm text-muted-foreground">No past sessions yet.</p>}
      </Section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-display text-lg font-bold text-foreground">{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 md:p-5">
      <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
      <ul className="mt-1 divide-y divide-border">{children}</ul>
    </section>
  );
}

function Row({ s }: { s: Session }) {
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-foreground">
          {SESSION_TYPES[s.session_type as keyof typeof SESSION_TYPES] ?? s.session_type}
        </p>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_PILL[s.status] ?? "border border-border text-muted-foreground"}`}>
          {SESSION_STATUS[s.status as keyof typeof SESSION_STATUS] ?? s.status}
        </span>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {fmtDateTime(s.starts_at)}
        {s.location ? ` · ${s.location}` : ""}
        {s.staff_name ? ` · ${s.staff_name}` : ""}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Duration {s.duration_minutes != null ? `${s.duration_minutes} min` : "not recorded"} · Effort{" "}
        {s.rpe != null ? `RPE ${s.rpe}` : "not recorded"} · Load {s.session_load != null ? s.session_load : "—"}
      </p>
      {(() => {
        const parts = [
          s.phase && `Phase ${s.phase}`,
          s.objective && `Objective: ${s.objective}`,
          (s.pain_pre != null || s.pain_post != null) && `Pain pre ${s.pain_pre ?? "—"} / post ${s.pain_post ?? "—"}`,
          s.sleep_quality != null && `Sleep ${s.sleep_quality}/5`,
          s.fatigue != null && `Fatigue ${s.fatigue}`,
          s.soreness != null && `Soreness ${s.soreness}`,
          s.stress != null && `Stress ${s.stress}`,
          s.gps_distance_m != null && `Distance ${s.gps_distance_m} m`,
          s.gps_hsr_m != null && `HSR ${s.gps_hsr_m} m`,
        ].filter(Boolean);
        return parts.length ? <p className="mt-1 text-xs text-muted-foreground">{parts.join(" · ")}</p> : null;
      })()}
      {s.comment && <p className="mt-1.5 text-sm text-foreground">{s.comment}</p>}
    </li>
  );
}
