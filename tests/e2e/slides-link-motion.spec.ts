import { expect, test, type Locator } from "@playwright/test";

const transform = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).transform);
const color = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).color);
const identity = /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/;

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`slides arrow owns hover movement with ${reducedMotion} motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/projects");
    const link = page.getByRole("link", { name: "View as slides" });
    await expect.poll(() => transform(link)).toMatch(identity);
    const before = await link.boundingBox();
    const beforeColor = await color(link);
    await link.hover();
    await expect.poll(() => transform(link.locator("svg"))).toBe(reducedMotion === "no-preference" ? "matrix(1, 0, 0, 1, 2, 0)" : "none");
    await expect.poll(() => transform(link)).toMatch(identity);
    expect(await link.boundingBox()).toEqual(before);
    await expect.poll(() => color(link)).not.toBe(beforeColor);
    await expect(link).toHaveAttribute("href", "https://ymkim-slides.vercel.app");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noreferrer");
    if (reducedMotion === "no-preference") {
      await page.mouse.move(0, 0);
      await expect.poll(() => transform(link.locator("svg"))).toMatch(identity);
      await link.hover();
      await expect.poll(() => transform(link.locator("svg"))).toBe("matrix(1, 0, 0, 1, 2, 0)");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect.poll(() => transform(link.locator("svg"))).toBe("none");
    }
    await page.mouse.move(0, 0);
    await expect.poll(() => transform(link.locator("svg"))).toMatch(identity);
  });
}

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("touch slides link has static arrow and color feedback", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects");
    const link = page.getByRole("link", { name: "View as slides" });
    await expect.poll(() => transform(link)).toMatch(identity);
    expect(await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)).toBe(false);
    const before = await link.boundingBox();
    const beforeColor = await color(link);
    await link.hover();
    await expect.poll(() => transform(link.locator("svg"))).toBe("none");
    await expect.poll(() => color(link)).not.toBe(beforeColor);
    expect(await link.boundingBox()).toEqual(before);
    await expect(link).toHaveAttribute("href", "https://ymkim-slides.vercel.app");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByTestId("project-card").first().getByRole("button").tap();
    await expect(link).toBeHidden();
    await page.getByRole("button", { name: /Back to .* projects/ }).tap();
    await expect(link).toBeVisible();
  });
});


test("slides arrow hover is independent during entrance", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects");
  const link = page.getByRole("link", { name: "View as slides" });
  // Freeze the real entrance at an intermediate frame so hover can be measured independently.
  await link.evaluate((element) => {
    for (const animation of element.getAnimations()) {
      animation.pause();
      animation.currentTime = 300;
    }
  });
  const entrance = await transform(link);
  expect(entrance).not.toMatch(identity);
  const before = await link.boundingBox();
  await link.hover();
  await expect.poll(() => transform(link.locator("svg"))).toBe("matrix(1, 0, 0, 1, 2, 0)");
  expect(await transform(link)).toBe(entrance);
  expect(await link.boundingBox()).toEqual(before);
  await link.evaluate((element) => element.getAnimations().forEach((animation) => animation.finish()));
  await expect.poll(() => transform(link)).toMatch(identity);
  await expect.poll(() => transform(link.locator("svg"))).toBe("matrix(1, 0, 0, 1, 2, 0)");
});
