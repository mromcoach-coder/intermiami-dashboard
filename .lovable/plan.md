# Step 5 — Finish the Injury Register

The database part and most screens from Step 5 are already in place (injury ID, region, side, phase, review date, archive, change history, physio/doctor-only notes, detail page). This plan finishes and checks them.

## What will be done
1. Fix the build error on the Injury Register screen so the menu page loads again.
2. Check in the browser, signed in as staff: list, search, filters, sorting, register an injury, edit it, open its detail page, archive and restore it.
3. Confirm athletes cannot open the register and only see the limited summary in their portal.
4. Add the two planned checks: permanent delete is blocked when an injury has linked records, and "Cleared to return" is only for physio and doctor.
5. Any test injury created during checks is labelled PRUEBA and deleted afterwards.

## Not included (ask if wanted)
- Choosing an injury when booking a session or a review (the link exists in the database only).

## Technical details
- Fix type errors in `injury-register.tsx` against regenerated types; keep search state in the URL.
- Tests in `src/test/injuries.test.ts` for `canHardDelete` and `canClinicalDecide`.
