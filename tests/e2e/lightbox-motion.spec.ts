import { expect, test, type Page } from "@playwright/test";

async function openLightbox(page: Page) {
  await page.goto("/projects");
  await page.getByRole("button", { name: /sellpath/i }).click();
  const trigger = page.getByRole("button", { name: /View larger image:/ }).first();
  await trigger.click();
  return { trigger, dialog: page.getByRole("dialog", { name: "Expanded project image" }) };
}

test("lightbox stays modal throughout animated dismissal and restores its trigger", async ({ page }) => {
  const { trigger, dialog } = await openLightbox(page);
  await expect(dialog).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo(0, 0));
  const close = page.getByRole("button", { name: "Close image preview" });
  await close.evaluate((button: HTMLButtonElement) => button.click());
  await expect(dialog).toHaveCount(1);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
});

test("reduced motion opens and dismisses without a scale transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { trigger, dialog } = await openLightbox(page);
  await expect(dialog).toHaveCSS("opacity", "1");
  const transform = await dialog.getByRole("img").evaluate((element) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return { x: matrix.a, y: matrix.d, running: element.getAnimations().some((animation) => animation.playState === "running") };
  });
  expect(transform).toEqual({ x: 1, y: 1, running: false });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`theme press keeps its hit area fixed with ${reducedMotion} motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/projects");
    const button = page.getByRole("button", { name: "Toggle color theme" });
    const originalBox = await button.boundingBox();
    await button.hover();
    await page.mouse.down();
    try {
      await expect.poll(() => button.locator("svg").first().evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a)).toBe(reducedMotion === "reduce" ? 1 : 0.92);
      expect(await button.boundingBox()).toEqual(originalBox);
    } finally {
      await page.mouse.up();
    }
    await expect.poll(() => button.locator("svg").first().evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a)).toBe(1);
  });
}
