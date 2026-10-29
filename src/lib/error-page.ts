export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: #f4f4f5; color: #18181b; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 420px; width: 100%; text-align: center; padding: 1.5rem; background: #fff; border: 1px solid #e4e4e7; border-radius: 1rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #71717a; margin: 0 0 1.25rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { min-height: 44px; padding: 0.5rem 1rem; border-radius: 0.625rem; font: inherit; font-weight: 600; cursor: pointer; text-decoration: none; border: 1px solid transparent; display: inline-flex; align-items: center; }
      .primary { background: #f7a8c4; color: #111114; }
      .secondary { background: #fff; color: #18181b; border-color: #e4e4e7; }
      .hint { margin: 1.125rem 0 0; padding: 0.875rem; border-radius: 0.625rem; background: #f4f4f5; font-size: 0.75rem; text-align: left; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>The app couldn't finish loading this screen. That usually means this tab is holding an out-of-date copy of the app after an update.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Reload the app</button>
        <a class="secondary" href="/">Open the dashboard</a>
      </div>
      <p class="hint">If that doesn't help, close this tab and reopen the app, or refresh without cached files: press Ctrl + Shift + R (Cmd + Shift + R on Mac).</p>
    </div>
  </body>
</html>`;
}
