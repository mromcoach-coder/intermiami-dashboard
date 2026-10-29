import { describe, it, expect } from "vitest";
import { buildRecords, average, dailySeries, completionRate, groupComparison, surveyStatus, repeatedlyMissed, type SurveyRow, type ResponseRow } from "@/lib/wellness";

// Synthetic test data only — not real players.
const sv = (id: string, athlete: string, status: string, at: string, type = "hydrotherapy"): SurveyRow => ({
  id, athlete_id: athlete, session_id: `s-${id}`, status, submitted_at: status === "submitted" ? at : null, submitted_by: null,
  recorded_by_staff: false, created_by: null, created_at: at, updated_at: at,
  sessions: { session_type: type, starts_at: at, status: "completed" },
});
const rsp = (survey: string, q: string, n: number | null, t: string | null = null): ResponseRow => ({
  id: `${survey}-${q}`, survey_id: survey, question: q, value_numeric: n, value_text: t, created_at: "",
});

describe("wellness calculations", () => {
  const surveys = [sv("a", "TEST-1", "submitted", "2026-10-20T10:00:00"), sv("b", "TEST-2", "submitted", "2026-10-20T11:00:00"), sv("c", "TEST-1", "pending", "2026-10-21T10:00:00")];
  const responses = [rsp("a", "fatigue", 4), rsp("b", "fatigue", 2), rsp("a", "pain", null, "yes"), rsp("b", "pain", null, "no"), rsp("c", "fatigue", 5)];
  const recs = buildRecords(surveys, responses);

  it("only counts submitted surveys", () => expect(recs).toHaveLength(2));
  it("averages fatigue across submissions", () => expect(average(recs, "fatigue")).toBe(3));
  it("returns null average with no data", () => expect(average([], "fatigue")).toBeNull());
  it("counts athletes with pain per day", () => {
    const d = dailySeries(recs, new Date("2026-10-20T00:00:00"), new Date("2026-10-21T00:00:00"));
    expect(d[0]?.pain).toBe(1);
    expect(d[1]?.n).toBe(0);
  });
  it("completion rate is submitted / all", () => expect(completionRate(surveys)).toBe(67));
  it("hides session-type groups below 3 surveys", () => {
    const g = groupComparison(recs).find((r) => r["group"] === "Hydrotherapy");
    expect(g?.["enough"]).toBe(false);
    expect(g?.["fatigue"]).toBeNull();
  });
  it("marks a survey overdue after the configured hours", () => {
    expect(surveyStatus(surveys[2]!, new Date("2026-10-22T11:00:00"), 24)).toBe("overdue");
    expect(surveyStatus(surveys[2]!, new Date("2026-10-21T20:00:00"), 24)).toBe("pending");
  });
  it("flags athletes whose last N surveys are all overdue", () => {
    const s = [sv("x", "TEST-3", "pending", "2026-10-01T10:00:00"), sv("y", "TEST-3", "pending", "2026-10-02T10:00:00")];
    expect(repeatedlyMissed(s, new Date("2026-10-10T00:00:00"), 24, 2)).toHaveLength(1);
    expect(repeatedlyMissed(s, new Date("2026-10-10T00:00:00"), 24, 3)).toHaveLength(0);
  });
});
