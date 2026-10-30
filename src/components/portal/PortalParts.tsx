import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { myAthleteQuery } from "@/lib/portal";
import type { Athlete } from "@/lib/data";
import { SESSION_TYPES, SESSION_STATUS, type Session } from "@/lib/data";

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="mb-3 font-display text-base font-bold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">{children}</p>;
}

export function PortalFrame({ children }: { children: (a: Athlete) => ReactNode }) {
  const { data, isLoading, error } = useQuery(myAthleteQuery);
  return (
    <div className="mx-auto w-full max-w-[430px] space-y-4 pb-24">
      {isLoading ? (
        <Empty>Loading…</Empty>
      ) : error ? (
        <Empty>{(error as Error).message}</Empty>
      ) : !data ? (
        <Empty>Your account isn't linked to an athlete profile yet. Ask the staff to link it.</Empty>
      ) : (
        children(data)
      )}
    </div>
  );
}

export function SessionRow({ s }: { s: Session }) {
  const d = new Date(s.starts_at);
  return (
    <li className="flex gap-3 rounded-xl border border-border p-3">
      <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-muted py-1 text-foreground">
        <span className="text-[10px] uppercase">{d.toLocaleDateString(undefined, { month: "short" })}</span>
        <span className="font-display text-lg font-bold leading-none">{d.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold text-foreground">{SESSION_TYPES[s.session_type as keyof typeof SESSION_TYPES] ?? s.session_type}</p>
        <p className="text-muted-foreground">
          {d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
          {s.duration_minutes ? ` · ${s.duration_minutes} min` : ""}
          {s.location ? ` · ${s.location}` : ""}
        </p>
        {s.staff_name && <p className="text-muted-foreground">With {s.staff_name}</p>}
      </div>
      <span className="self-start rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
        {SESSION_STATUS[s.status as keyof typeof SESSION_STATUS] ?? s.status}
      </span>
    </li>
  );
}
