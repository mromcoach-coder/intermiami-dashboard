import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Hourglass } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { useMe } from "@/hooks/useAuth";
import { athletesQuery, SESSION_TYPES, type SessionType } from "@/lib/data";
import { surveysQuery, flagSettingsQuery, surveyStatus, completionRate, fmtDateTime, inRange, type SurveyStatus } from "@/lib/wellness";
import { PageHead, StatusPill, WEmpty, WPanel, WStat } from "@/components/wellness/parts";

const FILTERS = ["open", "pending", "draft", "overdue", "completed", "all"] as const;
type Filter = (typeof FILTERS)[number];

export const Route = createFileRoute("/_authenticated/pending-surveys")({
  validateSearch: (s: Record<string, unknown>): { status: Filter } => ({
    status: FILTERS.includes(s["status"] as Filter) ? (s["status"] as Filter) : "open",
  }),
  head: () => ({
    meta: [
      { title: "Pending Surveys | Football Rehab & Performance" },
      { name: "description", content: "Pending, completed and overdue wellness surveys." },
      { property: "og:title", content: "Pending Surveys | Football Rehab & Performance" },
      { property: "og:description", content: "Pending, completed and overdue wellness surveys." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { status } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: me } = useMe();
  const { data: surveys = [], isLoading } = useQuery(surveysQuery);
  const { data: athletes = [] } = useQuery(athletesQuery);
  const { data: cfg } = useQuery(flagSettingsQuery);
  const now = new Date();
  const hours = cfg?.overdue_hours ?? 24;
  const ath = new Map(athletes.map((a) => [a.id, a]));
  const withStatus = surveys.map((s) => ({ s, st: surveyStatus(s, now, hours) as SurveyStatus }));
  const shown = withStatus.filter(({ st }) =>
    status === "all" ? true : status === "open" ? st !== "completed" : st === status,
  );
  const count = (k: SurveyStatus) => withStatus.filter((x) => x.st === k).length;
  const weekAgo = new Date(now.getTime() - 6 * 86400_000);
  const last7 = surveys.filter((s) => inRange(s.sessions?.starts_at ?? s.created_at, weekAgo, now));
  const rate = completionRate(surveys);
  const rate7 = completionRate(last7);

  const perAthlete = me?.isStaff
    ? [...new Set(surveys.map((s) => s.athlete_id))].map((id) => {
        const list = surveys.filter((s) => s.athlete_id === id);
        return { id, total: list.length, rate: completionRate(list) ?? 0 };
      }).sort((a, b) => a.rate - b.rate)
    : [];

  return (
    <section className="space-y-4">
      <PageHead icon={<Hourglass className="h-5 w-5" />} title="Pending Surveys"
        text={`A survey becomes overdue ${hours} hours after its session starts.`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <WStat label="Pending" value={String(count("pending") + count("draft"))} hint={count("draft") ? `${count("draft")} saved as draft` : undefined} />
        <WStat label="Overdue" value={String(count("overdue"))} />
        <WStat label="Completed" value={String(count("completed"))} />
        <WStat label="Completion rate" value={rate == null ? "—" : `${rate}%`} hint={rate7 == null ? "No surveys in the last 7 days" : `Last 7 days: ${rate7}% (${last7.length} surveys)`} />
      </div>

      <WPanel title="Surveys" action={
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => navigate({ search: { status: f } })}
              className={`min-h-9 rounded-full px-3 text-xs font-medium capitalize ${status === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {f === "open" ? "Not completed" : f}
            </button>
          ))}
        </div>
      }>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : shown.length === 0 ? (
          <WEmpty>No surveys in this list. Surveys are created when a session is marked completed.</WEmpty>
        ) : (
          <ul className="divide-y divide-border">
            {shown.map(({ s, st }) => {
              const a = ath.get(s.athlete_id);
              return (
                <li key={s.id}>
                  <Link to="/wellness/$surveyId" params={{ surveyId: s.id }} className="flex min-h-14 items-center gap-3 py-2.5">
                    <Avatar name={a?.full_name ?? "Athlete"} photoUrl={a?.photo_url} className="h-10 w-10 text-xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{a?.full_name ?? "Athlete"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {SESSION_TYPES[s.sessions?.session_type as SessionType] ?? "Session"} · {s.sessions ? fmtDateTime(s.sessions.starts_at) : ""}
                        {s.recorded_by_staff ? " · recorded by staff" : ""}
                      </p>
                    </div>
                    <StatusPill status={st} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </WPanel>

      {me?.isStaff && (
        <WPanel title="Completion by athlete" subtitle="Lowest completion first. All surveys to date.">
          {perAthlete.length === 0 ? <WEmpty>No surveys yet.</WEmpty> : (
            <ul className="divide-y divide-border text-sm">
              {perAthlete.map((p) => {
                const a = ath.get(p.id);
                return (
                  <li key={p.id} className="flex items-center gap-3 py-2">
                    <Avatar name={a?.full_name ?? "Athlete"} photoUrl={a?.photo_url} className="h-9 w-9 text-xs" />
                    <span className="min-w-0 flex-1 truncate">{a?.full_name}</span>
                    <span className="text-xs text-muted-foreground">{p.total} surveys</span>
                    <span className="w-12 text-right font-semibold">{p.rate}%</span>
                  </li>
                );
              })}
            </ul>
          )}
        </WPanel>
      )}
    </section>
  );
}
