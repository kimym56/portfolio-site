import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`comparison canvases stay fixed at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects");
    await page.getByRole("button", { name: "Side Projects" }).click();
    await page.getByRole("button", { name: /mimesis/i }).click();
    const figure = page.locator('figure[data-media-comparison="true"]').first();
    const frame = figure.locator(":scope > div");
    const original = frame.locator('[data-media-role="original"]');
    const mimesis = frame.locator('[data-media-role="mimesis"]');
    await frame.scrollIntoViewIfNeeded();
    await expect(page.locator(".page-reveal-body")).toHaveCSS("opacity", "1");
    await expect(page.getByLabel("Mimesis project details")).toHaveCSS("opacity", "1");
    await expect(figure).toHaveCSS("opacity", "1");
    const box = await frame.boundingBox();
    if (!box) throw new Error("Comparison frame must be visible");

    const assertGeometry = async () => {
      const current = await frame.boundingBox();
      if (!current) throw new Error("Frame disappeared");
      for (const key of ["x", "y", "width", "height"] as const) {
        expect(current[key]).toBeCloseTo(box[key], 1);
      }
      for (const pane of [original, mimesis]) {
        const target = await pane.boundingBox();
        const media = await pane.locator("video").boundingBox();
        if (!target || !media) throw new Error("Comparison target/media missing");
        expect(target.width).toBeCloseTo(box.width / 2, 1);
        for (const key of ["x", "y", "width", "height"] as const) {
          expect(media[key]).toBeCloseTo(box[key], 1);
        }
      }
    };

    await assertGeometry();
    // A desktop pointer supports the hover enhancement even at a narrow viewport.
    await original.hover();
    await expect(original.locator(":scope > div")).toHaveCSS(
      "clip-path", /^inset\(0px(?: 0px){0,3}\)$/,
    );
    await assertGeometry();
    await mimesis.hover();
    await expect(original.locator(":scope > div")).toHaveCSS(
      "clip-path", "inset(0px 100% 0px 0px)",
    );
    await assertGeometry();
    await page.mouse.move(box.x + box.width + 8, box.y + box.height / 2);
    await expect(original.locator(":scope > div")).toHaveCSS(
      "clip-path", "inset(0px 50% 0px 0px)",
    );
    await assertGeometry();
  });
}

async function openComparison(page: import("@playwright/test").Page) {
  await page.goto("/projects");
  await page.getByRole("button", { name: "Side Projects" }).click();
  await page.getByRole("button", { name: /mimesis/i }).click();
  const figure = page.locator('figure[data-media-comparison="true"]').first();
  const frame = figure.locator(":scope > div");
  await frame.scrollIntoViewIfNeeded();
  await expect(page.locator(".page-reveal-body")).toHaveCSS("opacity", "1");
  await expect(page.getByLabel("Mimesis project details")).toHaveCSS("opacity", "1");
  await expect(figure).toHaveCSS("opacity", "1");
  const box = await frame.boundingBox();
  if (!box) throw new Error("Frame missing");
  await page.mouse.move(0, 0);
  const original = frame.locator('[data-media-role="original"]');
  const mimesis = frame.locator('[data-media-role="mimesis"]');
  const visual = original.locator(":scope > div");
  await expect(visual).toHaveCSS("clip-path", "inset(0px 50% 0px 0px)");
  return { figure, frame, box, original, mimesis, visual };
}

for (const width of [1440, 391]) {
  test(`stationary targets own midpoint crossing and labels at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const { frame, box, original, mimesis, visual } = await openComparison(page);
    const baseline = await frame.evaluate((element) => Array.from(element.querySelectorAll("[data-media-role], video"), (node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x, y, width, height };
    }));
    const assertOwnership = async () => {
      for (const [fraction, role] of [[0.25, "original"], [0.75, "mimesis"]] as const) {
        expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("[data-media-role]")?.getAttribute("data-media-role"), { x: box.x + box.width * fraction, y: box.y + box.height / 2 })).toBe(role);
      }
    };
    await assertOwnership();
    const leftLabel = original.locator(":scope > span");
    const rightLabel = mimesis.locator(":scope > span");
    await expect(leftLabel).toHaveCSS("opacity", "1");
    await expect(rightLabel).toHaveCSS("opacity", "1");
    const leftBox = await leftLabel.boundingBox();
    const rightBox = await rightLabel.boundingBox();
    expect(leftBox?.x).toBeCloseTo(box.x + 8, 1);
    expect((rightBox?.x ?? 0) + (rightBox?.width ?? 0)).toBeCloseTo(box.x + box.width - 8, 1);
    for (const [fraction, clip, leftOpacity, rightOpacity] of [[0.25, /^inset\(0px(?: 0px){0,3}\)$/, "1", "0"], [0.75, "inset(0px 100% 0px 0px)", "0", "1"]] as const) {
      await page.mouse.move(box.x + box.width * fraction, box.y + box.height / 2);
      await expect(visual).toHaveCSS("clip-path", clip);
      await expect(leftLabel).toHaveCSS("opacity", leftOpacity);
      await expect(rightLabel).toHaveCSS("opacity", rightOpacity);
      await assertOwnership();
      expect(await frame.evaluate((element) => Array.from(element.querySelectorAll("[data-media-role], video"), (node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return { x, y, width, height };
      }))).toEqual(baseline);
    }
    await expect(frame.locator("video")).toHaveCount(2);
    await expect(frame.locator("button, a, [tabindex]")).toHaveCount(0);
  });
}

