import { createFileRoute } from "@tanstack/react-router";

// TEMPORARY probe used to verify the recovery screen renders inside the app
// shell. Deleted right after the check.
export const Route = createFileRoute("/_authenticated/recovery-probe")({
  component: () => {
    throw new Error("probe: this screen failed to load");
  },
});
