import { useEffect, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { CloudOff, Compass, RotateCcw } from "lucide-react";

import { reportLovableError } from "@/lib/lovable-error-reporting";
import { describeError, hardRefreshKeys, isModuleLoadFailure, reloadApp } from "@/lib/recovery";

const KEYS = {
  kbd: "rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-foreground",
} as const;

/** Shared panel for a screen that could not be loaded. */
export function RecoveryScreen({
  error,
  reset,
  title = "This page didn't load",
  intro,
  homeTo = "/",
  homeLabel = "Open the dashboard",
}: {
  error?: unknown;
  reset?: () => void;
  title?: string;
  intro?: string;
  homeTo?: "/" | null;
  homeLabel?: string;
}) {
  // Outside a RouterProvider (tests, the pre-boot fallback) this is undefined.
  const router = useRouter({ warn: false });
  const staleCopy = isModuleLoadFailure(error);
  const detail = describeError(error);

  useEffect(() => {
    if (error != null) reportLovableError(error, { boundary: "recovery_screen" });
  }, [error]);

  function retry() {
    // A code file the browser never fetched only comes back on a fresh load.
    if (reset && !staleCopy) {
      if (router != null) void router.invalidate();
      reset();
      return;
    }
    reloadApp();
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div role="alert" className="w-full max-w-md rounded-2xl border border-border bg-card p-6 md:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary-strong">
          <CloudOff className="h-6 w-6" />
        </span>

        <h1 className="mt-4 font-display text-xl font-bold text-foreground md:text-2xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {intro ??
            "The app couldn't finish loading this screen. That usually means this tab is holding an out-of-date copy of the app after an update."}
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={retry}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <RotateCcw className="h-4 w-4" />
            Retry
          </button>
          <button
            type="button"
            onClick={reloadApp}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
          >
            Reload the app
          </button>
        </div>

        <div className="mt-5 rounded-xl bg-muted p-4">
          <p className="text-xs font-semibold text-foreground">Still blank?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Close this tab and reopen the app, or refresh without cached files: press{" "}
            <kbd className={KEYS.kbd}>{hardRefreshKeys()}</kbd>.
          </p>
        </div>

        {detail ? (
          <p className="mt-3 break-words text-[11px] leading-relaxed text-muted-foreground">
            Details: {detail}
          </p>
        ) : null}

        {homeTo && router ? (
          <Link
            to={homeTo}
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary-strong hover:underline"
          >
            <Compass className="h-4 w-4" />
            {homeLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** Shared panel for a URL or record that does not exist. */
export function NotFoundScreen({
  title = "Page not found",
  intro = "The page you're looking for doesn't exist or has been moved.",
  homeTo = "/",
  homeLabel = "Open the dashboard",
}: {
  title?: string;
  intro?: string;
  homeTo?: "/" | null;
  homeLabel?: string;
}) {
  const router = useRouter({ warn: false });

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md text-center">
        <p className="font-display text-6xl font-extrabold text-primary-strong">404</p>
        <h1 className="mt-3 font-display text-xl font-bold text-foreground md:text-2xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{intro}</p>
        {homeTo && router ? (
          <Link
            to={homeTo}
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {homeLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Catches failed code loads that never reach a route boundary — a chunk the
 * browser could not fetch while navigating shows the recovery screen instead of
 * a blank page.
 */
export function RecoveryOverlay() {
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);

  useEffect(() => {
    const show = (error: unknown) => setFailure((current) => current ?? { error });

    // A script or stylesheet the browser could not fetch surfaces as a load
    // event on the element itself, not as a thrown error.
    const onResourceError = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const isStylesheet =
        target.tagName === "LINK" && (target as HTMLLinkElement).rel === "stylesheet";
      if (target.tagName === "SCRIPT" || isStylesheet) {
        show(new Error("Importing a module script failed."));
      }
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      if (isModuleLoadFailure(event.reason)) show(event.reason);
    };

    window.addEventListener("error", onResourceError, true);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onResourceError, true);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  if (failure == null) return null;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-background">
      <RecoveryScreen error={failure.error} />
    </div>
  );
}

