// Plain-DOM recovery panel for the case React cannot render at all: the entry
// script (or its stylesheet) never loaded, so nothing below <Scripts /> mounts.
//
// Deliberately raw HTML with inline styles and literal brand colours — the app's
// own stylesheet may be the thing that failed, and CSS custom properties or
// Tailwind classes would then resolve to nothing. Palette matches src/styles.css.

const BOOT_FALLBACK_ID = "app-boot-fallback";

const PANEL_HTML = `
<div id="${BOOT_FALLBACK_ID}" role="alert" style="display:none;position:fixed;inset:0;z-index:2147483000;align-items:center;justify-content:center;padding:24px;background:#F4F4F5;color:#18181B;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;">
  <div style="width:100%;max-width:420px;background:#FFFFFF;border:1px solid #E4E4E7;border-radius:16px;padding:24px;text-align:center;">
    <h1 style="font-size:19px;font-weight:700;margin:0;">This page didn't load</h1>
    <p style="color:#71717A;font-size:14px;line-height:1.5;margin:8px 0 0;">
      The app couldn't finish loading. This usually happens when the tab is holding an out-of-date
      copy of the app after an update.
    </p>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:20px;">
      <button type="button" onclick="location.reload()" style="appearance:none;border:0;border-radius:10px;background:#F7A8C4;color:#111114;cursor:pointer;font:inherit;font-weight:600;min-height:44px;padding:0 16px;">
        Reload the app
      </button>
      <a href="/" style="appearance:none;border:1px solid #E4E4E7;border-radius:10px;background:#FFFFFF;color:#18181B;cursor:pointer;font:inherit;font-weight:600;min-height:44px;padding:10px 16px;text-decoration:none;display:inline-flex;align-items:center;">
        Open the dashboard
      </a>
    </div>
    <p style="margin:18px 0 0;padding:14px;border-radius:10px;background:#F4F4F5;color:#71717A;font-size:12px;line-height:1.5;text-align:left;">
      If that doesn't help, close this tab and reopen the app, or refresh without cached files:
      press Ctrl + Shift + R (Cmd + Shift + R on Mac).
    </p>
  </div>
</div>
`;

const WATCH_SCRIPT = `
(function () {
  var revealed = false;
  function show() {
    if (revealed || window.__appBooted) return;
    var panel = document.getElementById("${BOOT_FALLBACK_ID}");
    if (panel) panel.style.display = "flex";
    revealed = true;
  }
  window.addEventListener("error", function (event) {
    var target = event.target;
    if (!target) return;
    var tag = target.tagName;
    if (tag === "SCRIPT" || (tag === "LINK" && target.rel === "stylesheet")) show();
  }, true);
  window.addEventListener("unhandledrejection", function (event) {
    var reason = event.reason;
    var message = (reason && (reason.message || String(reason))) || "";
    if (/module script failed|dynamically imported module|Loading chunk|preload css/i.test(message)) show();
  });
  setTimeout(show, 10000);
})();
`;

/** Called by the React shell once it has mounted, in case the panel appeared early. */
export function dismissBootFallback() {
  const panel = document.getElementById(BOOT_FALLBACK_ID);
  if (panel) panel.style.display = "none";
}

export function BootFallback() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: PANEL_HTML }} />
      <script dangerouslySetInnerHTML={{ __html: WATCH_SCRIPT }} />
    </>
  );
}

