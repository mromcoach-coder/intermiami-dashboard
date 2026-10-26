import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/training-sessions")({
  head: () => ({
    meta: [
      { title: "Training Sessions | Aspire Academy" },
      { name: "description", content: "Training Sessions — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Training Sessions | Aspire Academy" },
      { property: "og:description", content: "Training Sessions — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/training-sessions" />;
}
