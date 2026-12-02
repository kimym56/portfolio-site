import { expect, test, type Page } from "@playwright/test";

async function openComparison(page: Page) {
  await page.goto("/projects");
  await page.getByRole("button", { name: "Side Projects" }).click();
  await page.getByRole("button", { name: /mimesis/i }).click();
  const figure = page.locator('figure[data-media-comparison="true"]').first();
  const frame = figure.locator(":scope > div");
  await frame.scrollIntoViewIfNeeded();
  await expect(figure).toHaveCSS("opacity", "1");
  await expect.poll(() => frame.evaluate(element => element.getAnimations({ subtree: true }).filter(animation => animation.effect instanceof KeyframeEffect && animation.effect.target instanceof HTMLElement && animation.effect.target.tagName !== "VIDEO").every(animation => animation.playState === "finished"))).toBe(true);
  const slider = frame.getByRole("slider");
  await expect(slider).toHaveAttribute("aria-valuenow", "50");
  const box = await frame.boundingBox();
  if (!box) throw new Error("Comparison frame must be visible");
  const original = frame.locator('[data-media-role="original"]');
  const geometry = () => frame.evaluate(element => [element, ...element.querySelectorAll("video")].map(node => node.getBoundingClientRect().toJSON()));
  return { figure, frame, slider, original, box, geometry };
}

for (const width of [1440, 390]) {
  test(`divider drags without moving the media at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const { frame, slider, original, box, geometry } = await openComparison(page);
    const baseline = await geometry();
    for (const video of await frame.locator("video").all()) {
      const mediaBox = await video.boundingBox();
      expect(mediaBox).toEqual(box);
    }
    const y = box.y + box.height / 2;
    // Merely hovering must no longer change the split.
    await page.mouse.move(box.x + box.width * 0.25, y);
    await expect(original).toHaveCSS("clip-path", "inset(0px 50% 0px 0px)");
    await slider.hover();
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.75, y);
    await expect(slider).toHaveAttribute("aria-valuenow", "75");
    expect(await original.evaluate(element => parseFloat(getComputedStyle(element).clipPath.split(" ")[1]))).toBeCloseTo(25, 0);
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await expect(slider).toHaveAttribute("aria-valuenow", "75");
    expect(await geometry()).toEqual(baseline);
    // Pointer capture continues the drag outside the frame and clamps at both edges.
    await slider.hover();
    await page.mouse.down();
    await page.mouse.move(box.x - 20, y);
    await expect(slider).toHaveAttribute("aria-valuenow", "0");
    await page.mouse.move(box.x + box.width + 20, y);
    await expect(slider).toHaveAttribute("aria-valuenow", "100");
    await page.mouse.up();
    // The edge handle remains reachable for another drag.
    await page.mouse.move(box.x + box.width - 4, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.up();
    await expect(slider).toHaveAttribute("aria-valuenow", "50");
    expect(await geometry()).toEqual(baseline);
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`keyboard comparison is immediate with ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const { frame, slider, original, geometry } = await openComparison(page);
    const baseline = await geometry();
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    expect(await slider.evaluate(element => ({
      visible: element.matches(":focus-visible"),
      outline: getComputedStyle(element, "::after").outlineStyle,
      width: element.getBoundingClientRect().width,
    }))).toEqual({ visible: true, outline: "solid", width: 44 });
    await expect(slider).toHaveAttribute("aria-valuenow", "54");
    await page.keyboard.press("Home");
    await expect(slider).toHaveAttribute("aria-valuenow", "0");
    await expect(original).toHaveCSS("clip-path", "inset(0px 100% 0px 0px)");
    await page.keyboard.press("ArrowLeft");
    await expect(slider).toHaveAttribute("aria-valuenow", "0");
    await page.keyboard.press("End");
    await expect(slider).toHaveAttribute("aria-valuenow", "100");
    await expect(original).toHaveCSS("clip-path", "inset(0px 0% 0px 0px)");
    await page.keyboard.press("ArrowLeft");
    await expect(slider).toHaveAttribute("aria-valuenow", "96");
    await expect(slider).toHaveAttribute("aria-valuetext", /96%.*original/i);
    await expect(original).toHaveCSS("transition-duration", "0s");
    expect(await geometry()).toEqual(baseline);
    if (reducedMotion === "reduce") {
      expect(await frame.locator("video").evaluateAll(videos => videos.every(video => (video as HTMLVideoElement).paused))).toBe(true);
    }
  });
}

test("pointer clicks keep a single divider line while keyboard focus stays visible", async ({ page }) => {
  const { slider } = await openComparison(page);
  const feedback = () => slider.evaluate(element => {
    const line = getComputedStyle(element, "::after");
    return {
      outline: getComputedStyle(element).outlineStyle,
      lineOutline: line.outlineStyle,
      lineShadow: line.boxShadow,
      lineWidth: line.width,
    };
  });
  const pointerFeedback = { outline: "none", lineOutline: "none", lineShadow: "none", lineWidth: "1px" };
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await slider.click();
  expect(await feedback()).toEqual(pointerFeedback);
  await page.keyboard.press("ArrowRight");
  expect((await feedback()).lineOutline).toBe("solid");
  // Clicking again after keyboard use must switch back to pointer feedback.
  await slider.hover();
  await page.mouse.down();
  expect(await feedback()).toEqual(pointerFeedback);
  await page.mouse.up();
  expect(await feedback()).toEqual(pointerFeedback);
});

test.describe("touch comparison", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("touch drag changes the split and vertical scrolling remains available", async ({ page }) => {
    const { frame, slider, box, geometry } = await openComparison(page);
    const baseline = await geometry();
    const y = box.y + box.height / 2;
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width / 2, y }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x + box.width * 0.25, y }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(slider).toHaveAttribute("aria-valuenow", "25");
    expect(await geometry()).toEqual(baseline);
    await expect(slider).toHaveCSS("touch-action", "pan-y");
    const scrollBefore = await page.evaluate(() => scrollY);
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width * 0.75, y }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x + box.width * 0.75, y: y - 120 }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(scrollBefore);
    await expect(frame.getByRole("slider")).toHaveAttribute("aria-valuenow", "25");
  });
});
