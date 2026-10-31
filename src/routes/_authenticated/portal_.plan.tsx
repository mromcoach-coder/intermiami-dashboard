import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card, Empty, PortalFrame } from "@/components/portal/PortalParts";
import { activePlan, exercisesQuery, myPlansQuery } from "@/lib/portal";
import { PHASES, fmtDate, type Athlete } from "@/lib/data";

const T = "My Plan | Football Rehab & Performance";
const D = "Your prescribed rehabilitation exercises (read-only).";
export const Route = createFileRoute("/_authenticated/portal_/plan")({
  head: () => ({
    meta: [
      { title: T }, { name: "description", content: D },
      { property: "og:title", content: T }, { property: "og:description", content: D },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PortalFrame>{(a) => <Plan a={a} />}</PortalFrame>,
});

function Plan({ a }: { a: Athlete }) {
  const plans = useQuery(myPlansQuery(a.id));
  const plan = activePlan(plans.data ?? []);
  const ex = useQuery({ ...exercisesQuery(plan?.id ?? "none"), enabled: !!plan });
  if (plans.isLoading) return <Empty>Loading…</Empty>;
  if (!plan) return <Empty>No active rehabilitation plan.</Empty>;
  return (
    <>
      <div>
        <h1 className="font-display text-2xl font-extrabold text-foreground">{plan.plan_name || "Rehabilitation plan"}</h1>
        <p className="text-sm text-muted-foreground">
          {PHASES[plan.phase as keyof typeof PHASES] ?? plan.phase}
          {plan.next_review ? ` · Next review ${fmtDate(plan.next_review)}` : ""}
        </p>
      </div>
      {plan.athlete_instructions && (
        <Card title="Instructions">
          <p className="whitespace-pre-line text-base leading-relaxed text-foreground">{plan.athlete_instructions}</p>
        </Card>
      )}
      <Card title="Exercises">
        {ex.isLoading ? (
          <Empty>Loading…</Empty>
        ) : !ex.data?.length ? (
          <Empty>No exercises prescribed yet.</Empty>
        ) : (
          <ol className="space-y-3">
            {ex.data.map((e, i) => (
              <li key={e.id} className="rounded-xl border border-border p-3">
                <p className="font-semibold text-foreground">{i + 1}. {e.name}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {e.sets != null && <Chip>{e.sets} {e.sets === 1 ? "set" : "sets"}</Chip>}
                  {e.reps != null && <Chip>{e.reps} reps</Chip>}
                  {e.duration_minutes != null && <Chip>{e.duration_minutes} min</Chip>}
                </div>
                {e.description && <p className="mt-2 text-base leading-relaxed text-foreground">{e.description}</p>}
                {e.instructions && <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-muted-foreground">{e.instructions}</p>}
              </li>
            ))}
          </ol>
        )}
      </Card>
      <p className="text-xs text-muted-foreground">This plan is set by your staff and can't be changed here.</p>
    </>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-primary px-2.5 py-1 font-semibold text-primary-foreground">{children}</span>;
}
