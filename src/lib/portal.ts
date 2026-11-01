import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Exercise = Tables<"rehab_exercises">;

/** The signed-in athlete's own roster row (RLS returns only their row). */
export const myAthleteQuery = queryOptions({
  queryKey: ["portal", "athlete"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const { data, error } = await supabase.from("athletes").select("*").eq("user_id", u.user.id).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
});

/** Athletes only see plans a physio has approved (RLS also enforces this). */
export const myPlansQuery = (athleteId: string) =>
  queryOptions({
    queryKey: ["portal", "plans", athleteId],
    queryFn: async () => {
      const { data, error } = await supabase.from("rehab_plans").select("*").eq("athlete_id", athleteId).not("approved_at", "is", null).order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

export const exercisesQuery = (planId: string) =>
  queryOptions({
    queryKey: ["portal", "exercises", planId],
    queryFn: async () => {
      const { data, error } = await supabase.from("rehab_exercises").select("*").eq("plan_id", planId).order("sort_order");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

export const mySessionsQuery = (athleteId: string) =>
  queryOptions({
    queryKey: ["portal", "sessions", athleteId],
    queryFn: async () => {
      const { data, error } = await supabase.from("sessions").select("*").eq("athlete_id", athleteId).order("starts_at");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

/** Injury summary without staff-only details (description, responsible staff). */
export const myInjuriesQuery = queryOptions({
  queryKey: ["portal", "injuries"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("my_injury_summary");
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

/** Active plan = most recent approved plan that is not completed. */
export function activePlan<T extends { status: string; approved_at?: string | null }>(plans: T[]) {
  return plans.find((p) => p.status !== "completed" && p.approved_at != null) ?? null;
}

export function splitSessions<T extends { starts_at: string; status: string }>(sessions: T[], now = new Date()) {
  const upcoming = sessions.filter((s) => new Date(s.starts_at) >= now && s.status === "scheduled");
  const history = sessions.filter((s) => !upcoming.includes(s)).reverse();
  const done = history.filter((s) => s.status === "completed" || s.status === "missed");
  const attended = done.filter((s) => s.status === "completed").length;
  return { upcoming, history, attendance: done.length ? Math.round((attended / done.length) * 100) : null };
}

export const PORTAL_PATHS = ["/portal", "/wellness"];
export function isPortalPath(p: string) {
  return PORTAL_PATHS.some((x) => p === x || p.startsWith(x + "/") || p.startsWith(x + "_"));
}
