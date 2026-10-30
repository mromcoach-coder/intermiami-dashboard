import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BarChart3, Download } from "lucide-react";
import { Crest } from "@/components/brand/Crest";
import { useMe } from "@/hooks/useAuth";
import { athletesQuery, sessionsQuery, SESSION_TYPES, type SessionType } from "@/lib/data";
import { surveysQuery, responsesQuery, buildRecords, average, completionRate, inRange, fmtDateTime, MEASURE_LABEL, type MeasureKey } from "@/lib/wellness";
import { PageHead, WEmpty, fmt } from "@/components/wellness/parts";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({
    meta: [
      { title: "Wellness Reports | Football Rehab & Performance" },
      { name: "description", content: "Printable wellness reports with the official crest, exportable as PDF." },
      { property: "og:title", content: "Wellness Reports | Football Rehab & Performance" },
      { property: "og:description", content: "Printable wellness reports exportable as PDF." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const RANGES = [7, 30, 90] as const;
const COLS: MeasureKey[] = ["sleep_quality", "sleep_hours", "fatigue", "soreness", "stress", "mood", "readiness"];

function Page() {
  const { data: me } = useMe();
  const [days, setDays] = useState<(typeof RANGES)[number]>(7);
  const { data: surveys = [] } = useQuery(surveysQuery);
  const { data: responses = [] } = useQuery(responsesQuery);
  const { data: athletes = [] } = useQuery(athletesQuery);
  const { data: allSessions = [] } = useQuery(sessionsQuery);

  if (me && !me.isStaff) return <div className="p-4 md:p-6"><WEmpty>Reports are available to coaching and medical staff only.</WEmpty></div>;

  const now = new Date();
  const from = new Date(now.getTime() - (days - 1) * 86400_000);
  const names = new Map(athletes.map((a) => [a.id, a.full_name]));
  const recs = buildRecords(surveys, responses).filter((r) => inRange(r.submittedAt, from, now));
  const rate = completionRate(surveys.filter((s) => inRange(s.sessions?.starts_at ?? s.created_at, from, now)));
  const byAthlete = [...new Set(recs.map((r) => r.athleteId))]
    .map((id) => ({ id, name: names.get(id) ?? "Unknown", rs: recs.filter((r) => r.athleteId === id) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const pain = recs.filter((r) => r.answers.pain);
  const done = allSessions.filter((x) => x.status === "completed" && inRange(x.starts_at, from, now));
  const training = [...new Set(done.map((x) => x.athlete_id))]
    .map((id) => {
      const l = done.filter((x) => x.athlete_id === id);
      const rpes = l.map((x) => x.rpe).filter((v): v is number => v != null);
      return { id, name: names.get(id) ?? "Unknown", n: l.length, mins: l.reduce((t, x) => t + (x.duration_minutes ?? 0), 0), load: l.reduce((t, x) => t + (x.session_load ?? 0), 0), rpe: rpes.length ? (rpes.reduce((a, b) => a + b, 0) / rpes.length).toFixed(1) : "—" };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const comments = done.filter((x) => x.comment);
  const d = (x: Date) => x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-4 p-4 md:p-6">
      <div className="print:hidden space-y-4">
        <PageHead icon={<BarChart3 className="h-5 w-5" />} title="Reports" text="Wellness report for a chosen period. Export saves it as a PDF." />
        <div className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <button key={r} onClick={() => setDays(r)} className={`min-h-11 rounded-xl px-4 text-sm font-medium ${days === r ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground"}`}>
              Last {r} days
            </button>
          ))}
          <button onClick={() => window.print()} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background">
            <Download className="h-4 w-4" /> Export PDF
          </button>
        </div>
        <p className="text-xs text-muted-foreground">In the print window, choose "Save as PDF" as the destination.</p>
      </div>

      <article id="wellness-report" className="rounded-2xl border border-border bg-card p-4 md:p-6 print:border-0 print:p-0">
        <header className="flex items-center gap-4 border-b border-border pb-4">
          <Crest className="h-16 w-16" />
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Inter Miami CF · Football Rehab & Performance</p>
            <h2 className="font-display text-xl font-bold text-foreground">Wellness Report</h2>
            <p className="text-sm text-muted-foreground">{d(from)} – {d(now)} · Generated {fmtDateTime(now.toISOString())}</p>
          </div>
        </header>

        {recs.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No wellness surveys were submitted in this period.</p>
        ) : (
          <>
            <section className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Surveys submitted" value={String(recs.length)} />
              <Stat label="Athletes" value={String(byAthlete.length)} />
              <Stat label="Completion rate" value={rate == null ? "—" : `${rate}%`} />
              <Stat label="Pain reports" value={String(pain.length)} />
              {COLS.map((m) => <Stat key={m} label={`Avg ${MEASURE_LABEL[m].toLowerCase()}`} value={fmt(average(recs, m))} />)}
            </section>

            <h3 className="mt-6 font-display text-base font-bold text-foreground">By athlete</h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-2">Athlete</th><th className="py-2 pr-2">Surveys</th>
                    {COLS.map((m) => <th key={m} className="py-2 pr-2">{MEASURE_LABEL[m]}</th>)}
                    <th className="py-2">Pain</th>
                  </tr>
                </thead>
                <tbody>
                  {byAthlete.map((a) => (
                    <tr key={a.id} className="border-b border-border break-inside-avoid text-foreground">
                      <td className="py-2 pr-2 font-medium">{a.name}</td><td className="py-2 pr-2">{a.rs.length}</td>
                      {COLS.map((m) => <td key={m} className="py-2 pr-2">{fmt(average(a.rs, m))}</td>)}
                      <td className="py-2">{a.rs.filter((r) => r.answers.pain).length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="mt-6 font-display text-base font-bold text-foreground">Training sessions & load</h3>
            {training.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No completed sessions in this period.</p> : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-muted-foreground"><tr><th className="py-2 pr-2">Athlete</th><th className="py-2 pr-2">Sessions</th><th className="py-2 pr-2">Minutes</th><th className="py-2 pr-2">Avg RPE</th><th className="py-2">Load (min × RPE)</th></tr></thead>
                  <tbody className="divide-y divide-border text-foreground">
                    {training.map((t) => <tr key={t.id}><td className="py-2 pr-2">{t.name}</td><td className="py-2 pr-2">{t.n}</td><td className="py-2 pr-2">{t.mins || "—"}</td><td className="py-2 pr-2">{t.rpe}</td><td className="py-2">{t.load || "—"}</td></tr>)}
                  </tbody>
                </table>
              </div>
            )}
            {comments.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-foreground">
                {comments.map((x) => <li key={x.id}><span className="font-semibold">{names.get(x.athlete_id) ?? "Unknown"}</span> · {d(new Date(x.starts_at))} · {SESSION_TYPES[x.session_type as SessionType]}: {x.comment}</li>)}
              </ul>
            )}

            <h3 className="mt-6 font-display text-base font-bold text-foreground">Pain & discomfort reports</h3>
            {pain.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">None reported.</p> : (
              <ul className="mt-2 space-y-2 text-sm text-foreground">
                {pain.map((r) => (
                  <li key={r.surveyId} className="break-inside-avoid rounded-xl border border-border p-3">
                    <span className="font-medium">{names.get(r.athleteId) ?? "Unknown"}</span> · {fmtDateTime(r.submittedAt)} · {SESSION_TYPES[r.sessionType as SessionType] ?? r.sessionType}
                    <br /><span className="text-muted-foreground">{r.answers.pain_area ?? "Area not given"}{r.answers.pain_comment ? ` — ${r.answers.pain_comment}` : ""}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <p className="mt-6 text-[11px] text-muted-foreground">Confidential — staff only. Self-reported wellness data on a 1–5 scale; not a medical diagnosis.</p>
      </article>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="break-inside-avoid rounded-xl border border-border p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="font-display text-lg font-bold text-foreground">{value}</p>
    </div>
  );
}
