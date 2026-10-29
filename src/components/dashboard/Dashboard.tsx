import {
  Users,
  Activity,
  Sprout,
  TrendingUp,
  Flag,
  CalendarCheck,
  CalendarX,
  ClipboardCheck,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

// Sample data only — no database yet.
const summary: { label: string; value: number; icon: LucideIcon; tone?: "alert" }[] = [
  { label: "Total athletes", value: 0, icon: Users },
  { label: "Injured athletes", value: 0, icon: Activity, tone: "alert" },
  { label: "Early rehab", value: 0, icon: Sprout },
  { label: "Intermediate rehab", value: 0, icon: TrendingUp },
  { label: "Advanced / RTP", value: 0, icon: Flag },
  { label: "Sessions today", value: 0, icon: CalendarCheck },
  { label: "Missed sessions", value: 0, icon: CalendarX, tone: "alert" },
  { label: "Reviews due", value: 0, icon: ClipboardCheck },
];

const phases: { label: string; value: number; icon?: LucideIcon }[] = [
  { label: "Early rehabilitation", value: 0, icon: Sprout },
  { label: "Intermediate rehabilitation", value: 0, icon: TrendingUp },
  { label: "Advanced / return-to-play", value: 0, icon: Flag },
];

const injuries: { label: string; value: number }[] = [];

const todaySessions: { time: string; athlete: string; type: string }[] = [];

const weekly = [
  { day: "Mon", value: 0 },
  { day: "Tue", value: 0 },
  { day: "Wed", value: 0 },
  { day: "Thu", value: 0 },
  { day: "Fri", value: 0 },
  { day: "Sat", value: 0 },
  { day: "Sun", value: 0 },
];

const recentInjuries: { athlete: string; injury: string; date: string }[] = [];

const alerts: string[] = [];

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="font-display text-sm font-bold text-foreground">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Bars({ items }: { items: { label: string; value: number; icon?: LucideIcon }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) return <p className="text-xs text-muted-foreground">No data yet.</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">{i.icon && <i.icon className="h-3.5 w-3.5 text-primary-strong" aria-hidden="true" />}{i.label}</span>
            <span className="font-semibold text-foreground">{i.value}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Dashboard() {
  const weekMax = Math.max(1, ...weekly.map((d) => d.value));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Squad overview at a glance.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {summary.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-3">
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${s.tone === "alert" ? "bg-destructive/10" : "bg-accent"}`}><s.icon className={`h-4 w-4 ${s.tone === "alert" ? "text-destructive" : "text-primary-strong"}`} /></span>
            <p className="mt-2 font-display text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Card title="Rehabilitation phase overview"><Bars items={phases} /></Card>
      <Card title="Injury distribution"><Bars items={injuries} /></Card>

      <Card title="Today's sessions">
        <ul className="divide-y divide-border">
          {todaySessions.length === 0 && <li className="py-2 text-xs text-muted-foreground">No data yet.</li>}
          {todaySessions.map((s) => (
            <li key={s.time} className="flex items-center gap-3 py-2 text-sm">
              <span className="w-12 font-semibold text-primary-strong">{s.time}</span>
              <span className="flex-1 text-foreground">{s.athlete}</span>
              <span className="text-xs text-muted-foreground">{s.type}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Weekly activity">
        <div className="flex h-28 items-end gap-2">
          {weekly.map((d) => (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full rounded-t-md bg-primary" style={{ height: `${(d.value / weekMax) * 88}px` }} />
              <span className="text-[10px] text-muted-foreground">{d.day}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Recent injuries">
        <ul className="divide-y divide-border">
          {recentInjuries.length === 0 && <li className="py-2 text-xs text-muted-foreground">No data yet.</li>}
          {recentInjuries.map((r) => (
            <li key={r.athlete} className="py-2 text-sm">
              <div className="flex justify-between">
                <span className="font-medium text-foreground">{r.athlete}</span>
                <span className="text-xs text-muted-foreground">{r.date}</span>
              </div>
              <p className="text-xs text-muted-foreground">{r.injury}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Follow-up alerts">
        <ul className="space-y-2">
          {alerts.length === 0 && <li className="py-2 text-xs text-muted-foreground">No data yet.</li>}
          {alerts.map((a) => (
            <li key={a} className="flex gap-2 rounded-lg bg-destructive/10 p-2.5 text-xs text-foreground">
              <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
              {a}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
