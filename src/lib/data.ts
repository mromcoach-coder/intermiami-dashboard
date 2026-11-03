import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Athlete = Tables<"athletes">;
export type Injury = Tables<"injuries">;
export type RehabPlan = Tables<"rehab_plans">;
export type Session = Tables<"sessions">;
export type Review = Tables<"reviews">;

export const SESSION_TYPES = {
  team_training: "Team training",
  physiotherapy: "Physiotherapy",
  rehab_training: "Rehabilitation training",
  strength_conditioning: "Strength & conditioning",
  hydrotherapy: "Hydrotherapy",
  pilates: "Pilates",
  recovery: "Recovery",
} as const;
export type SessionType = keyof typeof SESSION_TYPES;

export const SESSION_STATUS = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  completed: "Completed",
  missed: "Missed",
  cancelled: "Cancelled",
} as const;

export const PHASES = {
  early: "Early rehabilitation",
  intermediate: "Intermediate rehabilitation",
  advanced: "Advanced / return to play",
} as const;

export const PLAN_STATUS = {
  on_track: "On track",
  progressing: "Progressing",
  monitoring: "Monitoring",
  completed: "Completed",
} as const;

export const INJURY_CATEGORIES = ["Hamstring", "Knee", "Ankle", "Groin", "Calf", "Other"] as const;

async function all<T>(p: PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export const athletesQuery = queryOptions({
  queryKey: ["athletes"],
  queryFn: () => all<Athlete>(supabase.from("athletes").select("*").eq("archived", false).order("jersey_number", { nullsFirst: false })),
});
export const injuriesQuery = queryOptions({
  queryKey: ["injuries"],
  queryFn: () => all<Injury>(supabase.from("injuries").select("*").eq("archived", false).order("registered_on", { ascending: false })),
});
/** Injuries including archived ones (register + detail pages). */
export const allInjuriesQuery = queryOptions({
  queryKey: ["injuries", "all"],
  queryFn: () => all<Injury>(supabase.from("injuries").select("*").order("registered_on", { ascending: false })),
});
export const plansQuery = queryOptions({
  queryKey: ["rehab_plans"],
  queryFn: () => all<RehabPlan>(supabase.from("rehab_plans").select("*")),
});
export const sessionsQuery = queryOptions({
  queryKey: ["sessions"],
  queryFn: () => all<Session>(supabase.from("sessions").select("*").order("starts_at")),
});
export const reviewsQuery = queryOptions({
  queryKey: ["reviews"],
  queryFn: () => all<Review>(supabase.from("reviews").select("*").order("scheduled_for")),
});

export function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function fmtDate(d: string | Date) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Every athlete including archived ones (staff use; archived rows keep their history). */
export const allAthletesQuery = queryOptions({
  queryKey: ["athletes", "all"],
  queryFn: () => all<Athlete>(supabase.from("athletes").select("*").order("full_name")),
});

export const ROSTER_STATUS = { active: "Active", inactive: "Inactive", loan: "On loan" } as const;

/** Injury status + current rehab phase for one athlete, from its own rows. */
export function athleteHealth(id: string, injuries: Injury[], plans: RehabPlan[]) {
  const injured = injuries.some((i) => i.athlete_id === id && i.status === "active");
  const plan = plans.find((p) => p.athlete_id === id && p.status !== "completed");
  return { injured, phase: (plan?.phase ?? null) as keyof typeof PHASES | null };
}

export type Surgery = Tables<"surgeries">;
export type Followup = Tables<"medical_followups">;
export const SURGERY_STATUS = { scheduled: "Scheduled", completed: "Completed", recovering: "Recovering", cleared: "Cleared" } as const;
export const surgeriesQuery = queryOptions({
  queryKey: ["surgeries"],
  queryFn: () => all<Surgery>(supabase.from("surgeries").select("*").order("surgery_date", { ascending: false })),
});
export const followupsQuery = queryOptions({
  queryKey: ["medical_followups"],
  queryFn: () => all<Followup>(supabase.from("medical_followups").select("*").order("followup_date", { ascending: false })),
});

/** Date with time of day, used by the per-athlete session log. */
export function fmtDateTime(d: string | Date) {
  return new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Totals for one athlete's sessions; only completed sessions carry minutes, load and effort. */
export function sessionSummary(sessions: Session[]) {
  const done = sessions.filter((s) => s.status === "completed");
  const missed = sessions.filter((s) => s.status === "missed");
  const withRpe = done.filter((s) => s.rpe != null);
  const attended = done.length + missed.length;
  return {
    total: sessions.length,
    completed: done.length,
    missed: missed.length,
    minutes: done.reduce((t, s) => t + (s.duration_minutes ?? 0), 0),
    load: done.reduce((t, s) => t + (s.session_load ?? 0), 0),
    avgRpe: withRpe.length ? Math.round((withRpe.reduce((t, s) => t + (s.rpe ?? 0), 0) / withRpe.length) * 10) / 10 : null,
    attendance: attended ? Math.round((done.length / attended) * 100) : null,
  };
}
