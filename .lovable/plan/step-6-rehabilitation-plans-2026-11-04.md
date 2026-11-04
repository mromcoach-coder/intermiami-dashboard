# Step 6 — Rehabilitation Plans

Builds on the plans and exercises that already exist: the Rehabilitation Plans menu list, each player's Rehab plans screen, physio approval, and the athlete portal. No data is copied or duplicated. The PRUEBA plan for Messi stays as it is.

## Rules (as you chose)
- Physios and S&C coaches create and edit plans and exercises, change status and phase, and archive plans.
- Coaches and doctors can view plans but not change them.
- A physio still has to approve a plan before the athlete sees it.
- Athletes only view their own approved plans. Nothing they see can be edited.
- The app never moves a player to the next phase and never clears a return to play. Staff do both by hand.

## What you will get

**Plan directory (Rehabilitation Plans menu)**
- One row per plan with: player, linked injury (ID), plan name, phase, status, responsible professional, start date, review date and approval.
- Search, plus filters for phase, status and archived plans.
- A "New plan" button for physio and S&C.

**Plan form**
- Fields: player, injury (only that player's injuries), responsible professional, plan name, start date, review date, phase, status and instructions.
- **Phases:** Early, Intermediate, and Advanced / Return to play. Each phase shows its short description from your brief, as a label only.

**Plan detail page**
- Plan information, linked player and injury, and approval.
- **Exercises:** add, edit, remove, and move up or down. Fields: name, description, sets, reps, duration, intensity/load, frequency, instructions, and completed yes/no.
- **Phase history:** previous phase, new phase, date, who made the change, and a note. A note is asked for whenever staff change the phase.
- Archive and restore buttons. Archived plans are hidden from the athlete.

**Athlete portal**
- Read-only: current phase and what it means, instructions, exercises, and progress (how many exercises are done).

## Things you didn't ask for
- Approval status shown in the directory.
- Move up/down buttons to reorder exercises.
- The "exercises done" count in the portal.

## Technical details
- Additive migration:
  - `rehab_plans`: add `responsible_staff` text, `start_date` date, `archived` bool default false, `archived_at`.
  - `rehab_exercises`: add `intensity`, `frequency`, `completed` bool default false.
- New `rehab_phase_events` table (plan_id, old_phase, new_phase, note, actor, created_at). It is written by a trigger when the phase changes. The note is passed through the plan's update via a transient `phase_note` column that the trigger copies and clears. Staff can read it. The athlete can read events for their own approved plans. Nobody can write to it directly.
- RLS: existing write policies stay physio/S&C only. The athlete read policy adds `archived = false`.
- New route `rehabilitation-plans_.$planId.tsx`. Rewrite `rehabilitation-plans.tsx` with filters in the URL. Shared `PlanDialog` component, reused by the per-player screen.
- Update the portal query to exclude archived plans and show the new fields.
- Tests: the athlete-visible plan filter (approved and not archived), and the phase options (exactly 3).
- Check in the browser as coach (read-only) and as the Messi test athlete. No physio account exists, so I can't test creating a plan through the screen.
