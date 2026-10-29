import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/AppShell";

export const Route = createFileRoute("/_authenticated/training-sessions")({
  head: () => ({
    meta: [
      { title: "Training Sessions | Football Rehab & Performance" },
      { name: "description", content: "Training Sessions — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Training Sessions | Football Rehab & Performance" },
      { property: "og:description", content: "Training Sessions — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <PlaceholderPage to="/training-sessions" />;
}
