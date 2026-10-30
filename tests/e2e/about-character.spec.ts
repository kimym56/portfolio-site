import { expect, test, type Page } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import manifest from "../../public/frames/character-tracking/manifest.json";
import packed from "../../public/frames/character-tracking-packed/manifest.json";
import { buildClockSectors } from "../../lib/character-pose";

const artifactDir = ".cache/character/page-swap/runtime";
const clockSectors = buildClockSectors(manifest.frames.filter(frame => frame.id !== "center"));
const assetNamespace = packed.base.src.slice(0, packed.base.src.lastIndexOf("/") + 1);
const assetCount = packed.atlases.length + 1;
type Draw = { frameId: string; alpha: number; time: number; args: number[] };
type Probe = { draws: Draw[]; decodes: number; reads: number; ticks: number; commits: number; pointerListeners: number; rafTimes: number[] };
declare global { interface Window { characterProbe: Probe } }
async function instrument(page: Page) {
  await page.addInitScript(assetNamespace => {
    const probe: Probe = window.characterProbe = { draws: [], decodes: 0, reads: 0, ticks: 0, commits: 0, pointerListeners: 0, rafTimes: [] };
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
      if (this.canvas.closest(".home-character")) {
        const entry = { frameId: "", alpha: this.globalAlpha, time: performance.now(), args: args.slice(1) as number[] };
        probe.draws.push(entry);
        queueMicrotask(() => { entry.frameId = document.querySelector("[data-character-displayed-frame]")?.textContent?.split(".webp")[0] ?? "center"; });
      }
      return Reflect.apply(draw, this, args);
    } as typeof draw;
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      return decode.call(this).then(() => { if (this.src.includes(assetNamespace)) probe.decodes++; });
    };
    const bounds = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () { if (this.matches(".home-character, section[data-transitioning]")) probe.reads++; return bounds.call(this); };
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = callback => raf(time => { if (callback.name === "tick") { probe.ticks++; probe.rafTimes.push(time); } callback(time); });
    const add = window.addEventListener, remove = window.removeEventListener;
    window.addEventListener = function (...args: Parameters<typeof add>) { if (args[0] === "pointermove") probe.pointerListeners++; return Reflect.apply(add, this, args); };
    window.removeEventListener = function (...args: Parameters<typeof remove>) { if (args[0] === "pointermove") probe.pointerListeners--; return Reflect.apply(remove, this, args); };
    // Standard React DevTools hook records commits without product debug controls.
    Object.assign(window, { __REACT_DEVTOOLS_GLOBAL_HOOK__: { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberRoot: () => probe.commits++, onCommitFiberUnmount: () => undefined } });
  }, assetNamespace);
}
async function ready(page: Page) {
  await mkdir(artifactDir, { recursive: true });
  await page.goto("/");
  await expect(page.locator(".home-character canvas")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.characterProbe.decodes)).toBe(assetCount);
  await page.waitForTimeout(700);
}
async function geometry(page: Page) {
  return page.locator(".home-character").evaluate((root, face) => {
    const r = root.getBoundingClientRect();
    const s = root.closest("section[data-transitioning]")!.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, faceX: r.x + r.width * face.x, faceY: r.y + r.height * face.y, radiusX: Math.max(r.width * .75, Math.min(innerWidth, innerHeight) * .3), radiusY: Math.max(r.width * .75, Math.min(innerWidth, innerHeight) * .3), deadzone: Math.max(r.width * .75, Math.min(innerWidth, innerHeight) * .3) * .08, bottom: s.bottom, top: s.top, left: s.left, right: s.right };
  }, manifest.faceCenter);
}
async function pose(page: Page) {
  const id = await page.evaluate(() => window.characterProbe.draws.at(-1)?.frameId);
  return manifest.frames.find(frame => frame.id === id)!;
}
function insideViewport(page: Page, x: number, y: number) {
  const viewport = page.viewportSize()!;
  return { x: Math.max(1, Math.min(viewport.width - 1, x)), y: Math.max(1, Math.min(viewport.height - 1, y)) };
}
async function move(page: Page, x: number, y: number) {
  const point = insideViewport(page, x, y);
  await page.mouse.move(point.x, point.y); await page.waitForTimeout(850); return pose(page);
}

