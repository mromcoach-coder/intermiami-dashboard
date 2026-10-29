import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type SurveyRow = Tables<"wellness_surveys"> & {
  sessions: { session_type: string; starts_at: string; status: string } | null;
};
export type ResponseRow = Tables<"wellness_responses">;
export type FlagRow = Tables<"wellness_review_flags">;
export type FlagSettings = Tables<"wellness_flag_settings">;

export const SCALE_KEYS = ["sleep_quality", "fatigue", "soreness", "stress", "mood", "readiness"] as const;
export type ScaleKey = (typeof SCALE_KEYS)[number];
export type MeasureKey = ScaleKey | "sleep_hours";
export const MEASURES: MeasureKey[] = ["sleep_quality", "sleep_hours", "fatigue", "soreness", "stress", "mood", "readiness"];

export const MEASURE_LABEL: Record<MeasureKey, string> = {
  sleep_quality: "Sleep quality",
  sleep_hours: "Sleep duration (h)",
  fatigue: "Fatigue",
  soreness: "Muscle soreness",
  stress: "Stress",
  mood: "Mood",
  readiness: "Recovery / readiness",
};

export const SCALE_ANCHORS: Record<ScaleKey, [string, string]> = {
  sleep_quality: ["Very poor", "Excellent"],
  fatigue: ["Very fresh", "Extremely fatigued"],
  soreness: ["None", "Severe"],
  stress: ["Very relaxed", "Extremely stressed"],
  mood: ["Very poor", "Excellent"],
  readiness: ["Not ready", "Fully recovered and ready"],
};

export const BODY_AREAS = ["Head / neck", "Shoulder", "Back", "Hip / groin", "Hamstring", "Quadriceps", "Knee", "Calf", "Ankle", "Foot", "Other"] as const;

/** Five comparison groups requested for session analysis. */
export const SESSION_GROUP: Record<string, string> = {
  team_training: "Training",
  strength_conditioning: "Gym",
  physiotherapy: "Rehabilitation",
  rehab_training: "Rehabilitation",
  hydrotherapy: "Hydrotherapy",
  pilates: "Pilates / recovery",
  recovery: "Pilates / recovery",
};
export const SESSION_GROUPS = ["Training", "Gym", "Rehabilitation", "Hydrotherapy", "Pilates / recovery"] as const;

export const FLAG_LABEL: Record<string, string> = {
  pain_reported: "Pain or discomfort reported",
  fatigue_above_baseline: "Fatigue above own baseline",
  soreness_above_baseline: "Soreness above own baseline",
  readiness_declining: "Readiness declining",
  sleep_declining: "Sleep quality declining",
  missed_surveys: "Surveys repeatedly missed",
};

/** Minimum submissions per group before a comparison is shown. */
export const MIN_GROUP_SAMPLE = 3;

