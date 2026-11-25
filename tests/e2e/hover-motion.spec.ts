import { expect, test, type Locator, type Page } from "@playwright/test";

const transform = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).transform);
const color = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).color);

async function ready(page: Page) {
  await page.goto("/projects");
  await expect.poll(() => transform(page.locator(".page-reveal-body"))).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
}

async function checkHover(page: Page, moves: boolean) {
  const menuToggle = page.getByRole("button", { name: "Open menu" });
  const usesMobileMenu = await menuToggle.isVisible();
  if (usesMobileMenu) {
    await menuToggle.tap();
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog).toBeVisible();
    await expect.poll(() =>
      transform(dialog.getByRole("button", { name: "Toggle color theme" }).locator("..")),
    ).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  }
  const theme = (usesMobileMenu ? page.getByRole("dialog", { name: "Menu" }) : page).getByRole("button", { name: "Toggle color theme" });
  const button = page.getByTestId("project-card").first().getByRole("button");
  const content = button.locator(":scope > span");
  const action = button.locator('span[aria-hidden="true"]');
  const themeBox = await theme.boundingBox();
  const iconBefore = await transform(theme.locator("svg").first());
  const themeColor = await color(theme);
  await theme.hover();
  if (moves) {
    for (const icon of await theme.locator("svg").all()) {
      await expect.poll(() => transform(icon)).toBe("matrix(1, 0, 0, 1, -8, -9)");
    }
  } else {
    for (const icon of await theme.locator("svg").all()) {
      await expect.poll(() => transform(icon)).toBe(iconBefore);
    }
  }
  await expect.poll(() => color(theme)).not.toBe(themeColor);
  expect(await theme.boundingBox()).toEqual(themeBox);
  if (moves) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const icon of await theme.locator("svg").all()) {
      await expect.poll(() => transform(icon)).toBe(iconBefore);
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect.poll(() => transform(page.locator(".page-reveal-body"))).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  }
  if (usesMobileMenu) {
    await page.getByRole("button", { name: "Close menu" }).tap();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
  }
  await button.scrollIntoViewIfNeeded();
  const buttonBox = await button.boundingBox();
  const buttonColor = await color(button);
  await button.hover();
  await expect.poll(() => transform(content)).toBe(moves ? "matrix(1, 0, 0, 1, 3, 0)" : "none");
  await expect.poll(() => transform(action)).toBe(moves ? "matrix(1, 0, 0, 1, 2, 0)" : "none");
  await expect.poll(() => color(button)).not.toBe(buttonColor);
  expect(await button.boundingBox()).toEqual(buttonBox);
  if (moves) {
    for (const x of [buttonBox!.x + 1, buttonBox!.x + buttonBox!.width - 1]) {
      await page.mouse.move(0, 0);
      await expect.poll(() => transform(content)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
      await page.mouse.move(x, buttonBox!.y + 1);
      await expect.poll(() => transform(content)).toBe("matrix(1, 0, 0, 1, 3, 0)");
      expect(await button.boundingBox()).toEqual(buttonBox);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => transform(content)).toBe("none");
    await expect.poll(() => transform(action)).toBe("none");
  }
  await page.mouse.move(0, 0);
  await expect.poll(() => transform(content)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  expect(await button.boundingBox()).toEqual(buttonBox);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`stationary hover targets with ${reducedMotion} motion`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion });
    await ready(page);
    await checkHover(page, reducedMotion === "no-preference");
  });
}

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("touch keeps children still and taps remain functional", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await ready(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)).toBe(false);
    await checkHover(page, false);
    const themeBefore = await page.locator("html").getAttribute("data-theme");
    await page.getByRole("button", { name: "Open menu" }).tap();
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Toggle color theme" }).tap();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", themeBefore!);
    await page.getByRole("button", { name: "Close menu" }).tap();
    await expect(dialog).toBeHidden();
    await page.getByTestId("project-card").first().getByRole("button").tap();
    await expect(page.getByTestId("project-detail-panel")).toBeVisible();
  });
});

test("project row hover moves only its inner children", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await ready(page);
  const button = page.getByTestId("project-card").first().getByRole("button");
  const before = await button.boundingBox();
  await button.hover();
  await expect.poll(() => transform(button.locator(":scope > span"))).toBe("matrix(1, 0, 0, 1, 3, 0)");
  expect(await button.boundingBox()).toEqual(before);
});