test.beforeEach(async ({ page }) => { page.on("pageerror", error => console.log("PAGEERROR", error.stack)); await instrument(page); });

test("the first ready interaction retains every pose using only five immutable image assets", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 1100 });
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  await ready(page);
  const g = await geometry(page);
  const label = page.locator("[data-character-displayed-frame]");
  for (const sector of clockSectors) {
    await page.mouse.move(g.faceX + Math.sin(sector.angle) * 100, g.faceY - Math.cos(sector.angle) * 100);
    const frame = manifest.frames.find(frame => frame.id === sector.frame.id)!;
    await expect(label).toHaveText(`${frame.id}.webp · frame ${frame.sourceFrame}`);
  }
  expect(requests.filter(url => url.includes("/frames/character-tracking/"))).toEqual([]);
  expect(new Set(requests.filter(url => url.includes(assetNamespace))).size).toBe(assetCount);
  const response = await page.request.get(packed.atlases[0].src);
  expect(response.headers()["cache-control"]).toContain("max-age=31536000");
  expect(response.headers()["cache-control"]).toContain("immutable");
});

test("packed head patches preserve face detail, transparency and the fixed body in the browser", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 }); await ready(page);
  const g = await geometry(page);
  const comparisons = [];
  for (const sourceFrame of [191, 62, 105, 148, 133, 138, 143]) {
    const sector = clockSectors.find(s => "sourceFrame" in s.frame && s.frame.sourceFrame === sourceFrame)!;
    await page.mouse.move(g.faceX + Math.sin(sector.angle) * 100, g.faceY - Math.cos(sector.angle) * 100);
    const frame = manifest.frames.find(frame => frame.sourceFrame === sourceFrame)!;
    await expect(page.locator("[data-character-displayed-frame]")).toHaveText(`${frame.id}.webp · frame ${sourceFrame}`);
    const error = await page.locator(".home-character canvas").evaluate(async (node, { src, patch, width, height }) => {
      const actual = node as HTMLCanvasElement;
      const original = new Image(); original.src = src; await original.decode();
      const a = document.createElement("canvas"), b = document.createElement("canvas");
      a.width = b.width = actual.width; a.height = b.height = actual.height;
      const expected = a.getContext("2d")!, rendered = b.getContext("2d")!;
      expected.fillStyle = rendered.fillStyle = "white";
      expected.fillRect(0, 0, a.width, a.height); rendered.fillRect(0, 0, b.width, b.height);
      expected.drawImage(original, 0, 0, a.width, a.height); rendered.drawImage(actual, 0, 0);
      const left = Math.floor(patch.x * a.width / width), top = Math.floor(patch.y * a.height / height);
      const w = Math.ceil(patch.width * a.width / width), h = Math.ceil(patch.height * a.height / height);
      const x = expected.getImageData(left, top, w, h).data, y = rendered.getImageData(left, top, w, h).data;
      let sum = 0;
      for (let i = 0; i < x.length; i++) if (i % 4 !== 3) sum += Math.abs(x[i] - y[i]);
      return sum / (w * h * 3);
    }, { src: frame.src, patch: packed.patch, width: manifest.width, height: manifest.height });
    expect(error).toBeLessThan(3);
    comparisons.push({ sourceFrame, meanHeadRGBError: error });
  }
  await writeFile(`${artifactDir}/packed-appearance.json`, JSON.stringify(comparisons, null, 2));
  await page.screenshot({ path: `${artifactDir}/packed-browser-light.png`, fullPage: true });
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await page.screenshot({ path: `${artifactDir}/packed-browser-dark.png`, fullPage: true });
});

