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

- Navigation items live in src/lib/nav.ts and the shared shell (header + slide-out sidebar, 430px frame) in src/components/AppShell.tsx, wrapped around <Outlet /> in __root; one route file per nav item. Why: single source for menu and page titles.
