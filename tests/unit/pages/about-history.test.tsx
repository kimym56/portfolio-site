import type { ImgHTMLAttributes } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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
function finishRead(beat = Number(document.querySelector("[data-reading-beat]")?.getAttribute("data-reading-beat"))) {
  // jsdom lacks AnimationEvent, so React registers its supported WebKit-prefixed completion event.
  for (const word of document.querySelectorAll(`[data-beat="${beat}"] [data-reading-word]`)) fireEvent(word, new Event("webkitAnimationEnd", { bubbles: true }));
}
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => { delete document.documentElement.dataset.devFeatures; cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("About continuous story", () => {
  it("previews a personal photo without restarting the reading clock, then restores the current automatic photo", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    environment(); render(<AboutPageContent />); load();
    const place = screen.getByRole("button", { name: "Show photo: San Francisco" });
    fireEvent.click(place);
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/profile3.webp");
    expect(story()).toHaveAttribute("data-running", "true");
    finishRead(0); advance(250); finishRead(1); advance(250);
    expect(story()).toHaveAttribute("data-reading-beat", "2");
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/profile3.webp");
    fireEvent.keyDown(place, { key: "Escape" });
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/about/yonsei-graduation.webp");
    expect(story()).toHaveAttribute("data-reading-beat", "2");
    expect(story()).toHaveAttribute("data-running", "true");
  });
  it("toggles playback only from the playback text button without changing the beat or handling story clicks", () => {
    environment(); render(<AboutPageContent />); load();
    const text = screen.getByRole("list", { name: "Experiences" });
    expect(story()).toHaveAttribute("data-running", "true");
    expect(text).toHaveAttribute("data-paused", "false");
    expect(text).not.toHaveAttribute("title");
    fireEvent.click(text);
    fireEvent.click(screen.getByRole("button", { name: sentences[0] }));
    expect(story()).toHaveAttribute("data-running", "true");
    expect(text).toHaveAttribute("data-paused", "false");
    const pauseButton = screen.getByRole("button", { name: "Pause story" });
    expect(pauseButton).toHaveTextContent("Pause");
    fireEvent.click(pauseButton);
    expect(story()).toHaveAttribute("data-running", "false");
    expect(text).toHaveAttribute("data-paused", "true");
    const resumeButton = screen.getByRole("button", { name: "Resume story" });
    expect(resumeButton).toHaveTextContent("Resume");
    fireEvent.click(resumeButton);
    expect(story()).toHaveAttribute("data-running", "true");
    expect(text).toHaveAttribute("data-paused", "false");
    fireEvent.click(screen.getByRole("button", { name: "Show photo: Yonsei University" }));
    expect(story()).toHaveAttribute("data-running", "true");
    expect(story()).toHaveAttribute("data-reading-beat", "0");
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
    expect(screen.queryByRole("button", { name: /^(Pause|Resume|Replay) story$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "2× speed" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skip story" })).not.toBeInTheDocument();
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
  it("paces words consistently and pauses briefly after stacked words and commas", () => {
    environment(); render(<AboutPageContent />);
    const beat0 = [...document.querySelectorAll('[data-beat="0"] [data-reading-lexical="true"]')].map(word => parseFloat((word as HTMLElement).style.animationDelay));
    expect(beat0[0]).toBe(0);
    expect(beat0.at(-1)).toBe(1800);
    for (let word = 1; word < beat0.length; word++) expect(beat0[word] - beat0[word - 1]).toBe(300);

    const beat1 = [...document.querySelectorAll('[data-beat="1"] [data-reading-lexical="true"]')].map(word => parseFloat((word as HTMLElement).style.animationDelay));
    // Pauses once after stacked "UX research" (index 2) and once after stacked "HCI principles" (index 5).
    expect(beat1[3] - beat1[2]).toBe(670);
    expect(beat1[6] - beat1[5]).toBe(670);

    const beat9 = [...document.querySelectorAll('[data-beat="9"] [data-reading-lexical="true"]')].map(word => parseFloat((word as HTMLElement).style.animationDelay));
    // "WebGL," (index 4) and "Three.js," (index 5) each pause only once even though the comma sits in the next text part.
    expect(beat9[5] - beat9[4]).toBe(670);
    expect(beat9[6] - beat9[5]).toBe(670);
  });
  it("waits for actual words and preserves the remaining post-reading hold across a long pause", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); environment(); render(<AboutPageContent />); load();
    selectChapter(0);
    fireEvent.click(screen.getByRole("button", { name: "Resume story" }));
    advance(10000); expect(story()).toHaveAttribute("data-reading-beat", "0");
    finishRead(0);
    advance(249); expect(story()).toHaveAttribute("data-reading-beat", "0");
    advance(1); expect(story()).toHaveAttribute("data-reading-beat", "1");
    finishRead(1);
    advance(249); expect(story()).toHaveAttribute("data-reading-beat", "1");
    advance(1); expect(story()).toHaveAttribute("data-reading-beat", "2");
    finishRead(2); advance(100);
    fireEvent.click(screen.getByRole("button", { name: "Pause story" })); advance(10000);
    expect(document.querySelector('[data-skill="HCI principles"]')).toHaveAttribute("data-earned", "true");
    expect(story()).toHaveAttribute("data-reading-beat", "2");
    fireEvent.click(screen.getByRole("button", { name: "Resume story" })); advance(599);
    expect(story()).toHaveAttribute("data-reading-beat", "2");
    advance(1); expect(story()).toHaveAttribute("data-reading-beat", "3");
  });
  it("waits for images, resumes after failure, and cancels old selection callbacks", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); environment(); render(<AboutPageContent />);
    advance(10000); expect(story()).toHaveAttribute("data-reading-beat", "0");
    fireEvent.error(screen.getByRole("img")); finishRead(0); advance(250);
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
    fireEvent.click(screen.getByRole("button", { name: "Resume story" }));
    finishRead(3); now = 12000; advance(0);
    expect(story()).toHaveAttribute("data-reading-beat", "4");
    expect(document.querySelector('[data-skill="Motion"]')).toHaveAttribute("data-earned", "false");
    expect(document.querySelectorAll('[data-skill-flight]')).toHaveLength(0);
    clock.mockRestore();
  });
  it("freezes while hidden and stays paused after reduced motion is toggled off", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); const toggle = environment(); render(<AboutPageContent />); load(); finishRead(0); advance(100);
    act(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
    advance(10000); expect(story()).toHaveAttribute("data-reading-beat", "0");
    act(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" }); document.dispatchEvent(new Event("visibilitychange")); });
    advance(150); expect(story()).toHaveAttribute("data-reading-beat", "1");
    toggle(true); toggle(false); advance(10000);
    expect(story()).toHaveAttribute("data-reading-beat", "1");
    expect(screen.getByRole("button", { name: "Resume story" })).toHaveTextContent("Resume");
  });
  it("applies slow, normal, and fast playback speeds without pausing playback", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    document.documentElement.dataset.devFeatures = "visible";
    const updatePlaybackRate = vi.fn();
    environment(); render(<AboutPageContent />); load();
    const photoFrame = document.getElementById("about-story-photo")!;
    const experiences = screen.getByRole("list", { name: "Experiences" });
    photoFrame.getAnimations = () => [{ updatePlaybackRate } as unknown as Animation];
    experiences.getAnimations = () => [{ updatePlaybackRate } as unknown as Animation];
    expect(story()).toHaveAttribute("data-running", "true");

    const expectedSpeeds = [
      ["Set playback speed to 0.1×", "0.1×", 0.1],
      ["Set playback speed to quarter speed", "0.25×", 0.25],
      ["Set playback speed to half speed", "0.5×", 0.5],
      ["Set playback speed to normal speed", "1×", 1],
      ["Set playback speed to 1.5×", "1.5×", 1.5],
      ["Set playback speed to double speed", "2×", 2],
      ["Set playback speed to quadruple speed", "4×", 4],
    ] as const;

    const tools = document.querySelector("main details[data-dev-feature]") as HTMLDetailsElement;
    for (const [ariaLabel, text, rate] of expectedSpeeds) {
      tools.open = true;
      const button = within(tools).getByRole("button", { name: ariaLabel });
      expect(button).toHaveTextContent(text);
      updatePlaybackRate.mockClear();
      fireEvent.click(button);
      expect(tools.open).toBe(false);
      expect(button).toHaveAttribute("aria-pressed", "true");
      expect(story()).toHaveAttribute("data-running", "true");
      expect(updatePlaybackRate).toHaveBeenCalledWith(rate);
    }

    // Verify post-reading beat timer also scales with playbackRate (2x -> 250ms hold becomes 125ms).
    tools.open = true;
    fireEvent.click(within(tools).getByRole("button", { name: "Set playback speed to double speed" }));
    finishRead(0);
    advance(124); expect(story()).toHaveAttribute("data-reading-beat", "0");
    advance(1); expect(story()).toHaveAttribute("data-reading-beat", "1");
  });
  it("skips autoplay to the completed story, earns all skills, and restores Skip on Replay", async () => {
    const user = userEvent.setup();
    environment(); render(<AboutPageContent />); load();
    const skipButton = screen.getByRole("button", { name: "Skip story" });
    expect(skipButton).toHaveTextContent("Skip");
    fireEvent.click(screen.getByRole("button", { name: "Show photo: San Francisco" }));
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/profile3.webp");
    fireEvent.click(skipButton, { detail: 1 });
    expect(story()).toHaveAttribute("data-complete", "true");
    expect(story()).toHaveAttribute("data-running", "false");
    expect(story()).toHaveAttribute("data-reading-beat", "10");
    expect(story()).toHaveAttribute("data-reading-complete", "true");
    expect(screen.getByRole("img")).toHaveAttribute("src", "/images/profile1.webp");
    expect(screen.queryByRole("button", { name: "Skip story" })).not.toBeInTheDocument();
    const replayButton = screen.getByRole("button", { name: "Replay story" });
    expect(replayButton).toHaveTextContent("Replay");
    const stack = screen.getByRole("group", { name: "Tech stack" });
    expect(stack).toHaveAttribute("data-ai-era", "true");
    expect(stack).toHaveAttribute("data-ai-stacked", "true");
    expect(within(within(stack).getByRole("list", { name: "Collected skills" })).getAllByRole("listitem")).toHaveLength(12);
    expect(within(within(stack).getByRole("list", { name: "AI workflow" })).getAllByRole("listitem")).toHaveLength(4);
    expect(document.querySelectorAll("[data-skill-flight]")).toHaveLength(0);

    fireEvent.click(replayButton);
    expect(story()).toHaveAttribute("data-complete", "false");
    expect(story()).toHaveAttribute("data-running", "true");
    expect(story()).toHaveAttribute("data-reading-beat", "0");
    expect(screen.getByRole("button", { name: "Pause story" })).toBeVisible();
    const nextSkip = screen.getByRole("button", { name: "Skip story" });
    expect(nextSkip).toBeVisible();

    // Skipping while paused via keyboard moves focus to Replay instead of losing focus.
    fireEvent.click(screen.getByRole("button", { name: "Pause story" }));
    expect(screen.getByRole("button", { name: "Resume story" })).toBeVisible();
    nextSkip.focus();
    await user.keyboard("{Enter}");
    expect(story()).toHaveAttribute("data-complete", "true");
    expect(screen.getByRole("button", { name: "Replay story" })).toHaveFocus();
  });
  it("toggles 2× playback speed without pausing or restarting the story", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    const updatePlaybackRate = vi.fn();
    environment(); render(<AboutPageContent />); load();
    const photoFrame = document.getElementById("about-story-photo")!;
    const experiences = screen.getByRole("list", { name: "Experiences" });
    photoFrame.getAnimations = () => [{ updatePlaybackRate } as unknown as Animation];
    experiences.getAnimations = () => [{ updatePlaybackRate } as unknown as Animation];

    const speedButton = screen.getByRole("button", { name: "2× speed" });
    expect(speedButton).toHaveTextContent("2×");
    expect(speedButton).toHaveAttribute("aria-pressed", "false");
    const estimate1x = screen.getByText(/sec read$/).textContent;

    updatePlaybackRate.mockClear();
    fireEvent.click(speedButton);
    expect(speedButton).toHaveAttribute("aria-pressed", "true");
    expect(story()).toHaveAttribute("data-running", "true");
    expect(updatePlaybackRate).toHaveBeenCalledWith(2);
    expect(screen.getByText(/sec read$/).textContent).not.toBe(estimate1x);

    // Beat hold halves from 250ms to 125ms in 2× mode.
    finishRead(0);
    advance(124); expect(story()).toHaveAttribute("data-reading-beat", "0");
    advance(1); expect(story()).toHaveAttribute("data-reading-beat", "1");

    // Toggling off restores 1× speed without pausing.
    updatePlaybackRate.mockClear();
    fireEvent.click(speedButton);
    expect(speedButton).toHaveAttribute("aria-pressed", "false");
    expect(story()).toHaveAttribute("data-running", "true");
    expect(updatePlaybackRate).toHaveBeenCalledWith(1);
    expect(screen.getByText(/sec read$/).textContent).toBe(estimate1x);

    // Completing the story hides 2× alongside Skip, and Replay restores it.
    fireEvent.click(screen.getByRole("button", { name: "Skip story" }));
    expect(screen.queryByRole("button", { name: "2× speed" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Replay story" }));
    expect(screen.getByRole("button", { name: "2× speed" })).toBeVisible();
  });
});
