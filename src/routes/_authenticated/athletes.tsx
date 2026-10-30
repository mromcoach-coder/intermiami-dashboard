import { Crest } from "@/components/brand/Crest";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { AthleteDialog } from "@/components/athletes/AthleteDialog";
import { useMe } from "@/hooks/useAuth";
import { allAthletesQuery, athleteHealth, injuriesQuery, PHASES, plansQuery, ROSTER_STATUS } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/athletes")({
  head: () => ({
    meta: [
      { title: "Athlete Management | Football Rehab & Performance" },
      { name: "description", content: "Athlete directory with search, filters and profiles." },
      { property: "og:title", content: "Athlete Management | Football Rehab & Performance" },
      { property: "og:description", content: "Athlete directory with search, filters and profiles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

type Sort = "name" | "number" | "code" | "position";

function Page() {
  const { data: me } = useMe();
  const isStaff = !!me?.isStaff;
  const { data = [], isLoading } = useQuery(allAthletesQuery);
  const { data: injuries = [] } = useQuery(injuriesQuery);
  const { data: plans = [] } = useQuery(plansQuery);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("current");
  const [injury, setInjury] = useState("all");
  const [phase, setPhase] = useState("all");
  const [sort, setSort] = useState<Sort>("name");
  const [creating, setCreating] = useState(false);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data
      .map((a) => ({ a, ...athleteHealth(a.id, injuries, plans) }))
      .filter(({ a, injured, phase: ph }) => {
        if (status === "current" && a.archived) return false;
        if (status === "archived" && !a.archived) return false;
        if (status in ROSTER_STATUS && (a.archived || a.roster_status !== status)) return false;
        if (injury === "injured" && !injured) return false;
        if (injury === "available" && injured) return false;
        if (phase === "none" && ph) return false;
        if (phase !== "all" && phase !== "none" && ph !== phase) return false;
        if (!s) return true;
        return [a.full_name, a.athlete_code, a.position, a.team, a.sport, a.jersey_number?.toString()].some((v) => v?.toLowerCase().includes(s));
      })
      .sort((x, y) => {
        if (sort === "number") return (x.a.jersey_number ?? 999) - (y.a.jersey_number ?? 999);
        if (sort === "code") return x.a.athlete_code.localeCompare(y.a.athlete_code);
        if (sort === "position") return (x.a.position ?? "~").localeCompare(y.a.position ?? "~");
        return x.a.full_name.localeCompare(y.a.full_name);
      });
  }, [data, injuries, plans, q, status, injury, phase, sort]);

  const sel = "h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground";

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Crest className="h-10 w-10 md:h-12 md:w-12" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-bold text-foreground">Athlete Management</h1>
          <p className="text-sm text-muted-foreground">{isStaff ? "Directory of all athlete profiles." : "Your athlete profile."}</p>
        </div>
        {isStaff && (
          <button onClick={() => setCreating(true)} className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
            <Plus className="h-4 w-4" /> Create athlete
          </button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <label className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID, position…" aria-label="Search athletes" className={`${sel} w-full pl-9`} />
        </label>
        <select aria-label="Status" className={sel} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="current">Current (not archived)</option>
          {Object.entries(ROSTER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          <option value="archived">Archived</option>
          <option value="all">All records</option>
        </select>
        <select aria-label="Injury status" className={sel} value={injury} onChange={(e) => setInjury(e.target.value)}>
          <option value="all">Any injury status</option>
          <option value="injured">Injured</option>
          <option value="available">No active injury</option>
        </select>
        <select aria-label="Rehabilitation phase" className={sel} value={phase} onChange={(e) => setPhase(e.target.value)}>
          <option value="all">Any rehab phase</option>
          {Object.entries(PHASES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          <option value="none">No active plan</option>
        </select>
        <select aria-label="Sort by" className={sel} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="name">Sort: Name</option>
          <option value="number">Sort: Number</option>
          <option value="code">Sort: Athlete ID</option>
          <option value="position">Sort: Position</option>
        </select>
      </div>

      <p className="text-xs text-muted-foreground">{rows.length} athlete{rows.length === 1 ? "" : "s"}</p>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No athletes match these filters.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map(({ a, injured, phase: ph }) => (
            <li key={a.id}>
              <Link to="/athletes/$athleteId" params={{ athleteId: a.id }} className={`flex items-center gap-4 rounded-2xl border border-border bg-card p-4 hover:border-primary ${a.archived ? "opacity-60" : ""}`}>
                <Avatar name={a.full_name} photoUrl={a.photo_url} className="h-16 w-16 shrink-0 text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold text-foreground">
                    {a.jersey_number != null && <span className="text-primary-strong">#{a.jersey_number} </span>}{a.full_name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{a.athlete_code} · {a.sport} · {a.team}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.position ?? "Position not listed"}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                    <span className="rounded-full bg-muted px-2 py-0.5 text-foreground">{a.archived ? "Archived" : ROSTER_STATUS[a.roster_status as keyof typeof ROSTER_STATUS] ?? a.roster_status}</span>
                    {isStaff && (
                      <>
                        <span className={`rounded-full px-2 py-0.5 ${injured ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>{injured ? "Injured" : "No active injury"}</span>
                        {ph && <span className="rounded-full bg-primary/20 px-2 py-0.5 text-foreground">{PHASES[ph]}</span>}
                      </>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {creating && <AthleteDialog open onOpenChange={setCreating} />}
    </section>
  );
}
