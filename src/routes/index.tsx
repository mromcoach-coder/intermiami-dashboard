import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aspire Academy" },
      { name: "description", content: "Aspire Academy mobile dashboard." },
      { property: "og:title", content: "Aspire Academy" },
      { property: "og:description", content: "Aspire Academy mobile dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-muted">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-background">
        <header className="fixed top-0 z-10 flex h-14 w-full max-w-[430px] items-center justify-between border-b border-border bg-background px-4">
          <span className="text-lg font-extrabold uppercase tracking-[0.2em] text-foreground">
            Aspire<span className="font-light text-muted-foreground"> Academy</span>
          </span>
          <div aria-label="Utility actions" className="flex items-center gap-2" />
        </header>
        <main className="flex-1 bg-background pt-14" />
      </div>
    </div>
  );
}
