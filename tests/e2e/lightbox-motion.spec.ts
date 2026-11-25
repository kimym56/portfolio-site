import { expect, test, type Page } from "@playwright/test";

async function openLightbox(page: Page) {
  await page.goto("/projects");
  await page.getByRole("button", { name: /sellpath/i }).click();
  const trigger = page.getByRole("button", { name: /View larger image:/ }).first();
  await trigger.click();
  return { trigger, dialog: page.getByRole("dialog", { name: "Expanded project image" }) };
}

test("closing hides the X immediately and removes the dialog even when animation frames are delayed", async ({ page }) => {
  await page.addInitScript(() => {
    const nativeRequest = window.requestAnimationFrame.bind(window);
    const nativeCancel = window.cancelAnimationFrame.bind(window);
    const pending = new Map<number, { frame?: number; timer?: number }>();
    let nextId = -1;
    window.requestAnimationFrame = (callback) => {
      const id = nextId--;
      const entry: { frame?: number; timer?: number } = {};
      pending.set(id, entry);
      entry.frame = nativeRequest((time) => {
        const run = () => { pending.delete(id); callback(time); };
        if (document.documentElement.dataset.delayFrames === "true") {
          entry.timer = window.setTimeout(run, 1000);
        } else {
          run();
        }
      });
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      const entry = pending.get(id);
      if (entry?.frame !== undefined) nativeCancel(entry.frame);
      if (entry?.timer !== undefined) window.clearTimeout(entry.timer);
      pending.delete(id);
    };
  });
  const { trigger, dialog } = await openLightbox(page);
  await expect(dialog).toHaveCSS("opacity", "1");
  const result = await dialog.evaluate(async (modal) => {
    document.documentElement.dataset.delayFrames = "true";
    const close = modal.querySelector<HTMLButtonElement>('button[aria-label="Close image preview"]')!;
    const start = performance.now();
    const removed = new Promise<number>((resolve) => {
      const observer = new MutationObserver(() => {
        if (!modal.isConnected) {
          observer.disconnect();
          clearTimeout(timeout);
          resolve(performance.now() - start);
        }
      });
      const timeout = window.setTimeout(() => { observer.disconnect(); resolve(1500); }, 1500);
      observer.observe(document.body, { childList: true });
    });
    close.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const closeOpacity = getComputedStyle(close).opacity;
    return { closeOpacity, removedAfter: await removed };
  });
  expect(result.closeOpacity).toBe("0");
  expect(result.removedAfter).toBeLessThan(300);
  await expect(trigger).toBeFocused();
});

test("lightbox stays modal throughout animated dismissal and restores its trigger", async ({ page }) => {
  const { trigger, dialog } = await openLightbox(page);
  await expect(dialog).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo(0, 0));
  const close = page.getByRole("button", { name: "Close image preview" });
  const dismissing = await close.evaluate((button: HTMLButtonElement) => {
    button.click();
    const modal = button.closest('[role="dialog"]');
    button.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Tab", shiftKey: true, bubbles: true, cancelable: true,
    }));
    return {
      mounted: Boolean(modal?.isConnected),
      locked: document.body.style.overflow === "hidden",
      focusedInside: Boolean(modal?.contains(document.activeElement)),
    };
  });
  expect(dismissing).toEqual({ mounted: true, locked: true, focusedInside: true });
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
});

test("reduced motion opens and dismisses without a scale transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { trigger, dialog } = await openLightbox(page);
  await expect(dialog).toHaveCSS("opacity", "1");
  const transform = await dialog.locator("[data-preview-visual]").evaluate((element) => {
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
      await expect.poll(() => button.locator("svg").first().evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a)).toBe(reducedMotion === "reduce" ? 1 : 0.97);
      expect(await button.boundingBox()).toEqual(originalBox);
    } finally {
      await page.mouse.up();
    }
    await expect.poll(() => button.locator("svg").first().evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a)).toBe(1);
  });
}
