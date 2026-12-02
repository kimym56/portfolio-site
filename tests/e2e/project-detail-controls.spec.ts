import { expect, test, type Locator, type Page } from "@playwright/test";

const dialogName = "Expanded project image";

async function openDetail(page: Page) {
  await page.goto("/projects");
  await page.getByRole("button", { name: /sellpath/i }).click();
  await expect(page.getByRole("heading", { name: "Sellpath" })).toBeVisible();
  await expect.poll(() => page.getByTestId("project-detail-header-title-row").evaluate((element) => element.getAnimations().every((animation) => animation.playState === "finished"))).toBe(true);
}

async function assertHitArea(button: Locator) {
  // The close control now enters with the image; measure its settled geometry.
  await expect.poll(() => button.evaluate((element) => {
    const visual = element.closest("[data-preview-visual]");
    if (!visual) return true;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(visual).transform);
    return matrix.a === 1 && matrix.d === 1;
  })).toBe(true);
  const area = await button.evaluate((element) => {
    const style = getComputedStyle(element, "::before");
    return { width: parseFloat(style.width), height: parseFloat(style.height), pointerEvents: style.pointerEvents };
  });
  expect(area.width).toBeGreaterThanOrEqual(44);
  expect(area.height).toBeGreaterThanOrEqual(44);
  expect(area.pointerEvents).not.toBe("none");
  const box = await button.boundingBox();
  if (!box) throw new Error("Control must have a visible box");
  const viewport = await button.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  expect(box.x + box.width / 2 - area.width / 2).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height / 2 - area.height / 2).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width / 2 + area.width / 2).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height / 2 + area.height / 2).toBeLessThanOrEqual(viewport.height);
  for (const [dx, dy] of [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]]) {
    const point = { x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 + dy };
    expect(await button.evaluate((element, position) => {
      const target = document.elementFromPoint(position.x, position.y);
      return target === element || (target !== null && element.contains(target));
    }, point), `control owns hit point ${dx},${dy}`).toBe(true);
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 + 20, box };
}

