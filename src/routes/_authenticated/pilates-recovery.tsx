import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/pilates-recovery")({
  head: () => ({
    meta: [
      { title: "Pilates & Recovery | Football Rehab & Performance" },
      { name: "description", content: "Pilates & Recovery — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Pilates & Recovery | Football Rehab & Performance" },
      { property: "og:description", content: "Pilates & Recovery — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/pilates-recovery" />;
}
