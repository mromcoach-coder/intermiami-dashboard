// Plain-DOM recovery panel for the case React cannot render at all: the entry
// script (or its stylesheet) never loaded, so nothing below <Scripts /> mounts.
//
// Deliberately uses inline styles and literal brand colours: the app's own
// stylesheet may be the thing that failed, and CSS custom properties would then
// resolve to nothing. Palette matches src/styles.css (pink / black / white).

const BOOT_FALLBACK_ID = "app-boot-fallback";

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

const panel = {
  display: "none",
  position: "fixed",
  inset: 0,
  zIndex: 2147483000,
  alignItems: "center",
  justifyContent: "center",
  padding: "24px",
  background: "#F4F4F5",
  color: "#18181B",
  fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
} as const;

const card = {
  width: "100%",
  maxWidth: "420px",
  background: "#FFFFFF",
  border: "1px solid #E4E4E7",
  borderRadius: "16px",
  padding: "24px",
  textAlign: "center",
} as const;

const actions = {
  display: "flex",
  gap: "8px",
  justifyContent: "center",
  flexWrap: "wrap",
  marginTop: "20px",
} as const;

const button = {
  appearance: "none",
  border: "0",
  borderRadius: "10px",
  background: "#F7A8C4",
  color: "#111114",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 600,
  minHeight: "44px",
  padding: "0 16px",
} as const;

const secondary = {
  ...button,
  background: "#FFFFFF",
  border: "1px solid #E4E4E7",
  color: "#18181B",
} as const;

const hint = {
  margin: "18px 0 0",
  padding: "14px",
  borderRadius: "10px",
  background: "#F4F4F5",
  color: "#71717A",
  fontSize: "12px",
  lineHeight: 1.5,
  textAlign: "left",
} as const;

export function BootFallback() {
  return (
    <>
      <div id={BOOT_FALLBACK_ID} role="alert" style={panel}>
        <div style={card}>
          <h1 style={{ fontSize: "19px", fontWeight: 700, margin: 0 }}>This page didn't load</h1>
          <p style={{ color: "#71717A", fontSize: "14px", lineHeight: 1.5, margin: "8px 0 0" }}>
            The app couldn't finish loading. This usually happens when the tab is holding an
            out-of-date copy of the app after an update.
          </p>
          <div style={actions}>
            <button type="button" style={button} onClick="location.reload()">
              Reload the app
            </button>
            <a href="/" style={secondary}>
              Open the dashboard
            </a>
          </div>
          <p style={hint}>
            If that doesn't help, close this tab and reopen the app, or refresh without cached
            files: press Ctrl + Shift + R (Cmd + Shift + R on Mac).
          </p>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: WATCH_SCRIPT }} />
    </>
  );
}
