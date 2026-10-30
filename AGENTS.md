<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Navigation items live in src/lib/nav.ts; the shell (fixed sidebar on lg+, drawer below) is src/components/AppShell.tsx, rendered by src/routes/_authenticated/route.tsx. All app pages live under src/routes/_authenticated/; /auth is the only public page. Why: one gate and one menu source.
- Roles live in public.user_roles; RLS uses is_staff()/my_athlete_id() security-definer helpers. Staff (coach, sc_coach, physio) manage everything; athletes read only their own rows. Roster (athletes) is separate from clinical tables. Why: permissions enforced in the database, not just UI.
- Every failed page load surfaces through src/components/RecoveryScreen.tsx (router defaultErrorComponent + root boundary + RecoveryOverlay for code files the browser couldn't fetch) or the plain-DOM BootFallback rendered in __root.tsx; new routes reuse these instead of bespoke error markup. Why: one recovery message the user can trust, including when React itself never mounts.
- Wellness answers are written only through the save_wellness_survey() database function (validation, no re-submission, audit log, review flags); tables have no direct insert/update grants for users. Surveys are created by a trigger when a session is marked completed. Why: duplicate prevention and permissions live in the database.
- AI calls go through server functions in src/lib/*.functions.ts using the Lovable AI Gateway (LOVABLE_API_KEY server-only), reading data via the caller's RLS client. Why: the model only sees what the user may see.
- Role assignment and athlete-login linking are limited to can_manage_roles() (doctor/physio/S&C; coach only until one exists), enforced by user_roles policies and an athletes trigger; UI lives in /settings. Why: staff roles granted only by authorized people.
