import { expect, test } from "@playwright/test";

test.describe("404 page", () => {
  for (const width of [390, 1440]) {
    test(`renders 404 -> WAVE -> TYPE kerning game cleanly at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });

      const response = await page.goto("/this-page-does-not-exist");
      expect(response?.status()).toBe(404);

      await expect(
        page.getByRole("heading", { level: 1, name: "Page not found" }),
      ).toBeVisible();
      await expect(
        page.getByText(/you can fix the kerning/i),
      ).toBeVisible();

      const main = page.getByRole("main");
      await expect(main.getByRole("link", { name: "Go home" })).toHaveCount(0);

      const glyph0 = main.getByRole("button", {
        name: /Kern the letter 0 in 404/,
      });
      await expect(glyph0).toBeVisible();

      await glyph0.focus();
      await page.keyboard.press("ArrowLeft");
      await main.getByRole("button", { name: "Check kerning" }).click();
      await expect(main.getByRole("status")).toContainText("%");

      // Advance to WAVE
      await main.getByRole("button", { name: "Next word →" }).click();
      const glyphA = main.getByRole("button", {
        name: /Kern the letter A in WAVE/,
      });
      await expect(glyphA).toBeVisible();
      await expect(
        main.getByRole("button", { name: /Kern the letter V in WAVE/ }),
      ).toBeVisible();

      const waveOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(waveOverflow).toBe(false);

      // Advance to TYPE
      await glyphA.focus();
      await page.keyboard.press("ArrowRight");
      await main.getByRole("button", { name: "Check kerning" }).click();
      await main.getByRole("button", { name: "Next word →" }).click();
      await expect(
        main.getByRole("button", { name: /Kern the letter Y in TYPE/ }),
      ).toBeVisible();
      await expect(
        main.getByRole("button", { name: /Kern the letter P in TYPE/ }),
      ).toBeVisible();

      const typeOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(typeOverflow).toBe(false);
    });
  }

  test("animates the 0 off-balance after render and lets the user drag it back", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/kerning-intro-check");

    const glyph = page.getByRole("button", {
      name: /Kern the letter 0 in 404/,
    });
    await expect(glyph).toHaveAttribute("data-intro-ready", "true", {
      timeout: 3000,
    });

    await page.waitForTimeout(700);
    const box = await glyph.boundingBox();
    expect(box).not.toBeNull();

    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      box!.x + box!.width / 2 - 30,
      box!.y + box!.height / 2,
      { steps: 8 },
    );
    await page.mouse.up();

    await page.getByRole("button", { name: "Check kerning" }).click();
    await expect(page.getByRole("main").getByRole("status")).toContainText("%");
  });
});
