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
function finishRead(beat = Number(document.querySelector("[data-reading-beat]")?.getAttribute("data-reading-beat"))) {
  // jsdom lacks AnimationEvent, so React registers its supported WebKit-prefixed completion event.
  for (const word of document.querySelectorAll(`[data-beat="${beat}"] [data-reading-word]`)) fireEvent(word, new Event("webkitAnimationEnd", { bubbles: true }));
}
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
describe("About collected skills", () => {
  it("collects each completed source while later prose continues revealing", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    render(<AboutPage />);
    document.querySelectorAll("img").forEach(image => fireEvent.load(image));
    finishRead(0); advance(250);
    const story = screen.getByRole("region", { name: "My story" });
    const finishSource = (label: string) => {
      const source = document.querySelector(`[data-beat="1"] [data-skill-source="${label}"]`)!;
      for (const word of source.querySelectorAll("[data-reading-word]")) {
        if (/[\p{L}\p{N}]/u.test(word.textContent ?? "")) fireEvent(word, new Event("webkitAnimationEnd", { bubbles: true }));
      }
    };
    advance(10000);
    expect(document.querySelector('[data-skill="UX research"]')).toHaveAttribute("data-earned", "false");
    finishSource("UX research");
    expect(document.querySelector('[data-skill="UX research"]')).toHaveAttribute("data-earned", "true");
    expect(document.querySelector('[data-skill="HCI principles"]')).toHaveAttribute("data-earned", "false");
    expect(story).toHaveAttribute("data-reading-complete", "false");
    expect(story).toHaveAttribute("data-running", "true");
    finishSource("HCI principles");
    expect(document.querySelector('[data-skill="HCI principles"]')).toHaveAttribute("data-earned", "true");
    expect(story).toHaveAttribute("data-reading-complete", "false");
    advance(10000);
    expect(story).toHaveAttribute("data-reading-beat", "1");
    finishRead(1); advance(249);
    expect(story).toHaveAttribute("data-reading-beat", "1");
    advance(1);
    expect(story).toHaveAttribute("data-reading-beat", "2");
  });
  it("keeps stacks sharp until the final AI sentence starts, then blurs them and reveals the AI row", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    render(<AboutPage />);
    document.querySelectorAll("img").forEach(image => fireEvent.load(image));
    const stack = screen.getByRole("group", { name: "Tech stack" });
    const collected = within(stack).getByRole("list", { name: "Collected skills" });
    expect(within(collected).getAllByRole("listitem", { hidden: true })).toHaveLength(12);
    expect(within(collected).queryAllByRole("listitem")).toHaveLength(0);
    expect(stack).toHaveAttribute("data-ai-era", "false");
    selectChapter(1);
    expect(within(collected).getAllByRole("listitem")).toHaveLength(2);
    expect(stack).toHaveAttribute("data-ai-era", "false");
    fireEvent.click(screen.getByRole("button", { name: "Resume story" })); finishRead(3); advance(250); finishRead(4); advance(700);
    expect(within(collected).getByText("React Native")).toBeVisible();
    selectChapter(0);
    expect(within(collected).getByText("React Native")).toBeVisible();
    selectChapter(3);
    expect(stack).toHaveAttribute("data-ai-era", "false");
    expect(stack).toHaveAttribute("data-ai-stacked", "false");
    const ai = within(stack).getByRole("list", { name: "AI workflow" });
    expect(within(ai).queryAllByRole("listitem")).toHaveLength(0);
    expect([...document.querySelectorAll('[data-beat="10"] [data-ai-source="true"]')].map(node => node.textContent)).toEqual(["AI coding tools", "agent skills"]);
    fireEvent.click(screen.getByRole("button", { name: "Resume story" }));
    finishRead(8); advance(250); finishRead(9); advance(699);
    expect(stack).toHaveAttribute("data-ai-era", "false");
    expect(within(collected).getAllByRole("listitem")).toHaveLength(12);
    expect(stack).toHaveAttribute("data-ai-stacked", "false");
    advance(1);
    expect(stack).toHaveAttribute("data-ai-era", "true");
    expect(stack).toHaveAttribute("data-ai-stacked", "false");
    const finishAiSource = (label: string) => {
      const source = document.querySelector(`[data-beat="10"] [data-skill-source="${label}"]`)!;
      for (const word of source.querySelectorAll("[data-reading-word]")) {
        if (/[\p{L}\p{N}]/u.test(word.textContent ?? "")) fireEvent(word, new Event("webkitAnimationEnd", { bubbles: true }));
      }
    };
    finishAiSource("Claude Code,Codex");
    expect(document.querySelector('[data-ai-tool="Claude Code"]')).toHaveAttribute("data-earned", "true");
    expect(document.querySelector('[data-ai-tool="Codex"]')).toHaveAttribute("data-earned", "true");
    expect(document.querySelector('[data-ai-tool="Superpowers"]')).toHaveAttribute("data-earned", "false");
    expect(stack).toHaveAttribute("data-ai-stacked", "false");
    finishAiSource("Superpowers,AnimationDev");
    expect(stack).toHaveAttribute("data-ai-stacked", "true");
    expect(stack).toHaveAttribute("data-ai-era", "true");
    expect(within(ai).getAllByRole("listitem").map(item => item.textContent)).toEqual(["Claude Code", "Codex", "Superpowers", "AnimationDev"]);
    expect(ai.querySelector("button, svg")).toBeNull();
    selectChapter(0);
    expect(stack).toHaveAttribute("data-ai-era", "false");
    expect(within(collected).getByText("Motion")).toBeVisible();
    selectChapter(3);
    fireEvent.click(screen.getByRole("button", { name: "Resume story" })); finishRead(8); advance(250); finishRead(9); advance(700); finishRead(10); advance(700);
    expect(screen.getByText("Replay")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Replay story" }));
    expect(screen.queryByText("Replay")).not.toBeInTheDocument();
    expect(stack).toHaveAttribute("data-ai-era", "false");
    expect(within(collected).queryAllByRole("listitem")).toHaveLength(0);
    expect(within(ai).queryAllByRole("listitem")).toHaveLength(0);
  });
  it("keeps arrived AI labels visible after motion is disabled and enabled again", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const media = new EventTarget();
    Object.assign(media, { matches: false });
    vi.stubGlobal("matchMedia", () => media);
    render(<AboutPage />);
    document.querySelectorAll("img").forEach(image => fireEvent.load(image));
    selectChapter(3);
    fireEvent.click(screen.getByRole("button", { name: "Resume story" }));
    finishRead(8); advance(250); finishRead(9); advance(700); finishRead(10);
    const stack = screen.getByRole("group", { name: "Tech stack" });
    expect(stack).toHaveAttribute("data-ai-stacked", "true");
    act(() => { Object.assign(media, { matches: true }); media.dispatchEvent(new Event("change")); });
    act(() => { Object.assign(media, { matches: false }); media.dispatchEvent(new Event("change")); });
    expect(stack).toHaveAttribute("data-ai-stacked", "true");
    expect(within(screen.getByRole("list", { name: "AI workflow" })).getAllByRole("listitem")).toHaveLength(4);
  });
  it("retains partial source completion across visibility changes and waits for playback before departure", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    render(<AboutPage />);
    document.querySelectorAll("img").forEach(image => fireEvent.load(image));
    finishRead(0); advance(250);
    const source = document.querySelector('[data-beat="1"] [data-skill-source="UX research"]')!;
    const words = source.querySelectorAll('[data-reading-lexical="true"]');
    fireEvent(words[0], new Event("webkitAnimationEnd", { bubbles: true }));
    act(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
    act(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" }); document.dispatchEvent(new Event("visibilitychange")); });
    fireEvent.click(screen.getByRole("button", { name: "Pause story" }));
    fireEvent(words[1], new Event("webkitAnimationEnd", { bubbles: true }));
    expect(document.querySelector('[data-skill="UX research"]')).toHaveAttribute("data-earned", "false");
    fireEvent.click(screen.getByRole("button", { name: "Resume story" }));
    expect(document.querySelector('[data-skill="UX research"]')).toHaveAttribute("data-earned", "true");
    const stale = document.querySelector('[data-beat="1"] [data-skill-source="HCI principles"]')!;
    selectChapter(0);
    for (const word of stale.querySelectorAll('[data-reading-lexical="true"]')) fireEvent(word, new Event("webkitAnimationEnd", { bubbles: true }));
    expect(document.querySelector('[data-skill="HCI principles"]')).toHaveAttribute("data-earned", "false");
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  });
  it("makes every skill reachable through manual reduced-motion navigation", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} })); render(<AboutPage />);
    fireEvent.click(screen.getByRole("button", { name: /Today, I bring/ }));
    expect(within(screen.getByRole("list", { name: "Collected skills" })).getAllByRole("listitem")).toHaveLength(12);
    expect(within(screen.getByRole("list", { name: "AI workflow" })).getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByRole("group", { name: "Tech stack" })).toHaveAttribute("data-ai-era", "true");
  });
});