test("cursor debug toggle reveals frame info without shifting layout and persists its choice", async ({ page }) => {
  await ready(page);
  const label = page.locator("[data-character-displayed-frame]");
  const devToggle = page.getByRole("button", { name: "Toggle dev features" });
  if (await devToggle.getAttribute("aria-pressed") === "false") await devToggle.click();
  const toggle = page.getByRole("button", { name: "Toggle cursor debug overlay" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-character-displayed-frame]")).toBeHidden();
  await expect(page.locator("[data-character-frame-map]")).toBeHidden();
  await toggle.click();
  await expect(label).toBeVisible();
  const g = await geometry(page);
  const left = await move(page, g.faceX - g.radiusX, g.faceY);
  await expect(label).toHaveText(`${left.id}.webp · frame ${left.sourceFrame}`);
  const bounds = await page.locator(".home-character [data-dev-feature]").boundingBox();
  expect(bounds!.x + bounds!.width).toBeCloseTo(g.x + g.width, 0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(g.y);
  await toggle.press("Space");
  await expect(label).toBeHidden();
  expect(await geometry(page)).toEqual(g);
  const right = await move(page, g.faceX + g.radiusX, g.faceY);
  await toggle.press("Space");
  await expect(label).toBeVisible();
  const displayed = await pose(page);
  await expect(label).toHaveText(`${displayed.id}.webp · frame ${displayed.sourceFrame}`);
  expect(right.id).not.toBe(left.id);
  expect(await geometry(page)).toEqual(g);
  await devToggle.click();
  await expect(label).toBeHidden();
  await expect(page.locator("[data-character-frame-map]")).toBeHidden();
  await devToggle.click();
  await expect(label).toBeVisible();
  await expect(page.locator("[data-character-frame-map]")).toBeVisible();
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(label).toBeVisible();
  await toggle.click();
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(label).toBeHidden();
});

test("frame grid follows the cursor debug toggle and pointer tracking works on the image", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await ready(page);
  const devToggle = page.getByRole("button", { name: "Toggle dev features" });
  if (await devToggle.getAttribute("aria-pressed") === "false") await devToggle.click();
  const toggle = page.getByRole("button", { name: "Toggle cursor debug overlay" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-character-displayed-frame]")).toBeHidden();
  await expect(page.locator("[data-character-frame-map]")).toBeHidden();
  await toggle.click();
  const grid = page.locator("[data-character-frame-map]");
  await expect(grid).toBeVisible();
  await expect(grid).toContainText("Clock frame regions");
  expect(await grid.locator("svg").evaluate(node => {
    const m = (node as SVGSVGElement).getScreenCTM()!;
    return { a: m.a, d: m.d, e: m.e, f: m.f };
  })).toEqual({ a: 1, d: 1, e: 0, f: 0 });
  expect(await grid.evaluate(node => getComputedStyle(node).pointerEvents)).toBe("none");
  const g = await geometry(page);
  const samples = [];
  for (const [dx, dy] of [[-65, 0], [65, 0], [0, -65], [0, 65]]) {
    const point = { x: g.faceX + dx, y: g.faceY + dy };
    expect(await page.evaluate(point => document.elementFromPoint(point.x, point.y)?.tagName, point)).toBe("CANVAS");
    const frame = await move(page, point.x, point.y);
    expect(frame.id).not.toBe("center");
    await expect(page.locator("[data-character-target-frame]")).toHaveText(`Target: ${frame.id}.webp · frame ${frame.sourceFrame}`);
    await expect(page.locator("[data-character-displayed-frame]")).toHaveText(`${frame.id}.webp · frame ${frame.sourceFrame}`);
    await expect(grid.locator("[data-displayed]")).toHaveCount(1);
    await expect(grid.locator("[data-displayed]")).toHaveAttribute("data-source-frame", String(frame.sourceFrame));
    await expect(grid.locator("[data-character-cursor]")).toHaveAttribute("data-source-frame", String(frame.sourceFrame));
    expect(await grid.locator("[data-displayed]").evaluate((node, point) =>
      (node as SVGGeometryElement).isPointInFill(new DOMPoint(point.x, point.y)), point)).toBe(true);
    samples.push(frame.sourceFrame);
  }
  expect(new Set(samples).size).toBe(4);
  await page.screenshot({ path: `${artifactDir}/frame-map-light.png`, fullPage: true });
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await page.screenshot({ path: `${artifactDir}/frame-map-dark.png`, fullPage: true });
  expect((await move(page, g.faceX, g.faceY)).id).toBe("center");
  await toggle.press("Space");
  await expect(grid).toBeHidden();
  await expect(grid.locator("path")).toHaveCount(0);
  expect(await geometry(page)).toEqual(g);
  expect((await move(page, g.faceX - 65, g.faceY)).id).not.toBe("center");
  await page.getByRole("link", { name: "About Me" }).click();
  await expect(grid).toHaveCount(0);
});

test("map matches frames at different positions within the former square cells", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 }); await ready(page);
  const devToggle = page.getByRole("button", { name: "Toggle dev features" });
  if (await devToggle.getAttribute("aria-pressed") === "false") await devToggle.click();
  const toggle = page.getByRole("button", { name: "Toggle cursor debug overlay" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-character-displayed-frame]")).toBeHidden();
  await expect(page.locator("[data-character-frame-map]")).toBeHidden();
  await toggle.click();
  const grid = page.locator("[data-character-frame-map]");
  const g = await geometry(page);
  // The old cell-center label was 84 while these nearby coordinates chose 83/85.
  const selected = new Set<string>();
  const cellX = Math.floor(g.faceX / 64) * 64, cellY = Math.floor((g.faceY + 65) / 64) * 64;
  for (const [dx, dy] of [[4, 4], [60, 4], [4, 60], [60, 60]]) {
    const point = { x: cellX + dx, y: cellY + dy };
    const frame = await move(page, point.x, point.y);
    selected.add(frame.id);
    const region = grid.locator("[data-displayed]");
    await expect(region).toHaveAttribute("data-frame-region", frame.id);
    expect(await region.evaluate((node, point) => (node as SVGGeometryElement).isPointInFill(new DOMPoint(point.x, point.y)), point)).toBe(true);
    await expect(grid.locator("[data-character-cursor]")).toHaveAttribute("data-target-frame", frame.id);
  }
  expect(selected.size).toBeGreaterThan(1);
  await move(page, g.faceX, g.faceY);
  await expect(grid.locator("[data-displayed]")).toHaveAttribute("data-frame-region", "center");
});

