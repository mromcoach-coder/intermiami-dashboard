import { Crest } from "@/components/brand/Crest";
import { useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Users,
  Activity,
  Sprout,
  TrendingUp,
  Flag,
  CalendarCheck,
  CalendarX,
  ClipboardCheck,
  CalendarDays,
  Plus,
  Pencil,
  XCircle,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";
import banner from "@/assets/stadium-banner.jpg";
import { Avatar } from "@/components/AppShell";
import { SessionDialog } from "./SessionDialog";
import { WellnessSummary } from "@/components/wellness/WellnessSummary";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  athletesQuery,
  injuriesQuery,
  surgeriesQuery,
  SURGERY_STATUS,
  plansQuery,
  sessionsQuery,
  reviewsQuery,
  SESSION_TYPES,
  SESSION_STATUS,
  PHASES,
  PLAN_STATUS,
  INJURY_CATEGORIES,
  isSameDay,
  fmtDate,
  type Session,
  type SessionType,
} from "@/lib/data";

const PHASE_ICON: Record<keyof typeof PHASES, LucideIcon> = { early: Sprout, intermediate: TrendingUp, advanced: Flag };
const PHASE_COLOR: Record<keyof typeof PHASES, string> = {
  early: "var(--primary)",
  intermediate: "var(--chart-3)",
  advanced: "var(--sidebar)",
};

