import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`draws the original illustration once at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects?project=sellpath");
    const drawing = page.getByTestId("project-drawing").nth(1);
    await expect(drawing).toHaveCount(1, { timeout: 3000 });
    await expect(drawing).toHaveAttribute("data-drawing-state", "ready");
    const image = drawing.getByRole("img");
    const source = await image.getAttribute("src");
    await drawing.scrollIntoViewIfNeeded();
    await expect(drawing).toHaveAttribute("data-drawing-state", "drawing");
    const progress = await drawing.evaluate((frame) => {
      const svg = frame.querySelector("[data-drawing-overlay]")!.shadowRoot!.querySelector("svg")!;
      const animations = svg.getAnimations({ subtree: true });
      for (const animation of animations) { animation.pause(); animation.currentTime = 300; }
      const strokes = [...svg.querySelectorAll("path, rect, circle")].map(element => getComputedStyle(element).strokeDashoffset);
      const strokeTimings = animations.filter(animation =>
        (animation.effect as KeyframeEffect).getKeyframes().some(frame => "strokeDashoffset" in frame)
      ).map(animation => animation.effect!.getTiming());
      return {
        count: animations.length,
        hasUnfinishedStroke: strokes.some(offset => parseFloat(offset) > 0),
        duration: Math.max(...animations.map(animation => Number(animation.effect!.getComputedTiming().endTime))),
        strokeDelays: [...new Set(strokeTimings.map(timing => timing.delay))],
        strokeDurations: [...new Set(strokeTimings.map(timing => timing.duration))],
      };
    });
    expect(progress.count).toBeGreaterThan(0);
    expect(progress.hasUnfinishedStroke).toBe(true);
    expect(progress.duration).toBeGreaterThanOrEqual(1800);
    expect(progress.duration).toBeLessThanOrEqual(3200);
    expect(progress.strokeDelays.length).toBeGreaterThan(2);
    expect(progress.strokeDurations.length).toBeGreaterThan(2);
    await expect(image).toHaveAttribute("src", source!);
    await drawing.evaluate((frame) => {
      const svg = frame.querySelector("[data-drawing-overlay]")!.shadowRoot!.querySelector("svg")!;
      for (const animation of svg.getAnimations({ subtree: true })) animation.finish();
    });
    await expect(drawing).toHaveAttribute("data-drawing-state", "complete");
    await expect(image).toHaveCSS("opacity", "1");
    expect(await drawing.evaluate(frame => frame.querySelector("[data-drawing-overlay]")!.shadowRoot!.childElementCount)).toBe(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await drawing.scrollIntoViewIfNeeded();
    await expect(drawing).toHaveAttribute("data-drawing-state", "complete");
    if (width >= 1000) {
      await page.getByRole("button", { name: "Toggle color theme" }).click();
      await expect(image).not.toHaveAttribute("src", source!);
      await expect(drawing).toHaveAttribute("data-drawing-state", "complete");
    }
    await page.getByRole("button", { name: "Back to work projects" }).click();
    await page.getByTestId("project-card").getByRole("button", { name: /sellpath/i }).click();
    const reopened = page.getByTestId("project-drawing").nth(1);
    await expect(reopened).toHaveAttribute("data-drawing-state", "complete");
    await reopened.scrollIntoViewIfNeeded();
    await expect(reopened.getByRole("img")).toHaveCSS("opacity", "1");
    expect(await reopened.evaluate(frame => frame.querySelector("[data-drawing-overlay]")!.shadowRoot?.childElementCount ?? 0)).toBe(0);
  });
}

test("shows complete drawings immediately with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects?project=sellpath");
  const drawings = page.getByTestId("project-drawing");
  await expect(drawings).toHaveCount(4);
  for (const drawing of await drawings.all()) {
    await expect(drawing).toHaveAttribute("data-drawing-state", "static");
    await expect(drawing.getByRole("img")).toHaveCSS("opacity", "1");
  }
});

test("keeps the original image when animation preparation fails", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/images/projects/*.svg", route =>
    route.request().resourceType() === "fetch" ? route.abort() : route.continue());
  await page.goto("/projects?project=sellpath");
  const drawing = page.getByTestId("project-drawing").nth(1);
  await expect(drawing).toHaveCount(1, { timeout: 3000 });
  await drawing.scrollIntoViewIfNeeded();
  await expect(drawing).toHaveAttribute("data-drawing-state", "static");
  await expect(drawing.getByRole("img")).toHaveCSS("opacity", "1");
  expect(await drawing.getByRole("img").evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    return image.naturalWidth;
  })).toBeGreaterThan(0);
});

test("finishes an active drawing when reduced motion is enabled", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects?project=sellpath");
  const drawing = page.getByTestId("project-drawing").nth(1);
  await expect(drawing).toHaveCount(1, { timeout: 3000 });
  await expect(drawing).toHaveAttribute("data-drawing-state", "ready");
  await drawing.scrollIntoViewIfNeeded();
  await expect(drawing).toHaveAttribute("data-drawing-state", "drawing");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(drawing).toHaveAttribute("data-drawing-state", "complete");
  await expect(drawing.getByRole("img")).toHaveCSS("opacity", "1");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(drawing).toHaveAttribute("data-drawing-state", "complete");
});
