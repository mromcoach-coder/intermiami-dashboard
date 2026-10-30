import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/components/AppShell";
import { Card, Empty, PortalFrame } from "@/components/portal/PortalParts";
import { myInjuriesQuery } from "@/lib/portal";
import { fmtDate, type Athlete } from "@/lib/data";

const T = "My Profile | Football Rehab & Performance";
const D = "Your athlete profile (read-only).";
export const Route = createFileRoute("/_authenticated/portal_/profile")({
  head: () => ({
    meta: [
      { title: T }, { name: "description", content: D },
      { property: "og:title", content: T }, { property: "og:description", content: D },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <PortalFrame>{(a) => <Profile a={a} />}</PortalFrame>,
});

function Profile({ a }: { a: Athlete }) {
  const inj = useQuery(myInjuriesQuery);
  const rows: [string, string | null][] = [
    ["Athlete ID", a.athlete_code],
    ["Number", a.jersey_number != null ? `#${a.jersey_number}` : null],
    ["Position", a.position],
    ["Team", a.team],
    ["Sport", a.sport],
    ["Date of birth", a.birth_date ? fmtDate(a.birth_date) : null],
    ["Height", a.height_cm ? `${a.height_cm} cm` : null],
    ["Weight", a.weight_kg ? `${a.weight_kg} kg` : null],
  ];
  return (
    <>
      <div className="flex flex-col items-center gap-2 text-center">
        <Avatar name={a.full_name} photoUrl={a.photo_url} className="h-28 w-28 text-xl" />
        <h1 className="font-display text-2xl font-extrabold text-foreground">{a.full_name}</h1>
      </div>
      <Card title="My information">
        <dl className="divide-y divide-border text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between py-2">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-medium text-foreground">{v ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card title="My injuries">
        {!inj.data?.length ? (
          <Empty>No injuries recorded.</Empty>
        ) : (
          <ul className="space-y-2 text-sm">
            {inj.data.map((i) => (
              <li key={i.id} className="rounded-xl border border-border p-3">
                <p className="font-semibold text-foreground">{i.category} · {i.status === "active" ? "Active" : "Resolved"}</p>
                <p className="text-muted-foreground">
                  Since {fmtDate(i.registered_on)}
                  {i.expected_return ? ` · Expected return ${fmtDate(i.expected_return)}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="text-xs text-muted-foreground">Contact staff if anything here is wrong.</p>
    </>
  );
}