test("neighboring source frames and the trimmed loop seam are available for tracking", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await ready(page);
  // Keep every assigned uniform sector center inside the viewport for this selection
  // proof; the normal-layout cases below verify responsive placement separately.
  await page.locator("section[data-transitioning]").evaluate(section => {
    (section as HTMLElement).style.marginTop = "100px";
    window.dispatchEvent(new Event("resize"));
  });
  await page.waitForTimeout(150);
  const g = await geometry(page);
  const displayed = [];
  const sourceFrames = [88, 89, 90, 91, ...Array.from({ length: 11 }, (_, i) => 133 + i), 184, 185, 186, 187, 191, 20, 21, 22];
  for (const sourceFrame of sourceFrames) {
    const sector = clockSectors.find(sector => "sourceFrame" in sector.frame && sector.frame.sourceFrame === sourceFrame)!;
    const selected = await move(page, g.faceX + Math.sin(sector.angle) * g.radiusX, g.faceY - Math.cos(sector.angle) * g.radiusY);
    expect(selected.sourceFrame).toBe(sourceFrame);
    displayed.push(selected.sourceFrame);
  }
  expect(displayed).toEqual(sourceFrames);
  await writeFile(`${artifactDir}/full-loop-proof.json`, JSON.stringify({ displayed }, null, 2));
});

