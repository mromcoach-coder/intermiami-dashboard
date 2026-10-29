import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Dashboard | Football Rehab & Performance" },
      { name: "description", content: "Dashboard — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Dashboard | Football Rehab & Performance" },
      { property: "og:description", content: "Dashboard — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <Dashboard />;
}
