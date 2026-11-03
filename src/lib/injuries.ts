import type { AppRole } from "@/hooks/useAuth";
import type { Injury } from "@/lib/data";

export const BODY_REGIONS = ["Head / neck", "Shoulder", "Arm / elbow", "Wrist / hand", "Chest / ribs", "Back", "Hip / groin", "Thigh", "Knee", "Lower leg", "Ankle", "Foot", "Other"] as const;
export const SIDES = { left: "Left", right: "Right", both: "Both", na: "Not applicable" } as const;
export const INJURY_STATUS = { active: "Active", resolved: "Resolved", cleared: "Cleared to return" } as const;

/** Only physios and doctors can clear for return to play, archive or delete. */
export const canClinicalDecide = (roles: AppRole[]) => roles.includes("physio") || roles.includes("doctor");
export const canSeeClinicalNotes = canClinicalDecide;

export type LinkCounts = { plans: number; sessions: number; reviews: number; followups: number; surgeries: number };
/** Permanent delete is allowed only when nothing references the injury. */
export const canHardDelete = (c: LinkCounts) => Object.values(c).every((n) => n === 0);

export type InjuryFilter = { q: string; status: string; category: string; region: string; phase: string; sort: string };

export function filterInjuries(rows: Injury[], names: Record<string, string>, f: InjuryFilter) {
  const s = f.q.trim().toLowerCase();
  return rows
    .filter((i) => (f.status === "archived" ? i.archived : !i.archived && (f.status === "all" || i.status === f.status)))
    .filter((i) => f.category === "all" || i.category === f.category)
    .filter((i) => f.region === "all" || i.body_region === f.region)
    .filter((i) => f.phase === "all" || (f.phase === "none" ? !i.phase : i.phase === f.phase))
    .filter((i) => !s || [names[i.athlete_id], i.injury_code, i.category, i.body_region].some((v) => v?.toLowerCase().includes(s)))
    .sort((a, b) => {
      if (f.sort === "athlete") return (names[a.athlete_id] ?? "").localeCompare(names[b.athlete_id] ?? "");
      if (f.sort === "review") return (a.next_review ?? "9999").localeCompare(b.next_review ?? "9999");
      if (f.sort === "status") return a.status.localeCompare(b.status);
      return b.registered_on.localeCompare(a.registered_on);
    });
}
