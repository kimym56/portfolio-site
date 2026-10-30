import { RotatingPortrait } from "@/components/rotating-portrait";
import type { HomeCopy } from "@/types/site";
function Portrait({ copy }: { copy: HomeCopy }) { return <RotatingPortrait images={copy.profileImages} alt={copy.imageAlt} />; }
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImgHTMLAttributes } from "react";

vi.mock("next/image", () => ({
  default: ({ fill: _fill, priority: _priority, ...props }: ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => {
    void _fill; void _priority;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} alt={props.alt} />;
  },
}));

const copy = {
  rolePrefix: "I am a",
  roles: ["Design Engineer", "UX Engineer", "Frontend Engineer"],
  profileImages: ["/images/profile1.webp", "/images/profile2.webp", "/images/profile3.webp"],
  name: "YongMin Kim", imageAlt: "Portrait image",
};
let reduce = false;
let visibility = "visible";
const preferenceListeners = new Set<() => void>();

function image(index: number) {
  return document.querySelector(`img[src="${copy.profileImages[index]}"]`) as HTMLImageElement;
}
async function loaded(index: number, decode: Promise<void> = Promise.resolve()) {
  const element = image(index);
  expect(element).not.toBeNull();
  Object.defineProperty(element, "naturalWidth", { configurable: true, value: 100 });
  element.decode = vi.fn(() => decode);
  await act(async () => { fireEvent.load(element); });
}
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

describe("portrait timer", () => {
  it("counts the real hold and reports when image readiness delays the change", async () => {
    vi.stubEnv("NODE_ENV", "development");
    render(<Portrait copy={copy} />);
    expect(screen.getByTestId("hero-motion-timer")).toHaveTextContent("Loading portrait");
    await loaded(0);
    expect(screen.getByTestId("hero-motion-timer")).toHaveTextContent("Next change in 2.0 s");
    await advance(1000);
    expect(screen.getByTestId("hero-motion-timer")).toHaveTextContent("Next change in 1.0 s");
    await advance(1000);
    expect(screen.getByTestId("hero-motion-timer")).toHaveTextContent("Waiting for next image");
    await loaded(1);
    expect(screen.getByTestId("hero-motion-timer")).toHaveTextContent("Changing portrait");
  });

  it("does not render the timer in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    render(<Portrait copy={copy} />);
    expect(screen.queryByTestId("hero-motion-timer")).not.toBeInTheDocument();
  });
});

describe("portrait playback", () => {
  it("keeps the first pair while the next image has not decoded, even after the hold", async () => {
    render(<Portrait copy={copy} />);
    await loaded(0);
    let resolve!: () => void;
    await loaded(1, new Promise<void>(done => { resolve = done; }));
    await advance(6000);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[0]);
    await act(async () => { resolve(); });
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[1]);
    // The old decoded portrait remains beneath the incoming one.
    expect(image(0)).toBeInTheDocument();
  });

  it("starts the first handoff two seconds after the first image decodes", async () => {
    render(<Portrait copy={copy} />);
    await loaded(1);
    await advance(6000);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[0]);
    await loaded(0);
    await advance(1999);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[0]);
    await advance(1);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[1]);
  });

  it("retains the valid pair and stops on a decoding failure", async () => {
    render(<Portrait copy={copy} />);
    await loaded(0);
    await loaded(1, Promise.reject(new Error("decode failed")));
    await advance(20000);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[0]);
    expect(screen.queryByRole("button", { name: "Pause animation" })).not.toBeInTheDocument();
  });

  it("retains the valid pair on a network image error", async () => {
    render(<Portrait copy={copy} />);
    await loaded(0);
    fireEvent.error(image(1));
    await advance(20000);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[0]);
  });

  it("suspends hidden tabs and starts a fresh hold on return", async () => {
    render(<Portrait copy={copy} />);
    await loaded(0); await loaded(1); await advance(1000);
    setVisibility("hidden"); await advance(30000); setVisibility("visible");
    await advance(1999);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[0]);
    await advance(1);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[1]);
  });

  it("keeps the five-second hold after the first handoff", async () => {
    render(<Portrait copy={copy} />);
    await loaded(0); await loaded(1); await advance(2000);
    setReduced(true);
    setReduced(false);
    await loaded(2);
    await advance(4999);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[1]);
    await advance(1);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[2]);
  });

  it("settles immediately when reduced motion is enabled during a handoff", async () => {
    render(<Portrait copy={copy} />);
    await loaded(0); await loaded(1); await advance(5000);
    setReduced(true);
    expect(image(0)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    await advance(20000);
  });

  it("is static for reduced motion from the first render", async () => {
    reduce = true;
    render(<Portrait copy={copy} />);
    await loaded(0); await advance(15000);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("ignores a decode that resolves after unmount", async () => {
    const { unmount } = render(<Portrait copy={copy} />);
    let resolve!: () => void;
    await loaded(0, new Promise<void>(done => { resolve = done; }));
    unmount();
    await act(async () => { resolve(); });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps a single portrait static", async () => {
    render(<Portrait copy={{ ...copy, profileImages: [copy.profileImages[0]] }} />);
    await loaded(0); await advance(20000);
    expect(screen.getByAltText(copy.imageAlt)).toHaveAttribute("src", copy.profileImages[0]);
    expect(document.querySelectorAll("img")).toHaveLength(1);
  });

  it("preserves the decoded pending node when reduced motion is toggled off and on", async () => {
    render(<Portrait copy={copy} />);
    await loaded(0);
    await loaded(1);
    const pending = image(1);
    setReduced(true);
    expect(image(1)).toBe(pending);
    setReduced(false);
    expect(image(1)).toBe(pending);
    await advance(5000);
    expect(screen.getByAltText(copy.imageAlt)).toBe(pending);
  });

  it("handles an empty portrait list", async () => {
    render(<Portrait copy={{ ...copy, profileImages: [] }} />);
    await advance(15000);
    expect(document.querySelectorAll("img")).toHaveLength(0);
  });
});
