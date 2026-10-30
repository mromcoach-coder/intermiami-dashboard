import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarDays, HeartPulse, Home, LogOut, Menu, Search, SmilePlus, User, X } from "lucide-react";
import { isPortalPath } from "@/lib/portal";
import { NAV_ITEMS } from "@/lib/nav";
import { Crest } from "@/components/brand/Crest";
import { useMe } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export function Avatar({ name, photoUrl, className = "h-9 w-9 text-xs" }: { name: string; photoUrl?: string | null | undefined; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-xl bg-muted object-cover object-top ${className}`}
      />
    );
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-sidebar font-semibold text-primary ${className}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

function SidebarBody({ onClose }: { onClose?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-20 items-center justify-between px-5">
        <span className="flex items-center gap-2.5 font-display text-sm font-extrabold leading-tight text-sidebar-foreground">
          <Crest className="h-10 w-10" />
          <span>Football Rehab<span className="block text-xs font-medium text-primary">&amp; Performance</span></span>
        </span>
        {onClose && (
          <button type="button" aria-label="Close navigation" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-sidebar-accent">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: true }}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:font-semibold data-[status=active]:text-sidebar-primary-foreground"
          >
            <item.icon className="h-5 w-5" />
            {item.title}
          </Link>
        ))}
      </nav>
      <p className="px-5 pb-5 text-[10px] leading-snug text-sidebar-foreground/50">
        Independent tool. Not an official Inter Miami CF product.
      </p>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: me } = useMe();
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => setOpen(false), [pathname]);
  const athleteMode = !!me && !me.isStaff;
  useEffect(() => {
    if (athleteMode && !isPortalPath(pathname)) navigate({ to: "/portal", replace: true });
  }, [athleteMode, pathname, navigate]);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (athleteMode) {
    const tabs = [
      { to: "/portal", label: "Home", icon: Home },
      { to: "/portal/plan", label: "Plan", icon: HeartPulse },
      { to: "/portal/sessions", label: "Sessions", icon: CalendarDays },
      { to: "/wellness", label: "Wellness", icon: SmilePlus },
      { to: "/portal/profile", label: "Profile", icon: User },
    ] as const;
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-20 mx-auto flex h-14 w-full max-w-[430px] items-center gap-2 border-b border-border bg-background/95 px-4 backdrop-blur">
          <Crest className="h-8 w-8" />
          <span className="font-display text-sm font-extrabold text-foreground">My Rehab</span>
          <button type="button" aria-label="Sign out" onClick={signOut} className="ml-auto flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent">
            <LogOut className="h-4 w-4" />
          </button>
        </header>
        <main className="mx-auto w-full max-w-[430px] px-4 py-4">{isPortalPath(pathname) ? children : null}</main>
        <nav aria-label="Athlete navigation" className="fixed inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-[430px] border-t border-sidebar-border bg-sidebar">
          {tabs.map((t) => (
            <Link key={t.to} to={t.to} activeOptions={{ exact: t.to === "/portal" }} className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-sidebar-foreground/70 data-[status=active]:text-primary">
              <t.icon className="h-5 w-5" />
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <aside aria-label="Main navigation" className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-sidebar lg:block">
        <SidebarBody />
      </aside>

      {open && (
        <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-foreground/50 lg:hidden" />
      )}
      <aside
        aria-label="Mobile navigation"
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-sidebar transition-transform duration-200 lg:hidden ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}
      >
        <SidebarBody onClose={() => setOpen(false)} />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur md:px-6">
          <button type="button" aria-label="Open navigation" onClick={() => setOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground hover:bg-accent lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <label className="relative hidden flex-1 sm:block sm:max-w-md">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search athletes, injuries, sessions…"
              className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              onKeyDown={(e) => {
                if (e.key === "Enter") navigate({ to: "/squad", search: { q: e.currentTarget.value } });
              }}
            />
          </label>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" aria-label="Notifications" className="flex h-10 w-10 items-center justify-center rounded-lg text-foreground hover:bg-accent">
              <Bell className="h-5 w-5" />
            </button>
            {me && (
              <div className="flex items-center gap-2">
                <Avatar name={me.name} />
                <div className="hidden leading-tight sm:block">
                  <p className="text-sm font-semibold text-foreground">{me.name}</p>
                  <p className="text-xs text-muted-foreground">{me.roleLabel}</p>
                </div>
              </div>
            )}
            <button type="button" aria-label="Sign out" onClick={signOut} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 py-5 md:px-6">{children}</main>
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
