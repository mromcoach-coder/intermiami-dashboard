# Step 5 — Injury Register

Builds on the existing Injury Register screen and the injuries already used by athlete profiles, the dashboard and each player's Injuries & surgeries page. No athlete records are duplicated. Surgeries stay where they are.

## What you will get

**Injury directory (Injury Register menu)**
- One row per injury showing: injury ID (for example INJ-0001), athlete photo and name, injury date, category, body region, status, rehab phase, assigned professional and next review.
- Search by athlete, ID, category or region. Filters for status, category, body region and phase. Sort by date, athlete, next review or status.
- A "Register injury" button for authorised staff.

**Register / edit injury**
- Fields: athlete (picked from the existing roster), injury date, category (the existing list: Hamstring, Knee, Ankle, Groin, Calf, Other), body region, side (left / right / both / not applicable), description, responsible professional, status, initial rehab phase, review date, clinical notes.
- Staff type what they observe. The app does not suggest diagnoses, plans, or return-to-play decisions.
- "Cleared to return" can only be set by hand by a physio or doctor, and the app records who set it and when.

**Injury detail page**
- Injury information and athlete information.
- Injury history: every change to status, phase or review date, with date and author.
- Rehab phase history.
- Linked rehab plans, linked sessions, follow-ups and review history.

**Delete safely**
- Default action is **Archive**: it is hidden from the register but its history is kept. You can restore it.
- Permanent delete only for injuries with no linked plans, sessions or follow-ups, and only after you type a confirmation.

**Security**
- Only staff can create or edit. Archive and delete are limited to physio and doctor.
- Athletes cannot create, edit or delete. In the portal they see only a limited summary of their own injuries: category, region, status and expected return. No notes and no description.
- Clinical notes are visible only to physio and doctor. Coaches and S&C see everything else.

## Things you didn't ask for (flag)
- Auto-generated injury ID format "INJ-0001".
- Change history stored automatically.
- Restore button for archived injuries.
- Typed confirmation before permanent delete.

## Technical details
- Migration on `injuries`: add `injury_code` (sequence default), `body_region`, `side`, `phase`, `next_review`, `archived` (default false), `archived_at`, `cleared_by`, `cleared_at`. All nullable or with a default, so this is additive.
- New `injury_events` table (injury_id, field, old/new value, actor, created_at), filled by a trigger on insert/update. Staff can read it; there are no direct writes.
- Clinical notes go in a new `injury_clinical_notes` table, readable and writable only by physio and doctor through `has_role`. The existing `clinical_notes` table is left untouched.
- Add `injury_id` to `sessions` and `reviews` (nullable) so sessions and reviews can be linked. Plans already have `injury_id`.
- RLS: existing staff policies stay. DELETE is limited to physio and doctor, plus a trigger that blocks the delete if anything is linked. Update `my_injury_summary()` to add region and hide archived injuries.
- Routes: rewrite `injury-register.tsx` (search/filter/sort state in the URL). New `injury-register_.$injuryId.tsx` detail page. Shared `InjuryDialog` component for create/edit.
- Existing queries filter out `archived = true`, so the dashboard and profile counts stay correct.
- Tests: permanent delete is blocked when an injury has linked records, and the "cleared" action is available only to physio and doctor.
