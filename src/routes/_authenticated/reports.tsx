import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({
    meta: [
      { title: "Reports | Football Rehab & Performance" },
      { name: "description", content: "Reports — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Reports | Football Rehab & Performance" },
      { property: "og:description", content: "Reports — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/reports" />;
}
