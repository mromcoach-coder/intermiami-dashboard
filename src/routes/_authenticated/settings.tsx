import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings | Football Rehab & Performance" },
      { name: "description", content: "Settings — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Settings | Football Rehab & Performance" },
      { property: "og:description", content: "Settings — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/settings" />;
}
