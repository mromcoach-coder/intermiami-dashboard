import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar | Football Rehab & Performance" },
      { name: "description", content: "Monthly calendar — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:title", content: "Calendar | Football Rehab & Performance" },
      { property: "og:description", content: "Monthly calendar — Football Rehab & Performance sports injury and rehabilitation management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary-strong">
          <CalendarDays className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold text-foreground">Calendar</h1>
          <p className="text-sm text-muted-foreground">Appointments and session schedule.</p>
        </div>
      </div>
      <MonthCalendar />
    </div>
  );
}
