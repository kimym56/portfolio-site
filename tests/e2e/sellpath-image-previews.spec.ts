import { expect, test } from "@playwright/test";

test("Sellpath screenshots follow the site theme when it changes", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("site_theme", "light"));
  await page.goto("/projects?project=sellpath");
  const images = page.getByRole("button", { name: /View larger image:/ }).getByRole("img");
  for (const [step, mode] of ["light", "dark", "light"].entries()) {
    for (const [index, name] of ["main", "detail1", "detail2"].entries()) {
      await expect(images.nth(index)).toHaveAttribute("src", new RegExp(`sellpath_${name}${mode === "light" ? "_light" : ""}\\.png`));
    }
    if (step < 2) {
      await page.getByRole("button", { name: "Toggle color theme" }).click();
    }
  }
});

for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
  test(`Sellpath images fit their original proportions at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/projects?project=sellpath");
    const images = page.getByRole("button", { name: /View larger image:/ }).getByRole("img");
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      const dimensions = await image.evaluate(async (element: HTMLImageElement) => {
        await element.decode();
        const image = element.getBoundingClientRect();
        const frame = element.parentElement!.getBoundingClientRect();
        return { imageWidth: image.width, originalRatio: element.naturalWidth / element.naturalHeight, imageHeight: image.height, frameHeight: frame.height };
      });
      // Optimized images round intrinsic dimensions to whole pixels.
      expect(Math.abs(dimensions.imageHeight - dimensions.imageWidth / dimensions.originalRatio)).toBeLessThan(1);
      expect(dimensions.frameHeight).toBeCloseTo(dimensions.imageHeight, 1);
    }
    await expect(page.getByRole("button", { name: /Enlarge image:/ })).toHaveCount(0);
    const trigger = page.getByRole("button", { name: /View larger image:/ }).first();
    await expect(trigger).toHaveCSS("cursor", "zoom-in");
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Expanded project image" });
    await expect(dialog.getByRole("img")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close image preview" })).toHaveText("");
    await expect(dialog.getByRole("group", { name: "Performance period" })).toHaveCount(0);
  });
}

for (const theme of ["light", "dark"] as const) {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
  ]) {
    test(`Sellpath previews work in ${theme} mode at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript(
        (value) => localStorage.setItem("site_theme", value),
        theme,
      );
      await page.goto("/projects");
      await page
        .getByRole("button", { name: /Sellpath.*Frontend Engineer/ })
        .click();

      await expect(page.getByRole("button", { name: /Open interactive preview:/ })).toHaveCount(0);
      for (const index of [0, 1, 2]) {
        const trigger = page.getByRole("button", { name: /View larger image:/ }).nth(index);
        if (index === 0) {
          await trigger.focus();
          await page.keyboard.press("Enter");
        } else {
          await trigger.click();
        }
        const dialog = page.getByRole("dialog", { name: "Expanded project image" });
        const image = dialog.getByRole("img");
        await expect(image).toBeVisible();
        await expect(image).toHaveAttribute("src", new RegExp(`sellpath_.*${theme === "light" ? "_light" : ""}\\.png`));
        const box = await image.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
        const close = dialog.getByRole("button", { name: "Close image preview" });
        await close.focus();
        await page.keyboard.press("Tab");
        await expect(close).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        await expect(trigger).toBeFocused();
      }
    });
  }
}

test.describe("touch image previews", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: "reduce" } });

  test("opens the image directly with a tap", async ({ page }) => {
    await page.goto("/projects?project=sellpath");
    await expect(page.getByRole("button", { name: /Enlarge image:/ })).toHaveCount(0);
    await page.getByRole("button", { name: /View larger image:/ }).first().tap();
    const dialog = page.getByRole("dialog", { name: "Expanded project image" });
    await expect(dialog.getByRole("img")).toBeVisible();
    await dialog.getByRole("button", { name: "Close image preview" }).tap();
    await expect(dialog).toHaveCount(0);
  });
});
