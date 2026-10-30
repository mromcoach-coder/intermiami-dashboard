import { Crest } from "@/components/brand/Crest";
import type { ReactNode } from "react";
import type { SurveyStatus } from "@/lib/wellness";

export function WPanel({ title, subtitle, action, children, className = "" }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-border bg-card p-4 md:p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function WEmpty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

export function WStat({ label, value, hint }: { label: string; value: string; hint?: string | undefined }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-foreground">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

const STATUS_CLS: Record<SurveyStatus, string> = {
  completed: "bg-muted text-muted-foreground",
  draft: "bg-sidebar text-sidebar-foreground",
  pending: "bg-accent text-primary-strong",
  overdue: "bg-destructive/10 text-destructive",
};
const STATUS_TXT: Record<SurveyStatus, string> = { completed: "Completed", draft: "Draft", pending: "Pending", overdue: "Overdue" };
export function StatusPill({ status }: { status: SurveyStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_CLS[status]}`}>{STATUS_TXT[status]}</span>;
}

export function PageHead({ icon, title, text, crest }: { icon: ReactNode; title: string; text: string; crest?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      {crest ? <Crest className="h-10 w-10 md:h-12 md:w-12" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary-strong">{icon}</span>}
      <div className="min-w-0">
        <h1 className="font-display text-xl font-bold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

export const fmt = (v: number | null, digits = 1) => (v == null ? "—" : v.toFixed(digits));
