import { HeroSplit } from "@/components/hero-split";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/components/cursor-tracking-character", () => ({ default: () => <div data-testid="tracking-character" /> }));
const copy = { rolePrefix: "I am a", roles: ["Design Engineer", "UX Engineer", "Frontend Engineer"],
 profileImages: ["/images/profile1.webp", "/images/profile2.webp", "/images/profile3.webp"], name: "YongMin Kim", imageAlt: "Portrait image" };
let reduce = false;
let visibility = "visible";
const preferenceListeners = new Set<() => void>();

async function advance(ms: number) {
  await act(async () => { vi.advanceTimersByTime(ms); });
}
function setVisibility(value: string) {
  act(() => { visibility = value; document.dispatchEvent(new Event("visibilitychange")); });
}
function setReduced(value: boolean) {
  act(() => { reduce = value; preferenceListeners.forEach(listener => listener()); });
}

beforeEach(() => {
  vi.useFakeTimers(); reduce = false; visibility = "visible";
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    get matches() { return reduce; },
    addEventListener: (_: string, listener: () => void) => preferenceListeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => preferenceListeners.delete(listener),
    addListener: () => {}, removeListener: () => {},
  })));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); preferenceListeners.clear(); });


describe("Home tracking and independent role rotation", () => {
  it("renders tracking instead of the portrait slideshow", () => {
    render(<HeroSplit copy={copy} />);
    expect(screen.getByTestId("tracking-character")).toBeInTheDocument();
    expect(document.querySelectorAll("img")).toHaveLength(0);
  });
  it("changes role after two seconds without waiting for portrait downloads", async () => {
    render(<HeroSplit copy={copy} />);
    await advance(1999);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(copy.roles[0]);
    await advance(1);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(copy.roles[1]);
    setReduced(true); setReduced(false);
    await advance(4999);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(copy.roles[1]);
    await advance(1);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(copy.roles[2]);
  });
  it("suspends hidden tabs and starts a fresh hold on return", async () => {
    render(<HeroSplit copy={copy} />); await advance(1000);
    setVisibility("hidden"); await advance(20000); setVisibility("visible");
    await advance(1999);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(copy.roles[0]);
    await advance(1);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(copy.roles[1]);
  });
  it("keeps reduced-motion text static and cleans up timers", async () => {
    reduce = true;
    const { unmount } = render(<HeroSplit copy={copy} />); await advance(15000);
    expect(screen.getByTestId("rotating-role")).toHaveTextContent(copy.roles[0]);
    unmount(); expect(vi.getTimerCount()).toBe(0);
  });
  it("does not render the development timer in production", () => {
    vi.stubEnv("NODE_ENV", "production"); render(<HeroSplit copy={copy} />);
    expect(screen.queryByTestId("hero-motion-timer")).not.toBeInTheDocument();
  });
});
