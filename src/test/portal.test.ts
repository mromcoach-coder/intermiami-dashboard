import { describe, expect, it } from "vitest";
import { activePlan, isPortalPath, splitSessions } from "@/lib/portal";

describe("athlete portal", () => {
  it("athletes may only open portal and wellness pages", () => {
    expect(isPortalPath("/portal/plan")).toBe(true);
    expect(isPortalPath("/wellness/abc")).toBe(true);
    expect(isPortalPath("/")).toBe(false);
    expect(isPortalPath("/reports")).toBe(false);
    expect(isPortalPath("/athletes")).toBe(false);
  });
  it("active plan skips completed plans", () => {
    expect(activePlan([{ status: "completed", approved_at: "2026-01-01" }, { status: "on_track", approved_at: "2026-01-01" }])).toEqual({ status: "on_track", approved_at: "2026-01-01" });
    expect(activePlan([{ status: "completed", approved_at: "2026-01-01" }])).toBeNull();
  });
  it("active plan skips plans a physio has not approved yet", () => {
    expect(activePlan([{ status: "on_track", approved_at: null }])).toBeNull();
    expect(activePlan([{ status: "on_track", approved_at: null }, { status: "on_track", approved_at: "2026-01-01" }])).toEqual({ status: "on_track", approved_at: "2026-01-01" });
  });
  it("attendance counts completed vs missed only", () => {
    const now = new Date("2026-10-30T12:00:00Z");
    const r = splitSessions(
      [
        { starts_at: "2026-10-20T10:00:00Z", status: "completed" },
        { starts_at: "2026-10-21T10:00:00Z", status: "missed" },
        { starts_at: "2026-10-22T10:00:00Z", status: "cancelled" },
        { starts_at: "2026-11-02T10:00:00Z", status: "scheduled" },
      ],
      now,
    );
    expect(r.upcoming).toHaveLength(1);
    expect(r.attendance).toBe(50);
  });
});
