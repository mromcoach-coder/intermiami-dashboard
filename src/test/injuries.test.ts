import { describe, expect, it } from "vitest";
import { canClinicalDecide, canHardDelete } from "@/lib/injuries";

describe("injury rules", () => {
  it("blocks permanent delete when anything is linked", () => {
    expect(canHardDelete({ plans: 1, sessions: 0, reviews: 0, followups: 0, surgeries: 0 })).toBe(false);
    expect(canHardDelete({ plans: 0, sessions: 0, reviews: 0, followups: 0, surgeries: 0 })).toBe(true);
  });
  it("only physio and doctor can clear to return", () => {
    expect(canClinicalDecide(["physio"])).toBe(true);
    expect(canClinicalDecide(["doctor"])).toBe(true);
    expect(canClinicalDecide(["coach", "sc_coach"])).toBe(false);
  });
});
