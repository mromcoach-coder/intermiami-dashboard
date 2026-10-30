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
