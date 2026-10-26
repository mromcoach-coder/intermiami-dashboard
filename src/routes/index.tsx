import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard | Aspire Academy" },
      { name: "description", content: "Dashboard — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Dashboard | Aspire Academy" },
      { property: "og:description", content: "Dashboard — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/" />;
}