function Panel({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-border bg-card p-4 md:p-5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

function Pill({ children, tone = "pink" }: { children: ReactNode; tone?: "pink" | "dark" | "muted" | "alert" }) {
  const cls = {
    pink: "bg-accent text-primary-strong",
    dark: "bg-sidebar text-sidebar-foreground",
    muted: "bg-muted text-muted-foreground",
    alert: "bg-destructive/10 text-destructive",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

const STATUS_TONE: Record<string, "pink" | "dark" | "muted" | "alert"> = {
  scheduled: "pink",
  in_progress: "dark",
  completed: "muted",
  missed: "alert",
  cancelled: "muted",
};

export function Dashboard() {
  const { data: me } = useMe();
  const athletes = useQuery(athletesQuery).data ?? [];
  const injuries = useQuery(injuriesQuery).data ?? [];
  const surgeries = useQuery({ ...surgeriesQuery, enabled: !!me?.isStaff }).data ?? [];
  const plans = useQuery(plansQuery).data ?? [];
  const sessions = useQuery(sessionsQuery).data ?? [];
  const reviews = useQuery(reviewsQuery).data ?? [];
  const qc = useQueryClient();
  const isStaff = !!me?.isStaff;

  const [dialog, setDialog] = useState<{ open: boolean; session: Session | null }>({ open: false, session: null });
  const [typeFilter, setTypeFilter] = useState<"" | SessionType>("");
  const [staffFilter, setStaffFilter] = useState("");
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  });

  const now = new Date();
  const byId = useMemo(() => new Map(athletes.map((a) => [a.id, a])), [athletes]);
  const name = (id: string) => byId.get(id)?.full_name ?? "Unknown athlete";
  const photo = (id: string) => byId.get(id)?.photo_url ?? null;

  const activeInjuries = injuries.filter((i) => i.status === "active");
  const injuredAthletes = new Set(activeInjuries.map((i) => i.athlete_id));
  const activePlans = plans.filter((p) => p.status !== "completed");
  const phaseCount = (ph: keyof typeof PHASES) => new Set(activePlans.filter((p) => p.phase === ph).map((p) => p.athlete_id)).size;
  const today = sessions.filter((s) => isSameDay(new Date(s.starts_at), now)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const missed = sessions.filter((s) => s.status === "missed").sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const todayStr = now.toISOString().slice(0, 10);
  const in7 = new Date(now.getTime() + 7 * 864e5).toISOString().slice(0, 10);
  const upcomingReviews = reviews.filter((r) => r.scheduled_for >= todayStr);
  const dueReviews = upcomingReviews.filter((r) => r.scheduled_for <= in7);

  const cards: { label: string; value: number; sub: string; icon: LucideIcon; alert?: boolean }[] = [
    { label: "Total first-team athletes", value: athletes.length, sub: "Verified roster", icon: Users },
    { label: "Registered injuries", value: injuredAthletes.size, sub: "Athletes with active injury", icon: Activity, alert: true },
    { label: "Early rehabilitation", value: phaseCount("early"), sub: "Phase 1", icon: Sprout },
    { label: "Intermediate rehabilitation", value: phaseCount("intermediate"), sub: "Phase 2", icon: TrendingUp },
    { label: "Advanced / return to play", value: phaseCount("advanced"), sub: "Phase 3", icon: Flag },
    { label: "Sessions today", value: today.filter((s) => s.status !== "cancelled").length, sub: "Today's schedule", icon: CalendarCheck },
    { label: "Missed sessions", value: missed.length, sub: "Recorded by staff", icon: CalendarX, alert: true },
    { label: "Reviews due", value: dueReviews.length, sub: "Next 7 days", icon: ClipboardCheck },
  ];

  // Phase donut
  const phases = (Object.keys(PHASES) as (keyof typeof PHASES)[]).map((k) => ({ key: k, value: phaseCount(k) }));
  const phaseTotal = phases.reduce((s, p) => s + p.value, 0);
  let acc = 0;
  const gradient = phaseTotal
    ? `conic-gradient(${phases.map((p) => { const from = acc; acc += (p.value / phaseTotal) * 360; return `${PHASE_COLOR[p.key]} ${from}deg ${acc}deg`; }).join(",")})`
    : "conic-gradient(var(--muted) 0deg 360deg)";

  // Injury categories
  const catCounts = INJURY_CATEGORIES.map((c) => ({ label: c, value: activeInjuries.filter((i) => i.category === c).length }));
  const catMax = Math.max(1, ...catCounts.map((c) => c.value));

  // Weekly activity
  const staffOptions = [...new Set(sessions.map((s) => s.staff_name).filter(Boolean))] as string[];
  const ws = new Date(weekStart + "T00:00:00");
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ws);
    d.setDate(ws.getDate() + i);
    const value = sessions.filter(
      (s) => s.status !== "cancelled" && isSameDay(new Date(s.starts_at), d) && (!typeFilter || s.session_type === typeFilter) && (!staffFilter || s.staff_name === staffFilter),
    ).length;
    return { label: d.toLocaleDateString("en-GB", { weekday: "short" }), value };
  });
  const weekMax = Math.max(4, ...week.map((d) => d.value));
  const pts = week.map((d, i) => [20 + i * 46.6, 110 - (d.value / weekMax) * 95] as const);
  const line = pts.map((p) => p.join(",")).join(" ");

  const rehabRows = activePlans.map((p) => ({ plan: p, athlete: byId.get(p.athlete_id), injury: injuries.find((i) => i.id === p.injury_id) }));

  async function cancel(s: Session) {
    const { error } = await supabase.from("sessions").update({ status: "cancelled" }).eq("id", s.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Session cancelled");
    qc.invalidateQueries({ queryKey: ["sessions"] });
    qc.invalidateQueries({ queryKey: ["wellness"] });
  }

  const select = "h-10 rounded-lg border border-input bg-card px-2 text-xs text-foreground";
  const th = "px-3 py-2 text-left text-xs font-medium text-muted-foreground";
  const td = "px-3 py-3 text-sm text-foreground";

  return (
    <div className="space-y-5">
      {/* Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-sidebar">
        <img src={banner} alt="" width={1600} height={544} className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-r from-sidebar via-sidebar/80 to-transparent" />
        <div className="relative flex flex-col gap-3 p-5 md:flex-row md:items-end md:justify-between md:p-8">
          <div className="flex items-center gap-3 md:gap-4">
            <Crest className="h-12 w-12 md:h-16 md:w-16" />
            <div>
            <h1 className="font-display text-2xl font-extrabold text-sidebar-foreground md:text-3xl">Welcome back, {me?.name?.split(" ")[0] ?? ""}</h1>
            <p className="mt-1 text-sm text-sidebar-foreground/80">Here's an overview of your athletes' rehabilitation and training today.</p>
            </div>
          </div>
          <p className="flex items-center gap-2 text-sm font-medium text-sidebar-foreground">
            <CalendarDays className="h-4 w-4 text-primary" />
            {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
      </section>

      {me && me.roles.length === 0 && (
        <p className="rounded-xl bg-accent p-3 text-sm text-foreground">Your account has no role yet. Ask a coach or physiotherapist to assign one.</p>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-8">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-border bg-card p-4">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.alert ? "bg-destructive/10 text-destructive" : "bg-accent text-primary-strong"}`}>
              <c.icon className="h-5 w-5" />
            </span>
            <p className="mt-3 text-xs font-medium text-foreground">{c.label}</p>
            <p className="font-display text-3xl font-bold text-foreground">{c.value}</p>
            <p className="text-[11px] text-muted-foreground">{c.sub}</p>
          </div>
        ))}
      </div>

      <WellnessSummary />

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Rehabilitation phase overview">
          <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
            <div className="relative h-36 w-36 shrink-0 rounded-full" style={{ background: gradient }} role="img" aria-label={`${phaseTotal} athletes in rehabilitation`}>
              <div className="absolute inset-6 flex flex-col items-center justify-center rounded-full bg-card">
                <span className="font-display text-2xl font-bold text-foreground">{phaseTotal}</span>
                <span className="text-[11px] text-muted-foreground">in rehab</span>
              </div>
            </div>
            <ul className="w-full space-y-3">
              {phases.map((p) => {
                const Icon = PHASE_ICON[p.key];
                return (
                  <li key={p.key} className="flex items-center gap-2 text-sm">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: PHASE_COLOR[p.key] }} aria-hidden="true" />
                    <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span className="flex-1 text-foreground">{PHASES[p.key]}</span>
                    <span className="font-semibold text-foreground">{p.value}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          {phaseTotal === 0 && <p className="mt-3 text-xs text-muted-foreground">No rehabilitation plans registered yet.</p>}
        </Panel>

        <Panel title="Injury categories">
          {activeInjuries.length === 0 ? (
            <Empty>No injuries registered. Counts appear once staff record injuries.</Empty>
          ) : (
            <div className="flex h-44 items-end gap-2">
              {catCounts.map((c) => (
                <div key={c.label} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs font-semibold text-foreground">{c.value}</span>
                  <div className="w-full rounded-t-md bg-primary" style={{ height: `${(c.value / catMax) * 120}px` }} />
                  <span className="text-[10px] text-muted-foreground">{c.label}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Weekly activity">
          <div className="mb-3 flex flex-wrap gap-2">
            <select aria-label="Session type" className={select} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as SessionType | "")}>
              <option value="">All types</option>
              {Object.entries(SESSION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input aria-label="Week starting" type="date" className={select} value={weekStart} onChange={(e) => e.target.value && setWeekStart(e.target.value)} />
            <select aria-label="Responsible professional" className={select} value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)}>
              <option value="">All staff</option>
              {staffOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <svg viewBox="0 0 320 130" className="w-full" role="img" aria-label="Sessions per day">
            {[0, 1, 2, 3].map((g) => <line key={g} x1="15" x2="310" y1={15 + g * 31.6} y2={15 + g * 31.6} stroke="var(--border)" />)}
            <polygon points={`20,110 ${line} ${pts[6]![0]},110`} fill="var(--primary)" opacity="0.2" />
            <polyline points={line} fill="none" stroke="var(--primary-strong)" strokeWidth="2" />
            {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="var(--primary-strong)" />)}
            {week.map((d, i) => (
              <text key={i} x={20 + i * 46.6} y="126" textAnchor="middle" fontSize="9" fill="var(--muted-foreground)">{d.label}</text>
            ))}
          </svg>
          <p className="mt-1 text-xs text-muted-foreground">{week.reduce((s, d) => s + d.value, 0)} sessions this week</p>
        </Panel>
      </div>

      {/* Tables */}
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          title="Today's sessions"
          action={isStaff && (
            <button onClick={() => setDialog({ open: true, session: null })} className="flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4" /> Book session
            </button>
          )}
        >
          {today.length === 0 ? (
            <Empty>No sessions booked for today.{isStaff ? " Use “Book session” to add one." : ""}</Empty>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full">
                  <thead className="border-b border-border"><tr><th className={th}>Time</th><th className={th}>Athlete</th><th className={th}>Type</th><th className={th}>Location</th><th className={th}>Staff</th><th className={th}>Duration</th><th className={th}>Load</th><th className={th}>Status</th>{isStaff && <th className={th}><span className="sr-only">Actions</span></th>}</tr></thead>
                  <tbody className="divide-y divide-border">
                    {today.map((s) => (
                      <tr key={s.id}>
                        <td className={`${td} font-semibold`}>{new Date(s.starts_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</td>
                        <td className={td}><span className="flex items-center gap-2"><Avatar name={name(s.athlete_id)} photoUrl={photo(s.athlete_id)} className="h-10 w-10 text-xs" />{name(s.athlete_id)}</span></td>
                        <td className={td}>{SESSION_TYPES[s.session_type as SessionType]}</td>
                        <td className={td}>{s.location || "—"}</td>
                        <td className={td}>{s.staff_name || "—"}</td>
                        <td className={td}>{s.duration_minutes ? `${s.duration_minutes} min` : "—"}</td>
                        <td className={td} title={s.comment ?? undefined}>{s.session_load ?? "—"}{s.rpe ? <span className="text-xs text-muted-foreground"> (RPE {s.rpe})</span> : null}</td>
                        <td className={td}><Pill tone={STATUS_TONE[s.status] ?? "muted"}>{SESSION_STATUS[s.status as keyof typeof SESSION_STATUS]}</Pill></td>
                        {isStaff && (
                          <td className={td}>
                            <div className="flex gap-1">
                              <button aria-label="Edit session" onClick={() => setDialog({ open: true, session: s })} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-accent"><Pencil className="h-4 w-4" /></button>
                              {s.status !== "cancelled" && <button aria-label="Cancel session" onClick={() => cancel(s)} className="flex h-9 w-9 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10"><XCircle className="h-4 w-4" /></button>}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="space-y-2 md:hidden">
                {today.map((s) => (
                  <li key={s.id} className="rounded-xl border border-border p-3">
                    <div className="flex items-center justify-between">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground"><Avatar name={name(s.athlete_id)} photoUrl={photo(s.athlete_id)} className="h-9 w-9 text-xs" /><span className="truncate">{new Date(s.starts_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} · {name(s.athlete_id)}</span></span>
                      <Pill tone={STATUS_TONE[s.status] ?? "muted"}>{SESSION_STATUS[s.status as keyof typeof SESSION_STATUS]}</Pill>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{SESSION_TYPES[s.session_type as SessionType]} · {s.location || "No location"} · {s.staff_name || "No staff"}{s.duration_minutes ? ` · ${s.duration_minutes} min` : ""}{s.session_load ? ` · load ${s.session_load}` : ""}</p>
                    {s.comment && <p className="mt-1 text-xs text-foreground">{s.comment}</p>}
                    {isStaff && (
                      <div className="mt-2 flex gap-2">
                        <button onClick={() => setDialog({ open: true, session: s })} className="h-10 flex-1 rounded-lg border border-border text-xs font-medium">Edit</button>
                        {s.status !== "cancelled" && <button onClick={() => cancel(s)} className="h-10 flex-1 rounded-lg border border-destructive/30 text-xs font-medium text-destructive">Cancel</button>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        <Panel title="Athletes in rehabilitation">
          {rehabRows.length === 0 ? (
            <Empty>No athletes have a registered rehabilitation plan.</Empty>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full">
                  <thead className="border-b border-border"><tr><th className={th}>Player</th><th className={th}>#</th><th className={th}>Injury</th><th className={th}>Phase</th><th className={th}>Next review</th><th className={th}>Status</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {rehabRows.map(({ plan, athlete, injury }) => {
                      const Icon = PHASE_ICON[plan.phase as keyof typeof PHASES];
                      return (
                        <tr key={plan.id}>
                          <td className={td}><span className="flex items-center gap-2"><Avatar name={athlete?.full_name ?? "?"} photoUrl={athlete?.photo_url} className="h-10 w-10 text-xs" />{athlete?.full_name}</span></td>
                          <td className={td}>{athlete?.jersey_number ?? "—"}</td>
                          <td className={td}>{injury?.category ?? "—"}</td>
                          <td className={td}><Pill tone={plan.phase === "advanced" ? "dark" : "pink"}><Icon className="h-3 w-3" />{PHASES[plan.phase as keyof typeof PHASES]}</Pill></td>
                          <td className={td}>{plan.next_review ? fmtDate(plan.next_review) : "—"}</td>
                          <td className={td}><Pill tone="muted">{PLAN_STATUS[plan.status as keyof typeof PLAN_STATUS]}</Pill></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <ul className="space-y-2 md:hidden">
                {rehabRows.map(({ plan, athlete, injury }) => (
                  <li key={plan.id} className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
                    <Avatar name={athlete?.full_name ?? "?"} photoUrl={athlete?.photo_url} className="h-9 w-9 text-xs" />
                    <div className="min-w-0"><p className="font-semibold text-foreground">{athlete?.jersey_number ? `#${athlete.jersey_number} ` : ""}{athlete?.full_name}</p>
                    <p className="text-xs text-muted-foreground">{injury?.category ?? "—"} · {PHASES[plan.phase as keyof typeof PHASES]} · Review {plan.next_review ? fmtDate(plan.next_review) : "—"}</p></div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      {/* Follow-up panels */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Upcoming reviews">
          {upcomingReviews.length === 0 ? <Empty>No reviews scheduled.</Empty> : (
            <ul className="divide-y divide-border">
              {upcomingReviews.slice(0, 6).map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Avatar name={name(r.athlete_id)} photoUrl={photo(r.athlete_id)} className="h-10 w-10 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{name(r.athlete_id)}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.review_type}{r.responsible_staff ? ` · ${r.responsible_staff}` : ""}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{fmtDate(r.scheduled_for)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Missed sessions">
          {missed.length === 0 ? <Empty>No missed sessions recorded.</Empty> : (
            <ul className="divide-y divide-border">
              {missed.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Avatar name={name(s.athlete_id)} photoUrl={photo(s.athlete_id)} className="h-10 w-10 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{name(s.athlete_id)}</p>
                    <p className="truncate text-xs text-muted-foreground">{SESSION_TYPES[s.session_type as SessionType]} · {fmtDate(s.starts_at)}</p>
                  </div>
                  <Pill tone="alert"><AlertCircle className="h-3 w-3" />Missed</Pill>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Recent injuries">
          {injuries.length === 0 ? <Empty>No injuries registered.</Empty> : (
            <ul className="divide-y divide-border">
              {injuries.slice(0, 6).map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Avatar name={name(i.athlete_id)} photoUrl={photo(i.athlete_id)} className="h-10 w-10 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{name(i.athlete_id)}</p>
                    <p className="truncate text-xs text-muted-foreground">{i.category}{i.responsible_staff ? ` · ${i.responsible_staff}` : ""}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{fmtDate(i.registered_on)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {isStaff && (
          <Panel title="Recent surgeries">
            {surgeries.length === 0 ? <Empty>No surgeries registered.</Empty> : (
              <ul className="divide-y divide-border">
                {surgeries.slice(0, 6).map((x) => (
                  <li key={x.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <Avatar name={name(x.athlete_id)} photoUrl={photo(x.athlete_id)} className="h-10 w-10 text-xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{name(x.athlete_id)}</p>
                      <p className="truncate text-xs text-muted-foreground">{x.procedure} · {SURGERY_STATUS[x.status as keyof typeof SURGERY_STATUS]}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{fmtDate(x.surgery_date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </div>

      {dialog.open && (
        <SessionDialog key={dialog.session?.id ?? "new"} open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} athletes={athletes} session={dialog.session} />
      )}
    </div>
  );
}
