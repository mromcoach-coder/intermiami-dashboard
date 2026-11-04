import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Lock, Plus, Search } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { InjuryDialog } from "@/components/injuries/InjuryDialog";
import { useMe } from "@/hooks/useAuth";
import { allAthletesQuery, allInjuriesQuery, fmtDate, INJURY_CATEGORIES, PHASES } from "@/lib/data";
import { BODY_REGIONS, filterInjuries, INJURY_STATUS } from "@/lib/injuries";

const str = (v: unknown, d: string) => (typeof v === "string" ? v : d);
type InjurySearch = { q?: string; status?: string; category?: string; region?: string; phase?: string; sort?: string };
const validate = (s: Record<string, unknown>): Required<InjurySearch> & InjurySearch => ({
  q: str(s["q"], ""), status: str(s["status"], "active"), category: str(s["category"], "all"),
  region: str(s["region"], "all"), phase: str(s["phase"], "all"), sort: str(s["sort"], "date"),
});

export const Route = createFileRoute("/_authenticated/injury-register")({
  validateSearch: validate,
  head: () => ({
    meta: [
      { title: "Injury Register | Football Rehab & Performance" },
      { name: "description", content: "Squad-wide injury register with search, filters and injury details." },
      { property: "og:title", content: "Injury Register | Football Rehab & Performance" },
      { property: "og:description", content: "Squad-wide injury register with search, filters and injury details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { data: me } = useMe();
  const isStaff = !!me?.isStaff;
  const f = Route.useSearch();
  const navigate = useNavigate({ from: "/injury-register" });
  const upd = (k: string) => (e: { target: { value: string } }) => navigate({ search: (p) => ({ ...p, [k]: e.target.value }), replace: true });
  const { data: athletes = [] } = useQuery(allAthletesQuery);
  const injuries = useQuery({ ...allInjuriesQuery, enabled: isStaff });
  const [creating, setCreating] = useState(false);
  const names = useMemo(() => Object.fromEntries(athletes.map((a) => [a.id, a.full_name])), [athletes]);
  const rows = useMemo(() => filterInjuries(injuries.data ?? [], names, f), [injuries.data, names, f]);

  if (me && !isStaff)
    return <p className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground"><Lock className="h-4 w-4" /> Only authorised staff can view the injury register.</p>;

  const sel = "h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground";
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-bold text-foreground">Injury Register</h1>
          <p className="text-sm text-muted-foreground">All injury records. Open one for its history, plans and sessions.</p>
        </div>
        <button onClick={() => setCreating(true)} className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"><Plus className="h-4 w-4" /> Register injury</button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <label className="relative sm:col-span-3 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <input aria-label="Search injuries" placeholder="Athlete, ID, region…" value={f.q} onChange={upd("q")} className={`${sel} w-full pl-9`} />
        </label>
        <select aria-label="Status" className={sel} value={f.status} onChange={upd("status")}>
          {Object.entries(INJURY_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          <option value="all">All (not archived)</option><option value="archived">Archived</option>
        </select>
        <select aria-label="Category" className={sel} value={f.category} onChange={upd("category")}><option value="all">Any category</option>{INJURY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Body region" className={sel} value={f.region} onChange={upd("region")}><option value="all">Any region</option>{BODY_REGIONS.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Phase" className={sel} value={f.phase} onChange={upd("phase")}><option value="all">Any phase</option>{Object.entries(PHASES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="none">No phase</option></select>
        <select aria-label="Sort" className={sel} value={f.sort} onChange={upd("sort")}><option value="date">Sort: Newest</option><option value="athlete">Sort: Athlete</option><option value="review">Sort: Next review</option><option value="status">Sort: Status</option></select>
      </div>
      <p className="text-xs text-muted-foreground">{rows.length} injur{rows.length === 1 ? "y" : "ies"}</p>
      {injuries.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No injuries match these filters.</p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.map((i) => {
            const a = athletes.find((x) => x.id === i.athlete_id);
            return (
              <li key={i.id}>
                <Link to="/injury-register/$injuryId" params={{ injuryId: i.id }} className="flex items-center gap-3 p-3 hover:bg-muted/50">
                  <Avatar name={a?.full_name ?? "?"} photoUrl={a?.photo_url} className="h-11 w-11 shrink-0 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground"><span className="text-muted-foreground">{i.injury_code}</span> · {a?.full_name ?? "Unknown athlete"}</p>
                    <p className="truncate text-xs text-muted-foreground">{fmtDate(i.registered_on)} · {i.category}{i.body_region ? ` · ${i.body_region}` : ""}{i.phase ? ` · ${PHASES[i.phase as keyof typeof PHASES] ?? i.phase}` : ""}</p>
                    <p className="truncate text-xs text-muted-foreground">{i.responsible_staff ?? "No professional assigned"}{i.next_review ? ` · review ${fmtDate(i.next_review)}` : ""}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${i.archived ? "bg-muted text-muted-foreground" : i.status === "active" ? "bg-destructive/15 text-destructive" : "bg-primary/20 text-foreground"}`}>
                    {i.archived ? "Archived" : INJURY_STATUS[i.status as keyof typeof INJURY_STATUS] ?? i.status}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {creating && <InjuryDialog onClose={() => setCreating(false)} />}
    </section>
  );
}