test("clock pose selection keeps direction at different distances and preserves the fixed body", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  const requests: string[] = []; page.on("request", request => requests.push(request.url()));
  await ready(page); const g = await geometry(page);
  const bodyPixels = () => page.locator(".home-character canvas").evaluate(node => {
    const canvas = node as HTMLCanvasElement;
    const y = Math.ceil(canvas.height * .85);
    const pixels = canvas.getContext("2d")!.getImageData(0, y, canvas.width, canvas.height - y).data;
    let hash = 2166136261;
    for (const byte of pixels) hash = Math.imul(hash ^ byte, 16777619);
    return hash >>> 0;
  });
  const body = await bodyPixels();
  expect((await move(page, g.faceX, g.faceY - g.radiusY)).pitch).toBeLessThan(-.95);
  const right = await move(page, g.faceX + g.radiusX, g.faceY);
  expect(right.sourceFrame).toBe(62);
  expect((await move(page, g.faceX, g.faceY + g.radiusY)).sourceFrame).toBe(105);
  const left = await move(page, g.faceX - g.radiusX, g.faceY);
  expect(left.sourceFrame).toBe(148);
  const near = await move(page, g.faceX + g.radiusX * .4, g.faceY);
  const far = await move(page, g.faceX + g.radiusX, g.faceY);
  expect(near.id).toBe(far.id);
  await move(page, g.faceX, g.faceY);
  expect((await pose(page)).id).toBe("center");
  const idle = await page.evaluate(() => window.characterProbe.ticks);
  await page.waitForTimeout(300); expect(await page.evaluate(() => window.characterProbe.ticks)).toBe(idle);
  expect(await bodyPixels()).toBe(body);
  expect(await geometry(page)).toEqual(g);
  expect(await page.evaluate(() => window.characterProbe.draws.every(draw => draw.alpha === 1 && draw.args.length === 4))).toBe(true);
  expect(new Set(await page.evaluate(() => window.characterProbe.draws.map(draw => draw.args.join(",")))).size).toBe(1);
  expect(requests.some(url => url.endsWith(".mp4"))).toBe(false);
  await page.screenshot({ path: `${artifactDir}/new-source-light.png`, fullPage: true });
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await move(page, g.faceX - g.radiusX, g.faceY);
  expect(await bodyPixels()).toBe(body);
  await page.screenshot({ path: `${artifactDir}/new-source-dark.png`, fullPage: true });
  await writeFile(`${artifactDir}/direction-proof.json`, JSON.stringify({ geometry: g, near, far, body, requests }, null, 2));
});

test("full pointer orbit and reversals near UP use actual poses without a chronological splice", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 }); await ready(page);
  const g = await geometry(page); const samples = [];
  const at = (angle: number) => insideViewport(page, g.faceX + Math.sin(angle) * g.radiusX, g.faceY - Math.cos(angle) * g.radiusY);
  for (let index = 0; index <= 64; index++) {
    const point = at(index * Math.PI * 2 / 64);
    await page.mouse.move(point.x, point.y); await page.waitForTimeout(70);
    samples.push({ index, ...point, frame: await pose(page) });
  }
  await page.waitForTimeout(700);
  expect(new Set(samples.map(sample => sample.frame.id)).size).toBeGreaterThan(20);
  expect(samples.some(sample => sample.frame.sourceFrame >= 134 && sample.frame.sourceFrame <= 142)).toBe(true);
  const reversal = [];
  for (const angle of [-.15, .15, -.2, .2]) {
    const point = at(angle);
    const frame = await move(page, point.x, point.y);
    expect(frame.pitch).toBeLessThan(-.8);
    if (angle < 0) expect(frame.sourceFrame).toBeGreaterThanOrEqual(176);
    else {
      expect(frame.sourceFrame).toBeGreaterThanOrEqual(23);
      expect(frame.sourceFrame).toBeLessThanOrEqual(25);
    }
    reversal.push({ angle, frame });
  }
  const downApproach = [];
  for (const [degrees, first, last] of [[165, 98, 98], [174, 102, 102], [180, 105, 105]]) {
    const point = at(degrees * Math.PI / 180);
    const frame = await move(page, point.x, point.y);
    expect(frame.sourceFrame).toBeGreaterThanOrEqual(first);
    expect(frame.sourceFrame).toBeLessThanOrEqual(last);
    downApproach.push({ degrees, frame });
  }
  expect(await geometry(page)).toEqual(g);
  await writeFile(`${artifactDir}/pose-orbit.json`, JSON.stringify({ samples, reversal, downApproach }, null, 2));
});

