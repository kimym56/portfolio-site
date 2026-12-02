import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`nav hides down and returns up (${width}px, ${reducedMotion})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.emulateMedia({ reducedMotion });
      await page.goto("/projects");
      await page.getByTestId("project-card").getByRole("button", { name: /Sellpath/i }).click();
      const header = page.getByRole("banner");
      await expect(header).toHaveAttribute("data-scroll-hidden", "false");
      const height = await header.evaluate(element => (element as HTMLElement).offsetHeight);
      const scrollTo = async (y: number) => {
        await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), y);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
      };

      await scrollTo(300);
      await expect(header).toHaveAttribute("data-scroll-hidden", "true");
      if (reducedMotion === "reduce") {
        await expect(header).toHaveCSS("opacity", "0");
        await expect(header).toHaveCSS("transform", "none");
      } else {
        await expect.poll(() => header.evaluate(element => element.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
      }
      expect(await header.evaluate(element => (element as HTMLElement).offsetHeight)).toBe(height);

      // A tiny reversal should not flash the nav back into view.
      await scrollTo(297);
      await expect(header).toHaveAttribute("data-scroll-hidden", "true");
      await scrollTo(260);
      await expect(header).toHaveAttribute("data-scroll-hidden", "false");
      await expect.poll(() => header.evaluate(element => element.getBoundingClientRect().top)).toBe(0);
      await expect(header).toHaveCSS("opacity", "1");

      await scrollTo(400);
      await expect(header).toHaveAttribute("data-scroll-hidden", "true");
      // Keyboard users can reach the offscreen nav and reveal it immediately.
      await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
      await page.keyboard.press("Tab");
      await header.getByRole("link", { name: "YMKim" }).focus();
      await expect(header).toHaveAttribute("data-scroll-hidden", "false");
      await expect(header).toHaveCSS("opacity", "1");
      await expect.poll(() => header.evaluate(element => element.getBoundingClientRect().top)).toBe(0);

      if (width === 390) {
        await page.getByRole("button", { name: "Open menu" }).click();
        await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
        await expect(header).toHaveAttribute("data-scroll-hidden", "false");
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
      }

      await scrollTo(0);
      await expect(header).toHaveAttribute("data-scroll-hidden", "false");
    });
  }
}
