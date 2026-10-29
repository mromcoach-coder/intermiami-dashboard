import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RecoveryScreen } from "@/components/RecoveryScreen";
import { describeError, isModuleLoadFailure } from "@/lib/recovery";

describe("load-failure classification", () => {
  it("recognises a code file the browser could not fetch", () => {
    expect(isModuleLoadFailure(new Error("Importing a module script failed."))).toBe(true);
    expect(
      isModuleLoadFailure(
        new Error("Failed to fetch dynamically imported module: https://app/assets/dashboard.js"),
      ),
    ).toBe(true);
    expect(isModuleLoadFailure(new Error("Loading chunk 42 failed."))).toBe(true);
  });

  it("leaves unrelated failures to the normal error screen", () => {
    expect(isModuleLoadFailure(new Error("Network request failed"))).toBe(false);
    expect(isModuleLoadFailure(undefined)).toBe(false);
  });

  it("describes throws that are not Error objects", () => {
    expect(describeError({ message: "row level security blocked this" })).toBe(
      "row level security blocked this",
    );
  });
});

describe("RecoveryScreen", () => {
  it("offers a retry, a reload and refresh guidance", () => {
    render(<RecoveryScreen error={new Error("Importing a module script failed.")} />);

    expect(screen.getByRole("alert")).toHaveTextContent("This page didn't load");
    expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reload the app/i })).toBeInTheDocument();
    expect(screen.getByText(/refresh without cached files/i)).toBeInTheDocument();
    expect(screen.getByText(/Importing a module script failed\./)).toBeInTheDocument();
  });

  it("clears the failed boundary when retry is available", () => {
    const reset = vi.fn();
    render(<RecoveryScreen error={new Error("query failed")} reset={reset} />);

    fireEvent.click(screen.getByRole("button", { name: /retry/i }));

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