test("responsive themes and independent DPR backing size", async ({ page }) => {
  await ready(page);
  const evidence = [];
  for (const width of [1440, 1024, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 }); await page.waitForTimeout(150);
    for (const theme of ["light", "dark"]) {
      await page.evaluate(theme => document.documentElement.setAttribute("data-theme", theme), theme);
      const record = await page.locator(".home-character").evaluate(root => {
        const r = root.getBoundingClientRect(), c = root.querySelector("canvas")!;
        return { width: r.width, height: r.height, x: r.x, right: r.right, overflow: document.documentElement.scrollWidth > innerWidth, backingWidth: c.width, backingHeight: c.height, dpr: devicePixelRatio, previous: root.previousElementSibling?.className, transform: getComputedStyle(c).transform };
      });
      expect(record.overflow).toBe(false); expect(record.right).toBeLessThanOrEqual(width); expect(record.width / record.height).toBeCloseTo(16 / 9, 2);
      expect(record.backingWidth).toBe(Math.round(record.width * record.dpr)); expect(record.backingHeight).toBe(Math.round(record.height * record.dpr));
      expect(record.transform).toBe("none");
      expect(record.width).toBeGreaterThan(0);
      evidence.push({ viewport: width, theme, ...record });
      await page.screenshot({ path: `${artifactDir}/${width}-${theme}.png`, fullPage: true });
    }
  }
  await writeFile(`${artifactDir}/responsive-proof.json`, JSON.stringify(evidence, null, 2));
});

test("reduced motion initially and during tracking, decorative keyboard semantics", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.goto("/");
  await expect(page.locator(".home-character canvas")).toBeVisible(); await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.characterProbe.decodes)).toBe(1);
  expect((await pose(page)).id).toBe("center");
  await expect(page.locator(".home-character")).toHaveAttribute("aria-hidden", "true");
  expect(await page.locator(".home-character").evaluate(root => root.querySelectorAll("a,button,input,[tabindex]").length)).toBe(0);
  await page.keyboard.press("Tab"); expect(await page.evaluate(() => document.activeElement?.closest(".home-character") === null)).toBe(true);
  await page.emulateMedia({ reducedMotion: "no-preference" }); await expect.poll(() => page.evaluate(() => window.characterProbe.decodes)).toBe(assetCount);
  const g = await geometry(page); await move(page, g.faceX - g.radiusX, g.faceY);
  await page.emulateMedia({ reducedMotion: "reduce" }); await expect.poll(async () => (await pose(page)).id).toBe("center");
  const before = await page.evaluate(() => ({ draws: window.characterProbe.draws.length, ticks: window.characterProbe.ticks }));
  await page.mouse.move(g.right - 2, g.faceY); await page.waitForTimeout(300);
  expect(await page.evaluate(() => ({ draws: window.characterProbe.draws.length, ticks: window.characterProbe.ticks }))).toEqual(before);
});

