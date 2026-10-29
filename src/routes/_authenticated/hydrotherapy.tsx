import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/hydrotherapy")({
  head: () => ({
    meta: [
      { title: "Hydrotherapy | Football Rehab & Performance" },
      { name: "description", content: "Hydrotherapy — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Hydrotherapy | Football Rehab & Performance" },
      { property: "og:description", content: "Hydrotherapy — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/hydrotherapy" />;
}
