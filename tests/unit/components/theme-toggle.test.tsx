import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@/components/theme-toggle";

describe("ThemeToggle", () => {
  afterEach(() => {
    cleanup();
    delete document.documentElement.dataset.devFeatures;
    Reflect.deleteProperty(document, "startViewTransition");
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    const storage = new Map<string, string>();

    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
          storage.set(key, value);
        },
      },
    });

    document.documentElement.dataset.theme = "light";
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });

  it("renders an icon-only button with an accessible label", () => {
    render(<ThemeToggle />);

    const button = screen.getByRole("button", { name: "Toggle color theme" });

    expect(button).toBeInTheDocument();
    expect(button.textContent?.trim()).toBe("");
    expect(button.querySelector("svg")).not.toBeNull();
  });

  it("offers motion controls in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    render(<ThemeToggle onMotionChange={vi.fn()} />);
    expect(screen.getByLabelText("Theme motion controls")).toBeInTheDocument();
  });

  it("keeps motion controls out of production by default and reveals them when dev features are enabled", () => {
    vi.stubEnv("NODE_ENV", "production");
    document.documentElement.dataset.devFeatures = "hidden";
    render(<ThemeToggle onMotionChange={vi.fn()} />);
    expect(screen.queryByLabelText("Theme motion controls")).not.toBeInTheDocument();

    document.documentElement.dataset.devFeatures = "visible";
    cleanup();
    render(<ThemeToggle onMotionChange={vi.fn()} />);
    expect(screen.getByLabelText("Theme motion controls")).toBeInTheDocument();
  });

  it("toggles the document theme and persists it", async () => {
    const user = userEvent.setup();

    render(<ThemeToggle />);

    const button = screen.getByRole("button", { name: "Toggle color theme" });

    await user.click(button);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("site_theme")).toBe("dark");

    await user.click(button);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem("site_theme")).toBe("light");
  });

  function deferViewTransitions() {
    const updates: Array<() => void> = [];
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: (update: () => void) => {
        updates.push(update);
        return { ready: Promise.resolve(), skipTransition: () => {} };
      },
    });
    return updates;
  }

  it("changes and persists the theme inside the page transition", () => {
    const updates = deferViewTransitions();
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole("button"), { detail: 1 });
    expect(document.documentElement.dataset.theme).toBe("light");

    updates[0]();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("site_theme")).toBe("dark");
  });

  it("keeps both toggles when clicks arrive before the transition update", () => {
    const updates = deferViewTransitions();
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole("button"), { detail: 1 });
    fireEvent.click(screen.getByRole("button"), { detail: 1 });
    updates.forEach(update => update());

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem("site_theme")).toBe("light");
  });

  it("switches immediately with reduced motion even when transitions are available", () => {
    deferViewTransitions();
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<ThemeToggle />);

    fireEvent.click(screen.getByRole("button"), { detail: 1 });

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("site_theme")).toBe("dark");
  });

  it("switches immediately on keyboard activation", async () => {
    deferViewTransitions();
    const user = userEvent.setup();
    render(<ThemeToggle />);
    screen.getByRole("button").focus();

    await user.keyboard("{Enter}");

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("site_theme")).toBe("dark");
  });
});
