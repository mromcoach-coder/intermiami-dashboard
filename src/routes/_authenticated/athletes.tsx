import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { Avatar } from "@/components/AppShell";
import { athletesQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/athletes")({
  head: () => ({
    meta: [
      { title: "Athlete Profiles | Football Rehab & Performance" },
      { name: "description", content: "Individual athlete profiles for the first-team squad." },
      { property: "og:title", content: "Athlete Profiles | Football Rehab & Performance" },
      { property: "og:description", content: "Individual athlete profiles for the first-team squad." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { data = [], isLoading } = useQuery(athletesQuery);
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary-strong"><Users className="h-5 w-5" /></span>
        <div>
          <h1 className="font-display text-xl font-bold text-foreground">Athlete Profiles</h1>
          <p className="text-sm text-muted-foreground">Roster details only. Medical records are shown to authorised staff.</p>
        </div>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No athlete profiles available.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {data.map((a) => (
            <li key={a.id}>
              <Link to="/athletes/$athleteId" params={{ athleteId: a.id }} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 hover:border-primary">
              <Avatar name={a.full_name} photoUrl={a.photo_url} className="h-24 w-24 text-2xl sm:h-28 sm:w-28" />
              <div className="min-w-0">
                <p className="font-display text-2xl font-bold text-primary-strong">{a.jersey_number != null ? `#${a.jersey_number}` : "—"}</p>
                <p className="truncate font-display text-base font-bold text-foreground">{a.full_name}</p>
                <p className="text-sm text-muted-foreground">{a.position ?? "Position not listed"}</p>
                <p className="text-xs text-muted-foreground">{a.team}</p>
              </div>
            </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
