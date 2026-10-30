import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/components/AppShell";
import { Card, Empty, PortalFrame, SessionRow } from "@/components/portal/PortalParts";
import { activePlan, myPlansQuery, mySessionsQuery, splitSessions } from "@/lib/portal";
import { PHASES, PLAN_STATUS, fmtDate, type Athlete } from "@/lib/data";

const T = "My Portal | Football Rehab & Performance";
const D = "Your rehabilitation phase, plan and upcoming sessions.";
export const Route = createFileRoute("/_authenticated/portal")({
  head: () => ({
    meta: [
      { title: T }, { name: "description", content: D },
      { property: "og:title", content: T }, { property: "og:description", content: D },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PortalFrame>{(a) => <Home a={a} />}</PortalFrame>,
});

function Home({ a }: { a: Athlete }) {
  const plans = useQuery(myPlansQuery(a.id));
  const sessions = useQuery(mySessionsQuery(a.id));
  const plan = activePlan(plans.data ?? []);
  const { upcoming, history, attendance } = splitSessions(sessions.data ?? []);
  const first = a.full_name.split(" ")[0];
  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl bg-sidebar p-4 text-sidebar-foreground">
        <Avatar name={a.full_name} photoUrl={a.photo_url} className="h-14 w-14 text-sm" />
        <div>
          <p className="text-sm text-sidebar-foreground/70">Welcome back</p>
          <h1 className="font-display text-xl font-extrabold">{first}</h1>
        </div>
      </div>

      <Card title="Current rehabilitation">
        {plan ? (
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-foreground">{plan.plan_name || "Rehabilitation plan"}</p>
            <p className="text-muted-foreground">Phase: {PHASES[plan.phase as keyof typeof PHASES] ?? plan.phase}</p>
            <p className="text-muted-foreground">Progress: {PLAN_STATUS[plan.status as keyof typeof PLAN_STATUS] ?? plan.status}</p>
            {plan.next_review && <p className="text-muted-foreground">Next review: {fmtDate(plan.next_review)}</p>}
            <Link to="/portal/plan" className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground">View my plan</Link>
          </div>
        ) : (
          <Empty>No active rehabilitation plan.</Empty>
        )}
      </Card>

      <Card title="Upcoming sessions">
        {upcoming.length ? <ul className="space-y-2">{upcoming.slice(0, 3).map((s) => <SessionRow key={s.id} s={s} />)}</ul> : <Empty>No upcoming sessions.</Empty>}
      </Card>

      <Card title="Recent sessions">
        {attendance !== null && <p className="mb-2 text-sm text-muted-foreground">Attendance: {attendance}%</p>}
        {history.length ? <ul className="space-y-2">{history.slice(0, 3).map((s) => <SessionRow key={s.id} s={s} />)}</ul> : <Empty>No past sessions yet.</Empty>}
        <Link to="/portal/sessions" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline">Full schedule</Link>
      </Card>
    </>
  );
}
