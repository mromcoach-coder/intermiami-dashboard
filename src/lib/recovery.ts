// Shared plumbing for "this page failed to load" surfaces: classifying the
// failure, describing it to the user, and getting the app back to a fresh copy.

declare global {
  interface Window {
    /** Set by the React shell once it has mounted; gates the pre-boot fallback. */
    __appBooted?: boolean;
  }
}

const MODULE_LOAD_PATTERNS = [
  /importing a module script failed/i,
  /failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /failed to import module/i,
  /could not load module/i,
  /error loading dynamically imported css/i,
  /unable to preload css/i,
  /loading chunk .{0,24}failed/i,
  /dynamically imported module/i,
];

const MAX_DETAIL_LENGTH = 300;

/** Loaders and server fns throw raw Responses and plain objects, not just Errors. */
export function describeError(error: unknown): string {
  if (error == null) return "";
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message || error.name;
  if (error instanceof Response) {
    return `The server responded with ${error.status}.`;
  }
  const { message } = (error ?? {}) as { message?: unknown };
  if (typeof message === "string" && message.length > 0) return message;
  try {
    return JSON.stringify(error)?.slice(0, MAX_DETAIL_LENGTH) ?? String(error);
  } catch {
    return String(error);
  }
}

/**
 * True when the browser could not fetch a code file this screen needs — the
 * usual cause of a blank screen after the app has been updated.
 */
export function isModuleLoadFailure(error: unknown): boolean {
  const text = describeError(error);
  if (!text) return false;
  return MODULE_LOAD_PATTERNS.some((pattern) => pattern.test(text));
}

export function isAppleDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const hint = `${navigator.userAgent ?? ""} ${navigator.platform ?? ""}`;
  return /mac|iphone|ipad|ipod/i.test(hint);
}

/** Keyboard shortcut for a refresh that ignores cached files. */
export function hardRefreshKeys(): string {
  return isAppleDevice() ? "Cmd + Shift + R" : "Ctrl + Shift + R";
}

/** Full reload so the tab picks up the current copy of the app. */
export function reloadApp(): void {
  if (typeof window === "undefined") return;
  window.location.reload();
}
