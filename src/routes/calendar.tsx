import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar | Aspire Academy" },
      { name: "description", content: "Calendar — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Calendar | Aspire Academy" },
      { property: "og:description", content: "Calendar — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/calendar" />;
}
