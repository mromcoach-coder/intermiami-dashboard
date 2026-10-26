import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/athletes")({
  head: () => ({
    meta: [
      { title: "Athletes | Aspire Academy" },
      { name: "description", content: "Athletes — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Athletes | Aspire Academy" },
      { property: "og:description", content: "Athletes — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/athletes" />;
}
