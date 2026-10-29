import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Shirt } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { athletesQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/squad")({
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s["q"] === "string" ? s["q"] : "" }),
  head: () => ({
    meta: [
      { title: "First-Team Squad | Football Rehab & Performance" },
      { name: "description", content: "Verified first-team roster directory." },
      { property: "og:title", content: "First-Team Squad | Football Rehab & Performance" },
      { property: "og:description", content: "Verified first-team roster directory." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SquadPage,
});

function SquadPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data = [], isLoading } = useQuery(athletesQuery);
  const list = data.filter((a) => a.full_name.toLowerCase().includes(q.toLowerCase()));

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary-strong"><Shirt className="h-5 w-5" /></span>
        <div>
          <h1 className="font-display text-xl font-bold text-foreground">First-Team Squad</h1>
          <p className="text-sm text-muted-foreground">{data.length} players · source: official club roster page</p>
        </div>
      </div>
      <input
        type="search"
        value={q}
        onChange={(e) => navigate({ search: { q: e.target.value }, replace: true })}
        placeholder="Search players…"
        className="h-11 w-full max-w-sm rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
      />
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No players found.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {list.map((a) => (
            <li key={a.id}>
              <Link to="/athletes/$athleteId" params={{ athleteId: a.id }} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 hover:border-primary">
              <Avatar name={a.full_name} photoUrl={a.photo_url} className="h-11 w-11 text-sm sm:h-12 sm:w-12" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">{a.full_name}</p>
                <p className="text-xs text-muted-foreground">{a.position ?? "Position not listed"}</p>
              </div>
              <span className="font-display text-lg font-bold text-primary-strong">{a.jersey_number != null ? `#${a.jersey_number}` : "—"}</span>
            </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