async function assertExpandedFocusRing(button: Locator, page: Page) {
  await button.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(button).toBeFocused();
  const style = await button.evaluate((element) => ({
    visible: element.matches(":focus-visible"),
    outline: getComputedStyle(element).outlineStyle,
    expandedOutline: getComputedStyle(element, "::before").outlineStyle,
    expandedWidth: getComputedStyle(element, "::before").outlineWidth,
  }));
  expect(style.visible).toBe(true);
  expect(style.outline).toBe("none");
  expect(style.expandedOutline).toBe("solid");
  expect(parseFloat(style.expandedWidth)).toBeGreaterThan(0);
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test.describe(`${viewport.width}px detail controls`, () => {
    test.use({ viewport });

    test("Back and Close own expanded pointer targets at their responsive sizes", async ({ page }) => {
      await openDetail(page);
      const back = page.getByRole("button", { name: "Back to work projects" });
      await page.getByRole("heading", { name: "Sellpath" }).click();
      await expect(back).toBeVisible();
      const backPoint = await assertHitArea(back);
      if (viewport.width <= 768) {
        expect(backPoint.box.width).toBeGreaterThanOrEqual(44);
        expect(backPoint.box.height).toBeGreaterThanOrEqual(44);
        await expect(back).toHaveText("Back to work projects");
      } else {
        expect(backPoint.box.width).toBeCloseTo(16);
        expect(backPoint.box.height).toBeCloseTo(16);
      }
      await assertExpandedFocusRing(back, page);
      const stationaryBackPoint = await assertHitArea(back);
      await page.mouse.click(stationaryBackPoint.x, stationaryBackPoint.y);
      await expect(page.getByTestId("project-card")).toHaveCount(1);
      await page.getByRole("button", { name: /sellpath/i }).click();
      await page.getByRole("button", { name: /View larger image:/ }).first().click();
      const close = page.getByRole("button", { name: "Close image preview" });
      const closePoint = await assertHitArea(close);
      expect(closePoint.box.height).toBeCloseTo(24);
      expect(closePoint.y).toBeGreaterThan(closePoint.box.y + closePoint.box.height);
      await assertExpandedFocusRing(close, page);
      await page.mouse.click(closePoint.x, closePoint.y);
      await expect(page.getByRole("dialog", { name: dialogName })).toHaveCount(0);
    });

    test("keyboard, image and backdrop dismissal preserve focus and scroll lifecycle", async ({ page }) => {
      await openDetail(page);
      await page.evaluate(() => { document.body.style.overflow = "scroll"; });
      const trigger = page.getByRole("button", { name: /View larger image:/ }).first();
      for (const dismissal of ["keyboard", "escape", "backdrop"]) {
        await trigger.click();
        const dialog = page.getByRole("dialog", { name: dialogName });
        const close = page.getByRole("button", { name: "Close image preview" });
        await expect(close).toBeFocused();
        await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("hidden");
        await page.keyboard.press("Tab");
        await expect(close).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(close).toBeFocused();
        await dialog.getByRole("img").click();
        await expect(dialog).toBeVisible();
        if (dismissal === "keyboard") {
          await close.focus();
          await page.keyboard.press("Enter");
        }
        else if (dismissal === "escape") await page.keyboard.press("Escape");
        else await page.mouse.click(2, 2);
        await expect(dialog).toHaveCount(0);
        await expect(trigger).toBeFocused();
        await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("scroll");
      }
    });

    test("expanded targets remain reachable with 200% zoom reflow emulation", async ({ page }) => {
      await openDetail(page);
      await page.evaluate(() => { document.documentElement.dataset.devFeatures = "hidden"; });
      // Browser zoom halves the CSS viewport; emulate its reflow at 200%.
      // CSS `zoom` would instead double fixed overlays and viewport-unit images.
      await page.setViewportSize({ width: viewport.width / 2, height: viewport.height / 2 });
      const back = page.getByRole("button", { name: "Back to work projects" });
      await back.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await assertHitArea(back);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.getByRole("button", { name: /View larger image:/ }).first().click();
      await assertHitArea(page.getByRole("button", { name: "Close image preview" }));
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  });
}

for (const mode of ["normal", "reduced", "touch"] as const) {
  test.describe(`Back motion: ${mode}`, () => {
    test.use({ viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: mode === "reduced" ? "reduce" : "no-preference" }, hasTouch: mode === "touch" });
    test("moves only the arrow under all motion and device gates", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: mode === "reduced" ? "reduce" : "no-preference" });
      await openDetail(page);
      const back = page.getByRole("button", { name: "Back to work projects" });
      const before = await back.boundingBox();
      await back.hover();
      await expect(back).toHaveCSS("transform", "none");
      await expect(back.locator("svg")).toHaveCSS("transform", mode === "normal" ? "matrix(1, 0, 0, 1, -2, 0)" : "none");
      expect(await back.boundingBox()).toEqual(before);
      await assertHitArea(back);
      const gates = await page.evaluate(() => ({ hover: matchMedia("(hover: hover)").matches, fine: matchMedia("(pointer: fine)").matches }));
      expect(gates).toEqual(mode === "touch" ? { hover: false, fine: false } : { hover: true, fine: true });
    });
  });
}

test("touch emulation taps the expanded Back and Close boundaries", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:4100"}/projects`);
  await page.getByRole("button", { name: /sellpath/i }).tap();
  await expect.poll(() => page.getByTestId("project-detail-header-title-row").evaluate((element) => element.getAnimations().every((animation) => animation.playState === "finished"))).toBe(true);
  const back = page.getByRole("button", { name: "Back to work projects" });
  const backPoint = await assertHitArea(back);
  await page.touchscreen.tap(backPoint.x, backPoint.y);
  await expect(page.getByTestId("project-card")).toHaveCount(1);
  await page.getByRole("button", { name: /sellpath/i }).tap();
  await page.getByRole("button", { name: /View larger image:/ }).first().tap();
  const closePoint = await assertHitArea(page.getByRole("button", { name: "Close image preview" }));
  await page.touchscreen.tap(closePoint.x, closePoint.y);
  await expect(page.getByRole("dialog", { name: dialogName })).toHaveCount(0);
  await context.close();
});
