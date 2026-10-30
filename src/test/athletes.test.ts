import { describe, expect, it } from "vitest";
import { athleteHealth, sessionSummary, type Injury, type RehabPlan, type Session } from "@/lib/data";

describe("athleteHealth", () => {
  it("counts only active injuries and non-completed plans", () => {
    const inj = [{ athlete_id: "a", status: "resolved" }, { athlete_id: "b", status: "active" }] as Injury[];
    const plans = [{ athlete_id: "a", status: "completed", phase: "early" }, { athlete_id: "b", status: "on_track", phase: "advanced" }] as RehabPlan[];
    expect(athleteHealth("a", inj, plans)).toEqual({ injured: false, phase: null });
    expect(athleteHealth("b", inj, plans)).toEqual({ injured: true, phase: "advanced" });
  });
});

describe("sessionSummary", () => {
  const s = (over: Partial<Session>) =>
    ({ status: "completed", duration_minutes: 60, rpe: 5, session_load: 300, ...over }) as Session;

  it("counts minutes, load, effort and attendance from completed and missed sessions only", () => {
    const t = sessionSummary([
      s({}),
      s({ status: "missed", duration_minutes: null, rpe: null, session_load: null }),
      s({ status: "scheduled", duration_minutes: null, rpe: null, session_load: null }),
    ]);
    expect(t).toEqual({ total: 3, completed: 1, missed: 1, minutes: 60, load: 300, avgRpe: 5, attendance: 50 });
  });

  it("leaves attendance and average effort empty when no session has been attended", () => {
    const t = sessionSummary([s({ status: "scheduled" })]);
    expect(t.total).toBe(1);
    expect(t.minutes).toBe(0);
    expect(t.load).toBe(0);
    expect(t.avgRpe).toBeNull();
    expect(t.attendance).toBeNull();
  });

  it("averages effort across completed sessions that recorded it", () => {
    const t = sessionSummary([s({ rpe: 4, session_load: 240 }), s({ rpe: 7, session_load: 420 }), s({ rpe: null, session_load: null })]);
    expect(t.avgRpe).toBe(5.5);
    expect(t.minutes).toBe(180);
    expect(t.load).toBe(660);
  });
});
