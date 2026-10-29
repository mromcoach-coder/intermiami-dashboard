import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/injury-register")({
  head: () => ({
    meta: [
      { title: "Injury Register | Football Rehab & Performance" },
      { name: "description", content: "Injury Register — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Injury Register | Football Rehab & Performance" },
      { property: "og:description", content: "Injury Register — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/injury-register" />;
}
