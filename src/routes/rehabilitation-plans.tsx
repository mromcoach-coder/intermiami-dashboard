import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/rehabilitation-plans")({
  head: () => ({
    meta: [
      { title: "Rehabilitation Plans | Aspire Academy" },
      { name: "description", content: "Rehabilitation Plans — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Rehabilitation Plans | Aspire Academy" },
      { property: "og:description", content: "Rehabilitation Plans — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/rehabilitation-plans" />;
}
