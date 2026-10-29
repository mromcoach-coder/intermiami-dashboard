import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMe } from "@/hooks/useAuth";
import { surveysQuery, responsesQuery, flagSettingsQuery, buildRecords, average, surveyStatus, completionRate, dayKey, inRange } from "@/lib/wellness";
import { WStat, fmt } from "./parts";

/** Wellness & Readiness block on the dashboard. Every number comes from submitted surveys. */
export function WellnessSummary() {
  const { data: me } = useMe();
  const { data: surveys = [] } = useQuery(surveysQuery);
  const { data: responses = [] } = useQuery(responsesQuery);
  const { data: cfg } = useQuery(flagSettingsQuery);
  const now = new Date();
  const today = dayKey(now);
  const records = buildRecords(surveys, responses);
  const todayRecs = records.filter((r) => dayKey(r.submittedAt) === today);
  const weekAgo = new Date(now.getTime() - 6 * 86400_000);
  const week = records.filter((r) => inRange(r.submittedAt, weekAgo, now));
  const open = surveys.filter((s) => s.status !== "submitted");
  const overdue = open.filter((s) => surveyStatus(s, now, cfg?.overdue_hours ?? 24) === "overdue").length;
  const rate = completionRate(surveys.filter((s) => inRange(s.sessions?.starts_at ?? s.created_at, weekAgo, now)));
  const painAthletes = new Set(week.filter((r) => r.answers.pain).map((r) => r.athleteId)).size;

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-foreground">Wellness & Readiness</h2>
          <p className="text-xs text-muted-foreground">Averages from surveys submitted in the last 7 days. Scale 1–5.</p>
        </div>
        <Link to="/wellness-analytics" search={{ range: "7" }} className="text-sm font-medium text-primary-strong">Open analytics</Link>
      </div>
      {!me?.isStaff && open.length > 0 && (
        <Link to="/wellness" className="mt-3 flex min-h-12 items-center justify-between rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
          You have {open.length} wellness survey{open.length > 1 ? "s" : ""} to complete <span>Start →</span>
        </Link>
      )}
      {records.length === 0 && surveys.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          No wellness surveys yet. A survey is created for the athlete when a session is marked completed.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <WStat label="Surveys completed today" value={String(todayRecs.length)} />
          <WStat label="Surveys pending" value={String(open.length)} hint={overdue ? `${overdue} overdue` : undefined} />
          <WStat label="Completion rate (7 days)" value={rate == null ? "—" : `${rate}%`} />
          <WStat label="Average fatigue" value={fmt(average(week, "fatigue"))} hint={`n = ${week.length}`} />
          <WStat label="Average muscle soreness" value={fmt(average(week, "soreness"))} />
          <WStat label="Average sleep quality" value={fmt(average(week, "sleep_quality"))} />
          <WStat label="Average recovery / readiness" value={fmt(average(week, "readiness"))} />
          <WStat label="Athletes reporting pain" value={String(painAthletes)} hint="Last 7 days" />
        </div>
      )}
    </section>
  );
}
