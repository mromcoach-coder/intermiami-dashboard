import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports | Aspire Academy" },
      { name: "description", content: "Reports — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Reports | Aspire Academy" },
      { property: "og:description", content: "Reports — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/reports" />;
}
