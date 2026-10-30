import type { ImgHTMLAttributes } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AboutPage from "@/app/about/page";
vi.mock("next/image", () => ({ default: (props: ImgHTMLAttributes<HTMLImageElement>) => {
  const { src, alt, onLoad, onError, ...rest } = props;
  // A synchronous image event boundary keeps clock tests independent of Next's decode promise.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt ?? ""} onLoad={onLoad} onError={onError} aria-hidden={rest["aria-hidden"]} />;
} }));

function selectChapter(index: number) {
  const chapters = document.querySelectorAll("button[aria-description]:not([data-photo-word])");
  fireEvent.keyDown(chapters[0], { key: "Home" });
  for (let next = 0; next < index; next++) fireEvent.keyDown(chapters[next], { key: "ArrowRight" });
}
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
describe("About collected skills", () => {
  it("reserves 14 destinations, earns only reached beats, preserves backward collection and clears on replay", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    render(<AboutPage />);
    document.querySelectorAll("img").forEach(image => fireEvent.load(image));
    const stack = screen.getByRole("group", { name: "Tech stack" });
    expect(within(stack).getAllByRole("listitem", { hidden: true })).toHaveLength(14);
    expect(within(stack).queryAllByRole("listitem")).toHaveLength(0);
    advance(2100); expect(within(stack).queryAllByRole("listitem")).toHaveLength(0);
    selectChapter(1);
    expect(within(stack).getAllByRole("listitem")).toHaveLength(4);
    fireEvent.click(screen.getByRole("list", { name: "Experiences" })); advance(2800); advance(2100);
    expect(within(stack).getByText("React Native")).toBeVisible();
    selectChapter(0);
    expect(within(stack).getByText("React Native")).toBeVisible();
    selectChapter(3);
    fireEvent.click(screen.getByRole("list", { name: "Experiences" })); advance(2800); advance(2800);
    fireEvent.click(screen.getByRole("list", { name: "Experiences" }));
    expect(within(stack).queryAllByRole("listitem")).toHaveLength(0);
  });
  it("makes every skill reachable through manual reduced-motion navigation", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} })); render(<AboutPage />);
    fireEvent.click(screen.getByRole("button", { name: /Today, I explore/ }));
    expect(within(screen.getByRole("group", { name: "Tech stack" })).getAllByRole("listitem")).toHaveLength(14);
  });
});
