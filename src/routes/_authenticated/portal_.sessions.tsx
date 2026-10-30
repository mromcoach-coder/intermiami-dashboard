import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card, Empty, PortalFrame, SessionRow } from "@/components/portal/PortalParts";
import { mySessionsQuery, splitSessions } from "@/lib/portal";
import type { Athlete } from "@/lib/data";

const T = "My Sessions | Football Rehab & Performance";
const D = "Your upcoming sessions and attendance history.";
export const Route = createFileRoute("/_authenticated/portal_/sessions")({
  head: () => ({
    meta: [
      { title: T }, { name: "description", content: D },
      { property: "og:title", content: T }, { property: "og:description", content: D },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PortalFrame>{(a) => <Sessions a={a} />}</PortalFrame>,
});

function Sessions({ a }: { a: Athlete }) {
  const q = useQuery(mySessionsQuery(a.id));
  if (q.isLoading) return <Empty>Loading…</Empty>;
  const { upcoming, history, attendance } = splitSessions(q.data ?? []);
  return (
    <>
      <h1 className="font-display text-2xl font-extrabold text-foreground">My sessions</h1>
      <Card title="Upcoming">
        {upcoming.length ? <ul className="space-y-2">{upcoming.map((s) => <SessionRow key={s.id} s={s} />)}</ul> : <Empty>No upcoming sessions.</Empty>}
      </Card>
      <Card title="Attendance history">
        {attendance !== null && <p className="mb-2 text-sm text-muted-foreground">Attended {attendance}% of completed or missed sessions.</p>}
        {history.length ? <ul className="space-y-2">{history.map((s) => <SessionRow key={s.id} s={s} />)}</ul> : <Empty>No past sessions yet.</Empty>}
      </Card>
      <p className="text-xs text-muted-foreground">Sessions are booked and changed by staff only.</p>
    </>
  );
}
