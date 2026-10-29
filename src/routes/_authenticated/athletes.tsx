import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/athletes")({
  head: () => ({
    meta: [
      { title: "Athletes | Football Rehab & Performance" },
      { name: "description", content: "Athletes — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Athletes | Football Rehab & Performance" },
      { property: "og:description", content: "Athletes — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/athletes" />;
}
