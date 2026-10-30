import type { ImgHTMLAttributes } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AboutPageContent } from "@/components/about-page-content";
import { SITE_COPY } from "@/lib/site-copy";

vi.mock("next/image", () => ({ default: (props: ImgHTMLAttributes<HTMLImageElement>) => {
  const { src, alt, onLoad, onError, ...rest } = props;
  // A synchronous image event boundary keeps clock tests independent of Next's decode promise.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt ?? ""} onLoad={onLoad} onError={onError} aria-hidden={rest["aria-hidden"]} />;
} }));

const sentences = SITE_COPY.about.chapters.map(chapter => chapter.beats.map(beat => beat.parts.map(part => part.text).join("")).join(" "));
function environment(reduced = false) {
  const media = new EventTarget();
  Object.assign(media, { matches: reduced });
  vi.stubGlobal("matchMedia", (query: string) => query.includes("prefers-reduced-motion") ? media : { matches: false });
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  return (value: boolean) => act(() => { Object.assign(media, { matches: value }); media.dispatchEvent(new Event("change")); });
}
function load() { for (const image of document.querySelectorAll("img")) fireEvent.load(image); }
function selectChapter(index: number) {
  fireEvent.keyDown(screen.getByRole("button", { name: sentences[0] }), { key: "Home" });
  for (let next = 0; next < index; next++) fireEvent.keyDown(screen.getByRole("button", { name: sentences[next] }), { key: "ArrowRight" });
}
const story = () => screen.getByRole("region", { name: "My story" });
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("About continuous story", () => {
  it("previews a personal photo without restarting the reading clock, then restores the current automatic photo", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    environment(); render(<AboutPageContent />); load();
    const place = screen.getByRole("button", { name: "Show photo: San Francisco" });
    fireEvent.click(place);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/profile3.webp");
    expect(story()).toHaveAttribute("data-running", "true");
    advance(2800); advance(2800);
    expect(story()).toHaveAttribute("data-reading-beat", "2");
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/profile3.webp");
    fireEvent.keyDown(place, { key: "Escape" });
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/about/yonsei-graduation.webp");
    expect(story()).toHaveAttribute("data-reading-beat", "2");
    expect(story()).toHaveAttribute("data-running", "true");
  });
  it("toggles playback from plain story text without changing the beat or handling highlighted word clicks", () => {
    environment(); render(<AboutPageContent />); load();
    const text = screen.getByRole("list", { name: "Experiences" });
    expect(story()).toHaveAttribute("data-running", "true");
    expect(text).toHaveAttribute("data-paused", "false");
    fireEvent.click(text);
    expect(story()).toHaveAttribute("data-running", "false");
    expect(text).toHaveAttribute("data-paused", "true");
    expect(text).toHaveTextContent("Paused");
    fireEvent.click(text);
    expect(story()).toHaveAttribute("data-running", "true");
    expect(text).toHaveAttribute("data-paused", "false");
    fireEvent.click(screen.getByRole("button", { name: "Show photo: Yonsei University" }));
    expect(story()).toHaveAttribute("data-running", "true");
    expect(story()).toHaveAttribute("data-reading-beat", "0");
    fireEvent.click(screen.getByRole("button", { name: sentences[0] }));
    expect(story()).toHaveAttribute("data-running", "false");
    expect(document.querySelector("figcaption")).toBeNull();
    expect(screen.queryByRole("button", { name: "Next experience" })).not.toBeInTheDocument();
  });
  it("uses personal portraits instead of the research experiment and Sellpath dashboard", () => {
    environment(); render(<AboutPageContent />); load();
    selectChapter(1);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/profile3.webp");
    expect(document.querySelector("video")).toBeNull();
    expect(screen.getByRole("list", { name: "Experiences" })).not.toHaveTextContent(/gaze|point|cursor/i);
    selectChapter(2);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/about/sellpath-team.webp");
  });
  it("previews photos in reduced motion without changing the selected chapter", () => {
    environment(true); render(<AboutPageContent />); load();
    const word = screen.getByRole("button", { name: "Show photo: Sellpath" });
    fireEvent.click(word, { detail: 1 });
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/about/sellpath-team.webp");
    expect(screen.getByRole("button", { name: sentences[0] })).toHaveAttribute("aria-current", "step");
    fireEvent.click(word, { detail: 1 });
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/about/sellpath-team.webp");
    fireEvent.keyDown(word, { key: "Escape" });
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/about/yonsei-graduation.webp");
    expect(document.querySelector("video")).toBeNull();
    expect(story()).toHaveAttribute("data-running", "false");
    expect(screen.getByRole("list", { name: "Experiences" })).toHaveAttribute("data-paused", "false");
  });
  it("keeps every sentence accessible and syncs keyboard selection with the photograph", () => { render(<AboutPageContent />);
    for (const sentence of sentences) expect(screen.getByRole("button", { name: sentence })).toBeVisible();
    expect(screen.getByRole("button", { name: sentences[0] })).toHaveAttribute("aria-current", "step");
    selectChapter(1);
    expect(screen.getByRole("img")).toHaveAttribute("src", expect.stringContaining("profile3"));
    selectChapter(3);
    expect(screen.getByRole("button", { name: sentences[3] })).toHaveAttribute("aria-current", "step");
  });
  it("supports wrapping arrows, Home and End without moving focus during playback", async () => {
    const user = userEvent.setup(); render(<AboutPageContent />);
    screen.getByRole("button", { name: sentences[0] }).focus();
    await user.keyboard("{ArrowRight}"); expect(screen.getByRole("button", { name: sentences[1] })).toHaveFocus();
    await user.keyboard("{End}"); expect(screen.getByRole("button", { name: sentences[3] })).toHaveFocus();
    await user.keyboard("{Home}{ArrowLeft}"); expect(screen.getByRole("button", { name: sentences[3] })).toHaveFocus();
  });
  it("collects at 2100ms, advances at 2800ms and resumes exact remaining time after a long pause", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); environment(); render(<AboutPageContent />); load();
    selectChapter(0);
    fireEvent.click(screen.getByRole("list", { name: "Experiences" }));
    advance(2800); advance(2800);
    advance(1000); fireEvent.click(screen.getByRole("list", { name: "Experiences" })); advance(10000);
    fireEvent.click(screen.getByRole("list", { name: "Experiences" })); advance(1099);
    expect(document.querySelector('[data-skill="HCI"]')).toHaveAttribute("data-earned", "false");
    advance(1); expect(document.querySelector('[data-skill="HCI"]')).toHaveAttribute("data-earned", "true");
    expect(story()).toHaveAttribute("data-reading-beat", "2");
    advance(700); expect(story()).toHaveAttribute("data-reading-beat", "3");
  });
  it("waits for images, resumes after failure, and cancels old selection callbacks", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); environment(); render(<AboutPageContent />);
    advance(10000); expect(story()).toHaveAttribute("data-reading-beat", "0");
    fireEvent.error(screen.getByRole("img")); advance(2800);
    expect(story()).toHaveAttribute("data-reading-beat", "1");
    expect(screen.getByRole("status")).toHaveTextContent("Photo unavailable");
    selectChapter(1); advance(10000);
    expect(story()).toHaveAttribute("data-reading-beat", "3");
    for (const sentence of sentences) expect(screen.getByRole("button", { name: sentence })).toBeVisible();
  });
  it("settles an overdue collection and advances only one unread beat", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
    environment(); render(<AboutPageContent />); load();
    selectChapter(1);
    fireEvent.click(screen.getByRole("list", { name: "Experiences" }));
    now = 12000; advance(2100);
    expect(story()).toHaveAttribute("data-reading-beat", "4");
    expect(document.querySelector('[data-skill="HCI"]')).toHaveAttribute("data-earned", "true");
    expect(document.querySelector('[data-skill="Figma"]')).toHaveAttribute("data-earned", "false");
    clock.mockRestore();
  });
  it("freezes while hidden and stays paused after reduced motion is toggled off", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); const toggle = environment(); render(<AboutPageContent />); load(); advance(1000);
    act(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
    advance(10000); expect(story()).toHaveAttribute("data-reading-beat", "0");
    act(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" }); document.dispatchEvent(new Event("visibilitychange")); });
    advance(1800); expect(story()).toHaveAttribute("data-reading-beat", "1");
    toggle(true); toggle(false); advance(10000);
    expect(story()).toHaveAttribute("data-reading-beat", "1");
    expect(screen.getByRole("list", { name: "Experiences" })).toHaveAttribute("title", "Resume story");
  });
});
