import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";
import { AppMark } from "@/components/brand/AppMark";

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-screen bg-muted">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col overflow-hidden bg-background">
        <header className="fixed top-0 z-20 flex h-14 w-full max-w-[430px] items-center justify-between border-b border-border bg-background px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground hover:bg-accent"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="flex items-center gap-2">
              <AppMark />
              <span className="font-display text-sm font-extrabold leading-tight text-foreground">
                Football Rehab<span className="block text-[11px] font-medium text-muted-foreground">&amp; Performance</span>
              </span>
            </span>
          </div>
          <div aria-label="Utility actions" className="flex items-center gap-2" />
        </header>

        {open && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 mx-auto max-w-[430px] bg-foreground/40"
          />
        )}
        <aside
          aria-label="Main navigation"
          className={`fixed top-0 z-40 h-full w-72 bg-sidebar text-sidebar-foreground transition-transform duration-200 ${
            open ? "visible translate-x-0" : "invisible -translate-x-[110%]"
          }`}
          style={{ left: "max(0px, calc(50% - 215px))" }}
        >
          <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
            <span className="flex items-center gap-2 font-display text-sm font-extrabold">
              <AppMark className="h-7 w-7" />
              <span>Football Rehab <span className="text-primary">&amp; Performance</span></span>
            </span>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-sidebar-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav className="flex flex-col gap-1 p-3">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: true }}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground"
              >
                <item.icon className="h-4 w-4" />
                {item.title}
              </Link>
            ))}
          </nav>
        </aside>

        <main className="flex-1 bg-background px-4 pb-8 pt-20">{children}</main>
      </div>
    </div>
  );
}

export function PlaceholderPage({ to }: { to: string }) {
  const item = NAV_ITEMS.find((n) => n.to === to)!;
  return (
    <section>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary-strong">
          <item.icon className="h-5 w-5" />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold text-foreground">{item.title}</h1>
          <p className="text-sm text-muted-foreground">{item.description}</p>
        </div>
      </div>
      <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        This section is coming soon.
      </div>
    </section>
  );
}
