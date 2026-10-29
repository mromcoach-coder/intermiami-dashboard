import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SmilePlus, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { useMe } from "@/hooks/useAuth";
import { athletesQuery, SESSION_TYPES, type SessionType } from "@/lib/data";
import { surveysQuery, flagSettingsQuery, surveyStatus, fmtDateTime, responsesQuery, buildRecords } from "@/lib/wellness";
import { PageHead, StatusPill, WEmpty, WPanel, fmt } from "@/components/wellness/parts";

export const Route = createFileRoute("/_authenticated/wellness")({
  head: () => ({
    meta: [
      { title: "Wellness Check | Football Rehab & Performance" },
      { name: "description", content: "Complete post-session wellness surveys." },
      { property: "og:title", content: "Wellness Check | Football Rehab & Performance" },
      { property: "og:description", content: "Complete post-session wellness surveys." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { data: me } = useMe();
  const { data: surveys = [], isLoading } = useQuery(surveysQuery);
  const { data: responses = [] } = useQuery(responsesQuery);
  const { data: athletes = [] } = useQuery(athletesQuery);
  const { data: cfg } = useQuery(flagSettingsQuery);
  const now = new Date();
  const hours = cfg?.overdue_hours ?? 24;
  const ath = new Map(athletes.map((a) => [a.id, a]));
  const open = surveys.filter((s) => s.status !== "submitted");
  const history = buildRecords(surveys, responses).reverse();
  const staff = !!me?.isStaff;

  return (
    <section className="space-y-4">
      <PageHead
        icon={<SmilePlus className="h-5 w-5" />}
        title="Wellness Check"
        text={staff ? "Record a survey only when the athlete has given you the answers." : "Answer a short survey after each session. About 30–60 seconds."}
      />
      <WPanel title={staff ? "Surveys waiting for answers" : "Your surveys to complete"}>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : open.length === 0 ? (
          <WEmpty>{staff ? "No surveys waiting. A survey appears when a session is marked completed." : "Nothing to complete right now."}</WEmpty>
        ) : (
          <ul className="divide-y divide-border">
            {open.map((s) => {
              const a = ath.get(s.athlete_id);
              return (
                <li key={s.id}>
                  <Link to="/wellness/$surveyId" params={{ surveyId: s.id }} className="flex min-h-14 items-center gap-3 py-3">
                    <Avatar name={a?.full_name ?? "Athlete"} photoUrl={a?.photo_url} className="h-11 w-11 text-xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{a?.full_name ?? "Athlete"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {SESSION_TYPES[s.sessions?.session_type as SessionType] ?? "Session"} · {s.sessions ? fmtDateTime(s.sessions.starts_at) : ""}
                      </p>
                    </div>
                    <StatusPill status={surveyStatus(s, now, hours)} />
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </WPanel>
      {!staff && (
        <WPanel title="Your submitted surveys" action={<Link to="/wellness-analytics" search={{ range: "28" }} className="text-sm font-medium text-primary-strong">See trends</Link>}>
          {history.length === 0 ? <WEmpty>You haven't submitted any surveys yet.</WEmpty> : (
            <ul className="divide-y divide-border text-sm">
              {history.slice(0, 20).map((r) => (
                <li key={r.surveyId} className="py-2.5">
                  <p className="font-medium text-foreground">{SESSION_TYPES[r.sessionType as SessionType] ?? "Session"} · {fmtDateTime(r.submittedAt)}</p>
                  <p className="text-xs text-muted-foreground">
                    Sleep {fmt(r.answers.sleep_quality ?? null, 0)}/5 · {fmt(r.answers.sleep_hours ?? null)}h · Fatigue {fmt(r.answers.fatigue ?? null, 0)} · Soreness {fmt(r.answers.soreness ?? null, 0)} · Readiness {fmt(r.answers.readiness ?? null, 0)}{r.answers.pain ? " · Pain reported" : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </WPanel>
      )}
    </section>
  );
}
