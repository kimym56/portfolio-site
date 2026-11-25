import { expect, test } from "@playwright/test";

for (const viewport of [
  { width: 1440, height: 1000 },
  { width: 1440, height: 600 },
  { width: 390, height: 844 },
]) {
  for (const project of ["sellpath", "dsskills"]) {
    test(`${project} previews fill the available space without distortion at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/projects?project=${project}`);

      const triggers = page.getByRole("button", { name: /View larger image:/ });
      await expect(triggers.first()).toBeVisible();
      for (const trigger of await triggers.all()) {
        await trigger.click();
        const dialog = page.getByRole("dialog", { name: "Expanded project image" });
        const dimensions = await dialog.getByRole("img").evaluate(async (image: HTMLImageElement) => {
          await image.decode();
          const box = image.getBoundingClientRect();
          return {
            x: box.x, y: box.y, width: box.width, height: box.height,
            modalWidth: image.closest<HTMLElement>('[role="dialog"]')!.clientWidth,
            ratio: Number(image.getAttribute("width")) / Number(image.getAttribute("height")),
          };
        });
        const availableWidth = Math.min(viewport.width * 0.9, 1216, dimensions.modalWidth - 32);
        const availableHeight = viewport.height - 32;
        const fittedWidth = Math.min(availableWidth, availableHeight * dimensions.ratio);

        expect(dimensions.width).toBeGreaterThan(fittedWidth * 0.98);
        expect(Math.abs(dimensions.height - dimensions.width / dimensions.ratio)).toBeLessThan(1);
        expect(dimensions.x).toBeGreaterThanOrEqual(0);
        expect(dimensions.y).toBeGreaterThanOrEqual(0);
        expect(dimensions.x + dimensions.width).toBeLessThanOrEqual(viewport.width);
        expect(dimensions.y + dimensions.height).toBeLessThanOrEqual(viewport.height);
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
      }
    });
  }
}
