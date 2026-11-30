import { expect, test } from "@playwright/test";

test.describe("404 page", () => {
  for (const width of [390, 1440]) {
    test(`renders custom 404 page, easter egg, and recovery links at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });

      const response = await page.goto("/this-page-does-not-exist");
      expect(response?.status()).toBe(404);

      await expect(
        page.getByRole("heading", { level: 1, name: "Page not found" }),
      ).toBeVisible();
      await expect(page.getByText("/this-page-does-not-exist")).toBeVisible();

      const sheet = page.getByRole("button", {
        name: "Align the 404 sheet to the grid",
      });
      await expect(sheet).toHaveAttribute("aria-pressed", "false");
      await sheet.click();
      await expect(sheet).toHaveAttribute("aria-pressed", "true");
      await expect(
        page.getByText("Still 404, but at least it’s on the grid."),
      ).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasHorizontalOverflow).toBe(false);

      const main = page.getByRole("main");
      await main.getByRole("link", { name: "Projects" }).click();
      await expect(page).toHaveURL(/\/projects$/);
      await expect(
        page.getByRole("heading", { level: 1, name: "Projects" }),
      ).toBeVisible();

      await page.goto("/another/missing/path");
      await page
        .getByRole("main")
        .getByRole("link", { name: "Go home" })
        .click();
      await expect(page).toHaveURL(/\/$/);
    });
  }

  test("supports dragging the 404 sheet and snapping it to the grid", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/drag-check");

    const sheet = page.getByRole("button", {
      name: "Align the 404 sheet to the grid",
    });
    const box = await sheet.boundingBox();
    expect(box).not.toBeNull();
    const cx = box!.x + box!.width / 2;
    const cy = box!.y + box!.height / 2;

    // Drag outside the snap zone and release -> springs back crooked.
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 90, cy - 30, { steps: 8 });
    await page.mouse.up();
    await expect(sheet).toHaveAttribute("data-aligned", "false");

    // Wait for spring settle before starting a fresh drag back into the snap zone.
    await page.waitForTimeout(600);

    // Drag out then guide back into the magnetic snap zone -> locks onto grid.
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 60, cy + 20, { steps: 6 });
    await page.mouse.move(cx + 6, cy - 4, { steps: 6 });
    await page.mouse.up();
    await expect(sheet).toHaveAttribute("data-aligned", "true");
  });
});
