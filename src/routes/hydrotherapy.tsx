import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/hydrotherapy")({
  head: () => ({
    meta: [
      { title: "Hydrotherapy | Aspire Academy" },
      { name: "description", content: "Hydrotherapy — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Hydrotherapy | Aspire Academy" },
      { property: "og:description", content: "Hydrotherapy — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/hydrotherapy" />;
}
