import { DevFeaturesToggle } from "@/components/dev-features-toggle";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  document.documentElement.dataset.devFeatures = "visible";
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { storage.set(key, value); },
  });
});
afterEach(() => {
  delete document.documentElement.dataset.devFeatures;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("DevFeaturesToggle", () => {
  it("toggles the shared visibility flag and persists the choice", async () => {
    const user = userEvent.setup();
    render(<DevFeaturesToggle />);
    const button = screen.getByRole("button", { name: "Toggle dev features" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(document.documentElement.dataset.devFeatures).toBe("hidden");
    expect(window.localStorage.getItem("site_dev_features")).toBe("hidden");
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.dataset.devFeatures).toBe("visible");
    expect(window.localStorage.getItem("site_dev_features")).toBe("visible");
  });

  it("reflects the preference restored by the root initialization script", () => {
    document.documentElement.dataset.devFeatures = "hidden";
    render(<DevFeaturesToggle />);
    expect(screen.getByRole("button", { name: "Toggle dev features" })).toHaveAttribute("aria-pressed", "false");
  });

  it("can hide features even when browser storage is unavailable", async () => {
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    const user = userEvent.setup();
    render(<DevFeaturesToggle />);
    await user.click(screen.getByRole("button", { name: "Toggle dev features" }));
    expect(document.documentElement.dataset.devFeatures).toBe("hidden");
    expect(screen.getByRole("button", { name: "Toggle dev features" })).toHaveAttribute("aria-pressed", "false");
  });
});
