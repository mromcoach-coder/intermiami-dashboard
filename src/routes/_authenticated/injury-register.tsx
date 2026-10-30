import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Lock, Search } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { useMe } from "@/hooks/useAuth";
import { allAthletesQuery, fmtDate, followupsQuery, injuriesQuery, sessionsQuery, surgeriesQuery, SURGERY_STATUS } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/injury-register")({
  head: () => ({
    meta: [
      { title: "Injury Register | Football Rehab & Performance" },
      { name: "description", content: "Squad-wide register of injuries and surgeries with dates and follow-up." },
      { property: "og:title", content: "Injury Register | Football Rehab & Performance" },
      { property: "og:description", content: "Squad-wide register of injuries and surgeries with dates and follow-up." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

type Row = { id: string; kind: "Injury" | "Surgery"; athleteId: string; date: string; title: string; status: string; open: boolean; nextFollowup: string | null; followups: number };

function Page() {
  const { data: me } = useMe();
  const isStaff = !!me?.isStaff;
  const { data: athletes = [] } = useQuery(allAthletesQuery);
  const injuries = useQuery({ ...injuriesQuery, enabled: isStaff });
  const surgeries = useQuery({ ...surgeriesQuery, enabled: isStaff });
  const followups = useQuery({ ...followupsQuery, enabled: isStaff });
  const sessions = useQuery({ ...sessionsQuery, enabled: isStaff });
  const weekAgo = Date.now() - 7 * 86400_000;
  const load7 = (athleteId: string) => {
    const list = (sessions.data ?? []).filter((x) => x.athlete_id === athleteId && x.status === "completed" && new Date(x.starts_at).getTime() >= weekAgo);
    return { count: list.length, load: list.reduce((t, x) => t + (x.session_load ?? 0), 0), last: list[list.length - 1] };
  };
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [state, setState] = useState("open");

  const rows = useMemo(() => {
    const fu = followups.data ?? [];
    const next = (k: "injury_id" | "surgery_id", id: string) => {
      const list = fu.filter((f) => f[k] === id);
      const upcoming = list.map((f) => f.next_followup).filter((d): d is string => !!d).sort();
      return { count: list.length, next: upcoming[upcoming.length - 1] ?? null };
    };
    const out: Row[] = [
      ...(injuries.data ?? []).map((i) => { const n = next("injury_id", i.id); return { id: i.id, kind: "Injury" as const, athleteId: i.athlete_id, date: i.registered_on, title: i.category + (i.description ? ` · ${i.description}` : ""), status: i.status === "active" ? "Active" : "Resolved", open: i.status === "active", nextFollowup: n.next, followups: n.count }; }),
      ...(surgeries.data ?? []).map((s) => { const n = next("surgery_id", s.id); return { id: s.id, kind: "Surgery" as const, athleteId: s.athlete_id, date: s.surgery_date, title: s.procedure, status: SURGERY_STATUS[s.status as keyof typeof SURGERY_STATUS] ?? s.status, open: s.status !== "cleared", nextFollowup: n.next, followups: n.count }; }),
    ];
    const s = q.trim().toLowerCase();
    return out
      .filter((r) => (kind === "all" || r.kind === kind) && (state === "all" || (state === "open") === r.open))
      .filter((r) => !s || `${athletes.find((a) => a.id === r.athleteId)?.full_name ?? ""} ${r.title}`.toLowerCase().includes(s))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [injuries.data, surgeries.data, followups.data, athletes, q, kind, state]);

  if (me && !isStaff)
    return <p className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground"><Lock className="h-4 w-4" /> Only authorised staff can view the injury register.</p>;

  const sel = "h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground";
  const loading = injuries.isLoading || surgeries.isLoading;

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Injury Register</h1>
        <p className="text-sm text-muted-foreground">All injuries and surgeries. Open a row to add records or follow-ups.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <input aria-label="Search register" placeholder="Search athlete or injury…" value={q} onChange={(e) => setQ(e.target.value)} className={`${sel} w-full pl-9`} />
        </label>
        <select aria-label="Type" className={sel} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="all">Injuries and surgeries</option><option value="Injury">Injuries only</option><option value="Surgery">Surgeries only</option>
        </select>
        <select aria-label="Status" className={sel} value={state} onChange={(e) => setState(e.target.value)}>
          <option value="open">Open</option><option value="closed">Resolved / cleared</option><option value="all">All</option>
        </select>
      </div>
      {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No records match. Register injuries and surgeries from an athlete's profile → Injuries & surgeries.</p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.map((r) => {
            const a = athletes.find((x) => x.id === r.athleteId);
            return (
              <li key={r.kind + r.id}>
                <Link to="/athletes/$athleteId/medical" params={{ athleteId: r.athleteId }} className="flex items-center gap-3 p-3 hover:bg-muted/50">
                  <Avatar name={a?.full_name ?? "?"} photoUrl={a?.photo_url} className="h-11 w-11 shrink-0 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{a?.full_name ?? "Unknown athlete"}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.kind} · {r.title}</p>
                    {(() => { const l = load7(r.athleteId); return <p className="text-xs text-muted-foreground">Last 7 days: {l.count} session{l.count === 1 ? "" : "s"}{l.load ? ` · load ${l.load}` : ""}{l.last?.comment ? ` · "${l.last.comment}"` : ""}</p>; })()}
                    <p className="text-xs text-muted-foreground">{fmtDate(r.date)} · {r.followups} follow-up{r.followups === 1 ? "" : "s"}{r.nextFollowup ? ` · next ${fmtDate(r.nextFollowup)}` : ""}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.open ? "bg-primary/20 text-foreground" : "bg-muted text-muted-foreground"}`}>{r.status}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