test("transition samples keep geometry fixed and reverse from the intermediate clip", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { frame, box, visual } = await openComparison(page);
  await expect(visual).toHaveCSS("transition-duration", "0.3s");
  await expect(visual).toHaveCSS("transition-property", "clip-path");
  // Sample the actual CSS transition on consecutive frames; the page has no production timing loop.
  await frame.evaluate((element) => {
    const nodes = [element, ...element.querySelectorAll("[data-media-role], video")];
    const read = () => nodes.map((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x, y, width, height };
    });
    const mask = element.querySelector('[data-media-role="original"] > div')!;
    const state = { baseline: read(), samples: [] as { boxes: ReturnType<typeof read>; clip: string }[], active: true };
    Object.assign(window, { comparisonSamples: state });
    const sample = () => {
      state.samples.push({ boxes: read(), clip: getComputedStyle(mask).clipPath });
      if (state.active) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2);
  // Pause the native animation at a deterministic intermediate time so a slow runner cannot miss it.
  const intermediate = await visual.evaluate(async (element) => {
    for (let i = 0; i < 10 && !element.getAnimations().length; i++) await new Promise(requestAnimationFrame);
    const animation = element.getAnimations()[0];
    if (!animation) throw new Error("Expected a native clip transition");
    animation.pause();
    animation.currentTime = 90;
    await new Promise(requestAnimationFrame);
    return { clip: getComputedStyle(element).clipPath, keyframes: (animation.effect as KeyframeEffect).getKeyframes() };
  });
  const inset = Number(intermediate.clip.split(" ")[1].replace("%", ""));
  expect(inset).toBeGreaterThan(0);
  expect(inset).toBeLessThan(50);
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2);
  const reversal = await visual.evaluate(async (element) => {
    void getComputedStyle(element).clipPath;
    await new Promise(requestAnimationFrame);
    const animation = element.getAnimations()[0];
    return { keyframes: (animation.effect as KeyframeEffect).getKeyframes(), clip: getComputedStyle(element).clipPath };
  });
  expect(reversal.keyframes[0].clipPath).toBe(intermediate.clip);
  expect(reversal.keyframes.at(-1)?.clipPath).toBe("inset(0px 100% 0px 0px)");
  await expect(visual).toHaveCSS("clip-path", "inset(0px 100% 0px 0px)");
  const samples = await page.evaluate(() => {
    const state = (window as unknown as { comparisonSamples: { active: boolean; baseline: object[]; samples: { boxes: object[]; clip: string }[] } }).comparisonSamples;
    state.active = false;
    return state;
  });
  expect(samples.samples.length).toBeGreaterThan(3);
  for (const sample of samples.samples) expect(sample.boxes).toEqual(samples.baseline);
  await testInfo.attach("transition-geometry", { body: JSON.stringify({ intermediate, reversal, samples }, null, 2), contentType: "application/json" });
});

test("reduced motion selects instantly and restoring normal motion preserves boxes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { frame, box, visual, original, mimesis } = await openComparison(page);
  const baseline = await frame.evaluate((element) => Array.from(element.querySelectorAll("video"), (node) => node.getBoundingClientRect().toJSON()));
  await expect(visual).toHaveCSS("transition-duration", "0s");
  await original.hover();
  expect(await visual.evaluate((element) => getComputedStyle(element).clipPath)).toMatch(/^inset\(0px(?: 0px){0,3}\)$/);
  await mimesis.hover();
  expect(await visual.evaluate((element) => getComputedStyle(element).clipPath)).toBe("inset(0px 100% 0px 0px)");
  expect(await visual.evaluate((element) => element.getAnimations().length)).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(visual).toHaveCSS("transition-duration", "0.3s");
  // Restoring normal motion also reenables existing ancestor entrance CSS; let it settle.
  await expect.poll(() => frame.boundingBox()).toEqual(box);
  expect(await frame.evaluate((element) => Array.from(element.querySelectorAll("video"), (node) => node.getBoundingClientRect().toJSON()))).toEqual(baseline);
});

test.describe("touch comparison", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("synthetic hover and taps retain a static accessible split", async ({ page }) => {
    const { frame, box, original, mimesis, visual } = await openComparison(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)).toBe(false);
    const baseline = await frame.evaluate((element) => Array.from(element.querySelectorAll("video"), (node) => node.getBoundingClientRect().toJSON()));
    for (const pane of [original, mimesis]) {
      await pane.hover();
      await pane.tap();
      await expect(visual).toHaveCSS("clip-path", "inset(0px 50% 0px 0px)");
      await expect(original.locator(":scope > span")).toHaveCSS("opacity", "1");
      await expect(mimesis.locator(":scope > span")).toHaveCSS("opacity", "1");
    }
    await expect(frame.locator("button, a, [tabindex]")).toHaveCount(0);
    expect(await frame.boundingBox()).toEqual(box);
    expect(await frame.evaluate((element) => Array.from(element.querySelectorAll("video"), (node) => node.getBoundingClientRect().toJSON()))).toEqual(baseline);
  });
});
