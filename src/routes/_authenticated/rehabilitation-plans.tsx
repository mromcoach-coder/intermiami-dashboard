import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/rehabilitation-plans")({
  head: () => ({
    meta: [
      { title: "Rehabilitation Plans | Football Rehab & Performance" },
      { name: "description", content: "Rehabilitation Plans — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Rehabilitation Plans | Football Rehab & Performance" },
      { property: "og:description", content: "Rehabilitation Plans — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/rehabilitation-plans" />;
}
