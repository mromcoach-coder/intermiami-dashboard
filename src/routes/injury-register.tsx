import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/injury-register")({
  head: () => ({
    meta: [
      { title: "Injury Register | Aspire Academy" },
      { name: "description", content: "Injury Register — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Injury Register | Aspire Academy" },
      { property: "og:description", content: "Injury Register — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/injury-register" />;
}