for (const mode of ["context", "observers"] as const) test(`stable SSR fallback without ${mode}`, async ({ page }) => {
  await page.addInitScript(mode => { if (mode === "context") HTMLCanvasElement.prototype.getContext = () => null; else Object.assign(window, { ResizeObserver: undefined, IntersectionObserver: undefined }); }, mode);
  await page.goto("/"); await expect(page.locator(".home-character img")).toBeVisible(); await expect(page.locator(".home-character canvas")).toBeHidden();
  await expect(page.getByRole("heading", { name: /I am a/ })).toBeVisible();
});

for (const failure of [false, true]) test(`preload ${failure ? "failure" : "delay"} retains center and never partial playback`, async ({ page }) => {
  const frame = packed.atlases[0];
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(`**${frame.src}`, async route => { if (failure) await route.abort(); else { await gate; await route.continue(); } });
  await page.goto("/", { waitUntil: "domcontentloaded" }); await expect(page.locator(".home-character canvas")).toBeVisible();
  await expect(page.getByRole("heading", { name: /I am a/ })).toBeVisible();
  const g = await geometry(page); await move(page, g.faceX - g.radiusX, g.faceY); expect((await pose(page)).id).toBe("center");
  if (!failure) {
    await page.getByRole("link", { name: "About Me" }).click(); release(); await page.waitForTimeout(200);
    await page.getByRole("link", { name: "YMKim" }).click(); await expect(page.locator(".home-character")).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.characterProbe.pointerListeners)).toBe(1);
    await expect.poll(() => page.evaluate(() => window.characterProbe.decodes)).toBeGreaterThanOrEqual(assetCount);
    await page.waitForTimeout(800); const back = await geometry(page); expect((await move(page, back.faceX - back.radiusX, back.faceY)).yaw).toBeLessThan(-.95);
  }
});

test("mobile taps look toward the touch and settle back without enabling touch tracking on desktop", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, baseURL });
  const page = await context.newPage();
  try {
    await instrument(page); await page.goto("/");
    const character = page.locator(".home-character");
    await expect(character.locator("canvas")).toBeVisible();
    await character.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.characterProbe.decodes)).toBe(1);
    const g = await geometry(page);
    await page.touchscreen.tap(g.x + 8, g.faceY);
    await expect.poll(async () => (await pose(page)).yaw).toBeLessThan(-0.8);
    await expect.poll(async () => (await pose(page)).id, { timeout: 5000 }).toBe("center");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.touchscreen.tap(g.x + g.width - 8, g.faceY);
    await page.waitForTimeout(150);
    expect((await pose(page)).id).toBe("center");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.screenshot({ path: "/tmp/mobile-character-tap.png", fullPage: true });
  } finally {
    await context.close();
  }
});

test("touch-only and hybrid touch events cannot move pose; DPR2 is sharp without CSS scaling", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, baseURL });
  const page = await context.newPage(); await instrument(page); await page.goto("/");
  await expect(page.locator(".home-character canvas")).toBeVisible(); await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.characterProbe.decodes)).toBe(1);
  await page.dispatchEvent("section[data-transitioning]", "pointermove", { pointerType: "touch", clientX: 100, clientY: 300 }); expect((await pose(page)).id).toBe("center");
  await page.screenshot({ path: `${artifactDir}/dpr2-touch.png`, fullPage: true });
  const c = await page.locator(".home-character canvas").evaluate(canvas => {
    const rect = canvas.getBoundingClientRect();
    return { backingWidth: (canvas as HTMLCanvasElement).width, backingHeight: (canvas as HTMLCanvasElement).height, cssWidth: rect.width, cssHeight: rect.height, dpr: devicePixelRatio };
  });
  expect(c.backingWidth).toBe(Math.round(c.cssWidth * c.dpr));
  expect(c.backingHeight).toBe(Math.round(c.cssHeight * c.dpr));
  await mkdir(artifactDir, { recursive: true });
  await writeFile(`${artifactDir}/dpr2-proof.json`, JSON.stringify(c, null, 2));
  await context.close();
  const hybrid = await browser.newPage({ baseURL });
  await instrument(hybrid);
  await hybrid.goto("/"); await expect.poll(() => hybrid.evaluate(() => window.characterProbe.decodes)).toBe(assetCount); await hybrid.waitForTimeout(600);
  const g = await geometry(hybrid); const before = await move(hybrid, g.faceX - g.radiusX, g.faceY);
  await hybrid.dispatchEvent("section[data-transitioning]", "pointermove", { pointerType: "touch", clientX: g.right - 2, clientY: g.faceY }); await hybrid.waitForTimeout(200); expect((await pose(hybrid)).id).toBe(before.id); await hybrid.close();
});