async function all<T>(p: PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export const surveysQuery = queryOptions({
  queryKey: ["wellness", "surveys"],
  queryFn: () =>
    all<SurveyRow>(
      supabase.from("wellness_surveys").select("*, sessions(session_type, starts_at, status)").order("created_at", { ascending: false }) as never,
    ),
});
export const responsesQuery = queryOptions({
  queryKey: ["wellness", "responses"],
  queryFn: () => all<ResponseRow>(supabase.from("wellness_responses").select("*")),
});
export const flagsQuery = queryOptions({
  queryKey: ["wellness", "flags"],
  queryFn: () => all<FlagRow>(supabase.from("wellness_review_flags").select("*").order("created_at", { ascending: false })),
});
export const flagSettingsQuery = queryOptions({
  queryKey: ["wellness", "settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("wellness_flag_settings").select("*").maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
});

export type Answers = Partial<Record<MeasureKey, number>> & { pain?: boolean; pain_area?: string | undefined; pain_comment?: string | undefined };

export type WellnessRecord = {
  surveyId: string;
  athleteId: string;
  sessionType: string;
  sessionAt: string;
  submittedAt: string;
  answers: Answers;
};

export function answersFor(surveyId: string, responses: ResponseRow[]): Answers {
  const a: Answers = {};
  for (const r of responses) {
    if (r.survey_id !== surveyId) continue;
    if (r.question === "pain") a.pain = r.value_text === "yes";
    else if (r.question === "pain_area") a.pain_area = r.value_text ?? undefined;
    else if (r.question === "pain_comment") a.pain_comment = r.value_text ?? undefined;
    else if (r.value_numeric != null) a[r.question as MeasureKey] = Number(r.value_numeric);
  }
  return a;
}

export function buildRecords(surveys: SurveyRow[], responses: ResponseRow[]): WellnessRecord[] {
  const bySurvey = new Map<string, ResponseRow[]>();
  for (const r of responses) {
    const list = bySurvey.get(r.survey_id) ?? [];
    list.push(r);
    bySurvey.set(r.survey_id, list);
  }
  return surveys
    .filter((s) => s.status === "submitted" && s.submitted_at)
    .map((s) => ({
      surveyId: s.id,
      athleteId: s.athlete_id,
      sessionType: s.sessions?.session_type ?? "",
      sessionAt: s.sessions?.starts_at ?? s.created_at,
      submittedAt: s.submitted_at as string,
      answers: answersFor(s.id, bySurvey.get(s.id) ?? []),
    }))
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
}

export type SurveyStatus = "completed" | "draft" | "pending" | "overdue";
export function surveyStatus(s: Pick<SurveyRow, "status" | "created_at"> & { sessions: { starts_at: string } | null }, now: Date, overdueHours: number): SurveyStatus {
  if (s.status === "submitted") return "completed";
  const start = new Date(s.sessions?.starts_at ?? s.created_at).getTime();
  if (now.getTime() - start > overdueHours * 3600_000) return "overdue";
  return s.status === "draft" ? "draft" : "pending";
}

export function average(records: WellnessRecord[], key: MeasureKey): number | null {
  const vals = records.map((r) => r.answers[key]).filter((v): v is number => typeof v === "number");
  if (vals.length === 0) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
}

export function dayKey(d: string | Date) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

export function daysBetween(from: Date, to: Date): string[] {
  const out: string[] = [];
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (d <= end) {
    out.push(dayKey(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function inRange(iso: string, from: Date, to: Date) {
  const k = dayKey(iso);
  return k >= dayKey(from) && k <= dayKey(to);
}

export type DailyPoint = { day: string; n: number; pain: number } & Partial<Record<MeasureKey, number | null>>;
export function dailySeries(records: WellnessRecord[], from: Date, to: Date): DailyPoint[] {
  return daysBetween(from, to).map((day) => {
    const rs = records.filter((r) => dayKey(r.submittedAt) === day);
    const p: DailyPoint = { day, n: rs.length, pain: new Set(rs.filter((r) => r.answers.pain).map((r) => r.athleteId)).size };
    for (const m of MEASURES) p[m] = average(rs, m);
    return p;
  });
}

/** Week starts Monday, local time. */
export function weekKey(iso: string) {
  const d = new Date(iso);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return dayKey(d);
}
export function weeklySeries(records: WellnessRecord[]) {
  const groups = new Map<string, WellnessRecord[]>();
  for (const r of records) {
    const k = weekKey(r.submittedAt);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, rs]) => {
      const p: Record<string, number | string | null> = { week, n: rs.length };
      for (const m of MEASURES) p[m] = average(rs, m);
      return p;
    });
}

/** Completion rate per day based on the session date each survey belongs to. */
export function completionSeries(surveys: SurveyRow[], from: Date, to: Date) {
  return daysBetween(from, to).map((day) => {
    const ss = surveys.filter((s) => dayKey(s.sessions?.starts_at ?? s.created_at) === day);
    const done = ss.filter((s) => s.status === "submitted").length;
    return { day, total: ss.length, done, rate: ss.length ? Math.round((done / ss.length) * 100) : null };
  });
}

export function completionRate(surveys: Pick<SurveyRow, "status">[]): number | null {
  if (surveys.length === 0) return null;
  return Math.round((surveys.filter((s) => s.status === "submitted").length / surveys.length) * 100);
}

export function groupComparison(records: WellnessRecord[]) {
  return SESSION_GROUPS.map((g) => {
    const rs = records.filter((r) => SESSION_GROUP[r.sessionType] === g);
    const enough = rs.length >= MIN_GROUP_SAMPLE;
    const row: Record<string, number | string | boolean | null> = { group: g, n: rs.length, enough };
    for (const m of MEASURES) row[m] = enough ? average(rs, m) : null;
    return row;
  });
}

/** Athletes whose most recent `n` surveys (by session date) were all overdue. */
export function repeatedlyMissed(surveys: SurveyRow[], now: Date, overdueHours: number, n: number) {
  const byAthlete = new Map<string, SurveyRow[]>();
  for (const s of surveys) byAthlete.set(s.athlete_id, [...(byAthlete.get(s.athlete_id) ?? []), s]);
  const out: { athleteId: string; dates: string[] }[] = [];
  for (const [athleteId, list] of byAthlete) {
    const recent = [...list]
      .sort((a, b) => (b.sessions?.starts_at ?? b.created_at).localeCompare(a.sessions?.starts_at ?? a.created_at))
      .slice(0, n);
    if (recent.length === n && recent.every((s) => surveyStatus(s, now, overdueHours) === "overdue")) {
      out.push({ athleteId, dates: recent.map((s) => s.sessions?.starts_at ?? s.created_at) });
    }
  }
  return out;
}

export function fmtDateTime(d: string) {
  return new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
export function fmtDay(k: string) {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y!, m! - 1, d!).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
