import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/pilates-recovery")({
  head: () => ({
    meta: [
      { title: "Pilates & Recovery | Aspire Academy" },
      { name: "description", content: "Pilates & Recovery — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:title", content: "Pilates & Recovery | Aspire Academy" },
      { property: "og:description", content: "Pilates & Recovery — Aspire Academy sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/pilates-recovery" />;
}
