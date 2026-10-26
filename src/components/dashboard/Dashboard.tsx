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
  { label: "Total athletes", value: 48, icon: Users },
  { label: "Injured athletes", value: 9, icon: Activity, tone: "alert" },
  { label: "Early rehab", value: 3, icon: Sprout },
  { label: "Intermediate rehab", value: 4, icon: TrendingUp },
  { label: "Advanced / RTP", value: 2, icon: Flag },
  { label: "Sessions today", value: 7, icon: CalendarCheck },
  { label: "Missed sessions", value: 2, icon: CalendarX, tone: "alert" },
  { label: "Reviews due", value: 4, icon: ClipboardCheck },
];

const phases = [
  { label: "Early", value: 3 },
  { label: "Intermediate", value: 4 },
  { label: "Advanced / RTP", value: 2 },
];

const injuries = [
  { label: "Hamstring", value: 3 },
  { label: "Ankle", value: 2 },
  { label: "Knee", value: 2 },
  { label: "Groin", value: 1 },
  { label: "Shoulder", value: 1 },
];

const todaySessions = [
  { time: "08:30", athlete: "K. Al-Sayed", type: "Hydrotherapy" },
  { time: "10:00", athlete: "M. Hassan", type: "Strength" },
  { time: "11:30", athlete: "Y. Ibrahim", type: "Pilates & Recovery" },
  { time: "14:00", athlete: "A. Rahman", type: "Physio review" },
];

const weekly = [
  { day: "Mon", value: 9 },
  { day: "Tue", value: 12 },
  { day: "Wed", value: 8 },
  { day: "Thu", value: 11 },
  { day: "Fri", value: 7 },
  { day: "Sat", value: 4 },
  { day: "Sun", value: 2 },
];

const recentInjuries = [
  { athlete: "M. Hassan", injury: "Hamstring strain (Grade 2)", date: "24 Oct" },
  { athlete: "S. Karim", injury: "Ankle sprain", date: "22 Oct" },
  { athlete: "O. Nasser", injury: "Patellar tendinopathy", date: "19 Oct" },
];

const alerts = [
  "Y. Ibrahim — physio review overdue by 2 days",
  "S. Karim — missed hydrotherapy session",
  "K. Al-Sayed — return-to-play test due Friday",
];

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="font-display text-sm font-semibold text-foreground">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Bars({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{i.label}</span>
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
  const weekMax = Math.max(...weekly.map((d) => d.value));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Squad overview at a glance. Sample figures shown.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {summary.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-3">
            <s.icon className={`h-4 w-4 ${s.tone === "alert" ? "text-destructive" : "text-primary"}`} />
            <p className="mt-2 font-display text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Card title="Rehabilitation phase overview"><Bars items={phases} /></Card>
      <Card title="Injury distribution"><Bars items={injuries} /></Card>

      <Card title="Today's sessions">
        <ul className="divide-y divide-border">
          {todaySessions.map((s) => (
            <li key={s.time} className="flex items-center gap-3 py-2 text-sm">
              <span className="w-12 font-semibold text-primary">{s.time}</span>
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