test("ten second real pointer sweep, idle/offscreen/hidden profile and source restrictions", async ({ page, browserName }) => {
  test.setTimeout(45000); await page.setViewportSize({ width: 1440, height: 1000 }); await ready(page);
  const g = await geometry(page); const baseline = await page.evaluate(() => structuredClone(window.characterProbe));
  const started = Date.now(); let index = 0;
  while (Date.now() - started < 10000) {
    const t = (Date.now() - started) / 1000;
    await page.mouse.move(Math.max(g.left + 1, Math.min(g.right - 1, g.faceX + Math.sin(t * 3) * g.radiusX)), Math.max(g.top + 1, Math.min(g.bottom - 1, g.faceY + Math.sin(t * 4) * g.radiusY * .65)));
    if (index++ % 12 === 0) await page.screenshot({ path: `${artifactDir}/sweep-${String(index).padStart(3, "0")}.png` });
    await page.waitForTimeout(25);
  }
  await move(page, g.faceX, g.faceY);
  const active = await page.evaluate(() => structuredClone(window.characterProbe)); await page.waitForTimeout(1000);
  const idle = await page.evaluate(() => structuredClone(window.characterProbe));
  expect(idle.ticks).toBe(active.ticks); expect(idle.draws.length).toBe(active.draws.length); expect(active.decodes).toBe(baseline.decodes); expect(active.reads).toBe(baseline.reads); // Home role rotation has independent React commits; character idle/layout checks above stay scoped.
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, value: true }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.mouse.move(g.left + 2, g.faceY); await page.waitForTimeout(300); expect(await page.evaluate(() => window.characterProbe.ticks)).toBe(idle.ticks);
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, value: false }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForTimeout(800);
  await page.evaluate(() => { const spacer = document.createElement("div"); spacer.style.height = "3000px"; document.body.append(spacer); scrollTo(0, document.body.scrollHeight); }); await page.waitForTimeout(300);
  const offscreen = await page.evaluate(() => ({ ticks: window.characterProbe.ticks, draws: window.characterProbe.draws.length })); await page.mouse.move(100, 100); await page.waitForTimeout(300);
  expect(await page.evaluate(() => ({ ticks: window.characterProbe.ticks, draws: window.characterProbe.draws.length }))).toEqual(offscreen);
  const network = await page.evaluate(assetNamespace => performance.getEntriesByType("resource").filter(entry => entry.name.includes(assetNamespace)).map(entry => ({ url: entry.name, bytes: (entry as PerformanceResourceTiming).encodedBodySize, transfer: (entry as PerformanceResourceTiming).transferSize })), assetNamespace);
  await writeFile(`${artifactDir}/profile.json`, JSON.stringify({ browserName, userAgent: await page.evaluate(() => navigator.userAgent), elapsedMs: Date.now() - started, pointerMoves: index, baseline, active, idle, offscreen, network }, null, 2));
  const source = await readFile("components/cursor-tracking-character.tsx", "utf8") + await readFile("lib/character-pose.ts", "utf8");
  expect(source).not.toMatch(/<video|currentTime|\.play\(|\.pause\(|rotateX|rotateY|perspective/);
});
