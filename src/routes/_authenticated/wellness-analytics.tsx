import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { LineChart as LineIcon } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { athletesQuery, plansQuery, PHASES, fmtDate } from "@/lib/data";
import {
  surveysQuery, responsesQuery, flagsQuery, flagSettingsQuery, buildRecords, dailySeries, weeklySeries, completionSeries,
  groupComparison, average, inRange, repeatedlyMissed, MEASURES, MEASURE_LABEL, SESSION_GROUP, SESSION_GROUPS, FLAG_LABEL,
  MIN_GROUP_SAMPLE, fmtDateTime, fmtDay, type MeasureKey, type FlagSettings,
} from "@/lib/wellness";
import { PageHead, WEmpty, WPanel, fmt } from "@/components/wellness/parts";
import { TrendChart, CountBars } from "@/components/wellness/charts";

type Range = "7" | "28" | "90" | "custom";
type Search = { range: Range; from?: string | undefined; to?: string | undefined; athlete?: string | undefined; group?: string | undefined; phase?: string | undefined };

export const Route = createFileRoute("/_authenticated/wellness-analytics")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const str = (k: string) => (typeof s[k] === "string" && s[k] ? (s[k] as string) : undefined);
    const range = (["7", "28", "90", "custom"] as const).includes(String(s["range"]) as Range) ? (String(s["range"]) as Range) : "28";
    return { range, from: str("from"), to: str("to"), athlete: str("athlete"), group: str("group"), phase: str("phase") };
  },
  head: () => ({
    meta: [
      { title: "Wellness Analytics | Football Rehab & Performance" },
      { name: "description", content: "Athlete and squad wellness and readiness trends." },
      { property: "og:title", content: "Wellness Analytics | Football Rehab & Performance" },
      { property: "og:description", content: "Athlete and squad wellness and readiness trends." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function rangeDates(s: Search): [Date, Date] {
  const to = s.range === "custom" && s.to ? new Date(`${s.to}T23:59:59`) : new Date();
  if (s.range === "custom" && s.from) return [new Date(`${s.from}T00:00:00`), to];
  const days = s.range === "custom" ? 28 : Number(s.range);
  return [new Date(to.getTime() - (days - 1) * 86400_000), to];
}

const SCALE_DOMAIN: [number, number] = [1, 5];

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Partial<Search>) => navigate({ search: (p: Search) => ({ ...p, ...patch }) });
  const { data: me } = useMe();
  const staff = !!me?.isStaff;
  const wellnessStaff = !!me?.roles.some((r) => r === "physio" || r === "sc_coach");
  const { data: surveys = [] } = useQuery(surveysQuery);
  const { data: responses = [] } = useQuery(responsesQuery);
  const { data: athletes = [] } = useQuery(athletesQuery);
  const { data: plans = [] } = useQuery({ ...plansQuery, enabled: staff });

  const [from, to] = rangeDates(search);
  const spanMs = to.getTime() - from.getTime();
  const prevFrom = new Date(from.getTime() - spanMs - 86400_000);
  const prevTo = new Date(from.getTime() - 86400_000);
  const all = buildRecords(surveys, responses);
  const inPeriod = all.filter((r) => inRange(r.submittedAt, from, to));
  const inPrev = all.filter((r) => inRange(r.submittedAt, prevFrom, prevTo));

  const athleteIds = [...new Set(all.map((r) => r.athleteId))];
  const selected = staff ? search.athlete ?? athleteIds[0] : all[0]?.athleteId;
  const athlete = athletes.find((a) => a.id === selected);
  const mine = inPeriod.filter((r) => r.athleteId === selected);
  const ind = mine.map((r) => ({ day: r.submittedAt, ...r.answers }));

  const phaseOf = new Map<string, string>();
  for (const p of plans) if (p.status !== "completed") phaseOf.set(p.athlete_id, p.phase);
  const analysed = inPeriod.filter((r) =>
    (!search.group || SESSION_GROUP[r.sessionType] === search.group) && (!search.phase || phaseOf.get(r.athleteId) === search.phase));

  return (
    <section className="space-y-4">
      <PageHead crest icon={<LineIcon className="h-5 w-5" />} title="Wellness Analytics" text="Trends from submitted surveys only. Review flags are prompts for staff, not diagnoses." />

      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-border bg-card p-3">
        {(["7", "28", "90", "custom"] as const).map((r) => (
          <button key={r} onClick={() => set({ range: r })}
            className={`min-h-11 rounded-xl px-4 text-sm font-medium ${search.range === r ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {r === "custom" ? "Custom" : `Last ${r} days`}
          </button>
        ))}
        {search.range === "custom" && (
          <div className="flex flex-wrap gap-2">
            <label className="text-xs text-muted-foreground">From<input type="date" value={search.from ?? ""} max={search.to} onChange={(e) => set({ from: e.target.value })} className="ml-1 min-h-11 rounded-xl border border-border bg-background px-2 text-sm text-foreground" /></label>
            <label className="text-xs text-muted-foreground">To<input type="date" value={search.to ?? ""} min={search.from} onChange={(e) => set({ to: e.target.value })} className="ml-1 min-h-11 rounded-xl border border-border bg-background px-2 text-sm text-foreground" /></label>
          </div>
        )}
        <p className="w-full text-xs text-muted-foreground">{fmtDate(from)} – {fmtDate(to)} · {inPeriod.length} submitted surveys</p>
      </div>

      {/* A. Individual */}
      <WPanel title={staff ? "Individual athlete trends" : "Your wellness trends"} action={staff && (
        <select aria-label="Select athlete" value={selected ?? ""} onChange={(e) => set({ athlete: e.target.value })} className="min-h-11 max-w-[14rem] rounded-xl border border-border bg-background px-3 text-sm">
          {athleteIds.length === 0 && <option value="">No athletes with surveys</option>}
          {athleteIds.map((id) => <option key={id} value={id}>{athletes.find((a) => a.id === id)?.full_name ?? "Athlete"}</option>)}
        </select>
      )}>
        {athlete && (
          <div className="mb-4 flex items-center gap-3">
            <Avatar name={athlete.full_name} photoUrl={athlete.photo_url} className="h-12 w-12 text-sm" />
            <div><p className="font-semibold text-foreground">{athlete.full_name}</p><p className="text-xs text-muted-foreground">{mine.length} surveys in this period</p></div>
          </div>
        )}
        {mine.length === 0 ? <WEmpty>No submitted surveys in this period.</WEmpty> : (
          <div className="grid gap-4 md:grid-cols-2">
            <Chart title="Sleep quality over time" data={ind} series={["sleep_quality"]} domain={SCALE_DOMAIN} />
            <Chart title="Sleep duration over time" data={ind} series={["sleep_hours"]} yLabel="Hours" />
            <Chart title="Fatigue over time" data={ind} series={["fatigue"]} domain={SCALE_DOMAIN} />
            <Chart title="Muscle soreness over time" data={ind} series={["soreness"]} domain={SCALE_DOMAIN} />
            <Chart title="Stress and mood over time" data={ind} series={["stress", "mood"]} domain={SCALE_DOMAIN} />
            <Chart title="Recovery / readiness over time" data={ind} series={["readiness"]} domain={SCALE_DOMAIN} />
          </div>
        )}
      </WPanel>

      {staff && <SquadSection records={inPeriod} prev={inPrev} from={from} to={to} prevFrom={prevFrom} prevTo={prevTo} surveys={surveys} />}

      {staff && (
        <WPanel title="Wellness by session type" subtitle={`Averages after each kind of session. A group is only shown with at least ${MIN_GROUP_SAMPLE} surveys.`} action={
          <div className="flex flex-wrap gap-2">
            <select aria-label="Session type" value={search.group ?? ""} onChange={(e) => set({ group: e.target.value || undefined })} className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm">
              <option value="">All session types</option>
              {SESSION_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <select aria-label="Rehabilitation phase" value={search.phase ?? ""} onChange={(e) => set({ phase: e.target.value || undefined })} className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm">
              <option value="">All phases</option>
              {Object.entries(PHASES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        }>
          <ComparisonTable rows={groupComparison(analysed)} firstLabel="Session type" />
        </WPanel>
      )}

      {wellnessStaff && <FlagsSection surveys={surveys} />}
    </section>
  );
}

function Chart({ title, data, series, domain, yLabel }: { title: string; data: Record<string, unknown>[]; series: MeasureKey[]; domain?: [number, number]; yLabel?: string }) {
  return (
    <figure className="min-w-0 rounded-xl border border-border p-3">
      <figcaption className="mb-2 text-sm font-semibold text-foreground">{title}</figcaption>
      <TrendChart data={data} series={series.map((k) => ({ key: k, label: MEASURE_LABEL[k] }))} yDomain={domain} yLabel={yLabel ?? (domain ? "Score (1–5)" : undefined)} />
    </figure>
  );
}

function ComparisonTable({ rows, firstLabel }: { rows: Record<string, number | string | boolean | null>[]; firstLabel: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead><tr className="text-left text-xs text-muted-foreground">
          <th className="py-2 pr-2">{firstLabel}</th><th className="py-2 pr-2">n</th>
          {MEASURES.map((m) => <th key={m} className="py-2 pr-2">{MEASURE_LABEL[m]}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={String(r['group'])}>
              <td className="py-2 pr-2 font-medium">{String(r['group'])}</td>
              <td className="py-2 pr-2">{String(r['n'])}</td>
              {r['enough'] === false
                ? <td colSpan={MEASURES.length} className="py-2 text-xs text-muted-foreground">Not enough data (needs {MIN_GROUP_SAMPLE})</td>
                : MEASURES.map((m) => <td key={m} className="py-2 pr-2">{fmt(r[m] as number | null, 2)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SquadSection({ records, prev, from, to, prevFrom, prevTo, surveys }: {
  records: ReturnType<typeof buildRecords>; prev: ReturnType<typeof buildRecords>; from: Date; to: Date; prevFrom: Date; prevTo: Date; surveys: Parameters<typeof completionSeries>[0];
}) {
  const [measure, setMeasure] = useState<MeasureKey>("readiness");
  const daily = dailySeries(records, from, to);
  const weekly = weeklySeries(records);
  const completion = completionSeries(surveys, from, to);
  return (
    <WPanel title="Squad wellness trends" subtitle="Daily and weekly squad averages from submitted surveys.">
      {records.length === 0 ? <WEmpty>No submitted surveys in this period.</WEmpty> : (
        <div className="space-y-4">
          <figure className="rounded-xl border border-border p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <figcaption className="text-sm font-semibold text-foreground">Daily squad average — {MEASURE_LABEL[measure]}</figcaption>
              <select aria-label="Measure" value={measure} onChange={(e) => setMeasure(e.target.value as MeasureKey)} className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm">
                {MEASURES.map((m) => <option key={m} value={m}>{MEASURE_LABEL[m]}</option>)}
              </select>
            </div>
            <TrendChart data={daily} series={[{ key: measure, label: MEASURE_LABEL[measure] }]} yDomain={measure === "sleep_hours" ? undefined : SCALE_DOMAIN} yLabel={measure === "sleep_hours" ? "Hours" : "Score (1–5)"} />
          </figure>
          <div className="grid gap-4 md:grid-cols-2">
            <figure className="rounded-xl border border-border p-3">
              <figcaption className="mb-2 text-sm font-semibold text-foreground">Athletes reporting pain or discomfort per day</figcaption>
              <CountBars data={daily} dataKey="pain" label="Athletes" yLabel="Athletes" />
            </figure>
            <figure className="rounded-xl border border-border p-3">
              <figcaption className="mb-2 text-sm font-semibold text-foreground">Survey completion rate per session day</figcaption>
              <TrendChart data={completion} series={[{ key: "rate", label: "Completion %" }]} yDomain={[0, 100]} yLabel="%" />
            </figure>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">Weekly averages (weeks start Monday)</p>
            <ComparisonTable rows={weekly.map((w) => ({ ...w, group: `Week of ${fmtDay(String(w['week']))}` }))} firstLabel="Week" />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">This period vs previous period ({fmtDate(prevFrom)} – {fmtDate(prevTo)})</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2">Measure</th><th>Current (n={records.length})</th><th>Previous (n={prev.length})</th><th>Change</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {MEASURES.map((m) => {
                    const c = average(records, m), p = average(prev, m);
                    return <tr key={m}><td className="py-2">{MEASURE_LABEL[m]}</td><td>{fmt(c, 2)}</td><td>{fmt(p, 2)}</td><td>{c != null && p != null ? `${c - p >= 0 ? "+" : ""}${(c - p).toFixed(2)}` : "—"}</td></tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </WPanel>
  );
}

function FlagsSection({ surveys }: { surveys: Parameters<typeof repeatedlyMissed>[0] }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const isPhysio = !!me?.roles.includes("physio");
  const { data: flags = [] } = useQuery(flagsQuery);
  const { data: responses = [] } = useQuery(responsesQuery);
  const { data: athletes = [] } = useQuery(athletesQuery);
  const { data: cfg } = useQuery(flagSettingsQuery);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const ath = new Map(athletes.map((a) => [a.id, a]));
  const missed = cfg ? repeatedlyMissed(surveys, new Date(), cfg.overdue_hours, cfg.missed_surveys) : [];

  const review = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "reviewed" | "dismissed" }) => {
      const { error } = await supabase.from("wellness_review_flags").update({ status, review_note: notes[id]?.trim() || null }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["wellness", "flags"] }); toast.success("Flag updated"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const open = flags.filter((f) => f.status === "open");
  return (
    <WPanel title="Review flags" subtitle="Prompts for physio and performance staff to check in. Not a diagnosis. Nothing is changed automatically.">
      {cfg && <SettingsEditor cfg={cfg} />}
      <div className="mt-4 space-y-3">
        {open.length === 0 && missed.length === 0 ? <WEmpty>No open review flags.</WEmpty> : null}
        {open.map((f) => {
          const a = ath.get(f.athlete_id);
          const ans = responses.filter((r) => r.survey_id === f.survey_id);
          const d = f.details as Record<string, unknown>;
          return (
            <div key={f.id} className="rounded-xl border border-border p-3">
              <div className="flex items-center gap-3">
                <Avatar name={a?.full_name ?? "Athlete"} photoUrl={a?.photo_url} className="h-10 w-10 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{a?.full_name}</p>
                  <p className="text-xs text-primary-strong">{FLAG_LABEL[f.flag_type]} · {fmtDateTime(f.created_at)}</p>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {"baseline" in d && `Score ${String(d['value'])} vs own average ${String(d['baseline'])} over last ${String(d['baseline_surveys'])} surveys (flag at +${String(d['threshold'])}). `}
                {"values" in d && `Last ${String(d['surveys'])} scores, oldest first: ${(d['values'] as number[]).join(" → ")}. `}
              </p>
              <p className="mt-1 text-xs text-foreground">
                Answers: {ans.filter((r) => r.question !== "pain_comment").map((r) => `${r.question.replace("_", " ")} ${r.value_numeric ?? r.value_text}`).join(" · ")}
                {ans.find((r) => r.question === "pain_comment") && <><br />Comment: “{ans.find((r) => r.question === "pain_comment")?.value_text}”</>}
              </p>
              {isPhysio && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <input aria-label="Follow-up note" placeholder="Follow-up note (optional)" maxLength={1000} value={notes[f.id] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [f.id]: e.target.value }))} className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm" />
                  <button onClick={() => review.mutate({ id: f.id, status: "reviewed" })} className="min-h-11 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground">Mark reviewed</button>
                  <button onClick={() => review.mutate({ id: f.id, status: "dismissed" })} className="min-h-11 rounded-xl border border-border px-4 text-sm">Dismiss</button>
                </div>
              )}
            </div>
          );
        })}
        {missed.map((m) => {
          const a = ath.get(m.athleteId);
          return (
            <div key={m.athleteId} className="flex items-center gap-3 rounded-xl border border-border p-3">
              <Avatar name={a?.full_name ?? "Athlete"} photoUrl={a?.photo_url} className="h-10 w-10 text-xs" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{a?.full_name}</p>
                <p className="text-xs text-primary-strong">{FLAG_LABEL['missed_surveys']}</p>
                <p className="text-xs text-muted-foreground">Overdue: {m.dates.map((d) => fmtDate(d)).join(", ")}</p>
              </div>
            </div>
          );
        })}
      </div>
    </WPanel>
  );
}

function SettingsEditor({ cfg }: { cfg: FlagSettings }) {
  const qc = useQueryClient();
  const [v, setV] = useState(cfg);
  const [open, setOpen] = useState(false);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("wellness_flag_settings").update({
        baseline_surveys: v.baseline_surveys, fatigue_rise: v.fatigue_rise, soreness_rise: v.soreness_rise,
        decline_surveys: v.decline_surveys, missed_surveys: v.missed_surveys, overdue_hours: v.overdue_hours, updated_at: new Date().toISOString(),
      }).eq("id", true);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["wellness", "settings"] }); toast.success("Thresholds saved"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const fields: [keyof FlagSettings, string, number, number, number][] = [
    ["baseline_surveys", "Surveys used for own baseline", 2, 30, 1],
    ["fatigue_rise", "Flag fatigue this far above baseline", 0.5, 4, 0.5],
    ["soreness_rise", "Flag soreness this far above baseline", 0.5, 4, 0.5],
    ["decline_surveys", "Declining readiness/sleep over this many surveys", 2, 10, 1],
    ["missed_surveys", "Flag after this many missed surveys in a row", 1, 10, 1],
    ["overdue_hours", "Survey overdue after (hours)", 1, 168, 1],
  ];
  return (
    <div className="rounded-xl bg-muted p-3 text-sm">
      <button onClick={() => setOpen((o) => !o)} className="min-h-11 font-medium text-foreground">{open ? "Hide" : "Show"} flag thresholds</button>
      {!open && <p className="text-xs text-muted-foreground">Own baseline {cfg.baseline_surveys} surveys · fatigue/soreness +{cfg.fatigue_rise}/+{cfg.soreness_rise} · decline over {cfg.decline_surveys} · missed {cfg.missed_surveys} in a row · overdue after {cfg.overdue_hours}h. Pain reports are always flagged.</p>}
      {open && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {fields.map(([k, label, min, max, step]) => (
            <label key={k} className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              {label}
              <input type="number" min={min} max={max} step={step} value={Number(v[k])} onChange={(e) => setV((x) => ({ ...x, [k]: Number(e.target.value) }))} className="min-h-11 w-20 rounded-lg border border-border bg-background px-2 text-sm text-foreground" />
            </label>
          ))}
          <button onClick={() => save.mutate()} disabled={save.isPending} className="min-h-11 rounded-xl bg-primary px-4 font-medium text-primary-foreground sm:col-span-2">Save thresholds</button>
        </div>
      )}
    </div>
  );
}
