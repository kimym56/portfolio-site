import { act, fireEvent, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import CursorTrackingCharacter from "@/components/cursor-tracking-character";
import manifest from "@/public/frames/character-tracking/manifest.json";
import packed from "@/public/frames/character-tracking-packed/manifest.json";

const center = manifest.frames.find(frame => frame.id === manifest.canonical.center)!;

// Browser boundaries are mocked; real pose helpers and the full manifest are used.
let images: FakeImage[];
class FakeImage {
  src = "";
  get naturalWidth() { return this.src === packed.base.src ? manifest.width : packed.atlases.find(a => a.src === this.src)!.width; }
  get naturalHeight() { return this.src === packed.base.src ? manifest.height : packed.atlases.find(a => a.src === this.src)!.height; }
  resolve!: () => void;
  reject!: (error: Error) => void;
  decode() { return new Promise<void>((resolve, reject) => { this.resolve = resolve; this.reject = reject; }); }
  constructor() { images.push(this); }
}
let raf: Map<number, FrameRequestCallback>;
let sequence: number;
let queries: Map<string, { matches: boolean; listeners: Set<() => void> }>;
let intersect: IntersectionObserverCallback;
let resize: ResizeObserverCallback;
let rect: DOMRect;
let resizeDisconnect: ReturnType<typeof vi.fn<() => void>>;
let intersectionDisconnect: ReturnType<typeof vi.fn<() => void>>;
let composition: typeof context;
let context: { clearRect: ReturnType<typeof vi.fn>; drawImage: ReturnType<typeof vi.fn>; setTransform: ReturnType<typeof vi.fn>; globalAlpha: number };
const flush = async () => { await act(async () => { await Promise.resolve(); await Promise.resolve(); }); };
const step = (time = 16) => act(() => { const callbacks = [...raf.values()]; raf.clear(); callbacks.forEach(cb => cb(time)); });
async function decodeAll() {
  for (let i = 0; i < 4; i++) {
    images.forEach(image => image.resolve?.()); await flush();
  }
}
function displayedSrc() {
  const id = document.querySelector("[data-character-displayed-frame]")?.textContent?.split(".webp")[0];
  return manifest.frames.find(frame => frame.id === id)?.src;
}
function mount(section = true) { return render(section ? <section className="about-card"><CursorTrackingCharacter /></section> : <CursorTrackingCharacter />); }
function pointer(x: number, y = 180, type = "mouse", buttons = 0) {
  const event = new Event("pointermove");
  Object.assign(event, { clientX: x, clientY: y, pointerType: type, buttons });
  act(() => window.dispatchEvent(event));
}
const mobileQuery = "(max-width: 48rem) and (pointer: coarse)";
function touch(target: Element, type: string, x: number, y = 180) {
  const event = new Event(type, { bubbles: true });
  Object.assign(event, { clientX: x, clientY: y, pointerType: "touch", pointerId: 1, isPrimary: true });
  act(() => target.dispatchEvent(event));
}
function preference(query: string, matches: boolean) {
  act(() => {
    if (!queries.has(query)) window.matchMedia(query);
    const media = queries.get(query)!;
    media.matches = matches;
    media.listeners.forEach(listener => listener());
  });
}
beforeEach(() => {
  document.documentElement.dataset.devFeatures = "hidden";
  delete document.documentElement.dataset.characterDebug;
  images = []; raf = new Map(); sequence = 0; queries = new Map();
  resizeDisconnect = vi.fn(); intersectionDisconnect = vi.fn();
  rect = { left: 400, top: 100, width: 400, height: 225, right: 800, bottom: 325, x: 400, y: 100, toJSON() {} };
  context = { clearRect: vi.fn(), drawImage: vi.fn(), setTransform: vi.fn(), globalAlpha: 0 };
  composition = { clearRect: vi.fn(), drawImage: vi.fn(), setTransform: vi.fn(), globalAlpha: 1 };
  vi.stubGlobal("Image", FakeImage);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { raf.set(++sequence, cb); return sequence; });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => raf.delete(id));
  vi.stubGlobal("matchMedia", (query: string) => {
    const media = { matches: !query.includes("reduced-motion") && query !== mobileQuery, listeners: new Set<() => void>() };
    queries.set(query, media);
    return { get matches() { return media.matches; }, addEventListener: (_: string, cb: () => void) => media.listeners.add(cb), removeEventListener: (_: string, cb: () => void) => media.listeners.delete(cb) };
  });
  vi.stubGlobal("ResizeObserver", class { constructor(cb: ResizeObserverCallback) { resize = cb; } observe() {} disconnect() { resizeDisconnect(); } });
  vi.stubGlobal("IntersectionObserver", class { constructor(cb: IntersectionObserverCallback) { intersect = cb; } observe() {} disconnect() { intersectionDisconnect(); } });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return (this.isConnected ? context : composition) as unknown as CanvasRenderingContext2D;
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return this.classList.contains("about-card") ? { ...rect, left: 0, width: 900, right: 900, height: 600, bottom: 700 } : rect;
  });
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("CursorTrackingCharacter", () => {
  it("loads poses on the first mobile tap and returns to center after a pause", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { container, unmount } = mount();
    preference("(any-pointer: fine)", false);
    preference("(any-hover: hover)", false);
    preference(mobileQuery, true);
    step(); await decodeAll();
    expect(images).toHaveLength(1);
    const section = container.querySelector("section")!;
    touch(section, "pointerdown", 850); touch(section, "pointerup", 850);
    await decodeAll(); step();
    expect(displayedSrc()).not.toBe(center.src);
    act(() => vi.advanceTimersByTime(1200));
    expect(displayedSrc()).toBe(center.src);
    touch(section, "pointerdown", 200); touch(section, "pointerup", 200);
    expect(displayedSrc()).not.toBe(center.src);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("ignores mobile swipes, canceled touches, controls, and reduced-motion taps", async () => {
    const { container } = mount();
    preference("(any-pointer: fine)", false);
    preference("(any-hover: hover)", false);
    preference(mobileQuery, true);
    step(); await decodeAll();
    const section = container.querySelector("section")!;
    touch(section, "pointerdown", 850); touch(section, "pointerup", 850, 300);
    touch(section, "pointerdown", 850); touch(section, "pointercancel", 850); touch(section, "pointerup", 850);
    const button = document.createElement("button"); section.append(button);
    touch(button, "pointerdown", 850); touch(button, "pointerup", 850);
    preference("(prefers-reduced-motion: reduce)", true);
    touch(section, "pointerdown", 850); touch(section, "pointerup", 850);
    await decodeAll(); step();
    expect(images).toHaveLength(1);
    expect(displayedSrc()).toBe(center.src);
  });
  it("keeps tap-to-look disabled for desktop input", async () => {
    const { container } = mount(); step(); await decodeAll();
    const section = container.querySelector("section")!;
    touch(section, "pointerdown", 850); touch(section, "pointerup", 850); step();
    expect(displayedSrc()).toBe(center.src);
    pointer(850); step();
    expect(displayedSrc()).not.toBe(center.src);
  });
  it("requires the cursor debug toggle as well as dev mode to show frame regions", async () => {
    document.documentElement.dataset.devFeatures = "visible";
    mount(); step(); await decodeAll();
    const map = document.querySelector("[data-character-frame-map]")!;
    expect(map).toHaveAttribute("hidden");
    document.documentElement.dataset.characterDebug = "visible";
    await flush();
    expect(map).not.toHaveAttribute("hidden");
    document.documentElement.dataset.devFeatures = "hidden";
    await flush();
    expect(map).toHaveAttribute("hidden");
    document.documentElement.dataset.devFeatures = "visible";
    await flush();
    expect(map).not.toHaveAttribute("hidden");
    document.documentElement.dataset.characterDebug = "hidden";
    await flush();
    expect(map).toHaveAttribute("hidden");
    expect(map.querySelectorAll("path")).toHaveLength(0);
  });
  it("loads only the shared base and four atlases while retaining every source pose", async () => {
    mount(); step(); await decodeAll();
    expect(images.map(image => image.src).sort()).toEqual([
      packed.base.src, ...packed.atlases.map(atlas => atlas.src),
    ].sort());
    expect(packed.frames.map(frame => frame.id).sort()).toEqual(
      manifest.frames.filter(frame => frame.id !== center.id).map(frame => frame.id).sort());
  });
  it("waits for the last atlas and then responds to the stored pointer without another movement", async () => {
    mount(); step(); images[0].resolve(); await flush();
    images.slice(1, 4).forEach(image => image.resolve()); await flush();
    pointer(850); step(100);
    expect(displayedSrc()).toBe(center.src);
    images[4].resolve(); await flush();
    expect(displayedSrc()).not.toBe(center.src);
    const frame = packed.frames.find(frame => frame.id === document.querySelector("[data-character-displayed-frame]")!.textContent!.split(".webp")[0])!;
    const patchCall = composition.drawImage.mock.calls.at(-1)!;
    expect((patchCall[0] as FakeImage).src).toBe(packed.atlases.find(atlas => atlas.id === frame.atlasId)!.src);
    expect(patchCall.slice(1)).toEqual([
      frame.sx, frame.sy, packed.patch.width, packed.patch.height,
      packed.patch.x, packed.patch.y, packed.patch.width, packed.patch.height,
    ]);
    expect(composition.clearRect).toHaveBeenLastCalledWith(
      packed.patch.x, packed.patch.y, packed.patch.width, packed.patch.height);
    expect(composition.clearRect.mock.invocationCallOrder.at(-1)).toBeLessThan(
      composition.drawImage.mock.invocationCallOrder.at(-1)!);
  });
  it("server renders one decorative canonical fallback with intrinsic size", () => {
    const html = renderToString(<CursorTrackingCharacter />);
    expect(html).toContain(`src="${packed.base.src}"`);
    expect(html).toContain(`width="${manifest.width}"`); expect(html).toContain(`height="${manifest.height}"`);
    expect(html).toContain('alt=""'); expect(html).toMatch(/<canvas[^>]*hidden=""/);
  });
  it("keeps the visible center while center decode is pending", () => {
    const { container } = mount(); step();
    expect(container.querySelector("img")).not.toHaveAttribute("hidden");
    expect(images.map(i => i.src)).toEqual([packed.base.src]);
    expect(context.drawImage).not.toHaveBeenCalled();
  });
  it("reports the displayed source frame and restores its label after a canvas failure", async () => {
    const { container } = mount(); step(); await decodeAll();
    const label = container.querySelector("[data-dev-feature]");
    expect(label).toHaveTextContent("center.webp · frame 0");
    const faceX = rect.left + rect.width * manifest.faceCenter.x;
    const faceY = rect.top + rect.height * manifest.faceCenter.y;
    pointer(faceX, faceY - 600);
    for (let time = 0; time < 1500; time += 16) step(time);
    expect(label).toHaveTextContent("up.webp · frame 191");
    context.drawImage.mockImplementationOnce(() => { throw new Error("canvas failed"); });
    pointer(faceX, faceY + 600); step(1516); step(1550);
    expect(container.querySelector("img")).not.toHaveAttribute("hidden");
    expect(label).toHaveTextContent("center.webp · frame 0");
  });
  it("draws center atomically and waits for all manifest decodes before responding", async () => {
    const { container } = mount(); step();
    images[0].resolve(); await flush();
    expect(images).toHaveLength(5); // Center plus four workers.
    expect(container.querySelector("img")).toHaveAttribute("hidden");
    expect(container.querySelector("canvas")).not.toHaveAttribute("hidden");
    pointer(850); step(100); expect(context.drawImage).toHaveBeenCalledTimes(1);
    await decodeAll(); expect(images).toHaveLength(packed.atlases.length + 1);
    for (let t = 116; t < 2200; t += 16) step(t);
    const last = context.drawImage.mock.calls.at(-1)!;
    expect(last[0]).toBeInstanceOf(HTMLCanvasElement);
    expect(displayedSrc()).not.toContain("center.webp");
    expect(context.globalAlpha).toBe(1); expect(context.clearRect).toHaveBeenCalledTimes(context.drawImage.mock.calls.length);
    expect(new Set(context.drawImage.mock.calls.map(call => call.slice(1).join(","))).size).toBe(1);
  });
  it("uses both axes without layout reads during pointer movement", async () => {
    mount(); step(); await decodeAll();
    const faceX = rect.left + rect.width * manifest.faceCenter.x;
    const faceY = rect.top + rect.height * manifest.faceCenter.y;
    const reads = vi.mocked(Element.prototype.getBoundingClientRect).mock.calls.length;
    pointer(faceX, faceY - 600);
    for (let time = 0; time < 1500; time += 16) step(time);
    expect(displayedSrc()).toBe(
      manifest.frames.find(frame => frame.id === manifest.canonical.up)!.src);
    pointer(faceX, faceY + 600);
    for (let time = 1516; time < 3000; time += 16) step(time);
    const downSrc = displayedSrc();
    const down = manifest.frames.find(frame => frame.src === downSrc)!;
    expect(down.pitch).toBeGreaterThan(.98);
    expect(Math.abs(down.yaw)).toBeLessThan(.08);
    expect(vi.mocked(Element.prototype.getBoundingClientRect).mock.calls.length).toBe(reads);
    expect(raf.size).toBe(0);
  });
  it("selects the same clock pose for near and far pointers along the same direction", async () => {
    mount(); step(); await decodeAll();
    const faceX = rect.left + rect.width * manifest.faceCenter.x;
    const faceY = rect.top + rect.height * manifest.faceCenter.y;
    pointer(faceX + 160, faceY);
    for (let time = 0; time < 1500; time += 16) step(time);
    const near = displayedSrc();
    pointer(faceX + 600, faceY);
    for (let time = 1516; time < 3000; time += 16) step(time);
    const far = displayedSrc();
    expect(near).not.toBe(center.src);
    expect(far).toBe(near);
  });
  it("responds inside the image outside the small face deadzone", async () => {
    mount(); step(); await decodeAll();
    const faceX = rect.left + rect.width * manifest.faceCenter.x;
    const faceY = rect.top + rect.height * manifest.faceCenter.y;
    const selected = [];
    let time = 0;
    for (const [dx, dy] of [[-65, 0], [65, 0], [0, -65], [0, 65]]) {
      pointer(faceX + dx, faceY + dy);
      for (const end = time + 1500; time < end; time += 16) step(time);
      selected.push(displayedSrc());
    }
    expect(selected).not.toContain(center.src);
    expect(new Set(selected).size).toBe(4);
    pointer(faceX, faceY);
    for (const end = time + 1500; time < end; time += 16) step(time);
    expect(displayedSrc()).toBe(center.src);
  });
  it("returns to the neutral still inside the center zone without rotating through unrelated directions", async () => {
    mount(); step(); await decodeAll();
    const faceX = rect.left + rect.width * manifest.faceCenter.x;
    const faceY = rect.top + rect.height * manifest.faceCenter.y;
    pointer(faceX + 600, faceY);
    for (let time = 0; time < 1500; time += 16) step(time);
    expect(displayedSrc()).not.toBe(center.src);
    pointer(faceX, faceY);
    expect(displayedSrc()).toBe(center.src);
    expect(raf.size).toBe(0);
  });
  it("preserves center on a required decode failure", async () => {
    mount(); step(); images[0].resolve(); await flush(); images[1].reject(new Error("decode failed")); await flush();
    pointer(850); step(1000); expect(context.drawImage).toHaveBeenCalledTimes(1);
  });
  it("keeps static fallback when canvas is unsupported", async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    const { container } = mount(); await decodeAll(); step();
    expect(container.querySelector("img")).not.toHaveAttribute("hidden");
  });
  it("ignores touch and contacting pen, and has no idle RAF or duplicate draws", async () => {
    mount(); step(); await decodeAll(); step(); const count = context.drawImage.mock.calls.length;
    pointer(850, 180, "touch"); pointer(850, 180, "pen", 1); step(100);
    expect(context.drawImage).toHaveBeenCalledTimes(count); expect(raf.size).toBe(0);
    pointer(850); for (let t = 116; t < 2200; t += 16) step(t);
    const settled = context.drawImage.mock.calls.length; expect(settled).toBeGreaterThan(count); pointer(850); step(2300);
    expect(context.drawImage).toHaveBeenCalledTimes(settled); expect(raf.size).toBe(0);
  });
  it("pins canonical center and stops immediately on live reduced motion", async () => {
    mount(); step(); await decodeAll(); pointer(850); step(10); step(60);
    preference("(prefers-reduced-motion: reduce)", true);
    expect(displayedSrc()).toBe(center.src);
    expect(raf.size).toBe(0); pointer(850); expect(raf.size).toBe(0);
  });
  it("loads center only for coarse input and for absent About section", async () => {
    const { unmount } = mount(false); step(); await decodeAll(); expect(images).toHaveLength(1); unmount();
    images = []; mount(); preference("(any-pointer: fine)", false); step(); await decodeAll(); expect(images).toHaveLength(1);
  });
  it("stops offscreen and resumes without a perpetually running loop", async () => {
    mount(); step(); await decodeAll(); pointer(850);
    act(() => intersect([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(raf.size).toBe(0);
    act(() => intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    for (let t = 0; t < 2200; t += 16) step(t);
    expect(raf.size).toBe(0);
  });
  it("recomputes a stationary pointer after scroll, and redraws resized backing storage", async () => {
    const { container } = mount(); step(); await decodeAll(); pointer(850);
    for (let t = 0; t < 2200; t += 16) step(t);
    const before = context.drawImage.mock.calls.length;
    rect = { ...rect, left: 700, right: 1100, width: 400 };
    fireEvent.scroll(window); step(2300); for (let t = 2316; t < 4500; t += 16) step(t);
    expect(context.drawImage.mock.calls.length).toBeGreaterThan(before);
    vi.stubGlobal("devicePixelRatio", 2); fireEvent.resize(window); step(4600);
    expect(container.querySelector("canvas")!.width).toBe(800);
    expect(context.setTransform).toHaveBeenLastCalledWith(2, 0, 0, 2, 0, 0);
  });
  it("neutralizes pointerleave and blur and uses hovering pen input", async () => {
    mount(); step(); await decodeAll(); pointer(850, 180, "pen");
    for (let t = 0; t < 2200; t += 16) step(t);
    fireEvent.blur(window); for (let t = 2300; t < 4500; t += 16) step(t);
    expect(displayedSrc()).toContain("center.webp");
  });
  it("redraws fractional CSS size changes even when rounded backing size is unchanged", async () => {
    mount(); step(); await decodeAll();
    const before = context.drawImage.mock.calls.length;
    rect = { ...rect, width: 400.1, right: 800.1 };
    act(() => resize([], {} as ResizeObserver)); step(30);
    expect(context.drawImage.mock.calls.length).toBe(before + 1);
    expect(context.drawImage.mock.calls.at(-1)![3]).toBeCloseTo(400);
  });
  it("updates DPR transform when inverse CSS resizing leaves backing dimensions unchanged", async () => {
    const { container } = mount(); step(); await decodeAll();
    const canvas = container.querySelector("canvas")!;
    expect(canvas.width).toBe(400); expect(canvas.height).toBe(225);
    rect = { ...rect, width: 200, height: 112.5, right: 600, bottom: 212.5 };
    vi.stubGlobal("devicePixelRatio", 2);
    fireEvent.resize(window); step(50);
    expect(canvas.width).toBe(400); expect(canvas.height).toBe(225);
    expect(context.setTransform).toHaveBeenLastCalledWith(2, 0, 0, 2, 0, 0);
    expect(context.drawImage.mock.calls.at(-1)!.slice(3)).toEqual([200, 112.5]);
  });
  it("latches the canonical fallback after a canvas draw exception through later refreshes", async () => {
    const { container } = mount(); step(); await decodeAll(); pointer(850);
    for (let t = 0; t < 2200; t += 16) step(t);
    expect(displayedSrc()).not.toContain("center.webp");
    context.drawImage.mockImplementationOnce(() => { throw new Error("canvas failed"); });
    pointer(100); step(2300); step(2350);
    expect(container.querySelector("img")).not.toHaveAttribute("hidden");
    expect(container.querySelector("img")).toHaveAttribute("src", packed.base.src);
    expect(container.querySelector("canvas")).toHaveAttribute("hidden");
    const drawCount = context.drawImage.mock.calls.length;
    const setupCount = context.setTransform.mock.calls.length;
    rect = { ...rect, width: 450, right: 850 }; fireEvent.resize(window); step(2400);
    fireEvent.scroll(window); step(2500);
    vi.stubGlobal("devicePixelRatio", 2);
    preference("(resolution: 1dppx)", false); step(2600);
    preference("(prefers-reduced-motion: reduce)", true); step(2700);
    expect(container.querySelector("img")).not.toHaveAttribute("hidden");
    expect(container.querySelector("canvas")).toHaveAttribute("hidden");
    expect(context.drawImage).toHaveBeenCalledTimes(drawCount);
    expect(context.setTransform).toHaveBeenCalledTimes(setupCount);
    expect(raf.size).toBe(0);
  });
  it("retains fallback after center decode failure", async () => {
    const { container } = mount(); step(); images[0].reject(new Error("center failed")); await flush();
    expect(container.querySelector("img")).not.toHaveAttribute("hidden");
    expect(images).toHaveLength(1); expect(context.drawImage).not.toHaveBeenCalled();
  });
  it("pauses hidden documents and removes listeners and observers on unmount", async () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = mount(); step(); await decodeAll(); pointer(850);
    pointer(600, -400); // Start an angular transition before pausing it.
    vi.spyOn(document, "hidden", "get").mockReturnValue(true); fireEvent(document, new Event("visibilitychange"));
    expect(raf.size).toBe(0); fireEvent.scroll(window); expect(raf.size).toBe(0);
    vi.spyOn(document, "hidden", "get").mockReturnValue(false); fireEvent(document, new Event("visibilitychange"));
    step(500); step(516); expect(raf.size).toBeGreaterThan(0);
    unmount(); expect(raf.size).toBe(0);
    expect(resizeDisconnect).toHaveBeenCalledOnce(); expect(intersectionDisconnect).toHaveBeenCalledOnce();
    expect(remove.mock.calls.map(call => call[0])).toEqual(expect.arrayContaining(["pointermove", "pointerleave", "blur", "resize", "scroll"]));
  });
  it("ignores pending worker completion after unmount", async () => {
    const { unmount } = mount(); step(); images[0].resolve(); await flush();
    expect(images).toHaveLength(5); unmount();
    const before = context.drawImage.mock.calls.length;
    await decodeAll(); expect(images).toHaveLength(5);
    expect(context.drawImage).toHaveBeenCalledTimes(before); expect(raf.size).toBe(0);
  });
  it("uses the SSR fallback when browser tracking APIs are unavailable", () => {
    vi.stubGlobal("matchMedia", undefined);
    const { container } = mount();
    expect(container.querySelector("img")).not.toHaveAttribute("hidden");
    expect(context.drawImage).not.toHaveBeenCalled(); expect(images).toHaveLength(0);
  });
  it("cancels pending work and ignores late decode after unmount", async () => {
    const { unmount } = mount(); step(); unmount(); images[0].resolve(); await flush();
    expect(images).toHaveLength(1); expect(context.drawImage).not.toHaveBeenCalled(); expect(raf.size).toBe(0);
    expect([...queries.values()].every(query => query.listeners.size === 0)).toBe(true);
  });
});
